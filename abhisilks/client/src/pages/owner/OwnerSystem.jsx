// OwnerSystem.jsx — /owner/system: business metrics, team feature unlocks, infra health
import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/axios';
import {
  Settings, Server, RefreshCw, Lock, Unlock, TrendingUp,
  Users, ShoppingBag, Zap, ChevronDown, ChevronUp, AlertCircle,
} from 'lucide-react';

const TEAMS = [
  { key: 'marketing',    label: '🎯 Marketing',    phase: 1 },
  { key: 'customer',     label: '💬 Customer',     phase: 2 },
  { key: 'operations',   label: '⚙️ Operations',   phase: 3 },
  { key: 'intelligence', label: '🧠 Intelligence', phase: 4 },
  { key: 'scale',        label: '🚀 Scale',        phase: 5 },
];

function fmt(n) {
  if (!n) return '0';
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000)   return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000)     return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n.toLocaleString('en-IN')}`;
}

function ProgressBar({ percent, color = 'blue' }) {
  const colors = { blue: 'bg-blue-500', green: 'bg-green-500', yellow: 'bg-yellow-500' };
  return (
    <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all ${colors[color] || colors.blue}`}
        style={{ width: `${Math.min(100, percent)}%` }}
      />
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 flex items-center gap-3">
      <div className={`p-2 rounded-lg ${color}`}>
        <Icon className="w-4 h-4 text-white" />
      </div>
      <div>
        <div className="text-xs text-gray-500">{label}</div>
        <div className="text-lg font-bold text-white">{value}</div>
      </div>
    </div>
  );
}

