using Microsoft.EntityFrameworkCore;
using Wacloud.Application.DTOs;
using Wacloud.Application.Interfaces;
using Wacloud.Application.Mapping;
using Wacloud.Domain.Entities;
using Wacloud.Domain.Enums;
using Wacloud.Domain.Exceptions;
using Wacloud.Domain.Workflow;
using Wacloud.Infrastructure.Data;

namespace Wacloud.Infrastructure.Services;

public class TicketService : ITicketService
{
    private readonly AppDbContext _dbContext;
    private readonly IAuditService _auditService;
    private readonly ISlaCalculator _slaCalculator;

    public TicketService(
        AppDbContext dbContext,
        IAuditService auditService,
        ISlaCalculator slaCalculator)
    {
        _dbContext = dbContext;
        _auditService = auditService;
        _slaCalculator = slaCalculator;
    }

    public async Task<PagedResult<TicketDto>> GetTicketsAsync(
        TicketQueryParams query,
        CurrentUser actor,
        CancellationToken ct = default)
    {
        var q = BuildBaseQuery();

        if (string.Equals(actor.Role, nameof(UserRole.Customer), StringComparison.OrdinalIgnoreCase))
        {
            q = q.Where(t => t.CustomerId == actor.Id);
        }
        else if (string.Equals(actor.Role, nameof(UserRole.Agent), StringComparison.OrdinalIgnoreCase))
        {
            q = q.Where(t => t.AssignedAgentId == null || t.AssignedAgentId == actor.Id);
        }

        q = ApplyFilters(q, query);
        var includeInternal = !string.Equals(actor.Role, nameof(UserRole.Customer), StringComparison.OrdinalIgnoreCase);

        return await ExecutePagedAsync(q, query, includeInternal, ct);
    }

    public async Task<PagedResult<TicketDto>> GetUnassignedQueueAsync(
        TicketQueryParams query,
        CancellationToken ct = default)
    {
        var q = BuildBaseQuery().Where(t => t.AssignedAgentId == null);
        q = ApplyFilters(q, query);
        return await ExecutePagedAsync(q, query, includeInternalNotes: true, ct);
    }

    public async Task<PagedResult<TicketDto>> GetAssignedToAgentAsync(
        string agentId,
        TicketQueryParams query,
        CancellationToken ct = default)
    {
        var q = BuildBaseQuery().Where(t => t.AssignedAgentId == agentId);
        q = ApplyFilters(q, query);
        return await ExecutePagedAsync(q, query, includeInternalNotes: true, ct);
    }

    public async Task<TicketDto> GetTicketByIdAsync(
        string ticketId,
        CurrentUser actor,
        CancellationToken ct = default)
    {
        var ticket = await BuildBaseQuery()
            .FirstOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket is null)
        {
            throw new NotFoundException($"Ticket '{ticketId}' was not found.");
        }

