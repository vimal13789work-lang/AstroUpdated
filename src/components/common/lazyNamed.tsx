import React, { Suspense, lazy } from 'react';

/**
 * Lazy-loads a named-export component in its own chunk and wraps it in Suspense,
 * so it can be used exactly like the original component (same name, same props).
 * Keeps heavy below-the-fold widgets (charts etc.) out of the first page load.
 */
export function lazyNamed<T extends React.ComponentType<any>>(
  loader: () => Promise<T>,
  fallback: React.ReactNode = null
): T {
  const Lazy = lazy(async () => ({ default: await loader() }));
  const Wrapped = (props: React.ComponentProps<T>) => (
    <Suspense fallback={fallback}>
      <Lazy {...props} />
    </Suspense>
  );
  return Wrapped as unknown as T;
}

/** Calm placeholder with fixed height so the page does not jump while a card loads. */
export const CardLoadingPlaceholder: React.FC<{ minHeight?: number }> = ({ minHeight = 180 }) => (
  <div
    aria-hidden="true"
    className="w-full rounded-2xl border border-border/60 bg-muted/40 animate-pulse motion-reduce:animate-none"
    style={{ minHeight }}
  />
);
