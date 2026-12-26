export const TICKET_STATUSES = [
  'Open',
  'In Progress',
  'Escalated',
  'Resolved',
  'Closed',
];

export const TICKET_CATEGORIES = ['Billing', 'Technical', 'General Inquiry'];

export const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const SLA_HOURS_BY_PRIORITY = {
  Critical: 1,
  High: 4,
  Medium: 24,
  Low: 48,
};

export const NOTE_TYPES = [
  'Inbound Call',
  'Outbound Callback',
  'Email',
  'Portal Update',
  'Internal Note',
];

export const DEMO_PASSWORD = 'Demo' + '123!';

export const STORAGE_KEYS = {
  AUTH_USER: 'wacloud_auth_user',
  AUTH_TOKEN: 'wacloud_auth_token',
  TICKETS: 'wacloud_tickets_v1',
  AUDIT_LOGS: 'wacloud_audit_logs_v1',
};

const hoursAgo = (hours) => new Date(Date.now() - hours * 3600 * 1000).toISOString();
const hoursFromNow = (hours) => new Date(Date.now() + hours * 3600 * 1000).toISOString();

export const INITIAL_USERS = [
  {
    id: 'usr-admin-1',
    name: 'Elena Vance',
    email: 'admin@wacloud.test',
    role: 'admin',
    title: 'Operations Manager',
    department: 'Call Center Operations',
    phone: '+1 (555) 201-4400',
    customerRef: null,
    avatarInitials: 'EV',
  },
  {
    id: 'usr-agent-1',
    name: 'Marcus Reed',
    email: 'agent1@wacloud.test',
    role: 'agent',
    title: 'Senior Support Specialist',
    department: 'Technical & Escalations',
    phone: '+1 (555) 201-4411',
    customerRef: null,
    avatarInitials: 'MR',
  },
  {
    id: 'usr-agent-2',
    name: 'Priya Nair',
    email: 'agent2@wacloud.test',
    role: 'agent',
    title: 'Customer Support Agent',
    department: 'Billing & General Support',
    phone: '+1 (555) 201-4422',
    customerRef: null,
    avatarInitials: 'PN',
  },
  {
    id: 'usr-cust-1',
    name: 'Daniel Brooks',
    email: 'customer1@wacloud.test',
    role: 'customer',
    title: 'Account Holder',
    department: 'Northstar Logistics',
    phone: '+1 (555) 390-1824',
    customerRef: 'CUS-40821',
    avatarInitials: 'DB',
  },
  {
    id: 'usr-cust-2',
    name: 'Sofia Mendoza',
    email: 'customer2@wacloud.test',
    role: 'customer',
    title: 'Account Holder',
    department: 'Harborview Retail',
    phone: '+1 (555) 482-7310',
    customerRef: 'CUS-51904',
    avatarInitials: 'SM',
  },
];

