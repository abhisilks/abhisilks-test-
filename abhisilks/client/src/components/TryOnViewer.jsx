// client/src/components/TryOnViewer.jsx
// Renders try-on result with before/after comparison slider.
import React, { useState, useRef, useCallback } from 'react';
import { Download, Share2, SlidersHorizontal } from 'lucide-react';
import resolveUrl from '../utils/imageUrl';

export default function TryOnViewer({ resultUrl, originalPhoto, productTitle }) {
  const [sliderPos, setSliderPos]   = useState(50);
  const [showSlider, setShowSlider] = useState(false);
  const containerRef = useRef(null);

  const handleSlide = useCallback((e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x    = (e.touches?.[0]?.clientX || e.clientX) - rect.left;
    const pct  = Math.min(Math.max((x / rect.width) * 100, 0), 100);
    setSliderPos(pct);
  }, []);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href     = resolveUrl(resultUrl);
    a.download = `abhisilks-tryon-${Date.now()}.png`;
    a.click();
  };

  const handleShare = async () => {
    if (!navigator.share) return alert('Sharing not supported on this browser');
    try {
      await navigator.share({ title: `AbhiSilks — ${productTitle}`, text: 'Check out how this saree looks on me!', url: window.location.href });
    } catch {}
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-card overflow-hidden">
      {/* Result image */}
      <div ref={containerRef} className="relative h-80 overflow-hidden bg-gray-50 cursor-col-resize select-none"
        onMouseMove={showSlider ? handleSlide : undefined}
        onTouchMove={showSlider ? handleSlide : undefined}>
        {/* Result */}
        <img src={resolveUrl(resultUrl)} alt="Try-on result" className="absolute inset-0 w-full h-full object-contain" />

        {/* Before/after slider */}
        {showSlider && originalPhoto && (
          <>
            <div className="absolute inset-0 overflow-hidden" style={{ width: `${sliderPos}%` }}>
              <img src={originalPhoto} alt="Original" className="absolute inset-0 w-full h-full object-contain" style={{ width: `${100 / (sliderPos / 100)}%`, maxWidth: 'none' }} />
            </div>
            <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg" style={{ left: `${sliderPos}%` }}>
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white shadow-lg flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4 text-gray-600" />
              </div>
            </div>
            <div className="absolute top-3 left-3 badge bg-black/60 text-white text-xs">Before</div>
            <div className="absolute top-3 right-3 badge bg-black/60 text-white text-xs">After</div>
          </>
        )}
      </div>

      {/* Controls */}
      <div className="p-4 space-y-3">
        <p className="text-center text-sm font-bold text-charcoal-700">✨ {productTitle}</p>

        <div className="flex gap-3">
          {originalPhoto && (
            <button onClick={() => setShowSlider(s => !s)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold border-2 transition-all ${showSlider ? 'border-brand-red bg-red-50 text-brand-red' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
              <SlidersHorizontal className="w-4 h-4" />
              {showSlider ? 'Hide Comparison' : 'Compare Before/After'}
            </button>
          )}
          <button onClick={handleDownload}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border-2 border-gray-200 text-gray-600 hover:border-gray-300 transition-all">
            <Download className="w-4 h-4" />
          </button>
          <button onClick={handleShare}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border-2 border-gray-200 text-gray-600 hover:border-gray-300 transition-all">
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
