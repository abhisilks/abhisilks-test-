// client/src/components/OutfitSuggestions.jsx
// Cross-sell component — shows suggested pairings for the current saree.
import React, { useState, useEffect } from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import resolveUrl from '../utils/imageUrl';

export default function OutfitSuggestions({ category, currentProductId }) {
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    if (!category) return;
    API.get('/products', { params: { category, limit: 4 } })
      .then(({ data }) => {
        setSuggestions((data.products || []).filter(p => p._id !== currentProductId).slice(0, 3));
      })
      .catch(() => {});
  }, [category, currentProductId]);

  if (!suggestions.length) return null;

  return (
    <div className="mt-6">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-4 h-4 text-brand-violet" />
        <h3 className="font-display font-bold text-charcoal-900 text-sm">Complete the Look</h3>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {suggestions.map(p => (
          <Link key={p._id} to={`/product/${p._id}`}
            className="group block rounded-xl overflow-hidden bg-silk-warm border border-gray-100 hover:border-brand-red/30 transition-all">
            <div className="aspect-square overflow-hidden">
              <img src={resolveUrl(p.imageUrl)} alt={p.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
            </div>
            <div className="p-2">
              <p className="text-xs font-semibold text-charcoal-800 line-clamp-1">{p.title}</p>
              <p className="text-xs font-black text-brand-red">₹{p.price?.toLocaleString('en-IN')}</p>
            </div>
          </Link>
        ))}
      </div>
      <Link to={`/category/${category.toLowerCase().replace(/\s+/g, '-')}`}
        className="flex items-center gap-1 text-xs font-bold text-brand-blue mt-3 hover:underline">
        View all {category} sarees <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
