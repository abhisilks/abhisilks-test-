// OwnerConversations.jsx — /owner/conversations: live customer chats
import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare, User, AlertCircle, Filter,
  Send, UserCheck, Bot, StickyNote, ArrowLeft,
} from 'lucide-react';
import api from '../../api/axios';

const PLATFORMS = ['All', 'WhatsApp', 'Instagram', 'Facebook'];
const STATUSES  = ['All', 'Active', 'Escalated', 'Resolved'];
const SENTIMENTS = ['All', 'Positive', 'Neutral', 'Negative'];
const SENTIMENT_EMOJI = { positive: '😊', neutral: '😐', negative: '😠' };
const STATUS_COLOR = {
  active:    'bg-green-900/40 text-green-400',
  escalated: 'bg-red-900/40 text-red-400',
  resolved:  'bg-gray-700 text-gray-400',
};

export default function OwnerConversations() {
  const [convs,     setConvs]     = useState([]);
  const [selected,  setSelected]  = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [platform,  setPlatform]  = useState('All');
  const [status,    setStatus]    = useState('All');
  const [sentiment, setSentiment] = useState('All');
  const [note,      setNote]      = useState('');
  const [isTakingOver, setIsTakingOver] = useState(false);
  const [ownerMsg,  setOwnerMsg]  = useState('');
  const messagesRef = useRef(null);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/api/agent/conversations');
      setConvs(Array.isArray(data) ? data : []);
    } catch { setConvs([]); }
    finally { setLoading(false); }
  }

  async function sendOwnerMessage() {
    if (!ownerMsg.trim() || !selected) return;
    try {
      await api.post(`/api/agent/conversations/${selected._id}/message`, { text: ownerMsg, fromOwner: true });
      setOwnerMsg('');
      load();
    } catch { alert('Failed to send'); }
  }

  async function addNote() {
    if (!note.trim() || !selected) return;
    try {
      await api.post(`/api/agent/conversations/${selected._id}/note`, { text: note });
      setNote('');
    } catch { /* best-effort */ }
  }

  async function escalate() {
    try {
      await api.post(`/api/agent/conversations/${selected._id}/escalate`);
      load();
    } catch { /* best-effort */ }
  }

  async function handBack() {
    setIsTakingOver(false);
    try {
      await api.post(`/api/agent/conversations/${selected._id}/hand-back`);
    } catch { /* best-effort */ }
  }

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
  }, [selected]);

  const filtered = convs.filter(c => {
    if (platform  !== 'All' && c.channel?.toLowerCase() !== platform.toLowerCase()) return false;
    if (status    !== 'All' && c.status?.toLowerCase() !== status.toLowerCase())   return false;
    if (sentiment !== 'All' && c.sentiment?.toLowerCase() !== sentiment.toLowerCase()) return false;
    return true;
  });

  const stats = {
    active:    convs.filter(c => c.status === 'active').length,
    escalated: convs.filter(c => c.status === 'escalated' || c.flagged).length,
    resolved:  convs.filter(c => c.status === 'resolved').length,
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col space-y-4">
      <h1 className="text-xl font-bold text-white flex items-center gap-2 shrink-0">
        <MessageSquare className="w-5 h-5 text-blue-400" /> Conversations
      </h1>

      {/* Stats bar */}
      <div className="flex gap-4 text-xs shrink-0">
        <span className="text-green-400">{stats.active} active</span>
        <span className="text-red-400">{stats.escalated} escalated</span>
        <span className="text-gray-500">{stats.resolved} resolved today</span>
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        {/* Conversation list */}
        <div className={`${selected ? 'hidden lg:flex' : 'flex'} flex-col w-full lg:w-72 shrink-0 space-y-3`}>
          {/* Filters */}
          <div className="space-y-2 shrink-0">
            <FilterRow label="Platform" options={PLATFORMS} value={platform} onChange={setPlatform} />
            <FilterRow label="Status"   options={STATUSES}  value={status}   onChange={setStatus} />
            <FilterRow label="Mood"     options={SENTIMENTS} value={sentiment} onChange={setSentiment} />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
            {loading && <div className="text-gray-400 text-sm">Loading…</div>}
            {!loading && filtered.length === 0 && (
              <div className="text-center py-12 text-gray-600">
                <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No conversations</p>
              </div>
            )}
            {filtered.map((c, i) => (
              <button
                key={i}
                onClick={() => setSelected(c)}
                className={`w-full text-left bg-gray-800 rounded-xl border p-3 flex items-start gap-3 hover:border-gray-600 transition-colors ${
                  selected?._id === c._id ? 'border-brand-red' : 'border-gray-700'
                }`}
              >
                <div className={`w-2 h-2 rounded-full shrink-0 mt-2 ${c.flagged || c.status === 'escalated' ? 'bg-red-400' : 'bg-green-400'}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-sm text-white font-medium truncate">{c.customerId?.name || c._id || 'Customer'}</span>
                    <span className="shrink-0">{SENTIMENT_EMOJI[c.sentiment] || ''}</span>
                  </div>
                  <div className="text-xs text-gray-400 truncate mt-0.5">{c.lastMessage || '—'}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${STATUS_COLOR[c.status] || 'bg-gray-700 text-gray-400'}`}>
                      {c.status || 'active'}
                    </span>
                    {c.channel && <span className="text-xs text-gray-600">{c.channel}</span>}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Conversation detail */}
        {selected && (
          <div className="flex-1 flex flex-col bg-gray-800 rounded-2xl border border-gray-700 min-w-0">
            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-3 shrink-0">
              <button onClick={() => setSelected(null)} className="lg:hidden p-1 text-gray-400 hover:text-white">
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-white">{selected.customerId?.name || 'Customer'}</div>
                <div className="text-xs text-gray-500">{selected.channel} · {SENTIMENT_EMOJI[selected.sentiment]} {selected.sentiment}</div>
              </div>
              <div className="flex gap-2">
                {!isTakingOver ? (
                  <button
                    onClick={() => setIsTakingOver(true)}
                    className="text-xs px-3 py-1.5 bg-blue-700/40 hover:bg-blue-700/60 text-blue-300 rounded-lg flex items-center gap-1 transition-colors"
                  >
                    <UserCheck className="w-3 h-3" /> Take over
                  </button>
                ) : (
                  <button
                    onClick={handBack}
                    className="text-xs px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg flex items-center gap-1 transition-colors"
                  >
                    <Bot className="w-3 h-3" /> Hand to AI
                  </button>
                )}
                <button
                  onClick={escalate}
                  className="text-xs px-3 py-1.5 bg-red-900/40 hover:bg-red-900/60 text-red-400 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <AlertCircle className="w-3 h-3" /> Escalate
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={messagesRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
              {(selected.messages || []).map((m, i) => (
                <div key={i} className={`flex gap-2 ${m.role === 'user' ? '' : 'flex-row-reverse'}`}>
                  <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs ${
                    m.role === 'user' ? 'bg-gray-700' : 'bg-blue-800'
                  }`}>
                    {m.role === 'user' ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
                  </div>
                  <div className={`max-w-[70%] space-y-0.5 ${m.role === 'user' ? '' : 'items-end flex flex-col'}`}>
                    <div className={`px-3 py-2 rounded-2xl text-sm ${
                      m.role === 'user'
                        ? 'bg-gray-700 text-white rounded-tl-none'
                        : 'bg-blue-700 text-white rounded-tr-none'
                    }`}>
                      {m.content}
                      {m.isAI && <span className="ml-1 text-[10px] opacity-60">AI</span>}
                    </div>
                    {m.timestamp && (
                      <div className="text-[10px] text-gray-600 px-1">
                        {new Date(m.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {(!selected.messages || selected.messages.length === 0) && (
                <div className="text-center text-gray-600 text-sm py-8">No messages in this conversation</div>
              )}
            </div>

            {/* Internal note */}
            <div className="px-4 pt-2 border-t border-gray-700 flex gap-2 shrink-0">
              <input
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Internal note (not visible to customer)"
                className="flex-1 bg-gray-900 text-xs text-gray-300 px-3 py-2 rounded-lg border border-gray-700 placeholder-gray-600 focus:outline-none italic"
              />
              <button onClick={addNote} className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-400">
                <StickyNote className="w-3 h-3" />
              </button>
            </div>

            {/* Owner reply */}
            {isTakingOver && (
              <div className="px-4 py-3 flex gap-2 shrink-0">
                <input
                  value={ownerMsg}
                  onChange={e => setOwnerMsg(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendOwnerMessage()}
                  placeholder="Type a message to customer…"
                  className="flex-1 bg-gray-900 text-sm text-white px-3 py-2 rounded-xl border border-blue-700 focus:outline-none"
                />
                <button
                  onClick={sendOwnerMessage}
                  className="p-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-white transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function FilterRow({ label, options, value, onChange }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
      <span className="text-[10px] text-gray-600 shrink-0 w-14">{label}</span>
      {options.map(o => (
        <button
          key={o}
          onClick={() => onChange(o)}
          className={`px-2 py-1 rounded-full text-[10px] font-medium shrink-0 transition-colors ${
            value === o ? 'bg-gray-600 text-white' : 'bg-gray-800 text-gray-500 hover:text-gray-300'
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
