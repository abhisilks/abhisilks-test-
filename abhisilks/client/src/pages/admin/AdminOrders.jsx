import React, { useState, useEffect, useCallback } from 'react';
import {
  Eye, Truck, CheckCircle, XCircle, Loader2,
  Search, ChevronDown, X, RefreshCw, Package,
  Clock, ArrowLeft, Phone, MapPin,
  Mail, CreditCard, Calendar, IndianRupee, Hash,
  User, ShoppingBag, FileText
} from 'lucide-react';
import API from '../../api/axios';
import { useToast } from '../../context/ToastContext';

const STATUS_FLOW = ['placed','confirmed','processing','shipped','delivered','cancelled'];

const STATUS_CFG = {
  placed:     { bg:'#EFF6FF', text:'#1D4ED8', border:'#BFDBFE', dot:'#3B82F6',  icon: Clock,       label:'Placed' },
  confirmed:  { bg:'#EEF2FF', text:'#3730A3', border:'#C7D2FE', dot:'#6366F1',  icon: CheckCircle, label:'Confirmed' },
  processing: { bg:'#FFFBEB', text:'#92400E', border:'#FDE68A', dot:'#F59E0B',  icon: RefreshCw,   label:'Processing' },
  shipped:    { bg:'#F5F3FF', text:'#5B21B6', border:'#DDD6FE', dot:'#8B2FC9',  icon: Truck,       label:'Shipped' },
  delivered:  { bg:'#ECFDF5', text:'#065F46', border:'#A7F3D0', dot:'#39B54A',  icon: CheckCircle, label:'Delivered' },
  cancelled:  { bg:'#FEF2F2', text:'#991B1B', border:'#FECACA', dot:'#E8272A',  icon: XCircle,     label:'Cancelled' },
};

