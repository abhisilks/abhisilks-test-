// OwnerCreative.jsx — /owner/creative: content pipeline, ambassador, n8n status
import React, { useState, useEffect } from 'react';
import { Film, RefreshCw, Mic, Grid, Link2, CheckCircle, XCircle } from 'lucide-react';
import api from '../../api/axios';

const STATUS_COLOR = {
  approval_pending: 'text-yellow-400',
  approved:         'text-blue-400',
  generating:       'text-purple-400',
  posting:          'text-purple-400',
  posted:           'text-green-400',
  post_failed:      'text-red-400',
  rejected:         'text-gray-500',
  failed:           'text-red-400',
};

const STATUS_LABEL = {
  approval_pending: '⏳ Awaiting approval',
  approved:         '✅ Approved',
  generating:       '⚙️ Generating…',
  posting:          '📤 Posting…',
  posted:           '✅ Posted',
  post_failed:      '❌ Post failed',
  rejected:         '🚫 Rejected',
  failed:           '❌ Failed',
};

const PLATFORMS = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'youtube',   label: 'YouTube' },
  { key: 'facebook',  label: 'Facebook' },
];

export default function OwnerCreative() {
  const [campaigns,  setCampaigns]  = useState([]);
  const [ambassador, setAmbassador] = useState(null);
  const [n8nStatus,  setN8nStatus]  = useState({});
  const [loading,    setLoading]    = useState(true);
  const [viewMode,   setViewMode]   = useState('queue'); // queue | grid
  const [filter,     setFilter]     = useState('all');

  async function load() {
    setLoading(true);
    try {
      const [campsRes, ambRes] = await Promise.all([
        api.get('/api/campaigns?limit=50'),
        api.get('/api/talent/ambassador').catch(() => ({ data: null })),
      ]);
      setCampaigns(campsRes.data.campaigns || []);
      setAmbassador(ambRes.data);
    } finally { setLoading(false); }
  }

  async function checkN8n() {
    try {
      const { data } = await api.get('/api/v1/webhooks/n8n-status').catch(() => ({ data: {} }));
      setN8nStatus(data);
    } catch { setN8nStatus({}); }
  }

  async function retry(id) {
    await api.post(`/api/campaigns/${id}/retry`);
    load();
  }

  async function testVoice() {
    try {
      const { data } = await api.post('/api/v1/voice/test-sample');
      if (data.audioUrl) {
        const audio = new Audio(data.audioUrl);
        audio.play();
      }
    } catch { alert('Voice sample unavailable'); }
  }

  useEffect(() => { load(); checkN8n(); }, []);

  const filtered = filter === 'all' ? campaigns : campaigns.filter(c => c.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Film className="w-5 h-5 text-pink-400" /> Creative Pipeline
        </h1>
        <div className="flex gap-2">
          <button onClick={() => setViewMode(v => v === 'queue' ? 'grid' : 'queue')} className="p-2 text-gray-400 hover:text-white">
            <Grid className="w-4 h-4" />
          </button>
          <button onClick={load} className="p-2 text-gray-400 hover:text-white">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* n8n connection status */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Link2 className="w-4 h-4 text-gray-400" />
          <span className="text-sm font-semibold text-white">Platform Connections</span>
        </div>
        <div className="flex flex-wrap gap-4">
          {PLATFORMS.map(p => {
            const connected = n8nStatus[p.key] !== false;
            return (
              <div key={p.key} className="flex items-center gap-2 text-sm">
                <span className={connected ? 'text-green-400' : 'text-red-400'}>
                  {connected ? '🟢' : '🔴'}
                </span>
                <span className="text-gray-300">{p.label}</span>
                {n8nStatus[`${p.key}_lastPost`] && (
                  <span className="text-xs text-gray-600">
                    · {new Date(n8nStatus[`${p.key}_lastPost`]).toLocaleString('en-IN')}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Ambassador section */}
      {ambassador && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4 space-y-3">
          <div className="text-sm font-semibold text-white">🎭 Ambassador</div>
          <div className="flex gap-4 items-start">
            {ambassador.referenceImageUrl && (
              <img src={ambassador.referenceImageUrl} alt="Ambassador" className="w-20 h-20 rounded-xl object-cover shrink-0" />
            )}
            <div className="flex-1 space-y-2 min-w-0">
              <div className="flex items-center gap-3">
                <div>
                  <div className="text-xs text-gray-500">Face Consistency</div>
                  <div className="text-lg font-bold text-white">{ambassador.faceConsistencyScore || '—'}%</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Voice Model</div>
                  <div className={`text-sm font-semibold ${ambassador.voiceModelActive ? 'text-green-400' : 'text-yellow-400'}`}>
                    {ambassador.voiceModelActive ? '✅ Active' : '⚠️ Needs update'}
                  </div>
                </div>
                {ambassador.pendingApprovals > 0 && (
                  <div>
                    <div className="text-xs text-gray-500">Pending Mom ✓</div>
                    <div className="text-lg font-bold text-orange-400">{ambassador.pendingApprovals}</div>
                  </div>
                )}
              </div>
              <button
                onClick={testVoice}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-purple-800/40 hover:bg-purple-800/60 text-purple-300 rounded-lg transition-colors"
              >
                <Mic className="w-3 h-3" /> Test voice (5s sample)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {['all', 'approval_pending', 'generating', 'posting', 'posted', 'post_failed', 'rejected'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-colors ${
              filter === s ? 'bg-pink-700 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            {s === 'all' ? 'All' : STATUS_LABEL[s] || s}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading && <div className="text-gray-400 text-sm">Loading…</div>}

      {viewMode === 'queue' ? (
        <div className="space-y-3">
          {filtered.map(c => (
            <div key={c._id} className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <div className="flex items-start gap-3">
                {c.thumbnailPath && (
                  <img src={c.thumbnailPath} alt="" className="w-16 h-16 rounded-lg object-cover shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-semibold ${STATUS_COLOR[c.status] || 'text-gray-400'}`}>
                      {STATUS_LABEL[c.status] || c.status}
                    </span>
                    <span className="text-xs text-gray-500">{c.platform} · {c.type}</span>
                    {c.viewCount > 0 && (
                      <span className="text-xs text-gray-500">{c.viewCount.toLocaleString('en-IN')} views</span>
                    )}
                  </div>
                  <p className="text-sm text-white mt-1 line-clamp-1">{c.productId?.title || 'Product'}</p>
                  <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{c.caption}</p>
                </div>
                {c.status === 'post_failed' && (
                  <button
                    onClick={() => retry(c._id)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-yellow-700/30 text-yellow-400 hover:bg-yellow-700/50 shrink-0 transition-colors"
                  >
                    Retry
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(c => (
            <div key={c._id} className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
              {c.thumbnailPath ? (
                <img src={c.thumbnailPath} alt="" className="w-full h-32 object-cover" />
              ) : (
                <div className="w-full h-32 bg-gray-700 flex items-center justify-center">
                  <Film className="w-8 h-8 text-gray-600" />
                </div>
              )}
              <div className="p-3">
                <div className={`text-xs font-semibold ${STATUS_COLOR[c.status] || 'text-gray-400'} mb-1`}>
                  {STATUS_LABEL[c.status] || c.status}
                </div>
                <div className="text-xs text-gray-400 truncate">{c.productId?.title || 'Product'}</div>
                <div className="text-xs text-gray-600 mt-0.5">{c.platform}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-12 text-gray-600">
          <Film className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">No content in this view</p>
        </div>
      )}
    </div>
  );
}
