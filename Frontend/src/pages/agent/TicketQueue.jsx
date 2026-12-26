import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Hand } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import TicketTable from '../../components/tickets/TicketTable';
import Loading from '../../components/common/Loading';
import { useTickets } from '../../context/TicketContext';

function TicketQueue() {
  const { tickets, agents, loading, claimTicket } = useTickets();
  const navigate = useNavigate();
  const [claimingId, setClaimingId] = useState('');
  const [banner, setBanner] = useState(null);

  const unassignedTickets = useMemo(
    () => tickets.filter((t) => !t.assignedAgentId),
    [tickets]
  );

  const handleClaim = async (ticketId) => {
    setClaimingId(ticketId);
    setBanner(null);
    try {
      await claimTicket(ticketId);
      setBanner({
        type: 'success',
        message: `Claimed ticket ${ticketId}. It is now in your Assigned Tickets list.`,
      });
    } catch (err) {
      setBanner({
        type: 'danger',
        message: err.message || 'Unable to claim ticket.',
      });
    } finally {
      setClaimingId('');
    }
  };

  return (
    <DashboardLayout
      title="Unassigned Ticket Queue"
      subtitle="Claim incoming customer tickets awaiting an owner"
    >
      <div className="page-header">
        <div>
          <h2 className="page-header-title">Shared Support Queue</h2>
          <p className="page-header-subtitle">
            {unassignedTickets.length} unassigned ticket
            {unassignedTickets.length === 1 ? '' : 's'} available to claim
          </p>
        </div>
      </div>

      {banner && (
        <div className={`alert alert-${banner.type}`}>
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{banner.message}</span>
        </div>
      )}

      {loading ? (
        <Loading message="Loading ticket queue..." />
      ) : (
        <TicketTable
          tickets={unassignedTickets}
          agents={agents}
          showOverdueFilter
          pageSize={8}
          emptyTitle="Queue is empty"
          emptyDescription="Every ticket is currently assigned to an agent."
          renderActions={(ticket) => (
            <>
              <button
                type="button"
                className="btn btn-primary btn-xs"
                disabled={claimingId === ticket.id}
                onClick={() => handleClaim(ticket.id)}
              >
                <Hand size={13} />
                {claimingId === ticket.id ? 'Claiming...' : 'Claim Ticket'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => navigate(`/agent/tickets/${ticket.id}`)}
              >
                Inspect
              </button>
            </>
          )}
        />
      )}
    </DashboardLayout>
  );
}

export default TicketQueue;
