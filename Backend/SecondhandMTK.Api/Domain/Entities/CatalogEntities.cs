using MtkApi.Domain.Common;
using MtkApi.Domain.Exceptions;

namespace MtkApi.Domain.Entities;

public class Category
{
    public int CategoryId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
}

public class Product
{
    public int ProductId { get; set; }
    public int CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public string? ConditionNote { get; set; }
    public string? ImageUrl { get; set; }
    public string Status { get; set; } = DomainConstants.ProductInStock;
    public int? CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public bool IsAvailable() => Status == DomainConstants.ProductInStock;

    public void EnsureAvailable()
    {
        if (!IsAvailable())
            throw new ConflictException($"'{Name}' đã hết hàng");
    }

    public void MarkSold() => Status = DomainConstants.ProductOutOfStock;

    public void Restock() => Status = DomainConstants.ProductInStock;

    public static void Validate(string sku, string name, decimal price, string? status)
    {
        if (string.IsNullOrWhiteSpace(sku) || string.IsNullOrWhiteSpace(name))
            throw new ValidationException("SKU và tên là bắt buộc");
        if (price < 0)
            throw new ValidationException("Giá không hợp lệ");
        if (status is not null && status is not (DomainConstants.ProductInStock or DomainConstants.ProductOutOfStock))
            throw new ValidationException("Trạng thái: 'còn hàng' hoặc 'hết hàng'");
    }
}

public class CartItem
{
    public int CartItemId { get; set; }
    public int UserId { get; set; }
    public int ProductId { get; set; }
    public int Quantity { get; set; } = 1;
    public DateTime AddedAt { get; set; }
}

public class Review
{
    public int ReviewId { get; set; }
    public int ProductId { get; set; }
    public int UserId { get; set; }
    public int Rating { get; set; }
    public string? Comment { get; set; }
    public DateTime CreatedAt { get; set; }

    public static Review Create(int productId, int userId, int rating, string? comment)
    {
        if (rating is < 1 or > 5)
            throw new ValidationException("Rating từ 1 đến 5");

        return new Review
        {
            ProductId = productId,
            UserId = userId,
            Rating = rating,
            Comment = comment,
            CreatedAt = DateTime.UtcNow
        };
    }
}
