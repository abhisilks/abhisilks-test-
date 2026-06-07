// client/src/pages/Checkout.jsx
// FIXES:
//   1. COD removed (only UPI and Card via Razorpay)
//   2. Live location autofill on page load (like Amazon/Flipkart)
//   3. Price displayed as ₹1k / ₹1.5L format
//   4. Shipping charge not double-added
//   5. Razorpay modal for all payments
import resolveUrl from '../utils/imageUrl';
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle, CreditCard, Smartphone,
  Loader2, ShoppingBag, MapPin, Lock, ArrowRight,
  AlertTriangle, Navigation, AlertCircle
} from 'lucide-react';
import { useCart }    from '../context/CartContext';
import { useAuth }    from '../context/AuthContext';
import { useToast }   from '../context/ToastContext';
import API            from '../api/axios';
import Navbar         from '../components/Navbar';

const STEPS = [
  { num:1, label:'Review'    },
  { num:2, label:'Delivery'  },
  { num:3, label:'Payment'   },
  { num:4, label:'Confirmed' },
];

// Only Razorpay methods — no COD
const PAY_METHODS = [
  { id:'UPI',  icon:Smartphone, label:'UPI Payment',         desc:'GPay, PhonePe, Paytm, BHIM' },
  { id:'Card', icon:CreditCard, label:'Credit / Debit Card', desc:'Visa, Mastercard, RuPay, Amex' },
];

