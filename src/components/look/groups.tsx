/** साझा एलिमेंट: पन्ना सिर्फ़ बताता है क्या दिखाना है, रूप थीम से आता है */
import React from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { Look } from '../../themes';
import { SIGN } from '../gold/art';
import { ZodiacWheel } from './parts';
import { FACTS, RESULTS, TILES } from './groupsTen';

/** सटे हुए खाने: दोहरी रेखा नहीं बनती */
export const CELLS = 'grid border-l border-t border-line [&>*]:border-b [&>*]:border-r [&>*]:border-line';
export const Sign: React.FC<{ rashi: number; className?: string; width?: number }> = ({ rashi, className, width = 5.5 }) => <svg viewBox="0 0 100 100" className={className} aria-hidden="true"><path d={SIGN[rashi]} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" /></svg>;

/* ------------------------------ पाँच अंग ------------------------------ */

export interface Fact { k: string; v: string; note: string; /** मिनट, कब तक */ end?: number | null }
export const Facts: React.FC<{ look: Look; items: Fact[]; from: number }> = ({ look, items, from }) => {
  const More = FACTS[look.facts];
  if (More) return <More items={items} from={from} />;
  if (look.facts === 'grid')
    return <dl className={cn(look.box === 'cell' ? CELLS : 'grid gap-2', 'grid-cols-2')}>{items.map((x, i) => <div key={x.k} className={cn('px-3 py-2.5', look.box !== 'cell' && 'rounded-2xl bg-sheet', i === 0 && items.length % 2 === 1 && 'col-span-2')}><dt className="text-[0.9375rem] text-dim">{x.k}</dt><dd className={cn('font-semibold leading-snug', i === 0 ? 'text-[1.625rem]' : 'text-lg')}>{x.v}</dd><dd className="text-[0.875rem] text-dim">{x.note}</dd></div>)}</dl>;
  if (look.facts === 'bubbles')
    return (
      <dl className="mx-auto flex max-w-[380px] flex-wrap items-center justify-center gap-2">
        {items.map((x, i) => <div key={x.k} className={cn('flex aspect-square flex-col items-center justify-center rounded-full px-3 text-center', i === 0 ? 'w-[46%] bg-solid text-solid-fg' : 'w-[31%] border border-line bg-sheet')}><dt className="text-[0.8125rem] leading-tight opacity-85">{x.k}</dt><dd className={cn('font-semibold leading-tight', i === 0 ? 'text-xl' : 'text-[0.9375rem]')}>{x.v}</dd><dd className="text-[0.75rem] leading-tight opacity-85">{x.note}</dd></div>)}
      </dl>
    );
  if (look.facts === 'gantt') {
    const to = Math.max(from + 900, ...items.map((x) => (x.end ?? 0) + 40));
    return <dl className="divide-y divide-line border-y border-line">{items.map((x) => <div key={x.k} className="flex items-center gap-3 py-1.5"><dt className="w-[4.4rem] shrink-0 text-[0.9375rem] text-dim">{x.k}</dt><dd className="relative min-h-[46px] flex-1 bg-sheet"><span aria-hidden="true" className="absolute inset-y-0 left-0 border-r-[3px] border-sun bg-tint" style={{ width: x.end ? `${Math.min(100, Math.max(8, ((x.end - from) / (to - from)) * 100))}%` : '100%' }} /><span className="relative block px-2.5 py-1 leading-snug"><strong className="block font-semibold">{x.v}</strong><span className="text-[0.875rem] text-dim">{x.note}</span></span></dd></div>)}</dl>;
  }
  if (look.facts === 'table')
    return <table className="w-full border-collapse text-left text-base">{<tbody>{items.map((x) => <tr key={x.k}><th scope="row" className="w-[4.8rem] border border-line bg-tint px-2.5 py-1.5 font-normal">{x.k}</th><td className="border border-line px-2.5 py-1.5 font-semibold">{x.v}</td><td className="border border-line px-2.5 py-1.5 text-[0.9375rem]">{x.note}</td></tr>)}</tbody>}</table>;
  return <dl className="divide-y divide-line">{items.map((x) => <div key={x.k} className="flex min-h-[44px] items-center gap-2 text-base"><dt className="w-[4.6rem] shrink-0">{x.k}</dt><dd className="min-w-0 flex-1 text-lg font-bold leading-snug">{x.v}</dd><dd className="text-[0.9375rem]">{x.note}</dd></div>)}</dl>;
};

