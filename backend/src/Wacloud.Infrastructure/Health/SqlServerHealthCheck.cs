using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Wacloud.Infrastructure.Data;

namespace Wacloud.Infrastructure.Health;

public class SqlServerHealthCheck : IHealthCheck
{
    private readonly AppDbContext _dbContext;

    public SqlServerHealthCheck(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var canConnect = await _dbContext.Database.CanConnectAsync(cancellationToken);
            if (!canConnect)
            {
                return HealthCheckResult.Unhealthy("Cannot connect to SQL Server database.");
            }

            // Execute lightweight query to verify active database responsiveness
            _ = await _dbContext.Tickets.AsNoTracking().Select(t => t.Id).Take(1).ToListAsync(cancellationToken);
            return HealthCheckResult.Healthy("SQL Server database connectivity is healthy.");
        }
        catch (Exception ex)
        {
            return HealthCheckResult.Unhealthy("SQL Server health check failed.", ex);
        }
    }
}