// ── Price formatter: 1000→₹1k, 150000→₹1.5L ─────────────────────────────────
function formatPrice(amount) {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (amount >= 1000)   return `₹${(amount / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `₹${amount}`;
}

function formatPriceFull(amount) {
  return `₹${amount.toLocaleString('en-IN')}`;
}

// ── Load Razorpay SDK ─────────────────────────────────────────────────────────
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (document.getElementById('razorpay-script')) { resolve(true); return; }
    const s = document.createElement('script');
    s.id    = 'razorpay-script';
    s.src   = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload  = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function Checkout() {
  const { items, totalAmount, clearCart } = useCart();
  const { user }    = useAuth();
  const { addToast }= useToast();
  const navigate    = useNavigate();

  const [step, setStep]           = useState(1);
  const [placed, setPlaced]       = useState(null);
  const [loading, setLoading]     = useState(false);
  const [payMethod, setPayMethod] = useState('UPI');
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [locating, setLocating]   = useState(false);
  const locationFetched           = useRef(false);

  const [form, setForm] = useState({
    name:    user?.name    || '',
    email:   user?.email   || '',
    phone:   user?.phone   || '',
    address: user?.address || '',
    city:    user?.city    || '',
    state:   user?.state   || '',
    pincode: user?.pincode || '',
  });

  const shipping = totalAmount >= 15000 ? 0 : 299;
  const grand    = totalAmount + shipping;

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  // Auth gate
  useEffect(() => {
    if (!user) {
      addToast('Please sign in to checkout', 'warning');
      navigate('/login', { state: { from: '/checkout' } });
    }
  }, [user]);

  // Pre-load Razorpay script
  useEffect(() => { loadRazorpayScript(); }, []);

  // ── LIVE LOCATION on page load (like Amazon/Flipkart) ────────────────────
  const autoFillLocation = useCallback(async (silent = false) => {
    if (!navigator.geolocation) return;
    // If fields already filled from user profile, skip silent auto-fill
    if (silent && form.pincode && form.city) return;
    setLocating(true);
    try {
      const pos = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000 })
      );
      const { latitude, longitude } = pos.coords;
      const res  = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
      );
      const data = await res.json();
      const addr = data.address || {};
      setForm(p => ({
        ...p,
        address: p.address || [addr.road, addr.suburb, addr.neighbourhood].filter(Boolean).join(', ')
                 || addr.display_name?.split(',').slice(0,2).join(',') || '',
        city:    p.city    || addr.city || addr.town || addr.county || '',
        state:   p.state   || addr.state || '',
        pincode: p.pincode || addr.postcode || '',
      }));
      if (!silent) addToast('Location auto-filled!', 'success');
    } catch (err) {
      if (!silent) {
        addToast(err.code === 1 ? 'Location permission denied' : 'Could not fetch location', 'error');
      }
    } finally { setLocating(false); }
  }, [form.pincode, form.city]);

  // Auto-fill on component mount (silent — only fills empty fields)
  useEffect(() => {
    if (!locationFetched.current) {
      locationFetched.current = true;
      autoFillLocation(true);
    }
  }, []);

  const handleDeliveryNext = (e) => {
    e.preventDefault();
    for (const k of ['name','email','address','city','state','pincode']) {
      if (!form[k].trim()) { addToast(`Please fill in: ${k}`, 'error'); return; }
    }
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone.replace(/\s/g,''))) {
      addToast('Please enter a valid 10-digit phone number', 'error'); return;
    }
    setStep(3);
  };

  // ── Razorpay payment ──────────────────────────────────────────────────────
  const handleRazorpayPayment = async () => {
    setLoading(true);
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      addToast('Payment gateway failed to load. Check your internet connection.', 'error');
      setLoading(false); return;
    }
    try {
      const { data: rzpOrder } = await API.post('/payments/create-order', {
        amount: grand,
        orderId: `abhisilks_${Date.now()}`,
      });

      if (!rzpOrder?.razorpayOrderId) {
        addToast('Could not initiate payment. Please try again.', 'error');
        setLoading(false); return;
      }

      const options = {
        key:         rzpOrder.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount:      rzpOrder.amount,
        currency:    rzpOrder.currency || 'INR',
        order_id:    rzpOrder.razorpayOrderId,
        name:        'AbhiSilks™',
        description: `${items.length} handloom saree${items.length > 1 ? 's' : ''}`,
        image:       '/logo.png',
        prefill: {
          name:    form.name,
          email:   form.email,
          contact: form.phone ? `91${form.phone.replace(/\D/g,'')}` : '',
        },
        notes: {
          address: `${form.address}, ${form.city}, ${form.state} - ${form.pincode}`,
        },
        theme: { color: '#E8272A' },

        handler: async (response) => {
          try {
            const { data: order } = await API.post('/orders', {
              customerInfo:      form,
              items:             items.map(i => ({
                product:  i._id, title: i.title,
                price:    i.price, quantity: i.quantity,
                imageUrl: i.imageUrl,
              })),
              totalAmount:       grand,
              paymentMethod:     payMethod,
              paymentStatus:     'paid',
              razorpayOrderId:   response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });

            await API.post('/payments/verify', {
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature:  response.razorpay_signature,
              orderId:             order._id,
              language:            'en',
            });

            setPlaced(order);
            clearCart();
            setStep(4);
          } catch {
            addToast(
              'Payment received but order confirmation failed. Contact us with payment ID: '
              + response.razorpay_payment_id,
              'error'
            );
          } finally { setLoading(false); }
        },

        modal: {
          ondismiss: () => {
            addToast('Payment cancelled. Please try again.', 'info');
            setLoading(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (res) => {
        addToast(`Payment failed: ${res.error?.description || 'Unknown error'}. Please retry.`, 'error');
        setLoading(false);
      });
      rzp.open();

    } catch (err) {
      const msg = err.response?.data?.message || '';
      if (msg.includes('NOT_CONFIGURED') || msg.includes('not set')) {
        addToast('Payment gateway not configured. Contact support.', 'error');
      } else {
        addToast('Payment initiation failed. Please try again.', 'error');
      }
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (step === 1) { navigate('/'); return; }
    setCancelConfirm(true);
  };

  if (items.length === 0 && step < 4) {
    return (
      <div className="min-h-screen bg-silk-cream">
        <Navbar />
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <ShoppingBag className="w-16 h-16 text-gray-300" />
          <h2 className="font-display text-2xl font-bold text-charcoal-800">Your cart is empty</h2>
          <Link to="/" className="btn-rainbow px-8 py-3">Shop Now</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 pt-6 pb-16">

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-0 mb-8 overflow-x-auto py-2">
          {STEPS.map((s, i) => (
            <React.Fragment key={s.num}>
              <div className="flex flex-col items-center shrink-0">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-black transition-all ${
                  step > s.num  ? 'bg-brand-green text-white' :
                  step === s.num ? 'text-white' : 'bg-gray-100 text-gray-400'
                }`} style={step === s.num ? { background:'linear-gradient(135deg,#E8272A,#8B2FC9)' } : {}}>
                  {step > s.num ? <CheckCircle className="w-4 h-4" /> : s.num}
                </div>
                <span className={`text-xs mt-1 font-semibold whitespace-nowrap ${
                  step===s.num ? 'text-charcoal-950' : 'text-gray-400'}`}>{s.label}</span>
              </div>
              {i < STEPS.length-1 && (
                <div className={`w-8 sm:w-20 h-0.5 mt-[-14px] mx-1 transition-colors ${
                  step > i+1 ? 'bg-brand-green' : 'bg-gray-200'}`} />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">

            {/* ── Step 1: Review ──────────────────────────────────────── */}
            {step === 1 && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-r-2xl">
                  <p className="text-red-700 font-bold flex items-center gap-2 text-sm">
                    <AlertTriangle className="w-5 h-5 shrink-0" /> ⚠️ RETURN POLICY
                  </p>
                  <p className="text-sm text-red-600 mt-1">
                    Returns accepted <strong>only with a continuous unboxing video</strong>.
                    No video = No return.
                  </p>
                </div>
                <div className="card p-5 sm:p-6">
                  <h2 className="font-display text-xl font-black text-charcoal-950 mb-5">
                    Review Your Order
                  </h2>
                  <div className="space-y-3">
                    {items.map(item => (
                      <div key={item._id}
                        className="flex gap-3 p-3.5 bg-silk-warm rounded-2xl border border-gray-100">
                        <img src={resolveUrl(item.imageUrl)} alt={item.title}
                          className="w-14 h-18 sm:w-16 sm:h-20 object-cover rounded-xl shrink-0"
                          onError={e => { e.target.src='https://placehold.co/64x80/E8272A/fff?text=Saree'; }} />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-charcoal-900 leading-snug line-clamp-2">
                            {item.title}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">{item.category}</p>
                          <div className="flex items-center justify-between mt-2 flex-wrap gap-1">
                            <span className="text-xs text-gray-400">Qty: {item.quantity}</span>
                            <div className="text-right">
                              <span className="font-black text-charcoal-950">
                                {formatPriceFull(item.price * item.quantity)}
                              </span>
                              <span className="text-xs text-gray-400 ml-1">
                                ({formatPrice(item.price)} each)
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 mt-6">
                    <Link to="/" className="btn-outline-dark flex items-center justify-center gap-1.5 px-5 py-3">
                      <ArrowLeft className="w-4 h-4" /> Edit Cart
                    </Link>
                    <button onClick={() => setStep(2)}
                      className="btn-rainbow flex-1 py-3.5 flex items-center justify-center gap-2 font-bold">
                      Proceed to Delivery <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── Step 2: Delivery ─────────────────────────────────────── */}
            {step === 2 && (
              <form onSubmit={handleDeliveryNext} className="card p-5 sm:p-6 animate-fade-in">
                <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                  <h2 className="font-display text-xl font-black text-charcoal-950 flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-brand-red" /> Delivery Details
                  </h2>
                  {/* Manual location button */}
                  <button type="button" onClick={() => autoFillLocation(false)} disabled={locating}
                    className="flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-xl border-2 border-brand-blue text-brand-blue hover:bg-blue-50 transition-all disabled:opacity-60">
                    {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
                    {locating ? 'Detecting…' : 'Use My Location'}
                  </button>
                </div>

                {locating && (
                  <div className="mb-4 flex items-center gap-2 bg-blue-50 rounded-xl px-4 py-3 border border-blue-200">
                    <Loader2 className="w-4 h-4 text-brand-blue animate-spin shrink-0" />
                    <p className="text-xs text-brand-blue font-medium">
                      Detecting your location automatically…
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { name:'name',    label:'Full Name *',       placeholder:'Priya Sharma',           cols:1 },
                    { name:'email',   label:'Email Address *',   placeholder:'you@example.com',        cols:1, type:'email' },
                    { name:'phone',   label:'Phone Number',      placeholder:'98765 43210',             cols:2, type:'tel' },
                    { name:'address', label:'Street Address *',  placeholder:'House no, Street, Area', cols:2 },
                    { name:'city',    label:'City *',            placeholder:'Hyderabad',              cols:1 },
                    { name:'state',   label:'State *',           placeholder:'Telangana',              cols:1 },
                    { name:'pincode', label:'PIN Code *',        placeholder:'500032',                 cols:1 },
                  ].map(f => (
                    <div key={f.name} className={f.cols===2 ? 'sm:col-span-2' : ''}>
                      <label className="block text-sm font-bold text-charcoal-800 mb-1.5">
                        {f.label}
                      </label>
                      <input type={f.type||'text'} name={f.name} value={form[f.name]}
                        onChange={handleChange} placeholder={f.placeholder}
                        className="input-field" />
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-start gap-2 bg-amber-50 rounded-xl px-4 py-3 border border-amber-200">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700 font-medium">
                    <strong>Reminder:</strong> Record your unboxing video when your order arrives
                    to be eligible for returns.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mt-6">
                  <button type="button" onClick={() => setStep(1)}
                    className="btn-outline-dark flex items-center justify-center gap-1.5 px-5 py-3">
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button type="submit"
                    className="btn-rainbow flex-1 py-3.5 flex items-center justify-center gap-2 font-bold">
                    Continue to Payment <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* ── Step 3: Payment (Razorpay only, no COD) ─────────────── */}
            {step === 3 && (
              <div className="card p-5 sm:p-6 animate-fade-in">
                <h2 className="font-display text-xl font-black text-charcoal-950 mb-2 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-brand-green" /> Secure Payment
                </h2>
                <p className="text-xs text-gray-400 mb-5">
                  All payments secured by Razorpay. Your card/UPI details are never stored with us.
                </p>

                <div className="space-y-3 mb-5">
                  {PAY_METHODS.map(pm => {
                    const Icon   = pm.icon;
                    const active = payMethod === pm.id;
                    return (
                      <label key={pm.id}
                        className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                          active ? 'border-brand-blue bg-blue-50' : 'border-gray-100 hover:border-gray-300 bg-white'
                        }`}>
                        <input type="radio" name="pay" value={pm.id} checked={active}
                          onChange={() => setPayMethod(pm.id)} className="sr-only" />
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                          active ? 'text-white' : 'bg-gray-100 text-gray-400'
                        }`} style={active ? { background:'linear-gradient(135deg,#0071BC,#2E3192)' } : {}}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-charcoal-950">{pm.label}</p>
                          <p className="text-xs text-gray-400">{pm.desc}</p>
                        </div>
                        {active && <CheckCircle className="w-5 h-5 text-brand-blue shrink-0" />}
                      </label>
                    );
                  })}
                </div>

                <div className="bg-blue-50 rounded-2xl border border-blue-100 p-4 mb-5">
                  <p className="text-sm font-bold text-brand-blue mb-1">
                    🔐 Razorpay Secure Checkout
                  </p>
                  <p className="text-xs text-blue-600">
                    A secure payment window will open. Complete payment with
                    {payMethod === 'UPI' ? ' your UPI app' : ' your card details'}.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button onClick={() => setStep(2)}
                    className="btn-outline-dark flex items-center justify-center gap-1.5 px-5 py-3">
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button onClick={handleRazorpayPayment} disabled={loading}
                    className="btn-rainbow flex-1 py-3.5 flex items-center justify-center gap-2 font-bold text-base disabled:opacity-70">
                    {loading
                      ? <><Loader2 className="w-4 h-4 animate-spin" /> Opening Payment…</>
                      : <>Pay {formatPriceFull(grand)} Securely <Lock className="w-4 h-4" /></>
                    }
                  </button>
                </div>

                <button onClick={handleCancel}
                  className="w-full mt-2 text-xs text-gray-400 hover:text-brand-red transition-colors py-1">
                  Cancel Order
                </button>
              </div>
            )}

            {/* ── Step 4: Confirmed ────────────────────────────────────── */}
            {step === 4 && placed && (
              <div className="card p-8 sm:p-10 text-center animate-scale-in">
                <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 bg-green-50">
                  <CheckCircle className="w-10 h-10 text-brand-green" />
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-charcoal-950 mb-2">
                  Order Confirmed! 🎉
                </h2>
                <p className="text-gray-500 mb-6">Thank you for shopping with AbhiSilks™</p>

                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 text-left">
                  <p className="text-sm font-bold text-amber-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" /> Record Your Unboxing Video
                  </p>
                  <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                    When your order arrives, <strong>immediately record a continuous unboxing video</strong>.
                    No video = No return.
                  </p>
                </div>

                <div className="bg-silk-warm rounded-2xl p-5 mb-4 text-left border border-gray-100">
                  <p className="text-xs text-gray-400 mb-1 font-bold uppercase tracking-wider">
                    Order Number
                  </p>
                  <p className="font-black text-xl text-charcoal-950 font-display">
                    {placed.orderNumber}
                  </p>
                  {placed.razorpayPaymentId && (
                    <>
                      <p className="text-xs text-gray-400 mt-3 mb-1 font-bold uppercase tracking-wider">
                        Payment ID
                      </p>
                      <p className="font-mono text-sm text-charcoal-700">{placed.razorpayPaymentId}</p>
                    </>
                  )}
                  <p className="text-sm text-gray-400 mt-3">
                    Estimated delivery: <strong>5–7 business days</strong>
                  </p>
                  <p className="text-sm font-bold text-charcoal-800 mt-1">
                    Total paid: {formatPriceFull(placed.totalAmount)}
                  </p>
                </div>

                {/* Track order */}
                <Link to={`/tracking/${placed._id}`}
                  className="flex items-center justify-center gap-2 w-full mb-4 py-3 rounded-xl bg-blue-50 text-brand-blue border border-blue-200 font-bold text-sm hover:bg-blue-100 transition-colors">
                  Track Your Order <ArrowRight className="w-4 h-4" />
                </Link>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link to="/profile?tab=orders"
                    className="btn-outline-dark flex items-center justify-center gap-2 px-6 py-3">
                    My Orders
                  </Link>
                  <Link to="/" className="btn-rainbow px-8 py-3 inline-flex items-center gap-2">
                    Continue Shopping <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* ── Order Summary sidebar ─────────────────────────────────── */}
          {step < 4 && (
            <div className="lg:col-span-1">
              <div className="card p-5 sticky top-24 border border-gray-100">
                <h3 className="font-display font-black text-charcoal-950 mb-4">Order Summary</h3>
                <div className="space-y-2 text-sm border-b border-gray-100 pb-3 mb-3 max-h-48 overflow-y-auto">
                  {items.map(i => (
                    <div key={i._id} className="flex justify-between gap-2">
                      <span className="text-gray-500 truncate flex-1">
                        {i.title.split(' ').slice(0,3).join(' ')}… ×{i.quantity}
                      </span>
                      <span className="font-semibold text-charcoal-900 shrink-0">
                        {formatPrice(i.price * i.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 text-sm mb-4">
                  <div className="flex justify-between text-gray-500">
                    <span>Subtotal</span>
                    <span className="font-semibold">{formatPriceFull(totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-gray-500">
                    <span>Shipping</span>
                    <span className={shipping===0 ? 'font-bold text-brand-green' : 'font-semibold'}>
                      {shipping===0 ? '🎉 FREE' : formatPrice(shipping)}
                    </span>
                  </div>
                  <div className="flex justify-between font-black text-base pt-2 border-t border-gray-100">
                    <span className="font-display">Total</span>
                    <span className="text-charcoal-950">{formatPriceFull(grand)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-400 bg-green-50 px-3 py-2 rounded-xl">
                  <Lock className="w-3 h-3 text-brand-green" />
                  <span>256-bit SSL secured</span>
                </div>
                <div className="flex items-center justify-center mt-3 gap-1 text-xs text-gray-400">
                  <span>Payments by</span>
                  <span className="font-bold text-[#072654]">Razorpay</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cancel modal */}
      {cancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-7 animate-scale-in text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 bg-amber-50">
              <AlertTriangle className="w-8 h-8 text-amber-500" />
            </div>
            <h3 className="font-display text-xl font-black text-charcoal-950 mb-2">
              Cancel your order?
            </h3>
            <p className="text-sm text-gray-400 mb-6 leading-relaxed">
              Your cart items will be preserved, but delivery details will be lost.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setCancelConfirm(false)} className="btn-rainbow flex-1 py-3">
                Keep Ordering
              </button>
              <button onClick={() => { setCancelConfirm(false); navigate('/'); }}
                className="flex-1 py-3 rounded-xl text-charcoal-700 font-bold border-2 border-gray-200 hover:border-gray-300 transition-all">
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
