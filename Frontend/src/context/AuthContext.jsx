import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getCurrentUserRequest,
  loginRequest,
  logoutRequest,
} from '../api/authApi';
import { appendAuditLogMock } from '../api/adminApi';
import { STORAGE_KEYS } from '../data/mockData';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() =>
    localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const bootstrapAuth = async () => {
      try {
        const storedToken = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
        if (!storedToken) {
          if (active) setUser(null);
          return;
        }
        const currentUser = await getCurrentUserRequest();
        if (active) {
          setUser(currentUser);
          setToken(currentUser ? storedToken : null);
          if (!currentUser) {
            localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
            localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
          }
        }
      } catch {
        if (active) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    bootstrapAuth();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const { user: loggedInUser, token: newToken } = await loginRequest(
      email,
      password
    );
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, newToken);
    localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(loggedInUser));
    setToken(newToken);
    setUser(loggedInUser);

    await appendAuditLogMock({
      actorName: loggedInUser.name,
      actorEmail: loggedInUser.email,
      actorRole: loggedInUser.role,
      action: 'USER_LOGIN',
      ticketId: null,
      details: `${loggedInUser.name} (${loggedInUser.role}) signed in to WACLOUD`,
    });

    return loggedInUser;
  }, []);

  const logout = useCallback(async () => {
    const current = user;
    try {
      await logoutRequest();
      if (current) {
        await appendAuditLogMock({
          actorName: current.name,
          actorEmail: current.email,
          actorRole: current.role,
          action: 'USER_LOGOUT',
          ticketId: null,
          details: `${current.name} signed out`,
        });
      }
    } finally {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
      setToken(null);
      setUser(null);
    }
  }, [user]);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
