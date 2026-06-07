import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, Heart, Star, Tag } from 'lucide-react';
import { useCart }     from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth }     from '../context/AuthContext';
import { useToast }    from '../context/ToastContext';
import resolveUrl      from '../utils/imageUrl';

const CATEGORY_COLORS = {
  'Kanjivaram':'#E8272A','Banarasi':'#F47920','Chanderi':'#FFC20E',
  'Paithani':'#39B54A','Patola':'#0071BC','Mysore Silk':'#2E3192',
  'Pochampally':'#8B2FC9','Tussar Silk':'#EC008C',
};

export default function ProductCard({ product }) {
  const navigate    = useNavigate();
  const { addItem } = useCart();
  const { toggle, isWishlisted, setIsOpen: openWishlist } = useWishlist();
  const { user }    = useAuth();
  const { addToast } = useToast();
  const [adding, setAdding] = useState(false);

  const discount   = product.originalPrice > product.price
    ? Math.round((1 - product.price / product.originalPrice) * 100) : 0;
  const catColor   = CATEGORY_COLORS[product.category] || '#8B2FC9';
  const wishlisted = isWishlisted(product._id);

  // Resolve image URL — handles /uploads/... paths from server
  const imgSrc = resolveUrl(product.imageUrl);
  const placeholder = `https://placehold.co/300x400/${catColor.replace('#','')}/fff?text=${encodeURIComponent(product.category)}`;

  const requireAuth = (e) => {
    if (e) e.stopPropagation();
    if (!user) { addToast('Please sign in to continue', 'warning'); navigate('/login'); return false; }
    return true;
  };

  const handleAdd = (e) => {
    e.stopPropagation();
    if (!requireAuth(e)) return;
    if (!product.stock) return;
    setAdding(true);
    addItem(product, 1);
    addToast(`Added "${product.title.split(' ').slice(0,3).join(' ')}…" to cart`, 'success');
    setTimeout(() => setAdding(false), 700);
  };

  const handleWishlist = (e) => {
    e.stopPropagation();
    if (!requireAuth(e)) return;
    toggle(product);
    if (!wishlisted) { addToast('Added to wishlist ❤️', 'success'); setTimeout(() => openWishlist(true), 400); }
    else             { addToast('Removed from wishlist', 'info'); }
  };

  return (
    <div className="card card-hover group flex flex-col overflow-hidden cursor-pointer"
      onClick={() => navigate(`/product/${product._id}`)}>

      {/* Image */}
      <div className="product-img-wrap relative bg-silk-warm" style={{ aspectRatio: '3/4' }}>
        <img
          src={imgSrc || placeholder}
          alt={product.title}
          loading="lazy"
          className="w-full h-full object-cover"
          onError={e => { e.target.onerror = null; e.target.src = placeholder; }}
        />

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {product.isFeatured && (
            <span className="badge text-white text-[10px] shadow-sm" style={{ background:'linear-gradient(90deg,#E8272A,#8B2FC9)' }}>⭐ Featured</span>
          )}
          {discount > 0 && (
            <span className="badge bg-green-500 text-white text-[10px] shadow-sm">{discount}% OFF</span>
          )}
          {product.stock > 0 && product.stock < 5 && (
            <span className="badge bg-amber-500 text-white text-[10px]">Only {product.stock} left!</span>
          )}
          {product.stock === 0 && (
            <span className="badge bg-gray-700 text-white text-[10px]">Sold Out</span>
          )}
        </div>

        {/* Wishlist */}
        <button onClick={handleWishlist}
          className="absolute top-2.5 right-2.5 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-all hover:scale-110">
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-pink-500 text-pink-500' : 'text-gray-400'}`} />
        </button>

        {/* Quick add overlay */}
        <div className="absolute inset-x-0 bottom-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out">
          <button onClick={handleAdd} disabled={!product.stock || adding}
            className={`w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-btn transition-all
              ${!product.stock ? 'bg-gray-400 cursor-not-allowed text-white' : 'text-white active:scale-95'}`}
            style={product.stock ? { background:'linear-gradient(135deg,#E8272A,#8B2FC9)' } : {}}>
            <ShoppingBag className={`w-4 h-4 ${adding ? 'animate-bounce' : ''}`} />
            {adding ? 'Added!' : product.stock === 0 ? 'Out of Stock' : 'Quick Add'}
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="p-3.5 flex flex-col gap-1.5 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="badge text-white text-[10px]" style={{ background: catColor }}>{product.category}</span>
          {product.subCategory && (
            <span className="text-[10px] text-brand-violet font-semibold truncate">{product.subCategory}</span>
          )}
        </div>

        <h3 className="font-display text-sm font-bold text-charcoal-900 leading-snug line-clamp-2">{product.title}</h3>

        <div className="flex items-center gap-1">
          <div className="flex">
            {[1,2,3,4,5].map(i => (
              <Star key={i} className={`w-3 h-3 ${i <= Math.round(product.rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-200 fill-gray-200'}`} />
            ))}
          </div>
          <span className="text-[11px] text-gray-400">({product.reviewCount})</span>
        </div>

        <div className="flex items-baseline gap-2 mt-auto pt-1">
          <span className="text-base font-black text-charcoal-950">₹{product.price.toLocaleString('en-IN')}</span>
          {product.originalPrice > 0 && (
            <span className="text-xs text-gray-400 line-through">₹{product.originalPrice.toLocaleString('en-IN')}</span>
          )}
        </div>

        {product.fabric && (
          <div className="flex items-center gap-1 text-[11px] text-gray-400">
            <Tag className="w-3 h-3" /> {product.fabric}
          </div>
        )}

        <button onClick={handleAdd} disabled={!product.stock || adding}
          className={`mt-1.5 w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all border
            ${!product.stock ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-100' : 'bg-silk-warm text-charcoal-900 border-gray-200 hover:text-white active:scale-95'}`}
          onMouseEnter={e => { if (product.stock) { e.currentTarget.style.background='linear-gradient(135deg,#E8272A,#8B2FC9)'; e.currentTarget.style.borderColor='transparent'; }}}
          onMouseLeave={e => { if (product.stock) { e.currentTarget.style.background=''; e.currentTarget.style.borderColor=''; }}}
        >
          <ShoppingBag className="w-4 h-4" />
          {adding ? 'Added!' : product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}
