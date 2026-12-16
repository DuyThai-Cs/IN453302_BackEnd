using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace MtkApi.Controllers;

public record ProductReq(int CategoryId, string Sku, string Name, string? Description, decimal Price,
                         string? ConditionNote, string? ImageUrl, string? Status);
public record ReviewReq(int Rating, string? Comment);

[ApiController]
public class CatalogController(Db db) : ControllerBase
{
    const string ProductSelect = @"
        SELECT p.product_id, p.category_id, c.name AS category_name, p.sku, p.name, p.description, p.price,
               p.condition_note, p.image_url, p.status, p.created_at, p.updated_at,
               (SELECT AVG(rating)::float8 FROM reviews r WHERE r.product_id=p.product_id) AS avg_rating,
               (SELECT COUNT(*)::int FROM reviews r WHERE r.product_id=p.product_id) AS review_count
        FROM products p JOIN categories c ON c.category_id=p.category_id";

    [HttpGet("api/categories")]
    public async Task<IActionResult> Categories()
    { using var c = db.Create(); return Ok(await c.RowsAsync("SELECT * FROM categories ORDER BY category_id")); }

    // Tìm kiếm + lọc + phân trang. status: "còn hàng" | "hết hàng"
    [HttpGet("api/products")]
    public async Task<IActionResult> List(string? q, int? categoryId, string? status, int page = 1, int size = 12)
    {
        page = Math.Max(page, 1); size = Math.Clamp(size, 1, 100);
        const string where = @" WHERE (@q::text IS NULL OR p.name ILIKE '%'||@q||'%' OR p.sku ILIKE '%'||@q||'%')
                               AND (@cat::int IS NULL OR p.category_id=@cat)
                               AND (@st::text IS NULL OR p.status=@st)";
        var prm = new { q, cat = categoryId, st = status, size, off = (page - 1) * size };
        using var c = db.Create();
        var total = await c.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM products p" + where, prm);
        var items = await c.RowsAsync(ProductSelect + where + " ORDER BY p.created_at DESC LIMIT @size OFFSET @off", prm);
        return Ok(new { total, page, size, items });
    }

    [HttpGet("api/products/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        using var c = db.Create();
        var p = await c.RowAsync(ProductSelect + " WHERE p.product_id=@id", new { id });
        return p is null ? NotFound() : Ok(p);
    }

    [Authorize(Roles = "admin"), HttpPost("api/admin/products")]
    public async Task<IActionResult> Create(ProductReq r)
    {
        if (!Valid(r, out var err)) return BadRequest(new { message = err });
        try
        {
            using var c = db.Create();
            var id = await c.ExecuteScalarAsync<int>(
                @"INSERT INTO products(category_id,sku,name,description,price,condition_note,image_url,status,created_by)
                  VALUES(@CategoryId,@Sku,@Name,@Description,@Price,@ConditionNote,@ImageUrl,COALESCE(@Status,'còn hàng'),@by)
                  RETURNING product_id", new { r.CategoryId, r.Sku, r.Name, r.Description, r.Price, r.ConditionNote, r.ImageUrl, r.Status, by = this.Uid() });
            return CreatedAtAction(nameof(Get), new { id }, new { productId = id });
        }
        catch (PostgresException e) when (e.SqlState == "23505") { return Conflict(new { message = "SKU đã tồn tại" }); }
        catch (PostgresException e) when (e.SqlState == "23503") { return BadRequest(new { message = "Danh mục không tồn tại" }); }
    }

    [Authorize(Roles = "admin"), HttpPut("api/admin/products/{id:int}")]
    public async Task<IActionResult> Update(int id, ProductReq r)
    {
        if (!Valid(r, out var err)) return BadRequest(new { message = err });
        try
        {
            using var c = db.Create();
            var n = await c.ExecuteAsync(
                @"UPDATE products SET category_id=@CategoryId, sku=@Sku, name=@Name, description=@Description, price=@Price,
                  condition_note=@ConditionNote, image_url=@ImageUrl, status=COALESCE(@Status,status) WHERE product_id=@id",
                new { r.CategoryId, r.Sku, r.Name, r.Description, r.Price, r.ConditionNote, r.ImageUrl, r.Status, id });
            return n == 0 ? NotFound() : Ok(new { message = "Đã cập nhật" });
        }
        catch (PostgresException e) when (e.SqlState == "23505") { return Conflict(new { message = "SKU đã tồn tại" }); }
    }

    [Authorize(Roles = "admin"), HttpDelete("api/admin/products/{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            using var c = db.Create();
            return await c.ExecuteAsync("DELETE FROM products WHERE product_id=@id", new { id }) == 0 ? NotFound() : NoContent();
        }
        catch (PostgresException e) when (e.SqlState == "23503")
        { return Conflict(new { message = "Sản phẩm đã có trong giỏ/đơn hàng, không thể xóa. Hãy đổi trạng thái 'hết hàng'." }); }
    }

    // ---- Đánh giá ----
    [HttpGet("api/products/{id:int}/reviews")]
    public async Task<IActionResult> Reviews(int id)
    {
        using var c = db.Create();
        return Ok(await c.RowsAsync(@"SELECT r.review_id, r.rating, r.comment, r.created_at, u.full_name
                                      FROM reviews r JOIN users u USING(user_id)
                                      WHERE r.product_id=@id ORDER BY r.created_at DESC", new { id }));
    }

    // Chỉ khách đã mua (đơn đã thanh toán trở lên) mới được đánh giá; 1 người / 1 sản phẩm (sửa = ghi đè)
    [Authorize(Roles = "customer"), HttpPost("api/products/{id:int}/reviews")]
    public async Task<IActionResult> Review(int id, ReviewReq r)
    {
        if (r.Rating is < 1 or > 5) return BadRequest(new { message = "Rating từ 1 đến 5" });
        using var c = db.Create();
        var bought = await c.ExecuteScalarAsync<bool>(
            @"SELECT EXISTS(SELECT 1 FROM order_items oi JOIN orders o USING(order_id)
              WHERE o.user_id=@u AND oi.product_id=@id AND o.order_status IN ('paid','shipping','completed'))",
            new { u = this.Uid(), id });
        if (!bought) return StatusCode(403, new { message = "Chỉ đánh giá được sản phẩm đã mua và thanh toán" });
        await c.ExecuteAsync(
            @"INSERT INTO reviews(product_id,user_id,rating,comment) VALUES(@id,@u,@Rating,@Comment)
              ON CONFLICT (user_id,product_id) DO UPDATE SET rating=EXCLUDED.rating, comment=EXCLUDED.comment, created_at=NOW()",
            new { id, u = this.Uid(), r.Rating, r.Comment });
        return Ok(new { message = "Đã gửi đánh giá" });
    }

    static bool Valid(ProductReq r, out string err)
    {
        err = "";
        if (string.IsNullOrWhiteSpace(r.Sku) || string.IsNullOrWhiteSpace(r.Name)) err = "SKU và tên là bắt buộc";
        else if (r.Price < 0) err = "Giá không hợp lệ";
        else if (r.Status is not null && r.Status is not ("còn hàng" or "hết hàng")) err = "Trạng thái: 'còn hàng' hoặc 'hết hàng'";
        return err == "";
    }
}
