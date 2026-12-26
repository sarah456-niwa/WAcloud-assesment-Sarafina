namespace Wacloud.Domain.Exceptions;

public abstract class DomainException : Exception
{
    public int StatusCode { get; }

    protected DomainException(string message, int statusCode) : base(message)
    {
        StatusCode = statusCode;
    }
}

public class ValidationException : DomainException
{
    public ValidationException(string message) : base(message, 400) { }
}

public class UnauthorizedException : DomainException
{
    public UnauthorizedException(string message = "Invalid credentials or unauthorized request.")
        : base(message, 401) { }
}

public class ForbiddenException : DomainException
{
    public ForbiddenException(string message = "You do not have permission to perform this action.")
        : base(message, 403) { }
}

public class NotFoundException : DomainException
{
    public NotFoundException(string message) : base(message, 404) { }
}

public class ConflictException : DomainException
{
    public ConflictException(string message) : base(message, 409) { }
}
