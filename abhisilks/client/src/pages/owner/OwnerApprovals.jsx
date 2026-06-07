// OwnerApprovals.jsx — /owner/approvals: full approval center with swipe gestures
import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle, XCircle, Clock, Filter, Undo2, ChevronDown } from 'lucide-react';
import api from '../../api/axios';

const TABS = [
  { key: 'all',              label: 'All' },
  { key: 'media_post',       label: 'Media' },
  { key: 'return_decision',  label: 'Returns' },
  { key: 'spend_above_limit',label: 'Spend' },
  { key: 'refund_above_5000',label: 'Refunds' },
  { key: 'model_deployment', label: 'Models' },
  { key: 'custom',           label: 'Custom' },
];

const TYPE_LABELS = {
  media_post:        '📱 Media',
  return_decision:   '📦 Return',
  spend_above_limit: '💰 Spend',
  refund_above_5000: '💸 Refund',
  new_agent_skill:   '🤖 New Skill',
  model_deployment:  '🧠 Model',
  coupon_above_limit:'🎟️ Coupon',
  whatsapp_broadcast:'📢 Broadcast',
  infrastructure:    '⚙️ Infrastructure',
  churn_campaign:    '📈 Churn',
  price_change:      '🏷️ Price',
  custom:            '📋 Custom',
};

