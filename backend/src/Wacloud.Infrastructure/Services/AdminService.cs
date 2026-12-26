using Microsoft.EntityFrameworkCore;
using Wacloud.Application.DTOs;
using Wacloud.Application.Interfaces;
using Wacloud.Application.Mapping;
using Wacloud.Domain.Enums;
using Wacloud.Infrastructure.Data;

namespace Wacloud.Infrastructure.Services;

public class AdminService : IAdminService
{
    private readonly AppDbContext _dbContext;

    public AdminService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<UserDto>> GetAgentsAsync(CancellationToken ct = default)
    {
        var agents = await _dbContext.Users
            .AsNoTracking()
            .Where(u => u.Role == UserRole.Agent && u.IsActive)
            .OrderBy(u => u.FullName)
            .ToListAsync(ct);

        return agents.Select(a => a.ToDto()).ToList();
    }

    public async Task<SlaSummaryDto> GetSlaSummaryAsync(CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var tickets = await _dbContext.Tickets
            .AsNoTracking()
            .Select(t => new { t.Status, t.AssignedAgentId, t.IsOverdue, t.DueAtUtc })
            .ToListAsync(ct);

        var total = tickets.Count;
        var overdue = tickets.Count(t =>
            t.Status is not (TicketStatus.Resolved or TicketStatus.Closed) &&
            (t.IsOverdue || t.DueAtUtc <= now));
        var escalated = tickets.Count(t => t.Status == TicketStatus.Escalated);
        var unassigned = tickets.Count(t => t.AssignedAgentId == null);
        var onTrack = total - overdue;
        var complianceRate = total == 0 ? 100 : (int)Math.Round((onTrack / (double)total) * 100.0);

        return new SlaSummaryDto(total, overdue, escalated, unassigned, onTrack, complianceRate);
    }

    public async Task<PagedResult<AuditLogDto>> GetAuditLogsAsync(
        AuditLogQueryParams query,
        CancellationToken ct = default)
    {
        var q = _dbContext.AuditLogs.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(query.Action) &&
            !query.Action.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            q = q.Where(a => a.Action == query.Action);
        }

        if (!string.IsNullOrWhiteSpace(query.Role) &&
            !query.Role.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            q = q.Where(a => a.PerformedByRole.ToLower() == query.Role.ToLower());
        }

        if (!string.IsNullOrWhiteSpace(query.EntityType))
        {
            q = q.Where(a => a.EntityType == query.EntityType);
        }

        if (!string.IsNullOrWhiteSpace(query.EntityId))
        {
            q = q.Where(a => a.EntityId == query.EntityId);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().ToLower();
            q = q.Where(a =>
                a.Action.ToLower().Contains(term) ||
                a.EntityId.ToLower().Contains(term) ||
                a.PerformedByName.ToLower().Contains(term) ||
                a.Details.ToLower().Contains(term));
        }

        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        var total = await q.CountAsync(ct);
        var logs = await q
            .OrderByDescending(a => a.TimestampUtc)
            .ThenByDescending(a => a.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        var totalPages = Math.Max(1, (int)Math.Ceiling(total / (double)pageSize));

        var userEmails = await _dbContext.Users
            .AsNoTracking()
            .Select(u => new { u.Id, u.Email })
            .ToDictionaryAsync(u => u.Id, u => u.Email, ct);

        var items = logs.Select(a => new AuditLogDto(
            a.Id.ToString(),
            a.EntityType,
            a.EntityId,
            a.Action,
            a.PerformedByUserId,
            a.PerformedByName,
            a.PerformedByUserId != null && userEmails.TryGetValue(a.PerformedByUserId, out var email)
                ? email
                : "system@wacloud.local",
            a.PerformedByRole.ToLowerInvariant(),
            a.OldValue,
            a.NewValue,
            a.Details,
            a.TimestampUtc
        )).ToList();

        return new PagedResult<AuditLogDto>(items, total, page, pageSize, totalPages);
    }
}
