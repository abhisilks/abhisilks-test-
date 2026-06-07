import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const [items, setItems]         = useState([]);
  const [isOpen, setIsOpenState]  = useState(false);
  const openTimeoutRef = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('abhisilks_wishlist');
      if (saved) setItems(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem('abhisilks_wishlist', JSON.stringify(items));
  }, [items]);

  const setIsOpen = useCallback((val) => {
    if (openTimeoutRef.current) clearTimeout(openTimeoutRef.current);
    if (val) {
      openTimeoutRef.current = setTimeout(() => setIsOpenState(true), 10);
    } else {
      setIsOpenState(false);
    }
  }, []);

  const addItem    = useCallback((product) => {
    setItems(prev => prev.find(i => i._id === product._id) ? prev : [...prev, product]);
    setIsOpen(true);
  }, [setIsOpen]);

  const removeItem = useCallback((id) => setItems(prev => prev.filter(i => i._id !== id)), []);
  const isWishlisted = useCallback((id) => items.some(i => i._id === id), [items]);

  return (
    <WishlistContext.Provider value={{ items, isOpen, setIsOpen, addItem, removeItem, isWishlisted }}>
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
};
