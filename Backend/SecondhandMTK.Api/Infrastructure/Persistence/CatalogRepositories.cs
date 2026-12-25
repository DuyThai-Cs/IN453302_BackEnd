using Dapper;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Entities;
using MtkApi.Domain.Exceptions;
using Npgsql;

namespace MtkApi.Infrastructure.Persistence;

public sealed class PostgresCategoryRepository(IDbConnectionFactory db) : ICategoryRepository
{
    public async Task<IReadOnlyList<IDictionary<string, object>>> GetAllAsync()
    {
        using var c = db.CreateConnection();
        return await c.RowsAsync("SELECT * FROM categories ORDER BY category_id");
    }
}

public sealed class PostgresProductRepository(IDbConnectionFactory db) : IProductRepository
{
    private const string ProductSelect = @"
        SELECT p.product_id, p.category_id, c.name AS category_name, p.sku, p.name, p.description, p.price,
               p.condition_note, p.image_url, p.status, p.created_at, p.updated_at,
               (SELECT AVG(rating)::float8 FROM reviews r WHERE r.product_id=p.product_id) AS avg_rating,
               (SELECT COUNT(*)::int FROM reviews r WHERE r.product_id=p.product_id) AS review_count
        FROM products p JOIN categories c ON c.category_id=p.category_id";

    public async Task<(int Total, IReadOnlyList<IDictionary<string, object>> Items)> SearchAsync(ProductQuery query)
    {
        const string where = @" WHERE (@q::text IS NULL OR p.name ILIKE '%'||@q||'%' OR p.sku ILIKE '%'||@q||'%')
                               AND (@cat::int IS NULL OR p.category_id=@cat)
                               AND (@st::text IS NULL OR p.status=@st)";
        var prm = new { q = query.Q, cat = query.CategoryId, st = query.Status, size = query.Size, off = (query.Page - 1) * query.Size };
        using var c = db.CreateConnection();
        var total = await c.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM products p" + where, prm);
        var items = await c.RowsAsync(ProductSelect + where + " ORDER BY p.created_at DESC LIMIT @size OFFSET @off", prm);
        return (total, items);
    }

    public async Task<IDictionary<string, object>?> GetByIdAsync(int productId)
    {
        using var c = db.CreateConnection();
        return await c.RowAsync(ProductSelect + " WHERE p.product_id=@productId", new { productId });
    }

    public async Task<string?> GetStatusAsync(int productId)
    {
        using var c = db.CreateConnection();
        return await c.ExecuteScalarAsync<string?>("SELECT status FROM products WHERE product_id=@productId", new { productId });
    }

    public async Task<Dictionary<int, Product>> LockByIdsAsync(int[] productIds, IUnitOfWork uow)
    {
        var rows = await uow.Connection.QueryAsync<Product>(
            "SELECT product_id, name, price, status FROM products WHERE product_id=ANY(@productIds) FOR UPDATE",
            new { productIds }, uow.Transaction);
        return rows.ToDictionary(p => p.ProductId);
    }

    public async Task<IReadOnlyList<string>> LockStatusesByOrderIdAsync(int orderId, IUnitOfWork uow)
    {
        var statuses = await uow.Connection.QueryAsync<string>(
            "SELECT status FROM products WHERE product_id IN (SELECT product_id FROM order_items WHERE order_id=@orderId) ORDER BY product_id FOR UPDATE",
            new { orderId }, uow.Transaction);
        return statuses.ToList();
    }

    public async Task<int> CreateAsync(ProductRequest req, int createdBy)
    {
        try
        {
            using var c = db.CreateConnection();
            return await c.ExecuteScalarAsync<int>(
                @"INSERT INTO products(category_id,sku,name,description,price,condition_note,image_url,status,created_by)
                  VALUES(@CategoryId,@Sku,@Name,@Description,@Price,@ConditionNote,@ImageUrl,COALESCE(@Status,'còn hàng'),@createdBy)
                  RETURNING product_id",
                new { req.CategoryId, req.Sku, req.Name, req.Description, req.Price, req.ConditionNote, req.ImageUrl, req.Status, createdBy });
        }
        catch (PostgresException ex) when (ex.SqlState == "23505")
        {
            throw new ConflictException("SKU đã tồn tại");
        }
        catch (PostgresException ex) when (ex.SqlState == "23503")
        {
            throw new ValidationException("Danh mục không tồn tại");
        }
    }

