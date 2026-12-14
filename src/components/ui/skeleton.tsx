import * as React from 'react';
import { cn } from '../../lib/utils';

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'animate-pulse motion-reduce:animate-none rounded-xl bg-gradient-to-r from-orange-100/80 via-amber-100/60 to-rose-100/70 dark:from-indigo-950/80 dark:via-slate-800/70 dark:to-violet-950/70',
        className
      )}
      {...props}
    />
  );
}

function WorkspaceLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading workspace"
      className="flex flex-col gap-4 py-2 astropi-fade-in"
    >
      <span className="sr-only">Loading AstroPI workspace…</span>
      {/* 7-day strip shimmer */}
      <div className="rounded-2xl border border-border/70 bg-card/80 p-3.5 flex flex-col gap-2.5">
        <Skeleton className="h-4 w-44" />
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, idx) => (
            <Skeleton key={idx} className="h-20 rounded-xl" />
          ))}
        </div>
      </div>
      {/* Hero + KPI Bento shimmer */}
      <div className="rounded-2xl border border-border/70 bg-card/80 p-5 flex flex-col gap-3">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-7 w-72 max-w-full" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      </div>
      {/* 2-column Bento workspace shimmer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    </div>
  );
}

export { Skeleton, WorkspaceLoadingFallback };
