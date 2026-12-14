import React, { useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/utils';
import { triggerHaptic } from '../../lib/uxEnhancements';

export type MotionSubTabAccent =
  | 'amber'
  | 'emerald'
  | 'indigo'
  | 'rose'
  | 'cyan'
  | 'fuchsia';

export interface MotionSubTabItem<T extends string = string> {
  id: T;
  label: string;
  shortLabel?: string;
  icon?: string;
  iconNode?: React.ReactNode;
  badge?: string | number;
  title?: string;
}

interface MotionSubTabBarProps<T extends string = string> {
  layoutId: string;
  ariaLabel: string;
  items: MotionSubTabItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  accent?: MotionSubTabAccent;
  className?: string;
  size?: 'sm' | 'md';
  /** Optional tone variant: 'glass' (default light/dark card) or 'hero' (on vibrant dark/gradient hero) */
  tone?: 'glass' | 'hero';
}

const ACCENT_GRADIENTS: Record<MotionSubTabAccent, string> = {
  amber:
    'from-amber-500 via-orange-500 to-rose-500 shadow-orange-500/30',
  emerald:
    'from-emerald-500 via-teal-500 to-cyan-500 shadow-emerald-500/30',
  indigo:
    'from-indigo-600 via-violet-600 to-purple-600 shadow-indigo-500/30',
  rose:
    'from-rose-500 via-pink-600 to-orange-500 shadow-rose-500/30',
  cyan:
    'from-sky-500 via-blue-600 to-indigo-600 shadow-sky-500/30',
  fuchsia:
    'from-fuchsia-600 via-purple-600 to-amber-500 shadow-fuchsia-500/30',
};

const CONTAINER_BORDERS: Record<MotionSubTabAccent, string> = {
  amber: 'border-orange-200/80 dark:border-amber-500/25',
  emerald: 'border-emerald-200/80 dark:border-emerald-500/25',
  indigo: 'border-indigo-200/80 dark:border-indigo-500/25',
  rose: 'border-rose-200/80 dark:border-rose-500/25',
  cyan: 'border-sky-200/80 dark:border-sky-500/25',
  fuchsia: 'border-fuchsia-200/80 dark:border-fuchsia-500/25',
};

/**
 * HeroUI + Mantine-inspired spring-gliding segmented sub-tab navigation bar.
 * - Spring-animated active capsule powered by Motion (MIT)
 * - Automatic reduced-motion respect
 * - Full WAI-ARIA tablist keyboard navigation (ArrowLeft / ArrowRight / Home / End)
 * - Touch-friendly horizontal swipe rail on mobile/tablet, crisp pill bar on desktop
 */
export function MotionSubTabBar<T extends string = string>({
  layoutId,
  ariaLabel,
  items,
  activeId,
  onSelect,
  accent = 'amber',
  className,
  size = 'md',
  tone = 'glass',
}: MotionSubTabBarProps<T>) {
  const prefersReducedMotion = useReducedMotion();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (items.length <= 1) return;
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % items.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + items.length) % items.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = items.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      const target = items[nextIdx];
      triggerHaptic('light');
      onSelect(target.id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const isHero = tone === 'hero';
  const activeGrad = ACCENT_GRADIENTS[accent];

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'relative flex items-center gap-1 p-1.5 rounded-2xl overflow-x-auto no-scrollbar overscroll-x-contain max-w-full',
        isHero
          ? 'bg-black/20 backdrop-blur-md border border-white/20'
          : cn(
              'bg-white/85 dark:bg-[#131730]/90 backdrop-blur-md border shadow-xs',
              CONTAINER_BORDERS[accent]
            ),
        className
      )}
    >
      {items.map((item, idx) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            title={item.title || item.label}
            onClick={() => {
              if (item.id !== activeId) {
                triggerHaptic('light');
                onSelect(item.id);
              }
            }}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'relative inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold whitespace-nowrap shrink-0 select-none transition-colors focus-visible:outline-none focus-visible:ring-2',
              size === 'sm' ? 'min-h-[34px] px-3 py-1.5 text-xs' : 'min-h-[38px] px-3.5 py-2 text-xs sm:text-[13px]',
              isHero
                ? 'focus-visible:ring-white/80'
                : 'focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60',
              active
                ? isHero
                  ? 'text-slate-950'
                  : 'text-white'
                : isHero
                  ? 'text-white/85 hover:text-white hover:bg-white/10'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low/80 dark:hover:bg-dark-surface-container/70'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 460, damping: 34, mass: 0.85 }
                }
                aria-hidden="true"
                className={cn(
                  'absolute inset-0 rounded-xl shadow-md',
                  isHero
                    ? 'bg-white shadow-black/20'
                    : cn('bg-gradient-to-r', activeGrad)
                )}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {item.iconNode ? (
                <span className="shrink-0" aria-hidden="true">
                  {item.iconNode}
                </span>
              ) : item.icon ? (
                <span
                  className={cn(
                    'material-symbols-outlined shrink-0',
                    size === 'sm' ? 'text-[15px]' : 'text-[16px]'
                  )}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
              ) : null}
              <span className="sm:hidden">{item.shortLabel || item.label}</span>
              <span className="hidden sm:inline">{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={cn(
                    'inline-flex items-center justify-center px-1.5 py-0.5 rounded-md font-mono tabular-nums text-[10px] font-bold leading-none',
                    active
                      ? isHero
                        ? 'bg-slate-900/10 text-slate-900'
                        : 'bg-white/25 text-white'
                      : isHero
                        ? 'bg-white/15 text-white'
                        : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