        EnsureCanView(ticket, actor);
        var includeInternal = !string.Equals(actor.Role, nameof(UserRole.Customer), StringComparison.OrdinalIgnoreCase);
        return ticket.ToDto(includeInternal);
    }

    public async Task<TicketDto> CreateTicketAsync(
        CreateTicketRequest request,
        CurrentUser actor,
        CancellationToken ct = default)
    {
        TicketCategory category;
        TicketPriority priority;
        try
        {
            category = TicketWorkflow.ParseCategory(request.Category);
            priority = TicketWorkflow.ParsePriority(request.Priority);
        }
        catch (ArgumentException ex)
        {
            throw new ValidationException(ex.Message);
        }

        var now = DateTime.UtcNow;
        var nextId = await GenerateNextTicketIdAsync(ct);

        var ticket = new Ticket
        {
            Id = nextId,
            CustomerId = actor.Id,
            CustomerReference = request.CustomerRef.Trim(),
            PhoneNumber = request.PhoneNumber.Trim(),
            Category = category,
            Priority = priority,
            Subject = request.Subject.Trim(),
            Description = request.Description.Trim(),
            Status = TicketStatus.Open,
            AssignedAgentId = null,
            CreatedAtUtc = now,
            UpdatedAtUtc = now,
            DueAtUtc = _slaCalculator.CalculateDueAtUtc(now, priority),
            IsOverdue = false,
            SlaWarningSent = false
        };

        ticket.StatusHistory.Add(new TicketStatusHistory
        {
            TicketId = nextId,
            FromStatus = null,
            ToStatus = TicketStatus.Open,
            ChangedByUserId = actor.Id,
            ChangedByName = actor.Name,
            ChangedByRole = actor.Role,
            Comment = "Ticket created via support portal",
            ChangedAtUtc = now
        });

        _dbContext.Tickets.Add(ticket);

        _auditService.Stage(
            entityType: "Ticket",
            entityId: nextId,
            action: "TicketCreated",
            performedByUserId: actor.Id,
            performedByName: actor.Name,
            performedByRole: actor.Role,
            oldValue: null,
            newValue: $"Status=Open, Priority={priority}, Category={TicketWorkflow.FormatCategory(category)}",
            details: $"Created {priority} {TicketWorkflow.FormatCategory(category)} ticket: {ticket.Subject}");

        await _dbContext.SaveChangesAsync(ct);

        return await GetTicketByIdAsync(nextId, actor, ct);
    }

    public async Task<TicketDto> ClaimTicketAsync(
        string ticketId,
        CurrentUser agent,
        CancellationToken ct = default)
    {
        var ticket = await _dbContext.Tickets
            .Include(t => t.StatusHistory)
            .FirstOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket is null)
        {
            throw new NotFoundException($"Ticket '{ticketId}' was not found.");
        }

        if (!string.IsNullOrEmpty(ticket.AssignedAgentId))
        {
            throw new ConflictException(
                $"Ticket '{ticketId}' has already been claimed or assigned.");
        }

        var now = DateTime.UtcNow;
        var previousStatus = ticket.Status;
        ticket.AssignedAgentId = agent.Id;
        ticket.UpdatedAtUtc = now;

        if (ticket.Status == TicketStatus.Open)
        {
            ticket.Status = TicketStatus.InProgress;
            ticket.StatusHistory.Add(new TicketStatusHistory
            {
                TicketId = ticket.Id,
                FromStatus = previousStatus,
                ToStatus = TicketStatus.InProgress,
                ChangedByUserId = agent.Id,
                ChangedByName = agent.Name,
                ChangedByRole = agent.Role,
                Comment = $"Ticket claimed by {agent.Name}",
                ChangedAtUtc = now
            });

            _auditService.Stage(
                entityType: "Ticket",
                entityId: ticket.Id,
                action: "StatusChanged",
                performedByUserId: agent.Id,
                performedByName: agent.Name,
                performedByRole: agent.Role,
                oldValue: TicketWorkflow.FormatStatus(previousStatus),
                newValue: TicketWorkflow.FormatStatus(TicketStatus.InProgress),
                details: $"Status moved to In Progress upon claim by {agent.Name}");
        }

        _auditService.Stage(
            entityType: "Ticket",
            entityId: ticket.Id,
            action: "Assigned",
            performedByUserId: agent.Id,
            performedByName: agent.Name,
            performedByRole: agent.Role,
            oldValue: "Unassigned",
            newValue: agent.Name,
            details: $"Agent {agent.Name} claimed ticket {ticket.Id} from unassigned queue");

        try
        {
            await _dbContext.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflictException(
                $"Ticket '{ticketId}' was modified concurrently. Please refresh and try again.");
        }

        return await GetTicketByIdAsync(ticketId, agent, ct);
    }

    public async Task<TicketDto> AssignTicketAsync(
        string ticketId,
        string? agentId,
        CurrentUser admin,
        CancellationToken ct = default)
    {
        var ticket = await _dbContext.Tickets
            .Include(t => t.AssignedAgent)
            .Include(t => t.StatusHistory)
            .FirstOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket is null)
        {
            throw new NotFoundException($"Ticket '{ticketId}' was not found.");
        }

        User? targetAgent = null;
        if (!string.IsNullOrWhiteSpace(agentId))
        {
            targetAgent = await _dbContext.Users
                .FirstOrDefaultAsync(u => u.Id == agentId && u.Role == UserRole.Agent && u.IsActive, ct);

            if (targetAgent is null)
            {
                throw new ValidationException($"Active agent '{agentId}' was not found.");
            }
        }

        var oldOwnerName = ticket.AssignedAgent?.FullName ?? "Unassigned";
        var newOwnerName = targetAgent?.FullName ?? "Unassigned";
        var isReassign = ticket.AssignedAgentId != null && targetAgent != null;

        ticket.AssignedAgentId = targetAgent?.Id;
        ticket.UpdatedAtUtc = DateTime.UtcNow;

        ticket.StatusHistory.Add(new TicketStatusHistory
        {
            TicketId = ticket.Id,
            FromStatus = ticket.Status,
            ToStatus = ticket.Status,
            ChangedByUserId = admin.Id,
            ChangedByName = admin.Name,
            ChangedByRole = admin.Role,
            Comment = targetAgent is not null
                ? $"Assigned ticket to {targetAgent.FullName}"
                : "Unassigned ticket back to shared queue",
            ChangedAtUtc = ticket.UpdatedAtUtc
        });

        _auditService.Stage(
            entityType: "Ticket",
            entityId: ticket.Id,
            action: isReassign ? "Reassigned" : "Assigned",
            performedByUserId: admin.Id,
            performedByName: admin.Name,
            performedByRole: admin.Role,
            oldValue: oldOwnerName,
            newValue: newOwnerName,
            details: $"Changed ticket assignment from {oldOwnerName} to {newOwnerName}");

        await _dbContext.SaveChangesAsync(ct);

        return await GetTicketByIdAsync(ticketId, admin, ct);
    }

    public async Task<TicketDto> UpdateStatusAsync(
        string ticketId,
        UpdateTicketStatusRequest request,
        CurrentUser actor,
        CancellationToken ct = default)
    {
        TicketStatus targetStatus;
        try
        {
            targetStatus = TicketWorkflow.ParseStatus(request.Status);
        }
        catch (ArgumentException ex)
        {
            throw new ValidationException(ex.Message);
        }

        var ticket = await _dbContext.Tickets
            .Include(t => t.StatusHistory)
            .FirstOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket is null)
        {
            throw new NotFoundException($"Ticket '{ticketId}' was not found.");
        }

        EnsureCanModify(ticket, actor);

        if (ticket.Status == targetStatus)
        {
            return await GetTicketByIdAsync(ticketId, actor, ct);
        }

        if (!TicketWorkflow.CanTransition(ticket.Status, targetStatus))
        {
            var allowed = TicketWorkflow.GetAllowedTargetsDescription(ticket.Status);
            throw new ConflictException(
                $"Invalid status transition from '{TicketWorkflow.FormatStatus(ticket.Status)}' to '{TicketWorkflow.FormatStatus(targetStatus)}'. Allowed next states: {allowed}.");
        }

        var now = DateTime.UtcNow;
        var oldStatus = ticket.Status;
        ticket.Status = targetStatus;
        ticket.UpdatedAtUtc = now;

        if (targetStatus == TicketStatus.Resolved)
        {
            ticket.ResolvedAtUtc = now;
            ticket.IsOverdue = false;
        }
        else if (targetStatus == TicketStatus.Closed)
        {
            ticket.ClosedAtUtc = now;
            ticket.IsOverdue = false;
        }

        var comment = string.IsNullOrWhiteSpace(request.Comment)
            ? $"Status updated to {TicketWorkflow.FormatStatus(targetStatus)}"
            : request.Comment.Trim();

        ticket.StatusHistory.Add(new TicketStatusHistory
        {
            TicketId = ticket.Id,
            FromStatus = oldStatus,
            ToStatus = targetStatus,
            ChangedByUserId = actor.Id,
            ChangedByName = actor.Name,
            ChangedByRole = actor.Role,
            Comment = comment,
            ChangedAtUtc = now
        });

        _auditService.Stage(
            entityType: "Ticket",
            entityId: ticket.Id,
            action: targetStatus == TicketStatus.Escalated ? "TicketEscalated" : "StatusChanged",
            performedByUserId: actor.Id,
            performedByName: actor.Name,
            performedByRole: actor.Role,
            oldValue: TicketWorkflow.FormatStatus(oldStatus),
            newValue: TicketWorkflow.FormatStatus(targetStatus),
            details: $"{comment} ({TicketWorkflow.FormatStatus(oldStatus)} -> {TicketWorkflow.FormatStatus(targetStatus)})");

        await _dbContext.SaveChangesAsync(ct);

        return await GetTicketByIdAsync(ticketId, actor, ct);
    }

    public async Task<TicketDto> UpdatePriorityAsync(
        string ticketId,
        UpdateTicketPriorityRequest request,
        CurrentUser actor,
        CancellationToken ct = default)
    {
        TicketPriority newPriority;
        try
        {
            newPriority = TicketWorkflow.ParsePriority(request.Priority);
        }
        catch (ArgumentException ex)
        {
            throw new ValidationException(ex.Message);
        }

        var ticket = await _dbContext.Tickets.FirstOrDefaultAsync(t => t.Id == ticketId, ct);
        if (ticket is null)
        {
            throw new NotFoundException($"Ticket '{ticketId}' was not found.");
        }

        EnsureCanModify(ticket, actor);

        if (ticket.Priority == newPriority)
        {
            return await GetTicketByIdAsync(ticketId, actor, ct);
        }

        var oldPriority = ticket.Priority;
        var isEscalation = newPriority > oldPriority;
        ticket.Priority = newPriority;
        ticket.DueAtUtc = _slaCalculator.CalculateDueAtUtc(ticket.CreatedAtUtc, newPriority);
        ticket.IsOverdue = _slaCalculator.IsBreached(ticket, DateTime.UtcNow);
        ticket.UpdatedAtUtc = DateTime.UtcNow;

        _auditService.Stage(
            entityType: "Ticket",
            entityId: ticket.Id,
            action: isEscalation ? "PriorityEscalated" : "PriorityChanged",
            performedByUserId: actor.Id,
            performedByName: actor.Name,
            performedByRole: actor.Role,
            oldValue: oldPriority.ToString(),
            newValue: newPriority.ToString(),
            details: string.IsNullOrWhiteSpace(request.Reason)
                ? $"Priority changed from {oldPriority} to {newPriority}"
                : $"Priority changed from {oldPriority} to {newPriority}: {request.Reason.Trim()}");

        await _dbContext.SaveChangesAsync(ct);

        return await GetTicketByIdAsync(ticketId, actor, ct);
    }

    public async Task<TicketDto> ReopenTicketAsync(
        string ticketId,
        ReopenTicketRequest request,
        CurrentUser admin,
        CancellationToken ct = default)
    {
        var ticket = await _dbContext.Tickets
            .Include(t => t.StatusHistory)
            .FirstOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket is null)
        {
            throw new NotFoundException($"Ticket '{ticketId}' was not found.");
        }

        if (ticket.Status is not (TicketStatus.Closed or TicketStatus.Resolved))
        {
            throw new ConflictException(
                "Only Closed or Resolved tickets can be explicitly reopened.");
        }

        var target = TicketWorkflow.ParseStatus(request.TargetStatus ?? "Open");
        if (target is not (TicketStatus.Open or TicketStatus.InProgress))
        {
            throw new ValidationException("Reopen target status must be Open or In Progress.");
        }

        var oldStatus = ticket.Status;
        var now = DateTime.UtcNow;
        ticket.Status = target;
        ticket.ClosedAtUtc = null;
        ticket.ResolvedAtUtc = null;
        ticket.DueAtUtc = _slaCalculator.CalculateDueAtUtc(now, ticket.Priority);
        ticket.IsOverdue = false;
        ticket.SlaWarningSent = false;
        ticket.UpdatedAtUtc = now;

        var comment = $"Reopened by Admin: {request.Reason.Trim()}";

        ticket.StatusHistory.Add(new TicketStatusHistory
        {
            TicketId = ticket.Id,
            FromStatus = oldStatus,
            ToStatus = target,
            ChangedByUserId = admin.Id,
            ChangedByName = admin.Name,
            ChangedByRole = admin.Role,
            Comment = comment,
            ChangedAtUtc = now
        });

        _auditService.Stage(
            entityType: "Ticket",
            entityId: ticket.Id,
            action: "TicketReopened",
            performedByUserId: admin.Id,
            performedByName: admin.Name,
            performedByRole: admin.Role,
            oldValue: TicketWorkflow.FormatStatus(oldStatus),
            newValue: TicketWorkflow.FormatStatus(target),
            details: comment);

        await _dbContext.SaveChangesAsync(ct);

        return await GetTicketByIdAsync(ticketId, admin, ct);
    }

    public async Task<TicketDto> AddNoteAsync(
        string ticketId,
        AddTicketNoteRequest request,
        CurrentUser actor,
        CancellationToken ct = default)
    {
        var ticket = await _dbContext.Tickets
            .Include(t => t.Interactions)
            .FirstOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket is null)
        {
            throw new NotFoundException($"Ticket '{ticketId}' was not found.");
        }

        EnsureCanModify(ticket, actor);

        InteractionNoteType noteType;
        try
        {
            noteType = TicketWorkflow.ParseNoteType(request.NoteType, request.IsInternal);
        }
        catch (ArgumentException ex)
        {
            throw new ValidationException(ex.Message);
        }

        var roleEnum = Enum.TryParse<UserRole>(actor.Role, ignoreCase: true, out var parsedRole)
            ? parsedRole
            : UserRole.Agent;

        var now = DateTime.UtcNow;
        ticket.Interactions.Add(new TicketInteraction
        {
            TicketId = ticket.Id,
            AuthorId = actor.Id,
            AuthorName = actor.Name,
            AuthorRole = roleEnum,
            NoteType = noteType,
            DurationSeconds = request.DurationSeconds,
            Outcome = request.Outcome?.Trim(),
            Message = request.Message.Trim(),
            IsInternal = request.IsInternal || noteType == InteractionNoteType.InternalNote,
            CreatedAtUtc = now
        });
        ticket.UpdatedAtUtc = now;

        _auditService.Stage(
            entityType: "Ticket",
            entityId: ticket.Id,
            action: "NoteAdded",
            performedByUserId: actor.Id,
            performedByName: actor.Name,
            performedByRole: actor.Role,
            oldValue: null,
            newValue: TicketWorkflow.FormatNoteType(noteType),
            details: $"Logged {TicketWorkflow.FormatNoteType(noteType)} note ({(request.IsInternal ? "internal" : "customer-visible")})");

        await _dbContext.SaveChangesAsync(ct);

        return await GetTicketByIdAsync(ticketId, actor, ct);
    }

    private IQueryable<Ticket> BuildBaseQuery() =>
        _dbContext.Tickets
            .AsNoTracking()
            .Include(t => t.Customer)
            .Include(t => t.AssignedAgent)
            .Include(t => t.Interactions)
            .Include(t => t.StatusHistory)
            .AsSplitQuery();

    private static IQueryable<Ticket> ApplyFilters(IQueryable<Ticket> query, TicketQueryParams p)
    {
        if (!string.IsNullOrWhiteSpace(p.Status) && !p.Status.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            var status = TicketWorkflow.ParseStatus(p.Status);
            query = query.Where(t => t.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(p.Priority) && !p.Priority.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            var priority = TicketWorkflow.ParsePriority(p.Priority);
            query = query.Where(t => t.Priority == priority);
        }

        if (!string.IsNullOrWhiteSpace(p.Category) && !p.Category.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            var category = TicketWorkflow.ParseCategory(p.Category);
            query = query.Where(t => t.Category == category);
        }

        if (!string.IsNullOrWhiteSpace(p.AssignedAgentId))
        {
            query = query.Where(t => t.AssignedAgentId == p.AssignedAgentId);
        }

        if (p.UnassignedOnly == true)
        {
            query = query.Where(t => t.AssignedAgentId == null);
        }

        if (p.IsOverdue == true)
        {
            var now = DateTime.UtcNow;
            query = query.Where(t =>
                t.Status != TicketStatus.Resolved &&
                t.Status != TicketStatus.Closed &&
                (t.IsOverdue || t.DueAtUtc <= now));
        }

        if (!string.IsNullOrWhiteSpace(p.Search))
        {
            var term = p.Search.Trim().ToLower();
            query = query.Where(t =>
                t.Id.ToLower().Contains(term) ||
                t.Subject.ToLower().Contains(term) ||
                t.CustomerReference.ToLower().Contains(term) ||
                t.PhoneNumber.ToLower().Contains(term) ||
                (t.Customer != null && t.Customer.FullName.ToLower().Contains(term)));
        }

        return query.OrderByDescending(t => t.CreatedAtUtc);
    }

    private static async Task<PagedResult<TicketDto>> ExecutePagedAsync(
        IQueryable<Ticket> query,
        TicketQueryParams p,
        bool includeInternalNotes,
        CancellationToken ct)
    {
        var page = Math.Max(1, p.Page);
        var pageSize = Math.Clamp(p.PageSize, 1, 100);
        var total = await query.CountAsync(ct);
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        var totalPages = Math.Max(1, (int)Math.Ceiling(total / (double)pageSize));
        return new PagedResult<TicketDto>(
            items.Select(t => t.ToDto(includeInternalNotes)).ToList(),
            total,
            page,
            pageSize,
            totalPages);
    }

    private static void EnsureCanView(Ticket ticket, CurrentUser actor)
    {
        if (string.Equals(actor.Role, nameof(UserRole.Admin), StringComparison.OrdinalIgnoreCase))
        {
            return;
        }
        if (string.Equals(actor.Role, nameof(UserRole.Customer), StringComparison.OrdinalIgnoreCase))
        {
            if (ticket.CustomerId != actor.Id)
            {
                throw new ForbiddenException("Customers may only access their own tickets.");
            }
            return;
        }
        if (string.Equals(actor.Role, nameof(UserRole.Agent), StringComparison.OrdinalIgnoreCase))
        {
            if (ticket.AssignedAgentId != null && ticket.AssignedAgentId != actor.Id)
            {
                throw new ForbiddenException("Agents may only view unassigned tickets or tickets assigned to them.");
            }
        }
    }

    private static void EnsureCanModify(Ticket ticket, CurrentUser actor)
    {
        if (string.Equals(actor.Role, nameof(UserRole.Admin), StringComparison.OrdinalIgnoreCase))
        {
            return;
        }
        if (string.Equals(actor.Role, nameof(UserRole.Agent), StringComparison.OrdinalIgnoreCase))
        {
            if (ticket.AssignedAgentId != actor.Id)
            {
                throw new ForbiddenException("You must claim or be assigned this ticket before modifying it.");
            }
            return;
        }
        throw new ForbiddenException("Customers cannot modify ticket status or add agent call logs.");
    }

    private async Task<string> GenerateNextTicketIdAsync(CancellationToken ct)
    {
        var ids = await _dbContext.Tickets
            .AsNoTracking()
            .Select(t => t.Id)
            .ToListAsync(ct);

        var maxNum = 1000;
        foreach (var id in ids)
        {
            if (id.StartsWith("WC-", StringComparison.OrdinalIgnoreCase) &&
                int.TryParse(id[3..], out var num) &&
                num > maxNum)
            {
                maxNum = num;
            }
        }

        return $"WC-{maxNum + 1}";
    }
}
