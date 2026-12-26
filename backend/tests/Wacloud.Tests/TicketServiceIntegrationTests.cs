using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Wacloud.Application.DTOs;
using Wacloud.Application.Interfaces;
using Wacloud.Application.Options;
using Wacloud.Application.Services;
using Wacloud.Domain.Entities;
using Wacloud.Domain.Enums;
using Wacloud.Domain.Exceptions;
using Wacloud.Infrastructure.BackgroundServices;
using Wacloud.Infrastructure.Data;
using Wacloud.Infrastructure.Services;
using Xunit;

namespace Wacloud.Tests;

public class TicketServiceIntegrationTests
{
    private static (AppDbContext Db, TicketService Tickets, AuditService Audit, SlaCalculator Sla) CreateFixture()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString("N"))
            .Options;

        var db = new AppDbContext(options);
        var slaOpts = Options.Create(new SlaMonitoringOptions
        {
            CriticalHours = 1,
            HighHours = 4,
            MediumHours = 24,
            LowHours = 48,
            ApproachingThresholdPercent = 75
        });

        var sla = new SlaCalculator(slaOpts);
        var audit = new AuditService(db);
        var tickets = new TicketService(db, audit, sla);

        db.Users.AddRange(
            new User { Id = "cust-1", FullName = "Customer One", Email = "c1@test.local", Role = UserRole.Customer, PasswordHash = "hash" },
            new User { Id = "cust-2", FullName = "Customer Two", Email = "c2@test.local", Role = UserRole.Customer, PasswordHash = "hash" },
            new User { Id = "agent-1", FullName = "Agent One", Email = "a1@test.local", Role = UserRole.Agent, PasswordHash = "hash" },
            new User { Id = "admin-1", FullName = "Admin One", Email = "adm@test.local", Role = UserRole.Admin, PasswordHash = "hash" }
        );
        db.SaveChanges();

        return (db, tickets, audit, sla);
    }

    [Fact]
    public async Task Customer_CannotReadAnotherCustomersTicket()
    {
        var (db, service, _, _) = CreateFixture();
        using var _ = db;

        var cust1 = new CurrentUser("cust-1", "Customer One", "c1@test.local", "Customer");
        var cust2 = new CurrentUser("cust-2", "Customer Two", "c2@test.local", "Customer");

        var created = await service.CreateTicketAsync(
            new CreateTicketRequest("CUS-1", "+15550001", "Technical", "High", "Phone outage", "All lines returning busy signal."),
            cust1);

        await Assert.ThrowsAsync<ForbiddenException>(() => service.GetTicketByIdAsync(created.Id, cust2));
    }

    [Fact]
    public async Task ClaimTicket_AlreadyAssigned_ThrowsConflict()
    {
        var (db, service, _, _) = CreateFixture();
        using var _ = db;

        var cust = new CurrentUser("cust-1", "Customer One", "c1@test.local", "Customer");
        var agent = new CurrentUser("agent-1", "Agent One", "a1@test.local", "Agent");

        var created = await service.CreateTicketAsync(
            new CreateTicketRequest("CUS-1", "+15550001", "Billing", "Medium", "Invoice error", "Charge amount does not match quote."),
            cust);

        var claimed = await service.ClaimTicketAsync(created.Id, agent);
        Assert.Equal("In Progress", claimed.Status);
        Assert.Equal("agent-1", claimed.AssignedAgentId);

        await Assert.ThrowsAsync<ConflictException>(() => service.ClaimTicketAsync(created.Id, agent));
    }

    [Fact]
    public async Task ClosedTicket_CannotTransitionDirectly_RequiresAdminReopen()
    {
        var (db, service, _, _) = CreateFixture();
        using var _ = db;

        var cust = new CurrentUser("cust-1", "Customer One", "c1@test.local", "Customer");
        var agent = new CurrentUser("agent-1", "Agent One", "a1@test.local", "Agent");
        var admin = new CurrentUser("admin-1", "Admin One", "adm@test.local", "Admin");

        var created = await service.CreateTicketAsync(
            new CreateTicketRequest("CUS-1", "+15550001", "General Inquiry", "Low", "Compliance doc", "Please send annual report copy."),
            cust);

        await service.ClaimTicketAsync(created.Id, agent);
        await service.UpdateStatusAsync(created.Id, new UpdateTicketStatusRequest("Resolved", "Sent document"), agent);
        await service.UpdateStatusAsync(created.Id, new UpdateTicketStatusRequest("Closed", "Confirmed"), admin);

        await Assert.ThrowsAsync<ConflictException>(() =>
            service.UpdateStatusAsync(created.Id, new UpdateTicketStatusRequest("In Progress", "Trying illegal jump"), agent));

        var reopened = await service.ReopenTicketAsync(created.Id, new ReopenTicketRequest("Customer reported follow-up issue", "Open"), admin);
        Assert.Equal("Open", reopened.Status);
        Assert.Contains(db.AuditLogs, a => a.EntityId == created.Id && a.Action == "TicketReopened");
    }

    [Fact]
    public async Task AuditLogs_AreAppendOnly_AndRedactSensitiveData()
    {
        var (db, _, audit, _) = CreateFixture();
        using var _ = db;

        audit.Stage("Ticket", "WC-9999", "NoteAdded", "agent-1", "Agent One", "Agent",
            null, null, "User shared password=SuperSecretValue123 token=eyJabc");
        await db.SaveChangesAsync();

        var saved = await db.AuditLogs.SingleAsync();
        Assert.DoesNotContain("SuperSecretValue123", saved.Details);
        Assert.Contains("[REDACTED]", saved.Details);

        saved.Details = "Tampered!";
        await Assert.ThrowsAsync<InvalidOperationException>(() => db.SaveChangesAsync());
    }

    [Fact]
    public async Task SlaMonitoringService_FlagsOverdueAndLogsSystemAudit()
    {
        var services = new ServiceCollection();
        var dbName = Guid.NewGuid().ToString("N");
        services.AddDbContext<AppDbContext>(opt => opt.UseInMemoryDatabase(dbName));
        services.Configure<SlaMonitoringOptions>(opt =>
        {
            opt.CriticalHours = 1;
            opt.HighHours = 4;
            opt.MediumHours = 24;
            opt.LowHours = 48;
            opt.ApproachingThresholdPercent = 75;
        });
        services.AddSingleton<ISlaCalculator, SlaCalculator>();
        services.AddScoped<IAuditService, AuditService>();

        var provider = services.BuildServiceProvider();
        using (var scope = provider.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.Tickets.Add(new Ticket
            {
                Id = "WC-SLA-1",
                CustomerId = "cust-1",
                CustomerReference = "CUS-1",
                PhoneNumber = "+15550001",
                Category = TicketCategory.Technical,
                Priority = TicketPriority.Critical,
                Subject = "Expired SLA",
                Description = "Should be flagged overdue by worker.",
                Status = TicketStatus.Open,
                CreatedAtUtc = DateTime.UtcNow.AddHours(-3),
                UpdatedAtUtc = DateTime.UtcNow.AddHours(-3),
                DueAtUtc = DateTime.UtcNow.AddHours(-2),
                IsOverdue = false
            });
            await db.SaveChangesAsync();
        }

        var worker = new SlaMonitoringService(
            provider.GetRequiredService<IServiceScopeFactory>(),
            provider.GetRequiredService<IOptions<SlaMonitoringOptions>>(),
            NullLogger<SlaMonitoringService>.Instance);

        var updated = await worker.EvaluateSlaAsync();
        Assert.Equal(1, updated);

        using (var scope = provider.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var ticket = await db.Tickets.SingleAsync(t => t.Id == "WC-SLA-1");
            Assert.True(ticket.IsOverdue);
            var audit = await db.AuditLogs.SingleAsync(a => a.EntityId == "WC-SLA-1");
            Assert.Equal("System", audit.PerformedByRole);
            Assert.Equal("SlaBreached", audit.Action);
        }
    }
}
