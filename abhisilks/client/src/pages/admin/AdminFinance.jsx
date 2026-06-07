// client/src/pages/admin/AdminFinance.jsx
// Wallet balance, escrow holdings, father capital, turnover milestone, profit split.
import React, { useState, useEffect } from 'react';
import { Wallet, Lock, TrendingUp, IndianRupee, RefreshCw, Loader2, CheckCircle, AlertTriangle } from 'lucide-react';
import API from '../../api/axios';

function fmt(paise) { return `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }
function fmtShort(paise) {
  const r = paise / 100;
  if (r >= 10000000) return `₹${(r / 10000000).toFixed(1)}Cr`;
  if (r >= 100000)   return `₹${(r / 100000).toFixed(1)}L`;
  if (r >= 1000)     return `₹${(r / 1000).toFixed(1)}K`;
  return `₹${r.toFixed(0)}`;
}

export default function AdminFinance() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [walletRes, escrowRes, turnoverRes] = await Promise.all([
        API.get('/automaton/wallet/balance'),
        API.get('/automaton/escrow/summary').catch(() => ({ data: null })),
        API.get('/automaton/turnover').catch(() => ({ data: null })),
      ]);
      setData({ wallet: walletRes.data, escrow: escrowRes.data, turnover: turnoverRes.data });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-brand-red" /></div>
  );

  const bal        = data?.wallet?.balancePaise || 0;
  const escrowHeld = data?.escrow?.heldTotalPaise || 0;
  const turnover   = data?.turnover?.totalRevenuePaise || 0;
  const COD_TARGET = 3_000_000_00;
  const codPct     = Math.min((turnover / COD_TARGET) * 100, 100);
  const codEnabled = data?.turnover?.codEnabled || false;
  const codEligible= data?.turnover?.codEligible || false;

  const walletLow  = bal <= 120_000;
  const walletCrit = bal <= 100_000;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950">Finance Dashboard</h2>
          <p className="text-sm text-gray-400">Wallet · Escrow · Turnover · Profit Split</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Wallet card */}
      <div className={`rounded-2xl p-6 text-white ${walletCrit ? 'bg-red-600' : walletLow ? 'bg-amber-500' : ''}`}
        style={!walletCrit && !walletLow ? { background: 'linear-gradient(135deg,#1E2028,#2d1040)' } : {}}>
        <div className="flex items-center gap-3 mb-3">
          <Wallet className="w-6 h-6" />
          <span className="font-bold text-sm opacity-70">Automaton Wallet</span>
          {walletCrit && <span className="ml-auto badge bg-white text-red-600 text-xs font-black">⚠️ CRITICAL</span>}
          {walletLow && !walletCrit && <span className="ml-auto badge bg-white text-amber-600 text-xs font-black">LOW</span>}
        </div>
        <p className="font-display text-4xl font-black">{fmtShort(bal)}</p>
        <p className="text-sm opacity-60 mt-1">{fmt(bal)} available</p>
        <p className="text-xs opacity-50 mt-2">Min reserve: ₹1,000 · Alert at: ₹1,200</p>
      </div>

      {/* Cards row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'In Escrow',       val: fmtShort(escrowHeld), sub: `${data?.escrow?.heldCount || 0} orders held`,       icon: Lock,        color: '#0071BC' },
          { label: 'Pending Release', val: data?.escrow?.pendingCount || 0, sub: 'Ready for owner approval', icon: CheckCircle, color: '#39B54A' },
          { label: 'Total Turnover',  val: fmtShort(turnover),  sub: `${data?.turnover?.totalOrdersCount || 0} orders`, icon: TrendingUp,  color: '#8B2FC9' },
        ].map(c => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                style={{ background: c.color + '22' }}>
                <Icon className="w-5 h-5" style={{ color: c.color }} />
              </div>
              <p className="font-display text-2xl font-black text-charcoal-950">{c.val}</p>
              <p className="text-xs text-gray-400 mt-0.5">{c.sub}</p>
              <p className="text-sm font-bold text-charcoal-700 mt-1">{c.label}</p>
            </div>
          );
        })}
      </div>

      {/* COD milestone progress */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-black text-charcoal-950">COD Unlock Progress</h3>
          {codEnabled
            ? <span className="badge bg-green-100 text-green-700 text-xs font-bold">✅ COD Enabled</span>
            : codEligible
            ? <span className="badge bg-amber-100 text-amber-700 text-xs font-bold">⏳ Eligible — Enable Manually</span>
            : <span className="badge bg-gray-100 text-gray-500 text-xs">Locked</span>}
        </div>
        <div className="flex justify-between text-xs text-gray-500 mb-1.5">
          <span>{fmtShort(turnover)} reached</span>
          <span>₹30L target</span>
        </div>
        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-700"
            style={{ width: `${codPct}%`, background: 'linear-gradient(90deg,#E8272A,#F47920,#FFC20E)' }} />
        </div>
        <p className="text-xs text-gray-400 mt-2">{codPct.toFixed(1)}% of ₹30L target completed</p>
        {codEligible && !codEnabled && (
          <div className="mt-3 bg-amber-50 rounded-xl p-3 border border-amber-200">
            <p className="text-sm font-bold text-amber-800">🎊 COD threshold reached! Enable it in Admin → Settings when ready.</p>
          </div>
        )}
      </div>

      {/* Profit split diagram */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
        <h3 className="font-display font-black text-charcoal-950 mb-4">Profit Split Formula (F-6)</h3>
        <div className="space-y-3">
          {[
            { step: 1, label: 'Father Capital Return', note: 'Product investment cost extracted first', color: '#2E3192', pct: null },
            { step: 2, label: 'Automaton Wallet',      note: '70% of net profit',  color: '#8B2FC9', pct: 70 },
            { step: 3, label: 'Your Personal Account', note: '30% of net profit',  color: '#39B54A', pct: 30 },
          ].map(s => (
            <div key={s.step} className="flex items-center gap-4 p-3 rounded-xl bg-silk-warm">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-black shrink-0"
                style={{ background: s.color }}>
                {s.step}
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm text-charcoal-950">{s.label}</p>
                <p className="text-xs text-gray-400">{s.note}</p>
              </div>
              {s.pct && (
                <span className="font-black text-lg" style={{ color: s.color }}>{s.pct}%</span>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-3">All splits execute automatically on escrow release. 7-day hold after delivery.</p>
      </div>
    </div>
  );
}