function FeatureCard({ feature, metrics, onUnlock, onLock }) {
  const [expanded, setExpanded]   = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [notes, setNotes]         = useState('');
  const [showConfirm, setShowConfirm] = useState(false);

  const req  = feature.requirements || {};
  const rev  = metrics?.totalRevenue   || 0;
  const cust = metrics?.totalCustomers || 0;
  const turn = metrics?.totalTurnover  || 0;

  const revPct  = req.minRevenue   > 0 ? Math.min(100, Math.floor((rev  / req.minRevenue)   * 100)) : 100;
  const custPct = req.minCustomers > 0 ? Math.min(100, Math.floor((cust / req.minCustomers) * 100)) : 100;
  const turnPct = req.minTurnover  > 0 ? Math.min(100, Math.floor((turn / req.minTurnover)  * 100)) : 100;
  const overall = Math.min(revPct, custPct, turnPct);
  const ready   = overall === 100;

  async function handleUnlock() {
    setUnlocking(true);
    try {
      await api.post(`/api/v1/features/${feature.featureName}/unlock`, { notes });
      onUnlock(feature.featureName);
      setShowConfirm(false);
    } catch (err) {
      alert(err?.response?.data?.error || 'Unlock failed — check server logs');
    } finally {
      setUnlocking(false);
    }
  }

  return (
    <div className={`border rounded-xl overflow-hidden transition-all ${
      feature.isUnlocked
        ? 'border-green-700 bg-green-950/20'
        : ready
          ? 'border-yellow-600 bg-yellow-950/20'
          : 'border-gray-700 bg-gray-800/50'
    }`}>
      <div
        className="flex items-center justify-between px-4 py-3 cursor-pointer"
        onClick={() => setExpanded(e => !e)}
      >
        <div className="flex items-center gap-2">
          <span className="text-xl">{feature.icon}</span>
          <div>
            <div className="text-sm font-semibold text-white">{feature.displayName}</div>
            <div className="text-xs text-gray-500">{feature.infrastructure}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {feature.isUnlocked ? (
            <span className="text-xs font-medium text-green-400 bg-green-900/40 px-2 py-0.5 rounded-full">
              Active ✅
            </span>
          ) : ready ? (
            <span className="text-xs font-medium text-yellow-400 bg-yellow-900/40 px-2 py-0.5 rounded-full">
              Ready 🔓
            </span>
          ) : (
            <span className="text-xs font-medium text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">
              Locked 🔒
            </span>
          )}
          {expanded ? <ChevronUp className="w-3 h-3 text-gray-500" /> : <ChevronDown className="w-3 h-3 text-gray-500" />}
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-gray-700/50">
          <p className="text-xs text-gray-400 mt-3">{feature.description}</p>
          <p className="text-xs text-blue-400 italic">{feature.whyItMatters}</p>

          {/* Cost */}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className={`px-2 py-0.5 rounded-full font-medium ${
              feature.costType === 'free'   ? 'bg-green-900/40 text-green-400' :
              feature.costType === 'colab'  ? 'bg-purple-900/40 text-purple-400' :
              feature.costType === 'wallet' ? 'bg-blue-900/40 text-blue-400' :
              'bg-red-900/40 text-red-400'
            }`}>
              {feature.costType === 'free' ? 'Free' : feature.costType === 'colab' ? 'Colab GPU' : `₹${feature.monthlyCost}/mo`}
            </span>
          </div>

          {/* Dependencies */}
          {feature.dependsOn?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {feature.dependsOn.map(dep => (
                <span key={dep} className="text-xs px-2 py-0.5 rounded-full bg-gray-700 text-gray-400">
                  Requires: {dep}
                </span>
              ))}
            </div>
          )}

          {/* Progress bars — only if locked */}
          {!feature.isUnlocked && (
            <div className="space-y-2">
              {req.minRevenue > 0 && (
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Revenue</span>
                    <span>{fmt(rev)} / {fmt(req.minRevenue)} ({revPct}%)</span>
                  </div>
                  <ProgressBar percent={revPct} color={revPct === 100 ? 'green' : 'blue'} />
                </div>
              )}
              {req.minCustomers > 0 && (
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Customers</span>
                    <span>{cust} / {req.minCustomers} ({custPct}%)</span>
                  </div>
                  <ProgressBar percent={custPct} color={custPct === 100 ? 'green' : 'blue'} />
                </div>
              )}
              {req.minTurnover > 0 && (
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Turnover</span>
                    <span>{fmt(turn)} / {fmt(req.minTurnover)} ({turnPct}%)</span>
                  </div>
                  <ProgressBar percent={turnPct} color={turnPct === 100 ? 'green' : 'blue'} />
                </div>
              )}
            </div>
          )}

          {/* Unlock button */}
          {!feature.isUnlocked && ready && !showConfirm && (
            <button
              onClick={() => setShowConfirm(true)}
              className="w-full py-2 text-sm font-medium rounded-lg bg-yellow-600 hover:bg-yellow-500 text-white transition-colors"
            >
              <Unlock className="w-3.5 h-3.5 inline mr-1" /> Unlock Now
            </button>
          )}

          {/* Unlock confirm modal */}
          {showConfirm && (
            <div className="space-y-2 bg-gray-900 rounded-lg p-3 border border-yellow-600">
              <p className="text-xs text-yellow-400 font-medium">Confirm unlock {feature.displayName}?</p>
              {feature.monthlyCost > 0 && (
                <p className="text-xs text-gray-400">Monthly cost: ₹{feature.monthlyCost}</p>
              )}
              {feature.requiredServices?.length > 0 && (
                <p className="text-xs text-gray-500">Services needed: {feature.requiredServices.join(', ')}</p>
              )}
              <input
                className="w-full bg-gray-800 text-white text-xs rounded px-2 py-1.5 border border-gray-700"
                placeholder="Notes (optional)"
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
              <div className="flex gap-2">
                <button
                  onClick={handleUnlock}
                  disabled={unlocking}
                  className="flex-1 py-1.5 text-xs bg-green-700 hover:bg-green-600 text-white rounded-lg font-medium disabled:opacity-50"
                >
                  {unlocking ? 'Unlocking…' : 'Confirm Unlock'}
                </button>
                <button
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Lock button — active features */}
          {feature.isUnlocked && (
            <div className="flex items-center justify-between">
              {feature.unlockedAt && (
                <span className="text-xs text-gray-600">
                  Unlocked {new Date(feature.unlockedAt).toLocaleDateString()}
                </span>
              )}
              <button
                onClick={() => onLock(feature.featureName)}
                className="text-xs text-red-500 hover:text-red-400 flex items-center gap-1 ml-auto"
              >
                <Lock className="w-3 h-3" /> Lock
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function OwnerSystem() {
  const [metrics,       setMetrics]       = useState(null);
  const [teams,         setTeams]         = useState([]);
  const [ready,         setReady]         = useState([]);
  const [colabStatus,   setColabStatus]   = useState(null);
  const [health,        setHealth]        = useState(null);
  const [activeTab,     setActiveTab]     = useState('marketing');
  const [loading,       setLoading]       = useState(true);

  const colabEnabled = import.meta.env.VITE_COLAB_ENABLED === 'true';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, tRes, rRes, hRes] = await Promise.allSettled([
        api.get('/api/v1/metrics'),
        api.get('/api/v1/features'),
        api.get('/api/v1/features/ready'),
        api.get('/api/health/services'),
      ]);
      if (mRes.status === 'fulfilled') setMetrics(mRes.value.data);
      if (tRes.status === 'fulfilled') setTeams(tRes.value.data || []);
      if (rRes.status === 'fulfilled') setReady(rRes.value.data || []);
      if (hRes.status === 'fulfilled') setHealth(hRes.value.data);

      if (colabEnabled) {
        const cRes = await api.get('/api/v1/colab/queue-status').catch(() => null);
        if (cRes) setColabStatus(cRes.data);
      }
    } catch { /* individual failures handled above */ }
    finally { setLoading(false); }
  }, [colabEnabled]);

  useEffect(() => { load(); }, [load]);

  function handleUnlock(featureName) {
    setTeams(prev => prev.map(team => ({
      ...team,
      unlocked: team.features.some(f => f.featureName === featureName && !f.isUnlocked)
        ? team.unlocked + 1
        : team.unlocked,
      features: team.features.map(f =>
        f.featureName === featureName ? { ...f, isUnlocked: true, unlockedAt: new Date() } : f
      ),
    })));
    setReady(prev => prev.filter(f => f.featureName !== featureName));
  }

  async function handleLock(featureName) {
    if (!confirm(`Lock ${featureName}? It will stop working immediately.`)) return;
    try {
      await api.post(`/api/v1/features/${featureName}/lock`, { reason: 'Owner locked via dashboard' });
      setTeams(prev => prev.map(team => ({
        ...team,
        unlocked: team.features.some(f => f.featureName === featureName && f.isUnlocked)
          ? team.unlocked - 1
          : team.unlocked,
        features: team.features.map(f =>
          f.featureName === featureName ? { ...f, isUnlocked: false } : f
        ),
      })));
    } catch { alert('Lock failed'); }
  }

  const activeTeam = teams.find(t => t.name === activeTab);
  const totalUnlocked  = teams.reduce((s, t) => s + (t.unlocked || 0), 0);
  const totalFeatures  = teams.reduce((s, t) => s + (t.total   || 0), 0);

  // Monthly cost of active paid features
  const monthlyCosts = teams.flatMap(t => t.features || [])
    .filter(f => f.isUnlocked && f.monthlyCost > 0);
  const totalMonthlyCost = monthlyCosts.reduce((s, f) => s + f.monthlyCost, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-gray-400" /> System & AI Teams
        </h1>
        <button onClick={load} className="p-2 text-gray-400 hover:text-white" title="Refresh">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* SECTION 1 — Business Metrics */}
      {metrics && (
        <div className="grid grid-cols-2 gap-3">
          <MetricCard
            icon={TrendingUp} label="Total Revenue"
            value={fmt(metrics.totalRevenue)}
            color="bg-green-700"
          />
          <MetricCard
            icon={Users} label="Total Customers"
            value={(metrics.totalCustomers || 0).toLocaleString()}
            color="bg-blue-700"
          />
          <MetricCard
            icon={ShoppingBag} label="Total Turnover"
            value={fmt(metrics.totalTurnover)}
            color="bg-purple-700"
          />
          <MetricCard
            icon={Zap} label="Active Features"
            value={`${totalUnlocked}/${totalFeatures}`}
            color="bg-yellow-700"
          />
        </div>
      )}

      {/* SECTION 2 — Ready to Unlock */}
      {ready.length > 0 && (
        <div className="bg-yellow-950/30 border border-yellow-700 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-yellow-400">
            <AlertCircle className="w-4 h-4" />
            {ready.length} feature{ready.length > 1 ? 's' : ''} ready to unlock now
          </div>
          <div className="space-y-2">
            {ready.map(f => (
              <div key={f.featureName} className="flex items-center justify-between">
                <span className="text-sm text-white">{f.icon} {f.displayName}</span>
                <span className="text-xs text-gray-400">
                  {f.costType === 'free' ? 'Free' : `₹${f.monthlyCost}/mo`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3 — Team Tabs */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
        {/* Tab bar */}
        <div className="flex overflow-x-auto border-b border-gray-700">
          {TEAMS.map(t => {
            const teamData = teams.find(td => td.name === t.key);
            return (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`flex-shrink-0 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === t.key
                    ? 'border-blue-500 text-blue-400 bg-blue-950/20'
                    : 'border-transparent text-gray-500 hover:text-gray-300'
                }`}
              >
                {t.label}
                {teamData && (
                  <span className={`ml-1 text-xs px-1.5 py-0.5 rounded-full ${
                    teamData.unlocked > 0 ? 'bg-green-900/50 text-green-400' : 'bg-gray-700 text-gray-500'
                  }`}>
                    {teamData.unlocked}/{teamData.total}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Feature cards for active tab */}
        <div className="p-4 space-y-3">
          {loading ? (
            <div className="text-sm text-gray-500 py-4 text-center">Loading features…</div>
          ) : activeTeam ? (
            activeTeam.features.map(feature => (
              <FeatureCard
                key={feature.featureName}
                feature={feature}
                metrics={metrics}
                onUnlock={handleUnlock}
                onLock={handleLock}
              />
            ))
          ) : (
            <div className="text-sm text-gray-500 py-4 text-center">No features found</div>
          )}
        </div>
      </div>

      {/* SECTION 4 — Colab Queue */}
      {colabEnabled && colabStatus && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4 space-y-3">
          <div className="text-sm font-semibold text-white flex items-center gap-2">
            🖥️ Colab GPU Queue
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs text-gray-400">
            <div>Queued: <span className="text-white font-medium">{colabStatus.queued}</span></div>
            <div>Processing: <span className="text-white font-medium">{colabStatus.processing}</span></div>
            <div>Done today: <span className="text-white font-medium">{colabStatus.completed_today}</span></div>
            <div>Failed today: <span className="text-white font-medium">{colabStatus.failed_today}</span></div>
          </div>
          {colabStatus.avgWaitMinutes > 0 && (
            <p className="text-xs text-gray-500">Avg wait: {colabStatus.avgWaitMinutes} min</p>
          )}
          <a
            href="https://colab.research.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center py-2 text-xs bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Open Colab Notebook →
          </a>
        </div>
      )}

      {/* SECTION 5 — Infrastructure Cost Summary */}
      {monthlyCosts.length > 0 && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4 space-y-3">
          <div className="text-sm font-semibold text-white">Monthly Infrastructure Cost</div>
          <div className="space-y-1.5">
            {monthlyCosts.map(f => (
              <div key={f.featureName} className="flex justify-between text-xs text-gray-400">
                <span>{f.icon} {f.displayName}</span>
                <span className="text-white">₹{f.monthlyCost.toLocaleString('en-IN')}</span>
              </div>
            ))}
            <div className="flex justify-between text-sm font-semibold text-white pt-2 border-t border-gray-700">
              <span>Total monthly</span>
              <span>₹{totalMonthlyCost.toLocaleString('en-IN')}</span>
            </div>
          </div>
          <p className="text-xs text-green-400">Infrastructure funded by automaton wallet</p>
        </div>
      )}

      {/* Service Health */}
      {health && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-2 text-sm font-semibold text-white">
            <Server className="w-4 h-4 text-blue-400" /> Service Health
            <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-medium ${
              health.overall === 'healthy' ? 'bg-green-900/50 text-green-400'
              : health.overall === 'degraded' ? 'bg-yellow-900/50 text-yellow-400'
              : 'bg-red-900/50 text-red-400'
            }`}>{health.overall}</span>
          </div>
          <div className="divide-y divide-gray-700">
            {Object.entries(health.services || {}).map(([name, s]) => (
              <div key={name} className="flex items-center justify-between px-4 py-2.5">
                <span className="text-sm text-gray-300 capitalize">{name}</span>
                <div className="flex items-center gap-3">
                  {s.latencyMs > 0 && <span className="text-xs text-gray-500">{s.latencyMs}ms</span>}
                  <span className={`text-xs font-medium ${s.available ? 'text-green-400' : 'text-red-400'}`}>
                    {s.available ? '● Online' : '● Offline'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
