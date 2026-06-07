// client/src/pages/admin/AdminKnowledge.jsx
// Onyx knowledge base CRUD — Q&A entries the agent uses to answer customers.
import React, { useState, useEffect } from 'react';
import { Plus, Search, Trash2, Edit2, CheckCircle, Loader2, BookOpen } from 'lucide-react';
import API from '../../api/axios';

const CATEGORIES = ['product_info','shipping_policy','return_policy','payment_info','size_guide','care_instructions','weaver_stories','faq','business_info','promotion'];

export default function AdminKnowledge() {
  const [entries,  setEntries]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [category, setCategory] = useState('');
  const [editing,  setEditing]  = useState(null);
  const [saving,   setSaving]   = useState(false);
  const [form,     setForm]     = useState({ question: '', answer: '', category: 'faq', keywords: '' });

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search)   params.q        = search;
      if (category) params.category = category;
      const { data } = await API.get('/knowledge/search', { params });
      setEntries(data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search, category]);

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...form, keywords: form.keywords.split(',').map(k => k.trim()).filter(Boolean) };
      if (editing) {
        await API.put(`/knowledge/${editing}`, payload);
      } else {
        await API.post('/knowledge', payload);
      }
      setForm({ question: '', answer: '', category: 'faq', keywords: '' });
      setEditing(null);
      load();
    } catch (err) { alert(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!confirm('Deactivate this entry?')) return;
    try { await API.delete(`/knowledge/${id}`); load(); }
    catch (err) { alert('Failed to delete'); }
  };

  const startEdit = (e) => {
    setEditing(e._id);
    setForm({ question: e.question, answer: e.answer, category: e.category, keywords: (e.keywords || []).join(', ') });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950">Knowledge Base</h2>
          <p className="text-sm text-gray-400">Q&amp;A entries used by the AI agent to answer customers</p>
        </div>
      </div>

      {/* Add / Edit form */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
        <h3 className="font-display font-black text-charcoal-950">{editing ? 'Edit Entry' : 'Add New Entry'}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-charcoal-700 mb-1">Question</label>
            <input value={form.question} onChange={e => setForm(p => ({...p, question: e.target.value}))}
              placeholder="What is your return policy?" className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-charcoal-700 mb-1">Answer</label>
            <textarea value={form.answer} onChange={e => setForm(p => ({...p, answer: e.target.value}))}
              rows={3} placeholder="Returns are accepted within 7 days with an unboxing video..." className="input-field resize-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">Category</label>
            <select value={form.category} onChange={e => setForm(p => ({...p, category: e.target.value}))} className="input-field">
              {CATEGORIES.map(c => <option key={c} value={c}>{c.replace(/_/g,' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">Keywords (comma-separated)</label>
            <input value={form.keywords} onChange={e => setForm(p => ({...p, keywords: e.target.value}))}
              placeholder="return, refund, video" className="input-field" />
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={save} disabled={saving || !form.question || !form.answer}
            className="btn-rainbow px-6 py-2.5 flex items-center gap-2 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {editing ? 'Update Entry' : 'Add Entry'}
          </button>
          {editing && (
            <button onClick={() => { setEditing(null); setForm({ question:'', answer:'', category:'faq', keywords:'' }); }}
              className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold hover:bg-gray-50">
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Search + filter */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search entries…" className="bg-transparent text-sm outline-none flex-1" />
        </div>
        <select value={category} onChange={e => setCategory(e.target.value)}
          className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm font-semibold text-charcoal-700">
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c.replace(/_/g,' ')}</option>)}
        </select>
      </div>

      {/* Entries list */}
      {loading ? (
        <div className="flex items-center justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-brand-red" /></div>
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <BookOpen className="w-12 h-12 text-gray-200" />
          <p className="text-sm text-gray-400">No entries yet — add your first Q&amp;A above</p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map(e => (
            <div key={e._id} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="badge bg-purple-100 text-purple-700 text-xs capitalize">{e.category.replace(/_/g,' ')}</span>
                    {e.isVerified && <CheckCircle className="w-3.5 h-3.5 text-green-500" />}
                    {e.usageCount > 0 && <span className="text-xs text-gray-400">used {e.usageCount}×</span>}
                  </div>
                  <p className="font-bold text-sm text-charcoal-900">{e.question}</p>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2">{e.answer}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => startEdit(e)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-brand-blue transition-colors">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => remove(e._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-brand-red transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
