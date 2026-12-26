using Microsoft.EntityFrameworkCore;
using Wacloud.Domain.Entities;

namespace Wacloud.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<TicketInteraction> TicketInteractions => Set<TicketInteraction>();
    public DbSet<TicketStatusHistory> TicketStatusHistories => Set<TicketStatusHistory>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("Users");
            entity.HasKey(u => u.Id);
            entity.Property(u => u.Id).HasMaxLength(64);
            entity.Property(u => u.FullName).HasMaxLength(150).IsRequired();
            entity.Property(u => u.Email).HasMaxLength(200).IsRequired();
            entity.Property(u => u.PasswordHash).HasMaxLength(500).IsRequired();
            entity.Property(u => u.Role).HasConversion<string>().HasMaxLength(32).IsRequired();
            entity.Property(u => u.Title).HasMaxLength(120);
            entity.Property(u => u.Department).HasMaxLength(120);
            entity.Property(u => u.PhoneNumber).HasMaxLength(32);
            entity.Property(u => u.CustomerReference).HasMaxLength(50);
            entity.Property(u => u.AvatarInitials).HasMaxLength(8);
            entity.HasIndex(u => u.Email).IsUnique();
            entity.HasIndex(u => u.Role);
        });

        modelBuilder.Entity<Ticket>(entity =>
        {
            entity.ToTable("Tickets");
            entity.HasKey(t => t.Id);
            entity.Property(t => t.Id).HasMaxLength(32);
            entity.Property(t => t.CustomerId).HasMaxLength(64).IsRequired();
            entity.Property(t => t.CustomerReference).HasMaxLength(50).IsRequired();
            entity.Property(t => t.PhoneNumber).HasMaxLength(32).IsRequired();
            entity.Property(t => t.Category).HasConversion<string>().HasMaxLength(32).IsRequired();
            entity.Property(t => t.Priority).HasConversion<string>().HasMaxLength(32).IsRequired();
            entity.Property(t => t.Status).HasConversion<string>().HasMaxLength(32).IsRequired();
            entity.Property(t => t.Subject).HasMaxLength(200).IsRequired();
            entity.Property(t => t.Description).HasMaxLength(4000).IsRequired();
            entity.Property(t => t.AssignedAgentId).HasMaxLength(64);
            entity.Property(t => t.RowVersion).IsRowVersion().IsConcurrencyToken();

            entity.HasOne(t => t.Customer)
                .WithMany(u => u.CustomerTickets)
                .HasForeignKey(t => t.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(t => t.AssignedAgent)
                .WithMany(u => u.AssignedTickets)
                .HasForeignKey(t => t.AssignedAgentId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(t => t.Status);
            entity.HasIndex(t => t.Priority);
            entity.HasIndex(t => t.Category);
            entity.HasIndex(t => t.AssignedAgentId);
            entity.HasIndex(t => t.CustomerId);
            entity.HasIndex(t => t.IsOverdue);
            entity.HasIndex(t => t.DueAtUtc);
            entity.HasIndex(t => new { t.Status, t.IsOverdue, t.DueAtUtc });
        });

        modelBuilder.Entity<TicketInteraction>(entity =>
        {
            entity.ToTable("TicketInteractions");
            entity.HasKey(n => n.Id);
            entity.Property(n => n.TicketId).HasMaxLength(32).IsRequired();
            entity.Property(n => n.AuthorId).HasMaxLength(64).IsRequired();
            entity.Property(n => n.AuthorName).HasMaxLength(150).IsRequired();
            entity.Property(n => n.AuthorRole).HasConversion<string>().HasMaxLength(32).IsRequired();
            entity.Property(n => n.NoteType).HasConversion<string>().HasMaxLength(32).IsRequired();
            entity.Property(n => n.Outcome).HasMaxLength(120);
            entity.Property(n => n.Message).HasMaxLength(2000).IsRequired();

            entity.HasOne(n => n.Ticket)
                .WithMany(t => t.Interactions)
                .HasForeignKey(n => n.TicketId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(n => new { n.TicketId, n.CreatedAtUtc });
        });

        modelBuilder.Entity<TicketStatusHistory>(entity =>
        {
            entity.ToTable("TicketStatusHistories");
            entity.HasKey(h => h.Id);
            entity.Property(h => h.TicketId).HasMaxLength(32).IsRequired();
            entity.Property(h => h.FromStatus).HasConversion<string>().HasMaxLength(32);
            entity.Property(h => h.ToStatus).HasConversion<string>().HasMaxLength(32).IsRequired();
            entity.Property(h => h.ChangedByUserId).HasMaxLength(64).IsRequired();
            entity.Property(h => h.ChangedByName).HasMaxLength(150).IsRequired();
            entity.Property(h => h.ChangedByRole).HasMaxLength(32).IsRequired();
            entity.Property(h => h.Comment).HasMaxLength(500).IsRequired();

            entity.HasOne(h => h.Ticket)
                .WithMany(t => t.StatusHistory)
                .HasForeignKey(h => h.TicketId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(h => new { h.TicketId, h.ChangedAtUtc });
        });

        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.ToTable("AuditLogs");
            entity.HasKey(a => a.Id);
            entity.Property(a => a.EntityType).HasMaxLength(64).IsRequired();
            entity.Property(a => a.EntityId).HasMaxLength(64).IsRequired();
            entity.Property(a => a.Action).HasMaxLength(64).IsRequired();
            entity.Property(a => a.PerformedByUserId).HasMaxLength(64);
            entity.Property(a => a.PerformedByName).HasMaxLength(150).IsRequired();
            entity.Property(a => a.PerformedByRole).HasMaxLength(32).IsRequired();
            entity.Property(a => a.OldValue).HasMaxLength(1000);
            entity.Property(a => a.NewValue).HasMaxLength(1000);
            entity.Property(a => a.Details).HasMaxLength(1500).IsRequired();

            entity.HasIndex(a => a.TimestampUtc);
            entity.HasIndex(a => new { a.EntityType, a.EntityId });
            entity.HasIndex(a => a.Action);
            entity.HasIndex(a => a.PerformedByRole);
        });
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        EnforceAuditLogImmutability();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(
        bool acceptAllChangesOnSuccess,
        CancellationToken cancellationToken = default)
    {
        EnforceAuditLogImmutability();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    private void EnforceAuditLogImmutability()
    {
        var invalidEntry = ChangeTracker.Entries<AuditLog>()
            .FirstOrDefault(e => e.State is EntityState.Modified or EntityState.Deleted);

        if (invalidEntry is not null)
        {
            throw new InvalidOperationException(
                "AuditLogs are strictly append-only and cannot be modified or deleted.");
        }
    }
}
