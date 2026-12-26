import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import TicketTable from '../../components/tickets/TicketTable';
import Loading from '../../components/common/Loading';
import { useTickets } from '../../context/TicketContext';

function AllTickets() {
  const { tickets, agents, loading } = useTickets();
  const navigate = useNavigate();

  return (
    <DashboardLayout
      title="All Tickets"
      subtitle="Master ticket directory with search, filters, and SLA status"
    >
      <div className="page-header">
        <div>
          <h2 className="page-header-title">All Support Tickets</h2>
          <p className="page-header-subtitle">
            {tickets.length} total ticket{tickets.length === 1 ? '' : 's'} tracked across all roles
          </p>
        </div>
        <Link to="/admin/assign" className="btn btn-primary btn-sm">
          <UserPlus size={15} />
          Assign / Reassign
        </Link>
      </div>

      {loading ? (
        <Loading message="Loading all tickets..." />
      ) : (
        <TicketTable
          tickets={tickets}
          agents={agents}
          showOverdueFilter
          pageSize={8}
          renderActions={(ticket) => (
            <button
              type="button"
              className="btn btn-soft btn-xs"
              onClick={() => navigate(`/admin/tickets/${ticket.id}`)}
            >
              Manage
            </button>
          )}
        />
      )}
    </DashboardLayout>
  );
}

export default AllTickets;
