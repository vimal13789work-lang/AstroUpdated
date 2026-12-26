/** 3D खगोल का पहला पन्ना: कहाँ है, किसे देख रहा है, आप पर असर, और आसमान में ढूँढना। पुराना मॉडल "गहराई से देखें" में। */
import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Compass, SlidersHorizontal, X } from 'lucide-react';
import sky3d from '../../assets/gold/sky.svg';
import type { CityLocation } from '../../data/indianCities';
import { gocharFrom } from '../../lib/bookRules';
import { cityAtUtc } from '../../lib/cityTime';
import { daySkyKundali } from '../../lib/daySky';
import { drishtiSigns } from '../../lib/drishti';
import { getTrueLahiriAyanamsa } from '../../lib/highPrecisionEphemeris';
import { NAKSHATRA_NAMES_EN, NAKSHATRA_NAMES_HI, PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { skyToEcliptic } from '../../lib/phoneToEcliptic';
import { startPhoneView } from '../../lib/phoneView';
import { dirWord, project, skyVector, viewAt, type View } from '../../lib/pointSky';
import { heightWord, nakshatraAt } from '../../lib/skyDial';
import { calculateLocalSkyDome } from '../../lib/skyDomeAstronomy';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { calculateVedicKundali, type PlanetKey } from '../../lib/vedicKundali';
import { BigButton, ToneTag, useSay } from '../app/kit';
import { WorkspaceLoadingFallback } from '../ui';
import { SkyDial, type DialPlanet } from './SkyDial';
import { SKY_FOV, SkyScene } from './SkyScene';

type Face = 'home' | 'find' | 'deep';
const p2 = (n: number) => String(n).padStart(2, '0');
const FOCUS = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';

/** ढूँढना और गहराई, दोनों से फ़ोन का बैक बटन इसी पन्ने पर लौटे */
function useFace(): [Face, (f: Face) => void, () => void] {
  const read = (): Face => (window.history.state as { sky?: Face } | null)?.sky ?? 'home';
  const [face, setFace] = useState<Face>(() => (read() === 'deep' ? 'deep' : 'home'));
  useEffect(() => {
    const sync = () => setFace(read());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  const go = (f: Face) => {
    window.history.pushState({ ...(window.history.state as object | null), sky: f }, '');
    setFace(f);
    window.scrollTo(0, 0);
  };
  const back = () => (read() === 'home' ? setFace('home') : window.history.back());
  return [face, go, back];
}

export const SkyHome: React.FC<{ date: Date; city: CityLocation; moonRashi: number | null; children: React.ReactNode }> = ({ date, city, moonRashi, children }) => {
  const { isEn, say, num } = useSay();
  const [face, go, back] = useFace();
  const [selected, setSelected] = useState<PlanetKey>('jupiter');
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60000));
  useEffect(() => {
    const t = window.setInterval(() => setMinute(Math.floor(Date.now() / 60000)), 20_000);
    return () => window.clearInterval(t);
  }, []);
  const name = (k: PlanetKey) => (isEn ? PLANET_NAMES_EN[k] : PLANET_NAMES_HI[k]);
  const sign = (i: number) => (isEn ? RASHI_NAMES_EN : RASHI_NAMES_HI)[i];
  const local = useMemo(() => new Date(minute * 60000 + cityAtUtc(city, minute * 60000).tzOffset * 3600000), [minute, city]);

  /* ---- राशि चक्र: आज हो तो इसी घड़ी का, दूसरी तारीख़ हो तो उस दिन के सूर्योदय का ---- */
  const isToday = date.toDateString() === new Date().toDateString();
  const slot = isToday ? Math.floor(minute / 10) : date.toDateString();
  const sky = useMemo(() => {
    if (!isToday) return daySkyKundali(date, city);
    const day = `${local.getUTCFullYear()}-${p2(local.getUTCMonth() + 1)}-${p2(local.getUTCDate())}`;
    return calculateVedicKundali({ name: 'sky', birthDateStr: day, birthTimeStr: `${p2(local.getUTCHours())}:${p2(local.getUTCMinutes())}`, city });
  }, [slot, city]); // eslint-disable-line react-hooks/exhaustive-deps
  const planets: DialPlanet[] = useMemo(() => sky.planets.map((p) => ({ key: p.key, lon: p.siderealLon, rashi: p.rashiIndex, name: isEn ? PLANET_NAMES_EN[p.key] : PLANET_NAMES_HI[p.key] })), [sky, isEn]);
  const me = planets.find((p) => p.key === selected)!;
  const nak = nakshatraAt(me.lon);
  const looks = drishtiSigns(selected, me.rashi).map((l) => l.rashi);
  const shadow = selected === 'rahu' || selected === 'ketu';
  const effect = useMemo(() => (moonRashi === null ? [] : gocharFrom(moonRashi, sky).map((r) => r.fal)), [moonRashi, sky]).find((r) => r.planet === selected);

  /* ---- असली आसमान, हमेशा अभी का ---- */
  const bodies = useMemo(() => calculateLocalSkyDome(new Date(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 12), local.getUTCHours() * 60 + local.getUTCMinutes(), city).bodies, [local, city]);
  const to = useMemo(() => skyToEcliptic(minute * 60000, city.lat, city.lon, getTrueLahiriAyanamsa(minute / 1440 + 2440587.5)), [minute, city]);
  const body = bodies.find((b) => b.key === selected)!;
  const up = body.altitudeDeg >= 0;
  const light = bodies.find((b) => b.key === 'sun')!.altitudeDeg > -4;
  const dir = dirWord(body.azimuthDeg, isEn);
  const where = up ? say(`अभी ${dir} में, ${heightWord(body.altitudeDeg, false)}`, `Now in the ${dir}, ${heightWord(body.altitudeDeg, true)}`) : say(`अभी ज़मीन के नीचे है, ${dir} की ओर`, `Now below the ground, towards the ${dir}`);
  const hint = selected === 'sun'
    ? say('सूरज को सीधे कभी न देखें।', 'Never look straight at the Sun.')
    : shadow
      ? say('यह छाया ग्रह है, आँख से नहीं दिखता।', 'This is a shadow point; the eye cannot see it.')
      : !up
        ? say('अभी बाहर नहीं दिखेगा।', 'You cannot see it outside right now.')
        : light && selected !== 'moon'
          ? say('अभी उजाला है, सूरज डूबने के बाद दिखेगा।', 'It is still light; look after sunset.')
          : '';

  /* ---- फ़ोन की दिशा; सेंसर न हो तो उँगली ---- */
  const [view, setView] = useState<View | null>(null);
  const [hand, setHand] = useState<{ az: number; alt: number } | null>(null);
  const stop = useRef<() => void>(() => undefined);
  const start = async () => {
    setView(null);
    setHand(null);
    go('find');
    const end = await startPhoneView(setView, () => setHand({ az: body.azimuthDeg, alt: Math.max(12, Math.min(75, body.altitudeDeg)) }));
    if ((window.history.state as { sky?: Face } | null)?.sky === 'find') stop.current = end;
    else end();
  };
  useEffect(() => {
    // चैट का गोला "ढूँढें" पर न चढ़े
    if (face === 'deep') return;
    document.documentElement.dataset.skyFind = 'true';
    return () => {
      stop.current();
      stop.current = () => undefined;
      delete document.documentElement.dataset.skyFind;
    };
  }, [face]);
  useEffect(() => () => stop.current(), []);
  const at = view && project(view, skyVector(body.azimuthDeg, body.altitudeDeg), SKY_FOV);
  const hit = !!at && at.off < 7;
  const wasHit = useRef(false);
  useEffect(() => {
    if (hit && !wasHit.current) triggerHaptic('medium');
    wasHit.current = hit;
  }, [hit]);
  const seen = view ?? viewAt(hand?.az ?? body.azimuthDeg, hand?.alt ?? Math.max(12, Math.min(75, body.altitudeDeg)));
  const drag = useRef<{ x: number; y: number; az: number; alt: number } | null>(null);

  const root = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(62);
  useLayoutEffect(() => {
    if (face === 'find') setTop(Math.round((root.current?.getBoundingClientRect().top ?? 62) + window.scrollY));
  }, [face]);

  const chips = (
    <div data-no-swipe className="flex gap-2 overflow-x-auto px-4 pb-0.5" role="group" aria-label={say('ग्रह चुनें', 'Choose a planet')}>
      {planets.map((p) => (
        <button key={p.key} type="button" data-planet-chip={p.key} ref={(el) => { if (el && p.key === selected && el.dataset.shown !== '1') { el.dataset.shown = '1'; const row = el.parentElement!; row.scrollLeft = el.offsetLeft - row.offsetLeft - row.clientWidth / 2 + el.clientWidth / 2; } else if (el && p.key !== selected) delete el.dataset.shown; }} aria-pressed={p.key === selected} onClick={() => { triggerHaptic('light'); setSelected(p.key); }} className={cn('min-h-[46px] shrink-0 rounded-full border px-4 text-lg', FOCUS, p.key === selected ? 'border-solid bg-solid font-bold text-solid-fg' : 'border-line bg-sheet font-medium text-text')}>{p.name}</button>
      ))}
    </div>
  );

  if (face === 'deep')
    return (
      <div data-sky-face="deep">
        <button type="button" onClick={back} className={cn('flex min-h-[48px] w-full items-center gap-1 border-b border-line bg-tint px-3 text-left text-lg font-bold text-text', FOCUS)}><ChevronLeft className="h-6 w-6" aria-hidden="true" />{say('आसान रूप पर लौटें', 'Back to the easy view')}</button>
        <Suspense fallback={<WorkspaceLoadingFallback />}>{children}</Suspense>
      </div>
    );

  if (face === 'find')
    return (
      <div ref={root} data-sky-face="find" className="flex flex-col bg-page text-text" style={{ height: `calc(100dvh - ${top}px)` }}>
        <div
          data-no-swipe
          className="relative min-h-[220px] flex-1 touch-none"
          onPointerDown={(e) => { if (hand) { drag.current = { x: e.clientX, y: e.clientY, ...hand }; e.currentTarget.setPointerCapture(e.pointerId); } }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const k = SKY_FOV / Math.min(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            setHand({ az: (d.az - (e.clientX - d.x) * k + 360) % 360, alt: Math.max(-20, Math.min(88, d.alt + (e.clientY - d.y) * k)) });
          }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
        >
          <SkyScene view={seen} bodies={bodies} selected={selected} to={to} name={name} arrow={!!at && at.off > 22} />
          {hit && <p role="status" className="absolute inset-x-4 top-3 rounded-xl bg-go px-4 py-2 text-center text-xl font-bold text-white">{say(`यह रहा ${name(selected)}`, `Here is ${name(selected)}`)}</p>}
          {!view && <p role="status" className="absolute inset-x-4 top-3 rounded-xl bg-black/70 px-4 py-2 text-center text-lg font-semibold leading-snug text-white">{hand ? say('इस फ़ोन से दिशा नहीं मिली। उँगली से घुमाएँ।', 'No direction from this device. Drag with your finger.') : say('फ़ोन उठाकर आसमान की ओर करें', 'Lift the phone towards the sky')}</p>}
        </div>
        <div className="flex shrink-0 flex-col gap-2 border-t border-line pb-[calc(0.75rem+var(--sky-dock,0px)+env(safe-area-inset-bottom))] pt-3">
          {chips}
          <div className="min-h-[58px] px-4"><p className="text-xl font-bold leading-snug">{where}</p>{hint && <p className="text-base leading-snug text-dim">{hint}</p>}</div>
          <div className="px-4"><BigButton look="soft" onClick={back}><X className="h-5 w-5" aria-hidden="true" />{say('ढूँढना बंद करें', 'Stop finding')}</BigButton></div>
        </div>
      </div>
    );

  return (
    <div ref={root} data-sky-face="home" className="bg-page pb-6 text-text">
      <div className="bg-ink bg-cover bg-center pt-1" style={{ backgroundImage: `url("${sky3d}")` }}><SkyDial planets={planets} selected={selected} onSelect={(k) => { triggerHaptic('light'); setSelected(k); }} looks={looks} /></div>
      <div className="mx-auto flex max-w-[640px] flex-col gap-3 pt-3.5">
        {chips}
        <section data-planet-now className="px-4">
          <h2 className="text-2xl font-bold leading-snug">{say(`${name(selected)} ${sign(me.rashi)} राशि में है`, `${name(selected)} is in ${sign(me.rashi)}`)} <span data-deg className="whitespace-nowrap text-lg font-semibold text-dim">{num(say(`${Math.floor(me.lon)}° पर`, `at ${Math.floor(me.lon)}°`))}</span></h2>
          <p data-nak-now className="mt-0.5 text-lg leading-snug">{num(say(`नक्षत्र ${NAKSHATRA_NAMES_HI[nak.index]}, चरण ${nak.pada}`, `Nakshatra ${NAKSHATRA_NAMES_EN[nak.index]}, pada ${nak.pada}`))}</p>
          {shadow
            ? <p className="mt-0.5 text-lg leading-snug">{say('इसकी नज़र पर ग्रंथ एकमत नहीं हैं, इसलिए नहीं दिखाई।', 'The texts do not agree on its gaze, so none is shown.')}</p>
            : <p className="mt-1 flex flex-wrap items-center gap-1.5 text-lg leading-snug">{say('इसकी नज़र', 'It looks at')} {looks.map((r) => <strong key={r} className="rounded-md bg-sun px-2.5 py-0.5 font-bold text-sun-fg">{sign(r)}</strong>)} {say('पर है', '')}</p>}
        </section>
        {effect && (
          <section data-sky-effect className="px-4">
            <div className="flex items-center gap-2.5"><h3 className="text-lg font-semibold text-dim">{say('आप पर असर', 'Effect on you')}</h3><ToneTag tone={effect.tone} /></div>
            <p className="mt-0.5 text-xl font-semibold leading-snug">{isEn ? effect.en : effect.hi}</p>
          </section>
        )}
        {moonRashi === null && <p className="px-4 text-lg leading-snug">{say('जन्म तारीख डालें, तो यहाँ आप पर असर भी दिखेगा।', 'Add your birth date to see the effect on you here.')}</p>}
        <section data-find-box className="mx-4 flex items-center gap-3 rounded-2xl border-2 border-sun bg-sheet p-3.5">
          <div className="min-w-0 flex-1">
            <h3 className="text-xl font-bold leading-snug">{say('आसमान में ढूँढें', 'Find it in the sky')}</h3>
            <p className="text-base leading-snug">{where}</p>
            {hint && <p className="text-base leading-snug text-dim">{hint}</p>}
          </div>
          <button type="button" onClick={() => void start()} className={cn('inline-flex min-h-[54px] shrink-0 items-center gap-1.5 rounded-xl bg-sun px-4 text-lg font-bold text-sun-fg', FOCUS)}><Compass className="h-5 w-5" aria-hidden="true" />{say('ढूँढें', 'Find')}</button>
        </section>
        <button type="button" onClick={() => go('deep')} className={cn('mx-4 inline-flex min-h-[48px] items-center justify-center gap-2 text-lg font-semibold underline underline-offset-4', FOCUS)}><SlidersHorizontal className="h-5 w-5" aria-hidden="true" />{say('गहराई से देखें (Pro)', 'See in depth (Pro)')}</button>
      </div>
    </div>
  );
};
