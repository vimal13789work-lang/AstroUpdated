/** My Universe: फ़ोन जिधर, असली आसमान उधर। ग्रह, नक्षत्र, राशियाँ, दृष्टि, ऊँचाई-दिशा, जन्म का आकाश और 360° चक्र। */
import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Bell, BellRing, Camera, Check, ChevronRight, Clock, Columns2, Download, Eclipse, Eye, Grid3x3, Image as ImageIcon, Info, Layers as LayersIcon, ListChecks, LocateFixed, Maximize2, Minimize2, Moon, Pause, Play, Route, Search, Share2, Smartphone, Sparkles, Star, Sun, Telescope, Type, Volume2, Wand2, X, CircleHelp } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { gocharAny, janmaNakshatraFal } from '../../lib/bookRules';
import { cityAtUtc } from '../../lib/cityTime';
import { drishtiSigns } from '../../lib/drishti';
import { NAKSHATRA_NAMES_EN, NAKSHATRA_NAMES_HI, PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { lonLat } from '../../lib/phoneToEcliptic';
import { startPhoneView } from '../../lib/phoneView';
import { dirWord, lookAngles, viewAt, type V3, type View } from '../../lib/pointSky';
import { nakshatraAt, NAK_SPAN } from '../../lib/skyDial';
import { calculateLocalSkyDome } from '../../lib/skyDomeAstronomy';
import { NAK_STARS, dot, easeView, lensScale, riseAndSet, turnBy, yawView, type Lens } from '../../lib/universe';
import { loadAlerts, turnOffAlerts, turnOnAlerts } from '../../lib/pushAlerts';
import { dayPath, moonPhase } from '../../lib/skyEvents';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import type { PlanetKey } from '../../lib/vedicKundali';
import { BottomSheet, useSay } from '../app/kit';
import { SkyDial } from '../sky/SkyDial';
import { nakBrief, nakFacts, planetBrief, planetMeans, planetSky, rashiLord } from './about';
import { drawSky, forgetLabels, type LayerId, type Layers, type Mark, type Pick } from './draw';
import type { Stop, Words } from './Extras';
import { makeScene, type FullScene } from './scene';
import { canSpeak, hush, speak } from './speak';
import { NAK_SYMBOLS } from './symbols';
import { TimeStrip } from './TimeStrip';

const Tonight = lazy(() => import('./Extras').then((m) => ({ default: m.Tonight })));
const CloseUp = lazy(() => import('./Extras').then((m) => ({ default: m.CloseUp })));
const EclipseShow = lazy(() => import('./Extras').then((m) => ({ default: m.EclipseShow })));
const TwoSkies = lazy(() => import('./Extras').then((m) => ({ default: m.TwoSkies })));
const SeenList = lazy(() => import('./Extras').then((m) => ({ default: m.SeenList })));
const Tour = lazy(() => import('./Extras').then((m) => ({ default: m.Tour })));
const Quiz = lazy(() => import('./Extras').then((m) => ({ default: m.Quiz })));
/** दूरबीन वाला चित्र इन्हीं का है */
const CLOSE: PlanetKey[] = ['moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
const SEEN = 'astropi_universe_seen_v1';
const savedSeen = (): string[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(SEEN) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
};
const canShare = (f: File) => !!navigator.canShare?.({ files: [f] });
const seenId = (p: Pick) => (p.kind === 'planet' ? p.key : `n${p.i}`);

export interface BirthMoment { ms: number; city: CityLocation; name: string }
type Mode = 'sky' | 'dome' | 'dial';
type Sensor = 'off' | 'ask' | 'wait' | 'on' | 'none';

const D = Math.PI / 180;
const STORE = 'astropi_universe_layers_v1';
const BASE: Layers = { grid: false, naks: true, ground: true, light: false, names: true, red: false, mark: true, auto: true };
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
  const [sheet, setSheet] = useState<'menu' | 'time' | 'search' | 'info' | 'tonight' | 'close' | 'eclipse' | 'two' | 'seen' | 'photo' | null>(null);
  const [tab, setTab] = useState<'show' | 'more'>('show');
  /** आसमान के ऊपर चलने वाला काम */
  const [act, setAct] = useState<{ kind: 'tour'; stops: Stop[] } | { kind: 'quiz'; up: number[] } | null>(null);
  const [ask, setAsk] = useState<{ i: number; shown: boolean } | null>(null);
  /** टूर जिसकी बात कर रहा है */
  const [focus, setFocus] = useState<Pick | null>(null);
  const [strip, setStrip] = useState(false);
  const [talk, setTalk] = useState(false);
  const [way, setWay] = useState(false);
  const [seen, setSeen] = useState(savedSeen);
  const [close, setClose] = useState<PlanetKey>('jupiter');
  const [alerts, setAlerts] = useState(loadAlerts);
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<{ url: string; file: File } | null>(null);
  const [cam, setCam] = useState(false);
  /** तीर अभी किस पर है: नीचे की छोटी पट्टी इसी की है */
  const [front, setFront] = useState<Pick | null>(null);
  const [fixes, setFixes] = useState<Partial<Record<PlanetKey, [string, string]>>>({});
  useEffect(() => {
    // लाल किताब की फ़ाइल बड़ी है, इसलिए आसमान खुलने के बाद आती है
    let on = true;
    const t = window.setTimeout(() => void import('../../lib/lalKitabDeepEngine').then((m) => { if (on) setFixes(Object.fromEntries(Object.entries(m.LAL_KITAB_PLANET_SHORT).map(([k, v]) => [k, [v.pocketCharmHi, v.pocketCharmEn]]))); }, () => undefined), 1500);
    return () => { on = false; window.clearTimeout(t); };
  }, []);
  const [jump, setJump] = useState<Pick | null>(null);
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
  const scene: FullScene = useMemo(() => makeScene(ms, city, birthNak, isEn, num), [ms, city, isEn, birthNak]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const hud = useRef({ at: 0, front: '', below: false, aim: '', timer: 0, pill: 0 });
  /** लैपटॉप: माउस जिस पर टिका है */
  const hover = useRef<Pick | null>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const altText = useRef<HTMLElement>(null);
  const azText = useRef<HTMLElement>(null);
  const frontText = useRef<HTMLElement>(null);
  const arrow = useRef<HTMLDivElement>(null);
  const hourOf = useRef<(t: number) => string>(() => '');
  const pathKey = way && picked?.kind === 'planet' ? picked.key : null;
  const pathDay = Math.floor(ms / 3600000);
  const path = useMemo(() => {
    if (!pathKey) return [];
    const list = dayPath(pathKey, pathDay * 3600000, city);
    return list.map(({ t, v }, i) => ({ v, text: i === 0 || i === list.length - 1 || (Math.round(t / 60000 + cityAtUtc(city, t).tzOffset * 60) % 120 === 0) ? hourOf.current(t) : '' }));
  }, [pathKey, pathDay, city]);
  const now3 = { scene, layers, picked, looks, mode, full, seek, sensor, isEn, num, whereIs, bare, path, cam, ask, focus, act: act !== null };
  const live = useRef(now3);
  live.current = now3;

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
    const avoid: [number, number, number, number][] = s.bare ? [] : [[0, 0, Math.min(l.w - 104, 270), 56], [l.w - 104, 0, l.w, 56], ...(s.picked || s.act ? [] : [[l.w / 2 - 126, l.h - 66, l.w / 2 + 126, l.h], ...(hud.current.pill ? [[l.w / 2 - 170, l.h - 68 - hud.current.pill, l.w / 2 + 170, l.h - 60]] : [])] as [number, number, number, number][])];
    const dpr = c.width / l.w;
    const near = s.scene.bodies.map((b) => ({ b, off: Math.acos(Math.min(1, dot(b.v, view.look))) / D })).sort((p, q) => p.off - q.off)[0];
    const naks = NAK_STARS.map((_, i) => ({ i, off: Math.acos(Math.min(1, dot(whereIs({ kind: 'nak', i }, s.scene), view.look))) / D })).sort((p, q) => p.off - q.off)[0];
    // ऊपर जिसका नाम सबसे पहले लिखा है, तीर उसी पर
    const ahead: Pick | null = s.mode !== 'sky' || s.seek || s.ask ? null : s.act ? s.focus : hover.current ? hover.current : near.off < 7 ? { kind: 'planet', key: near.b.key } : naks.off < 11 ? { kind: 'nak', i: naks.i } : Math.abs(lonLat(s.scene.to(view.look)).lat) < 22 ? { kind: 'rashi', i: Math.floor(lonLat(s.scene.to(view.look)).lon / 30) % 12 } : null;
    marks.current = drawSky(x, { lens: l, dpr, scene: s.scene, layers: s.ask ? { ...s.layers, naks: true, ground: true, names: false, mark: false } : s.cam ? { ...s.layers, ground: false, light: false } : s.layers, picked: s.ask?.shown ? { kind: 'nak', i: s.ask.i } : s.picked, looks: s.path.length ? [] : s.looks, path: s.path, clear: s.cam && s.mode === 'sky', ask: s.ask ? s.ask.i : null, dome: s.mode === 'dome', black: s.full, avoid, light: pace.current.level === 2, front: ahead });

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
      // पल भर टिके तभी बदले, ताकि घुमाते समय पट्टी झपके नहीं
      const aimId = ahead ? ahead.kind + seenId(ahead) : '';
      if (aimId !== hud.current.aim) {
        hud.current.aim = aimId;
        window.clearTimeout(hud.current.timer);
        hud.current.timer = window.setTimeout(() => setFront(ahead), 160);
      }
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
  const redraw = useCallback(() => { if (!frame.current) frame.current = requestAnimationFrame(paint); }, [paint]);
  again.current = redraw;
  useEffect(() => { redraw(); });
  useEffect(() => () => { cancelAnimationFrame(frame.current); frame.current = 0; window.clearTimeout(hud.current.timer); hud.current.aim = ''; }, [paint]);
  useEffect(() => { void document.fonts?.load('700 18px "Anek Devanagari Variable"', 'अ').then(() => { forgetLabels(); redraw(); }, () => undefined); }, [redraw]);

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
      redraw();
    };
    window.scrollTo(0, 0);
    fit();
    const watch = new ResizeObserver(fit);
    if (canvas.current) watch.observe(canvas.current);
    window.addEventListener('resize', fit);
    // पूरी स्क्रीन से लौटने पर नीचे के टैब थोड़ी देर में आते हैं
    const later = [80, 350].map((n) => window.setTimeout(fit, n));
    return () => { later.forEach((n) => window.clearTimeout(n)); watch.disconnect(); window.removeEventListener('resize', fit); };
  }, [full, mode, redraw]);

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
      redraw();
    }, () => setSensor((s) => (s === 'on' ? s : 'none')));
    if (alive.current && mine === turnNo.current) stop.current = end; else end();
  }, [redraw]);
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
    if (!was) {
      if (e.pointerType !== 'mouse' || mode !== 'sky') return;
      const box = e.currentTarget.getBoundingClientRect();
      const [px, py] = [e.clientX - box.left, e.clientY - box.top];
      const hit = marks.current.map((m) => ({ m, d: Math.hypot(m.x - px, m.y - py) })).filter(({ m, d }) => d < m.r).sort((a, b) => a.d * (a.m.pick.kind === 'planet' ? 0.4 : 1) - b.d * (b.m.pick.kind === 'planet' ? 0.4 : 1))[0]?.m.pick ?? null;
      if (!same(hit, hover.current)) { hover.current = hit; redraw(); }
      return;
    }
    hover.current = null;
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
    redraw();
  };
  const zoomBy = (k: number) => {
    if (mode === 'dome') zoom.current.dome = Math.max(70, Math.min(215, zoom.current.dome * k));
    else {
      // सबसे पास पहुँचकर भी और ज़ूम करें तो दूरबीन वाला चित्र
      if (zoom.current.sky <= 18 && k < 0.985 && sheet === null && !act) {
        const near = scene.bodies.filter((b) => CLOSE.includes(b.key)).map((b) => ({ key: b.key, off: Math.acos(Math.min(1, dot(b.v, lens.current.view.look))) / D })).sort((a, b) => a.off - b.off)[0];
        const key = picked?.kind === 'planet' && CLOSE.includes(picked.key) ? picked.key : near.off < 7 ? near.key : null;
        if (key) { touch.current.clear(); zoom.current.sky = 40; openClose(key); return; }
      }
      zoom.current.sky = Math.max(18, Math.min(120, zoom.current.sky * k));
    }
    redraw();
  };
  const up = (e: React.PointerEvent) => {
    touch.current.delete(e.pointerId);
    const t = tap.current;
    tap.current = null;
    if (!t || performance.now() - t.t > 500 || act) return;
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
    if (!hit) setWay(false);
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
    aim(p);
    setPicked(p);
  };
  /** उँगली वाला आसमान खुद घूमकर वहाँ पहुँचे */
  const aim = (p: Pick, lift = 0.22) => {
    const v = whereIs(p);
    hand.current.az = (Math.atan2(v[0], v[1]) / D + 360) % 360;
    // नीचे कार्ड खुलता है, इसलिए चीज़ थोड़ी ऊपर रहे
    hand.current.alt = Math.max(-88, Math.min(88, Math.asin(v[2]) / D - zoom.current.sky * lift));
    redraw();
  };
  const goAt = (t: number, p: Pick) => { setSheet(null); setPlaying(false); setBorn(false); setFixed(Math.round(t / 60000) * 60000); setJump(p); };
  useEffect(() => {
    if (!jump) return;
    setJump(null);
    lookTo(jump);
  }, [jump, scene]); // eslint-disable-line react-hooks/exhaustive-deps
  const openClose = (key: PlanetKey) => { triggerHaptic('light'); setClose(key); setSheet('close'); };

  /* ---- कैमरा: आसमान के नाम असली दृश्य के ऊपर ---- */
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const camOff = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setCam(false);
    zoom.current.sky = 66;
  }, []);
  const camOn = async () => {
    setSheet(null);
    // iPhone दोनों इजाज़त सिर्फ़ उँगली के तुरंत बाद पूछता है
    if (sensor !== 'on') void startSensor();
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      if (!alive.current) return got.getTracks().forEach((t) => t.stop());
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = got;
      got.getVideoTracks()[0]?.addEventListener('ended', camOff);
      setPicked(null);
      setMode('sky');
      // आम फ़ोन का मुख्य कैमरा लंबी तरफ़ लगभग 69° देखता है
      const { w, h } = lens.current;
      zoom.current.sky = Math.max(18, (2 * Math.atan((Math.min(w, h) / Math.max(w, h)) * Math.tan(34.5 * D))) / D);
      setCam(true);
      setNote(say('नाम थोड़ा हटे हों तो उँगली से खिसका लें।', 'If the names are off, drag them into place.'));
    } catch (err) {
      setNote((err as Error).name === 'NotAllowedError' ? say('कैमरे की इजाज़त नहीं मिली। ब्राउज़र की साइट सेटिंग में Camera को Allow करें।', 'The camera is blocked. Allow it in your browser’s site settings.') : say('इस फ़ोन पर कैमरा नहीं खुला।', 'The camera did not open on this device.'));
    }
  };
  useEffect(() => {
    if (cam && video.current && stream.current) { video.current.srcObject = stream.current; void video.current.play().catch(() => undefined); }
  }, [cam]);
  useEffect(() => { if (mode !== 'sky' && cam) camOff(); }, [mode, cam, camOff]);
  useEffect(() => {
    // दूसरी ऐप पर जाते ही कैमरा बंद
    const away = () => { if (document.hidden) { if (stream.current) camOff(); hush(); } };
    document.addEventListener('visibilitychange', away);
    return () => { document.removeEventListener('visibilitychange', away); stream.current?.getTracks().forEach((t) => t.stop()); hush(); };
  }, [camOff]);
  const toggle = (id: LayerId, value?: boolean) => {
    triggerHaptic('light');
    setLayers((old) => {
      const next = { ...old, [id]: value ?? !old[id] };
      try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const startAct = (make: () => NonNullable<typeof act>) => {
    setSheet(null);
    setPicked(null);
    setSeek(null);
    setStrip(false);
    setNote('');
    setBare(false);
    setWay(false);
    if (cam) camOff();
    wasOn.current = sensor === 'on';
    if (sensor === 'on') stopSensor();
    setMode('sky');
    zoom.current.sky = 66;
    setAct(make());
  };
  const wasOn = useRef(false);
  const endAct = () => {
    hush();
    setAct(null);
    setAsk(null);
    setFocus(null);
    setMode('sky');
    if (wasOn.current) void startSensor();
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
  const mine = () => { if (birthNak === null) { setSheet(null); onAddBirth(); } else lookTo({ kind: 'nak', i: birthNak }); };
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
  hourOf.current = hour;
  const words: Words = { hour, day };
  /** जन्म का समय जन्म के शहर की घड़ी से */
  const birthWhen = birth ? (() => { const gap = (cityAtUtc(birth.city, birth.ms).tzOffset - cityAtUtc(city, birth.ms).tzOffset) * 3600000; return `${day(birth.ms + gap, true)}, ${hour(birth.ms + gap)}`; })() : '';
  const show = async (c: HTMLCanvasElement, name: string) => {
    const blob = await new Promise<Blob | null>((yes) => c.toBlob(yes, 'image/jpeg', 0.92));
    if (!blob) return setNote(say('तस्वीर नहीं बनी। दोबारा कोशिश करें।', 'The picture was not made. Please try again.'));
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto({ url: URL.createObjectURL(blob), file: new File([blob], name, { type: 'image/jpeg' }) });
    setSheet('photo');
  };
  /** अभी जो दिख रहा है वही, साफ़ और बिना बटन के */
  const snap3 = () => {
    const l = lens.current;
    const k = 1080 / l.w;
    const c = document.createElement('canvas');
    [c.width, c.height] = [1080, Math.round((l.h + 44) * k)];
    const x = c.getContext('2d')!;
    const sky = document.createElement('canvas');
    [sky.width, sky.height] = [1080, Math.round(l.h * k)];
    const behind = cam && video.current?.videoWidth ? video.current : null;
    drawSky(sky.getContext('2d')!, { lens: { ...l }, dpr: k, scene, layers: cam ? { ...layers, ground: false, light: false, mark: false } : { ...layers, mark: false }, picked, looks, path, clear: !!behind, dome: mode === 'dome', black: true });
    x.fillStyle = '#000';
    x.fillRect(0, 0, c.width, c.height);
    if (behind) {
      const z = Math.max(sky.width / behind.videoWidth, sky.height / behind.videoHeight);
      const [w, h] = [behind.videoWidth * z, behind.videoHeight * z];
      x.save();
      x.beginPath();
      x.rect(0, 0, sky.width, sky.height);
      x.clip();
      x.drawImage(behind, (sky.width - w) / 2, (sky.height - h) / 2, w, h);
      x.restore();
    }
    x.drawImage(sky, 0, 0);
    x.setTransform(k, 0, 0, k, 0, 0);
    x.font = '600 14px "Anek Devanagari Variable", system-ui, sans-serif';
    x.fillStyle = '#FFFFFF';
    x.fillText(`${day(ms, born)}, ${hour(ms)}`, 12, l.h + 27);
    x.textAlign = 'right';
    x.fillStyle = '#AEB9DE';
    x.fillText('astro.privacy360.online', l.w - 12, l.h + 27);
    void show(c, 'my-universe.jpg');
  };
  const save = () => {
    if (!photo) return;
    const a = document.createElement('a');
    a.href = photo.url;
    a.download = photo.file.name;
    a.click();
    setNote(say('तस्वीर सहेज दी।', 'Picture saved.'));
    setSheet(null);
  };
  const send = async () => {
    if (!photo) return;
    try {
      await navigator.share({ files: [photo.file] });
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setNote(say('शेयर नहीं हुआ। दोबारा कोशिश करें।', 'Sharing failed. Please try again.'));
    }
  };
  const share = () => {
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
    void show(c, 'my-birth-sky.jpg');
  };

  /* ---- ग्रह, नक्षत्र या राशि का छोटा कार्ड ---- */
  const slot = Math.floor(ms / 600000);
  const rise = useMemo(() => (picked?.kind === 'planet' ? riseAndSet(picked.key, slot * 600000, city) : null), [picked, slot, city]);
  const angles = (v: V3) => ({ alt: Math.round(Math.asin(Math.max(-1, Math.min(1, v[2]))) / D), az: Math.round((Math.atan2(v[0], v[1]) / D + 360) % 360) % 360 });
  const phase = useMemo(() => (picked?.kind === 'planet' && picked.key === 'moon' ? moonPhase(slot * 600000) : null), [picked, slot]);
  /** ऊँचाई, दिशा और बाक़ी अंक एक ही लाइन में */
  const Line: React.FC<{ v: V3; more: string }> = ({ v, more }) => {
    const a = angles(v);
    return <p data-card-line className="mt-1 text-[0.875rem] leading-snug text-[#CFD8F5]">{num(`${a.alt >= 0 ? say(`${a.alt}° ऊपर`, `${a.alt}° up`) : say(`${-a.alt}° नीचे`, `${-a.alt}° below`)}, ${dirWord(a.az, isEn)} ${a.az}°, ${more}`)}</p>;
  };
  const height3 = (alt: number) => (alt >= 0 ? say(`${alt}° ऊपर`, `${alt}° up`) : say(`${-alt}° नीचे`, `${-alt}° below`));
  const Soft: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="text-[#AEB9DE]">{children} </span>;
  const cardBox = useRef<HTMLDivElement>(null);
  const readCard = () => {
    if (!speak(cardBox.current?.innerText.replace(/\n+/g, '। ').replace(/°/g, say(' अंश', ' degrees')) ?? '', isEn)) setNote(say('इस फ़ोन में हिन्दी आवाज़ नहीं है। फ़ोन की Text-to-speech सेटिंग से हिन्दी डालें।', 'This device has no voice for this language.'));
  };
  const cardId = picked ? seenId(picked) + picked.kind : '';
  useEffect(() => { if (talk && picked) readCard(); else hush(); }, [cardId, talk]); // eslint-disable-line react-hooks/exhaustive-deps
  const mark = (id: string) => {
    triggerHaptic('medium');
    setSeen((old) => {
      const next = old.includes(id) ? old.filter((q) => q !== id) : [...old, id];
      try { localStorage.setItem(SEEN, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const called = (k: PlanetKey) => alerts.on && !!alerts.prefs.planets?.includes(k);
  const call = async (k: PlanetKey) => {
    if (busy) return;
    setBusy(true);
    const had = called(k);
    // सूचना पहले से बंद हो तो सिर्फ़ यही ग्रह चालू करें, बाकी अपने आप नहीं
    const base = alerts.on ? alerts.prefs : { rahu: false, abhijit: false, festival: false, planets: [] };
    const prefs = { ...base, planets: had ? (base.planets ?? []).filter((q) => q !== k) : [...(base.planets ?? []), k] };
    if (!prefs.rahu && !prefs.abhijit && !prefs.festival && !prefs.planets.length) {
      await turnOffAlerts();
      setNote(say('सूचना बंद।', 'Alert off.'));
    } else {
      const bad = await turnOnAlerts(home, prefs, isEn);
      setNote(bad === null ? (had ? say('सूचना बंद।', 'Alert off.') : say(`${pName(k)} दिखने से पहले सूचना आएगी।`, `You will get an alert before ${pName(k)} shows.`))
        : bad === 'install-first' ? say('iPhone पर पहले ऐप को Home Screen पर लगाएँ, फिर सूचना चलेगी।', 'On iPhone, add the app to your Home Screen first.')
          : bad === 'denied' ? say('फ़ोन ने सूचना रोकी है। साइट सेटिंग में Notifications को Allow करें।', 'Notifications are blocked. Allow them in the site settings.')
            : bad === 'offline' ? say('इंटरनेट देखें और दोबारा दबाएँ।', 'Check your internet and try again.') : say('इस ब्राउज़र में सूचना नहीं चलती। Chrome में खोलें।', 'This browser does not support alerts. Try Chrome.'));
    }
    setAlerts(loadAlerts());
    setBusy(false);
  };
  let card: React.ReactNode = null;
  if (picked) {
    const v = whereIs(picked);
    let title = '';
    let inner: React.ReactNode = null;
    const P = 'text-[0.9375rem] leading-snug';
    if (picked.kind === 'planet') {
      const b = scene.bodies.find((q) => q.key === picked.key)!;
      const rashi = Math.floor(b.lon / 30) % 12;
      const nak = nakshatraAt(b.lon);
      const fal = moonRashi === null || born ? null : gocharAny(picked.key, ((rashi - moonRashi + 12) % 12) + 1);
      const means = planetMeans(picked.key, isEn);
      const times = rise ? (rise.set && rise.rise && rise.set < rise.rise ? [['डूबेगा', 'sets', rise.set], ['उगेगा', 'rises', rise.rise]] : [['उगेगा', 'rises', rise.rise], ['डूबेगा', 'sets', rise.set]]) as [string, string, number | null][] : [];
      title = b.name;
      inner = (
        <>
          <p data-card-place className={cn(P, 'font-semibold')}>{num(say(`${rName(rashi)} राशि ${Math.floor(b.lon % 30)}°, ${nName(nak.index)} नक्षत्र, चरण ${nak.pada}`, `${rName(rashi)} ${Math.floor(b.lon % 30)}°, ${nName(nak.index)}, pada ${nak.pada}`))}</p>
          <p data-card-sky className={cn(P, 'mt-1')}>{num(planetSky(picked.key, isEn))}</p>
          {phase && <p data-card-phase className={P}>{num(say(`अभी ${Math.round(phase.lit * 100)}% चमका, ${phase.waxing ? 'बढ़ता' : 'घटता'} चाँद। पूर्णिमा ${day(phase.full)}, अमावस्या ${day(phase.dark)}।`, `${Math.round(phase.lit * 100)}% lit, ${phase.waxing ? 'growing' : 'shrinking'}. Full moon ${day(phase.full)}, new moon ${day(phase.dark)}.`))}</p>}
          {means && <p data-card-means className={P}><Soft>{say('किसका कारक:', 'Stands for:')}</Soft>{means}</p>}
          {looks.length > 0 && <p className={P}><Soft>{say('दृष्टि:', 'Looks at:')}</Soft>{looks.map((q, n) => <React.Fragment key={q}>{n > 0 && ', '}<button type="button" onClick={() => (mode === 'dial' ? undefined : lookTo({ kind: 'rashi', i: q }))} className={cn('rounded font-bold text-[#FFC93C]', RING)}>{rName(q)}</button></React.Fragment>)}</p>}
          {fal && <p data-card-effect className={P}><Soft>{say('आप पर असर:', 'Effect on you:')}</Soft><b className={cn('font-semibold', { good: 'text-[#7BE0A8]', mixed: 'text-[#FFE6A8]', care: 'text-[#FFB4A6]' }[fal.tone])}>{isEn ? fal.en : fal.hi}</b></p>}
          {moonRashi === null && <button type="button" onClick={onAddBirth} className={cn('min-h-[36px] text-left text-[0.9375rem] font-semibold underline underline-offset-4', RING)}>{say('जन्म तारीख डालें, आप पर असर देखें', 'Add your birth date to see its effect on you')}</button>}
          <Line v={v} more={times.filter(([, , t]) => t).map(([hi, en, t]) => `${say(hi, en)} ${hour(t as number)}`).join(', ') || say('आँख से नहीं दिखता', 'not visible to the eye')} />
          {picked.key === 'sun' && <p className={cn(P, 'font-bold text-[#FFB4A6]')}>{say('सूरज को सीधे कभी न देखें।', 'Never look straight at the Sun.')}</p>}
        </>
      );
    } else if (picked.kind === 'nak') {
      const i = picked.i;
      const f = nakFacts(i, isEn);
      const here = scene.bodies.filter((b) => nakshatraAt(b.lon).index === i).map((b) => b.name);
      const deg = (n: number) => { const t = Math.round(n * NAK_SPAN * 60); return `${Math.floor(t / 60)}°${t % 60 ? ` ${t % 60}′` : ''}`; };
      title = say(`${nName(i)} नक्षत्र`, nName(i));
      inner = (
        <>
          {birthNak === i && <p className={cn(P, 'font-bold text-[#FFC93C]')}>{say('यह आपका जन्म नक्षत्र है', 'This is your birth nakshatra')}</p>}
          <p className={cn(P, 'font-semibold')}>{num(say(`स्वामी ${f.lord}, देवता ${f.deity}, चिह्न ${NAK_SYMBOLS[i].hi}, तारे ${NAK_STARS[i].length}`, `Lord ${f.lord}, deity ${f.deity}, symbol ${NAK_SYMBOLS[i].en}, stars ${NAK_STARS[i].length}`))}</p>
          <p data-card-nature className={cn(P, 'mt-1')}><Soft>{say('इसमें जन्मे लोग:', 'People born in it:')}</Soft>{isEn ? janmaNakshatraFal(i).en : janmaNakshatraFal(i).hi}</p>
          <p data-card-work className={P}><Soft>{say('इसमें अच्छे काम:', 'Good for:')}</Soft>{f.work}</p>
          {here.length > 0 && <p className={P}><Soft>{say('यहाँ अभी:', 'Here now:')}</Soft>{here.join(', ')}</p>}
          <Line v={v} more={`${say('राशि चक्र में', 'zodiac')} ${deg(i)} ${say('से', 'to')} ${deg(i + 1)}`} />
        </>
      );
    } else {
      const here = scene.bodies.filter((b) => Math.floor(b.lon / 30) % 12 === picked.i).map((b) => b.name);
      const eyes = scene.bodies.filter((b) => drishtiSigns(b.key, Math.floor(b.lon / 30) % 12).some((q) => q.rashi === picked.i)).map((b) => b.name);
      const inside = NAK_STARS.map((_, n) => n).filter((n) => (n + 1) * NAK_SPAN > picked.i * 30 + 0.01 && n * NAK_SPAN < picked.i * 30 + 29.99).map(nName);
      title = say(`${rName(picked.i)} राशि`, rName(picked.i));
      inner = (
        <>
          <p className={cn(P, 'font-semibold')}>{say(`स्वामी ${rashiLord(picked.i, false)}, इसमें ${inside.join(', ')} नक्षत्र`, `Lord ${rashiLord(picked.i, true)}. Holds ${inside.join(', ')}`)}</p>
          <p className={cn(P, 'mt-1')}><Soft>{say('यहाँ अभी:', 'Here now:')}</Soft>{here.length ? here.join(', ') : say('कोई ग्रह नहीं', 'no planet')}</p>
          {eyes.length > 0 && <p className={P}><Soft>{say('इस पर दृष्टि:', 'Looked at by:')}</Soft>{eyes.join(', ')}</p>}
          <Line v={v} more={`${say('राशि चक्र में', 'zodiac')} ${picked.i * 30}° ${say('से', 'to')} ${picked.i * 30 + 30}°`} />
        </>
      );
    }
    const k = picked.kind === 'planet' ? picked.key : null;
    const solid = k !== null && k !== 'rahu' && k !== 'ketu';
    const id = seenId(picked);
    const tools: { id: string; on?: boolean; label: string; icon: React.ReactNode; go: () => void }[] = [
      ...(canSpeak ? [{ id: 'talk', on: talk, label: say('सुनें', 'Listen'), icon: <Volume2 />, go: () => setTalk((q) => !q) }] : []),
      ...(k && CLOSE.includes(k) ? [{ id: 'close', label: say('पास से', 'Close-up'), icon: <Telescope />, go: () => openClose(k) }] : []),
      ...(solid && mode !== 'dial' ? [{ id: 'way', on: way, label: say('रास्ता', 'Path'), icon: <Route />, go: () => { triggerHaptic('light'); if (!way && mode === 'sky' && zoom.current.sky < 95) { zoom.current.sky = 95; } setWay(!way); } }] : []),
      ...(solid && !born ? [{ id: 'call', on: called(k), label: say('सूचना', 'Alert'), icon: called(k) ? <BellRing /> : <Bell />, go: () => void call(k) }] : []),
      ...((solid || picked.kind === 'nak') && !born ? [{ id: 'seen', on: seen.includes(id), label: say('देखा', 'Seen'), icon: <Check />, go: () => mark(id) }] : []),
    ];
    card = (
      <section data-universe-card aria-live="polite" className={cn('text-white', mode === 'dial' ? 'px-4 pb-4' : cn('absolute inset-x-2.5 bottom-2.5 z-20 mx-auto max-h-[52%] max-w-[440px] overflow-y-auto overscroll-contain rounded-[18px] px-3.5 pb-1.5 pt-1 md:left-auto md:right-4 md:mx-0 md:max-h-[80%] md:w-[380px]', GLASS))} style={mode !== 'dial' && goldLook && !full ? { bottom: 36 } : undefined}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold leading-snug text-[#FFC93C]">{title}</h2>
          {mode !== 'dial' && <button type="button" onClick={() => { setPicked(null); setWay(false); }} aria-label={say('बंद करें', 'Close')} className={cn('-mr-2.5 flex h-10 w-10 items-center justify-center rounded-full', RING)}><X className="h-5 w-5" aria-hidden="true" /></button>}
        </div>
        <div ref={cardBox} className="-mt-0.5">{inner}</div>
        {tools.length > 0 && <div data-card-tools className="mt-1.5 flex border-t border-white/[0.12] pt-0.5">{tools.map((t) => <button key={t.id} type="button" data-tool={t.id} aria-pressed={t.on} disabled={t.id === 'call' && busy} onClick={t.go} className={cn('flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-[0.75rem] leading-none disabled:opacity-60 [&_svg]:h-[18px] [&_svg]:w-[18px]', RING, t.on ? 'font-bold text-[#FFC93C]' : 'text-white')}>{t.icon}{t.label}</button>)}</div>}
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
  /** सबसे अच्छे दिखने वाले से शुरू, फिर राशि पट्टी, अपना नक्षत्र और बाकी रूप */
  const tourStops = (): Stop[] => {
    const on = (p: Pick) => () => { setMode('sky'); setFocus(p); aim(p, 0.12); };
    const best = scene.bodies.filter((b) => !['sun', 'moon', 'rahu', 'ketu'].includes(b.key)).sort((a, b) => b.v[2] - a.v[2])[0];
    const moon = scene.bodies.find((b) => b.key === 'moon')!;
    const star = birthNak !== null && whereIs({ kind: 'nak', i: birthNak })[2] > 0.1 ? birthNak : NAK_STARS.map((_, i) => ({ i, up: whereIs({ kind: 'nak', i })[2] })).sort((a, b) => b.up - a.up)[0].i;
    const band = RASHI_NAMES_HI.map((_, i) => ({ i, up: whereIs({ kind: 'rashi', i })[2] })).sort((a, b) => b.up - a.up)[0].i;
    return [
      { go: on({ kind: 'planet', key: best.key }), text: best.v[2] > 0 ? say(`यह इसी समय का असली आसमान है। यह रहा ${best.name}।`, `This is the real sky right now. Here is ${best.name}.`) : say(`यह इसी समय का असली आसमान है। ${best.name} अभी ज़मीन के नीचे है।`, `This is the real sky right now. ${best.name} is below the ground.`) },
      { go: on({ kind: 'planet', key: 'moon' }), text: moon.v[2] > 0 ? say('यह चाँद है, अपनी आज की असली कला में।', 'This is the Moon, in its real phase today.') : say('चाँद अभी ज़मीन के नीचे है, इसलिए हल्का दिखता है।', 'The Moon is below the ground now, so it looks faint.') },
      { go: on({ kind: 'rashi', i: band }), text: say(`पीली रेखा राशि चक्र है। सारे ग्रह इसी के आसपास चलते हैं। यह ${rName(band)} राशि है।`, `The yellow line is the zodiac. All planets move along it. This is ${rName(band)}.`) },
      { go: on({ kind: 'nak', i: star }), text: star === birthNak ? say(`यह ${nName(star)} है, आपका जन्म नक्षत्र। यह हमेशा चमकता रहेगा।`, `This is ${nName(star)}, your birth nakshatra. It always glows.`) : say(`यह ${nName(star)} नक्षत्र है। ऐसे 27 नक्षत्र राशि चक्र पर हैं।`, `This is ${nName(star)}. There are 27 nakshatras along the zodiac.`) },
      { go: () => { setFocus(null); setMode('dome'); }, text: say('यह पूरा गोला है: सिर के ऊपर का सारा आसमान एक साथ।', 'This is the whole sky above you at once.') },
      { go: () => { setFocus(null); goMode('dial'); }, text: say('यह 360° चक्र है: हर ग्रह किस राशि में है और किसे देख रहा है।', 'This is the 360° chart: which sign each planet is in and where it looks.') },
      { go: () => { setPicked(null); setMode('sky'); }, text: say('किसी भी ग्रह या नक्षत्र को छूकर जानें। ऊपर समय छूकर आसमान घुमाएँ। बाकी सब परत वाले आइकन में है।', 'Tap any planet or nakshatra to learn more. Tap the time on top to move the sky. The rest is in the layers icon.') },
    ];
  };
  const MORE: { id: string; label: string; on?: boolean; icon: React.ReactNode; go: () => void }[] = [
    { id: 'tonight', label: say('आज रात', 'Tonight'), icon: <Moon />, go: () => setSheet('tonight') },
    { id: 'mine', label: say('मेरा नक्षत्र', 'My star'), icon: <Star />, go: mine },
    { id: 'two', label: say('जन्म और आज', 'Birth, now'), icon: <Columns2 />, go: () => { if (birth) setSheet('two'); else { setSheet(null); onAddBirth(); } } },
    { id: 'eclipse', label: say('ग्रहण', 'Eclipse'), icon: <Eclipse />, go: () => setSheet('eclipse') },
    ...(mouse ? [] : [{ id: 'cam', label: say('कैमरा', 'Camera'), on: cam, icon: <Camera />, go: () => { if (cam) { camOff(); setSheet(null); } else void camOn(); } }]),
    ...(mode === 'dial' ? [] : [{ id: 'photo', label: say('फ़ोटो', 'Photo'), icon: <ImageIcon />, go: snap3 }]),
    { id: 'seen', label: say('मैंने देखा', 'Seen'), icon: <ListChecks />, go: () => setSheet('seen') },
    { id: 'quiz', label: say('क्विज़', 'Quiz'), icon: <CircleHelp />, go: () => startAct(() => ({ kind: 'quiz', up: NAK_STARS.map((_, i) => i).filter((i) => whereIs({ kind: 'nak', i })[2] > 0.2) })) },
    { id: 'tour', label: say('टूर', 'Tour'), icon: <Wand2 />, go: () => startAct(() => ({ kind: 'tour', stops: tourStops() })) },
  ];
  const menuButton = (
    <button type="button" data-menu aria-expanded={sheet === 'menu'} aria-label={say('क्या-क्या दिखे', 'What to show')} title={say('क्या-क्या दिखे', 'What to show')} onClick={() => { triggerHaptic('light'); setNote(''); setSheet((v) => (v === 'menu' ? null : 'menu')); }} className={cn(ICON, sheet === 'menu' ? 'bg-white text-[#0A1024]' : below && layers.ground ? 'text-[#FFC93C]' : 'text-white')}><LayersIcon className="h-[22px] w-[22px]" aria-hidden="true" /></button>
  );
  /** छोटा पॉपअप: आसमान पीछे दिखता रहता है और चुनते ही बदलता है */
  const menuPop = sheet === 'menu' && (
    <div data-menu-pop role="group" aria-label={say('क्या-क्या दिखे', 'What to show')} className={cn('pointer-events-auto w-[272px] divide-y divide-white/[0.12] rounded-[22px] px-3', GLASS)}>
      <div className="grid grid-cols-2 py-1" role="group" aria-label={say('विकल्प', 'Options')}>
        {([['show', say('क्या दिखे', 'Show')], ['more', say('और देखें', 'Explore')]] as const).map(([id, t]) => <button key={id} type="button" data-tab={id} aria-pressed={tab === id} onClick={() => setTab(id)} className={cn('min-h-[42px] rounded-xl text-base', RING, tab === id ? 'font-bold text-[#FFC93C]' : 'font-medium text-white')}>{t}</button>)}
      </div>
      {tab === 'more' && (
        <div data-more className="grid grid-cols-3 gap-y-3 py-3">
          {MORE.map((t) => (
            <button key={t.id} type="button" data-go={t.id} aria-pressed={t.on} onClick={() => { triggerHaptic('light'); t.go(); }} className={cn('flex flex-col items-center gap-1 rounded-xl text-[0.875rem] font-medium leading-tight', RING)}>
              <span className={cn('flex h-11 w-11 items-center justify-center rounded-full [&_svg]:h-5 [&_svg]:w-5', t.on ? 'bg-white text-[#0A1024]' : 'bg-white/[0.12] text-white')}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {tab === 'show' && mode !== 'dial' && (
        <div className="grid grid-cols-3 gap-y-2 py-3">
          {[...MENU.map((m) => ({ key: m.id, on: layers[m.id], label: say(m.hi, m.en), icon: m.icon, go: () => toggle(m.id) }))].map((t) => (
            <button key={t.key} type="button" data-layer={t.key} aria-pressed={t.on} onClick={t.go} className={cn('flex flex-col items-center gap-1 rounded-xl text-[0.9375rem] font-medium leading-tight', RING)}>
              <span className={cn('flex h-11 w-11 items-center justify-center rounded-full transition-colors motion-reduce:transition-none [&_svg]:h-5 [&_svg]:w-5', t.on ? 'bg-white text-[#0A1024]' : 'bg-white/[0.12] text-white')}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {tab === 'show' && mode === 'sky' && (
        <div data-under className="grid grid-cols-[2fr_3fr] py-1.5" role="group" aria-label={say('पैरों के नीचे क्या दिखे', 'What to show below')}>
          {([[true, say('ज़मीन', 'Ground')], [false, say('नीचे का आसमान', 'Sky below')]] as [boolean, string][]).map(([v, t]) => <button key={t} type="button" aria-pressed={layers.ground === v} onClick={() => toggle('ground', v)} className={cn('min-h-[44px] whitespace-nowrap rounded-xl text-base', RING, layers.ground === v ? 'font-bold text-[#FFC93C]' : 'font-medium text-white')}>{t}</button>)}
        </div>
      )}
      {tab === 'show' && <button type="button" data-time onClick={() => setSheet('time')} className={cn('flex min-h-[48px] w-full items-center gap-2.5 px-1 text-left text-base font-medium', RING)}><Clock className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{fixed === null ? say('तारीख और जन्म का आकाश', 'Date and birth sky') : `${hour(ms)}, ${day(ms)}`}</span><ChevronRight className="h-5 w-5 shrink-0 opacity-70" aria-hidden="true" /></button>}
      {tab === 'show' && mode === 'sky' && <button type="button" data-auto role="switch" aria-checked={layers.auto} onClick={() => toggle('auto')} className={cn('flex min-h-[48px] w-full items-center gap-2.5 px-1 text-left text-base font-medium', RING)}><Info className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="flex-1">{say('जानकारी अपने आप', 'Details by default')}</span><span aria-hidden="true" className={cn('flex h-6 w-10 items-center rounded-full p-0.5', layers.auto ? 'justify-end bg-[#FFC93C]' : 'justify-start bg-white/25')}><span className="h-5 w-5 rounded-full bg-white" /></span></button>}
      {tab === 'show' && <button type="button" data-full-row role="switch" aria-checked={isMax} onClick={isMax ? closeFull : openFull} className={cn('flex min-h-[50px] w-full items-center gap-2.5 px-1 text-left text-base font-medium', RING)}>{isMax ? <Minimize2 className="h-5 w-5 shrink-0" aria-hidden="true" /> : <Maximize2 className="h-5 w-5 shrink-0" aria-hidden="true" />}<span className="flex-1">{say('फ़ुल स्क्रीन', 'Full screen')}</span><span aria-hidden="true" className={cn('flex h-6 w-10 items-center rounded-full p-0.5', isMax ? 'justify-end bg-[#FFC93C]' : 'justify-start bg-white/25')}><span className="h-5 w-5 rounded-full bg-white" /></span></button>}
    </div>
  );
  /** तीर जिस पर हो उसकी छोटी जानकारी, बिना छुए */
  const brief = (() => {
    if (!front || !layers.auto || picked || act || seek || mode !== 'sky' || sheet === 'menu') return null;
    if (front.kind === 'planet') {
      const r = scene.alts[front.key].rashi;
      return { title: pName(front.key), tail: say(`${rName(r)} राशि में`, `in ${rName(r)}`), ...planetBrief(front.key, r, born ? null : moonRashi, fixes[front.key]?.[isEn ? 1 : 0] ?? null, isEn) };
    }
    if (front.kind === 'nak') return { title: say(`${nName(front.i)} नक्षत्र`, nName(front.i)), tail: birthNak === front.i ? say('आपका जन्म नक्षत्र', 'your birth nakshatra') : '', ...nakBrief(front.i, birthNak, isEn) };
    const here = scene.bodies.filter((b) => Math.floor(b.lon / 30) % 12 === front.i).map((b) => b.name);
    return { title: say(`${rName(front.i)} राशि`, rName(front.i)), tail: '', tone: null, main: here.length ? say(`यहाँ अभी ${here.join(', ')}`, `Here now: ${here.join(', ')}`) : say(`स्वामी ${rashiLord(front.i, false)}। यहाँ अभी कोई ग्रह नहीं।`, `Lord ${rashiLord(front.i, true)}. No planet here now.`), care: null };
  })();
  const briefKey = brief ? brief.title + brief.main + (brief.care ?? '') : '';
  useLayoutEffect(() => { hud.current.pill = briefKey ? (pill.current?.offsetHeight ?? 0) + 8 : 0; redraw(); }, [briefKey, redraw]);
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
      {cam && <video ref={video} muted playsInline autoPlay aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />}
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
          onPointerLeave={() => { if (hover.current) { hover.current = null; redraw(); } }}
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
            redraw();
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
      <div data-chrome aria-hidden={bare || act !== null || undefined} className={cn('pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 px-2 pt-[calc(0.3rem+env(safe-area-inset-top))] transition-opacity duration-200 motion-reduce:transition-none', (bare || act !== null) && 'invisible opacity-0')}>
        <div data-top className={cn('pointer-events-auto min-w-0 rounded-2xl bg-[#0A1024]/40 px-2.5 py-1', INK)}>
          <button type="button" data-clock aria-expanded={strip} onClick={() => { triggerHaptic('light'); setPicked(null); setStrip((v) => !v); }} className={cn('block max-w-full truncate rounded-md py-0.5 text-left text-[0.9375rem] font-bold leading-tight', RING)}>{born ? say('मेरे जन्म का आकाश', 'My birth sky') : 'My Universe'} <span className="font-medium text-[#FFC93C]">({fixed === null ? `${say('अभी', 'now')} ${hour(ms)}` : `${day(ms, born)}, ${hour(ms)}`})</span></button>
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
      {sensor === 'ask' && mode === 'sky' && !picked && sheet === null && !bare && !act && (
        <div className="absolute inset-x-6 top-[38%] z-10 mx-auto max-w-[360px] text-center">
          <button type="button" onClick={() => void startSensor()} className={cn('inline-flex min-h-[56px] items-center gap-2 rounded-xl bg-[#FFC93C] px-5 text-lg font-bold text-[#141B4D]', RING)}><Smartphone className="h-6 w-6" aria-hidden="true" />{say('फ़ोन घुमाकर आसमान देखें', 'Move the phone to see the sky')}</button>
        </div>
      )}

      {/* ---- नीचे: एक ही लाइन में विकल्प, तीन रूप, फ़ोन ---- */}
      {!(picked && mode !== 'dial') && (
        <div data-chrome aria-hidden={bare || act !== null || undefined} className={cn('pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] transition-opacity duration-200 motion-reduce:transition-none', (bare || act !== null) && 'invisible opacity-0')} style={goldLook && !full ? { paddingBottom: 34 } : undefined}>
          {menuPop}
          {brief && (
            <button ref={pill} type="button" data-brief onClick={() => { triggerHaptic('light'); setPicked(front); }} className={cn('pointer-events-auto w-fit max-w-[340px] rounded-2xl bg-[#0A1024]/70 px-3 py-1.5 text-left text-[0.875rem] leading-snug text-white', INK, RING)}>
              <span className="block"><b className="text-[0.9375rem] text-[#FFC93C]">{brief.title}</b>{brief.tail && <span className="text-[#CFD8F5]"> {brief.tail}</span>}</span>
              <span className="block">{brief.tone && <b className={{ good: 'text-[#7BE0A8]', mixed: 'text-[#FFE6A8]', care: 'text-[#FFB4A6]' }[brief.tone]}>{{ good: say('अच्छा:', 'Good:'), mixed: say('मिला-जुला:', 'Mixed:'), care: say('संभलें:', 'Take care:') }[brief.tone]} </b>}{num(brief.main)}</span>
              {brief.care && <span data-brief-care className="block text-[#FFE6A8]">{num(brief.care)}</span>}
            </button>
          )}
          {strip && sheet !== 'menu' && <TimeStrip ms={ms} offset={cityAtUtc(city, ms).tzOffset * 3600000} label={`${day(ms)}, ${hour(ms)}`} hour={hour} playing={playing} moved={fixed !== null} onTime={(t) => { setPlaying(false); setFixed(t); }} onPlay={() => setPlaying((v) => !v)} onNow={toNow} onMore={() => setSheet('time')} />}
          {fixed !== null && (!strip || born) && sheet !== 'menu' && (
            <div className="pointer-events-auto flex items-center gap-2">
              {born && mode === 'dome' && <button type="button" onClick={share} className={cn('inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 text-base font-semibold text-[#0A1024]', RING)}><Share2 className="h-5 w-5" aria-hidden="true" />{say('शेयर', 'Share')}</button>}
              {!strip && <button type="button" data-now onClick={playing ? () => setPlaying(false) : toNow} className={cn('inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#0A1024]/70 px-4 text-base font-semibold', RING)}>{playing ? <><Pause className="h-5 w-5" aria-hidden="true" />{say('रोकें', 'Stop')}</> : <><X className="h-5 w-5" aria-hidden="true" />{say('अभी पर लौटें', 'Back to now')}</>}</button>}
            </div>
          )}
          <div data-bar className={cn('pointer-events-auto flex items-center gap-1 rounded-full p-0.5', mode === 'dial' ? 'bg-[#141C3D]/95' : 'bg-[#0A1024]/40')}>
            {menuButton}
            {MODES.map((m) => <button key={m.id} type="button" data-mode={m.id} aria-pressed={mode === m.id} aria-label={m.label} title={m.label} onClick={() => { pickMode(m.id); setNote(m.label); }} className={cn(ICON, mode === m.id ? 'bg-white/[0.16] text-[#FFC93C]' : 'text-white')}>{m.icon}</button>)}
            {!mouse && <button type="button" data-phone aria-pressed={sensor === 'on' && mode === 'sky'} aria-label={say('फ़ोन के साथ घूमे', 'Follow the phone')} title={say('फ़ोन के साथ घूमे', 'Follow the phone')} onClick={phoneTap} className={cn(ICON, sensor === 'on' && mode === 'sky' ? 'bg-white/[0.16] text-[#FFC93C]' : 'text-white')}><Smartphone className="h-[22px] w-[22px]" aria-hidden="true" /></button>}
          </div>
        </div>
      )}
      {mode !== 'dial' && !act && card}
      <Suspense fallback={null}>
        {act?.kind === 'tour' && <Tour stops={act.stops} onEnd={endAct} onSay={(t) => { if (talk) speak(t, isEn); }} />}
        {act?.kind === 'quiz' && <Quiz up={act.up} onAsk={(i, shown) => { setAsk({ i, shown }); aim({ kind: 'nak', i }, 0.12); }} onEnd={endAct} />}
      </Suspense>
      {(note || (sensor === 'none' && !mouse && mode === 'sky' && !picked && !bare && !act)) && <p role="status" className="pointer-events-none absolute inset-x-4 top-[calc(4.2rem+env(safe-area-inset-top))] z-10 mx-auto max-w-[420px] rounded-xl bg-[#0E1530]/85 px-3 py-1.5 text-center text-base leading-snug">{note || say('फ़ोन की दिशा नहीं मिली। उँगली से घुमाएँ।', 'No direction from the phone. Drag with your finger.')}</p>}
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
      <BottomSheet open={sheet === 'tonight'} onClose={() => setSheet(null)} title={say('आज रात क्या दिखेगा', 'What you can see tonight')}><Suspense fallback={null}><Tonight ms={Math.floor(nowMin / 10) * 600000} city={home} words={words} onGo={goAt} /></Suspense></BottomSheet>
      <BottomSheet open={sheet === 'close'} onClose={() => setSheet(null)} title={say(`${pName(close)}, पास से`, `${pName(close)}, close up`)}><Suspense fallback={null}><CloseUp planet={close} ms={ms} /></Suspense></BottomSheet>
      <BottomSheet open={sheet === 'eclipse'} onClose={() => setSheet(null)} title={say('आने वाले ग्रहण', 'Coming eclipses')}><Suspense fallback={null}><EclipseShow ms={Math.floor(nowMin / 1440) * 86400000} city={home} words={words} /></Suspense></BottomSheet>
      {birth && <BottomSheet open={sheet === 'two'} onClose={() => setSheet(null)} title={say('जन्म का और आज का आकाश', 'Your birth sky and today')}><Suspense fallback={null}><TwoSkies birth={birth} now={nowMin * 60000} city={home} birthNak={birthNak} words={words} birthWhen={birthWhen} /></Suspense></BottomSheet>}
      <BottomSheet open={sheet === 'seen'} onClose={() => setSheet(null)} title={say('मैंने देखा', 'What I have seen')}><Suspense fallback={null}><SeenList seen={seen} onGo={(p) => { setBorn(false); lookTo(p); }} /></Suspense></BottomSheet>
      <BottomSheet open={sheet === 'photo'} onClose={() => setSheet(null)} title={say('आसमान की फ़ोटो', 'Photo of the sky')}>
        {photo && (
          <div data-photo className="flex flex-col gap-3">
            <img src={photo.url} alt={say('आपकी आसमान की फ़ोटो', 'Your photo of the sky')} className="mx-auto max-h-[52dvh] rounded-xl" />
            <div className={cn('grid gap-2.5', canShare(photo.file) ? 'grid-cols-2' : 'grid-cols-1')}>
              <button type="button" data-save onClick={save} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-line bg-sheet text-lg font-bold text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun"><Download className="h-5 w-5" aria-hidden="true" />{say('सेव करें', 'Save')}</button>
              {canShare(photo.file) && <button type="button" data-share onClick={() => void send()} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-sun text-lg font-bold text-sun-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun"><Share2 className="h-5 w-5" aria-hidden="true" />{say('शेयर करें', 'Share')}</button>}
            </div>
          </div>
        )}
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
