// client/src/components/OfflineBanner.jsx
import React from 'react';
import { WifiOff } from 'lucide-react';
import useNetwork from '../hooks/useNetwork';

export default function OfflineBanner() {
  const { isOnline } = useNetwork();
  if (isOnline) return null;
  return (
    <div className="fixed top-0 inset-x-0 z-50 bg-gray-900 text-white text-xs font-semibold flex items-center justify-center gap-2 py-2 px-4">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      You're offline — showing cached content
    </div>
  );
}
