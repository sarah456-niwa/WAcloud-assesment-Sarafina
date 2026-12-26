import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import TicketTable from '../../components/tickets/TicketTable';
import Loading from '../../components/common/Loading';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketContext';

function AssignedTickets() {
  const { user } = useAuth();
  const { tickets, agents, loading } = useTickets();
  const navigate = useNavigate();

  const assignedTickets = useMemo(
    () => tickets.filter((t) => t.assignedAgentId === user?.id),
    [tickets, user?.id]
  );

  return (
    <DashboardLayout
      title="Assigned Tickets"
      subtitle="Manage status updates, escalations, and interaction notes for your tickets"
    >
      <div className="page-header">
        <div>
          <h2 className="page-header-title">My Active &amp; Historical Cases</h2>
          <p className="page-header-subtitle">
            {assignedTickets.length} ticket{assignedTickets.length === 1 ? '' : 's'} assigned to {user?.name}
          </p>
        </div>
        <Link to="/agent/queue" className="btn btn-secondary btn-sm">
          <Inbox size={15} />
          Browse Unassigned Queue
        </Link>
      </div>

      {loading ? (
        <Loading message="Loading assigned tickets..." />
      ) : (
        <TicketTable
          tickets={assignedTickets}
          agents={agents}
          showOverdueFilter
          pageSize={8}
          emptyTitle="No assigned tickets"
          emptyDescription="Claim tickets from the unassigned queue to start working on them."
          emptyAction={
            <Link to="/agent/queue" className="btn btn-primary btn-sm">
              Go to Ticket Queue
            </Link>
          }
          renderActions={(ticket) => (
            <button
              type="button"
              className="btn btn-soft btn-xs"
              onClick={() => navigate(`/agent/tickets/${ticket.id}`)}
            >
              Manage Ticket
            </button>
          )}
        />
      )}
    </DashboardLayout>
  );
}

export default AssignedTickets;
