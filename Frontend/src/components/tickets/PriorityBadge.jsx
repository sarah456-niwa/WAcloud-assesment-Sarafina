import React from 'react';

const PRIORITY_CLASS_MAP = {
  Low: 'badge-priority-low',
  Medium: 'badge-priority-medium',
  High: 'badge-priority-high',
  Critical: 'badge-priority-critical',
};

function PriorityBadge({ priority }) {
  const cls = PRIORITY_CLASS_MAP[priority] || 'badge-priority-low';
  return (
    <span className={`badge ${cls}`}>
      <span className="badge-dot" aria-hidden="true" />
      {priority}
    </span>
  );
}

export default PriorityBadge;
