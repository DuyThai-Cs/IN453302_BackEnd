using MtkApi.Domain.Common;
using MtkApi.Domain.Exceptions;

namespace MtkApi.Domain.Entities;

public class Order
{
    public int OrderId { get; set; }
    public string OrderCode { get; set; } = string.Empty;
    public int UserId { get; set; }
    public string ReceiverName { get; set; } = string.Empty;
    public string ReceiverPhone { get; set; } = string.Empty;
    public string ShippingAddress { get; set; } = string.Empty;
    public string? Note { get; set; }
    public decimal TotalAmount { get; set; }
    public string OrderStatus { get; set; } = DomainConstants.OrderPendingPayment;
    public DateTime CreatedAt { get; set; }
    public List<OrderItem> Items { get; set; } = [];

    public static Order Create(
        int userId,
        string receiverName,
        string receiverPhone,
        string shippingAddress,
        string? note,
        IReadOnlyCollection<(Product Product, int Quantity)> lines,
        DateTime utcNow)
    {
        if (string.IsNullOrWhiteSpace(receiverName)
            || string.IsNullOrWhiteSpace(receiverPhone)
            || string.IsNullOrWhiteSpace(shippingAddress))
            throw new ValidationException("Vui lòng nhập đầy đủ thông tin giao hàng");

        if (lines.Count == 0)
            throw new ValidationException("Chưa chọn sản phẩm / giỏ hàng trống");

        var items = new List<OrderItem>(lines.Count);
        foreach (var (product, quantity) in lines)
        {
            if (quantity <= 0)
                throw new ValidationException("Số lượng phải > 0");
            product.EnsureAvailable();
            items.Add(new OrderItem
            {
                ProductId = product.ProductId,
                ProductName = product.Name,
                UnitPrice = product.Price,
                Quantity = quantity
            });
        }

        return new Order
        {
            OrderCode = $"MTK{utcNow:yyMMddHHmmss}{Random.Shared.Next(100, 999)}",
            UserId = userId,
            ReceiverName = receiverName,
            ReceiverPhone = receiverPhone,
            ShippingAddress = shippingAddress,
            Note = note,
            TotalAmount = items.Sum(i => i.LineTotal),
            OrderStatus = DomainConstants.OrderPendingPayment,
            CreatedAt = utcNow,
            Items = items
        };
    }

    public bool IsPendingPayment() => OrderStatus == DomainConstants.OrderPendingPayment;

    public bool CanBeViewedBy(int userId, bool isAdmin) => isAdmin || UserId == userId;

    public bool CanAdminTransitionTo(string nextStatus) => nextStatus switch
    {
        DomainConstants.OrderCancelled => OrderStatus is DomainConstants.OrderPendingPayment or DomainConstants.OrderPaid,
        DomainConstants.OrderShipping or DomainConstants.OrderCompleted => OrderStatus is DomainConstants.OrderPaid or DomainConstants.OrderShipping,
        _ => false
    };

    public void MarkPaid()
    {
        if (!IsPendingPayment())
            throw new ConflictException("Đơn không còn ở trạng thái chờ thanh toán");
        OrderStatus = DomainConstants.OrderPaid;
    }

    public void TransitionByAdmin(string nextStatus)
    {
        if (nextStatus is not (DomainConstants.OrderShipping or DomainConstants.OrderCompleted or DomainConstants.OrderCancelled))
            throw new ValidationException("Chỉ đặt được: shipping | completed | cancelled");

        if (!CanAdminTransitionTo(nextStatus))
            throw new ConflictException("Chuyển trạng thái không hợp lệ");

        OrderStatus = nextStatus;
    }
}

public class OrderItem
{
    public int OrderItemId { get; set; }
    public int OrderId { get; set; }
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
    public decimal LineTotal => UnitPrice * Quantity;
}
