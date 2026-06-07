import React, { useState, useEffect, useCallback, memo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  SlidersHorizontal, ChevronDown, X,
  TrendingUp, MessageCircle, Grid3X3, Zap, Loader2, Search, Mic,
} from 'lucide-react';
import API from '../api/axios';
import ProductCard from '../components/ProductCard';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import CartDrawer from '../components/CartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';
import BottomNav from '../components/ui/BottomNav';
import HeroSlider from '../components/common/HeroSlider';
import { useAuth } from '../context/AuthContext';

const SORT_OPTIONS = [
  { value: 'createdAt',  label: 'Newest First' },
  { value: 'price_asc',  label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
  { value: 'rating',     label: 'Top Rated' },
];

const PASTEL_CYCLE = [
  '#FFE5EC','#E3F2FD','#FFF8E1','#E8F5E9',
  '#F3E5F5','#FFF3E0','#E8EAF6','#FCE4EC',
];
const EMOJI_CYCLE = ['🧵','🪡','✨','👘','🌺','💎','🌸','🏺'];

const ProductGrid = memo(({ products }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
    {products.map(p => <ProductCard key={p._id} product={p} />)}
  </div>
));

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

const API_BASE = import.meta.env.VITE_API_URL || '';
const toFull = (u) => (!u || u.startsWith('http')) ? u : `${API_BASE}${u}`;

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [total, setTotal]         = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [sortBy, setSortBy]       = useState('createdAt');
  const [scrolled, setScrolled]   = useState(false);
  const [categories, setCategories] = useState([]);
  const [catsLoading, setCatsLoading] = useState(true);

  useEffect(() => {
    API.get('/categories')
      .then(({ data }) => setCategories((data || []).filter(c => !c.parentId)))
      .catch(() => setCategories([]))
      .finally(() => setCatsLoading(false));
  }, []);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 300);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort: sortBy, limit: 50 };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      const { data } = await API.get('/products', { params });
      setProducts(data.products || []);
      setTotal(data.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [sortBy, searchQuery]);

  useEffect(() => {
    const t = setTimeout(fetchProducts, searchQuery ? 350 : 0);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  const handleCategorySelect = useCallback((cat) => {
    navigate(`/category/${encodeURIComponent(cat)}`);
  }, [navigate]);

  const activeCat = categories.find(c => c.name === selectedCat);

  return (
    <div className="min-h-screen bg-white">
      <Navbar
        onSearchChange={setSearchQuery}
        onCategorySelect={handleCategorySelect}
        searchQuery={searchQuery}
      />
      <CartDrawer />
      <WishlistDrawer />

      {/* HERO — shared component, single source of truth */}
      <HeroSlider onCategorySelect={handleCategorySelect} />

      {/* STORIES ROW */}
      <StoriesRow navigate={navigate} />

      {/* FLASH SALE BANNER */}
      <FlashSaleBanner />

      {/* FOR YOU */}
      {user && <ForYouSection user={user} navigate={navigate} />}

      {/* CATEGORIES — fetched from API, no hardcoding */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="text-center mb-5 sm:mb-6">
          <h2 className="section-title text-2xl sm:text-3xl md:text-4xl">Our Collections</h2>
          <div className="divider-rainbow w-20 mx-auto my-3" />
          <p className="section-sub text-sm sm:text-base">
            {categories.length > 0
              ? `${categories.length} heritage weaving traditions, each with a story to tell`
              : 'Explore our curated collections'}
          </p>
        </div>
        {catsLoading ? (
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <div className="shimmer w-10 h-10 rounded-xl" />
                <div className="shimmer h-2 w-12 rounded-full" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <Grid3X3 className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No categories yet. Admin can add them in the panel.</p>
          </div>
        ) : (
          <div className={`grid gap-2 sm:gap-3 ${
            categories.length <= 4 ? 'grid-cols-4'
            : categories.length <= 6 ? 'grid-cols-3 sm:grid-cols-6'
            : 'grid-cols-4 sm:grid-cols-8'
          }`}>
            {categories.map((cat, idx) => {
              const bg = cat.color ? cat.color + '22' : PASTEL_CYCLE[idx % PASTEL_CYCLE.length];
              const emoji = cat.emoji || EMOJI_CYCLE[idx % EMOJI_CYCLE.length];
              return (
                <button
                  key={cat._id || cat.name}
                  onClick={() => handleCategorySelect(cat.name)}
                  className="flex flex-col items-center gap-1.5 sm:gap-2 p-2 sm:p-3 rounded-xl sm:rounded-2xl border border-gray-100 bg-white hover:border-transparent hover:shadow-card transition-all hover:-translate-y-1 active:scale-95"
                >
                  <div
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-lg sm:text-xl shadow-sm overflow-hidden relative"
                    style={{ background: bg }}
                  >
                    {(cat.imageUrl || cat.autoImageUrl) ? (
                      <img src={toFull(cat.imageUrl || cat.autoImageUrl)} alt={cat.name}
                        className="w-full h-full object-cover"
                        onError={e => { e.target.style.display='none'; }}
                      />
                    ) : null}
                    <span style={{ display: (cat.imageUrl || cat.autoImageUrl) ? 'none' : 'block' }}>{emoji}</span>
                  </div>
                  <span className="text-[9px] sm:text-[11px] font-bold text-charcoal-900 text-center leading-tight">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* PRODUCTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="flex items-center justify-between mb-5 gap-3 flex-wrap sticky top-[61px] sm:top-[69px] z-30 bg-white/95 py-3 backdrop-blur -mx-4 px-4 sm:-mx-6 sm:px-6 border-b border-gray-100">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-charcoal-950 flex items-center gap-2">
<><TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-brand-red" /> All Collections</>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {loading ? 'Searching…' : `${total} sarees`}
              {searchQuery && ` for "${searchQuery}"`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="flex items-center gap-1 text-xs text-brand-red border border-red-200 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 transition-colors"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            )}
            <div className="relative">
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                className="pl-2.5 pr-7 py-2 border border-gray-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-blue appearance-none cursor-pointer font-medium"
              >
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {loading ? <SkeletonGrid /> : products.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4"
              style={{ background: 'linear-gradient(135deg,#FFE9EC,#E3F2FD)' }}>
              <SlidersHorizontal className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="font-display text-lg font-bold text-gray-500">No sarees found</h3>
            <p className="text-gray-400 text-sm mt-2">
              {searchQuery ? `No results for "${searchQuery}". Try a different term.` : 'Try a different category'}
            </p>
            <button
              onClick={() => setSearchQuery('')}
              className="btn-rainbow mt-5 px-8 py-3"
            >
              View All Sarees
            </button>
          </div>
        ) : <ProductGrid products={products} />}
      </section>

      {/* FEATURES */}
      <section className="bg-charcoal-950 py-10 sm:py-12 mt-4">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-5 text-center">
          {[
            { icon: '🧵', title: 'Pure Silk',     sub: 'GI certified handlooms' },
            { icon: '🚚', title: 'Free Delivery', sub: 'Orders above ₹15,000' },
            { icon: '↩️', title: 'Easy Returns',  sub: 'Video-verified returns' },
            { icon: '🔒', title: 'Safe Payments', sub: 'UPI, Cards & COD' },
          ].map(f => (
            <div key={f.title}>
              <div className="text-3xl mb-2">{f.icon}</div>
              <h4 className="font-display font-bold text-white text-sm sm:text-base">{f.title}</h4>
              <p className="text-gray-500 text-xs sm:text-sm mt-1">{f.sub}</p>
            </div>
          ))}
        </div>
      </section>

      <Footer />
      <div className="h-16 md:hidden" />
      <BottomNav />

      {user && scrolled && (
        <a
          href="https://wa.me/919440777070?text=Hi! I need help with my AbhiSilks order."
          target="_blank" rel="noreferrer"
          className="fixed bottom-20 md:bottom-5 right-4 z-50 flex items-center gap-2 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl text-white text-sm font-bold shadow-card-lg transition-all animate-scale-in hover:scale-105 active:scale-95"
          style={{ background: 'linear-gradient(135deg,#25D366,#128C7E)' }}
        >
          <MessageCircle className="w-5 h-5 shrink-0" />
          <span className="hidden sm:block">WhatsApp Us</span>
        </a>
      )}
    </div>
  );
}

/* ─── Stories Row ───────────────────────────────────────────── */
function StoriesRow({ navigate }) {
  const [products, setProducts] = useState([]);
  const [preview,  setPreview]  = useState(null);

  useEffect(() => {
    API.get('/products?sort=createdAt&limit=10')
      .then(r => setProducts(r.data.products || []))
      .catch(() => {});
  }, []);

  if (products.length === 0) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
        {products.map(p => (
          <button
            key={p._id}
            onClick={() => setPreview(p)}
            className="flex flex-col items-center gap-1.5 shrink-0 group"
          >
            <div className="w-16 h-16 rounded-full border-2 border-brand-red p-0.5 overflow-hidden">
              <img
                src={p.images?.[0] || ''}
                alt={p.title}
                className="w-full h-full rounded-full object-cover group-hover:scale-110 transition-transform"
              />
            </div>
            <span className="text-[10px] text-gray-600 w-16 text-center truncate">{p.category?.name || 'Silk'}</span>
          </button>
        ))}
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setPreview(null)}>
          <div className="bg-white rounded-2xl overflow-hidden max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="relative">
              <img src={preview.images?.[0]} alt={preview.title} className="w-full aspect-[3/4] object-cover" />
              <button
                onClick={() => setPreview(null)}
                className="absolute top-2 right-2 w-8 h-8 bg-black/50 rounded-full flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="text-lg font-bold text-charcoal-900">{preview.title}</div>
              <div className="text-xl font-black text-brand-red">₹{preview.price?.toLocaleString('en-IN')}</div>
              <button
                onClick={() => { setPreview(null); navigate(`/product/${preview._id}`); }}
                className="w-full py-3 bg-brand-red text-white rounded-xl font-semibold hover:bg-red-700 transition-colors"
              >
                View & Buy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Flash Sale Banner ─────────────────────────────────────── */
function FlashSaleBanner() {
  const FLASH_ENABLED = import.meta.env.VITE_ENABLE_FLASH_SALES === 'true';
  const [sale,     setSale]     = useState(null);
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (!FLASH_ENABLED) return;
    API.get('/api/automaton/flash-sales?active=true')
      .then(r => { const sales = r.data; if (sales?.[0]) setSale(sales[0]); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!sale) return;
    const t = setInterval(() => {
      const rem = new Date(sale.endsAt) - Date.now();
      if (rem <= 0) { setSale(null); return; }
      const h = Math.floor(rem / 3600000);
      const m = Math.floor((rem % 3600000) / 60000);
      const s = Math.floor((rem % 60000) / 1000);
      setTimeLeft(`${h}h ${m}m ${s}s`);
    }, 1000);
    return () => clearInterval(t);
  }, [sale]);

  if (!sale) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4">
      <div
        className="relative rounded-2xl overflow-hidden p-5 flex items-center gap-4"
        style={{ background: 'linear-gradient(135deg,#E8272A,#F47920)' }}
      >
        <Zap className="w-8 h-8 text-white shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-white font-black text-lg">{sale.name || 'Flash Sale!'}</div>
          <div className="text-red-100 text-sm">{sale.discount}% off selected products</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-white text-xs font-medium opacity-80">Ends in</div>
          <div className="text-white text-xl font-black font-mono">{timeLeft}</div>
        </div>
        <Link
          to="/category/silk"
          className="shrink-0 px-4 py-2 bg-white text-brand-red rounded-xl text-sm font-bold hover:bg-red-50 transition-colors"
        >
          Shop sale
        </Link>
      </div>
    </div>
  );
}

/* ─── For You Section ───────────────────────────────────────── */
function ForYouSection({ user, navigate }) {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    API.get('/api/v1/recommendations?limit=8')
      .then(r => setProducts(r.data.products || r.data || []))
      .catch(() =>
        API.get('/products?sort=rating&limit=8')
          .then(r => setProducts(r.data.products || []))
          .catch(() => {})
      );
  }, [user]);

  if (products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display text-lg font-bold text-charcoal-950">✨ For You</h2>
        <span className="text-xs text-gray-400">Based on your style</span>
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
        {products.map(p => (
          <button
            key={p._id}
            onClick={() => navigate(`/product/${p._id}`)}
            className="shrink-0 w-36 rounded-2xl overflow-hidden border border-gray-100 hover:border-brand-red transition-colors group"
          >
            <img
              src={p.images?.[0]}
              alt={p.title}
              className="w-full h-44 object-cover group-hover:scale-105 transition-transform"
            />
            <div className="p-2">
              <div className="text-xs font-semibold text-charcoal-900 truncate">{p.title}</div>
              <div className="text-xs font-bold text-brand-red">₹{(p.price || 0).toLocaleString('en-IN')}</div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
