/** 3D खगोल का फ़ोन वाला रूप: 3D साफ़, नीचे ग्रह चुनें, उसकी बात बड़े अक्षरों में, और फ़ोन घुमाकर ढूँढना */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Compass, Maximize2, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import type { ObservatoryPlanetNode } from '../../lib/observatory3d';
import { modelView, skyToEcliptic, type ModelView } from '../../lib/phoneToEcliptic';
import { startPhoneView } from '../../lib/phoneView';
import { getPlanetPlainGuide } from '../../lib/plainLanguageGuidance';
import { dirWord, project, skyVector, type View } from '../../lib/pointSky';
import { calculateLocalSkyDome } from '../../lib/skyDomeAstronomy';
import { cityAtUtc } from '../../lib/cityTime';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { drishtiSigns } from '../../lib/drishti';
import type { PlanetKey } from '../../lib/vedicKundali';
import { cn } from '../../lib/utils';
import { BigButton, Pills, useSay } from '../app/kit';
import type { DrishtiRays } from './CelestialArmillaryWebGL';

const RAY: Record<PlanetKey, string> = { sun: '#E8590C', moon: '#4C6EF5', mars: '#E03131', mercury: '#2B8A3E', jupiter: '#E08A00', venus: '#D6336C', saturn: '#5F3DC4', rahu: '#868E96', ketu: '#868E96' };
const nth = (n: number, isEn: boolean) => (isEn ? `${n}${n === 3 ? 'rd' : 'th'}` : `${n}${n === 3 ? 'री' : n === 4 ? 'थी' : 'वीं'}`);

export function raysFor(node: ObservatoryPlanetNode | undefined, isEn: boolean): DrishtiRays | null {
  if (!node) return null;
  const signs = drishtiSigns(node.key, node.rashiIndex);
  if (!signs.length) return null;
  return { nodeId: node.id, color: RAY[node.key], signs: signs.map((s) => ({ rashi: s.rashi, label: `${(isEn ? RASHI_NAMES_EN : RASHI_NAMES_HI)[s.rashi]} ${nth(s.house, isEn)}` })) };
}

const FOV = 62;
const ROUND = 'pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border border-line bg-sheet text-text shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';

export interface Sky3DPhoneProps {
  nodes: ObservatoryPlanetNode[];
  selected: PlanetKey;
  onSelect: (key: PlanetKey) => void;
  mode: 'natal' | 'sky';
  onMode: (mode: 'natal' | 'sky') => void;
  city: CityLocation;
  ayanamsaDeg: number;
  sink: React.RefObject<((view: ModelView | null, near?: boolean) => void) | null>;
  compass: boolean;
  onCompass: (on: boolean) => void;
  onReset: () => void;
  onFullscreen: () => void;
  onMore: () => void;
  children: React.ReactNode;
}

