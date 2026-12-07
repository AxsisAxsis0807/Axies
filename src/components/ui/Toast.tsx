import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Check } from 'lucide-react';

interface ToastItem {
  id: number;
  message: string;
}

interface ToastValue {
  push: (message: string) => void;
}

const ToastContext = createContext<ToastValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);
  const timers = useRef(new Map<number, number>());

  const push = useCallback((message: string) => {
    counter.current += 1;
    const id = counter.current;
    setItems((prev) => [...prev.slice(-2), { id, message }]);
    const timer = window.setTimeout(() => {
      timers.current.delete(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
    timers.current.set(id, timer);
    // At most three visible toasts; cancel timers for evicted entries as well.
    for (const [key, timeout] of timers.current) {
      if (key <= id - 3) { window.clearTimeout(timeout); timers.current.delete(key); }
    }
  }, []);

  useEffect(() => {
    const current = timers.current;
    return () => { current.forEach((timer) => window.clearTimeout(timer)); current.clear(); };
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="animate-rise-in flex max-w-sm items-center gap-2 rounded-control border border-line bg-card px-3 py-2 text-sm text-ink shadow-lg"
          >
            <Check size={15} aria-hidden="true" style={{ color: 'var(--c-success)' }} />
            <span>{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast must be used inside ToastProvider');
  return value;
}
