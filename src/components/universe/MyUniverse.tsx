/** My Universe: फ़ोन जिधर, असली आसमान उधर। ग्रह, नक्षत्र, राशियाँ, दृष्टि, ऊँचाई-दिशा, जन्म का आकाश और 360° चक्र। */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, ChevronRight, Clock, LocateFixed, Eye, Grid3x3, Layers as LayersIcon, Maximize2, Minimize2, Pause, Play, Search, Share2, Smartphone, Sparkles, Sun, Type, X } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { gocharAny, janmaNakshatraFal } from '../../lib/bookRules';
import { cityAtUtc } from '../../lib/cityTime';
import { drishtiSigns } from '../../lib/drishti';
import { getTrueLahiriAyanamsa } from '../../lib/highPrecisionEphemeris';
import { NAKSHATRA_NAMES_EN, NAKSHATRA_NAMES_HI, PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { lonLat, skyToEcliptic } from '../../lib/phoneToEcliptic';
import { startPhoneView } from '../../lib/phoneView';
import { dirWord, lookAngles, skyVector, viewAt, type V3, type View } from '../../lib/pointSky';
import { eclipticToSky, nakshatraAt, NAK_SPAN } from '../../lib/skyDial';
import { calculateLocalSkyDome } from '../../lib/skyDomeAstronomy';
import { NAK_STARS, dot, easeView, lensScale, riseAndSet, starsToSky, turnBy, yawView, type Lens } from '../../lib/universe';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import type { PlanetKey } from '../../lib/vedicKundali';
import { BottomSheet, ToneTag, useSay } from '../app/kit';
import { SkyDial } from '../sky/SkyDial';
import { drawSky, forgetLabels, type LayerId, type Layers, type Mark, type Pick, type Scene } from './draw';
import { NAK_SYMBOLS } from './symbols';

export interface BirthMoment { ms: number; city: CityLocation; name: string }
type Mode = 'sky' | 'dome' | 'dial';
type Sensor = 'off' | 'ask' | 'wait' | 'on' | 'none';

const D = Math.PI / 180;
const STORE = 'astropi_universe_layers_v1';
const BASE: Layers = { grid: false, naks: true, ground: true, light: false, names: true, red: false, mark: true };
const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC93C]';
const ICON = cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors motion-reduce:transition-none', RING);
const GLASS = 'border border-white/[0.14] bg-[#0A1024]/[0.93] shadow-[0_10px_36px_rgba(0,0,0,.55)]';
const INK = '[text-shadow:0_0_3px_#000,0_0_9px_#000]';
const PLANETS: PlanetKey[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];
const p2 = (n: number) => String(n).padStart(2, '0');
const still = () => document.documentElement.dataset.reducedMotion === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const savedLayers = (): Layers => {
  try {
    return { ...BASE, ...(JSON.parse(localStorage.getItem(STORE) ?? '{}') as Partial<Layers>) };
  } catch {
    return BASE;
  }
};
const needsAsk = () => typeof (window.DeviceOrientationEvent as unknown as { requestPermission?: unknown } | undefined)?.requestPermission === 'function';
const same = (a: Pick | null, b: Pick | null) => JSON.stringify(a) === JSON.stringify(b);

