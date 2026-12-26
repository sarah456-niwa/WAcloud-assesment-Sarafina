import api, { USE_MOCK_API } from './axios';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_TICKETS,
  INITIAL_USERS,
  STORAGE_KEYS,
  isTicketOverdue,
} from '../data/mockData';

const delay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

const readStoredAuditLogs = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
    if (!raw) {
      localStorage.setItem(
        STORAGE_KEYS.AUDIT_LOGS,
        JSON.stringify(INITIAL_AUDIT_LOGS)
      );
      return INITIAL_AUDIT_LOGS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_AUDIT_LOGS;
  } catch {
    return INITIAL_AUDIT_LOGS;
  }
};

const saveAuditLogs = (logs) => {
  localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(logs));
  return logs;
};

const readStoredTickets = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TICKETS);
    return raw ? JSON.parse(raw) : INITIAL_TICKETS;
  } catch {
    return INITIAL_TICKETS;
  }
};

export const fetchAgents = async () => {
  if (USE_MOCK_API) {
    await delay(60);
    return INITIAL_USERS.filter((u) => u.role === 'agent');
  }
  const { data } = await api.get('/admin/agents');
  return data;
};

export const fetchAuditLogs = async (params = {}) => {
  if (USE_MOCK_API) {
    await delay(100);
    return readStoredAuditLogs();
  }
  const { data } = await api.get('/admin/audit-logs', {
    params: { page: 1, pageSize: 100, ...params },
  });
  return Array.isArray(data) ? data : data?.items || [];
};

export const appendAuditLogMock = async (entry) => {
  if (!USE_MOCK_API) return null;
  const logs = readStoredAuditLogs();
  const nextEntry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  const updated = [nextEntry, ...logs];
  saveAuditLogs(updated);
  return nextEntry;
};

export const assignTicketRequest = async (ticketId, agentId, actorUser) => {
  if (USE_MOCK_API) {
    await delay(140);
    const tickets = readStoredTickets();
    const agent = INITIAL_USERS.find((u) => u.id === agentId) || null;
    const now = new Date().toISOString();
    let updatedTicket = null;
    const nextTickets = tickets.map((t) => {
      if (t.id !== ticketId) return t;
      updatedTicket = {
        ...t,
        assignedAgentId: agentId || null,
        updatedAt: now,
        statusHistory: [
          ...t.statusHistory,
          {
            id: `sh-${Date.now()}`,
            fromStatus: t.status,
            toStatus: t.status,
            changedByName: actorUser.name,
            changedByRole: actorUser.role,
            comment: agent
              ? `Assigned ticket to ${agent.name}`
              : 'Unassigned ticket back to queue',
            changedAt: now,
          },
        ],
      };
      return updatedTicket;
    });
    localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(nextTickets));
    return updatedTicket;
  }
  const { data } = await api.patch(`/admin/tickets/${ticketId}/assign`, {
    agentId,
  });
  return data;
};

export const fetchSlaSummary = async () => {
  if (USE_MOCK_API) {
    await delay(80);
    const tickets = readStoredTickets();
    const total = tickets.length;
    const overdue = tickets.filter(isTicketOverdue).length;
    const onTrack = total - overdue;
    return {
      total,
      overdue,
      onTrack,
      complianceRate: total ? Math.round((onTrack / total) * 100) : 100,
    };
  }
  const { data } = await api.get('/admin/sla');
  return data;
};
