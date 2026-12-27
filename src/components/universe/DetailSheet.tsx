/** नीचे की पट्टी: ऊपर खींचो तो आधी, फिर पूरी स्क्रीन तक जानकारी खुलती जाए; नीचे खींचो तो वापस पट्टी */
import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { PlanetKey } from '../../lib/vedicKundali';
import { useSay } from '../app/kit';
import { PLANET_COLOR } from '../sky/planetLook';
import type { Brief } from './about';
import type { Pick } from './draw';
import { NAK_SYMBOLS } from './symbols';

const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#FFC93C]';
export interface Head extends Brief { title: string; tail: string }

/** नाम के पास छोटा चित्र: ग्रह अपनी असली कला में, नक्षत्र का चिह्न, राशि का निशान */
const Badge: React.FC<{ pick: Pick; lit: number | null; waxing: boolean }> = ({ pick, lit, waxing }) => {
  const box = { viewBox: '-20 -20 40 40', className: 'h-11 w-11 shrink-0', 'aria-hidden': true } as const;
  if (pick.kind === 'nak') return <svg {...box}><g transform="scale(14)"><path d={NAK_SYMBOLS[pick.i].d} fill="rgba(255,201,60,.14)" stroke="#FFC93C" strokeWidth={0.13} strokeLinecap="round" strokeLinejoin="round" /></g></svg>;
  if (pick.kind === 'rashi') return <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center text-[2rem] leading-none text-[#8FE3DC]">{String.fromCodePoint(0x2648 + pick.i)}{'\uFE0E'}</span>;
  if (pick.kind === 'thing') return <svg {...box}><path d="M0-16L4-4 16 0 4 4 0 16-4 4-16 0-4-4Z" fill="#DCE6FF" /></svg>;
  const k: PlanetKey = pick.key;
  if (k === 'rahu' || k === 'ketu') return <svg {...box}><circle r="15" fill="none" stroke={PLANET_COLOR[k]} strokeWidth="2.500" strokeDasharray="5 4" /></svg>;
  const edge = lit === null ? 0 : 17 * (1 - 2 * lit);
  return <svg {...box}><circle r="17" fill={k === 'moon' ? '#F4F6FF' : PLANET_COLOR[k]} />{lit !== null && lit < 0.985 && <path d={`M0-17A17 17 0 0 0 0 17A${Math.abs(edge)} 17 0 0 ${edge > 0 ? 0 : 1} 0-17Z`} transform={waxing ? undefined : 'scale(-1 1)'} fill="#2A3150" />}</svg>;
};

const TONE = { good: 'text-[#7BE0A8]', mixed: 'text-[#FFE6A8]', care: 'text-[#FFB4A6]' };
export const DetailSheet: React.FC<{
  /** null = खुला आसमान: सिर्फ़ पट्टी, खुलती नहीं */
  pick: Pick | null; head: Head; lit: number | null; waxing: boolean;
  /** खुला है या सिर्फ़ पट्टी */
  open: boolean;
  /** नीचे के टैब दिखते हों तो बीच वाले उभार की जगह */
  lift: number;
  onOpen: () => void; onClose: () => void;
  /** पट्टी कितनी ऊँची है, ताकि बाकी बटन उसके ऊपर रहें */
  onPeek: (h: number) => void;
  /** पट्टी की आख़िरी लाइन: नज़र की ऊँचाई और दिशा */
  foot?: React.ReactNode;
  children: React.ReactNode;
}> = ({ pick, head, lit, waxing, open, lift, onOpen, onClose, onPeek, foot, children }) => {
  const { say, num } = useSay();
  const box = useRef<HTMLElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const level = useRef<0 | 1 | 2>(open ? 1 : 0);
  const drag = useRef<{ y: number; h: number; t: number; go: 'wait' | 'drag' | 'scroll'; inBody: boolean } | null>(null);
  const moved = useRef(false);
  const acts = useRef({ open, onOpen, onClose, stuck: !pick });
  acts.current = { open, onOpen, onClose, stuck: !pick };

  const sizes = useCallback(() => {
    const room = box.current?.parentElement?.clientHeight ?? 600;
    const peek = (top.current?.offsetHeight ?? 80) + lift;
    const all = peek + (body.current?.scrollHeight ?? 0);
    return { peek, half: Math.min(all, Math.max(peek + 120, Math.round(room * 0.5))), full: Math.min(all, room) };
  }, [lift]);
  const put = useCallback((h: number, soft: boolean) => {
    const el = box.current;
    if (!el) return;
    el.style.transition = soft && document.documentElement.dataset.reducedMotion !== 'true' ? 'height .24s cubic-bezier(.2,.8,.2,1)' : 'none';
    el.style.height = `${h}px`;
  }, []);
  const settle = useCallback((l: 0 | 1 | 2, soft = true) => {
    level.current = l;
    const s = sizes();
    put([s.peek, s.half, s.full][l], soft);
    if (body.current) { body.current.dataset.level = String(l); if (l < 2) body.current.scrollTop = 0; }
  }, [put, sizes]);

  const id = JSON.stringify(pick);
  // बाहर से खुला या बंद हुआ, या दूसरी चीज़ चुनी
  useLayoutEffect(() => {
    if (drag.current?.go === 'drag') return;
    settle(open ? (level.current === 2 ? 2 : 1) : 0);
  }, [open, settle]);
  useLayoutEffect(() => {
    onPeek(sizes().peek);
    if (drag.current?.go !== 'drag') settle(level.current);
  }, [id, head.main, head.care, lift]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // फ़ॉन्ट, स्क्रीन या देर से आई जानकारी से नाप बदले तो
    const watch = new ResizeObserver(() => { onPeek(sizes().peek); if (!drag.current) settle(level.current, false); });
    if (top.current) watch.observe(top.current);
    if (box.current?.parentElement) watch.observe(box.current.parentElement);
    const inner = body.current?.firstElementChild;
    if (inner) watch.observe(inner);
    return () => watch.disconnect();
  }, [settle, sizes]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- खींचना: उँगली और माउस ---- */
  useEffect(() => {
    const el = box.current!;
    const start = (y: number, target: EventTarget | null) => {
      moved.current = false;
      drag.current = { y, h: el.offsetHeight, t: performance.now(), go: 'wait', inBody: !!body.current?.contains(target as Node) };
    };
    const move = (y: number): boolean => {
      const d = drag.current;
      if (!d || d.go === 'scroll' || acts.current.stuck) return false;
      const dy = y - d.y;
      if (d.go === 'wait') {
        if (Math.abs(dy) < 6) return false;
        if (d.inBody && level.current === 2 && !((body.current?.scrollTop ?? 0) <= 0 && dy > 0)) { d.go = 'scroll'; return false; }
        d.go = 'drag';
        moved.current = true;
        // खींचते ही वही चीज़ पकड़ी रहे, फ़ोन हिलने से बदले नहीं
        if (!acts.current.open) acts.current.onOpen();
      }
      const s = sizes();
      put(Math.max(s.peek, Math.min(s.full, d.h - dy)), false);
      return true;
    };
    const end = (y: number) => {
      const d = drag.current;
      drag.current = null;
      if (!d || d.go !== 'drag') return;
      const s = sizes();
      const h = el.offsetHeight;
      const speed = (d.y - y) / Math.max(1, performance.now() - d.t);
      const spots = [s.peek, s.half, s.full] as const;
      const from = d.h <= s.peek + 4 ? 0 : d.h >= s.full - 4 ? 2 : 1;
      let to = spots.reduce((best, v, i) => (Math.abs(v - h) < Math.abs(spots[best] - h) ? i : best), 0);
      if (Math.abs(speed) > 0.45 && Math.abs(d.y - y) > 24) to = speed > 0 ? Math.max(to, Math.min(2, from + 1)) : Math.min(to, h < s.half ? 0 : Math.max(0, from - 1));
      settle(to as 0 | 1 | 2);
      if (to === 0) acts.current.onClose();
    };
    const ts = (e: TouchEvent) => { if (e.touches.length === 1) start(e.touches[0].clientY, e.target); else drag.current = null; };
    const tm = (e: TouchEvent) => { if (move(e.touches[0].clientY) && e.cancelable) e.preventDefault(); };
    const te = (e: TouchEvent) => end(e.changedTouches[0].clientY);
    const pd = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !top.current?.contains(e.target as Node)) return;
      start(e.clientY, e.target);
      const pm = (q: PointerEvent) => { move(q.clientY); };
      const pu = (q: PointerEvent) => { end(q.clientY); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); };
      window.addEventListener('pointermove', pm);
      window.addEventListener('pointerup', pu);
    };
    const wheel = (e: WheelEvent) => {
      if (acts.current.stuck) return;
      if (level.current === 2 && !(e.deltaY < 0 && (body.current?.scrollTop ?? 0) <= 0)) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) < 8 || performance.now() - last < 320) return;
      last = performance.now();
      const to = Math.max(0, Math.min(2, level.current + (e.deltaY > 0 ? 1 : -1))) as 0 | 1 | 2;
      if (to > 0 && !acts.current.open) acts.current.onOpen();
      window.requestAnimationFrame(() => { settle(to); if (to === 0) acts.current.onClose(); });
    };
    let last = 0;
    el.addEventListener('touchstart', ts, { passive: true });
    el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', te);
    el.addEventListener('touchcancel', te);
    el.addEventListener('pointerdown', pd);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('touchstart', ts);
      el.removeEventListener('touchmove', tm);
      el.removeEventListener('touchend', te);
      el.removeEventListener('touchcancel', te);
      el.removeEventListener('pointerdown', pd);
      el.removeEventListener('wheel', wheel);
    };
  }, [put, settle, sizes]);

  const word = head.tone && { good: say('अच्छा:', 'Good:'), mixed: say('मिला-जुला:', 'Mixed:'), care: say('संभलें:', 'Take care:') }[head.tone];
  return (
    <section ref={box} data-sheet={open ? 'open' : 'peek'} aria-label={head.title} className={cn('absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden border-t border-white/[0.16] text-white md:left-auto md:w-[400px] md:border-l', open ? 'bg-[#0A1024]' : 'bg-[#0A1024]/[0.88]')}>
      <div ref={top} className="relative shrink-0 touch-none pb-2 pt-3.5">
        {pick && <span aria-hidden="true" className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 bg-white/40" />}
        {!pick && <p className="px-3.5 text-[1.0625rem] font-bold leading-tight">{head.title}</p>}
        {pick && <div className="flex items-start">
          <button type="button" data-sheet-head aria-expanded={open} onClick={() => { if (moved.current) { moved.current = false; return; } if (open) { settle(level.current === 2 ? 1 : 2); } else onOpen(); }} className={cn('flex min-w-0 flex-1 items-start gap-3 px-3.5 text-left', RING)}>
            <Badge pick={pick} lit={lit} waxing={waxing} />
            <span className="min-w-0 flex-1 text-[0.875rem] leading-[1.4]">
              <span className="block"><b className="text-[1.0625rem] font-bold leading-tight">{head.title}</b>{head.tail && <span className="text-[#AEB9DE]"> {num(head.tail)}</span>}</span>
              <span data-sheet-main className="block">{head.tone && word && <b className={cn('font-bold', TONE[head.tone])}>{word} </b>}{num(head.main)}</span>
              {head.care && <span data-sheet-care className="block text-[#FFE6A8]">{num(head.care)}</span>}
            </span>
          </button>
          {open && <button type="button" onClick={() => { settle(0); onClose(); }} aria-label={say('बंद करें', 'Close')} className={cn('-mt-1 mr-1 flex h-11 w-11 shrink-0 items-center justify-center', RING)}><X className="h-5 w-5" aria-hidden="true" /></button>}
        </div>}
        {foot}
      </div>
      <div ref={body} data-sheet-body aria-hidden={!open || undefined} className="min-h-0 flex-1 overflow-y-auto overscroll-contain data-[level='0']:overflow-hidden data-[level='1']:overflow-hidden" style={lift && open ? { paddingBottom: lift } : undefined}><div>{open && children}</div></div>
    </section>
  );
};
