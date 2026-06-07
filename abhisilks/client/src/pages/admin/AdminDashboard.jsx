import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Package, ShoppingCart, Users, IndianRupee,
  ArrowRight, Loader2, TrendingUp, Sparkles,
  Phone, MessageCircle, Instagram, Youtube, Facebook
} from 'lucide-react';
import API from '../../api/axios';

const STATUS_COLORS = {
  placed:     'bg-blue-100 text-blue-700',
  confirmed:  'bg-indigo-100 text-indigo-700',
  processing: 'bg-amber-100 text-amber-700',
  shipped:    'bg-purple-100 text-purple-700',
  delivered:  'bg-green-100 text-green-700',
  cancelled:  'bg-red-100 text-red-700',
};

const CONTACT_INFO = {
  phones: [
    { label: 'Primary',   number: '+91 94407 77070', tel: '+919440777070' },
    { label: 'Secondary', number: '+91 89855 38703', tel: '+918985538703' },
    { label: 'Support',   number: '+91 91821 98428', tel: '+919182198428' },
  ],
  email:     'abhisilks777@gmail.com',
  instagram: 'https://www.instagram.com/abhisilks_sarees',
  youtube:   'https://www.youtube.com/@abhisilks3684',
  facebook:  'https://www.facebook.com/',
  whatsapp:  'https://wa.me/919440777070',
};

