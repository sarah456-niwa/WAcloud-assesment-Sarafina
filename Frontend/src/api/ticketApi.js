import api, { USE_MOCK_API } from './axios';
import {
  INITIAL_TICKETS,
  SLA_HOURS_BY_PRIORITY,
  STORAGE_KEYS,
} from '../data/mockData';

const delay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

const readStoredTickets = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TICKETS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(INITIAL_TICKETS));
      return INITIAL_TICKETS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_TICKETS;
  } catch {
    return INITIAL_TICKETS;
  }
};

const saveTickets = (tickets) => {
  localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(tickets));
  return tickets;
};

const getNextTicketId = (tickets) => {
  const maxNum = tickets.reduce((max, item) => {
    const match = String(item.id).match(/WC-(\d+)/);
    const num = match ? Number(match[1]) : 1000;
    return num > max ? num : max;
  }, 1000);
  return `WC-${maxNum + 1}`;
};

export const fetchTickets = async (params = {}) => {
  if (USE_MOCK_API) {
    await delay(100);
    return readStoredTickets();
  }
  const { data } = await api.get('/tickets', {
    params: { page: 1, pageSize: 100, ...params },
  });
  return Array.isArray(data) ? data : data?.items || [];
};

export const fetchTicketById = async (ticketId) => {
  if (USE_MOCK_API) {
    await delay(80);
    const tickets = readStoredTickets();
    return tickets.find((t) => t.id === ticketId) || null;
  }
  const { data } = await api.get(`/tickets/${ticketId}`);
  return data;
};

export const createTicketRequest = async (payload, currentUser) => {
  if (USE_MOCK_API) {
    await delay(180);
    const tickets = readStoredTickets();
    const now = new Date();
    const slaHours = SLA_HOURS_BY_PRIORITY[payload.priority] || 24;
    const dueAt = new Date(now.getTime() + slaHours * 3600 * 1000).toISOString();
    const newTicket = {
      id: getNextTicketId(tickets),
      customerId: currentUser.id,
      customerName: currentUser.name,
      customerRef: payload.customerRef.trim(),
      phoneNumber: payload.phoneNumber.trim(),
      category: payload.category,
      priority: payload.priority,
      subject: payload.subject.trim(),
      description: payload.description.trim(),
      status: 'Open',
      assignedAgentId: null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      dueAt,
      interactions: [],
      statusHistory: [
        {
          id: `sh-${Date.now()}`,
          fromStatus: null,
          toStatus: 'Open',
          changedByName: currentUser.name,
          changedByRole: currentUser.role,
          comment: 'Ticket created via customer portal',
          changedAt: now.toISOString(),
        },
      ],
    };
    const updated = [newTicket, ...tickets];
    saveTickets(updated);
    return newTicket;
  }
  const { data } = await api.post('/tickets', payload);
  return data;
};

export const claimTicketRequest = async (ticketId, agentUser) => {
  if (USE_MOCK_API) {
    await delay(140);
    const tickets = readStoredTickets();
    const now = new Date().toISOString();
    let updatedTicket = null;
    const nextTickets = tickets.map((t) => {
      if (t.id !== ticketId) return t;
      const shouldMoveToProgress = t.status === 'Open';
      updatedTicket = {
        ...t,
        assignedAgentId: agentUser.id,
        status: shouldMoveToProgress ? 'In Progress' : t.status,
        updatedAt: now,
        statusHistory: shouldMoveToProgress
          ? [
              ...t.statusHistory,
              {
                id: `sh-${Date.now()}`,
                fromStatus: t.status,
                toStatus: 'In Progress',
                changedByName: agentUser.name,
                changedByRole: agentUser.role,
                comment: `Ticket claimed by ${agentUser.name}`,
                changedAt: now,
              },
            ]
          : t.statusHistory,
      };
      return updatedTicket;
    });
    saveTickets(nextTickets);
    return updatedTicket;
  }
  const { data } = await api.post(`/tickets/${ticketId}/claim`);
  return data;
};

export const updateTicketStatusRequest = async (
  ticketId,
  newStatus,
  comment,
  actorUser
) => {
  if (USE_MOCK_API) {
    await delay(140);
    const tickets = readStoredTickets();
    const now = new Date().toISOString();
    let updatedTicket = null;
    const nextTickets = tickets.map((t) => {
      if (t.id !== ticketId) return t;
      if (t.status === newStatus && !comment) {
        updatedTicket = t;
        return t;
      }
      if (t.status === 'Closed' && newStatus !== 'Closed') {
        throw new Error(
          'Closed tickets cannot change status directly. Use the Admin Reopen action.'
        );
      }
      updatedTicket = {
        ...t,
        status: newStatus,
        updatedAt: now,
        statusHistory: [
          ...t.statusHistory,
          {
            id: `sh-${Date.now()}`,
            fromStatus: t.status,
            toStatus: newStatus,
            changedByName: actorUser.name,
            changedByRole: actorUser.role,
            comment: comment?.trim() || `Status updated to ${newStatus}`,
            changedAt: now,
          },
        ],
      };
      return updatedTicket;
    });
    saveTickets(nextTickets);
    return updatedTicket;
  }
  const { data } = await api.patch(`/tickets/${ticketId}/status`, {
    status: newStatus,
    comment,
  });
  return data;
};

export const reopenTicketRequest = async (
  ticketId,
  { reason, targetStatus = 'Open' },
  actorUser
) => {
  if (USE_MOCK_API) {
    await delay(140);
    const tickets = readStoredTickets();
    const now = new Date().toISOString();
    let updatedTicket = null;
    const nextTickets = tickets.map((t) => {
      if (t.id !== ticketId) return t;
      updatedTicket = {
        ...t,
        status: targetStatus,
        updatedAt: now,
        statusHistory: [
          ...t.statusHistory,
          {
            id: `sh-${Date.now()}`,
            fromStatus: t.status,
            toStatus: targetStatus,
            changedByName: actorUser.name,
            changedByRole: actorUser.role,
            comment: `Reopened by Admin: ${reason.trim()}`,
            changedAt: now,
          },
        ],
      };
      return updatedTicket;
    });
    saveTickets(nextTickets);
    return updatedTicket;
  }
  const { data } = await api.post(`/tickets/${ticketId}/reopen`, {
    reason,
    targetStatus,
  });
  return data;
};

export const addTicketNoteRequest = async (
  ticketId,
  { message, isInternal = false, noteType = null, durationSeconds = null, outcome = null },
  actorUser
) => {
  if (USE_MOCK_API) {
    await delay(140);
    const tickets = readStoredTickets();
    const now = new Date().toISOString();
    let updatedTicket = null;
    const nextTickets = tickets.map((t) => {
      if (t.id !== ticketId) return t;
      const newNote = {
        id: `note-${Date.now()}`,
        authorId: actorUser.id,
        authorName: actorUser.name,
        authorRole: actorUser.role,
        noteType: noteType || (isInternal ? 'Internal Note' : 'Portal Update'),
        durationSeconds: durationSeconds ? Number(durationSeconds) : null,
        outcome: outcome?.trim() || null,
        message: message.trim(),
        isInternal: Boolean(isInternal),
        createdAt: now,
      };
      updatedTicket = {
        ...t,
        updatedAt: now,
        interactions: [...t.interactions, newNote],
      };
      return updatedTicket;
    });
    saveTickets(nextTickets);
    return updatedTicket;
  }
  const { data } = await api.post(`/tickets/${ticketId}/notes`, {
    message,
    isInternal,
    noteType,
    durationSeconds: durationSeconds ? Number(durationSeconds) : null,
    outcome: outcome?.trim() || null,
  });
  return data;
};
