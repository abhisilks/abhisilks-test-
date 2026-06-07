// client/src/pages/admin/AdminMedia.jsx
// Media pipeline approval queue + campaign history for the AI-OS
import React, { useState, useEffect } from 'react';
import {
  Film, CheckCircle, XCircle, Clock, Instagram,
  Youtube, MessageCircle, Eye, Loader2, RefreshCw,
  TrendingUp, Plus, Filter, ExternalLink, AlertCircle
} from 'lucide-react';
import API from '../../api/axios';
import { useToast } from '../../context/ToastContext';

const STATUS_CONFIG = {
  draft:            { label:'Draft',            color:'bg-gray-100 text-gray-600' },
  generating:       { label:'Generating…',      color:'bg-blue-100 text-blue-700' },
  qc_pending:       { label:'QC Pending',       color:'bg-amber-100 text-amber-700' },
  qc_failed:        { label:'QC Failed',        color:'bg-red-100 text-red-700' },
  approval_pending: { label:'Needs Approval',   color:'bg-purple-100 text-purple-700' },
  approved:         { label:'Approved',         color:'bg-green-100 text-green-700' },
  posted:           { label:'Posted',           color:'bg-emerald-100 text-emerald-700' },
  failed:           { label:'Failed',           color:'bg-red-200 text-red-800' },
};

const PLATFORM_ICON = {
  instagram: Instagram,
  youtube:   Youtube,
  whatsapp:  MessageCircle,
  all:       Film,
};

