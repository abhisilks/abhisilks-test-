// client/src/pages/ProductPage.jsx
// FIXES:
//  1. Missing X import (was crashing zoom modal)
//  2. Zoom modal now supports pinch-to-zoom on mobile
//  3. Delivery estimate widget added (pincode input)
//  4. Image loading skeleton to reduce perceived load time
import resolveUrl from '../utils/imageUrl';
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Star, ShoppingBag, Heart, Share2, Truck, Shield, RotateCcw,
  ChevronLeft, ChevronRight, ZoomIn, Package, CheckCircle,
  Phone, MessageCircle, ArrowLeft, Loader2, X, MapPin
} from 'lucide-react';
import API from '../api/axios';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import CartDrawer from '../components/CartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';
import BottomNav from '../components/ui/BottomNav';

const CATEGORY_COLORS = {
  'Kanjivaram':'#E8272A','Banarasi':'#F47920','Chanderi':'#FFC20E',
  'Paithani':'#39B54A','Patola':'#0071BC','Mysore Silk':'#2E3192',
  'Pochampally':'#8B2FC9','Tussar Silk':'#EC008C',
};

// ── Delivery Estimate Widget ─────────────────────────────────────────────────
function DeliveryWidget({ productId }) {
  const [pincode, setPincode]   = useState('');
  const [result, setResult]     = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const check = async () => {
    if (pincode.length !== 6 || isNaN(pincode)) {
      setError('Enter a valid 6-digit pincode'); return;
    }
    setLoading(true); setError(''); setResult(null);
    try {
      const { data } = await API.get(`/delivery/estimate`, {
        params: { pincode, inStock: 'true' }
      });
      setResult(data);
    } catch {
      setError('Could not estimate. Try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100">
      <div className="flex items-center gap-2 mb-3">
        <Truck className="w-4 h-4 text-brand-green" />
        <p className="text-sm font-bold text-charcoal-800">Check Delivery Date</p>
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            value={pincode}
            onChange={e => { setPincode(e.target.value.replace(/\D/g,'').slice(0,6)); setError(''); setResult(null); }}
            onKeyDown={e => e.key === 'Enter' && check()}
            placeholder="Enter pincode"
            className="w-full pl-8 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red transition-all"
            maxLength={6}
          />
        </div>
        <button onClick={check} disabled={loading}
          className="px-4 py-2.5 rounded-xl text-sm font-bold text-white transition-all active:scale-95 disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Check'}
        </button>
      </div>
      {error  && <p className="text-xs text-red-500 mt-2">{error}</p>}
      {result && (
        <div className="mt-3 p-3 bg-green-50 rounded-xl border border-green-100">
          <p className="text-sm font-bold text-green-700">{result.label}</p>
          <p className="text-xs text-green-600 mt-0.5">
            Courier: {result.courierUsed} · {result.transitDays} business days in transit
          </p>
        </div>
      )}
    </div>
  );
}

// ── Zoom Modal with pinch support ────────────────────────────────────────────
function ZoomModal({ src, alt, onClose }) {
  const [scale, setScale]   = useState(1);
  const [pos, setPos]       = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const lastTouch = useRef(null);
  const lastDist  = useRef(null);
  const startPos  = useRef(null);

  // Keyboard close
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const getTouchDist = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      lastDist.current = getTouchDist(e.touches);
    } else if (e.touches.length === 1) {
      startPos.current = { x: e.touches[0].clientX - pos.x, y: e.touches[0].clientY - pos.y };
    }
  };

  const handleTouchMove = (e) => {
    e.preventDefault();
    if (e.touches.length === 2 && lastDist.current) {
      const dist = getTouchDist(e.touches);
      const newScale = Math.min(5, Math.max(1, scale * (dist / lastDist.current)));
      setScale(newScale);
      lastDist.current = dist;
    } else if (e.touches.length === 1 && scale > 1 && startPos.current) {
      setPos({ x: e.touches[0].clientX - startPos.current.x, y: e.touches[0].clientY - startPos.current.y });
    }
  };

  const handleTouchEnd = () => { lastDist.current = null; startPos.current = null; };

  const handleMouseDown = (e) => { if (scale > 1) { setDragging(true); startPos.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }; } };
  const handleMouseMove = (e) => { if (dragging && startPos.current) { setPos({ x: e.clientX - startPos.current.x, y: e.clientY - startPos.current.y }); } };
  const handleMouseUp   = () => { setDragging(false); };

  const handleWheel = (e) => {
    e.preventDefault();
    const newScale = Math.min(5, Math.max(1, scale - e.deltaY * 0.005));
    setScale(newScale);
    if (newScale === 1) setPos({ x: 0, y: 0 });
  };

  const resetZoom = () => { setScale(1); setPos({ x: 0, y: 0 }); };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/95 flex items-center justify-center"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Close */}
      <button onClick={onClose}
        className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white transition-colors">
        <X className="w-5 h-5" />
      </button>

      {/* Zoom controls */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 z-10">
        <button onClick={() => { setScale(s => Math.max(1, s - 0.5)); if (scale <= 1.5) setPos({ x:0, y:0 }); }}
          className="w-9 h-9 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white text-xl font-bold transition-colors">−</button>
        <button onClick={resetZoom}
          className="px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-full text-white text-xs font-semibold transition-colors">
          {Math.round(scale * 100)}%
        </button>
        <button onClick={() => setScale(s => Math.min(5, s + 0.5))}
          className="w-9 h-9 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white text-xl font-bold transition-colors">+</button>
      </div>

      <div
        className="w-full h-full flex items-center justify-center overflow-hidden"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ cursor: scale > 1 ? (dragging ? 'grabbing' : 'grab') : 'default' }}
      >
        <img
          src={src} alt={alt}
          draggable={false}
          className="max-w-full max-h-full object-contain select-none transition-transform duration-100"
          style={{ transform: `scale(${scale}) translate(${pos.x / scale}px, ${pos.y / scale}px)` }}
        />
      </div>

      <p className="absolute top-4 left-1/2 -translate-x-1/2 text-white/60 text-xs hidden sm:block">
        Pinch or scroll to zoom · Drag to pan · Press Esc to close
      </p>
    </div>
  );
}

