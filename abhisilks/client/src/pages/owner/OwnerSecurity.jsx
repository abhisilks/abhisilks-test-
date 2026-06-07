// OwnerSecurity.jsx — /owner/security: health, auth log, alerts, audit log
import React, { useState, useEffect } from 'react';
import { Shield, RefreshCw, AlertTriangle, Lock, Server, Download } from 'lucide-react';
import api from '../../api/axios';

export default function OwnerSecurity() {
  const [health,   setHealth]   = useState(null);
  const [authLog,  setAuthLog]  = useState([]);
  const [alerts,   setAlerts]   = useState([]);
  const [audit,    setAudit]    = useState([]);
  const [search,   setSearch]   = useState('');
  const [loading,  setLoading]  = useState(true);
  const [tab,      setTab]      = useState('health');

  async function load() {
    setLoading(true);
    try {
      const [healthRes, alertRes, auditRes] = await Promise.all([
        api.get('/api/health/services').catch(() => ({ data: null })),
        api.get('/api/automaton/alerts?channel=security&limit=20').catch(() => ({ data: [] })),
        api.get('/api/automaton/audit?limit=50').catch(() => ({ data: [] })),
      ]);
      setHealth(healthRes.data);
      setAlerts(Array.isArray(alertRes.data) ? alertRes.data : []);
      setAudit(Array.isArray(auditRes.data) ? auditRes.data : []);
    } finally { setLoading(false); }
  }

  async function exportAudit() {
    window.open('/api/v1/finance/export?type=audit', '_blank');
  }

  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);

  const filteredAudit = audit.filter(e =>
    !search || JSON.stringify(e).toLowerCase().includes(search.toLowerCase())
  );

  const TABS = ['health', 'alerts', 'audit'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Shield className="w-5 h-5 text-red-400" /> Security
        </h1>
        <button onClick={load} className="p-2 text-gray-400 hover:text-white"><RefreshCw className="w-4 h-4" /></button>
      </div>

      {/* System health row */}
      {health && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.entries(health.services || {}).map(([name, s]) => (
            <div key={name} className="bg-gray-800 rounded-xl border border-gray-700 p-3 flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full shrink-0 ${s.available ? 'bg-green-400' : 'bg-red-400'}`} />
              <div className="flex-1 min-w-0">
                <div className="text-sm text-white capitalize truncate">{name}</div>
                {s.latencyMs > 0 && <div className="text-xs text-gray-500">{s.latencyMs}ms</div>}
              </div>
              <span className={`text-xs font-medium shrink-0 ${s.available ? 'text-green-400' : 'text-red-400'}`}>
                {s.available ? 'Online' : 'Offline'}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-colors ${
              tab === t ? 'bg-gray-700 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            {t === 'health' ? 'Auth Log' : t === 'alerts' ? 'Security Alerts' : 'Audit Log'}
            {t === 'alerts' && alerts.length > 0 && <span className="ml-1 text-red-400">({alerts.length})</span>}
          </button>
        ))}
      </div>

      {loading && <div className="text-gray-400 text-sm">Loading…</div>}

      {/* Auth log tab */}
      {tab === 'health' && !loading && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-2">
            <Lock className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-semibold text-white">Recent Auth Attempts</span>
          </div>
          {authLog.length === 0 ? (
            <div className="p-4 text-gray-500 text-sm">Auth log data will appear here once logins occur.</div>
          ) : (
            <div className="divide-y divide-gray-700 max-h-80 overflow-y-auto">
              {authLog.map((a, i) => (
                <div key={i} className="px-4 py-2.5 flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${a.success ? 'bg-green-400' : 'bg-red-400'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white truncate">{a.email || a.ip || 'Unknown'}</div>
                    <div className="text-xs text-gray-500">{a.ip} · {new Date(a.createdAt).toLocaleString('en-IN')}</div>
                  </div>
                  <span className={`text-xs font-medium shrink-0 ${a.success ? 'text-green-400' : 'text-red-400'}`}>
                    {a.success ? '✅ OK' : '❌ Failed'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Security alerts tab */}
      {tab === 'alerts' && !loading && (
        <div className="space-y-3">
          {alerts.length === 0 && (
            <div className="text-center py-12 text-gray-600">
              <Shield className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No security alerts</p>
            </div>
          )}
          {alerts.map((a, i) => (
            <div key={i} className={`bg-gray-800 rounded-xl border p-4 ${
              a.severity === 'critical' ? 'border-red-800' : a.severity === 'warning' ? 'border-yellow-800' : 'border-gray-700'
            }`}>
              <div className="flex items-start gap-3">
                <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${
                  a.severity === 'critical' ? 'text-red-400' : 'text-yellow-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs font-semibold uppercase ${
                      a.severity === 'critical' ? 'text-red-400' : 'text-yellow-400'
                    }`}>{a.severity}</span>
                    <span className="text-xs text-gray-500">{new Date(a.createdAt).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="text-sm font-semibold text-white">{a.title || a.type}</div>
                  <div className="text-xs text-gray-400 mt-1">{a.message}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Audit log tab */}
      {tab === 'audit' && !loading && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-2">
            <Server className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-semibold text-white flex-1">Audit Log</span>
            <span className="text-[10px] text-green-400 bg-green-900/30 px-2 py-0.5 rounded-full">
              🔒 Immutable
            </span>
            <button
              onClick={exportAudit}
              className="flex items-center gap-1 text-xs px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors ml-2"
            >
              <Download className="w-3 h-3" /> Export
            </button>
          </div>
          <div className="p-3">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search audit log…"
              className="w-full bg-gray-900 text-xs text-white px-3 py-2 rounded-lg border border-gray-700 focus:outline-none focus:border-gray-500 placeholder-gray-600"
            />
          </div>
          {filteredAudit.length === 0 ? (
            <div className="p-4 text-gray-500 text-sm">No audit entries{search ? ' matching search' : ''}</div>
          ) : (
            <div className="divide-y divide-gray-700 max-h-80 overflow-y-auto font-mono">
              {filteredAudit.map((e, i) => (
                <div key={i} className="px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 text-gray-500 mb-0.5">
                    <span>{new Date(e.createdAt || e.timestamp).toLocaleString('en-IN')}</span>
                    <span className="text-purple-400">[{e.agent || e.userId || 'system'}]</span>
                    <span className={`font-semibold ${e.action?.includes('fail') || e.action?.includes('error') ? 'text-red-400' : 'text-green-400'}`}>
                      {e.action || e.type}
                    </span>
                  </div>
                  {(e.description || e.data) && (
                    <div className="text-gray-400 truncate">{e.description || JSON.stringify(e.data)}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
