import React from 'react';
import { X, Heart, ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

const CATEGORY_COLORS = {
  'Kanjivaram':'#E8272A','Banarasi':'#F47920','Chanderi':'#FFC20E',
  'Paithani':'#39B54A','Patola':'#0071BC','Mysore Silk':'#2E3192',
  'Pochampally':'#8B2FC9','Tussar Silk':'#EC008C',
};

export default function WishlistDrawer() {
  const { items, isOpen, setIsOpen, removeItem } = useWishlist();
  const { addItem } = useCart();
  const { addToast } = useToast();

  if (!isOpen) return null;

  const moveToCart = (product) => {
    if (!product.stock) { addToast('This item is out of stock', 'warning'); return; }
    addItem(product, 1);
    removeItem(product._id);
    addToast(`Moved "${product.title.split(' ').slice(0,3).join(' ')}…" to cart`, 'success');
  };

  return (
    <>
      <div className="cart-overlay fixed inset-0 bg-black/60 z-[60] backdrop-blur-sm touch-none" onClick={() => setIsOpen(false)} />

      <div className="cart-drawer fixed right-0 top-0 h-full w-full sm:w-[420px] bg-white z-[70] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100"
          style={{ background: 'linear-gradient(135deg,#EC008C,#8B2FC9)' }}>
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-white fill-white" />
            <span className="font-display text-lg font-bold text-white">Wishlist</span>
            {items.length > 0 && (
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-white text-brand-pink">{items.length}</span>
            )}
          </div>
          <button onClick={() => setIsOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-5 py-16">
              <div className="w-24 h-24 rounded-full flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg,#FBEAF0,#F3E5F5)' }}>
                <Heart className="w-12 h-12 text-gray-300" />
              </div>
              <div className="text-center">
                <p className="font-display text-xl font-bold text-charcoal-900">No items saved</p>
                <p className="text-sm text-gray-400 mt-1">Heart a saree to save it here</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="btn-rainbow px-8 py-3">
                Browse Sarees
              </button>
            </div>
          ) : items.map(item => {
            const catColor = CATEGORY_COLORS[item.category] || '#8B2FC9';
            return (
              <div key={item._id} className="flex gap-3 p-3 bg-silk-warm rounded-2xl border border-gray-100">
                <div className="w-20 h-24 rounded-xl overflow-hidden shrink-0 bg-gray-100">
                  <img src={resolveUrl(item.imageUrl)} alt={item.title} className="w-full h-full object-cover"
                    onError={e => { e.target.src = 'https://placehold.co/80x96/EC008C/fff?text=Saree'; }} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-sm text-charcoal-900 leading-snug line-clamp-2">{item.title}</h4>
                  <span className="badge text-white text-[10px] mt-1" style={{ background: catColor }}>{item.category}</span>
                  <p className="font-black text-charcoal-950 mt-1.5">₹{item.price.toLocaleString('en-IN')}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => moveToCart(item)}
                      className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg text-white transition-all"
                      style={{ background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
                      <ShoppingBag className="w-3 h-3" /> Move to Cart
                    </button>
                    <button onClick={() => removeItem(item._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-400 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {items.length > 0 && (
          <div className="p-4 border-t border-gray-100">
            <button onClick={() => setIsOpen(false)}
              className="w-full py-3 rounded-xl text-sm font-bold border-2 border-gray-200 text-charcoal-700 hover:border-brand-pink hover:text-brand-pink transition-all flex items-center justify-center gap-2">
              Continue Shopping <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
