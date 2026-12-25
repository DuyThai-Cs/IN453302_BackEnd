using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Extensions;

namespace MtkApi.Controllers;

[ApiController, Route("api/auth")]
public class AuthController(IAuthService authService) : ControllerBase
{
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest r)
    {
        var userId = await authService.RegisterAsync(r);
        return Ok(new { userId });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest r)
    {
        var result = await authService.LoginAsync(r);
        return Ok(new { token = result.Token, role = result.Role, fullName = result.FullName });
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest r)
    {
        await authService.ForgotPasswordAsync(r);
        return Ok(new { message = "Nếu email đã đăng ký, mã xác nhận đã được gửi (hiệu lực 10 phút)." });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest r)
    {
        await authService.ResetPasswordAsync(r);
        return Ok(new { message = "Đã đặt lại mật khẩu, hãy đăng nhập" });
    }

    // JWT stateless: client xóa token. Endpoint này để frontend gọi cho đủ luồng "đăng xuất".
    [Authorize, HttpPost("logout")]
    public IActionResult Logout() => Ok(new { message = "Đã đăng xuất" });

    [Authorize, HttpGet("me")]
    public async Task<IActionResult> Me()
        => Ok(await authService.GetProfileAsync(this.UserId()));

    [Authorize, HttpPut("me")]
    public async Task<IActionResult> UpdateMe(ProfileRequest r)
    {
        await authService.UpdateProfileAsync(this.UserId(), r);
        return Ok(new { message = "Đã cập nhật thông tin" });
    }

    [Authorize, HttpPut("password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest r)
    {
        await authService.ChangePasswordAsync(this.UserId(), r);
        return Ok(new { message = "Đã đổi mật khẩu" });
    }
}
