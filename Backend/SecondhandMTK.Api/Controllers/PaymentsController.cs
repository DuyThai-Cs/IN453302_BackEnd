using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MtkApi.Controllers;

public record ConfirmReq(string QrPayload);

[ApiController, Route("api/payments")]
public class PaymentsController(Db db, QrService qr, IConfiguration cfg) : ControllerBase
{
    // Trạng thái QR mới nhất của đơn. Quá hạn -> tự chuyển 'expired'.
    [Authorize, HttpGet("orders/{orderId:int}")]
    public async Task<IActionResult> Status(int orderId)
    {
        using var c = db.Create();
        if (!await Owns(c, orderId)) return Forbid();
        await c.ExecuteAsync("UPDATE qr_payments SET status='expired' WHERE order_id=@orderId AND status='pending' AND expires_at<NOW()", new { orderId });
        var p = await c.RowAsync("SELECT * FROM qr_payments WHERE order_id=@orderId ORDER BY issued_at DESC LIMIT 1", new { orderId });
        return p is null ? NotFound() : Ok(p);
    }

    // Cấp lại QR mới khi mã cũ hết hạn
    [Authorize(Roles = "customer"), HttpPost("orders/{orderId:int}/qr")]
    public async Task<IActionResult> Reissue(int orderId)
    {
        using var c = db.Create(); await c.OpenAsync();
        using var tx = await c.BeginTransactionAsync();
        var o = await c.RowAsync("SELECT order_code,total_amount,order_status FROM orders WHERE order_id=@orderId AND user_id=@u FOR UPDATE",
                                 new { orderId, u = this.Uid() }, tx);
        if (o is null) return NotFound();
        if ((string)o["order_status"] != "pending_payment") return Conflict(new { message = "Đơn không còn ở trạng thái chờ thanh toán" });
        await c.ExecuteAsync("UPDATE qr_payments SET status='expired' WHERE order_id=@orderId AND status='pending'", new { orderId }, tx);
        var (payload, exp) = qr.Issue((string)o["order_code"], (decimal)o["total_amount"]);
        await c.ExecuteAsync("INSERT INTO qr_payments(order_id,qr_payload,amount,expires_at) VALUES(@orderId,@payload,@a,@exp)",
                             new { orderId, payload, a = (decimal)o["total_amount"], exp }, tx);
        await tx.CommitAsync();
        return Ok(new { payload, expiresAt = exp });
    }

    // Webhook ngân hàng / cổng thanh toán gọi khi quét QR thành công (header X-Webhook-Secret).
    // QR hết hạn -> 410 "Mã QR đã hết hạn" (đúng yêu cầu BA). Demo: dùng Swagger tự gọi với secret trong appsettings.
    [AllowAnonymous, HttpPost("confirm")]
    public async Task<IActionResult> Confirm(ConfirmReq r, [FromHeader(Name = "X-Webhook-Secret")] string? secret)
    {
        if (secret != cfg["Payment:WebhookSecret"]) return Unauthorized(new { message = "Sai webhook secret" });
        if (string.IsNullOrEmpty(r.QrPayload) || !qr.Verify(r.QrPayload)) return BadRequest(new { message = "Mã QR không hợp lệ" });

        using var c = db.Create(); await c.OpenAsync();
        using var tx = await c.BeginTransactionAsync();
        var p = await c.RowAsync("SELECT qr_payment_id,order_id,status,expires_at FROM qr_payments WHERE qr_payload=@x FOR UPDATE",
                                 new { x = r.QrPayload }, tx);
        if (p is null) return BadRequest(new { message = "Mã QR không tồn tại" });
        var st = (string)p["status"]; var orderId = (int)p["order_id"];

        if (st == "paid") return Ok(new { message = "Đơn đã được thanh toán trước đó" });   // idempotent
        if (st != "pending") return Conflict(new { message = "Mã QR không còn hiệu lực" });
        if ((DateTime)p["expires_at"] < DateTime.UtcNow)
        {
            await c.ExecuteAsync("UPDATE qr_payments SET status='expired' WHERE qr_payment_id=@id", new { id = p["qr_payment_id"] }, tx);
            await tx.CommitAsync();
            return StatusCode(410, new { message = "Mã QR đã hết hạn, vui lòng tạo mã mới" });
        }

        // Khóa đơn + sản phẩm: chặn trả tiền cho đơn đã hủy hoặc món đã bán cho người khác
        var orderStatus = await c.ExecuteScalarAsync<string>("SELECT order_status FROM orders WHERE order_id=@orderId FOR UPDATE", new { orderId }, tx);
        if (orderStatus != "pending_payment") return Conflict(new { message = "Đơn không còn ở trạng thái chờ thanh toán" });
        var stock = await c.QueryAsync<string>("SELECT status FROM products WHERE product_id IN (SELECT product_id FROM order_items WHERE order_id=@orderId) ORDER BY product_id FOR UPDATE", new { orderId }, tx);
        if (stock.Any(s => s != "còn hàng")) return Conflict(new { message = "Sản phẩm trong đơn đã bán cho người khác" });

        await c.ExecuteAsync("UPDATE qr_payments SET status='paid', paid_at=NOW() WHERE qr_payment_id=@id", new { id = p["qr_payment_id"] }, tx);
        await c.ExecuteAsync("UPDATE orders SET order_status='paid' WHERE order_id=@orderId AND order_status='pending_payment'", new { orderId }, tx);
        // Đồ 2hand thường chỉ có 1 món -> bán xong chuyển 'hết hàng' (bỏ dòng này nếu shop có nhiều tồn kho)
        await c.ExecuteAsync("UPDATE products SET status='hết hàng' WHERE product_id IN (SELECT product_id FROM order_items WHERE order_id=@orderId)", new { orderId }, tx);
        await tx.CommitAsync();
        return Ok(new { message = "Thanh toán thành công", orderId });
    }

    async Task<bool> Owns(Npgsql.NpgsqlConnection c, int orderId) =>
        this.IsAdmin() || await c.ExecuteScalarAsync<bool>("SELECT EXISTS(SELECT 1 FROM orders WHERE order_id=@orderId AND user_id=@u)",
                                                         new { orderId, u = this.Uid() });
}
