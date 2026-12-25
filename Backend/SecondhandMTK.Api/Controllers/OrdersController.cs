using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Common;
using MtkApi.Extensions;

namespace MtkApi.Controllers;

[ApiController, Authorize, Route("api/orders")]
public class OrdersController(IOrderService orderService) : ControllerBase
{
    [Authorize(Roles = DomainConstants.RoleCustomer), HttpPost]
    public async Task<IActionResult> Create(CheckoutRequest r)
        => Ok(await orderService.CheckoutAsync(this.UserId(), r));

    [HttpGet]
    public async Task<IActionResult> Mine()
        => Ok(await orderService.GetMyOrdersAsync(this.UserId()));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Detail(int id)
        => Ok(await orderService.GetOrderDetailAsync(id, this.UserId(), this.IsAdmin()));

    [Authorize(Roles = DomainConstants.RoleCustomer), HttpPost("{id:int}/cancel")]
    public async Task<IActionResult> Cancel(int id)
    {
        await orderService.CancelOrderAsync(id, this.UserId());
        return Ok(new { message = "Đã hủy đơn" });
    }
}
