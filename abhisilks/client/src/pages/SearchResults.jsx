import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Search, Mic, MicOff, X, SlidersHorizontal } from 'lucide-react';
import ProductCard from '../components/ProductCard';

const CATEGORIES = ['All', 'Silk', 'Cotton', 'Linen', 'Georgette', 'Banarasi'];
const OCCASIONS   = ['All', 'Wedding', 'Festival', 'Casual', 'Office', 'Party'];
const SORT_OPTIONS = [
  { label: 'Relevance',       value: 'relevance' },
  { label: 'Price: Low–High', value: 'price_asc' },
  { label: 'Price: High–Low', value: 'price_desc' },
  { label: 'Newest',          value: 'newest' },
];

export default function SearchResults() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const [query,    setQuery]    = useState(params.get('q') || '');
  const [results,  setResults]  = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [total,    setTotal]    = useState(0);

  const [category, setCategory] = useState(params.get('category') || 'All');
  const [occasion, setOccasion] = useState('All');
  const [sort,     setSort]     = useState('relevance');
  const [priceMax, setPriceMax] = useState(50000);
  const [showFilters, setShowFilters] = useState(false);

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');

  const search = useCallback(async (q) => {
    if (!q?.trim()) { setResults([]); setTotal(0); return; }
    setLoading(true);
    try {
      const res = await axios.get('/api/v1/search', {
        params: { q, category: category !== 'All' ? category : '', sort, maxPrice: priceMax },
      });
      const data = res.data;
      setResults(data.results || data.products || []);
      setTotal(data.total || (data.results || data.products || []).length);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [category, sort, priceMax]);

  useEffect(() => {
    const q = params.get('q') || '';
    setQuery(q);
    search(q);
  }, [params, search]);

  function handleSubmit(e) {
    e.preventDefault();
    setParams({ q: query });
  }

  function startVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.lang = 'en-IN';
    rec.interimResults = true;
    rec.onstart = () => setListening(true);
    rec.onresult = (e) => {
      const t = Array.from(e.results).map(r => r[0].transcript).join('');
      setTranscript(t);
      setQuery(t);
    };
    rec.onend = () => {
      setListening(false);
      if (transcript) setParams({ q: transcript });
    };
    rec.start();
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Search bar */}
      <div className="bg-white sticky top-0 z-10 px-4 py-3 border-b space-y-3">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 bg-gray-100 rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search sarees, silk, banarasi..."
            />
            {query && (
              <button type="button" onClick={() => { setQuery(''); setParams({}); }}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={startVoice}
            className={`p-2 rounded-xl ${listening ? 'bg-red-100' : 'bg-gray-100'}`}
          >
            {listening ? <MicOff className="w-5 h-5 text-red-500" /> : <Mic className="w-5 h-5 text-gray-500" />}
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(v => !v)}
            className="p-2 rounded-xl bg-gray-100"
          >
            <SlidersHorizontal className="w-5 h-5 text-gray-600" />
          </button>
        </form>

        {/* Category chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
          {CATEGORIES.map(c => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${category === c ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-600 border-gray-200'}`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Expanded filters */}
        {showFilters && (
          <div className="space-y-3 pt-1">
            <div>
              <p className="text-xs text-gray-500 mb-1">Sort by</p>
              <div className="flex gap-2 flex-wrap">
                {SORT_OPTIONS.map(o => (
                  <button
                    key={o.value}
                    onClick={() => setSort(o.value)}
                    className={`text-xs px-3 py-1 rounded-full border ${sort === o.value ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-200 text-gray-600'}`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Max price: ₹{priceMax.toLocaleString('en-IN')}</p>
              <input
                type="range" min={500} max={100000} step={500}
                value={priceMax}
                onChange={e => setPriceMax(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Occasion</p>
              <div className="flex gap-2 flex-wrap">
                {OCCASIONS.map(o => (
                  <button
                    key={o}
                    onClick={() => setOccasion(o)}
                    className={`text-xs px-3 py-1 rounded-full border ${occasion === o ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-200 text-gray-600'}`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="p-4">
        {query && !loading && (
          <p className="text-sm text-gray-500 mb-3">
            {total} result{total !== 1 ? 's' : ''} for "<span className="font-medium text-gray-800">{query}</span>"
          </p>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : results.length === 0 && query ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
            <Search className="w-12 h-12 text-gray-200" />
            <p className="text-gray-600 font-medium">No results for "{query}"</p>
            <p className="text-gray-400 text-sm">Try different words or browse categories</p>
            <button onClick={() => navigate('/')} className="mt-2 bg-orange-500 text-white px-5 py-2 rounded-xl text-sm font-semibold">
              Browse All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {results.map(p => <ProductCard key={p._id} product={p} />)}
          </div>
        )}

        {!query && !loading && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Search className="w-12 h-12 text-gray-200" />
            <p className="text-gray-400 text-sm">Search for silk sarees, fabrics, occasions…</p>
          </div>
        )}
      </div>
    </div>
  );
}
