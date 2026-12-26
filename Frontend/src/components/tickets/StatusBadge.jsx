import React from 'react';

const STATUS_CLASS_MAP = {
  Open: 'badge-open',
  'In Progress': 'badge-in-progress',
  Escalated: 'badge-escalated',
  Resolved: 'badge-resolved',
  Closed: 'badge-closed',
};

function StatusBadge({ status }) {
  const cls = STATUS_CLASS_MAP[status] || 'badge-closed';
  return (
    <span className={`badge ${cls}`}>
      <span className="badge-dot" aria-hidden="true" />
      {status}
    </span>
  );
}

export default StatusBadge;
