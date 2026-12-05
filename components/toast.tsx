"use client";

import { AnimatePresence, m } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

interface ToastInput {
  message: string;
  action?: { label: string; onClick: () => void };
  duration?: number;
}
interface ToastItem extends ToastInput {
  id: number;
}

const ToastContext = createContext<{ show: (t: ToastInput) => void }>({ show: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

/** One toast at a time, 4 s, announced through a polite live region (CLAUDE.md §6–7). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const [announce, setAnnounce] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);

  const show = useCallback((t: ToastInput) => {
    counter.current += 1;
    setToast({ ...t, id: counter.current });
    setAnnounce(t.message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), toast.duration ?? 4000);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [toast]);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div aria-live="polite" role="status" className="sr-only">
        {announce}
      </div>
      <div className="pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-4 bottom-safe-toast">
        <AnimatePresence>
          {toast && (
            <m.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto flex w-full max-w-[600px] items-center gap-3 rounded-card bg-fg py-2 pl-4 pr-2 text-meta text-bg shadow-float"
              data-testid="toast"
            >
              <span className="flex-1 py-2">{toast.message}</span>
              {toast.action && (
                <button
                  type="button"
                  className="min-h-11 rounded-lg px-3 font-semibold text-[#c7c4ff] underline-offset-2 hover:underline dark:text-[#4338ca]"
                  onClick={() => {
                    toast.action?.onClick();
                    setToast(null);
                  }}
                >
                  {toast.action.label}
                </button>
              )}
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
