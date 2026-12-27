/** नई स्क्रीनों के छोटे टुकड़े। रंग src/index.css के --app-* से आते हैं, इसलिए थीम बदलते ही सब बदल जाते हैं। */
import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import type { Span } from '../../lib/simpleDay';
import type { RuleTone } from '../../lib/bookRules';
import { cn } from '../../lib/utils';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../ui';
import { featureIcon, hasFeatureIcon } from './featureIcons';
import { Tiles } from '../look/groups';

export function useSay() {
  const { languageMode, numeralStyle } = useAppSettings();
  const isEn = languageMode === 'en';
  return {
    isEn,
    say: (hi: string, en: string) => (isEn ? en : hi),
    num: (v: string | number) => formatDigits(v, numeralStyle),
  };
}

const FOCUS = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { look?: 'solid' | 'sun' | 'soft' | 'white' | 'ink' };
const LOOK: Record<NonNullable<BtnProps['look']>, string> = {
  solid: 'bg-solid text-solid-fg',
  sun: 'bg-sun text-sun-fg',
  soft: 'border border-line bg-tint text-text',
  white: 'bg-white text-stop-deep',
  ink: 'border border-white/20 bg-ink-soft text-white',
};
export const BigButton: React.FC<BtnProps> = ({ look = 'solid', className, children, ...rest }) => (
  <button type="button" className={cn('w-full min-h-[52px] rounded-xl px-5 text-lg font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform motion-reduce:transition-none', LOOK[look], FOCUS, className)} {...rest}>
    {children}
  </button>
);

/** एक पंक्ति में 2-5 गोल विकल्प */
export function Pills<T extends string>({ items, value, onChange, label, onInk = false, onSheet = false }: { items: { id: T; label: string }[]; value: T; onChange: (id: T) => void; label: string; onInk?: boolean; onSheet?: boolean }) {
  return (
    <div role="group" data-pills={onInk ? 'ink' : ''} aria-label={label} className={cn('flex gap-1 rounded-2xl border p-1', onInk ? 'border-white/20 bg-white/10' : onSheet ? 'border-line bg-tint' : 'border-line bg-sheet')}>
      {items.map((x) => {
        const on = x.id === value;
        return (
          <button
            key={x.id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              triggerHaptic('light');
              onChange(x.id);
            }}
            className={cn('flex-1 min-w-0 min-h-[44px] rounded-xl px-2 text-base', FOCUS, on ? (onInk ? 'bg-white text-ink font-bold' : 'bg-solid text-solid-fg font-bold') : onInk ? 'text-white font-medium' : 'text-dim font-medium')}
          >
            {x.label}
          </button>
        );
      })}
    </div>
  );
}

export const Panel: React.FC<React.HTMLAttributes<HTMLElement> & { title?: string }> = ({ title, className, children, ...rest }) => (
  <section className={cn('rounded-2xl border border-line bg-sheet text-text px-4 py-3.5', className)} {...rest}>
    {title && <h2 className="mb-1 text-xl font-bold leading-snug">{title}</h2>}
    {children}
  </section>
);

const TONE_WORD: Record<RuleTone, readonly [string, string, string]> = {
  good: ['अच्छा', 'Good', 'bg-go-soft text-go-text'],
  mixed: ['मिला-जुला', 'Mixed', 'bg-tint text-text'],
  care: ['संभलें', 'Careful', 'bg-stop-soft text-stop-text'],
};
export const ToneTag: React.FC<{ tone: RuleTone }> = ({ tone }) => {
  const { isEn } = useSay();
  const { look } = useAppSettings();
  const [hi, en, color] = TONE_WORD[tone];
  if (look) return <span className={cn('shrink-0 text-right text-[0.9375rem] font-semibold leading-tight', tone === 'good' ? 'text-go-lit' : tone === 'care' ? 'text-stop-lit' : 'text-dim')}>{isEn ? en : hi}</span>;
  return <span className={cn('shrink-0 min-w-[68px] rounded-md px-2.5 py-1 text-center text-[0.9375rem] leading-tight font-bold', color)}>{isEn ? en : hi}</span>;
};

