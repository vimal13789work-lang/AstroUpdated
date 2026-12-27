/** नीचे की परत पट्टी: छुओ तो ऑन-ऑफ, देर तक दबाओ तो सिर्फ़ वही, फिर दबाओ तो पहले जैसा। नीचे खींचो तो छिपे। */
import React, { useRef } from 'react';
import { CalendarClock, ChevronDown, ChevronUp, Eraser, Grid3x3, Home, Layers as LayersIcon, Mountain, Orbit, Sparkles, Spline, Star, Sun, SunMedium, Type, Undo2, UserRound, Waypoints } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useSay } from '../app/kit';
import type { Layers } from './draw';
import { info, type StripId } from './layers';

const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#FFC93C]';
export const LAYER_ICON: Record<StripId, React.ReactNode> = { planets: <Orbit />, naks: <Sparkles />, rashi: <Waypoints />, stars: <Star />, lines: <Spline />, me: <UserRound />, house: <Home />, panch: <CalendarClock />, year: <SunMedium />, names: <Type />, light: <Sun />, grid: <Grid3x3 />, ground: <Mountain /> };

export const LayerStrip: React.FC<{
  order: readonly StripId[]; layers: Layers; count: number; solo: StripId | null; hidden: boolean; canUndo: boolean;
  onTap: (id: StripId) => void; onSolo: (id: StripId) => void; onList: () => void; onClear: () => void; onUndo: () => void; onHide: (v: boolean) => void;
}> = ({ order, layers, count, solo, hidden, canUndo, onTap, onSolo, onList, onClear, onUndo, onHide }) => {
  const { isEn, say, num } = useSay();
  const press = useRef<{ id: StripId | null; x: number; y: number; timer: number; done: boolean } | null>(null);
  /** देर तक दबाने या खींचने के बाद वाला क्लिक नहीं गिनते */
  const skip = useRef(false);
  const down = (e: React.PointerEvent) => {
    const id = ((e.target as HTMLElement).closest('[data-layer]') as HTMLElement | null)?.dataset.layer as StripId | undefined;
    skip.current = false;
    const p = { id: id ?? null, x: e.clientX, y: e.clientY, timer: 0, done: false };
    if (id) p.timer = window.setTimeout(() => { p.done = true; skip.current = true; onSolo(id); }, 480);
    press.current = p;
  };
  const move = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || p.done) return;
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    if (Math.hypot(dx, dy) > 9) window.clearTimeout(p.timer);
    if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx) * 1.4) { p.done = true; skip.current = true; onHide(dy > 0); }
  };
  const end = () => { if (press.current) window.clearTimeout(press.current.timer); press.current = null; };
  const hands = { onPointerDown: down, onPointerMove: move, onPointerUp: end, onPointerCancel: end, onPointerLeave: end };
  const listButton = (
    <button type="button" data-layer-count onClick={() => { if (!skip.current) onList(); }} aria-label={num(say(`${count} परतें चालू। सूची खोलें`, `${count} layers on. Open the list`))} className={cn('flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.875rem] font-bold', RING)}><LayersIcon className="h-[18px] w-[18px]" aria-hidden="true" />{num(count)}</button>
  );
  if (hidden) return (
    <div data-layers-strip="hidden" {...hands} className="pointer-events-auto flex touch-none items-center rounded-full bg-[#0A1024]/75 pr-1">
      {listButton}
      <button type="button" data-strip-open onClick={() => { if (!skip.current) onHide(false); }} className={cn('flex h-11 items-center gap-1 rounded-full px-2.5 text-[0.875rem] font-semibold', RING)}>{say('परतें दिखाएँ', 'Show layers')}<ChevronUp className="h-4 w-4" aria-hidden="true" /></button>
    </div>
  );
  return (
    <div data-layers-strip="open" {...hands} onContextMenu={(e) => e.preventDefault()} className="pointer-events-auto flex w-full max-w-[640px] select-none items-center rounded-full bg-[#0A1024]/80 [-webkit-touch-callout:none]">
      {listButton}
      <div role="group" aria-label={say('परतें: छूकर चालू या बंद करें', 'Layers: tap to turn on or off')} className="flex min-w-0 flex-1 touch-pan-x items-center gap-1.5 overflow-x-auto overscroll-x-contain py-0.5 pr-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ maskImage: 'linear-gradient(90deg,transparent,#000 10px,#000 calc(100% - 22px),transparent)', paddingLeft: 8 }}>
        {canUndo && <button type="button" data-undo onClick={() => { if (!skip.current) onUndo(); }} aria-label={say('आख़िरी बदलाव वापस', 'Undo last change')} className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.1]', RING)}><Undo2 className="h-[18px] w-[18px]" aria-hidden="true" /></button>}
        {order.map((id) => {
          const l = info(id);
          const on = layers[id];
          return (
            <button key={id} type="button" data-layer={id} aria-pressed={on} onClick={() => { if (!skip.current) onTap(id); }}
              className={cn('flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[0.9375rem] leading-none transition-colors motion-reduce:transition-none [&_svg]:h-[17px] [&_svg]:w-[17px]', RING, on ? 'border-transparent font-bold text-[#0A1024]' : 'border-white/25 font-medium text-white', solo === id && 'outline outline-2 outline-offset-1 outline-[#FFC93C]')}
              style={on ? { background: l.color } : undefined}>
              {LAYER_ICON[id]}{isEn ? l.en : l.hi}
            </button>
          );
        })}
        <button type="button" data-clear onClick={() => { if (!skip.current) onClear(); }} className={cn('flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/[0.1] px-3 text-[0.9375rem] font-semibold', RING)}><Eraser className="h-[17px] w-[17px]" aria-hidden="true" />{say('सब साफ़', 'Clear all')}</button>
        <button type="button" data-strip-hide onClick={() => { if (!skip.current) onHide(true); }} aria-label={say('परत पट्टी छिपाएँ', 'Hide the layer strip')} className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.1]', RING)}><ChevronDown className="h-[18px] w-[18px]" aria-hidden="true" /></button>
      </div>
    </div>
  );
};
