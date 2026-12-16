using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MtkApi.Controllers;

public record CartAddReq(int ProductId, int Quantity = 1);
public record CartQtyReq(int Quantity);

[ApiController, Authorize(Roles = "customer"), Route("api/cart")]
public class CartController(Db db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        using var c = db.Create();
        var items = await c.RowsAsync(
            @"SELECT ci.cart_item_id, ci.product_id, p.name, p.image_url, p.price, p.status, ci.quantity,
                     (p.price*ci.quantity) AS line_total
              FROM cart_items ci JOIN products p USING(product_id) WHERE ci.user_id=@u ORDER BY ci.added_at DESC",
            new { u = this.Uid() });
        var total = items.Where(i => (string)i["status"] == "còn hàng").Sum(i => (decimal)i["line_total"]);
        return Ok(new { items, total });
    }

    [HttpPost]
    public async Task<IActionResult> Add(CartAddReq r)
    {
        if (r.Quantity <= 0) return BadRequest(new { message = "Số lượng phải > 0" });
        using var c = db.Create();
        var st = await c.ExecuteScalarAsync<string?>("SELECT status FROM products WHERE product_id=@id", new { id = r.ProductId });
        if (st is null) return NotFound(new { message = "Sản phẩm không tồn tại" });
        if (st != "còn hàng") return Conflict(new { message = "Sản phẩm đã hết hàng" });
        await c.ExecuteAsync(
            @"INSERT INTO cart_items(user_id,product_id,quantity) VALUES(@u,@p,@q)
              ON CONFLICT (user_id,product_id) DO UPDATE SET quantity=cart_items.quantity+EXCLUDED.quantity",
            new { u = this.Uid(), p = r.ProductId, q = r.Quantity });
        return Ok(new { message = "Đã thêm vào giỏ" });
    }

    [HttpPut("{productId:int}")]
    public async Task<IActionResult> SetQty(int productId, CartQtyReq r)
    {
        using var c = db.Create();
        if (r.Quantity <= 0)
            await c.ExecuteAsync("DELETE FROM cart_items WHERE user_id=@u AND product_id=@p", new { u = this.Uid(), p = productId });
        else if (await c.ExecuteAsync("UPDATE cart_items SET quantity=@q WHERE user_id=@u AND product_id=@p",
                     new { q = r.Quantity, u = this.Uid(), p = productId }) == 0) return NotFound();
        return Ok(new { message = "Đã cập nhật giỏ" });
    }

    [HttpDelete("{productId:int}")]
    public async Task<IActionResult> Remove(int productId)
    {
        using var c = db.Create();
        await c.ExecuteAsync("DELETE FROM cart_items WHERE user_id=@u AND product_id=@p", new { u = this.Uid(), p = productId });
        return NoContent();
    }

    [HttpDelete]
    public async Task<IActionResult> Clear()
    {
        using var c = db.Create();
        await c.ExecuteAsync("DELETE FROM cart_items WHERE user_id=@u", new { u = this.Uid() });
        return NoContent();
    }
}
