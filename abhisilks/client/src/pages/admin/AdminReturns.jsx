/**
 * AdminReturns.jsx — UPGRADED
 *
 * Fetches real returns from API (not localStorage).
 * Admin can view unboxing + condition videos directly.
 * Accept / Reject with admin notes → instant Socket.io notification to user.
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  Package, RefreshCw, Search, X, Loader2, CheckCircle,
  AlertCircle, Eye, RotateCcw, ArrowLeft, Phone, MapPin,
  Calendar, IndianRupee, FileText, Video, Play, ThumbsUp,
  ThumbsDown, Clock, ChevronDown
} from 'lucide-react';
import API from '../../api/axios';
import { useToast } from '../../context/ToastContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_CFG = {
  pending:          { bg:'#EFF6FF', text:'#1D4ED8', border:'#BFDBFE', dot:'#3B82F6',  label:'Pending Review' },
  under_review:     { bg:'#FFFBEB', text:'#92400E', border:'#FDE68A', dot:'#F59E0B',  label:'Under Review' },
  approved:         { bg:'#ECFDF5', text:'#065F46', border:'#A7F3D0', dot:'#39B54A',  label:'Approved' },
  rejected:         { bg:'#FEF2F2', text:'#991B1B', border:'#FECACA', dot:'#E8272A',  label:'Rejected' },
  pickup_scheduled: { bg:'#F5F3FF', text:'#5B21B6', border:'#DDD6FE', dot:'#8B2FC9',  label:'Pickup Scheduled' },
  refunded:         { bg:'#D1FAE5', text:'#064E3B', border:'#6EE7B7', dot:'#10B981',  label:'Refunded' },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CFG[status] || STATUS_CFG.pending;
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
      style={{ background: cfg.bg, color: cfg.text, borderColor: cfg.border }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

function VideoPlayer({ url, label }) {
  const [open, setOpen] = useState(false);
  if (!url) return <span className="text-xs text-gray-300 italic">No video</span>;

  const fullUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
      >
        <Play className="w-3.5 h-3.5" /> {label}
      </button>

      {open && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}>
          <div className="bg-black rounded-2xl overflow-hidden max-w-2xl w-full shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 bg-gray-900">
              <p className="text-sm font-bold text-white flex items-center gap-2">
                <Video className="w-4 h-4 text-blue-400" /> {label}
              </p>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <video
              src={fullUrl}
              controls
              autoPlay
              className="w-full max-h-[70vh] bg-black"
            >
              Your browser does not support the video tag.
            </video>
          </div>
        </div>
      )}
    </>
  );
}

export default function AdminReturns() {
  const { addToast } = useToast();
  const [returns, setReturns]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selected, setSelected] = useState(null);
  const [saving, setSaving]     = useState(false);

  // Action form state
  const [actionData, setActionData] = useState({
    adminAction: '',
    adminNotes:  '',
    returnStatus: '',
  });

  const fetchReturns = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/returns');
      setReturns(data);
    } catch { addToast('Failed to load returns', 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchReturns(); }, [fetchReturns]);

  const openDetail = (ret) => {
    setSelected(ret);
    setActionData({ adminAction: ret.adminAction || '', adminNotes: ret.adminNotes || '', returnStatus: ret.returnStatus });
  };

  const closeDetail = () => { setSelected(null); setActionData({ adminAction:'', adminNotes:'', returnStatus:'' }); };

  const handleAction = async (action) => {
    if (!selected) return;
    if (action === 'rejected' && !actionData.adminNotes.trim()) {
      addToast('Please provide a reason for rejection', 'error'); return;
    }
    setSaving(true);
    try {
      await API.put(`/returns/${selected._id}`, {
        adminAction: action,
        adminNotes:  actionData.adminNotes,
      });
      addToast(
        action === 'accepted' ? '✅ Return accepted — user notified!' : '❌ Return rejected — user notified!',
        action === 'accepted' ? 'success' : 'error'
      );
      await fetchReturns();
      closeDetail();
    } catch (err) {
      addToast(err?.response?.data?.message || 'Action failed', 'error');
    } finally { setSaving(false); }
  };

  const handleStatusUpdate = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await API.put(`/returns/${selected._id}`, { returnStatus: actionData.returnStatus });
      addToast('Status updated', 'success');
      await fetchReturns();
      closeDetail();
    } catch (err) {
      addToast(err?.response?.data?.message || 'Update failed', 'error');
    } finally { setSaving(false); }
  };

  // Filter
  const filtered = returns.filter(r => {
    const matchSearch = !search ||
      r.orderNumber?.toLowerCase().includes(search.toLowerCase()) ||
      r.customerInfo?.name?.toLowerCase().includes(search.toLowerCase()) ||
      r.returnId?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || r.returnStatus === filterStatus;
    return matchSearch && matchStatus;
  });

  const pendingCount = returns.filter(r => r.returnStatus === 'pending').length;

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950 flex items-center gap-2">
            Returns Management
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-black bg-red-100 text-red-600">
                {pendingCount} pending
              </span>
            )}
          </h2>
          <p className="text-sm text-gray-400">{returns.length} total returns</p>
        </div>
        <button onClick={fetchReturns} disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by order, customer, return ID…"
            className="input-field pl-9 text-sm"
          />
        </div>
        <select
          value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="input-field text-sm w-full sm:w-48"
        >
          <option value="all">All Statuses</option>
          {Object.entries(STATUS_CFG).map(([val, cfg]) => (
            <option key={val} value={val}>{cfg.label}</option>
          ))}
        </select>
      </div>

      {/* Table / Cards */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-brand-violet" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl shadow-card border border-gray-50">
          <RotateCcw className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 font-semibold">No returns found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(ret => (
            <div key={ret._id}
              className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => openDetail(ret)}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center shrink-0">
                    <RotateCcw className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="font-mono font-bold text-charcoal-950 text-sm">{ret.returnId}</p>
                    <p className="text-xs text-gray-400">
                      Order: <span className="font-semibold text-charcoal-700">{ret.orderNumber}</span>
                      {' · '}{ret.customerInfo?.name}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-1 max-w-xs">{ret.reason}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {/* Video indicators */}
                  <div className="flex items-center gap-1.5">
                    <span title="Unboxing video" className={`w-6 h-6 rounded-lg flex items-center justify-center ${ret.unboxingVideo ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-300'}`}>
                      <Video className="w-3.5 h-3.5" />
                    </span>
                    <span title="Condition video" className={`w-6 h-6 rounded-lg flex items-center justify-center ${ret.conditionVideo ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-300'}`}>
                      <Play className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <StatusBadge status={ret.returnStatus} />

                  <span className="font-black text-charcoal-950 text-sm">
                    ₹{ret.refundAmount?.toLocaleString('en-IN')}
                  </span>

                  <span className="text-xs text-gray-400">
                    {new Date(ret.createdAt).toLocaleDateString('en-IN', { dateStyle: 'short' })}
                  </span>
                </div>
              </div>

              {/* Quick action if pending */}
              {ret.returnStatus === 'pending' && (
                <div className="px-5 py-3 bg-amber-50 border-t border-amber-100 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold text-amber-700">Awaiting review — click to view videos and take action</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Detail Modal ───────────────────────────────────────────────────────── */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto admin-scroll animate-scale-in">

            {/* Modal header */}
            <div className="sticky top-0 bg-white z-10 border-b border-gray-100">
              <div className="h-1 rainbow-bar" />
              <div className="flex items-center justify-between px-6 py-4">
                <div>
                  <h3 className="font-display text-lg font-black text-charcoal-950">{selected.returnId}</h3>
                  <p className="text-xs text-gray-400">Order {selected.orderNumber} · {selected.customerInfo?.name}</p>
                </div>
                <button onClick={closeDetail} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">

              {/* Status + amount */}
              <div className="flex items-center justify-between flex-wrap gap-3">
                <StatusBadge status={selected.returnStatus} />
                <span className="font-black text-charcoal-950 text-lg">
                  ₹{selected.refundAmount?.toLocaleString('en-IN')}
                </span>
              </div>

              {/* Customer info */}
              <div className="bg-silk-warm rounded-2xl p-4 space-y-2">
                <p className="text-xs font-black text-gray-400 uppercase mb-2">Customer Details</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  <p className="flex items-center gap-2 text-charcoal-700">
                    <Package className="w-3.5 h-3.5 text-gray-400" /> {selected.customerInfo?.name}
                  </p>
                  {selected.customerInfo?.phone && (
                    <p className="flex items-center gap-2 text-charcoal-700">
                      <Phone className="w-3.5 h-3.5 text-gray-400" /> {selected.customerInfo.phone}
                    </p>
                  )}
                  {selected.customerInfo?.address && (
                    <p className="flex items-center gap-2 text-charcoal-700 sm:col-span-2">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      {[selected.customerInfo.address, selected.customerInfo.city, selected.customerInfo.state, selected.customerInfo.pincode].filter(Boolean).join(', ')}
                    </p>
                  )}
                  <p className="flex items-center gap-2 text-gray-400">
                    <Calendar className="w-3.5 h-3.5" /> {new Date(selected.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Return reason */}
              <div>
                <p className="text-xs font-black text-gray-400 uppercase mb-2 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" /> Return Reason
                </p>
                <div className="bg-gray-50 rounded-xl p-4 text-sm text-charcoal-700 leading-relaxed">
                  {selected.reason}
                </div>
              </div>

              {/* Videos section */}
              <div>
                <p className="text-xs font-black text-gray-400 uppercase mb-3 flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5" /> Evidence Videos
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-xs font-bold text-charcoal-700 mb-2">📦 Unboxing Video</p>
                    <p className="text-xs text-gray-400 mb-3">Recorded at time of delivery — shows sealed package being opened</p>
                    <VideoPlayer url={selected.unboxingVideo} label="Watch Unboxing" />
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-xs font-bold text-charcoal-700 mb-2">🔍 Condition Video</p>
                    <p className="text-xs text-gray-400 mb-3">Recorded at return request — shows current product condition</p>
                    <VideoPlayer url={selected.conditionVideo} label="Watch Condition" />
                  </div>
                </div>
              </div>

              {/* Order items */}
              <div>
                <p className="text-xs font-black text-gray-400 uppercase mb-2">Order Items</p>
                <div className="space-y-2">
                  {selected.items?.map((item, i) => (
                    <div key={i} className="flex items-center gap-3 bg-silk-warm rounded-xl px-3 py-2.5">
                      {item.imageUrl && (
                        <img src={item.imageUrl} alt="" className="w-9 h-11 object-cover rounded-lg shrink-0"
                          onError={e => e.target.style.display='none'} />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-charcoal-800 truncate">{item.title}</p>
                        <p className="text-xs text-gray-400">×{item.quantity}</p>
                      </div>
                      <p className="text-sm font-bold text-charcoal-950">₹{item.price?.toLocaleString('en-IN')}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin action panel */}
              {!['approved','rejected'].includes(selected.returnStatus) ? (
                <div className="border-2 border-dashed border-gray-200 rounded-2xl p-5 space-y-4">
                  <p className="text-sm font-black text-charcoal-950">Take Action</p>

                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase mb-1.5 block">Admin Notes</label>
                    <textarea
                      value={actionData.adminNotes}
                      onChange={e => setActionData(p => ({ ...p, adminNotes: e.target.value }))}
                      rows={3}
                      className="input-field resize-none text-sm"
                      placeholder="Add notes for the customer (required for rejection)…"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => handleAction('rejected')}
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-red-200 bg-red-50 text-red-700 font-bold text-sm hover:bg-red-100 transition-colors disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ThumbsDown className="w-4 h-4" />}
                      Reject Return
                    </button>
                    <button
                      onClick={() => handleAction('accepted')}
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-white font-bold text-sm transition-all disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg,#39B54A,#0071BC)' }}
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ThumbsUp className="w-4 h-4" />}
                      Accept Return
                    </button>
                  </div>

                  <p className="text-xs text-center text-gray-400">
                    Customer will receive an instant notification via the app.
                  </p>
                </div>
              ) : (
                <div className={`rounded-2xl p-4 flex items-start gap-3 ${
                  selected.returnStatus === 'approved' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                }`}>
                  {selected.returnStatus === 'approved'
                    ? <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                    : <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  }
                  <div>
                    <p className={`text-sm font-bold ${selected.returnStatus === 'approved' ? 'text-green-700' : 'text-red-700'}`}>
                      Return {selected.returnStatus === 'approved' ? 'Accepted' : 'Rejected'}
                    </p>
                    {selected.adminNotes && (
                      <p className="text-xs text-gray-600 mt-1">{selected.adminNotes}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Status update (for logistics tracking after accept) */}
              {selected.returnStatus === 'approved' && (
                <div className="space-y-3">
                  <p className="text-xs font-black text-gray-400 uppercase">Update Status</p>
                  <div className="flex gap-3">
                    <select
                      value={actionData.returnStatus}
                      onChange={e => setActionData(p => ({ ...p, returnStatus: e.target.value }))}
                      className="input-field text-sm flex-1"
                    >
                      {Object.entries(STATUS_CFG).map(([val, cfg]) => (
                        <option key={val} value={val}>{cfg.label}</option>
                      ))}
                    </select>
                    <button onClick={handleStatusUpdate} disabled={saving}
                      className="px-5 py-2.5 rounded-xl text-white text-sm font-bold transition-all disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg,#0071BC,#2E3192)' }}>
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update'}
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
