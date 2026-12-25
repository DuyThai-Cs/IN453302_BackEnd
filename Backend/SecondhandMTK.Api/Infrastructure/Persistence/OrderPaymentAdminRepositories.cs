using Dapper;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Common;
using MtkApi.Domain.Entities;

namespace MtkApi.Infrastructure.Persistence;

public sealed class PostgresOrderRepository(IDbConnectionFactory db) : IOrderRepository
{
    public async Task<int> CreateAsync(Order order, IUnitOfWork uow)
    {
        var orderId = await uow.Connection.ExecuteScalarAsync<int>(
            @"INSERT INTO orders(order_code,user_id,receiver_name,receiver_phone,shipping_address,note,total_amount)
              VALUES(@OrderCode,@UserId,@ReceiverName,@ReceiverPhone,@ShippingAddress,@Note,@TotalAmount) RETURNING order_id",
            order, uow.Transaction);

        foreach (var item in order.Items)
        {
            await uow.Connection.ExecuteAsync(
                @"INSERT INTO order_items(order_id,product_id,product_name,unit_price,quantity)
                  VALUES(@orderId,@ProductId,@ProductName,@UnitPrice,@Quantity)",
                new { orderId, item.ProductId, item.ProductName, item.UnitPrice, item.Quantity }, uow.Transaction);
        }

        return orderId;
    }

    public async Task<IReadOnlyList<IDictionary<string, object>>> GetByUserIdAsync(int userId)
    {
        using var c = db.CreateConnection();
        return await c.RowsAsync("SELECT * FROM orders WHERE user_id=@userId ORDER BY created_at DESC", new { userId });
    }

    public async Task<IDictionary<string, object>?> GetRawByIdAsync(int orderId)
    {
        using var c = db.CreateConnection();
        return await c.RowAsync("SELECT * FROM orders WHERE order_id=@orderId", new { orderId });
    }

    public async Task<IReadOnlyList<IDictionary<string, object>>> GetItemsRawAsync(int orderId)
    {
        using var c = db.CreateConnection();
        return await c.RowsAsync("SELECT * FROM order_items WHERE order_id=@orderId ORDER BY order_item_id", new { orderId });
    }

    public Task<Order?> LockByIdAsync(int orderId, IUnitOfWork uow)
        => uow.Connection.QuerySingleOrDefaultAsync<Order>(
            "SELECT order_id, order_code, user_id, total_amount, order_status FROM orders WHERE order_id=@orderId FOR UPDATE",
            new { orderId }, uow.Transaction);

    public Task<Order?> LockByIdAndUserAsync(int orderId, int userId, IUnitOfWork uow)
        => uow.Connection.QuerySingleOrDefaultAsync<Order>(
            "SELECT order_id, order_code, user_id, total_amount, order_status FROM orders WHERE order_id=@orderId AND user_id=@userId FOR UPDATE",
            new { orderId, userId }, uow.Transaction);

    public Task<int> CancelPendingByCustomerAsync(int orderId, int userId, IUnitOfWork uow)
        => uow.Connection.ExecuteAsync(
            "UPDATE orders SET order_status='cancelled' WHERE order_id=@orderId AND user_id=@userId AND order_status='pending_payment'",
            new { orderId, userId }, uow.Transaction);

    public Task UpdateStatusAsync(int orderId, string status, IUnitOfWork uow)
        => uow.Connection.ExecuteAsync(
            "UPDATE orders SET order_status=@status WHERE order_id=@orderId",
            new { orderId, status }, uow.Transaction);

    public async Task<bool> ExistsForUserAsync(int orderId, int userId)
    {
        using var c = db.CreateConnection();
        return await c.ExecuteScalarAsync<bool>(
            "SELECT EXISTS(SELECT 1 FROM orders WHERE order_id=@orderId AND user_id=@userId)",
            new { orderId, userId });
    }

    public async Task<bool> HasCustomerPurchasedProductAsync(int userId, int productId)
    {
        using var c = db.CreateConnection();
        return await c.ExecuteScalarAsync<bool>(
            @"SELECT EXISTS(SELECT 1 FROM order_items oi JOIN orders o USING(order_id)
              WHERE o.user_id=@userId AND oi.product_id=@productId AND o.order_status=ANY(@paid))",
            new { userId, productId, paid = DomainConstants.PaidOrderStatuses });
    }
}

public sealed class PostgresPaymentRepository(IDbConnectionFactory db) : IPaymentRepository
{
    public async Task ExpireOverdueByOrderAsync(int orderId)
    {
        using var c = db.CreateConnection();
        await c.ExecuteAsync(
            "UPDATE qr_payments SET status='expired' WHERE order_id=@orderId AND status='pending' AND expires_at<NOW()",
            new { orderId });
    }

    public Task ExpirePendingByOrderAsync(int orderId, IUnitOfWork uow)
        => uow.Connection.ExecuteAsync(
            "UPDATE qr_payments SET status='expired' WHERE order_id=@orderId AND status='pending'",
            new { orderId }, uow.Transaction);

    public Task FailPendingByOrderAsync(int orderId, IUnitOfWork uow)
        => uow.Connection.ExecuteAsync(
            "UPDATE qr_payments SET status='failed' WHERE order_id=@orderId AND status='pending'",
            new { orderId }, uow.Transaction);

