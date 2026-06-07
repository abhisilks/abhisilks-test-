// AddressBook.jsx — saved address management
import React, { useState, useEffect } from 'react';
import { MapPin, Plus, Edit2, Trash2, CheckCircle, X, Loader2 } from 'lucide-react';
import API from '../../api/axios';

export default function AddressBook() {
  const [addresses, setAddresses] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [editing,   setEditing]   = useState(null); // null | 'new' | address._id
  const [form,      setForm]      = useState(blankForm());
  const [saving,    setSaving]    = useState(false);

  function blankForm() {
    return { label: 'Home', name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India' };
  }

  async function load() {
    setLoading(true);
    try {
      const { data } = await API.get('/api/v1/addresses');
      setAddresses(Array.isArray(data) ? data : []);
    } catch { setAddresses([]); }
    finally { setLoading(false); }
  }

  async function save() {
    setSaving(true);
    try {
      if (editing === 'new') {
        const { data } = await API.post('/api/v1/addresses', form);
        setAddresses(prev => [...prev, data]);
      } else {
        const { data } = await API.put(`/api/v1/addresses/${editing}`, form);
        setAddresses(prev => prev.map(a => a._id === editing ? data : a));
      }
      setEditing(null);
    } catch (e) { alert('Could not save address: ' + (e.response?.data?.message || e.message)); }
    finally { setSaving(false); }
  }

  async function remove(id) {
    if (!confirm('Delete this address?')) return;
    await API.delete(`/api/v1/addresses/${id}`).catch(() => {});
    setAddresses(prev => prev.filter(a => a._id !== id));
  }

  async function setDefault(id) {
    await API.put(`/api/v1/addresses/${id}/default`).catch(() => {});
    setAddresses(prev => prev.map(a => ({ ...a, isDefault: a._id === id })));
  }

  function startEdit(a) {
    setForm({ ...blankForm(), ...a });
    setEditing(a._id);
  }

  function startNew() {
    setForm(blankForm());
    setEditing('new');
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-charcoal-950 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-brand-red" /> My Addresses
        </h2>
        <button
          onClick={startNew}
          className="flex items-center gap-1.5 text-sm px-3 py-2 bg-brand-red text-white rounded-xl hover:bg-red-700 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Add address
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-brand-red" />
        </div>
      )}

      {!loading && addresses.length === 0 && !editing && (
        <div className="text-center py-12 text-gray-400">
          <MapPin className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No saved addresses</p>
          <button onClick={startNew} className="mt-3 text-sm text-brand-red hover:underline">Add your first address</button>
        </div>
      )}

      {/* Address list */}
      <div className="space-y-3">
        {addresses.map(a => (
          <div
            key={a._id}
            className={`border rounded-2xl p-4 transition-colors ${a.isDefault ? 'border-brand-red bg-red-50' : 'border-gray-200 bg-white'}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{a.label || 'Address'}</span>
                  {a.isDefault && (
                    <span className="flex items-center gap-1 text-xs text-brand-red font-medium">
                      <CheckCircle className="w-3 h-3" /> Default
                    </span>
                  )}
                </div>
                <div className="text-sm font-semibold text-charcoal-900">{a.name}</div>
                <div className="text-sm text-gray-600 mt-0.5">
                  {[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(', ')}
                </div>
                {a.phone && <div className="text-xs text-gray-400 mt-0.5">{a.phone}</div>}
              </div>
              <div className="flex gap-1 shrink-0">
                {!a.isDefault && (
                  <button
                    onClick={() => setDefault(a._id)}
                    className="p-2 rounded-lg text-gray-400 hover:text-brand-red hover:bg-red-50 transition-colors"
                    title="Set as default"
                  >
                    <CheckCircle className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => startEdit(a)}
                  className="p-2 rounded-lg text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => remove(a._id)}
                  className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit form */}
      {editing && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-charcoal-900">{editing === 'new' ? 'Add address' : 'Edit address'}</h3>
            <button onClick={() => setEditing(null)} className="p-1 text-gray-400 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'label',   label: 'Label',       placeholder: 'Home / Office / Other' },
              { key: 'name',    label: 'Full name',   placeholder: 'Name on address', full: false },
              { key: 'phone',   label: 'Phone',       placeholder: '10-digit mobile' },
              { key: 'line1',   label: 'Address line 1', placeholder: 'Building, street', span: true },
              { key: 'line2',   label: 'Line 2 (optional)', placeholder: 'Area, landmark', span: true },
              { key: 'city',    label: 'City',        placeholder: 'City' },
              { key: 'state',   label: 'State',       placeholder: 'State' },
              { key: 'pincode', label: 'Pincode',     placeholder: '6 digits' },
            ].map(f => (
              <div key={f.key} className={f.span ? 'col-span-2' : ''}>
                <label className="block text-xs text-gray-500 mb-1">{f.label}</label>
                <input
                  value={form[f.key] || ''}
                  onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-red"
                />
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button
              onClick={save}
              disabled={saving || !form.name.trim() || !form.line1.trim() || !form.city.trim()}
              className="flex items-center gap-2 px-5 py-2.5 bg-brand-red text-white rounded-xl text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Save address
            </button>
            <button
              onClick={() => setEditing(null)}
              className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
