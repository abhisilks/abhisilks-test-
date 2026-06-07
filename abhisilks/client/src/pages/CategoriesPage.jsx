// CategoriesPage — mobile dedicated categories page
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Grid3X3 } from 'lucide-react';
import API from '../api/axios';
import Navbar from '../components/Navbar';
import BottomNav from '../components/ui/BottomNav';
import CartDrawer from '../components/CartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';

const API_BASE = import.meta.env.VITE_API_URL || '';
const toFull = (u) => (!u || u.startsWith('http')) ? u : `${API_BASE}${u}`;

const PASTEL = [
  '#FFE5EC','#E3F2FD','#FFF8E1','#E8F5E9',
  '#F3E5F5','#FFF3E0','#E8EAF6','#FCE4EC',
  '#E0F7FA','#F9FBE7','#FFF9C4','#F1F8E9',
];
const EMOJI_CYCLE = ['🧵','🪡','✨','👘','🌺','💎','🌸','🏺'];

export default function CategoriesPage() {
  const navigate        = useNavigate();
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/categories')
      .then(({ data }) => setCats((data || []).filter(c => !c.parentId)))
      .catch(() => setCats([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <CartDrawer />
      <WishlistDrawer />

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-24">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-black text-charcoal-950">All Collections</h1>
          <p className="text-sm text-gray-400 mt-0.5">Browse all our saree categories</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-brand-red" />
          </div>
        ) : cats.length === 0 ? (
          <div className="text-center py-16">
            <Grid3X3 className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">No categories yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {cats.map((cat, idx) => {
              const bg    = cat.color ? cat.color + '33' : PASTEL[idx % PASTEL.length];
              const emoji = cat.emoji || EMOJI_CYCLE[idx % EMOJI_CYCLE.length];
              const img   = cat.imageUrl || cat.autoImageUrl || '';

              return (
                <button
                  key={cat._id}
                  onClick={() => navigate(`/category/${encodeURIComponent(cat.name)}`)}
                  className="group relative rounded-3xl overflow-hidden text-left transition-all active:scale-95 hover:scale-[1.02] shadow-sm hover:shadow-md"
                  style={{ background: bg, minHeight: 140 }}>

                  {img && (
                    <img src={toFull(img)} alt={cat.name}
                      className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-70 transition-opacity"
                      onError={e => e.target.style.display='none'} />
                  )}

                  <div className="absolute inset-0 rounded-3xl"
                    style={{ background: 'linear-gradient(160deg,rgba(0,0,0,0) 30%,rgba(0,0,0,0.35) 100%)' }} />

                  <div className="relative p-4 flex flex-col justify-between h-full" style={{ minHeight: 140 }}>
                    <div className="text-3xl">{emoji}</div>
                    <div>
                      <p className={`font-display font-black text-base leading-tight ${img ? 'text-white drop-shadow' : 'text-charcoal-900'}`}>
                        {cat.name}
                      </p>
                      {cat.description && (
                        <p className={`text-xs mt-0.5 line-clamp-2 ${img ? 'text-white/70' : 'text-gray-500'}`}>
                          {cat.description}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
