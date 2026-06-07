// OwnerOperations.jsx — /owner/operations: orders, inventory, delivery, returns
import React, { useState, useEffect } from 'react';
import { Package, AlertTriangle, Layers, Truck, RotateCcw, RefreshCw, Bell } from 'lucide-react';
import api from '../../api/axios';

const TABS = ['Orders', 'Inventory', 'Delivery', 'Returns'];
const STATUS_PILL = {
  delivered:  'bg-green-900/40 text-green-400',
  shipped:    'bg-blue-900/40 text-blue-400',
  processing: 'bg-yellow-900/40 text-yellow-400',
  confirmed:  'bg-purple-900/40 text-purple-400',
  pending:    'bg-gray-700 text-gray-400',
  cancelled:  'bg-red-900/40 text-red-400',
};

export default function OwnerOperations() {
  const [tab,       setTab]       = useState('Orders');
  const [orders,    setOrders]    = useState([]);
  const [products,  setProducts]  = useState([]);
  const [returns,   setReturns]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [selected,  setSelected]  = useState(null);

  async function load() {
    setLoading(true);
    try {
      const [ordRes, prodRes, retRes] = await Promise.all([
        api.get('/api/orders?limit=50'),
        api.get('/api/products?limit=50&sort=stock_asc'),
        api.get('/api/returns?limit=50'),
      ]);
      setOrders(ordRes.data.orders || []);
      setProducts(prodRes.data.products || prodRes.data || []);
      setReturns(retRes.data.returns || retRes.data || []);
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  const delayed = orders.filter(o =>
    ['confirmed', 'processing', 'shipped'].includes(o.status) &&
    new Date(o.createdAt) < new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
  );
  const lowStock = products.filter(p => (p.stock || 0) <= (p.stockThreshold || 10));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Package className="w-5 h-5 text-orange-400" /> Operations
        </h1>
        <button onClick={load} className="p-2 text-gray-400 hover:text-white"><RefreshCw className="w-4 h-4" /></button>
      </div>

      {/* Alert banners */}
      {delayed.length > 0 && (
        <div className="flex items-center gap-3 p-4 bg-yellow-900/20 border border-yellow-800 rounded-xl text-yellow-300 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          {delayed.length} order(s) delayed — voice calls being attempted
        </div>
      )}
      {lowStock.length > 0 && (
        <div className="flex items-center gap-3 p-4 bg-orange-900/20 border border-orange-800 rounded-xl text-orange-300 text-sm">
          <Layers className="w-5 h-5 shrink-0" />
          {lowStock.length} product(s) low on stock
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              tab === t ? 'bg-gray-700 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            {t}
            {t === 'Delivery'  && delayed.length  > 0 && <span className="ml-1 text-yellow-400">({delayed.length})</span>}
            {t === 'Inventory' && lowStock.length > 0 && <span className="ml-1 text-orange-400">({lowStock.length})</span>}
          </button>
        ))}
      </div>

      {loading && <div className="text-gray-400 text-sm">Loading…</div>}

      {/* Orders tab */}
      {tab === 'Orders' && !loading && (
        <div>
          <div className="flex gap-2 flex-wrap mb-3">
            {['All', 'Today', 'Pending pack', 'Delayed'].map(f => (
              <button key={f} className="px-3 py-1 rounded-full text-xs bg-gray-800 text-gray-400 hover:text-white transition-colors">{f}</button>
            ))}
          </div>
          <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-700 text-sm font-semibold text-white">
              Orders ({orders.length})
            </div>
            <div className="divide-y divide-gray-700 max-h-96 overflow-y-auto">
              {orders.map(o => (
                <div
                  key={o._id}
                  className="px-4 py-3 flex items-center gap-3 hover:bg-gray-750 cursor-pointer"
                  onClick={() => setSelected(selected?._id === o._id ? null : o)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white font-medium">{o.orderNumber}</div>
                    <div className="text-xs text-gray-400">{o.customerInfo?.name} · ₹{o.totalAmount}</div>
                    <div className="text-xs text-gray-600">{new Date(o.createdAt).toLocaleDateString('en-IN')}</div>
                  </div>
                  <div className="shrink-0 space-y-1 text-right">
                    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_PILL[o.status] || 'bg-gray-700 text-gray-400'}`}>
                      {o.status}
                    </span>
                    {o.escrowStatus && (
                      <div className="text-[10px] text-gray-600">Escrow: {o.escrowStatus}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order detail modal */}
          {selected && (
            <div className="mt-4 bg-gray-800 rounded-2xl border border-gray-700 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-white">{selected.orderNumber}</div>
                <button onClick={() => setSelected(null)} className="text-xs text-gray-500 hover:text-gray-300">Close</button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div><span className="text-gray-500">Customer: </span><span className="text-white">{selected.customerInfo?.name}</span></div>
                <div><span className="text-gray-500">Phone: </span><span className="text-white">{selected.customerInfo?.phone}</span></div>
                <div><span className="text-gray-500">Total: </span><span className="text-white">₹{selected.totalAmount}</span></div>
                <div><span className="text-gray-500">Status: </span><span className="text-white">{selected.status}</span></div>
                <div><span className="text-gray-500">Payment: </span><span className="text-white">{selected.paymentMethod}</span></div>
                <div><span className="text-gray-500">Escrow: </span><span className="text-white">{selected.escrowStatus || 'pending'}</span></div>
              </div>
              {selected.items?.length > 0 && (
                <div>
                  <div className="text-xs text-gray-500 mb-1">Items</div>
                  {selected.items.map((item, i) => (
                    <div key={i} className="flex justify-between text-xs text-gray-300">
                      <span>{item.product?.title || 'Product'} × {item.quantity}</span>
                      <span>₹{item.price}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Inventory tab */}
      {tab === 'Inventory' && !loading && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-700 text-sm font-semibold text-white">
            Products by Stock (lowest first)
          </div>
          <div className="divide-y divide-gray-700 max-h-96 overflow-y-auto">
            {products.length === 0 && <div className="p-4 text-gray-500 text-sm">No products found</div>}
            {products.sort((a, b) => (a.stock || 0) - (b.stock || 0)).map(p => {
              const low = (p.stock || 0) <= (p.stockThreshold || 10);
              return (
                <div key={p._id} className="px-4 py-3 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white font-medium truncate">{p.title}</div>
                    {p.daysUntilStockout && (
                      <div className="text-xs text-yellow-400">~{p.daysUntilStockout} days until stockout</div>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <div className={`text-sm font-bold ${low ? 'text-red-400' : 'text-green-400'}`}>
                      {p.stock ?? '—'} units
                    </div>
                    <div className="text-xs text-gray-600">min {p.stockThreshold || 10}</div>
                  </div>
                  {low && (
                    <button
                      onClick={async () => {
                        await api.post(`/api/products/${p._id}/restock-reminder`).catch(() => {});
                        alert(`Restock reminder created for ${p.title}`);
                      }}
                      className="shrink-0 flex items-center gap-1 text-xs px-2 py-1 bg-orange-800/40 hover:bg-orange-800/60 text-orange-300 rounded-lg transition-colors"
                    >
                      <Bell className="w-3 h-3" /> Restock
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Delivery tab */}
      {tab === 'Delivery' && !loading && (
        <div className="space-y-3">
          {delayed.length === 0 && (
            <div className="text-center py-12 text-gray-600">
              <Truck className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No delayed orders</p>
            </div>
          )}
          {delayed.map(o => {
            const daysLate = Math.floor((Date.now() - new Date(o.createdAt)) / (1000 * 60 * 60 * 24)) - 1;
            return (
              <div key={o._id} className="bg-gray-800 rounded-xl border border-yellow-900/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{o.orderNumber}</div>
                    <div className="text-xs text-gray-400">{o.customerInfo?.name} · {o.customerInfo?.phone}</div>
                    <div className="text-xs text-red-400 mt-1">{daysLate} day(s) delayed</div>
                    {o.callLog?.length > 0 && (
                      <div className="text-xs text-gray-500 mt-1">
                        Last call: {new Date(o.callLog.at(-1)?.at).toLocaleDateString('en-IN')} — {o.callLog.at(-1)?.outcome}
                      </div>
                    )}
                    {o.couponIssued && (
                      <div className="text-xs text-green-400 mt-0.5">Coupon issued: {o.couponCode}</div>
                    )}
                  </div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${STATUS_PILL[o.status] || 'bg-gray-700 text-gray-400'}`}>
                    {o.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Returns tab */}
      {tab === 'Returns' && !loading && (
        <div className="space-y-3">
          {returns.length === 0 && (
            <div className="text-center py-12 text-gray-600">
              <RotateCcw className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No returns</p>
            </div>
          )}
          {returns.map(r => {
            const fraud = r.fraudScore || 0;
            const fraudColor = fraud >= 70 ? 'text-red-400' : fraud >= 30 ? 'text-yellow-400' : 'text-green-400';
            return (
              <div key={r._id} className="bg-gray-800 rounded-xl border border-gray-700 p-4">
                <div className="flex items-start gap-3">
                  {r.unboxingVideoUrl && (
                    <video src={r.unboxingVideoUrl} className="w-16 h-16 rounded-lg object-cover shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white">Order {r.orderId?.orderNumber || r.orderId}</div>
                    <div className="text-xs text-gray-400">{r.reason}</div>
                    <div className="flex items-center gap-3 mt-2">
                      <span className={`text-xs font-medium ${fraudColor}`}>Fraud: {fraud}%</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        r.status === 'approved' ? 'bg-green-900/40 text-green-400'
                        : r.status === 'rejected' ? 'bg-red-900/40 text-red-400'
                        : 'bg-gray-700 text-gray-400'
                      }`}>{r.status}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
