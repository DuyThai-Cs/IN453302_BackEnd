namespace MtkApi.Application.DTOs;

// ===== Auth DTOs =====
public record RegisterRequest(string Username, string Email, string Password, string FullName, string? Phone, string? DefaultAddress);
public record LoginRequest(string UserOrEmail, string Password);
public record ProfileRequest(string FullName, string? Phone, string? DefaultAddress);
public record ChangePasswordRequest(string OldPassword, string NewPassword);
public record ForgotPasswordRequest(string Email);
public record ResetPasswordRequest(string Email, string Code, string NewPassword);
public record LoginResult(string Token, string Role, string FullName);

// ===== Catalog & Review DTOs =====
public record ProductRequest(
    int CategoryId,
    string Sku,
    string Name,
    string? Description,
    decimal Price,
    string? ConditionNote,
    string? ImageUrl,
    string? Status);

public record ProductQuery(string? Q, int? CategoryId, string? Status, int Page = 1, int Size = 12);
public record PagedResult<T>(int Total, int Page, int Size, IReadOnlyList<T> Items);
public record ReviewRequest(int Rating, string? Comment);

// ===== Cart DTOs =====
public record CartAddRequest(int ProductId, int Quantity = 1);
public record CartQtyRequest(int Quantity);
public record CartResult(IReadOnlyList<IDictionary<string, object>> Items, decimal Total);

// ===== Order & Payment DTOs =====
public class OrderLineRequest
{
    public int ProductId { get; set; }
    public int Quantity { get; set; } = 1;
}

public record CheckoutRequest(
    string ReceiverName,
    string ReceiverPhone,
    string ShippingAddress,
    string? Note,
    List<OrderLineRequest>? Items);

public record QrIssuedResult(string Payload, DateTime ExpiresAt);
public record CheckoutResult(int OrderId, string OrderCode, decimal Total, QrIssuedResult Qr);
public record OrderDetailResult(IDictionary<string, object> Order, IReadOnlyList<IDictionary<string, object>> Items);
public record ConfirmPaymentRequest(string QrPayload);
public record ConfirmPaymentResult(string Message, int? OrderId = null);

// ===== Admin DTOs =====
public record UpdateOrderStatusRequest(string Status);
public record InvoiceResult(IDictionary<string, object> Order, IReadOnlyList<IDictionary<string, object>> Items);
public record SalesReportResult(byte[] Content, string ContentType, string FileName);

public record AdminStatsResult(
    IDictionary<string, object>? Summary,
    IReadOnlyList<IDictionary<string, object>> ByStatus,
    IReadOnlyList<IDictionary<string, object>> RevenueByDay,
    IReadOnlyList<IDictionary<string, object>> TopProducts,
    IReadOnlyList<IDictionary<string, object>> RevenueByCategory,
    IReadOnlyList<IDictionary<string, object>> Inventory);
