// AdminCategories — with image upload, AI emoji suggestions, seasonal emoji, sub-categories
import React, { useState, useEffect, useRef } from 'react';
import {
  Plus, Pencil, Trash2, Loader2, X, Save, AlertCircle,
  Upload, Sparkles, RefreshCw, Image
} from 'lucide-react';
import API from '../../api/axios';
import { useToast } from '../../context/ToastContext';

const API_BASE = import.meta.env.VITE_API_URL || '';
const toFull = (u) => (!u || u.startsWith('http') || u.startsWith('blob:') || u.startsWith('data:')) ? u : `${API_BASE}${u}`;

// Seasonal emoji mapping
const SEASONAL_EMOJI = {
  jan: '❄️', feb: '💝', mar: '🌸', apr: '🌺', may: '🌼',
  jun: '☀️', jul: '🌧️', aug: '🪔', sep: '🎊', oct: '🎃',
  nov: '🍂', dec: '✨'
};
const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const getCurrentSeasonEmoji = () => SEASONAL_EMOJI[months[new Date().getMonth()]];

// Common emoji suggestions by keyword
const EMOJI_MAP = [
  { keys: ['silk','silks'], emoji: '🧵' },
  { keys: ['cotton','cottons'], emoji: '🌿' },
  { keys: ['saree','sari','sarees'], emoji: '👘' },
  { keys: ['dress','dresses'], emoji: '👗' },
  { keys: ['narayanpet'], emoji: '🏺' },
  { keys: ['kanjivaram','kanchi'], emoji: '💎' },
  { keys: ['banarasi','banaras'], emoji: '🌸' },
  { keys: ['chanderi'], emoji: '✨' },
  { keys: ['paithani'], emoji: '🦚' },
  { keys: ['uppada'], emoji: '🎨' },
  { keys: ['pochampally','ikat'], emoji: '🔷' },
  { keys: ['lehenga'], emoji: '💃' },
  { keys: ['dupatta'], emoji: '🎀' },
  { keys: ['blouse'], emoji: '👚' },
  { keys: ['kids','children'], emoji: '👶' },
  { keys: ['wedding','bridal'], emoji: '💒' },
  { keys: ['festival'], emoji: '🎉' },
  { keys: ['casual'], emoji: '😊' },
];

const suggestEmoji = (name) => {
  const lower = name.toLowerCase();
  for (const e of EMOJI_MAP) {
    if (e.keys.some(k => lower.includes(k))) return e.emoji;
  }
  return getCurrentSeasonEmoji();
};

const PASTEL_COLORS = [
  '#FFE5EC','#E3F2FD','#FFF8E1','#E8F5E9',
  '#F3E5F5','#FFF3E0','#E8EAF6','#FCE4EC',
  '#E0F7FA','#F9FBE7','#FFF9C4','#F1F8E9',
];

const EMPTY = { name: '', description: '', emoji: '', color: '', parentId: '' };