    public async Task<IDictionary<string, object>?> GetLatestRawByOrderAsync(int orderId)
    {
        using var c = db.CreateConnection();
        return await c.RowAsync(
            "SELECT * FROM qr_payments WHERE order_id=@orderId ORDER BY issued_at DESC LIMIT 1",
            new { orderId });
    }

    public Task<QrPayment?> LockByPayloadAsync(string qrPayload, IUnitOfWork uow)
        => uow.Connection.QuerySingleOrDefaultAsync<QrPayment>(
            "SELECT qr_payment_id, order_id, qr_payload, amount, status, issued_at, expires_at, paid_at FROM qr_payments WHERE qr_payload=@qrPayload FOR UPDATE",
            new { qrPayload }, uow.Transaction);

    public Task CreateAsync(QrPayment payment, IUnitOfWork uow)
        => uow.Connection.ExecuteAsync(
            "INSERT INTO qr_payments(order_id,qr_payload,amount,expires_at) VALUES(@OrderId,@QrPayload,@Amount,@ExpiresAt)",
            payment, uow.Transaction);

    public Task MarkExpiredAsync(int qrPaymentId, IUnitOfWork uow)
        => uow.Connection.ExecuteAsync(
            "UPDATE qr_payments SET status='expired' WHERE qr_payment_id=@qrPaymentId",
            new { qrPaymentId }, uow.Transaction);

    public Task MarkPaidAsync(int qrPaymentId, IUnitOfWork uow)
        => uow.Connection.ExecuteAsync(
            "UPDATE qr_payments SET status='paid', paid_at=NOW() WHERE qr_payment_id=@qrPaymentId",
            new { qrPaymentId }, uow.Transaction);
}

public sealed class PostgresAdminReportRepository(IDbConnectionFactory db) : IAdminReportRepository
{
    public async Task<IReadOnlyList<IDictionary<string, object>>> GetInvoiceSummariesAsync(string? status, DateTime? from, DateTime? to)
    {
        using var c = db.CreateConnection();
        return await c.RowsAsync(
            @"SELECT * FROM vw_admin_invoice_summary
              WHERE (@st::text IS NULL OR order_status=@st)
                AND (@f::timestamptz IS NULL OR order_date>=@f) AND (@t::timestamptz IS NULL OR order_date<@t)
              ORDER BY order_date DESC",
            new { st = status, f = from, t = to });
    }

    public async Task<IDictionary<string, object>?> GetOrderWithCustomerNameAsync(int orderId)
    {
        using var c = db.CreateConnection();
        return await c.RowAsync(
            "SELECT o.*, u.full_name AS customer_name FROM orders o JOIN users u USING(user_id) WHERE o.order_id=@orderId",
            new { orderId });
    }

    public async Task<AdminStatsResult> GetStatsAsync(DateTime from, DateTime to)
    {
        var p = new { f = from, t = to, paid = DomainConstants.PaidOrderStatuses };
        using var c = db.CreateConnection();

        var summary = await c.RowAsync(@"SELECT COUNT(*)::int AS orders, COALESCE(SUM(total_amount),0) AS revenue
            FROM orders WHERE order_status=ANY(@paid) AND created_at>=@f AND created_at<@t", p);
        var byStatus = await c.RowsAsync(@"SELECT order_status, COUNT(*)::int AS orders FROM orders
            WHERE created_at>=@f AND created_at<@t GROUP BY order_status", p);
        var revenueByDay = await c.RowsAsync(@"SELECT created_at::date AS day, COUNT(*)::int AS orders, SUM(total_amount) AS revenue
            FROM orders WHERE order_status=ANY(@paid) AND created_at>=@f AND created_at<@t
            GROUP BY 1 ORDER BY 1", p);
        var topProducts = await c.RowsAsync(@"SELECT oi.product_id, oi.product_name, SUM(oi.quantity)::int AS qty, SUM(oi.line_total) AS revenue
            FROM order_items oi JOIN orders o USING(order_id)
            WHERE o.order_status=ANY(@paid) AND o.created_at>=@f AND o.created_at<@t
            GROUP BY 1,2 ORDER BY qty DESC LIMIT 10", p);
        var revenueByCategory = await c.RowsAsync(@"SELECT cat.name AS category, SUM(oi.line_total) AS revenue
            FROM order_items oi JOIN orders o USING(order_id) JOIN products pr USING(product_id)
            JOIN categories cat ON cat.category_id=pr.category_id
            WHERE o.order_status=ANY(@paid) AND o.created_at>=@f AND o.created_at<@t GROUP BY 1 ORDER BY 2 DESC", p);
        var inventory = await c.RowsAsync("SELECT status, COUNT(*)::int AS products FROM products GROUP BY status");

        return new AdminStatsResult(summary, byStatus, revenueByDay, topProducts, revenueByCategory, inventory);
    }

    public async Task<IReadOnlyList<IDictionary<string, object>>> GetSalesRowsAsync(DateTime from, DateTime to)
    {
        using var c = db.CreateConnection();
        return await c.RowsAsync(
            @"SELECT order_code, created_at, receiver_name, order_status, total_amount
              FROM orders WHERE created_at>=@from AND created_at<@to ORDER BY created_at",
            new { from, to });
    }
}
