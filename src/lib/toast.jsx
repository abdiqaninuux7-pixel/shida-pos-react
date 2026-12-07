import { createContext, useCallback, useContext, useState } from 'react';
import { playBeep } from './sound';

const ToastCtx = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setItems((list) => [...list, { id, message: String(message || ''), type }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), type === 'error' ? 4500 : 3000);
    if (type === 'error') playBeep('error');
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div id="toast-container" className="fixed bottom-6 right-6 z-[200] flex flex-col gap-2 pointer-events-none">
        {items.map((t) => (
          <div key={t.id} className={`p-3 rounded-2xl text-xs font-bold shadow-xl max-w-sm ${t.type === 'error' ? 'bg-rose-600 text-white' : t.type === 'warning' ? 'bg-amber-500 text-black' : 'bg-gold-600 text-black'}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
