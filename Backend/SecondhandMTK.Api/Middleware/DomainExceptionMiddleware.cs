using MtkApi.Domain.Exceptions;

namespace MtkApi.Middleware;

/// <summary>
/// Middleware ánh xạ thống nhất DomainException thành HTTP status code và JSON { message }.
/// </summary>
public sealed class DomainExceptionMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (DomainException ex)
        {
            context.Response.StatusCode = ex.StatusCode;
            context.Response.ContentType = "application/json; charset=utf-8";
            await context.Response.WriteAsJsonAsync(new { message = ex.Message });
        }
    }
}
