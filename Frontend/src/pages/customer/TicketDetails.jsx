import React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  UserCircle2,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/tickets/StatusBadge';
import PriorityBadge from '../../components/tickets/PriorityBadge';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketContext';
import {
  formatDateTime,
  getRelativeOverdueLabel,
  isTicketOverdue,
} from '../../data/mockData';

function TicketDetails() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const { getTicketById, getAgentById } = useTickets();

  const ticket = getTicketById(id);
  const canView = ticket && ticket.customerId === user?.id;

  if (!canView) {
    return (
      <DashboardLayout title="Ticket Details" subtitle="Ticket lookup">
        <div className="card">
          <EmptyState
            title="Ticket not found"
            description="This support ticket does not exist or belongs to another account."
            action={
              <Link to="/customer/my-tickets" className="btn btn-primary btn-sm">
                Return to My Tickets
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
  const publicInteractions = (ticket.interactions || []).filter(
    (note) => !note.isInternal
  );

  return (
    <DashboardLayout
      title={`Ticket ${ticket.id}`}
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
        <Link to="/customer/my-tickets" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} />
          Back to My Tickets
        </Link>
      </div>

      {location.state?.createdSuccess && (
        <div className="alert alert-success">
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Your ticket <strong>{ticket.id}</strong> has been created and placed in our support queue.
          </span>
        </div>
      )}

      <div className="detail-grid">
        <div className="detail-stack">
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">{ticket.subject}</h2>
                <p className="card-subtitle">
                  Created {formatDateTime(ticket.createdAt)}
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
                <h3 className="card-title">Agent Updates &amp; Responses</h3>
                <p className="card-subtitle">
                  Public communication notes from our support team
                </p>
              </div>
              <MessageSquare size={18} color="#64748b" />
            </div>
            <div className="card-body">
              {publicInteractions.length === 0 ? (
                <p className="text-muted" style={{ fontSize: 13.5 }}>
                  No public updates have been posted yet. You will see responses here as soon as an agent reviews your ticket.
                </p>
              ) : (
                <div className="note-list">
                  {publicInteractions.map((note) => (
                    <div key={note.id} className="note-item">
                      <div className="note-item-header">
                        <span className="note-author">
                          <UserCircle2 size={16} color="#2563eb" />
                          {note.authorName}
                          <span className="badge badge-role">
                            {note.authorRole}
                          </span>
                        </span>
                        <span className="note-time">
                          {formatDateTime(note.createdAt)}
                        </span>
                      </div>
                      <p className="note-text">{note.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Status History</h3>
                <p className="card-subtitle">Chronological progress of your request</p>
              </div>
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
              <h3 className="card-title">Ticket Summary</h3>
            </div>
            <div className="card-body">
              <div className="detail-meta-list">
                <div className="detail-meta-row">
                  <span className="detail-meta-label">Ticket ID</span>
                  <span className="detail-meta-value font-mono">{ticket.id}</span>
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
                  <span className="detail-meta-label">Priority</span>
                  <span className="detail-meta-value">
                    <PriorityBadge priority={ticket.priority} />
                  </span>
                </div>
                <div className="detail-meta-row">
                  <span className="detail-meta-label">Assigned Agent</span>
                  <span className="detail-meta-value">
                    {assignedAgent ? assignedAgent.name : 'Pending assignment'}
                  </span>
                </div>
                <div className="detail-meta-row">
                  <span className="detail-meta-label">SLA Target</span>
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

export default TicketDetails;
