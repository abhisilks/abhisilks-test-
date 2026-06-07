import React, { useState } from 'react';
import {
  Phone, Mail, MapPin, Instagram, Facebook, Youtube,
  MessageCircle, Save, CheckCircle, Globe, Settings,
  ExternalLink, Plus, Trash2, Edit3
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const STORAGE_KEY = 'abhisilks_global_settings';

const DEFAULT_SETTINGS = {
  phones: [
    { label: 'Primary',   number: '+91 94407 77070', tel: '+919440777070' },
    { label: 'Secondary', number: '+91 89855 38703', tel: '+918985538703' },
    { label: 'Support',   number: '+91 91821 98428', tel: '+919182198428' },
  ],
  email:     'abhisilks777@gmail.com',
  location:  'Abhi Silks, Road No.3, Banjara Hills, Hyderabad – 500034, Telangana',
  mapsLink:  'https://maps.google.com/?q=Banjara+Hills+Hyderabad',
  instagram: 'https://www.instagram.com/abhisilks_sarees',
  facebook:  'https://www.facebook.com/',
  youtube:   'https://www.youtube.com/@abhisilks3684',
  whatsapp:  'https://wa.me/919440777070',
  twitter:   '',
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch { return { ...DEFAULT_SETTINGS }; }
}

export default function AdminSettings() {
  const { addToast } = useToast();
  const [settings, setSettings] = useState(loadSettings);
  const [saved, setSaved] = useState(false);
  const [editingPhone, setEditingPhone] = useState(null); // index or null
  const [newPhone, setNewPhone] = useState({ label: '', number: '', tel: '' });
  const [addingPhone, setAddingPhone] = useState(false);

  const set = (key, value) => setSettings(p => ({ ...p, [key]: value }));

  const saveSettings = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setSaved(true);
      addToast('Settings saved successfully!', 'success');
      setTimeout(() => setSaved(false), 2500);
    } catch {
      addToast('Failed to save settings', 'error');
    }
  };

  const removePhone = (idx) => {
    setSettings(p => ({ ...p, phones: p.phones.filter((_, i) => i !== idx) }));
  };

  const addPhone = () => {
    if (!newPhone.label || !newPhone.number) return;
    const tel = newPhone.tel || newPhone.number.replace(/\s+/g, '').replace('+', '');
    setSettings(p => ({ ...p, phones: [...p.phones, { ...newPhone, tel }] }));
    setNewPhone({ label: '', number: '', tel: '' });
    setAddingPhone(false);
  };

  const updatePhone = (idx, field, value) => {
    setSettings(p => ({
      ...p,
      phones: p.phones.map((ph, i) => i === idx ? { ...ph, [field]: value } : ph)
    }));
  };

  const InputRow = ({ icon: Icon, label, value, onChange, type = 'text', placeholder = '' }) => (
    <div className="space-y-1.5">
      <label className="text-xs font-bold text-charcoal-600 uppercase tracking-wider flex items-center gap-1.5">
        <Icon className="w-3.5 h-3.5" style={{ color: '#0071BC' }} /> {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="input-field"
      />
    </div>
  );

  const SectionCard = ({ title, icon: Icon, color, children }) => (
    <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100"
        style={{ background: `linear-gradient(135deg,${color}08,${color}03)` }}>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: `${color}15` }}>
          <Icon className="w-4.5 h-4.5" style={{ color }} />
        </div>
        <h3 className="font-display font-black text-charcoal-950 text-base">{title}</h3>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950 flex items-center gap-2">
            <Settings className="w-6 h-6" style={{ color: '#8B2FC9' }} />
            Global Settings
          </h2>
          <p className="text-sm text-gray-400 mt-0.5">Manage contact info, social links & store details</p>
        </div>
        <button
          onClick={saveSettings}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-bold shadow-btn transition-all active:scale-95"
          style={{ background: saved ? '#39B54A' : 'linear-gradient(135deg,#0071BC,#2E3192)' }}>
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? 'Saved!' : 'Save Changes'}
        </button>
      </div>

      {/* Contact Info */}
      <SectionCard title="Contact Information" icon={Phone} color="#39B54A">
        {/* Phones */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-charcoal-600 uppercase tracking-wider flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-brand-green" /> Phone Numbers
          </label>
          {settings.phones.map((ph, i) => (
            <div key={i} className="flex items-center gap-2 bg-silk-warm rounded-xl px-3 py-2.5 border border-gray-100">
              {editingPhone === i ? (
                <div className="flex-1 grid grid-cols-2 gap-2">
                  <input value={ph.label} onChange={e => updatePhone(i, 'label', e.target.value)}
                    placeholder="Label" className="input-field text-xs py-1.5 px-2" />
                  <input value={ph.number} onChange={e => updatePhone(i, 'number', e.target.value)}
                    placeholder="+91 XXXXX XXXXX" className="input-field text-xs py-1.5 px-2" />
                  <button onClick={() => setEditingPhone(null)}
                    className="col-span-2 py-1 bg-brand-blue text-white text-xs rounded-lg font-bold">Done</button>
                </div>
              ) : (
                <>
                  <div className="flex-1">
                    <span className="text-[10px] font-black text-gray-400 uppercase">{ph.label}</span>
                    <p className="text-sm font-semibold text-charcoal-900">{ph.number}</p>
                  </div>
                  <button onClick={() => setEditingPhone(i)}
                    className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-400 hover:text-blue-600 transition-colors">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => removePhone(i)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-red-300 hover:text-brand-red transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          ))}

          {addingPhone ? (
            <div className="bg-blue-50 rounded-xl p-3 border border-blue-100 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input value={newPhone.label} onChange={e => setNewPhone(p => ({ ...p, label: e.target.value }))}
                  placeholder="Label (e.g. Primary)" className="input-field text-xs py-2 px-2.5" />
                <input value={newPhone.number} onChange={e => setNewPhone(p => ({ ...p, number: e.target.value }))}
                  placeholder="+91 XXXXX XXXXX" className="input-field text-xs py-2 px-2.5" />
              </div>
              <div className="flex gap-2">
                <button onClick={addPhone}
                  className="flex-1 py-1.5 bg-brand-blue text-white text-xs rounded-lg font-bold">Add</button>
                <button onClick={() => { setAddingPhone(false); setNewPhone({ label:'', number:'', tel:'' }); }}
                  className="flex-1 py-1.5 bg-gray-100 text-gray-600 text-xs rounded-lg font-bold">Cancel</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setAddingPhone(true)}
              className="flex items-center gap-2 text-xs font-bold text-brand-blue hover:text-brand-indigo transition-colors px-2 py-1.5">
              <Plus className="w-3.5 h-3.5" /> Add Phone Number
            </button>
          )}
        </div>

        <InputRow icon={Mail} label="Email Address" value={settings.email}
          onChange={v => set('email', v)} type="email" placeholder="store@example.com" />

        <InputRow icon={MapPin} label="Physical Address" value={settings.location}
          onChange={v => set('location', v)} placeholder="Street, City, State – PIN" />

        <InputRow icon={Globe} label="Google Maps Link" value={settings.mapsLink}
          onChange={v => set('mapsLink', v)} placeholder="https://maps.google.com/..." />

        {settings.mapsLink && (
          <a href={settings.mapsLink} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue hover:underline">
            <ExternalLink className="w-3.5 h-3.5" /> Preview Maps Link
          </a>
        )}
      </SectionCard>

      {/* Social Media */}
      <SectionCard title="Social Media Links" icon={Instagram} color="#EC008C">
        <InputRow icon={Instagram} label="Instagram" value={settings.instagram}
          onChange={v => set('instagram', v)} placeholder="https://instagram.com/..." />
        <InputRow icon={Facebook} label="Facebook" value={settings.facebook}
          onChange={v => set('facebook', v)} placeholder="https://facebook.com/..." />
        <InputRow icon={Youtube} label="YouTube" value={settings.youtube}
          onChange={v => set('youtube', v)} placeholder="https://youtube.com/@..." />
        <InputRow icon={MessageCircle} label="WhatsApp Number (with country code)" value={settings.whatsapp}
          onChange={v => set('whatsapp', v)} placeholder="https://wa.me/91XXXXXXXXXX" />
        <InputRow icon={Globe} label="Twitter / X" value={settings.twitter}
          onChange={v => set('twitter', v)} placeholder="https://x.com/..." />

        {/* Preview row */}
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { href: settings.instagram, label: 'Instagram', color: '#EC008C' },
            { href: settings.facebook,  label: 'Facebook',  color: '#1877F2' },
            { href: settings.youtube,   label: 'YouTube',   color: '#FF0000' },
            { href: settings.whatsapp,  label: 'WhatsApp',  color: '#25D366' },
          ].filter(s => s.href).map(s => (
            <a key={s.label} href={s.href} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white transition-all hover:opacity-80"
              style={{ background: s.color }}>
              <ExternalLink className="w-3 h-3" /> {s.label}
            </a>
          ))}
        </div>
      </SectionCard>

      {/* Save reminder */}
      <div className="flex items-center justify-between bg-amber-50 rounded-2xl px-5 py-4 border border-amber-200">
        <p className="text-sm font-semibold text-amber-800">Remember to save changes before leaving this page.</p>
        <button onClick={saveSettings}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-bold shadow-btn"
          style={{ background: saved ? '#39B54A' : 'linear-gradient(135deg,#0071BC,#2E3192)' }}>
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? 'Saved!' : 'Save'}
        </button>
      </div>
    </div>
  );
}
