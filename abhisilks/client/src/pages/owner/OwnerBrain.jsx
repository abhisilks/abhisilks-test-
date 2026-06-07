// OwnerBrain.jsx — /owner/brain: Automaton Command Center
import React, { useState, useEffect, useRef } from 'react';
import {
  Brain, Activity, Zap, ZapOff, RefreshCw, AlertTriangle,
  RotateCcw, StopCircle, FileText, Eye, EyeOff, Clock,
} from 'lucide-react';
import api from '../../api/axios';
import { useAutomatonSocket } from '../../hooks/useAutomatonSocket';

const AGENTS = [
  { key: 'customer_agent',  label: 'Customer Agent' },
  { key: 'creative_agent',  label: 'Creative Agent' },
  { key: 'fraud_checker',   label: 'Fraud Checker' },
  { key: 'voice_agent',     label: 'Voice Agent' },
];

export default function OwnerBrain() {
  const [status,   setStatus]   = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [freezing, setFreezing] = useState(false);
  const [logs,     setLogs]     = useState([]);
  const [paused,   setPaused]   = useState(false);
  const [rules,    setRules]    = useState(null);
  const [showRules,setShowRules]= useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editConfirm, setEditConfirm] = useState('');
  const logsRef = useRef(null);

  const ts = () => new Date().toLocaleTimeString('en-IN');

  async function loadStatus() {
    try {
      const { data } = await api.get('/api/automaton/status');
      setStatus(data);
    } catch { /* automaton may be offline */ }
    finally { setLoading(false); }
  }

  async function loadRules() {
    try {
      const { data } = await api.get('/api/v1/voice/rules');
      setRules(data);
    } catch {
      setRules({ content: '(Rules file unavailable)', checksum: '—', lastModified: null });
    }
  }

  async function freeze() {
    if (!confirm('Freeze the automaton? All active tasks will halt immediately.')) return;
    setFreezing(true);
    try {
      await api.post('/api/automaton/freeze');
      await loadStatus();
      addLog('⛔', 'SYSTEM', 'FREEZE', 'Automaton frozen by owner', 'error');
    } finally { setFreezing(false); }
  }

  async function unfreeze() {
    try {
      await api.post('/api/automaton/unfreeze');
      await loadStatus();
      addLog('✅', 'SYSTEM', 'UNFREEZE', 'Automaton resumed', 'success');
    } catch (e) { alert(e.message); }
  }

  async function restartAgent(key) {
    try {
      await api.post(`/api/automaton/restart-agent`, { agent: key });
      addLog('🔄', key.toUpperCase(), 'RESTART', 'Agent restart requested', 'warning');
    } catch {
      addLog('❌', key.toUpperCase(), 'RESTART', 'Failed — automaton offline', 'error');
    }
  }

  async function emergencyStop() {
    if (!confirm('Emergency stop all child agents? This cannot be undone without manual restart.')) return;
    try {
      await api.post('/api/automaton/emergency-stop');
      addLog('🚨', 'SYSTEM', 'EMERGENCY STOP', 'All child agents halted', 'error');
    } catch {
      addLog('❌', 'SYSTEM', 'EMERGENCY STOP', 'Command failed', 'error');
    }
  }

  function addLog(icon, agent, action, result, type = 'success') {
    const colors = { success: 'text-green-400', warning: 'text-yellow-400', error: 'text-red-400' };
    const entry = { ts: ts(), agent, action, result, color: colors[type] || 'text-gray-400' };
    setLogs(l => [entry, ...l].slice(0, 200));
  }

  // Socket: live agent events (hook expects role string, events come via useEffect in hook)
  useAutomatonSocket('owner');

  useEffect(() => { loadStatus(); }, []);
  useEffect(() => {
    if (!paused && logsRef.current) {
      logsRef.current.scrollTop = 0;
    }
  }, [logs, paused]);

  const isRunning = status?.isRunning && !status?.isFrozen;
  const isFrozen  = status?.isFrozen;
  const tier      = status?.walletBalance > 10000 ? 'Healthy' : status?.walletBalance > 3000 ? 'Low' : 'Critical';
  const tierColor = tier === 'Healthy' ? 'text-green-400' : tier === 'Low' ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Brain className="w-5 h-5 text-purple-400" /> Automaton Brain
        </h1>
        <button onClick={loadStatus} className="p-2 text-gray-400 hover:text-white">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="text-gray-400 text-sm">Connecting to automaton…</div>
      ) : (
        <>
          {/* Status cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatusCard
              label="Status"
              value={isFrozen ? 'FROZEN' : isRunning ? 'Running' : 'Stopped'}
              color={isFrozen ? 'text-red-400' : isRunning ? 'text-green-400' : 'text-yellow-400'}
              pulse={isRunning}
            />
            <StatusCard
              label="Wallet"
              value={status?.walletBalance != null ? `₹${((status.walletBalance)/100).toFixed(0)}` : '—'}
              sub={tier}
              color={tierColor}
            />
            <StatusCard label="Pending Approvals" value={status?.pendingApprovals ?? '—'} color="text-orange-400" />
            <StatusCard label="Active Agents" value={status?.activeAgents ?? '—'} color="text-blue-400" />
          </div>

          {/* Last action */}
          {status?.lastActionAt && (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Clock className="w-3 h-3" />
              Last action: {new Date(status.lastActionAt).toLocaleString('en-IN')}
            </div>
          )}

          {/* Freeze / Unfreeze */}
          <div className="flex flex-wrap gap-3">
            {!isFrozen ? (
              <button
                onClick={freeze}
                disabled={freezing}
                className="flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-xl font-semibold text-white transition-colors"
              >
                <ZapOff className="w-4 h-4" />
                {freezing ? 'Freezing…' : 'FREEZE Automaton'}
              </button>
            ) : (
              <button
                onClick={unfreeze}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 rounded-xl font-semibold text-white transition-colors"
              >
                <Zap className="w-4 h-4" /> UNFREEZE
              </button>
            )}
            <button
              onClick={emergencyStop}
              className="flex items-center gap-2 px-4 py-3 bg-gray-800 hover:bg-red-900/40 border border-gray-700 hover:border-red-700 rounded-xl text-sm text-gray-300 hover:text-red-300 transition-colors"
            >
              <StopCircle className="w-4 h-4" /> Emergency Stop All
            </button>
          </div>

          {isFrozen && (
            <div className="flex items-center gap-3 p-4 bg-red-900/30 border border-red-800 rounded-xl text-red-300 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              Automaton is FROZEN. All tasks halted. Click UNFREEZE to resume.
            </div>
          )}

          {/* Agent restart buttons */}
          <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Restart Individual Agents</div>
            <div className="flex flex-wrap gap-2">
              {AGENTS.map(a => (
                <button
                  key={a.key}
                  onClick={() => restartAgent(a.key)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-gray-300 hover:text-white transition-colors"
                >
                  <RotateCcw className="w-3 h-3" /> {a.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live agent log */}
          <div className="bg-gray-900 rounded-xl border border-gray-800">
            <div className="px-4 py-3 border-b border-gray-800 flex items-center gap-2 text-xs text-gray-400 font-mono">
              <Activity className="w-3 h-3 text-green-400" /> AGENT LOG
              <button
                onClick={() => setPaused(p => !p)}
                className="ml-auto flex items-center gap-1 text-gray-500 hover:text-gray-300"
              >
                {paused ? <><Eye className="w-3 h-3" /> Resume</> : <><EyeOff className="w-3 h-3" /> Pause</>}
              </button>
            </div>
            <div
              ref={logsRef}
              className="h-52 overflow-y-auto p-4 font-mono text-xs space-y-1"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
            >
              {logs.length === 0 ? (
                <span className="text-gray-600">No log entries yet. Actions will appear here.</span>
              ) : logs.map((l, i) => (
                <div key={i} className={`flex gap-2 ${l.color}`}>
                  <span className="text-gray-600 shrink-0">[{l.ts}]</span>
                  <span className="text-gray-500 shrink-0">[{l.agent}]</span>
                  <span className="text-gray-400 shrink-0">[{l.action}]</span>
                  <span>{l.result}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Rules viewer */}
          <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
            <div
              className="px-4 py-3 border-b border-gray-700 flex items-center gap-2 cursor-pointer hover:bg-gray-750"
              onClick={() => { setShowRules(s => !s); if (!rules) loadRules(); }}
            >
              <FileText className="w-4 h-4 text-purple-400" />
              <span className="text-sm font-semibold text-white">Rules File (abhisilks-rules.txt)</span>
              {rules && (
                <span className="ml-auto text-xs text-green-400">✅ Loaded</span>
              )}
              {!rules && showRules && (
                <span className="ml-auto text-xs text-yellow-400">Loading…</span>
              )}
            </div>
            {showRules && rules && (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Checksum: <code className="text-gray-400">{rules.checksum || '—'}</code></span>
                  {rules.lastModified && (
                    <span>Modified: {new Date(rules.lastModified).toLocaleString('en-IN')}</span>
                  )}
                </div>
                <pre className="text-xs text-green-300 bg-gray-900 rounded-lg p-4 overflow-x-auto max-h-64 overflow-y-auto whitespace-pre-wrap break-words">
                  {rules.content}
                </pre>
                {!editMode ? (
                  <button
                    onClick={() => setEditMode(true)}
                    className="text-xs px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 hover:text-white transition-colors"
                  >
                    Edit rules…
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-yellow-400">Type "I UNDERSTAND" to confirm you want to edit the rules file.</p>
                    <input
                      value={editConfirm}
                      onChange={e => setEditConfirm(e.target.value)}
                      placeholder="I UNDERSTAND"
                      className="w-full bg-gray-900 text-xs text-white px-3 py-2 rounded-lg border border-yellow-700 focus:outline-none focus:border-yellow-500"
                    />
                    <div className="flex gap-2">
                      <button
                        disabled={editConfirm !== 'I UNDERSTAND'}
                        onClick={() => alert('Rules editing via file system — SSH to server to edit abhisilks-rules.txt')}
                        className="text-xs px-3 py-1.5 bg-yellow-700 disabled:opacity-30 hover:bg-yellow-600 rounded-lg text-white transition-colors"
                      >
                        Open Editor
                      </button>
                      <button
                        onClick={() => { setEditMode(false); setEditConfirm(''); }}
                        className="text-xs px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function StatusCard({ label, value, sub, color, pulse }) {
  return (
    <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className={`text-lg font-bold flex items-center gap-2 ${color}`}>
        {pulse && <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse shrink-0" />}
        {value}
      </div>
      {sub && <div className={`text-xs mt-0.5 ${color} opacity-70`}>{sub}</div>}
    </div>
  );
}
