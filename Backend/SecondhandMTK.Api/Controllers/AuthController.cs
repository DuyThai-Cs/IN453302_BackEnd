using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Net;
using System.Security.Cryptography;

namespace MtkApi.Controllers;

public record RegisterReq(string Username, string Email, string Password, string FullName, string? Phone, string? DefaultAddress);
public record LoginReq(string UserOrEmail, string Password);
public record ProfileReq(string FullName, string? Phone, string? DefaultAddress);
public record PasswordReq(string OldPassword, string NewPassword);
public record ForgotReq(string Email);
public record ResetReq(string Email, string Code, string NewPassword);
public class ResetRow { public int ResetId { get; set; } public string CodeHash { get; set; } = ""; public int Attempts { get; set; } }
public class UserRow
{
    public int UserId { get; set; } public string PasswordHash { get; set; } = ""; public string FullName { get; set; } = "";
    public string Role { get; set; } = ""; public bool IsActive { get; set; }
}

[ApiController, Route("api/auth")]
public class AuthController(Db db, TokenService tokens, EmailService mail, ILogger<AuthController> log) : ControllerBase
{
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterReq r)
    {
        if (string.IsNullOrWhiteSpace(r.Username) || string.IsNullOrWhiteSpace(r.Email)
            || string.IsNullOrWhiteSpace(r.FullName) || (r.Password?.Length ?? 0) < 6)
            return BadRequest(new { message = "Thiếu dữ liệu hoặc mật khẩu < 6 ký tự" });
        try
        {
            using var c = db.Create();
            var id = await c.ExecuteScalarAsync<int>(
                @"INSERT INTO users(username,email,password_hash,full_name,phone,default_address,role)
                  VALUES(@Username,@Email,@h,@FullName,@Phone,@DefaultAddress,'customer') RETURNING user_id",
                new { r.Username, r.Email, h = BCrypt.Net.BCrypt.HashPassword(r.Password), r.FullName, r.Phone, r.DefaultAddress });
            return Ok(new { userId = id });
        }
        catch (PostgresException e) when (e.SqlState == "23505")
        { return Conflict(new { message = "Username hoặc email đã tồn tại" }); }
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginReq r)
    {
        using var c = db.Create();
        var u = await c.QuerySingleOrDefaultAsync<UserRow>(
            "SELECT user_id, password_hash, full_name, role, is_active FROM users WHERE username=@x OR email=@x",
            new { x = r.UserOrEmail });
        if (u is null || !u.IsActive || !BCrypt.Net.BCrypt.Verify(r.Password, u.PasswordHash))
            return Unauthorized(new { message = "Sai tài khoản hoặc mật khẩu" });
        return Ok(new { token = tokens.Issue(u.UserId, u.Role, u.FullName), role = u.Role, fullName = u.FullName });
    }

    // ===== QUÊN MẬT KHẨU: bước 1 — gửi mã 6 số về Gmail đã đăng ký =====
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotReq r)
    {
        // Luôn trả cùng một thông báo để không lộ email nào đã đăng ký.
        var ok = Ok(new { message = "Nếu email đã đăng ký, mã xác nhận đã được gửi (hiệu lực 10 phút)." });
        if (string.IsNullOrWhiteSpace(r.Email)) return BadRequest(new { message = "Vui lòng nhập email" });

        using var c = db.Create();
        var u = await c.QuerySingleOrDefaultAsync<UserRow>(
            "SELECT user_id, password_hash, full_name, role, is_active FROM users WHERE lower(email)=lower(@e)",
            new { e = r.Email.Trim() });
        if (u is null || !u.IsActive) return ok;

        // Chống spam: 60 giây mới được xin mã mới
        var recent = await c.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM password_resets WHERE user_id=@id AND created_at > NOW() - INTERVAL '60 seconds'",
            new { id = u.UserId });
        if (recent > 0) return ok;

        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");
        await c.ExecuteAsync("DELETE FROM password_resets WHERE user_id=@id", new { id = u.UserId });
        await c.ExecuteAsync(
            "INSERT INTO password_resets(user_id, code_hash, expires_at) VALUES(@id, @h, NOW() + INTERVAL '10 minutes')",
            new { id = u.UserId, h = BCrypt.Net.BCrypt.HashPassword(code) });

        try
        {
            await mail.SendAsync(r.Email.Trim(), "Mã đặt lại mật khẩu - Secondhand MTK",
                $@"<div style='font-family:Arial,sans-serif'>
                     <p>Xin chào <b>{WebUtility.HtmlEncode(u.FullName)}</b>,</p>
                     <p>Mã xác nhận đặt lại mật khẩu của bạn là:</p>
                     <p style='font-size:28px;letter-spacing:6px'><b>{code}</b></p>
                     <p>Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
                   </div>");
        }
        catch (Exception e) { log.LogError(e, "Gửi mail quên mật khẩu thất bại (kiểm tra mục Smtp trong appsettings.json)"); }
        return ok;
    }

    // ===== QUÊN MẬT KHẨU: bước 2 — nhập mã + mật khẩu mới =====
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetReq r)
    {
        var bad = BadRequest(new { message = "Mã không đúng hoặc đã hết hạn" });
        if ((r.NewPassword?.Length ?? 0) < 6) return BadRequest(new { message = "Mật khẩu mới < 6 ký tự" });
        if (string.IsNullOrWhiteSpace(r.Email) || string.IsNullOrWhiteSpace(r.Code)) return bad;

        using var c = db.Create();
        var uid = await c.ExecuteScalarAsync<int?>(
            "SELECT user_id FROM users WHERE lower(email)=lower(@e) AND is_active", new { e = r.Email.Trim() });
        if (uid is null) return bad;

        var row = await c.QuerySingleOrDefaultAsync<ResetRow>(
            @"SELECT reset_id, code_hash, attempts FROM password_resets
              WHERE user_id=@id AND expires_at > NOW() ORDER BY reset_id DESC LIMIT 1", new { id = uid });
        if (row is null || row.Attempts >= 5) return bad;

        if (!BCrypt.Net.BCrypt.Verify(r.Code.Trim(), row.CodeHash))
        {
            await c.ExecuteAsync("UPDATE password_resets SET attempts=attempts+1 WHERE reset_id=@id", new { id = row.ResetId });
            return bad;
        }

        await c.ExecuteAsync("UPDATE users SET password_hash=@h WHERE user_id=@id",
            new { h = BCrypt.Net.BCrypt.HashPassword(r.NewPassword), id = uid });
        await c.ExecuteAsync("DELETE FROM password_resets WHERE user_id=@id", new { id = uid });
        return Ok(new { message = "Đã đặt lại mật khẩu, hãy đăng nhập" });
    }

    // JWT stateless: client xóa token. Endpoint này để frontend gọi cho đủ luồng "đăng xuất".
    [Authorize, HttpPost("logout")]
    public IActionResult Logout() => Ok(new { message = "Đã đăng xuất" });

    [Authorize, HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        using var c = db.Create();
        return Ok(await c.RowAsync(
            "SELECT user_id,username,email,full_name,phone,default_address,role,created_at FROM users WHERE user_id=@id",
            new { id = this.Uid() }));
    }

    [Authorize, HttpPut("me")]
    public async Task<IActionResult> UpdateMe(ProfileReq r)
    {
        using var c = db.Create();
        await c.ExecuteAsync("UPDATE users SET full_name=@FullName, phone=@Phone, default_address=@DefaultAddress WHERE user_id=@id",
            new { r.FullName, r.Phone, r.DefaultAddress, id = this.Uid() });
        return Ok(new { message = "Đã cập nhật thông tin" });
    }

    [Authorize, HttpPut("password")]
    public async Task<IActionResult> ChangePassword(PasswordReq r)
    {
        if ((r.NewPassword?.Length ?? 0) < 6) return BadRequest(new { message = "Mật khẩu mới < 6 ký tự" });
        using var c = db.Create();
        var hash = await c.ExecuteScalarAsync<string>("SELECT password_hash FROM users WHERE user_id=@id", new { id = this.Uid() });
        if (hash is null || !BCrypt.Net.BCrypt.Verify(r.OldPassword, hash)) return BadRequest(new { message = "Mật khẩu cũ sai" });
        await c.ExecuteAsync("UPDATE users SET password_hash=@h WHERE user_id=@id",
            new { h = BCrypt.Net.BCrypt.HashPassword(r.NewPassword), id = this.Uid() });
        return Ok(new { message = "Đã đổi mật khẩu" });
    }
}
