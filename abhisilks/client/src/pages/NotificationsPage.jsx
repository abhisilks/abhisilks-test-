import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Package, Tag, RotateCcw, Zap, Info, Check, CheckCheck } from 'lucide-react';
import api from '../api/axios';

const TYPE_ICON = {
  order_update: Package,
  promotion:    Tag,
  restock:      RotateCcw,
  flash_sale:   Zap,
  system:       Info,
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function NotificationsPage() {
  const navigate                      = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      setError('Could not load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id, data) => {
    try {
      await api.post(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      // Navigate based on notification type
      if (data?.orderId) navigate(`/tracking/${data.orderId}`);
      else if (data?.productId) navigate(`/product/${data.productId}`);
    } catch { /* non-critical */ }
  };

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch { /* non-critical */ }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-silk-cream pb-24">
      <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-brand-red" />
          <h1 className="text-lg font-display font-bold text-gray-900">Notifications</h1>
          {unreadCount > 0 && (
            <span className="bg-brand-red text-white text-xs font-bold rounded-full px-2 py-0.5">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1 text-xs text-brand-red font-semibold hover:underline"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </button>
        )}
      </div>

      <div className="max-w-lg mx-auto px-4 pt-4 space-y-2">
        {loading && (
          <div className="text-center py-16 text-gray-400">Loading…</div>
        )}
        {error && (
          <div className="text-center py-16 text-red-500">{error}</div>
        )}
        {!loading && !error && notifications.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <Bell className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>No notifications yet</p>
          </div>
        )}
        {notifications.map((notif) => {
          const Icon = TYPE_ICON[notif.type] || Info;
          return (
            <button
              key={notif._id}
              onClick={() => markRead(notif._id, notif.data)}
              className={`w-full text-left flex items-start gap-3 p-4 rounded-2xl transition
                ${notif.read ? 'bg-white' : 'bg-amber-50 border border-amber-100'}`}
            >
              <div className={`mt-0.5 p-2 rounded-xl ${notif.read ? 'bg-gray-100' : 'bg-brand-red/10'}`}>
                <Icon className={`w-4 h-4 ${notif.read ? 'text-gray-400' : 'text-brand-red'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold ${notif.read ? 'text-gray-700' : 'text-gray-900'}`}>
                  {notif.title}
                </p>
                <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{notif.message}</p>
                <p className="text-xs text-gray-400 mt-1">{timeAgo(notif.createdAt)}</p>
              </div>
              {!notif.read && (
                <div className="w-2 h-2 rounded-full bg-brand-red mt-2 flex-shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
