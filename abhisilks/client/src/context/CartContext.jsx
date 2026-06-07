import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems]   = useState([]);
  const [isOpen, setIsOpenState] = useState(false);
  const openTimeoutRef = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('abhisilks_cart');
      if (saved) setItems(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem('abhisilks_cart', JSON.stringify(items));
  }, [items]);

  // Reliable setIsOpen — clears any pending timeouts
  const setIsOpen = useCallback((val) => {
    if (openTimeoutRef.current) clearTimeout(openTimeoutRef.current);
    // Use a tiny delay when opening to ensure DOM is ready (fixes mobile lag)
    if (val) {
      openTimeoutRef.current = setTimeout(() => setIsOpenState(true), 10);
    } else {
      setIsOpenState(false);
    }
  }, []);

  const addItem = useCallback((product, qty = 1) => {
    setItems(prev => {
      const existing = prev.find(i => i._id === product._id);
      if (existing) {
        return prev.map(i =>
          i._id === product._id
            ? { ...i, quantity: Math.min(i.quantity + qty, product.stock) }
            : i
        );
      }
      return [...prev, { ...product, quantity: qty }];
    });
    setIsOpen(true);
  }, [setIsOpen]);

  const removeItem  = useCallback((id)       => setItems(prev => prev.filter(i => i._id !== id)), []);
  const updateQty   = useCallback((id, qty)  => { if (qty < 1) return; setItems(prev => prev.map(i => i._id === id ? { ...i, quantity: qty } : i)); }, []);
  const clearCart   = useCallback(()         => setItems([]), []);

  const totalItems  = items.reduce((s, i) => s + i.quantity, 0);
  const totalAmount = items.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, isOpen, setIsOpen, addItem, removeItem, updateQty, clearCart, totalItems, totalAmount }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
