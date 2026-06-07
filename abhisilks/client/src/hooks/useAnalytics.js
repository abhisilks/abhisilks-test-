// useAnalytics.js — Section A8: self-hosted analytics
import { useCallback } from 'react';
import api from '../api/axios';

// Detect platform
function getPlatform() {
  if (typeof window === 'undefined') return 'web';
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (/iPad|iPhone|iPod/.test(ua)) return 'ios';
  return 'web';
}

const SESSION_ID = Math.random().toString(36).slice(2);

export function useAnalytics() {
  const track = useCallback((event, data = {}) => {
    api.post('/api/analytics/event', {
      event,
      sessionId: SESSION_ID,
      platform:  getPlatform(),
      page:      window.location.pathname,
      data,
    }).catch(() => {});
  }, []);

  return { track };
}

// Standalone tracker (for use outside components)
export function trackEvent(event, data = {}) {
  api.post('/api/analytics/event', {
    event,
    sessionId: SESSION_ID,
    platform:  getPlatform(),
    page:      window.location.pathname,
    data,
  }).catch(() => {});
}
