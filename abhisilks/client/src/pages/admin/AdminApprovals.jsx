// client/src/pages/admin/AdminApprovals.jsx
// Owner HITL dashboard — all pending approvals with countdown timers.
import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle, XCircle, Clock, RefreshCw, Loader2, AlertTriangle, Film, IndianRupee, RotateCcw, Megaphone } from 'lucide-react';
import API from '../../api/axios';
import ApprovalCard from '../../components/ApprovalCard';

const TYPE_LABELS = {
  media_post:        { label: 'Media Post',        icon: Film,         color: '#8B2FC9' },
  spend_above_limit: { label: 'Spend Approval',    icon: IndianRupee,  color: '#F47920' },
  return_decision:   { label: 'Return Decision',   icon: RotateCcw,    color: '#E8272A' },
  refund_above_5000: { label: 'Refund',            icon: IndianRupee,  color: '#0071BC' },
  churn_campaign:    { label: 'Retention Campaign',icon: Megaphone,    color: '#39B54A' },
  coupon_above_limit:{ label: 'Coupon Approval',   icon: IndianRupee,  color: '#FFC20E' },
  custom:            { label: 'Custom',            icon: AlertTriangle,color: '#E8272A' },
};

export default function AdminApprovals() {
  const [approvals, setApprovals] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [filter,    setFilter]    = useState('all');
  const [acting,    setActing]    = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { type: filter } : {};
      const { data } = await API.get('/approvals', { params });
      setApprovals(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  // Auto-refresh every 60s
  useEffect(() => {
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [load]);

  const handleDecide = async (id, action, notes = '') => {
    setActing(id);
    try {
      await API.post(`/approvals/${id}/${action}`, { notes });
      setApprovals(prev => prev.filter(a => a._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    } finally {
      setActing(null);
    }
  };

  const types = ['all', ...Object.keys(TYPE_LABELS)];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950">Pending Approvals</h2>
          <p className="text-sm text-gray-400 mt-0.5">All actions requiring your decision</p>
        </div>
        <button onClick={load} disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Count banner */}
      {approvals.length > 0 && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3">
          <Clock className="w-5 h-5 text-amber-600 shrink-0" />
          <p className="text-sm font-bold text-amber-800">
            {approvals.length} item{approvals.length !== 1 ? 's' : ''} waiting for your approval.
            Items auto-cancel after 9 hours.
          </p>
        </div>
      )}

      {/* Type filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {types.map(t => (
          <button key={t} onClick={() => setFilter(t)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
              filter === t
                ? 'text-white shadow-btn'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
            style={filter === t ? { background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' } : {}}>
            {t === 'all' ? 'All Types' : TYPE_LABELS[t]?.label || t}
          </button>
        ))}
      </div>

      {/* Approvals list */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-brand-red" />
        </div>
      ) : approvals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <CheckCircle className="w-16 h-16 text-green-300" />
          <p className="font-display text-xl font-bold text-charcoal-700">All caught up!</p>
          <p className="text-sm text-gray-400">No pending approvals at this time.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {approvals.map(approval => (
            <ApprovalCard
              key={approval._id}
              approval={approval}
              typeMeta={TYPE_LABELS[approval.type]}
              acting={acting === approval._id}
              onApprove={(notes) => handleDecide(approval._id, 'approve', notes)}
              onReject={(notes)  => handleDecide(approval._id, 'reject',  notes)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
