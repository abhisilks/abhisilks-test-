// CategoryPage — opens when clicking a category, shows products with sub-category filter tabs
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, SlidersHorizontal, X } from 'lucide-react';
import API from '../api/axios';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import CartDrawer from '../components/CartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';
import BottomNav from '../components/ui/BottomNav';
import ProductCard from '../components/ProductCard';

const API_BASE = import.meta.env.VITE_API_URL || '';
const toFull = (u) => (!u || u.startsWith('http')) ? u : `${API_BASE}${u}`;

const SORT_OPTIONS = [
  { value: 'createdAt',  label: 'Newest First' },
  { value: 'price_asc',  label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
  { value: 'rating',     label: 'Top Rated' },
];

const SkeletonGrid = () => (
  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
    {[...Array(8)].map((_, i) => (
      <div key={i} className="card overflow-hidden">
        <div className="shimmer" style={{ aspectRatio: '3/4' }} />
        <div className="p-3 space-y-2">
          <div className="shimmer h-3 w-1/3 rounded-full" />
          <div className="shimmer h-4 w-4/5 rounded" />
          <div className="shimmer h-5 w-2/5 rounded" />
        </div>
      </div>
    ))}
  </div>
);

export default function CategoryPage() {
  const { slug } = useParams();
  const navigate  = useNavigate();
  const catName   = decodeURIComponent(slug || '');

  const [category, setCategory]     = useState(null);
  const [subCats, setSubCats]       = useState([]);
  const [products, setProducts]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [activeSub, setActiveSub]   = useState('all');
  const [sort, setSort]             = useState('createdAt');
  const [showSort, setShowSort]     = useState(false);
  const [total, setTotal]           = useState(0);

  // Load category + its sub-categories
  useEffect(() => {
    API.get('/categories').then(({ data }) => {
      const found = data.find(c => c.name === catName || c.slug === catName);
      setCategory(found || null);
      if (found) {
        const subs = data.filter(c => {
          const pid = c.parentId?._id || c.parentId;
          return pid && pid.toString() === found._id.toString();
        });
        setSubCats(subs);
      }
    }).catch(() => {});
  }, [catName]);

  // Load products for this category (+ sub-category filter)
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { category: catName, sort, limit: 100 };
      if (activeSub !== 'all') params.subCategory = activeSub;
      const { data } = await API.get('/products', { params });
      setProducts(data.products || []);
      setTotal(data.total || 0);
    } catch { setProducts([]); }
    finally { setLoading(false); }
  }, [catName, activeSub, sort]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const catImage = category ? toFull(category.imageUrl || category.autoImageUrl || '') : '';

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <CartDrawer />
      <WishlistDrawer />

      {/* Category hero banner */}
      <div className="relative overflow-hidden"
        style={{ minHeight: 200, background: category?.color ? category.color + '33' : 'linear-gradient(135deg,#1E2028,#33353F)' }}>
        {catImage && (
          <img src={catImage} alt={catName}
            className="absolute inset-0 w-full h-full object-cover opacity-30"
            onError={e => e.target.style.display='none'} />
        )}
        <div className="absolute inset-0"
          style={{ background: 'linear-gradient(105deg,rgba(30,32,40,0.85) 0%,rgba(30,32,40,0.4) 70%)' }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <button onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-white/70 hover:text-white text-sm font-semibold mb-4 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="flex items-center gap-4">
            {category?.emoji && (
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-lg"
                style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)' }}>
                {category.emoji}
              </div>
            )}
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-black text-white leading-tight">{catName}</h1>
              {category?.description && <p className="text-white/60 text-sm mt-1">{category.description}</p>}
              <p className="text-white/50 text-xs mt-1">{total} product{total !== 1 ? 's' : ''}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24">

        {/* Sub-category filter tabs */}
        {subCats.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
              <button onClick={() => setActiveSub('all')}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all shrink-0 ${
                  activeSub === 'all'
                    ? 'text-white shadow-lg'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                style={activeSub === 'all' ? { background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' } : {}}>
                All {catName}
              </button>
              {subCats.map(sub => (
                <button key={sub._id} onClick={() => setActiveSub(sub.name)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all shrink-0 ${
                    activeSub === sub.name
                      ? 'text-white shadow-lg'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                  style={activeSub === sub.name ? { background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' } : {}}>
                  {sub.emoji && <span>{sub.emoji}</span>}
                  {sub.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sort bar */}
        <div className="flex items-center justify-between mb-5">
          <p className="text-sm text-gray-500">
            {loading ? 'Loading…' : `${products.length} product${products.length !== 1 ? 's' : ''}`}
            {activeSub !== 'all' && <span className="text-brand-red font-semibold"> · {activeSub}</span>}
          </p>
          <div className="relative">
            <button onClick={() => setShowSort(p => !p)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 text-sm font-semibold text-charcoal-700 hover:bg-gray-50 transition-colors">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {SORT_OPTIONS.find(s => s.value === sort)?.label}
            </button>
            {showSort && (
              <div className="absolute right-0 top-full mt-1 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 w-48 z-20">
                {SORT_OPTIONS.map(opt => (
                  <button key={opt.value} onClick={() => { setSort(opt.value); setShowSort(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm font-semibold transition-colors ${
                      sort === opt.value ? 'text-brand-red bg-red-50' : 'text-charcoal-700 hover:bg-silk-cream'
                    }`}>{opt.label}</button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Product grid */}
        {loading ? (
          <SkeletonGrid />
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">{category?.emoji || '🧵'}</div>
            <p className="font-display text-xl font-bold text-gray-400">No products yet</p>
            <p className="text-sm text-gray-300 mt-1">
              {activeSub !== 'all'
                ? `No products in "${activeSub}" yet. Try "All ${catName}"`
                : 'Products will appear here once added'}
            </p>
            {activeSub !== 'all' && (
              <button onClick={() => setActiveSub('all')} className="btn-rainbow mt-4 px-6 py-2.5">
                Show All {catName}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {products.map(p => <ProductCard key={p._id} product={p} />)}
          </div>
        )}
      </div>

      <Footer />
      <BottomNav />
    </div>
  );
}
