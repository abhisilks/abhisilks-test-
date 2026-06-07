/**
 * UnboxingPage.jsx — NEW
 *
 * Shown after order is marked "delivered".
 * User records in-app unboxing video → backend sets order.isUnboxed = true.
 * Only then is the Return option unlocked.
 */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CheckCircle, AlertTriangle, Loader2, ArrowLeft, Video,
  Package, Shield, Info
} from 'lucide-react';
import { useAuth }   from '../context/AuthContext';
import { useToast }  from '../context/ToastContext';
import API           from '../api/axios';
import Navbar        from '../components/Navbar';
import VideoRecorder from '../components/VideoRecorder';

const UNBOXING_INSTRUCTIONS = [
  'Start recording BEFORE you open the package — show the sealed box.',
  'Keep recording continuously — no cuts, no pauses.',
  'The full package label/address sticker must be visible.',
  'Open the package on camera — show all contents.',
  'Do not stop recording until all items are shown.',
];

export default function UnboxingPage() {
  const { orderId }  = useParams();
  const { user }     = useAuth();
  const { addToast } = useToast();
  const navigate     = useNavigate();

  const [order, setOrder]           = useState(null);
  const [loading, setLoading]       = useState(true);
  const [uploading, setUploading]   = useState(false);
  const [done, setDone]             = useState(false);
  const [videoBlob, setVideoBlob]   = useState(null);

  useEffect(() => {
    if (!user) { navigate('/login', { state: { from: `/unboxing/${orderId}` } }); return; }
    API.get(`/orders/${orderId}`)
      .then(({ data }) => {
        setOrder(data);
        if (data.isUnboxed) setDone(true); // already done
      })
      .catch(() => { addToast('Order not found', 'error'); navigate('/profile'); })
      .finally(() => setLoading(false));
  }, []);

  const handleUpload = async () => {
    if (!videoBlob) { addToast('Please record your unboxing video first', 'error'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('unboxingVideo', videoBlob, 'unboxing.webm');
      await API.post(`/orders/${orderId}/unboxing-video`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDone(true);
      addToast('Unboxing video saved! Return option is now available.', 'success');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Upload failed. Please try again.';
      addToast(msg, 'error');
    } finally { setUploading(false); }
  };

  if (loading) return (
    <div className="min-h-screen bg-silk-cream flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-brand-violet" />
    </div>
  );

  // ── Success / Already done ────────────────────────────────────────────────────
  if (done) return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <div className="max-w-lg mx-auto px-4 py-20 text-center animate-scale-in">
        <div className="w-24 h-24 bg-green-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-12 h-12 text-green-500" />
        </div>
        <h2 className="font-display text-3xl font-black text-charcoal-950 mb-3">Unboxing Complete!</h2>
        <p className="text-gray-500 mb-2">Your unboxing video has been recorded and verified.</p>
        <p className="text-sm text-gray-400 mb-8">The Return option is now available for this order.</p>
        <div className="bg-white rounded-2xl p-5 shadow-card text-left mb-6">
          <p className="text-xs text-gray-400 font-bold uppercase mb-1">Order</p>
          <p className="font-mono font-black text-charcoal-950">{order?.orderNumber}</p>
        </div>
        <div className="flex gap-3">
          <Link to="/profile?tab=orders" className="flex-1 btn-outline py-3 text-center font-bold text-sm">
            My Orders
          </Link>
          <Link to={`/return/${orderId}`} className="flex-1 btn-rainbow py-3 text-center font-bold text-sm flex items-center justify-center gap-2">
            <ArrowLeft className="w-4 h-4 rotate-180" /> Request Return
          </Link>
        </div>
      </div>
    </div>
  );

  // ── Cannot unbox — order not delivered ───────────────────────────────────────
  if (order && order.status !== 'delivered') return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <div className="max-w-lg mx-auto px-4 py-12">
        <Link to="/profile" className="flex items-center gap-2 text-sm font-semibold text-gray-400 hover:text-charcoal-950 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
        <div className="bg-white rounded-3xl shadow-card p-8 text-center space-y-4">
          <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto">
            <Package className="w-10 h-10 text-gray-400" />
          </div>
          <h2 className="font-display text-xl font-black text-charcoal-950">Order Not Yet Delivered</h2>
          <p className="text-gray-500 text-sm">Unboxing video can only be recorded after your order is delivered.</p>
          <p className="text-sm font-semibold text-gray-600">
            Current status: <span className="capitalize font-bold text-brand-violet">{order.status}</span>
          </p>
          <Link to="/profile?tab=orders" className="btn-rainbow inline-flex items-center gap-2 px-6 py-3">
            Track My Order
          </Link>
        </div>
      </div>
    </div>
  );

  // ── Main recording page ───────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to="/profile" className="flex items-center gap-2 text-sm font-semibold text-gray-400 hover:text-charcoal-950 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Profile
        </Link>

        <div className="bg-white rounded-3xl shadow-card border border-gray-50 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-green-400 to-teal-500" />

          <div className="p-6 md:p-8 space-y-7">

            {/* Header */}
            <div>
              <h1 className="font-display text-2xl font-black text-charcoal-950 mb-1 flex items-center gap-2">
                <Video className="w-6 h-6 text-green-600" /> Record Unboxing Video
              </h1>
              {order && (
                <p className="text-sm text-gray-400">
                  Order: <span className="font-mono font-bold text-charcoal-700">{order.orderNumber}</span>
                </p>
              )}
            </div>

            {/* Why required box */}
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex gap-3">
              <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-blue-800 mb-1">Why record this video?</p>
                <p className="text-xs text-blue-700 leading-relaxed">
                  This in-app unboxing video serves as proof of the product condition at delivery. 
                  It is <strong>required to unlock the Return option</strong> and protects both you and AbhiSilks in case of disputes.
                </p>
              </div>
            </div>

            {/* Critical instructions */}
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-2xl">
              <p className="text-red-700 font-bold flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4" /> Recording Requirements
              </p>
              <ul className="space-y-1">
                {UNBOXING_INSTRUCTIONS.map((ins, i) => (
                  <li key={i} className="text-xs text-red-600 flex items-start gap-2">
                    <span className="mt-1 shrink-0">•</span> {ins}
                  </li>
                ))}
              </ul>
            </div>

            {/* Recorder */}
            <div>
              <label className="block text-sm font-bold text-charcoal-800 mb-2 flex items-center gap-2">
                <Video className="w-4 h-4 text-green-600" />
                Unboxing Video <span className="text-red-500">*</span>
              </label>
              <VideoRecorder
                label="Record Unboxing"
                accentColor="#39B54A"
                maxDurationSeconds={300}
                instructions={UNBOXING_INSTRUCTIONS}
                onRecorded={(blob) => setVideoBlob(blob)}
                onClear={() => setVideoBlob(null)}
                required
              />
            </div>

            {/* Security notice */}
            <div className="flex items-start gap-2 text-xs text-gray-400">
              <Shield className="w-4 h-4 shrink-0 mt-0.5 text-gray-300" />
              <p>Your video is stored securely and only used for return verification purposes. It will not be shared publicly.</p>
            </div>

            {/* Upload button */}
            <button
              onClick={handleUpload}
              disabled={uploading || !videoBlob}
              className="btn-rainbow w-full py-4 flex items-center justify-center gap-2 font-bold text-base disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: videoBlob ? undefined : '#d1d5db' }}
            >
              {uploading
                ? <><Loader2 className="w-5 h-5 animate-spin" /> Uploading Video…</>
                : <><CheckCircle className="w-5 h-5" /> Save Unboxing Video &amp; Enable Return</>
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
