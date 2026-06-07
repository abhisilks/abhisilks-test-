// client/src/hooks/useAutomatonSocket.js
// Connects to socket.io and listens for automaton:* events in owner/admin panels.
import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
// toast: use browser alert as fallback since ui/toast doesn't exist
const toast = {
  error:   (m) => console.error('[Alert]', m),
  info:    (m) => console.info('[Alert]', m),
  success: (m) => console.log('[Alert]', m),
};

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

export function useAutomatonSocket(role) {
  const socketRef  = useRef(null);
  const [alerts, setAlerts]         = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected]   = useState(false);

  const markRead = useCallback(() => setUnreadCount(0), []);

  useEffect(() => {
    if (!['owner', 'father', 'mother', 'admin'].includes(role)) return;

    const socket = io(SOCKET_URL, {
      auth: { token: localStorage.getItem('token') },
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      if (role === 'owner') socket.emit('join:owner');
      else socket.emit('join:admin');
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('automaton:alert', ({ alert }) => {
      setAlerts(prev => [alert, ...prev].slice(0, 50));
      setUnreadCount(c => c + 1);
      if (alert?.severity === 'critical' || alert?.level === 'critical') {
        toast.error(`⚠️ ${alert.title || alert.description}`);
      } else {
        toast.info(`🔔 ${alert.title || alert.description}`);
      }
    });

    socket.on('automaton:approval', ({ approval }) => {
      setUnreadCount(c => c + 1);
      toast.info(`📋 New approval: ${approval.title}`);
    });

    socket.on('automaton:wallet-low', ({ balance, tier }) => {
      toast.error(`💰 Wallet low: ₹${balance} (${tier})`);
    });

    socket.on('automaton:report-ready', ({ reportId }) => {
      toast.success('📊 Weekly report is ready');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [role]);

  return { alerts, unreadCount, markRead, connected };
}
