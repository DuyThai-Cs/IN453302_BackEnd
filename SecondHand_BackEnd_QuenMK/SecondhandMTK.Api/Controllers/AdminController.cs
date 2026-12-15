using System.Net;
using System.Text;
using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MtkApi.Controllers;

public record StatusReq(string Status);

[ApiController, Authorize(Roles = "admin"), Route("api/admin")]
public class AdminController(Db db) : ControllerBase
{
    static readonly string[] Paid = { "paid", "shipping", "completed" };

    [HttpGet("orders")]
    public async Task<IActionResult> Orders(string? status, DateTime? from, DateTime? to)
    {
        using var c = db.Create();
        return Ok(await c.RowsAsync(
            @"SELECT * FROM vw_admin_invoice_summary
              WHERE (@st::text IS NULL OR order_status=@st)
                AND (@f::timestamptz IS NULL OR order_date>=@f) AND (@t::timestamptz IS NULL OR order_date<@t)
              ORDER BY order_date DESC", new { st = status, f = from?.ToUniversalTime(), t = to?.ToUniversalTime() }));
    }

    [HttpPut("orders/{id:int}/status")]
    public async Task<IActionResult> SetStatus(int id, StatusReq r)
    {
        if (r.Status is not ("shipping" or "completed" or "cancelled"))
            return BadRequest(new { message = "Chỉ đặt được: shipping | completed | cancelled" });
        using var c = db.Create(); await c.OpenAsync();
        using var tx = await c.BeginTransactionAsync();
        var current = await c.ExecuteScalarAsync<string?>("SELECT order_status FROM orders WHERE order_id=@id FOR UPDATE", new { id }, tx);
        // shipping/completed yêu cầu đã thanh toán; cancelled chỉ với đơn chưa hoàn tất
        var allowed = r.Status == "cancelled" ? current is "pending_payment" or "paid" : current is "paid" or "shipping";
        if (!allowed) return Conflict(new { message = "Chuyển trạng thái không hợp lệ" });
        await c.ExecuteAsync("UPDATE orders SET order_status=@s WHERE order_id=@id", new { s = r.Status, id }, tx);
        if (r.Status == "cancelled")
        {
            await c.ExecuteAsync("UPDATE qr_payments SET status='failed' WHERE order_id=@id AND status='pending'", new { id }, tx);
            if (current == "paid")   // trả hàng về kho
                await c.ExecuteAsync("UPDATE products SET status='còn hàng' WHERE product_id IN (SELECT product_id FROM order_items WHERE order_id=@id)", new { id }, tx);
        }
        await tx.CommitAsync();
        return Ok(new { message = "Đã cập nhật" });
    }

    // ---- Hóa đơn ----
    [HttpGet("orders/{id:int}/invoice")]
    public async Task<IActionResult> Invoice(int id)
    {
        using var c = db.Create();
        var o = await c.RowAsync("SELECT o.*, u.full_name AS customer_name FROM orders o JOIN users u USING(user_id) WHERE o.order_id=@id", new { id });
        if (o is null) return NotFound();
        return Ok(new { order = o, items = await c.RowsAsync("SELECT * FROM order_items WHERE order_id=@id", new { id }) });
    }

    // Trang HTML để in (Ctrl+P) hoặc lưu PDF
    [HttpGet("orders/{id:int}/invoice.html")]
    public async Task<IActionResult> InvoiceHtml(int id)
    {
        using var c = db.Create();
        var o = await c.RowAsync("SELECT * FROM orders WHERE order_id=@id", new { id });
        if (o is null) return NotFound();
        var items = await c.RowsAsync("SELECT * FROM order_items WHERE order_id=@id", new { id });
        string E(object? v) => WebUtility.HtmlEncode(v?.ToString() ?? "");
        string M(object v) => string.Format(new System.Globalization.CultureInfo("vi-VN"), "{0:N0} đ", v);
        var sb = new StringBuilder("<!doctype html><meta charset=utf-8><title>Hóa đơn</title>")
            .Append("<style>body{font-family:sans-serif;max-width:700px;margin:24px auto}table{width:100%;border-collapse:collapse}")
            .Append("td,th{border:1px solid #999;padding:6px}.r{text-align:right}</style>")
            .Append($"<h2>SECONDHAND MTK — HÓA ĐƠN {E(o["order_code"])}</h2>")
            .Append($"<p>Ngày: {((DateTime)o["created_at"]).ToLocalTime():dd/MM/yyyy HH:mm}<br>Người nhận: {E(o["receiver_name"])} — {E(o["receiver_phone"])}<br>Địa chỉ: {E(o["shipping_address"])}<br>Trạng thái: {E(o["order_status"])}</p>")
            .Append("<table><tr><th>Sản phẩm</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr>");
        foreach (var i in items)
            sb.Append($"<tr><td>{E(i["product_name"])}</td><td class=r>{i["quantity"]}</td><td class=r>{M(i["unit_price"])}</td><td class=r>{M(i["line_total"])}</td></tr>");
        sb.Append($"<tr><th colspan=3 class=r>Tổng cộng</th><th class=r>{M(o["total_amount"])}</th></tr></table>");
        return Content(sb.ToString(), "text/html; charset=utf-8");
    }

    // ---- Thống kê / báo cáo ----
    [HttpGet("stats")]
    public async Task<IActionResult> Stats(DateTime? from, DateTime? to)
    {
        var f = (from ?? DateTime.UtcNow.AddDays(-30)).ToUniversalTime();
        var t = (to ?? DateTime.UtcNow.AddDays(1)).ToUniversalTime();
        var p = new { f, t, paid = Paid };
        using var c = db.Create();
        return Ok(new
        {
            summary = await c.RowAsync(@"SELECT COUNT(*)::int AS orders, COALESCE(SUM(total_amount),0) AS revenue
                       FROM orders WHERE order_status=ANY(@paid) AND created_at>=@f AND created_at<@t", p),
            byStatus = await c.RowsAsync(@"SELECT order_status, COUNT(*)::int AS orders FROM orders
                       WHERE created_at>=@f AND created_at<@t GROUP BY order_status", p),
            revenueByDay = await c.RowsAsync(@"SELECT created_at::date AS day, COUNT(*)::int AS orders, SUM(total_amount) AS revenue
                       FROM orders WHERE order_status=ANY(@paid) AND created_at>=@f AND created_at<@t
                       GROUP BY 1 ORDER BY 1", p),
            topProducts = await c.RowsAsync(@"SELECT oi.product_id, oi.product_name, SUM(oi.quantity)::int AS qty, SUM(oi.line_total) AS revenue
                       FROM order_items oi JOIN orders o USING(order_id)
                       WHERE o.order_status=ANY(@paid) AND o.created_at>=@f AND o.created_at<@t
                       GROUP BY 1,2 ORDER BY qty DESC LIMIT 10", p),
            revenueByCategory = await c.RowsAsync(@"SELECT cat.name AS category, SUM(oi.line_total) AS revenue
                       FROM order_items oi JOIN orders o USING(order_id) JOIN products pr USING(product_id)
                       JOIN categories cat ON cat.category_id=pr.category_id
                       WHERE o.order_status=ANY(@paid) AND o.created_at>=@f AND o.created_at<@t GROUP BY 1 ORDER BY 2 DESC", p),
            inventory = await c.RowsAsync("SELECT status, COUNT(*)::int AS products FROM products GROUP BY status")
        });
    }

    // Báo cáo CSV (mở bằng Excel)
    [HttpGet("reports/sales.csv")]
    public async Task<IActionResult> SalesCsv(DateTime? from, DateTime? to)
    {
        var f = (from ?? DateTime.UtcNow.AddDays(-30)).ToUniversalTime();
        var t = (to ?? DateTime.UtcNow.AddDays(1)).ToUniversalTime();
        using var c = db.Create();
        var rows = await c.RowsAsync(@"SELECT order_code, created_at, receiver_name, order_status, total_amount
                                       FROM orders WHERE created_at>=@f AND created_at<@t ORDER BY created_at", new { f, t });
        var sb = new StringBuilder("Mã đơn,Ngày,Người nhận,Trạng thái,Tổng tiền\n");
        foreach (var r in rows)
            sb.Append($"{r["order_code"]},{((DateTime)r["created_at"]).ToLocalTime():yyyy-MM-dd HH:mm},\"{r["receiver_name"]}\",{r["order_status"]},{r["total_amount"]:0}\n");
        return File(Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(sb.ToString())).ToArray(), "text/csv", "bao-cao-doanh-thu.csv");
    }

    [HttpGet("users")]
    public async Task<IActionResult> Users()
    { using var c = db.Create(); return Ok(await c.RowsAsync("SELECT user_id,username,email,full_name,phone,role,is_active,created_at FROM users ORDER BY user_id")); }
}