export const MyUniverse: React.FC<{ city: CityLocation; moonRashi: number | null; birth: BirthMoment | null; onAddBirth: () => void }> = ({ city: home, moonRashi, birth, onAddBirth }) => {
  const { isEn, say, num } = useSay();
  const { goldLook } = useAppSettings();
  const [mode, setMode] = useState<Mode>('sky');
  const [layers, setLayers] = useState<Layers>(savedLayers);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [seek, setSeek] = useState<Pick | null>(null);
  const [sheet, setSheet] = useState<'menu' | 'time' | 'search' | 'info' | null>(null);
  const [sensor, setSensor] = useState<Sensor>('off');
  // खुलते ही पूरी स्क्रीन पर आसमान
  const [full, setFull] = useState(true);
  /** माउस वाला लैपटॉप: फ़ोन की बातें नहीं, माउस की */
  const [mouse] = useState(() => !window.matchMedia('(pointer: coarse)').matches);
  /** आसमान छूने पर बटन छिपते हैं */
  const [bare, setBare] = useState(false);
  const [below, setBelow] = useState(false);
  const [note, setNote] = useState('');
  const [playing, setPlaying] = useState(false);
  const [nowMin, setNowMin] = useState(() => Math.floor(Date.now() / 60000));
  /** null = अभी; नहीं तो चुना हुआ पल */
  const [fixed, setFixed] = useState<number | null>(null);
  const [born, setBorn] = useState(false);
  const ms = fixed ?? nowMin * 60000;
  const city = born && birth ? birth.city : home;

  useEffect(() => {
    const t = window.setInterval(() => setNowMin(Math.floor(Date.now() / 60000)), 15_000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => setFixed((v) => (v ?? Math.floor(Date.now() / 60000) * 60000) + 4 * 60000), 90);
    return () => window.clearInterval(t);
  }, [playing]);
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(''), note.length > 30 ? 4500 : 1600);
    return () => window.clearTimeout(t);
  }, [note]);

  useEffect(() => {
    try {
      if (localStorage.getItem('astropi_universe_hint_v1')) return;
      localStorage.setItem('astropi_universe_hint_v1', '1');
    } catch { /* ignore */ }
    const t = window.setTimeout(() => setNote(mouse ? say('माउस से खींचकर घुमाएँ, स्क्रॉल से पास जाएँ। क्लिक से बटन छिपेंगे।', 'Drag to turn, scroll to zoom. Click the sky to hide the buttons.') : say('आसमान को छुएँ तो बटन छिपेंगे, फिर छुएँ तो दिखेंगे।', 'Tap the sky to hide the buttons; tap again to show them.')), 3200);
    return () => window.clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pName = useCallback((k: PlanetKey) => (isEn ? PLANET_NAMES_EN[k] : PLANET_NAMES_HI[k]), [isEn]);
  const rName = (i: number) => (isEn ? RASHI_NAMES_EN[i].split(' ')[0] : RASHI_NAMES_HI[i]);
  const nName = (i: number) => (isEn ? NAKSHATRA_NAMES_EN[i] : NAKSHATRA_NAMES_HI[i]);
  const clock = useCallback((t: number) => new Date(t + cityAtUtc(city, t).tzOffset * 3600000), [city]);

  /* ---- उस पल का असली आसमान ---- */
  const local = clock(ms);
  const birthNak = useMemo(() => {
    if (!birth) return null;
    const l = new Date(birth.ms + cityAtUtc(birth.city, birth.ms).tzOffset * 3600000);
    return nakshatraAt(calculateLocalSkyDome(new Date(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate(), 12), l.getUTCHours() * 60 + l.getUTCMinutes(), birth.city).bodies.find((b) => b.key === 'moon')!.siderealLon).index;
  }, [birth]);
  const scene: Scene & { to: (v: V3) => V3; alts: Record<PlanetKey, { alt: number; az: number; rashi: number }> } = useMemo(() => {
    const l = clock(ms);
    const dome = calculateLocalSkyDome(new Date(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate(), 12), l.getUTCHours() * 60 + l.getUTCMinutes(), city);
    const to = skyToEcliptic(ms, city.lat, city.lon, getTrueLahiriAyanamsa(ms / 86400000 + 2440587.5));
    const bodies = dome.bodies.map((b) => {
      const v = skyVector(b.azimuthDeg, b.altitudeDeg);
      return { key: b.key, name: pName(b.key), v, lon: b.siderealLon, lat: lonLat(to(v)).lat };
    });
    return {
      m: starsToSky(ms, city.lat, city.lon),
      ecl: eclipticToSky(to), to, bodies,
      sunAlt: dome.bodies.find((b) => b.key === 'sun')!.altitudeDeg,
      alts: Object.fromEntries(dome.bodies.map((b) => [b.key, { alt: b.altitudeDeg, az: b.azimuthDeg, rashi: Math.floor(b.siderealLon / 30) % 12 }])) as Record<PlanetKey, { alt: number; az: number; rashi: number }>,
      nakNames: isEn ? NAKSHATRA_NAMES_EN : NAKSHATRA_NAMES_HI,
      rashiNames: RASHI_NAMES_HI.map((_, i) => rName(i)),
      birthNak, isEn, num,
    };
  }, [ms, city, isEn, birthNak]); // eslint-disable-line react-hooks/exhaustive-deps
  const looks = useMemo(() => (picked?.kind === 'planet' ? drishtiSigns(picked.key, scene.alts[picked.key].rashi).map((r) => r.rashi) : []), [picked, scene]);
  const whereIs = useCallback((p: Pick, s = scene): V3 => {
    if (p.kind === 'planet') return s.bodies.find((b) => b.key === p.key)!.v;
    if (p.kind === 'rashi') return s.ecl(p.i * 30 + 15, 0);
    const vs = NAK_STARS[p.i].map((v) => turnBy(s.m, v));
    const m = [0, 1, 2].map((j) => vs.reduce((a, v) => a + v[j], 0));
    const len = Math.hypot(...m);
    return [m[0] / len, m[1] / len, m[2] / len];
  }, [scene]);

  /* ---- कैमरा: सब कुछ ref में, ताकि फ़ोन के साथ सहज चले ---- */
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lens = useRef<Lens>({ view: viewAt(180, 35), w: 390, h: 600, fov: 66 });
  const hand = useRef({ az: 180, alt: 35, dome: 180 });
  const zoom = useRef({ sky: 66, dome: 196 });
  const phone = useRef<View | null>(null);
  const yaw = useRef(0);
  const snap = useRef(true);
  const frame = useRef(0);
  const marks = useRef<Mark[]>([]);
  /** धीमे फ़ोन पर अपने आप हल्का: 0 पूरा, 1 कम बारीक, 2 आकाशगंगा के बिना */
  const pace = useRef({ level: 0, last: 0, slow: 0, n: 0 });
  const sharp = () => Math.min([2, 1.5, 1.1][pace.current.level], window.devicePixelRatio || 1);
  const hud = useRef({ at: 0, front: '', below: false });
  const altText = useRef<HTMLElement>(null);
  const azText = useRef<HTMLElement>(null);
  const frontText = useRef<HTMLElement>(null);
  const arrow = useRef<HTMLDivElement>(null);
  const live = useRef({ scene, layers, picked, looks, mode, full, seek, sensor, isEn, num, whereIs, bare });
  live.current = { scene, layers, picked, looks, mode, full, seek, sensor, isEn, num, whereIs, bare };

  const again = useRef<() => void>(() => undefined);
  const paint = useCallback(() => {
    frame.current = 0;
    const c = canvas.current;
    const x = c?.getContext('2d');
    const s = live.current;
    const { isEn, num, whereIs } = s;
    if (!c || !x || s.mode === 'dial') return;
    const l = lens.current;
    const goal = s.mode === 'dome' ? viewAt(hand.current.dome, 90) : s.sensor === 'on' && phone.current ? yawView(phone.current, yaw.current) : viewAt(hand.current.az, hand.current.alt);
    const fov = s.mode === 'dome' ? zoom.current.dome : zoom.current.sky;
    const quick = snap.current || still();
    const { view, gap } = easeView(l.view, goal, quick ? 1 : s.sensor === 'on' && s.mode === 'sky' ? 0.35 : 0.2);
    l.view = view;
    l.fov = quick || Math.abs(fov - l.fov) < 0.2 ? fov : l.fov + (fov - l.fov) * 0.22;
    snap.current = false;
    l.mid = s.mode === 'dome' ? 0.45 : 0.5;
    const avoid: [number, number, number, number][] = s.bare ? [] : [[0, 0, Math.min(l.w - 104, 270), 56], [l.w - 104, 0, l.w, 56], ...(s.picked ? [] : [[l.w / 2 - 126, l.h - 66, l.w / 2 + 126, l.h]] as [number, number, number, number][])];
    const dpr = c.width / l.w;
    const near = s.scene.bodies.map((b) => ({ b, off: Math.acos(Math.min(1, dot(b.v, view.look))) / D })).sort((p, q) => p.off - q.off)[0];
    const naks = NAK_STARS.map((_, i) => ({ i, off: Math.acos(Math.min(1, dot(whereIs({ kind: 'nak', i }, s.scene), view.look))) / D })).sort((p, q) => p.off - q.off)[0];
    // ऊपर जिसका नाम सबसे पहले लिखा है, तीर उसी पर
    const ahead: Pick | null = s.mode !== 'sky' || s.seek ? null : near.off < 7 ? { kind: 'planet', key: near.b.key } : naks.off < 11 ? { kind: 'nak', i: naks.i } : Math.abs(lonLat(s.scene.to(view.look)).lat) < 22 ? { kind: 'rashi', i: Math.floor(lonLat(s.scene.to(view.look)).lon / 30) % 12 } : null;
    marks.current = drawSky(x, { lens: l, dpr, scene: s.scene, layers: s.layers, picked: s.picked, looks: s.looks, dome: s.mode === 'dome', black: s.full, avoid, light: pace.current.level === 2, front: ahead });

    // लगातार चलते समय औसत फ़्रेम 26 ms से ऊपर जाए तो हल्का करें
    const q = pace.current;
    const took = performance.now() - q.last;
    q.last = performance.now();
    if (took < 120) { q.n++; q.slow += took; }
    if (q.n >= 40) {
      if (q.slow / q.n > 26 && q.level < 2) {
        q.level++;
        const d = sharp();
        c.width = Math.round(l.w * d);
        c.height = Math.round(l.h * d);
        again.current();
      }
      q.n = q.slow = 0;
    }

    // पट्टी के अंक सेकंड में लगभग 8 बार
    const t = performance.now();
    if (t - hud.current.at > 120 || gap === 0) {
      hud.current.at = t;
      const a = lookAngles(view);
      const alt = Math.round(a.alt);
      if (altText.current) altText.current.textContent = num(`${Math.abs(alt)}° ${alt >= 0 ? (isEn ? 'up' : 'ऊपर') : isEn ? 'down' : 'नीचे'}`);
      if (azText.current) azText.current.textContent = num(`${Math.round(a.az) % 360}° ${dirWord(a.az, isEn)}`);
      const e = lonLat(s.scene.to(view.look));
      const words = [near.off < 7 ? near.b.name : '', naks.off < 11 ? (isEn ? NAKSHATRA_NAMES_EN[naks.i] : `${NAKSHATRA_NAMES_HI[naks.i]} नक्षत्र`) : '', Math.abs(e.lat) < 22 ? (isEn ? RASHI_NAMES_EN[Math.floor(e.lon / 30) % 12] : `${RASHI_NAMES_HI[Math.floor(e.lon / 30) % 12]} राशि`) : ''].filter(Boolean);
      const front = near.off < 7 ? near.b.key : naks.off < 11 ? `n${naks.i}` : '';
      if (front && front !== hud.current.front && s.sensor === 'on') triggerHaptic('light');
      hud.current.front = front;
      if (frontText.current) frontText.current.textContent = words.length ? words.join(', ') : isEn ? 'open sky' : 'खुला आसमान';
      const under = a.alt < -12 && s.mode === 'sky';
      if (under !== hud.current.below) { hud.current.below = under; setBelow(under); }
    }
    if (s.seek && arrow.current) {
      const v = whereIs(s.seek, s.scene);
      const off = Math.acos(Math.max(-1, Math.min(1, dot(v, view.look)))) / D;
      arrow.current.style.opacity = off > Math.min(24, l.fov * 0.32) ? '1' : '0';
      arrow.current.style.transform = `rotate(${Math.atan2(dot(v, view.right), dot(v, view.up)) / D}deg)`;
      if (off < 9) { const hit = s.seek; setSeek(null); setPicked(hit); triggerHaptic('medium'); }
    }
    if (gap > 0 || l.fov !== fov) frame.current = requestAnimationFrame(paint);
  }, []);
  const ask = useCallback(() => { if (!frame.current) frame.current = requestAnimationFrame(paint); }, [paint]);
  again.current = ask;
  useEffect(() => { ask(); });
  useEffect(() => () => { cancelAnimationFrame(frame.current); frame.current = 0; }, [paint]);
  useEffect(() => { void document.fonts?.load('700 18px "Anek Devanagari Variable"', 'अ').then(() => { forgetLabels(); ask(); }, () => undefined); }, [ask]);

  /* ---- नाप: नीचे के टैब तक पूरी जगह ---- */
  const [height, setHeight] = useState(600);
  useLayoutEffect(() => {
    const fit = () => {
      const el = root.current;
      if (!el) return;
      const dock = document.querySelector('[data-dock] nav')?.getBoundingClientRect();
      const bottom = dock && dock.height > 0 ? Math.min(window.innerHeight, dock.top) : window.innerHeight;
      if (!full) setHeight(Math.max(420, Math.round(bottom - el.getBoundingClientRect().top - window.scrollY)));
      const c = canvas.current;
      if (!c) return;
      const box = c.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const dpr = sharp();
      c.width = Math.round(box.width * dpr);
      c.height = Math.round(box.height * dpr);
      lens.current.w = box.width;
      lens.current.h = box.height;
      ask();
    };
    window.scrollTo(0, 0);
    fit();
    const watch = new ResizeObserver(fit);
    if (canvas.current) watch.observe(canvas.current);
    window.addEventListener('resize', fit);
    // पूरी स्क्रीन से लौटने पर नीचे के टैब थोड़ी देर में आते हैं
    const later = [80, 350].map((n) => window.setTimeout(fit, n));
    return () => { later.forEach((n) => window.clearTimeout(n)); watch.disconnect(); window.removeEventListener('resize', fit); };
  }, [full, mode, ask]);

  /* ---- फ़ोन का सेंसर ---- */
  const stop = useRef<() => void>(() => undefined);
  const alive = useRef(true);
  const turnNo = useRef(0);
  const startSensor = useCallback(async () => {
    stop.current();
    const mine = ++turnNo.current;
    setSensor('wait');
    const end = await startPhoneView((v) => {
      phone.current = v;
      if (live.current.sensor !== 'on') setSensor('on');
      ask();
    }, () => setSensor((s) => (s === 'on' ? s : 'none')));
    if (alive.current && mine === turnNo.current) stop.current = end; else end();
  }, [ask]);
  const stopSensor = () => {
    turnNo.current++;
    stop.current();
    stop.current = () => undefined;
    const a = lookAngles(lens.current.view);
    hand.current.az = a.az;
    hand.current.alt = Math.max(-88, Math.min(88, a.alt));
    phone.current = null;
    setSensor('off');
  };
  useEffect(() => {
    alive.current = true;
    if (mouse) setSensor('off'); else if (needsAsk()) setSensor('ask'); else void startSensor();
    document.documentElement.dataset.skyFind = 'true';
    return () => { alive.current = false; stop.current(); delete document.documentElement.dataset.skyFind; };
  }, [startSensor, mouse]);
  useEffect(() => {
    // आसमान देखते समय स्क्रीन बंद न हो
    if (sensor !== 'on') return;
    let lock: { release: () => Promise<void> } | null = null;
    let done = false;
    void (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen').then((l) => { if (done) void l.release(); else lock = l; }, () => undefined);
    return () => { done = true; void lock?.release(); };
  }, [sensor]);
  // सेंसर न हो तो पहली नज़र सबसे ऊँचे ग्रह पर
  const firstLook = useRef(false);
  useEffect(() => {
    if (firstLook.current) return;
    firstLook.current = true;
    const best = PLANETS.filter((k) => k !== 'rahu' && k !== 'ketu').map((k) => scene.alts[k]).sort((a, b) => b.alt - a.alt)[0];
    hand.current.az = best.az;
    hand.current.alt = Math.max(24, Math.min(60, best.alt));
    snap.current = true;
  }, [scene]);

  /* ---- उँगली ---- */
  const touch = useRef(new Map<number, { x: number; y: number }>());
  const tap = useRef<{ x: number; y: number; t: number } | null>(null);
  const move = (e: React.PointerEvent) => {
    const was = touch.current.get(e.pointerId);
    if (!was) return;
    const all = [...touch.current.entries()];
    const next = { x: e.clientX, y: e.clientY };
    if (tap.current && Math.hypot(next.x - tap.current.x, next.y - tap.current.y) > 8) tap.current = null;
    if (all.length === 2) {
      const other = all.find(([id]) => id !== e.pointerId)![1];
      const k = Math.hypot(was.x - other.x, was.y - other.y) / Math.max(20, Math.hypot(next.x - other.x, next.y - other.y));
      zoomBy(k);
    } else if (!tap.current) {
      const deg = 2 / lensScale(lens.current) / D;
      const [dx, dy] = [(next.x - was.x) * deg, (next.y - was.y) * deg];
      if (mode === 'dome') hand.current.dome = (hand.current.dome + dx * 0.8 + 360) % 360;
      else if (sensor === 'on') yaw.current -= dx;
      else {
        hand.current.az = (hand.current.az - dx / Math.max(0.25, Math.cos(hand.current.alt * D)) + 360) % 360;
        hand.current.alt = Math.max(-88, Math.min(88, hand.current.alt + dy));
      }
      snap.current = true;
      if (sensor === 'ask') setSensor('off');
    }
    touch.current.set(e.pointerId, next);
    ask();
  };
  const zoomBy = (k: number) => {
    if (mode === 'dome') zoom.current.dome = Math.max(70, Math.min(215, zoom.current.dome * k));
    else zoom.current.sky = Math.max(18, Math.min(120, zoom.current.sky * k));
    ask();
  };
  const up = (e: React.PointerEvent) => {
    touch.current.delete(e.pointerId);
    const t = tap.current;
    tap.current = null;
    if (!t || performance.now() - t.t > 500) return;
    if (sheet === 'menu') return setSheet(null);
    const box = canvas.current!.getBoundingClientRect();
    const [px, py] = [t.x - box.left, t.y - box.top];
    const hit = marks.current
      .map((m) => ({ m, d: Math.hypot(m.x - px, m.y - py) }))
      .filter(({ m, d }) => d < m.r)
      .sort((a, b) => a.d * (a.m.pick.kind === 'planet' ? 0.4 : 1) - b.d * (b.m.pick.kind === 'planet' ? 0.4 : 1))[0];
    if (hit) triggerHaptic('light');
    setSeek(null);
    if (!hit && !picked) { setBare((v) => !v); setNote(''); }
    if (hit) setBare(false);
    setPicked(hit ? hit.m.pick : null);
  };

  /** चुनी चीज़ की ओर: फ़ोन चल रहा हो तो तीर, नहीं तो आसमान खुद घूमे */
  const lookTo = (p: Pick) => {
    setSheet(null);
    triggerHaptic('light');
    if (mode === 'dial' && p.kind === 'planet') return setPicked(p);
    if (mode !== 'sky') setMode('sky');
    const v = whereIs(p);
    if (v[2] < -0.02 && layers.ground && p.kind !== 'planet') toggle('ground', false);
    if (sensor === 'on') { setPicked(null); setSeek(p); return; }
    hand.current.az = (Math.atan2(v[0], v[1]) / D + 360) % 360;
    // नीचे कार्ड खुलता है, इसलिए चीज़ थोड़ी ऊपर रहे
    hand.current.alt = Math.max(-88, Math.min(88, Math.asin(v[2]) / D - zoom.current.sky * 0.22));
    setPicked(p);
  };
  const toggle = (id: LayerId, value?: boolean) => {
    triggerHaptic('light');
    setLayers((old) => {
      const next = { ...old, [id]: value ?? !old[id] };
      try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const goMode = (m: Mode) => {
    triggerHaptic('light');
    if (m === 'dial') setSheet(null);
    if (m === 'dial' && picked?.kind !== 'planet') setPicked({ kind: 'planet', key: 'jupiter' });
    if (m !== 'dial' && mode === 'dial') setPicked(null);
    setSeek(null);
    setMode(m);
  };
  const pickMode = (m: Mode) => { goMode(m); if (m === 'dial') setBare(false); };
  const toNow = () => { setPlaying(false); setFixed(null); setBorn(false); setNowMin(Math.floor(Date.now() / 60000)); };
  const toBirth = () => {
    setSheet(null);
    if (!birth) return onAddBirth();
    triggerHaptic('medium');
    setPlaying(false);
    setPicked(null);
    setFixed(birth.ms);
    setBorn(true);
    setMode('dome');
  };

  /* ---- फ़ुल स्क्रीन ---- */
  const [real, setReal] = useState(() => !!document.fullscreenElement);
  /** iPhone पर ब्राउज़र की फ़ुल स्क्रीन नहीं होती: वहाँ टैब छिपना ही फ़ुल स्क्रीन है */
  const [noReal, setNoReal] = useState(() => !document.documentElement.requestFullscreen);
  const isMax = full && (real || noReal);
  const openFull = () => {
    setFull(true);
    setSheet(null);
    void document.documentElement.requestFullscreen?.().catch(() => setNoReal(true));
  };
  const closeFull = useCallback(() => {
    setFull(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, []);
  useEffect(() => {
    // टैब छूकर आए हों तभी ब्राउज़र इसकी इजाज़त देता है; न दे तो भी आसमान पूरा पन्ना घेरता है
    const ready = (navigator as unknown as { userActivation?: { isActive: boolean } }).userActivation?.isActive;
    if (full && ready && !document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => undefined);
    return () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const sync = () => { setReal(!!document.fullscreenElement); if (!document.fullscreenElement) setFull(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSheet(null); setBare(false); } };
    document.addEventListener('fullscreenchange', sync);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('fullscreenchange', sync); window.removeEventListener('keydown', esc); };
  }, []);

  /* ---- शब्द ---- */
  const hour = (t: number) => {
    const d = clock(t);
    const h = d.getUTCHours();
    const word = h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 19 ? 'शाम' : 'रात';
    const hm = `${h % 12 || 12}:${p2(d.getUTCMinutes())}`;
    return num(isEn ? `${hm} ${h < 12 ? 'am' : 'pm'}` : `${word} ${hm}`);
  };
  const day = (t: number, year = false) => num(new Intl.DateTimeFormat(isEn ? 'en-IN' : 'hi-IN-u-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : { weekday: 'short' }) }).format(clock(t)));
  const share = async () => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [1080, 1350];
    const x = c.getContext('2d')!;
    drawSky(x, { lens: { view: viewAt(180, 90), w: 540, h: 675, fov: 208, mid: 0.5 }, dpr: 2, scene, layers: { ...layers, ground: true, naks: true, names: true, grid: false, light: false }, picked: birthNak === null ? null : { kind: 'nak', i: birthNak }, looks: [], dome: true, black: true });
    x.setTransform(2, 0, 0, 2, 0, 0);
    x.textAlign = 'center';
    const put = (t: string, y: number, size: number, color: string, weight = 700) => { x.font = `${weight} ${size}px "Anek Devanagari Variable", system-ui, sans-serif`; x.fillStyle = color; x.fillText(t, 270, y); };
    put(say('जिस पल मैं जन्मा, आसमान ऐसा था', 'The sky at the moment I was born'), 40, 24, '#FFFFFF', 800);
    put(`${day(ms, true)}, ${hour(ms)}`, 66, 17, '#CFD8F5', 600);
    if (birthNak !== null) put(say(`जन्म नक्षत्र ${nName(birthNak)}`, `Birth nakshatra ${nName(birthNak)}`), 640, 24, '#FFC93C', 800);
    put('astro.privacy360.online', 662, 13, '#AEB9DE', 600);
    try {
      const blob = await new Promise<Blob>((yes, no) => c.toBlob((b) => (b ? yes(b) : no(new Error('no image'))), 'image/jpeg', 0.92));
      const file = new File([blob], 'my-birth-sky.jpg', { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setNote(say('तस्वीर फ़ोन में सहेज दी।', 'Saved to your device.'));
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setNote(say('शेयर नहीं हुआ। दोबारा कोशिश करें।', 'Sharing failed. Please try again.'));
    }
  };

  /* ---- ग्रह, नक्षत्र या राशि का छोटा कार्ड ---- */
  const slot = Math.floor(ms / 600000);
  const rise = useMemo(() => (picked?.kind === 'planet' ? riseAndSet(picked.key, slot * 600000, city) : null), [picked, slot, city]);
  const Fact: React.FC<{ label: string; value: string }> = ({ label, value }) => <div className="min-w-0"><dt className="text-[0.9375rem] leading-tight text-[#AEB9DE]">{label}</dt><dd className="text-lg font-semibold leading-snug">{num(value)}</dd></div>;
  const angles = (v: V3) => ({ alt: Math.round(Math.asin(Math.max(-1, Math.min(1, v[2]))) / D), az: Math.round((Math.atan2(v[0], v[1]) / D + 360) % 360) % 360 });
  const height3 = (alt: number) => (alt >= 0 ? say(`${alt}° ऊपर`, `${alt}° up`) : say(`${-alt}° नीचे`, `${-alt}° down`));
  let card: React.ReactNode = null;
  if (picked) {
    const v = whereIs(picked);
    const a = angles(v);
    let title = '';
    let inner: React.ReactNode = null;
    if (picked.kind === 'planet') {
      const b = scene.bodies.find((q) => q.key === picked.key)!;
      const rashi = Math.floor(b.lon / 30) % 12;
      const nak = nakshatraAt(b.lon);
      const fal = moonRashi === null || born ? null : gocharAny(picked.key, ((rashi - moonRashi + 12) % 12) + 1);
      title = b.name;
      inner = (
        <>
          <p data-card-place className="text-lg leading-snug">{num(say(`${rName(rashi)} राशि, ${nName(nak.index)} नक्षत्र, चरण ${nak.pada}`, `${rName(rashi)}, ${nName(nak.index)}, pada ${nak.pada}`))}</p>
          {looks.length > 0
            ? <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-lg leading-snug"><span className="text-[#AEB9DE]">{say('दृष्टि', 'Looks at')}</span> {looks.map((r) => <button key={r} type="button" onClick={() => (mode === 'dial' ? undefined : lookTo({ kind: 'rashi', i: r }))} className={cn('min-h-[34px] rounded-md px-1 font-bold text-[#FFC93C]', RING)}>{rName(r)}</button>)}</p>
            : <p className="mt-1 text-base leading-snug text-[#CFD8F5]">{say('इसकी दृष्टि पर ग्रंथ एकमत नहीं, इसलिए नहीं दिखाई।', 'The texts do not agree on its gaze, so none is shown.')}</p>}
          {fal && <div data-card-effect className="mt-2"><p className="flex items-center gap-2 text-base text-[#AEB9DE]">{say('आप पर असर', 'Effect on you')}<ToneTag tone={fal.tone} /></p><p className="text-lg font-semibold leading-snug">{isEn ? fal.en : fal.hi}</p></div>}
          {moonRashi === null && <button type="button" onClick={onAddBirth} className={cn('mt-2 min-h-[44px] text-left text-lg font-semibold underline underline-offset-4', RING)}>{say('जन्म तारीख डालें, आप पर असर देखें', 'Add your birth date to see its effect on you')}</button>}
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.12] pt-2.5">
            <Fact label={say('ऊँचाई', 'Height')} value={height3(a.alt)} />
            <Fact label={say('दिशा', 'Direction')} value={`${a.az}°`} />
            <Fact label={say('राशि-अंश', 'Longitude')} value={`${Math.floor(b.lon)}°`} />
          </dl>
          {rise && (rise.rise || rise.set) && <p data-card-rise className="mt-1.5 text-base leading-snug text-[#CFD8F5]">{(rise.set && rise.rise && rise.set < rise.rise ? [['डूबेगा', 'Sets', rise.set], ['उगेगा', 'Rises', rise.rise]] : [['उगेगा', 'Rises', rise.rise], ['डूबेगा', 'Sets', rise.set]] as [string, string, number | null][]).filter(([, , t]) => t).map(([hi, en, t]) => `${say(hi as string, en as string)} ${hour(t as number)}`).join(', ')}</p>}
          {picked.key === 'sun' && <p className="mt-1.5 text-lg font-bold leading-snug text-[#FFB4A6]">{say('सूरज को सीधे कभी न देखें।', 'Never look straight at the Sun.')}</p>}
        </>
      );
    } else if (picked.kind === 'nak') {
      const i = picked.i;
      const here = scene.bodies.filter((b) => nakshatraAt(b.lon).index === i).map((b) => b.name);
      const deg = (n: number) => { const t = Math.round(n * NAK_SPAN * 60); return `${Math.floor(t / 60)}°${t % 60 ? ` ${t % 60}′` : ''}`; };
      title = say(`${nName(i)} नक्षत्र`, nName(i));
      inner = (
        <>
          <p className="text-lg leading-snug">{num(say(`चिह्न ${NAK_SYMBOLS[i].hi}, तारे ${NAK_STARS[i].length}`, `Symbol: ${NAK_SYMBOLS[i].en}. Stars: ${NAK_STARS[i].length}`))}</p>
          {here.length > 0 && <p className="text-lg leading-snug">{say(`यहाँ अभी ${here.join(', ')}`, `Here: ${here.join(', ')}`)}</p>}
          {birthNak === i && <p className="mt-1 text-lg font-bold leading-snug text-[#FFC93C]">{say('यह आपका जन्म नक्षत्र है', 'This is your birth nakshatra')}</p>}
          <p className="mt-2 text-base text-[#AEB9DE]">{say('इसमें जन्मे लोग', 'People born in it')}</p>
          <p data-card-nature className="text-lg font-semibold leading-snug">{isEn ? janmaNakshatraFal(i).en : janmaNakshatraFal(i).hi}</p>
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.12] pt-2.5">
            <Fact label={say('ऊँचाई', 'Height')} value={height3(a.alt)} />
            <Fact label={say('दिशा', 'Direction')} value={`${a.az}°`} />
            <Fact label={say('शुरू', 'Starts')} value={deg(i)} />
          </dl>
        </>
      );
    } else {
      const here = scene.bodies.filter((b) => Math.floor(b.lon / 30) % 12 === picked.i).map((b) => b.name);
      const eyes = scene.bodies.filter((b) => drishtiSigns(b.key, Math.floor(b.lon / 30) % 12).some((q) => q.rashi === picked.i)).map((b) => b.name);
      title = say(`${rName(picked.i)} राशि`, rName(picked.i));
      inner = (
        <>
          <p className="text-lg leading-snug">{here.length ? say(`यहाँ अभी ${here.join(', ')}`, `Here now: ${here.join(', ')}`) : say('यहाँ अभी कोई ग्रह नहीं', 'No planet here now')}</p>
          {eyes.length > 0 && <p className="text-lg leading-snug">{say(`इस पर दृष्टि ${eyes.join(', ')}`, `Looked at by ${eyes.join(', ')}`)}</p>}
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.12] pt-2.5">
            <Fact label={say('ऊँचाई', 'Height')} value={height3(a.alt)} />
            <Fact label={say('दिशा', 'Direction')} value={`${a.az}°`} />
            <Fact label={say('राशि-अंश', 'Longitude')} value={`${picked.i * 30}° - ${picked.i * 30 + 30}°`} />
          </dl>
        </>
      );
    }
    card = (
      <section data-universe-card aria-live="polite" className={cn('text-white', mode === 'dial' ? 'px-4 pb-4' : cn('absolute inset-x-3 bottom-3 z-20 mx-auto max-h-[60%] max-w-[480px] md:left-auto md:right-4 md:mx-0 md:w-[400px] md:max-h-[80%] overflow-y-auto overscroll-contain rounded-[22px] px-4 pb-3.5 pt-2', GLASS))} style={mode !== 'dial' && goldLook && !full ? { bottom: 36 } : undefined}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-2xl font-bold leading-snug text-white">{title}</h2>
          {mode !== 'dial' && <button type="button" onClick={() => setPicked(null)} aria-label={say('बंद करें', 'Close')} className={cn('-mr-2 flex h-11 w-11 items-center justify-center rounded-full', RING)}><X className="h-6 w-6" aria-hidden="true" /></button>}
        </div>
        {inner}
      </section>
    );
  }

  const MENU: { id: LayerId; hi: string; en: string; icon: React.ReactNode }[] = [
    { id: 'grid', hi: 'जाली', en: 'Grid', icon: <Grid3x3 /> },
    { id: 'naks', hi: 'नक्षत्र', en: 'Nakshatras', icon: <Sparkles /> },
    { id: 'names', hi: 'नाम', en: 'Names', icon: <Type /> },
    { id: 'light', hi: 'उजाला', en: 'Daylight', icon: <Sun /> },
    { id: 'mark', hi: 'सामने तीर', en: 'Pointer', icon: <LocateFixed /> },
    { id: 'red', hi: 'नाइट मोड', en: 'Night mode', icon: <Eye /> },
  ];
  const line = { viewBox: '0 0 24 24', className: 'h-6 w-6', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, 'aria-hidden': true };
  const MODES: { id: Mode; label: string; icon: React.ReactNode }[] = [
    { id: 'sky', label: say('आकाश', 'Sky'), icon: <svg {...line}><path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 5v3M4.500 9.500l2 1.500M19.500 9.500l-2 1.500" /></svg> },
    { id: 'dome', label: say('पूरा गोला', 'Whole sky'), icon: <svg {...line}><circle cx="12" cy="12" r="8.500" /><path d="M8 9h.01M14.500 7.500h.01M15.500 14h.01M9.500 15.500h.01M12 11.500h.01" strokeWidth="2.600" /></svg> },
    { id: 'dial', label: say('360° चक्र', '360° chart'), icon: <svg {...line}><circle cx="12" cy="12" r="8.500" /><circle cx="12" cy="12" r="3" /><path d="M12 3.500V9M12 15v5.500M3.500 12H9M15 12h5.500" /></svg> },
  ];
  const phoneTap = () => {
    triggerHaptic('light');
    const wasSky = mode === 'sky';
    if (!wasSky) pickMode('sky');
    if (wasSky && sensor === 'on') {
      stopSensor();
      setNote(say('अब उँगली से घुमाएँ', 'Now drag with a finger'));
    } else {
      if (sensor !== 'on') void startSensor();
      setNote(say('अब फ़ोन जिधर, आसमान उधर', 'The sky follows the phone'));
    }
  };
  const menuButton = (
    <button type="button" data-menu aria-expanded={sheet === 'menu'} aria-label={say('क्या-क्या दिखे', 'What to show')} title={say('क्या-क्या दिखे', 'What to show')} onClick={() => { triggerHaptic('light'); setNote(''); setSheet((v) => (v === 'menu' ? null : 'menu')); }} className={cn(ICON, sheet === 'menu' ? 'bg-white text-[#0A1024]' : below && layers.ground ? 'text-[#FFC93C]' : 'text-white')}><LayersIcon className="h-[22px] w-[22px]" aria-hidden="true" /></button>
  );
  /** छोटा पॉपअप: आसमान पीछे दिखता रहता है और चुनते ही बदलता है */
  const menuPop = sheet === 'menu' && (
    <div data-menu-pop role="group" aria-label={say('क्या-क्या दिखे', 'What to show')} className={cn('pointer-events-auto w-[264px] divide-y divide-white/[0.12] rounded-[22px] px-3', GLASS)}>
      {mode !== 'dial' && (
        <div className="grid grid-cols-3 gap-y-2 py-3">
          {[...MENU.map((m) => ({ key: m.id, on: layers[m.id], label: say(m.hi, m.en), icon: m.icon, go: () => toggle(m.id) }))].map((t) => (
            <button key={t.key} type="button" data-layer={t.key} aria-pressed={t.on} onClick={t.go} className={cn('flex flex-col items-center gap-1 rounded-xl text-[0.9375rem] font-medium leading-tight', RING)}>
              <span className={cn('flex h-11 w-11 items-center justify-center rounded-full transition-colors motion-reduce:transition-none [&_svg]:h-5 [&_svg]:w-5', t.on ? 'bg-white text-[#0A1024]' : 'bg-white/[0.12] text-white')}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {mode === 'sky' && (
        <div data-under className="grid grid-cols-[2fr_3fr] py-1.5" role="group" aria-label={say('पैरों के नीचे क्या दिखे', 'What to show below')}>
          {([[true, say('ज़मीन', 'Ground')], [false, say('नीचे का आसमान', 'Sky below')]] as [boolean, string][]).map(([v, t]) => <button key={t} type="button" aria-pressed={layers.ground === v} onClick={() => toggle('ground', v)} className={cn('min-h-[44px] whitespace-nowrap rounded-xl text-base', RING, layers.ground === v ? 'font-bold text-[#FFC93C]' : 'font-medium text-white')}>{t}</button>)}
        </div>
      )}
      <button type="button" data-time onClick={() => setSheet('time')} className={cn('flex min-h-[50px] w-full items-center gap-2.5 px-1 text-left text-base font-medium', RING)}><Clock className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{fixed === null ? say('समय और जन्म का आकाश', 'Time and birth sky') : `${hour(ms)}, ${day(ms)}`}</span><ChevronRight className="h-5 w-5 shrink-0 opacity-70" aria-hidden="true" /></button>
      <button type="button" data-full-row role="switch" aria-checked={isMax} onClick={isMax ? closeFull : openFull} className={cn('flex min-h-[50px] w-full items-center gap-2.5 px-1 text-left text-base font-medium', RING)}>{isMax ? <Minimize2 className="h-5 w-5 shrink-0" aria-hidden="true" /> : <Maximize2 className="h-5 w-5 shrink-0" aria-hidden="true" />}<span className="flex-1">{say('फ़ुल स्क्रीन', 'Full screen')}</span><span aria-hidden="true" className={cn('flex h-6 w-10 items-center rounded-full p-0.5', isMax ? 'justify-end bg-[#FFC93C]' : 'justify-start bg-white/25')}><span className="h-5 w-5 rounded-full bg-white" /></span></button>
    </div>
  );
  const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
  const shift = (days: number) => { setPlaying(false); setFixed(ms + days * 86400000); };
  const status = (k: PlanetKey) => {
    const { alt } = scene.alts[k];
    if (k === 'rahu' || k === 'ketu') return say('छाया ग्रह', 'Shadow point');
    if (alt > 0) return k === 'sun' || k === 'moon' || scene.sunAlt < -6 ? say('अभी ऊपर है', 'Up now') : say('ऊपर है, पर उजाला है', 'Up, but it is light');
    return say('अभी ज़मीन के नीचे', 'Below the ground now');
  };
  const spot = lookAngles(lens.current.view);

  return (
    <div
      ref={root}
      data-universe={mode}
      data-sensor={sensor}
      data-no-swipe
      className={cn('overflow-hidden bg-[#070A18] text-white', full ? 'fixed inset-0 z-[45]' : 'relative')}
      style={full ? undefined : { height }}
    >
      {mode !== 'dial' ? (
        <canvas
          ref={canvas}
          role="img"
          aria-label={say('असली आसमान: ग्रह और नक्षत्र। सूची के लिए खोज खोलें।', 'The real sky with planets and nakshatras. Open search for a list.')}
          className="absolute inset-0 h-full w-full cursor-grab touch-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#FFC93C] active:cursor-grabbing"
          onPointerDown={(e) => {
            touch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            tap.current = touch.current.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={(e) => { touch.current.delete(e.pointerId); tap.current = null; }}
          tabIndex={0}
          onKeyDown={(e) => {
            const step = zoom.current.sky / 12;
            const key = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
            if (e.key === '+' || e.key === '=') zoomBy(0.88);
            else if (e.key === '-') zoomBy(1.14);
            else if (key && mode === 'dome') hand.current.dome = (hand.current.dome - key[0] + 360) % 360;
            else if (key && sensor !== 'on') {
              hand.current.az = (hand.current.az + key[0] + 360) % 360;
              hand.current.alt = Math.max(-88, Math.min(88, hand.current.alt + key[1]));
            } else return;
            e.preventDefault();
            ask();
          }}
          onWheel={(e) => zoomBy(Math.exp(e.deltaY * 0.001))}
        />
      ) : (
        <div className="absolute inset-0 overflow-y-auto overscroll-contain pb-24 pt-[calc(4.75rem+env(safe-area-inset-top))]" style={{ '--app-ink': '#0B1130', '--app-ink-soft': '#27336F', '--app-sun': '#FFC93C', '--app-sun-fg': '#141B4D' } as React.CSSProperties}>
          <div className="mx-auto max-w-[1100px] lg:grid lg:min-h-full lg:grid-cols-[3fr_2fr] lg:items-center lg:gap-6 lg:px-6 lg:[&_[data-sky-dial]]:max-w-[min(680px,calc(100dvh-11rem))]">
          <div><SkyDial planets={scene.bodies.map((b) => ({ key: b.key, lon: b.lon, rashi: Math.floor(b.lon / 30) % 12, name: b.name }))} selected={picked?.kind === 'planet' ? picked.key : 'jupiter'} onSelect={(key) => { triggerHaptic('light'); setPicked({ kind: 'planet', key }); }} looks={looks} /></div>
          {card}
          </div>
        </div>
      )}

      {/* ---- ऊपर: बस एक छोटी पट्टी और एक आइकन ---- */}
      <h1 className="sr-only">My Universe</h1>
      <div data-chrome aria-hidden={bare || undefined} className={cn('pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 px-2 pt-[calc(0.3rem+env(safe-area-inset-top))] transition-opacity duration-200 motion-reduce:transition-none', bare && 'invisible opacity-0')}>
        <div data-top className={cn('pointer-events-auto min-w-0 rounded-2xl bg-[#0A1024]/40 px-2.5 py-1', INK)}>
          <button type="button" data-clock onClick={() => setSheet('time')} className={cn('block max-w-full truncate rounded-md py-0.5 text-left text-[0.9375rem] font-bold leading-tight', RING)}>{born ? say('मेरे जन्म का आकाश', 'My birth sky') : 'My Universe'} <span className="font-medium text-[#FFC93C]">({fixed === null ? `${say('अभी', 'now')} ${hour(ms)}` : `${day(ms, born)}, ${hour(ms)}`})</span></button>
          {mode === 'sky' && (
            <button type="button" data-readout onClick={() => setSheet('info')} className={cn('block max-w-full rounded-md pb-0.5 text-left text-[0.8125rem] leading-tight', RING)}>
              <b ref={frontText} data-front className="mr-2 font-semibold" />
              <span className="whitespace-nowrap text-white/90"><span className="sr-only">{say('ऊँचाई', 'Height')} </span><span aria-hidden="true">↕</span> <span ref={altText} /><span className="sr-only"> {say('दिशा', 'Direction')} </span><span aria-hidden="true" className="ml-2">↔</span> <span ref={azText} /></span>
            </button>
          )}
          {born && birthNak !== null && <p className="pb-0.5 text-[0.8125rem] font-semibold leading-tight">{say(`जन्म नक्षत्र ${nName(birthNak)}`, `Birth nakshatra ${nName(birthNak)}`)}</p>}
        </div>
        <div className="pointer-events-auto flex shrink-0 rounded-full bg-[#0A1024]/40 text-white">
          <button type="button" data-search onClick={() => setSheet('search')} aria-label={say('ग्रह या नक्षत्र खोजें', 'Find a planet or nakshatra')} title={say('खोजें', 'Find')} className={ICON}><Search className="h-[21px] w-[21px]" aria-hidden="true" /></button>
          <button type="button" data-full onClick={isMax ? closeFull : openFull} aria-label={isMax ? say('फ़ुल स्क्रीन बंद करें', 'Leave full screen') : say('फ़ुल स्क्रीन', 'Full screen')} title={say('फ़ुल स्क्रीन', 'Full screen')} className={ICON}>{isMax ? <Minimize2 className="h-[21px] w-[21px]" aria-hidden="true" /> : <Maximize2 className="h-[21px] w-[21px]" aria-hidden="true" />}</button>
        </div>
      </div>

      {/* ---- बीच में: तीर, अनुमति ---- */}
      {seek && mode === 'sky' && (
        <>
          <div ref={arrow} className="pointer-events-none absolute left-1/2 top-[44%] z-10 -ml-20 -mt-20 flex h-40 w-40 items-start justify-center" aria-hidden="true"><ArrowUp className="h-20 w-20 text-[#FFC93C] drop-shadow-[0_0_4px_#000]" strokeWidth={3} /></div>
          <p role="status" className="absolute inset-x-4 top-[24%] z-10 mx-auto max-w-[420px] rounded-xl bg-[#0E1530]/90 px-4 py-2 text-center text-lg font-semibold leading-snug">{say('तीर की ओर फ़ोन घुमाएँ', 'Turn the phone along the arrow')}: <b className="text-[#FFC93C]">{seek.kind === 'planet' ? pName(seek.key) : seek.kind === 'nak' ? nName(seek.i) : rName(seek.i)}</b>{seek.kind === 'planet' && seek.key === 'sun' && <span className="block text-[#FFB4A6]">{say('सूरज को सीधे कभी न देखें।', 'Never look straight at the Sun.')}</span>}</p>
        </>
      )}
      {sensor === 'ask' && mode === 'sky' && !picked && sheet === null && !bare && (
        <div className="absolute inset-x-6 top-[38%] z-10 mx-auto max-w-[360px] text-center">
          <button type="button" onClick={() => void startSensor()} className={cn('inline-flex min-h-[56px] items-center gap-2 rounded-xl bg-[#FFC93C] px-5 text-lg font-bold text-[#141B4D]', RING)}><Smartphone className="h-6 w-6" aria-hidden="true" />{say('फ़ोन घुमाकर आसमान देखें', 'Move the phone to see the sky')}</button>
        </div>
      )}

      {/* ---- नीचे: एक ही लाइन में विकल्प, तीन रूप, फ़ोन ---- */}
      {!(picked && mode !== 'dial') && (
        <div data-chrome aria-hidden={bare || undefined} className={cn('pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] transition-opacity duration-200 motion-reduce:transition-none', bare && 'invisible opacity-0')} style={goldLook && !full ? { paddingBottom: 34 } : undefined}>
          {menuPop}
          {fixed !== null && sheet !== 'menu' && (
            <div className="pointer-events-auto flex items-center gap-2">
              {born && mode === 'dome' && <button type="button" onClick={() => void share()} className={cn('inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 text-base font-semibold text-[#0A1024]', RING)}><Share2 className="h-5 w-5" aria-hidden="true" />{say('शेयर', 'Share')}</button>}
              <button type="button" data-now onClick={playing ? () => setPlaying(false) : toNow} className={cn('inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#0A1024]/70 px-4 text-base font-semibold', RING)}>{playing ? <><Pause className="h-5 w-5" aria-hidden="true" />{say('रोकें', 'Stop')}</> : <><X className="h-5 w-5" aria-hidden="true" />{say('अभी पर लौटें', 'Back to now')}</>}</button>
            </div>
          )}
          <div data-bar className={cn('pointer-events-auto flex items-center gap-1 rounded-full p-0.5', mode === 'dial' ? 'bg-[#141C3D]/95' : 'bg-[#0A1024]/40')}>
            {menuButton}
            {MODES.map((m) => <button key={m.id} type="button" data-mode={m.id} aria-pressed={mode === m.id} aria-label={m.label} title={m.label} onClick={() => { pickMode(m.id); setNote(m.label); }} className={cn(ICON, mode === m.id ? 'bg-white/[0.16] text-[#FFC93C]' : 'text-white')}>{m.icon}</button>)}
            {!mouse && <button type="button" data-phone aria-pressed={sensor === 'on' && mode === 'sky'} aria-label={say('फ़ोन के साथ घूमे', 'Follow the phone')} title={say('फ़ोन के साथ घूमे', 'Follow the phone')} onClick={phoneTap} className={cn(ICON, sensor === 'on' && mode === 'sky' ? 'bg-white/[0.16] text-[#FFC93C]' : 'text-white')}><Smartphone className="h-[22px] w-[22px]" aria-hidden="true" /></button>}
          </div>
        </div>
      )}
      {mode !== 'dial' && card}
      {(note || (sensor === 'none' && !mouse && mode === 'sky' && !picked && !bare)) && <p role="status" className="pointer-events-none absolute inset-x-4 top-[calc(4.2rem+env(safe-area-inset-top))] z-10 mx-auto max-w-[420px] rounded-xl bg-[#0E1530]/85 px-3 py-1.5 text-center text-base leading-snug">{note || say('फ़ोन की दिशा नहीं मिली। उँगली से घुमाएँ।', 'No direction from the phone. Drag with your finger.')}</p>}
      {layers.red && <div data-red className="pointer-events-none absolute inset-0 z-40 bg-[#FF2A12] mix-blend-multiply" aria-hidden="true" />}

      {/* ---- पन्ने जो नीचे से खुलते हैं ---- */}
      <BottomSheet open={sheet === 'time'} onClose={() => setSheet(null)} title={`${day(ms)}, ${hour(ms)}`}>
        <div className="flex flex-col gap-3">
          <input type="range" min={0} max={1439} value={minute} aria-label={say('दिन का समय', 'Time of day')} onChange={(e) => { setPlaying(false); setFixed(ms + (Number(e.target.value) - minute) * 60000); }} className="h-11 w-full accent-[var(--app-solid)]" />
          <div className="grid grid-cols-4 gap-2">
            {([[-30, say('−30 दिन', '−30 days')], [-1, say('−1 दिन', '−1 day')], [1, say('+1 दिन', '+1 day')], [30, say('+30 दिन', '+30 days')]] as [number, string][]).map(([n, t]) => <button key={n} type="button" onClick={() => shift(n)} className="min-h-[48px] rounded-xl border border-line bg-sheet text-base font-bold text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{num(t)}</button>)}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-play onClick={() => { setPlaying((v) => !v); setSheet(null); }} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-line bg-sheet text-lg font-bold text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}{playing ? say('रोकें', 'Stop') : say('समय चलाएँ', 'Run time')}</button>
            <button type="button" onClick={() => { toNow(); setSheet(null); }} className="min-h-[52px] rounded-xl border border-line bg-sheet text-lg font-bold text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{say('अभी', 'Now')}</button>
          </div>
          <button type="button" data-birth onClick={toBirth} className="min-h-[54px] rounded-xl bg-sun px-4 text-lg font-bold text-sun-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{birth ? say('मेरे जन्म का आकाश', 'The sky at my birth') : say('जन्म तारीख डालें, अपना आकाश देखें', 'Add your birth date to see your sky')}</button>
        </div>
      </BottomSheet>
      <BottomSheet open={sheet === 'search'} onClose={() => setSheet(null)} title={say('किसे देखना है?', 'What do you want to see?')}>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
            {PLANETS.map((k) => <button key={k} type="button" data-find={k} onClick={() => lookTo({ kind: 'planet', key: k })} className="min-h-[60px] rounded-xl border border-line bg-sheet px-3 py-1.5 text-left text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun"><span className="block text-lg font-bold leading-tight">{pName(k)}</span><span className="block text-base leading-tight text-dim">{status(k)}</span></button>)}
          </div>
          {mode !== 'dial' && (
            <>
              <h3 className="text-xl font-bold leading-snug">{say('नक्षत्र', 'Nakshatras')}</h3>
              <div className="flex flex-wrap gap-2">{NAKSHATRA_NAMES_HI.map((_, i) => <button key={i} type="button" data-find-nak={i} onClick={() => lookTo({ kind: 'nak', i })} className={cn('min-h-[44px] rounded-full border px-3.5 text-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', birthNak === i ? 'border-solid bg-solid font-bold text-solid-fg' : 'border-line bg-sheet text-text')}>{nName(i)}</button>)}</div>
              <h3 className="text-xl font-bold leading-snug">{say('राशि', 'Signs')}</h3>
              <div className="flex flex-wrap gap-2">{RASHI_NAMES_HI.map((_, i) => <button key={i} type="button" onClick={() => lookTo({ kind: 'rashi', i })} className="min-h-[44px] rounded-full border border-line bg-sheet px-3.5 text-lg text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{rName(i)}</button>)}</div>
            </>
          )}
        </div>
      </BottomSheet>
      <BottomSheet open={sheet === 'info'} onClose={() => setSheet(null)} title={say('ऊँचाई और दिशा क्या है?', 'What are height and direction?')}>
        <svg viewBox="0 0 320 150" className="w-full" aria-hidden="true" fill="none" strokeLinecap="round">
          <ellipse cx="160" cy="118" rx="140" ry="22" stroke="currentColor" strokeWidth="2" opacity="0.5" />
          <path d="M160 118L262 34" stroke="currentColor" strokeWidth="2.5" />
          <path d="M160 118L282 118" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 5" />
          <path d="M224 118A64 64 0 0 0 209 77" stroke="#E58A00" strokeWidth="4" />
          <path d="M160 96A62 11 0 0 1 222 114" stroke="#1D7FD1" strokeWidth="4" />
          <circle cx="262" cy="34" r="9" fill="#F0A93A" /><circle cx="160" cy="118" r="6" fill="currentColor" />
          <g fill="currentColor" fontSize="15" fontWeight="700"><text x="232" y="92">{say('ऊँचाई', 'Height')}</text><text x="112" y="88">{say('दिशा', 'Direction')}</text><text x="146" y="144">{say('आप', 'You')}</text></g>
        </svg>
        <dl data-meaning className="flex flex-col gap-3 text-lg leading-snug">
          {([
            [say('ऊँचाई', 'Height (altitude)'), num(height3(Math.round(spot.alt))), say('ज़मीन की सीध से कितना ऊपर या नीचे। 0° ज़मीन की सीध, 90° ठीक सिर के ऊपर, और नीचे का मतलब पैरों की ओर।', 'How far above or below the level ground. 0° is level, 90° is straight overhead.')],
            [say('दिशा', 'Direction (azimuth)'), num(`${Math.round(spot.az) % 360}° ${dirWord(spot.az, isEn)}`), say('उत्तर से दाईं ओर कितना घूमे। उत्तर 0°, पूर्व 90°, दक्षिण 180°, पश्चिम 270°।', 'How far you turned right from north. North 0°, east 90°, south 180°, west 270°.')],
            [say('राशि-अंश', 'Longitude in the zodiac'), num('0° - 360°'), say('ग्रह राशि चक्र में कहाँ है। मेष 0° से शुरू, हर राशि 30° की।', 'Where a planet is on the zodiac. It starts at Mesha 0°, and each sign is 30°.')],
            [say('आपकी जगह', 'Your place'), num(`${city.lat.toFixed(2)}°, ${city.lon.toFixed(2)}°`), say(`${city.nameHi} का अक्षांश और देशांतर। शहर गलत हो तो सेटिंग में बदलें, नहीं तो आसमान सही नहीं बैठेगा।`, `Latitude and longitude of ${city.nameEn ?? city.nameHi}. If the city is wrong, change it in settings or the sky will not line up.`)],
          ] as [string, string, string][]).map(([t, v, d]) => <div key={t}><dt className="font-bold">{t} <span className="text-dim">{v}</span></dt><dd>{d}</dd></div>)}
        </dl>
        <p className="mt-3 text-lg leading-snug">{say('आसमान थोड़ा टेढ़ा बैठे तो उँगली से दाएँ-बाएँ खिसकाकर मिला लें।', 'If the sky sits a little off, drag it left or right to line it up.')}</p>
        <p className="mt-3 text-base leading-snug text-dim">{say('तारों की सूची', 'Star list')}: d3-celestial, © 2015 Olaf Frohn, <a href="/licenses-d3-celestial.txt" target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">BSD-3-Clause</a></p>
      </BottomSheet>
    </div>
  );
};
