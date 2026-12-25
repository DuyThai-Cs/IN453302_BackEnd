using System.Data;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Entities;

namespace MtkApi.Application.Abstractions;

public interface IDbConnectionFactory
{
    IDbConnection CreateConnection();
}

/// <summary>
/// Unit of Work quản lý connection + transaction dùng chung cho các thao tác nhiều bước (checkout, thanh toán, hủy đơn...).
/// </summary>
public interface IUnitOfWork : IAsyncDisposable
{
    IDbConnection Connection { get; }
    IDbTransaction? Transaction { get; }
    Task BeginTransactionAsync(CancellationToken ct = default);
    Task CommitAsync(CancellationToken ct = default);
    Task RollbackAsync(CancellationToken ct = default);
}

public interface IUserRepository
{
    Task<int> CreateAsync(User user);
    Task<User?> FindByUsernameOrEmailAsync(string userOrEmail);
    Task<User?> FindActiveByEmailAsync(string email);
    Task<IDictionary<string, object>?> GetProfileAsync(int userId);
    Task<string?> GetPasswordHashAsync(int userId);
    Task UpdateProfileAsync(int userId, string fullName, string? phone, string? defaultAddress);
    Task UpdatePasswordHashAsync(int userId, string passwordHash);
    Task<IReadOnlyList<IDictionary<string, object>>> ListForAdminAsync();
}

public interface IPasswordResetRepository
{
    Task<int> CountRecentAsync(int userId, int withinSeconds);
    Task ReplaceCodeAsync(int userId, string codeHash, int expiresInMinutes);
    Task<PasswordReset?> GetLatestActiveAsync(int userId);
    Task IncrementAttemptsAsync(int resetId);
    Task DeleteByUserIdAsync(int userId);
}

public interface ICategoryRepository
{
    Task<IReadOnlyList<IDictionary<string, object>>> GetAllAsync();
}

public interface IProductRepository
{
    Task<(int Total, IReadOnlyList<IDictionary<string, object>> Items)> SearchAsync(ProductQuery query);
    Task<IDictionary<string, object>?> GetByIdAsync(int productId);
    Task<string?> GetStatusAsync(int productId);
    Task<Dictionary<int, Product>> LockByIdsAsync(int[] productIds, IUnitOfWork uow);
    Task<IReadOnlyList<string>> LockStatusesByOrderIdAsync(int orderId, IUnitOfWork uow);
    Task<int> CreateAsync(ProductRequest req, int createdBy);
    Task<int> UpdateAsync(int productId, ProductRequest req);
    Task<int> DeleteAsync(int productId);
    Task UpdateStatusByOrderIdAsync(int orderId, string status, IUnitOfWork uow);
}

public interface ICartRepository
{
    Task<IReadOnlyList<IDictionary<string, object>>> GetItemsWithProductAsync(int userId);
    Task<IReadOnlyList<OrderLineRequest>> GetLinesForCheckoutAsync(int userId, IUnitOfWork uow);
    Task UpsertItemAsync(int userId, int productId, int quantity);
    Task<int> UpdateQuantityAsync(int userId, int productId, int quantity);
    Task RemoveItemAsync(int userId, int productId);
    Task ClearAsync(int userId);
    Task RemoveProductsAsync(int userId, int[] productIds, IUnitOfWork uow);
}

public interface IOrderRepository
{
    Task<int> CreateAsync(Order order, IUnitOfWork uow);
    Task<IReadOnlyList<IDictionary<string, object>>> GetByUserIdAsync(int userId);
    Task<IDictionary<string, object>?> GetRawByIdAsync(int orderId);
    Task<IReadOnlyList<IDictionary<string, object>>> GetItemsRawAsync(int orderId);
    Task<Order?> LockByIdAsync(int orderId, IUnitOfWork uow);
    Task<Order?> LockByIdAndUserAsync(int orderId, int userId, IUnitOfWork uow);
    Task<int> CancelPendingByCustomerAsync(int orderId, int userId, IUnitOfWork uow);
    Task UpdateStatusAsync(int orderId, string status, IUnitOfWork uow);
    Task<bool> ExistsForUserAsync(int orderId, int userId);
    Task<bool> HasCustomerPurchasedProductAsync(int userId, int productId);
}

public interface IPaymentRepository
{
    Task ExpireOverdueByOrderAsync(int orderId);
    Task ExpirePendingByOrderAsync(int orderId, IUnitOfWork uow);
    Task FailPendingByOrderAsync(int orderId, IUnitOfWork uow);
    Task<IDictionary<string, object>?> GetLatestRawByOrderAsync(int orderId);
    Task<QrPayment?> LockByPayloadAsync(string qrPayload, IUnitOfWork uow);
    Task CreateAsync(QrPayment payment, IUnitOfWork uow);
    Task MarkExpiredAsync(int qrPaymentId, IUnitOfWork uow);
    Task MarkPaidAsync(int qrPaymentId, IUnitOfWork uow);
}

public interface IReviewRepository
{
    Task<IReadOnlyList<IDictionary<string, object>>> GetByProductIdAsync(int productId);
    Task UpsertAsync(Review review);
}

public interface IAdminReportRepository
{
    Task<IReadOnlyList<IDictionary<string, object>>> GetInvoiceSummariesAsync(string? status, DateTime? from, DateTime? to);
    Task<IDictionary<string, object>?> GetOrderWithCustomerNameAsync(int orderId);
    Task<AdminStatsResult> GetStatsAsync(DateTime from, DateTime to);
    Task<IReadOnlyList<IDictionary<string, object>>> GetSalesRowsAsync(DateTime from, DateTime to);
}
