import React from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingBag, Trash2, Plus, Minus, ArrowRight, Sparkles } from 'lucide-react';
import { useCart } from '../context/CartContext';
import AbhiSilksLogo from './AbhiSilksLogo';
import resolveUrl from '../utils/imageUrl';

export default function CartDrawer() {
  const { items, isOpen, setIsOpen, removeItem, updateQty, totalAmount, clearCart } = useCart();
  if (!isOpen) return null;

  const shipping = totalAmount >= 15000 ? 0 : 299;

  return (
    <>
      {/* Backdrop */}
      <div className="cart-overlay fixed inset-0 bg-black/60 z-[60] backdrop-blur-sm touch-none" onClick={() => setIsOpen(false)} style={{ WebkitOverflowScrolling: "touch" }} />

      {/* Drawer */}
      <div className="cart-drawer fixed right-0 top-0 h-full w-full sm:w-[420px] bg-white z-[70] flex flex-col shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100" style={{ background: 'linear-gradient(135deg,#1E2028,#33353F)' }}>
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-brand-yellow" />
            <span className="font-display text-lg font-bold text-white">Your Cart</span>
            {items.length > 0 && (
              <span className="text-xs font-black px-2 py-0.5 rounded-full text-charcoal-950" style={{ background: '#FFC20E' }}>
                {items.reduce((s,i) => s + i.quantity, 0)}
              </span>
            )}
          </div>
          <button onClick={() => setIsOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-5 py-16">
              <div className="w-24 h-24 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#FFE9EC,#E3F2FD)' }}>
                <ShoppingBag className="w-12 h-12 text-gray-300" />
              </div>
              <div className="text-center">
                <p className="font-display text-xl font-bold text-charcoal-900">Your cart is empty</p>
                <p className="text-sm text-gray-400 mt-1">Explore our exquisite saree collections</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="btn-rainbow px-8 py-3">
                Shop Now
              </button>
            </div>
          ) : items.map(item => (
            <div key={item._id} className="flex gap-3 p-3 bg-silk-warm rounded-2xl border border-gray-100 hover:border-gray-200 transition-colors">
              <div className="w-20 h-24 rounded-xl overflow-hidden shrink-0 bg-gray-100">
                <img src={resolveUrl(item.imageUrl)} alt={item.title} className="w-full h-full object-cover"
                  onError={e => { e.target.src = 'https://placehold.co/80x96/E8272A/fff?text=Saree'; }} />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-sm text-charcoal-900 leading-snug line-clamp-2">{item.title}</h4>
                <span className="badge text-white text-[10px] mt-1" style={{ background: '#8B2FC9' }}>{item.category}</span>
                <p className="font-black text-charcoal-950 mt-1.5">₹{item.price.toLocaleString('en-IN')}</p>
                <div className="flex items-center gap-2 mt-2">
                  <button onClick={() => item.quantity <= 1 ? removeItem(item._id) : updateQty(item._id, item.quantity - 1)}
                    className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:border-brand-red hover:bg-red-50 hover:text-brand-red transition-colors bg-white">
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-sm font-bold w-6 text-center">{item.quantity}</span>
                  <button onClick={() => updateQty(item._id, Math.min(item.quantity + 1, item.stock))}
                    className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:border-brand-green hover:bg-green-50 hover:text-brand-green transition-colors bg-white">
                    <Plus className="w-3 h-3" />
                  </button>
                  <button onClick={() => removeItem(item._id)} className="ml-auto text-gray-300 hover:text-brand-red transition-colors p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-4 border-t border-gray-100 space-y-3 bg-white">
            {/* Free shipping indicator */}
            {totalAmount < 15000 && (
              <div className="bg-amber-50 rounded-xl p-3">
                <div className="flex justify-between text-xs text-amber-700 mb-1.5">
                  <span>Add ₹{(15000 - totalAmount).toLocaleString('en-IN')} more for FREE shipping</span>
                  <span className="font-bold">{Math.round((totalAmount / 15000) * 100)}%</span>
                </div>
                <div className="h-1.5 bg-amber-200 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${Math.min((totalAmount / 15000) * 100, 100)}%`, background: 'linear-gradient(90deg,#F47920,#FFC20E)' }} />
                </div>
              </div>
            )}
            {totalAmount >= 15000 && (
              <div className="flex items-center gap-2 bg-green-50 rounded-xl px-3 py-2.5 text-sm text-green-700 font-medium">
                <Sparkles className="w-4 h-4" /> 🎉 You get FREE shipping!
              </div>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span className="font-semibold text-charcoal-800">₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Shipping</span>
                <span className={shipping === 0 ? 'font-bold text-green-600' : 'font-semibold text-charcoal-800'}>
                  {shipping === 0 ? 'FREE' : `₹${shipping}`}
                </span>
              </div>
              <div className="flex justify-between font-black text-base pt-2 border-t border-gray-100">
                <span className="font-display text-charcoal-950">Total</span>
                <span className="text-charcoal-950">₹{(totalAmount + shipping).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <Link to="/checkout" onClick={() => setIsOpen(false)}
              className="btn-rainbow w-full flex items-center justify-center gap-2 py-3.5 text-base">
              Checkout &nbsp;·&nbsp; ₹{(totalAmount + shipping).toLocaleString('en-IN')}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button onClick={clearCart} className="w-full text-xs text-gray-400 hover:text-brand-red py-1 transition-colors">
              Clear all items
            </button>
          </div>
        )}
      </div>
    </>
  );
}
