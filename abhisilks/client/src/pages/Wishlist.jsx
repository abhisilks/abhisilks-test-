// Wishlist.jsx — customer wishlist page
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Bell, BellOff, Trash2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';

export default function Wishlist() {
  const { user } = useAuth();
  const [items,   setItems]   = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    try {
      const { data } = await API.get('/api/v1/wishlist');
      setItems(Array.isArray(data) ? data : []);
    } catch { setItems([]); }
    finally { setLoading(false); }
  }

  async function remove(productId) {
    await API.delete(`/api/v1/wishlist/${productId}`).catch(() => {});
    setItems(prev => prev.filter(i => i.productId?._id !== productId && i.productId !== productId));
  }

  async function toggleNotification(productId, field, current) {
    await API.put(`/api/v1/wishlist/${productId}/notifications`, { [field]: !current }).catch(() => {});
    setItems(prev => prev.map(i =>
      (i.productId?._id || i.productId) === productId
        ? { ...i, [field]: !current }
        : i
    ));
  }

  useEffect(() => { load(); }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-4 py-20">
          <Heart className="w-16 h-16 text-gray-200" />
          <h2 className="text-xl font-bold text-gray-700">Your wishlist is waiting</h2>
          <p className="text-gray-400">Log in to save and view your favourite items.</p>
          <Link to="/login" className="btn-primary px-6 py-3">Login / Register</Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-display font-bold text-charcoal-950 mb-6 flex items-center gap-2">
          <Heart className="w-6 h-6 text-brand-red fill-brand-red" /> My Wishlist
          {items.length > 0 && <span className="text-sm font-normal text-gray-400">({items.length})</span>}
        </h1>

        {loading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card overflow-hidden">
                <div className="shimmer" style={{ aspectRatio: '3/4' }} />
                <div className="p-3 space-y-2">
                  <div className="shimmer h-3 w-3/4 rounded" />
                  <div className="shimmer h-4 w-1/2 rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Heart className="w-16 h-16 text-gray-200" />
            <p className="text-gray-400 text-lg">No saved items yet</p>
            <Link to="/" className="btn-primary px-6 py-3">Browse sarees</Link>
          </div>
        )}

        {!loading && items.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.map((item) => {
              const product    = item.productId || {};
              const productId  = product._id || item.productId;
              const inStock    = (product.stock || 0) > 0;

              return (
                <div key={productId} className="relative group">
                  {inStock ? (
                    <ProductCard product={product} />
                  ) : (
                    <div className="card overflow-hidden opacity-60">
                      {product.images?.[0] && (
                        <img src={product.images[0]} alt={product.title} className="w-full aspect-[3/4] object-cover" />
                      )}
                      <div className="p-3">
                        <div className="text-sm font-semibold text-charcoal-800 line-clamp-2">{product.title}</div>
                        <div className="text-xs text-red-500 mt-1">Out of stock</div>
                      </div>
                    </div>
                  )}

                  {/* Overlay actions */}
                  <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => remove(productId)}
                      className="w-8 h-8 bg-white rounded-full shadow flex items-center justify-center text-red-500 hover:bg-red-50"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {!inStock && (
                      <button
                        onClick={() => toggleNotification(productId, 'notifyOnRestock', item.notifyOnRestock)}
                        className={`w-8 h-8 rounded-full shadow flex items-center justify-center text-xs transition-colors ${
                          item.notifyOnRestock ? 'bg-brand-red text-white' : 'bg-white text-gray-500'
                        }`}
                        title={item.notifyOnRestock ? 'Disable restock notification' : 'Notify when back in stock'}
                      >
                        {item.notifyOnRestock ? <Bell className="w-3 h-3" /> : <BellOff className="w-3 h-3" />}
                      </button>
                    )}
                    <button
                      onClick={() => toggleNotification(productId, 'notifyOnSale', item.notifyOnSale)}
                      className={`w-8 h-8 rounded-full shadow flex items-center justify-center text-xs transition-colors ${
                        item.notifyOnSale ? 'bg-brand-red text-white' : 'bg-white text-gray-500'
                      }`}
                      title={item.notifyOnSale ? 'Disable sale notification' : 'Notify on sale'}
                    >
                      <ShoppingBag className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Similar products link for out of stock */}
                  {!inStock && (
                    <div className="mt-1 text-center">
                      <Link
                        to={`/category/${encodeURIComponent(product.category?.name || 'Silk')}`}
                        className="text-xs text-blue-500 hover:underline"
                      >
                        Shop similar →
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
