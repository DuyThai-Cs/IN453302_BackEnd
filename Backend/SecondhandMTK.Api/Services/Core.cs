using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using Npgsql;

namespace MtkApi;

public class Db(IConfiguration cfg)
{
    readonly string _cs = cfg.GetConnectionString("Default")!;
    public NpgsqlConnection Create() => new(_cs);
}

public class TokenService(IConfiguration cfg)
{
    public string Issue(int userId, string role, string fullName)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(cfg["Jwt:Key"]!));
        var token = new JwtSecurityToken(
            claims: new[] { new Claim("sub", userId.ToString()), new Claim("role", role), new Claim("name", fullName) },
            expires: DateTime.UtcNow.AddHours(int.Parse(cfg["Jwt:Hours"] ?? "8")),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

/// QR payload: MTKPAY|orderCode|amount|expiresUnix|hmac  (có thời gian hiệu lực, ký HMAC chống sửa)
public class QrService(IConfiguration cfg)
{
    string Secret => cfg["Payment:QrSecret"]!;
    public (string Payload, DateTime ExpiresAt) Issue(string orderCode, decimal amount)
    {
        var exp = DateTime.UtcNow.AddMinutes(int.Parse(cfg["Payment:QrMinutes"] ?? "10"));
        var raw = $"MTKPAY|{orderCode}|{(long)amount}|{new DateTimeOffset(exp).ToUnixTimeSeconds()}";
        return ($"{raw}|{Sign(raw)}", exp);
    }
    string Sign(string raw) => Convert.ToHexString(
        HMACSHA256.HashData(Encoding.UTF8.GetBytes(Secret), Encoding.UTF8.GetBytes(raw))).ToLower();
    public bool Verify(string payload)
    {
        var i = payload.LastIndexOf('|');
        if (i < 0 || !payload.StartsWith("MTKPAY|")) return false;
        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(Sign(payload[..i])), Encoding.UTF8.GetBytes(payload[(i + 1)..]));
    }
}

public static class Ext
{
    public static int Uid(this ControllerBase c) => int.Parse(c.User.FindFirst("sub")!.Value);
    public static bool IsAdmin(this ControllerBase c) => c.User.IsInRole("admin");

    public static async Task<List<IDictionary<string, object>>> RowsAsync(
        this NpgsqlConnection c, string sql, object? p = null, NpgsqlTransaction? tx = null)
        => (await c.QueryAsync(sql, p, tx)).Select(r => (IDictionary<string, object>)r).ToList();

    public static async Task<IDictionary<string, object>?> RowAsync(
        this NpgsqlConnection c, string sql, object? p = null, NpgsqlTransaction? tx = null)
        => (await c.RowsAsync(sql, p, tx)).FirstOrDefault();
}
