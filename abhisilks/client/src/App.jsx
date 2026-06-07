import React, { Suspense, lazy, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

import { AuthProvider }     from './context/AuthContext';
import { CartProvider }     from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { ToastProvider }    from './context/ToastContext';
import { ThemeProvider }    from './context/ThemeContext';
import { AdminRoute, OwnerRoute } from './components/ProtectedRoute';
import AdminLayout          from './components/admin/AdminLayout';
import OwnerLayout          from './components/owner/OwnerLayout';
import TermsModal           from './components/TermsModal';
import NotificationToast    from './components/NotificationToast';
import IntroAnimation       from './components/common/IntroAnimation';
import BottomNav            from './components/BottomNav';
import OfflineBanner        from './components/OfflineBanner';
import { useAuth }          from './context/AuthContext';
import { useDeepLink }      from './hooks/useDeepLink';
import { usePushNotifications } from './hooks/usePushNotifications';

const Home              = lazy(() => import('./pages/Home'));
const AuthPage          = lazy(() => import('./pages/AuthPage'));
const Checkout          = lazy(() => import('./pages/Checkout'));
const ProductPage       = lazy(() => import('./pages/ProductPage'));
const ProfilePage       = lazy(() => import('./pages/ProfilePage'));
const ReturnRequestPage = lazy(() => import('./pages/ReturnRequestPage'));
const UnboxingPage      = lazy(() => import('./pages/UnboxingPage'));
const About             = lazy(() => import('./pages/About'));
const TrackingPage      = lazy(() => import('./pages/TrackingPage'));
const CategoriesPage    = lazy(() => import('./pages/CategoriesPage'));
const CategoryPage      = lazy(() => import('./pages/CategoryPage'));

const AdminDashboard  = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminProducts   = lazy(() => import('./pages/admin/AdminProducts'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'));
const AdminOrders     = lazy(() => import('./pages/admin/AdminOrders'));
const AdminSettings   = lazy(() => import('./pages/admin/AdminSettings'));
const AdminReturns    = lazy(() => import('./pages/admin/AdminReturns'));
const AdminSlides     = lazy(() => import('./pages/admin/AdminSlides'));
const AdminWeavers    = lazy(() => import('./pages/admin/AdminWeavers'));
const AdminMedia      = lazy(() => import('./pages/admin/AdminMedia'));
const AdminApprovals  = lazy(() => import('./pages/admin/AdminApprovals'));
const AdminFinance    = lazy(() => import('./pages/admin/AdminFinance'));
const AdminAmbassador = lazy(() => import('./pages/admin/AdminAmbassador'));
const AdminKnowledge  = lazy(() => import('./pages/admin/AdminKnowledge'));
const AdminAgent      = lazy(() => import('./pages/admin/AdminAgent'));
const AdminAnalytics  = lazy(() => import('./pages/admin/AdminAnalytics'));
const TryOnPage       = lazy(() => import('./pages/TryOnPage'));
const Onboarding      = lazy(() => import('./pages/Onboarding'));
const Wishlist        = lazy(() => import('./pages/Wishlist'));
const AddressBook       = lazy(() => import('./pages/account/AddressBook'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const ForgotPassword    = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword     = lazy(() => import('./pages/ResetPassword'));
const OrderSuccess      = lazy(() => import('./pages/OrderSuccess'));
const OrderDetail       = lazy(() => import('./pages/OrderDetail'));
const TrackOrder        = lazy(() => import('./pages/TrackOrder'));
const SearchResults     = lazy(() => import('./pages/SearchResults'));
const AccountOrders     = lazy(() => import('./pages/account/Orders'));
const NotFound          = lazy(() => import('./pages/NotFound'));
const ServerError       = lazy(() => import('./pages/ServerError'));
const PrivacyPolicy     = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService    = lazy(() => import('./pages/TermsOfService'));
const AboutUs           = lazy(() => import('./pages/AboutUs'));

// Owner panel pages
const OwnerDashboard    = lazy(() => import('./pages/owner/OwnerDashboard'));
const OwnerBrain        = lazy(() => import('./pages/owner/OwnerBrain'));
const OwnerApprovals    = lazy(() => import('./pages/owner/OwnerApprovals'));
const OwnerConversations= lazy(() => import('./pages/owner/OwnerConversations'));
const OwnerCreative     = lazy(() => import('./pages/owner/OwnerCreative'));
const OwnerOperations   = lazy(() => import('./pages/owner/OwnerOperations'));
const OwnerFinance      = lazy(() => import('./pages/owner/OwnerFinance'));
const OwnerSecurity     = lazy(() => import('./pages/owner/OwnerSecurity'));
const OwnerAnalytics    = lazy(() => import('./pages/owner/OwnerAnalytics'));
const OwnerGrowth       = lazy(() => import('./pages/owner/OwnerGrowth'));
const OwnerSystem       = lazy(() => import('./pages/owner/OwnerSystem'));

const PageLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-silk-cream gap-4">
    <div className="w-16 h-16 rounded-full flex items-center justify-center shadow-btn"
      style={{ background:'linear-gradient(135deg,#E8272A,#F47920,#FFC20E,#39B54A,#0071BC,#8B2FC9)' }}>
      <span className="font-display font-black text-2xl text-white">A</span>
    </div>
    <Loader2 className="w-5 h-5 animate-spin text-brand-red" />
    <p className="text-sm text-gray-400 font-medium tracking-wide">AbhiSilks™ — Fashion &amp; Elegance</p>
  </div>
);

const AdminPage = ({ children }) => (
  <AdminRoute>
    <AdminLayout>{children}</AdminLayout>
  </AdminRoute>
);

const OwnerPage = ({ children }) => (
  <OwnerRoute>
    <OwnerLayout>{children}</OwnerLayout>
  </OwnerRoute>
);

function AppInner() {
  const { user, loading } = useAuth();
  const [showTerms, setShowTerms]   = useState(false);
  const [termsChecked, setTermsChecked] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(() =>
    !localStorage.getItem('abhisilks_onboarded')
  );
  const [showIntro, setShowIntro]   = useState(() => {
    if (typeof window === 'undefined') return false;
    if (localStorage.getItem('abhisilks_intro_shown')) return false;
    localStorage.setItem('abhisilks_intro_shown', '1');
    return true;
  });

  // Phase 3: hooks wired once user is known
  useDeepLink();
  usePushNotifications(user);

  useEffect(() => {
    if (loading) return;
    const localAccepted = localStorage.getItem('abhisilks_terms_accepted');
    if (!localAccepted) {
      if (!user || !user.acceptedTerms) setShowTerms(true);
    }
    setTermsChecked(true);
  }, [user, loading]);

  const handleTermsAccepted = () => {
    localStorage.setItem('abhisilks_terms_accepted', '1');
    setShowTerms(false);
  };

  if (loading || !termsChecked) return <PageLoader />;

  return (
    <>
      {showOnboarding && (
        <Onboarding onDone={() => {
          localStorage.setItem('abhisilks_onboarded', '1');
          setShowOnboarding(false);
        }} />
      )}
      {!showOnboarding && showIntro && <IntroAnimation onDone={() => setShowIntro(false)} />}
      {showTerms && <TermsModal onAccepted={handleTermsAccepted} />}
      <OfflineBanner />
      <NotificationToast />
      <Suspense fallback={<PageLoader />}>
        <BottomNav />
        <Routes>
          {/* Storefront */}
          <Route path="/"                    element={<Home />} />
          <Route path="/about"               element={<About />} />
          <Route path="/login"               element={<AuthPage />} />
          <Route path="/register"            element={<AuthPage />} />
          <Route path="/checkout"            element={<Checkout />} />
          <Route path="/product/:id"         element={<ProductPage />} />
          <Route path="/profile"             element={<ProfilePage />} />
          <Route path="/return/:orderId"     element={<ReturnRequestPage />} />
          <Route path="/unboxing/:orderId"   element={<UnboxingPage />} />
          <Route path="/tracking/:orderId"   element={<TrackingPage />} />
          <Route path="/categories"          element={<CategoriesPage />} />
          <Route path="/category/:slug"      element={<CategoryPage />} />

          {/* Try-on */}
          <Route path="/try-on"              element={<TryOnPage />} />
          <Route path="/wishlist"            element={<Wishlist />} />
          <Route path="/account/addresses"   element={<AddressBook />} />
          <Route path="/notifications"       element={<NotificationsPage />} />
          <Route path="/forgot-password"     element={<ForgotPassword />} />
          <Route path="/reset-password"      element={<ResetPassword />} />

          {/* Admin */}
          <Route path="/admin"               element={<AdminPage><AdminDashboard /></AdminPage>} />
          <Route path="/admin/products"      element={<AdminPage><AdminProducts /></AdminPage>} />
          <Route path="/admin/categories"    element={<AdminPage><AdminCategories /></AdminPage>} />
          <Route path="/admin/orders"        element={<AdminPage><AdminOrders /></AdminPage>} />
          <Route path="/admin/returns"       element={<AdminPage><AdminReturns /></AdminPage>} />
          <Route path="/admin/settings"      element={<AdminPage><AdminSettings /></AdminPage>} />
          <Route path="/admin/slides"        element={<AdminPage><AdminSlides /></AdminPage>} />
          <Route path="/admin/weavers"       element={<AdminPage><AdminWeavers /></AdminPage>} />
          <Route path="/admin/media"         element={<AdminPage><AdminMedia /></AdminPage>} />
          <Route path="/admin/approvals"     element={<AdminPage><AdminApprovals /></AdminPage>} />
          <Route path="/admin/finance"       element={<AdminPage><AdminFinance /></AdminPage>} />
          <Route path="/admin/ambassador"    element={<AdminPage><AdminAmbassador /></AdminPage>} />
          <Route path="/admin/knowledge"     element={<AdminPage><AdminKnowledge /></AdminPage>} />
          <Route path="/admin/agent"         element={<AdminPage><AdminAgent /></AdminPage>} />
          <Route path="/admin/analytics"     element={<AdminPage><AdminAnalytics /></AdminPage>} />

          {/* Owner panel — /owner/* */}
          <Route path="/owner"               element={<OwnerPage><OwnerDashboard /></OwnerPage>} />
          <Route path="/owner/dashboard"     element={<OwnerPage><OwnerDashboard /></OwnerPage>} />
          <Route path="/owner/brain"         element={<OwnerPage><OwnerBrain /></OwnerPage>} />
          <Route path="/owner/approvals"     element={<OwnerPage><OwnerApprovals /></OwnerPage>} />
          <Route path="/owner/conversations" element={<OwnerPage><OwnerConversations /></OwnerPage>} />
          <Route path="/owner/creative"      element={<OwnerPage><OwnerCreative /></OwnerPage>} />
          <Route path="/owner/operations"    element={<OwnerPage><OwnerOperations /></OwnerPage>} />
          <Route path="/owner/finance"       element={<OwnerPage><OwnerFinance /></OwnerPage>} />
          <Route path="/owner/security"      element={<OwnerPage><OwnerSecurity /></OwnerPage>} />
          <Route path="/owner/analytics"     element={<OwnerPage><OwnerAnalytics /></OwnerPage>} />
          <Route path="/owner/growth"        element={<OwnerPage><OwnerGrowth /></OwnerPage>} />
          <Route path="/owner/system"        element={<OwnerPage><OwnerSystem /></OwnerPage>} />

          <Route path="/order-success"           element={<OrderSuccess />} />
          <Route path="/orders"                  element={<AccountOrders />} />
          <Route path="/orders/:id"              element={<OrderDetail />} />
          <Route path="/track/:id"               element={<TrackOrder />} />
          <Route path="/search"                  element={<SearchResults />} />
          <Route path="/privacy-policy"          element={<PrivacyPolicy />} />
          <Route path="/terms"                   element={<TermsOfService />} />
          <Route path="/about"                   element={<AboutUs />} />
          <Route path="/404"                     element={<NotFound />} />
          <Route path="/500"                     element={<ServerError />} />
          <Route path="*"                        element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default function App() {
  return (
    <Router>
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <ToastProvider>
                <AppInner />
              </ToastProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
}
