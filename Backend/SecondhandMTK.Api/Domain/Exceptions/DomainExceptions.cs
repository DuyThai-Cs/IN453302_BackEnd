namespace MtkApi.Domain.Exceptions;

public abstract class DomainException(string message, int statusCode) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
}

public sealed class ValidationException(string message) : DomainException(message, 400);
public sealed class UnauthorizedDomainException(string message) : DomainException(message, 401);
public sealed class ForbiddenException(string message) : DomainException(message, 403);
public sealed class NotFoundException(string message) : DomainException(message, 404);
public sealed class ConflictException(string message) : DomainException(message, 409);
public sealed class GoneException(string message) : DomainException(message, 410);
