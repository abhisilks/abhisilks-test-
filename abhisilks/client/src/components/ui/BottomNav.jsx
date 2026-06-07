// Mobile bottom navigation — fixed, only visible on small screens
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Grid3X3, ShoppingBag, Heart, User } from 'lucide-react';
import { useCart }     from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';

export default function BottomNav() {
  const { totalItems, setIsOpen: openCart }           = useCart();
  const { items: wishItems, setIsOpen: openWishlist } = useWishlist();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white border-t border-gray-100 shadow-lg safe-area-pb">
      <div className="flex items-center justify-around px-1 py-2 max-w-lg mx-auto">

        <NavLink to="/" end
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all min-w-[52px] ${
              isActive ? 'text-brand-red' : 'text-gray-400'
            }`}>
          {({ isActive }) => (
            <>
              <Home className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
              <span className="text-[10px] font-semibold">Home</span>
            </>
          )}
        </NavLink>

        <NavLink to="/categories"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all min-w-[52px] ${
              isActive ? 'text-brand-red' : 'text-gray-400'
            }`}>
          {({ isActive }) => (
            <>
              <Grid3X3 className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
              <span className="text-[10px] font-semibold">Categories</span>
            </>
          )}
        </NavLink>

        {/* Cart — opens drawer instantly */}
        <button
          onClick={() => openCart(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-gray-400 transition-all min-w-[52px] relative active:scale-90">
          <ShoppingBag className="w-5 h-5" />
          {totalItems > 0 && (
            <span className="absolute top-0 right-2 w-4 h-4 rounded-full bg-brand-red text-white text-[9px] font-black flex items-center justify-center">
              {totalItems > 9 ? '9+' : totalItems}
            </span>
          )}
          <span className="text-[10px] font-semibold">Cart</span>
        </button>

        {/* Wishlist — opens drawer instantly */}
        <button
          onClick={() => openWishlist(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-gray-400 transition-all min-w-[52px] relative active:scale-90">
          <Heart className="w-5 h-5" />
          {wishItems.length > 0 && (
            <span className="absolute top-0 right-2 w-4 h-4 rounded-full bg-brand-red text-white text-[9px] font-black flex items-center justify-center">
              {wishItems.length > 9 ? '9+' : wishItems.length}
            </span>
          )}
          <span className="text-[10px] font-semibold">Wishlist</span>
        </button>

        <NavLink to="/profile"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all min-w-[52px] ${
              isActive ? 'text-brand-red' : 'text-gray-400'
            }`}>
          {({ isActive }) => (
            <>
              <User className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
              <span className="text-[10px] font-semibold">Me</span>
            </>
          )}
        </NavLink>

      </div>
    </nav>
  );
}
