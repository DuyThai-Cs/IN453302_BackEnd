using MtkApi.Application.DTOs;

namespace MtkApi.Application.Abstractions;

// ===== Infrastructure Services (DIP & ISP) =====
public interface ITokenService
{
    string Issue(int userId, string role, string fullName);
}

public interface IPasswordHasher
{
    string Hash(string plainPassword);
    bool Verify(string plainPassword, string hash);
}

public interface IQrPaymentService
{
    QrIssuedResult Issue(string orderCode, decimal amount);
    bool Verify(string payload);
}

public interface IEmailService
{
    Task SendAsync(string to, string subject, string htmlBody);
}

// ===== Strategy Interfaces (OCP) =====
public interface IInvoiceRenderer
{
    string RenderHtml(IDictionary<string, object> order, IReadOnlyList<IDictionary<string, object>> items);
}

public interface ISalesReportExporter
{
    string Format { get; }
    SalesReportResult Export(IReadOnlyList<IDictionary<string, object>> rows);
}

// ===== Application Use-Case Services =====
public interface IAuthService
{
    Task<int> RegisterAsync(RegisterRequest req);
    Task<LoginResult> LoginAsync(LoginRequest req);
    Task ForgotPasswordAsync(ForgotPasswordRequest req);
    Task ResetPasswordAsync(ResetPasswordRequest req);
    Task<IDictionary<string, object>?> GetProfileAsync(int userId);
    Task UpdateProfileAsync(int userId, ProfileRequest req);
    Task ChangePasswordAsync(int userId, ChangePasswordRequest req);
}

public interface ICatalogService
{
    Task<IReadOnlyList<IDictionary<string, object>>> GetCategoriesAsync();
    Task<PagedResult<IDictionary<string, object>>> SearchProductsAsync(ProductQuery query);
    Task<IDictionary<string, object>> GetProductAsync(int id);
    Task<int> CreateProductAsync(ProductRequest req, int adminUserId);
    Task UpdateProductAsync(int id, ProductRequest req);
    Task DeleteProductAsync(int id);
    Task<IReadOnlyList<IDictionary<string, object>>> GetReviewsAsync(int productId);
    Task SubmitReviewAsync(int productId, int userId, ReviewRequest req);
}

public interface ICartService
{
    Task<CartResult> GetCartAsync(int userId);
    Task AddItemAsync(int userId, CartAddRequest req);
    Task UpdateQuantityAsync(int userId, int productId, CartQtyRequest req);
    Task RemoveItemAsync(int userId, int productId);
    Task ClearCartAsync(int userId);
}

public interface IOrderService
{
    Task<CheckoutResult> CheckoutAsync(int userId, CheckoutRequest req);
    Task<IReadOnlyList<IDictionary<string, object>>> GetMyOrdersAsync(int userId);
    Task<OrderDetailResult> GetOrderDetailAsync(int orderId, int userId, bool isAdmin);
    Task CancelOrderAsync(int orderId, int userId);
}

public interface IPaymentService
{
    Task<IDictionary<string, object>> GetPaymentStatusAsync(int orderId, int userId, bool isAdmin);
    Task<QrIssuedResult> ReissueQrAsync(int orderId, int userId);
    Task<ConfirmPaymentResult> ConfirmWebhookAsync(ConfirmPaymentRequest req, string? webhookSecret);
}

public interface IAdminService
{
    Task<IReadOnlyList<IDictionary<string, object>>> GetOrdersAsync(string? status, DateTime? from, DateTime? to);
    Task UpdateOrderStatusAsync(int orderId, UpdateOrderStatusRequest req);
    Task<InvoiceResult> GetInvoiceAsync(int orderId);
    Task<string> RenderInvoiceHtmlAsync(int orderId);
    Task<AdminStatsResult> GetStatsAsync(DateTime? from, DateTime? to);
    Task<SalesReportResult> ExportSalesReportAsync(DateTime? from, DateTime? to);
    Task<IReadOnlyList<IDictionary<string, object>>> GetUsersAsync();
}
