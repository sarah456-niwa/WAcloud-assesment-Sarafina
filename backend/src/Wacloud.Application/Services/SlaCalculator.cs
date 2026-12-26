using Microsoft.Extensions.Options;
using Wacloud.Application.Interfaces;
using Wacloud.Application.Options;
using Wacloud.Domain.Entities;
using Wacloud.Domain.Enums;

namespace Wacloud.Application.Services;

public class SlaCalculator : ISlaCalculator
{
    private readonly SlaMonitoringOptions _options;

    public SlaCalculator(IOptions<SlaMonitoringOptions> options)
    {
        _options = options.Value;
    }

    public TimeSpan GetSlaWindow(TicketPriority priority) => priority switch
    {
        TicketPriority.Critical => TimeSpan.FromHours(Math.Max(1, _options.CriticalHours)),
        TicketPriority.High => TimeSpan.FromHours(Math.Max(1, _options.HighHours)),
        TicketPriority.Medium => TimeSpan.FromHours(Math.Max(1, _options.MediumHours)),
        TicketPriority.Low => TimeSpan.FromHours(Math.Max(1, _options.LowHours)),
        _ => TimeSpan.FromHours(24)
    };

    public DateTime CalculateDueAtUtc(DateTime createdAtUtc, TicketPriority priority) =>
        createdAtUtc.Add(GetSlaWindow(priority));

    public bool IsBreached(Ticket ticket, DateTime utcNow)
    {
        if (ticket.Status is TicketStatus.Resolved or TicketStatus.Closed)
        {
            return false;
        }
        return utcNow >= ticket.DueAtUtc;
    }

    public bool IsApproaching(Ticket ticket, DateTime utcNow)
    {
        if (ticket.Status is TicketStatus.Resolved or TicketStatus.Closed)
        {
            return false;
        }

        if (utcNow >= ticket.DueAtUtc)
        {
            return false;
        }

        var totalSeconds = (ticket.DueAtUtc - ticket.CreatedAtUtc).TotalSeconds;
        if (totalSeconds <= 0) return false;

        var elapsedSeconds = (utcNow - ticket.CreatedAtUtc).TotalSeconds;
        var ratioPercent = (elapsedSeconds / totalSeconds) * 100.0;
        return ratioPercent >= _options.ApproachingThresholdPercent;
    }
}
