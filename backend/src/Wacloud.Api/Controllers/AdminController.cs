using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Wacloud.Api.Extensions;
using Wacloud.Application.DTOs;
using Wacloud.Application.Interfaces;

namespace Wacloud.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly IAdminService _adminService;
    private readonly ITicketService _ticketService;

    public AdminController(IAdminService adminService, ITicketService ticketService)
    {
        _adminService = adminService;
        _ticketService = ticketService;
    }

    /// <summary>List all active call center agents for assignment.</summary>
    [HttpGet("agents")]
    [ProducesResponseType(typeof(IReadOnlyList<UserDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<UserDto>>> GetAgents(CancellationToken ct)
    {
        var agents = await _adminService.GetAgentsAsync(ct);
        return Ok(agents);
    }

    /// <summary>Assign, reassign, or unassign a ticket (Admin only).</summary>
    [HttpPatch("tickets/{id}/assign")]
    [ProducesResponseType(typeof(TicketDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TicketDto>> AssignTicket(
        string id,
        [FromBody] AssignTicketRequest request,
        CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var updated = await _ticketService.AssignTicketAsync(id, request.AgentId, actor, ct);
        return Ok(updated);
    }

    /// <summary>Return overdue SLA tickets with server-side pagination.</summary>
    [HttpGet("tickets/overdue")]
    [ProducesResponseType(typeof(PagedResult<TicketDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<TicketDto>>> GetOverdueTickets(
        [FromQuery] TicketQueryParams query,
        CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var overdueQuery = query with { IsOverdue = true };
        var result = await _ticketService.GetTicketsAsync(overdueQuery, actor, ct);
        return Ok(result);
    }

    /// <summary>SLA compliance summary metrics for operations dashboard.</summary>
    [HttpGet("sla")]
    [ProducesResponseType(typeof(SlaSummaryDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<SlaSummaryDto>> GetSlaSummary(CancellationToken ct)
    {
        var summary = await _adminService.GetSlaSummaryAsync(ct);
        return Ok(summary);
    }

    /// <summary>Read-only immutable audit logs (Admin only; no write endpoints exposed).</summary>
    [HttpGet("audit-logs")]
    [ProducesResponseType(typeof(PagedResult<AuditLogDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<AuditLogDto>>> GetAuditLogs(
        [FromQuery] AuditLogQueryParams query,
        CancellationToken ct)
    {
        var logs = await _adminService.GetAuditLogsAsync(query, ct);
        return Ok(logs);
    }
}
