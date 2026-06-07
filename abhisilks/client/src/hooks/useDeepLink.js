// useDeepLink.js — Section A6: handle Android App Links
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export function useDeepLink() {
  const navigate = useNavigate();

  useEffect(() => {
    // Capacitor deep link listener
    let listener;
    async function setup() {
      try {
        const { App } = await import('@capacitor/app');
        listener = await App.addListener('appUrlOpen', ({ url }) => {
          const path = new URL(url).pathname;
          if (path) navigate(path);
        });
      } catch {
        // Not running in Capacitor — ignore
      }
    }
    setup();
    return () => listener?.remove?.();
  }, [navigate]);
}
