// client/src/components/PullToRefresh.jsx
import React, { useRef, useState, useCallback } from 'react';
import { Loader2 } from 'lucide-react';

const THRESHOLD = 72;

export default function PullToRefresh({ onRefresh, children }) {
  const [pulling, setPulling]   = useState(false);
  const [loading, setLoading]   = useState(false);
  const [offset,  setOffset]    = useState(0);
  const startY = useRef(null);

  const triggerHaptics = async () => {
    try {
      const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
      await Haptics.impact({ style: ImpactStyle.Medium });
    } catch { /* not on native */ }
  };

  const onTouchStart = useCallback((e) => {
    if (window.scrollY === 0) startY.current = e.touches[0].clientY;
  }, []);

  const onTouchMove = useCallback((e) => {
    if (startY.current === null) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy > 0 && window.scrollY === 0) {
      setOffset(Math.min(dy * 0.5, THRESHOLD + 20));
      setPulling(dy * 0.5 >= THRESHOLD);
    }
  }, []);

  const onTouchEnd = useCallback(async () => {
    if (pulling && !loading) {
      setLoading(true);
      await triggerHaptics();
      try { await onRefresh?.(); } catch {}
      setLoading(false);
    }
    startY.current = null;
    setOffset(0);
    setPulling(false);
  }, [pulling, loading, onRefresh]);

  return (
    <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
      style={{ position: 'relative' }}>
      {(offset > 10 || loading) && (
        <div className="flex items-center justify-center py-3 transition-all"
          style={{ height: loading ? 48 : offset, overflow: 'hidden' }}>
          <Loader2 className={`w-5 h-5 text-brand-violet ${(loading || pulling) ? 'animate-spin' : ''}`} />
        </div>
      )}
      {children}
    </div>
  );
}
