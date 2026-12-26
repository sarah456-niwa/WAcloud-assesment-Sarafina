import React from 'react';

function StatsCard({ label, value, helper, icon: Icon, tone = 'blue', footerRight = null }) {
  return (
    <div className="stats-card">
      <div className="stats-card-top">
        <div>
          <p className="stats-card-label">{label}</p>
          <p className="stats-card-value">{value}</p>
        </div>
        {Icon && (
          <div className={`stats-card-icon stats-tone-${tone}`} aria-hidden="true">
            <Icon size={21} />
          </div>
        )}
      </div>
      {(helper || footerRight) && (
        <div className="stats-card-footer">
          <span>{helper}</span>
          {footerRight}
        </div>
      )}
    </div>
  );
}

export default StatsCard;
