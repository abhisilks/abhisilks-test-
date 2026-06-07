// Navbar — only "About" shown, no categories in nav
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag, Search, X, LogOut,
  LayoutDashboard, Heart, UserCircle,
  Package, Info, Menu
} from 'lucide-react';
import { useCart }     from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth }     from '../context/AuthContext';
import AbhiSilksLogo   from './AbhiSilksLogo';

export default function Navbar({ onSearchChange, searchQuery }) {
  const { totalItems, setIsOpen: openCart }           = useCart();
  const { items: wishItems, setIsOpen: openWishlist } = useWishlist();
  const { user, logout, isAdmin }                     = useAuth();
  const navigate = useNavigate();

  const [scrolled, setScrolled]       = useState(false);
  const [mobileOpen, setMobileOpen]   = useState(false);
  const [userMenu, setUserMenu]       = useState(false);
  const [searchOpen, setSearchOpen]   = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery || '');
  const searchRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => { setLocalSearch(searchQuery || ''); }, [searchQuery]);

  // Close user menu on outside click
  useEffect(() => {
    const h = (e) => { if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenu(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const handleSearchInput = (e) => {
    setLocalSearch(e.target.value);
    onSearchChange?.(e.target.value);
  };

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSearchChange?.(localSearch.trim());
      navigate('/');
      setSearchOpen(false);
    }
  };

  const handleLogout = () => { logout(); setUserMenu(false); setMobileOpen(false); navigate('/'); };

  return (
    <>
      {/* Rainbow announcement bar */}
      <div className="rainbow-bar text-white text-[11px] font-semibold py-1.5 text-center tracking-wide">
        ✦ Free Shipping above ₹15,000 &nbsp;·&nbsp;
        <a href="tel:+919440777070" className="underline underline-offset-2 hover:text-white/80">
          +91 94407 77070
        </a>
        &nbsp;·&nbsp; 100% Authentic GI-Tagged Handlooms ✦
      </div>

      <nav className={`sticky top-0 z-50 transition-all duration-300 border-b border-gray-100 ${
        scrolled ? 'bg-white/95 backdrop-blur-md shadow-sm' : 'bg-white'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <Link to="/" className="shrink-0">
              <AbhiSilksLogo className="h-10 w-auto" />
            </Link>

            {/* Desktop nav — only About */}
            <div className="hidden md:flex items-center gap-6">
              <Link to="/about"
                className="flex items-center gap-1.5 text-sm font-semibold text-charcoal-700 hover:text-brand-red transition-colors">
                <Info className="w-4 h-4" /> About
              </Link>
            </div>

            {/* Right icons */}
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Search */}
              <div className="relative">
                {searchOpen ? (
                  <div className="flex items-center gap-1 bg-gray-50 rounded-xl px-3 py-1.5 border border-gray-200">
                    <Search className="w-4 h-4 text-gray-400 shrink-0" />
                    <input
                      ref={searchRef}
                      value={localSearch}
                      onChange={handleSearchInput}
                      onKeyDown={handleSearchSubmit}
                      placeholder="Search sarees…"
                      className="bg-transparent text-sm outline-none w-36 sm:w-48 text-charcoal-900 placeholder-gray-400"
                    />
                    <button onClick={() => { setSearchOpen(false); setLocalSearch(''); onSearchChange?.(''); }}>
                      <X className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setSearchOpen(true)}
                    className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-600 transition-colors">
                    <Search className="w-4.5 h-4.5" />
                  </button>
                )}
              </div>

              {/* Wishlist */}
              <button onClick={() => openWishlist(true)}
                className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-600 transition-colors">
                <Heart className="w-4.5 h-4.5" />
                {wishItems.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-brand-red text-white text-[9px] font-black flex items-center justify-center">
                    {wishItems.length > 9 ? '9+' : wishItems.length}
                  </span>
                )}
              </button>

              {/* User */}
              {user ? (
                <div className="relative" ref={userMenuRef}>
                  <button onClick={() => setUserMenu(p => !p)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-gray-100 transition-colors">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-black"
                      style={{ background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
                      {user.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <span className="hidden sm:block text-sm font-semibold text-charcoal-800 max-w-[80px] truncate">
                      {user.name?.split(' ')[0]}
                    </span>
                  </button>
                  {userMenu && (
                    <div className="absolute right-0 top-full mt-1 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 w-52 z-50 animate-scale-in">
                      <div className="px-4 py-2 border-b border-gray-50 mb-1">
                        <p className="text-xs font-black text-charcoal-900 truncate">{user.name}</p>
                        <p className="text-xs text-gray-400 truncate">{user.email}</p>
                      </div>
                      {isAdmin && (
                        <Link to="/admin" onClick={() => setUserMenu(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-charcoal-700 hover:bg-silk-cream transition-colors">
                          <LayoutDashboard className="w-4 h-4 text-brand-violet" /> Admin Panel
                        </Link>
                      )}
                      <Link to="/profile" onClick={() => setUserMenu(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-charcoal-700 hover:bg-silk-cream transition-colors">
                        <UserCircle className="w-4 h-4 text-brand-blue" /> My Profile
                      </Link>
                      <Link to="/profile?tab=orders" onClick={() => setUserMenu(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-charcoal-700 hover:bg-silk-cream transition-colors">
                        <Package className="w-4 h-4 text-brand-green" /> My Orders
                      </Link>
                      <button onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-red-500 hover:bg-red-50 transition-colors">
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link to="/login"
                  className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-white transition-all active:scale-95"
                  style={{ background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
                  Sign In
                </Link>
              )}

              {/* Cart */}
              <button onClick={() => openCart(true)}
                className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-white font-bold text-sm transition-all active:scale-95 shadow-btn"
                style={{ background: 'linear-gradient(135deg,#E8272A,#F47920)' }}>
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:block">Cart</span>
                {totalItems > 0 && (
                  <span className="w-5 h-5 rounded-full bg-white text-brand-red text-[10px] font-black flex items-center justify-center">
                    {totalItems > 9 ? '9+' : totalItems}
                  </span>
                )}
              </button>

              {/* Mobile menu */}
              <button onClick={() => setMobileOpen(p => !p)}
                className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-600 transition-colors">
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-2">
            <Link to="/about" onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-charcoal-700 hover:bg-silk-cream">
              <Info className="w-4 h-4" /> About
            </Link>
            {!user && (
              <Link to="/login" onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-white font-bold text-sm w-full"
                style={{ background: 'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
                Sign In
              </Link>
            )}
            {user && (
              <>
                <Link to="/profile" onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-charcoal-700 hover:bg-silk-cream">
                  <UserCircle className="w-4 h-4" /> My Profile
                </Link>
                <Link to="/profile?tab=orders" onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-charcoal-700 hover:bg-silk-cream">
                  <Package className="w-4 h-4" /> My Orders
                </Link>
                <button onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-50">
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </>
            )}
          </div>
        )}
      </nav>
    </>
  );
}
