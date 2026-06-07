import { useEffect, useRef, useState } from 'react';

export function useSwipeGesture(ref, { onSwipeLeft, onSwipeRight, threshold = 100 } = {}) {
  const startX   = useRef(null);
  const [deltaX, setDeltaX] = useState(0);

  const isSwipingLeft  = deltaX < -20;
  const isSwipingRight = deltaX >  20;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    function onTouchStart(e) {
      startX.current = e.touches[0].clientX;
      setDeltaX(0);
    }

    function onTouchMove(e) {
      if (startX.current === null) return;
      const dx = e.touches[0].clientX - startX.current;
      setDeltaX(dx);
    }

    function onTouchEnd() {
      if (startX.current === null) return;
      if (deltaX > threshold && onSwipeRight) onSwipeRight();
      else if (deltaX < -threshold && onSwipeLeft) onSwipeLeft();
      startX.current = null;
      // Spring back
      setDeltaX(0);
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove',  onTouchMove,  { passive: true });
    el.addEventListener('touchend',   onTouchEnd);

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove',  onTouchMove);
      el.removeEventListener('touchend',   onTouchEnd);
    };
  }, [ref, onSwipeLeft, onSwipeRight, threshold, deltaX]);

  return { isSwipingLeft, isSwipingRight, deltaX };
}