    public async Task<int> UpdateAsync(int productId, ProductRequest req)
    {
        try
        {
            using var c = db.CreateConnection();
            return await c.ExecuteAsync(
                @"UPDATE products SET category_id=@CategoryId, sku=@Sku, name=@Name, description=@Description, price=@Price,
                  condition_note=@ConditionNote, image_url=@ImageUrl, status=COALESCE(@Status,status) WHERE product_id=@productId",
                new { req.CategoryId, req.Sku, req.Name, req.Description, req.Price, req.ConditionNote, req.ImageUrl, req.Status, productId });
        }
        catch (PostgresException ex) when (ex.SqlState == "23505")
        {
            throw new ConflictException("SKU đã tồn tại");
        }
    }

    public async Task<int> DeleteAsync(int productId)
    {
        try
        {
            using var c = db.CreateConnection();
            return await c.ExecuteAsync("DELETE FROM products WHERE product_id=@productId", new { productId });
        }
        catch (PostgresException ex) when (ex.SqlState == "23503")
        {
            throw new ConflictException("Sản phẩm đã có trong giỏ/đơn hàng, không thể xóa. Hãy đổi trạng thái 'hết hàng'.");
        }
    }

    public Task UpdateStatusByOrderIdAsync(int orderId, string status, IUnitOfWork uow)
        => uow.Connection.ExecuteAsync(
            "UPDATE products SET status=@status WHERE product_id IN (SELECT product_id FROM order_items WHERE order_id=@orderId)",
            new { status, orderId }, uow.Transaction);
}

public sealed class PostgresCartRepository(IDbConnectionFactory db) : ICartRepository
{
    public async Task<IReadOnlyList<IDictionary<string, object>>> GetItemsWithProductAsync(int userId)
    {
        using var c = db.CreateConnection();
        return await c.RowsAsync(
            @"SELECT ci.cart_item_id, ci.product_id, p.name, p.image_url, p.price, p.status, ci.quantity,
                     (p.price*ci.quantity) AS line_total
              FROM cart_items ci JOIN products p USING(product_id) WHERE ci.user_id=@userId ORDER BY ci.added_at DESC",
            new { userId });
    }

    public async Task<IReadOnlyList<OrderLineRequest>> GetLinesForCheckoutAsync(int userId, IUnitOfWork uow)
    {
        var lines = await uow.Connection.QueryAsync<OrderLineRequest>(
            "SELECT product_id, quantity FROM cart_items WHERE user_id=@userId",
            new { userId }, uow.Transaction);
        return lines.ToList();
    }

    public async Task UpsertItemAsync(int userId, int productId, int quantity)
    {
        using var c = db.CreateConnection();
        await c.ExecuteAsync(
            @"INSERT INTO cart_items(user_id,product_id,quantity) VALUES(@userId,@productId,@quantity)
              ON CONFLICT (user_id,product_id) DO UPDATE SET quantity=cart_items.quantity+EXCLUDED.quantity",
            new { userId, productId, quantity });
    }

    public async Task<int> UpdateQuantityAsync(int userId, int productId, int quantity)
    {
        using var c = db.CreateConnection();
        return await c.ExecuteAsync(
            "UPDATE cart_items SET quantity=@quantity WHERE user_id=@userId AND product_id=@productId",
            new { quantity, userId, productId });
    }

    public async Task RemoveItemAsync(int userId, int productId)
    {
        using var c = db.CreateConnection();
        await c.ExecuteAsync("DELETE FROM cart_items WHERE user_id=@userId AND product_id=@productId", new { userId, productId });
    }

    public async Task ClearAsync(int userId)
    {
        using var c = db.CreateConnection();
        await c.ExecuteAsync("DELETE FROM cart_items WHERE user_id=@userId", new { userId });
    }

    public Task RemoveProductsAsync(int userId, int[] productIds, IUnitOfWork uow)
        => uow.Connection.ExecuteAsync(
            "DELETE FROM cart_items WHERE user_id=@userId AND product_id=ANY(@productIds)",
            new { userId, productIds }, uow.Transaction);
}

public sealed class PostgresReviewRepository(IDbConnectionFactory db) : IReviewRepository
{
    public async Task<IReadOnlyList<IDictionary<string, object>>> GetByProductIdAsync(int productId)
    {
        using var c = db.CreateConnection();
        return await c.RowsAsync(
            @"SELECT r.review_id, r.rating, r.comment, r.created_at, u.full_name
              FROM reviews r JOIN users u USING(user_id)
              WHERE r.product_id=@productId ORDER BY r.created_at DESC",
            new { productId });
    }

    public async Task UpsertAsync(Review review)
    {
        using var c = db.CreateConnection();
        await c.ExecuteAsync(
            @"INSERT INTO reviews(product_id,user_id,rating,comment) VALUES(@ProductId,@UserId,@Rating,@Comment)
              ON CONFLICT (user_id,product_id) DO UPDATE SET rating=EXCLUDED.rating, comment=EXCLUDED.comment, created_at=NOW()",
            review);
    }
}
