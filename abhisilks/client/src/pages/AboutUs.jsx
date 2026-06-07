import { ChevronLeft, Heart, Users, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AboutUs() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-white pb-16">
      <div className="sticky top-0 z-10 bg-white border-b flex items-center gap-3 px-4 py-3">
        <button onClick={() => navigate(-1)}><ChevronLeft className="w-6 h-6" /></button>
        <h1 className="font-bold text-lg">About AbhiSilks</h1>
      </div>

      {/* Hero */}
      <div className="bg-gradient-to-b from-orange-50 to-white px-6 py-10 text-center">
        <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Heart className="w-10 h-10 text-orange-500" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">A family business built on silk</h2>
        <p className="text-gray-500 text-sm max-w-xs mx-auto">
          Three generations of weaving tradition, brought to your doorstep.
        </p>
      </div>

      <div className="px-6 py-4 max-w-lg mx-auto space-y-8">

        {/* Our story */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
              <Star className="w-4 h-4 text-orange-500" />
            </div>
            <h3 className="font-bold text-gray-900">Our story</h3>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed">
            AbhiSilks started as a small family workshop. Our weavers craft each saree by hand,
            preserving techniques passed down through generations. We believe every woman deserves
            to wear something made with genuine care and skill — not mass-produced fabric.
          </p>
          <p className="text-sm text-gray-600 leading-relaxed mt-2">
            Today we bring these handwoven treasures to customers across India, with full
            transparency about who made your saree and how.
          </p>
        </div>

        {/* Meet the weavers */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
              <Users className="w-4 h-4 text-orange-500" />
            </div>
            <h3 className="font-bold text-gray-900">Meet the weavers</h3>
          </div>
          <p className="text-sm text-gray-600 mb-3">
            Every product on AbhiSilks is linked to the weaver who made it.
          </p>
          <button
            onClick={() => navigate('/weavers')}
            className="text-sm text-orange-500 font-semibold border border-orange-200 px-4 py-2 rounded-xl"
          >
            Meet our weavers →
          </button>
        </div>

        {/* Our promise */}
        <div className="bg-orange-50 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-gray-900">Our promise</h3>
          {[
            '🥻 100% handwoven — no power loom shortcuts',
            '✅ Every saree passes quality inspection',
            '🔍 Full transparency — know your weaver',
            '💚 Fair wages for every artisan',
            '📦 7-day hassle-free returns',
          ].map((item, i) => (
            <p key={i} className="text-sm text-gray-700">{item}</p>
          ))}
        </div>

        {/* Contact */}
        <div className="border border-gray-100 rounded-2xl p-5 text-center">
          <h3 className="font-bold text-gray-900 mb-2">Get in touch</h3>
          <p className="text-sm text-gray-500 mb-1">hello@abhisilks.com</p>
          <p className="text-sm text-gray-500">WhatsApp: +91 XXXXX XXXXX</p>
        </div>

      </div>
    </div>
  );
}
