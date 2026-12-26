import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Phone,
  Search,
  UserCircle2,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import EmptyState from '../common/EmptyState';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  formatShortDate,
  getRelativeOverdueLabel,
  isTicketOverdue,
} from '../../data/mockData';

function TicketTable({
  tickets = [],
  agents = [],
  showFilters = true,
  showSearch = true,
  showPagination = true,
  showOverdueFilter = false,
  pageSize = 6,
  renderActions = null,
  emptyTitle = 'No tickets match your view',
  emptyDescription = 'Try changing your search query or clearing the active filters.',
  emptyAction = null,
  searchPlaceholder = 'Search ID, subject, customer ref, or phone...',
  defaultOverdueOnly = false,
  extraToolbarContent = null,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [overdueOnly, setOverdueOnly] = useState(defaultOverdueOnly);
  const [currentPage, setCurrentPage] = useState(1);

  const agentMap = useMemo(() => {
    const map = {};
    agents.forEach((a) => {
      map[a.id] = a;
    });
    return map;
  }, [agents]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (statusFilter !== 'All' && ticket.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && ticket.priority !== priorityFilter)
        return false;
      if (categoryFilter !== 'All' && ticket.category !== categoryFilter)
        return false;
      if (overdueOnly && !isTicketOverdue(ticket)) return false;

      if (q) {
        const haystack = [
          ticket.id,
          ticket.subject,
          ticket.customerRef,
          ticket.customerName,
          ticket.phoneNumber,
          ticket.category,
          ticket.status,
          ticket.priority,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, search, statusFilter, priorityFilter, categoryFilter, overdueOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedTickets = useMemo(() => {
    if (!showPagination) return filteredTickets;
    const start = (safePage - 1) * pageSize;
    return filteredTickets.slice(start, start + pageSize);
  }, [filteredTickets, showPagination, safePage, pageSize]);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setCategoryFilter('All');
    setOverdueOnly(defaultOverdueOnly);
    setCurrentPage(1);
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    categoryFilter !== 'All' ||
    overdueOnly !== defaultOverdueOnly;

  const startIndex = filteredTickets.length ? (safePage - 1) * pageSize + 1 : 0;
  const endIndex = Math.min(safePage * pageSize, filteredTickets.length);

  return (
    <div className="card">
      {(showSearch || showFilters || extraToolbarContent) && (
        <div className="toolbar">
          {showSearch && (
            <div className="toolbar-search">
              <Search size={16} className="toolbar-search-icon" />
              <input
                type="text"
                className="form-control"
                placeholder={searchPlaceholder}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          )}

          <div className="toolbar-filters">
            {showFilters && (
              <>
                <select
                  className="form-control"
                  value={statusFilter}
                  aria-label="Filter by status"
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="All">All Statuses</option>
                  {TICKET_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  className="form-control"
                  value={priorityFilter}
                  aria-label="Filter by priority"
                  onChange={(e) => {
                    setPriorityFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="All">All Priorities</option>
                  {TICKET_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>

                <select
                  className="form-control"
                  value={categoryFilter}
                  aria-label="Filter by category"
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="All">All Categories</option>
                  {TICKET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </>
            )}

            {showOverdueFilter && (
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(e) => {
                    setOverdueOnly(e.target.checked);
                    setCurrentPage(1);
                  }}
                />
                Overdue only
              </label>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={resetFilters}
              >
                Clear filters
              </button>
            )}

            {extraToolbarContent}
          </div>
        </div>
      )}

      {paginatedTickets.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={
            hasActiveFilters ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={resetFilters}
              >
                Reset Filters
              </button>
            ) : (
              emptyAction
            )
          }
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Subject &amp; Contact</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned Agent</th>
                  <th>Created</th>
                  {renderActions && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {paginatedTickets.map((ticket) => {
                  const overdue = isTicketOverdue(ticket);
                  const assignedAgent = ticket.assignedAgentId
                    ? agentMap[ticket.assignedAgentId]
                    : null;

                  return (
                    <tr key={ticket.id} className={overdue ? 'row-overdue' : ''}>
                      <td>
                        <div className="ticket-id-cell">{ticket.id}</div>
                        <div className="text-muted" style={{ fontSize: 11.5 }}>
                          {ticket.customerRef}
                        </div>
                      </td>
                      <td>
                        <div className="ticket-subject-cell">
                          <span
                            className="ticket-subject-title"
                            title={ticket.subject}
                          >
                            {ticket.subject}
                          </span>
                          <span className="ticket-subject-meta">
                            <span>{ticket.customerName}</span>
                            <span>•</span>
                            <Phone size={11} />
                            <span>{ticket.phoneNumber}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-category">
                          {ticket.category}
                        </span>
                      </td>
                      <td>
                        <PriorityBadge priority={ticket.priority} />
                      </td>
                      <td>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'flex-start',
                            gap: 5,
                          }}
                        >
                          <StatusBadge status={ticket.status} />
                          {overdue && (
                            <span className="badge badge-overdue">
                              <AlertCircle size={11} />
                              {getRelativeOverdueLabel(ticket.dueAt)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        {assignedAgent ? (
                          <span className="agent-pill">
                            <UserCircle2 size={15} />
                            {assignedAgent.name}
                          </span>
                        ) : (
                          <span className="agent-pill agent-pill-unassigned">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="text-secondary" style={{ fontSize: 12.5 }}>
                          {formatShortDate(ticket.createdAt)}
                        </span>
                      </td>
                      {renderActions && (
                        <td>
                          <div className="table-actions">
                            {renderActions(ticket)}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {showPagination && (
            <div className="pagination">
              <span className="pagination-info">
                Showing <strong>{startIndex}</strong>–<strong>{endIndex}</strong> of{' '}
                <strong>{filteredTickets.length}</strong> tickets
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
          )}
        </>
      )}
    </div>
  );
}

export default TicketTable;
