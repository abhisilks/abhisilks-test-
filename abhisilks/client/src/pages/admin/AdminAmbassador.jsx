// client/src/pages/admin/AdminAmbassador.jsx
// Virtual ambassador management — dual consent tracking, reference images.
import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, MessageCircle, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import API from '../../api/axios';

export default function AdminAmbassador() {
  const [talent,  setTalent]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [form,    setForm]    = useState({ name: '', momWhatsappPhone: '', faceEmbeddingPath: '', voiceModelPath: '' });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/talent');
      setTalent(data);
      if (data?.name) setForm({ name: data.name, momWhatsappPhone: data.momWhatsappPhone || '', faceEmbeddingPath: data.faceEmbeddingPath || '', voiceModelPath: data.voiceModelPath || '' });
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await API.post('/talent', form);
      setTalent(data);
    } catch (err) { alert(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const requestMomConsent = async () => {
    try {
      await API.post('/talent/request-mom-consent', { contentDescription: 'Ambassador voice activation — general use consent', campaignId: null });
      alert('Consent request sent to mom via WhatsApp!');
    } catch (err) { alert(err.response?.data?.message || 'Failed'); }
  };

  const setActive = async (active) => {
    try {
      const { data } = await API.post('/talent/set-active', { active });
      setTalent(data);
    } catch (err) { alert(err.response?.data?.message || 'Failed'); }
  };

  if (loading) return <div className="flex items-center justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-brand-red" /></div>;

  const voiceOk   = talent?.isVoiceConsentGiven;
  const visualOk  = talent?.isVisualApproved;
  const bothOk    = voiceOk && visualOk;

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h2 className="font-display text-2xl font-black text-charcoal-950">Virtual Ambassador</h2>
        <p className="text-sm text-gray-400 mt-0.5">AI-generated face · Mom's cloned voice · Dual consent required</p>
      </div>

      {/* Consent status */}
      <div className="grid grid-cols-2 gap-4">
        {[
          { label: "Mom's Voice Consent",  ok: voiceOk,  note: 'Mom approves via WhatsApp' },
          { label: 'Owner Visual Approval', ok: visualOk, note: 'You approve each content piece' },
        ].map(c => (
          <div key={c.label} className={`rounded-2xl p-4 border-2 ${c.ok ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
            <div className="flex items-center gap-2 mb-1">
              {c.ok
                ? <CheckCircle className="w-5 h-5 text-green-600" />
                : <XCircle className="w-5 h-5 text-red-500" />}
              <p className="font-bold text-sm text-charcoal-900">{c.label}</p>
            </div>
            <p className="text-xs text-gray-500">{c.ok ? '✅ Granted' : `❌ ${c.note}`}</p>
          </div>
        ))}
      </div>

      {!bothOk && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800 font-medium">Both consents are required before any ambassador content can be generated or posted.</p>
        </div>
      )}

      {/* Identity paths */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-4">
        <h3 className="font-display font-black text-charcoal-950">Ambassador Identity Config</h3>
        {[
          { name: 'name',               label: 'Ambassador Name',        placeholder: 'AbhiSilks Ambassador' },
          { name: 'momWhatsappPhone',   label: "Mom's WhatsApp Number",  placeholder: '+91 98765 43210' },
          { name: 'faceEmbeddingPath',  label: 'Face Embedding Path',    placeholder: 'server/assets/ambassador/identity.cadam' },
          { name: 'voiceModelPath',     label: 'Voice Model Path',       placeholder: 'server/assets/ambassador/voice.vbox' },
        ].map(f => (
          <div key={f.name}>
            <label className="block text-sm font-bold text-charcoal-800 mb-1.5">{f.label}</label>
            <input type="text" value={form[f.name] || ''} onChange={e => setForm(p => ({ ...p, [f.name]: e.target.value }))}
              placeholder={f.placeholder} className="input-field" />
          </div>
        ))}
        <button onClick={save} disabled={saving}
          className="btn-rainbow w-full py-3 disabled:opacity-70 flex items-center justify-center gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          Save Ambassador Profile
        </button>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button onClick={requestMomConsent}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm text-white transition-all"
          style={{ background: '#25D366' }}>
          <MessageCircle className="w-4 h-4" /> Request Mom's Consent via WhatsApp
        </button>
        <button onClick={() => setActive(!talent?.isActive)}
          className={`flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm transition-all ${
            talent?.isActive ? 'bg-red-50 text-red-600 border border-red-200' : 'btn-rainbow'
          }`}
          disabled={!bothOk && !talent?.isActive}>
          {talent?.isActive ? '🔴 Deactivate Ambassador' : '🟢 Activate Ambassador'}
        </button>
      </div>

      {talent?.isActive && (
        <div className="bg-green-50 rounded-2xl p-4 border border-green-200 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
          <p className="text-sm font-bold text-green-800">Ambassador is active. Content generation enabled for approved campaigns.</p>
        </div>
      )}
    </div>
  );
}
