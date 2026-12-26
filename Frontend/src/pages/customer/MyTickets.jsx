import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import TicketTable from '../../components/tickets/TicketTable';
import Loading from '../../components/common/Loading';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketContext';

function MyTickets() {
  const { user } = useAuth();
  const { tickets, agents, loading } = useTickets();
  const navigate = useNavigate();

  const myTickets = useMemo(
    () => tickets.filter((t) => t.customerId === user?.id),
    [tickets, user?.id]
  );

  return (
    <DashboardLayout
      title="My Tickets"
      subtitle="Search, filter, and review all support requests submitted from your account"
    >
      <div className="page-header">
        <div>
          <h2 className="page-header-title">Support History</h2>
          <p className="page-header-subtitle">
            Showing {myTickets.length} ticket{myTickets.length === 1 ? '' : 's'} linked to {user?.email}
          </p>
        </div>
        <Link to="/customer/create-ticket" className="btn btn-primary btn-sm">
          <FilePlus2 size={15} />
          New Ticket
        </Link>
      </div>

      {loading ? (
        <Loading message="Loading your tickets..." />
      ) : (
        <TicketTable
          tickets={myTickets}
          agents={agents}
          showOverdueFilter
          pageSize={8}
          emptyTitle="No tickets found"
          emptyDescription="Submit a new support ticket if you need assistance from our call center."
          emptyAction={
            <Link to="/customer/create-ticket" className="btn btn-primary btn-sm">
              Create Support Ticket
            </Link>
          }
          renderActions={(ticket) => (
            <button
              type="button"
              className="btn btn-soft btn-xs"
              onClick={() => navigate(`/customer/tickets/${ticket.id}`)}
            >
              View Details
            </button>
          )}
        />
      )}
    </DashboardLayout>
  );
}

export default MyTickets;
