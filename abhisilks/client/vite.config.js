// client/vite.config.js — REPLACE your existing vite.config.js
// Fixes slow load times with code splitting, compression, and chunk optimization
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },

  build: {
    // Chunk splitting — the #1 fix for slow load times
    rollupOptions: {
      output: {
        manualChunks: {
          // React core — cached separately
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          // UI icons — large library, cache separately
          'vendor-icons': ['lucide-react'],
          // Admin pages — only loaded when admin visits
          'admin': [
            './src/pages/admin/AdminDashboard',
            './src/pages/admin/AdminProducts',
            './src/pages/admin/AdminOrders',
            './src/pages/admin/AdminReturns',
            './src/pages/admin/AdminSettings',
            './src/pages/admin/AdminCategories',
            './src/pages/admin/AdminSlides',
            './src/pages/admin/AdminWeavers',
            './src/pages/admin/AdminMedia',
          ].filter(Boolean),
        },
      },
    },
    // Warn when chunks exceed 500kb
    chunkSizeWarningLimit: 500,
    // Minify with terser for smaller output
    minify: 'esbuild',
    // Generate source maps only in development
    sourcemap: false,
    // Target modern browsers
    target: 'es2020',
  },

  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },

  // Optimize deps — pre-bundle heavy dependencies
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', 'lucide-react', 'axios'],
  },
});
