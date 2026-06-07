import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, Tags, ShoppingCart, LogOut, Menu, X, Store, Bell, ChevronRight, Phone, MessageCircle, Settings, RotateCcw, Image, CheckSquare, Wallet, Film, BookOpen, Bot, BarChart2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AbhiSilksLogo from '../AbhiSilksLogo';
import API from '../../api/axios';
import { ParentChatbot } from '../ParentChatbot';
import { VoiceMic } from '../VoiceMic';
import { VoiceGreeting } from '../VoiceGreeting';

const NAV = [
  { path:'/admin',             label:'Dashboard',   icon:LayoutDashboard, color:'#E8272A' },
  { path:'/admin/products',    label:'Inventory',   icon:Package,         color:'#0071BC' },
  { path:'/admin/categories',  label:'Categories',  icon:Tags,            color:'#39B54A' },
  { path:'/admin/orders',      label:'Orders',      icon:ShoppingCart,    color:'#8B2FC9' },
  { path:'/admin/returns',     label:'Returns',     icon:RotateCcw,       color:'#F47920' },
  { path:'/admin/approvals',   label:'Approvals',   icon:CheckSquare,     color:'#E8272A', badge:'pendingApprovals' },
  { path:'/admin/finance',     label:'Finance',     icon:Wallet,          color:'#2E3192' },
  { path:'/admin/agent',       label:'Agent Chats', icon:Bot,             color:'#25D366' },
  { path:'/admin/analytics',   label:'Analytics',   icon:BarChart2,       color:'#8B2FC9' },
  { path:'/admin/media',       label:'Media',       icon:Film,            color:'#EC008C' },
  { path:'/admin/ambassador',  label:'Ambassador',  icon:Film,            color:'#8B2FC9' },
  { path:'/admin/knowledge',   label:'Knowledge',   icon:BookOpen,        color:'#F47920' },
  { path:'/admin/weavers',     label:'Weavers',     icon:Package,         color:'#39B54A' },
  { path:'/admin/settings',    label:'Settings',    icon:Settings,        color:'#FFC20E' },
  { path:'/admin/slides',      label:'Hero Slides', icon:Image,           color:'#2E3192' },
];

