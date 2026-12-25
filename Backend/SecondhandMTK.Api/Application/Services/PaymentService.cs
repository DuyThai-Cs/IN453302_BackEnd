using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Common;
using MtkApi.Domain.Entities;
using MtkApi.Domain.Exceptions;

namespace MtkApi.Application.Services;

public sealed class PaymentService(
    IUnitOfWork uow,
    IOrderRepository orders,
    IPaymentRepository payments,
    IProductRepository products,
    IQrPaymentService qrService,
    PaymentOptions options) : IPaymentService
{
    public async Task<IDictionary<string, object>> GetPaymentStatusAsync(int orderId, int userId, bool isAdmin)
    {
        var allowed = isAdmin || await orders.ExistsForUserAsync(orderId, userId);
        if (!allowed)
            throw new ForbiddenException("Không có quyền xem thanh toán đơn hàng này");

        await payments.ExpireOverdueByOrderAsync(orderId);
        return await payments.GetLatestRawByOrderAsync(orderId)
            ?? throw new NotFoundException("Không tìm thấy giao dịch thanh toán");
    }

    public async Task<QrIssuedResult> ReissueQrAsync(int orderId, int userId)
    {
        await uow.BeginTransactionAsync();

        var order = await orders.LockByIdAndUserAsync(orderId, userId, uow)
            ?? throw new NotFoundException("Không tìm thấy đơn hàng");

        if (!order.IsPendingPayment())
            throw new ConflictException("Đơn không còn ở trạng thái chờ thanh toán");

        await payments.ExpirePendingByOrderAsync(orderId, uow);
        var qr = qrService.Issue(order.OrderCode, order.TotalAmount);
        var payment = QrPayment.Create(orderId, qr.Payload, order.TotalAmount, qr.ExpiresAt, DateTime.UtcNow);
        await payments.CreateAsync(payment, uow);

        await uow.CommitAsync();
        return qr;
    }

    public async Task<ConfirmPaymentResult> ConfirmWebhookAsync(ConfirmPaymentRequest req, string? webhookSecret)
    {
        if (webhookSecret != options.WebhookSecret)
            throw new UnauthorizedDomainException("Sai webhook secret");

        if (string.IsNullOrEmpty(req.QrPayload) || !qrService.Verify(req.QrPayload))
            throw new ValidationException("Mã QR không hợp lệ");

        await uow.BeginTransactionAsync();

        var payment = await payments.LockByPayloadAsync(req.QrPayload, uow)
            ?? throw new ValidationException("Mã QR không tồn tại");

        if (payment.IsPaid())
            return new ConfirmPaymentResult("Đơn đã được thanh toán trước đó");

        if (!payment.IsPending())
            throw new ConflictException("Mã QR không còn hiệu lực");

        var now = DateTime.UtcNow;
        if (payment.IsExpiredAt(now))
        {
            payment.MarkExpired();
            await payments.MarkExpiredAsync(payment.QrPaymentId, uow);
            await uow.CommitAsync();
            throw new GoneException("Mã QR đã hết hạn, vui lòng tạo mã mới");
        }

        var order = await orders.LockByIdAsync(payment.OrderId, uow)
            ?? throw new ConflictException("Đơn không còn ở trạng thái chờ thanh toán");
        order.MarkPaid();

        var stockStatuses = await products.LockStatusesByOrderIdAsync(payment.OrderId, uow);
        if (stockStatuses.Any(s => s != DomainConstants.ProductInStock))
            throw new ConflictException("Sản phẩm trong đơn đã bán cho người khác");

        payment.MarkPaid(now);
        await payments.MarkPaidAsync(payment.QrPaymentId, uow);
        await orders.UpdateStatusAsync(payment.OrderId, DomainConstants.OrderPaid, uow);
        await products.UpdateStatusByOrderIdAsync(payment.OrderId, DomainConstants.ProductOutOfStock, uow);

        await uow.CommitAsync();
        return new ConfirmPaymentResult("Thanh toán thành công", payment.OrderId);
    }
}
