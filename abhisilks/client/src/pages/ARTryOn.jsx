// client/src/pages/ARTryOn.jsx
// AR Try-On page — placeholder until full AR implementation.
import { useParams } from 'react-router-dom';

export default function ARTryOn() {
  const { productId } = useParams();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-amber-50 to-white px-6 text-center">
      <div className="text-6xl mb-4">✨</div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">AR Try-On</h1>
      <p className="text-gray-500 text-sm mb-6 max-w-xs">
        See how this saree looks on you with augmented reality. Coming very soon!
      </p>
      <div className="bg-amber-100 border border-amber-200 rounded-2xl px-6 py-4 max-w-xs">
        <p className="text-amber-800 text-sm font-medium">🚀 Coming Soon</p>
        <p className="text-amber-700 text-xs mt-1">
          Our AR team is working on bringing you a photorealistic try-on experience.
          You'll be able to see any saree on your body in real time.
        </p>
      </div>
      <button
        onClick={() => window.history.back()}
        className="mt-8 text-sm text-amber-600 hover:text-amber-800 font-medium"
      >
        ← Back to product
      </button>
    </div>
  );
}
