// client/src/hooks/useNetwork.js
import { useState, useEffect } from 'react';

export default function useNetwork() {
  const [isOnline, setIsOnline]         = useState(true);
  const [connectionType, setConnectionType] = useState('unknown');

  useEffect(() => {
    let cleanup = () => {};

    async function init() {
      try {
        const { Network } = await import('@capacitor/network');

        const status = await Network.getStatus();
        setIsOnline(status.connected);
        setConnectionType(status.connectionType);

        const { remove } = await Network.addListener('networkStatusChange', s => {
          setIsOnline(s.connected);
          setConnectionType(s.connectionType);
        });
        cleanup = remove;
      } catch {
        // Web fallback
        const onOnline  = () => setIsOnline(true);
        const onOffline = () => setIsOnline(false);
        window.addEventListener('online',  onOnline);
        window.addEventListener('offline', onOffline);
        setIsOnline(navigator.onLine);
        cleanup = () => {
          window.removeEventListener('online',  onOnline);
          window.removeEventListener('offline', onOffline);
        };
      }
    }

    init();
    return () => cleanup();
  }, []);

  return { isOnline, connectionType };
}
