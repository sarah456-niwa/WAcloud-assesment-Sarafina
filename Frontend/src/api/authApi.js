import api, { USE_MOCK_API } from './axios';
import { DEMO_PASSWORD, INITIAL_USERS, STORAGE_KEYS } from '../data/mockData';

const delay = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));

const mockLogin = async (email, password) => {
  await delay(260);
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const matchedUser = INITIAL_USERS.find(
    (u) => u.email.toLowerCase() === normalizedEmail
  );

  if (!matchedUser || password !== DEMO_PASSWORD) {
    throw new Error('Invalid email address or password. Please try again.');
  }

  const token = `mock-jwt-${matchedUser.id}-${Date.now()}`;
  return { user: matchedUser, token };
};

const mockLogout = async () => {
  await delay(100);
  return { success: true };
};

const mockGetCurrentUser = async () => {
  await delay(80);
  const stored = localStorage.getItem(STORAGE_KEYS.AUTH_USER);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
};

export const loginRequest = async (email, password) => {
  if (USE_MOCK_API) {
    return mockLogin(email, password);
  }
  const { data } = await api.post('/auth/login', { email, password });
  return data;
};

export const logoutRequest = async () => {
  if (USE_MOCK_API) {
    return mockLogout();
  }
  const { data } = await api.post('/auth/logout');
  return data;
};

export const getCurrentUserRequest = async () => {
  if (USE_MOCK_API) {
    return mockGetCurrentUser();
  }
  const { data } = await api.get('/auth/me');
  return data;
};
