using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;

namespace MtkApi.Infrastructure.Security;

public sealed class BCryptPasswordHasher : IPasswordHasher
{
    public string Hash(string plainPassword) => BCrypt.Net.BCrypt.HashPassword(plainPassword);
    public bool Verify(string plainPassword, string hash) => BCrypt.Net.BCrypt.Verify(plainPassword, hash);
}

public sealed class JwtTokenService(IConfiguration cfg) : ITokenService
{
    public string Issue(int userId, string role, string fullName)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(cfg["Jwt:Key"]!));
        var token = new JwtSecurityToken(
            claims: [new Claim("sub", userId.ToString()), new Claim("role", role), new Claim("name", fullName)],
            expires: DateTime.UtcNow.AddHours(int.Parse(cfg["Jwt:Hours"] ?? "8")),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

/// <summary>
/// QR payload: MTKPAY|orderCode|amount|expiresUnix|hmac (có thời gian hiệu lực, ký HMAC chống sửa).
/// </summary>
public sealed class HmacQrPaymentService(IConfiguration cfg) : IQrPaymentService
{
    private string Secret => cfg["Payment:QrSecret"]!;

    public QrIssuedResult Issue(string orderCode, decimal amount)
    {
        var expiresAt = DateTime.UtcNow.AddMinutes(int.Parse(cfg["Payment:QrMinutes"] ?? "10"));
        var raw = $"MTKPAY|{orderCode}|{(long)amount}|{new DateTimeOffset(expiresAt).ToUnixTimeSeconds()}";
        return new QrIssuedResult($"{raw}|{Sign(raw)}", expiresAt);
    }

    public bool Verify(string payload)
    {
        var i = payload.LastIndexOf('|');
        if (i < 0 || !payload.StartsWith("MTKPAY|", StringComparison.Ordinal)) return false;
        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(Sign(payload[..i])),
            Encoding.UTF8.GetBytes(payload[(i + 1)..]));
    }

    private string Sign(string raw) => Convert.ToHexString(
        HMACSHA256.HashData(Encoding.UTF8.GetBytes(Secret), Encoding.UTF8.GetBytes(raw))).ToLowerInvariant();
}
