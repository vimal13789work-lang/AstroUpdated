import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

export type ToastTone = 'info' | 'success' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  showToast: (
    message: string,
    options?: {
      tone?: ToastTone;
      durationMs?: number;
      actionLabel?: string;
      onAction?: () => void;
    }
  ) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t) {
      window.clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (
      message: string,
      options?: {
        tone?: ToastTone;
        durationMs?: number;
        actionLabel?: string;
        onAction?: () => void;
      }
    ) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const tone: ToastTone = options?.tone ?? 'info';
      const durationMs = options?.durationMs ?? 3200;

      setToasts((prev) => [
        ...prev.slice(-2),
        {
          id,
          message,
          tone,
          actionLabel: options?.actionLabel,
          onAction: options?.onAction,
        },
      ]);

      const timer = window.setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    []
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
          aria-atomic="true"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-md pointer-events-none print:hidden"
        >
          {toasts.map((toast) => {
            const glyph =
              toast.tone === 'success' ? '●' : toast.tone === 'warning' ? '▲' : '◆';
            const glyphClass =
              toast.tone === 'success'
                ? 'text-emerald-700 dark:text-emerald-400'
                : toast.tone === 'warning'
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-light-primary dark:text-dark-primary';

            return (
              <div
                key={toast.id}
                role="status"
                className="pointer-events-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-lg px-3.5 py-2.5 flex items-center justify-between gap-3 text-body-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`text-[11px] shrink-0 ${glyphClass}`} aria-hidden="true">
                    {glyph}
                  </span>
                  <span className="truncate font-medium">{toast.message}</span>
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
                    className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface p-0.5"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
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
