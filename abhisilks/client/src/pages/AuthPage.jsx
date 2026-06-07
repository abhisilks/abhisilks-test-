import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail, Lock, User, Eye, EyeOff, Loader2, ArrowRight,
  Shield, CheckCircle, AlertTriangle, RefreshCw, WifiOff
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AbhiSilksLogo from '../components/AbhiSilksLogo';

// Vite exposes env vars prefixed with VITE_ via import.meta.env
// This value is baked in at BUILD time — requires client/.env to exist
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export default function AuthPage() {
  const location = useLocation();
  const navigate  = useNavigate();
  const { login, requestOtp, verifyOtp, googleLogin, user } = useAuth();
  const { addToast } = useToast();

  const isRegister = location.pathname === '/register';
  const [mode, setMode]           = useState(isRegister ? 'register' : 'login');
  const [step, setStep]           = useState(1);
  const [showPass, setShowPass]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [otpValues, setOtpValues] = useState(['','','','','','']);
  const [otpError, setOtpError]   = useState('');
  const [emailStatus, setEmailStatus] = useState('idle');
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpRefs     = useRef([]);
  const cooldownRef = useRef(null);
  const googleInitialized = useRef(false); // BUG C FIX: track init state

  const [form, setForm] = useState({ name:'', email:'', password:'' });
  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  // Redirect if already logged in
  useEffect(() => {
    if (user) navigate(location.state?.from || '/');
  }, [user]);

  // ── BUG B FIX: Define handleGoogleResponse with useCallback BEFORE the
  // useEffect that references it. useCallback ensures a stable reference
  // so the closure always has the correct function. ─────────────────────────
  const handleGoogleResponse = useCallback(async (googleRes) => {
    setGoogleLoading(true);
    try {
      const u = await googleLogin(googleRes.credential);
      addToast(`Welcome, ${u.name}! 🎉`, 'success');
      navigate(location.state?.from || '/');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Google sign-in failed. Please try again.';
      addToast(msg, 'error');
    } finally {
      setGoogleLoading(false);
    }
  }, [googleLogin, navigate, location.state]);

  // ── BUG C + D FIX: Robust Google button initialisation ───────────────────
  // Problems solved:
  // 1. Script cleanup on mode change broke re-init → load script only once
  // 2. google.accounts.id.initialize() can only be called once → guard with ref
  // 3. renderButton needs the DOM element to exist → use a ref, not getElementById
  // 4. Timing race: renderButton called before div is in DOM → use ref callback
  const googleBtnRef = useRef(null);

  // Called when the google-btn div mounts (ref callback)
  const googleBtnRefCallback = useCallback((el) => {
    googleBtnRef.current = el;
    // If Google script already loaded and button container just mounted, render now
    if (el && window.google?.accounts?.id && googleInitialized.current) {
      window.google.accounts.id.renderButton(el, {
        theme: 'outline',
        size:  'large',
        width: el.offsetWidth || 320,
        text:  mode === 'login' ? 'signin_with' : 'signup_with',
        logo_alignment: 'left',
      });
    }
  }, [mode]);

  function initGoogleButton() {
    if (!GOOGLE_CLIENT_ID || !window.google?.accounts?.id) return;

    // Only call initialize() once per page load
    if (!googleInitialized.current) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback:  handleGoogleResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      googleInitialized.current = true;
    }

    // Render the button if the container div exists
    const el = googleBtnRef.current || document.getElementById('google-btn');
    if (el) {
      window.google.accounts.id.renderButton(el, {
        theme: 'outline',
        size:  'large',
        width: el.offsetWidth || 320,
        text:  mode === 'login' ? 'signin_with' : 'signup_with',
        logo_alignment: 'left',
      });
    }
  }

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    // If Google script already loaded (e.g. switching login↔register), just re-render
    if (window.google?.accounts?.id) {
      // Small delay to ensure the DOM has updated after mode change
      setTimeout(initGoogleButton, 50);
      return;
    }

    // Load the script only if not already in DOM
    if (document.getElementById('gsi-script')) {
      // Script tag exists but window.google not ready yet — onload will fire
      return;
    }

    const script    = document.createElement('script');
    script.id       = 'gsi-script';
    script.src      = 'https://accounts.google.com/gsi/client';
    script.async    = true;
    script.defer    = true;
    // BUG C FIX: Do NOT remove the script on cleanup. Once Google's SDK is
    // loaded, removing the script tag does not unload window.google, but it
    // does prevent the onload from firing again — causing silent failures.
    script.onload   = () => initGoogleButton();
    script.onerror  = () => console.warn('Failed to load Google Sign-In SDK');
    document.head.appendChild(script);

    // No cleanup — intentionally keeping the script in DOM
  }, [mode, handleGoogleResponse]);

  // Re-render button when step changes back to 1 (OTP screen → back)
  useEffect(() => {
    if (step === 1 && GOOGLE_CLIENT_ID && window.google?.accounts?.id) {
      setTimeout(initGoogleButton, 50);
    }
  }, [step]);

  // ── Resend cooldown ───────────────────────────────────────────────────────
  const startCooldown = (seconds = 60) => {
    setResendCooldown(seconds);
    clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) { clearInterval(cooldownRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
  };
  useEffect(() => () => clearInterval(cooldownRef.current), []);

  // ── Standard login ────────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { addToast('Enter email and password', 'error'); return; }
    setLoading(true);
    try {
      const u = await login(form.email, form.password);
      addToast(`Welcome back, ${u.name}!`, 'success');
      navigate(location.state?.from || '/');
    } catch (err) {
      addToast(err?.response?.data?.message || 'Login failed. Check your credentials.', 'error');
    } finally { setLoading(false); }
  };

  // ── Register: request OTP ─────────────────────────────────────────────────
  const handleRegisterRequest = async (e) => {
    e?.preventDefault();
    if (!form.name || !form.email || !form.password) { addToast('All fields are required', 'error'); return; }
    if (form.password.length < 6) { addToast('Password must be at least 6 characters', 'error'); return; }
    setLoading(true);
    setEmailStatus('idle');
    try {
      const res = await requestOtp(form.name, form.email, form.password);
      if (res.devOtp) {
        setOtpValues(res.devOtp.split(''));
        setEmailStatus('dev');
        addToast(`Dev OTP auto-filled: ${res.devOtp}`, 'success');
      } else {
        setEmailStatus('sent');
        addToast('OTP sent to your email!', 'success');
      }
      setOtpError('');
      startCooldown(60);
      setStep(2);
    } catch (err) {
      if (err?.response?.status === 503) {
        setEmailStatus('unavailable');
        addToast('Email service unavailable. Please try again later.', 'error');
      } else if (err?.code === 'ECONNABORTED') {
        addToast('Request timed out. Is the server running?', 'error');
      } else {
        addToast(err?.response?.data?.message || 'Failed to send OTP. Please try again.', 'error');
      }
    } finally { setLoading(false); }
  };

  // ── Register: verify OTP ──────────────────────────────────────────────────
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otp = otpValues.join('');
    if (otp.length < 6) { setOtpError('Enter all 6 digits'); return; }
    setLoading(true);
    setOtpError('');
    try {
      const u = await verifyOtp(form.email, otp);
      addToast(`Welcome to AbhiSilks, ${u.name}! 🎉`, 'success');
      navigate(location.state?.from || '/');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Invalid OTP. Please try again.';
      setOtpError(msg);
      setOtpValues(['','','','','','']);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } finally { setLoading(false); }
  };

  // ── OTP input ─────────────────────────────────────────────────────────────
  const handleOtpInput = (i, val) => {
    setOtpError('');
    const digits = val.replace(/\D/g, '');
    if (!digits) { const n=[...otpValues]; n[i]=''; setOtpValues(n); return; }
    const n = [...otpValues];
    if (digits.length > 1) {
      digits.split('').forEach((d, j) => { if (i + j < 6) n[i + j] = d; });
      setOtpValues(n);
      otpRefs.current[Math.min(i + digits.length, 5)]?.focus();
    } else {
      n[i] = digits[0]; setOtpValues(n);
      if (i < 5) otpRefs.current[i + 1]?.focus();
    }
  };

  const handleOtpKey = (i, e) => {
    if (e.key === 'Backspace' && !otpValues[i] && i > 0) otpRefs.current[i-1]?.focus();
  };

  const switchMode = (m) => {
    setMode(m); setStep(1);
    setForm({ name:'', email:'', password:'' });
    setOtpValues(['','','','','','']);
    setOtpError(''); setEmailStatus('idle');
    clearInterval(cooldownRef.current); setResendCooldown(0);
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-silk-cream flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 sm:px-8 py-4 border-b border-gray-100 bg-white">
        <Link to="/"><AbhiSilksLogo size="md" /></Link>
        <Link to="/" className="text-sm font-semibold text-gray-500 hover:text-brand-blue transition-colors">
          ← Back to Shop
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-3xl shadow-card-lg border border-gray-100 overflow-hidden">
            <div className="h-1.5 rainbow-bar" />

            <div className="p-7 sm:p-8">
              {/* Tab switcher */}
              <div className="flex bg-silk-warm rounded-2xl p-1 mb-7">
                {['login','register'].map(m => (
                  <button key={m} onClick={() => switchMode(m)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
                      mode === m
                        ? 'bg-white shadow-card text-charcoal-950'
                        : 'text-gray-400 hover:text-charcoal-700'
                    }`}>
                    {m === 'login' ? 'Sign In' : 'Create Account'}
                  </button>
                ))}
              </div>

              {/* ── OTP verification screen ───────────────────────────── */}
              {mode === 'register' && step === 2 ? (
                <form onSubmit={handleVerifyOtp} className="space-y-6 animate-fade-in">
                  <div className="text-center">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
                      emailStatus === 'dev' ? 'bg-amber-50' : 'bg-green-50'
                    }`}>
                      <Shield className={`w-8 h-8 ${emailStatus === 'dev' ? 'text-amber-500' : 'text-brand-green'}`} />
                    </div>
                    <h2 className="font-display text-2xl font-black text-charcoal-950 mb-1">
                      Verify Your Email
                    </h2>
                    {emailStatus === 'dev' ? (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 mt-3 text-left">
                        <p className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" /> Dev Mode — OTP auto-filled
                        </p>
                        <p className="text-xs text-amber-600 mt-0.5">
                          Email not configured. OTP is pre-filled. Just click Verify.
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-400 mt-1">
                        We sent a 6-digit OTP to<br />
                        <strong className="text-charcoal-800">{form.email}</strong>
                      </p>
                    )}
                  </div>

                  {/* OTP boxes */}
                  <div className="flex gap-2 justify-center">
                    {otpValues.map((v, i) => (
                      <input key={i} ref={el => otpRefs.current[i] = el}
                        type="text" inputMode="numeric" maxLength={6} value={v}
                        onChange={e => handleOtpInput(i, e.target.value)}
                        onKeyDown={e => handleOtpKey(i, e)}
                        className={`w-11 h-12 sm:w-12 sm:h-14 text-center text-xl font-black border-2 rounded-xl focus:outline-none transition-colors bg-silk-warm ${
                          otpError ? 'border-brand-red bg-red-50' : ''
                        }`}
                        style={!otpError ? { borderColor: v ? '#0071BC' : '#e5e7eb' } : {}}
                      />
                    ))}
                  </div>

                  {otpError && (
                    <p className="text-center text-sm font-semibold text-brand-red flex items-center justify-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" /> {otpError}
                    </p>
                  )}

                  <button type="submit"
                    disabled={loading || otpValues.join('').length < 6}
                    className="btn-rainbow w-full py-3.5 flex items-center justify-center gap-2 font-bold text-base disabled:opacity-60">
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {loading ? 'Verifying…' : 'Verify & Create Account'}
                  </button>

                  <div className="flex items-center justify-between text-sm">
                    <button type="button"
                      onClick={() => { setStep(1); setOtpValues(['','','','','','']); setOtpError(''); }}
                      className="text-gray-400 hover:text-charcoal-700 transition-colors">
                      ← Change email
                    </button>
                    {resendCooldown > 0 ? (
                      <span className="text-gray-400">Resend in {resendCooldown}s</span>
                    ) : (
                      <button type="button" onClick={() => handleRegisterRequest()} disabled={loading}
                        className="flex items-center gap-1.5 text-brand-blue hover:underline font-semibold disabled:opacity-50">
                        <RefreshCw className="w-3.5 h-3.5" /> Resend OTP
                      </button>
                    )}
                  </div>
                </form>

              ) : mode === 'login' ? (
                /* ── Login form ───────────────────────────────────────── */
                <form onSubmit={handleLogin} className="space-y-4 animate-fade-in">
                  <div>
                    <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input name="email" type="email" value={form.email} onChange={handleChange}
                        placeholder="you@example.com" className="input-field pl-10" autoComplete="email" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input name="password" type={showPass ? 'text' : 'password'} value={form.password}
                        onChange={handleChange} placeholder="••••••••"
                        className="input-field pl-10 pr-10" autoComplete="current-password" />
                      <button type="button" onClick={() => setShowPass(p => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700">
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button type="submit" disabled={loading}
                    className="btn-rainbow w-full py-3.5 flex items-center justify-center gap-2 font-bold text-base disabled:opacity-60">
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {loading ? 'Signing In…' : 'Sign In'}
                    {!loading && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>

              ) : (
                /* ── Register form ──────────────────────────────────── */
                <form onSubmit={handleRegisterRequest} className="space-y-4 animate-fade-in">
                  <div>
                    <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input name="name" type="text" value={form.name} onChange={handleChange}
                        placeholder="Priya Sharma" className="input-field pl-10" autoComplete="name" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input name="email" type="email" value={form.email} onChange={handleChange}
                        placeholder="you@example.com" className="input-field pl-10" autoComplete="email" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-charcoal-800 mb-1.5">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input name="password" type={showPass ? 'text' : 'password'} value={form.password}
                        onChange={handleChange} placeholder="Min 6 characters"
                        className="input-field pl-10 pr-10" autoComplete="new-password" />
                      <button type="button" onClick={() => setShowPass(p => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700">
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 bg-blue-50 rounded-xl px-3.5 py-3 border border-blue-100">
                    <Shield className="w-4 h-4 text-brand-blue mt-0.5 shrink-0" />
                    <p className="text-xs text-brand-blue font-medium leading-snug">
                      A 6-digit OTP will be sent to your email to verify your account.
                    </p>
                  </div>
                  <button type="submit" disabled={loading}
                    className="btn-rainbow w-full py-3.5 flex items-center justify-center gap-2 font-bold text-base disabled:opacity-60">
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {loading ? 'Sending OTP…' : 'Send OTP & Continue'}
                    {!loading && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              )}

              {/* ── Google Sign-In — always rendered, hidden when not step 1 ── */}
              {/* BUG D FIX: The div is always in the DOM so getElementById  */}
              {/* always finds it. We hide it visually when step !== 1 instead */}
              {/* of conditionally mounting/unmounting it.                     */}
              <div style={{ display: step === 1 ? 'block' : 'none' }}>
                <div className="flex items-center gap-3 my-6">
                  <div className="flex-1 h-px bg-gray-200" />
                  <span className="text-xs text-gray-400 font-medium">or continue with</span>
                  <div className="flex-1 h-px bg-gray-200" />
                </div>

                {GOOGLE_CLIENT_ID ? (
                  <div className="min-h-[44px] flex items-center justify-center">
                    {/* BUG D FIX: use ref callback instead of getElementById */}
                    <div
                      id="google-btn"
                      ref={googleBtnRefCallback}
                      className="w-full flex justify-center"
                    >
                      {/* Google SDK renders its button inside this div */}
                      {googleLoading && (
                        <div className="flex items-center gap-2 text-sm text-gray-500 py-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Authenticating with Google…
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  // Shown when VITE_GOOGLE_CLIENT_ID is missing from client/.env
                  <div className="w-full flex items-center justify-center gap-2 py-3 rounded-xl
                                  border-2 border-dashed border-gray-200 text-xs text-gray-400 bg-gray-50">
                    <WifiOff className="w-4 h-4" />
                    Google Sign-In disabled — add VITE_GOOGLE_CLIENT_ID to client/.env
                  </div>
                )}
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-5">
            By continuing, you agree to AbhiSilks' Terms of Service &amp; Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
