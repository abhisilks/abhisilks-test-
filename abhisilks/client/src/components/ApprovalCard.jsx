// client/src/components/ApprovalCard.jsx
// Reusable approval card with countdown timer, approve/reject, notes input.
import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';

function useCountdown(cancelAt) {
  const [remaining, setRemaining] = useState('');
  useEffect(() => {
    if (!cancelAt) return;
    const tick = () => {
      const ms = new Date(cancelAt) - Date.now();
      if (ms <= 0) { setRemaining('Expired'); return; }
      const h = Math.floor(ms / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      setRemaining(`${h}h ${m}m remaining`);
    };
    tick();
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, [cancelAt]);
  return remaining;
}

export default function ApprovalCard({ approval, typeMeta, acting, onApprove, onReject }) {
  const [expanded, setExpanded] = useState(false);
  const [notes,    setNotes]    = useState('');
  const [deciding, setDeciding] = useState(null);

  const countdown = useCountdown(approval.cancelAt);
  const Icon = typeMeta?.icon;
  const color = typeMeta?.color || '#E8272A';

  const createdAt    = new Date(approval.createdAt);
  const alertsLeft   = 2 - (approval.alertSentAt?.length || 0);
  const hoursOld     = Math.floor((Date.now() - createdAt) / 3600000);
  const isUrgent     = hoursOld >= 6;

  const handleDecide = async (action) => {
    setDeciding(action);
    try {
      if (action === 'approve') await onApprove(notes);
      else                      await onReject(notes);
    } finally {
      setDeciding(null);
    }
  };

  return (
    <div className={`bg-white rounded-2xl border-2 shadow-card transition-all ${isUrgent ? 'border-red-300' : 'border-gray-100'}`}>
      {/* Header */}
      <div className="p-5">
        <div className="flex items-start gap-3">
          {Icon && (
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: color + '22' }}>
              <Icon className="w-5 h-5" style={{ color }} />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="badge text-white text-[10px] font-bold px-2 py-0.5"
                style={{ background: color }}>
                {typeMeta?.label || approval.type}
              </span>
              {isUrgent && <span className="badge bg-red-100 text-red-600 text-[10px] font-bold">⚠️ URGENT</span>}
              {approval.amountPaise > 0 && (
                <span className="badge bg-amber-100 text-amber-700 text-[10px]">
                  ₹{(approval.amountPaise / 100).toLocaleString('en-IN')}
                </span>
              )}
            </div>
            <h4 className="font-bold text-charcoal-950 text-sm leading-snug">{approval.title}</h4>
          </div>
        </div>

        {/* Countdown */}
        <div className="flex items-center gap-2 mt-3 text-xs text-gray-400">
          <Clock className="w-3.5 h-3.5" />
          <span>{countdown}</span>
          <span className="mx-1">·</span>
          <span>{hoursOld}h ago</span>
          {alertsLeft > 0 && <span className="mx-1">· {alertsLeft} re-alerts remaining</span>}
        </div>

        {/* Preview (first 150 chars) */}
        <p className="text-sm text-gray-500 mt-2 leading-relaxed">
          {approval.description.slice(0, 150)}{approval.description.length > 150 && '…'}
        </p>

        {/* Expand toggle */}
        {approval.description.length > 150 && (
          <button onClick={() => setExpanded(e => !e)}
            className="flex items-center gap-1 text-xs text-brand-blue font-semibold mt-1 hover:underline">
            {expanded ? <><ChevronUp className="w-3 h-3" /> Show less</> : <><ChevronDown className="w-3 h-3" /> Show full details</>}
          </button>
        )}

        {expanded && (
          <p className="text-sm text-gray-500 mt-2 leading-relaxed whitespace-pre-wrap">{approval.description}</p>
        )}
      </div>

      {/* Notes + Actions */}
      <div className="px-5 pb-5 space-y-3 border-t border-gray-50 pt-4">
        <input value={notes} onChange={e => setNotes(e.target.value)}
          placeholder="Add a note (optional)…"
          className="input-field text-sm py-2" />

        <div className="flex gap-3">
          <button
            onClick={() => handleDecide('approve')}
            disabled={acting || !!deciding}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm text-white transition-all active:scale-95 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg,#39B54A,#2d8a3a)' }}>
            {deciding === 'approve' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
            Approve
          </button>
          <button
            onClick={() => handleDecide('reject')}
            disabled={acting || !!deciding}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-all active:scale-95 disabled:opacity-60 bg-red-50 text-brand-red border border-red-200 hover:bg-red-100">
            {deciding === 'reject' ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}
