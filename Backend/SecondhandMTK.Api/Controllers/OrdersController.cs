using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MtkApi.Controllers;

public class LineReq { public int ProductId { get; set; } public int Quantity { get; set; } = 1; }
public record CheckoutReq(string ReceiverName, string ReceiverPhone, string ShippingAddress, string? Note, List<LineReq>? Items);

[ApiController, Authorize, Route("api/orders")]
public class OrdersController(Db db, QrService qr) : ControllerBase
{
    // Đặt hàng: Items = "mua ngay" các sản phẩm đã chọn; bỏ trống Items = checkout toàn bộ giỏ hàng.
    // Luồng BA: chọn hàng -> nhập thông tin giao hàng -> xác nhận -> trả về QR thanh toán (có hạn).
    [Authorize(Roles = "customer"), HttpPost]
    public async Task<IActionResult> Create(CheckoutReq r)
    {
        if (string.IsNullOrWhiteSpace(r.ReceiverName) || string.IsNullOrWhiteSpace(r.ReceiverPhone)
            || string.IsNullOrWhiteSpace(r.ShippingAddress))
            return BadRequest(new { message = "Vui lòng nhập đầy đủ thông tin giao hàng" });

        var uid = this.Uid();
        using var c = db.Create(); await c.OpenAsync();
        using var tx = await c.BeginTransactionAsync();

        var lines = r.Items is { Count: > 0 } ? r.Items
            : (await c.QueryAsync<LineReq>("SELECT product_id, quantity FROM cart_items WHERE user_id=@uid", new { uid }, tx)).ToList();
        if (lines.Count == 0) return BadRequest(new { message = "Chưa chọn sản phẩm / giỏ hàng trống" });
        lines = lines.GroupBy(l => l.ProductId)
                     .Select(g => new LineReq { ProductId = g.Key, Quantity = g.Sum(x => x.Quantity) }).ToList();
        if (lines.Any(l => l.Quantity <= 0)) return BadRequest(new { message = "Số lượng phải > 0" });

        var ids = lines.Select(l => l.ProductId).ToArray();
        var prods = (await c.QueryAsync("SELECT product_id,name,price,status FROM products WHERE product_id=ANY(@ids) FOR UPDATE",
                                        new { ids }, tx)).ToDictionary(p => (int)p.product_id, p => p);
        foreach (var l in lines)
        {
            if (!prods.TryGetValue(l.ProductId, out var p)) return NotFound(new { message = $"Sản phẩm {l.ProductId} không tồn tại" });
            if ((string)p.status != "còn hàng") return Conflict(new { message = $"'{p.name}' đã hết hàng" });
        }

        decimal total = lines.Sum(l => (decimal)prods[l.ProductId].price * l.Quantity);
        var code = $"MTK{DateTime.UtcNow:yyMMddHHmmss}{Random.Shared.Next(100, 999)}";
        var oid = await c.ExecuteScalarAsync<int>(
            @"INSERT INTO orders(order_code,user_id,receiver_name,receiver_phone,shipping_address,note,total_amount)
              VALUES(@code,@uid,@n,@ph,@ad,@note,@total) RETURNING order_id",
            new { code, uid, n = r.ReceiverName, ph = r.ReceiverPhone, ad = r.ShippingAddress, note = r.Note, total }, tx);
        foreach (var l in lines)
            await c.ExecuteAsync(
                "INSERT INTO order_items(order_id,product_id,product_name,unit_price,quantity) VALUES(@oid,@pid,@name,@price,@q)",
                new { oid, pid = l.ProductId, name = (string)prods[l.ProductId].name, price = (decimal)prods[l.ProductId].price, q = l.Quantity }, tx);
        await c.ExecuteAsync("DELETE FROM cart_items WHERE user_id=@uid AND product_id=ANY(@ids)", new { uid, ids }, tx);

        var (payload, exp) = qr.Issue(code, total);
        await c.ExecuteAsync("INSERT INTO qr_payments(order_id,qr_payload,amount,expires_at) VALUES(@oid,@payload,@total,@exp)",
                             new { oid, payload, total, exp }, tx);
        await tx.CommitAsync();

        return Ok(new { orderId = oid, orderCode = code, total, qr = new { payload, expiresAt = exp } });
    }

    [HttpGet]   // đơn của tôi
    public async Task<IActionResult> Mine()
    {
        using var c = db.Create();
        return Ok(await c.RowsAsync("SELECT * FROM orders WHERE user_id=@u ORDER BY created_at DESC", new { u = this.Uid() }));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Detail(int id)
    {
        using var c = db.Create();
        var o = await c.RowAsync("SELECT * FROM orders WHERE order_id=@id", new { id });
        if (o is null) return NotFound();
        if (!this.IsAdmin() && (int)o["user_id"] != this.Uid()) return Forbid();
        var items = await c.RowsAsync("SELECT * FROM order_items WHERE order_id=@id ORDER BY order_item_id", new { id });
        return Ok(new { order = o, items });
    }

    [Authorize(Roles = "customer"), HttpPost("{id:int}/cancel")]
    public async Task<IActionResult> Cancel(int id)
    {
        using var c = db.Create(); await c.OpenAsync();
        using var tx = await c.BeginTransactionAsync();
        var n = await c.ExecuteAsync("UPDATE orders SET order_status='cancelled' WHERE order_id=@id AND user_id=@u AND order_status='pending_payment'",
                                     new { id, u = this.Uid() }, tx);
        if (n == 0) return Conflict(new { message = "Chỉ hủy được đơn đang chờ thanh toán của bạn" });
        await c.ExecuteAsync("UPDATE qr_payments SET status='failed' WHERE order_id=@id AND status='pending'", new { id }, tx);
        await tx.CommitAsync();
        return Ok(new { message = "Đã hủy đơn" });
    }
}
