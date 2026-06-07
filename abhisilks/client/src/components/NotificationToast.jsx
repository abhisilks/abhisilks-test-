/**
 * NotificationToast.jsx — NEW
 *
 * Listens to Socket.io events from AuthContext and renders real-time
 * in-app toasts for: order:status, return:update, unboxing:complete
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  X, Package, RotateCcw, CheckCircle, Truck, Video,
  ShoppingBag, XCircle, Bell
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ICONS = {
  placed:     { icon: ShoppingBag, color: '#3B82F6', bg: '#EFF6FF' },
  confirmed:  { icon: CheckCircle, color: '#6366F1', bg: '#EEF2FF' },
  processing: { icon: Package,     color: '#F59E0B', bg: '#FFFBEB' },
  shipped:    { icon: Truck,       color: '#8B2FC9', bg: '#F5F3FF' },
  delivered:  { icon: CheckCircle, color: '#39B54A', bg: '#ECFDF5' },
  cancelled:  { icon: XCircle,     color: '#E8272A', bg: '#FEF2F2' },
  accepted:   { icon: CheckCircle, color: '#39B54A', bg: '#ECFDF5' },
  rejected:   { icon: XCircle,     color: '#E8272A', bg: '#FEF2F2' },
  unboxing:   { icon: Video,       color: '#39B54A', bg: '#ECFDF5' },
  default:    { icon: Bell,        color: '#6366F1', bg: '#EEF2FF' },
};

let _notifId = 0;

export default function NotificationToast() {
  const { socket } = useAuth();
  const [notifs, setNotifs] = useState([]);

  const push = useCallback((notif) => {
    const id = ++_notifId;
    setNotifs(prev => [{ ...notif, id }, ...prev].slice(0, 5));
    // Auto-dismiss after 6s
    setTimeout(() => dismiss(id), 6000);
  }, []);

  const dismiss = useCallback((id) => {
    setNotifs(prev => prev.filter(n => n.id !== id));
  }, []);

  useEffect(() => {
    if (!socket) return;

    const onOrderStatus = (data) => {
      push({
        type:    'order',
        title:   `Order ${data.orderNumber}`,
        message: data.message || `Status: ${data.status}`,
        status:  data.status,
        link:    `/profile?tab=orders`,
      });
    };

    const onReturnUpdate = (data) => {
      push({
        type:    'return',
        title:   `Return ${data.action === 'accepted' ? 'Accepted ✅' : 'Rejected ❌'}`,
        message: data.message || `Return for ${data.orderNumber} has been ${data.action}.`,
        status:  data.action,
        link:    `/profile?tab=orders`,
      });
    };

    const onUnboxingComplete = (data) => {
      push({
        type:    'unboxing',
        title:   'Unboxing Verified ✅',
        message: data.message || 'Return option is now available.',
        status:  'unboxing',
        link:    `/return/${data.orderId}`,
      });
    };

    socket.on('order:status',     onOrderStatus);
    socket.on('return:update',    onReturnUpdate);
    socket.on('unboxing:complete', onUnboxingComplete);

    return () => {
      socket.off('order:status',     onOrderStatus);
      socket.off('return:update',    onReturnUpdate);
      socket.off('unboxing:complete', onUnboxingComplete);
    };
  }, [socket, push]);

  if (!notifs.length) return null;

  return (
    <div className="fixed top-4 right-4 z-[9998] flex flex-col gap-2 max-w-xs w-full pointer-events-none">
      {notifs.map(n => {
        const cfg = ICONS[n.status] || ICONS.default;
        const Icon = cfg.icon;
        return (
          <div
            key={n.id}
            className="pointer-events-auto bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden animate-slide-in"
            style={{ animation: 'slideInRight 0.3s ease' }}
          >
            <div className="h-1" style={{ background: cfg.color }} />
            <div className="flex items-start gap-3 p-3.5">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: cfg.bg }}>
                <Icon className="w-4 h-4" style={{ color: cfg.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-charcoal-950 leading-tight truncate">{n.title}</p>
                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed line-clamp-2">{n.message}</p>
              </div>
              <button
                onClick={() => dismiss(n.id)}
                className="text-gray-300 hover:text-gray-500 transition-colors flex-shrink-0 mt-0.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