export default function AdminCategories() {
  const { addToast }        = useToast();
  const fileRef             = useRef(null);
  const [cats, setCats]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [modal, setModal]     = useState(false);
  const [editId, setEditId]   = useState(null);
  const [form, setForm]       = useState(EMPTY);
  const [delItem, setDelItem] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [existingImage, setExistingImage] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const parentCats = cats.filter(c => !c.parentId);
  const load = async () => {
    setLoading(true);
    try { const { data } = await API.get('/categories'); setCats(data || []); }
    catch { addToast('Failed to load categories', 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  // Paste image
  useEffect(() => {
    if (!modal) return;
    const handler = (e) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imgItem = items.find(i => i.type.startsWith('image/'));
      if (imgItem) {
        const f = imgItem.getAsFile();
        if (f) { setImageFile(f); setImagePreview(URL.createObjectURL(f)); }
      }
    };
    window.addEventListener('paste', handler);
    return () => window.removeEventListener('paste', handler);
  }, [modal]);

  const handleFileInput = (e) => {
    const f = e.target.files?.[0];
    if (f) { setImageFile(f); setImagePreview(URL.createObjectURL(f)); }
  };

  const handleDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f && f.type.startsWith('image/')) { setImageFile(f); setImagePreview(URL.createObjectURL(f)); }
  };

  // AI emoji suggestion via Anthropic API
  const handleAISuggest = async () => {
    if (!form.name.trim()) { addToast('Enter a category name first', 'error'); return; }
    setAiLoading(true);
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 100,
          messages: [{
            role: 'user',
            content: `Suggest the single most fitting emoji for an Indian saree/textile category named "${form.name}". Reply with ONLY the emoji character, nothing else.`
          }]
        })
      });
      const data = await res.json();
      const suggested = data.content?.[0]?.text?.trim() || suggestEmoji(form.name);
      setForm(p => ({ ...p, emoji: suggested }));
      addToast('AI suggested an emoji!', 'success');
    } catch {
      // Fallback to local suggestion
      const fallback = suggestEmoji(form.name);
      setForm(p => ({ ...p, emoji: fallback }));
    } finally { setAiLoading(false); }
  };

  const handleSeasonalEmoji = () => {
    const seasonal = getCurrentSeasonEmoji();
    setForm(p => ({ ...p, emoji: seasonal }));
    addToast(`Updated to seasonal emoji: ${seasonal}`, 'success');
  };

  const openAdd = () => {
    setForm(EMPTY); setEditId(null);
    setImageFile(null); setImagePreview(''); setExistingImage('');
    setModal(true);
  };

  const openEdit = (cat) => {
    setForm({ name: cat.name, description: cat.description || '', emoji: cat.emoji || '', color: cat.color || '', parentId: cat.parentId ? (cat.parentId._id || cat.parentId) : '' });
    setEditId(cat._id);
    setExistingImage(cat.imageUrl || '');
    setImageFile(null); setImagePreview('');
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { addToast('Category name required', 'error'); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v !== undefined && v !== null) fd.append(k, v); });
      if (imageFile) fd.append('image', imageFile);
      else if (existingImage) fd.append('imageUrl', existingImage);

      if (editId) { await API.put(`/categories/${editId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }); addToast('Category updated!', 'success'); }
      else        { await API.post('/categories', fd, { headers: { 'Content-Type': 'multipart/form-data' } });          addToast('Category added!', 'success'); }
      setModal(false); load();
    } catch (err) { addToast(err.response?.data?.message || 'Save failed', 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try { await API.delete(`/categories/${id}`); addToast('Category deleted', 'success'); setDelItem(null); load(); }
    catch { addToast('Delete failed', 'error'); }
  };

  const currentImg = imagePreview || toFull(existingImage);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950">Categories</h2>
          <p className="text-sm text-gray-400">{parentCats.length} main · {cats.length - parentCats.length} sub-categories</p>
        </div>
        <button onClick={openAdd} className="btn-rainbow flex items-center gap-2 w-fit px-5 py-2.5">
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>
      <div className="h-0.5 rainbow-bar rounded-full" />

      {loading ? (
        <div className="bg-white rounded-2xl p-12 flex justify-center shadow-card">
          <Loader2 className="w-8 h-8 animate-spin text-brand-violet" />
        </div>
      ) : (
        <div className="space-y-2">
          {parentCats.map(cat => {
            const subs = cats.filter(c => (c.parentId?._id || c.parentId)?.toString() === cat._id.toString());
            const img  = cat.imageUrl || cat.autoImageUrl || '';
            return (
              <div key={cat._id} className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
                <div className="flex items-center gap-3 p-4">
                  <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-gray-100 flex items-center justify-center"
                    style={{ background: cat.color ? cat.color + '22' : '#f5f5f5' }}>
                    {img ? (
                      <img src={toFull(img)} alt={cat.name} className="w-full h-full object-cover"
                        onError={e => { e.target.style.display='none'; e.target.nextSibling?.removeAttribute('style'); }} />
                    ) : null}
                    <span className="text-2xl" style={{ display: img ? 'none' : 'block' }}>{cat.emoji || '🧵'}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-charcoal-900 text-sm">{cat.name}</p>
                    {cat.description && <p className="text-xs text-gray-400 line-clamp-1">{cat.description}</p>}
                    {subs.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {subs.map(s => (
                          <span key={s._id} className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                            style={{ background: '#F3E5F5', color: '#8B2FC9' }}>
                            {s.emoji} {s.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => openEdit(cat)} className="p-2 rounded-xl hover:bg-blue-50 text-blue-400 transition-colors"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => setDelItem(cat)} className="p-2 rounded-xl hover:bg-red-50 text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                {/* Sub-category rows */}
                {subs.map(sub => (
                  <div key={sub._id} className="flex items-center gap-3 px-4 py-2.5 border-t border-gray-50 bg-gray-50/60 ml-8">
                    <span className="text-base">{sub.emoji || '•'}</span>
                    <p className="text-sm text-charcoal-700 flex-1">{sub.name}</p>
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(sub)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-400 transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setDelItem(sub)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
          {parentCats.length === 0 && (
            <div className="bg-white rounded-2xl p-16 text-center shadow-card">
              <p className="text-gray-300 text-sm">No categories yet</p>
              <button onClick={openAdd} className="btn-rainbow mt-4 px-8 py-3">Add First Category</button>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto animate-scale-in">
            <div className="sticky top-0 bg-white flex items-center justify-between px-6 py-4 border-b border-gray-100 z-10">
              <h3 className="font-display text-lg font-black text-charcoal-950">{editId ? 'Edit Category' : 'Add Category'}</h3>
              <button onClick={() => setModal(false)} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">

              {/* Parent category */}
              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Category type</label>
                <select name="parentId" value={form.parentId}
                  onChange={e => setForm(p => ({ ...p, parentId: e.target.value }))}
                  className="input-field">
                  <option value="">Main category</option>
                  {parentCats.filter(p => p._id !== editId).map(p => (
                    <option key={p._id} value={p._id}>Sub-category of: {p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Category Name *</label>
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  className="input-field" required placeholder="e.g. Narayanpet, Cotton Sarees" />
              </div>

              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Description</label>
                <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  rows={2} className="input-field resize-none" placeholder="Short description…" />
              </div>

              {/* Emoji — manual + AI + seasonal */}
              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Emoji</label>
                <div className="flex gap-2">
                  <input value={form.emoji} onChange={e => setForm(p => ({ ...p, emoji: e.target.value }))}
                    className="input-field flex-1 text-2xl" placeholder="🧵" maxLength={4} />
                  <button type="button" onClick={handleAISuggest} disabled={aiLoading}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all border border-purple-200 text-purple-600 hover:bg-purple-50 shrink-0 disabled:opacity-50">
                    {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    AI
                  </button>
                  <button type="button" onClick={handleSeasonalEmoji}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold border border-amber-200 text-amber-600 hover:bg-amber-50 shrink-0">
                    <RefreshCw className="w-4 h-4" />
                    Season
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Current season: {getCurrentSeasonEmoji()} · AI picks best emoji for your category name
                </p>
              </div>

              {/* Color */}
              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-2">Icon background colour</label>
                <div className="flex flex-wrap gap-2">
                  {PASTEL_COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm(p => ({ ...p, color: c }))}
                      className={`w-8 h-8 rounded-lg border-2 transition-all ${form.color === c ? 'border-brand-red scale-110' : 'border-transparent'}`}
                      style={{ background: c }} />
                  ))}
                  <input type="color" value={form.color || '#ffffff'}
                    onChange={e => setForm(p => ({ ...p, color: e.target.value }))}
                    className="w-8 h-8 rounded-lg cursor-pointer border border-gray-200 p-0.5" />
                </div>
              </div>

              {/* Category image upload */}
              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-2">
                  Category Image <span className="text-gray-400 font-normal">(optional — shows instead of emoji)</span>
                </label>
                <div className="flex gap-3 items-start">
                  <div
                    className={`flex-1 border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                      dragOver ? 'border-brand-red bg-red-50' : 'border-gray-200 hover:border-brand-red/40'
                    }`}
                    onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload className="w-5 h-5 text-gray-300 mx-auto mb-1" />
                    <p className="text-xs text-gray-400">Drop, click or <kbd className="px-1 bg-gray-100 rounded text-[10px] font-mono">Ctrl+V</kbd> paste</p>
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileInput} />
                  </div>
                  {currentImg && (
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200 shrink-0">
                      <img src={currentImg} className="w-full h-full object-cover"
                        onError={e => e.target.style.display='none'} />
                      <button type="button"
                        onClick={() => { setImageFile(null); setImagePreview(''); setExistingImage(''); }}
                        className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center">
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setModal(false)} className="btn-outline-dark flex-1 py-3">Cancel</button>
                <button type="submit" disabled={saving}
                  className="btn-rainbow flex-1 py-3 flex items-center justify-center gap-2 font-bold">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {saving ? 'Saving…' : editId ? 'Update' : 'Add Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {delItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-7 animate-scale-in text-center">
            <AlertCircle className="w-10 h-10 text-brand-red mx-auto mb-3" />
            <h3 className="font-display text-xl font-black text-charcoal-950 mb-2">Delete Category?</h3>
            <p className="text-sm text-gray-400 mb-1">Remove <strong>"{delItem.name}"</strong>?</p>
            {!delItem.parentId && <p className="text-xs text-amber-600 mb-5">⚠️ All sub-categories will also be deleted.</p>}
            <div className="flex gap-3">
              <button onClick={() => setDelItem(null)} className="btn-outline-dark flex-1 py-3">Cancel</button>
              <button onClick={() => handleDelete(delItem._id)}
                className="flex-1 py-3 rounded-xl text-white font-bold" style={{ background: '#E8272A' }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
