import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { cityAtUtc } from '../../lib/cityTime';
import { PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { dirWord, lookAngles, project, skyVector, viewAt, viewFrom, type View } from '../../lib/pointSky';
import { calculateLocalSkyDome } from '../../lib/skyDomeAstronomy';
import { triggerHaptic } from '../../lib/uxEnhancements';
import type { PlanetKey } from '../../lib/vedicKundali';
import { cn } from '../../lib/utils';
import { BackButton, BigButton, useSay } from '../app/kit';

/** आँख से दिखने वाले सात; राहु-केतु दिखते नहीं */
const SEEN = ['moon', 'venus', 'jupiter', 'saturn', 'mars', 'mercury', 'sun'] as const;
const LOOK: Record<string, [string, number]> = { sun: ['#FFB347', 30], moon: ['#EEF2FA', 28], mars: ['#FF7A66', 15], mercury: ['#9BE0AC', 13], jupiter: ['#FFD98A', 20], venus: ['#FFFFFF', 19], saturn: ['#E6D3A3', 17] };
const FOV = 62;
type IosEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };

export const PointPage: React.FC<{ now: Date; city: CityLocation; onClose: () => void }> = ({ now, city, onClose }) => {
  const { isEn, say, num } = useSay();
  const minuteKey = Math.floor(now.getTime() / 60000);
  const bodies = useMemo(() => {
    // आकाश चुने हुए शहर की घड़ी से, फ़ोन की घड़ी कहीं की भी हो
    const local = new Date(now.getTime() + cityAtUtc(city, now.getTime()).tzOffset * 3600000);
    const day = new Date(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 12);
    const list = calculateLocalSkyDome(day, local.getUTCHours() * 60 + local.getUTCMinutes(), city).bodies;
    return SEEN.map((key) => list.find((b) => b.key === key)!);
  }, [minuteKey, city]); // eslint-disable-line react-hooks/exhaustive-deps
  const sunAlt = bodies.find((b) => b.key === 'sun')!.altitudeDeg;
  const [pick, setPick] = useState<PlanetKey>(() => (bodies.filter((b) => b.key !== 'sun' && b.altitudeDeg > 5).sort((a, b) => b.altitudeDeg - a.altitudeDeg)[0] ?? bodies[0]).key);
  const target = bodies.find((b) => b.key === pick)!;
  const [view, setView] = useState<View>(() => viewAt(target.azimuthDeg, Math.max(12, target.altitudeDeg - 8)));
  const [sensor, setSensor] = useState<'ask' | 'on' | 'none'>('ask');
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 360, h: 480 });
  const near = useRef(false);
  const shift = useRef<number | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const stop = useRef<() => void>(() => undefined);
  useEffect(() => () => stop.current(), []);
  const start = async () => {
    const source = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    try {
      if (!('DeviceOrientationEvent' in window) || (source?.requestPermission && (await source.requestPermission()) !== 'granted')) return setSensor('none');
    } catch {
      return setSensor('none');
    }
    let live = false;
    let frame = 0;
    const on = (e: IosEvent) => {
      if (e.alpha === null || e.beta === null || e.gamma === null) return;
      let alpha = e.alpha;
      if (typeof e.webkitCompassHeading === 'number') {
        // iPhone का alpha उत्तर से नहीं गिनता; फ़ोन जब ज़्यादा खड़ा न हो तब कम्पास से मिला लें
        if (shift.current === null || Math.abs(e.beta) < 50) shift.current = 360 - e.webkitCompassHeading - e.alpha;
        alpha += shift.current;
      } else if (e.type === 'deviceorientation' && !e.absolute) return;
      live = true;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setView(viewFrom(alpha, e.beta!, e.gamma!, window.screen.orientation?.angle ?? 0)));
    };
    window.addEventListener('deviceorientationabsolute', on as EventListener);
    window.addEventListener('deviceorientation', on as EventListener);
    stop.current = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('deviceorientationabsolute', on as EventListener);
      window.removeEventListener('deviceorientation', on as EventListener);
    };
    setSensor('on');
    window.setTimeout(() => {
      if (!live) {
        stop.current();
        setSensor('none');
      }
    }, 2500);
  };

  const half = Math.max(size.w, size.h) / 2;
  const place = (az: number, alt: number) => {
    const q = project(view, skyVector(az, alt), FOV);
    return { x: size.w / 2 + q.x * half, y: size.h / 2 + q.y * half, front: q.front, off: q.off };
  };
  const at = place(target.azimuthDeg, target.altitudeDeg);
  const hit = at.front && at.off < 7;
  useEffect(() => {
    if (hit && !near.current && sensor === 'on') triggerHaptic('medium');
    near.current = hit;
  }, [hit, sensor]);
  const seen = at.front && at.x > 24 && at.x < size.w - 24 && at.y > 24 && at.y < size.h - 24;
  // तीर: सबसे छोटे रास्ते की ओर
  const q = project(view, skyVector(target.azimuthDeg, target.altitudeDeg), FOV);
  const turn = Math.atan2(q.front ? q.y : -Math.abs(q.y) * Math.sign(target.altitudeDeg || 1), q.x) / (Math.PI / 180) + 90;
  const eye = lookAngles(view);
  const below = target.altitudeDeg < 0;
  const name = (k: PlanetKey) => (isEn ? PLANET_NAMES_EN[k] : PLANET_NAMES_HI[k]);
  const where = below
    ? say(`${name(pick)} अभी ज़मीन के नीचे है, ${dirWord(target.azimuthDeg, false)} की ओर।`, `${name(pick)} is below the horizon now, towards the ${dirWord(target.azimuthDeg, true)}.`)
    : say(`${name(pick)} ${dirWord(target.azimuthDeg, false)} में है, ज़मीन से ${Math.round(target.altitudeDeg)}° ऊपर।`, `${name(pick)} is in the ${dirWord(target.azimuthDeg, true)}, ${Math.round(target.altitudeDeg)}° above the horizon.`);

  const drag = useRef<{ x: number; y: number; az: number; alt: number } | null>(null);
  const horizon = Array.from({ length: 73 }, (_, i) => place(eye.az - 90 + i * 2.5, 0)).filter((p) => p.front);
  const rashi = Math.floor(target.siderealLon / 30);
  return (
    <div data-point-sky className="flex h-full flex-col bg-[#050816] text-white">
      <header className="flex items-center gap-1 px-4 pb-2 pt-[calc(0.6rem+env(safe-area-inset-top))]">
        <BackButton onClick={onClose} className="-ml-2" />
        <h1 className="text-[1.375rem] font-bold leading-snug text-white">{say('आसमान में ढूँढें', 'Find it in the sky')}</h1>
      </header>
      <div
        ref={box}
        className="relative min-h-0 flex-1 touch-none overflow-hidden bg-[linear-gradient(180deg,#050816,#16225A)]"
        onPointerDown={(e) => { if (sensor !== 'on') { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, ...eye }; } }}
        onPointerMove={(e) => { const d = drag.current; if (d) setView(viewAt(d.az - ((e.clientX - d.x) / half) * (FOV / 2), Math.max(-60, Math.min(85, d.alt + ((e.clientY - d.y) / half) * (FOV / 2))))); }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
      >
        <svg width={size.w} height={size.h} className="absolute inset-0" role="img" aria-label={num(where)}>
          {horizon.length > 1 && <polyline points={horizon.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} fill="none" stroke="#7F8FD8" strokeWidth="2" />}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((az) => {
            const p = place(az, 0);
            return p.front && <text key={az} x={p.x} y={p.y + 24} textAnchor="middle" fill="#C9D2FF" fontSize="16">{dirWord(az, isEn)}</text>;
          })}
          {bodies.map((b) => {
            const p = place(b.azimuthDeg, b.altitudeDeg);
            if (!p.front) return null;
            const [color, r] = LOOK[b.key];
            return (
              <g key={b.key} opacity={b.altitudeDeg < 0 ? 0.4 : 1}>
                <circle cx={p.x} cy={p.y} r={r * 1.9} fill={color} opacity="0.16" />
                <circle cx={p.x} cy={p.y} r={r * 0.72} fill={color} />
                {b.key === pick && <circle cx={p.x} cy={p.y} r={r + 14} fill="none" stroke={hit ? '#5FE0A0' : '#FFE08A'} strokeWidth="3" />}
                <text x={p.x} y={p.y + r + 32} textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="600">{name(b.key)}</text>
              </g>
            );
          })}
          <path d={`M${size.w / 2 - 14} ${size.h / 2}h28M${size.w / 2} ${size.h / 2 - 14}v28`} stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.500" />
        </svg>
        {!seen && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <ArrowUp className="h-24 w-24 text-[#FFE08A]" style={{ transform: `rotate(${turn.toFixed(0)}deg) translateY(-72px)` }} strokeWidth={2.4} aria-hidden="true" />
          </div>
        )}
        {hit && <p role="status" className="absolute inset-x-4 top-3 rounded-xl bg-[#0E7A4B] px-4 py-2 text-center text-xl font-bold">{say(`यह रहा ${name(pick)}`, `Here is ${name(pick)}`)}</p>}
      </div>
      <div className="flex flex-col gap-3 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5" role="group" aria-label={say('ग्रह चुनें', 'Choose a planet')}>
          {bodies.map((b) => (
            <button key={b.key} type="button" data-planet={b.key} aria-pressed={b.key === pick} onClick={() => { setPick(b.key); if (sensor !== 'on') setView(viewAt(b.azimuthDeg, Math.max(-30, b.altitudeDeg - 8))); }} className={cn('min-h-[46px] shrink-0 rounded-full border px-4 text-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', b.key === pick ? 'border-white bg-white font-bold text-[#0B1030]' : 'border-white/35 font-medium text-white')}>{name(b.key)}</button>
          ))}
        </div>
        <p className="text-lg leading-snug"><strong className="font-bold">{num(where)}</strong> {say(`राशि ${RASHI_NAMES_HI[rashi]}।`, `Sign: ${RASHI_NAMES_EN[rashi]}.`)}{pick === 'sun' && !below ? say(' सूरज को सीधे कभी न देखें।', ' Never look straight at the Sun.') : !below && sunAlt > -4 && pick !== 'moon' && pick !== 'sun' ? say(' अभी उजाला है, सूरज डूबने के बाद दिखेगा।', ' It is still light; look after sunset.') : ''}</p>
        {sensor === 'ask' && <BigButton look="sun" onClick={() => void start()}>{say('फ़ोन घुमाकर ढूँढें', 'Move the phone to find it')}</BigButton>}
        {sensor === 'on' && <p className="text-base leading-snug text-white/90">{say('फ़ोन उठाकर तीर की ओर घुमाएँ। दिशा गलत लगे तो फ़ोन को हवा में 8 के आकार में घुमाएँ।', 'Lift the phone and follow the arrow. If the direction seems off, move the phone in a figure 8.')}</p>}
        {sensor === 'none' && <p role="status" className="text-base leading-snug text-white/90">{say('इस फ़ोन से दिशा नहीं मिली। उँगली से आसमान घुमाएँ।', 'No direction from this device. Drag the sky with your finger.')}</p>}
      </div>
    </div>
  );
};
