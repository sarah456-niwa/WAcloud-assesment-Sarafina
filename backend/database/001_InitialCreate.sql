-- WACLOUD Call Center Support Ticket & Audit Tracker
-- Initial SQL Server Schema (aligned with EF Core AppDbContext model)
-- Safe idempotent script for environments without dotnet-ef CLI.

IF OBJECT_ID(N'[dbo].[Users]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Users] (
        [Id] NVARCHAR(64) NOT NULL,
        [FullName] NVARCHAR(150) NOT NULL,
        [Email] NVARCHAR(200) NOT NULL,
        [PasswordHash] NVARCHAR(500) NOT NULL,
        [Role] NVARCHAR(32) NOT NULL,
        [Title] NVARCHAR(120) NOT NULL DEFAULT N'',
        [Department] NVARCHAR(120) NOT NULL DEFAULT N'',
        [PhoneNumber] NVARCHAR(32) NOT NULL DEFAULT N'',
        [CustomerReference] NVARCHAR(50) NULL,
        [AvatarInitials] NVARCHAR(8) NOT NULL DEFAULT N'',
        [IsActive] BIT NOT NULL DEFAULT 1,
        [CreatedAtUtc] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [PK_Users] PRIMARY KEY ([Id])
    );

    CREATE UNIQUE INDEX [IX_Users_Email] ON [dbo].[Users] ([Email]);
    CREATE INDEX [IX_Users_Role] ON [dbo].[Users] ([Role]);
END;
GO

IF OBJECT_ID(N'[dbo].[Tickets]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Tickets] (
        [Id] NVARCHAR(32) NOT NULL,
        [CustomerId] NVARCHAR(64) NOT NULL,
        [CustomerReference] NVARCHAR(50) NOT NULL,
        [PhoneNumber] NVARCHAR(32) NOT NULL,
        [Category] NVARCHAR(32) NOT NULL,
        [Priority] NVARCHAR(32) NOT NULL,
        [Subject] NVARCHAR(200) NOT NULL,
        [Description] NVARCHAR(4000) NOT NULL,
        [Status] NVARCHAR(32) NOT NULL,
        [AssignedAgentId] NVARCHAR(64) NULL,
        [CreatedAtUtc] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [UpdatedAtUtc] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [DueAtUtc] DATETIME2 NOT NULL,
        [ResolvedAtUtc] DATETIME2 NULL,
        [ClosedAtUtc] DATETIME2 NULL,
        [IsOverdue] BIT NOT NULL DEFAULT 0,
        [SlaWarningSent] BIT NOT NULL DEFAULT 0,
        [RowVersion] ROWVERSION NOT NULL,
        CONSTRAINT [PK_Tickets] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Tickets_Users_CustomerId] FOREIGN KEY ([CustomerId]) REFERENCES [dbo].[Users] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Tickets_Users_AssignedAgentId] FOREIGN KEY ([AssignedAgentId]) REFERENCES [dbo].[Users] ([Id]) ON DELETE SET NULL
    );

    CREATE INDEX [IX_Tickets_Status] ON [dbo].[Tickets] ([Status]);
    CREATE INDEX [IX_Tickets_Priority] ON [dbo].[Tickets] ([Priority]);
    CREATE INDEX [IX_Tickets_Category] ON [dbo].[Tickets] ([Category]);
    CREATE INDEX [IX_Tickets_AssignedAgentId] ON [dbo].[Tickets] ([AssignedAgentId]);
    CREATE INDEX [IX_Tickets_CustomerId] ON [dbo].[Tickets] ([CustomerId]);
    CREATE INDEX [IX_Tickets_IsOverdue] ON [dbo].[Tickets] ([IsOverdue]);
    CREATE INDEX [IX_Tickets_DueAtUtc] ON [dbo].[Tickets] ([DueAtUtc]);
    CREATE INDEX [IX_Tickets_Status_IsOverdue_DueAtUtc] ON [dbo].[Tickets] ([Status], [IsOverdue], [DueAtUtc]);
END;
GO

IF OBJECT_ID(N'[dbo].[TicketInteractions]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[TicketInteractions] (
        [Id] BIGINT IDENTITY(1,1) NOT NULL,
        [TicketId] NVARCHAR(32) NOT NULL,
        [AuthorId] NVARCHAR(64) NOT NULL,
        [AuthorName] NVARCHAR(150) NOT NULL,
        [AuthorRole] NVARCHAR(32) NOT NULL,
        [NoteType] NVARCHAR(32) NOT NULL,
        [DurationSeconds] INT NULL,
        [Outcome] NVARCHAR(120) NULL,
        [Message] NVARCHAR(2000) NOT NULL,
        [IsInternal] BIT NOT NULL DEFAULT 0,
        [CreatedAtUtc] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [PK_TicketInteractions] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_TicketInteractions_Tickets_TicketId] FOREIGN KEY ([TicketId]) REFERENCES [dbo].[Tickets] ([Id]) ON DELETE CASCADE
    );

    CREATE INDEX [IX_TicketInteractions_TicketId_CreatedAtUtc] ON [dbo].[TicketInteractions] ([TicketId], [CreatedAtUtc]);
END;
GO

IF OBJECT_ID(N'[dbo].[TicketStatusHistories]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[TicketStatusHistories] (
        [Id] BIGINT IDENTITY(1,1) NOT NULL,
        [TicketId] NVARCHAR(32) NOT NULL,
        [FromStatus] NVARCHAR(32) NULL,
        [ToStatus] NVARCHAR(32) NOT NULL,
        [ChangedByUserId] NVARCHAR(64) NOT NULL,
        [ChangedByName] NVARCHAR(150) NOT NULL,
        [ChangedByRole] NVARCHAR(32) NOT NULL,
        [Comment] NVARCHAR(500) NOT NULL,
        [ChangedAtUtc] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [PK_TicketStatusHistories] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_TicketStatusHistories_Tickets_TicketId] FOREIGN KEY ([TicketId]) REFERENCES [dbo].[Tickets] ([Id]) ON DELETE CASCADE
    );

    CREATE INDEX [IX_TicketStatusHistories_TicketId_ChangedAtUtc] ON [dbo].[TicketStatusHistories] ([TicketId], [ChangedAtUtc]);
END;
GO

IF OBJECT_ID(N'[dbo].[AuditLogs]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[AuditLogs] (
        [Id] BIGINT IDENTITY(1,1) NOT NULL,
        [EntityType] NVARCHAR(64) NOT NULL,
        [EntityId] NVARCHAR(64) NOT NULL,
        [Action] NVARCHAR(64) NOT NULL,
        [PerformedByUserId] NVARCHAR(64) NULL,
        [PerformedByName] NVARCHAR(150) NOT NULL,
        [PerformedByRole] NVARCHAR(32) NOT NULL,
        [OldValue] NVARCHAR(1000) NULL,
        [NewValue] NVARCHAR(1000) NULL,
        [Details] NVARCHAR(1500) NOT NULL,
        [TimestampUtc] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT [PK_AuditLogs] PRIMARY KEY ([Id])
    );

    CREATE INDEX [IX_AuditLogs_TimestampUtc] ON [dbo].[AuditLogs] ([TimestampUtc]);
    CREATE INDEX [IX_AuditLogs_EntityType_EntityId] ON [dbo].[AuditLogs] ([EntityType], [EntityId]);
    CREATE INDEX [IX_AuditLogs_Action] ON [dbo].[AuditLogs] ([Action]);
    CREATE INDEX [IX_AuditLogs_PerformedByRole] ON [dbo].[AuditLogs] ([PerformedByRole]);
END;
GO
