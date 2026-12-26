import React from 'react';
import { Menu, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { USE_MOCK_API } from '../../api/axios';

function Navbar({ title, subtitle, onMenuToggle }) {
  const { user } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="navbar-menu-btn"
          onClick={onMenuToggle}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="navbar-title-group">
          <h1 className="navbar-title">{title}</h1>
          {subtitle && <p className="navbar-subtitle">{subtitle}</p>}
        </div>
      </div>

      <div className="navbar-right">
        {USE_MOCK_API && (
          <span className="navbar-env-pill" title="Using localStorage mock data">
            <ShieldCheck size={14} />
            Demo Workspace
          </span>
        )}
        {user && (
          <div className="navbar-user-chip">
            <div className="user-avatar user-avatar-sm">
              {user.avatarInitials || user.name?.slice(0, 2).toUpperCase()}
            </div>
            <div className="navbar-user-info">
              <span className="navbar-user-name">{user.name}</span>
              <span className="navbar-user-email">{user.email}</span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export default Navbar;
