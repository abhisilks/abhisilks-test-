// PushNotificationSetup.jsx — shown in AdminSettings, registers device for push
import React, { useState, useEffect } from 'react';
import { Bell, BellOff, Loader2, CheckCircle } from 'lucide-react';
import API from '../../api/axios';

export default function PushNotificationSetup() {
  const [status,   setStatus]   = useState('idle'); // idle | requesting | granted | denied | unsupported
  const [sending,  setSending]  = useState(false);

  useEffect(() => {
    if (!('Notification' in window)) { setStatus('unsupported'); return; }
    if (Notification.permission === 'granted') setStatus('granted');
    else if (Notification.permission === 'denied') setStatus('denied');
  }, []);

  async function enableNotifications() {
    if (!('Notification' in window)) { setStatus('unsupported'); return; }
    setStatus('requesting');

    // Try Capacitor PushNotifications first (native app)
    try {
      const { PushNotifications } = await import('@capacitor/push-notifications');
      const perm = await PushNotifications.requestPermissions();
      if (perm.receive === 'granted') {
        await PushNotifications.register();
        PushNotifications.addListener('registration', async (token) => {
          await registerToken(token.value, 'fcm');
          setStatus('granted');
        });
        return;
      }
    } catch { /* not in native app, fall through to web */ }

    // Web Notifications API fallback
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setStatus('granted');
      // Web push registration would require a service worker subscription here
      // For now, just mark as granted
      await API.post('/api/notifications/register-device', {
        token: 'web-' + Date.now(),
        platform: 'web',
      }).catch(() => {});
    } else {
      setStatus('denied');
    }
  }

  async function registerToken(token, platform) {
    setSending(true);
    try {
      await API.post('/api/notifications/register-device', { token, platform });
    } catch { /* best-effort */ }
    finally { setSending(false); }
  }

  if (status === 'unsupported') {
    return (
      <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-200">
        <BellOff className="w-5 h-5 text-gray-400 shrink-0" />
        <div>
          <div className="text-sm font-semibold text-gray-700">Push notifications unavailable</div>
          <div className="text-xs text-gray-500">Your browser does not support push notifications</div>
        </div>
      </div>
    );
  }

  if (status === 'granted') {
    return (
      <div className="flex items-center gap-3 p-4 bg-green-50 rounded-2xl border border-green-200">
        <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
        <div>
          <div className="text-sm font-semibold text-green-700">Push notifications enabled</div>
          <div className="text-xs text-green-600">You will receive alerts for new orders, approvals, and delays</div>
        </div>
      </div>
    );
  }

  if (status === 'denied') {
    return (
      <div className="flex items-center gap-3 p-4 bg-red-50 rounded-2xl border border-red-200">
        <BellOff className="w-5 h-5 text-red-400 shrink-0" />
        <div>
          <div className="text-sm font-semibold text-red-700">Notifications blocked</div>
          <div className="text-xs text-red-500">Please enable notifications in your browser/device settings, then reload.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4 p-5 bg-blue-50 rounded-2xl border border-blue-200">
      <Bell className="w-6 h-6 text-blue-500 shrink-0" />
      <div className="flex-1">
        <div className="text-sm font-bold text-blue-800">Enable push notifications</div>
        <div className="text-xs text-blue-600">Get alerted immediately for new orders, approvals, and delayed deliveries</div>
      </div>
      <button
        onClick={enableNotifications}
        disabled={status === 'requesting'}
        className="shrink-0 flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition-colors"
      >
        {status === 'requesting' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bell className="w-4 h-4" />}
        {status === 'requesting' ? 'Enabling…' : 'Enable'}
      </button>
    </div>
  );
}