export default function OwnerApprovals() {
  const [approvals,  setApprovals]  = useState([]);
  const [tab,        setTab]        = useState('all');
  const [loading,    setLoading]    = useState(true);
  const [acting,     setActing]     = useState(null);
  const [undoQueue,  setUndoQueue]  = useState([]);
  const [selected,   setSelected]   = useState(new Set());

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/api/approvals');
      setApprovals(Array.isArray(data) ? data : []);
    } finally { setLoading(false); }
  }

  async function decide(id, action, notes = '') {
    setActing(id);
    const a = approvals.find(x => x._id === id);
    try {
      await api.post(`/api/approvals/${id}/${action}`, { notes });
      setApprovals(prev => prev.filter(x => x._id !== id));
      // Queue undo for 5 s
      const undoId = Date.now();
      setUndoQueue(q => [...q, { undoId, id, action, approval: a, notes }]);
      setTimeout(() => setUndoQueue(q => q.filter(u => u.undoId !== undoId)), 5000);
    } finally { setActing(null); }
  }

  async function bulkDecide(action) {
    for (const id of selected) await decide(id, action);
    setSelected(new Set());
  }

  function toggleSelect(id) {
    setSelected(s => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  useEffect(() => { load(); }, []);

  const visible = tab === 'all' ? approvals : approvals.filter(a => a.type === tab);
  const lowRiskIds = approvals.filter(a => (a.fraudScore || 0) < 30).map(a => a._id);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-white">Approvals
        {approvals.length > 0 && (
          <span className="ml-2 text-sm font-normal text-orange-400">({approvals.length} pending)</span>
        )}
      </h1>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors ${
              tab === t.key ? 'bg-brand-red text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            {t.label}
            {t.key !== 'all' && approvals.filter(a => a.type === t.key).length > 0 && (
              <span className="ml-1 opacity-70">
                {approvals.filter(a => a.type === t.key).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Bulk actions */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 p-3 bg-gray-800 rounded-xl border border-gray-700">
          <span className="text-sm text-gray-300">{selected.size} selected</span>
          <button
            onClick={() => bulkDecide('approve')}
            className="flex items-center gap-1 px-3 py-1.5 bg-green-700/40 hover:bg-green-700/70 text-green-400 rounded-lg text-xs font-medium transition-colors"
          >
            <CheckCircle className="w-3 h-3" /> Approve all
          </button>
          <button
            onClick={() => bulkDecide('reject')}
            className="flex items-center gap-1 px-3 py-1.5 bg-red-900/40 hover:bg-red-900/70 text-red-400 rounded-lg text-xs font-medium transition-colors"
          >
            <XCircle className="w-3 h-3" /> Reject all
          </button>
          <button
            onClick={() => setSelected(new Set(lowRiskIds))}
            className="ml-auto text-xs text-gray-500 hover:text-gray-300"
          >
            Select low-risk
          </button>
          <button onClick={() => setSelected(new Set())} className="text-xs text-gray-500 hover:text-gray-300">Clear</button>
        </div>
      )}

      {/* Undo toasts */}
      {undoQueue.map(u => (
        <div key={u.undoId} className="flex items-center gap-3 p-3 bg-gray-700 rounded-xl border border-gray-600 text-sm text-white animate-slide-up">
          <span>
            {u.action === 'approve' ? '✅' : '❌'} {u.approval?.title || 'Item'} {u.action}d
          </span>
          <button
            onClick={async () => {
              setUndoQueue(q => q.filter(x => x.undoId !== u.undoId));
              // Re-add and re-load
              await load();
            }}
            className="ml-auto flex items-center gap-1 text-yellow-400 hover:text-yellow-300"
          >
            <Undo2 className="w-3 h-3" /> Undo
          </button>
        </div>
      ))}

      {loading && <div className="text-gray-400 text-sm">Loading approvals…</div>}

      {!loading && visible.length === 0 && (
        <div className="text-center py-16 text-gray-600">
          <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No pending approvals</p>
        </div>
      )}

      <div className="space-y-4">
        {visible.map(a => (
          <SwipeableApprovalCard
            key={a._id}
            approval={a}
            acting={acting === a._id}
            selected={selected.has(a._id)}
            onToggleSelect={() => toggleSelect(a._id)}
            onApprove={(notes) => decide(a._id, 'approve', notes)}
            onReject={(notes)  => decide(a._id, 'reject',  notes)}
          />
        ))}
      </div>
    </div>
  );
}

function SwipeableApprovalCard({ approval: a, acting, selected, onToggleSelect, onApprove, onReject }) {
  const [notes,    setNotes]    = useState('');
  const [expanded, setExpanded] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject]     = useState(false);

  // Swipe gesture state
  const startX  = useRef(null);
  const cardRef = useRef(null);
  const [swipeX, setSwipeX] = useState(0);
  const [swiping, setSwiping] = useState(false);

  function onTouchStart(e) { startX.current = e.touches[0].clientX; setSwiping(true); }
  function onTouchMove(e) {
    if (startX.current === null) return;
    const dx = e.touches[0].clientX - startX.current;
    setSwipeX(Math.max(-120, Math.min(120, dx)));
  }
  function onTouchEnd() {
    if (swipeX > 80) onApprove(notes);
    else if (swipeX < -80) setShowReject(true);
    setSwipeX(0); setSwiping(false); startX.current = null;
  }

  const createdAgo = Math.round((Date.now() - new Date(a.createdAt)) / (1000 * 60));
  const fraud = a.fraudScore || a.payload?.fraudScore || 0;
  const fraudColor = fraud >= 70 ? 'text-red-400 bg-red-900/20' : fraud >= 30 ? 'text-yellow-400 bg-yellow-900/20' : 'text-green-400 bg-green-900/20';

  return (
    <div
      ref={cardRef}
      className={`bg-gray-800 rounded-2xl border overflow-hidden transition-all ${
        selected ? 'border-brand-red' : 'border-gray-700'
      }`}
      style={{ transform: `translateX(${swipeX}px)`, transition: swiping ? 'none' : 'transform 0.2s ease' }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Swipe hint */}
      {swipeX > 20 && (
        <div className="absolute inset-y-0 left-0 flex items-center pl-4 text-green-400 text-sm font-semibold">✅ Approve</div>
      )}
      {swipeX < -20 && (
        <div className="absolute inset-y-0 right-0 flex items-center pr-4 text-red-400 text-sm font-semibold">❌ Reject</div>
      )}

      <div className="p-4 cursor-pointer" onClick={() => setExpanded(e => !e)}>
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggleSelect}
            onClick={e => e.stopPropagation()}
            className="mt-1 accent-red-500 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded-full font-medium">
                {TYPE_LABELS[a.type] || a.type}
              </span>
              {fraud > 0 && (
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${fraudColor}`}>
                  Fraud: {fraud}%
                </span>
              )}
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {createdAgo < 60 ? `${createdAgo}m ago` : `${Math.round(createdAgo/60)}h ago`}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-white">{a.title}</h3>
          </div>
          <ChevronDown className={`w-4 h-4 text-gray-500 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>

        {expanded && (
          <div className="mt-3 space-y-3 ml-6">
            <p className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap">{a.description}</p>

            {/* Media preview */}
            {a.type === 'media_post' && a.payload?.thumbnailUrl && (
              <div className="space-y-2">
                <img src={a.payload.thumbnailUrl} alt="preview" className="rounded-lg w-32 h-32 object-cover" />
                {a.payload.caption && (
                  <div className="space-y-1">
                    <div className="text-xs text-gray-500">Caption</div>
                    <p className="text-xs text-gray-300">{a.payload.caption}</p>
                  </div>
                )}
                {a.payload.platform && (
                  <span className="inline-block text-xs bg-purple-900/40 text-purple-300 px-2 py-0.5 rounded-full">
                    {a.payload.platform}
                  </span>
                )}
              </div>
            )}

            {/* Return details */}
            {a.type === 'return_decision' && (
              <div className="space-y-2">
                {fraud > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Fraud score</span>
                      <span className={fraud >= 70 ? 'text-red-400' : fraud >= 30 ? 'text-yellow-400' : 'text-green-400'}>
                        {fraud}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full ${fraud >= 70 ? 'bg-red-500' : fraud >= 30 ? 'bg-yellow-500' : 'bg-green-500'}`}
                        style={{ width: `${fraud}%` }}
                      />
                    </div>
                  </div>
                )}
                {a.payload?.aiFindings?.length > 0 && (
                  <ul className="text-xs text-gray-400 space-y-0.5 list-disc list-inside">
                    {a.payload.aiFindings.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                )}
              </div>
            )}

            {/* Spend details */}
            {a.type === 'spend_above_limit' && (
              <div className="text-xs text-gray-400 space-y-1">
                <div>Amount: <span className="text-white font-semibold">₹{a.payload?.amount || '—'}</span></div>
                <div>Agent: <span className="text-white">{a.payload?.agent || '—'}</span></div>
                <div className={`font-medium ${(a.payload?.amount||0) <= 500 ? 'text-green-400' : 'text-red-400'}`}>
                  {(a.payload?.amount||0) <= 500 ? '✅ Within ₹500 cap' : '❌ Exceeds ₹500 cap'}
                </div>
              </div>
            )}

            {/* Model deployment */}
            {a.type === 'model_deployment' && (
              <div className="text-xs text-gray-400 space-y-1">
                <div>Model: <span className="text-white">{a.payload?.modelName || '—'} v{a.payload?.version || '—'}</span></div>
                {a.payload?.accuracy && <div>Accuracy: <span className="text-green-400">{a.payload.accuracy}%</span></div>}
                {a.payload?.improvement && <div>Improvement: <span className="text-blue-400">+{a.payload.improvement}%</span></div>}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reject reason input */}
      {showReject && (
        <div className="border-t border-gray-700 p-3 space-y-2">
          <input
            autoFocus
            value={rejectReason}
            onChange={e => setRejectReason(e.target.value)}
            placeholder="Reason for rejection (required)"
            className="w-full bg-gray-900 text-xs text-white px-3 py-2 rounded-lg border border-red-800 placeholder-gray-600 focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              disabled={!rejectReason.trim()}
              onClick={() => { onReject(rejectReason); setShowReject(false); }}
              className="px-4 py-1.5 bg-red-700 hover:bg-red-600 disabled:opacity-40 text-white text-xs rounded-lg font-medium transition-colors"
            >
              Confirm Reject
            </button>
            <button onClick={() => setShowReject(false)} className="px-3 py-1.5 bg-gray-700 text-gray-300 text-xs rounded-lg">Cancel</button>
          </div>
        </div>
      )}

      {/* Action bar */}
      {!showReject && (
        <div className="border-t border-gray-700 p-3 flex items-center gap-2">
          <input
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            className="flex-1 bg-gray-900 text-xs text-white px-3 py-2 rounded-lg border border-gray-700 placeholder-gray-600 focus:outline-none focus:border-gray-500"
          />
          <button
            onClick={() => setShowReject(true)}
            disabled={acting}
            className="p-2 rounded-lg bg-gray-700 hover:bg-red-900/50 text-gray-300 hover:text-red-300 transition-colors disabled:opacity-50"
            title="Reject"
          >
            <XCircle className="w-5 h-5" />
          </button>
          <button
            onClick={() => onApprove(notes)}
            disabled={acting}
            className="p-2 rounded-lg bg-green-700/30 hover:bg-green-700/60 text-green-400 transition-colors disabled:opacity-50"
            title="Approve"
          >
            <CheckCircle className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}
