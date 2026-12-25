using System.Net;
using System.Security.Cryptography;
using Microsoft.Extensions.Logging;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Domain.Common;
using MtkApi.Domain.Entities;
using MtkApi.Domain.Exceptions;

namespace MtkApi.Application.Services;

public sealed class AuthService(
    IUserRepository users,
    IPasswordResetRepository resets,
    IPasswordHasher hasher,
    ITokenService tokens,
    IEmailService email,
    ILogger<AuthService> logger) : IAuthService
{
    public async Task<int> RegisterAsync(RegisterRequest req)
    {
        if ((req.Password?.Length ?? 0) < DomainConstants.MinPasswordLength)
            throw new ValidationException("Thiếu dữ liệu hoặc mật khẩu < 6 ký tự");

        var hash = hasher.Hash(req.Password!);
        var user = User.CreateCustomer(req.Username, req.Email, hash, req.FullName, req.Phone, req.DefaultAddress);
        return await users.CreateAsync(user);
    }

    public async Task<LoginResult> LoginAsync(LoginRequest req)
    {
        var user = await users.FindByUsernameOrEmailAsync(req.UserOrEmail);
        if (user is null || !user.IsActive || !hasher.Verify(req.Password, user.PasswordHash))
            throw new UnauthorizedDomainException("Sai tài khoản hoặc mật khẩu");

        var token = tokens.Issue(user.UserId, user.Role, user.FullName);
        return new LoginResult(token, user.Role, user.FullName);
    }

    public async Task ForgotPasswordAsync(ForgotPasswordRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email))
            throw new ValidationException("Vui lòng nhập email");

        var trimmedEmail = req.Email.Trim();
        var user = await users.FindActiveByEmailAsync(trimmedEmail);
        if (user is null) return;

        var recentCount = await resets.CountRecentAsync(user.UserId, DomainConstants.ResetCodeCooldownSeconds);
        if (recentCount > 0) return;

        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");
        await resets.ReplaceCodeAsync(user.UserId, hasher.Hash(code), DomainConstants.ResetCodeLifetimeMinutes);

        try
        {
            var body = $@"<div style='font-family:Arial,sans-serif'>
                     <p>Xin chào <b>{WebUtility.HtmlEncode(user.FullName)}</b>,</p>
                     <p>Mã xác nhận đặt lại mật khẩu của bạn là:</p>
                     <p style='font-size:28px;letter-spacing:6px'><b>{code}</b></p>
                     <p>Mã có hiệu lực trong {DomainConstants.ResetCodeLifetimeMinutes} phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
                   </div>";
            await email.SendAsync(trimmedEmail, "Mã đặt lại mật khẩu - Secondhand MTK", body);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Gửi mail quên mật khẩu thất bại (kiểm tra mục Smtp trong appsettings.json)");
        }
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest req)
    {
        if ((req.NewPassword?.Length ?? 0) < DomainConstants.MinPasswordLength)
            throw new ValidationException("Mật khẩu mới < 6 ký tự");
        if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Code))
            throw new ValidationException("Mã không đúng hoặc đã hết hạn");

        var user = await users.FindActiveByEmailAsync(req.Email.Trim())
            ?? throw new ValidationException("Mã không đúng hoặc đã hết hạn");

        var row = await resets.GetLatestActiveAsync(user.UserId);
        if (row is null || !row.CanAttempt())
            throw new ValidationException("Mã không đúng hoặc đã hết hạn");

        if (!hasher.Verify(req.Code.Trim(), row.CodeHash))
        {
            await resets.IncrementAttemptsAsync(row.ResetId);
            throw new ValidationException("Mã không đúng hoặc đã hết hạn");
        }

        await users.UpdatePasswordHashAsync(user.UserId, hasher.Hash(req.NewPassword!));
        await resets.DeleteByUserIdAsync(user.UserId);
    }

    public Task<IDictionary<string, object>?> GetProfileAsync(int userId) => users.GetProfileAsync(userId);

    public Task UpdateProfileAsync(int userId, ProfileRequest req)
        => users.UpdateProfileAsync(userId, req.FullName, req.Phone, req.DefaultAddress);

    public async Task ChangePasswordAsync(int userId, ChangePasswordRequest req)
    {
        if ((req.NewPassword?.Length ?? 0) < DomainConstants.MinPasswordLength)
            throw new ValidationException("Mật khẩu mới < 6 ký tự");

        var currentHash = await users.GetPasswordHashAsync(userId);
        if (currentHash is null || !hasher.Verify(req.OldPassword, currentHash))
            throw new ValidationException("Mật khẩu cũ sai");

        await users.UpdatePasswordHashAsync(userId, hasher.Hash(req.NewPassword!));
    }
}
