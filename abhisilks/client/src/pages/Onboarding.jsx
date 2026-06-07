// Onboarding.jsx — Section D1: first-launch slides
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SLIDES = [
  {
    icon: '🌿',
    title: 'Handcrafted by Master Weavers',
    body: 'Every saree is handwoven by artisans who have perfected their craft over generations.',
  },
  {
    icon: '✨',
    title: 'GI-Tagged & Authentic',
    body: 'Our sarees carry Geographical Indication tags — your guarantee of genuine handloom quality.',
  },
  {
    icon: '👗',
    title: 'See It On You',
    body: 'Use our virtual try-on to see exactly how a saree looks on you before you buy.',
  },
  {
    icon: '🚚',
    title: 'Free Delivery Across India',
    body: 'Free shipping on every order. Delivered in 5–8 business days. Easy returns with video protection.',
  },
];

export default function Onboarding({ onDone }) {
  const [slide, setSlide] = useState(0);
  const navigate = useNavigate();

  function finish() {
    localStorage.setItem('abhisilks_onboarded', '1');
    if (onDone) onDone();
    else navigate('/');
  }

  function next() {
    if (slide < SLIDES.length - 1) setSlide(s => s + 1);
    else finish();
  }

  const s = SLIDES[slide];

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col items-center justify-between p-8 pb-12">
      {/* Skip */}
      <button
        onClick={finish}
        className="self-end text-sm text-gray-400 font-medium py-2 px-4"
      >
        Skip
      </button>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 max-w-xs">
        <div className="text-7xl">{s.icon}</div>
        <h2 className="text-2xl font-bold text-gray-800 font-display">{s.title}</h2>
        <p className="text-gray-500 leading-relaxed">{s.body}</p>
      </div>

      {/* Dots */}
      <div className="flex gap-2 mb-8">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => setSlide(i)}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === slide ? 'w-6 bg-brand-red' : 'w-2 bg-gray-200'
            }`}
          />
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={next}
        className="w-full max-w-xs py-4 rounded-2xl font-semibold text-white text-lg"
        style={{ background: 'linear-gradient(135deg, #E8272A, #F47920)' }}
      >
        {slide < SLIDES.length - 1 ? 'Next' : 'Get Started'}
      </button>
    </div>
  );
}
