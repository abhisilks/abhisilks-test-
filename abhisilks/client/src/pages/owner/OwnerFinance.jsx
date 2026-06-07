// OwnerFinance.jsx — /owner/finance: complete financials + owner's 30%
import React, { useState, useEffect } from 'react';
import { TrendingUp, Wallet, Users, Lock, ArrowDownToLine, RefreshCw } from 'lucide-react';
import api from '../../api/axios';

const fmt = (paise) => {
  const rs = Math.round((paise || 0) / 100);
  return `₹${rs.toLocaleString('en-IN')}`;
};
const fmtRs = (rs) => `₹${Math.round(rs || 0).toLocaleString('en-IN')}`;

export default function OwnerFinance() {
  const [data,    setData]    = useState(null);
  const [txns,    setTxns]    = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [finRes, txnRes] = await Promise.all([
        api.get('/api/family/finance/owner'),
        api.get('/api/v1/family/transactions?limit=50').catch(() => ({ data: { transactions: [] } })),
      ]);
      setData(finRes.data);
      setTxns(txnRes.data.transactions || []);
    } finally { setLoading(false); }
  }

  async function exportCSV() {
    const url = '/api/v1/finance/export?type=transactions';
    window.open(url, '_blank');
  }

  useEffect(() => { load(); }, []);

  if (loading) return <div className="text-gray-400 text-sm">Loading financials…</div>;

  const debtTotal   = (data?.fatherReturned || 0) + (data?.fatherDebt || 0);
  const debtPct     = debtTotal > 0 ? Math.round(((data?.fatherReturned || 0) / debtTotal) * 100) : 0;
  const codTarget   = 3_000_000 * 100; // ₹30L in paise
  const codPct      = Math.min(Math.round(((data?.turnoverTotal || 0) / codTarget) * 100), 100);
  const tier        = (data?.walletBalance || 0) > 10_000_00 ? 'Healthy' : (data?.walletBalance || 0) > 3_000_00 ? 'Low' : 'Critical';
  const tierColor   = tier === 'Healthy' ? 'text-green-400' : tier === 'Low' ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-green-400" /> Finance
        </h1>
        <button onClick={load} className="p-2 text-gray-400 hover:text-white"><RefreshCw className="w-4 h-4" /></button>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <FinCard label="Total Revenue"    value={fmtRs(data?.totalRevenue)}      color="text-green-300" />
        <FinCard label="Net Profit"       value={fmtRs(data?.netProfit)}          color="text-green-400" />
        <FinCard label="Wallet (70%)"     value={fmt(data?.walletBalance)}        color="text-yellow-300" icon={<Wallet className="w-3 h-3"/>} />
        <FinCard label="Your Account (30%)" value={fmt(data?.ownerPayoutTotal)}  color="text-purple-300" badge="Owner only" />
      </div>

      {/* Profit breakdown */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5 space-y-3">
        <div className="text-sm font-semibold text-white mb-1">Profit Breakdown</div>
        <Row label="Revenue" value={fmtRs(data?.totalRevenue)} />
        <Row label="Product costs (father returns)" value={`− ${fmtRs(data?.fatherReturnedMonthly)}`} minus />
        <div className="border-t border-gray-700 pt-2 mt-2 space-y-1">
          <Row label="Net profit" value={fmtRs(data?.netProfit)} bold />
          <div className="pl-4 space-y-1">
            <Row label="├── Automaton wallet (70%)" value={fmt(data?.walletBalance)} sub />
            <Row label="└── Your account (30%)" value={fmt(data?.ownerPayoutTotal)} sub accent />
          </div>
        </div>
      </div>

      {/* Wallet details */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Wallet className="w-4 h-4 text-yellow-400" /> Automaton Wallet
        </div>
        <div className="flex items-center gap-4">
          <div>
            <div className="text-xs text-gray-500">Balance</div>
            <div className="text-2xl font-bold text-yellow-300">{fmt(data?.walletBalance)}</div>
          </div>
          <div className={`text-sm font-semibold px-3 py-1 rounded-full bg-gray-700 ${tierColor}`}>{tier}</div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'GPU', value: fmt(data?.spend?.gpu) },
            { label: 'TPU', value: fmt(data?.spend?.tpu) },
            { label: 'APIs', value: fmt(data?.spend?.apis) },
            { label: 'Other', value: fmt(data?.spend?.other) },
          ].map(s => (
            <div key={s.label} className="bg-gray-700 rounded-xl p-3">
              <div className="text-xs text-gray-500">{s.label} (this month)</div>
              <div className="text-sm font-semibold text-white">{s.value}</div>
            </div>
          ))}
        </div>
        {data?.freeTierSavings && (
          <div className="text-xs text-green-400">💡 Free tier savings: {fmt(data.freeTierSavings)}</div>
        )}
      </div>

      {/* Father capital */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Lock className="w-4 h-4 text-yellow-400" /> Father Capital Recovery
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div><div className="text-xs text-gray-500">Total invested</div><div className="text-lg font-bold text-white">{fmtRs(data?.fatherCapital)}</div></div>
          <div><div className="text-xs text-gray-500">Returned so far</div><div className="text-lg font-bold text-green-400">{fmtRs(data?.fatherReturned)}</div></div>
          <div><div className="text-xs text-gray-500">Pending escrow</div><div className="text-lg font-bold text-yellow-300">{fmtRs(data?.escrowTotal)}</div></div>
          <div><div className="text-xs text-gray-500">Remaining</div><div className="text-lg font-bold text-orange-400">{fmtRs(data?.fatherDebt)}</div></div>
        </div>
        <div>
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{debtPct}% recovered</span>
            {data?.projectedFullReturn && <span>Projected: {new Date(data.projectedFullReturn).toLocaleDateString('en-IN')}</span>}
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2">
            <div className="bg-green-500 h-2 rounded-full transition-all" style={{ width: `${debtPct}%` }} />
          </div>
        </div>
        {data?.debtCleared && (
          <div className="text-sm text-green-400 font-medium">✅ Father's capital fully returned!</div>
        )}
      </div>

      {/* Escrow */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5 space-y-3">
        <div className="text-sm font-semibold text-white">🔒 Escrow</div>
        <div className="grid grid-cols-3 gap-3">
          <div><div className="text-xs text-gray-500">Held now</div><div className="text-lg font-bold text-white">{fmtRs(data?.escrowTotal)}</div></div>
          <div><div className="text-xs text-gray-500">Releasing this week</div><div className="text-lg font-bold text-green-400">{fmtRs(data?.escrowReleasingWeek)}</div></div>
          <div><div className="text-xs text-gray-500">Next release</div><div className="text-sm font-semibold text-white">{data?.nextEscrowRelease || '—'}</div></div>
        </div>
      </div>

      {/* COD unlock */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Users className="w-4 h-4 text-blue-400" /> COD Unlock Progress
        </div>
        <div className="flex justify-between text-sm mb-1">
          <span className="text-gray-400">Turnover: {fmtRs(data?.turnoverTotal / 100)}</span>
          <span className="text-gray-400">Target: ₹30,00,000</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-2">
          <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${codPct}%` }} />
        </div>
        <div className="text-xs text-gray-500">
          {data?.codEligible
            ? '🎉 COD threshold reached — enable from System settings'
            : `${codPct}% — ₹${((3_000_000 - (data?.turnoverTotal || 0) / 100)).toLocaleString('en-IN', { maximumFractionDigits: 0 })} to go`}
        </div>
        {data?.codUnlockDate && (
          <div className="text-xs text-blue-400">Unlock estimate: {new Date(data.codUnlockDate).toLocaleDateString('en-IN')}</div>
        )}
      </div>

      {/* Transaction log */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-2">
          <span className="text-sm font-semibold text-white flex-1">Transaction Log</span>
          <button
            onClick={exportCSV}
            className="flex items-center gap-1 text-xs px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
          >
            <ArrowDownToLine className="w-3 h-3" /> Export CSV
          </button>
        </div>
        {txns.length === 0 ? (
          <div className="p-4 text-gray-500 text-sm">No transactions</div>
        ) : (
          <div className="divide-y divide-gray-700 max-h-72 overflow-y-auto">
            {txns.map((t, i) => (
              <div key={i} className="px-4 py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white">{t.description || t.type}</div>
                  <div className="text-xs text-gray-500">{new Date(t.createdAt).toLocaleString('en-IN')}</div>
                </div>
                <div className={`text-sm font-semibold shrink-0 ${t.amount > 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {t.amount > 0 ? '+' : ''}{fmt(Math.abs(t.amount))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FinCard({ label, value, color, icon, badge }) {
  return (
    <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
      <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
        {icon} {label}
        {badge && <span className="ml-auto text-[10px] text-purple-400 bg-purple-900/30 px-1.5 rounded-full">{badge}</span>}
      </div>
      <div className={`text-lg font-bold ${color}`}>{value}</div>
    </div>
  );
}

function Row({ label, value, minus, bold, sub, accent }) {
  return (
    <div className="flex justify-between items-center">
      <span className={`text-sm ${sub ? 'text-gray-500' : 'text-gray-400'} ${bold ? 'font-semibold text-white' : ''}`}>{label}</span>
      <span className={`text-sm font-semibold ${accent ? 'text-purple-300' : bold ? 'text-white' : minus ? 'text-red-400' : 'text-gray-300'}`}>
        {value}
      </span>
    </div>
  );
}
