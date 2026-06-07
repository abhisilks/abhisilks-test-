// AdminProducts — multi-image/video, copy-paste, sub-category support
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Pencil, Trash2, Loader2, Search, X, Save, Star, AlertCircle, Upload, Clipboard, Film } from 'lucide-react';
import API from '../../api/axios';
import { useToast } from '../../context/ToastContext';

const API_BASE = import.meta.env.VITE_API_URL || '';
const toFull = (u) => (!u || u.startsWith('http') || u.startsWith('blob:') || u.startsWith('data:')) ? u : `${API_BASE}${u}`;

const EMPTY = {
  title:'', description:'', price:'', originalPrice:'',
  category:'', subCategory:'', stock:'',
  imageUrl:'', fabric:'', origin:'', color:'', isFeatured: false,
};

export default function AdminProducts() {
  const { addToast }    = useToast();
  const fileRef         = useRef(null);
  const dropRef         = useRef(null);
  const [products, setProducts]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch]       = useState('');
  const [modal, setModal]         = useState(false);
  const [editId, setEditId]       = useState(null);
  const [form, setForm]           = useState(EMPTY);
  const [delItem, setDelItem]     = useState(null);
  const [mediaFiles, setMediaFiles] = useState([]); // new files
  const [existingImages, setExistingImages] = useState([]); // server URLs
  const [dragOver, setDragOver]   = useState(false);

  // Get parent categories and sub-categories
  const parentCats = categories.filter(c => !c.parentId);
  const subCats    = categories.filter(c => c.parentId &&
    parentCats.find(p => p._id === (c.parentId?._id || c.parentId) &&
    p.name === form.category)
  );
  // Also match by name
  const selectedParent = parentCats.find(p => p.name === form.category);
  const filteredSubs   = categories.filter(c => {
    const pid = c.parentId?._id || c.parentId;
    return pid && selectedParent && pid.toString() === selectedParent._id.toString();
  });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pR, cR] = await Promise.all([
        API.get('/products', { params: { limit: 200 } }),
        API.get('/categories')
      ]);
      setProducts(pR.data.products);
      setCategories(cR.data);
    } catch { addToast('Failed to load data', 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Paste image (Ctrl+V)
  useEffect(() => {
    if (!modal) return;
    const handler = (e) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imgItem = items.find(i => i.type.startsWith('image/'));
      if (imgItem) { const f = imgItem.getAsFile(); if (f) processFiles([f]); }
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
        const { data } = await API.post('/products/upload-image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        urls.push(data.imageUrl || data.url || '');
      } catch { addToast(`Failed to upload ${m.name}`, 'error'); }
    }
    return urls;
  };

  const openAdd = () => {
    setForm(EMPTY); setEditId(null);
    setMediaFiles([]); setExistingImages([]);
    setModal(true);
  };

  const openEdit = (p) => {
    setForm({ ...p, price: String(p.price), originalPrice: String(p.originalPrice || ''), stock: String(p.stock) });
    setEditId(p._id);
    const imgs = [p.imageUrl, ...(p.images || [])].filter(Boolean);
    setExistingImages([...new Set(imgs)]);
    setMediaFiles([]);
    setModal(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(p => ({ ...p, [name]: type === 'checkbox' ? checked : value }));
    // Reset subCategory when category changes
    if (name === 'category') setForm(prev => ({ ...prev, category: value, subCategory: '' }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title || !form.price || !form.category || !form.stock) {
      addToast('Please fill all required fields', 'error'); return;
    }
    if (!form.imageUrl && existingImages.length === 0 && mediaFiles.length === 0) {
      addToast('Please add at least one image', 'error'); return;
    }
    setSaving(true); setUploading(true);
    try {
      const newUrls = await uploadAllMedia();
      setUploading(false);
      const allImages = [...existingImages, ...newUrls];
      const payload = {
        ...form,
        price:         parseFloat(form.price),
        originalPrice: parseFloat(form.originalPrice) || 0,
        stock:         parseInt(form.stock),
        imageUrl:      allImages[0] || form.imageUrl,
        images:        allImages,
      };
      if (editId) { await API.put(`/products/${editId}`, payload); addToast('Product updated!', 'success'); }
      else        { await API.post('/products', payload);           addToast('Product added!', 'success'); }
      setModal(false); fetchAll();
    } catch (e) { addToast(e.response?.data?.message || 'Save failed', 'error'); }
    finally { setSaving(false); setUploading(false); }
  };

  const handleDelete = async (id) => {
    try { await API.delete(`/products/${id}`); addToast('Deleted', 'success'); setDelItem(null); fetchAll(); }
    catch { addToast('Delete failed', 'error'); }
  };

  const filtered = products.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    (p.category || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950">Inventory Management</h2>
          <p className="text-sm text-gray-400">{products.length} products in catalogue</p>
        </div>
        <button onClick={openAdd} className="btn-rainbow flex items-center gap-2 w-fit px-5 py-2.5">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search products..." className="input-field pl-10" />
        {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"><X className="w-4 h-4" /></button>}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-12 flex justify-center shadow-card">
          <Loader2 className="w-8 h-8 animate-spin text-brand-red" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-card overflow-hidden border border-gray-50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead style={{ background: 'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
                <tr className="border-b border-gray-100">
                  {['Product','Category','Price','Stock','Featured','Actions'].map(h => (
                    <th key={h} className="px-4 py-3.5 text-left text-xs font-black text-charcoal-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} className="py-16 text-center text-gray-300 text-sm">No products found</td></tr>
                ) : filtered.map(p => (
                  <tr key={p._id} className="hover:bg-silk-cream transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={toFull(p.imageUrl)} alt={p.title}
                          className="w-12 h-14 object-cover rounded-xl bg-gray-100 shrink-0 border border-gray-100"
                          onError={e => { e.target.src='https://placehold.co/48x56/E8272A/fff?text=S'; }} />
                        <div>
                          <p className="font-semibold text-charcoal-900 line-clamp-1 max-w-[180px] text-sm">{p.title}</p>
                          <p className="text-xs text-gray-400">{p.fabric}</p>
                          {p.subCategory && <p className="text-xs text-brand-violet font-medium">{p.subCategory}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge text-white text-xs" style={{ background: '#8B2FC9' }}>{p.category}</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-black text-charcoal-950">₹{p.price.toLocaleString('en-IN')}</p>
                      {p.originalPrice > 0 && <p className="text-xs text-gray-400 line-through">₹{p.originalPrice.toLocaleString('en-IN')}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge text-xs ${p.stock===0?'bg-red-100 text-red-700':p.stock<5?'bg-amber-100 text-amber-700':'bg-green-100 text-green-700'}`}>
                        {p.stock===0?'Out of stock':`${p.stock} units`}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {p.isFeatured ? <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> : <span className="text-gray-200">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(p)} className="p-2 rounded-xl hover:bg-blue-50 text-blue-400 transition-colors"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => setDelItem(p)} className="p-2 rounded-xl hover:bg-red-50 text-red-300 transition-colors"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto admin-scroll animate-scale-in">
            <div className="sticky top-0 bg-white flex items-center justify-between px-6 py-4 border-b border-gray-100 z-10">
              <h3 className="font-display text-lg font-black text-charcoal-950">{editId ? 'Edit Product' : 'Add New Product'}</h3>
              <button onClick={() => setModal(false)} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">

              {/* Product Images — multi, paste, drag */}
              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-2">
                  Product Images / Video <span className="text-gray-400 font-normal">(multiple allowed)</span>
                </label>
                <div
                  ref={dropRef}
                  className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
                    dragOver ? 'border-brand-red bg-red-50' : 'border-gray-200 hover:border-brand-red/40'
                  }`}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false); processFiles(e.dataTransfer.files); }}
                  onClick={() => fileRef.current?.click()}
                >
                  <div className="flex justify-center gap-3 mb-2">
                    <Upload className="w-6 h-6 text-gray-300" />
                    <Clipboard className="w-6 h-6 text-gray-300" />
                    <Film className="w-6 h-6 text-gray-300" />
                  </div>
                  <p className="text-sm text-gray-400 font-medium">
                    Drop, click or <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono">Ctrl+V</kbd> paste images/videos
                  </p>
                  <p className="text-xs text-gray-300 mt-1">Any image type, MP4/WebM video • Max 20MB each</p>
                  <input ref={fileRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={e => processFiles(e.target.files)} />
                </div>

                {/* Existing images */}
                {existingImages.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {existingImages.map((url, i) => (
                      <div key={i} className="relative group w-20 h-16 rounded-xl overflow-hidden border border-gray-200">
                        <img src={toFull(url)} className="w-full h-full object-cover" onError={e => e.target.style.display='none'} />
                        <button type="button" onClick={() => setExistingImages(prev => prev.filter((_, j) => j !== i))}
                          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center">
                          <X className="w-4 h-4 text-white" />
                        </button>
                        {i === 0 && <span className="absolute bottom-0 left-0 right-0 text-[9px] text-center bg-brand-red text-white font-bold">Main</span>}
                      </div>
                    ))}
                  </div>
                )}

                {/* New files */}
                {mediaFiles.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {mediaFiles.map((m, i) => (
                      <div key={i} className="relative group w-20 h-16 rounded-xl overflow-hidden border-2 border-green-300 bg-gray-100">
                        {m.type === 'video' ? (
                          <div className="w-full h-full flex items-center justify-center bg-charcoal-800">
                            <Film className="w-5 h-5 text-white/60" />
                          </div>
                        ) : (
                          <img src={m.preview} className="w-full h-full object-cover" />
                        )}
                        <button type="button" onClick={() => { URL.revokeObjectURL(m.preview); setMediaFiles(p => p.filter((_, j) => j !== i)); }}
                          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center">
                          <X className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* URL fallback */}
                <input name="imageUrl" value={form.imageUrl} onChange={handleChange}
                  className="input-field mt-2" placeholder="Or paste image URL directly" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Product Title *</label>
                  <input name="title" value={form.title} onChange={handleChange} className="input-field" required
                    placeholder="Royal Crimson Narayanpet Cotton Saree" />
                </div>

                {/* Category + Sub-category */}
                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Category *</label>
                  <select name="category" value={form.category} onChange={handleChange} className="input-field" required>
                    <option value="">Select category</option>
                    {parentCats.map(c => <option key={c._id} value={c.name}>{c.emoji} {c.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">
                    Sub-category {filteredSubs.length === 0 && form.category ? <span className="text-gray-400 font-normal">(none added yet)</span> : ''}
                  </label>
                  {filteredSubs.length > 0 ? (
                    <select name="subCategory" value={form.subCategory} onChange={handleChange} className="input-field">
                      <option value="">All / No sub-category</option>
                      {filteredSubs.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                    </select>
                  ) : (
                    <input name="subCategory" value={form.subCategory} onChange={handleChange} className="input-field"
                      placeholder="Cotton Sarees, Silk Dress…" />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Selling Price (₹) *</label>
                  <input name="price" type="number" value={form.price} onChange={handleChange} className="input-field" required min="0" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Original / MRP (₹)</label>
                  <input name="originalPrice" type="number" value={form.originalPrice} onChange={handleChange} className="input-field" min="0" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Stock Quantity *</label>
                  <input name="stock" type="number" value={form.stock} onChange={handleChange} className="input-field" required min="0" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Fabric Type</label>
                  <input name="fabric" value={form.fabric} onChange={handleChange} className="input-field" placeholder="Pure Mulberry Silk" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Origin</label>
                  <input name="origin" value={form.origin} onChange={handleChange} className="input-field" placeholder="Narayanpet, Telangana" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Colour</label>
                  <input name="color" value={form.color} onChange={handleChange} className="input-field" placeholder="Deep Crimson & Gold" />
                </div>
                <div className="flex items-center gap-2.5 pt-2">
                  <input type="checkbox" name="isFeatured" id="feat" checked={form.isFeatured} onChange={handleChange} className="w-4 h-4 accent-brand-red" />
                  <label htmlFor="feat" className="text-sm font-bold text-charcoal-800 flex items-center gap-1.5 cursor-pointer">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> Mark as Featured
                  </label>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Description</label>
                  <textarea name="description" value={form.description} onChange={handleChange}
                    rows={3} className="input-field resize-none" placeholder="Describe the saree's weaving technique, occasion, etc." />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModal(false)} className="btn-outline-dark flex-1 py-3">Cancel</button>
                <button type="submit" disabled={saving || uploading}
                  className="btn-rainbow flex-1 py-3 flex items-center justify-center gap-2 font-bold">
                  {(saving || uploading) ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {uploading ? 'Uploading…' : saving ? 'Saving…' : editId ? 'Update Product' : 'Add Product'}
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
            <h3 className="font-display text-xl font-black text-charcoal-950 mb-2">Delete Product?</h3>
            <p className="text-sm text-gray-400 mb-6">Remove <strong>"{delItem.title?.split(' ').slice(0,4).join(' ')}…"</strong>?</p>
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
