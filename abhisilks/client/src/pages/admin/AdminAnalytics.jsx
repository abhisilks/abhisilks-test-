// client/src/pages/admin/AdminAnalytics.jsx
// Sales + social media analytics — revenue trend, campaign performance.
import React, { useState, useEffect } from 'react';
import { TrendingUp, Eye, Heart, Share2, Loader2, RefreshCw, Film } from 'lucide-react';
import API from '../../api/axios';

export default function AdminAnalytics() {
  const [stats,     setStats]     = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [loading,   setLoading]   = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [statsRes, campaignsRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/automation/media/pending-approval').catch(() => ({ data: [] })),
      ]);
      setStats(statsRes.data);
      setCampaigns(campaignsRes.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <div className="flex items-center justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-brand-red" /></div>;

  const maxRev = Math.max(...(stats?.last7Days || []).map(d => d.revenue), 1);
  const BAR_COLORS = ['#E8272A','#F47920','#FFC20E','#39B54A','#0071BC','#2E3192','#8B2FC9'];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950">Analytics</h2>
          <p className="text-sm text-gray-400">Sales performance · Social media · Campaigns</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Revenue chart */}
      <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-100">
        <h3 className="font-display font-black text-charcoal-950 mb-5">Revenue — Last 7 Days</h3>
        <div className="flex items-end gap-2 h-40">
          {(stats?.last7Days || []).map((day, i) => {
            const h = Math.max((day.revenue / maxRev) * 140, 4);
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group/bar">
                <span className="text-[10px] text-gray-400 font-semibold opacity-0 group-hover/bar:opacity-100 transition-opacity">
                  {day.revenue > 0 ? `₹${(day.revenue/1000).toFixed(0)}k` : ''}
                </span>
                <div className="w-full rounded-t-xl transition-all" style={{ height: `${h}px`, background: `linear-gradient(180deg,${BAR_COLORS[i]},${BAR_COLORS[i]}88)` }}
                  title={`${day.date}: ₹${day.revenue.toLocaleString('en-IN')} · ${day.orders} orders`} />
                <span className="text-[10px] text-gray-400">{day.date}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue',  val: `₹${((stats?.totalRevenue||0)/1000).toFixed(1)}K`, icon: TrendingUp, color:'#E8272A' },
          { label: 'Orders',         val: stats?.totalOrders || 0,                           icon: Film,       color:'#0071BC' },
          { label: 'Customers',      val: stats?.totalUsers  || 0,                           icon: Eye,        color:'#8B2FC9' },
          { label: 'Pending Returns',val: stats?.pendingReturns || 0,                        icon: RefreshCw,  color:'#F47920' },
        ].map(m => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-card">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2" style={{ background: m.color + '22' }}>
                <Icon className="w-4 h-4" style={{ color: m.color }} />
              </div>
              <p className="text-xl font-black font-display text-charcoal-950">{m.val}</p>
              <p className="text-xs text-gray-400 mt-0.5">{m.label}</p>
            </div>
          );
        })}
      </div>

      {/* Campaign analytics */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
        <h3 className="font-display font-black text-charcoal-950 mb-4">Pending Media Campaigns</h3>
        {campaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <Film className="w-10 h-10 text-gray-200" />
            <p className="text-sm text-gray-400">No campaigns pending approval</p>
          </div>
        ) : (
          <div className="space-y-3">
            {campaigns.slice(0, 10).map(c => (
              <div key={c._id} className="flex items-center gap-3 p-3 bg-silk-warm rounded-xl">
                {c.thumbnailPath ? (
                  <img src={c.thumbnailPath} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-gray-200 flex items-center justify-center shrink-0">
                    <Film className="w-5 h-5 text-gray-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-charcoal-900 truncate">{c.productId?.title || 'Unknown product'}</p>
                  <p className="text-xs text-gray-400 capitalize">{c.type} · {c.platform}</p>
                </div>
                <div className="flex gap-3 text-xs text-gray-400 shrink-0">
                  <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{c.views || 0}</span>
                  <span className="flex items-center gap-1"><Heart className="w-3 h-3" />{c.likes || 0}</span>
                  <span className="flex items-center gap-1"><Share2 className="w-3 h-3" />{c.shares || 0}</span>
                </div>
                <span className={`badge text-xs capitalize ${c.status === 'approval_pending' ? 'bg-amber-100 text-amber-700' : c.status === 'posted' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
