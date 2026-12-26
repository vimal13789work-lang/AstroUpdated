/** आसमान वैसा जैसा बाहर खड़े होकर दिखता है: ज़मीन, दिशाएँ, असली तारे और ग्रह */
import React, { useMemo } from 'react';
import { ArrowUp } from 'lucide-react';
import { RAW_YOGATARA_STARS } from '../../lib/observatory3d';
import type { ToEcliptic } from '../../lib/phoneToEcliptic';
import { dirWord, project, skyVector, type View } from '../../lib/pointSky';
import { eclipticToSky } from '../../lib/skyDial';
import type { SkyDomeBody } from '../../lib/skyDomeAstronomy';
import type { PlanetKey } from '../../lib/vedicKundali';
import { useSay } from '../app/kit';
import { PLANET_SIZE } from './planetLook';
import { BallPaint } from './SkyBalls';

export const SKY_FOV = 62;
const SKY = { night: ['#060A24', '#2A3782'], dusk: ['#1B2A6B', '#E08A5A'], day: ['#1E63C4', '#A9D3F7'] } as const;

export const SkyScene: React.FC<{ view: View; bodies: SkyDomeBody[]; selected: PlanetKey; to: ToEcliptic; name: (k: PlanetKey) => string; arrow: boolean }> = ({ view, bodies, selected, to, name, arrow }) => {
  const { isEn } = useSay();
  const stars = useMemo(() => {
    const at = eclipticToSky(to);
    return RAW_YOGATARA_STARS.map((s) => ({ id: s.id, mag: s.mag, v: at(s.siderealLon, s.eclipticLatDeg) }));
  }, [to]);
  const sunAlt = bodies.find((b) => b.key === 'sun')!.altitudeDeg;
  const time = sunAlt > 0 ? 'day' : sunAlt > -10 ? 'dusk' : 'night';

  // क्षितिज: पर्दे पर एक सीधी रेखा, फ़ोन तिरछा हो तो वह भी तिरछी
  const f = 100 / Math.tan((SKY_FOV / 2) * (Math.PI / 180));
  const [nx, ny] = [view.right[2] / f, -view.up[2] / f];
  const len = Math.max(1e-5, Math.hypot(nx, ny));
  const ground = Math.max(-900, Math.min(900, view.look[2] / len));
  const spin = Math.atan2(-ny, -nx) * (180 / Math.PI) - 90;

  const spot = (v: readonly [number, number, number]) => {
    const p = project(view, v, SKY_FOV);
    return p.front ? { x: p.x * 100, y: p.y * 100 } : null;
  };
  const target = bodies.find((b) => b.key === selected)!;
  const mine = spot(skyVector(target.azimuthDeg, target.altitudeDeg));
  const aim = project(view, skyVector(target.azimuthDeg, target.altitudeDeg), SKY_FOV);
  const angle = Math.atan2(aim.front ? aim.y : -Math.abs(aim.y) * Math.sign(target.altitudeDeg || 1), aim.x) * (180 / Math.PI) + 90;

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#060A24]">
      <svg viewBox="-100 -100 200 200" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <BallPaint id="scene" />
          <linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0.72" stopColor={SKY[time][0]} /><stop offset="1" stopColor={SKY[time][1]} /></linearGradient>
        </defs>
        <g transform={`rotate(${spin.toFixed(2)})`}>
          <rect x="-1000" y={ground - 1000} width="2000" height="1000" fill="url(#scene-sky)" />
          <rect x="-1000" y={ground} width="2000" height="2000" fill="#14291F" />
          <rect x="-1000" y={ground - 0.5} width="2000" height="1" fill="#6FA287" />
        </g>
        {time !== 'day' && stars.map((s) => {
          const p = s.v[2] > 0 ? spot(s.v) : null;
          return p && <circle key={s.id} data-star={s.id} cx={p.x} cy={p.y} r={Math.max(0.6, 1.9 - s.mag * 0.3)} fill="#FFFFFF" />;
        })}
        <g fontSize="9.5" fontWeight="700" textAnchor="middle" fill="#FFFFFF" stroke="#0B1130" strokeWidth="2" strokeLinejoin="round" paintOrder="stroke">
          {Array.from({ length: 8 }, (_, i) => {
            const p = spot(skyVector(i * 45, -5));
            return p && <text key={i} data-dir={i} x={p.x} y={p.y}>{dirWord(i * 45, isEn)}</text>;
          })}
          {[...bodies].sort((a, b) => Number(a.key === selected) - Number(b.key === selected)).map((b) => {
            const p = spot(skyVector(b.azimuthDeg, b.altitudeDeg));
            if (!p) return null;
            const on = b.key === selected;
            const r = PLANET_SIZE[b.key] * (b.key === 'moon' || b.key === 'sun' ? 0.75 : 0.5);
            return (
              <g key={b.key} data-sky-planet={b.key} opacity={b.altitudeDeg < 0 && !on ? 0.45 : 1}>
                {on && <circle cx={p.x} cy={p.y} r="15" fill="none" stroke="#FFC93C" strokeWidth="2" />}
                <circle cx={p.x} cy={p.y} r={r} fill={`url(#scene-${b.key})`} stroke="none" />
                {(on || !mine || Math.hypot(p.x - mine.x, p.y - mine.y) > 26) && <text x={p.x} y={p.y - (on ? 19 : r + 4)} fontSize={on ? 12 : 9} fill={on ? '#FFC93C' : '#FFFFFF'}>{name(b.key)}</text>}
              </g>
            );
          })}
        </g>
      </svg>
      {arrow && (
        <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <span className="flex h-32 w-32 items-center justify-center" style={{ transform: `rotate(${angle.toFixed(0)}deg)` }}><ArrowUp data-turn={angle.toFixed(0)} className="h-24 w-24 -translate-y-20 text-[#FFC93C] drop-shadow-[0_0_3px_#000]" strokeWidth={3} /></span>
        </div>
      )}
    </div>
  );
};
