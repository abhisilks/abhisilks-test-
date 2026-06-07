import React, { useState, useEffect, useCallback } from 'react';
import {
  RotateCcw, Search, X, Eye, Loader2, ArrowLeft,
  CheckCircle, XCircle, Video, Film, Play,
  Package, Phone, MapPin, IndianRupee, FileText,
  RefreshCw, Truck, Edit3, Save, AlertTriangle
} from 'lucide-react';
import API from '../../api/axios';
import { useToast } from '../../context/ToastContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_CFG = {
  pending:           { bg:'#EFF6FF', text:'#1D4ED8', border:'#BFDBFE', dot:'#3B82F6',  label:'Pending Review' },
  under_review:      { bg:'#FFFBEB', text:'#92400E', border:'#FDE68A', dot:'#F59E0B',  label:'Under Review' },
  approved:          { bg:'#ECFDF5', text:'#065F46', border:'#A7F3D0', dot:'#39B54A',  label:'Approved' },
  rejected:          { bg:'#FEF2F2', text:'#991B1B', border:'#FECACA', dot:'#E8272A',  label:'Rejected' },
  pickup_scheduled:  { bg:'#F5F3FF', text:'#5B21B6', border:'#DDD6FE', dot:'#8B2FC9',  label:'Pickup Scheduled' },
  refunded:          { bg:'#D1FAE5', text:'#064E3B', border:'#6EE7B7', dot:'#10B981',  label:'Refunded' },
};

const ALL_STATUSES = Object.keys(STATUS_CFG);

// ─── Video player card ────────────────────────────────────────────────────────
function VideoCard({ label, icon: Icon, color, src }) {
  const [playing, setPlaying] = useState(false);
  const videoRef = React.useRef();
  const fullSrc  = src ? (src.startsWith('http') ? src : `${API_BASE}${src}`) : '';

  if (!fullSrc) return (
    <div className="bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center gap-2 py-8">
      <Icon className="w-8 h-8 text-gray-300" />
      <p className="text-sm text-gray-400 font-medium">{label} — not uploaded</p>
    </div>
  );

  return (
    <div className="rounded-2xl overflow-hidden border border-gray-100 shadow-card">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-gray-100"
        style={{ background: `${color}10` }}>
        <Icon className="w-4 h-4" style={{ color }} />
        <span className="text-sm font-bold text-charcoal-950">{label}</span>
        {playing && (
          <span className="ml-auto flex items-center gap-1 text-[10px] font-bold text-green-600 animate-pulse">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full" /> PLAYING
          </span>
        )}
      </div>
      <div className="relative bg-black">
        <video
          ref={videoRef}
          src={fullSrc}
          controls
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          className="w-full max-h-56 object-contain"
        />
      </div>
    </div>
  );
}

