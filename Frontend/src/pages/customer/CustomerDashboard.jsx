import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FilePlus2,
  Ticket,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatsCard from '../../components/tickets/StatsCard';
import TicketTable from '../../components/tickets/TicketTable';
import Loading from '../../components/common/Loading';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketContext';
import { isTicketOverdue } from '../../data/mockData';

function CustomerDashboard() {
  const { user } = useAuth();
  const { tickets, agents, loading } = useTickets();
  const navigate = useNavigate();

  const myTickets = useMemo(
    () => tickets.filter((t) => t.customerId === user?.id),
    [tickets, user?.id]
  );

  const stats = useMemo(() => {
    const active = myTickets.filter(
      (t) => t.status === 'Open' || t.status === 'In Progress' || t.status === 'Escalated'
    ).length;
    const resolved = myTickets.filter(
      (t) => t.status === 'Resolved' || t.status === 'Closed'
    ).length;
    const overdue = myTickets.filter(isTicketOverdue).length;
    return { total: myTickets.length, active, resolved, overdue };
  }, [myTickets]);

  return (
    <DashboardLayout
      title="Customer Dashboard"
      subtitle={`Welcome back, ${user?.name || 'Customer'} • Ref ${user?.customerRef || '—'}`}
    >
      <div className="hero-banner">
        <div>
          <h2 className="hero-banner-title">Need help from our call center team?</h2>
          <p className="hero-banner-text">
            Submit a new billing, technical, or general inquiry ticket and track live
            agent updates and status history in real time.
          </p>
        </div>
        <Link to="/customer/create-ticket" className="btn hero-banner-btn btn-lg">
          <FilePlus2 size={18} />
          Create Support Ticket
        </Link>
      </div>

      {loading ? (
        <Loading message="Loading your support tickets..." />
      ) : (
        <>
          <div className="stats-grid">
            <StatsCard
              label="Total Tickets"
              value={stats.total}
              helper="All submitted requests"
              icon={Ticket}
              tone="blue"
            />
            <StatsCard
              label="Active Tickets"
              value={stats.active}
              helper="Open, In Progress or Escalated"
              icon={Clock3}
              tone="amber"
            />
            <StatsCard
              label="Resolved / Closed"
              value={stats.resolved}
              helper="Completed support cases"
              icon={CheckCircle2}
              tone="green"
            />
            <StatsCard
              label="Overdue SLA"
              value={stats.overdue}
              helper={stats.overdue > 0 ? 'Awaiting priority response' : 'All on schedule'}
              icon={AlertTriangle}
              tone="red"
            />
          </div>

          <div className="page-header" style={{ marginTop: 4 }}>
            <div>
              <h2 className="page-header-title" style={{ fontSize: 18 }}>
                Recent Support Tickets
              </h2>
              <p className="page-header-subtitle">
                Latest activity across your account requests.
              </p>
            </div>
            <Link to="/customer/my-tickets" className="btn btn-secondary btn-sm">
              View All My Tickets
              <ArrowRight size={15} />
            </Link>
          </div>

          <TicketTable
            tickets={myTickets}
            agents={agents}
            showFilters={false}
            showSearch={false}
            pageSize={5}
            emptyTitle="No support tickets yet"
            emptyDescription="Create your first support ticket to get assistance from our team."
            emptyAction={
              <Link to="/customer/create-ticket" className="btn btn-primary btn-sm">
                <FilePlus2 size={15} />
                Create Ticket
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
        </>
      )}
    </DashboardLayout>
  );
}

export default CustomerDashboard;
