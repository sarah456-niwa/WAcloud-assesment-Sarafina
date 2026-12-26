import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import EmptyState from '../../components/common/EmptyState';
import Loading from '../../components/common/Loading';
import { useTickets } from '../../context/TicketContext';
import { formatDateTime } from '../../data/mockData';

const PAGE_SIZE = 10;

function AuditLogs() {
  const { auditLogs, loading } = useTickets();
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);

  const uniqueActions = useMemo(() => {
    const set = new Set(auditLogs.map((l) => l.action));
    return Array.from(set).sort();
  }, [auditLogs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (actionFilter !== 'All' && log.action !== actionFilter) return false;
      if (roleFilter !== 'All' && log.actorRole !== roleFilter) return false;
      if (q) {
        const text = [
          log.action,
          log.actorName,
          log.actorEmail,
          log.actorRole,
          log.ticketId,
          log.entityId,
          log.entityType,
          log.oldValue,
          log.newValue,
          log.details,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [auditLogs, search, actionFilter, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLogs = filteredLogs.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const startIndex = filteredLogs.length ? (safePage - 1) * PAGE_SIZE + 1 : 0;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredLogs.length);

  return (
    <DashboardLayout
      title="Audit Logs"
      subtitle="Immutable read-only record of system actions and ticket mutations"
    >
      <div className="page-header">
        <div>
          <h2 className="page-header-title">System Audit Trail</h2>
          <p className="page-header-subtitle">
            {auditLogs.length} recorded event{auditLogs.length === 1 ? '' : 's'} — edit and delete actions are disabled for compliance.
          </p>
        </div>
        <span className="badge badge-readonly" style={{ padding: '7px 12px' }}>
          <Lock size={13} />
          Read-Only Compliance View
        </span>
      </div>

      <div className="alert alert-info">
        <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          Audit logs capture sign-ins, ticket creation, claims, assignments, interaction notes, and status changes automatically.
        </span>
      </div>

      {loading ? (
        <Loading message="Loading audit records..." />
      ) : (
        <div className="card">
          <div className="toolbar">
            <div className="toolbar-search">
              <Search size={16} className="toolbar-search-icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Search actor, action, ticket ID, or details..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <div className="toolbar-filters">
              <select
                className="form-control"
                value={actionFilter}
                aria-label="Filter by action"
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="All">All Actions</option>
                {uniqueActions.map((action) => (
                  <option key={action} value={action}>
                    {action}
                  </option>
                ))}
              </select>

              <select
                className="form-control"
                value={roleFilter}
                aria-label="Filter by role"
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="All">All Roles</option>
                <option value="admin">Admin</option>
                <option value="agent">Agent</option>
                <option value="customer">Customer</option>
              </select>

              {(search || actionFilter !== 'All' || roleFilter !== 'All') && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setSearch('');
                    setActionFilter('All');
                    setRoleFilter('All');
                    setCurrentPage(1);
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {paginatedLogs.length === 0 ? (
            <EmptyState
              title="No audit events found"
              description="Adjust your search term or filter selection to view matching log entries."
            />
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Action</th>
                      <th>Actor</th>
                      <th>Role</th>
                      <th>Ticket</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedLogs.map((log) => (
                      <tr key={log.id}>
                        <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>
                          {formatDateTime(log.timestamp)}
                        </td>
                        <td>
                          <span
                            className="badge badge-open font-mono"
                            style={{ fontSize: 11 }}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{log.actorName}</div>
                          <div className="text-muted" style={{ fontSize: 11.5 }}>
                            {log.actorEmail}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-role">
                            {log.actorRole}
                          </span>
                        </td>
                        <td>
                          {log.ticketId || log.entityId ? (
                            <span className="ticket-id-cell">
                              {log.ticketId || log.entityId}
                            </span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="text-secondary" style={{ maxWidth: 420 }}>
                          <div>{log.details}</div>
                          {(log.oldValue || log.newValue) && (
                            <div className="text-muted font-mono" style={{ fontSize: 11, marginTop: 3 }}>
                              {log.oldValue || '—'} → {log.newValue || '—'}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pagination">
                <span className="pagination-info">
                  Showing <strong>{startIndex}</strong>–<strong>{endIndex}</strong> of{' '}
                  <strong>{filteredLogs.length}</strong> events
                </span>
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                    (pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        className={`pagination-btn ${
                          pageNum === safePage ? 'active' : ''
                        }`}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    aria-label="Next page"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}

export default AuditLogs;
