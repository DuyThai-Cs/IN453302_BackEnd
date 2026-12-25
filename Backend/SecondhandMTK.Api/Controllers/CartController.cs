using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Common;
using MtkApi.Extensions;

namespace MtkApi.Controllers;

[ApiController, Authorize(Roles = DomainConstants.RoleCustomer), Route("api/cart")]
public class CartController(ICartService cartService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
        => Ok(await cartService.GetCartAsync(this.UserId()));

    [HttpPost]
    public async Task<IActionResult> Add(CartAddRequest r)
    {
        await cartService.AddItemAsync(this.UserId(), r);
        return Ok(new { message = "Đã thêm vào giỏ" });
    }

    [HttpPut("{productId:int}")]
    public async Task<IActionResult> SetQty(int productId, CartQtyRequest r)
    {
        await cartService.UpdateQuantityAsync(this.UserId(), productId, r);
        return Ok(new { message = "Đã cập nhật giỏ" });
    }

    [HttpDelete("{productId:int}")]
    public async Task<IActionResult> Remove(int productId)
    {
        await cartService.RemoveItemAsync(this.UserId(), productId);
        return NoContent();
    }

    [HttpDelete]
    public async Task<IActionResult> Clear()
    {
        await cartService.ClearCartAsync(this.UserId());
        return NoContent();
    }
}