export const Sky3DPhone: React.FC<Sky3DPhoneProps> = ({ nodes, selected, onSelect, mode, onMode, city, ayanamsaDeg, sink, compass, onCompass, onReset, onFullscreen, onMore, children }) => {
  const { isEn, say, num } = useSay();
  const node = nodes.find((n) => n.key === selected) ?? nodes[0];
  const name = (k: PlanetKey) => (isEn ? PLANET_NAMES_EN[k] : PLANET_NAMES_HI[k]);
  const sign = (i: number) => (isEn ? RASHI_NAMES_EN : RASHI_NAMES_HI)[i];
  const looks = drishtiSigns(node.key, node.rashiIndex).map((l) => ({ ...l, on: nodes.filter((n) => n.rashiIndex === l.rashi).map((n) => name(n.key)) }));
  const guide = getPlanetPlainGuide(node.key);

  /* ---- फ़ोन की दिशा ---- */
  const [view, setView] = useState<View | null>(null);
  const [noSensor, setNoSensor] = useState(false);
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60000));
  useEffect(() => {
    const t = window.setInterval(() => setMinute(Math.floor(Date.now() / 60000)), 20_000);
    return () => window.clearInterval(t);
  }, []);
  const bodies = useMemo(() => {
    const ms = minute * 60000;
    const local = new Date(ms + cityAtUtc(city, ms).tzOffset * 3600000);
    return calculateLocalSkyDome(new Date(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 12), local.getUTCHours() * 60 + local.getUTCMinutes(), city).bodies;
  }, [minute, city]);
  const body = bodies.find((b) => b.key === selected) ?? null;
  const sunUp = bodies.find((b) => b.key === 'sun')!.altitudeDeg > -4;
  const to = useMemo(() => skyToEcliptic(minute * 60000, city.lat, city.lon, ayanamsaDeg), [minute, city, ayanamsaDeg]);
  const at = view && body ? project(view, skyVector(body.azimuthDeg, body.altitudeDeg), FOV) : null;
  const near = at !== null && at.off < 14;
  const hit = at !== null && at.off < 7;
  const wasHit = useRef(false);
  useEffect(() => {
    if (hit && !wasHit.current) triggerHaptic('medium');
    wasHit.current = hit;
  }, [hit]);
  useEffect(() => {
    if (compass && view) sink.current?.(modelView(view, to), near);
  }, [compass, view, to, near, sink]);

  const stop = useRef<() => void>(() => undefined);
  const end = () => {
    stop.current();
    stop.current = () => undefined;
    setView(null);
    sink.current?.(null);
    onCompass(false);
  };
  useEffect(() => () => stop.current(), []);
  const start = async () => {
    setNoSensor(false);
    onCompass(true);
    window.scrollTo(0, 0);
    stop.current = await startPhoneView(setView, () => {
      setNoSensor(true);
      setView(null);
      sink.current?.(null);
      onCompass(false);
    });
  };

  const turn = at ? Math.atan2(at.front ? at.y : -Math.abs(at.y) * Math.sign(body!.altitudeDeg || 1), at.x) / (Math.PI / 180) + 90 : 0;
  const where = body
    ? body.altitudeDeg < 0
      ? say(`${name(selected)} अभी ज़मीन के नीचे है, ${dirWord(body.azimuthDeg, false)} की ओर`, `${name(selected)} is below the horizon, towards the ${dirWord(body.azimuthDeg, true)}`)
      : say(`${name(selected)} अभी ${dirWord(body.azimuthDeg, false)} में है, ज़मीन से ${Math.round(body.altitudeDeg)}° ऊपर`, `${name(selected)} is now in the ${dirWord(body.azimuthDeg, true)}, ${Math.round(body.altitudeDeg)}° up`)
    : '';

  /** नंगी आँख से दिखेगा या नहीं; सूरज के लिए चेतावनी हमेशा */
  const hint = !body
    ? ''
    : selected === 'sun'
      ? say('सूरज को सीधे कभी न देखें।', 'Never look straight at the Sun.')
      : selected === 'rahu' || selected === 'ketu'
        ? say('यह छाया ग्रह है, आँख से नहीं दिखता।', 'This is a shadow point; the eye cannot see it.')
        : body.altitudeDeg > 0 && sunUp && selected !== 'moon'
          ? say('अभी उजाला है, सूरज डूबने के बाद दिखेगा।', 'It is still light; look after sunset.')
          : '';

  const chips = (
    <div data-no-swipe className="flex gap-2 overflow-x-auto px-4 pb-0.5" role="group" aria-label={say('ग्रह चुनें', 'Choose a planet')}>
      {nodes.map((n) => (
        <button key={n.key} type="button" data-planet-chip={n.key} aria-pressed={n.key === selected} onClick={() => { triggerHaptic('light'); onSelect(n.key); }} className={cn('min-h-[46px] shrink-0 rounded-full border px-4 text-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', n.key === selected ? 'border-solid bg-solid font-bold text-solid-fg' : 'border-line bg-sheet font-medium text-text')}>{name(n.key)}</button>
      ))}
    </div>
  );

  return (
    <div data-sky3d-phone={compass ? 'compass' : 'model'} className="bg-page text-text">
      <div className="relative">
        {children}
        <div className="pointer-events-none absolute inset-0 z-20">
          {!compass && (
            <div className="absolute bottom-3 right-3 flex flex-col gap-2">
              <button type="button" onClick={onFullscreen} aria-label={say('पूरी स्क्रीन', 'Full screen')} className={ROUND}><Maximize2 className="h-5 w-5" aria-hidden="true" /></button>
              <button type="button" onClick={onReset} aria-label={say('दृश्य सीधा करें', 'Reset the view')} className={ROUND}><RotateCcw className="h-5 w-5" aria-hidden="true" /></button>
            </div>
          )}
          {compass && at && !hit && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-32 w-32 items-center justify-center" style={{ transform: `rotate(${turn.toFixed(0)}deg)` }}>
                <ArrowUp data-turn={turn.toFixed(0)} className="h-24 w-24 -translate-y-20 text-sun drop-shadow-[0_0_3px_#000]" strokeWidth={3} aria-hidden="true" />
              </span>
            </div>
          )}
          {compass && hit && <p role="status" className="absolute inset-x-4 top-3 rounded-xl bg-go px-4 py-2 text-center text-xl font-bold text-white">{say(`यह रहा ${name(selected)}`, `Here is ${name(selected)}`)}</p>}
        </div>
      </div>

      {compass ? (
        <div className="flex h-[212px] flex-col gap-2.5 border-t border-line pt-3">
          {chips}
          <p className="px-4 text-lg font-semibold leading-snug">{view ? num(where) : say('फ़ोन उठाकर आसमान की ओर करें…', 'Lift the phone towards the sky…')}{view && hint && <span className="block text-base font-medium text-dim">{hint}</span>}</p>
          <div className="mt-auto px-4 pb-3"><BigButton look="soft" onClick={end}><X className="h-5 w-5" aria-hidden="true" />{say('ढूँढना बंद करें', 'Stop finding')}</BigButton></div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 border-t border-line pb-2 pt-3">
          {chips}
          <section data-find-box className="mx-4 rounded-2xl border-2 border-sun bg-sheet p-4">
            <h2 className="flex items-center gap-2 text-xl font-bold leading-snug"><Compass className="h-6 w-6 shrink-0" aria-hidden="true" />{say('आसमान में ढूँढें', 'Find it in the sky')}</h2>
            <p className="mt-1 text-lg leading-snug">{num(where)}</p>
            {hint && <p className="text-base leading-snug text-dim">{hint}</p>}
            <BigButton look="sun" className="mt-3" onClick={() => void start()}>{say('फ़ोन घुमाकर ढूँढें', 'Move the phone to find it')}</BigButton>
            {noSensor && <p role="status" className="mt-2 text-base leading-snug">{say('इस फ़ोन से दिशा नहीं मिली। ऊपर लिखी दिशा में देखें।', 'No direction from this device. Look in the direction written above.')}</p>}
          </section>
          <section data-planet-card className="mx-4 rounded-2xl border border-line bg-sheet p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 className="text-2xl font-bold leading-snug">{name(node.key)}</h2>
              <p className="text-lg font-semibold leading-snug">{num(say(`${sign(node.rashiIndex)}, भाव ${node.house}`, `${sign(node.rashiIndex)}, house ${node.house}`))}{node.isRetrograde && node.key !== 'rahu' && node.key !== 'ketu' ? say(', वक्री', ', retrograde') : ''}</p>
            </div>
            <p className="mt-1 text-base leading-snug text-dim">{isEn ? guide.plainMeaningEn : guide.plainMeaningHi}</p>
            {looks.length > 0 ? (
              <ul className="mt-3 divide-y divide-line border-t border-line">
                {looks.map((l) => (
                  <li key={l.house} className="flex items-center gap-3 py-2.5 text-lg leading-snug">
                    <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ background: RAY[node.key] }} />
                    <span className="w-24 shrink-0 text-base text-dim">{num(say(`${nth(l.house, false)} दृष्टि`, `${nth(l.house, true)} aspect`))}</span>
                    <span className="min-w-0"><strong className="font-bold">{sign(l.rashi)}</strong>{l.on.length > 0 && <span className="block text-base">{say(`वहाँ ${l.on.join(', ')}`, `with ${l.on.join(', ')}`)}</span>}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 border-t border-line pt-2.5 text-base leading-snug">{say('राहु-केतु की दृष्टि पर ग्रंथ एकमत नहीं हैं, इसलिए किरण नहीं दिखाई।', 'The texts do not agree on the aspects of Rahu and Ketu, so no rays are shown.')}</p>
            )}
          </section>
          <div className="flex flex-col gap-2.5 px-4">
            <Pills onSheet label={say('किसका आकाश', 'Whose sky')} value={mode} onChange={onMode} items={[{ id: 'sky', label: say('आज का आकाश', 'Sky today') }, { id: 'natal', label: say('मेरी कुंडली', 'My chart') }]} />
            <BigButton look="soft" onClick={onMore}><SlidersHorizontal className="h-5 w-5" aria-hidden="true" />{say('और विकल्प', 'More options')}</BigButton>
          </div>
        </div>
      )}
    </div>
  );
};
