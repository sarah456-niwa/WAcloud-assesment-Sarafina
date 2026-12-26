import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Clock3, ShieldAlert } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatsCard from '../../components/tickets/StatsCard';
import TicketTable from '../../components/tickets/TicketTable';
import Loading from '../../components/common/Loading';
import { useTickets } from '../../context/TicketContext';
import { isTicketOverdue } from '../../data/mockData';

function OverdueTickets() {
  const { tickets, agents, loading } = useTickets();
  const navigate = useNavigate();

  const overdueTickets = useMemo(
    () =>
      tickets
        .filter(isTicketOverdue)
        .sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt)),
    [tickets]
  );

  const criticalOverdue = useMemo(
    () => overdueTickets.filter((t) => t.priority === 'Critical').length,
    [overdueTickets]
  );

  const unassignedOverdue = useMemo(
    () => overdueTickets.filter((t) => !t.assignedAgentId).length,
    [overdueTickets]
  );

  return (
    <DashboardLayout
      title="Overdue Tickets"
      subtitle="Monitor SLA breaches ordered by oldest deadline first"
    >
      {loading ? (
        <Loading message="Scanning SLA deadlines..." />
      ) : (
        <>
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <StatsCard
              label="Total Overdue"
              value={overdueTickets.length}
              helper="Active tickets past SLA target"
              icon={AlertTriangle}
              tone="red"
            />
            <StatsCard
              label="Critical Overdue"
              value={criticalOverdue}
              helper="Highest urgency breaches"
              icon={ShieldAlert}
              tone="red"
            />
            <StatsCard
              label="Unassigned & Overdue"
              value={unassignedOverdue}
              helper="Need immediate owner assignment"
              icon={Clock3}
              tone="amber"
            />
          </div>

          <TicketTable
            tickets={overdueTickets}
            agents={agents}
            pageSize={8}
            emptyTitle="Zero SLA breaches"
            emptyDescription="Every open, in-progress, and escalated ticket is currently within its target response time."
            renderActions={(ticket) => (
              <button
                type="button"
                className="btn btn-danger btn-xs"
                onClick={() => navigate(`/admin/tickets/${ticket.id}`)}
              >
                Escalate / Manage
              </button>
            )}
          />
        </>
      )}
    </DashboardLayout>
  );
}

export default OverdueTickets;
