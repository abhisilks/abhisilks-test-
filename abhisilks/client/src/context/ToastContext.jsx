import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: <CheckCircle className="w-4 h-4 text-brand-green" />,
  error:   <XCircle    className="w-4 h-4 text-brand-red"   />,
  warning: <AlertCircle className="w-4 h-4 text-brand-orange"/>,
  info:    <Info       className="w-4 h-4 text-brand-blue"  />,
};

const BORDERS = {
  success: '#39B54A',
  error:   '#E8272A',
  warning: '#F47920',
  info:    '#0071BC',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success', duration = 3200) => {
    const id = Date.now() + Math.random();
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), duration);
  }, []);

  const remove = useCallback((id) => setToasts(p => p.filter(t => t.id !== id)), []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id}
            className="toast-enter flex items-center gap-3 bg-white rounded-2xl shadow-card-lg px-4 py-3 pointer-events-auto border-l-4 min-w-[280px] max-w-sm"
            style={{ borderLeftColor: BORDERS[t.type] || BORDERS.info }}>
            {ICONS[t.type] || ICONS.info}
            <span className="text-sm font-semibold text-charcoal-800 flex-1 leading-snug">{t.message}</span>
            <button onClick={() => remove(t.id)} className="text-gray-300 hover:text-gray-500 transition-colors shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be inside ToastProvider');
  return ctx;
};
