using Wacloud.Domain.Enums;

namespace Wacloud.Domain.Workflow;

/// <summary>
/// Enforces strict server-side ticket state transitions:
/// Open -> In Progress -> Escalated -> Resolved -> Closed.
/// Reopening from Closed requires an explicit Admin Reopen action.
/// </summary>
public static class TicketWorkflow
{
    private static readonly Dictionary<TicketStatus, TicketStatus[]> AllowedTransitions = new()
    {
        [TicketStatus.Open] = new[]
        {
            TicketStatus.InProgress,
            TicketStatus.Escalated,
            TicketStatus.Resolved
        },
        [TicketStatus.InProgress] = new[]
        {
            TicketStatus.Escalated,
            TicketStatus.Resolved
        },
        [TicketStatus.Escalated] = new[]
        {
            TicketStatus.InProgress,
            TicketStatus.Resolved
        },
        [TicketStatus.Resolved] = new[]
        {
            TicketStatus.Closed,
            TicketStatus.InProgress
        },
        [TicketStatus.Closed] = Array.Empty<TicketStatus>()
    };

    public static bool CanTransition(TicketStatus from, TicketStatus to)
    {
        if (from == to) return false;
        return AllowedTransitions.TryGetValue(from, out var targets) && targets.Contains(to);
    }

    public static string GetAllowedTargetsDescription(TicketStatus from)
    {
        if (from == TicketStatus.Closed)
        {
            return "none (Admin must use explicit Reopen action)";
        }

        return AllowedTransitions.TryGetValue(from, out var targets) && targets.Length > 0
            ? string.Join(", ", targets.Select(FormatStatus))
            : "none";
    }

    public static string FormatStatus(TicketStatus status) => status switch
    {
        TicketStatus.InProgress => "In Progress",
        _ => status.ToString()
    };

    public static string FormatCategory(TicketCategory category) => category switch
    {
        TicketCategory.GeneralInquiry => "General Inquiry",
        _ => category.ToString()
    };

    public static string FormatNoteType(InteractionNoteType noteType) => noteType switch
    {
        InteractionNoteType.InboundCall => "Inbound Call",
        InteractionNoteType.OutboundCallback => "Outbound Callback",
        InteractionNoteType.PortalUpdate => "Portal Update",
        InteractionNoteType.InternalNote => "Internal Note",
        _ => noteType.ToString()
    };

    public static TicketStatus ParseStatus(string value)
    {
        var normalized = (value ?? string.Empty).Replace(" ", "", StringComparison.Ordinal).Trim();
        if (Enum.TryParse<TicketStatus>(normalized, ignoreCase: true, out var status))
        {
            return status;
        }
        throw new ArgumentException($"Unsupported ticket status '{value}'.");
    }

    public static TicketCategory ParseCategory(string value)
    {
        var normalized = (value ?? string.Empty).Replace(" ", "", StringComparison.Ordinal).Trim();
        if (Enum.TryParse<TicketCategory>(normalized, ignoreCase: true, out var category))
        {
            return category;
        }
        throw new ArgumentException($"Unsupported ticket category '{value}'.");
    }

    public static TicketPriority ParsePriority(string value)
    {
        var normalized = (value ?? string.Empty).Trim();
        if (Enum.TryParse<TicketPriority>(normalized, ignoreCase: true, out var priority))
        {
            return priority;
        }
        throw new ArgumentException($"Unsupported ticket priority '{value}'.");
    }

    public static InteractionNoteType ParseNoteType(string? value, bool isInternal)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return isInternal ? InteractionNoteType.InternalNote : InteractionNoteType.PortalUpdate;
        }

        var normalized = value.Replace(" ", "", StringComparison.Ordinal).Trim();
        if (Enum.TryParse<InteractionNoteType>(normalized, ignoreCase: true, out var noteType))
        {
            return noteType;
        }
        throw new ArgumentException($"Unsupported note type '{value}'.");
    }
}
