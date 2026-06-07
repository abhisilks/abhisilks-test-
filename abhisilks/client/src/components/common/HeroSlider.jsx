// Full-screen Cinematic Hero Slider
// Ken Burns zoom, crossfade, autoplay with progress bar, swipe support, multi-image/video
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import API from '../../api/axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

function resolveUrl(url) {
  if (!url) return '';
  if (url.startsWith('http') || url.startsWith('blob:') || url.startsWith('data:')) return url;
  return `${API_BASE}${url}`;
}

const DEFAULT_SLIDES = [
  {
    _id: 'default-1',
    title: 'Handloom',
    titleAccent: 'Heritage',
    subtitle: "India's finest handwoven sarees — straight from the weaver's loom to your doorstep.",
    badge: '✦ New Season Arrivals',
    ctaText: 'Shop Collections',
    bgColor: '#1E2028',
    mediaUrl: '',
    mediaUrls: [],
    linkType: 'none',
    linkValue: '',
  },
];

const AUTOPLAY_MS = 6000;

export default function HeroSlider({ onCategorySelect }) {
  const navigate          = useNavigate();
  const [slides, setSlides]       = useState(DEFAULT_SLIDES);
  const [current, setCurrent]     = useState(0);
  const [progress, setProgress]   = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [mediaIdx, setMediaIdx]   = useState(0); // for multi-image per slide
  const intervalRef   = useRef(null);
  const progressRef   = useRef(null);
  const progressStart = useRef(null);
  const touchStart    = useRef(null);
  const containerRef  = useRef(null);

  useEffect(() => {
    API.get('/slides')
      .then(({ data }) => { if (data && data.length > 0) setSlides(data); })
      .catch(() => {});
  }, []);

  const goTo = useCallback((idx) => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setProgress(0);
    setMediaIdx(0);
    progressStart.current = null;
    setTimeout(() => {
      setCurrent(idx);
      setIsTransitioning(false);
    }, 500);
  }, [isTransitioning]);

  const next = useCallback(() => goTo((current + 1) % slides.length), [current, slides.length, goTo]);
  const prev = useCallback(() => goTo((current - 1 + slides.length) % slides.length), [current, slides.length, goTo]);

  // Autoplay + progress bar
  useEffect(() => {
    if (slides.length <= 1) return;
    progressStart.current = Date.now();

    const tick = () => {
      const elapsed = Date.now() - (progressStart.current || Date.now());
      const pct = Math.min((elapsed / AUTOPLAY_MS) * 100, 100);
      setProgress(pct);
      if (elapsed >= AUTOPLAY_MS) {
        next();
        return;
      }
      progressRef.current = requestAnimationFrame(tick);
    };
    progressRef.current = requestAnimationFrame(tick);
    return () => { if (progressRef.current) cancelAnimationFrame(progressRef.current); };
  }, [current, slides.length, next]);

  // Touch / swipe
  const handleTouchStart = (e) => { touchStart.current = e.touches[0].clientX; };
  const handleTouchEnd   = (e) => {
    if (touchStart.current === null) return;
    const diff = touchStart.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) { diff > 0 ? next() : prev(); }
    touchStart.current = null;
  };

  const handleCTA = (slide) => {
    if (slide.linkType === 'category' && slide.linkValue) {
      navigate(`/category/${encodeURIComponent(slide.linkValue)}`);
    } else if (slide.linkType === 'product' && slide.linkValue) {
      navigate(`/product/${slide.linkValue}`);
    } else if (slide.linkType === 'url' && slide.linkValue) {
      window.open(slide.linkValue, '_blank');
    } else {
      navigate('/');
    }
  };

  const slide = slides[current] || DEFAULT_SLIDES[0];
  const allMedia = [
    slide.mediaUrl || slide.imageUrl,
    ...(slide.mediaUrls || []),
  ].filter(Boolean).map(resolveUrl);
  const primaryMedia = allMedia[mediaIdx] || '';
  const isVideo = primaryMedia && (primaryMedia.includes('.mp4') || primaryMedia.includes('.webm') || slide.mediaType === 'video');

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden"
      style={{ height: 'min(90vh, 680px)', minHeight: 380 }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background layers — Ken Burns zoom */}
      {slides.map((s, i) => {
        const media = resolveUrl(s.mediaUrl || s.imageUrl || '');
        const isVid  = media && (media.includes('.mp4') || media.includes('.webm') || s.mediaType === 'video');
        return (
          <div key={s._id}
            className="absolute inset-0 transition-opacity duration-700"
            style={{ opacity: i === current ? 1 : 0, zIndex: i === current ? 1 : 0 }}>

            {/* BG colour */}
            <div className="absolute inset-0" style={{ background: s.bgColor || '#1E2028' }} />

            {/* Media */}
            {media && !isVid && (
              <img
                src={media} alt={s.title}
                className="absolute inset-0 w-full h-full object-cover"
                style={{
                  animation: i === current ? 'kenBurns 8s ease-out forwards' : 'none',
                  opacity: 0.85,
                }}
                onError={e => { e.target.style.display = 'none'; }}
              />
            )}
            {media && isVid && (
              <video
                src={media} autoPlay muted loop playsInline
                className="absolute inset-0 w-full h-full object-cover"
                style={{ opacity: 0.7 }}
              />
            )}

            {/* Cinematic gradient overlay */}
            <div className="absolute inset-0"
              style={{
                background: 'linear-gradient(105deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0.10) 100%)',
              }}
            />
          </div>
        );
      })}

      {/* Content — always on top */}
      <div className="absolute inset-0 z-10 flex items-center">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-16 w-full">
          <div className="max-w-xl"
            style={{
              animation: 'slideUp 0.7s ease-out both',
              animationDelay: '0.1s',
            }}>

            {slide.badge && (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold mb-4 sm:mb-5"
                style={{ background: 'rgba(212,161,82,0.25)', color: '#F4C464', border: '1px solid rgba(212,161,82,0.4)', backdropFilter: 'blur(8px)' }}>
                {slide.badge}
              </div>
            )}

            <h1 className="font-display font-black text-white leading-none mb-2"
              style={{ fontSize: 'clamp(2.5rem, 7vw, 5rem)', textShadow: '0 2px 20px rgba(0,0,0,0.3)' }}>
              {slide.title}{' '}
              {slide.titleAccent && (
                <span style={{
                  background: 'linear-gradient(135deg,#F4C464,#E8272A)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}>
                  {slide.titleAccent}
                </span>
              )}
            </h1>

            {slide.subtitle && (
              <p className="text-white/80 text-base sm:text-lg leading-relaxed mb-6 sm:mb-8 max-w-md"
                style={{ textShadow: '0 1px 8px rgba(0,0,0,0.3)' }}>
                {slide.subtitle}
              </p>
            )}

            <button
              onClick={() => handleCTA(slide)}
              className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl font-bold text-base transition-all active:scale-95 hover:scale-[1.03] shadow-2xl"
              style={{ background: 'linear-gradient(135deg,#E8272A,#F47920)', color: 'white' }}>
              {slide.ctaText || 'Shop Collections'}
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            {/* Multi-image dots (per-slide) */}
            {allMedia.length > 1 && (
              <div className="flex gap-1.5 mt-5">
                {allMedia.map((_, mi) => (
                  <button key={mi} onClick={() => setMediaIdx(mi)}
                    className="rounded-full transition-all"
                    style={{
                      width: mi === mediaIdx ? 20 : 6,
                      height: 6,
                      background: mi === mediaIdx ? '#F4C464' : 'rgba(255,255,255,0.4)',
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Prev / Next arrows */}
      {slides.length > 1 && (
        <>
          <button onClick={prev}
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all active:scale-90 hover:scale-105"
            style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.2)' }}>
            <ChevronLeft className="w-5 h-5 text-white" />
          </button>
          <button onClick={next}
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all active:scale-90 hover:scale-105"
            style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.2)' }}>
            <ChevronRight className="w-5 h-5 text-white" />
          </button>
        </>
      )}

      {/* Slide dots + progress bar */}
      {slides.length > 1 && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {slides.map((_, i) => (
            <button key={i} onClick={() => goTo(i)}
              className="relative rounded-full overflow-hidden transition-all"
              style={{
                width: i === current ? 32 : 8,
                height: 8,
                background: i === current ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.3)',
              }}>
              {i === current && (
                <div className="absolute inset-y-0 left-0 rounded-full"
                  style={{ width: `${progress}%`, background: 'white', transition: 'width 0.1s linear' }}
                />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Ken Burns + slide-up CSS */}
      <style>{`
        @keyframes kenBurns {
          0%   { transform: scale(1.08); }
          100% { transform: scale(1.0); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(28px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
