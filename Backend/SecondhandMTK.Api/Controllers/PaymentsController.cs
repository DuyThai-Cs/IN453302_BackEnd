using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Common;
using MtkApi.Extensions;

namespace MtkApi.Controllers;

[ApiController, Route("api/payments")]
public class PaymentsController(IPaymentService paymentService) : ControllerBase
{
    [Authorize, HttpGet("orders/{orderId:int}")]
    public async Task<IActionResult> Status(int orderId)
        => Ok(await paymentService.GetPaymentStatusAsync(orderId, this.UserId(), this.IsAdmin()));

    [Authorize(Roles = DomainConstants.RoleCustomer), HttpPost("orders/{orderId:int}/qr")]
    public async Task<IActionResult> Reissue(int orderId)
        => Ok(await paymentService.ReissueQrAsync(orderId, this.UserId()));

    [AllowAnonymous, HttpPost("confirm")]
    public async Task<IActionResult> Confirm(ConfirmPaymentRequest r, [FromHeader(Name = "X-Webhook-Secret")] string? secret)
    {
        var result = await paymentService.ConfirmWebhookAsync(r, secret);
        return result.OrderId.HasValue
            ? Ok(new { message = result.Message, orderId = result.OrderId.Value })
            : Ok(new { message = result.Message });
    }
}
