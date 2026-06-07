import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  CheckCircle, Clock, Package, Truck, Star,
  MapPin, CreditCard, FileText, RefreshCw, ChevronLeft,
} from 'lucide-react';

const STATUS_STEPS = [
  { key: 'pending',   label: 'Order Placed',  icon: CheckCircle },
  { key: 'confirmed', label: 'Confirmed',      icon: CheckCircle },
  { key: 'packed',    label: 'Packed',         icon: Package },
  { key: 'shipped',   label: 'Shipped',        icon: Truck },
  { key: 'delivered', label: 'Delivered',      icon: Star },
];

const STATUS_COLOR = {
  pending:   'bg-gray-100 text-gray-700',
  confirmed: 'bg-blue-100 text-blue-700',
  packed:    'bg-orange-100 text-orange-700',
  shipped:   'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  returned:  'bg-red-100 text-red-700',
};

function ReturnCountdown({ deliveredAt }) {
  const windowDays = 7;
  const deadline = new Date(deliveredAt);
  deadline.setDate(deadline.getDate() + windowDays);
  const daysLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 86400000));
  if (daysLeft === 0) return <p className="text-sm text-red-500">Return window closed</p>;
  return <p className="text-sm text-orange-600">{daysLeft} day{daysLeft !== 1 ? 's' : ''} left to return</p>;
}

export default function OrderDetail() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const [order, setOrder]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`/api/v1/orders/${id}`, { withCredentials: true })
      .then(r => setOrder(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!order) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <p className="text-gray-500">Order not found.</p>
      <button onClick={() => navigate('/orders')} className="text-orange-500 font-semibold">Back to orders</button>
    </div>
  );

  const currentStep = STATUS_STEPS.findIndex(s => s.key === order.status);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-white sticky top-0 z-10 flex items-center gap-3 px-4 py-3 border-b">
        <button onClick={() => navigate(-1)}><ChevronLeft className="w-6 h-6" /></button>
        <h1 className="font-bold text-lg">Order #{order.orderNumber}</h1>
        <span className={`ml-auto text-xs font-semibold px-2 py-1 rounded-full ${STATUS_COLOR[order.status] || 'bg-gray-100 text-gray-700'}`}>
          {order.status?.toUpperCase()}
        </span>
      </div>

      <div className="p-4 space-y-4 max-w-lg mx-auto">
        {/* Timeline */}
        <div className="bg-white rounded-2xl p-4">
          <p className="text-sm font-semibold text-gray-700 mb-4">Order Timeline</p>
          <div className="space-y-3">
            {STATUS_STEPS.map((step, i) => {
              const done    = i <= currentStep;
              const current = i === currentStep;
              const Icon    = step.icon;
              return (
                <div key={step.key} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${done ? 'bg-green-100' : 'bg-gray-100'} ${current ? 'ring-2 ring-green-400' : ''}`}>
                    <Icon className={`w-4 h-4 ${done ? 'text-green-500' : 'text-gray-400'}`} />
                  </div>
                  <span className={`text-sm ${done ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>{step.label}</span>
                  {current && <span className="ml-auto text-xs text-green-500 animate-pulse">● Now</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Items */}
        <div className="bg-white rounded-2xl p-4">
          <p className="text-sm font-semibold text-gray-700 mb-3">Items</p>
          {(order.items || []).map((item, i) => (
            <div key={i} className="flex gap-3 mb-3 last:mb-0">
              {item.image && (
                <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded-lg" />
              )}
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">{item.name || item.title}</p>
                {item.size && <p className="text-xs text-gray-500">Size: {item.size}</p>}
                <p className="text-sm text-orange-600 font-semibold">₹{item.price?.toLocaleString('en-IN')}</p>
              </div>
              <p className="text-sm text-gray-500">×{item.quantity}</p>
            </div>
          ))}
        </div>

        {/* Address */}
        {order.shippingAddress && (
          <div className="bg-white rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="w-4 h-4 text-orange-500" />
              <p className="text-sm font-semibold text-gray-700">Delivery Address</p>
            </div>
            <p className="text-sm text-gray-600">
              {order.shippingAddress.fullName || order.shippingAddress.name}<br />
              {order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}<br />
              {order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.pincode}
            </p>
          </div>
        )}

        {/* Payment */}
        <div className="bg-white rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <CreditCard className="w-4 h-4 text-orange-500" />
            <p className="text-sm font-semibold text-gray-700">Payment</p>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">{order.paymentMethod || 'Online'}</span>
            <span className="font-bold text-gray-900">₹{order.totalAmount?.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2">
          <button
            onClick={() => navigate(`/track/${order._id}`)}
            className="w-full border border-orange-200 text-orange-600 py-3 rounded-xl font-semibold text-sm"
          >
            Track Order
          </button>

          {order.status === 'delivered' && (
            <>
              <ReturnCountdown deliveredAt={order.deliveredAt || order.updatedAt} />
              <button
                onClick={() => navigate('/return-portal', { state: { order } })}
                className="w-full border border-red-200 text-red-600 py-3 rounded-xl font-semibold text-sm"
              >
                <RefreshCw className="w-4 h-4 inline mr-2" />
                Return / Unboxing
              </button>
            </>
          )}

          <button
            onClick={() => window.open(`/api/v1/orders/${order._id}/invoice`, '_blank')}
            className="w-full border border-gray-200 text-gray-700 py-3 rounded-xl font-semibold text-sm"
          >
            <FileText className="w-4 h-4 inline mr-2" />
            Download Invoice
          </button>
        </div>
      </div>
    </div>
  );
}
