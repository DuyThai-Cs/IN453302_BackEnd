using System.Text;
using Dapper;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using MtkApi.Application.Abstractions;
using MtkApi.Application.DTOs;
using MtkApi.Application.Services;
using MtkApi.Infrastructure.Email;
using MtkApi.Infrastructure.Persistence;
using MtkApi.Infrastructure.Reporting;
using MtkApi.Infrastructure.Security;
using MtkApi.Middleware;

DefaultTypeMap.MatchNamesWithUnderscores = true;
var b = WebApplication.CreateBuilder(args);

// ===== Composition Root: đăng ký Dependency Injection theo từng tầng (DIP) =====
// Infrastructure (Singleton: stateless / factory / crypto)
b.Services.AddSingleton<IDbConnectionFactory, NpgsqlConnectionFactory>();
b.Services.AddSingleton<IPasswordHasher, BCryptPasswordHasher>();
b.Services.AddSingleton<ITokenService, JwtTokenService>();
b.Services.AddSingleton<IQrPaymentService, HmacQrPaymentService>();
b.Services.AddSingleton<IEmailService, SmtpEmailService>();
b.Services.AddSingleton<IInvoiceRenderer, HtmlInvoiceRenderer>();
b.Services.AddSingleton<ISalesReportExporter, CsvSalesReportExporter>();
b.Services.AddSingleton(new PaymentOptions { WebhookSecret = b.Configuration["Payment:WebhookSecret"] ?? string.Empty });

// Persistence (Scoped: Unit of Work & Repositories theo vòng đời HTTP request)
b.Services.AddScoped<IUnitOfWork, PostgresUnitOfWork>();
b.Services.AddScoped<IUserRepository, PostgresUserRepository>();
b.Services.AddScoped<IPasswordResetRepository, PostgresPasswordResetRepository>();
b.Services.AddScoped<ICategoryRepository, PostgresCategoryRepository>();
b.Services.AddScoped<IProductRepository, PostgresProductRepository>();
b.Services.AddScoped<ICartRepository, PostgresCartRepository>();
b.Services.AddScoped<IOrderRepository, PostgresOrderRepository>();
b.Services.AddScoped<IPaymentRepository, PostgresPaymentRepository>();
b.Services.AddScoped<IReviewRepository, PostgresReviewRepository>();
b.Services.AddScoped<IAdminReportRepository, PostgresAdminReportRepository>();

// Application Services (Scoped: xử lý use-case nghiệp vụ)
b.Services.AddScoped<IAuthService, AuthService>();
b.Services.AddScoped<ICatalogService, CatalogService>();
b.Services.AddScoped<ICartService, CartService>();
b.Services.AddScoped<IOrderService, OrderService>();
b.Services.AddScoped<IPaymentService, PaymentService>();
b.Services.AddScoped<IAdminService, AdminService>();

// Presentation
b.Services.AddControllers();
b.Services.AddCors(o => o.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

b.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.MapInboundClaims = false;
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = false,
        ValidateAudience = false,
        ClockSkew = TimeSpan.Zero,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(b.Configuration["Jwt:Key"]!)),
        RoleClaimType = "role",
        NameClaimType = "sub"
    };
});
b.Services.AddAuthorization();

b.Services.AddEndpointsApiExplorer();
b.Services.AddSwaggerGen(o =>
{
    o.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header
    });
    o.AddSecurityRequirement(new OpenApiSecurityRequirement {{
        new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } },
        Array.Empty<string>() }});
});

var app = b.Build();

await DatabaseInitializer.InitializeAsync(app.Services, app.Environment, app.Logger);

app.UseMiddleware<DomainExceptionMiddleware>();
app.UseSwagger();
app.UseSwaggerUI();
app.UseCors();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
