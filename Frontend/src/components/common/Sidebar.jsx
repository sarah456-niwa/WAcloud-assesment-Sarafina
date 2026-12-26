import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ClipboardList,
  FilePlus2,
  Headphones,
  Inbox,
  LayoutDashboard,
  LogOut,
  ScrollText,
  Ticket,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketContext';
import { getHomePathForRole, isTicketOverdue } from '../../data/mockData';

function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const { tickets } = useTickets();
  const navigate = useNavigate();

  const unassignedCount = tickets.filter((t) => !t.assignedAgentId).length;
  const overdueCount = tickets.filter(isTicketOverdue).length;
  const myAssignedCount = user
    ? tickets.filter(
        (t) =>
          t.assignedAgentId === user.id &&
          t.status !== 'Resolved' &&
          t.status !== 'Closed'
      ).length
    : 0;
  const myCustomerOpenCount = user
    ? tickets.filter(
        (t) => t.customerId === user.id && t.status !== 'Closed'
      ).length
    : 0;

  const navConfig = {
    customer: [
      {
        label: 'Dashboard',
        to: '/customer/dashboard',
        icon: LayoutDashboard,
      },
      {
        label: 'Create Ticket',
        to: '/customer/create-ticket',
        icon: FilePlus2,
      },
      {
        label: 'My Tickets',
        to: '/customer/my-tickets',
        icon: Ticket,
        count: myCustomerOpenCount,
      },
    ],
    agent: [
      {
        label: 'Dashboard',
        to: '/agent/dashboard',
        icon: LayoutDashboard,
      },
      {
        label: 'Unassigned Queue',
        to: '/agent/queue',
        icon: Inbox,
        count: unassignedCount,
      },
      {
        label: 'Assigned Tickets',
        to: '/agent/assigned',
        icon: UserCheck,
        count: myAssignedCount,
      },
    ],
    admin: [
      {
        label: 'Dashboard',
        to: '/admin/dashboard',
        icon: LayoutDashboard,
      },
      {
        label: 'All Tickets',
        to: '/admin/tickets',
        icon: ClipboardList,
        count: tickets.length,
      },
      {
        label: 'Assign Tickets',
        to: '/admin/assign',
        icon: UserPlus,
        count: unassignedCount,
      },
      {
        label: 'Overdue Tickets',
        to: '/admin/overdue',
        icon: AlertTriangle,
        count: overdueCount,
        danger: overdueCount > 0,
      },
      {
        label: 'Audit Logs',
        to: '/admin/audit-logs',
        icon: ScrollText,
      },
    ],
  };

  const links = user ? navConfig[user.role] || [] : [];

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <NavLink
            to={getHomePathForRole(user?.role)}
            className="sidebar-brand-link"
            onClick={onClose}
          >
            <div className="brand-mark">
              <Headphones size={20} />
            </div>
            <div className="brand-text-wrap">
              <span className="brand-name">WACLOUD</span>
              <span className="brand-tagline">Support &amp; Audit Tracker</span>
            </div>
          </NavLink>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-section-label">
          {user?.role ? `${user.role} Workspace` : 'Navigation'}
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'active' : ''}`
                }
              >
                <span className="sidebar-link-main">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`sidebar-count ${
                      item.danger ? 'sidebar-count-danger' : ''
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div className="sidebar-user">
              <div className="user-avatar">
                {user.avatarInitials || user.name?.slice(0, 2).toUpperCase()}
              </div>
              <div className="sidebar-user-meta">
                <span className="sidebar-user-name">{user.name}</span>
                <span className="sidebar-user-role">{user.role}</span>
              </div>
            </div>
          )}
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
