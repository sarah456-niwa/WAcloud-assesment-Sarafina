using System.ComponentModel.DataAnnotations;

namespace Wacloud.Application.DTOs;

public record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password
);

public record UserDto(
    string Id,
    string Name,
    string Email,
    string Role,
    string Title,
    string Department,
    string Phone,
    string? CustomerRef,
    string AvatarInitials
);

public record LoginResponse(UserDto User, string Token, DateTime ExpiresAtUtc);

public record CreateTicketRequest(
    [Required, MaxLength(50)] string CustomerRef,
    [Required, MaxLength(30)] string PhoneNumber,
    [Required] string Category,
    [Required] string Priority,
    [Required, MinLength(5), MaxLength(200)] string Subject,
    [Required, MinLength(15), MaxLength(4000)] string Description
);

public record UpdateTicketStatusRequest(
    [Required] string Status,
    [MaxLength(500)] string? Comment
);

public record UpdateTicketPriorityRequest(
    [Required] string Priority,
    [MaxLength(500)] string? Reason
);

public record ReopenTicketRequest(
    [Required, MinLength(5), MaxLength(500)] string Reason,
    string? TargetStatus = "Open"
);

public record AssignTicketRequest(string? AgentId);

public record AddTicketNoteRequest(
    [Required, MinLength(2), MaxLength(2000)] string Message,
    bool IsInternal = false,
    string? NoteType = null,
    [Range(0, 86400)] int? DurationSeconds = null,
    [MaxLength(120)] string? Outcome = null
);

public record TicketInteractionDto(
    string Id,
    string AuthorId,
    string AuthorName,
    string AuthorRole,
    string NoteType,
    int? DurationSeconds,
    string? Outcome,
    string Message,
    bool IsInternal,
    DateTime CreatedAt
);

public record TicketStatusHistoryDto(
    string Id,
    string? FromStatus,
    string ToStatus,
    string ChangedByName,
    string ChangedByRole,
    string Comment,
    DateTime ChangedAt
);

public record TicketDto(
    string Id,
    string CustomerId,
    string CustomerName,
    string CustomerRef,
    string PhoneNumber,
    string Category,
    string Priority,
    string Subject,
    string Description,
    string Status,
    string? AssignedAgentId,
    string? AssignedAgentName,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    DateTime DueAt,
    DateTime? ResolvedAt,
    DateTime? ClosedAt,
    bool IsOverdue,
    bool SlaWarningSent,
    IReadOnlyList<TicketInteractionDto> Interactions,
    IReadOnlyList<TicketStatusHistoryDto> StatusHistory
);

public record TicketQueryParams(
    string? Status = null,
    string? Priority = null,
    string? Category = null,
    string? AssignedAgentId = null,
    bool? IsOverdue = null,
    bool? UnassignedOnly = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 20
);

public record AuditLogQueryParams(
    string? Action = null,
    string? Role = null,
    string? EntityType = null,
    string? EntityId = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 25
);

public record AuditLogDto(
    string Id,
    string EntityType,
    string EntityId,
    string Action,
    string? PerformedByUserId,
    string ActorName,
    string ActorEmail,
    string ActorRole,
    string? OldValue,
    string? NewValue,
    string Details,
    DateTime Timestamp
);

public record PagedResult<T>(
    IReadOnlyList<T> Items,
    int TotalCount,
    int Page,
    int PageSize,
    int TotalPages
);

public record SlaSummaryDto(
    int Total,
    int Overdue,
    int Escalated,
    int Unassigned,
    int OnTrack,
    int ComplianceRate
);

public record CurrentUser(
    string Id,
    string Name,
    string Email,
    string Role
);