// ─── Full detail page ────────────────────────────────────────────────────────
function ReturnDetailPage({ ret, onBack, onUpdate, updating }) {
  const cfg = STATUS_CFG[ret.returnStatus] || STATUS_CFG.pending;
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({
    returnStatus:   ret.returnStatus,
    courierName:    ret.courierName    || '',
    trackingNumber: ret.trackingNumber || '',
    refundAmount:   ret.refundAmount   || ret.totalAmount,
    adminNotes:     ret.adminNotes     || '',
    adminAction:    ret.adminAction    || '',
  });

  const saveEdit = () => onUpdate(ret._id, editData);

  const quickAction = (action) => {
    const statusMap = { accepted: 'approved', rejected: 'rejected' };
    onUpdate(ret._id, { adminAction: action, returnStatus: statusMap[action] });
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <button onClick={onBack}
        className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-charcoal-950 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Returns
      </button>

      {/* Hero banner */}
      <div className="rounded-3xl overflow-hidden shadow-card"
        style={{ background:'linear-gradient(135deg,#1E2028 0%,#2E3192 60%,#8B2FC9 100%)' }}>
        <div className="px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border mb-2"
              style={{ background:cfg.bg, color:cfg.text, borderColor:cfg.border }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background:cfg.dot }} />{cfg.label}
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-black text-white">Return {ret.returnId}</h2>
            <p className="text-white/50 text-sm">Order: {ret.orderNumber}</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-white/40 text-xs font-medium">Refund Amount</p>
            <p className="font-display font-black text-2xl sm:text-3xl text-rainbow">
              ₹{(ret.refundAmount || ret.totalAmount)?.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* Accept / Reject — large prominent buttons */}
      {ret.adminAction !== 'accepted' && ret.adminAction !== 'rejected' && (
        <div className="bg-white rounded-2xl shadow-card border border-gray-100 p-5">
          <p className="text-xs font-black text-charcoal-600 uppercase tracking-wider mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" /> Admin Decision Required
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button onClick={() => quickAction('accepted')} disabled={updating}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl text-white font-bold text-sm shadow-btn transition-all active:scale-95 disabled:opacity-60"
              style={{ background:'linear-gradient(135deg,#39B54A,#0071BC)' }}>
              {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
              Accept Return & Approve Refund
            </button>
            <button onClick={() => quickAction('rejected')} disabled={updating}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl text-white font-bold text-sm shadow-btn transition-all active:scale-95 disabled:opacity-60"
              style={{ background:'linear-gradient(135deg,#E8272A,#991B1B)' }}>
              {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-5 h-5" />}
              Reject Return Request
            </button>
          </div>
          {ret.adminAction && (
            <p className="text-center text-xs text-gray-400 mt-2">
              Previous decision: <strong className="capitalize">{ret.adminAction}</strong>
            </p>
          )}
        </div>
      )}

      {/* Accepted/Rejected badge */}
      {(ret.adminAction === 'accepted' || ret.adminAction === 'rejected') && (
        <div className={`rounded-2xl p-4 flex items-center gap-3 border ${
          ret.adminAction === 'accepted' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
        }`}>
          {ret.adminAction === 'accepted'
            ? <CheckCircle className="w-6 h-6 text-brand-green shrink-0" />
            : <XCircle className="w-6 h-6 text-brand-red shrink-0" />
          }
          <div>
            <p className={`font-bold text-sm ${ret.adminAction==='accepted'?'text-green-800':'text-red-800'}`}>
              Return {ret.adminAction === 'accepted' ? 'Accepted' : 'Rejected'}
            </p>
            <p className="text-xs text-gray-500">You can update the status below if needed.</p>
          </div>
          <button onClick={() => onUpdate(ret._id, { adminAction: '', returnStatus: 'under_review' })}
            disabled={updating} className="ml-auto text-xs text-gray-400 hover:text-charcoal-950 underline">
            Undo
          </button>
        </div>
      )}

      {/* Video evidence */}
      <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100"
          style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
          <Video className="w-4 h-4 text-brand-violet" />
          <h3 className="font-display font-black text-charcoal-950">Video Evidence</h3>
          <span className="ml-2 text-xs text-gray-400 font-medium">Review both videos before making a decision</span>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <VideoCard label="Unboxing Video" icon={Film} color="#E8272A" src={ret.unboxingVideo} />
          <VideoCard label="Product Condition Video" icon={Video} color="#0071BC" src={ret.conditionVideo} />
        </div>
      </div>

      {/* 2-col grid: customer + return info */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 space-y-5">

          {/* Return reason */}
          <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100"
              style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
              <FileText className="w-4 h-4 text-brand-orange" />
              <h3 className="font-display font-black text-charcoal-950">Return Reason</h3>
            </div>
            <div className="p-5">
              <p className="text-sm text-charcoal-800 leading-relaxed bg-amber-50 rounded-xl p-4 border border-amber-100">
                {ret.reason || <span className="text-gray-300 italic">No reason provided</span>}
              </p>
            </div>
          </div>

          {/* Ordered items */}
          <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100"
              style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
              <Package className="w-4 h-4 text-brand-blue" />
              <h3 className="font-display font-black text-charcoal-950">Return Items</h3>
            </div>
            <div className="p-4 space-y-2.5">
              {ret.items?.map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-silk-warm rounded-2xl border border-gray-100">
                  {item.imageUrl && (
                    <img src={item.imageUrl} alt={item.title} className="w-12 h-14 object-cover rounded-xl shrink-0"
                      onError={e => { e.target.style.display='none'; }} />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-charcoal-900 line-clamp-1">{item.title}</p>
                    <p className="text-xs text-gray-400">Qty: {item.quantity} × ₹{item.price?.toLocaleString('en-IN')}</p>
                  </div>
                  <p className="font-black text-sm shrink-0">₹{(item.price * item.quantity).toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">

          {/* Customer info */}
          <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100"
              style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
              <Phone className="w-4 h-4 text-brand-green" />
              <h3 className="font-display font-black text-charcoal-950">Customer</h3>
            </div>
            <div className="p-5 space-y-2.5 text-sm">
              {[
                ['Name',    ret.customerInfo?.name],
                ['Email',   ret.customerInfo?.email],
                ['Phone',   ret.customerInfo?.phone || '—'],
                ['City',    ret.customerInfo?.city],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-2">
                  <span className="text-gray-400 font-medium w-12 shrink-0">{k}:</span>
                  <span className="font-semibold text-charcoal-800">{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Admin Edit — status, shipping, notes */}
          <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100"
              style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-brand-violet" />
                <h3 className="font-display font-black text-charcoal-950">Shipping & Status</h3>
              </div>
              {!editMode ? (
                <button onClick={() => setEditMode(true)}
                  className="flex items-center gap-1.5 text-xs font-bold text-brand-blue hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors">
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
              ) : (
                <div className="flex gap-1.5">
                  <button onClick={() => setEditMode(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={saveEdit} disabled={updating}
                    className="flex items-center gap-1.5 text-xs font-bold text-white px-2.5 py-1.5 rounded-lg"
                    style={{ background:'linear-gradient(135deg,#39B54A,#0071BC)' }}>
                    {updating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />} Save
                  </button>
                </div>
              )}
            </div>
            <div className="p-5 space-y-3">
              {editMode ? (
                <>
                  <div>
                    <label className="text-xs text-gray-400 font-bold mb-1 block uppercase">Return Status</label>
                    <div className="flex flex-wrap gap-1.5">
                      {ALL_STATUSES.map(s => {
                        const c = STATUS_CFG[s];
                        const active = editData.returnStatus === s;
                        return (
                          <button key={s} onClick={() => setEditData(p=>({...p,returnStatus:s}))}
                            className="px-2.5 py-1 rounded-full text-[11px] font-bold border-2 transition-all"
                            style={active ? { background:c.bg, color:c.text, borderColor:c.border } : { borderColor:'#e5e7eb', color:'#9ca3af' }}>
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-bold mb-1 block uppercase">Courier</label>
                    <input value={editData.courierName}
                      onChange={e => setEditData(p=>({...p,courierName:e.target.value}))}
                      className="input-field text-sm" placeholder="e.g. BlueDart" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-bold mb-1 block uppercase">Tracking #</label>
                    <input value={editData.trackingNumber}
                      onChange={e => setEditData(p=>({...p,trackingNumber:e.target.value}))}
                      className="input-field text-sm" placeholder="Tracking ID" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-bold mb-1 block uppercase">Refund Amount (₹)</label>
                    <input type="number" value={editData.refundAmount}
                      onChange={e => setEditData(p=>({...p,refundAmount:Number(e.target.value)}))}
                      className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-bold mb-1 block uppercase">Admin Notes</label>
                    <textarea value={editData.adminNotes} rows={3}
                      onChange={e => setEditData(p=>({...p,adminNotes:e.target.value}))}
                      className="input-field text-sm resize-none" placeholder="Internal notes…" />
                  </div>
                </>
              ) : (
                <div className="space-y-2 text-sm">
                  {[
                    ['Status',   STATUS_CFG[ret.returnStatus]?.label || ret.returnStatus],
                    ['Courier',  ret.courierName    || '—'],
                    ['Tracking', ret.trackingNumber || '—'],
                    ['Refund',   ret.refundAmount ? `₹${ret.refundAmount.toLocaleString('en-IN')}` : '—'],
                  ].map(([k,v]) => (
                    <div key={k} className="flex gap-2">
                      <span className="text-gray-400 font-medium w-16 shrink-0">{k}:</span>
                      <span className="font-semibold text-charcoal-800">{v}</span>
                    </div>
                  ))}
                  {ret.adminNotes && (
                    <div className="bg-amber-50 rounded-xl p-3 text-xs text-amber-800 border border-amber-100 mt-2">
                      <strong>Notes:</strong> {ret.adminNotes}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Returns List ─────────────────────────────────────────────────────────────
export default function AdminReturns() {
  const { addToast } = useToast();
  const [returns, setReturns]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [filterStatus, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const fetchReturns = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/returns');
      setReturns(data);
    } catch { addToast('Failed to load returns', 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchReturns(); }, [fetchReturns]);

  const updateReturn = async (id, updates) => {
    setUpdating(true);
    try {
      const { data } = await API.put(`/returns/${id}`, updates);
      setReturns(prev => prev.map(r => r._id === id ? data : r));
      if (selected?._id === id) setSelected(data);
      addToast('Return updated', 'success');
    } catch { addToast('Update failed', 'error'); }
    finally { setUpdating(false); }
  };

  if (selected) return (
    <ReturnDetailPage
      ret={selected}
      onBack={() => setSelected(null)}
      onUpdate={updateReturn}
      updating={updating}
    />
  );

  const filtered = returns.filter(r => {
    const matchSearch = r.returnId?.toLowerCase().includes(search.toLowerCase()) ||
      r.orderNumber?.toLowerCase().includes(search.toLowerCase()) ||
      r.customerInfo?.name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || r.returnStatus === filterStatus;
    return matchSearch && matchStatus;
  });

  const counts = returns.reduce((a,r) => { a[r.returnStatus]=(a[r.returnStatus]||0)+1; return a; }, {});

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950 flex items-center gap-2">
            <RotateCcw className="w-6 h-6" style={{ color:'#F47920' }} /> Returns Portal
          </h2>
          <p className="text-sm text-gray-400">{returns.length} return requests · Watch videos before deciding</p>
        </div>
        <button onClick={fetchReturns}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-gray-200 text-sm font-semibold text-charcoal-700 hover:border-brand-blue hover:text-brand-blue transition-all w-fit">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {[{ k:'all', label:'All', count:returns.length },
          ...Object.entries(counts).map(([k,v]) => ({ k, label:STATUS_CFG[k]?.label||k, count:v }))
        ].map(item => {
          const cfg    = STATUS_CFG[item.k];
          const active = filterStatus === item.k;
          return (
            <button key={item.k} onClick={() => setFilter(item.k)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border-2 transition-all ${active?'shadow-sm scale-105':'bg-white hover:shadow-sm'}`}
              style={active && cfg ? { background:cfg.bg, color:cfg.text, borderColor:cfg.border }
                : active ? { background:'linear-gradient(135deg,#E8272A,#8B2FC9)', color:'#fff', borderColor:'transparent' }
                : { borderColor:'#e5e7eb', color:'#6b7280' }}>
              {cfg && <span className="w-1.5 h-1.5 rounded-full" style={{ background:cfg.dot }} />}
              {item.label}
              <span className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-black ${active?'bg-black/10':'bg-gray-100'}`}>
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search return ID, order # or customer…" className="input-field pl-10" />
        {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"><X className="w-4 h-4" /></button>}
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 flex justify-center shadow-card">
          <Loader2 className="w-8 h-8 animate-spin text-brand-violet" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-card overflow-hidden border border-gray-50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
                <tr className="border-b border-gray-100">
                  {['Return ID','Order','Customer','Amount','Status','Videos','Decision','Actions'].map(h => (
                    <th key={h} className="px-4 py-3.5 text-left text-xs font-black text-charcoal-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-gray-300 text-sm">
                      <RotateCcw className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                      No returns found.
                    </td>
                  </tr>
                ) : filtered.map(ret => {
                  const cfg = STATUS_CFG[ret.returnStatus] || STATUS_CFG.pending;
                  const hasVideos = ret.unboxingVideo && ret.conditionVideo;
                  return (
                    <tr key={ret._id} className="hover:bg-silk-cream transition-colors cursor-pointer" onClick={() => setSelected(ret)}>
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-xs font-bold text-charcoal-700">{ret.returnId}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-xs font-bold text-brand-blue">{ret.orderNumber}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-charcoal-900">{ret.customerInfo?.name}</p>
                        <p className="text-xs text-gray-400">{ret.customerInfo?.phone || ret.customerInfo?.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-black text-charcoal-950">₹{(ret.refundAmount||ret.totalAmount)?.toLocaleString('en-IN')}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
                          style={{ background:cfg.bg, color:cfg.text, borderColor:cfg.border }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background:cfg.dot }} />
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {hasVideos ? (
                          <span className="flex items-center gap-1 text-xs font-bold text-brand-green">
                            <Video className="w-3.5 h-3.5" /> 2 videos
                          </span>
                        ) : (
                          <span className="text-xs text-gray-300 font-medium">Missing</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {ret.adminAction === 'accepted' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                            <CheckCircle className="w-3 h-3" /> Accepted
                          </span>
                        )}
                        {ret.adminAction === 'rejected' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-red bg-red-100 px-2 py-0.5 rounded-full">
                            <XCircle className="w-3 h-3" /> Rejected
                          </span>
                        )}
                        {!ret.adminAction && (
                          <span className="text-xs text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-full">Pending</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                        <button onClick={() => setSelected(ret)}
                          className="p-2 rounded-xl hover:bg-blue-50 text-blue-400 hover:text-blue-600 transition-colors">
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