/** बड़े बटनों की जाली: विद्याएँ, कैलेंडर, पाठ */
export const TileGrid: React.FC<{ items: { id: string; label: string; note?: string }[]; onPick: (id: string) => void; color?: string; cols?: 2 | 3 }> = ({ items, onPick, color = 'border-line bg-sheet text-text', cols = 3 }) => {
  const { look } = useAppSettings();
  if (look && look.tile !== 'row') return <Tiles look={look} onPick={onPick} items={items.map((x) => ({ ...x, icon: hasFeatureIcon(x.id) ? React.createElement(featureIcon(x.id), { className: 'h-6 w-6 shrink-0', strokeWidth: 1.6, 'aria-hidden': true }) : null }))} />;
  return look ? (
  <div className={cn('grid gap-2', items.length === 1 ? 'grid-cols-1' : items.length === 3 && items.every((x) => x.label.length <= 7) ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4')}>
    {items.map((x) => (
      <button key={x.id} type="button" onClick={() => onPick(x.id)} className={cn('flex min-h-[48px] min-w-0 items-center gap-2.5 rounded-2xl border px-2.5 py-2 text-left text-base font-medium leading-tight active:scale-[0.98] transition-transform motion-reduce:transition-none', items.length % 2 === 1 && !(items.length === 3 && items.every((y) => y.label.length <= 7)) && 'max-md:last:col-span-2', color, FOCUS)}>
        {hasFeatureIcon(x.id) && React.createElement(featureIcon(x.id), { className: 'h-[21px] w-[21px] shrink-0 text-sun', strokeWidth: 1.6, 'aria-hidden': true })}
        <span className="min-w-0">{x.label}{x.note && <span className="block text-[0.875rem] font-normal text-dim">{x.note}</span>}</span>
      </button>
    ))}
  </div>
) : (
  <div className={cn('grid gap-2', items.length === 1 ? 'grid-cols-1' : cols === 3 ? 'grid-cols-3 md:grid-cols-4' : 'grid-cols-2 md:grid-cols-3')}>
    {items.map((x) => (
      <button key={x.id} type="button" onClick={() => onPick(x.id)} className={cn('min-h-[84px] rounded-xl border px-2 py-2.5 gap-1.5 text-base leading-tight font-semibold flex flex-col items-center justify-center text-center active:scale-[0.97] transition-transform motion-reduce:transition-none', color, FOCUS)}>
        {hasFeatureIcon(x.id) && React.createElement(featureIcon(x.id), { className: 'h-6 w-6 shrink-0', strokeWidth: 1.8, 'aria-hidden': true })}
        <span>{x.label}</span>
        {x.note && <span className="text-sm font-medium">{x.note}</span>}
      </button>
    ))}
  </div>
);
};

/** सूची की पंक्ति: बाएँ नाम, दाएँ हाल, तीर */
export const Row: React.FC<{ label: string; value?: string; onClick: () => void }> = ({ label, value, onClick }) => (
  <button type="button" onClick={onClick} className={cn('w-full min-h-[54px] flex items-center gap-2 text-left text-text', FOCUS)}>
    <span className="flex-1 min-w-0 text-lg font-semibold leading-snug">{label}</span>
    {value && <span className="max-w-[45%] truncate text-base">{value}</span>}
    <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
  </button>
);

export const BackButton: React.FC<{ onClick: () => void; className?: string }> = ({ onClick, className }) => {
  const { say } = useSay();
  return (
    <button type="button" onClick={onClick} aria-label={say('वापस', 'Back')} className={cn('h-11 w-11 -ml-3 shrink-0 inline-flex items-center justify-center rounded-full', FOCUS, className)}>
      <ChevronLeft className="h-7 w-7" aria-hidden="true" />
    </button>
  );
};

/** नीचे से खुलने वाली पर्ची */
export const BottomSheet: React.FC<{ open: boolean; onClose: () => void; title: string; hint?: string; children: React.ReactNode }> = ({ open, onClose, title, hint, children }) => (
  <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
    <SheetContent side="bottom" className="mx-auto max-w-[640px] bg-sheet text-text overflow-y-auto overscroll-contain" {...(hint ? {} : { 'aria-describedby': undefined })}>
      <SheetTitle className="pr-12 text-2xl leading-snug font-bold text-text">{title}</SheetTitle>
      {hint && <SheetDescription className="text-base text-text">{hint}</SheetDescription>}
      {children}
    </SheetContent>
  </Sheet>
);

/* ------------------------------ सूरज का रास्ता ------------------------------ */

const [CX, CY, R] = [175, 172, 150];
const point = (part: number): [number, number] => {
  const a = Math.PI * Math.min(1, Math.max(0, part));
  return [CX - R * Math.cos(a), CY - R * Math.sin(a)];
};

/** दिन का आधा गोला: गहरे हिस्से टालने के, पीले हिस्से अच्छे, गोल निशान अभी का समय */
export const SunArc: React.FC<{
  from: number;
  to: number;
  bad: readonly Span[];
  good?: readonly Span[];
  mark?: number | null;
  night?: boolean;
  badColor: string;
  label: string;
  className?: string;
  children: React.ReactNode;
}> = ({ from, to, bad, good = [], mark, night = false, badColor, label, className, children }) => {
  const part = (m: number) => (m - from) / (to - from);
  const arc = (s: Span) => {
    const [a, b] = [part(s.start), part(s.end)];
    if (b <= 0 || a >= 1) return null;
    const [x, y] = point(a);
    const [u, v] = point(b);
    return `M${x.toFixed(1)} ${y.toFixed(1)}A${R} ${R} 0 0 1 ${u.toFixed(1)} ${v.toFixed(1)}`;
  };
  const dot = mark === null || mark === undefined ? null : point(part(mark));
  return (
    <div className={cn('relative mx-auto w-full max-w-[380px]', className)}>
      <svg viewBox="0 0 350 190" className="block w-full" role="img" aria-label={label}>
        <path d={arc({ start: from, end: to })!} fill="none" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="8" strokeLinecap="round" />
        {bad.map((s) => <path key={s.start} d={arc(s) ?? ''} fill="none" stroke={badColor} strokeWidth="8" />)}
        {good.map((s) => <path key={s.start} d={arc(s) ?? ''} fill="none" stroke="var(--color-go-lit)" strokeWidth="14" />)}
        {dot && <circle cx={dot[0]} cy={dot[1]} r="14" fill={night ? '#E3E8FF' : 'var(--app-sun)'} stroke="#FFFFFF" strokeWidth="4" />}
        {dot && night && <circle cx={dot[0] + 6} cy={dot[1] - 5} r="8" fill="var(--app-ink)" />}
      </svg>
      <div className="absolute inset-x-[15%] top-[34%] flex flex-col items-center text-center">{children}</div>
    </div>
  );
};
