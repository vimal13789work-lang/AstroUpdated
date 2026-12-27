/** src/themes की थीमों के साझा चित्र और टुकड़े। रंग सिर्फ़ --app-* से, इसलिए हर नई थीम में अपने आप ठीक। */
import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import type { Span } from '../../lib/simpleDay';
import { cn } from '../../lib/utils';
import { SIGN } from '../gold/art';

export const useLook = () => useAppSettings().look;
export const LOOK_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun';

const at = (r: number, deg: number) => { const a = (deg * Math.PI) / 180; return `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`; };
const arc = (r: number, a: number, b: number) => `M${at(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${at(r, b)}`;
/** 24 घंटे की घड़ी: दोपहर 12 ऊपर, आधी रात नीचे */
const clockAngle = (minute: number) => minute / 4 + 180;
const [OUT, IN, DAY] = [152, 122, 104];
const SPOKES = Array.from({ length: 12 }, (_, i) => `M${at(OUT, i * 30 - 15)}L${at(IN, i * 30 - 15)}`).join('');
const TICKS = Array.from({ length: 72 }, (_, i) => `M${at(IN, i * 5)}L${at(i % 6 ? 119 : 115, i * 5)}`).join('');

export interface DayRing { rise: number; set: number; bad: readonly Span[]; good: readonly Span[]; now: number | null }

/** बारह राशियों का चक्र; fill = भरी हुई राशि, mine = उजली राशि, day = अंदर दिन की पट्टी */
export const ZodiacWheel: React.FC<{ fill?: number | null; mine?: number | null; day?: DayRing; label?: string; className?: string; children: React.ReactNode }> = ({ fill = null, mine = null, day, label, className, children }) => {
  const spans = (list: readonly Span[], color: string) => list.filter((s) => s.start < 1440 && s.end > 0).map((s) => <path key={`${color}${s.start}`} d={arc(DAY, clockAngle(Math.max(0, s.start)), clockAngle(Math.min(1439, s.end)))} stroke={color} />);
  return (
    <div data-wheel className={cn('relative mx-auto aspect-square w-full', className)}>
      <svg viewBox="-162 -162 324 324" className="block h-full w-full" fill="none" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
        <circle r="160" fill="var(--app-card)" />
        <g stroke="var(--app-sun)" strokeOpacity="0.55">
          <circle r="160" />
          <circle r="156" strokeWidth="2.5" strokeDasharray="0.8 6" />
          <circle r={IN} />
          <path d={SPOKES} />
          <path d={TICKS} strokeWidth="0.8" />
        </g>
        {fill !== null && <path d={`M${at(OUT, fill * 30 - 15)}A${OUT} ${OUT} 0 0 1 ${at(OUT, fill * 30 + 15)}L${at(IN, fill * 30 + 15)}A${IN} ${IN} 0 0 0 ${at(IN, fill * 30 - 15)}Z`} fill="var(--app-sun)" />}
        {SIGN.map((d, i) => (
          <g key={i} transform={`translate(${at(137.5, i * 30)}) scale(0.23) translate(-50 -50)`}>
            <path d={d} stroke={i === fill ? 'var(--app-sun-fg)' : i === mine ? 'var(--app-text)' : 'var(--app-sun)'} strokeWidth={i === mine ? 9 : 7} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
        {day && (
          <>
            <g strokeWidth="7">
              <circle r={DAY} stroke="var(--app-tint)" />
              <path d={arc(DAY, clockAngle(day.rise), clockAngle(day.set))} stroke="var(--app-dim)" strokeOpacity="0.45" />
              {spans(day.bad, 'var(--color-stop-lit)')}
              {spans(day.good, 'var(--color-go-lit)')}
            </g>
            {day.now !== null && <circle r="8" transform={`translate(${at(DAY, clockAngle(day.now))})`} fill="var(--app-text)" stroke="var(--app-card)" strokeWidth="3" />}
          </>
        )}
      </svg>
      <div className="absolute inset-[21%] flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
};

/** छोटा गोल माप: from-to 24 घंटे की घड़ी पर, या part = 0 से 1 */
export const RingTile: React.FC<{ big: string; name: string; note: string; color: string; span?: Span | null; part?: number; onClick: () => void }> = ({ big, name, note, color, span, part, onClick }) => (
  <button type="button" onClick={onClick} className={cn('flex min-w-0 flex-col items-center rounded-2xl border border-line bg-sheet px-1 pb-2 pt-2.5 text-center text-text', LOOK_RING)}>
    <svg viewBox="-30 -30 60 60" className="h-16 w-16" aria-hidden="true">
      <circle r="26" fill="none" stroke="var(--app-tint)" strokeWidth="4" />
      {(span || part !== undefined) && <path d={span ? arc(26, clockAngle(span.start), clockAngle(Math.min(1439, span.end))) : arc(26, 0, Math.min(0.999, part!) * 360)} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />}
      <text y="5" textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--app-text)">{big}</text>
    </svg>
    <strong className="mt-1 text-[0.9375rem] font-semibold leading-tight">{name}</strong>
    <span className="text-[0.875rem] leading-tight text-dim">{note}</span>
  </button>
);

export const LookHeading: React.FC<{ children: React.ReactNode; hint?: string; as?: 'h1' | 'h2' }> = ({ children, hint, as: Tag = 'h2' }) => (
  <div className="flex items-baseline justify-between gap-3 pt-1.5">
    <Tag className="text-xl font-semibold leading-snug text-text">{children}</Tag>
    {hint && <span className="shrink-0 text-[0.9375rem] text-dim">{hint}</span>}
  </div>
);

/** दिन चुनने की पट्टी, चुना हुआ भरा हुआ */
export function Segments<T extends string | number>({ items, value, onChange, label, attr }: { items: { id: T; label: React.ReactNode }[]; value: T; onChange: (id: T) => void; label: string; attr?: string }) {
  return (
    <div role="group" data-pills="" aria-label={label} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }} className="grid rounded-2xl border border-line bg-sheet p-[3px]">
      {items.map((x) => (
        <button key={x.id} type="button" aria-pressed={x.id === value} {...(attr ? { [attr]: x.id } : {})} onClick={() => onChange(x.id)} className={cn('min-h-[44px] min-w-0 rounded-xl px-0.5 text-[0.9375rem] leading-tight', LOOK_RING, x.id === value ? 'bg-solid font-semibold text-solid-fg' : 'font-medium text-dim')}>{x.label}</button>
      ))}
    </div>
  );
}
