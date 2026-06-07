// useHaptics.js — Section D10: haptic feedback
import { useCallback } from 'react';

async function vibrate(style) {
  try {
    const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
    if (style === 'light')   return Haptics.impact({ style: ImpactStyle.Light });
    if (style === 'medium')  return Haptics.impact({ style: ImpactStyle.Medium });
    if (style === 'heavy')   return Haptics.impact({ style: ImpactStyle.Heavy });
    if (style === 'error')   return Haptics.notification({ type: NotificationType.Error });
    if (style === 'success') return Haptics.notification({ type: NotificationType.Success });
  } catch {
    // Fallback: Web Vibration API
    if ('vibrate' in navigator) {
      const durations = { light: 10, medium: 30, heavy: 60, error: [50, 30, 50], success: 20 };
      navigator.vibrate(durations[style] || 10);
    }
  }
}

export function useHaptics() {
  const light   = useCallback(() => vibrate('light'),   []);
  const medium  = useCallback(() => vibrate('medium'),  []);
  const heavy   = useCallback(() => vibrate('heavy'),   []);
  const error   = useCallback(() => vibrate('error'),   []);
  const success = useCallback(() => vibrate('success'), []);
  return { light, medium, heavy, error, success };
}
