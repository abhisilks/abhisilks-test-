// client/src/pages/admin/AdminWeavers.jsx
import React, { useState, useEffect } from 'react';
import {
  Plus, Pencil, Trash2, Loader2, Search,
  User, MapPin, Phone, X, Save, AlertCircle
} from 'lucide-react';
import API from '../../api/axios';
import { useToast } from '../../context/ToastContext';

const EMPTY = {
  name:'', phone:'', whatsapp:'', village:'', district:'',
  state:'', pincode:'', specialty:[], story:'', avgDispatchDays:3,
  isActive:true, notes:''
};

function WeaverModal({ weaver, onClose, onSaved }) {
  const { addToast } = useToast();
  const [form, setForm] = useState(weaver || EMPTY);
  const [saving, setSaving] = useState(false);
  const [specInput, setSpecInput] = useState('');
  const isEdit = !!(weaver?._id);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const addSpec = () => {
    const s = specInput.trim();
    if (s && !form.specialty.includes(s)) {
      set('specialty', [...form.specialty, s]);
    }
    setSpecInput('');
  };

  const save = async () => {
    if (!form.name.trim()) { addToast('Name is required', 'error'); return; }
    setSaving(true);
    try {
      if (isEdit) {
        await API.put(`/weavers/${weaver._id}`, form);
      } else {
        await API.post('/weavers', form);
      }
      addToast(`Weaver ${isEdit ? 'updated' : 'added'} successfully`, 'success');
      onSaved();
    } catch (err) {
      addToast(err.response?.data?.message || 'Save failed', 'error');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-2xl sm:rounded-3xl rounded-t-3xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between rounded-t-3xl">
          <h2 className="font-display font-bold text-lg text-charcoal-950">
            {isEdit ? 'Edit Weaver' : 'Add Weaver'}
          </h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Basic info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ['name','Full Name','text',true],
              ['phone','Phone Number','tel',false],
              ['whatsapp','WhatsApp Number','tel',false],
              ['village','Village','text',false],
              ['district','District','text',false],
              ['state','State','text',false],
              ['pincode','Pincode','text',false],
            ].map(([key, label, type, required]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  {label}{required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
                <input
                  type={type}
                  value={form[key]}
                  onChange={e => set(key, e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red transition-all"
                />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Avg Dispatch Days</label>
              <input type="number" min={1} max={30}
                value={form.avgDispatchDays}
                onChange={e => set('avgDispatchDays', parseInt(e.target.value) || 3)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red transition-all"
              />
            </div>
          </div>

          {/* Specialty tags */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Specialties</label>
            <div className="flex gap-2 mb-2 flex-wrap">
              {form.specialty.map(s => (
                <span key={s} className="flex items-center gap-1 px-3 py-1 bg-purple-50 text-purple-700 text-xs font-semibold rounded-full border border-purple-200">
                  {s}
                  <button onClick={() => set('specialty', form.specialty.filter(x => x !== s))}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={specInput} onChange={e => setSpecInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSpec())}
                placeholder="e.g. Kanjivaram, Banarasi…"
                className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 transition-all" />
              <button onClick={addSpec}
                className="px-3 py-2 rounded-xl bg-purple-100 text-purple-700 text-sm font-semibold hover:bg-purple-200 transition-colors">
                Add
              </button>
            </div>
          </div>

          {/* Story */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Weaver Story <span className="text-gray-400 font-normal">(used for media generation)</span>
            </label>
            <textarea value={form.story} onChange={e => set('story', e.target.value)}
              rows={3} placeholder="A short story about this weaver, their craft, and their heritage…"
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 transition-all resize-none" />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Internal Notes</label>
            <textarea value={form.notes} onChange={e => set('notes', e.target.value)}
              rows={2} placeholder="Internal notes — not shown publicly"
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 transition-all resize-none" />
          </div>

          {/* Active toggle */}
          <label className="flex items-center gap-3 cursor-pointer">
            <div className={`relative w-11 h-6 rounded-full transition-colors ${form.isActive ? 'bg-green-500' : 'bg-gray-300'}`}
              onClick={() => set('isActive', !form.isActive)}>
              <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${form.isActive ? 'left-5' : 'left-0.5'}`} />
            </div>
            <span className="text-sm font-semibold text-charcoal-800">Active</span>
          </label>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-4 flex gap-3">
          <button onClick={onClose}
            className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-sm font-bold text-charcoal-700 hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button onClick={save} disabled={saving}
            className="flex-1 py-3 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60"
            style={{ background:'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving…' : 'Save Weaver'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminWeavers() {
  const { addToast } = useToast();
  const [weavers, setWeavers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [modal, setModal]     = useState(null); // null | 'add' | weaverObj
  const [deleting, setDeleting] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/weavers');
      setWeavers(data);
    } catch { addToast('Failed to load weavers', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete weaver "${name}"? This cannot be undone.`)) return;
    setDeleting(id);
    try {
      await API.delete(`/weavers/${id}`);
      addToast('Weaver deleted', 'success');
      load();
    } catch { addToast('Delete failed', 'error'); }
    finally { setDeleting(''); }
  };

  const filtered = weavers.filter(w =>
    w.name.toLowerCase().includes(search.toLowerCase()) ||
    w.state?.toLowerCase().includes(search.toLowerCase()) ||
    w.specialty?.some(s => s.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-charcoal-950">Weavers</h1>
          <p className="text-sm text-gray-400 mt-0.5">{weavers.length} registered weavers in the ecosystem</p>
        </div>
        <button onClick={() => setModal('add')}
          className="flex items-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-bold shadow-btn hover:shadow-btn-lg transition-all active:scale-95"
          style={{ background:'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
          <Plus className="w-4 h-4" /> Add Weaver
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, state, or specialty…"
          className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red transition-all" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-brand-red" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <User className="w-10 h-10 mx-auto text-gray-300" />
          <p className="text-gray-400 font-semibold">{search ? 'No weavers match your search' : 'No weavers added yet'}</p>
          {!search && (
            <button onClick={() => setModal('add')}
              className="text-sm font-bold text-brand-red hover:underline">
              Add your first weaver →
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(w => (
            <div key={w._id} className="card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                    style={{ background:'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
                    {w.name[0]}
                  </div>
                  <div>
                    <p className="font-bold text-charcoal-950">{w.name}</p>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${w.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {w.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setModal(w)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-blue-50 text-blue-600 transition-colors">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(w._id, w.name)} disabled={deleting === w._id}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-500 transition-colors">
                    {deleting === w._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {(w.village || w.state) && (
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <MapPin className="w-3 h-3" />
                  {[w.village, w.district, w.state].filter(Boolean).join(', ')}
                </div>
              )}
              {w.phone && (
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Phone className="w-3 h-3" />
                  {w.phone}
                </div>
              )}
              {w.specialty?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {w.specialty.map(s => (
                    <span key={s} className="px-2 py-0.5 bg-purple-50 text-purple-700 text-[11px] font-semibold rounded-full border border-purple-100">
                      {s}
                    </span>
                  ))}
                </div>
              )}
              {w.story && (
                <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{w.story}</p>
              )}
              <div className="flex items-center justify-between text-xs text-gray-400 pt-1 border-t border-gray-100">
                <span>Avg dispatch: <strong className="text-charcoal-800">{w.avgDispatchDays} days</strong></span>
                <span>{w.products?.length || 0} products</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <WeaverModal
          weaver={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(); }}
        />
      )}
    </div>
  );
}
