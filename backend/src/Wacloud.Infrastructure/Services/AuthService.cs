using Microsoft.EntityFrameworkCore;
using Wacloud.Application.DTOs;
using Wacloud.Application.Interfaces;
using Wacloud.Application.Mapping;
using Wacloud.Domain.Exceptions;
using Wacloud.Infrastructure.Data;

namespace Wacloud.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _dbContext;
    private readonly IPasswordHasherService _passwordHasher;
    private readonly ITokenService _tokenService;
    private readonly IAuditService _auditService;

    public AuthService(
        AppDbContext dbContext,
        IPasswordHasherService passwordHasher,
        ITokenService tokenService,
        IAuditService auditService)
    {
        _dbContext = dbContext;
        _passwordHasher = passwordHasher;
        _tokenService = tokenService;
        _auditService = auditService;
    }

    public async Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _dbContext.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail && u.IsActive, ct);

        if (user is null || !_passwordHasher.VerifyPassword(user, request.Password, user.PasswordHash))
        {
            throw new UnauthorizedException("Invalid email address or password.");
        }

        var (token, expiresAtUtc) = _tokenService.GenerateToken(user);

        _auditService.Stage(
            entityType: "User",
            entityId: user.Id,
            action: "UserLoggedIn",
            performedByUserId: user.Id,
            performedByName: user.FullName,
            performedByRole: user.Role.ToString(),
            oldValue: null,
            newValue: null,
            details: $"{user.FullName} ({user.Role}) authenticated via JWT");

        await _dbContext.SaveChangesAsync(ct);

        return new LoginResponse(user.ToDto(), token, expiresAtUtc);
    }

    public async Task<UserDto> GetCurrentUserAsync(string userId, CancellationToken ct = default)
    {
        var user = await _dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId && u.IsActive, ct);

        if (user is null)
        {
            throw new NotFoundException("Authenticated user account was not found.");
        }

        return user.ToDto();
    }
}
