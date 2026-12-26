using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Wacloud.Api.Extensions;
using Wacloud.Application.DTOs;
using Wacloud.Application.Interfaces;

namespace Wacloud.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TicketsController : ControllerBase
{
    private readonly ITicketService _ticketService;

    public TicketsController(ITicketService ticketService)
    {
        _ticketService = ticketService;
    }

    /// <summary>List tickets visible to the authenticated role with filtering and pagination.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<TicketDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<TicketDto>>> GetTickets(
        [FromQuery] TicketQueryParams query,
        CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var result = await _ticketService.GetTicketsAsync(query, actor, ct);
        return Ok(result);
    }

    /// <summary>List unassigned tickets awaiting pickup (Agent &amp; Admin only).</summary>
    [HttpGet("queue")]
    [Authorize(Roles = "Agent,Admin")]
    [ProducesResponseType(typeof(PagedResult<TicketDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResult<TicketDto>>> GetQueue(
        [FromQuery] TicketQueryParams query,
        CancellationToken ct)
    {
        var result = await _ticketService.GetUnassignedQueueAsync(query, ct);
        return Ok(result);
    }

    /// <summary>List tickets currently assigned to the signed-in agent.</summary>
    [HttpGet("assigned")]
    [Authorize(Roles = "Agent,Admin")]
    [ProducesResponseType(typeof(PagedResult<TicketDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<TicketDto>>> GetAssigned(
        [FromQuery] TicketQueryParams query,
        CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var result = await _ticketService.GetAssignedToAgentAsync(actor.Id, query, ct);
        return Ok(result);
    }

    /// <summary>Retrieve full details and status history for a ticket.</summary>
    [HttpGet("{id}")]
    [ProducesResponseType(typeof(TicketDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TicketDto>> GetById(string id, CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var ticket = await _ticketService.GetTicketByIdAsync(id, actor, ct);
        return Ok(ticket);
    }

    /// <summary>Create a new support ticket (Customer, or Agent/Admin intake).</summary>
    [HttpPost]
    [Authorize(Roles = "Customer,Agent,Admin")]
    [ProducesResponseType(typeof(TicketDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<TicketDto>> Create(
        [FromBody] CreateTicketRequest request,
        CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var created = await _ticketService.CreateTicketAsync(request, actor, ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    /// <summary>Claim an unassigned ticket (Agent only; concurrency protected).</summary>
    [HttpPost("{id}/claim")]
    [Authorize(Roles = "Agent")]
    [ProducesResponseType(typeof(TicketDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<TicketDto>> Claim(string id, CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var updated = await _ticketService.ClaimTicketAsync(id, actor, ct);
        return Ok(updated);
    }

    /// <summary>Update ticket status enforcing valid state transitions server-side.</summary>
    [HttpPatch("{id}/status")]
    [Authorize(Roles = "Agent,Admin")]
    [ProducesResponseType(typeof(TicketDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<TicketDto>> UpdateStatus(
        string id,
        [FromBody] UpdateTicketStatusRequest request,
        CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var updated = await _ticketService.UpdateStatusAsync(id, request, actor, ct);
        return Ok(updated);
    }

    /// <summary>Update/escalate ticket priority and recalculate SLA deadline.</summary>
    [HttpPatch("{id}/priority")]
    [Authorize(Roles = "Agent,Admin")]
    [ProducesResponseType(typeof(TicketDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<TicketDto>> UpdatePriority(
        string id,
        [FromBody] UpdateTicketPriorityRequest request,
        CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var updated = await _ticketService.UpdatePriorityAsync(id, request, actor, ct);
        return Ok(updated);
    }

    /// <summary>Explicitly reopen a Closed or Resolved ticket (Admin only).</summary>
    [HttpPost("{id}/reopen")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(typeof(TicketDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<TicketDto>> Reopen(
        string id,
        [FromBody] ReopenTicketRequest request,
        CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var updated = await _ticketService.ReopenTicketAsync(id, request, actor, ct);
        return Ok(updated);
    }

    /// <summary>Attach a timestamped call log or interaction note to a ticket.</summary>
    [HttpPost("{id}/notes")]
    [Authorize(Roles = "Agent,Admin")]
    [ProducesResponseType(typeof(TicketDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<TicketDto>> AddNote(
        string id,
        [FromBody] AddTicketNoteRequest request,
        CancellationToken ct)
    {
        var actor = User.ToCurrentUser();
        var updated = await _ticketService.AddNoteAsync(id, request, actor, ct);
        return Ok(updated);
    }
}
