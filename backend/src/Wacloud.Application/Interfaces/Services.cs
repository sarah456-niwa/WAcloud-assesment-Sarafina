using Wacloud.Application.DTOs;
using Wacloud.Domain.Entities;

namespace Wacloud.Application.Interfaces;

public interface ITokenService
{
    (string Token, DateTime ExpiresAtUtc) GenerateToken(User user);
}

public interface IPasswordHasherService
{
    string HashPassword(User user, string plainPassword);
    bool VerifyPassword(User user, string plainPassword, string hashedPassword);
}

public interface IAuthService
{
    Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<UserDto> GetCurrentUserAsync(string userId, CancellationToken ct = default);
}

public interface ITicketService
{
    Task<PagedResult<TicketDto>> GetTicketsAsync(TicketQueryParams query, CurrentUser actor, CancellationToken ct = default);
    Task<PagedResult<TicketDto>> GetUnassignedQueueAsync(TicketQueryParams query, CancellationToken ct = default);
    Task<PagedResult<TicketDto>> GetAssignedToAgentAsync(string agentId, TicketQueryParams query, CancellationToken ct = default);
    Task<TicketDto> GetTicketByIdAsync(string ticketId, CurrentUser actor, CancellationToken ct = default);
    Task<TicketDto> CreateTicketAsync(CreateTicketRequest request, CurrentUser actor, CancellationToken ct = default);
    Task<TicketDto> ClaimTicketAsync(string ticketId, CurrentUser agent, CancellationToken ct = default);
    Task<TicketDto> AssignTicketAsync(string ticketId, string? agentId, CurrentUser admin, CancellationToken ct = default);
    Task<TicketDto> UpdateStatusAsync(string ticketId, UpdateTicketStatusRequest request, CurrentUser actor, CancellationToken ct = default);
    Task<TicketDto> UpdatePriorityAsync(string ticketId, UpdateTicketPriorityRequest request, CurrentUser actor, CancellationToken ct = default);
    Task<TicketDto> ReopenTicketAsync(string ticketId, ReopenTicketRequest request, CurrentUser admin, CancellationToken ct = default);
    Task<TicketDto> AddNoteAsync(string ticketId, AddTicketNoteRequest request, CurrentUser actor, CancellationToken ct = default);
}

public interface IAdminService
{
    Task<IReadOnlyList<UserDto>> GetAgentsAsync(CancellationToken ct = default);
    Task<SlaSummaryDto> GetSlaSummaryAsync(CancellationToken ct = default);
    Task<PagedResult<AuditLogDto>> GetAuditLogsAsync(AuditLogQueryParams query, CancellationToken ct = default);
}

public interface IAuditService
{
    void Stage(
        string entityType,
        string entityId,
        string action,
        string? performedByUserId,
        string performedByName,
        string performedByRole,
        string? oldValue,
        string? newValue,
        string details);

    string Sanitize(string? value);
}

public interface ISlaCalculator
{
    TimeSpan GetSlaWindow(Wacloud.Domain.Enums.TicketPriority priority);
    DateTime CalculateDueAtUtc(DateTime createdAtUtc, Wacloud.Domain.Enums.TicketPriority priority);
    bool IsBreached(Ticket ticket, DateTime utcNow);
    bool IsApproaching(Ticket ticket, DateTime utcNow);
}
