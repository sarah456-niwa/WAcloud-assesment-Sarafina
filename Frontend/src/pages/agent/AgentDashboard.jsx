import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Hand,
  Inbox,
  UserCheck,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatsCard from '../../components/tickets/StatsCard';
import TicketTable from '../../components/tickets/TicketTable';
import Loading from '../../components/common/Loading';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketContext';
import { isTicketOverdue } from '../../data/mockData';

function AgentDashboard() {
  const { user } = useAuth();
  const { tickets, agents, loading, claimTicket } = useTickets();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState('');
  const [claimingId, setClaimingId] = useState('');

  const unassignedTickets = useMemo(
    () => tickets.filter((t) => !t.assignedAgentId),
    [tickets]
  );

  const myAssignedTickets = useMemo(
    () => tickets.filter((t) => t.assignedAgentId === user?.id),
    [tickets, user?.id]
  );

  const stats = useMemo(() => {
    const activeAssigned = myAssignedTickets.filter(
      (t) => t.status !== 'Resolved' && t.status !== 'Closed'
    ).length;
    const overdueAssigned = myAssignedTickets.filter(isTicketOverdue).length;
    const resolvedByMe = myAssignedTickets.filter(
      (t) => t.status === 'Resolved' || t.status === 'Closed'
    ).length;
    return {
      unassigned: unassignedTickets.length,
      activeAssigned,
      overdueAssigned,
      resolvedByMe,
    };
  }, [unassignedTickets, myAssignedTickets]);

  const handleClaim = async (ticketId) => {
    setClaimingId(ticketId);
    setFeedback('');
    try {
      await claimTicket(ticketId);
      setFeedback(`Ticket ${ticketId} has been claimed and moved to your assigned queue.`);
    } finally {
      setClaimingId('');
    }
  };

  return (
    <DashboardLayout
      title="Agent Dashboard"
      subtitle={`Welcome, ${user?.name || 'Agent'} • ${user?.department || 'Support Desk'}`}
    >
      {feedback && (
        <div className="alert alert-success">
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <Loading message="Loading agent workspace..." />
      ) : (
        <>
          <div className="stats-grid">
            <StatsCard
              label="Unassigned Queue"
              value={stats.unassigned}
              helper="Ready to be claimed"
              icon={Inbox}
              tone="amber"
            />
            <StatsCard
              label="My Active Tickets"
              value={stats.activeAssigned}
              helper="Assigned & in progress"
              icon={UserCheck}
              tone="blue"
            />
            <StatsCard
              label="My Overdue"
              value={stats.overdueAssigned}
              helper={stats.overdueAssigned > 0 ? 'Requires urgent update' : 'All SLAs met'}
              icon={AlertTriangle}
              tone="red"
            />
            <StatsCard
              label="Resolved / Closed"
              value={stats.resolvedByMe}
              helper="Handled by you"
              icon={CheckCircle2}
              tone="green"
            />
          </div>

          <div className="page-header">
            <div>
              <h2 className="page-header-title" style={{ fontSize: 18 }}>
                Unassigned Queue Preview
              </h2>
              <p className="page-header-subtitle">
                Claim waiting customer tickets to begin triage immediately.
              </p>
            </div>
            <Link to="/agent/queue" className="btn btn-secondary btn-sm">
              Open Full Queue
              <ArrowRight size={15} />
            </Link>
          </div>

          <TicketTable
            tickets={unassignedTickets}
            agents={agents}
            showFilters={false}
            showSearch={false}
            pageSize={4}
            emptyTitle="All caught up!"
            emptyDescription="There are currently no unassigned tickets waiting in the queue."
            renderActions={(ticket) => (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  disabled={claimingId === ticket.id}
                  onClick={() => handleClaim(ticket.id)}
                >
                  <Hand size={13} />
                  {claimingId === ticket.id ? 'Claiming...' : 'Claim'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => navigate(`/agent/tickets/${ticket.id}`)}
                >
                  View
                </button>
              </>
            )}
          />

          <div className="page-header" style={{ marginTop: 4 }}>
            <div>
              <h2 className="page-header-title" style={{ fontSize: 18 }}>
                My Assigned Tickets
              </h2>
              <p className="page-header-subtitle">
                Tickets currently owned by you for follow-up and resolution.
              </p>
            </div>
            <Link to="/agent/assigned" className="btn btn-secondary btn-sm">
              Manage Assigned
              <ArrowRight size={15} />
            </Link>
          </div>

          <TicketTable
            tickets={myAssignedTickets}
            agents={agents}
            showFilters={false}
            showSearch={false}
            pageSize={5}
            renderActions={(ticket) => (
              <button
                type="button"
                className="btn btn-soft btn-xs"
                onClick={() => navigate(`/agent/tickets/${ticket.id}`)}
              >
                Manage
              </button>
            )}
          />
        </>
      )}
    </DashboardLayout>
  );
}

export default AgentDashboard;
