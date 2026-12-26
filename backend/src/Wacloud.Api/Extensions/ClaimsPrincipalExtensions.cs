using System.Security.Claims;
using Wacloud.Application.DTOs;
using Wacloud.Domain.Exceptions;

namespace Wacloud.Api.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static CurrentUser ToCurrentUser(this ClaimsPrincipal principal)
    {
        var id = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        var email = principal.FindFirstValue(ClaimTypes.Email) ?? string.Empty;
        var name = principal.FindFirstValue(ClaimTypes.Name) ?? email;
        var role = principal.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

        if (string.IsNullOrWhiteSpace(id) || string.IsNullOrWhiteSpace(role))
        {
            throw new UnauthorizedException("Invalid authentication token claims.");
        }

        return new CurrentUser(id, name, email, role);
    }
}
