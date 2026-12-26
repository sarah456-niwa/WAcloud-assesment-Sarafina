import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, UserCheck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import TicketTable from '../../components/tickets/TicketTable';
import Loading from '../../components/common/Loading';
import { useTickets } from '../../context/TicketContext';

function AssignTickets() {
  const { tickets, agents, loading, assignTicket } = useTickets();
  const navigate = useNavigate();
  const [filterMode, setFilterMode] = useState('unassigned');
  const [draftSelections, setDraftSelections] = useState({});
  const [savingId, setSavingId] = useState('');
  const [feedback, setFeedback] = useState(null);

  const visibleTickets = useMemo(() => {
    if (filterMode === 'unassigned') {
      return tickets.filter((t) => !t.assignedAgentId);
    }
    return tickets;
  }, [tickets, filterMode]);

  const handleSelectChange = (ticketId, agentId) => {
    setDraftSelections((prev) => ({ ...prev, [ticketId]: agentId }));
  };

  const handleAssign = async (ticket) => {
    const chosenId =
      draftSelections[ticket.id] !== undefined
        ? draftSelections[ticket.id]
        : ticket.assignedAgentId || '';

    setSavingId(ticket.id);
    setFeedback(null);
    try {
      await assignTicket(ticket.id, chosenId || null);
      const target = agents.find((a) => a.id === chosenId);
      setFeedback({
        type: 'success',
        message: target
          ? `Ticket ${ticket.id} assigned to ${target.name}.`
          : `Ticket ${ticket.id} returned to the unassigned queue.`,
      });
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: err.message || 'Unable to update ticket assignment.',
      });
    } finally {
      setSavingId('');
    }
  };

  return (
    <DashboardLayout
      title="Assign & Reassign Tickets"
      subtitle="Distribute incoming queue items and balance agent workloads"
    >
      <div className="page-header">
        <div>
          <h2 className="page-header-title">Ticket Routing</h2>
          <p className="page-header-subtitle">
            Choose an agent for any ticket and save to immediately update ownership and audit logs.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className={`btn btn-sm ${
              filterMode === 'unassigned' ? 'btn-primary' : 'btn-secondary'
            }`}
            onClick={() => setFilterMode('unassigned')}
          >
            Unassigned Only ({tickets.filter((t) => !t.assignedAgentId).length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${
              filterMode === 'all' ? 'btn-primary' : 'btn-secondary'
            }`}
            onClick={() => setFilterMode('all')}
          >
            All Tickets ({tickets.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type}`}>
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{feedback.message}</span>
        </div>
      )}

      {loading ? (
        <Loading message="Loading routing queue..." />
      ) : (
        <TicketTable
          tickets={visibleTickets}
          agents={agents}
          pageSize={8}
          emptyTitle="No unassigned tickets"
          emptyDescription="Every ticket currently has an assigned owner. Switch to 'All Tickets' to reassign."
          emptyAction={
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setFilterMode('all')}
            >
              Show All Tickets
            </button>
          }
          renderActions={(ticket) => {
            const currentVal =
              draftSelections[ticket.id] !== undefined
                ? draftSelections[ticket.id]
                : ticket.assignedAgentId || '';
            const hasChanged = currentVal !== (ticket.assignedAgentId || '');

            return (
              <div className="assign-control">
                <select
                  className="form-control assign-select"
                  value={currentVal}
                  aria-label={`Assign agent for ${ticket.id}`}
                  onChange={(e) => handleSelectChange(ticket.id, e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  disabled={savingId === ticket.id || (!hasChanged && Boolean(ticket.assignedAgentId))}
                  onClick={() => handleAssign(ticket)}
                >
                  <UserCheck size={13} />
                  {savingId === ticket.id ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => navigate(`/admin/tickets/${ticket.id}`)}
                >
                  View
                </button>
              </div>
            );
          }}
        />
      )}
    </DashboardLayout>
  );
}

export default AssignTickets;
