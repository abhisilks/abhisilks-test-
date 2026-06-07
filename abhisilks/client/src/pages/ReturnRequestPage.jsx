/**
 * ReturnRequestPage.jsx — UPGRADED
 *
 * Flow:
 *  1. Checks order.isUnboxed — if not, blocks return & shows unboxing prompt
 *  2. User records condition video in-app (no file upload)
 *  3. User fills reason + agrees to T&C checkbox
 *  4. Submit to backend
 */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CheckCircle, AlertTriangle, Loader2, ArrowLeft,
  RotateCcw, FileText, Video, ShieldCheck
} from 'lucide-react';
import { useAuth }   from '../context/AuthContext';
import { useToast }  from '../context/ToastContext';
import API           from '../api/axios';
import Navbar        from '../components/Navbar';
import VideoRecorder from '../components/VideoRecorder';

const CONDITION_VIDEO_INSTRUCTIONS = [
  'Record using the in-app camera — no gallery uploads allowed.',
  'Show the full product clearly: front, back, tags, and any defect.',
  'Recording must be continuous — no cuts or pauses.',
  'Ensure good lighting so all details are clearly visible.',
  'Do NOT edit or apply filters to the video.',
];

export default function ReturnRequestPage() {
  const { orderId }  = useParams();
  const { user }     = useAuth();
  const { addToast } = useToast();
  const navigate     = useNavigate();

  const [order, setOrder]               = useState(null);
  const [loading, setLoading]           = useState(true);
  const [submitting, setSubmitting]     = useState(false);
  const [submitted, setSubmitted]       = useState(false);
  const [reason, setReason]             = useState('');
  const [agreed, setAgreed]             = useState(false);
  const [conditionBlob, setConditionBlob] = useState(null);

  useEffect(() => {
    if (!user) { navigate('/login', { state: { from: `/return/${orderId}` } }); return; }
    API.get(`/orders/${orderId}`)
      .then(({ data }) => setOrder(data))
      .catch(() => { addToast('Order not found', 'error'); navigate('/profile'); })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!order?.isUnboxed) { addToast('Please submit your unboxing video first', 'error'); return; }
    if (!conditionBlob)    { addToast('Please record your product condition video', 'error'); return; }
    if (!reason.trim() || reason.trim().length < 20) { addToast('Please provide a detailed reason (at least 20 characters)', 'error'); return; }
    if (!agreed) { addToast('Please agree to the return terms & conditions', 'error'); return; }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('orderId',        orderId);
      fd.append('reason',         reason.trim());
      fd.append('agreedToTerms',  'true');
      fd.append('conditionVideo', conditionBlob, 'condition.webm');
      await API.post('/returns', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSubmitted(true);
      addToast('Return request submitted!', 'success');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to submit return';
      addToast(msg, 'error');
      if (err?.response?.data?.code === 'UNBOXING_REQUIRED') navigate(`/unboxing/${orderId}`);
    } finally { setSubmitting(false); }
  };

  if (loading) return (
    <div className="min-h-screen bg-silk-cream flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-brand-violet" />
    </div>
  );

  if (submitted) return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <div className="max-w-lg mx-auto px-4 py-20 text-center animate-scale-in">
        <div className="w-24 h-24 bg-green-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-12 h-12 text-green-500" />
        </div>
        <h2 className="font-display text-3xl font-black text-charcoal-950 mb-3">Return Submitted!</h2>
        <p className="text-gray-500 mb-2">Your return request has been received.</p>
        <p className="text-sm text-gray-400 mb-8">Our team will review your videos within 24–48 hours and notify you instantly via the app.</p>
        <div className="bg-white rounded-2xl p-5 shadow-card text-left mb-6">
          <p className="text-xs text-gray-400 font-bold uppercase mb-1">Order</p>
          <p className="font-mono font-black text-charcoal-950">{order?.orderNumber}</p>
        </div>
        <Link to="/profile?tab=orders" className="btn-rainbow px-8 py-3 inline-flex items-center gap-2">
          View My Orders <ArrowLeft className="w-4 h-4 rotate-180" />
        </Link>
      </div>
    </div>
  );

  // Unboxing not done — block return
  if (order && !order.isUnboxed) return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <div className="max-w-lg mx-auto px-4 py-12">
        <Link to="/profile" className="flex items-center gap-2 text-sm font-semibold text-gray-400 hover:text-charcoal-950 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
        <div className="bg-white rounded-3xl shadow-card overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-yellow-400 to-orange-500" />
          <div className="p-8 text-center space-y-5">
            <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center mx-auto">
              <Video className="w-10 h-10 text-amber-500" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-black text-charcoal-950 mb-2">Unboxing Video Required</h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                You must record your unboxing video before requesting a return. This verifies the product condition at delivery.
              </p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-left space-y-2">
              <p className="text-xs font-black text-amber-700 uppercase">Why is this required?</p>
              <p className="text-xs text-amber-700">The unboxing video is your proof that the product arrived in a certain condition. Without it, we cannot process your return.</p>
            </div>
            <Link to={`/unboxing/${orderId}`} className="btn-rainbow w-full py-3.5 flex items-center justify-center gap-2 font-bold">
              <Video className="w-5 h-5" /> Record Unboxing Video Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to="/profile" className="flex items-center gap-2 text-sm font-semibold text-gray-400 hover:text-charcoal-950 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Profile
        </Link>

        <div className="bg-white rounded-3xl shadow-card border border-gray-50 overflow-hidden">
          <div className="h-1.5 rainbow-bar" />
          <div className="p-6 md:p-8 space-y-7">

            <div>
              <h1 className="font-display text-2xl font-black text-charcoal-950 mb-1 flex items-center gap-2">
                <RotateCcw className="w-6 h-6 text-brand-orange" /> Request a Return
              </h1>
              {order && (
                <p className="text-sm text-gray-400">
                  Order: <span className="font-mono font-bold text-charcoal-700">{order.orderNumber}</span>
                  {order.isUnboxed && (
                    <span className="ml-3 text-green-600 text-xs font-bold inline-flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Unboxing verified
                    </span>
                  )}
                </p>
              )}
            </div>

            {/* Policy alert */}
            <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-r-2xl">
              <p className="text-red-700 font-bold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0" /> Important Return Policy
              </p>
              <ul className="text-sm text-red-600 mt-2 space-y-1 list-disc ml-5">
                <li>You <strong>MUST</strong> record your product condition video in-app — no file uploads.</li>
                <li>The video must be <strong>continuous with no cuts</strong>.</li>
                <li>Show the <strong>full product</strong> — front, back, tags, defects.</li>
                <li>False claims may result in <strong>account suspension</strong>.</li>
              </ul>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Product Condition Video */}
              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-2 flex items-center gap-2">
                  <Video className="w-4 h-4 text-brand-blue" />
                  Product Condition Video <span className="text-red-500">*</span>
                </label>
                <p className="text-xs text-gray-400 mb-3 leading-relaxed">
                  Record the product clearly to show its current condition. This will be reviewed by our team.
                </p>
                <VideoRecorder
                  label="Record Condition Video"
                  accentColor="#0071BC"
                  maxDurationSeconds={180}
                  instructions={CONDITION_VIDEO_INSTRUCTIONS}
                  onRecorded={(blob) => setConditionBlob(blob)}
                  onClear={() => setConditionBlob(null)}
                  required
                />
              </div>

              {/* Return Reason */}
              <div>
                <label className="block text-sm font-bold text-charcoal-800 mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand-violet" />
                  Reason for Return <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  rows={4}
                  className="input-field resize-none"
                  placeholder="Describe the issue in detail: wrong item received, defect, damage, size mismatch, etc. Be as specific as possible."
                />
                <p className="text-xs text-gray-400 mt-1">
                  {reason.length} chars {reason.length < 20 ? `(${20 - reason.length} more needed)` : <span className="text-green-600">✓</span>}
                </p>
              </div>

              {/* Terms checkbox */}
              <label className="flex items-start gap-3 cursor-pointer group">
                <div
                  className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center mt-0.5 shrink-0 transition-all ${
                    agreed ? 'border-green-500 bg-green-500' : 'border-gray-300 group-hover:border-brand-blue'
                  }`}
                  onClick={() => setAgreed(p => !p)}
                >
                  {agreed && <CheckCircle className="w-3.5 h-3.5 text-white" />}
                </div>
                <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="sr-only" />
                <p className="text-sm text-gray-600 leading-relaxed">
                  <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-green-500" />
                  I agree to the <strong>Return Terms & Conditions</strong>. I confirm the video is genuine, unedited, and recorded in-app. I understand false claims may result in account suspension.
                </p>
              </label>

              <button
                type="submit"
                disabled={submitting || !agreed || !conditionBlob || reason.trim().length < 20}
                className="btn-rainbow w-full py-4 flex items-center justify-center gap-2 font-bold text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting
                  ? <><Loader2 className="w-5 h-5 animate-spin" /> Uploading &amp; Submitting…</>
                  : <><RotateCcw className="w-5 h-5" /> Submit Return Request</>
                }
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
