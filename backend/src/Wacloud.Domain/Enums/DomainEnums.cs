namespace Wacloud.Domain.Enums;

public enum UserRole
{
    Customer = 0,
    Agent = 1,
    Admin = 2
}

public enum TicketStatus
{
    Open = 0,
    InProgress = 1,
    Escalated = 2,
    Resolved = 3,
    Closed = 4
}

public enum TicketCategory
{
    Billing = 0,
    Technical = 1,
    GeneralInquiry = 2
}

public enum TicketPriority
{
    Low = 0,
    Medium = 1,
    High = 2,
    Critical = 3
}

public enum InteractionNoteType
{
    InboundCall = 0,
    OutboundCallback = 1,
    Email = 2,
    PortalUpdate = 3,
    InternalNote = 4
}
