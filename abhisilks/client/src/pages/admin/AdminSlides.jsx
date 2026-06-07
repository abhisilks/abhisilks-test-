import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Plus, Trash2, Pencil, Loader2, X, Save,
  Image, Upload, AlertCircle, ChevronUp, ChevronDown,
  Clipboard, Film, Search
} from 'lucide-react';
import API from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import resolveUrl from '../../utils/imageUrl';

const EMPTY_FORM = {
  title: '', titleAccent: '', subtitle: '',
  badge: '', ctaText: 'Shop Collections',
  bgColor: '#1E2028',
  linkType: 'none', linkValue: '',
  imageUrl: '',
};

export default function AdminSlides() {
  const { addToast }        = useToast();
  const [slides, setSlides] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [uploading, setUploading] = useState(false);
  const [modal, setModal]         = useState(false);
  const [editId, setEditId]       = useState(null);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [mediaFiles, setMediaFiles]     = useState([]);
  const [existingUrls, setExistingUrls] = useState([]);
  const [delItem, setDelItem]     = useState(null);
  const [dragOver, setDragOver]   = useState(false);

  // For link pickers
  const [categories, setCategories]   = useState([]);
  const [products, setProducts]       = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [showProductPicker, setShowProductPicker] = useState(false);

  const fileRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/slides/all');
      setSlides(data || []);
    } catch { addToast('Failed to load slides', 'error'); }
    finally { setLoading(false); }
  };

  // Load categories + products when modal opens
  const loadLinkData = async () => {
    try {
      const [catRes, prodRes] = await Promise.all([
        API.get('/categories'),
        API.get('/products', { params: { limit: 200 } }),
      ]);
      setCategories((catRes.data || []).filter(c => !c.parentId));
      setProducts(prodRes.data.products || []);
    } catch {}
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { if (modal) loadLinkData(); }, [modal]);

  // Paste from clipboard
  useEffect(() => {
    if (!modal) return;
    const handler = async (e) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imgItem = items.find(i => i.type.startsWith('image/'));
      if (!imgItem) return;
      const file = imgItem.getAsFile();
      if (file) processFiles([file]);
    };
    window.addEventListener('paste', handler);
    return () => window.removeEventListener('paste', handler);
  }, [modal]);

  const processFiles = (files) => {
    const newMedia = Array.from(files).map(file => ({
      file,
      preview: URL.createObjectURL(file),
      type: file.type.startsWith('video/') ? 'video' : 'image',
      name: file.name,
    }));
    setMediaFiles(prev => [...prev, ...newMedia]);
  };

  const uploadAllMedia = async () => {
    const urls = [];
    for (const m of mediaFiles) {
      const fd = new FormData();
      fd.append('image', m.file);
      try {
        const { data } = await API.post('/slides/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        urls.push(data.imageUrl || data.url || '');
      } catch { addToast(`Failed to upload ${m.name}`, 'error'); }
    }
    return urls;
  };

  const openAdd = () => {
    setForm(EMPTY_FORM); setEditId(null);
    setMediaFiles([]); setExistingUrls([]);
    setProductSearch(''); setShowProductPicker(false);
    setModal(true);
  };

  const openEdit = (slide) => {
    setForm({
      title: slide.title || '', titleAccent: slide.titleAccent || '',
      subtitle: slide.subtitle || '', badge: slide.badge || '',
      ctaText: slide.ctaText || 'Shop Collections',
      bgColor: slide.bgColor || '#1E2028',
      linkType: slide.linkType || 'none', linkValue: slide.linkValue || '',
      imageUrl: slide.mediaUrl || slide.imageUrl || '',
    });
    const urls = [slide.mediaUrl || slide.imageUrl, ...(slide.mediaUrls || [])].filter(Boolean);
    setExistingUrls([...new Set(urls)]);
    setMediaFiles([]);
    setEditId(slide._id);
    setProductSearch(''); setShowProductPicker(false);
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { addToast('Title is required', 'error'); return; }
    setSaving(true); setUploading(true);
    try {
      const newUrls = await uploadAllMedia();
      setUploading(false);
      const allUrls = [...existingUrls, ...newUrls];
      const payload = {
        ...form,
        mediaUrl: allUrls[0] || form.imageUrl || '',
        imageUrl: allUrls[0] || form.imageUrl || '',
        mediaUrls: allUrls,
      };
      if (editId) { await API.put(`/slides/${editId}`, payload); addToast('Slide updated!', 'success'); }
      else        { await API.post('/slides', payload);           addToast('Slide added!', 'success'); }
      setModal(false); load();
    } catch (err) { addToast(err.response?.data?.message || 'Save failed', 'error'); }
    finally { setSaving(false); setUploading(false); }
  };

  const handleDelete = async (id) => {
    try { await API.delete(`/slides/${id}`); addToast('Deleted', 'success'); setDelItem(null); load(); }
    catch { addToast('Delete failed', 'error'); }
  };

  const handleMove = async (id, dir) => {
    try { await API.patch(`/slides/${id}/reorder`, { direction: dir }); load(); } catch {}
  };

  const filteredProducts = products.filter(p =>
    !productSearch ||
    p.title.toLowerCase().includes(productSearch.toLowerCase()) ||
    (p.category || '').toLowerCase().includes(productSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950">Hero Slides</h2>
          <p className="text-sm text-gray-400">{slides.length} slide{slides.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={openAdd} className="btn-rainbow flex items-center gap-2 w-fit px-5 py-2.5">
          <Plus className="w-4 h-4" /> Add Slide
        </button>
      </div>
      <div className="h-0.5 rainbow-bar rounded-full" />

      {loading ? (
        <div className="bg-white rounded-2xl p-12 flex justify-center shadow-card">
          <Loader2 className="w-8 h-8 animate-spin text-brand-violet" />
        </div>
      ) : slides.length === 0 ? (
        <div className="bg-white rounded-2xl p-16 text-center shadow-card">
          <Image className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <p className="font-display text-xl font-bold text-gray-400">No slides yet</p>
          <button onClick={openAdd} className="btn-rainbow mt-5 px-8 py-3">Add First Slide</button>
        </div>
      ) : (
        <div className="space-y-3">
          {slides.map((slide, idx) => {
            const imgUrl = resolveUrl(slide.mediaUrl || slide.imageUrl || '');
            const extraCount = (slide.mediaUrls || []).length;
            return (
              <div key={slide._id} className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
                <div className="flex items-center gap-3 p-4">
                  <div className="w-24 h-16 rounded-xl overflow-hidden shrink-0 border border-gray-100 relative"
                    style={{ background: slide.bgColor || '#1E2028' }}>
                    {imgUrl
                      ? <img src={imgUrl} alt={slide.title} className="w-full h-full object-cover" onError={e => { e.target.style.display='none'; }} />
                      : <div className="w-full h-full flex items-center justify-center"><Image className="w-6 h-6 text-white/40" /></div>
                    }
                    {extraCount > 1 && (
                      <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] font-bold px-1 rounded">+{extraCount-1}</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-charcoal-950 truncate">
                      {slide.title} {slide.titleAccent && <span className="text-brand-violet">{slide.titleAccent}</span>}
                    </p>
                    {slide.subtitle && <p className="text-xs text-gray-400 truncate">{slide.subtitle}</p>}
                    <p className="text-xs text-gray-300 mt-0.5">
                      {slide.linkType !== 'none' ? `→ ${slide.linkType}: ${slide.linkValue}` : 'No link'}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => handleMove(slide._id,'up')} disabled={idx===0}
                      className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 disabled:opacity-30">
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleMove(slide._id,'down')} disabled={idx===slides.length-1}
                      className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 disabled:opacity-30">
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button onClick={() => openEdit(slide)}
                      className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-blue-50 text-blue-400">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDelItem(slide)}
                      className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Modal ── */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl animate-scale-in max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white rounded-t-3xl z-10">
              <h3 className="font-display text-lg font-black text-charcoal-950">
                {editId ? 'Edit Slide' : 'Add Hero Slide'}
              </h3>
              <button onClick={() => setModal(false)} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5">

              {/* ── Media upload ── */}
              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-2">
                  Images / Videos <span className="text-gray-400 font-normal">(multiple, any type)</span>
                </label>
                <div
                  className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${dragOver ? 'border-brand-red bg-red-50' : 'border-gray-200 hover:border-brand-red/40'}`}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false); processFiles(e.dataTransfer.files); }}
                  onClick={() => fileRef.current?.click()}
                >
                  <div className="flex justify-center gap-3 mb-1.5">
                    <Upload className="w-6 h-6 text-gray-300" />
                    <Clipboard className="w-6 h-6 text-gray-300" />
                    <Film className="w-6 h-6 text-gray-300" />
                  </div>
                  <p className="text-sm text-gray-400 font-medium">
                    Drop, click to browse, or <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono">Ctrl+V</kbd> paste
                  </p>
                  <p className="text-xs text-gray-300 mt-1">Any image or video · multiple files OK · max 50MB</p>
                  <input ref={fileRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={e => processFiles(e.target.files)} />
                </div>

                {/* Existing media previews */}
                {existingUrls.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-bold text-gray-400 mb-2">Current media:</p>
                    <div className="flex flex-wrap gap-2">
                      {existingUrls.map((url, i) => (
                        <div key={i} className="relative group w-20 h-14 rounded-xl overflow-hidden border border-gray-100">
                          <img src={resolveUrl(url)} className="w-full h-full object-cover" onError={e => e.target.style.display='none'} />
                          <button type="button" onClick={() => setExistingUrls(p => p.filter((_,j) => j!==i))}
                            className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center">
                            <X className="w-4 h-4 text-white" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* New file previews */}
                {mediaFiles.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-bold text-gray-400 mb-2">New files ({mediaFiles.length}):</p>
                    <div className="flex flex-wrap gap-2">
                      {mediaFiles.map((m, i) => (
                        <div key={i} className="relative group w-20 h-14 rounded-xl overflow-hidden border-2 border-brand-red/30 bg-gray-100">
                          {m.type === 'video'
                            ? <div className="w-full h-full flex items-center justify-center bg-charcoal-800"><Film className="w-5 h-5 text-white/60" /></div>
                            : <img src={m.preview} className="w-full h-full object-cover" />}
                          <button type="button" onClick={() => { URL.revokeObjectURL(m.preview); setMediaFiles(p => p.filter((_,j) => j!==i)); }}
                            className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center">
                            <X className="w-4 h-4 text-white" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <input value={form.imageUrl} onChange={e => setForm(p => ({ ...p, imageUrl: e.target.value }))}
                  placeholder="Or paste image URL directly"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm mt-3 focus:outline-none focus:ring-2 focus:ring-brand-red/30" />
              </div>

              {/* ── Title fields ── */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Title *</label>
                  <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                    placeholder="Handloom" className="input-field" required />
                </div>
                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Accent word</label>
                  <input value={form.titleAccent} onChange={e => setForm(p => ({ ...p, titleAccent: e.target.value }))}
                    placeholder="Heritage" className="input-field" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Subtitle</label>
                <textarea value={form.subtitle} onChange={e => setForm(p => ({ ...p, subtitle: e.target.value }))}
                  rows={2} className="input-field resize-none" placeholder="One line about this collection…" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Badge text</label>
                  <input value={form.badge} onChange={e => setForm(p => ({ ...p, badge: e.target.value }))}
                    placeholder="✦ New Arrivals" className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Button text</label>
                  <input value={form.ctaText} onChange={e => setForm(p => ({ ...p, ctaText: e.target.value }))}
                    placeholder="Shop Collections" className="input-field" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Background colour</label>
                <div className="flex gap-2 items-center">
                  <input type="color" value={form.bgColor} onChange={e => setForm(p => ({ ...p, bgColor: e.target.value }))}
                    className="w-10 h-10 rounded-lg cursor-pointer border border-gray-200 p-0.5" />
                  <input value={form.bgColor} onChange={e => setForm(p => ({ ...p, bgColor: e.target.value }))}
                    className="input-field flex-1 font-mono" placeholder="#1E2028" />
                </div>
              </div>

              {/* ── Link section ── */}
              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Button link (optional)</label>
                <select value={form.linkType}
                  onChange={e => setForm(p => ({ ...p, linkType: e.target.value, linkValue: '' }))}
                  className="input-field mb-3">
                  <option value="none">No link</option>
                  <option value="category">Category page</option>
                  <option value="product">Product page</option>
                  <option value="url">Custom URL</option>
                </select>

                {/* CATEGORY — dropdown of existing categories */}
                {form.linkType === 'category' && (
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1.5">Select Category</label>
                    {categories.length === 0 ? (
                      <p className="text-xs text-gray-400 italic">No categories found — add categories first</p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {categories.map(cat => (
                          <button key={cat._id} type="button"
                            onClick={() => setForm(p => ({ ...p, linkValue: cat.name }))}
                            className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-sm font-semibold text-left transition-all ${
                              form.linkValue === cat.name
                                ? 'border-brand-red bg-red-50 text-brand-red'
                                : 'border-gray-100 hover:border-gray-300 text-charcoal-700'
                            }`}>
                            <span className="text-base">{cat.emoji || '🧵'}</span>
                            <span className="truncate">{cat.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {form.linkValue && (
                      <p className="text-xs text-brand-red font-semibold mt-2">
                        ✓ Selected: {form.linkValue}
                      </p>
                    )}
                  </div>
                )}

                {/* PRODUCT — searchable picker from inventory */}
                {form.linkType === 'product' && (
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1.5">Select Product from Inventory</label>
                    <div className="relative mb-2">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        value={productSearch}
                        onChange={e => setProductSearch(e.target.value)}
                        placeholder="Search products by name or category…"
                        className="input-field pl-9"
                      />
                    </div>
                    {form.linkValue && (
                      <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-xl mb-2">
                        <span className="text-green-600 text-xs font-bold">✓ Selected product ID:</span>
                        <span className="text-xs font-mono text-gray-600 truncate">{form.linkValue}</span>
                        <button type="button" onClick={() => setForm(p => ({ ...p, linkValue: '' }))}
                          className="ml-auto text-gray-400 hover:text-red-400">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <div className="border border-gray-100 rounded-2xl overflow-hidden max-h-56 overflow-y-auto">
                      {filteredProducts.length === 0 ? (
                        <p className="text-xs text-gray-400 text-center py-6 italic">
                          {products.length === 0 ? 'No products in inventory yet' : 'No products match your search'}
                        </p>
                      ) : filteredProducts.slice(0, 30).map(p => {
                        const img = resolveUrl(p.imageUrl);
                        const isSelected = form.linkValue === p._id;
                        return (
                          <button key={p._id} type="button"
                            onClick={() => setForm(prev => ({ ...prev, linkValue: p._id }))}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors border-b border-gray-50 last:border-0 ${
                              isSelected ? 'bg-red-50' : 'hover:bg-silk-cream'
                            }`}>
                            <img src={img} alt={p.title}
                              className="w-10 h-12 object-cover rounded-lg shrink-0 border border-gray-100 bg-gray-100"
                              onError={e => { e.target.src='https://placehold.co/40x48/E8272A/fff?text=S'; }} />
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-semibold line-clamp-1 ${isSelected ? 'text-brand-red' : 'text-charcoal-900'}`}>
                                {p.title}
                              </p>
                              <p className="text-xs text-gray-400">{p.category} · ₹{p.price?.toLocaleString('en-IN')}</p>
                            </div>
                            {isSelected && <span className="text-brand-red text-sm shrink-0">✓</span>}
                          </button>
                        );
                      })}
                    </div>
                    {filteredProducts.length > 30 && (
                      <p className="text-xs text-gray-400 text-center mt-1">Showing 30 of {filteredProducts.length} — search to narrow down</p>
                    )}
                  </div>
                )}

                {/* Custom URL */}
                {form.linkType === 'url' && (
                  <input value={form.linkValue} onChange={e => setForm(p => ({ ...p, linkValue: e.target.value }))}
                    placeholder="https://…" className="input-field" />
                )}
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setModal(false)} className="btn-outline-dark flex-1 py-3">Cancel</button>
                <button type="submit" disabled={saving || uploading}
                  className="btn-rainbow flex-1 py-3 flex items-center justify-center gap-2 font-bold">
                  {(saving || uploading) ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {uploading ? 'Uploading…' : saving ? 'Saving…' : editId ? 'Update Slide' : 'Add Slide'}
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
            <h3 className="font-display text-xl font-black text-charcoal-950 mb-2">Delete Slide?</h3>
            <p className="text-sm text-gray-400 mb-6">Remove <strong>"{delItem.title}"</strong>? Cannot be undone.</p>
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
