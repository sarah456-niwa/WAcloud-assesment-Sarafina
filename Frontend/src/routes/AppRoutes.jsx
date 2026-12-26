import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import { useAuth } from '../context/AuthContext';
import { getHomePathForRole } from '../data/mockData';

import Login from '../pages/auth/Login';

import CustomerDashboard from '../pages/customer/CustomerDashboard';
import CreateTicket from '../pages/customer/CreateTicket';
import MyTickets from '../pages/customer/MyTickets';
import TicketDetails from '../pages/customer/TicketDetails';

import AgentDashboard from '../pages/agent/AgentDashboard';
import TicketQueue from '../pages/agent/TicketQueue';
import AssignedTickets from '../pages/agent/AssignedTickets';
import AgentTicketDetails from '../pages/agent/AgentTicketDetails';

import AdminDashboard from '../pages/admin/AdminDashboard';
import AllTickets from '../pages/admin/AllTickets';
import AssignTickets from '../pages/admin/AssignTickets';
import OverdueTickets from '../pages/admin/OverdueTickets';
import AuditLogs from '../pages/admin/AuditLogs';

function RootRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getHomePathForRole(user.role)} replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />

      {/* Customer Routes */}
      <Route
        path="/customer/dashboard"
        element={
          <ProtectedRoute allowedRoles={['customer']}>
            <CustomerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/customer/create-ticket"
        element={
          <ProtectedRoute allowedRoles={['customer']}>
            <CreateTicket />
          </ProtectedRoute>
        }
      />
      <Route
        path="/customer/my-tickets"
        element={
          <ProtectedRoute allowedRoles={['customer']}>
            <MyTickets />
          </ProtectedRoute>
        }
      />
      <Route
        path="/customer/tickets/:id"
        element={
          <ProtectedRoute allowedRoles={['customer']}>
            <TicketDetails />
          </ProtectedRoute>
        }
      />

      {/* Agent Routes */}
      <Route
        path="/agent/dashboard"
        element={
          <ProtectedRoute allowedRoles={['agent']}>
            <AgentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/agent/queue"
        element={
          <ProtectedRoute allowedRoles={['agent']}>
            <TicketQueue />
          </ProtectedRoute>
        }
      />
      <Route
        path="/agent/assigned"
        element={
          <ProtectedRoute allowedRoles={['agent']}>
            <AssignedTickets />
          </ProtectedRoute>
        }
      />
      <Route
        path="/agent/tickets/:id"
        element={
          <ProtectedRoute allowedRoles={['agent']}>
            <AgentTicketDetails />
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/tickets"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AllTickets />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/assign"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AssignTickets />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/overdue"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <OverdueTickets />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogs />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/tickets/:id"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AgentTicketDetails />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

export default AppRoutes;
