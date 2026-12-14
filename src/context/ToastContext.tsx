import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
  durationMs: number;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ToastOptions {
  tone?: ToastTone;
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  showToast: (message: string, options?: ToastTone | ToastOptions) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pausedId, setPausedId] = useState<string | null>(null);
  const timersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t) {
      window.clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const scheduleDismiss = useCallback((id: string, ms: number) => {
    const existing = timersRef.current.get(id);
    if (existing) window.clearTimeout(existing);
    const timer = window.setTimeout(() => {
      timersRef.current.delete(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, ms);
    timersRef.current.set(id, timer);
  }, []);

  const showToast = useCallback(
    (message: string, options?: ToastTone | ToastOptions) => {
      const normalized: ToastOptions =
        typeof options === 'string' ? { tone: options } : (options ?? {});
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const tone: ToastTone = normalized.tone ?? 'info';
      const durationMs = normalized.durationMs ?? (tone === 'error' ? 4600 : 3400);

      setToasts((prev) => [
        ...prev.slice(-2),
        {
          id,
          message,
          tone,
          durationMs,
          actionLabel: normalized.actionLabel,
          onAction: normalized.onAction,
        },
      ]);

      scheduleDismiss(id, durationMs);
    },
    [scheduleDismiss]
  );

  const value = useMemo(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="false"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-md pointer-events-none print:hidden"
        >
          {toasts.map((toast) => {
            const iconName =
              toast.tone === 'success'
                ? 'check_circle'
                : toast.tone === 'warning'
                  ? 'warning'
                  : toast.tone === 'error'
                    ? 'error'
                    : 'info';
            const iconClass =
              toast.tone === 'success'
                ? 'text-emerald-700 dark:text-emerald-400'
                : toast.tone === 'warning'
                  ? 'text-amber-700 dark:text-amber-300'
                  : toast.tone === 'error'
                    ? 'text-light-error dark:text-dark-error'
                    : 'text-light-primary dark:text-dark-primary';
            const barClass =
              toast.tone === 'success'
                ? 'bg-emerald-600 dark:bg-emerald-400'
                : toast.tone === 'warning'
                  ? 'bg-amber-600 dark:bg-amber-400'
                  : toast.tone === 'error'
                    ? 'bg-light-error dark:bg-dark-error'
                    : 'bg-light-primary dark:bg-dark-primary';

            return (
              <div
                key={toast.id}
                role={toast.tone === 'error' || toast.tone === 'warning' ? 'alert' : 'status'}
                onMouseEnter={() => {
                  setPausedId(toast.id);
                  const t = timersRef.current.get(toast.id);
                  if (t) {
                    window.clearTimeout(t);
                    timersRef.current.delete(toast.id);
                  }
                }}
                onMouseLeave={() => {
                  setPausedId((curr) => (curr === toast.id ? null : curr));
                  scheduleDismiss(toast.id, 1800);
                }}
                className="pointer-events-auto astropi-fade-in relative overflow-hidden rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-lg px-3.5 py-2.5 flex items-center justify-between gap-3 text-body-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[16px] shrink-0 ${iconClass}`}
                    aria-hidden="true"
                  >
                    {iconName}
                  </span>
                  <span className="font-medium leading-snug">{toast.message}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {toast.actionLabel && toast.onAction && (
                    <button
                      type="button"
                      onClick={() => {
                        toast.onAction?.();
                        dismissToast(toast.id);
                      }}
                      className="font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
                    >
                      {toast.actionLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => dismissToast(toast.id)}
                    aria-label="Dismiss notification"
                    className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface p-0.5 rounded transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
                <span
                  aria-hidden="true"
                  className={`astropi-toast-bar absolute bottom-0 left-0 right-0 h-[2px] opacity-70 ${barClass}`}
                  style={{
                    animationDuration: `${toast.durationMs}ms`,
                    animationPlayState: pausedId === toast.id ? 'paused' : 'running',
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      showToast: () => {},
      dismissToast: () => {},
    };
  }
  return ctx;
}
