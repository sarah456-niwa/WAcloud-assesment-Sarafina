using System.Text.RegularExpressions;
using Wacloud.Application.Interfaces;
using Wacloud.Domain.Entities;
using Wacloud.Infrastructure.Data;

namespace Wacloud.Infrastructure.Services;

public partial class AuditService : IAuditService
{
    private readonly AppDbContext _dbContext;

    private static readonly Regex SensitivePattern = BuildSensitiveRegex();

    public AuditService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public void Stage(
        string entityType,
        string entityId,
        string action,
        string? performedByUserId,
        string performedByName,
        string performedByRole,
        string? oldValue,
        string? newValue,
        string details)
    {
        _dbContext.AuditLogs.Add(new AuditLog
        {
            EntityType = entityType,
            EntityId = entityId,
            Action = action,
            PerformedByUserId = performedByUserId,
            PerformedByName = performedByName,
            PerformedByRole = performedByRole,
            OldValue = string.IsNullOrEmpty(oldValue) ? null : Sanitize(oldValue),
            NewValue = string.IsNullOrEmpty(newValue) ? null : Sanitize(newValue),
            Details = Sanitize(details),
            TimestampUtc = DateTime.UtcNow
        });
    }

    public string Sanitize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return string.Empty;
        return SensitivePattern.Replace(value, "$1=[REDACTED]");
    }

    [GeneratedRegex(@"(?i)(password|passwd|pwd|secret|token|jwt|apikey|api_key|connectionstring)\s*[:=]\s*[^\s,;""'}]+", RegexOptions.Compiled)]
    private static partial Regex BuildSensitiveRegex();
}
