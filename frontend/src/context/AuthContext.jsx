import { createContext, useContext, useState } from 'react';
import api from '../api/index.js';

const AuthContext = createContext(null);

function isJwtExpired(token) {
  if (!token || token.startsWith('mock-token-')) return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    return typeof payload.exp === 'number' && payload.exp * 1000 < Date.now();
  } catch {
    return false;
  }
}

function readStoredUser() {
  try {
    const token = localStorage.getItem('expense_token');
    const raw = localStorage.getItem('expense_user');
    if (!token || !raw || isJwtExpired(token)) {
      localStorage.removeItem('expense_token');
      localStorage.removeItem('expense_user');
      return null;
    }
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  const saveSession = ({ token, user: u }) => {
    localStorage.setItem('expense_token', token);
    localStorage.setItem('expense_user', JSON.stringify(u));
    setUser(u);
  };

  const login = async (email, password) => saveSession(await api.login(email, password));
  const register = async (data) => saveSession(await api.register(data));
  const updateUser = (nextUser) => {
    localStorage.setItem('expense_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };
  const logout = () => {
    localStorage.removeItem('expense_token');
    localStorage.removeItem('expense_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
