using Wacloud.Application.DTOs;
using Wacloud.Domain.Entities;
using Wacloud.Domain.Workflow;

namespace Wacloud.Application.Mapping;

public static class EntityMappers
{
    public static UserDto ToDto(this User user) => new(
        user.Id,
        user.FullName,
        user.Email,
        user.Role.ToString().ToLowerInvariant(),
        user.Title,
        user.Department,
        user.PhoneNumber,
        user.CustomerReference,
        user.AvatarInitials
    );

    public static TicketDto ToDto(this Ticket ticket, bool includeInternalNotes)
    {
        var interactions = ticket.Interactions
            .Where(n => includeInternalNotes || !n.IsInternal)
            .OrderBy(n => n.CreatedAtUtc)
            .Select(n => new TicketInteractionDto(
                n.Id.ToString(),
                n.AuthorId,
                n.AuthorName,
                n.AuthorRole.ToString().ToLowerInvariant(),
                TicketWorkflow.FormatNoteType(n.NoteType),
                n.DurationSeconds,
                n.Outcome,
                n.Message,
                n.IsInternal,
                n.CreatedAtUtc))
            .ToList();

        var history = ticket.StatusHistory
            .OrderBy(h => h.ChangedAtUtc)
            .Select(h => new TicketStatusHistoryDto(
                h.Id.ToString(),
                h.FromStatus.HasValue ? TicketWorkflow.FormatStatus(h.FromStatus.Value) : null,
                TicketWorkflow.FormatStatus(h.ToStatus),
                h.ChangedByName,
                h.ChangedByRole.ToLowerInvariant(),
                h.Comment,
                h.ChangedAtUtc))
            .ToList();

        var isOverdue = ticket.IsOverdue ||
            (ticket.Status is not (Domain.Enums.TicketStatus.Resolved or Domain.Enums.TicketStatus.Closed)
             && DateTime.UtcNow >= ticket.DueAtUtc);

        return new TicketDto(
            ticket.Id,
            ticket.CustomerId,
            ticket.Customer?.FullName ?? string.Empty,
            ticket.CustomerReference,
            ticket.PhoneNumber,
            TicketWorkflow.FormatCategory(ticket.Category),
            ticket.Priority.ToString(),
            ticket.Subject,
            ticket.Description,
            TicketWorkflow.FormatStatus(ticket.Status),
            ticket.AssignedAgentId,
            ticket.AssignedAgent?.FullName,
            ticket.CreatedAtUtc,
            ticket.UpdatedAtUtc,
            ticket.DueAtUtc,
            ticket.ResolvedAtUtc,
            ticket.ClosedAtUtc,
            isOverdue,
            ticket.SlaWarningSent,
            interactions,
            history
        );
    }
}
