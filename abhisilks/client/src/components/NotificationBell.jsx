// client/src/components/NotificationBell.jsx
// Admin header notification bell with unread badge and dropdown.
import { useState } from 'react';
import { useAutomatonSocket } from '../hooks/useAutomatonSocket';
import { useNavigate } from 'react-router-dom';

export function NotificationBell({ role }) {
  const { alerts, unreadCount, markRead } = useAutomatonSocket(role);
  const [open, setOpen]   = useState(false);
  const navigate          = useNavigate();

  const handleOpen = () => {
    setOpen(!open);
    if (!open) markRead();
  };

  const viewAll = () => {
    setOpen(false);
    navigate('/admin/alerts');
  };

  return (
    <div className="relative">
      <button onClick={handleOpen} className="relative p-2 text-gray-600 hover:text-gray-900">
        🔔
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50">
          <div className="p-3 border-b border-gray-100 flex justify-between items-center">
            <span className="font-semibold text-sm">Automaton Alerts</span>
            <button onClick={viewAll} className="text-xs text-blue-500 hover:underline">View all</button>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="p-4 text-sm text-gray-400 text-center">No alerts</div>
            ) : (
              alerts.slice(0, 10).map((alert, i) => (
                <div key={i} className="p-3 border-b border-gray-50 hover:bg-gray-50">
                  <div className="text-sm font-medium text-gray-800 truncate">
                    {alert.title || alert.description}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {alert.createdAt ? new Date(alert.createdAt).toLocaleTimeString('en-IN') : 'Just now'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
