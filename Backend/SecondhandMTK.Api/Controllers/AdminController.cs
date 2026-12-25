using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Common;

namespace MtkApi.Controllers;

[ApiController, Authorize(Roles = DomainConstants.RoleAdmin), Route("api/admin")]
public class AdminController(IAdminService adminService) : ControllerBase
{
    [HttpGet("orders")]
    public async Task<IActionResult> Orders(string? status, DateTime? from, DateTime? to)
        => Ok(await adminService.GetOrdersAsync(status, from, to));

    [HttpPut("orders/{id:int}/status")]
    public async Task<IActionResult> SetStatus(int id, UpdateOrderStatusRequest r)
    {
        await adminService.UpdateOrderStatusAsync(id, r);
        return Ok(new { message = "Đã cập nhật" });
    }

    [HttpGet("orders/{id:int}/invoice")]
    public async Task<IActionResult> Invoice(int id)
        => Ok(await adminService.GetInvoiceAsync(id));

    [HttpGet("orders/{id:int}/invoice.html")]
    public async Task<IActionResult> InvoiceHtml(int id)
        => Content(await adminService.RenderInvoiceHtmlAsync(id), "text/html; charset=utf-8");

    [HttpGet("stats")]
    public async Task<IActionResult> Stats(DateTime? from, DateTime? to)
        => Ok(await adminService.GetStatsAsync(from, to));

    [HttpGet("reports/sales.csv")]
    public async Task<IActionResult> SalesCsv(DateTime? from, DateTime? to)
    {
        var file = await adminService.ExportSalesReportAsync(from, to);
        return File(file.Content, file.ContentType, file.FileName);
    }

    [HttpGet("users")]
    public async Task<IActionResult> Users()
        => Ok(await adminService.GetUsersAsync());
}