const WHATSAPP_MSG = encodeURIComponent('Hi! I need help with AbhiSilks admin.');

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate  = useNavigate();
  const [open, setOpen]       = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [profileOpen, setProfileOpen]     = useState(false);
  const [pendingReturns,   setPendingReturns]   = useState(0);
  const [pendingApprovals, setPendingApprovals] = useState(0);

  const isActive = (p) => p === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(p);
  const currentPage = NAV.find(n => isActive(n.path));

  // Fetch recent orders as notifications
  useEffect(() => {
    API.get('/orders', { params: { limit: 5 } })
      .then(({ data }) => {
        const notifs = (data.orders || []).map(o => ({
          id: o._id,
          title: `New order from ${o.customerInfo?.name}`,
          amount: `₹${o.totalAmount?.toLocaleString('en-IN')}`,
          status: o.status,
          time: new Date(o.createdAt).toLocaleString('en-IN', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }),
          isNew: ['placed','confirmed'].includes(o.status),
        }));
        setNotifications(notifs);
      })
      .catch(() => {
        // fallback static notifications when API unavailable
        setNotifications([
          { id:1, title:'Server connected', amount:'', status:'confirmed', time:'Just now', isNew:true },
        ]);
      });
  }, [location.pathname]); // refresh on page change

  // Fetch pending returns + approvals count
  useEffect(() => {
    API.get('/admin/stats').then(({ data }) => {
      if (data.pendingReturns) setPendingReturns(data.pendingReturns);
    }).catch(() => {});
    API.get('/approvals').then(({ data }) => {
      setPendingApprovals(Array.isArray(data) ? data.length : 0);
    }).catch(() => {});
  }, [location.pathname]);

  // Real-time socket: new orders + new returns
  const { socket } = useAuth();
  useEffect(() => {
    if (!socket) return;
    const onNewOrder = (data) => {
      setNotifications(prev => [{
        id: data.orderId,
        title: `New order from ${data.customer}`,
        amount: `₹${data.amount?.toLocaleString('en-IN')}`,
        status: 'placed', time: 'Just now', isNew: true,
      }, ...prev].slice(0, 10));
    };
    const onNewReturn = () => setPendingReturns(p => p + 1);
    socket.on('order:new', onNewOrder);
    socket.on('return:new', onNewReturn);
    return () => {
      socket.off('order:new', onNewOrder);
      socket.off('return:new', onNewReturn);
    };
  }, [socket]);

  const newCount = notifications.filter(n => n.isNew).length;

  const STATUS_DOT = {
    placed:'bg-blue-400', confirmed:'bg-indigo-400',
    processing:'bg-amber-400', shipped:'bg-purple-400',
    delivered:'bg-green-400', cancelled:'bg-red-400',
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {open && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setOpen(false)} />}
      {(notifOpen || profileOpen) && <div className="fixed inset-0 z-30" onClick={() => { setNotifOpen(false); setProfileOpen(false); }} />}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 lg:z-auto
        w-64 flex flex-col text-white
        transform transition-transform duration-300 ease-out
        ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `} style={{ background:'linear-gradient(180deg,#1E2028 0%,#16181f 100%)' }}>

        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <AbhiSilksLogo size="sm" white />
          <button onClick={() => setOpen(false)} className="lg:hidden w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="h-0.5 rainbow-bar" />

        {/* Admin badge */}
        <div className="mx-4 mt-4 px-3 py-2 bg-white/5 border border-white/10 rounded-xl">
          <p className="text-xs text-gray-400 font-medium">You're in</p>
          <p className="text-sm font-bold text-rainbow">Admin Dashboard</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto admin-scroll">
          {NAV.map(({ path, label, icon: Icon, color }) => {
            const active = isActive(path);
            return (
              <Link key={path} to={path} onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all group ${
                  active ? 'bg-white/15 text-white shadow-inner' : 'text-white/50 hover:bg-white/8 hover:text-white'
                }`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all ${active ? 'shadow-lg' : 'bg-white/5 group-hover:bg-white/10'}`}
                  style={active ? { background: color+'33', boxShadow:`0 4px 12px ${color}44` } : {}}>
                  <Icon className="w-4 h-4" style={{ color: active ? color : undefined }} />
                </div>
                <span>{label}</span>
                {path === '/admin/returns' && pendingReturns > 0 && (
                  <span className="ml-auto text-[10px] font-black px-1.5 py-0.5 rounded-full bg-orange-500 text-white">
                    {pendingReturns}
                  </span>
                )}
                {path === '/admin/approvals' && pendingApprovals > 0 && (
                  <span className="ml-auto text-[10px] font-black px-1.5 py-0.5 rounded-full bg-brand-red text-white">
                    {pendingApprovals > 9 ? '9+' : pendingApprovals}
                  </span>
                )}
                {active && !(path === '/admin/returns' && pendingReturns > 0) && !(path === '/admin/approvals' && pendingApprovals > 0) && <ChevronRight className="w-3.5 h-3.5 ml-auto" style={{ color }} />}
              </Link>
            );
          })}
        </nav>

        {/* Contact shortcuts */}
        <div className="mx-4 mb-3 p-3 bg-white/5 border border-white/10 rounded-xl">
          <p className="text-xs text-gray-400 mb-2 font-semibold">Quick Contact</p>
          <div className="flex gap-2">
            <a href="tel:+919440777070"
              className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-green-900/30 text-green-400 rounded-lg text-xs font-medium hover:bg-green-900/50 transition-colors">
              <Phone className="w-3.5 h-3.5" /> Call
            </a>
            <a href={`https://wa.me/919440777070?text=${WHATSAPP_MSG}`} target="_blank" rel="noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors"
              style={{ background:'rgba(37,211,102,0.15)', color:'#25D366' }}>
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </a>
          </div>
        </div>

        {/* Bottom: user + sign out */}
        <div className="p-4 border-t border-white/10 space-y-1.5">
          <Link to="/" className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-white/40 hover:bg-white/8 hover:text-white transition-all">
            <Store className="w-4 h-4" /> View Storefront
          </Link>

          {/* Clickable user profile → opens profile panel */}
          <button onClick={() => setProfileOpen(p => !p)}
            className="flex items-center gap-3 px-3.5 py-2.5 bg-white/5 rounded-xl w-full hover:bg-white/10 transition-colors">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-black shrink-0 ring-2 ring-white/20"
              style={{ background:'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="text-sm font-bold text-white truncate">{user?.name}</p>
              <p className="text-xs text-white/40">Admin · Click to view profile</p>
            </div>
          </button>

          <button onClick={() => { logout(); navigate('/login'); }}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-brand-red hover:bg-red-900/20 w-full transition-all font-semibold">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Admin profile side panel */}
      {profileOpen && (
        <div className="fixed left-64 top-0 h-full w-72 bg-white shadow-2xl z-40 border-l border-gray-100 overflow-y-auto animate-fade-in">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display font-black text-charcoal-950">Admin Profile</h3>
              <button onClick={() => setProfileOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-black text-white mb-3"
                style={{ background:'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <h4 className="font-display font-bold text-charcoal-950 text-lg">{user?.name}</h4>
              <span className="badge mt-1" style={{ background:'linear-gradient(90deg,#E8272A,#8B2FC9)', color:'#fff' }}>Administrator</span>
            </div>
            <div className="space-y-3 text-sm">
              {[
                ['Email', 'abhisilks777@gmail.com'],
                ['Phone', '+91 94407 77070'],
                ['Store', 'AbhiSilks, Hyderabad'],
                ['Role', 'Admin'],
              ].map(([k,v]) => (
                <div key={k} className="flex flex-col bg-silk-warm rounded-xl px-4 py-3">
                  <span className="text-xs text-gray-400 font-semibold">{k}</span>
                  <span className="font-semibold text-charcoal-900 mt-0.5">{v}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              <a href="tel:+919440777070"
                className="flex items-center gap-2 justify-center w-full py-2.5 bg-green-50 text-green-700 rounded-xl text-sm font-bold border border-green-200 hover:bg-green-100 transition-colors">
                <Phone className="w-4 h-4" /> Call Store
              </a>
              <a href={`https://wa.me/919440777070?text=${WHATSAPP_MSG}`} target="_blank" rel="noreferrer"
                className="flex items-center gap-2 justify-center w-full py-2.5 rounded-xl text-sm font-bold text-white transition-colors"
                style={{ background:'#25D366' }}>
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-100 px-4 sm:px-6 py-3.5 flex items-center gap-4 shrink-0">
          <button onClick={() => setOpen(true)} className="lg:hidden p-2 rounded-xl hover:bg-gray-100">
            <Menu className="w-5 h-5 text-gray-600" />
          </button>
          <div className="flex-1">
            <h1 className="font-display text-lg font-black text-charcoal-950">{currentPage?.label || 'Admin'}</h1>
            <p className="text-xs text-gray-400">AbhiSilks™ Admin Panel</p>
          </div>

          {/* Notification bell — fully functional */}
          <div className="relative">
            <button onClick={() => setNotifOpen(p => !p)}
              className="relative p-2.5 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors">
              <Bell className="w-5 h-5" />
              {newCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black text-white"
                  style={{ background:'#E8272A' }}>
                  {newCount > 9 ? '9+' : newCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 bg-white rounded-2xl shadow-card-lg border border-gray-100 w-80 z-50 animate-fade-in overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                  <h4 className="font-bold text-charcoal-950 text-sm">Notifications</h4>
                  {newCount > 0 && (
                    <span className="badge text-white text-[10px]" style={{ background:'#E8272A' }}>{newCount} new</span>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-center text-sm text-gray-400 py-8">No notifications</p>
                  ) : notifications.map(n => (
                    <Link key={n.id} to="/admin/orders" onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-silk-warm transition-colors border-b border-gray-50 last:border-0">
                      <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${STATUS_DOT[n.status] || 'bg-gray-300'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-charcoal-900 line-clamp-1">{n.title}</p>
                        {n.amount && <p className="text-xs text-brand-green font-bold">{n.amount}</p>}
                        <p className="text-xs text-gray-400 mt-0.5">{n.time}</p>
                      </div>
                      {n.isNew && <span className="badge bg-blue-100 text-blue-700 text-[9px] shrink-0">NEW</span>}
                    </Link>
                  ))}
                </div>
                <Link to="/admin/orders" onClick={() => setNotifOpen(false)}
                  className="block text-center text-xs font-bold text-brand-blue py-3 hover:bg-blue-50 transition-colors border-t border-gray-100">
                  View All Orders →
                </Link>
              </div>
            )}
          </div>

          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-black"
            style={{ background:'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
            {user?.name?.[0]?.toUpperCase()}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto admin-scroll p-4 sm:p-6">
          {children}
        </main>
      </div>

      {/* Voice + chatbot (admin panel only) */}
      <VoiceGreeting panel="admin" />
      <VoiceMic />
      <ParentChatbot />
    </div>
  );
}
