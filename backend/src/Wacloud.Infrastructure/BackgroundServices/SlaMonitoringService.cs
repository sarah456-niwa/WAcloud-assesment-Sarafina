using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Wacloud.Application.Interfaces;
using Wacloud.Application.Options;
using Wacloud.Domain.Enums;
using Wacloud.Infrastructure.Data;

namespace Wacloud.Infrastructure.BackgroundServices;

/// <summary>
/// Periodic background worker that detects tickets approaching or breaching SLA deadlines,
/// flags overdue records, and records immutable System audit entries.
/// </summary>
public class SlaMonitoringService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IOptions<SlaMonitoringOptions> _options;
    private readonly ILogger<SlaMonitoringService> _logger;

    public SlaMonitoringService(
        IServiceScopeFactory scopeFactory,
        IOptions<SlaMonitoringOptions> options,
        ILogger<SlaMonitoringService> logger)
    {
        _scopeFactory = scopeFactory;
        _options = options;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var opts = _options.Value;
        if (!opts.Enabled)
        {
            _logger.LogInformation("SLA Monitoring background service is disabled via configuration.");
            return;
        }

        var interval = TimeSpan.FromMinutes(Math.Clamp(opts.IntervalMinutes, 1, 60));
        _logger.LogInformation("SLA Monitoring background service started. Interval: {Interval}", interval);

        // Initial check after brief startup delay
        try
        {
            await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);
        }
        catch (OperationCanceledException)
        {
            return;
        }

        using var timer = new PeriodicTimer(interval);
        do
        {
            try
            {
                await EvaluateSlaAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error occurred during SLA monitoring cycle.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));

        _logger.LogInformation("SLA Monitoring background service stopped.");
    }

    public async Task<int> EvaluateSlaAsync(CancellationToken ct = default)
    {
        using var scope = _scopeFactory.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var slaCalculator = scope.ServiceProvider.GetRequiredService<ISlaCalculator>();
        var auditService = scope.ServiceProvider.GetRequiredService<IAuditService>();

        var now = DateTime.UtcNow;
        var activeTickets = await dbContext.Tickets
            .Where(t => t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed)
            .ToListAsync(ct);

        var updates = 0;

        foreach (var ticket in activeTickets)
        {
            if (!ticket.IsOverdue && slaCalculator.IsBreached(ticket, now))
            {
                ticket.IsOverdue = true;
                ticket.UpdatedAtUtc = now;
                updates++;

                auditService.Stage(
                    entityType: "Ticket",
                    entityId: ticket.Id,
                    action: "SlaBreached",
                    performedByUserId: null,
                    performedByName: "System SLA Monitor",
                    performedByRole: "System",
                    oldValue: "IsOverdue=false",
                    newValue: "IsOverdue=true",
                    details: $"Ticket {ticket.Id} ({ticket.Priority}) breached SLA deadline {ticket.DueAtUtc:O}");

                _logger.LogWarning("Ticket {TicketId} ({Priority}) breached SLA at {DueAtUtc}.", ticket.Id, ticket.Priority, ticket.DueAtUtc);
            }
            else if (!ticket.IsOverdue && !ticket.SlaWarningSent && slaCalculator.IsApproaching(ticket, now))
            {
                ticket.SlaWarningSent = true;
                updates++;

                auditService.Stage(
                    entityType: "Ticket",
                    entityId: ticket.Id,
                    action: "SlaApproaching",
                    performedByUserId: null,
                    performedByName: "System SLA Monitor",
                    performedByRole: "System",
                    oldValue: "SlaWarningSent=false",
                    newValue: "SlaWarningSent=true",
                    details: $"Ticket {ticket.Id} ({ticket.Priority}) is approaching SLA deadline {ticket.DueAtUtc:O}");

                _logger.LogInformation("Ticket {TicketId} ({Priority}) is approaching SLA deadline {DueAtUtc}.", ticket.Id, ticket.Priority, ticket.DueAtUtc);
            }
        }

        if (updates > 0)
        {
            await dbContext.SaveChangesAsync(ct);
            _logger.LogInformation("SLA Monitoring cycle updated {Count} ticket record(s).", updates);
        }

        return updates;
    }
}