// ─── Full-page Order Detail View ─────────────────────────────────────────────
function OrderDetailPage({ order, onBack, onStatusUpdate, updatingId }) {
  const cfg        = STATUS_CFG[order.status] || STATUS_CFG.placed;
  const subtotal   = order.items?.reduce((s, i) => s + i.price * i.quantity, 0) || 0;
  const shipping   = order.totalAmount - subtotal;
  const statusIdx  = STATUS_FLOW.indexOf(order.status);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Back */}
      <button onClick={onBack}
        className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-charcoal-950 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Orders
      </button>

      {/* Hero banner */}
      <div className="rounded-3xl overflow-hidden shadow-card"
        style={{ background:'linear-gradient(135deg,#1E2028 0%,#2E3192 60%,#8B2FC9 100%)' }}>
        <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
                style={{ background:cfg.bg, color:cfg.text, borderColor:cfg.border }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background:cfg.dot }} />
                {cfg.label}
              </span>
            </div>
            <h2 className="font-display text-2xl font-black text-white">Order {order.orderNumber}</h2>
            <button
              onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}/tracking/${order._id}`); }}
              className="text-xs text-white/40 hover:text-white/70 mt-0.5 transition-colors flex items-center gap-1"
              title="Copy tracking link for customer"
            >
              📋 Copy tracking link
            </button>
            <p className="text-white/50 text-sm mt-0.5">
              Placed {new Date(order.createdAt).toLocaleString('en-IN',{ dateStyle:'long', timeStyle:'short' })}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-white/40 text-xs font-medium">Order Total</p>
            <p className="font-display font-black text-3xl text-rainbow">
              ₹{order.totalAmount?.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Status progress bar */}
        {order.status !== 'cancelled' && (
          <div className="px-6 pb-5">
            <div className="flex items-center">
              {STATUS_FLOW.filter(s => s !== 'cancelled').map((s, i, arr) => {
                const done  = STATUS_FLOW.indexOf(s) <= statusIdx;
                const scfg  = STATUS_CFG[s];
                const SIcon = scfg.icon;
                return (
                  <React.Fragment key={s}>
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all"
                        style={done ? { background:scfg.dot, borderColor:scfg.dot } : { borderColor:'rgba(255,255,255,0.1)', background:'rgba(255,255,255,0.05)' }}>
                        <SIcon className="w-3.5 h-3.5 text-white" />
                      </div>
                      <p className="text-[9px] font-bold uppercase tracking-wide"
                        style={{ color: done ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.25)' }}>
                        {s}
                      </p>
                    </div>
                    {i < arr.length - 1 && (
                      <div className="flex-1 h-0.5 mx-1 rounded-full"
                        style={{ background: STATUS_FLOW.indexOf(arr[i+1]) <= statusIdx ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.1)' }} />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Update Status */}
      <div className="bg-white rounded-2xl shadow-card border border-gray-50 p-5">
        <p className="text-xs font-black text-charcoal-600 uppercase tracking-wider mb-3">Update Order Status</p>
        <div className="flex flex-wrap gap-2">
          {STATUS_FLOW.map(s => {
            const c        = STATUS_CFG[s];
            const isActive = order.status === s;
            return (
              <button key={s} onClick={() => onStatusUpdate(order._id, s)}
                disabled={updatingId === order._id}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border-2 transition-all disabled:opacity-60"
                style={isActive
                  ? { background:c.bg, color:c.text, borderColor:c.border }
                  : { borderColor:'#e5e7eb', color:'#9ca3af', background:'#fff' }}>
                {updatingId === order._id && isActive
                  ? <Loader2 className="w-3 h-3 animate-spin" />
                  : <span className="w-1.5 h-1.5 rounded-full" style={{ background: isActive ? c.dot : '#d1d5db' }} />}
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-col grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* Left col — Items + Payment */}
        <div className="lg:col-span-3 space-y-5">

          {/* Ordered Items */}
          <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100"
              style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
              <ShoppingBag className="w-4 h-4 text-brand-orange" />
              <h3 className="font-display font-black text-charcoal-950">
                Ordered Items
                <span className="ml-2 text-sm font-normal text-gray-400">
                  ({order.items?.length} item{order.items?.length !== 1 ? 's' : ''})
                </span>
              </h3>
            </div>
            <div className="p-4 space-y-3">
              {order.items?.map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-silk-warm rounded-2xl border border-gray-100">
                  {item.imageUrl && (
                    <img src={item.imageUrl} alt={item.title}
                      className="w-16 h-20 object-cover rounded-xl shrink-0 shadow-sm"
                      onError={e => { e.target.style.display='none'; }} />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-charcoal-900 leading-snug">{item.title}</p>
                    <p className="text-xs text-gray-400 mt-1">{item.category || ''}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs bg-white border border-gray-200 rounded-lg px-2 py-0.5 font-semibold text-charcoal-700">
                        Qty: {item.quantity}
                      </span>
                      <span className="text-xs text-gray-500 font-medium">
                        × ₹{item.price?.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-black text-charcoal-950">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </p>
                    {item.quantity > 1 && (
                      <p className="text-[10px] text-gray-400 mt-0.5">subtotal</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Breakdown */}
          <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100"
              style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
              <CreditCard className="w-4 h-4 text-brand-violet" />
              <h3 className="font-display font-black text-charcoal-950">Payment History</h3>
            </div>
            <div className="p-5 space-y-3">
              {[
                ['Subtotal', `₹${subtotal.toLocaleString('en-IN')}`],
                ['Shipping', shipping > 0 ? `₹${shipping.toLocaleString('en-IN')}` : 'Free'],
                ['Discount', '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 font-medium">{k}</span>
                  <span className="text-charcoal-700 font-semibold">{v}</span>
                </div>
              ))}
              <div className="h-px bg-gray-100" />
              <div className="flex items-center justify-between">
                <span className="font-black text-charcoal-950">Total Paid</span>
                <span className="font-display font-black text-xl text-rainbow">
                  ₹{order.totalAmount?.toLocaleString('en-IN')}
                </span>
              </div>
              {/* Payment method */}
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ background:'linear-gradient(135deg,#E8272A22,#8B2FC922)' }}>
                  <CreditCard className="w-4 h-4 text-brand-violet" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-medium">Payment Method</p>
                  <p className="text-sm font-bold text-charcoal-900 capitalize">{order.paymentMethod || 'N/A'}</p>
                </div>
                <div className="ml-auto">
                  <span className={`badge text-xs font-bold ${order.status === 'cancelled' ? 'bg-red-100 text-brand-red' : 'bg-green-100 text-green-700'}`}>
                    {order.status === 'cancelled' ? 'Refunded' : 'Paid'}
                  </span>
                </div>
              </div>
              {/* Timestamps */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Ordered: {new Date(order.createdAt).toLocaleString('en-IN',{ dateStyle:'medium', timeStyle:'short' })}</span>
                </div>
                {order.updatedAt && order.updatedAt !== order.createdAt && (
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Updated: {new Date(order.updatedAt).toLocaleString('en-IN',{ dateStyle:'medium', timeStyle:'short' })}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right col — Customer + Address + Meta */}
        <div className="lg:col-span-2 space-y-5">

          {/* Customer */}
          <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100"
              style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
              <User className="w-4 h-4 text-brand-blue" />
              <h3 className="font-display font-black text-charcoal-950">Customer</h3>
            </div>
            <div className="p-5">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
                <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-lg font-black shrink-0"
                  style={{ background:'linear-gradient(135deg,#0071BC,#2E3192)' }}>
                  {order.customerInfo?.name?.[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-charcoal-950">{order.customerInfo?.name}</p>
                  <p className="text-xs text-gray-400">{order.customerInfo?.email}</p>
                </div>
              </div>
              <div className="space-y-2">
                <a href={`tel:${order.customerInfo?.phone}`}
                  className="flex items-center gap-3 p-3 bg-green-50 rounded-xl border border-green-100 hover:bg-green-100 transition-colors">
                  <Phone className="w-4 h-4 text-green-600 shrink-0" />
                  <div>
                    <p className="text-[10px] text-green-600/70 font-semibold uppercase">Phone</p>
                    <p className="text-sm font-bold text-green-800">{order.customerInfo?.phone || 'Not provided'}</p>
                  </div>
                </a>
                <a href={`mailto:${order.customerInfo?.email}`}
                  className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl border border-blue-100 hover:bg-blue-100 transition-colors">
                  <Mail className="w-4 h-4 text-brand-blue shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-brand-blue/70 font-semibold uppercase">Email</p>
                    <p className="text-sm font-bold text-brand-indigo truncate">{order.customerInfo?.email}</p>
                  </div>
                </a>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100"
              style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
              <MapPin className="w-4 h-4 text-brand-red" />
              <h3 className="font-display font-black text-charcoal-950">Delivery Address</h3>
            </div>
            <div className="p-5 space-y-1.5">
              <p className="font-bold text-charcoal-900">{order.customerInfo?.name}</p>
              <p className="text-sm text-charcoal-700 leading-relaxed">{order.customerInfo?.address}</p>
              <p className="text-sm font-semibold text-charcoal-800">
                {order.customerInfo?.city}{order.customerInfo?.state ? `, ${order.customerInfo.state}` : ''}
              </p>
              <p className="text-sm text-charcoal-700">PIN: <span className="font-bold">{order.customerInfo?.pincode || '—'}</span></p>
              <a href={`https://maps.google.com/?q=${encodeURIComponent(
                  [order.customerInfo?.address, order.customerInfo?.city, order.customerInfo?.state, order.customerInfo?.pincode].filter(Boolean).join(', ')
                )}`}
                target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-brand-blue hover:underline">
                <MapPin className="w-3.5 h-3.5" /> View on Maps
              </a>
            </div>
          </div>

          {/* Order Meta */}
          <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100"
              style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
              <FileText className="w-4 h-4 text-brand-green" />
              <h3 className="font-display font-black text-charcoal-950">Order Info</h3>
            </div>
            <div className="p-5 space-y-3 text-sm">
              {[
                { icon: Hash,        label:'Order ID',  value: order.orderNumber },
                { icon: Calendar,    label:'Date',      value: new Date(order.createdAt).toLocaleDateString('en-IN',{ dateStyle:'medium' }) },
                { icon: Package,     label:'Items',     value: `${order.items?.length} item${order.items?.length !== 1 ? 's' : ''}` },
                { icon: IndianRupee, label:'Total',     value: `₹${order.totalAmount?.toLocaleString('en-IN')}` },
                { icon: CreditCard,  label:'Payment',   value: order.paymentMethod || 'N/A' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-silk-warm flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-charcoal-500" />
                  </div>
                  <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
                    <span className="text-gray-400 text-xs font-medium shrink-0">{label}</span>
                    <span className="font-semibold text-charcoal-800 text-right truncate">{value}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick actions bar */}
      {order.status !== 'delivered' && order.status !== 'cancelled' && (
        <div className="bg-white rounded-2xl shadow-card border border-gray-50 p-5">
          <p className="text-xs font-black text-charcoal-600 uppercase tracking-wider mb-3">Quick Actions</p>
          <div className="flex gap-2 flex-wrap">
            {order.status !== 'confirmed' && (
              <button onClick={() => onStatusUpdate(order._id,'confirmed')} disabled={updatingId === order._id}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all disabled:opacity-60">
                {updatingId === order._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                Mark Confirmed
              </button>
            )}
            {order.status !== 'shipped' && (
              <button onClick={() => onStatusUpdate(order._id,'shipped')} disabled={updatingId === order._id}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-purple-50 text-purple-700 hover:bg-purple-100 transition-all disabled:opacity-60">
                {updatingId === order._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Truck className="w-3.5 h-3.5" />}
                Mark Shipped
              </button>
            )}
            <button onClick={() => onStatusUpdate(order._id,'delivered')} disabled={updatingId === order._id}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-green-50 text-green-700 hover:bg-green-100 transition-all disabled:opacity-60">
              {updatingId === order._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
              Mark Delivered
            </button>
            <button onClick={() => onStatusUpdate(order._id,'cancelled')} disabled={updatingId === order._id}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-red-50 text-brand-red hover:bg-red-100 transition-all ml-auto disabled:opacity-60">
              {updatingId === order._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
              Cancel Order
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Orders List ─────────────────────────────────────────────────────────────
export default function AdminOrders() {
  const { addToast }            = useToast();
  const [orders, setOrders]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [filterStatus, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit:100 };
      if (filterStatus !== 'all') params.status = filterStatus;
      const { data } = await API.get('/orders', { params });
      setOrders(data.orders || []);
    } catch { addToast('Failed to load orders','error'); }
    finally   { setLoading(false); }
  }, [filterStatus]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const updateStatus = async (orderId, status) => {
    setUpdatingId(orderId);
    try {
      await API.put(`/orders/${orderId}`, { status });
      addToast(`Order marked as ${status}`, 'success');
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status } : o));
      if (selected?._id === orderId) setSelected(p => ({ ...p, status }));
    } catch { addToast('Update failed','error'); }
    finally   { setUpdatingId(null); }
  };

  // Keep detail view in sync when list updates
  useEffect(() => {
    if (selected) {
      const fresh = orders.find(o => o._id === selected._id);
      if (fresh) setSelected(fresh);
    }
  }, [orders]);

  // ── Full-page detail ───────────────────────────────────────────────────────
  if (selected) return (
    <OrderDetailPage
      order={selected}
      onBack={() => setSelected(null)}
      onStatusUpdate={updateStatus}
      updatingId={updatingId}
    />
  );

  // ── List ───────────────────────────────────────────────────────────────────
  const filtered = orders.filter(o =>
    o.orderNumber?.toLowerCase().includes(search.toLowerCase()) ||
    o.customerInfo?.name?.toLowerCase().includes(search.toLowerCase()) ||
    o.customerInfo?.email?.toLowerCase().includes(search.toLowerCase())
  );
  const counts       = orders.reduce((a,o) => { a[o.status]=(a[o.status]||0)+1; return a; }, {});
  const totalRevenue = orders.filter(o => o.status !== 'cancelled').reduce((s,o) => s+o.totalAmount, 0);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-charcoal-950">Order Management</h2>
          <p className="text-sm text-gray-400">{orders.length} total orders · ₹{totalRevenue.toLocaleString('en-IN')} revenue</p>
        </div>
        <button onClick={fetchOrders}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-gray-200 text-sm font-semibold text-charcoal-700 hover:border-brand-blue hover:text-brand-blue transition-all w-fit">
          <RefreshCw className="w-4 h-4"/> Refresh
        </button>
      </div>

      {/* Status pills */}
      <div className="flex flex-wrap gap-2">
        {[{k:'all',label:'All Orders',count:orders.length},
          ...Object.entries(counts).map(([k,v])=>({k, label:STATUS_CFG[k]?.label||k, count:v}))
        ].map(item => {
          const cfg    = STATUS_CFG[item.k];
          const active = filterStatus === item.k;
          return (
            <button key={item.k} onClick={() => setFilter(item.k)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border-2 transition-all ${active ? 'shadow-sm scale-105' : 'bg-white hover:shadow-sm'}`}
              style={active && cfg ? { background:cfg.bg, color:cfg.text, borderColor:cfg.border }
                : active ? { background:'linear-gradient(135deg,#E8272A,#8B2FC9)', color:'#fff', borderColor:'transparent' }
                : { borderColor:'#e5e7eb', color:'#6b7280' }}>
              {cfg && <span className="w-1.5 h-1.5 rounded-full" style={{ background:cfg.dot }}/>}
              {item.label}
              <span className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-black ${active?'bg-black/10':'bg-gray-100'}`}>
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search order # or customer name..." className="input-field pl-10"/>
          {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"><X className="w-4 h-4"/></button>}
        </div>
        <div className="relative">
          <select value={filterStatus} onChange={e => setFilter(e.target.value)}
            className="pl-3 pr-8 py-3 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-blue appearance-none cursor-pointer font-medium text-charcoal-700">
            <option value="all">All Status</option>
            {STATUS_FLOW.map(s => <option key={s} value={s}>{STATUS_CFG[s]?.label || s}</option>)}
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none"/>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 flex justify-center shadow-card">
          <Loader2 className="w-8 h-8 animate-spin text-brand-violet"/>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-card overflow-hidden border border-gray-50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
                <tr className="border-b border-gray-100">
                  {['Order','Customer','Items','Amount','Status','Date','Actions'].map(h => (
                    <th key={h} className="px-4 py-3.5 text-left text-xs font-black text-charcoal-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-gray-300 text-sm">
                      <Package className="w-10 h-10 mx-auto mb-2 text-gray-200"/>
                      No orders found
                    </td>
                  </tr>
                ) : filtered.map(order => {
                  const cfg = STATUS_CFG[order.status] || STATUS_CFG.placed;
                  return (
                    <tr key={order._id}
                      className="hover:bg-silk-cream transition-colors cursor-pointer group"
                      onClick={() => setSelected(order)}>
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-xs font-bold text-charcoal-700">{order.orderNumber}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-charcoal-900 text-sm">{order.customerInfo?.name}</p>
                        <p className="text-xs text-gray-400">{order.customerInfo?.phone || order.customerInfo?.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-charcoal-600">
                        {order.items?.length} item{order.items?.length !== 1 ? 's' : ''}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-black text-charcoal-950">₹{order.totalAmount?.toLocaleString('en-IN')}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border capitalize"
                          style={{ background:cfg.bg, color:cfg.text, borderColor:cfg.border }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background:cfg.dot }}/>
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-400 whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'})}
                      </td>
                      <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-1">
                          <button onClick={() => setSelected(order)}
                            className="p-2 rounded-xl hover:bg-blue-50 text-blue-400 hover:text-blue-600 transition-colors" title="View Full Details">
                            <Eye className="w-4 h-4"/>
                          </button>
                          {order.status !== 'delivered' && order.status !== 'cancelled' && (
                            <>
                              {order.status !== 'shipped' && (
                                <button onClick={() => updateStatus(order._id,'shipped')} disabled={updatingId===order._id}
                                  className="p-2 rounded-xl hover:bg-purple-50 text-purple-400 hover:text-purple-600 transition-colors" title="Mark Shipped">
                                  {updatingId===order._id ? <Loader2 className="w-4 h-4 animate-spin"/> : <Truck className="w-4 h-4"/>}
                                </button>
                              )}
                              <button onClick={() => updateStatus(order._id,'delivered')} disabled={updatingId===order._id}
                                className="p-2 rounded-xl hover:bg-green-50 text-green-400 hover:text-green-600 transition-colors" title="Mark Delivered">
                                <CheckCircle className="w-4 h-4"/>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
