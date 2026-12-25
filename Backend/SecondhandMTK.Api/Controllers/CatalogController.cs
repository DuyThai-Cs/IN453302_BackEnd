using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Common;
using MtkApi.Extensions;

namespace MtkApi.Controllers;

[ApiController]
public class CatalogController(ICatalogService catalogService) : ControllerBase
{
    [HttpGet("api/categories")]
    public async Task<IActionResult> Categories()
        => Ok(await catalogService.GetCategoriesAsync());

    [HttpGet("api/products")]
    public async Task<IActionResult> List(string? q, int? categoryId, string? status, int page = 1, int size = 12)
        => Ok(await catalogService.SearchProductsAsync(new ProductQuery(q, categoryId, status, page, size)));

    [HttpGet("api/products/{id:int}")]
    public async Task<IActionResult> Get(int id)
        => Ok(await catalogService.GetProductAsync(id));

    [Authorize(Roles = DomainConstants.RoleAdmin), HttpPost("api/admin/products")]
    public async Task<IActionResult> Create(ProductRequest r)
    {
        var id = await catalogService.CreateProductAsync(r, this.UserId());
        return CreatedAtAction(nameof(Get), new { id }, new { productId = id });
    }

    [Authorize(Roles = DomainConstants.RoleAdmin), HttpPut("api/admin/products/{id:int}")]
    public async Task<IActionResult> Update(int id, ProductRequest r)
    {
        await catalogService.UpdateProductAsync(id, r);
        return Ok(new { message = "Đã cập nhật" });
    }

    [Authorize(Roles = DomainConstants.RoleAdmin), HttpDelete("api/admin/products/{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await catalogService.DeleteProductAsync(id);
        return NoContent();
    }

    [HttpGet("api/products/{id:int}/reviews")]
    public async Task<IActionResult> Reviews(int id)
        => Ok(await catalogService.GetReviewsAsync(id));

    [Authorize(Roles = DomainConstants.RoleCustomer), HttpPost("api/products/{id:int}/reviews")]
    public async Task<IActionResult> Review(int id, ReviewRequest r)
    {
        await catalogService.SubmitReviewAsync(id, this.UserId(), r);
        return Ok(new { message = "Đã gửi đánh giá" });
    }
}
