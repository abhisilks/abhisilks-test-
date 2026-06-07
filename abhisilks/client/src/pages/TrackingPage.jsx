// TrackingPage — user order tracking with timeline
import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Package, Truck, CheckCircle, Clock, MapPin,
  ArrowLeft, Loader2, Phone, RefreshCw,
  AlertCircle, ShoppingBag, Calendar, IndianRupee
} from 'lucide-react';
import API from '../api/axios';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import BottomNav from '../components/ui/BottomNav';
import CartDrawer from '../components/CartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';

const STATUS_STEPS = [
  { key: 'placed',     label: 'Order Placed',  icon: Package,      color: '#3B82F6' },
  { key: 'confirmed',  label: 'Confirmed',      icon: CheckCircle,  color: '#6366F1' },
  { key: 'processing', label: 'Processing',     icon: Clock,        color: '#F59E0B' },
  { key: 'shipped',    label: 'Shipped',        icon: Truck,        color: '#8B2FC9' },
  { key: 'delivered',  label: 'Delivered',      icon: CheckCircle,  color: '#39B54A' },
];

const STATUS_INDEX = { placed:0, confirmed:1, processing:2, shipped:3, delivered:4, cancelled:-1 };

export default function TrackingPage() {
  const { orderId } = useParams();
  const navigate    = useNavigate();
  const [order, setOrder]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  const fetchOrder = async () => {
    setLoading(true); setError('');
    try {
      const { data } = await API.get(`/orders/${orderId}`);
      setOrder(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load order details.');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchOrder(); }, [orderId]);

  const stepIndex = order ? (STATUS_INDEX[order.status] ?? 0) : 0;
  const isCancelled = order?.status === 'cancelled';

  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const fmtTime = (d) => d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

  const API_BASE = import.meta.env.VITE_API_URL || '';
  const toFull = (u) => (!u || u.startsWith('http')) ? u : `${API_BASE}${u}`;

  return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <CartDrawer />
      <WishlistDrawer />

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-24">

        {/* Back */}
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-charcoal-950 transition-colors mb-5">
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </button>

        {loading ? (
          <div className="bg-white rounded-3xl p-16 flex flex-col items-center gap-3 shadow-card">
            <Loader2 className="w-8 h-8 animate-spin text-brand-violet" />
            <p className="text-sm text-gray-400">Loading order details…</p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-3xl p-10 text-center shadow-card">
            <AlertCircle className="w-12 h-12 text-brand-red mx-auto mb-3" />
            <p className="font-display text-xl font-black text-charcoal-950 mb-2">Order Not Found</p>
            <p className="text-sm text-gray-400 mb-5">{error}</p>
            <Link to="/profile?tab=orders" className="btn-rainbow px-6 py-2.5 inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" /> View My Orders
            </Link>
          </div>
        ) : order && (
          <div className="space-y-4">

            {/* Order hero card */}
            <div className="rounded-3xl overflow-hidden shadow-card"
              style={{ background: 'linear-gradient(135deg,#1E2028 0%,#2E3192 60%,#8B2FC9 100%)' }}>
              <div className="px-5 py-5">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <p className="text-white/50 text-xs font-semibold uppercase tracking-wider">Order Number</p>
                    <p className="font-display font-black text-white text-xl mt-0.5">{order.orderNumber}</p>
                    <p className="text-white/40 text-xs mt-0.5">Placed: {fmtTime(order.createdAt)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-white/50 text-xs font-semibold">Total</p>
                    <p className="font-display font-black text-2xl text-amber-300">
                      ₹{order.totalAmount?.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                {/* Status badge */}
                <div className="flex items-center gap-2 mb-4">
                  {isCancelled ? (
                    <span className="px-3 py-1.5 rounded-full text-xs font-black bg-red-500/20 text-red-300 border border-red-500/30">
                      ❌ Cancelled
                    </span>
                  ) : (
                    <span className="px-3 py-1.5 rounded-full text-xs font-black border"
                      style={{ background: 'rgba(255,255,255,0.15)', color:'white', borderColor:'rgba(255,255,255,0.2)' }}>
                      {STATUS_STEPS[stepIndex]?.icon && React.createElement(STATUS_STEPS[stepIndex].icon, { className: 'w-3 h-3 inline mr-1' })}
                      {order.status?.charAt(0).toUpperCase() + order.status?.slice(1)}
                    </span>
                  )}
                </div>

                {/* Progress steps */}
                {!isCancelled && (
                  <div className="flex items-center">
                    {STATUS_STEPS.map((step, i) => {
                      const done   = i < stepIndex;
                      const active = i === stepIndex;
                      const Icon   = step.icon;
                      return (
                        <React.Fragment key={step.key}>
                          <div className="flex flex-col items-center gap-1">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                              done   ? 'border-green-400 bg-green-400' :
                              active ? 'border-white bg-white/20 scale-110' :
                              'border-white/20 bg-white/5'
                            }`}>
                              <Icon className="w-3.5 h-3.5 text-white" />
                            </div>
                            <p className="text-[9px] font-bold text-center leading-tight"
                              style={{ color: done || active ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.3)', maxWidth: 44 }}>
                              {step.label}
                            </p>
                          </div>
                          {i < STATUS_STEPS.length - 1 && (
                            <div className="flex-1 h-0.5 mx-1 rounded-full mb-4"
                              style={{ background: i < stepIndex ? '#4ADE80' : 'rgba(255,255,255,0.15)' }} />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Delivery info */}
            <div className="bg-white rounded-2xl shadow-card border border-gray-50 p-5">
              <p className="text-xs font-black text-charcoal-500 uppercase tracking-wider mb-3">Delivery Details</p>
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-charcoal-900">{order.customerInfo?.name}</p>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      {order.customerInfo?.address}, {order.customerInfo?.city}, {order.customerInfo?.state} — {order.customerInfo?.pincode}
                    </p>
                  </div>
                </div>
                {order.customerInfo?.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-brand-green shrink-0" />
                    <p className="text-sm text-charcoal-700">{order.customerInfo.phone}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Order items */}
            <div className="bg-white rounded-2xl shadow-card border border-gray-50 p-5">
              <p className="text-xs font-black text-charcoal-500 uppercase tracking-wider mb-3">
                Items Ordered ({order.items?.length})
              </p>
              <div className="space-y-3">
                {order.items?.map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <img src={toFull(item.imageUrl)} alt={item.title}
                      className="w-14 h-16 object-cover rounded-xl bg-gray-100 border border-gray-100 shrink-0"
                      onError={e => { e.target.src = 'https://placehold.co/56x64/E8272A/fff?text=S'; }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-charcoal-900 line-clamp-2">{item.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-black text-charcoal-950 shrink-0">₹{(item.price * item.quantity).toLocaleString('en-IN')}</p>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-100 mt-3 pt-3 flex justify-between">
                <p className="text-sm font-bold text-charcoal-700">Order Total</p>
                <p className="font-black text-charcoal-950">₹{order.totalAmount?.toLocaleString('en-IN')}</p>
              </div>
            </div>

            {/* Payment info */}
            <div className="bg-white rounded-2xl shadow-card border border-gray-50 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-black text-charcoal-500 uppercase tracking-wider">Payment Method</p>
                  <p className="font-bold text-charcoal-900 mt-1">{order.paymentMethod || 'COD'}</p>
                </div>
                <span className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                  order.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' :
                  order.paymentStatus === 'failed' ? 'bg-red-100 text-red-700' :
                  'bg-amber-100 text-amber-700'
                }`}>
                  {order.paymentStatus?.toUpperCase() || 'PENDING'}
                </span>
              </div>
            </div>

            {/* Help */}
            <div className="bg-white rounded-2xl shadow-card border border-gray-50 p-5 text-center">
              <p className="text-sm font-bold text-charcoal-700 mb-1">Need help with your order?</p>
              <p className="text-xs text-gray-400 mb-3">Our team is available Mon-Sat, 9 AM - 7 PM</p>
              <a href="tel:+919440777070"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{ background: 'linear-gradient(135deg,#E8272A,#F47920)' }}>
                <Phone className="w-4 h-4" /> +91 94407 77070
              </a>
            </div>

          </div>
        )}
      </div>

      <Footer />
      <BottomNav />
    </div>
  );
}
