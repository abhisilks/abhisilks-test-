import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Share } from '@capacitor/share';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { CheckCircle, Package, Truck, Star } from 'lucide-react';

function Confetti() {
  const pieces = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 1.5,
    color: ['#f97316', '#a855f7', '#22c55e', '#3b82f6', '#ec4899'][i % 5],
    size: 6 + Math.random() * 8,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {pieces.map(p => (
        <div
          key={p.id}
          className="absolute animate-bounce"
          style={{
            left: `${p.left}%`,
            top: '-10px',
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
            animationDelay: `${p.delay}s`,
            animationDuration: `${1.5 + Math.random()}s`,
            transform: `rotate(${Math.random() * 360}deg)`,
          }}
        />
      ))}
    </div>
  );
}

export default function OrderSuccess() {
  const { state } = useLocation();
  const navigate  = useNavigate();
  const [showConfetti, setShowConfetti] = useState(true);

  const orderNumber = state?.orderNumber || state?.order?.orderNumber || '—';
  const estimatedDelivery = state?.estimatedDelivery
    || new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });

  useEffect(() => {
    Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
    const t = setTimeout(() => setShowConfetti(false), 4000);
    return () => clearTimeout(t);
  }, []);

  async function handleShare() {
    try {
      await Share.share({
        title: 'I just ordered from AbhiSilks! 🥻',
        text: `Just placed my order #${orderNumber} for a beautiful handwoven silk saree. Can't wait! 🎉`,
        url: 'https://abhisilks.com',
      });
    } catch {}
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 py-12 text-center">
      {showConfetti && <Confetti />}

      <div className="w-24 h-24 rounded-full bg-green-100 flex items-center justify-center mb-6 animate-pulse">
        <CheckCircle className="w-14 h-14 text-green-500" />
      </div>

      <h1 className="text-2xl font-bold text-gray-900 mb-2">Order placed successfully!</h1>
      <p className="text-gray-500 mb-1">Order <span className="font-semibold text-gray-800">#{orderNumber}</span></p>
      <p className="text-gray-500 mb-8">Estimated delivery: <span className="font-semibold text-orange-600">{estimatedDelivery}</span></p>

      <div className="w-full max-w-sm bg-orange-50 rounded-2xl p-5 mb-8 text-left space-y-3">
        <p className="text-sm font-semibold text-orange-800 mb-2">What happens next</p>
        {[
          { icon: <CheckCircle className="w-4 h-4 text-green-500" />, text: 'We will confirm your order shortly' },
          { icon: <Package className="w-4 h-4 text-orange-500" />, text: 'Our weavers will carefully pack it' },
          { icon: <Truck className="w-4 h-4 text-blue-500" />, text: 'We will notify you when shipped' },
          { icon: <Star className="w-4 h-4 text-yellow-500" />, text: 'Leave a review after delivery' },
        ].map((item, i) => (
          <div key={i} className="flex items-center gap-3 text-sm text-gray-700">
            {item.icon}
            <span>{item.text}</span>
          </div>
        ))}
      </div>

      <div className="w-full max-w-sm space-y-3">
        <button
          onClick={() => navigate('/orders')}
          className="w-full bg-orange-500 text-white py-3 rounded-xl font-semibold"
        >
          Track your order
        </button>
        <button
          onClick={() => navigate('/')}
          className="w-full border border-gray-200 text-gray-700 py-3 rounded-xl font-semibold"
        >
          Continue shopping
        </button>
        <button
          onClick={handleShare}
          className="w-full border border-orange-200 text-orange-600 py-3 rounded-xl font-semibold"
        >
          Share your purchase
        </button>
      </div>
    </div>
  );
}
