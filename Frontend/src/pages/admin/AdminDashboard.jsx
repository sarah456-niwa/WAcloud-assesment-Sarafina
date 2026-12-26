import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Inbox,
  RotateCcw,
  ScrollText,
  ShieldAlert,
  UserCircle2,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatsCard from '../../components/tickets/StatsCard';
import TicketTable from '../../components/tickets/TicketTable';
import Loading from '../../components/common/Loading';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketContext';
import {
  TICKET_CATEGORIES,
  TICKET_STATUSES,
  formatDateTime,
  isTicketOverdue,
} from '../../data/mockData';

function AdminDashboard() {
  const { user } = useAuth();
  const { tickets, agents, auditLogs, loading, resetDemoData } = useTickets();
  const navigate = useNavigate();

  const metrics = useMemo(() => {
    const total = tickets.length;
    const unassigned = tickets.filter((t) => !t.assignedAgentId).length;
    const overdue = tickets.filter(isTicketOverdue).length;
    const escalated = tickets.filter((t) => t.status === 'Escalated').length;
    const resolvedClosed = tickets.filter(
      (t) => t.status === 'Resolved' || t.status === 'Closed'
    ).length;
    const slaCompliance = total ? Math.round(((total - overdue) / total) * 100) : 100;
    const resolutionRate = total ? Math.round((resolvedClosed / total) * 100) : 0;
    return {
      total,
      unassigned,
      overdue,
      escalated,
      resolvedClosed,
      slaCompliance,
      resolutionRate,
    };
  }, [tickets]);

  const statusCounts = useMemo(
    () =>
      TICKET_STATUSES.map((status) => ({
        status,
        count: tickets.filter((t) => t.status === status).length,
      })),
    [tickets]
  );

  const categoryCounts = useMemo(
    () =>
      TICKET_CATEGORIES.map((category) => ({
        category,
        count: tickets.filter((t) => t.category === category).length,
      })),
    [tickets]
  );

  const overdueTickets = useMemo(
    () => tickets.filter(isTicketOverdue),
    [tickets]
  );

  const recentLogs = useMemo(() => auditLogs.slice(0, 5), [auditLogs]);

  const handleResetDemo = () => {
    if (window.confirm('Reset mock tickets and audit logs back to initial demo data?')) {
      resetDemoData();
    }
  };

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle={`Operations overview • Signed in as ${user?.name || 'Admin'}`}
    >
      <div className="page-header">
        <div>
          <h2 className="page-header-title">SLA &amp; Operations Monitor</h2>
          <p className="page-header-subtitle">
            Real-time snapshot of ticket volume, escalations, agent workload, and compliance.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleResetDemo}
          >
            <RotateCcw size={14} />
            Reset Demo Data
          </button>
          <Link to="/admin/audit-logs" className="btn btn-primary btn-sm">
            <ScrollText size={15} />
            View Audit Logs
          </Link>
        </div>
      </div>

      {loading ? (
        <Loading message="Loading executive overview..." />
      ) : (
        <>
          <div className="stats-grid stats-grid-5">
            <StatsCard
              label="Total Tickets"
              value={metrics.total}
              helper="Across all categories"
              icon={ClipboardList}
              tone="blue"
            />
            <StatsCard
              label="Unassigned"
              value={metrics.unassigned}
              helper="Awaiting assignment"
              icon={Inbox}
              tone="amber"
            />
            <StatsCard
              label="Overdue SLA"
              value={metrics.overdue}
              helper="Breached response window"
              icon={AlertTriangle}
              tone="red"
            />
            <StatsCard
              label="Escalated"
              value={metrics.escalated}
              helper="Flagged for priority"
              icon={ShieldAlert}
              tone="red"
            />
            <StatsCard
              label="SLA Compliance"
              value={`${metrics.slaCompliance}%`}
              helper={`${metrics.resolvedClosed} resolved or closed`}
              icon={CheckCircle2}
              tone="green"
            />
          </div>

          <div className="dashboard-grid-2">
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">SLA &amp; Lifecycle Performance</h3>
                  <p className="card-subtitle">
                    Key health ratios calculated from active tickets
                  </p>
                </div>
              </div>
              <div className="card-body">
                <div className="sla-meter-list">
                  <div className="sla-meter-row">
                    <div className="sla-meter-header">
                      <span>SLA Compliance Rate</span>
                      <span>{metrics.slaCompliance}%</span>
                    </div>
                    <div className="sla-bar-track">
                      <div
                        className={`sla-bar-fill ${
                          metrics.slaCompliance >= 80
                            ? 'sla-bar-green'
                            : metrics.slaCompliance >= 60
                            ? 'sla-bar-amber'
                            : 'sla-bar-red'
                        }`}
                        style={{ width: `${metrics.slaCompliance}%` }}
                      />
                    </div>
                  </div>

                  <div className="sla-meter-row">
                    <div className="sla-meter-header">
                      <span>Resolution Rate (Resolved / Closed)</span>
                      <span>{metrics.resolutionRate}%</span>
                    </div>
                    <div className="sla-bar-track">
                      <div
                        className="sla-bar-fill sla-bar-blue"
                        style={{ width: `${metrics.resolutionRate}%` }}
                      />
                    </div>
                  </div>

                  <div className="sla-meter-row">
                    <div className="sla-meter-header">
                      <span>Overdue Share</span>
                      <span>
                        {metrics.total
                          ? Math.round((metrics.overdue / metrics.total) * 100)
                          : 0}
                        %
                      </span>
                    </div>
                    <div className="sla-bar-track">
                      <div
                        className="sla-bar-fill sla-bar-red"
                        style={{
                          width: `${
                            metrics.total
                              ? Math.round((metrics.overdue / metrics.total) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  className="breakdown-list"
                  style={{ marginTop: 22, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}
                >
                  {categoryCounts.map((item) => (
                    <div
                      key={item.category}
                      className="breakdown-item"
                      style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}
                    >
                      <span className="text-muted" style={{ fontSize: 12 }}>
                        {item.category}
                      </span>
                      <span className="breakdown-value" style={{ fontSize: 18 }}>
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Agent Workload &amp; Status Mix</h3>
                  <p className="card-subtitle">Active ownership across support agents</p>
                </div>
                <Link to="/admin/assign" className="btn btn-soft btn-xs">
                  Assign Tickets
                </Link>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div className="workload-list">
                  {agents.map((agent) => {
                    const owned = tickets.filter(
                      (t) => t.assignedAgentId === agent.id
                    );
                    const activeCount = owned.filter(
                      (t) => t.status !== 'Resolved' && t.status !== 'Closed'
                    ).length;
                    const overdueCount = owned.filter(isTicketOverdue).length;

                    return (
                      <div key={agent.id} className="workload-card">
                        <div className="workload-meta">
                          <div className="user-avatar user-avatar-sm">
                            {agent.avatarInitials}
                          </div>
                          <div>
                            <div className="workload-name">{agent.name}</div>
                            <div className="workload-sub">{agent.department}</div>
                          </div>
                        </div>
                        <div className="workload-stats">
                          <div className="workload-count">{activeCount} active</div>
                          <div
                            className="workload-sub"
                            style={{
                              color:
                                overdueCount > 0
                                  ? 'var(--color-danger)'
                                  : 'var(--color-success)',
                            }}
                          >
                            {overdueCount} overdue • {owned.length} total
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                    gap: 8,
                  }}
                >
                  {statusCounts.map((item) => (
                    <div
                      key={item.status}
                      style={{
                        padding: '10px 8px',
                        borderRadius: 9,
                        backgroundColor: 'var(--color-surface-subtle)',
                        border: '1px solid var(--color-border)',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: 17, fontWeight: 800 }}>
                        {item.count}
                      </div>
                      <div
                        className="text-muted"
                        style={{ fontSize: 11, marginTop: 2 }}
                      >
                        {item.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-grid-3-1">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="page-header">
                <div>
                  <h2 className="page-header-title" style={{ fontSize: 18 }}>
                    Priority Overdue Watchlist
                  </h2>
                  <p className="page-header-subtitle">
                    Tickets past their SLA deadline requiring immediate follow-up
                  </p>
                </div>
                <Link to="/admin/overdue" className="btn btn-secondary btn-sm">
                  All Overdue
                  <ArrowRight size={15} />
                </Link>
              </div>
              <TicketTable
                tickets={overdueTickets}
                agents={agents}
                showFilters={false}
                showSearch={false}
                pageSize={4}
                emptyTitle="No overdue tickets"
                emptyDescription="All active tickets are currently within their SLA response targets."
                renderActions={(ticket) => (
                  <button
                    type="button"
                    className="btn btn-danger btn-xs"
                    onClick={() => navigate(`/admin/tickets/${ticket.id}`)}
                  >
                    Inspect
                  </button>
                )}
              />
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Recent Audit Events</h3>
                  <p className="card-subtitle">Read-only activity stream</p>
                </div>
                <Link to="/admin/audit-logs" className="btn btn-ghost btn-xs">
                  View all
                </Link>
              </div>
              <div className="card-body">
                <div className="note-list">
                  {recentLogs.map((log) => (
                    <div
                      key={log.id}
                      style={{
                        paddingBottom: 12,
                        borderBottom: '1px solid var(--color-border)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-mono"
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: 'var(--color-primary)',
                          }}
                        >
                          {log.action}
                        </span>
                        <span className="text-muted" style={{ fontSize: 11 }}>
                          {log.ticketId || 'SYSTEM'}
                        </span>
                      </div>
                      <p
                        className="text-secondary"
                        style={{ fontSize: 12.5, marginTop: 4 }}
                      >
                        {log.details}
                      </p>
                      <div
                        className="text-muted flex items-center gap-2"
                        style={{ fontSize: 11.5, marginTop: 5 }}
                      >
                        <UserCircle2 size={12} />
                        <span>{log.actorName}</span>
                        <span>•</span>
                        <span>{formatDateTime(log.timestamp)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

export default AdminDashboard;
