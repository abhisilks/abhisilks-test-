// client/src/components/ParentChatbot.jsx
// Floating chat bubble for parent panel. Cannot access owner data.
import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';

export function ParentChatbot({ currentPage, language = 'en' }) {
  const [open, setOpen]       = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput]     = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef             = useRef(null);
  const greetedRef            = useRef(false);

  // Auto-greet on first visit of day
  useEffect(() => {
    const today = new Date().toDateString();
    const lastGreet = localStorage.getItem('parent_chatbot_greeted');
    if (!greetedRef.current && lastGreet !== today) {
      greetedRef.current = true;
      setTimeout(() => {
        setOpen(true);
        localStorage.setItem('parent_chatbot_greeted', today);
        addBotMessage('Good morning! Here is a quick summary: orders are coming in, and packing starts today. How can I help?');
      }, 2000);
    }
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function addBotMessage(text) {
    setMessages(prev => [...prev, { role: 'assistant', content: text, ts: Date.now() }]);
  }

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: text, ts: Date.now() }]);
    setLoading(true);
    try {
      const res = await api.post('/api/v1/family/chat', { message: text, currentPage, language });
      addBotMessage(res.data.response || 'I could not understand that. Please try again.');
    } catch {
      addBotMessage('Sorry, I am having trouble connecting. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating bubble */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-amber-600 text-white rounded-full shadow-lg text-2xl flex items-center justify-center hover:bg-amber-700 transition-colors"
        title="Family assistant"
      >
        💬
      </button>

      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-80 bg-white rounded-2xl shadow-2xl border border-amber-200 flex flex-col overflow-hidden"
          style={{ height: 420 }}
        >
          <div className="bg-amber-600 text-white px-4 py-3 flex justify-between items-center">
            <span className="font-semibold text-sm">AbhiSilks Family Assistant</span>
            <button onClick={() => setOpen(false)} className="text-white/80 hover:text-white">✕</button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.length === 0 && (
              <div className="text-xs text-gray-400 text-center mt-8">
                Ask about orders, earnings, or packing
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                  m.role === 'user'
                    ? 'bg-amber-600 text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-xl px-3 py-2 text-sm text-gray-400">…</div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="p-3 border-t border-gray-100 flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Type a message…"
              className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-amber-400"
            />
            <button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="bg-amber-600 text-white rounded-lg px-3 py-2 text-sm disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
}
