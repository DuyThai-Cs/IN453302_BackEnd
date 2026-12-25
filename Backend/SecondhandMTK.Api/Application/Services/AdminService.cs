using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Common;
using MtkApi.Domain.Exceptions;

namespace MtkApi.Application.Services;

public sealed class AdminService(
    IUnitOfWork uow,
    IAdminReportRepository reports,
    IOrderRepository orders,
    IPaymentRepository payments,
    IProductRepository products,
    IUserRepository users,
    IInvoiceRenderer invoiceRenderer,
    ISalesReportExporter reportExporter) : IAdminService
{
    public Task<IReadOnlyList<IDictionary<string, object>>> GetOrdersAsync(string? status, DateTime? from, DateTime? to)
        => reports.GetInvoiceSummariesAsync(status, from?.ToUniversalTime(), to?.ToUniversalTime());

    public async Task UpdateOrderStatusAsync(int orderId, UpdateOrderStatusRequest req)
    {
        if (req.Status is not (DomainConstants.OrderShipping or DomainConstants.OrderCompleted or DomainConstants.OrderCancelled))
            throw new ValidationException("Chỉ đặt được: shipping | completed | cancelled");

        await uow.BeginTransactionAsync();

        var order = await orders.LockByIdAsync(orderId, uow)
            ?? throw new ConflictException("Chuyển trạng thái không hợp lệ");

        var previousStatus = order.OrderStatus;
        order.TransitionByAdmin(req.Status);

        await orders.UpdateStatusAsync(orderId, order.OrderStatus, uow);

        if (order.OrderStatus == DomainConstants.OrderCancelled)
        {
            await payments.FailPendingByOrderAsync(orderId, uow);
            if (previousStatus == DomainConstants.OrderPaid)
                await products.UpdateStatusByOrderIdAsync(orderId, DomainConstants.ProductInStock, uow);
        }

        await uow.CommitAsync();
    }

    public async Task<InvoiceResult> GetInvoiceAsync(int orderId)
    {
        var order = await reports.GetOrderWithCustomerNameAsync(orderId)
            ?? throw new NotFoundException("Không tìm thấy đơn hàng");
        var items = await orders.GetItemsRawAsync(orderId);
        return new InvoiceResult(order, items);
    }

    public async Task<string> RenderInvoiceHtmlAsync(int orderId)
    {
        var order = await orders.GetRawByIdAsync(orderId)
            ?? throw new NotFoundException("Không tìm thấy đơn hàng");
        var items = await orders.GetItemsRawAsync(orderId);
        return invoiceRenderer.RenderHtml(order, items);
    }

    public Task<AdminStatsResult> GetStatsAsync(DateTime? from, DateTime? to)
    {
        var f = (from ?? DateTime.UtcNow.AddDays(-30)).ToUniversalTime();
        var t = (to ?? DateTime.UtcNow.AddDays(1)).ToUniversalTime();
        return reports.GetStatsAsync(f, t);
    }

    public async Task<SalesReportResult> ExportSalesReportAsync(DateTime? from, DateTime? to)
    {
        var f = (from ?? DateTime.UtcNow.AddDays(-30)).ToUniversalTime();
        var t = (to ?? DateTime.UtcNow.AddDays(1)).ToUniversalTime();
        var rows = await reports.GetSalesRowsAsync(f, t);
        return reportExporter.Export(rows);
    }

    public Task<IReadOnlyList<IDictionary<string, object>>> GetUsersAsync() => users.ListForAdminAsync();
}