export const INITIAL_TICKETS = [
  {
    id: 'WC-1001',
    customerId: 'usr-cust-1',
    customerName: 'Daniel Brooks',
    customerRef: 'CUS-40821',
    phoneNumber: '+1 (555) 390-1824',
    category: 'Technical',
    priority: 'Critical',
    subject: 'SIP trunk outage affecting inbound sales queue',
    description:
      'All inbound calls to our main toll-free SIP trunk started returning 503 Service Unavailable around 08:15 AM. Roughly 40 customer calls per hour are dropping before reaching our IVR.',
    status: 'Escalated',
    assignedAgentId: 'usr-agent-1',
    createdAt: hoursAgo(9),
    updatedAt: hoursAgo(2),
    dueAt: hoursAgo(5),
    interactions: [
      {
        id: 'note-1001-1',
        authorId: 'usr-agent-1',
        authorName: 'Marcus Reed',
        authorRole: 'agent',
        message:
          'Spoke with Daniel on backup mobile line. Confirmed 503 errors from primary regional gateway US-East-2. Escalated packet trace to carrier engineering.',
        isInternal: false,
        createdAt: hoursAgo(7),
      },
      {
        id: 'note-1001-2',
        authorId: 'usr-agent-1',
        authorName: 'Marcus Reed',
        authorRole: 'agent',
        message:
          'Carrier confirmed maintenance rollback in progress. Keeping ticket Escalated until 15-minute clean traffic window is observed.',
        isInternal: true,
        createdAt: hoursAgo(2),
      },
    ],
    statusHistory: [
      {
        id: 'sh-1001-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Daniel Brooks',
        changedByRole: 'customer',
        comment: 'Ticket submitted via customer portal',
        changedAt: hoursAgo(9),
      },
      {
        id: 'sh-1001-2',
        fromStatus: 'Open',
        toStatus: 'In Progress',
        changedByName: 'Marcus Reed',
        changedByRole: 'agent',
        comment: 'Ticket claimed for immediate triage',
        changedAt: hoursAgo(8.5),
      },
      {
        id: 'sh-1001-3',
        fromStatus: 'In Progress',
        toStatus: 'Escalated',
        changedByName: 'Marcus Reed',
        changedByRole: 'agent',
        comment: 'Escalated to carrier network engineering team',
        changedAt: hoursAgo(6),
      },
    ],
  },
  {
    id: 'WC-1002',
    customerId: 'usr-cust-2',
    customerName: 'Sofia Mendoza',
    customerRef: 'CUS-51904',
    phoneNumber: '+1 (555) 482-7310',
    category: 'Billing',
    priority: 'High',
    subject: 'Duplicate invoice charge for November seat renewal',
    description:
      'Our corporate card was billed twice for invoice #INV-2026-1184 ($1,420.00 each). Please verify the duplicate settlement and confirm refund timing.',
    status: 'In Progress',
    assignedAgentId: 'usr-agent-2',
    createdAt: hoursAgo(18),
    updatedAt: hoursAgo(4),
    dueAt: hoursAgo(6),
    interactions: [
      {
        id: 'note-1002-1',
        authorId: 'usr-agent-2',
        authorName: 'Priya Nair',
        authorRole: 'agent',
        message:
          'Reviewed payment gateway settlement ledger. Both charges share the same authorization reference and one is pending reversal review with finance.',
        isInternal: false,
        createdAt: hoursAgo(10),
      },
    ],
    statusHistory: [
      {
        id: 'sh-1002-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Sofia Mendoza',
        changedByRole: 'customer',
        comment: 'Billing discrepancy reported',
        changedAt: hoursAgo(18),
      },
      {
        id: 'sh-1002-2',
        fromStatus: 'Open',
        toStatus: 'In Progress',
        changedByName: 'Priya Nair',
        changedByRole: 'agent',
        comment: 'Assigned and sent to finance reconciliation',
        changedAt: hoursAgo(14),
      },
    ],
  },
  {
    id: 'WC-1003',
    customerId: 'usr-cust-1',
    customerName: 'Daniel Brooks',
    customerRef: 'CUS-40821',
    phoneNumber: '+1 (555) 390-1824',
    category: 'Technical',
    priority: 'High',
    subject: 'Call recording playback stalls at 45 seconds in Chrome',
    description:
      'Quality assurance reviewers cannot listen past 45 seconds on recordings downloaded from the supervisor console. Tested on Chrome 131 on Windows and macOS.',
    status: 'Open',
    assignedAgentId: null,
    createdAt: hoursAgo(15),
    updatedAt: hoursAgo(15),
    dueAt: hoursAgo(3),
    interactions: [],
    statusHistory: [
      {
        id: 'sh-1003-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Daniel Brooks',
        changedByRole: 'customer',
        comment: 'Ticket created in unassigned queue',
        changedAt: hoursAgo(15),
      },
    ],
  },
  {
    id: 'WC-1004',
    customerId: 'usr-cust-2',
    customerName: 'Sofia Mendoza',
    customerRef: 'CUS-51904',
    phoneNumber: '+1 (555) 482-7310',
    category: 'General Inquiry',
    priority: 'Medium',
    subject: 'Request to add 6 seasonal agent extensions for Q1',
    description:
      'We are onboarding 6 temporary support reps next week and would like pricing and lead time to provision temporary extensions with voicemail-to-email enabled.',
    status: 'Open',
    assignedAgentId: null,
    createdAt: hoursAgo(5),
    updatedAt: hoursAgo(5),
    dueAt: hoursFromNow(19),
    interactions: [],
    statusHistory: [
      {
        id: 'sh-1004-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Sofia Mendoza',
        changedByRole: 'customer',
        comment: 'Submitted extension provisioning inquiry',
        changedAt: hoursAgo(5),
      },
    ],
  },
  {
    id: 'WC-1005',
    customerId: 'usr-cust-1',
    customerName: 'Daniel Brooks',
    customerRef: 'CUS-40821',
    phoneNumber: '+1 (555) 390-1824',
    category: 'Billing',
    priority: 'Medium',
    subject: 'Update VAT tax ID on monthly PDF invoices',
    description:
      'Our parent company updated its registered VAT identification number. Please update our billing profile so next month’s PDF statement reflects the new tax ID.',
    status: 'Resolved',
    assignedAgentId: 'usr-agent-2',
    createdAt: hoursAgo(50),
    updatedAt: hoursAgo(12),
    dueAt: hoursAgo(26),
    interactions: [
      {
        id: 'note-1005-1',
        authorId: 'usr-agent-2',
        authorName: 'Priya Nair',
        authorRole: 'agent',
        message:
          'Verified updated tax certificate and updated billing profile. Sent a regenerated sample invoice for confirmation.',
        isInternal: false,
        createdAt: hoursAgo(12),
      },
    ],
    statusHistory: [
      {
        id: 'sh-1005-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Daniel Brooks',
        changedByRole: 'customer',
        comment: 'Tax profile update requested',
        changedAt: hoursAgo(50),
      },
      {
        id: 'sh-1005-2',
        fromStatus: 'Open',
        toStatus: 'In Progress',
        changedByName: 'Priya Nair',
        changedByRole: 'agent',
        comment: 'Verifying certificate details',
        changedAt: hoursAgo(38),
      },
      {
        id: 'sh-1005-3',
        fromStatus: 'In Progress',
        toStatus: 'Resolved',
        changedByName: 'Priya Nair',
        changedByRole: 'agent',
        comment: 'VAT ID updated and verified on preview invoice',
        changedAt: hoursAgo(12),
      },
    ],
  },
  {
    id: 'WC-1006',
    customerId: 'usr-cust-2',
    customerName: 'Sofia Mendoza',
    customerRef: 'CUS-51904',
    phoneNumber: '+1 (555) 482-7310',
    category: 'Technical',
    priority: 'Medium',
    subject: 'CRM webhook delayed by 10+ minutes on call wrap-up',
    description:
      'Post-call disposition webhooks are arriving roughly 12 minutes late to our Salesforce endpoint, delaying automated follow-up emails to VIP shoppers.',
    status: 'In Progress',
    assignedAgentId: 'usr-agent-1',
    createdAt: hoursAgo(11),
    updatedAt: hoursAgo(3),
    dueAt: hoursFromNow(13),
    interactions: [
      {
        id: 'note-1006-1',
        authorId: 'usr-agent-1',
        authorName: 'Marcus Reed',
        authorRole: 'agent',
        message:
          'Inspected webhook retry queue. Seeing intermittent HTTP 429 rate-limit responses from Salesforce bulk API.',
        isInternal: true,
        createdAt: hoursAgo(3),
      },
    ],
    statusHistory: [
      {
        id: 'sh-1006-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Sofia Mendoza',
        changedByRole: 'customer',
        comment: 'Webhook latency ticket logged',
        changedAt: hoursAgo(11),
      },
      {
        id: 'sh-1006-2',
        fromStatus: 'Open',
        toStatus: 'In Progress',
        changedByName: 'Marcus Reed',
        changedByRole: 'agent',
        comment: 'Reviewing webhook delivery logs',
        changedAt: hoursAgo(8),
      },
    ],
  },
  {
    id: 'WC-1007',
    customerId: 'usr-cust-1',
    customerName: 'Daniel Brooks',
    customerRef: 'CUS-40821',
    phoneNumber: '+1 (555) 390-1824',
    category: 'General Inquiry',
    priority: 'Low',
    subject: 'Request copy of annual SOC 2 Type II compliance report',
    description:
      'Our internal security team is completing annual vendor onboarding and needs the latest SOC 2 Type II attestation package.',
    status: 'Closed',
    assignedAgentId: 'usr-agent-2',
    createdAt: hoursAgo(120),
    updatedAt: hoursAgo(72),
    dueAt: hoursAgo(72),
    interactions: [
      {
        id: 'note-1007-1',
        authorId: 'usr-agent-2',
        authorName: 'Priya Nair',
        authorRole: 'agent',
        message:
          'Shared NDA-gated compliance link with Daniel’s security officer. Confirmed successful download on follow-up call.',
        isInternal: false,
        createdAt: hoursAgo(75),
      },
    ],
    statusHistory: [
      {
        id: 'sh-1007-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Daniel Brooks',
        changedByRole: 'customer',
        comment: 'Compliance documentation requested',
        changedAt: hoursAgo(120),
      },
      {
        id: 'sh-1007-2',
        fromStatus: 'Open',
        toStatus: 'Resolved',
        changedByName: 'Priya Nair',
        changedByRole: 'agent',
        comment: 'Sent SOC 2 report securely',
        changedAt: hoursAgo(75),
      },
      {
        id: 'sh-1007-3',
        fromStatus: 'Resolved',
        toStatus: 'Closed',
        changedByName: 'Elena Vance',
        changedByRole: 'admin',
        comment: 'Closed after customer confirmation',
        changedAt: hoursAgo(72),
      },
    ],
  },
  {
    id: 'WC-1008',
    customerId: 'usr-cust-2',
    customerName: 'Sofia Mendoza',
    customerRef: 'CUS-51904',
    phoneNumber: '+1 (555) 482-7310',
    category: 'Technical',
    priority: 'Critical',
    subject: 'IVR holiday greeting failing to route after business hours',
    description:
      'Calls placed after 6:00 PM EST play the holiday prompt and disconnect instead of routing to the after-hours emergency voicemail box.',
    status: 'Open',
    assignedAgentId: null,
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(2),
    dueAt: hoursFromNow(2),
    interactions: [],
    statusHistory: [
      {
        id: 'sh-1008-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Sofia Mendoza',
        changedByRole: 'customer',
        comment: 'Critical routing issue opened',
        changedAt: hoursAgo(2),
      },
    ],
  },
  {
    id: 'WC-1009',
    customerId: 'usr-cust-1',
    customerName: 'Daniel Brooks',
    customerRef: 'CUS-40821',
    phoneNumber: '+1 (555) 390-1824',
    category: 'Billing',
    priority: 'Low',
    subject: 'Clarification on international toll-free minute rates',
    description:
      'Could you send the updated rate card for inbound calls originating from the UK and Germany for our upcoming regional pilot?',
    status: 'Resolved',
    assignedAgentId: 'usr-agent-2',
    createdAt: hoursAgo(62),
    updatedAt: hoursAgo(20),
    dueAt: hoursAgo(14),
    interactions: [
      {
        id: 'note-1009-1',
        authorId: 'usr-agent-2',
        authorName: 'Priya Nair',
        authorRole: 'agent',
        message: 'Attached current EMEA toll-free tier breakdown and answered follow-up pricing questions.',
        isInternal: false,
        createdAt: hoursAgo(20),
      },
    ],
    statusHistory: [
      {
        id: 'sh-1009-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Daniel Brooks',
        changedByRole: 'customer',
        comment: 'Rate card request opened',
        changedAt: hoursAgo(62),
      },
      {
        id: 'sh-1009-2',
        fromStatus: 'Open',
        toStatus: 'Resolved',
        changedByName: 'Priya Nair',
        changedByRole: 'agent',
        comment: 'Rate card shared via email',
        changedAt: hoursAgo(20),
      },
    ],
  },
  {
    id: 'WC-1010',
    customerId: 'usr-cust-2',
    customerName: 'Sofia Mendoza',
    customerRef: 'CUS-51904',
    phoneNumber: '+1 (555) 482-7310',
    category: 'General Inquiry',
    priority: 'Medium',
    subject: 'Dashboard SLA report export missing timezone column',
    description:
      'When exporting weekly CSV summaries from our reporting tab, timestamps do not indicate whether they are UTC or local store time.',
    status: 'In Progress',
    assignedAgentId: 'usr-agent-1',
    createdAt: hoursAgo(30),
    updatedAt: hoursAgo(8),
    dueAt: hoursAgo(6),
    interactions: [
      {
        id: 'note-1010-1',
        authorId: 'usr-agent-1',
        authorName: 'Marcus Reed',
        authorRole: 'agent',
        message:
          'Confirmed CSV timestamps are currently serialized in UTC ISO-8601 format. Checking with product team on adding an explicit timezone header.',
        isInternal: false,
        createdAt: hoursAgo(8),
      },
    ],
    statusHistory: [
      {
        id: 'sh-1010-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Sofia Mendoza',
        changedByRole: 'customer',
        comment: 'Reporting enhancement question submitted',
        changedAt: hoursAgo(30),
      },
      {
        id: 'sh-1010-2',
        fromStatus: 'Open',
        toStatus: 'In Progress',
        changedByName: 'Marcus Reed',
        changedByRole: 'agent',
        comment: 'Investigating CSV export schema',
        changedAt: hoursAgo(16),
      },
    ],
  },
  {
    id: 'WC-1011',
    customerId: 'usr-cust-1',
    customerName: 'Daniel Brooks',
    customerRef: 'CUS-40821',
    phoneNumber: '+1 (555) 390-1824',
    category: 'Technical',
    priority: 'Low',
    subject: 'Softphone desktop headset mute button out of sync',
    description:
      'Pressing the hardware mute button on Jabra Evolve2 headsets mutes audio properly, but the on-screen indicator remains unmuted for 5 seconds.',
    status: 'Open',
    assignedAgentId: null,
    createdAt: hoursAgo(8),
    updatedAt: hoursAgo(8),
    dueAt: hoursFromNow(40),
    interactions: [],
    statusHistory: [
      {
        id: 'sh-1011-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Daniel Brooks',
        changedByRole: 'customer',
        comment: 'Hardware integration issue logged',
        changedAt: hoursAgo(8),
      },
    ],
  },
  {
    id: 'WC-1012',
    customerId: 'usr-cust-2',
    customerName: 'Sofia Mendoza',
    customerRef: 'CUS-51904',
    phoneNumber: '+1 (555) 482-7310',
    category: 'Billing',
    priority: 'High',
    subject: 'Purchase order number missing from auto-renewal receipt',
    description:
      'Our AP department requires PO-88310 printed on the renewal receipt before reimbursing our regional cost center.',
    status: 'Closed',
    assignedAgentId: 'usr-agent-2',
    createdAt: hoursAgo(96),
    updatedAt: hoursAgo(44),
    dueAt: hoursAgo(84),
    interactions: [
      {
        id: 'note-1012-1',
        authorId: 'usr-agent-2',
        authorName: 'Priya Nair',
        authorRole: 'agent',
        message: 'Reissued receipt with PO-88310 included in the billing reference line.',
        isInternal: false,
        createdAt: hoursAgo(50),
      },
    ],
    statusHistory: [
      {
        id: 'sh-1012-1',
        fromStatus: null,
        toStatus: 'Open',
        changedByName: 'Sofia Mendoza',
        changedByRole: 'customer',
        comment: 'Requested PO reference update',
        changedAt: hoursAgo(96),
      },
      {
        id: 'sh-1012-2',
        fromStatus: 'Open',
        toStatus: 'Resolved',
        changedByName: 'Priya Nair',
        changedByRole: 'agent',
        comment: 'Reissued receipt with PO number',
        changedAt: hoursAgo(50),
      },
      {
        id: 'sh-1012-3',
        fromStatus: 'Resolved',
        toStatus: 'Closed',
        changedByName: 'Elena Vance',
        changedByRole: 'admin',
        comment: 'Verified complete by accounts payable',
        changedAt: hoursAgo(44),
      },
    ],
  },
];

