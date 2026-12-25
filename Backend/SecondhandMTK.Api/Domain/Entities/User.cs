using MtkApi.Domain.Common;
using MtkApi.Domain.Exceptions;

namespace MtkApi.Domain.Entities;

public class User
{
    public int UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? DefaultAddress { get; set; }
    public string Role { get; set; } = DomainConstants.RoleCustomer;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }

    public static User CreateCustomer(
        string username,
        string email,
        string passwordHash,
        string fullName,
        string? phone,
        string? defaultAddress)
    {
        if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(fullName))
            throw new ValidationException("Thiếu dữ liệu hoặc mật khẩu < 6 ký tự");

        return new User
        {
            Username = username,
            Email = email,
            PasswordHash = passwordHash,
            FullName = fullName,
            Phone = phone,
            DefaultAddress = defaultAddress,
            Role = DomainConstants.RoleCustomer,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };
    }

    public bool IsAdmin() => string.Equals(Role, DomainConstants.RoleAdmin, StringComparison.Ordinal);

    public void UpdateProfile(string fullName, string? phone, string? defaultAddress)
    {
        FullName = fullName;
        Phone = phone;
        DefaultAddress = defaultAddress;
    }

    public void ChangePassword(string newPasswordHash)
    {
        PasswordHash = newPasswordHash;
    }
}
