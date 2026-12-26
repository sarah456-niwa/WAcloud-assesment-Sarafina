using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Wacloud.Application.Interfaces;
using Wacloud.Domain.Entities;
using Wacloud.Domain.Enums;

namespace Wacloud.Infrastructure.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(
        AppDbContext dbContext,
        IPasswordHasherService passwordHasher,
        IConfiguration configuration,
        ILogger logger,
        CancellationToken ct = default)
    {
        if (await dbContext.Users.AnyAsync(ct))
        {
            logger.LogInformation("Database already contains users; skipping seed.");
            return;
        }

        var seedPassword = configuration["Seed:DemoPassword"];
        if (string.IsNullOrWhiteSpace(seedPassword))
        {
            logger.LogWarning("Seed:DemoPassword is not configured; skipping demo account seeding.");
            return;
        }

        var now = DateTime.UtcNow;

        var admin = new User
        {
            Id = "usr-admin-1",
            FullName = "Elena Vance",
            Email = "admin@wacloud.test",
            Role = UserRole.Admin,
            Title = "Operations Manager",
            Department = "Call Center Operations",
            PhoneNumber = "+1 (555) 201-4400",
            AvatarInitials = "EV",
            CreatedAtUtc = now.AddDays(-60)
        };
        admin.PasswordHash = passwordHasher.HashPassword(admin, seedPassword);

        var agent1 = new User
        {
            Id = "usr-agent-1",
            FullName = "Marcus Reed",
            Email = "agent1@wacloud.test",
            Role = UserRole.Agent,
            Title = "Senior Support Specialist",
            Department = "Technical & Escalations",
            PhoneNumber = "+1 (555) 201-4411",
            AvatarInitials = "MR",
            CreatedAtUtc = now.AddDays(-45)
        };
        agent1.PasswordHash = passwordHasher.HashPassword(agent1, seedPassword);

        var agent2 = new User
        {
            Id = "usr-agent-2",
            FullName = "Priya Nair",
            Email = "agent2@wacloud.test",
            Role = UserRole.Agent,
            Title = "Customer Support Agent",
            Department = "Billing & General Support",
            PhoneNumber = "+1 (555) 201-4422",
            AvatarInitials = "PN",
            CreatedAtUtc = now.AddDays(-40)
        };
        agent2.PasswordHash = passwordHasher.HashPassword(agent2, seedPassword);

        var cust1 = new User
        {
            Id = "usr-cust-1",
            FullName = "Daniel Brooks",
            Email = "customer1@wacloud.test",
            Role = UserRole.Customer,
            Title = "Account Holder",
            Department = "Northstar Logistics",
            PhoneNumber = "+1 (555) 390-1824",
            CustomerReference = "CUS-40821",
            AvatarInitials = "DB",
            CreatedAtUtc = now.AddDays(-30)
        };
        cust1.PasswordHash = passwordHasher.HashPassword(cust1, seedPassword);

        var cust2 = new User
        {
            Id = "usr-cust-2",
            FullName = "Sofia Mendoza",
            Email = "customer2@wacloud.test",
            Role = UserRole.Customer,
            Title = "Account Holder",
            Department = "Harborview Retail",
            PhoneNumber = "+1 (555) 482-7310",
            CustomerReference = "CUS-51904",
            AvatarInitials = "SM",
            CreatedAtUtc = now.AddDays(-25)
        };
        cust2.PasswordHash = passwordHasher.HashPassword(cust2, seedPassword);

        dbContext.Users.AddRange(admin, agent1, agent2, cust1, cust2);

        var tickets = new List<Ticket>
        {
            new()
            {
                Id = "WC-1001",
                CustomerId = cust1.Id,
                CustomerReference = cust1.CustomerReference!,
                PhoneNumber = cust1.PhoneNumber,
                Category = TicketCategory.Technical,
                Priority = TicketPriority.Critical,
                Subject = "SIP trunk outage affecting inbound sales queue",
                Description = "All inbound calls to our main toll-free SIP trunk started returning 503 Service Unavailable. Roughly 40 calls/hour are dropping before reaching our IVR.",
                Status = TicketStatus.Escalated,
                AssignedAgentId = agent1.Id,
                CreatedAtUtc = now.AddHours(-6),
                UpdatedAtUtc = now.AddHours(-1),
                DueAtUtc = now.AddHours(-5),
                IsOverdue = true,
                SlaWarningSent = true,
                Interactions = new List<TicketInteraction>
                {
                    new()
                    {
                        TicketId = "WC-1001",
                        AuthorId = agent1.Id,
                        AuthorName = agent1.FullName,
                        AuthorRole = UserRole.Agent,
                        NoteType = InteractionNoteType.OutboundCallback,
                        DurationSeconds = 420,
                        Outcome = "Escalated to carrier engineering",
                        Message = "Spoke with Daniel on backup mobile line. Confirmed 503 errors from US-East-2 gateway.",
                        IsInternal = false,
                        CreatedAtUtc = now.AddHours(-4)
                    }
                },
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1001", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust1.Id, ChangedByName = cust1.FullName, ChangedByRole = "Customer", Comment = "Ticket created via customer portal", ChangedAtUtc = now.AddHours(-6) },
                    new() { TicketId = "WC-1001", FromStatus = TicketStatus.Open, ToStatus = TicketStatus.InProgress, ChangedByUserId = agent1.Id, ChangedByName = agent1.FullName, ChangedByRole = "Agent", Comment = "Claimed for immediate triage", ChangedAtUtc = now.AddHours(-5.5) },
                    new() { TicketId = "WC-1001", FromStatus = TicketStatus.InProgress, ToStatus = TicketStatus.Escalated, ChangedByUserId = agent1.Id, ChangedByName = agent1.FullName, ChangedByRole = "Agent", Comment = "Escalated to carrier network engineering", ChangedAtUtc = now.AddHours(-4) }
                }
            },
            new()
            {
                Id = "WC-1002",
                CustomerId = cust2.Id,
                CustomerReference = cust2.CustomerReference!,
                PhoneNumber = cust2.PhoneNumber,
                Category = TicketCategory.Billing,
                Priority = TicketPriority.High,
                Subject = "Duplicate invoice charge for November seat renewal",
                Description = "Our corporate card was billed twice for invoice #INV-2026-1184 ($1,420.00 each). Please confirm refund timing.",
                Status = TicketStatus.InProgress,
                AssignedAgentId = agent2.Id,
                CreatedAtUtc = now.AddHours(-10),
                UpdatedAtUtc = now.AddHours(-2),
                DueAtUtc = now.AddHours(-6),
                IsOverdue = true,
                SlaWarningSent = true,
                Interactions = new List<TicketInteraction>
                {
                    new()
                    {
                        TicketId = "WC-1002",
                        AuthorId = agent2.Id,
                        AuthorName = agent2.FullName,
                        AuthorRole = UserRole.Agent,
                        NoteType = InteractionNoteType.InboundCall,
                        DurationSeconds = 300,
                        Outcome = "Pending finance reversal",
                        Message = "Confirmed duplicate authorization code on gateway ledger; submitted reversal request.",
                        IsInternal = false,
                        CreatedAtUtc = now.AddHours(-5)
                    }
                },
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1002", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust2.Id, ChangedByName = cust2.FullName, ChangedByRole = "Customer", Comment = "Billing discrepancy reported", ChangedAtUtc = now.AddHours(-10) },
                    new() { TicketId = "WC-1002", FromStatus = TicketStatus.Open, ToStatus = TicketStatus.InProgress, ChangedByUserId = agent2.Id, ChangedByName = agent2.FullName, ChangedByRole = "Agent", Comment = "Assigned to billing specialist", ChangedAtUtc = now.AddHours(-8) }
                }
            },
            new()
            {
                Id = "WC-1003",
                CustomerId = cust1.Id,
                CustomerReference = cust1.CustomerReference!,
                PhoneNumber = cust1.PhoneNumber,
                Category = TicketCategory.Technical,
                Priority = TicketPriority.High,
                Subject = "Call recording playback stalls at 45 seconds in Chrome",
                Description = "QA reviewers cannot listen past 45 seconds on recordings downloaded from the supervisor console.",
                Status = TicketStatus.Open,
                AssignedAgentId = null,
                CreatedAtUtc = now.AddHours(-6),
                UpdatedAtUtc = now.AddHours(-6),
                DueAtUtc = now.AddHours(-2),
                IsOverdue = true,
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1003", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust1.Id, ChangedByName = cust1.FullName, ChangedByRole = "Customer", Comment = "Entered unassigned queue", ChangedAtUtc = now.AddHours(-6) }
                }
            },
            new()
            {
                Id = "WC-1004",
                CustomerId = cust2.Id,
                CustomerReference = cust2.CustomerReference!,
                PhoneNumber = cust2.PhoneNumber,
                Category = TicketCategory.GeneralInquiry,
                Priority = TicketPriority.Medium,
                Subject = "Request to add 6 seasonal agent extensions for Q1",
                Description = "Onboarding 6 temporary reps next week; requesting pricing and lead time.",
                Status = TicketStatus.Open,
                AssignedAgentId = null,
                CreatedAtUtc = now.AddHours(-4),
                UpdatedAtUtc = now.AddHours(-4),
                DueAtUtc = now.AddHours(20),
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1004", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust2.Id, ChangedByName = cust2.FullName, ChangedByRole = "Customer", Comment = "Inquiry submitted", ChangedAtUtc = now.AddHours(-4) }
                }
            },
            new()
            {
                Id = "WC-1005",
                CustomerId = cust1.Id,
                CustomerReference = cust1.CustomerReference!,
                PhoneNumber = cust1.PhoneNumber,
                Category = TicketCategory.Billing,
                Priority = TicketPriority.Medium,
                Subject = "Update VAT tax ID on monthly PDF invoices",
                Description = "Please update our billing profile to reflect our newly registered VAT number.",
                Status = TicketStatus.Resolved,
                AssignedAgentId = agent2.Id,
                CreatedAtUtc = now.AddHours(-48),
                UpdatedAtUtc = now.AddHours(-12),
                DueAtUtc = now.AddHours(-24),
                ResolvedAtUtc = now.AddHours(-12),
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1005", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust1.Id, ChangedByName = cust1.FullName, ChangedByRole = "Customer", Comment = "Tax ID change requested", ChangedAtUtc = now.AddHours(-48) },
                    new() { TicketId = "WC-1005", FromStatus = TicketStatus.Open, ToStatus = TicketStatus.Resolved, ChangedByUserId = agent2.Id, ChangedByName = agent2.FullName, ChangedByRole = "Agent", Comment = "Updated VAT ID and verified invoice preview", ChangedAtUtc = now.AddHours(-12) }
                }
            },
            new()
            {
                Id = "WC-1006",
                CustomerId = cust2.Id,
                CustomerReference = cust2.CustomerReference!,
                PhoneNumber = cust2.PhoneNumber,
                Category = TicketCategory.Technical,
                Priority = TicketPriority.Medium,
                Subject = "CRM webhook delayed by 10+ minutes on call wrap-up",
                Description = "Post-call disposition webhooks are arriving late to our Salesforce endpoint.",
                Status = TicketStatus.InProgress,
                AssignedAgentId = agent1.Id,
                CreatedAtUtc = now.AddHours(-9),
                UpdatedAtUtc = now.AddHours(-2),
                DueAtUtc = now.AddHours(15),
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1006", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust2.Id, ChangedByName = cust2.FullName, ChangedByRole = "Customer", Comment = "Webhook latency logged", ChangedAtUtc = now.AddHours(-9) },
                    new() { TicketId = "WC-1006", FromStatus = TicketStatus.Open, ToStatus = TicketStatus.InProgress, ChangedByUserId = agent1.Id, ChangedByName = agent1.FullName, ChangedByRole = "Agent", Comment = "Investigating retry queue", ChangedAtUtc = now.AddHours(-7) }
                }
            },
            new()
            {
                Id = "WC-1007",
                CustomerId = cust1.Id,
                CustomerReference = cust1.CustomerReference!,
                PhoneNumber = cust1.PhoneNumber,
                Category = TicketCategory.GeneralInquiry,
                Priority = TicketPriority.Low,
                Subject = "Request copy of annual SOC 2 Type II compliance report",
                Description = "Security team needs the latest SOC 2 Type II attestation package.",
                Status = TicketStatus.Closed,
                AssignedAgentId = agent2.Id,
                CreatedAtUtc = now.AddDays(-5),
                UpdatedAtUtc = now.AddDays(-3),
                DueAtUtc = now.AddDays(-3),
                ResolvedAtUtc = now.AddDays(-3).AddHours(-3),
                ClosedAtUtc = now.AddDays(-3),
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1007", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust1.Id, ChangedByName = cust1.FullName, ChangedByRole = "Customer", Comment = "Compliance report requested", ChangedAtUtc = now.AddDays(-5) },
                    new() { TicketId = "WC-1007", FromStatus = TicketStatus.Open, ToStatus = TicketStatus.Resolved, ChangedByUserId = agent2.Id, ChangedByName = agent2.FullName, ChangedByRole = "Agent", Comment = "Sent securely", ChangedAtUtc = now.AddDays(-3).AddHours(-3) },
                    new() { TicketId = "WC-1007", FromStatus = TicketStatus.Resolved, ToStatus = TicketStatus.Closed, ChangedByUserId = admin.Id, ChangedByName = admin.FullName, ChangedByRole = "Admin", Comment = "Confirmed received", ChangedAtUtc = now.AddDays(-3) }
                }
            },
            new()
            {
                Id = "WC-1008",
                CustomerId = cust2.Id,
                CustomerReference = cust2.CustomerReference!,
                PhoneNumber = cust2.PhoneNumber,
                Category = TicketCategory.Technical,
                Priority = TicketPriority.Critical,
                Subject = "IVR holiday greeting failing to route after business hours",
                Description = "Calls placed after 6:00 PM EST disconnect instead of routing to emergency voicemail.",
                Status = TicketStatus.Open,
                AssignedAgentId = null,
                CreatedAtUtc = now.AddMinutes(-50),
                UpdatedAtUtc = now.AddMinutes(-50),
                DueAtUtc = now.AddMinutes(10),
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1008", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust2.Id, ChangedByName = cust2.FullName, ChangedByRole = "Customer", Comment = "Critical routing defect", ChangedAtUtc = now.AddMinutes(-50) }
                }
            },
            new()
            {
                Id = "WC-1009",
                CustomerId = cust1.Id,
                CustomerReference = cust1.CustomerReference!,
                PhoneNumber = cust1.PhoneNumber,
                Category = TicketCategory.Billing,
                Priority = TicketPriority.Low,
                Subject = "Clarification on international toll-free minute rates",
                Description = "Requesting updated UK and Germany toll-free rate card.",
                Status = TicketStatus.Resolved,
                AssignedAgentId = agent2.Id,
                CreatedAtUtc = now.AddHours(-60),
                UpdatedAtUtc = now.AddHours(-18),
                DueAtUtc = now.AddHours(-12),
                ResolvedAtUtc = now.AddHours(-18),
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1009", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust1.Id, ChangedByName = cust1.FullName, ChangedByRole = "Customer", Comment = "Rate card inquiry", ChangedAtUtc = now.AddHours(-60) },
                    new() { TicketId = "WC-1009", FromStatus = TicketStatus.Open, ToStatus = TicketStatus.Resolved, ChangedByUserId = agent2.Id, ChangedByName = agent2.FullName, ChangedByRole = "Agent", Comment = "Shared EMEA rate card", ChangedAtUtc = now.AddHours(-18) }
                }
            },
            new()
            {
                Id = "WC-1010",
                CustomerId = cust2.Id,
                CustomerReference = cust2.CustomerReference!,
                PhoneNumber = cust2.PhoneNumber,
                Category = TicketCategory.GeneralInquiry,
                Priority = TicketPriority.Medium,
                Subject = "Dashboard SLA report export missing timezone column",
                Description = "CSV exports do not explicitly label whether timestamps are UTC or local time.",
                Status = TicketStatus.InProgress,
                AssignedAgentId = agent1.Id,
                CreatedAtUtc = now.AddHours(-30),
                UpdatedAtUtc = now.AddHours(-8),
                DueAtUtc = now.AddHours(-6),
                IsOverdue = true,
                SlaWarningSent = true,
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1010", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust2.Id, ChangedByName = cust2.FullName, ChangedByRole = "Customer", Comment = "Enhancement request logged", ChangedAtUtc = now.AddHours(-30) },
                    new() { TicketId = "WC-1010", FromStatus = TicketStatus.Open, ToStatus = TicketStatus.InProgress, ChangedByUserId = agent1.Id, ChangedByName = agent1.FullName, ChangedByRole = "Agent", Comment = "Reviewing export schema", ChangedAtUtc = now.AddHours(-16) }
                }
            },
            new()
            {
                Id = "WC-1011",
                CustomerId = cust1.Id,
                CustomerReference = cust1.CustomerReference!,
                PhoneNumber = cust1.PhoneNumber,
                Category = TicketCategory.Technical,
                Priority = TicketPriority.Low,
                Subject = "Softphone desktop headset mute button out of sync",
                Description = "Hardware mute works immediately, but the UI indicator lags 5 seconds.",
                Status = TicketStatus.Open,
                AssignedAgentId = null,
                CreatedAtUtc = now.AddHours(-7),
                UpdatedAtUtc = now.AddHours(-7),
                DueAtUtc = now.AddHours(41),
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1011", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust1.Id, ChangedByName = cust1.FullName, ChangedByRole = "Customer", Comment = "Headset sync ticket logged", ChangedAtUtc = now.AddHours(-7) }
                }
            },
            new()
            {
                Id = "WC-1012",
                CustomerId = cust2.Id,
                CustomerReference = cust2.CustomerReference!,
                PhoneNumber = cust2.PhoneNumber,
                Category = TicketCategory.Billing,
                Priority = TicketPriority.High,
                Subject = "Purchase order number missing from auto-renewal receipt",
                Description = "AP requires PO-88310 printed on the renewal receipt.",
                Status = TicketStatus.Closed,
                AssignedAgentId = agent2.Id,
                CreatedAtUtc = now.AddDays(-4),
                UpdatedAtUtc = now.AddDays(-2),
                DueAtUtc = now.AddDays(-4).AddHours(4),
                ResolvedAtUtc = now.AddDays(-2).AddHours(-4),
                ClosedAtUtc = now.AddDays(-2),
                StatusHistory = new List<TicketStatusHistory>
                {
                    new() { TicketId = "WC-1012", FromStatus = null, ToStatus = TicketStatus.Open, ChangedByUserId = cust2.Id, ChangedByName = cust2.FullName, ChangedByRole = "Customer", Comment = "PO reference requested", ChangedAtUtc = now.AddDays(-4) },
                    new() { TicketId = "WC-1012", FromStatus = TicketStatus.Open, ToStatus = TicketStatus.Resolved, ChangedByUserId = agent2.Id, ChangedByName = agent2.FullName, ChangedByRole = "Agent", Comment = "Reissued receipt", ChangedAtUtc = now.AddDays(-2).AddHours(-4) },
                    new() { TicketId = "WC-1012", FromStatus = TicketStatus.Resolved, ToStatus = TicketStatus.Closed, ChangedByUserId = admin.Id, ChangedByName = admin.FullName, ChangedByRole = "Admin", Comment = "AP confirmed receipt", ChangedAtUtc = now.AddDays(-2) }
                }
            }
        };

        dbContext.Tickets.AddRange(tickets);

        dbContext.AuditLogs.AddRange(
            new AuditLog { EntityType = "Ticket", EntityId = "WC-1001", Action = "SlaBreached", PerformedByUserId = null, PerformedByName = "System SLA Monitor", PerformedByRole = "System", OldValue = "IsOverdue=false", NewValue = "IsOverdue=true", Details = "Ticket WC-1001 (Critical) breached 1-hour SLA deadline", TimestampUtc = now.AddHours(-5) },
            new AuditLog { EntityType = "Ticket", EntityId = "WC-1001", Action = "TicketEscalated", PerformedByUserId = agent1.Id, PerformedByName = agent1.FullName, PerformedByRole = "Agent", OldValue = "In Progress", NewValue = "Escalated", Details = "Escalated SIP trunk outage to carrier engineering", TimestampUtc = now.AddHours(-4) },
            new AuditLog { EntityType = "Ticket", EntityId = "WC-1002", Action = "Assigned", PerformedByUserId = admin.Id, PerformedByName = admin.FullName, PerformedByRole = "Admin", OldValue = "Unassigned", NewValue = agent2.FullName, Details = "Assigned ticket WC-1002 to Priya Nair", TimestampUtc = now.AddHours(-8) },
            new AuditLog { EntityType = "Ticket", EntityId = "WC-1008", Action = "TicketCreated", PerformedByUserId = cust2.Id, PerformedByName = cust2.FullName, PerformedByRole = "Customer", OldValue = null, NewValue = "Status=Open, Priority=Critical", Details = "Created Critical Technical ticket WC-1008", TimestampUtc = now.AddMinutes(-50) },
            new AuditLog { EntityType = "Ticket", EntityId = "WC-1012", Action = "StatusChanged", PerformedByUserId = admin.Id, PerformedByName = admin.FullName, PerformedByRole = "Admin", OldValue = "Resolved", NewValue = "Closed", Details = "Closed after AP verification", TimestampUtc = now.AddDays(-2) }
        );

        await dbContext.SaveChangesAsync(ct);
        logger.LogInformation("Seeded {UserCount} users and {TicketCount} tickets.", 5, tickets.Count);
    }
}
