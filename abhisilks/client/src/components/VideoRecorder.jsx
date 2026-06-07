/**
 * VideoRecorder.jsx
 * In-app video recorder using browser camera (getUserMedia).
 * NO file upload allowed — recording only.
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Video, StopCircle, PlayCircle, RotateCcw, CheckCircle,
  Camera, AlertTriangle, Loader2, X, Clock
} from 'lucide-react';

/**
 * Props:
 *  onRecorded(blob, url) — called when user confirms recording
 *  maxDurationSeconds    — default 120 (2 min)
 *  label                 — display name
 *  instructions          — array of instruction strings
 *  accentColor           — hex color for accents
 *  onClear()             — called when user removes the recording
 *  required              — boolean
 */
export default function VideoRecorder({
  onRecorded,
  maxDurationSeconds = 120,
  label = 'Record Video',
  instructions = [],
  accentColor = '#E8272A',
  onClear,
  required = false,
}) {
  const [phase, setPhase]               = useState('idle');   // idle | requesting | ready | recording | preview | confirmed
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [previewUrl, setPreviewUrl]     = useState('');
  const [elapsed, setElapsed]           = useState(0);
  const [error, setError]               = useState('');
  const [cameraFacing, setCameraFacing] = useState('environment'); // environment | user

  const streamRef     = useRef(null);
  const mediaRecRef   = useRef(null);
  const chunksRef     = useRef([]);
  const liveVideoRef  = useRef(null);
  const previewRef    = useRef(null);
  const timerRef      = useRef(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopStream();
      clearInterval(timerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, []);

  function stopStream() {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  }

  const requestCamera = useCallback(async (facing = cameraFacing) => {
    setPhase('requesting');
    setError('');
    try {
      const constraints = {
        video: {
          facingMode: facing,
          width:  { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: true,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        liveVideoRef.current.play();
      }
      setPhase('ready');
    } catch (err) {
      setError(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access in your browser settings.'
          : err.name === 'NotFoundError'
          ? 'No camera found on this device.'
          : `Camera error: ${err.message}`
      );
      setPhase('idle');
    }
  }, [cameraFacing]);

  const startRecording = useCallback(() => {
    if (!streamRef.current) return;
    chunksRef.current = [];
    setElapsed(0);

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : 'video/mp4';

    const rec = new MediaRecorder(streamRef.current, { mimeType });
    mediaRecRef.current = rec;

    rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const url  = URL.createObjectURL(blob);
      setRecordedBlob(blob);
      setPreviewUrl(url);
      stopStream();
      setPhase('preview');
      clearInterval(timerRef.current);
    };

    rec.start(250);
    setPhase('recording');

    // Elapsed timer
    const start = Date.now();
    timerRef.current = setInterval(() => {
      const s = Math.floor((Date.now() - start) / 1000);
      setElapsed(s);
      if (s >= maxDurationSeconds) stopRecording();
    }, 500);
  }, [maxDurationSeconds]);

  const stopRecording = useCallback(() => {
    clearInterval(timerRef.current);
    if (mediaRecRef.current?.state === 'recording') {
      mediaRecRef.current.stop();
    }
  }, []);

  const confirmRecording = useCallback(() => {
    if (!recordedBlob) return;
    onRecorded(recordedBlob, previewUrl);
    setPhase('confirmed');
  }, [recordedBlob, previewUrl, onRecorded]);

  const retake = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setRecordedBlob(null);
    setPreviewUrl('');
    setElapsed(0);
    setPhase('idle');
  }, [previewUrl]);

  const clearRecording = useCallback(() => {
    retake();
    onClear?.();
  }, [retake, onClear]);

  const switchCamera = useCallback(() => {
    const next = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(next);
    stopStream();
    setPhase('idle');
    setTimeout(() => requestCamera(next), 100);
  }, [cameraFacing, requestCamera]);

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const maxFmt  = fmtTime(maxDurationSeconds);

  // ── CONFIRMED STATE ──────────────────────────────────────────────────────────
  if (phase === 'confirmed') {
    return (
      <div className="rounded-2xl overflow-hidden border-2 border-green-200 bg-green-50">
        <div className="relative bg-black">
          <video ref={previewRef} src={previewUrl} controls className="w-full max-h-52 object-contain" />
          <div className="absolute top-2 left-2 bg-green-500 text-white text-xs font-black px-2 py-1 rounded-lg flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> Recorded
          </div>
        </div>
        <div className="flex items-center justify-between px-4 py-2.5">
          <p className="text-xs font-semibold text-green-700 flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4" /> {label} recorded ({fmtTime(elapsed)})
          </p>
          <button onClick={clearRecording} className="text-xs text-red-500 hover:text-red-700 font-bold flex items-center gap-1 transition-colors">
            <RotateCcw className="w-3.5 h-3.5" /> Re-record
          </button>
        </div>
      </div>
    );
  }

  // ── PREVIEW STATE ────────────────────────────────────────────────────────────
  if (phase === 'preview') {
    return (
      <div className="rounded-2xl overflow-hidden border border-gray-200">
        <div className="relative bg-black">
          <video ref={previewRef} src={previewUrl} controls className="w-full max-h-52 object-contain" />
          <div className="absolute top-2 left-2 bg-gray-800/80 text-white text-xs font-bold px-2 py-1 rounded-lg">
            Preview — {fmtTime(elapsed)}
          </div>
        </div>
        <div className="flex gap-3 p-3">
          <button onClick={retake}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 border-gray-200 text-gray-600 font-bold text-sm hover:border-gray-400 transition-colors">
            <RotateCcw className="w-4 h-4" /> Retake
          </button>
          <button onClick={confirmRecording}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white font-bold text-sm transition-all"
            style={{ background: accentColor }}>
            <CheckCircle className="w-4 h-4" /> Use This Video
          </button>
        </div>
      </div>
    );
  }

  // ── RECORDING STATE ──────────────────────────────────────────────────────────
  if (phase === 'recording') {
    const pct = (elapsed / maxDurationSeconds) * 100;
    return (
      <div className="rounded-2xl overflow-hidden border-2 border-red-400">
        <div className="relative bg-black">
          <video ref={liveVideoRef} autoPlay muted playsInline className="w-full max-h-52 object-cover" />
          {/* REC indicator */}
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <span className="text-white text-xs font-black tracking-wider">REC</span>
          </div>
          {/* Timer */}
          <div className="absolute top-3 right-3 bg-black/70 text-white text-sm font-mono font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{fmtTime(elapsed)}</span>
            <span className="text-gray-400 text-xs">/ {maxFmt}</span>
          </div>
          {/* Progress bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div className="h-full bg-red-500 transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="p-3 bg-black">
          <button onClick={stopRecording}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm transition-colors">
            <StopCircle className="w-5 h-5" /> Stop Recording
          </button>
        </div>
      </div>
    );
  }

  // ── READY STATE (camera live, not yet recording) ──────────────────────────────
  if (phase === 'ready') {
    return (
      <div className="rounded-2xl overflow-hidden border border-gray-200">
        <div className="relative bg-black">
          <video ref={liveVideoRef} autoPlay muted playsInline className="w-full max-h-52 object-cover" />
          <button onClick={switchCamera}
            className="absolute top-2 right-2 bg-black/60 text-white p-2 rounded-lg hover:bg-black/80 transition-colors"
            title="Flip camera">
            <RotateCcw className="w-4 h-4" />
          </button>
          <div className="absolute bottom-2 left-2 text-xs text-white/70 bg-black/50 px-2 py-1 rounded">
            {cameraFacing === 'environment' ? 'Rear camera' : 'Front camera'}
          </div>
        </div>
        <div className="p-3 space-y-2">
          <button onClick={startRecording}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white font-bold text-sm transition-all hover:opacity-90"
            style={{ background: accentColor }}>
            <Video className="w-5 h-5" /> Start Recording
          </button>
          <p className="text-xs text-center text-gray-400">Max {maxFmt} • Continuous recording required • No cuts</p>
        </div>
      </div>
    );
  }

  // ── REQUESTING ────────────────────────────────────────────────────────────────
  if (phase === 'requesting') {
    return (
      <div className="rounded-2xl border-2 border-dashed border-gray-200 p-8 flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: accentColor }} />
        <p className="text-sm font-semibold text-gray-600">Requesting camera access…</p>
      </div>
    );
  }

  // ── IDLE STATE (default) ──────────────────────────────────────────────────────
  return (
    <div className="space-y-3">
      {/* Instructions */}
      {instructions.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1">
          <p className="text-xs font-black text-amber-700 uppercase tracking-wide flex items-center gap-1.5 mb-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Recording Instructions
          </p>
          {instructions.map((ins, i) => (
            <p key={i} className="text-xs text-amber-700 flex items-start gap-2">
              <span className="mt-0.5 shrink-0">•</span> {ins}
            </p>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Open camera button */}
      <button
        onClick={() => requestCamera()}
        className="w-full rounded-2xl border-2 border-dashed p-6 flex flex-col items-center gap-3 transition-all cursor-pointer hover:bg-opacity-5"
        style={{ borderColor: `${accentColor}60`, '--hover-bg': `${accentColor}10` }}
        onMouseEnter={e => e.currentTarget.style.background = `${accentColor}08`}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: `${accentColor}15` }}>
          <Camera className="w-7 h-7" style={{ color: accentColor }} />
        </div>
        <div className="text-center">
          <p className="text-sm font-bold text-gray-800">
            {label} {required && <span className="text-red-500">*</span>}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">Tap to open camera and record</p>
          <p className="text-xs text-gray-400">Max {maxFmt} • In-app recording only</p>
        </div>
      </button>
    </div>
  );
}
