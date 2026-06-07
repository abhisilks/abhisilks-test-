// client/src/components/SizeEstimator.jsx
// Full 4-step size estimation flow: instructions → capture → processing → results
import React, { useState, useRef } from 'react';
import { Camera, Ruler, CheckCircle, AlertCircle, RotateCcw, Save, ChevronRight, Loader2 } from 'lucide-react';
import API from '../api/axios';

const STEPS = ['instructions', 'capture', 'processing', 'results'];

export default function SizeEstimator({ onSizeSaved, compact = false }) {
  const [step, setStep]         = useState('instructions');
  const [photo, setPhoto]       = useState(null);
  const [preview, setPreview]   = useState(null);
  const [results, setResults]   = useState(null);
  const [error, setError]       = useState('');
  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);
  const [progress, setProgress] = useState([]);
  const inputRef = useRef(null);

  const handleFile = (file) => {
    if (!file) return;
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
    setError('');
    setStep('capture');
  };

  const analyse = async () => {
    if (!photo) return;
    setStep('processing');
    setError('');
    setProgress([]);

    const fd = new FormData();
    fd.append('image', photo);

    try {
      // Simulate progress steps while waiting
      const steps = [
        'Detecting reference object',
        'Measuring proportions',
        'Calculating your size',
      ];
      let i = 0;
      const tick = setInterval(() => {
        if (i < steps.length) setProgress(p => [...p, steps[i++]]);
      }, 800);

      const { data } = await API.post('/v1/size-estimator/analyse', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      clearInterval(tick);
      setProgress(steps);
      setResults(data);
      setTimeout(() => setStep('results'), 400);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not detect reference object. Please ensure A4 paper is clearly visible.');
      setStep('error');
    }
  };

  const saveProfile = async () => {
    if (!results) return;
    setSaving(true);
    try {
      await API.post('/v1/size-estimator/save', {
        sareeLength:  results.sareeLength,
        blouseSize:   results.blouseSize,
        measurements: results.measurements,
      });
      setSaved(true);
      onSizeSaved?.(results);
    } catch {
      // silently fail save
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setStep('instructions');
    setPhoto(null);
    setPreview(null);
    setResults(null);
    setError('');
    setSaved(false);
    setProgress([]);
  };

  // ── Instructions ─────────────────────────────────────────────────────────────
  if (step === 'instructions') return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-card p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Ruler className="w-5 h-5 text-brand-violet" />
        <h3 className="font-display font-black text-charcoal-950">Find Your Size</h3>
      </div>

      <div className="bg-silk-warm rounded-2xl p-4 flex gap-4 items-start">
        <div className="w-16 h-20 bg-white rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center shrink-0 text-xs text-gray-400 text-center leading-tight">
          A4<br/>paper
        </div>
        <div className="space-y-1.5">
          <p className="font-bold text-sm text-charcoal-900">Hold an A4 paper in front of you</p>
          <p className="text-xs text-gray-500">
            Hold a standard A4 paper (21cm × 29.7cm) in front of your body at arm's length.
            Take a clear full-body photo.
          </p>
          <ul className="text-xs text-gray-400 space-y-0.5 mt-1">
            <li>✓ Full body visible</li>
            <li>✓ A4 paper clearly visible</li>
            <li>✓ Good lighting</li>
          </ul>
        </div>
      </div>

      <button
        onClick={() => inputRef.current?.click()}
        className="btn-rainbow w-full py-3.5 flex items-center justify-center gap-2 font-bold">
        <Camera className="w-5 h-5" />
        Take Photo
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={e => handleFile(e.target.files?.[0])}
      />
    </div>
  );

  // ── Capture / preview ────────────────────────────────────────────────────────
  if (step === 'capture') return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-card p-6 space-y-4">
      <h3 className="font-display font-black text-charcoal-950">Your Photo</h3>
      {preview && (
        <div className="rounded-2xl overflow-hidden h-64 bg-gray-50">
          <img src={preview} alt="Your photo" className="w-full h-full object-contain" />
        </div>
      )}
      <div className="flex gap-3">
        <button onClick={reset} className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-sm font-bold text-gray-600 hover:border-gray-300 transition-all flex items-center justify-center gap-2">
          <RotateCcw className="w-4 h-4" /> Retake
        </button>
        <button onClick={analyse} className="flex-1 btn-rainbow py-3 flex items-center justify-center gap-2 font-bold">
          Use this photo <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  // ── Processing ───────────────────────────────────────────────────────────────
  if (step === 'processing') return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-card p-6 space-y-5 text-center">
      <Loader2 className="w-10 h-10 animate-spin text-brand-violet mx-auto" />
      <p className="font-bold text-charcoal-900">Measuring…</p>
      <div className="space-y-2 text-left max-w-xs mx-auto">
        {['Detecting reference object', 'Measuring proportions', 'Calculating your size'].map((s, i) => (
          <div key={s} className={`flex items-center gap-2 text-sm transition-all ${progress.includes(s) ? 'text-green-600 font-semibold' : 'text-gray-300'}`}>
            {progress.includes(s)
              ? <CheckCircle className="w-4 h-4 shrink-0" />
              : <div className="w-4 h-4 rounded-full border-2 border-gray-200 shrink-0" />}
            {s}
          </div>
        ))}
      </div>
    </div>
  );

  // ── Error ─────────────────────────────────────────────────────────────────────
  if (step === 'error') return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-card p-6 space-y-4 text-center">
      <AlertCircle className="w-10 h-10 text-brand-red mx-auto" />
      <p className="font-bold text-charcoal-900">Could not detect reference object</p>
      <p className="text-sm text-gray-500">Please ensure the A4 paper is clearly visible in the photo.</p>
      <button onClick={reset} className="btn-rainbow w-full py-3 font-bold flex items-center justify-center gap-2">
        <RotateCcw className="w-4 h-4" /> Try Again
      </button>
    </div>
  );

  // ── Results ──────────────────────────────────────────────────────────────────
  if (step === 'results' && results) return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-card p-6 space-y-4">
      <div className="flex items-center gap-2">
        <CheckCircle className="w-5 h-5 text-green-500" />
        <h3 className="font-display font-black text-charcoal-950">Your Measurements</h3>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[
          { label: 'Blouse Size',  val: results.blouseSize },
          { label: 'Saree Length', val: results.sareeLength },
          { label: 'Bust',         val: results.measurements?.bustCm   ? `~${results.measurements.bustCm}cm`   : '—' },
          { label: 'Waist',        val: results.measurements?.waistCm  ? `~${results.measurements.waistCm}cm`  : '—' },
          { label: 'Hip',          val: results.measurements?.hipCm    ? `~${results.measurements.hipCm}cm`    : '—' },
          { label: 'Height Est.',  val: results.measurements?.heightCm ? `~${results.measurements.heightCm}cm` : '—' },
        ].map(r => (
          <div key={r.label} className="bg-silk-warm rounded-xl p-2.5">
            <p className="text-xs text-gray-400">{r.label}</p>
            <p className="font-bold text-charcoal-900 mt-0.5">{r.val || '—'}</p>
          </div>
        ))}
      </div>

      {results.confidence > 0 && (
        <p className="text-xs text-gray-400">Analysis confidence: {results.confidence}%</p>
      )}

      <div className="flex gap-3">
        <button onClick={reset} className="px-4 py-3 rounded-xl border-2 border-gray-200 text-sm font-bold text-gray-600 hover:border-gray-300 transition-all">
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          onClick={saveProfile}
          disabled={saving || saved}
          className="flex-1 btn-rainbow py-3 flex items-center justify-center gap-2 font-bold disabled:opacity-60">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saved ? 'Saved to profile ✓' : 'Save to profile'}
        </button>
      </div>
      <p className="text-xs text-gray-300 text-center">
        Estimates are approximate. Contact us for exact fitting.
      </p>
    </div>
  );

  return null;
}
