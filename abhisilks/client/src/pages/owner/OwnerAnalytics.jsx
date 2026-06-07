// OwnerAnalytics.jsx — /owner/analytics: business intelligence
import React, { useState, useEffect } from 'react';
import { BarChart2, TrendingUp, Users, ShoppingBag, RefreshCw } from 'lucide-react';
import api from '../../api/axios';

export default function OwnerAnalytics() {
  const [summary, setSummary]   = useState(null);
  const [period,  setPeriod]    = useState('weekly');
  const [loading, setLoading]   = useState(true);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get(`/api/analytics/summary?period=${period}`);
      setSummary(data);
    } catch { setSummary(null); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [period]);

  const topProducts  = summary?.topProducts || [];
  const revenueData  = summary?.revenueByDay || summary?.revenueByWeek || [];
  const maxRevenue   = Math.max(...revenueData.map(d => d.revenue || 0), 1);
  const competitors  = summary?.competitors || [];
  const predictions  = summary?.predictions || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-blue-400" /> Analytics
        </h1>
        <div className="flex items-center gap-2">
          {['daily', 'weekly', 'monthly'].map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                period === p ? 'bg-blue-700 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
          <button onClick={load} className="p-2 text-gray-400 hover:text-white"><RefreshCw className="w-4 h-4" /></button>
        </div>
      </div>

      {loading && <div className="text-gray-400 text-sm">Loading analytics…</div>}

      {/* Summary metrics */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard icon={<TrendingUp />} label="Revenue" value={`₹${(summary.totalRevenue || 0).toLocaleString('en-IN')}`} />
          <MetricCard icon={<ShoppingBag />} label="Orders" value={summary.totalOrders || 0} />
          <MetricCard icon={<Users />} label="Repeat Rate" value={`${summary.repeatRate || 0}%`} />
          <MetricCard icon={<BarChart2 />} label="Avg Order" value={`₹${(summary.avgOrderValue || 0).toLocaleString('en-IN')}`} />
        </div>
      )}

      {/* Revenue bar chart */}
      {revenueData.length > 0 && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
          <div className="text-sm font-semibold text-white mb-4">Revenue — {period}</div>
          <div className="flex items-end gap-1 h-36">
            {revenueData.map((d, i) => {
              const pct = ((d.revenue || 0) / maxRevenue) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                  <div className="relative flex-1 w-full flex items-end">
                    <div
                      className="w-full bg-blue-600 hover:bg-blue-500 rounded-t transition-all cursor-pointer"
                      style={{ height: `${Math.max(pct, 2)}%` }}
                      title={`₹${(d.revenue || 0).toLocaleString('en-IN')}`}
                    />
                  </div>
                  <div className="text-[9px] text-gray-600 truncate w-full text-center">{d.label || d._id}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top products */}
      {topProducts.length > 0 && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-700 text-sm font-semibold text-white">Best Sellers (Top 10)</div>
          <div className="divide-y divide-gray-700">
            {topProducts.slice(0, 10).map((p, i) => {
              const maxQty = topProducts[0]?.qty || 1;
              const pct    = Math.round(((p.qty || 0) / maxQty) * 100);
              return (
                <div key={i} className="px-4 py-3 flex items-center gap-3">
                  <span className="text-xs text-gray-600 w-5 text-right shrink-0">#{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white truncate">{p.title || p._id}</div>
                    <div className="w-full bg-gray-700 rounded-full h-1 mt-1">
                      <div className="bg-blue-500 h-1 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-white shrink-0">{p.qty || 0}</span>
                  <span className="text-xs text-gray-500 shrink-0">₹{(p.revenue || 0).toLocaleString('en-IN')}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Social metrics */}
      {summary?.social && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5 space-y-3">
          <div className="text-sm font-semibold text-white">📱 Social Performance</div>
          <div className="grid grid-cols-3 gap-4">
            {['instagram', 'youtube', 'facebook'].map(platform => {
              const s = summary.social[platform] || {};
              return (
                <div key={platform} className="text-center">
                  <div className="text-xs text-gray-500 capitalize mb-1">{platform}</div>
                  <div className="text-lg font-bold text-white">{(s.views || 0).toLocaleString('en-IN')}</div>
                  <div className="text-xs text-gray-500">views</div>
                  <div className="text-xs text-blue-400 mt-1">{s.engagementRate || 0}% eng.</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Competitor table */}
      {competitors.length > 0 && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-700 text-sm font-semibold text-white">🔍 Competitor Pricing</div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left px-4 py-2 text-gray-500 font-medium">Category</th>
                  <th className="text-right px-4 py-2 text-gray-500 font-medium">Your price</th>
                  <th className="text-right px-4 py-2 text-gray-500 font-medium">Market avg</th>
                  <th className="text-right px-4 py-2 text-gray-500 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {competitors.map((c, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2.5 text-gray-300">{c.category}</td>
                    <td className="px-4 py-2.5 text-white text-right">₹{c.ourPrice}</td>
                    <td className="px-4 py-2.5 text-gray-400 text-right">₹{c.marketAvg}</td>
                    <td className="px-4 py-2.5 text-right">
                      <span className={`px-2 py-0.5 rounded-full font-medium ${
                        c.status === 'competitive' ? 'text-green-400 bg-green-900/30'
                        : c.status === 'overpriced' ? 'text-red-400 bg-red-900/30'
                        : 'text-blue-400 bg-blue-900/30'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {summary?.competitorLastUpdated && (
            <div className="px-4 py-2 text-xs text-gray-600 border-t border-gray-700">
              Source: OpenClaw/Playwright · Updated {new Date(summary.competitorLastUpdated).toLocaleString('en-IN')}
            </div>
          )}
        </div>
      )}

      {/* AI predictions */}
      {(predictions.nextWeekRevenue || predictions.alerts?.length > 0) && (
        <div className="bg-gray-800 rounded-2xl border border-purple-900/40 p-5 space-y-2">
          <div className="text-sm font-semibold text-purple-300">🤖 AI Predictions</div>
          {predictions.nextWeekRevenue && (
            <div className="text-xs text-gray-400">
              Next week forecast: <span className="text-white font-semibold">₹{predictions.nextWeekRevenue.toLocaleString('en-IN')}</span>
              {predictions.nextWeekOrders && <span> ({predictions.nextWeekOrders} orders)</span>}
            </div>
          )}
          {predictions.alerts?.map((a, i) => (
            <div key={i} className="text-xs text-yellow-400">⚠️ {a}</div>
          ))}
          {predictions.restock?.map((r, i) => (
            <div key={i} className="text-xs text-blue-400">📦 Restock: {r}</div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !summary && (
        <div className="text-center py-16 text-gray-600">
          <BarChart2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No analytics data yet</p>
        </div>
      )}
    </div>
  );
}

function MetricCard({ icon, label, value }) {
  return (
    <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
      <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
        {React.cloneElement(icon, { className: 'w-3 h-3' })} {label}
      </div>
      <div className="text-lg font-bold text-white">{value}</div>
    </div>
  );
}
