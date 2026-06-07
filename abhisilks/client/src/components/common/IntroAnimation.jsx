import React, { useEffect, useState } from 'react';

export default function IntroAnimation({ onDone }) {
  const [phase, setPhase] = useState('in'); // 'in' | 'hold' | 'out' | 'done'

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('hold'), 100);
    const t2 = setTimeout(() => setPhase('out'), 2200);
    const t3 = setTimeout(() => {
      setPhase('done');
      onDone?.();
    }, 2800);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);

  if (phase === 'done') return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{
        background: '#0D0D12',
        opacity: phase === 'out' ? 0 : 1,
        transition: phase === 'out' ? 'opacity 0.6s ease-in-out' : 'none',
        pointerEvents: phase === 'out' ? 'none' : 'all',
      }}
    >
      {/* Soft glow orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/3 w-64 h-64 rounded-full opacity-20 blur-3xl animate-float"
          style={{ background: 'radial-gradient(circle, #E8272A, transparent)' }} />
        <div className="absolute bottom-1/3 right-1/3 w-48 h-48 rounded-full opacity-15 blur-3xl animate-float"
          style={{ background: 'radial-gradient(circle, #0071BC, transparent)', animationDelay: '0.5s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, #8B2FC9, transparent)' }} />
      </div>

      {/* Logo */}
      <div
        className="relative flex flex-col items-center gap-4"
        style={{
          opacity: phase === 'in' ? 0 : 1,
          transform: phase === 'in' ? 'scale(0.6)' : phase === 'out' ? 'scale(1.1)' : 'scale(1)',
          transition: 'opacity 0.5s ease-out, transform 0.5s cubic-bezier(0.34,1.56,0.64,1)',
        }}
      >
        {/* Rainbow ring */}
        <div
          className="w-24 h-24 rounded-full flex items-center justify-center shadow-2xl"
          style={{
            background: 'linear-gradient(135deg,#E8272A,#F47920,#FFC20E,#39B54A,#0071BC,#8B2FC9)',
            padding: '3px',
          }}
        >
          <div className="w-full h-full rounded-full bg-[#0D0D12] flex items-center justify-center">
            <span
              className="font-display font-black text-4xl"
              style={{
                background: 'linear-gradient(135deg,#E8272A,#F47920,#FFC20E,#39B54A,#0071BC,#8B2FC9)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              A
            </span>
          </div>
        </div>

        {/* Brand name */}
        <div className="text-center">
          <h1
            className="font-display font-black text-3xl tracking-widest"
            style={{
              background: 'linear-gradient(90deg,#E8272A,#F47920,#FFC20E,#39B54A,#0071BC,#8B2FC9)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            AbhiSilks
          </h1>
          <p className="text-white/40 text-xs tracking-[0.35em] uppercase mt-1 font-medium">
            Fashion &amp; Elegance
          </p>
        </div>

        {/* Shimmer bar */}
        <div
          className="w-32 h-0.5 rounded-full overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.1)' }}
        >
          <div
            className="h-full rounded-full"
            style={{
              background: 'linear-gradient(90deg,#E8272A,#F47920,#FFC20E,#39B54A,#0071BC,#8B2FC9)',
              width: phase === 'hold' ? '100%' : '0%',
              transition: 'width 1.8s ease-out',
            }}
          />
        </div>
      </div>
    </div>
  );
}
