// client/src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import API from '../api/axios';
import { io } from 'socket.io-client';

const AuthContext = createContext(null);

// ─── FIX: Socket must also use the absolute backend URL in production ─────────
// In dev: VITE_API_URL is empty → connects to localhost:5000
// In prod: VITE_API_URL = https://abhisilks-unev.onrender.com
const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const socketRef = useRef(null);

  // ── Socket setup ───────────────────────────────────────────────────────────
  const connectSocket = useCallback((u) => {
    if (socketRef.current) socketRef.current.disconnect();
    const socket = io(SOCKET_URL, { withCredentials: true });
    socketRef.current = socket;
    if (u.role === 'admin') socket.emit('join:admin');
    else socket.emit('join:user', u.id);
  }, []);

  const disconnectSocket = useCallback(() => {
    socketRef.current?.disconnect();
    socketRef.current = null;
  }, []);

  // ── Session restore via HttpOnly cookie ────────────────────────────────────
  useEffect(() => {
    API.get('/auth/me')
      .then(({ data }) => {
        setUser(data.user);
        connectSocket(data.user);
        localStorage.setItem('abhisilks_user', JSON.stringify(data.user));
      })
      .catch(() => {
        const saved = localStorage.getItem('abhisilks_user');
        if (saved) {
          try { setUser(JSON.parse(saved)); } catch {}
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const _setAuth = (data) => {
    localStorage.setItem('abhisilks_user', JSON.stringify(data.user));
    if (data.token) localStorage.setItem('abhisilks_token', data.token);
    setUser(data.user);
    connectSocket(data.user);
    return data.user;
  };

  const login = useCallback(async (email, password) => {
    const { data } = await API.post('/auth/login', { email, password });
    return _setAuth(data);
  }, []);

  const requestOtp = useCallback(async (name, email, password) => {
    const { data } = await API.post('/auth/register/request-otp', { name, email, password });
    return data;
  }, []);

  const verifyOtp = useCallback(async (email, otp) => {
    const { data } = await API.post('/auth/register/verify-otp', { email, otp });
    return _setAuth(data);
  }, []);

  const googleLogin = useCallback(async (credential) => {
    const { data } = await API.post('/auth/google', { credential });
    return _setAuth(data);
  }, []);

  const logout = useCallback(async () => {
    try { await API.post('/auth/logout'); } catch {}
    localStorage.removeItem('abhisilks_token');
    localStorage.removeItem('abhisilks_user');
    disconnectSocket();
    setUser(null);
  }, [disconnectSocket]);

  const updateUser = useCallback((updates) => {
    setUser(prev => {
      const next = { ...prev, ...updates };
      localStorage.setItem('abhisilks_user', JSON.stringify(next));
      return next;
    });
  }, []);

  const isAdmin = user?.role === 'admin';
  const socket  = socketRef.current;

  return (
    <AuthContext.Provider value={{
      user, loading, isAdmin, socket,
      login, requestOtp, verifyOtp, googleLogin, logout, updateUser
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
