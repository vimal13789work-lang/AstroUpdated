import React, { useEffect, useMemo, useRef } from 'react';
import { ChevronRight, Rotate3d } from 'lucide-react';
import sky from '../../assets/gold/sky.svg';
import type { CityLocation } from '../../data/indianCities';
import { daySkyKundali } from '../../lib/daySky';
import type { PlanetKey } from '../../lib/vedicKundali';
import { cn } from '../../lib/utils';
import { useLook } from '../look/parts';
import { useSay } from './kit';

const COLOR: Record<PlanetKey, string> = { sun: '#FFC93C', moon: '#EEF2FF', mars: '#FF6B57', mercury: '#5FD6A0', jupiter: '#F2B45C', venus: '#FFB3DA', saturn: '#8FA2FF', rahu: '#B69CFF', ketu: '#7FD8D2' };
const SIZE: Record<PlanetKey, number> = { sun: 9, moon: 7, mars: 5.5, mercury: 4.5, jupiter: 7.5, venus: 6, saturn: 6.5, rahu: 4.5, ketu: 4.5 };
const [CX, CY, RX, RY] = [110, 78, 96, 40];
/** झुके हुए क्रांतिवृत्त पर बिंदु; गहराई 0 (पीछे) से 1 (आगे) */
const spot = (deg: number, k = 1) => {
  const a = (deg * Math.PI) / 180;
  return { x: CX + RX * k * Math.cos(a), y: CY + RY * k * Math.sin(a), depth: (Math.sin(a) + 1) / 2 };
};

/** 3D खगोल का दरवाज़ा: आज के ग्रह अपने असली भोगांश पर, धीरे घूमते हुए */
export const SkyCard: React.FC<{ date: Date; city: CityLocation; onOpen: () => void; className?: string }> = ({ date, city, onOpen, className }) => {
  const { isEn, say } = useSay();
  const look = useLook() !== null;
  const root = useRef<HTMLButtonElement>(null);
  const spin = useRef<SVGGElement>(null);
  const dayKey = date.toDateString();
  const planets = useMemo(() => daySkyKundali(date, city).planets.map((p) => ({ key: p.key, lon: p.siderealLon, name: p.shortHi })), [dayKey, city]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const g = spin.current;
    const box = root.current;
    if (!g || !box) return;
    const nodes = [...g.querySelectorAll<SVGGElement>('[data-lon]')];
    const place = (turn: number) => {
      for (const n of nodes) {
        // भोगांश घड़ी की उलटी दिशा में बढ़ता है
        const p = spot(-Number(n.dataset.lon) + turn, Number(n.dataset.k));
        n.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(0.72 + p.depth * 0.42).toFixed(2)})`);
        n.setAttribute('opacity', (0.55 + p.depth * 0.45).toFixed(2));
      }
    };
    place(0);
    const still = document.documentElement.dataset.reducedMotion === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) return;
    let timer = 0;
    let turn = 0;
    // सिर्फ़ जब कार्ड दिख रहा हो, और सेकंड में 25 बार से ज़्यादा नहीं
    const watch = new IntersectionObserver(([e]) => {
      window.clearInterval(timer);
      if (e.isIntersecting) timer = window.setInterval(() => { if (!document.hidden) place((turn = (turn + 0.22) % 360)); }, 40);
    });
    watch.observe(box);
    return () => {
      watch.disconnect();
      window.clearInterval(timer);
    };
  }, [planets]);

  return (
    <button ref={root} type="button" data-sky-card onClick={onOpen} style={look ? undefined : { backgroundImage: `url("${sky}")` }} className={cn('relative flex', look ? 'min-h-[112px]' : 'min-h-[148px]', 'w-full items-center overflow-hidden rounded-2xl border border-line bg-cover bg-center text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', look ? 'bg-sheet text-text' : 'bg-ink text-white', className)}>
      <span className="relative z-10 flex w-[47%] shrink-0 flex-col items-start py-3.5 pl-4">
        <span className="inline-flex items-center gap-1.5 text-[1.375rem] font-bold leading-snug"><Rotate3d className="h-6 w-6 shrink-0" strokeWidth={1.8} aria-hidden="true" />{say('3D खगोल', '3D sky')}</span>
        <span className="mt-0.5 text-base leading-snug opacity-90">{say('घुमाएँ, और ग्रह को आसमान में ढूँढें', 'Turn it, and find planets in the sky')}</span>
        {!look && <span className="mt-2 inline-flex min-h-[36px] items-center gap-0.5 rounded-lg bg-sun pl-3.5 pr-2 text-base font-bold text-sun-fg">{say('खोलें', 'Open')}<ChevronRight className="h-5 w-5" aria-hidden="true" /></span>}
      </span>
      <svg viewBox="0 0 220 156" className={cn('absolute right-[-6px] top-1/2 h-auto max-w-[320px]', look ? 'w-[45%]' : 'w-[55%]', '-translate-y-1/2')} aria-hidden="true">
        <defs>
          <radialGradient id="sky-earth" cx="35%" cy="30%"><stop offset="0" stopColor="#9FE3E0" /><stop offset="0.6" stopColor="#2F7F8C" /><stop offset="1" stopColor="#123A46" /></radialGradient>
        </defs>
        <g fill="none" stroke={look ? 'var(--app-sun)' : '#E8D49A'}>
          <ellipse cx={CX} cy={CY} rx={RX + 9} ry={RY + 5} strokeWidth="1.6" />
          <ellipse cx={CX} cy={CY} rx={RX - 7} ry={RY - 4} strokeWidth="0.8" strokeOpacity="0.7" />
          <ellipse cx={CX} cy={CY} rx={RX * 0.55} ry={RY * 0.55} strokeWidth="0.7" strokeOpacity="0.4" strokeDasharray="2 4" />
        </g>
        <circle cx={CX} cy={CY} r="13" fill="url(#sky-earth)" />
        <g ref={spin}>
          {Array.from({ length: 12 }, (_, i) => <g key={i} data-lon={i * 30} data-k="1"><circle r="1.6" fill="#E8D49A" /></g>)}
          {planets.map((p) => (
            <g key={p.key} data-lon={p.lon} data-k="0.98" data-planet={p.key}>
              <circle r={SIZE[p.key]} fill={COLOR[p.key]} />
              {p.key === 'saturn' && <ellipse rx="11" ry="3" fill="none" stroke="#C9D2FF" strokeWidth="1.4" transform="rotate(-18)" />}
              {!isEn && <text y={-SIZE[p.key] - 3.5} textAnchor="middle" fontSize="11" fontWeight="700" fill={look ? 'var(--app-text)' : '#FFFFFF'}>{p.name}</text>}
            </g>
          ))}
        </g>
      </svg>
    </button>
  );
};
