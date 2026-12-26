import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Hand,
  Lock,
  MessageSquarePlus,
  RefreshCw,
  UserCircle2,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/tickets/StatusBadge';
import PriorityBadge from '../../components/tickets/PriorityBadge';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketContext';
import {
  NOTE_TYPES,
  TICKET_STATUSES,
  formatDateTime,
  getRelativeOverdueLabel,
  isTicketOverdue,
} from '../../data/mockData';

function AgentTicketDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const {
    getTicketById,
    getAgentById,
    agents,
    claimTicket,
    assignTicket,
    updateTicketStatus,
    reopenTicket,
    addInteractionNote,
  } = useTickets();

  const ticket = getTicketById(id);
  const isAdmin = user?.role === 'admin';
  const backLink = isAdmin ? '/admin/tickets' : '/agent/assigned';

  const [selectedStatus, setSelectedStatus] = useState(ticket?.status || 'Open');
  const [statusComment, setStatusComment] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [reopenTarget, setReopenTarget] = useState('Open');
  const [noteMessage, setNoteMessage] = useState('');
  const [noteType, setNoteType] = useState('Inbound Call');
  const [durationSeconds, setDurationSeconds] = useState('');
  const [outcome, setOutcome] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState(
    ticket?.assignedAgentId || ''
  );
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [savingAssign, setSavingAssign] = useState(false);
  const [savingReopen, setSavingReopen] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (ticket) {
      setSelectedStatus(ticket.status);
      setSelectedAgentId(ticket.assignedAgentId || '');
    }
  }, [ticket]);

  if (!ticket) {
    return (
      <DashboardLayout title="Ticket Management" subtitle="Ticket not found">
        <div className="card">
          <EmptyState
            title="Ticket not found"
            description="We could not locate this ticket ID in the workspace."
            action={
              <Link to={backLink} className="btn btn-primary btn-sm">
                Back to Tickets
              </Link>
            }
          />
        </div>
      </DashboardLayout>
    );
  }

  const assignedAgent = ticket.assignedAgentId
    ? getAgentById(ticket.assignedAgentId)
    : null;
  const overdue = isTicketOverdue(ticket);

  const handleClaim = async () => {
    setSavingAssign(true);
    setFeedback(null);
    try {
      await claimTicket(ticket.id);
      setFeedback({ type: 'success', message: `You claimed ticket ${ticket.id}.` });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.message });
    } finally {
      setSavingAssign(false);
    }
  };

  const handleAssignSave = async () => {
    setSavingAssign(true);
    setFeedback(null);
    try {
      await assignTicket(ticket.id, selectedAgentId || null);
      const target = agents.find((a) => a.id === selectedAgentId);
      setFeedback({
        type: 'success',
        message: target
          ? `Assigned ticket ${ticket.id} to ${target.name}.`
          : `Returned ticket ${ticket.id} to unassigned queue.`,
      });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.message });
    } finally {
      setSavingAssign(false);
    }
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    setSavingStatus(true);
    setFeedback(null);
    try {
      await updateTicketStatus(ticket.id, selectedStatus, statusComment);
      setStatusComment('');
      setFeedback({
        type: 'success',
        message: `Ticket status updated to ${selectedStatus}.`,
      });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.message });
    } finally {
      setSavingStatus(false);
    }
  };

  const handleReopenSubmit = async (e) => {
    e.preventDefault();
    if (!reopenReason.trim() || reopenReason.trim().length < 5) {
      setFeedback({ type: 'danger', message: 'Please provide a reopen reason (at least 5 characters).' });
      return;
    }
    setSavingReopen(true);
    setFeedback(null);
    try {
      await reopenTicket(ticket.id, reopenReason, reopenTarget);
      setReopenReason('');
      setFeedback({
        type: 'success',
        message: `Ticket ${ticket.id} explicitly reopened to ${reopenTarget}.`,
      });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.message });
    } finally {
      setSavingReopen(false);
    }
  };

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    if (!noteMessage.trim()) return;
    setSavingNote(true);
    setFeedback(null);
    try {
      await addInteractionNote(ticket.id, {
        message: noteMessage,
        isInternal: isInternal || noteType === 'Internal Note',
        noteType,
        durationSeconds: durationSeconds ? Number(durationSeconds) : null,
        outcome: outcome.trim() || null,
      });
      setNoteMessage('');
      setDurationSeconds('');
      setOutcome('');
      setIsInternal(false);
      setFeedback({
        type: 'success',
        message: 'Call log / interaction note added and logged in audit trail.',
      });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.message });
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <DashboardLayout
      title={`Manage ${ticket.id}`}
      subtitle={ticket.subject}
    >
      <div className="page-header">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="ticket-id-cell" style={{ fontSize: 15 }}>
            {ticket.id}
          </span>
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
          {overdue && (
            <span className="badge badge-overdue">
              <AlertCircle size={12} />
              {getRelativeOverdueLabel(ticket.dueAt)}
            </span>
          )}
        </div>
        <div className="page-header-actions">
          {!ticket.assignedAgentId && user?.role === 'agent' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={savingAssign}
              onClick={handleClaim}
            >
              <Hand size={15} />
              Claim Ticket
            </button>
          )}
          <Link to={backLink} className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} />
            Back
          </Link>
        </div>
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type}`}>
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="detail-grid">
        <div className="detail-stack">
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">{ticket.subject}</h2>
                <p className="card-subtitle">
                  Reported by {ticket.customerName} ({ticket.customerRef}) •{' '}
                  {formatDateTime(ticket.createdAt)}
                </p>
              </div>
              <span className="badge badge-category">{ticket.category}</span>
            </div>
            <div className="card-body">
              <div className="ticket-description-box">{ticket.description}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Interaction Notes</h3>
                <p className="card-subtitle">
                  Document customer calls, diagnostics, or internal handoff notes
                </p>
              </div>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <form
                onSubmit={handleNoteSubmit}
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="note-type">
                      Interaction Type
                    </label>
                    <select
                      id="note-type"
                      className="form-control"
                      value={noteType}
                      onChange={(e) => setNoteType(e.target.value)}
                    >
                      {NOTE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="note-duration">
                      Call Duration (seconds)
                    </label>
                    <input
                      id="note-duration"
                      type="number"
                      min="0"
                      max="86400"
                      className="form-control"
                      placeholder="e.g. 240"
                      value={durationSeconds}
                      onChange={(e) => setDurationSeconds(e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="note-outcome">
                    Outcome (optional)
                  </label>
                  <input
                    id="note-outcome"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Left voicemail, Escalated to carrier, Resolved"
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="interaction-note">
                    Add New Call Log / Note
                  </label>
                  <textarea
                    id="interaction-note"
                    className="form-control"
                    rows={3}
                    placeholder="Summarize call outcome, troubleshooting steps, or next actions..."
                    value={noteMessage}
                    onChange={(e) => setNoteMessage(e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                    />
                    <Lock size={14} />
                    Mark as internal note (hidden from customer)
                  </label>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={savingNote || !noteMessage.trim()}
                  >
                    <MessageSquarePlus size={15} />
                    {savingNote ? 'Saving Note...' : 'Add Note'}
                  </button>
                </div>
              </form>

              <hr style={{ border: 0, borderTop: '1px solid var(--color-border)', margin: 0 }} />

              {ticket.interactions?.length ? (
                <div className="note-list">
                  {ticket.interactions.map((note) => (
                    <div
                      key={note.id}
                      className={`note-item ${
                        note.isInternal ? 'note-item-internal' : ''
                      }`}
                    >
                      <div className="note-item-header">
                        <span className="note-author">
                          <UserCircle2 size={16} color="#2563eb" />
                          {note.authorName}
                          <span className="badge badge-role">
                            {note.authorRole}
                          </span>
                          {note.noteType && (
                            <span className="badge badge-category">
                              {note.noteType}
                            </span>
                          )}
                          {note.isInternal && (
                            <span className="badge badge-in-progress">
                              <Lock size={11} />
                              Internal
                            </span>
                          )}
                        </span>
                        <span className="note-time">
                          {formatDateTime(note.createdAt)}
                        </span>
                      </div>
                      {(note.durationSeconds || note.outcome) && (
                        <p className="text-muted" style={{ fontSize: 12, marginBottom: 6 }}>
                          {note.durationSeconds ? `Duration: ${note.durationSeconds}s` : ''}
                          {note.durationSeconds && note.outcome ? ' • ' : ''}
                          {note.outcome ? `Outcome: ${note.outcome}` : ''}
                        </p>
                      )}
                      <p className="note-text">{note.message}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted" style={{ fontSize: 13.5 }}>
                  No interaction notes logged yet for this ticket.
                </p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Status &amp; Assignment History</h3>
            </div>
            <div className="card-body">
              <div className="timeline">
                {(ticket.statusHistory || []).map((entry, index) => (
                  <div key={entry.id} className="timeline-item">
                    <div className="timeline-dot-col">
                      <div className="timeline-dot" />
                      {index < ticket.statusHistory.length - 1 && (
                        <div className="timeline-line" />
                      )}
                    </div>
                    <div className="timeline-content">
                      <div className="timeline-title">
                        {entry.fromStatus ? (
                          <>
                            <span>{entry.fromStatus}</span>
                            <span className="text-muted">→</span>
                            <StatusBadge status={entry.toStatus} />
                          </>
                        ) : (
                          <>
                            <span>Created as</span>
                            <StatusBadge status={entry.toStatus} />
                          </>
                        )}
                      </div>
                      <p className="text-secondary" style={{ fontSize: 13, marginTop: 4 }}>
                        {entry.comment}
                      </p>
                      <div className="timeline-meta">
                        {entry.changedByName} ({entry.changedByRole}) •{' '}
                        {formatDateTime(entry.changedAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="detail-stack">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Update Status</h3>
            </div>
            <div className="card-body">
              <form
                onSubmit={handleStatusSubmit}
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div className="form-group">
                  <label className="form-label" htmlFor="ticket-status-select">
                    Ticket Status
                  </label>
                  <select
                    id="ticket-status-select"
                    className="form-control"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                  >
                    {TICKET_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="status-comment">
                    Update Reason / Comment
                  </label>
                  <input
                    id="status-comment"
                    type="text"
                    className="form-control"
                    placeholder="Optional note for history log"
                    value={statusComment}
                    onChange={(e) => setStatusComment(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={savingStatus}
                >
                  <RefreshCw size={15} />
                  {savingStatus ? 'Updating...' : 'Save Status Update'}
                </button>
              </form>
            </div>
          </div>

          {isAdmin && (ticket.status === 'Closed' || ticket.status === 'Resolved') && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Admin Reopen Ticket</h3>
              </div>
              <div className="card-body">
                <form
                  onSubmit={handleReopenSubmit}
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  <select
                    className="form-control"
                    value={reopenTarget}
                    onChange={(e) => setReopenTarget(e.target.value)}
                    aria-label="Reopen target status"
                  >
                    <option value="Open">Reopen as Open</option>
                    <option value="In Progress">Reopen as In Progress</option>
                  </select>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Reason for reopening (required)"
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-danger btn-block"
                    disabled={savingReopen}
                  >
                    {savingReopen ? 'Reopening...' : 'Explicitly Reopen Ticket'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {isAdmin && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Assign / Reassign Agent</h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <select
                  className="form-control"
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  aria-label="Assign agent"
                >
                  <option value="">Unassigned (Queue)</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name} — {agent.department}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-soft btn-block"
                  disabled={savingAssign}
                  onClick={handleAssignSave}
                >
                  {savingAssign ? 'Saving...' : 'Update Assignment'}
                </button>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Ticket Metadata</h3>
            </div>
            <div className="card-body">
              <div className="detail-meta-list">
                <div className="detail-meta-row">
                  <span className="detail-meta-label">Customer</span>
                  <span className="detail-meta-value">{ticket.customerName}</span>
                </div>
                <div className="detail-meta-row">
                  <span className="detail-meta-label">Customer Ref</span>
                  <span className="detail-meta-value">{ticket.customerRef}</span>
                </div>
                <div className="detail-meta-row">
                  <span className="detail-meta-label">Phone Number</span>
                  <span className="detail-meta-value">{ticket.phoneNumber}</span>
                </div>
                <div className="detail-meta-row">
                  <span className="detail-meta-label">Category</span>
                  <span className="detail-meta-value">{ticket.category}</span>
                </div>
                <div className="detail-meta-row">
                  <span className="detail-meta-label">Assigned Agent</span>
                  <span className="detail-meta-value">
                    {assignedAgent ? assignedAgent.name : 'Unassigned'}
                  </span>
                </div>
                <div className="detail-meta-row">
                  <span className="detail-meta-label">SLA Deadline</span>
                  <span className="detail-meta-value">
                    {formatDateTime(ticket.dueAt)}
                  </span>
                </div>
                <div className="detail-meta-row">
                  <span className="detail-meta-label">Last Updated</span>
                  <span className="detail-meta-value">
                    {formatDateTime(ticket.updatedAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default AgentTicketDetails;
