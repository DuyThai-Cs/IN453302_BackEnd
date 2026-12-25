using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Entities;
using MtkApi.Domain.Exceptions;

namespace MtkApi.Application.Services;

public sealed class OrderService(
    IUnitOfWork uow,
    IOrderRepository orders,
    ICartRepository cart,
    IProductRepository products,
    IPaymentRepository payments,
    IQrPaymentService qrService) : IOrderService
{
    public async Task<CheckoutResult> CheckoutAsync(int userId, CheckoutRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.ReceiverName)
            || string.IsNullOrWhiteSpace(req.ReceiverPhone)
            || string.IsNullOrWhiteSpace(req.ShippingAddress))
            throw new ValidationException("Vui lòng nhập đầy đủ thông tin giao hàng");

        await uow.BeginTransactionAsync();

        var rawLines = req.Items is { Count: > 0 }
            ? req.Items
            : (await cart.GetLinesForCheckoutAsync(userId, uow)).ToList();

        if (rawLines.Count == 0)
            throw new ValidationException("Chưa chọn sản phẩm / giỏ hàng trống");

        var mergedLines = rawLines
            .GroupBy(l => l.ProductId)
            .Select(g => new OrderLineRequest { ProductId = g.Key, Quantity = g.Sum(x => x.Quantity) })
            .ToList();

        if (mergedLines.Any(l => l.Quantity <= 0))
            throw new ValidationException("Số lượng phải > 0");

        var productIds = mergedLines.Select(l => l.ProductId).ToArray();
        var lockedProducts = await products.LockByIdsAsync(productIds, uow);

        var orderLines = new List<(Product Product, int Quantity)>(mergedLines.Count);
        foreach (var line in mergedLines)
        {
            if (!lockedProducts.TryGetValue(line.ProductId, out var product))
                throw new NotFoundException($"Sản phẩm {line.ProductId} không tồn tại");
            orderLines.Add((product, line.Quantity));
        }

        var now = DateTime.UtcNow;
        var order = Order.Create(userId, req.ReceiverName, req.ReceiverPhone, req.ShippingAddress, req.Note, orderLines, now);
        var orderId = await orders.CreateAsync(order, uow);

        await cart.RemoveProductsAsync(userId, productIds, uow);

        var qr = qrService.Issue(order.OrderCode, order.TotalAmount);
        var payment = QrPayment.Create(orderId, qr.Payload, order.TotalAmount, qr.ExpiresAt, now);
        await payments.CreateAsync(payment, uow);

        await uow.CommitAsync();
        return new CheckoutResult(orderId, order.OrderCode, order.TotalAmount, qr);
    }

    public Task<IReadOnlyList<IDictionary<string, object>>> GetMyOrdersAsync(int userId)
        => orders.GetByUserIdAsync(userId);

    public async Task<OrderDetailResult> GetOrderDetailAsync(int orderId, int userId, bool isAdmin)
    {
        var order = await orders.GetRawByIdAsync(orderId)
            ?? throw new NotFoundException("Không tìm thấy đơn hàng");

        var ownerId = (int)order["user_id"];
        if (!isAdmin && ownerId != userId)
            throw new ForbiddenException("Không có quyền xem đơn hàng này");

        var items = await orders.GetItemsRawAsync(orderId);
        return new OrderDetailResult(order, items);
    }

    public async Task CancelOrderAsync(int orderId, int userId)
    {
        await uow.BeginTransactionAsync();

        var affected = await orders.CancelPendingByCustomerAsync(orderId, userId, uow);
        if (affected == 0)
            throw new ConflictException("Chỉ hủy được đơn đang chờ thanh toán của bạn");

        await payments.FailPendingByOrderAsync(orderId, uow);
        await uow.CommitAsync();
    }
}