function CampaignCard({ campaign, onApprove, onReject, approving }) {
  const [expanded, setExpanded] = useState(false);
  const status   = STATUS_CONFIG[campaign.status] || STATUS_CONFIG.draft;
  const PlatIcon = PLATFORM_ICON[campaign.platform] || Film;
  const needsApproval = campaign.status === 'approval_pending';

  return (
    <div className={`card p-5 space-y-4 ${needsApproval ? 'ring-2 ring-purple-300' : ''}`}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <PlatIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-charcoal-950 text-sm">
              {campaign.productId?.title || 'Product Campaign'}
            </p>
            <p className="text-xs text-gray-400">
              {campaign.weaverId?.name || 'Unknown weaver'} · {campaign.type} · {campaign.language?.toUpperCase()}
            </p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${status.color}`}>
          {status.label}
        </span>
      </div>

      {campaign.hook && (
        <div className="bg-silk-cream rounded-xl p-3">
          <p className="text-xs text-gray-400 font-semibold mb-1">HOOK (first 3 sec)</p>
          <p className="text-sm font-semibold text-charcoal-800">"{campaign.hook}"</p>
        </div>
      )}

      {expanded && (
        <>
          {campaign.script && (
            <div className="bg-silk-cream rounded-xl p-3">
              <p className="text-xs text-gray-400 font-semibold mb-1">SCRIPT</p>
              <p className="text-sm text-charcoal-700 leading-relaxed whitespace-pre-wrap">{campaign.script}</p>
            </div>
          )}
          {campaign.caption && (
            <div className="bg-silk-cream rounded-xl p-3">
              <p className="text-xs text-gray-400 font-semibold mb-1">CAPTION</p>
              <p className="text-sm text-charcoal-700">{campaign.caption}</p>
            </div>
          )}
          {campaign.hashtags?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {campaign.hashtags.map(h => (
                <span key={h} className="text-xs text-blue-600 font-medium">#{h}</span>
              ))}
            </div>
          )}
          {campaign.qcNotes && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
              <p className="text-xs font-bold text-amber-700 mb-1">QC Notes</p>
              <p className="text-xs text-amber-700">{campaign.qcNotes}</p>
            </div>
          )}
          {campaign.rejectedReason && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3">
              <p className="text-xs font-bold text-red-700 mb-1">Rejection Reason</p>
              <p className="text-xs text-red-700">{campaign.rejectedReason}</p>
            </div>
          )}
          {/* Analytics */}
          {campaign.status === 'posted' && (
            <div className="grid grid-cols-4 gap-2">
              {[['Views',campaign.views],['Likes',campaign.likes],['Shares',campaign.shares],['Saves',campaign.saves]].map(([k,v]) => (
                <div key={k} className="bg-white rounded-xl p-2 text-center border border-gray-100">
                  <p className="text-lg font-black text-charcoal-950">{v || 0}</p>
                  <p className="text-[10px] text-gray-400 font-medium">{k}</p>
                </div>
              ))}
            </div>
          )}
          {campaign.postUrl && (
            <a href={campaign.postUrl} target="_blank" rel="noreferrer"
              className="flex items-center gap-2 text-xs text-blue-600 font-semibold hover:underline">
              <ExternalLink className="w-3 h-3" /> View Post
            </a>
          )}
        </>
      )}

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-100">
        <button onClick={() => setExpanded(p => !p)}
          className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-charcoal-800 transition-colors">
          <Eye className="w-3.5 h-3.5" />
          {expanded ? 'Show less' : 'Show details'}
        </button>

        {needsApproval && (
          <div className="flex gap-2">
            <button onClick={() => onReject(campaign._id)}
              disabled={approving === campaign._id}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 text-red-600 text-xs font-bold border border-red-200 hover:bg-red-100 transition-colors">
              <XCircle className="w-3.5 h-3.5" /> Reject
            </button>
            <button onClick={() => onApprove(campaign._id)}
              disabled={approving === campaign._id}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-500 text-white text-xs font-bold hover:bg-green-600 transition-colors">
              {approving === campaign._id
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <CheckCircle className="w-3.5 h-3.5" />}
              Approve
            </button>
          </div>
        )}

        <span className="text-[10px] text-gray-400 ml-auto">
          {new Date(campaign.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short' })}
        </span>
      </div>
    </div>
  );
}

export default function AdminMedia() {
  const { addToast } = useToast();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState('all');
  const [approving, setApproving] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      // Try automation endpoint first (returns approval queue)
      const { data } = await API.get('/automation/media/pending-approval');
      // Also fetch all campaigns for full view
      setCampaigns(data || []);
    } catch {
      setCampaigns([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (id) => {
    setApproving(id);
    try {
      await API.post(`/automation/media/${id}/approve`);
      addToast('Campaign approved! Ready to post.', 'success');
      load();
    } catch { addToast('Approval failed', 'error'); }
    finally { setApproving(''); }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Rejection reason (optional):') ?? '';
    setApproving(id);
    try {
      await API.post(`/automation/media/${id}/reject`, { reason });
      addToast('Campaign rejected and queued for regeneration', 'info');
      load();
    } catch { addToast('Action failed', 'error'); }
    finally { setApproving(''); }
  };

  const pending  = campaigns.filter(c => c.status === 'approval_pending');
  const rest     = campaigns.filter(c => c.status !== 'approval_pending');
  const filtered = filter === 'all' ? [...pending, ...rest]
    : campaigns.filter(c => c.status === filter);

  const FILTERS = [
    { key:'all',              label:`All (${campaigns.length})` },
    { key:'approval_pending', label:`Needs Approval (${pending.length})` },
    { key:'posted',           label:'Posted' },
    { key:'qc_failed',        label:'QC Failed' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-charcoal-950">Media Pipeline</h1>
          <p className="text-sm text-gray-400 mt-0.5">AI-generated content approval queue</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-charcoal-700 hover:bg-gray-50 transition-colors">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label:'Pending Approval', value: pending.length, color:'text-purple-600', bg:'bg-purple-50', icon: Clock },
          { label:'Posted', value: campaigns.filter(c=>c.status==='posted').length, color:'text-green-600', bg:'bg-green-50', icon: CheckCircle },
          { label:'QC Failed', value: campaigns.filter(c=>c.status==='qc_failed').length, color:'text-red-600', bg:'bg-red-50', icon: XCircle },
          { label:'Total Campaigns', value: campaigns.length, color:'text-blue-600', bg:'bg-blue-50', icon: Film },
        ].map(({ label, value, color, bg, icon: Icon }) => (
          <div key={label} className={`${bg} rounded-2xl p-4`}>
            <Icon className={`w-5 h-5 ${color} mb-2`} />
            <p className={`text-2xl font-black ${color}`}>{value}</p>
            <p className="text-xs text-gray-500 font-medium mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Pending approval alert */}
      {pending.length > 0 && (
        <div className="bg-purple-50 border-2 border-purple-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-purple-800">{pending.length} campaign{pending.length > 1 ? 's' : ''} waiting for your approval</p>
            <p className="text-sm text-purple-600 mt-0.5">Review and approve before the AI can post to social media.</p>
          </div>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide">
        {FILTERS.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`shrink-0 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              filter === f.key
                ? 'text-white shadow-btn'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
            style={filter === f.key ? { background:'linear-gradient(135deg,#E8272A,#8B2FC9)' } : {}}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Campaign list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-brand-red" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <Film className="w-10 h-10 mx-auto text-gray-300" />
          <p className="text-gray-400 font-semibold">
            {filter === 'approval_pending' ? 'No campaigns pending approval' : 'No campaigns found'}
          </p>
          <p className="text-sm text-gray-400">
            The AI media pipeline will populate this queue automatically when it generates content.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(c => (
            <CampaignCard
              key={c._id}
              campaign={c}
              onApprove={handleApprove}
              onReject={handleReject}
              approving={approving}
            />
          ))}
        </div>
      )}
    </div>
  );
}
