// BottomNav.jsx — Section D2: mobile-only bottom navigation
import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, ShoppingBag, Heart, Package, User } from 'lucide-react';
import { useCart } from '../context/CartContext';
import AppBadge from './AppBadge';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';

const TABS = [
  { to: '/',         icon: Home,        label: 'Home'    },
  { to: '/categories', icon: ShoppingBag, label: 'Shop'    },
  { to: '/wishlist', icon: Heart,       label: 'Wishlist' },
  { to: '/orders',   icon: Package,     label: 'Orders'  },
  { to: '/profile',  icon: User,        label: 'Account' },
];

export default function BottomNav({ ordersBadge = 0 }) {
  const location  = useLocation();
  const { user }  = useAuth();
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const fetch = async () => {
      try {
        const { data } = await API.get('/notifications/unread-count');
        if (!cancelled) setUnreadNotifications(data.count || 0);
      } catch {}
    };
    fetch();
    const id = setInterval(fetch, 60_000);
    return () => { cancelled = true; clearInterval(id); };
  }, [user]);

  // Hide on admin/owner panels and checkout
  const hide = ['/admin', '/owner', '/checkout', '/login', '/register']
    .some(p => location.pathname.startsWith(p));
  if (hide) return null;

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-100 md:hidden safe-area-pb">
      <div className="flex items-center">
        {TABS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center py-2 gap-0.5 text-xs font-medium transition-colors min-h-[44px] justify-center relative ${
                isActive ? 'text-brand-red' : 'text-gray-400'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-brand-red' : ''}`} strokeWidth={isActive ? 2.5 : 1.8} />
                  {label === 'Orders' && ordersBadge > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-brand-red rounded-full text-white text-[9px] flex items-center justify-center font-bold">
                      {ordersBadge > 9 ? '9+' : ordersBadge}
                    </span>
                  )}
                  {label === 'Account' && <AppBadge count={unreadNotifications} />}
                </div>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
