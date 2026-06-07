// client/src/pages/ReturnPortal.jsx
// 5-step return process with unboxing video requirement.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VideoRecorder } from '../components/VideoRecorder';
import api from '../utils/api';

const STEPS = ['Select Order', 'Select Items', 'Reason', 'Record Video', 'Submit'];
const REASONS = [
  'Wrong item received',
  'Damaged / defective item',
  'Does not match description',
  'Size/color mismatch',
  'Quality not as expected',
  'Changed my mind',
];

export default function ReturnPortal() {
  const navigate = useNavigate();
  const [step, setStep]     = useState(0);
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState({ order: null, items: [], reason: '', videoBlob: null });
  const [loading, setLoading]   = useState(false);
  const [status, setStatus]     = useState(null);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/orders?status=delivered&limit=10');
      setOrders(res.data?.orders || res.data || []);
    } catch { setOrders([]); }
    finally { setLoading(false); }
  };

  const handleStepNext = async () => {
    if (step === 0) { await loadOrders(); }
    setStep(s => s + 1);
  };

  const submitReturn = async () => {
    if (!selected.order || !selected.videoBlob) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('orderId', selected.order._id);
      formData.append('items', JSON.stringify(selected.items));
      formData.append('reason', selected.reason);
      formData.append('video', selected.videoBlob, 'unboxing.webm');

      const res = await api.post('/api/returns', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setStatus({ success: true, returnId: res.data.returnId || res.data._id });
      setStep(4);
    } catch (err) {
      setStatus({ success: false, error: 'Submission failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const stepContent = [
    // Step 0 — empty (shown before orders load)
    <div key={0} className="text-center py-8">
      <p className="text-gray-600 mb-4">We'll load your recent delivered orders.</p>
      <button onClick={handleStepNext} className="btn-primary">Start Return</button>
    </div>,

    // Step 1 — Select order
    <div key={1}>
      <h2 className="font-semibold text-lg mb-4">Select Order</h2>
      {loading ? <div className="text-gray-400">Loading orders…</div> :
        orders.length === 0 ? <div className="text-gray-400">No eligible orders found.</div> :
        orders.map(order => (
          <button
            key={order._id}
            onClick={() => setSelected(s => ({ ...s, order }))}
            className={`w-full text-left p-4 rounded-xl border mb-3 transition-colors ${
              selected.order?._id === order._id ? 'border-amber-500 bg-amber-50' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="font-medium">Order #{order.orderNumber}</div>
            <div className="text-sm text-gray-500">{order.items?.length} item(s) · ₹{order.totalAmount}</div>
          </button>
        ))
      }
      {selected.order && (
        <button onClick={() => setStep(2)} className="btn-primary w-full mt-2">Next</button>
      )}
    </div>,

    // Step 2 — Select items
    <div key={2}>
      <h2 className="font-semibold text-lg mb-4">Select Items to Return</h2>
      {selected.order?.items?.map((item, i) => (
        <label key={i} className="flex items-center gap-3 p-3 border rounded-xl mb-2 cursor-pointer hover:bg-gray-50">
          <input
            type="checkbox"
            checked={selected.items.includes(i)}
            onChange={e => {
              setSelected(s => ({
                ...s,
                items: e.target.checked ? [...s.items, i] : s.items.filter(x => x !== i),
              }));
            }}
            className="w-4 h-4"
          />
          <span className="text-sm">{item.title || item.name} (Qty: {item.quantity})</span>
        </label>
      ))}
      {selected.items.length > 0 && (
        <button onClick={() => setStep(3)} className="btn-primary w-full mt-2">Next</button>
      )}
    </div>,

    // Step 3 — Reason
    <div key={3}>
      <h2 className="font-semibold text-lg mb-4">Select Reason</h2>
      {REASONS.map(r => (
        <button
          key={r}
          onClick={() => setSelected(s => ({ ...s, reason: r }))}
          className={`w-full text-left px-4 py-3 rounded-xl border mb-2 text-sm transition-colors ${
            selected.reason === r ? 'border-amber-500 bg-amber-50' : 'border-gray-200 hover:border-gray-300'
          }`}
        >
          {r}
        </button>
      ))}
      {selected.reason && (
        <button onClick={() => setStep(4)} className="btn-primary w-full mt-2">Next</button>
      )}
    </div>,

    // Step 4 — Record video
    <div key={4}>
      <h2 className="font-semibold text-lg mb-2">Record Unboxing Video</h2>
      <p className="text-sm text-gray-500 mb-4">
        Please record a video showing the item(s) you are returning. This is required for all returns.
      </p>
      <VideoRecorder onRecorded={blob => setSelected(s => ({ ...s, videoBlob: blob }))} />
      {selected.videoBlob && (
        <button onClick={submitReturn} disabled={loading} className="btn-primary w-full mt-4">
          {loading ? 'Submitting…' : 'Submit Return Request'}
        </button>
      )}
    </div>,

    // Step 5 — Status
    <div key={5} className="text-center py-8">
      {status?.success ? (
        <>
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-xl font-semibold mb-2">Return Submitted</h2>
          <p className="text-gray-500 mb-2">Return ID: <strong>#{status.returnId}</strong></p>
          <p className="text-sm text-gray-400">Our team will review within 24–48 hours.</p>
          <button onClick={() => navigate('/orders')} className="btn-primary mt-4">View Orders</button>
        </>
      ) : (
        <>
          <div className="text-5xl mb-4">❌</div>
          <p className="text-red-500">{status?.error}</p>
          <button onClick={() => setStep(4)} className="btn-primary mt-4">Try Again</button>
        </>
      )}
    </div>,
  ];

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-2">Return Portal</h1>

      {/* Progress bar */}
      {step < 5 && (
        <div className="flex gap-1 mb-6">
          {STEPS.map((s, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-amber-500' : 'bg-gray-200'}`}
            />
          ))}
        </div>
      )}

      {stepContent[step]}
    </div>
  );
}
