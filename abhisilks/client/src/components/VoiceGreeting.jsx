// VoiceGreeting.jsx — auto-plays greeting on panel load, context-aware
import { useEffect, useRef, useState } from 'react';
import { useVoiceInterface } from '../hooks/useVoiceInterface';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export function VoiceGreeting({ panel }) {
  const { speak }  = useVoiceInterface();
  const { user }   = useAuth();
  const [muted, setMuted] = useState(() => localStorage.getItem('greeting_muted') === 'true');
  const playedRef  = useRef(false);
  const todayKey   = `greeting_played_${new Date().toDateString()}`;

  useEffect(() => {
    if (muted) return;
    if (localStorage.getItem(todayKey)) return;
    if (playedRef.current) return;
    playedRef.current = true;

    const hour       = new Date().getHours();
    const timeOfDay  = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const name       = user?.name?.split(' ')[0] || '';

    async function buildGreeting() {
      let greeting = `${timeOfDay}${name ? ', ' + name : ''}. `;

      if (panel === 'owner') {
        try {
          const [statusRes, ordersRes] = await Promise.allSettled([
            api.get('/api/automaton/status'),
            api.get('/api/orders?limit=1'),
          ]);
          const status = statusRes.status === 'fulfilled' ? statusRes.value.data : null;
          const pending = status?.pendingApprovals || 0;
          const wallet  = status?.walletBalance ? `₹${Math.round(status.walletBalance / 100).toLocaleString('en-IN')}` : null;

          if (pending > 0) greeting += `You have ${pending} pending approval${pending > 1 ? 's' : ''}. `;
          if (wallet) greeting += `Wallet balance is ${wallet}. `;
          greeting += 'Have a productive day.';
        } catch {
          greeting += 'Welcome back to the owner panel.';
        }
      } else if (panel === 'admin') {
        try {
          const { data } = await api.get('/api/orders?limit=1&sort=createdAt');
          const count    = data.total || 0;
          greeting += count > 0 ? `You have ${count} order${count > 1 ? 's' : ''} today. ` : 'No new orders yet. ';
          greeting += 'Packing list is ready.';
        } catch {
          greeting += 'Dashboard is ready.';
        }
      }

      return greeting;
    }

    setTimeout(async () => {
      const text = await buildGreeting();
      speak(text, 'en');
      localStorage.setItem(todayKey, '1');
    }, 1200);
  }, []);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    localStorage.setItem('greeting_muted', String(next));
  }

  // Invisible — just a mute toggle (placed in layout header if needed)
  return null;
}
