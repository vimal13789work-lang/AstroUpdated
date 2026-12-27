/** स्क्रीन पर ही समय की पट्टी: खिसकाओ, आसमान घूमे */
import React, { useRef } from 'react';
import { CalendarDays, Pause, Play, RotateCcw } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useSay } from '../app/kit';

const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC93C]';
const BTN = cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', RING);
/** एक घंटा कितने पिक्सेल */
const HOUR = 72;
export const TimeStrip: React.FC<{ ms: number; offset: number; label: string; hour: (t: number) => string; playing: boolean; moved: boolean; onTime: (t: number) => void; onPlay: () => void; onNow: () => void; onMore: () => void }> = ({ ms, offset, label, hour, playing, moved, onTime, onPlay, onNow, onMore }) => {
  const { say } = useSay();
  const drag = useRef<{ x: number; ms: number } | null>(null);
  const HR = 3600000;
  const local = ms + offset;
  const first = Math.floor(local / HR) - 4;
  return (
    <div data-strip className="pointer-events-auto flex w-full max-w-[480px] items-center rounded-full bg-[#0A1024]/70 px-0.5">
      <button type="button" data-strip-play onClick={onPlay} aria-label={playing ? say('समय रोकें', 'Stop time') : say('समय चलाएँ', 'Run time')} className={BTN}>{playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}</button>
      <div
        role="slider"
        tabIndex={0}
        aria-label={say('समय', 'Time')}
        aria-valuemin={0}
        aria-valuemax={1439}
        aria-valuenow={Math.floor((((local % 86400000) + 86400000) % 86400000) / 60000)}
        aria-valuetext={label}
        className={cn('relative h-12 min-w-0 flex-1 cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing', RING)}
        style={{ maskImage: 'linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent)' }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, ms }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (drag.current) onTime(Math.round((drag.current.ms - ((e.clientX - drag.current.x) / HOUR) * HR) / 60000) * 60000); }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onKeyDown={(e) => {
          const step = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60 }[e.key];
          if (!step) return;
          e.preventDefault();
          e.stopPropagation();
          onTime(ms + step * 60000);
        }}
      >
        {Array.from({ length: 10 }, (_, i) => (first + i) * HR).map((t) => (
          <span key={t} aria-hidden="true" className="absolute top-0 flex h-full w-[72px] -translate-x-1/2 flex-col items-center" style={{ left: `calc(50% + ${((t - local) / HR) * HOUR}px)` }}>
            <span className="h-2 w-px bg-white/70" />
            <span className="mt-1 whitespace-nowrap text-[0.8125rem] leading-none text-white/90">{hour(t - offset)}</span>
          </span>
        ))}
        <span aria-hidden="true" className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 rounded bg-[#FFC93C]/80" />
      </div>
      {moved && <button type="button" data-strip-now onClick={onNow} aria-label={say('अभी पर लौटें', 'Back to now')} title={say('अभी पर लौटें', 'Back to now')} className={BTN}><RotateCcw className="h-5 w-5" aria-hidden="true" /></button>}
      <button type="button" data-strip-more onClick={onMore} aria-label={say('तारीख और जन्म का आकाश', 'Date and birth sky')} title={say('तारीख और जन्म का आकाश', 'Date and birth sky')} className={BTN}><CalendarDays className="h-5 w-5" aria-hidden="true" /></button>
    </div>
  );
};
