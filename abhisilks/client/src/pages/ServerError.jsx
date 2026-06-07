import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

export default function ServerError() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-6 text-center">
      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-6">
        <AlertTriangle className="w-10 h-10 text-red-500" />
      </div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Something went wrong</h1>
      <p className="text-gray-500 mb-2">Our team has been notified.</p>
      <p className="text-gray-400 text-sm mb-8">Try refreshing or come back later.</p>
      <div className="flex flex-col gap-3 w-full max-w-xs">
        <button
          onClick={() => window.location.reload()}
          className="flex items-center justify-center gap-2 bg-orange-500 text-white py-3 rounded-xl font-semibold"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Page
        </button>
        <button
          onClick={() => navigate('/')}
          className="flex items-center justify-center gap-2 border border-gray-200 text-gray-700 py-3 rounded-xl font-semibold"
        >
          <Home className="w-4 h-4" /> Go Home
        </button>
      </div>
    </div>
  );
}
