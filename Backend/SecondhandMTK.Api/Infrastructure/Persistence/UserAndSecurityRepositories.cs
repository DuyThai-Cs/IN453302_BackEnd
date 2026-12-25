using Dapper;
using MtkApi.Application.Abstractions;
using MtkApi.Domain.Entities;
using MtkApi.Domain.Exceptions;
using Npgsql;

namespace MtkApi.Infrastructure.Persistence;

public sealed class PostgresUserRepository(IDbConnectionFactory db) : IUserRepository
{
    public async Task<int> CreateAsync(User user)
    {
        try
        {
            using var c = db.CreateConnection();
            return await c.ExecuteScalarAsync<int>(
                @"INSERT INTO users(username,email,password_hash,full_name,phone,default_address,role)
                  VALUES(@Username,@Email,@PasswordHash,@FullName,@Phone,@DefaultAddress,@Role) RETURNING user_id",
                user);
        }
        catch (PostgresException ex) when (ex.SqlState == "23505")
        {
            throw new ConflictException("Username hoặc email đã tồn tại");
        }
    }

    public async Task<User?> FindByUsernameOrEmailAsync(string userOrEmail)
    {
        using var c = db.CreateConnection();
        return await c.QuerySingleOrDefaultAsync<User>(
            @"SELECT user_id, username, email, password_hash, full_name, phone, default_address, role, is_active, created_at
              FROM users WHERE username=@x OR email=@x",
            new { x = userOrEmail });
    }

    public async Task<User?> FindActiveByEmailAsync(string email)
    {
        using var c = db.CreateConnection();
        return await c.QuerySingleOrDefaultAsync<User>(
            @"SELECT user_id, username, email, password_hash, full_name, phone, default_address, role, is_active, created_at
              FROM users WHERE lower(email)=lower(@e) AND is_active",
            new { e = email });
    }

    public async Task<IDictionary<string, object>?> GetProfileAsync(int userId)
    {
        using var c = db.CreateConnection();
        return await c.RowAsync(
            "SELECT user_id,username,email,full_name,phone,default_address,role,created_at FROM users WHERE user_id=@id",
            new { id = userId });
    }

    public async Task<string?> GetPasswordHashAsync(int userId)
    {
        using var c = db.CreateConnection();
        return await c.ExecuteScalarAsync<string?>("SELECT password_hash FROM users WHERE user_id=@id", new { id = userId });
    }

    public async Task UpdateProfileAsync(int userId, string fullName, string? phone, string? defaultAddress)
    {
        using var c = db.CreateConnection();
        await c.ExecuteAsync(
            "UPDATE users SET full_name=@fullName, phone=@phone, default_address=@defaultAddress WHERE user_id=@userId",
            new { fullName, phone, defaultAddress, userId });
    }

    public async Task UpdatePasswordHashAsync(int userId, string passwordHash)
    {
        using var c = db.CreateConnection();
        await c.ExecuteAsync("UPDATE users SET password_hash=@passwordHash WHERE user_id=@userId", new { passwordHash, userId });
    }

    public async Task<IReadOnlyList<IDictionary<string, object>>> ListForAdminAsync()
    {
        using var c = db.CreateConnection();
        return await c.RowsAsync("SELECT user_id,username,email,full_name,phone,role,is_active,created_at FROM users ORDER BY user_id");
    }
}

public sealed class PostgresPasswordResetRepository(IDbConnectionFactory db) : IPasswordResetRepository
{
    public async Task<int> CountRecentAsync(int userId, int withinSeconds)
    {
        using var c = db.CreateConnection();
        return await c.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM password_resets WHERE user_id=@userId AND created_at > NOW() - make_interval(secs => @withinSeconds)",
            new { userId, withinSeconds });
    }

    public async Task ReplaceCodeAsync(int userId, string codeHash, int expiresInMinutes)
    {
        using var c = db.CreateConnection();
        await c.ExecuteAsync("DELETE FROM password_resets WHERE user_id=@userId", new { userId });
        await c.ExecuteAsync(
            "INSERT INTO password_resets(user_id, code_hash, expires_at) VALUES(@userId, @codeHash, NOW() + make_interval(mins => @expiresInMinutes))",
            new { userId, codeHash, expiresInMinutes });
    }

    public async Task<PasswordReset?> GetLatestActiveAsync(int userId)
    {
        using var c = db.CreateConnection();
        return await c.QuerySingleOrDefaultAsync<PasswordReset>(
            @"SELECT reset_id, user_id, code_hash, expires_at, attempts, created_at
              FROM password_resets WHERE user_id=@userId AND expires_at > NOW() ORDER BY reset_id DESC LIMIT 1",
            new { userId });
    }

    public async Task IncrementAttemptsAsync(int resetId)
    {
        using var c = db.CreateConnection();
        await c.ExecuteAsync("UPDATE password_resets SET attempts=attempts+1 WHERE reset_id=@resetId", new { resetId });
    }

    public async Task DeleteByUserIdAsync(int userId)
    {
        using var c = db.CreateConnection();
        await c.ExecuteAsync("DELETE FROM password_resets WHERE user_id=@userId", new { userId });
    }
}