export const INITIAL_AUDIT_LOGS = [
  {
    id: 'aud-1008',
    timestamp: hoursAgo(2),
    actorName: 'Sofia Mendoza',
    actorEmail: 'customer2@wacloud.test',
    actorRole: 'customer',
    action: 'TICKET_CREATED',
    ticketId: 'WC-1008',
    details: 'Created Critical Technical ticket: IVR holiday greeting failing to route after business hours',
  },
  {
    id: 'aud-1007',
    timestamp: hoursAgo(2),
    actorName: 'Marcus Reed',
    actorEmail: 'agent1@wacloud.test',
    actorRole: 'agent',
    action: 'NOTE_ADDED',
    ticketId: 'WC-1001',
    details: 'Added internal note regarding carrier maintenance rollback window',
  },
  {
    id: 'aud-1006',
    timestamp: hoursAgo(6),
    actorName: 'Marcus Reed',
    actorEmail: 'agent1@wacloud.test',
    actorRole: 'agent',
    action: 'STATUS_UPDATED',
    ticketId: 'WC-1001',
    details: 'Updated status from In Progress to Escalated',
  },
  {
    id: 'aud-1005',
    timestamp: hoursAgo(8),
    actorName: 'Daniel Brooks',
    actorEmail: 'customer1@wacloud.test',
    actorRole: 'customer',
    action: 'TICKET_CREATED',
    ticketId: 'WC-1011',
    details: 'Created Low Technical ticket: Softphone desktop headset mute button out of sync',
  },
  {
    id: 'aud-1004',
    timestamp: hoursAgo(12),
    actorName: 'Priya Nair',
    actorEmail: 'agent2@wacloud.test',
    actorRole: 'agent',
    action: 'STATUS_UPDATED',
    ticketId: 'WC-1005',
    details: 'Updated status from In Progress to Resolved after VAT ID update',
  },
  {
    id: 'aud-1003',
    timestamp: hoursAgo(14),
    actorName: 'Elena Vance',
    actorEmail: 'admin@wacloud.test',
    actorRole: 'admin',
    action: 'TICKET_ASSIGNED',
    ticketId: 'WC-1002',
    details: 'Assigned ticket WC-1002 to Priya Nair (Billing & General Support)',
  },
  {
    id: 'aud-1002',
    timestamp: hoursAgo(16),
    actorName: 'Marcus Reed',
    actorEmail: 'agent1@wacloud.test',
    actorRole: 'agent',
    action: 'TICKET_CLAIMED',
    ticketId: 'WC-1010',
    details: 'Claimed unassigned ticket WC-1010 from support queue',
  },
  {
    id: 'aud-1001',
    timestamp: hoursAgo(44),
    actorName: 'Elena Vance',
    actorEmail: 'admin@wacloud.test',
    actorRole: 'admin',
    action: 'STATUS_UPDATED',
    ticketId: 'WC-1012',
    details: 'Updated status from Resolved to Closed after AP verification',
  },
];

export const isTicketOverdue = (ticket) => {
  if (!ticket || ticket.status === 'Resolved' || ticket.status === 'Closed') {
    return false;
  }
  return new Date(ticket.dueAt).getTime() < Date.now();
};

export const formatDateTime = (isoString) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatShortDate = (isoString) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const getRelativeOverdueLabel = (dueAt) => {
  if (!dueAt) return '';
  const diffMs = Date.now() - new Date(dueAt).getTime();
  const absHours = Math.round(Math.abs(diffMs) / 3600000);
  if (diffMs > 0) {
    if (absHours < 1) return 'Overdue <1h';
    if (absHours >= 48) return `Overdue ${Math.floor(absHours / 24)}d`;
    return `Overdue ${absHours}h`;
  }
  if (absHours < 1) return 'Due <1h';
  if (absHours >= 48) return `Due in ${Math.floor(absHours / 24)}d`;
  return `Due in ${absHours}h`;
};

export const getHomePathForRole = (role) => {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'agent':
      return '/agent/dashboard';
    case 'customer':
      return '/customer/dashboard';
    default:
      return '/login';
  }
};
