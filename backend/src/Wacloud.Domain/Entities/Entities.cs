using Wacloud.Domain.Enums;

namespace Wacloud.Domain.Entities;

public class User
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public UserRole Role { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string? CustomerReference { get; set; }
    public string AvatarInitials { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public ICollection<Ticket> CustomerTickets { get; set; } = new List<Ticket>();
    public ICollection<Ticket> AssignedTickets { get; set; } = new List<Ticket>();
}

public class Ticket
{
    public string Id { get; set; } = string.Empty; // e.g. WC-1001
    public string CustomerId { get; set; } = string.Empty;
    public User? Customer { get; set; }
    public string CustomerReference { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public TicketCategory Category { get; set; }
    public TicketPriority Priority { get; set; }
    public string Subject { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public TicketStatus Status { get; set; } = TicketStatus.Open;

    public string? AssignedAgentId { get; set; }
    public User? AssignedAgent { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime DueAtUtc { get; set; }
    public DateTime? ResolvedAtUtc { get; set; }
    public DateTime? ClosedAtUtc { get; set; }

    public bool IsOverdue { get; set; }
    public bool SlaWarningSent { get; set; }

    // Optimistic concurrency token for concurrent claim/assign protection in SQL Server
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();

    public ICollection<TicketInteraction> Interactions { get; set; } = new List<TicketInteraction>();
    public ICollection<TicketStatusHistory> StatusHistory { get; set; } = new List<TicketStatusHistory>();
}

public class TicketInteraction
{
    public long Id { get; set; }
    public string TicketId { get; set; } = string.Empty;
    public Ticket? Ticket { get; set; }

    public string AuthorId { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public UserRole AuthorRole { get; set; }

    public InteractionNoteType NoteType { get; set; } = InteractionNoteType.PortalUpdate;
    public int? DurationSeconds { get; set; }
    public string? Outcome { get; set; }
    public string Message { get; set; } = string.Empty;
    public bool IsInternal { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class TicketStatusHistory
{
    public long Id { get; set; }
    public string TicketId { get; set; } = string.Empty;
    public Ticket? Ticket { get; set; }

    public TicketStatus? FromStatus { get; set; }
    public TicketStatus ToStatus { get; set; }
    public string ChangedByUserId { get; set; } = string.Empty;
    public string ChangedByName { get; set; } = string.Empty;
    public string ChangedByRole { get; set; } = string.Empty;
    public string Comment { get; set; } = string.Empty;
    public DateTime ChangedAtUtc { get; set; } = DateTime.UtcNow;
}

/// <summary>
/// Immutable append-only audit log entry. Sensitive values must never be persisted here.
/// </summary>
public class AuditLog
{
    public long Id { get; set; }
    public string EntityType { get; set; } = string.Empty;
    public string EntityId { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public string? PerformedByUserId { get; set; }
    public string PerformedByName { get; set; } = string.Empty;
    public string PerformedByRole { get; set; } = string.Empty;
    public string? OldValue { get; set; }
    public string? NewValue { get; set; }
    public string Details { get; set; } = string.Empty;
    public DateTime TimestampUtc { get; set; } = DateTime.UtcNow;
}