// ── Main ProductPage ─────────────────────────────────────────────────────────
export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { toggle, isWishlisted, setIsOpen: openWishlist } = useWishlist();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [qty, setQty]         = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [zoomed, setZoomed]   = useState(false);
  const [adding, setAdding]   = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    setImgLoaded(false);
    API.get(`/products/${id}`)
      .then(({ data }) => {
        setProduct(data);
        setActiveImg(0);
        return API.get('/products', { params: { category: data.category, limit: 4 } });
      })
      .then(({ data }) => setRelated(data.products.filter(p => p._id !== id)))
      .catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [id]);

  const requireAuth = () => {
    if (!user) {
      addToast('Please sign in to continue', 'warning');
      navigate('/login', { state: { from: `/product/${id}` } });
      return false;
    }
    return true;
  };

  const handleAddToCart = () => {
    if (!requireAuth() || !product.stock) return;
    setAdding(true);
    addItem(product, qty);
    addToast(`${product.title.split(' ').slice(0,3).join(' ')}… added to cart!`, 'success');
    setTimeout(() => setAdding(false), 700);
  };

  const handleBuyNow = () => {
    if (!requireAuth() || !product.stock) return;
    addItem(product, qty);
    navigate('/checkout');
  };

  const handleWishlist = () => {
    if (!requireAuth()) return;
    toggle(product);
    const was = isWishlisted(product._id);
    addToast(was ? 'Removed from wishlist' : 'Added to wishlist ❤️', 'success');
    if (!was) setTimeout(() => openWishlist(true), 300);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: product.title, url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      addToast('Link copied to clipboard!', 'success');
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-brand-red" />
      </div>
    </div>
  );
  if (!product) return null;

  const images   = [product.imageUrl, ...(product.images || [])].filter(Boolean).map(resolveUrl);
  const discount = product.originalPrice > product.price
    ? Math.round((1 - product.price / product.originalPrice) * 100) : 0;
  const catColor  = CATEGORY_COLORS[product.category] || '#8B2FC9';
  const wishlisted = isWishlisted(product._id);

  return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <CartDrawer />
      <WishlistDrawer />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-400 mb-6">
          <Link to="/" className="hover:text-brand-blue transition-colors">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <button onClick={() => navigate(`/?cat=${product.category}`)}
            className="hover:text-brand-blue transition-colors">{product.category}</button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-charcoal-800 line-clamp-1">{product.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">

          {/* IMAGE GALLERY */}
          <div className="space-y-3">
            <div className="relative bg-white rounded-3xl overflow-hidden shadow-card aspect-square cursor-zoom-in group"
              onClick={() => setZoomed(true)}>
              {/* Skeleton while image loads */}
              {!imgLoaded && <div className="absolute inset-0 shimmer" />}
              <img src={images[activeImg]} alt={product.title}
                onLoad={() => setImgLoaded(true)}
                className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-105 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                onError={e => { e.target.src = `https://placehold.co/600x600/${catColor.replace('#','')}/fff?text=${encodeURIComponent(product.category)}`; setImgLoaded(true); }} />

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {product.isFeatured && (
                  <span className="badge text-white text-xs shadow-sm" style={{ background:'linear-gradient(90deg,#E8272A,#8B2FC9)' }}>⭐ Featured</span>
                )}
                {discount > 0 && <span className="badge bg-green-500 text-white text-xs shadow-sm">{discount}% OFF</span>}
                {product.stock > 0 && product.stock < 5 && (
                  <span className="badge bg-amber-500 text-white text-xs">Only {product.stock} left!</span>
                )}
              </div>

              <div className="absolute bottom-4 right-4 w-10 h-10 bg-white/90 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-card">
                <ZoomIn className="w-5 h-5 text-charcoal-700" />
              </div>

              {images.length > 1 && (
                <>
                  <button onClick={e => { e.stopPropagation(); setActiveImg(p => (p - 1 + images.length) % images.length); }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 rounded-full flex items-center justify-center shadow-card hover:shadow-card-lg transition-all">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button onClick={e => { e.stopPropagation(); setActiveImg(p => (p + 1) % images.length); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 rounded-full flex items-center justify-center shadow-card hover:shadow-card-lg transition-all">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                {images.map((img, i) => (
                  <button key={i} onClick={() => setActiveImg(i)}
                    className={`shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${activeImg === i ? 'border-brand-red shadow-lg' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                    <img src={img} alt={`view ${i+1}`} className="w-full h-full object-cover"
                      onError={e => { e.target.src = 'https://placehold.co/64x64/E8272A/fff?text=S'; }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* PRODUCT INFO */}
          <div className="space-y-5">
            <div>
              <span className="badge text-white text-sm mb-2 inline-block" style={{ background: catColor }}>
                {product.category}
              </span>
              <h1 className="font-display text-2xl md:text-3xl font-bold text-charcoal-950 leading-tight mt-1">
                {product.title}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                {[1,2,3,4,5].map(i => (
                  <Star key={i} className={`w-4 h-4 ${i <= Math.round(product.rating) ? 'fill-brand-yellow text-brand-yellow' : 'text-gray-200 fill-gray-200'}`} />
                ))}
              </div>
              <span className="text-sm font-semibold text-charcoal-800">{product.rating}</span>
              <span className="text-sm text-gray-400">({product.reviewCount} reviews)</span>
            </div>

            <div className="flex items-baseline gap-3 py-3 border-y border-gray-100">
              <span className="text-3xl font-black text-charcoal-950">₹{product.price.toLocaleString('en-IN')}</span>
              {product.originalPrice > 0 && (
                <>
                  <span className="text-lg text-gray-400 line-through">₹{product.originalPrice.toLocaleString('en-IN')}</span>
                  <span className="badge bg-green-100 text-green-700 text-sm font-bold">Save {discount}%</span>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[['Fabric', product.fabric],['Origin', product.origin],['Colour', product.color],
                ['Stock', product.stock > 0 ? `${product.stock} units` : 'Out of Stock']
              ].filter(([,v]) => v).map(([k,v]) => (
                <div key={k} className="bg-white rounded-xl p-3 border border-gray-100">
                  <p className="text-xs text-gray-400 font-medium">{k}</p>
                  <p className="text-sm font-bold text-charcoal-900 mt-0.5">{v}</p>
                </div>
              ))}
            </div>

            {product.description && (
              <div className="bg-white rounded-xl p-4 border border-gray-100">
                <p className="text-sm font-bold text-charcoal-800 mb-2">About this saree</p>
                <p className="text-sm text-gray-600 leading-relaxed">{product.description}</p>
              </div>
            )}

            {/* DELIVERY ESTIMATE — new */}
            <DeliveryWidget productId={id} />

            {product.stock > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-charcoal-700">Quantity:</span>
                <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl p-1">
                  <button onClick={() => setQty(p => Math.max(1, p-1))}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-charcoal-700 font-bold transition-colors">−</button>
                  <span className="w-10 text-center font-bold text-charcoal-950">{qty}</span>
                  <button onClick={() => setQty(p => Math.min(product.stock, p+1))}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-charcoal-700 font-bold transition-colors">+</button>
                </div>
                <span className="text-xs text-gray-400">(Max: {product.stock})</span>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <button onClick={handleAddToCart} disabled={!product.stock || adding}
                className={`w-full py-4 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-all shadow-btn active:scale-95 ${product.stock ? 'text-white' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
                style={product.stock ? { background:'linear-gradient(135deg,#E8272A,#8B2FC9)' } : {}}>
                {adding ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShoppingBag className="w-5 h-5" />}
                {adding ? 'Adding…' : product.stock ? 'Add to Cart' : 'Out of Stock'}
              </button>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={handleBuyNow} disabled={!product.stock}
                  className="py-3.5 rounded-xl font-bold text-base border-2 border-charcoal-950 text-charcoal-950 hover:bg-charcoal-950 hover:text-white transition-all active:scale-95">
                  Buy Now
                </button>
                <button onClick={handleWishlist}
                  className={`py-3.5 rounded-xl font-bold text-base border-2 flex items-center justify-center gap-2 transition-all active:scale-95 ${wishlisted ? 'border-brand-pink bg-pink-50 text-brand-pink' : 'border-gray-200 text-gray-600 hover:border-brand-pink hover:text-brand-pink'}`}>
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-brand-pink' : ''}`} />
                  {wishlisted ? 'Wishlisted' : 'Wishlist'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { icon: Truck,   text: 'Free Delivery', sub: 'Above ₹15k' },
                { icon: RotateCcw, text: '7-Day Return',  sub: 'Easy returns' },
                { icon: Shield,  text: '100% Authentic',sub: 'GI Certified' },
              ].map(b => (
                <div key={b.text} className="bg-white rounded-xl p-3 text-center border border-gray-100">
                  <b.icon className="w-5 h-5 mx-auto mb-1 text-brand-green" />
                  <p className="text-xs font-bold text-charcoal-800">{b.text}</p>
                  <p className="text-[10px] text-gray-400">{b.sub}</p>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-100">
              <p className="text-sm font-bold text-charcoal-800 mb-3">Contact us to order</p>
              <div className="flex flex-wrap gap-2">
                <a href="tel:+919440777070"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-50 text-green-700 text-sm font-semibold border border-green-200 hover:bg-green-100 transition-colors">
                  <Phone className="w-4 h-4" /> Call Now
                </a>
                <a href={`https://wa.me/919440777070?text=Hi, I'm interested in this saree: ${window.location.href}`}
                  target="_blank" rel="noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#25D366]/10 text-[#128C7E] text-sm font-semibold border border-[#25D366]/30 hover:bg-[#25D366]/20 transition-colors">
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </a>
                <button onClick={handleShare}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-50 text-gray-600 text-sm font-semibold border border-gray-200 hover:bg-gray-100 transition-colors">
                  <Share2 className="w-4 h-4" /> Share
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <div>
            <h2 className="section-title mb-2">More {product.category} Sarees</h2>
            <div className="divider-rainbow w-16 mb-6" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {related.map(p => (
                <div key={p._id} onClick={() => navigate(`/product/${p._id}`)}
                  className="card card-hover cursor-pointer overflow-hidden">
                  <div className="aspect-[3/4] overflow-hidden">
                    <img src={resolveUrl(p.imageUrl)} alt={p.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      onError={e => { e.target.src = `https://placehold.co/300x400/${catColor.replace('#','')}/fff?text=Saree`; }} />
                  </div>
                  <div className="p-3">
                    <p className="font-semibold text-sm text-charcoal-900 line-clamp-2">{p.title}</p>
                    <p className="font-black text-charcoal-950 mt-1">₹{p.price.toLocaleString('en-IN')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Zoom Modal — FIXED: X now imported, pinch zoom works */}
      {zoomed && (
        <ZoomModal
          src={images[activeImg]}
          alt={product.title}
          onClose={() => setZoomed(false)}
        />
      )}

      <Footer />
      <div className="h-16 md:hidden" />
      <BottomNav />
    </div>
  );
}
