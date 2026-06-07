// client/src/api/axios.js
import axios from 'axios';

// ─── ROOT CAUSE FIX ───────────────────────────────────────────────────────────
// In production (Vercel), there is NO Vite dev-server proxy.
// Relative "/api" resolves to Vercel's own domain → 404 every time.
// Fix: if VITE_API_URL is set (Vercel env var), use it as the absolute base.
// Locally: leave VITE_API_URL empty → falls back to "/api" → Vite proxy works.
// ─────────────────────────────────────────────────────────────────────────────
const BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api';

const API = axios.create({
  baseURL:         BASE_URL,
  timeout:         25000,
  withCredentials: true, // needed for HttpOnly cookie
  headers:         { 'Content-Type': 'application/json' },
});

// ── Request interceptor ── attach JWT from localStorage ──────────────────────
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('abhisilks_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor ── handle auth errors globally ──────────────────────
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      error.message = 'Request timed out. Please check your connection and try again.';
    }
    if (error.response?.status === 401) {
      localStorage.removeItem('abhisilks_token');
      localStorage.removeItem('abhisilks_user');
    }
    return Promise.reject(error);
  }
);

export default API;
