namespace MtkApi.Domain.Common;

public static class DomainConstants
{
    public const string RoleAdmin = "admin";
    public const string RoleCustomer = "customer";

    public const string ProductInStock = "còn hàng";
    public const string ProductOutOfStock = "hết hàng";

    public const string OrderPendingPayment = "pending_payment";
    public const string OrderPaid = "paid";
    public const string OrderShipping = "shipping";
    public const string OrderCompleted = "completed";
    public const string OrderCancelled = "cancelled";

    public static readonly string[] PaidOrderStatuses = [OrderPaid, OrderShipping, OrderCompleted];

    public const string PaymentPending = "pending";
    public const string PaymentPaid = "paid";
    public const string PaymentExpired = "expired";
    public const string PaymentFailed = "failed";

    public const int MinPasswordLength = 6;
    public const int MaxResetAttempts = 5;
    public const int ResetCodeCooldownSeconds = 60;
    public const int ResetCodeLifetimeMinutes = 10;
}
