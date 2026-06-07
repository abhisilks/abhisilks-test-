// client/src/pages/admin/AdminAlerts.jsx
// Alert feed with filter, mark read, real-time updates via socket.
import { useState, useEffect } from 'react';
import { useAutomatonSocket } from '../../hooks/useAutomatonSocket';
import api from '../../utils/api';

const FILTERS = ['All', 'Critical', 'Unread', 'Today'];

export default function AdminAlerts() {
  const [serverAlerts, setServerAlerts] = useState([]);
  const [filter, setFilter]   = useState('All');
  const [loading, setLoading] = useState(true);
  const { alerts: liveAlerts, markRead } = useAutomatonSocket('admin');

  useEffect(() => {
    fetchAlerts();
    markRead();
  }, []);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/approvals?status=pending&type=');
      setServerAlerts(res.data || []);
    } catch {
      setServerAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  const allAlerts = [...liveAlerts, ...serverAlerts];

  const filtered = allAlerts.filter(a => {
    if (filter === 'Critical') return a.severity === 'critical' || a.level === 'critical';
    if (filter === 'Unread')   return !a.readAt;
    if (filter === 'Today') {
      const d = new Date(a.createdAt);
      const n = new Date();
      return d.toDateString() === n.toDateString();
    }
    return true;
  });

  const markAllRead = async () => {
    markRead();
    try { await api.post('/api/approvals/mark-all-read'); } catch {}
    setServerAlerts(prev => prev.map(a => ({ ...a, readAt: new Date() })));
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Automaton Alerts</h1>
        <button onClick={markAllRead} className="text-sm text-blue-500 hover:underline">
          Mark all read
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === f ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center text-gray-400 py-12">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center text-gray-400 py-12">No alerts matching filter</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((alert, i) => (
            <div
              key={alert._id || i}
              className={`p-4 rounded-xl border ${
                !alert.readAt ? 'border-blue-200 bg-blue-50' : 'border-gray-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm text-gray-900">
                    {alert.title || alert.description}
                  </div>
                  {alert.description && alert.title && (
                    <div className="text-xs text-gray-500 mt-1">{alert.description}</div>
                  )}
                </div>
                <div className="text-xs text-gray-400 whitespace-nowrap">
                  {alert.createdAt ? new Date(alert.createdAt).toLocaleString('en-IN') : 'Live'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
