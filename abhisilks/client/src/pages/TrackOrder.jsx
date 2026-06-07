import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle, Package, Truck, Star, Clock, MapPin, ChevronLeft } from 'lucide-react';

const STEPS = [
  { key: 'pending',   label: 'Order Placed',   desc: 'Your order has been received',   icon: CheckCircle },
  { key: 'confirmed', label: 'Confirmed',       desc: 'We confirmed your order',         icon: CheckCircle },
  { key: 'packed',    label: 'Packed',          desc: 'Carefully packed by our team',    icon: Package },
  { key: 'shipped',   label: 'Out for Delivery', desc: 'On the way to you',              icon: Truck },
  { key: 'delivered', label: 'Delivered',       desc: 'Enjoy your new saree!',           icon: Star },
];

export default function TrackOrder() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [whatsapp, setWhatsapp] = useState(false);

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
      <button onClick={() => navigate('/orders')} className="text-orange-500 font-semibold">Back</button>
    </div>
  );

  const currentIdx = STEPS.findIndex(s => s.key === order.status);
  const estDelivery = order.estimatedDelivery
    ? new Date(order.estimatedDelivery).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
    : 'To be confirmed';

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white sticky top-0 z-10 flex items-center gap-3 px-4 py-3 border-b">
        <button onClick={() => navigate(-1)}><ChevronLeft className="w-6 h-6" /></button>
        <h1 className="font-bold text-lg">Track Order #{order.orderNumber}</h1>
      </div>

      <div className="p-4 max-w-lg mx-auto space-y-4">
        {/* Delivery estimate */}
        <div className="bg-orange-50 rounded-2xl p-4 flex items-center gap-3">
          <Clock className="w-5 h-5 text-orange-500 flex-shrink-0" />
          <div>
            <p className="text-xs text-gray-500">Estimated delivery</p>
            <p className="font-bold text-gray-900">{estDelivery}</p>
          </div>
          {order.trackingNumber && (
            <div className="ml-auto text-right">
              <p className="text-xs text-gray-500">Tracking #</p>
              <p className="text-xs font-mono font-semibold text-gray-700">{order.trackingNumber}</p>
            </div>
          )}
        </div>

        {/* Timeline */}
        <div className="bg-white rounded-2xl p-5">
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />

            <div className="space-y-6">
              {STEPS.map((step, i) => {
                const done    = i <= currentIdx;
                const current = i === currentIdx;
                const Icon    = step.icon;
                return (
                  <div key={step.key} className="flex items-start gap-4 relative">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10 ${done ? 'bg-green-500' : 'bg-gray-200'} ${current ? 'ring-4 ring-green-100' : ''}`}>
                      <Icon className={`w-4 h-4 ${done ? 'text-white' : 'text-gray-400'}`} />
                    </div>
                    <div className="pt-1">
                      <p className={`text-sm font-semibold ${done ? 'text-gray-900' : 'text-gray-400'}`}>{step.label}</p>
                      <p className={`text-xs ${done ? 'text-gray-500' : 'text-gray-300'}`}>{step.desc}</p>
                      {current && (
                        <span className="inline-flex items-center gap-1 mt-1 text-xs text-green-600 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping" />
                          Current status
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* WhatsApp updates toggle */}
        <div className="bg-white rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-800">Get updates on WhatsApp</p>
            <p className="text-xs text-gray-500">We'll notify you at each step</p>
          </div>
          <button
            onClick={() => setWhatsapp(v => !v)}
            className={`relative w-12 h-6 rounded-full transition-colors ${whatsapp ? 'bg-green-500' : 'bg-gray-200'}`}
          >
            <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${whatsapp ? 'translate-x-6' : 'translate-x-0.5'}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
