import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-silk-cream">
      <Loader2 className="w-8 h-8 animate-spin text-brand-red" />
    </div>
  );
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
}

export function AdminRoute({ children }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-silk-cream">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background:'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
          <Loader2 className="w-6 h-6 animate-spin text-white" />
        </div>
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (!isAdmin) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-silk-cream gap-4 px-4">
      <div className="text-6xl">🚫</div>
      <h2 className="font-display text-2xl font-black text-charcoal-950">Access Denied</h2>
      <p className="text-gray-400 text-center">You need admin privileges to access this page.</p>
      <a href="/" className="btn-rainbow px-8 py-3">Go to Storefront</a>
    </div>
  );
  return children;
}

// Phase 3: Owner-only route — adminRole must be 'owner'
export function OwnerRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <Loader2 className="w-8 h-8 animate-spin text-brand-red" />
    </div>
  );
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (user.adminRole !== 'owner') return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-950 text-white gap-4 px-4">
      <div className="text-5xl">🔒</div>
      <h2 className="text-xl font-bold">Owner Access Only</h2>
      <a href="/" className="text-sm text-gray-400 underline">Go home</a>
    </div>
  );
  return children;
}
