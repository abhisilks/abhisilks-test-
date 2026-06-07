// client/src/components/AppBadge.jsx
import React from 'react';

export default function AppBadge({ count = 0, dot = false }) {
  if (!count && !dot) return null;
  if (dot) return (
    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-brand-red border-2 border-white" />
  );
  if (count > 0) return (
    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full bg-brand-red text-white text-[10px] font-bold flex items-center justify-center px-1 border border-white">
      {count > 99 ? '99+' : count}
    </span>
  );
  return null;
}