export default function AdminDashboard() {
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    setLoading(true);
    API.get('/admin/stats')
      .then(({ data }) => { setStats(data); setError(null); })
      .catch(err => {
        console.error('Stats error:', err);
        setError('Could not load stats. Check your server connection.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-full flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
          <Loader2 className="w-6 h-6 animate-spin text-white" />
        </div>
        <p className="text-sm text-gray-400 font-medium">Loading dashboard…</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <div className="text-4xl">⚠️</div>
      <p className="text-sm text-red-500 font-medium text-center">{error}</p>
      <button onClick={() => window.location.reload()}
        className="btn-rainbow px-6 py-2.5 text-sm">Retry</button>
    </div>
  );

  const METRICS = [
    {
      label: 'Total Revenue',
      value: `₹${((stats?.totalRevenue || 0) / 1000).toFixed(1)}K`,
      full:  `₹${(stats?.totalRevenue || 0).toLocaleString('en-IN')}`,
      sub:   'All-time sales',
      icon:  IndianRupee,
      grad:  'linear-gradient(135deg,#E8272A,#F47920)',
      glow:  'rgba(232,39,42,0.25)',
    },
    {
      label: 'Total Orders',
      value: stats?.totalOrders || 0,
      sub:   'All orders placed',
      icon:  ShoppingCart,
      grad:  'linear-gradient(135deg,#0071BC,#2E3192)',
      glow:  'rgba(0,113,188,0.25)',
    },
    {
      label: 'Products',
      value: stats?.totalProducts || 0,
      sub:   'In inventory',
      icon:  Package,
      grad:  'linear-gradient(135deg,#39B54A,#2d8a3a)',
      glow:  'rgba(57,181,74,0.25)',
    },
    {
      label: 'Customers',
      value: stats?.totalUsers || 0,
      sub:   'Registered users',
      icon:  Users,
      grad:  'linear-gradient(135deg,#8B2FC9,#EC008C)',
      glow:  'rgba(139,47,201,0.25)',
    },
  ];

  const maxRev = Math.max(...(stats?.last7Days || []).map(d => d.revenue), 1);
  const BAR_COLORS = ['#E8272A','#F47920','#FFC20E','#39B54A','#0071BC','#2E3192','#8B2FC9'];

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Welcome banner */}
      <div className="relative rounded-3xl p-6 text-white overflow-hidden"
        style={{ background: 'linear-gradient(135deg,#1E2028,#2d1040)' }}>
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle,rgba(255,255,255,0.4) 1px,transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="absolute top-4 right-4 w-24 h-24 rounded-full opacity-20 blur-2xl" style={{ background: '#8B2FC9' }} />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-white/60 text-sm font-medium mb-1">Good {getGreeting()}</p>
            <h2 className="font-display text-2xl font-black text-white">AbhiSilks Dashboard 👑</h2>
            <p className="text-white/50 text-sm mt-1">
              {new Date().toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-3 bg-white/10 border border-white/20 rounded-2xl px-4 py-3">
            <TrendingUp className="w-5 h-5 text-amber-400" />
            <div>
              <p className="text-xs text-white/50">Today's Revenue</p>
              <p className="font-black text-white">
                ₹{((stats?.last7Days || [])[6]?.revenue || 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </div>
        <div className="relative z-10 mt-4 h-0.5 rainbow-bar rounded-full" />
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {METRICS.map(m => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="bg-white rounded-2xl p-5 shadow-card border border-gray-50 hover:shadow-card-lg transition-shadow group">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                  style={{ background: m.grad, boxShadow: `0 4px 16px ${m.glow}` }}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <TrendingUp className="w-4 h-4 text-gray-200" />
              </div>
              <p className="text-2xl font-black font-display text-charcoal-950" title={m.full}>{m.value}</p>
              <p className="text-xs text-gray-400 mt-0.5">{m.sub}</p>
              <p className="text-sm font-bold text-charcoal-700 mt-1">{m.label}</p>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Revenue bar chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-card border border-gray-50">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-display font-black text-charcoal-950">Revenue — Last 7 Days</h3>
            <span className="badge bg-silk-warm text-charcoal-600 text-xs font-semibold">This Week</span>
          </div>
          <div className="flex items-end gap-2 h-44">
            {(stats?.last7Days || []).map((day, i) => {
              const h = Math.max((day.revenue / maxRev) * 160, 4);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group/bar">
                  <span className="text-[10px] text-gray-400 font-semibold opacity-0 group-hover/bar:opacity-100 transition-opacity">
                    {day.revenue > 0 ? `₹${(day.revenue / 1000).toFixed(0)}k` : ''}
                  </span>
                  <div
                    className="w-full rounded-t-xl transition-all duration-700 cursor-default hover:opacity-80 relative"
                    style={{
                      height: `${h}px`,
                      background: `linear-gradient(180deg,${BAR_COLORS[i]},${BAR_COLORS[i]}88)`,
                      minHeight: 4
                    }}
                    title={`${day.date}: ₹${day.revenue.toLocaleString('en-IN')} · ${day.orders} orders`}
                  />
                  <span className="text-[10px] text-gray-400 font-medium">{day.date}</span>
                </div>
              );
            })}
          </div>
          {(stats?.last7Days || []).every(d => d.revenue === 0) && (
            <p className="text-center text-xs text-gray-400 mt-2">No sales data yet — seed the database to see demo data</p>
          )}
        </div>

        {/* Order status breakdown */}
        <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-50">
          <h3 className="font-display font-black text-charcoal-950 mb-5">Order Status</h3>
          {Object.keys(stats?.statusCounts || {}).length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 gap-2">
              <ShoppingCart className="w-8 h-8 text-gray-200" />
              <p className="text-sm text-gray-400">No orders yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {Object.entries(stats?.statusCounts || {}).map(([status, count]) => (
                <div key={status} className="flex items-center gap-2.5">
                  <span className={`badge capitalize text-[11px] font-bold min-w-[80px] justify-center ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-600'}`}>
                    {status}
                  </span>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.max((count / (stats?.totalOrders || 1)) * 100, 4)}%`,
                        background: 'linear-gradient(90deg,#E8272A,#8B2FC9)'
                      }} />
                  </div>
                  <span className="text-xs font-black text-charcoal-900 w-5 text-right">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick action cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { title:'Inventory',  desc:'Add, edit or remove products from your store',  to:'/admin/products',   color:'#E8272A', bg:'#FFE9EC', emoji:'📦' },
          { title:'Orders',     desc:'View and update customer order statuses',        to:'/admin/orders',     color:'#0071BC', bg:'#E3F2FD', emoji:'🛒' },
          { title:'Categories', desc:'Manage saree collection categories dynamically', to:'/admin/categories', color:'#39B54A', bg:'#E8F5E9', emoji:'🏷️' },
        ].map(a => (
          <Link key={a.to} to={a.to}
            className="bg-white rounded-2xl p-5 border-2 border-gray-100 hover:shadow-card-lg transition-all group"
            onMouseEnter={e => e.currentTarget.style.borderColor = a.color + '44'}
            onMouseLeave={e => e.currentTarget.style.borderColor = ''}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 text-xl"
              style={{ background: a.bg }}>
              {a.emoji}
            </div>
            <h4 className="font-display font-black text-charcoal-950 mb-1">{a.title}</h4>
            <p className="text-sm text-gray-400 leading-relaxed">{a.desc}</p>
            <div className="flex items-center gap-1 text-sm font-bold mt-3 transition-all group-hover:gap-2"
              style={{ color: a.color }}>
              Open <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        ))}
      </div>

      {/* Parent panels: Investment Tracker + Revenue Summary */}
      <FamilyFinanceCards />

      {/* Contact & Social Links Panel */}
      <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-display font-black text-charcoal-950">Business Contact & Social Links</h3>
          <span className="badge bg-green-100 text-green-700 text-xs">Live</span>
        </div>
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

          {/* Phone numbers */}
          <div>
            <p className="text-xs font-black text-charcoal-500 uppercase tracking-wider mb-3">Phone Lines</p>
            <div className="space-y-2">
              {CONTACT_INFO.phones.map(p => (
                <a key={p.tel} href={`tel:${p.tel}`}
                  className="flex items-center gap-3 p-3 bg-green-50 rounded-xl border border-green-100 hover:bg-green-100 transition-colors group">
                  <div className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center">
                    <Phone className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">{p.label}</p>
                    <p className="text-sm font-bold text-charcoal-900">{p.number}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* WhatsApp + Email */}
          <div>
            <p className="text-xs font-black text-charcoal-500 uppercase tracking-wider mb-3">Messaging</p>
            <div className="space-y-2">
              <a href={`${CONTACT_INFO.whatsapp}?text=Hi, I need help with an order.`}
                target="_blank" rel="noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl border hover:opacity-90 transition-opacity"
                style={{ background:'rgba(37,211,102,0.1)', borderColor:'rgba(37,211,102,0.3)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background:'#25D366' }}>
                  <MessageCircle className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-400">WhatsApp</p>
                  <p className="text-sm font-bold text-charcoal-900">+91 94407 77070</p>
                </div>
              </a>
              <a href={`mailto:${CONTACT_INFO.email}`}
                className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl border border-blue-100 hover:bg-blue-100 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-brand-blue flex items-center justify-center">
                  <span className="text-white text-xs font-bold">@</span>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Email</p>
                  <p className="text-sm font-bold text-charcoal-900">{CONTACT_INFO.email}</p>
                </div>
              </a>
            </div>
          </div>

          {/* Social media */}
          <div>
            <p className="text-xs font-black text-charcoal-500 uppercase tracking-wider mb-3">Social Media</p>
            <div className="space-y-2">
              <a href={CONTACT_INFO.instagram} target="_blank" rel="noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl border border-pink-100 hover:opacity-90 transition-opacity"
                style={{ background:'linear-gradient(135deg,rgba(131,58,180,0.08),rgba(252,176,69,0.08))' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background:'linear-gradient(135deg,#833AB4,#FD1D1D,#FCB045)' }}>
                  <Instagram className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Instagram</p>
                  <p className="text-sm font-bold text-charcoal-900">@abhisilks_sarees</p>
                </div>
              </a>
              <a href={CONTACT_INFO.youtube} target="_blank" rel="noreferrer"
                className="flex items-center gap-3 p-3 bg-red-50 rounded-xl border border-red-100 hover:bg-red-100 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center">
                  <Youtube className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-400">YouTube</p>
                  <p className="text-sm font-bold text-charcoal-900">@abhisilks3684</p>
                </div>
              </a>
              <a href={CONTACT_INFO.facebook} target="_blank" rel="noreferrer"
                className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl border border-blue-100 hover:bg-blue-100 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-[#1877F2] flex items-center justify-center">
                  <Facebook className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Facebook</p>
                  <p className="text-sm font-bold text-charcoal-900">AbhiSilks</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
}

/* ─── Family Finance Cards (parent dashboard only) ─────────── */
function FamilyFinanceCards() {
  const [fin, setFin] = useState(null);

  useEffect(() => {
    API.get('/api/v1/family/finance')
      .then(r => setFin(r.data))
      .catch(() => {});
  }, []);

  if (!fin) return null;

  const invested  = fin.fatherCapital  || 0;
  const returned  = fin.fatherReturned || 0;
  const escrow    = fin.escrowTotal    || 0;
  const pct       = invested > 0 ? Math.round((returned / invested) * 100) : 0;
  const remaining = Math.max(0, invested - returned);
  const fund      = fin.walletBalance  || 0; // automaton wallet = business fund (no 30% here)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Investment Tracker */}
      <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-50 space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm"
            style={{ background: 'linear-gradient(135deg,#FFC20E,#F47920)' }}>💰</div>
          <h3 className="font-display font-black text-charcoal-950">Investment Tracker</h3>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs text-gray-400">Total invested</div>
            <div className="text-lg font-black text-charcoal-900">₹{invested.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-xs text-gray-400">Returned so far</div>
            <div className="text-lg font-black text-green-600">₹{returned.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-xs text-gray-400">Pending in escrow</div>
            <div className="text-lg font-black text-amber-600">₹{escrow.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-xs text-gray-400">Remaining</div>
            <div className="text-lg font-black text-charcoal-700">₹{remaining.toLocaleString('en-IN')}</div>
          </div>
        </div>
        <div>
          <div className="flex justify-between text-xs text-gray-400 mb-1">
            <span>{pct}% returned</span>
            {fin.projectedFullReturn && (
              <span>Est. full return: {new Date(fin.projectedFullReturn).toLocaleDateString('en-IN')}</span>
            )}
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div className="bg-green-500 h-2 rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
        </div>
        {fin.thisMonthEarned > 0 && (
          <div className="text-sm text-green-600 font-semibold">
            This month earned: ₹{fin.thisMonthEarned.toLocaleString('en-IN')}
          </div>
        )}
      </div>

      {/* Revenue Summary (NO owner 30%) */}
      <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-50 space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm"
            style={{ background: 'linear-gradient(135deg,#39B54A,#0071BC)' }}>📊</div>
          <h3 className="font-display font-black text-charcoal-950">Revenue Summary</h3>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs text-gray-400">Today</div>
            <div className="text-lg font-black text-charcoal-900">
              ₹{(fin.todayRevenue || 0).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-gray-400">{fin.todayOrders || 0} orders</div>
          </div>
          <div>
            <div className="text-xs text-gray-400">This week</div>
            <div className="text-lg font-black text-charcoal-900">₹{(fin.weekRevenue || 0).toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-xs text-gray-400">This month</div>
            <div className="text-lg font-black text-charcoal-900">₹{(fin.monthRevenue || 0).toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-xs text-gray-400">Business fund</div>
            <div className="text-lg font-black text-blue-600">₹{Math.round(fund / 100).toLocaleString('en-IN')}</div>
            <div className="text-xs text-gray-400">Keeps AI running</div>
          </div>
        </div>
      </div>
    </div>
  );
}
