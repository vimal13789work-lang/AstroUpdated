import React from 'react';

export type StatusBadgeVariant = 'good' | 'caution' | 'bad' | 'neutral';

interface StatusBadgeProps {
  variant: StatusBadgeVariant;
  label: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ variant, label, className = '' }) => {
  let bgClass = 'bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700';
  let iconName = 'info';

  switch (variant) {
    case 'good':
      bgClass = 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
      iconName = 'check_circle';
      break;
    case 'caution':
      bgClass = 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
      iconName = 'warning';
      break;
    case 'bad':
      bgClass = 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800';
      iconName = 'cancel';
      break;
    case 'neutral':
    default:
      bgClass = 'bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-300 border border-stone-200 dark:border-stone-700';
      iconName = 'radio_button_unchecked';
      break;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium tracking-tight ${bgClass} ${className}`}>
      <span className="material-symbols-outlined text-sm shrink-0" aria-hidden="true">
        {iconName}
      </span>
      <span>{label}</span>
    </span>
  );
};