/* ------------------------------ नतीजा ------------------------------ */

export interface ResultRow { id: string; title: string; good: boolean; lines: string[] }
export const Results: React.FC<{ look: Look; rows: ResultRow[] }> = ({ look, rows }) => {
  const More = RESULTS[look.result];
  if (More) return <More rows={rows} />;
  const color = (r: ResultRow) => (r.good ? 'text-go-lit' : 'text-stop-lit');
  const text = (r: ResultRow) => r.lines.map((l) => <p key={l}>{l}</p>);
  if (look.result === 'cells') return <div className={cn(CELLS, rows.length > 1 && 'grid-cols-2')}>{rows.map((r) => <div key={r.id} data-result={r.id} className="px-3 py-2.5 text-base leading-snug"><h3 className={cn('text-[0.9375rem] font-semibold', color(r))}>{r.title}</h3>{text(r)}</div>)}</div>;
  if (look.result === 'bubbles')
    return <div className="flex flex-col gap-2">{rows.map((r) => <div key={r.id} data-result={r.id} className="flex items-center gap-3 rounded-[30px] bg-sheet py-2 pl-2 pr-5"><span aria-hidden="true" className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-page', r.good ? 'bg-go-lit' : 'bg-stop-lit')}><svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d={r.good ? 'M5 12.500l4.500 4.500L19 7.500' : 'M12 5v8M12 18.500h.01'} /></svg></span><div className="min-w-0 text-base leading-snug"><h3 className="sr-only">{r.title}</h3>{text(r)}</div></div>)}</div>;
  if (look.result === 'rail') return <div className="flex flex-col gap-3">{rows.map((r) => <div key={r.id} data-result={r.id} className={cn('border-l-4 pl-3 text-base leading-snug', r.good ? 'border-go-lit' : 'border-stop-lit')}><h3 className={cn('font-semibold', color(r))}>{r.title}</h3>{text(r)}</div>)}</div>;
  if (look.result === 'poster') return <div className="flex flex-col gap-2.5">{rows.map((r) => <div key={r.id} data-result={r.id} className="rounded-2xl p-4 text-lg font-semibold leading-snug" style={{ backgroundColor: `var(--story-${r.good ? 4 : 3})`, color: `var(--story-${r.good ? 4 : 3}-fg)` }}><h3 className="text-2xl font-bold">{r.title}</h3>{text(r)}</div>)}</div>;
  return <div className="divide-y divide-line rounded-2xl border border-line bg-sheet">{rows.map((r) => <div key={r.id} data-result={r.id} className="flex gap-3 px-3 py-2.5"><h3 className={cn('w-[4.4rem] shrink-0 text-base font-semibold leading-snug', color(r))}>{r.title}</h3><div className="min-w-0 flex-1 text-base leading-snug">{text(r)}</div></div>)}</div>;
};

/* ------------------------------ राशि का निशान ------------------------------ */

/** बारह राशियों की पट्टी, एक भरी हुई */
const Signs: React.FC<{ fill: number | null; className?: string }> = ({ fill, className }) => <div aria-hidden="true" className={cn('grid grid-cols-12', className)}>{SIGN.map((_, i) => <span key={i} className={cn('flex aspect-square items-center justify-center', i === fill ? 'bg-solid text-solid-fg' : 'text-dim')}><Sign rashi={i} width={7} className="h-[62%] w-[62%]" /></span>)}</div>;
export const Stage: React.FC<{ look: Look; fill: number | null; size?: string; children: React.ReactNode }> = ({ look, fill, size = 'max-w-[236px]', children }) => {
  if (look.stage === 'square') return <div className="border border-line"><div className="flex min-h-[150px] flex-col items-center justify-center px-3 py-3 text-center">{children}</div><Signs fill={fill} className="divide-x divide-line border-t border-line" /></div>;
  if (look.stage === 'strip') return <div className="border-y border-line"><Signs fill={fill} /><div className="flex min-h-[120px] flex-col items-center justify-center border-t border-line px-3 py-3 text-center">{children}</div></div>;
  if (look.stage === 'orb') return <div className={cn('mx-auto flex aspect-square w-full flex-col items-center justify-center rounded-full border-[14px] border-tint bg-sheet p-6 text-center', size)}>{children}</div>;
  if (look.stage === 'frame') return <div className="border-[3px] border-double border-sun p-1.5"><div className="flex min-h-[140px] flex-col items-center justify-center border border-line px-3 py-3 text-center">{children}</div></div>;
  if (look.stage === 'arch') return <div className="mx-auto w-full max-w-[250px] rounded-b-md rounded-t-[50%_5.5rem] border-2 border-solid bg-sheet p-1.5"><div className="flex min-h-[150px] flex-col items-center justify-center rounded-b rounded-t-[50%_5rem] border border-line px-3 pb-3 pt-8 text-center">{children}</div></div>;
  if (look.stage === 'bare') return <div className="flex min-h-[120px] w-full flex-col items-start justify-center [&_svg]:h-24 [&_svg]:w-24">{children}</div>;
  if (look.stage === 'petal') return <div className={cn('mx-auto flex aspect-square w-full flex-col items-center justify-center rounded-[50%_8px_50%_8px] border-2 border-solid bg-tint p-5 text-center', size)}>{children}</div>;
  if (look.stage === 'album') return <div className={cn('relative mx-auto flex aspect-square w-full flex-col items-center justify-center overflow-hidden rounded-xl p-4 text-center [--color-sun:currentColor]', size)} style={{ backgroundColor: 'var(--story-2)', color: 'var(--story-2-fg)' }}><i aria-hidden="true" className="absolute -right-1/4 -top-1/4 aspect-square w-3/4 rounded-full border-[10px] border-current opacity-15" />{children}</div>;
  if (look.stage === 'poster') return <div className="flex min-h-[210px] flex-col items-center justify-center rounded-2xl p-5 text-center [--color-dim:currentColor] [--color-go-lit:currentColor] [--color-stop-lit:currentColor] [--color-sun:currentColor]" style={{ backgroundColor: 'var(--story-1)', color: 'var(--story-1-fg)' }}>{children}</div>;
  return <ZodiacWheel className={size} fill={fill}>{children}</ZodiacWheel>;
};

/* ------------------------------ विद्याओं के बटन ------------------------------ */

export interface Tile { id: string; label: string; note?: string; icon: React.ReactNode | null }
export const Tiles: React.FC<{ look: Look; items: Tile[]; onPick: (id: string) => void; /** चुना हुआ */ on?: string }> = ({ look, items, onPick, on }) => {
  const More = TILES[look.tile];
  if (More) return <More items={items} onPick={onPick} on={on} />;
  const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sun';
  const words = (x: Tile) => <span className="min-w-0">{x.label}{x.note && <span className="block text-[0.875rem] font-normal opacity-80">{x.note}</span>}</span>;
  const press = (x: Tile) => ({ key: x.id, type: 'button' as const, onClick: () => onPick(x.id) });
  const odd = items.length % 2 === 1;
  switch (look.tile) {
    case 'cell':
      return <div data-cells className={cn(CELLS, items.length === 1 ? 'grid-cols-1' : 'grid-cols-3 md:grid-cols-4')}>{items.map((x) => { const { key, ...p } = press(x); return <button key={key} {...p} className={cn('flex min-h-[82px] flex-col items-start justify-between gap-2 bg-page p-2.5 text-left text-[0.9375rem] font-medium leading-tight', ring)}><span className="text-sun">{x.icon}</span>{words(x)}</button>; })}</div>;
    case 'circle':
      return <div className="grid grid-cols-4 gap-x-1 gap-y-3 md:grid-cols-6">{items.map((x) => { const { key, ...p } = press(x); return <button key={key} {...p} className={cn('flex flex-col items-center gap-1.5 rounded-2xl text-center text-[0.875rem] font-medium leading-tight', ring)}><span className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-tint text-sun">{x.icon ?? <span className="text-xl font-semibold">{x.label.charAt(0)}</span>}</span>{words(x)}</button>; })}</div>;
    case 'line':
      return <div className="grid border-t border-line md:grid-cols-2 md:gap-x-6">{items.map((x) => { const { key, ...p } = press(x); return <button key={key} {...p} className={cn('flex min-h-[48px] items-center gap-3 border-b border-line py-1.5 text-left text-base font-medium leading-tight', ring)}><span className="w-6 text-sun">{x.icon}</span><span className="min-w-0 flex-1">{words(x)}</span><ChevronRight className="h-5 w-5 text-dim" aria-hidden="true" /></button>; })}</div>;
    case 'ruled':
      return <div className={cn(CELLS, items.length === 1 ? 'grid-cols-1' : 'grid-cols-2 md:grid-cols-3', 'bg-sheet text-text')}>{items.map((x, i) => { const { key, ...p } = press(x); return <button key={key} {...p} className={cn('flex min-h-[48px] items-center gap-2.5 px-2.5 py-1.5 text-left text-base leading-tight', odd && i === items.length - 1 && 'max-md:col-span-2', ring)}><span className="text-sun">{x.icon}</span>{words(x)}</button>; })}</div>;
    case 'poster':
      return <div className="grid grid-cols-2 gap-2 md:grid-cols-3">{items.map((x, i) => { const { key, ...p } = press(x); const n = [1, 2, 4, 3, 5][i % 5]; return <button key={key} {...p} style={{ backgroundColor: `var(--story-${n})`, color: `var(--story-${n}-fg)` }} className={cn('flex min-h-[92px] flex-col justify-between gap-2 rounded-2xl p-3 text-left text-lg font-bold leading-tight', odd && i === items.length - 1 && 'max-md:col-span-2', ring)}>{x.icon}{words(x)}</button>; })}</div>;
    case 'mosaic': {
      // पंक्तियाँ बारी-बारी 2, 3, 2 खानों की; आख़िरी पंक्ति हमेशा पूरी भरे
      const spans: number[] = [];
      for (let left = items.length, row = 0; left > 0; row++) {
        const pattern = [[4, 2], [2, 2, 2], [2, 4], [3, 3]][row % 4];
        const take = left === 1 ? [6] : left === 2 ? [3, 3] : left === 4 && pattern.length === 3 ? [3, 3] : pattern;
        spans.push(...take);
        left -= take.length;
      }
      const skin = ['bg-solid text-solid-fg', 'bg-tint text-text', 'bg-sheet text-text', 'bg-sheet text-text', 'bg-text text-page', 'bg-tint text-text', 'bg-sheet text-text'];
      return <div className="grid grid-cols-6 gap-2">{items.map((x, i) => { const { key, ...p } = press(x); return <button key={key} {...p} style={{ gridColumn: `span ${spans[i]}` }} className={cn('flex min-h-[88px] flex-col items-start justify-between gap-2 rounded-[20px] p-3 text-left text-base font-semibold leading-tight', ring, skin[i % 7])}>{x.icon}{words(x)}</button>; })}</div>;
    }
    case 'chip':
      return <div className="flex flex-wrap gap-2">{items.map((x) => { const { key, ...p } = press(x); return <button key={key} {...p} className={cn('inline-flex min-h-[46px] items-center gap-2 rounded-[18px] rounded-br-[4px] border border-line bg-tint px-3.5 text-left text-base font-medium leading-tight text-text [&_svg]:h-5 [&_svg]:w-5 [&_svg]:text-sun', ring)}>{x.icon}{words(x)}</button>; })}</div>;
    case 'arch':
      return <div className={cn('grid gap-2', items.length === 1 ? 'mx-auto max-w-[160px] grid-cols-1' : items.length === 2 || items.length === 4 ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-3 md:grid-cols-5')}>{items.map((x) => { const { key, ...p } = press(x); return <button key={key} {...p} className={cn('flex min-h-[104px] flex-col items-center justify-end gap-1.5 rounded-b-md rounded-t-[50%_2.6rem] border border-line bg-sheet px-1.5 pb-2.5 pt-5 text-center text-[0.9375rem] font-medium leading-tight text-text [&_svg]:text-sun', ring)}>{x.icon}{words(x)}</button>; })}</div>;
    default:
      return null;
  }
};
