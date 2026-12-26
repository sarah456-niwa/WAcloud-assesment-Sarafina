import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  addTicketNoteRequest,
  claimTicketRequest,
  createTicketRequest,
  fetchTickets,
  reopenTicketRequest,
  updateTicketStatusRequest,
} from '../api/ticketApi';
import { USE_MOCK_API } from '../api/axios';
import {
  appendAuditLogMock,
  assignTicketRequest,
  fetchAgents,
  fetchAuditLogs,
} from '../api/adminApi';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_TICKETS,
  STORAGE_KEYS,
} from '../data/mockData';
import { useAuth } from './AuthContext';

const TicketContext = createContext(null);

export function TicketProvider({ children }) {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (!USE_MOCK_API && !user) {
        setTickets([]);
        setAuditLogs([]);
        setAgents([]);
        return;
      }
      const isAdmin = user?.role === 'admin';
      const [ticketList, logList, agentList] = await Promise.all([
        fetchTickets(),
        USE_MOCK_API || isAdmin ? fetchAuditLogs() : Promise.resolve([]),
        USE_MOCK_API || isAdmin ? fetchAgents() : Promise.resolve([]),
      ]);
      setTickets(ticketList);
      setAuditLogs(logList);
      setAgents(agentList);
    } catch (err) {
      setError(err.message || 'Failed to load support data.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshData();
  }, [refreshData, user?.id]);

  const recordAudit = useCallback(
    async (action, ticketId, details) => {
      if (!user) return;
      const entry = await appendAuditLogMock({
        actorName: user.name,
        actorEmail: user.email,
        actorRole: user.role,
        action,
        ticketId,
        details,
      });
      if (entry) {
        setAuditLogs((prev) => [entry, ...prev]);
      }
    },
    [user]
  );

  const getAgentById = useCallback(
    (agentId) => agents.find((a) => a.id === agentId) || null,
    [agents]
  );

  const getTicketById = useCallback(
    (ticketId) => tickets.find((t) => t.id === ticketId) || null,
    [tickets]
  );

  const createTicket = useCallback(
    async (payload) => {
      if (!user) throw new Error('You must be signed in to create a ticket.');
      const created = await createTicketRequest(payload, user);
      setTickets((prev) => [created, ...prev]);
      await recordAudit(
        'TICKET_CREATED',
        created.id,
        `Created ${created.priority} ${created.category} ticket: ${created.subject}`
      );
      return created;
    },
    [user, recordAudit]
  );

  const claimTicket = useCallback(
    async (ticketId) => {
      if (!user) throw new Error('You must be signed in to claim a ticket.');
      const updated = await claimTicketRequest(ticketId, user);
      if (updated) {
        setTickets((prev) =>
          prev.map((item) => (item.id === ticketId ? updated : item))
        );
        await recordAudit(
          'TICKET_CLAIMED',
          ticketId,
          `Claimed unassigned ticket ${ticketId} from support queue`
        );
      }
      return updated;
    },
    [user, recordAudit]
  );

  const assignTicket = useCallback(
    async (ticketId, agentId) => {
      if (!user) throw new Error('You must be signed in to assign tickets.');
      const updated = await assignTicketRequest(ticketId, agentId, user);
      if (updated) {
        setTickets((prev) =>
          prev.map((item) => (item.id === ticketId ? updated : item))
        );
        const targetAgent = agents.find((a) => a.id === agentId);
        await recordAudit(
          'TICKET_ASSIGNED',
          ticketId,
          targetAgent
            ? `Assigned ticket ${ticketId} to ${targetAgent.name}`
            : `Unassigned ticket ${ticketId} back to queue`
        );
      }
      return updated;
    },
    [user, agents, recordAudit]
  );

  const updateTicketStatus = useCallback(
    async (ticketId, newStatus, comment = '') => {
      if (!user) throw new Error('You must be signed in to update status.');
      const previous = tickets.find((t) => t.id === ticketId);
      const updated = await updateTicketStatusRequest(
        ticketId,
        newStatus,
        comment,
        user
      );
      if (updated) {
        setTickets((prev) =>
          prev.map((item) => (item.id === ticketId ? updated : item))
        );
        await recordAudit(
          newStatus === 'Escalated' ? 'TICKET_ESCALATED' : 'STATUS_UPDATED',
          ticketId,
          `Updated status from ${previous?.status || 'Unknown'} to ${newStatus}${
            comment?.trim() ? ` — ${comment.trim()}` : ''
          }`
        );
      }
      return updated;
    },
    [user, tickets, recordAudit]
  );

  const reopenTicket = useCallback(
    async (ticketId, reason, targetStatus = 'Open') => {
      if (!user) throw new Error('You must be signed in to reopen tickets.');
      const updated = await reopenTicketRequest(
        ticketId,
        { reason, targetStatus },
        user
      );
      if (updated) {
        setTickets((prev) =>
          prev.map((item) => (item.id === ticketId ? updated : item))
        );
        await recordAudit(
          'TicketReopened',
          ticketId,
          `Reopened ticket ${ticketId} to ${targetStatus}: ${reason.trim()}`
        );
      }
      return updated;
    },
    [user, recordAudit]
  );

  const addInteractionNote = useCallback(
    async (ticketId, notePayload) => {
      if (!user) throw new Error('You must be signed in to add a note.');
      const updated = await addTicketNoteRequest(ticketId, notePayload, user);
      if (updated) {
        setTickets((prev) =>
          prev.map((item) => (item.id === ticketId ? updated : item))
        );
        await recordAudit(
          'NOTE_ADDED',
          ticketId,
          `Added ${notePayload.isInternal ? 'internal' : 'customer-visible'} ${
            notePayload.noteType || 'interaction'
          } note`
        );
      }
      return updated;
    },
    [user, recordAudit]
  );

  const resetDemoData = useCallback(() => {
    localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(INITIAL_TICKETS));
    localStorage.setItem(
      STORAGE_KEYS.AUDIT_LOGS,
      JSON.stringify(INITIAL_AUDIT_LOGS)
    );
    setTickets(INITIAL_TICKETS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
  }, []);

  const value = useMemo(
    () => ({
      tickets,
      auditLogs,
      agents,
      loading,
      error,
      refreshData,
      resetDemoData,
      getAgentById,
      getTicketById,
      createTicket,
      claimTicket,
      assignTicket,
      updateTicketStatus,
      reopenTicket,
      addInteractionNote,
    }),
    [
      tickets,
      auditLogs,
      agents,
      loading,
      error,
      refreshData,
      resetDemoData,
      getAgentById,
      getTicketById,
      createTicket,
      claimTicket,
      assignTicket,
      updateTicketStatus,
      reopenTicket,
      addInteractionNote,
    ]
  );

  return (
    <TicketContext.Provider value={value}>{children}</TicketContext.Provider>
  );
}

export function useTickets() {
  const ctx = useContext(TicketContext);
  if (!ctx) {
    throw new Error('useTickets must be used within a TicketProvider');
  }
  return ctx;
}
