// client/src/pages/admin/AdminAgent.jsx
// Live customer conversations — view all chats, override AI, mark human-handled.
import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, User, AlertTriangle, RefreshCw, Loader2, CheckCircle, Bot } from 'lucide-react';
import API from '../../api/axios';

const CHANNEL_COLORS = { whatsapp:'#25D366', instagram:'#E1306C', facebook:'#1877F2', voice:'#8B2FC9', web:'#0071BC' };
const CHANNEL_EMOJIS = { whatsapp:'💬', instagram:'📸', facebook:'📘', voice:'📞', web:'🌐' };

export default function AdminAgent() {
  const [conversations, setConversations] = useState([]);
  const [selected,      setSelected]      = useState(null);
  const [turns,         setTurns]         = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [loadingTurns,  setLoadingTurns]  = useState(false);
  const bottomRef = useRef(null);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/agent/conversations');
      setConversations(data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const loadTurns = async (phone) => {
    setLoadingTurns(true);
    try {
      const { data } = await API.get(`/agent/conversations/${encodeURIComponent(phone)}`);
      setTurns(data);
    } catch (err) { console.error(err); }
    finally { setLoadingTurns(false); }
  };

  useEffect(() => { loadConversations(); }, []);
  useEffect(() => { if (selected) loadTurns(selected._id); }, [selected]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [turns]);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950">Customer Conversations</h2>
          <p className="text-sm text-gray-400">AI-managed chats • Override or escalate as needed</p>
        </div>
        <button onClick={loadConversations} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-200px)]">
        {/* Conversation list */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-brand-red" /></div>
          ) : conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <MessageCircle className="w-12 h-12 text-gray-200" />
              <p className="text-sm text-gray-400">No conversations yet</p>
            </div>
          ) : conversations.map(c => (
            <button key={c._id} onClick={() => setSelected(c)}
              className={`w-full text-left px-4 py-3 border-b border-gray-50 hover:bg-silk-warm transition-colors ${selected?._id === c._id ? 'bg-silk-warm' : ''}`}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-black shrink-0"
                  style={{ background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
                  {CHANNEL_EMOJIS[c.channel] || '💬'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-charcoal-900 truncate">{c._id}</p>
                    {c.flagged && <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />}
                  </div>
                  <p className="text-xs text-gray-400 truncate">{c.lastMessage}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-gray-400">{c.turnCount} msgs</p>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Chat view */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-card flex flex-col">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-full gap-3">
              <MessageCircle className="w-16 h-16 text-gray-200" />
              <p className="text-sm text-gray-400">Select a conversation to view</p>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center"
                  style={{ background: CHANNEL_COLORS[selected.channel] + '22' }}>
                  <span style={{ color: CHANNEL_COLORS[selected.channel] }}>{CHANNEL_EMOJIS[selected.channel]}</span>
                </div>
                <div>
                  <p className="font-bold text-charcoal-950">{selected._id}</p>
                  <p className="text-xs text-gray-400 capitalize">{selected.channel} · {selected.turnCount} messages</p>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingTurns ? (
                  <div className="flex items-center justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-brand-red" /></div>
                ) : turns.map(t => (
                  <div key={t._id} className={`flex gap-2 ${t.role === 'agent' ? 'justify-end' : 'justify-start'}`}>
                    {t.role !== 'agent' && (
                      <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-3.5 h-3.5 text-gray-500" />
                      </div>
                    )}
                    <div className={`max-w-xs rounded-2xl px-3 py-2 text-sm ${
                      t.role === 'agent'
                        ? 'text-white rounded-br-sm'
                        : t.role === 'owner_override'
                        ? 'bg-blue-50 text-blue-800 rounded-bl-sm border border-blue-200'
                        : 'bg-gray-100 text-charcoal-900 rounded-bl-sm'
                    }`} style={t.role === 'agent' ? { background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' } : {}}>
                      {t.message}
                      {t.flagged && <p className="text-xs text-red-300 mt-1">⚠️ Flagged: {t.flagReason}</p>}
                    </div>
                    {t.role === 'agent' && (
                      <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                        style={{ background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
                        <Bot className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
