import { useNavigate } from 'react-router-dom';
import { Search, Home, ShoppingBag } from 'lucide-react';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-orange-50 flex flex-col items-center justify-center px-6 text-center relative overflow-hidden">
      {/* Subtle saree pattern background */}
      <div className="absolute inset-0 opacity-5">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="absolute w-32 h-32 border-2 border-orange-400 rounded-full"
            style={{ left: `${(i % 5) * 22}%`, top: `${Math.floor(i / 5) * 26}%` }}
          />
        ))}
      </div>

      <div className="relative z-10">
        <p className="text-8xl font-bold text-orange-200 mb-2">404</p>
        <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Search className="w-8 h-8 text-orange-400" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Page not found</h1>
        <p className="text-gray-500 mb-8 max-w-xs">The page you're looking for doesn't exist or may have moved.</p>
        <div className="flex flex-col gap-3 w-full max-w-xs mx-auto">
          <button
            onClick={() => navigate('/')}
            className="flex items-center justify-center gap-2 bg-orange-500 text-white py-3 rounded-xl font-semibold"
          >
            <Home className="w-4 h-4" /> Go Home
          </button>
          <button
            onClick={() => navigate('/products')}
            className="flex items-center justify-center gap-2 border border-orange-200 text-orange-600 py-3 rounded-xl font-semibold"
          >
            <ShoppingBag className="w-4 h-4" /> Browse Products
          </button>
        </div>
      </div>
    </div>
  );
}
