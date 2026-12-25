using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Entities;
using MtkApi.Domain.Exceptions;

namespace MtkApi.Application.Services;

public sealed class CatalogService(
    ICategoryRepository categories,
    IProductRepository products,
    IReviewRepository reviews,
    IOrderRepository orders) : ICatalogService
{
    public Task<IReadOnlyList<IDictionary<string, object>>> GetCategoriesAsync() => categories.GetAllAsync();

    public async Task<PagedResult<IDictionary<string, object>>> SearchProductsAsync(ProductQuery query)
    {
        var normalized = query with
        {
            Page = Math.Max(query.Page, 1),
            Size = Math.Clamp(query.Size, 1, 100)
        };
        var (total, items) = await products.SearchAsync(normalized);
        return new PagedResult<IDictionary<string, object>>(total, normalized.Page, normalized.Size, items);
    }

    public async Task<IDictionary<string, object>> GetProductAsync(int id)
        => await products.GetByIdAsync(id) ?? throw new NotFoundException("Không tìm thấy sản phẩm");

    public Task<int> CreateProductAsync(ProductRequest req, int adminUserId)
    {
        Product.Validate(req.Sku, req.Name, req.Price, req.Status);
        return products.CreateAsync(req, adminUserId);
    }

    public async Task UpdateProductAsync(int id, ProductRequest req)
    {
        Product.Validate(req.Sku, req.Name, req.Price, req.Status);
        if (await products.UpdateAsync(id, req) == 0)
            throw new NotFoundException("Không tìm thấy sản phẩm");
    }

    public async Task DeleteProductAsync(int id)
    {
        if (await products.DeleteAsync(id) == 0)
            throw new NotFoundException("Không tìm thấy sản phẩm");
    }

    public Task<IReadOnlyList<IDictionary<string, object>>> GetReviewsAsync(int productId)
        => reviews.GetByProductIdAsync(productId);

    public async Task SubmitReviewAsync(int productId, int userId, ReviewRequest req)
    {
        var review = Review.Create(productId, userId, req.Rating, req.Comment);
        var purchased = await orders.HasCustomerPurchasedProductAsync(userId, productId);
        if (!purchased)
            throw new ForbiddenException("Chỉ đánh giá được sản phẩm đã mua và thanh toán");

        await reviews.UpsertAsync(review);
    }
}
