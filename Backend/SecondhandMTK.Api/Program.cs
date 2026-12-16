using System.Text;
using Dapper;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using MtkApi;

DefaultTypeMap.MatchNamesWithUnderscores = true;
var b = WebApplication.CreateBuilder(args);

b.Services.AddSingleton<Db>();
b.Services.AddSingleton<TokenService>();
b.Services.AddSingleton<QrService>();
b.Services.AddSingleton<EmailService>();
b.Services.AddControllers();
b.Services.AddCors(o => o.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

b.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.MapInboundClaims = false;
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = false, ValidateAudience = false, ClockSkew = TimeSpan.Zero,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(b.Configuration["Jwt:Key"]!)),
        RoleClaimType = "role", NameClaimType = "sub"
    };
});
b.Services.AddAuthorization();

b.Services.AddEndpointsApiExplorer();
b.Services.AddSwaggerGen(o =>
{
    o.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    { Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT", In = ParameterLocation.Header });
    o.AddSecurityRequirement(new OpenApiSecurityRequirement {{
        new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } },
        Array.Empty<string>() }});
});

var app = b.Build();

// Tự tạo bảng mã đặt lại mật khẩu nếu chưa có
try
{
    using var c0 = app.Services.GetRequiredService<Db>().Create();
    await c0.ExecuteAsync(@"CREATE TABLE IF NOT EXISTS password_resets (
        reset_id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        code_hash VARCHAR(100) NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        attempts INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
}
catch (Exception e) { app.Logger.LogWarning("Không tạo được bảng password_resets: {m}", e.Message); }

// DEV: file SQL mẫu chứa hash giả -> đặt lại mật khẩu thật để đăng nhập được
if (app.Environment.IsDevelopment())
{
    try
    {
        using var c = app.Services.GetRequiredService<Db>().Create();
        const string sql = "UPDATE users SET password_hash=@h WHERE username=@u AND password_hash LIKE '$2b$12$Example%'";
        await c.ExecuteAsync(sql, new { h = BCrypt.Net.BCrypt.HashPassword("Admin@123"), u = "admin_mtk" });
        await c.ExecuteAsync(sql, new { h = BCrypt.Net.BCrypt.HashPassword("Khach@123"), u = "khach_hang_01" });
    }
    catch (Exception e) { app.Logger.LogWarning("Dev seed bỏ qua: {m}", e.Message); }
}

app.UseSwagger(); app.UseSwaggerUI();
app.UseCors();
app.UseDefaultFiles(); app.UseStaticFiles();   // đặt frontend vào wwwroot
app.UseAuthentication(); app.UseAuthorization();
app.MapControllers();
app.Run();
