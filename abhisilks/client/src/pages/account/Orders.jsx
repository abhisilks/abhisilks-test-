import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Package, ChevronRight } from 'lucide-react';

const STATUS_COLOR = {
  pending:   'bg-gray-100 text-gray-700',
  confirmed: 'bg-blue-100 text-blue-700',
  packed:    'bg-orange-100 text-orange-700',
  shipped:   'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  returned:  'bg-red-100 text-red-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/api/v1/orders', { withCredentials: true })
      .then(r => setOrders(r.data?.orders || r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white sticky top-0 z-10 px-4 py-3 border-b">
        <h1 className="font-bold text-lg">My Orders</h1>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <Package className="w-16 h-16 text-gray-200" />
          <p className="text-gray-500">No orders yet</p>
          <button onClick={() => navigate('/')} className="bg-orange-500 text-white px-6 py-2 rounded-xl font-semibold">
            Browse Products
          </button>
        </div>
      ) : (
        <div className="p-4 space-y-3 max-w-lg mx-auto">
          {orders.map(order => (
            <button
              key={order._id}
              onClick={() => navigate(`/orders/${order._id}`)}
              className="w-full bg-white rounded-2xl p-4 flex items-center gap-3 text-left shadow-sm"
            >
              {order.items?.[0]?.image ? (
                <img src={order.items[0].image} alt="" className="w-14 h-14 object-cover rounded-lg flex-shrink-0" />
              ) : (
                <div className="w-14 h-14 bg-orange-50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Package className="w-7 h-7 text-orange-300" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {order.items?.[0]?.name || order.items?.[0]?.title || 'Order'}
                  {order.items?.length > 1 ? ` +${order.items.length - 1} more` : ''}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  #{order.orderNumber} · {new Date(order.createdAt).toLocaleDateString('en-IN')}
                </p>
                <span className={`inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLOR[order.status] || 'bg-gray-100 text-gray-600'}`}>
                  {order.status?.toUpperCase()}
                </span>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-bold text-gray-900">₹{order.totalAmount?.toLocaleString('en-IN')}</p>
                <ChevronRight className="w-4 h-4 text-gray-400 mt-1 ml-auto" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
