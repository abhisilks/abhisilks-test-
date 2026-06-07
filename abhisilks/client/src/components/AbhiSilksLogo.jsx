import React from 'react';

// Inline SVG logo matching the real AbhiSilks brand — rainbow multicolor text
// with a graceful woman-in-saree silhouette
export default function AbhiSilksLogo({ size = 'md', white = false }) {
  const sizes = {
    sm: { h: 32, textSize: 16, subSize: 7 },
    md: { h: 44, textSize: 22, subSize: 9 },
    lg: { h: 60, textSize: 30, subSize: 11 },
  };
  const s = sizes[size] || sizes.md;

  if (white) {
    return (
      <div className="flex items-center gap-2" style={{ height: s.h }}>
        <svg width={s.h * 0.7} height={s.h} viewBox="0 0 44 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Saree woman silhouette – simplified */}
          <ellipse cx="22" cy="12" rx="8" ry="8" fill="rgba(255,255,255,0.9)" />
          <path d="M10 22 Q14 18 22 20 Q30 18 34 22 L36 55 Q26 58 22 56 Q18 58 8 55 Z" fill="rgba(255,255,255,0.7)" />
          <path d="M22 20 Q30 24 36 22 Q40 30 38 42 Q34 38 28 36 Z" fill="rgba(255,255,255,0.5)" />
        </svg>
        <div>
          <div style={{ fontSize: s.textSize, fontFamily: "'Playfair Display',serif", fontWeight: 700, color: 'white', lineHeight: 1 }}>
            ABHI SILKS
          </div>
          <div style={{ fontSize: s.subSize, fontFamily: "'Cormorant Garamond','Playfair Display',serif", fontStyle: 'italic', color: 'rgba(255,255,255,0.85)', letterSpacing: '0.05em' }}>
            Fashion &amp; Elegance
          </div>
        </div>
      </div>
    );
  }

  // Full color rainbow version
  const COLORS = ['#E8272A','#F47920','#FFC20E','#39B54A','#0071BC','#8B2FC9','#EC008C'];
  const letters = ['A','B','H','I',' ','S','I','L','K','S'];

  return (
    <div className="flex items-center gap-2" style={{ height: s.h }}>
      {/* Saree woman icon */}
      <svg width={s.h * 0.65} height={s.h} viewBox="0 0 42 62" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
        {/* Head */}
        <circle cx="21" cy="9" r="7" fill="#F4A460" />
        {/* Hair */}
        <path d="M14 9 Q14 3 21 2 Q28 3 28 9 Q24 6 21 7 Q18 6 14 9Z" fill="#4A3728" />
        {/* Saree body */}
        <path d="M11 20 Q15 17 21 18 Q27 17 31 20 L33 54 Q26 58 21 56 Q16 58 9 54 Z" fill="#EC008C" />
        {/* Saree pallu/drape */}
        <path d="M21 18 Q29 22 33 20 Q37 28 36 40 Q31 36 26 34 Z" fill="#E8272A" />
        {/* Blouse area */}
        <path d="M14 18 Q21 22 28 18 L29 26 Q21 28 13 26 Z" fill="#0071BC" />
        {/* Border decoration lines */}
        <path d="M9 52 Q21 56 33 52" stroke="#FFC20E" strokeWidth="1.5" fill="none" />
        <path d="M10 48 Q21 52 32 48" stroke="#39B54A" strokeWidth="1" fill="none" />
        {/* Feet */}
        <ellipse cx="17" cy="57" rx="4" ry="2" fill="#F4A460" />
        <ellipse cx="25" cy="57" rx="4" ry="2" fill="#F4A460" />
      </svg>

      {/* Text */}
      <div>
        <div style={{ display: 'flex', lineHeight: 1, marginBottom: 1 }}>
          {letters.map((l, i) => (
            l === ' ' ? <span key={i} style={{ width: s.textSize * 0.3 }} /> :
            <span
              key={i}
              style={{
                fontSize: s.textSize,
                fontFamily: "'Playfair Display',Georgia,serif",
                fontWeight: 800,
                color: COLORS[i % COLORS.length],
                lineHeight: 1,
              }}
            >{l}</span>
          ))}
          <span style={{ fontSize: s.subSize, verticalAlign: 'super', color: '#6b7280', marginLeft: 2 }}>™</span>
        </div>
        <div style={{
          fontSize: s.subSize,
          fontFamily: "'Cormorant Garamond','Playfair Display',serif",
          fontStyle: 'italic',
          color: '#EC008C',
          letterSpacing: '0.08em',
          paddingLeft: 2,
        }}>
          Fashion &amp; Elegance
        </div>
      </div>
    </div>
  );
}
