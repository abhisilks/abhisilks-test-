// ErrorBoundary.jsx — Section E7
import React from 'react';
import api from '../api/axios';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    api.post('/api/errors/report', {
      error:      error?.message || String(error),
      stack:      info?.componentStack || error?.stack || '',
      page:       window.location.pathname,
      platform:   'web',
      appVersion: import.meta.env.VITE_APP_VERSION || '1.0.0',
    }).catch(() => {});
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Something went wrong</h2>
          <p className="text-gray-500 mb-6 max-w-sm">
            We've logged this error. Please refresh the page or go back to continue shopping.
          </p>
          <button
            onClick={() => window.location.href = '/'}
            className="px-6 py-3 bg-brand-red text-white rounded-xl font-medium"
          >
            Go Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
