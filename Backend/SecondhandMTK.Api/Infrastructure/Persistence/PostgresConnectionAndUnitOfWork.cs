using System.Data;
using Dapper;
using MtkApi.Application.Abstractions;
using Npgsql;

namespace MtkApi.Infrastructure.Persistence;

/// <summary>
/// Factory Pattern: tạo kết nối PostgreSQL từ connection string.
/// </summary>
public sealed class NpgsqlConnectionFactory(IConfiguration cfg) : IDbConnectionFactory
{
    private readonly string _connectionString = cfg.GetConnectionString("Default")!;

    public IDbConnection CreateConnection() => new NpgsqlConnection(_connectionString);
}

/// <summary>
/// Unit of Work Pattern: quản lý vòng đời connection và transaction cho 1 request/use-case.
/// </summary>
public sealed class PostgresUnitOfWork(IDbConnectionFactory factory) : IUnitOfWork
{
    private NpgsqlConnection? _connection;
    private NpgsqlTransaction? _transaction;

    public IDbConnection Connection => _connection ??= (NpgsqlConnection)factory.CreateConnection();
    public IDbTransaction? Transaction => _transaction;

    public async Task BeginTransactionAsync(CancellationToken ct = default)
    {
        var conn = (NpgsqlConnection)Connection;
        if (conn.State != ConnectionState.Open)
            await conn.OpenAsync(ct);

        _transaction = await conn.BeginTransactionAsync(ct);
    }

    public async Task CommitAsync(CancellationToken ct = default)
    {
        if (_transaction is null) return;
        await _transaction.CommitAsync(ct);
        await _transaction.DisposeAsync();
        _transaction = null;
    }

    public async Task RollbackAsync(CancellationToken ct = default)
    {
        if (_transaction is null) return;
        await _transaction.RollbackAsync(ct);
        await _transaction.DisposeAsync();
        _transaction = null;
    }

    public async ValueTask DisposeAsync()
    {
        if (_transaction is not null)
        {
            await _transaction.DisposeAsync();
            _transaction = null;
        }
        if (_connection is not null)
        {
            await _connection.DisposeAsync();
            _connection = null;
        }
    }
}

internal static class DapperExtensions
{
    public static async Task<IReadOnlyList<IDictionary<string, object>>> RowsAsync(
        this IDbConnection conn, string sql, object? param = null, IDbTransaction? tx = null)
        => (await conn.QueryAsync(sql, param, tx)).Select(r => (IDictionary<string, object>)r).ToList();

    public static async Task<IDictionary<string, object>?> RowAsync(
        this IDbConnection conn, string sql, object? param = null, IDbTransaction? tx = null)
        => (await conn.RowsAsync(sql, param, tx)).FirstOrDefault();
}

public static class DatabaseInitializer
{
    public static async Task InitializeAsync(IServiceProvider services, IHostEnvironment env, ILogger logger)
    {
        var factory = services.GetRequiredService<IDbConnectionFactory>();
        var hasher = services.GetRequiredService<IPasswordHasher>();

        try
        {
            using var conn = factory.CreateConnection();
            await conn.ExecuteAsync(@"CREATE TABLE IF NOT EXISTS password_resets (
                reset_id SERIAL PRIMARY KEY,
                user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
                code_hash VARCHAR(100) NOT NULL,
                expires_at TIMESTAMPTZ NOT NULL,
                attempts INT NOT NULL DEFAULT 0,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
        }
        catch (Exception ex)
        {
            logger.LogWarning("Không tạo được bảng password_resets: {m}", ex.Message);
        }

        if (env.IsDevelopment())
        {
            try
            {
                using var conn = factory.CreateConnection();
                const string sql = "UPDATE users SET password_hash=@h WHERE username=@u AND password_hash LIKE '$2b$12$Example%'";
                await conn.ExecuteAsync(sql, new { h = hasher.Hash("Admin@123"), u = "admin_mtk" });
                await conn.ExecuteAsync(sql, new { h = hasher.Hash("Khach@123"), u = "khach_hang_01" });
            }
            catch (Exception ex)
            {
                logger.LogWarning("Dev seed bỏ qua: {m}", ex.Message);
            }
        }
    }
}
