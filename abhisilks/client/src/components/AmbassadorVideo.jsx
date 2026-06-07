// client/src/components/AmbassadorVideo.jsx
// Plays ambassador reel — checks consent status, never plays unapproved content.
import React, { useState } from 'react';
import { Play, Lock, AlertTriangle } from 'lucide-react';

export default function AmbassadorVideo({ videoUrl, thumbnailUrl, isApproved = false, title = '' }) {
  const [playing, setPlaying] = useState(false);

  // Never render unapproved ambassador content (C-2)
  if (!isApproved) {
    return (
      <div className="rounded-2xl bg-gray-100 border-2 border-dashed border-gray-200 p-6 flex flex-col items-center gap-3 text-center">
        <Lock className="w-8 h-8 text-gray-300" />
        <p className="text-sm font-semibold text-gray-400">Ambassador content pending approval</p>
        <p className="text-xs text-gray-300">Both owner and mom's consent required before display</p>
      </div>
    );
  }

  if (!videoUrl) {
    return (
      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
        <p className="text-sm text-amber-700">No video available for this campaign.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden bg-black relative group">
      {!playing ? (
        <>
          {thumbnailUrl && (
            <img src={thumbnailUrl} alt={title} className="w-full h-full object-cover" />
          )}
          <button onClick={() => setPlaying(true)}
            className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
            <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
              <Play className="w-6 h-6 text-charcoal-900 ml-1" />
            </div>
          </button>
          {title && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
              <p className="text-white font-bold text-sm">{title}</p>
            </div>
          )}
        </>
      ) : (
        <video src={videoUrl} controls autoPlay className="w-full" />
      )}
    </div>
  );
}
