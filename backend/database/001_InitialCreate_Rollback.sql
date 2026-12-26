-- WACLOUD Rollback Script for 001_InitialCreate.sql
-- WARNING: Permanently drops all application tables and data. Take a backup first.

DROP TABLE IF EXISTS [dbo].[TicketStatusHistories];
DROP TABLE IF EXISTS [dbo].[TicketInteractions];
DROP TABLE IF EXISTS [dbo].[AuditLogs];
DROP TABLE IF EXISTS [dbo].[Tickets];
DROP TABLE IF EXISTS [dbo].[Users];
GO
