using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Common;
using MtkApi.Domain.Exceptions;

namespace MtkApi.Application.Services;

public sealed class CartService(ICartRepository cart, IProductRepository products) : ICartService
{
    public async Task<CartResult> GetCartAsync(int userId)
    {
        var items = await cart.GetItemsWithProductAsync(userId);
        var total = items
            .Where(i => (string)i["status"] == DomainConstants.ProductInStock)
            .Sum(i => (decimal)i["line_total"]);
        return new CartResult(items, total);
    }

    public async Task AddItemAsync(int userId, CartAddRequest req)
    {
        if (req.Quantity <= 0)
            throw new ValidationException("Số lượng phải > 0");

        var status = await products.GetStatusAsync(req.ProductId)
            ?? throw new NotFoundException("Sản phẩm không tồn tại");
        if (status != DomainConstants.ProductInStock)
            throw new ConflictException("Sản phẩm đã hết hàng");

        await cart.UpsertItemAsync(userId, req.ProductId, req.Quantity);
    }

    public async Task UpdateQuantityAsync(int userId, int productId, CartQtyRequest req)
    {
        if (req.Quantity <= 0)
        {
            await cart.RemoveItemAsync(userId, productId);
            return;
        }

        if (await cart.UpdateQuantityAsync(userId, productId, req.Quantity) == 0)
            throw new NotFoundException("Không tìm thấy sản phẩm trong giỏ");
    }

    public Task RemoveItemAsync(int userId, int productId) => cart.RemoveItemAsync(userId, productId);

    public Task ClearCartAsync(int userId) => cart.ClearAsync(userId);
}
