import resolveUrl from '../utils/imageUrl';
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User, Mail, Phone, MapPin, Package, ArrowRight,
  Edit3, Save, X, Loader2, CheckCircle, Lock,
  ShoppingBag, Clock, Truck, RefreshCw, RotateCcw,
  Camera, Eye, AlertTriangle, Video
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import API from '../api/axios';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import BottomNav from '../components/ui/BottomNav';

const ORDER_STATUS_CFG = {
  placed:     { bg:'#EFF6FF', text:'#1D4ED8', dot:'#3B82F6', label:'Placed' },
  confirmed:  { bg:'#EEF2FF', text:'#3730A3', dot:'#6366F1', label:'Confirmed' },
  processing: { bg:'#FFFBEB', text:'#92400E', dot:'#F59E0B', label:'Processing' },
  shipped:    { bg:'#F5F3FF', text:'#5B21B6', dot:'#8B2FC9', label:'Shipped' },
  delivered:  { bg:'#ECFDF5', text:'#065F46', dot:'#39B54A', label:'Delivered' },
  cancelled:  { bg:'#FEF2F2', text:'#991B1B', dot:'#E8272A', label:'Cancelled' },
};

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [tab, setTab]       = useState('profile'); // profile | orders
  const [editMode, setEditMode]   = useState(false);
  const [orders, setOrders]       = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPass, setChangingPass]   = useState(false);

  const [profile, setProfile] = useState({
    name:    user?.name    || '',
    phone:   user?.phone   || '',
    address: user?.address || '',
    city:    user?.city    || '',
    state:   user?.state   || '',
    pincode: user?.pincode || '',
  });

  const [passForm, setPassForm] = useState({ currentPassword:'', newPassword:'', confirm:'' });

  // Redirect if not logged in
  useEffect(() => {
    if (!user) { navigate('/login', { state:{ from:'/profile' } }); }
  }, [user]);

  useEffect(() => {
    if (tab === 'orders') fetchOrders();
  }, [tab]);

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const { data } = await API.get('/orders/my-orders');
      setOrders(data);
    } catch { addToast('Failed to load orders', 'error'); }
    finally { setLoadingOrders(false); }
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      const { data } = await API.put('/users/profile', profile);
      updateUser(data.user);
      addToast('Profile updated!', 'success');
      setEditMode(false);
    } catch (err) {
      addToast(err?.response?.data?.message || 'Failed to update', 'error');
    } finally { setSavingProfile(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passForm.newPassword !== passForm.confirm) { addToast("Passwords don't match", 'error'); return; }
    if (passForm.newPassword.length < 6) { addToast('Min 6 characters', 'error'); return; }
    setChangingPass(true);
    try {
      await API.put('/users/password', { currentPassword: passForm.currentPassword, newPassword: passForm.newPassword });
      addToast('Password changed!', 'success');
      setPassForm({ currentPassword:'', newPassword:'', confirm:'' });
    } catch (err) {
      addToast(err?.response?.data?.message || 'Failed to change password', 'error');
    } finally { setChangingPass(false); }
  };

  if (!user) return null;

  const initials = user.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2);

  return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />

      {/* Profile hero */}
      <div className="rainbow-bar py-0.5" />
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {/* Avatar */}
          <div className="relative shrink-0">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-16 h-16 rounded-full object-cover ring-2 ring-white shadow-card" />
            ) : (
              <div className="w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-black ring-2 ring-white shadow-card"
                style={{ background:'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
                {initials}
              </div>
            )}
            {user.isVerified && (
              <CheckCircle className="absolute -bottom-1 -right-1 w-5 h-5 text-brand-green bg-white rounded-full" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="font-display text-2xl font-black text-charcoal-950">{user.name}</h1>
            <p className="text-sm text-gray-400">{user.email}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {user.isVerified && (
                <span className="badge bg-green-100 text-green-700 text-xs">✓ Verified</span>
              )}
              {user.googleId && (
                <span className="badge bg-blue-100 text-blue-700 text-xs flex items-center gap-1">
                  <svg width="12" height="12" viewBox="0 0 18 18"><path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/><path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"/><path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/><path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/></svg>
                  Google Connected
                </span>
              )}
              <span className="badge bg-amber-100 text-amber-700 text-xs capitalize">{user.role}</span>
            </div>
          </div>

          <button onClick={() => { logout(); navigate('/'); }}
            className="text-sm font-semibold text-brand-red hover:bg-red-50 px-4 py-2 rounded-xl transition-colors">
            Sign Out
          </button>
        </div>

        {/* Tabs */}
        <div className="max-w-5xl mx-auto px-4 flex gap-1">
          {[
            { id:'profile', icon:User, label:'Profile' },
            { id:'orders',  icon:Package, label:'My Orders' },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors ${
                tab===t.id ? 'border-brand-blue text-brand-blue' : 'border-transparent text-gray-400 hover:text-charcoal-700'
              }`}>
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">

        {/* ── PROFILE TAB ──────────────────────────────────────────────── */}
        {tab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Personal Info */}
            <div className="lg:col-span-2 bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100"
                style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
                <h2 className="font-display font-black text-charcoal-950">Personal Information</h2>
                {!editMode ? (
                  <button onClick={() => setEditMode(true)}
                    className="flex items-center gap-2 text-sm font-bold text-brand-blue hover:bg-blue-50 px-3 py-1.5 rounded-xl transition-colors">
                    <Edit3 className="w-4 h-4" /> Edit
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button onClick={() => setEditMode(false)}
                      className="p-2 rounded-xl hover:bg-gray-100 text-gray-400"><X className="w-4 h-4" /></button>
                    <button onClick={handleSaveProfile} disabled={savingProfile}
                      className="flex items-center gap-2 text-sm font-bold text-white px-3 py-1.5 rounded-xl transition-colors"
                      style={{ background:'linear-gradient(135deg,#39B54A,#0071BC)' }}>
                      {savingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      Save
                    </button>
                  </div>
                )}
              </div>

              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key:'name',    label:'Full Name',      icon:User,    type:'text' },
                  { key:'phone',   label:'Phone Number',   icon:Phone,   type:'tel' },
                  { key:'address', label:'Street Address', icon:MapPin,  type:'text', full:true },
                  { key:'city',    label:'City',           icon:MapPin,  type:'text' },
                  { key:'state',   label:'State',          icon:MapPin,  type:'text' },
                  { key:'pincode', label:'PIN Code',       icon:MapPin,  type:'text' },
                ].map(({ key, label, icon:Icon, type, full }) => (
                  <div key={key} className={full ? 'sm:col-span-2' : ''}>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </label>
                    {editMode ? (
                      <input type={type} value={profile[key]}
                        onChange={e => setProfile(p => ({...p, [key]:e.target.value}))}
                        className="input-field" />
                    ) : (
                      <p className="text-sm font-semibold text-charcoal-800 bg-silk-warm rounded-xl px-4 py-2.5">
                        {profile[key] || <span className="text-gray-300 italic">Not set</span>}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Change Password */}
            <div className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden self-start">
              <div className="px-5 py-4 border-b border-gray-100"
                style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
                <h3 className="font-display font-black text-charcoal-950 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-brand-violet" /> Change Password
                </h3>
              </div>
              <form onSubmit={handleChangePassword} className="p-5 space-y-3">
                {user.password !== '' && (
                  <div>
                    <label className="text-xs font-bold text-gray-400 mb-1 block">Current Password</label>
                    <input type="password" value={passForm.currentPassword}
                      onChange={e => setPassForm(p=>({...p, currentPassword:e.target.value}))}
                      className="input-field text-sm" placeholder="••••••••" />
                  </div>
                )}
                <div>
                  <label className="text-xs font-bold text-gray-400 mb-1 block">New Password</label>
                  <input type="password" value={passForm.newPassword}
                    onChange={e => setPassForm(p=>({...p, newPassword:e.target.value}))}
                    className="input-field text-sm" placeholder="Min 6 characters" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 mb-1 block">Confirm New Password</label>
                  <input type="password" value={passForm.confirm}
                    onChange={e => setPassForm(p=>({...p, confirm:e.target.value}))}
                    className="input-field text-sm" placeholder="Repeat new password" />
                </div>
                <button type="submit" disabled={changingPass}
                  className="w-full py-2.5 rounded-xl text-white text-sm font-bold flex items-center justify-center gap-2 transition-all"
                  style={{ background:'linear-gradient(135deg,#0071BC,#2E3192)' }}>
                  {changingPass ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                  {changingPass ? 'Updating…' : 'Update Password'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ── ORDERS TAB ──────────────────────────────────────────────── */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-black text-charcoal-950">My Orders</h2>

            {loadingOrders ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-brand-violet" />
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl shadow-card">
                <ShoppingBag className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-400 font-semibold">No orders yet</p>
                <Link to="/" className="btn-rainbow px-8 py-2.5 mt-4 inline-flex">Start Shopping</Link>
              </div>
            ) : orders.map(order => {
              const cfg = ORDER_STATUS_CFG[order.status] || ORDER_STATUS_CFG.placed;
              return (
                <div key={order._id} className="bg-white rounded-2xl shadow-card border border-gray-50 overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-gray-100"
                    style={{ background:'linear-gradient(135deg,#FDFAF6,#FAF3EA)' }}>
                    <div>
                      <p className="font-mono font-bold text-charcoal-950">{order.orderNumber}</p>
                      <p className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleDateString('en-IN',{ dateStyle:'long' })}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
                        style={{ background:cfg.bg, color:cfg.text, borderColor: cfg.dot+'40' }}>
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background:cfg.dot }} />
                        {cfg.label}
                      </span>
                      <span className="font-black text-charcoal-950">₹{order.totalAmount?.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <div className="p-4">
                    {/* Items preview */}
                    <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
                      {order.items?.slice(0,4).map((item,i) => (
                        <div key={i} className="flex items-center gap-2 bg-silk-warm rounded-xl px-3 py-2 shrink-0 border border-gray-100">
                          {item.imageUrl && (
                            <img src={resolveUrl(item.imageUrl)} alt="" className="w-8 h-10 object-cover rounded-lg shrink-0"
                              onError={e=>{e.target.style.display='none'}} />
                          )}
                          <div>
                            <p className="text-xs font-semibold text-charcoal-800 max-w-[100px] truncate">{item.title}</p>
                            <p className="text-[10px] text-gray-400">×{item.quantity}</p>
                          </div>
                        </div>
                      ))}
                      {order.items?.length > 4 && (
                        <div className="flex items-center px-3 py-2 bg-gray-50 rounded-xl shrink-0 text-xs text-gray-400 font-semibold">
                          +{order.items.length - 4} more
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2">
                      {order.status === 'delivered' && !order.isUnboxed && (
                        <Link to={`/unboxing/${order._id}`}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 transition-colors">
                          <Video className="w-3.5 h-3.5" /> Record Unboxing
                        </Link>
                      )}
                      {order.status === 'delivered' && order.isUnboxed && (
                        <Link to={`/return/${order._id}`}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors">
                          <RotateCcw className="w-3.5 h-3.5" /> Request Return
                        </Link>
                      )}
                      <Link to={`/tracking/${order._id}`}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition-colors">
                        <Package className="w-3.5 h-3.5" /> Track Order
                      </Link>
                      <Link to="/"
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-blue-50 text-brand-blue border border-blue-100 hover:bg-blue-100 transition-colors">
                        <ShoppingBag className="w-3.5 h-3.5" /> Buy Again
                      </Link>
                    </div>
                    {/* Unboxing status hint */}
                    {order.status === 'delivered' && !order.isUnboxed && (
                      <p className="text-[11px] text-amber-600 mt-2 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Record unboxing video to unlock return option
                      </p>
                    )}
                    {order.status === 'delivered' && order.isUnboxed && (
                      <p className="text-[11px] text-green-600 mt-2 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Unboxing verified — return option available
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Footer />
      <div className="h-16 md:hidden" />
      <BottomNav />
    </div>
  );
}
