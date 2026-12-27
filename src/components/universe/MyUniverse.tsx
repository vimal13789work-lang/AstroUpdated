/** My Universe: फ़ोन जिधर, असली आसमान उधर। ग्रह, नक्षत्र, राशियाँ, दृष्टि, ऊँचाई-दिशा, जन्म का आकाश और 360° चक्र। */
import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, BatteryLow, Bell, BellRing, BookOpen, CalendarClock, Camera, Check, ChevronLeft, ChevronRight, CircleHelp, Clock, Columns2, Download, Eclipse, Eye, Gamepad2, Hand, House, Image as ImageIcon, Info, LayoutGrid, LocateFixed, Maximize2, Menu, Minimize2, Moon, MoonStar, Pause, Play, Route, Search, Share2, Smartphone, Sparkles, Spline, Telescope, TrendingUp, Type, Undo2, UserRound, Users, Volume2, Wand2, X } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { janmaNakshatraFal } from '../../lib/bookRules';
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
import { altAz, closeFacts, dayPath, moonPhase } from '../../lib/skyEvents';
import { lonOf, nextChange, sunYear, SHOWERS, tithiAt, trail, turn } from '../../lib/skyNext';
import { combust, dashaNow, dayStrength, hits, risingLon, type Person } from '../../lib/skyMine';
import { loadPrefs, savePrefs, type Prefs } from '../../lib/skyStore';
import { momentMs } from '../../lib/muhuratShuddhi';
import { equatorial } from '../../lib/universe';
import { calculateVedicPanchang, resolveActiveHora } from '../../lib/vedicPanchang';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { getPlanetSiderealLongitudesAtTimestamp, type PlanetKey } from '../../lib/vedicKundali';
import { BottomSheet, useSay } from '../app/kit';
import { SkyDial } from '../sky/SkyDial';
import { nakBrief, nakFacts, nakMore, planetBrief, planetMeans, planetMore, planetSky, rashiLord } from './about';
import { DetailSheet, type Head } from './DetailSheet';
import { drawSky, forgetLabels, type LayerId, type Layers, type Mark, type Mine, type Pick, type Way } from './draw';
import { thing, THINGS } from './things';
import { crowd, goodNow, info, layersOf, loadLook, matchView, moveId, nearestTrace, saveLook, stripOrder, VIEWS, wordFor, type Look, type LookPrefs, type OwnView, type StripId, type Trace, type View as SkyView } from './layers';
import { LayerStrip } from './LayerStrip';
import type { Card, Item } from './Guide';
import type { Level, Show } from './Plus';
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
const plusPage = <K extends keyof typeof import('./Plus')>(k: K) => lazy(() => import('./Plus').then((m) => ({ default: m[k] as unknown as React.ComponentType<any> }))); // eslint-disable-line @typescript-eslint/no-explicit-any
const Upcoming = plusPage('Upcoming') as unknown as typeof import('./Plus').Upcoming;
const MySky = plusPage('MySky') as unknown as typeof import('./Plus').MySky;
const PanchSheet = plusPage('PanchSheet') as unknown as typeof import('./Plus').PanchSheet;
const PeopleDays = plusPage('PeopleDays') as unknown as typeof import('./Plus').PeopleDays;
const TimeTools = plusPage('TimeTools') as unknown as typeof import('./Plus').TimeTools;
const GamesFor = lazy(() => import('./Plus').then((m) => ({ default: (p: Omit<React.ComponentProps<typeof m.Games>, 'goal'> & { noon: number; city: CityLocation; naks: number[] }) => { const { noon, city, naks, ...rest } = p; const goal = useMemo(() => m.todayGoal(noon, city, naks), [noon, city.id]); return <m.Games {...rest} goal={goal} />; } }))); // eslint-disable-line react-hooks/exhaustive-deps
const Diary = plusPage('Diary') as unknown as typeof import('./Plus').Diary;
const FindBox = plusPage('FindBox') as unknown as typeof import('./Plus').FindBox;
const FindGame = plusPage('FindGame') as unknown as typeof import('./Plus').FindGame;
const Calm = plusPage('Calm') as unknown as typeof import('./Plus').Calm;
const Story = plusPage('Story') as unknown as typeof import('./Plus').Story;
const LayersSheet = lazy(() => import('./Guide').then((m) => ({ default: m.LayersSheet })));
const ViewsSheet = lazy(() => import('./Guide').then((m) => ({ default: m.ViewsSheet })));
const HelpSheet = lazy(() => import('./Guide').then((m) => ({ default: m.HelpSheet })));
const WhatCard = lazy(() => import('./Guide').then((m) => ({ default: m.WhatCard })));
const FirstChoice = lazy(() => import('./Guide').then((m) => ({ default: m.FirstChoice })));
const Coach = lazy(() => import('./Guide').then((m) => ({ default: m.Coach })));
const DeepView = plusPage('DeepView') as unknown as typeof import('./Plus').DeepView;
/** समय की चाल: हर कदम पर कितने मिनट, कितनी देर में */
const SPEEDS = [
  { id: 'min', hi: '1 मिनट', en: '1 min', step: 1, every: 1000 },
  { id: 'hour', hi: '1 घंटा', en: '1 hour', step: 5, every: 84 },
  { id: 'day', hi: '1 दिन', en: '1 day', step: 1440, every: 1000 },
  { id: 'month', hi: '1 महीना', en: '1 month', step: 4320, every: 100 },
] as const;
const FIRST = Date.UTC(1700, 0, 2);
const LAST = Date.UTC(2299, 11, 30);
const inTime = (t: number) => Math.max(FIRST, Math.min(LAST, t));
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
const seenId = (p: Pick) => (p.kind === 'planet' ? p.key : p.kind === 'thing' ? p.id : `n${p.i}`);

type Mode = 'sky' | 'dome' | 'dial';
type Sensor = 'off' | 'ask' | 'wait' | 'on' | 'none';

const D = Math.PI / 180;
const STORE = 'astropi_universe_layers_v1';
const BASE: Layers = { grid: false, naks: true, ground: true, light: false, names: true, red: false, mark: true, auto: true, me: false, house: false, panch: false, lines: false, stars: false, year: false, planets: true, rashi: true };
const WELCOME = 'astropi_universe_welcome_v1';
const fresh = () => { try { return !localStorage.getItem(WELCOME); } catch { return false; } };
/** लौटने के लिए रखी जगह */
interface Spot { az: number; alt: number; sky: number; fixed: number | null; mode: Mode; born: boolean }
const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC93C]';
const ICON = cn('flex h-11 w-11 max-[360px]:w-10 shrink-0 items-center justify-center rounded-full transition-colors motion-reduce:transition-none', RING);
const GLASS = 'border border-white/[0.14] bg-[#0A1024]/[0.97] shadow-[0_10px_36px_rgba(0,0,0,.55)]';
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
/** "आप पश्चिम में देख रहे हैं" */
const placeWord = (a: { az: number; alt: number }, isEn: boolean) => {
  if (a.alt > 68) return isEn ? 'Looking overhead' : 'आप सिर के ऊपर देख रहे हैं';
  if (a.alt < -12) return isEn ? 'Looking below the ground' : 'आप पैरों के नीचे देख रहे हैं';
  return isEn ? `Looking ${dirWord(a.az, true)}` : `आप ${dirWord(a.az, false)} में देख रहे हैं`;
};
const same = (a: Pick | null, b: Pick | null) => JSON.stringify(a) === JSON.stringify(b);

export const MyUniverse: React.FC<{ city: CityLocation; moonRashi: number | null; birth: Person | null; people: Person[]; profileId: string; onAddBirth: () => void }> = ({ city: home, moonRashi: homeRashi, birth: own, people, profileId, onAddBirth }) => {
  const { isEn, say, num } = useSay();
  const { goldLook } = useAppSettings();
  const [mode, setMode] = useState<Mode>('sky');
  /** परिवार का कोई और, जिसके जन्म का आसमान खुला है */
  const [guest, setGuest] = useState<Person | null>(null);
  const birth = guest ?? own;
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const setPref = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefs((old) => { const next = { ...old, [k]: v }; savePrefs(next); return next; });
  /** बैटरी 20% से कम और चार्ज पर नहीं */
  const [low, setLow] = useState(false);
  const saver = prefs.saver || low;
  const [speed, setSpeed] = useState(1);
  const [back, setBack] = useState(false);
  /** समय चले तो आसमान इसी के साथ घूमे */
  const [follow, setFollow] = useState<Pick | null>(null);
  const [tail, setTail] = useState(false);
  const [loop, setLoop] = useState<NonNullable<Show['loop']> | null>(null);
  const [shower, setShower] = useState<number | null>(null);
  const [weak, setWeak] = useState<false | 'found' | 'asked'>(false);
  const [layers, setLayers] = useState<Layers>(savedLayers);
  const [look, setLook] = useState<LookPrefs>(loadLook);
  const putLook = (part: Partial<LookPrefs>) => setLook((old) => { const next = { ...old, ...part }; saveLook(next); return next; });
  const [past, setPast] = useState<Look[]>([]);
  /** देर तक दबाई परत, और उससे पहले क्या चालू था */
  const [solo, setSolo] = useState<{ id: StripId; was: Layers } | null>(null);
  const [flash, setFlash] = useState<StripId | null>(null);
  const [tip, setTip] = useState<{ text: string; act?: { label: string; go: () => void } } | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  /** "यह क्या है?": अगला स्पर्श मतलब बताए */
  const [asking, setAsking] = useState(false);
  const [heap, setHeap] = useState<Pick[] | null>(null);
  const [first, setFirst] = useState(fresh);
  const [coach, setCoach] = useState<0 | 1 | 2 | 3>(0);
  const [turns, setTurns] = useState(false);
  const [spots, setSpots] = useState<Spot[]>([]);
  const nagged = useRef(false);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [seek, setSeek] = useState<Pick | null>(null);
  const [sheet, setSheet] = useState<'menu' | 'time' | 'search' | 'info' | 'tonight' | 'close' | 'eclipse' | 'two' | 'seen' | 'photo' | 'soon' | 'my' | 'panch' | 'people' | 'games' | 'diary' | 'layers' | 'views' | 'help' | null>(null);
  const [tab, setTab] = useState<'more' | 'set'>('more');
  /** आसमान के ऊपर चलने वाला काम */
  const [act, setAct] = useState<{ kind: 'tour'; stops: Stop[] } | { kind: 'quiz'; level: Level; bank: Pick[]; up: number[] } | { kind: 'find'; bank: Pick[] } | { kind: 'calm' } | null>(null);
  const [ask, setAsk] = useState<{ p: Pick; shown: boolean } | null>(null);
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
  const [peek, setPeek] = useState(80);
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  useEffect(() => {
    const q = window.matchMedia('(min-width: 768px)');
    const on = () => setWide(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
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
    const q = SPEEDS[speed];
    const slow = saver && q.every < 500 ? 3 : 1;
    const t = window.setInterval(() => setFixed((v) => inTime((v ?? Math.floor(Date.now() / 60000) * 60000) + (back ? -1 : 1) * q.step * slow * 60000)), q.every * slow);
    return () => window.clearInterval(t);
  }, [playing, speed, back, saver]);
  useEffect(() => {
    let b: { level: number; charging: boolean; addEventListener: (n: string, f: () => void) => void; removeEventListener: (n: string, f: () => void) => void } | null = null;
    let on = true;
    const see = () => { if (b) setLow(b.level < 0.2 && !b.charging); };
    void (navigator as unknown as { getBattery?: () => Promise<NonNullable<typeof b>> }).getBattery?.().then((q) => { if (!on) return; b = q; see(); q.addEventListener('levelchange', see); q.addEventListener('chargingchange', see); }, () => undefined);
    return () => { on = false; b?.removeEventListener('levelchange', see); b?.removeEventListener('chargingchange', see); };
  }, []);
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(''), note.length > 30 ? 4500 : 1600);
    return () => window.clearTimeout(t);
  }, [note]);

  useEffect(() => {
    if (!tip) return;
    const t = window.setTimeout(() => setTip(null), tip.act ? 7000 : 5000);
    return () => window.clearTimeout(t);
  }, [tip]);
  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 750);
    return () => window.clearTimeout(t);
  }, [flash]);

  const pName = useCallback((k: PlanetKey) => (isEn ? PLANET_NAMES_EN[k] : PLANET_NAMES_HI[k]), [isEn]);
  const rName = (i: number) => (isEn ? RASHI_NAMES_EN[i].split(' ')[0] : RASHI_NAMES_HI[i]);
  const nName = (i: number) => (isEn ? NAKSHATRA_NAMES_EN[i] : NAKSHATRA_NAMES_HI[i]);
  const nameOf = (p: Pick) => (p.kind === 'planet' ? pName(p.key) : p.kind === 'nak' ? nName(p.i) : p.kind === 'rashi' ? rName(p.i) : thing(p.id)[isEn ? 'en' : 'hi']);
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
    if (p.kind === 'thing') { const v = thing(p.id).v; return v ? turnBy(s.m, v) : s.far.find((f) => f.id === p.id)!.v; }
    const vs = NAK_STARS[p.i].map((v) => turnBy(s.m, v));
    const m = [0, 1, 2].map((j) => vs.reduce((a, v) => a + v[j], 0));
    const len = Math.hypot(...m);
    return [m[0] / len, m[1] / len, m[2] / len];
  }, [scene]);

  /* ---- मेरा आसमान, पंचांग, सूरज के रास्ते और ग्रह की चाल: drawSky के लिए तैयार ---- */
  const natal = useMemo(() => {
    if (!birth) return null;
    const lons = getPlanetSiderealLongitudesAtTimestamp(birth.ms);
    return { lons, lagna: risingLon(makeScene(birth.ms, birth.city, null, true, String).ecl), moonRashi: Math.floor(lons.moon / 30) % 12, nak: nakshatraAt(lons.moon).index };
  }, [birth]);
  const moonRashi = guest && natal ? natal.moonRashi : homeRashi;
  const lons = useMemo(() => Object.fromEntries(scene.bodies.map((b) => [b.key, b.lon])) as Record<PlanetKey, number>, [scene]);
  const rising = useMemo(() => risingLon(scene.ecl), [scene]);
  const wantPanch = layers.panch || sheet === 'panch';
  const date0 = Math.floor((ms + cityAtUtc(city, ms).tzOffset * 3600000) / 86400000);
  const panch = useMemo(() => { if (!wantPanch) return null; const d = new Date(date0 * 86400000); return calculateVedicPanchang(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), city); }, [wantPanch, date0, city]);
  const hora = panch ? ((resolveActiveHora(panch, local.getUTCHours() * 60 + local.getUTCMinutes())?.activeHora.planetKey as PlanetKey | undefined) ?? null) : null;
  const dashaDay = Math.floor(ms / 86400000);
  const dasha = useMemo(() => (layers.me && birth && dashaDay * 86400000 > birth.ms ? dashaNow(birth, dashaDay * 86400000) : null), [layers.me, birth, dashaDay]);
  /** सूरज का रास्ता, राहु काल और अभिजीत के रंग के साथ */
  const sunDay = useMemo((): Way[] => {
    if (!panch || !layers.panch) return [];
    const pts = dayPath('sun', momentMs(panch, 720), city);
    const part = (from: number, to: number, color: string, w: number, name: string): Way => { const q = pts.filter((p) => p.t >= from - 600000 && p.t <= to + 600000); return { pts: q.map((p) => p.v), color, w, over: true, layer: 'panch', what: color === '#FF6B5E' ? 'rahu' : 'abhijit', text: q.length && name ? [{ v: q[Math.floor(q.length / 2)].v, t: name }] : [] }; };
    const [rahu, abhi] = [panch.ashubhKaals.find((q) => q.id === 'rahu-kaal'), panch.shubhMuhurats.find((q) => q.id === 'abhijit')];
    return [
      { pts: pts.map((p) => p.v), color: '#BDEBD0', w: 1.8, over: true, layer: 'panch' as const, what: 'sunday' as const },
      ...(rahu ? [part(momentMs(panch, rahu.startMinutes), momentMs(panch, rahu.endMinutes), '#FF6B5E', 6, say('राहु काल', 'Rahu Kaal'))] : []),
      ...(abhi ? [part(momentMs(panch, abhi.startMinutes), momentMs(panch, abhi.endMinutes), '#5BE0A0', 6, say('अभिजीत', 'Abhijit'))] : []),
    ].filter((q) => q.pts.length > 1);
  }, [panch, layers.panch, city, isEn]); // eslint-disable-line react-hooks/exhaustive-deps
  const year = local.getUTCFullYear();
  const sunYears = useMemo((): Way[] => {
    if (!layers.year) return [];
    const look = { long: ['#FFB35C', 'सबसे लंबा दिन, 21 जून के आसपास', 'Longest day, near 21 June'], equal: ['#FFE08A', 'दिन-रात बराबर, 20 मार्च के आसपास', 'Equal day and night, near 20 March'], short: ['#8FC7FF', 'सबसे छोटा दिन, 21 दिसंबर के आसपास', 'Shortest day, near 21 December'] } as const;
    return sunYear(Date.UTC(year, 5, 1)).map(({ id, at }) => { const v = dayPath('sun', at, city).map((p) => p.v); return { pts: v, color: look[id][0], w: 2.2, dash: [7, 6], over: true, layer: 'year', what: 'year', text: v.length ? [{ v: v[Math.floor(v.length / 2)], t: num(look[id][isEn ? 2 : 1]) }] : [] }; });
  }, [layers.year, year, city, isEn]); // eslint-disable-line react-hooks/exhaustive-deps
  const tailKey = tail && picked?.kind === 'planet' && picked.key !== 'rahu' && picked.key !== 'ketu' ? picked.key : null;
  const tailDay = Math.floor(ms / 86400000);
  const steps = useMemo(() => {
    if (loop) return trail(loop.key, loop.from, loop.to, 86400000);
    if (!tailKey) return [];
    const end = tailDay * 86400000 + 86400000;
    return tailKey === 'moon' ? trail('moon', end - 20 * 86400000, end, 21600000) : trail(tailKey, end - 120 * 86400000, end, 2 * 86400000);
  }, [loop, tailKey, tailDay]);
  const mineNow = useMemo((): Mine => {
    const ways: Way[] = [...sunDay, ...sunYears];
    // चाल की लकीर: सीधी नीली, उल्टी नारंगी; महीने के नाम
    for (let i = 1; i < steps.length;) {
      let j = i;
      while (j < steps.length && steps[j].back === steps[i].back) j++;
      const run = steps.slice(i - 1, j);
      ways.push({ pts: run.map((p) => scene.ecl(p.lon, p.lat)), color: steps[i].back ? '#FF9F5A' : '#7FD0FF', w: 2.6, over: true, what: 'trail' });
      i = j;
    }
    if (steps.length) {
      const every = Math.max(1, Math.round((picked?.kind === 'planet' && picked.key === 'moon' && !loop ? 4 : 30) * 86400000 / (steps[1].t - steps[0].t)));
      const f = new Intl.DateTimeFormat(isEn ? 'en-IN' : 'hi-IN-u-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'short' });
      ways.push({ pts: [], color: '#CFE9FF', w: 0, over: true, text: steps.filter((_, i) => i % every === 0).map((p) => ({ v: scene.ecl(p.lon, p.lat), t: num(f.format(p.t)) })) });
    }
    if (layers.panch) {
      const gap = (lons.moon - lons.sun + 360) % 360;
      const n = Math.max(2, Math.ceil(gap / 3));
      const t = tithiAt(ms);
      const mid = scene.ecl(lons.sun + gap / 2, -3);
      ways.push({ pts: Array.from({ length: n + 1 }, (_, i) => scene.ecl(lons.sun + (gap * i) / n, -3)), color: '#7BE0A8', w: 2.4, dash: [2, 5], layer: 'panch', what: 'tithi', text: [{ v: mid, t: num(say(`तिथि ${((t - 1) % 15) + 1} ${t > 15 ? 'कृष्ण' : 'शुक्ल'}, ${Math.round(gap)}°`, `Tithi ${((t - 1) % 15) + 1} ${t > 15 ? 'Krishna' : 'Shukla'}, ${Math.round(gap)}°`)) }] });
    }
    // संक्रांति: सूरज राशि की रेखा से 1° के अंदर
    const edge = Math.round(lons.sun / 30) * 30;
    if (Math.abs(turn(lons.sun - edge)) < 1) ways.push({ pts: [0, 1, 2, 3, 4].map((i) => scene.ecl(edge, -14 + i * 7)), color: '#FFE27A', w: 3.5, over: true, what: 'sankranti', text: [{ v: scene.ecl(edge, 14), t: say(`${RASHI_NAMES_HI[(edge / 30) % 12]} की रेखा`, `Edge of ${RASHI_NAMES_EN[(edge / 30) % 12].split(' ')[0]}`) }] });
    const mineOn = layers.me && natal !== null;
    const power = mineOn && !born ? dayStrength(natal, lons) : null;
    const tone = { shubh: '91,224,160', madhyam: '255,214,90', sanyam: '255,107,94' };
    const [mr, mn] = [Math.floor(lons.moon / 30) * 30, Math.floor(lons.moon / NAK_SPAN) * NAK_SPAN];
    return {
      natal: mineOn && !born ? PLANETS.map((key) => ({ key, name: say(`जन्म: ${pName(key)}`, `Birth ${pName(key)}`), lon: natal.lons[key] })) : [],
      lagna: layers.me ? { lon: rising, name: num(say(`लग्न ${rName(Math.floor(rising / 30) % 12)} ${Math.floor(rising % 30)}°`, `Lagna ${rName(Math.floor(rising / 30) % 12)} ${Math.floor(rising % 30)}°`)) } : null,
      houses: layers.house ? { first: Math.floor((natal ? natal.lagna : rising) / 30) % 12, name: (n) => num(say(`भाव ${n}`, `House ${n}`)) } : null,
      rings: [
        ...(dasha ? [{ key: dasha.maha, text: say(dasha.maha === dasha.antar ? 'दशा' : 'महादशा', dasha.maha === dasha.antar ? 'Dasha' : 'Mahadasha'), color: '#FF9FC0', layer: 'me' as const }, ...(dasha.maha === dasha.antar ? [] : [{ key: dasha.antar, text: say('अंतर्दशा', 'Antardasha'), color: '#FFC6D9', layer: 'me' as const }])] : []),
        ...(layers.panch && hora ? [{ key: hora, text: say('होरा', 'Hora'), color: '#7BE0A8', layer: 'panch' as const }] : []),
      ],
      hits: mineOn && !born ? hits(natal.lons, lons).filter((h) => h.now !== 'moon') : [],
      arcs: power ? [{ from: mr, to: mr + 30, color: `rgba(${tone[power.moon]},.35)` }, { from: mn, to: mn + NAK_SPAN, color: `rgba(${tone[power.tara]},.95)` }] : [],
      hidden: PLANETS.filter((k) => combust(k, lons, ms) !== null),
      ways,
      radiant: shower === null ? null : equatorial(SHOWERS[shower].ra, SHOWERS[shower].de),
    };
  }, [scene, layers.me, layers.house, layers.panch, natal, born, dasha, hora, sunDay, sunYears, steps, shower, isEn]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- कैमरा: सब कुछ ref में, ताकि फ़ोन के साथ सहज चले ---- */
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spark = useRef<HTMLCanvasElement>(null);
  const sparks = useRef<{ x: number; y: number; r: number; c: string }[]>([]);
  const lens = useRef<Lens>({ view: viewAt(180, 35), w: 390, h: 600, fov: 66 });
  const hand = useRef({ az: 180, alt: 35, dome: 180 });
  const zoom = useRef({ sky: 66, dome: 196 });
  const phone = useRef<View | null>(null);
  const yaw = useRef(prefs.yaw);
  const snap = useRef(true);
  const frame = useRef(0);
  const marks = useRef<Mark[]>([]);
  /** धीमे फ़ोन पर अपने आप हल्का: 0 पूरा, 1 कम बारीक, 2 आकाशगंगा के बिना */
  const pace = useRef({ level: 0, last: 0, slow: 0, n: 0 });
  const sharp = () => Math.min(live.current?.saver ? 1.1 : [2, 1.5, 1.1][pace.current.level], window.devicePixelRatio || 1);
  const hud = useRef({ at: 0, front: '', below: false, aim: '', timer: 0, pill: 0 });
  /** लैपटॉप: माउस जिस पर टिका है */
  const hover = useRef<Pick | null>(null);
  
  const altText = useRef<HTMLElement>(null);
  const azText = useRef<HTMLElement>(null);
  const lookText = useRef<HTMLSpanElement>(null);
  const traces = useRef<Trace[]>([]);
  const compass = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null);
  const zoomBar = useRef<HTMLInputElement>(null);
  const edge = useRef<HTMLButtonElement>(null);
  const edgeKey = useRef<PlanetKey | null>(null);
  const woke = useRef<{ look: V3; fov: number; timer: number } | null>(null);
  /** घुमाते समय ही दिखने वाली चीज़ें: दिशा पट्टी, छोटा नक्शा, ज़ूम और किनारे का तीर */
  const guide = useRef<(v: View) => void>(() => undefined);
  guide.current = (v) => {
    const el = root.current;
    const l = lens.current;
    if (!el) return;
    const w0 = woke.current;
    if (!w0) woke.current = { look: v.look, fov: l.fov, timer: 0 };
    else if (Math.acos(Math.min(1, dot(w0.look, v.look))) / D > 2.5 || Math.abs(w0.fov - l.fov) > 2) {
      w0.look = v.look;
      w0.fov = l.fov;
      el.dataset.moving = 'true';
      window.clearTimeout(w0.timer);
      w0.timer = window.setTimeout(() => { delete el.dataset.moving; }, 3200);
    }
    const a = lookAngles(v);
    const c = compass.current?.getContext('2d');
    if (c && compass.current) {
      const [w, h] = [compass.current.width / 2, 34];
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.clearRect(0, 0, w, h);
      c.textAlign = 'center';
      const names = isEn ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] : ['उत्तर', 'उ-पू', 'पूर्व', 'द-पू', 'दक्षिण', 'द-प', 'पश्चिम', 'उ-प'];
      for (let q = Math.ceil((a.az - 65) / 15) * 15; q <= a.az + 65; q += 15) {
        const x = w / 2 + ((q - a.az) / 120) * w;
        const big = (((q % 45) + 45) % 45) === 0;
        c.strokeStyle = 'rgba(255,255,255,.7)';
        c.lineWidth = 1;
        c.beginPath(); c.moveTo(x, h); c.lineTo(x, h - (big ? 8 : 4)); c.stroke();
        if (big) { c.fillStyle = q % 90 === 0 ? '#FF9585' : '#CFD8F5'; c.font = `${q % 90 === 0 ? 700 : 500} 14px "Anek Devanagari Variable", system-ui, sans-serif`; c.fillText(names[((Math.round(q / 45) % 8) + 8) % 8], x, 19); }
      }
      c.fillStyle = '#FFC93C';
      c.beginPath(); c.moveTo(w / 2 - 5, 0); c.lineTo(w / 2 + 5, 0); c.lineTo(w / 2, 6); c.fill();
    }
    const m = mini.current?.getContext('2d');
    if (m) {
      const at = (az: number, alt: number): [number, number] => { const q = Math.min(1.12, (90 - alt) / 90) * 28; return [36 + Math.sin(az * D) * q, 36 - Math.cos(az * D) * q]; };
      m.setTransform(2, 0, 0, 2, 0, 0);
      m.clearRect(0, 0, 72, 72);
      m.save();
      m.fillStyle = 'rgba(10,16,36,.85)';
      m.beginPath(); m.arc(36, 36, 35, 0, 7); m.fill(); m.clip();
      m.strokeStyle = 'rgba(255,255,255,.45)';
      m.lineWidth = 1;
      m.beginPath(); m.arc(36, 36, 28, 0, 7); m.stroke();
      m.fillStyle = '#FF9585';
      m.beginPath(); m.moveTo(36, 1); m.lineTo(32, 7); m.lineTo(40, 7); m.fill();
      for (const b of live.current.scene.bodies) if (b.v[2] > 0) { const q = lookAngles({ look: b.v, up: v.up, right: v.right }); const [x, y] = at(q.az, q.alt); m.fillStyle = b.key === 'sun' ? '#FFB21E' : '#FFFFFF'; m.beginPath(); m.arc(x, y, b.key === 'moon' || b.key === 'sun' ? 2.6 : 1.5, 0, 7); m.fill(); }
      const [x, y] = at(a.az, a.alt);
      m.fillStyle = 'rgba(255,201,60,.3)';
      m.strokeStyle = '#FFC93C';
      m.beginPath(); m.arc(x, y, Math.max(5, Math.min(18, (l.fov / 180) * 28)), 0, 7); m.fill(); m.stroke();
      m.restore();
    }
    if (zoomBar.current && document.activeElement !== zoomBar.current) zoomBar.current.value = String(Math.round(138 - l.fov));
    if (edge.current) {
      const s = live.current;
      const inView = (q: V3) => Math.acos(Math.max(-1, Math.min(1, dot(q, v.look)))) / D;
      const out = s.layers.planets ? s.scene.bodies.filter((b) => !['sun', 'rahu', 'ketu'].includes(b.key) && b.v[2] > 0.03).map((b) => ({ b, off: inView(b.v) })) : [];
      const any = out.some((q) => q.off < l.fov * 0.42);
      const t = out.filter((q) => q.off > l.fov * 0.55).sort((p, q) => Number(q.b.key === 'moon') - Number(p.b.key === 'moon') || p.off - q.off)[0];
      edgeKey.current = t?.b.key ?? null;
      edge.current.style.display = t ? '' : 'none';
      edge.current.dataset.lonely = String(!any);
      if (t) {
        const right = dot(t.b.v, v.right) > 0;
        edge.current.style.left = right ? 'auto' : '6px';
        edge.current.style.right = right ? '6px' : 'auto';
        edge.current.textContent = num(right ? `${t.b.name} ${Math.round(t.off)}° →` : `← ${t.b.name} ${Math.round(t.off)}°`);
      }
    }
  };
  const arrow = useRef<HTMLDivElement>(null);
  const hourOf = useRef<(t: number) => string>(() => '');
  const pathKey = way && picked?.kind === 'planet' ? picked.key : null;
  const pathDay = Math.floor(ms / 3600000);
  const path = useMemo(() => {
    if (!pathKey) return [];
    const list = dayPath(pathKey, pathDay * 3600000, city);
    return list.map(({ t, v }, i) => ({ v, text: i === 0 || i === list.length - 1 || (Math.round(t / 60000 + cityAtUtc(city, t).tzOffset * 60) % 120 === 0) ? hourOf.current(t) : '' }));
  }, [pathKey, pathDay, city]);
  const now3 = { scene, layers, picked, looks, mode, full, seek, sensor, isEn, num, whereIs, bare, path, cam, ask, focus, act: act !== null, wide, mine: mineNow, dark: prefs.dark, big: prefs.big, saver, loop: loop !== null, calm: act?.kind === 'calm', twinkle: prefs.twinkle && !saver, power: look.power, kids: look.kids, only: flash, bar: !look.hidden, banner: fixed !== null || below };
  const live = useRef(now3);
  live.current = now3;

  /** टिमटिमाहट ऊपर की अलग पतली परत पर, ताकि पूरा आसमान बार-बार न बने */
  const glint = useRef<() => void>(() => undefined);
  glint.current = () => {
    const c = spark.current;
    const x = c?.getContext('2d');
    if (!c || !x) return;
    const { w, h } = lens.current;
    if (c.width !== Math.round(w) || c.height !== Math.round(h)) { c.width = Math.round(w); c.height = Math.round(h); }
    x.clearRect(0, 0, c.width, c.height);
    const t = performance.now() / 1000;
    for (const [i, s] of sparks.current.entries()) {
      const a = Math.sin(t * (2.1 + (i % 7) * 0.45) + i * 1.7) * Math.sin(t * (3.3 + (i % 5) * 0.6) + i);
      if (a <= 0.05) continue;
      x.globalAlpha = Math.min(0.75, a * 0.9);
      x.fillStyle = s.c;
      x.beginPath(); x.arc(s.x, s.y, s.r * (1 + a * 0.55), 0, 7); x.fill();
      if (s.r > 2.2) { x.globalAlpha = a * 0.35; x.fillRect(s.x - s.r * 3.4, s.y - 0.4, s.r * 6.8, 0.8); x.fillRect(s.x - 0.4, s.y - s.r * 3.4, 0.8, s.r * 6.8); }
    }
    x.globalAlpha = 1;
  };
  useEffect(() => {
    if (!prefs.twinkle || saver || mode !== 'sky' || still()) return;
    const t = window.setInterval(() => { if (!document.hidden && sparks.current.length && !frame.current) glint.current(); }, 110);
    return () => { window.clearInterval(t); sparks.current.length = 0; glint.current(); };
  }, [prefs.twinkle, saver, mode]);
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
    // आधी स्क्रीन पर जानकारी खुली हो तो आसमान का बीच ऊपर वाले आधे में आ जाए
    const mid = s.picked && !s.wide ? 0.29 : s.mode === 'dome' ? 0.45 : 0.5;
    const was = l.mid ?? 0.5;
    l.mid = still() || Math.abs(mid - was) < 0.003 ? mid : was + (mid - was) * 0.2;
    const top = s.banner ? 128 : 82;
    const floor = l.h - hud.current.pill;
    const avoid: [number, number, number, number][] = s.bare ? [] : [[0, 0, Math.min(l.w - 146, 340), 42], [l.w - 146, 0, l.w, 50], [0, 38, Math.min(l.w, 380), top], ...(s.picked || s.act ? [] : [[Math.max(0, l.w / 2 - 330), floor - (s.bar && s.mode === 'sky' ? 116 : 112), Math.min(l.w, l.w / 2 + 330), l.h]] as [number, number, number, number][])];
    const dpr = c.width / l.w;
    const near = s.scene.bodies.map((b) => ({ b, off: Math.acos(Math.min(1, dot(b.v, view.look))) / D })).sort((p, q) => p.off - q.off)[0];
    const naks = NAK_STARS.map((_, i) => ({ i, off: Math.acos(Math.min(1, dot(whereIs({ kind: 'nak', i }, s.scene), view.look))) / D })).sort((p, q) => p.off - q.off)[0];
    const star = s.layers.stars ? THINGS.filter((t) => t.v && t.kind !== 'rishi').map((t) => ({ id: t.id, off: Math.acos(Math.min(1, dot(turnBy(s.scene.m, t.v!), view.look))) / D })).sort((p, q) => p.off - q.off)[0] : null;
    // ऊपर जिसका नाम सबसे पहले लिखा है, तीर उसी पर
    const ahead: Pick | null = s.mode !== 'sky' || s.seek || s.ask ? null : s.act ? s.focus : hover.current ? hover.current : s.layers.planets && near.off < 7 ? { kind: 'planet', key: near.b.key } : s.layers.naks && naks.off < 11 ? { kind: 'nak', i: naks.i } : star && star.off < 6 ? { kind: 'thing', id: star.id } : s.layers.rashi && Math.abs(lonLat(s.scene.to(view.look)).lat) < 22 ? { kind: 'rashi', i: Math.floor(lonLat(s.scene.to(view.look)).lon / 30) % 12 } : null;
    const twinkling = s.twinkle && !s.cam && s.mode === 'sky' && pace.current.level === 0 && !still();
    sparks.current.length = 0;
    traces.current.length = 0;
    marks.current = drawSky(x, { power: s.ask || s.calm ? undefined : s.power, only: s.only, kids: s.kids, trace: s.act ? undefined : traces.current, lens: l, dpr, scene: s.scene, layers: s.ask ? { ...s.layers, planets: true, rashi: true, naks: true, ground: whereIs(s.ask.p, s.scene)[2] > 0.03, names: false, mark: false, lines: false, stars: false } : s.calm ? { ...s.layers, names: false, mark: false, stars: false, lines: false, grid: false } : s.loop ? { ...s.layers, ground: false } : s.cam ? { ...s.layers, ground: false, light: false } : s.layers, picked: s.ask?.shown && s.ask.p.kind === 'nak' ? s.ask.p : s.picked, mine: s.ask || s.calm ? undefined : s.mine, dark: s.dark, big: s.big, spark: twinkling ? sparks.current : undefined, looks: s.path.length ? [] : s.looks, path: s.path, clear: s.cam && s.mode === 'sky', ask: s.ask ? s.ask.p : null, dome: s.mode === 'dome', black: s.full, avoid, light: pace.current.level === 2 || s.saver, front: ahead });
    glint.current();
    if (s.mode === 'sky') guide.current(view);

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
      const front = s.layers.planets && near.off < 7 ? near.b.key : s.layers.naks && naks.off < 11 ? `n${naks.i}` : '';
      if (lookText.current) lookText.current.textContent = placeWord(a, isEn);
      if (front && front !== hud.current.front && s.sensor === 'on') triggerHaptic('light');
      hud.current.front = front;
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
    if (gap > 0 || l.fov !== fov || l.mid !== mid) frame.current = requestAnimationFrame(paint);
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
    let last = 0;
    const end = await startPhoneView((v) => {
      phone.current = v;
      // बैटरी बचाते समय सेकंड में लगभग 16 बार
      if (live.current.saver && live.current.sensor === 'on') { const t = performance.now(); if (t - last < 60) return; last = t; }
      if (live.current.sensor !== 'on') setSensor('on');
      redraw();
    }, () => setSensor((s) => (s === 'on' ? s : 'none')), () => setWeak('found'));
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
  const homeView = useCallback(() => {
    const best = PLANETS.filter((k) => k !== 'rahu' && k !== 'ketu').map((k) => scene.alts[k]).sort((a, b) => b.alt - a.alt)[0];
    hand.current.az = best.az;
    hand.current.alt = Math.max(24, Math.min(60, best.alt));
    snap.current = true;
  }, [scene]);
  useEffect(() => {
    if (firstLook.current) return;
    firstLook.current = true;
    homeView();
  }, [homeView]);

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
      if (follow) setFollow(null);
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
  const lastTap = useRef({ t: 0, x: 0, y: 0 });
  const up = (e: React.PointerEvent) => {
    touch.current.delete(e.pointerId);
    const t = tap.current;
    // फ़ोन चलते समय खिसकाया तो यही दिशा का सुधार है; याद रहे
    if (!t && sensor === 'on' && mode === 'sky' && !cam && Math.abs(turn(yaw.current - prefs.yaw)) > 0.5) setPref('yaw', turn(yaw.current));
    tap.current = null;
    if (!t || performance.now() - t.t > 500 || act) return;
    if (sheet === 'menu') return setSheet(null);
    if (card || heap || turns) { setCard(null); setHeap(null); setTurns(false); return; }
    const box = canvas.current!.getBoundingClientRect();
    const [px, py] = [t.x - box.left, t.y - box.top];
    const hit = marks.current
      .map((m) => ({ m, d: Math.hypot(m.x - px, m.y - py) }))
      .filter(({ m, d }) => d < m.r)
      .sort((a, b) => a.d * (a.m.pick.kind === 'planet' ? 0.4 : 1) - b.d * (b.m.pick.kind === 'planet' ? 0.4 : 1))[0];
    if (asking) {
      const what = nearestTrace(traces.current, px, py, 16) ?? (hit ? null : nearestTrace(traces.current, px, py, 44));
      if (what) setCard({ kind: 'what', id: what });
      else if (hit) { const h = headOf(hit.m.pick); setCard({ kind: 'pick', title: h.title, text: simple(hit.m.pick), pick: hit.m.pick }); }
      else return setTip({ text: say('यहाँ कुछ नहीं है। किसी रेखा, गोले या चिह्न को छुएँ।', 'Nothing here. Tap a line, a circle or a symbol.') });
      triggerHaptic('light');
      setTip(null);
      return setAsking(false);
    }
    if (hit?.m.group) {
      triggerHaptic('medium');
      setHeap(hit.m.group);
      if (mode === 'sky' && sensor !== 'on') { aim(hit.m.group[0]); zoom.current.sky = 24; }
      return redraw();
    }
    // रेखा छूने पर उसका मतलब; चीज़ हो तो पहले वही
    const thread = hit || picked ? null : nearestTrace(traces.current, px, py, 11);
    if (thread) { triggerHaptic('light'); return setCard({ kind: 'what', id: thread }); }
    const was = lastTap.current;
    lastTap.current = { t: performance.now(), x: t.x, y: t.y };
    // खाली जगह दो बार छूने पर ज़ूम वापस
    if (!hit && performance.now() - was.t < 340 && Math.hypot(was.x - t.x, was.y - t.y) < 36) {
      lastTap.current.t = 0;
      zoom.current = { sky: 66, dome: 196 };
      setBare(false);
      setNote(say('ज़ूम वापस', 'Zoom reset'));
      return redraw();
    }
    if (hit) triggerHaptic('light');
    setSeek(null);
    if (!hit && !picked) { setBare((v) => !v); setNote(''); }
    if (hit) setBare(false);
    setPicked(hit ? hit.m.pick : null);
    if (!hit) setWay(false);
  };

  /** चुनी चीज़ की ओर: फ़ोन चल रहा हो तो तीर, नहीं तो आसमान खुद घूमे */
  const keepSpot = () => { const a = lookAngles(lens.current.view); setSpots((old) => [...old, { az: a.az, alt: a.alt, sky: zoom.current.sky, fixed, mode, born }].slice(-12)); };
  const goBack = () => {
    const q = spots.at(-1);
    if (!q) return;
    triggerHaptic('light');
    setSpots(spots.slice(0, -1));
    setPicked(null); setSeek(null); setFollow(null); setLoop(null); setShower(null); setPlaying(false);
    setMode(q.mode); setFixed(q.fixed); setBorn(q.born);
    if (!q.born) setGuest(null);
    hand.current.az = q.az;
    hand.current.alt = Math.max(-88, Math.min(88, q.alt));
    zoom.current.sky = q.sky;
    redraw();
  };
  const toDir = (az: number, alt: number) => {
    keepSpot();
    if (sensor === 'on') stopSensor();
    if (sensor === 'ask') setSensor('off');
    setTurns(false); setPicked(null); setSeek(null); setFollow(null); setMode('sky');
    hand.current.az = az;
    hand.current.alt = alt;
    redraw();
  };
  const goHome = () => { keepSpot(); if (sensor === 'on') stopSensor(); setTurns(false); setPicked(null); setSeek(null); setMode('sky'); toNow(); zoom.current = { sky: 66, dome: 196 }; homeView(); redraw(); };

  /* ---- परतें: पट्टी, सूची और नज़ारे सब यहीं से ---- */
  const putLayers = (next: Layers) => { setLayers(next); try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* ignore */ } };
  const remember = () => setPast((old) => [...old, { layers, power: look.power, kids: look.kids }].slice(-20));
  const undo = () => {
    const q = past.at(-1);
    if (!q) return;
    triggerHaptic('light');
    setPast(past.slice(0, -1));
    putLayers(q.layers);
    putLook({ power: q.power, kids: q.kids });
    setSolo(null);
    setTip(null);
  };
  const tapLayer = (id: StripId) => {
    triggerHaptic('light');
    remember();
    setSolo(null);
    const next = { ...layers, [id]: !layers[id] };
    putLayers(next);
    setTip(null);
    if (!next[id]) return;
    setFlash(id);
    const l = info(id);
    if (id === 'me' && !birth) return setTip({ text: say('आपके ग्रह देखने के लिए जन्म तारीख चाहिए।', 'Your birth date is needed to show your planets.'), act: { label: say('डालें', 'Add'), go: onAddBirth } });
    const full = crowd(next).length;
    if (full > 4 && !nagged.current) {
      nagged.current = true;
      return setTip({ text: num(say(`${full} परतें चालू हैं। भीड़ लगे तो बाकी हल्की करें।`, `${full} layers are on. Fade the others if it feels crowded.`)), act: { label: say('हल्का करें', 'Fade'), go: () => { putLook({ power: { ...look.power, ...Object.fromEntries(crowd(next).filter((q) => q !== id && q !== 'planets').map((q) => [q, 0.35])), [id]: 1 } }); setTip(null); } } });
    }
    if (!look.learned.includes(id)) { putLook({ learned: [...look.learned, id] }); setTip({ text: `${isEn ? l.en : l.hi}: ${isEn ? l.textEn : l.textHi}` }); }
  };
  const soloLayer = (id: StripId) => {
    triggerHaptic('medium');
    remember();
    if (solo?.id === id) { putLayers(solo.was); setSolo(null); return setTip({ text: say('पहले वाली परतें वापस।', 'Your layers are back.') }); }
    const was = solo?.was ?? layers;
    putLayers(layersOf([id, 'names', ...(was.ground ? ['ground' as const] : [])], layers));
    setSolo({ id, was });
    setTip({ text: isEn ? `Only ${info(id).en}. Hold it again for the rest.` : `सिर्फ़ ${info(id).hi}। फिर दबाकर रखें तो बाकी वापस।`, act: { label: say('वापस लाएँ', 'Bring back'), go: () => { putLayers(was); setSolo(null); setTip(null); } } });
  };
  const allViews: (SkyView | OwnView)[] = [...VIEWS, ...look.views];
  const nowView = matchView({ layers, power: look.power, kids: look.kids }, allViews.map((v) => ({ id: v.id, on: v.on, kids: v.kids })));
  const pickView = (v: SkyView | OwnView) => {
    triggerHaptic('medium');
    remember();
    setSolo(null);
    setSheet(null);
    setPicked(null);
    putLayers(layersOf(v.on, layers));
    putLook({ power: 'power' in v ? v.power : {}, kids: !!v.kids });
    if (mode === 'dial') setMode('sky');
    const name = 'name' in v ? v.name : isEn ? v.en : v.hi;
    setTip(v.id === 'chart' && !birth ? { text: say('आपके ग्रह देखने के लिए जन्म तारीख चाहिए।', 'Your birth date is needed to show your planets.'), act: { label: say('डालें', 'Add'), go: onAddBirth } } : { text: say(`नज़ारा: ${name}`, `View: ${name}`) });
  };
  const stepView = (by: 1 | -1) => { const i = allViews.findIndex((v) => v.id === nowView); pickView(allViews[i < 0 ? (by > 0 ? 0 : allViews.length - 1) : (i + by + allViews.length) % allViews.length]); };
  const barDrag = useRef<{ x: number; y: number; id: number } | null>(null);
  const barSkip = useRef(false);

  const lookTo = (p: Pick) => {
    setSheet(null);
    keepSpot();
    triggerHaptic('light');
    if (mode === 'dial' && p.kind === 'planet') return setPicked(p);
    if (mode !== 'sky') setMode('sky');
    const v = whereIs(p);
    if (v[2] < -0.02 && layers.ground && p.kind !== 'planet') toggle('ground', false);
    if (sensor === 'on') { setPicked(null); setSeek(p); return; }
    if (sensor === 'ask') setSensor('off');
    aim(p);
    setPicked(p);
  };
  /** उँगली वाला आसमान खुद घूमकर वहाँ पहुँचे */
  const aim = (p: Pick, lift = 0) => {
    const v = whereIs(p);
    hand.current.az = (Math.atan2(v[0], v[1]) / D + 360) % 360;
    hand.current.alt = Math.max(-88, Math.min(88, Math.asin(v[2]) / D - zoom.current.sky * lift));
    redraw();
  };
  const goAt = (t: number, p: Pick) => { setSheet(null); setPlaying(false); setBorn(false); setFixed(Math.round(t / 60000) * 60000); setJump(p); };
  useEffect(() => {
    if (!jump) return;
    setJump(null);
    lookTo(jump);
  }, [jump, scene]); // eslint-disable-line react-hooks/exhaustive-deps
  /** "आने वाला", "लोग और दिन" वगैरह से: वह पल और वह चीज़ */
  const showAt = (q: Show) => {
    keepSpot();
    setSheet(null);
    setPlaying(false);
    setBorn(false);
    setGuest(null);
    setPicked(null);
    setSeek(null);
    setTail(false);
    setLoop(q.loop ?? null);
    setShower(q.shower ?? null);
    setFollow(null);
    if (mode === 'dial') setMode('sky');
    let t = q.t;
    if (q.loop) {
      // बीच वाले दिन ग्रह जिस घड़ी सबसे ऊपर हो, वही घड़ी
      const mid = (q.loop.from + q.loop.to) / 2;
      const best = Array.from({ length: 48 }, (_, i) => mid + i * 1800000).map((m) => ({ m, alt: altAz(q.loop!.key, m, home).alt })).sort((a, b) => b.alt - a.alt)[0].m;
      t = best - Math.round((best - q.t) / 86400000) * 86400000;
      if (sensor === 'on') stopSensor();
      setMode('sky');
      zoom.current.sky = 50;
      setFollow({ kind: 'planet', key: q.loop.key });
      setSpeed(2);
      setBack(false);
      setPlaying(true);
    }
    setFixed(Math.abs(t - nowMin * 60000) < 60000 ? null : inTime(Math.ceil(t / 60000) * 60000));
    setStrip(!!q.loop);
    if (sensor === 'ask') setSensor('off');
    if (q.note) setNote(q.note);
    if (q.shower !== undefined) { if (mode !== 'sky') setMode('sky'); setPoint(q.shower); } else if (q.pick && !q.loop) setJump(q.pick);
  };
  const [point, setPoint] = useState<number | null>(null);
  useEffect(() => {
    if (point === null) return;
    setPoint(null);
    if (sensor === 'on') stopSensor();
    const v = turnBy(scene.m, equatorial(SHOWERS[point].ra, SHOWERS[point].de));
    hand.current.az = (Math.atan2(v[0], v[1]) / D + 360) % 360;
    hand.current.alt = Math.max(8, Math.asin(v[2]) / D);
    zoom.current.sky = 80;
    redraw();
  }, [point, scene]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (follow && mode === 'sky' && sensor !== 'on') aim(follow); }, [follow, scene, mode]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const startAct = (make: () => NonNullable<typeof act>, keepPhone = false) => {
    setSheet(null);
    setPicked(null);
    setSeek(null);
    setStrip(false);
    setNote('');
    setBare(false);
    setWay(false);
    if (cam) camOff();
    wasOn.current = sensor === 'on';
    if (sensor === 'on' && !keepPhone) stopSensor();
    setFollow(null);
    setLoop(null);
    setShower(null);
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
    if (wasOn.current && sensor !== 'on') void startSensor();
  };
  const startQuiz = (level: Level) => startAct(() => {
    const bank: Pick[] = level === 'planet' ? PLANETS.filter((k) => k !== 'sun' && k !== 'rahu' && k !== 'ketu').map((key) => ({ kind: 'planet', key })) : level === 'rashi' ? RASHI_NAMES_HI.map((_, i) => ({ kind: 'rashi', i })) : level === 'nak' ? NAK_STARS.map((_, i) => ({ kind: 'nak', i })) : THINGS.filter((t) => t.kind === 'star' && t.mag < 2.1).map((t) => ({ kind: 'thing', id: t.id }));
    return { kind: 'quiz', level, bank, up: bank.map((_, i) => i).filter((i) => whereIs(bank[i])[2] > 0.2) };
  });
  /** सूरज कभी नहीं: फ़ोन उठाकर उसे देखना ठीक नहीं */
  const startFind = () => startAct(() => ({ kind: 'find', bank: [...PLANETS.filter((k) => k !== 'sun' && k !== 'rahu' && k !== 'ketu').map((key): Pick => ({ kind: 'planet', key })), ...NAK_STARS.map((_, i): Pick => ({ kind: 'nak', i }))].filter((p) => whereIs(p)[2] > 0.15) }), true);
  useEffect(() => {
    // ध्यान: आसमान धीरे-धीरे घूमता रहे
    if (act?.kind !== 'calm' || still()) return;
    const t = window.setInterval(() => { if (document.hidden) return; hand.current.az = (hand.current.az + 0.05) % 360; snap.current = true; redraw(); }, 66);
    return () => window.clearInterval(t);
  }, [act, redraw]);
  const goMode = (m: Mode) => {
    triggerHaptic('light');
    if (m === 'dial') { setSheet(null); setStrip(false); setPlaying(false); }
    if (m === 'dial' && picked?.kind !== 'planet') setPicked({ kind: 'planet', key: 'jupiter' });
    if (m !== 'dial' && mode === 'dial') setPicked(null);
    setSeek(null);
    setMode(m);
  };
  const pickMode = (m: Mode) => { goMode(m); if (m === 'dial') setBare(false); };
  const toNow = () => { setPlaying(false); setFixed(null); setBorn(false); setGuest(null); setLoop(null); setShower(null); setFollow(null); setNowMin(Math.floor(Date.now() / 60000)); };
  const toBirth = (who: Person | null = own) => {
    setSheet(null);
    if (!who) return onAddBirth();
    setGuest(who.id === own?.id ? null : who);
    setLoop(null);
    setShower(null);
    setFollow(null);
    triggerHaptic('medium');
    setPlaying(false);
    setPicked(null);
    setFixed(who.ms);
    setBorn(true);
    setMode('dome');
  };

  /* ---- फ़ुल स्क्रीन ---- */
  const [real, setReal] = useState(() => !!document.fullscreenElement);
  /** ब्राउज़र की असली फ़ुल स्क्रीन पर ब्राउज़र अपनी "बाहर निकलें" वाली पट्टी दिखाता है, जिसे कोई साइट नहीं हटा सकती।
      इसलिए ब्राउज़र में फ़ुल स्क्रीन = हमारा मेन्यू छिपे; असली वाली सिर्फ़ इंस्टॉल की हुई ऐप में, या विकल्पों से माँगने पर */
  const installed = useMemo(() => window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true, []);
  const goReal = () => { setFull(true); setSheet(null); void document.documentElement.requestFullscreen?.().catch(() => undefined); };
  const openFull = () => { if (installed) return goReal(); setFull(true); setSheet(null); };
  const closeFull = useCallback(() => {
    setFull(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, []);
  useEffect(() => {
    // टैब छूकर आए हों तभी ब्राउज़र इसकी इजाज़त देता है; न दे तो भी आसमान पूरा पन्ना घेरता है
    const ready = (navigator as unknown as { userActivation?: { isActive: boolean } }).userActivation?.isActive;
    if (installed && full && ready && !document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => undefined);
    return () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const sync = () => { setReal(!!document.fullscreenElement); if (!document.fullscreenElement) setFull(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSheet(null); setBare(false); setCard(null); setHeap(null); setAsking(false); setTurns(false); } };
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
  /** ऊपर की घड़ी: 11:21 AM */
  const clock12 = (t: number) => { const d = clock(t); return num(`${d.getUTCHours() % 12 || 12}:${p2(d.getUTCMinutes())} ${d.getUTCHours() < 12 ? 'AM' : 'PM'}`); };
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
  const skyShot = () => {
    const l = lens.current;
    const k = 1080 / l.w;
    const c = document.createElement('canvas');
    [c.width, c.height] = [1080, Math.round((l.h + 44) * k)];
    const x = c.getContext('2d')!;
    const sky = document.createElement('canvas');
    [sky.width, sky.height] = [1080, Math.round(l.h * k)];
    const behind = cam && video.current?.videoWidth ? video.current : null;
    drawSky(sky.getContext('2d')!, { lens: { ...l }, dpr: k, scene, layers: cam ? { ...layers, ground: false, light: false, mark: false } : { ...layers, mark: false }, picked, looks, path, mine: mineNow, power: look.power, kids: look.kids, dark: prefs.dark, big: prefs.big, clear: !!behind, dome: mode === 'dome', black: true });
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
    return c;
  };
  const snap3 = () => void show(skyShot(), 'my-universe.jpg');
  /** फ़ोन की स्क्रीन के नाप का जन्म आकाश, बिना शब्दों के */
  const wallpaper = () => {
    if (!birth) return;
    const [w, h] = [Math.min(window.screen.width, window.screen.height), Math.max(window.screen.width, window.screen.height)];
    const k = Math.min(3, Math.max(2, 1080 / w));
    const c = document.createElement('canvas');
    [c.width, c.height] = [Math.round(w * k), Math.round(h * k)];
    const nak = natal?.nak ?? null;
    drawSky(c.getContext('2d')!, { lens: { view: viewAt(180, 90), w, h, fov: 200, mid: 0.54 }, dpr: k, scene: makeScene(birth.ms, birth.city, nak, isEn, num), layers: { ...BASE, names: false, light: false, mark: false, me: false, stars: false, ground: false }, picked: null, looks: [], dome: true, black: true });
    void show(c, 'birth-sky-wallpaper.jpg');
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
  const moonNext = useMemo(() => (picked?.kind === 'planet' && picked.key === 'moon' ? nextChange('moon', slot * 600000, NAK_SPAN, 3) : null), [picked, slot]);
  const phase = useMemo(() => (picked?.kind === 'planet' && picked.key === 'moon' ? moonPhase(slot * 600000) : null), [picked, slot]);
  const height3 = (alt: number) => (alt >= 0 ? say(`${alt}° ऊपर`, `${alt}° up`) : say(`${-alt}° नीचे`, `${-alt}° below`));
  /** पट्टी किसकी है: चुनी हुई चीज़, नहीं तो जिस पर तीर है */
  const topic: Pick | null = act || (mode !== 'sky' && !picked) ? null : picked ?? (layers.auto && !seek && mode === 'sky' ? front : null);
  /** किसी पर तीर न हो तो भी पट्टी रहे: खुला आसमान और दिशा */
  const openSky = !topic && layers.auto && !act && !seek && mode === 'sky';
  const headOf = (p: Pick): Head => {
    if (p.kind === 'planet') {
      const b = scene.bodies.find((q) => q.key === p.key)!;
      const q = Math.floor(b.lon / 30) % 12;
      return { title: pName(p.key), tail: say(`${rName(q)} ${Math.floor(b.lon % 30)}°`, `${rName(q)} ${Math.floor(b.lon % 30)}°`), ...planetBrief(p.key, q, born ? null : moonRashi, fixes[p.key]?.[isEn ? 1 : 0] ?? null, isEn) };
    }
    if (p.kind === 'nak') return { title: say(`${nName(p.i)} नक्षत्र`, nName(p.i)), tail: birthNak === p.i ? say('आपका जन्म नक्षत्र', 'your birth nakshatra') : '', ...nakBrief(p.i, birthNak, isEn) };
    if (p.kind === 'thing') { const t = thing(p.id); return { title: isEn ? t.en : t.hi, tail: t.kind === 'group' ? say('तारामंडल', 'constellation') : t.kind === 'rishi' ? say('सप्तर्षि', 'Saptarshi') : isEn ? '' : t.en, tone: null, main: isEn ? t.textEn : t.textHi, care: null }; }
    const here = scene.bodies.filter((b) => Math.floor(b.lon / 30) % 12 === p.i).map((b) => b.name);
    return { title: say(`${rName(p.i)} राशि`, rName(p.i)), tail: '', tone: null, main: here.length ? say(`यहाँ अभी ${here.join(', ')}`, `Here now: ${here.join(', ')}`) : say(`स्वामी ${rashiLord(p.i, false)}। यहाँ अभी कोई ग्रह नहीं।`, `Lord ${rashiLord(p.i, true)}. No planet here now.`), care: null };
  };
  const head: Head | null = topic ? headOf(topic) : openSky ? { title: say('खुला आसमान', 'Open sky'), tail: '', tone: null, main: '', care: null } : null;
  const topicKey = topic?.kind === 'planet' ? topic.key : null;
  const facts = useMemo(() => (topicKey ? closeFacts(topicKey, slot * 600000) : null), [topicKey, slot]);
  const waxing = useMemo(() => topicKey !== 'moon' || moonPhase(slot * 600000).waxing, [topicKey, slot]);
  const readCard = () => {
    if (!picked) return;
    const h = headOf(picked);
    const words = [`${h.title} ${h.tail}`, h.main, h.care ?? '', picked.kind === 'planet' ? planetMore(picked.key, isEn) : ''].filter(Boolean).join(say('। ', '. ')).replace(/°/g, say(' अंश', ' degrees'));
    if (!speak(words, isEn)) setNote(say('इस फ़ोन में हिन्दी आवाज़ नहीं है। फ़ोन की Text-to-speech सेटिंग से हिन्दी डालें।', 'This device has no voice for this language.'));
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
  /** बिना दूरबीन अभी दिखेगा या नहीं */
  const eyeOf = (p: Pick): { seen: boolean; text: string } => {
    const up = whereIs(p)[2];
    if (p.kind === 'planet' && (p.key === 'rahu' || p.key === 'ketu')) return { seen: false, text: say('सिर्फ़ गणना, आँख से नहीं', 'worked out, never visible') };
    if (p.kind === 'rashi') return { seen: false, text: say('हिस्सा है, चीज़ नहीं', 'a zone, not an object') };
    if (p.kind === 'thing' && p.id === 'neptune') return { seen: false, text: say('दूरबीन चाहिए', 'needs a telescope') };
    if (up < 0.02) return { seen: false, text: say('अभी ज़मीन के नीचे', 'below the ground now') };
    if (p.kind === 'planet' && p.key === 'sun') return { seen: true, text: say('ऊपर है, पर सीधे न देखें', 'up, but never look at it') };
    if (p.kind === 'planet' && p.key === 'moon') return moonPhase(slot * 600000).lit < 0.02 ? { seen: false, text: say('अमावस्या के पास, नहीं दिखेगा', 'near new moon, not visible') } : { seen: true, text: say('आँख से दिखेगा', 'visible to the eye') };
    if (p.kind === 'planet' && combust(p.key, lons, ms) !== null) return { seen: false, text: say('सूरज की चमक में छिपा', 'lost in the Sun’s glare') };
    if (scene.sunAlt > (p.kind === 'planet' ? -5 : -11)) return { seen: false, text: say('अभी उजाला है', 'the sky is too bright now') };
    if (up < 0.1) return { seen: false, text: say('ज़मीन के बहुत पास', 'too close to the ground') };
    const mag = p.kind === 'thing' ? thing(p.id).mag : p.kind === 'nak' ? 3.6 : 1;
    if (p.kind === 'thing' && thing(p.id).kind === 'group') return { seen: true, text: say('इसके तारे दिखेंगे', 'its stars are visible') };
    if (mag > [3, 4.6, 6][prefs.dark]) return { seen: false, text: say('यहाँ की रोशनी में धुंधला', 'too faint for this place') };
    return { seen: true, text: say('आँख से दिखेगा', 'visible to the eye') };
  };
  /** एक सीधी लाइन: यह चीज़ है क्या */
  const simple = (p: Pick): string => (p.kind === 'planet' ? planetSky(p.key, isEn) : p.kind === 'nak' ? say(`चाँद के रास्ते के 27 तारा-समूहों में से एक। चिह्न ${NAK_SYMBOLS[p.i].hi}।`, `One of the 27 star groups on the Moon’s path. Its symbol: ${NAK_SYMBOLS[p.i].en}.`) : p.kind === 'rashi' ? say('सूरज के रास्ते के 12 बराबर हिस्सों में से एक।', 'One of the 12 equal parts of the Sun’s path.') : isEn ? thing(p.id).textEn : thing(p.id).textHi);
  const placeNow = () => placeWord(lookAngles(lens.current.view), isEn);
  const onScreen = (): Item[] => {
    const { w, h } = lens.current;
    const rankOf = { planet: 0, nak: 1, rashi: 2, thing: 3 };
    const seenNow = new Map<string, Pick>();
    for (const m of marks.current) if (m.x > 0 && m.x < w && m.y > 0 && m.y < h) for (const q of m.group ?? [m.pick]) seenNow.set(JSON.stringify(q), q);
    return [...seenNow.values()].sort((a, b) => rankOf[a.kind] - rankOf[b.kind]).slice(0, 26).map((q) => { const e = eyeOf(q); return { pick: q, name: nameOf(q), eye: e.text, seen: e.seen }; });
  };
  const speakAll = () => {
    const list = onScreen();
    const part = (kind: Pick['kind'], hi: string, en: string, n: number) => { const q = list.filter((x) => x.pick.kind === kind).slice(0, n).map((x) => x.name); return q.length ? say(`${hi}: ${q.join(', ')}।`, `${en}: ${q.join(', ')}.`) : ''; };
    const text = [placeNow() + say('।', '.'), front ? say(`ठीक सामने ${nameOf(front)}।`, `Straight ahead: ${nameOf(front)}.`) : '', part('planet', 'यहाँ ग्रह', 'Planets here', 9), part('nak', 'नक्षत्र', 'Nakshatras', 5), part('thing', 'तारे', 'Stars', 5), say(`चालू परतें: ${crowd(layers).map((q) => info(q).hi).join(', ')}।`, `Layers on: ${crowd(layers).map((q) => info(q).en).join(', ')}.`)].filter(Boolean).join(' ');
    if (!speak(text, isEn)) setTip({ text: say('इस फ़ोन में हिन्दी आवाज़ नहीं है। फ़ोन की Text-to-speech सेटिंग से हिन्दी डालें।', 'This device has no voice for this language.') });
  };
  let details: React.ReactNode = null;
  if (picked) {
    const a = angles(whereIs(picked));
    const place: [string, React.ReactNode][] = [[say('ऊँचाई', 'Height'), height3(a.alt)], [say('दिशा', 'Direction'), `${dirWord(a.az, isEn)}, ${a.az}°`]];
    let rows: [string, React.ReactNode][] = [];
    let text = '';
    const link = (q: number) => <button key={q} type="button" onClick={() => (mode === 'dial' ? undefined : lookTo({ kind: 'rashi', i: q }))} className={cn('mr-3 min-h-[28px] font-bold text-[#FFC93C]', RING)}>{rName(q)}</button>;
    if (picked.kind === 'planet') {
      const b = scene.bodies.find((q) => q.key === picked.key)!;
      const nak = nakshatraAt(b.lon);
      const hide = combust(picked.key, lons, ms);
      const speedNow = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'].includes(picked.key) ? turn(lonOf(picked.key, ms + 21600000) - lonOf(picked.key, ms - 21600000)) : null;
      const nakGone = picked.key !== 'moon' ? null : moonNext && moonNext.at > ms + 120000 ? moonNext : nextChange('moon', ms + 240000, NAK_SPAN, 3);
      const means = planetMeans(picked.key, isEn);
      const times: [string, React.ReactNode, number][] = rise ? ([[say('उगेगा', 'Rises'), rise.rise], [say('डूबेगा', 'Sets'), rise.set]] as [string, number | null][]).flatMap(([n, t]) => (t ? [[n, hour(t), t] as [string, React.ReactNode, number]] : [])).sort((x, y) => x[2] - y[2]) : [];
      const far = facts && (facts.far >= 1e7 ? say(`${(facts.far / 1e7).toFixed(1)} करोड़ किमी`, `${Math.round(facts.far / 1e6)} million km`) : say(`${(facts.far / 1e5).toFixed(2)} लाख किमी`, `${Math.round(facts.far / 1000)},000 km`));
      rows = [
        [say('नक्षत्र', 'Nakshatra'), say(`${nName(nak.index)}, चरण ${nak.pada}`, `${nName(nak.index)}, pada ${nak.pada}`)],
        ...(means ? [[say('कारक', 'Stands for'), means] as [string, React.ReactNode]] : []),
        ...(looks.length ? [[say('दृष्टि', 'Looks at'), looks.map(link)] as [string, React.ReactNode]] : []),
        ...place,
        ...times.map(([n, t]) => [n, t] as [string, React.ReactNode]),
        ...(hide ? [[say('अस्त', 'Combust'), say(`सूरज से सिर्फ़ ${hide.gap.toFixed(1)}°, सीमा ${hide.orb}°। उसकी चमक में छिपा, इसलिए फीका`, `Only ${hide.gap.toFixed(1)}° from the Sun, limit ${hide.orb}°. Lost in its glare, so drawn faint`)] as [string, React.ReactNode]] : []),
        ...(speedNow !== null ? [[say('चाल', 'Motion'), speedNow < 0 ? say('उल्टी (वक्री)', 'backward (retrograde)') : say('सीधी', 'forward')] as [string, React.ReactNode]] : []),
        ...(nakGone ? [[say('नक्षत्र बदलेगा', 'Next nakshatra'), say(`${nName(nakGone.to)}, ${hour(nakGone.at)} (${Math.floor((nakGone.at - ms) / 3600000)} घंटे ${Math.floor(((nakGone.at - ms) % 3600000) / 60000)} मिनट बाद)`, `${nName(nakGone.to)} at ${hour(nakGone.at)}, in ${Math.floor((nakGone.at - ms) / 3600000)} h ${Math.floor(((nakGone.at - ms) % 3600000) / 60000)} min`)] as [string, React.ReactNode]] : []),
        ...(far ? [[say('पृथ्वी से दूरी', 'From Earth'), far] as [string, React.ReactNode]] : []),
        ...(facts ? [[say('चमका हिस्सा', 'Lit part'), `${Math.round(facts.lit * 100)}%`] as [string, React.ReactNode]] : []),
        ...(phase ? [[say('अगली पूर्णिमा', 'Next full moon'), day(phase.full)], [say('अगली अमावस्या', 'Next new moon'), day(phase.dark)]] as [string, React.ReactNode][] : []),
      ];
      text = planetMore(picked.key, isEn);
    } else if (picked.kind === 'nak') {
      const i = picked.i;
      const f = nakFacts(i, isEn);
      const m = nakMore(i, isEn);
      const here = scene.bodies.filter((b) => nakshatraAt(b.lon).index === i).map((b) => b.name);
      const deg = (n: number) => { const t = Math.round(n * NAK_SPAN * 60); return `${Math.floor(t / 60)}°${t % 60 ? ` ${t % 60}′` : ''}`; };
      rows = [
        ...(birthNak !== null && birthNak !== i ? [[say('जन्मे लोग', 'Born in it'), isEn ? janmaNakshatraFal(i).en : janmaNakshatraFal(i).hi] as [string, React.ReactNode]] : []),
        [say('अच्छे काम', 'Good for'), f.work],
        [say('स्वामी', 'Lord'), f.lord], [say('देवता', 'Deity'), f.deity],
        [say('चिह्न', 'Symbol'), isEn ? NAK_SYMBOLS[i].en : NAK_SYMBOLS[i].hi], [say('तारे', 'Stars'), String(NAK_STARS[i].length)],
        ...(here.length ? [[say('यहाँ अभी', 'Here now'), here.join(', ')] as [string, React.ReactNode]] : []),
        [say('गण, नाड़ी', 'Gana, nadi'), `${m.gana}, ${m.nadi}`], [say('नाम के अक्षर', 'Name letters'), m.letters],
        [say('चारों चरण', 'Four padas'), m.quarters.map(rName).join(', ')],
        [say('राशि चक्र में', 'In the zodiac'), say(`${deg(i)} से ${deg(i + 1)}`, `${deg(i)} to ${deg(i + 1)}`)],
        ...place,
      ];
    } else if (picked.kind === 'thing') {
      rows = place;
    } else {
      const here = scene.bodies.filter((b) => Math.floor(b.lon / 30) % 12 === picked.i).map((b) => b.name);
      const eyes = scene.bodies.filter((b) => drishtiSigns(b.key, Math.floor(b.lon / 30) % 12).some((q) => q.rashi === picked.i)).map((b) => b.name);
      const inside = NAK_STARS.map((_, n) => n).filter((n) => (n + 1) * NAK_SPAN > picked.i * 30 + 0.01 && n * NAK_SPAN < picked.i * 30 + 29.99).map(nName);
      rows = [
        [say('स्वामी', 'Lord'), rashiLord(picked.i, isEn)], [say('नक्षत्र', 'Nakshatras'), inside.join(', ')],
        [say('यहाँ अभी', 'Here now'), here.length ? here.join(', ') : say('कोई ग्रह नहीं', 'no planet')],
        ...(eyes.length ? [[say('इस पर दृष्टि', 'Looked at by'), eyes.join(', ')] as [string, React.ReactNode]] : []),
        [say('राशि चक्र में', 'In the zodiac'), say(`${picked.i * 30}° से ${picked.i * 30 + 30}°`, `${picked.i * 30}° to ${picked.i * 30 + 30}°`)],
        ...place,
      ];
    }
    const eye = eyeOf(picked);
    rows.unshift([say('आँख से', 'By eye'), <span className="inline-flex items-start gap-1.5"><Eye className={cn('mt-0.5 h-4 w-4 shrink-0', eye.seen ? 'text-[#7BE0A8]' : 'opacity-50')} aria-hidden="true" />{eye.text}</span>]);
    const short = new Set([say('आँख से', 'By eye'), say('नक्षत्र', 'Nakshatra'), say('ऊँचाई', 'Height'), say('दिशा', 'Direction'), say('उगेगा', 'Rises'), say('डूबेगा', 'Sets'), say('अस्त', 'Combust'), say('चिह्न', 'Symbol'), say('स्वामी', 'Lord'), say('यहाँ अभी', 'Here now'), say('अच्छे काम', 'Good for')]);
    if (look.easy) rows = rows.filter(([n]) => short.has(n));
    /** इसी तरह की पिछली और अगली चीज़ */
    const ring: Pick[] = picked.kind === 'planet' ? PLANETS.map((key) => ({ kind: 'planet', key })) : picked.kind === 'nak' ? NAK_STARS.map((_, i) => ({ kind: 'nak', i })) : picked.kind === 'rashi' ? RASHI_NAMES_HI.map((_, i) => ({ kind: 'rashi', i })) : thing(picked.id).kind === 'group' ? [] : THINGS.map((t) => ({ kind: 'thing', id: t.id }));
    const place0 = ring.findIndex((q) => same(q, picked));
    const beside = (by: number) => ring[(place0 + by + ring.length) % ring.length];
    const hop = (p: Pick) => { triggerHaptic('light'); if (mode === 'dial') setPicked(p); else if (sensor === 'on') lookTo(p); else { aim(p); setPicked(p); } };
    const k = picked.kind === 'planet' ? picked.key : null;
    const solid = k !== null && k !== 'rahu' && k !== 'ketu';
    const id = seenId(picked);
    const tools: { id: string; on?: boolean; label: string; icon: React.ReactNode; go: () => void }[] = [
      ...(canSpeak ? [{ id: 'talk', on: talk, label: say('सुनें', 'Listen'), icon: <Volume2 />, go: () => setTalk((q) => !q) }] : []),
      ...(k && CLOSE.includes(k) ? [{ id: 'close', label: say('पास से', 'Close-up'), icon: <Telescope />, go: () => openClose(k) }] : []),
      ...(solid && mode !== 'dial' ? [{ id: 'way', on: way, label: say('रास्ता', 'Path'), icon: <Route />, go: () => { triggerHaptic('light'); if (!way && mode === 'sky' && zoom.current.sky < 95) { zoom.current.sky = 95; } setWay(!way); } }] : []),
      ...(solid && mode === 'sky' ? [{ id: 'tail', on: tail, label: say('चाल', 'Trail'), icon: <Spline />, go: () => { triggerHaptic('light'); setLoop(null); setTail(!tail); } }] : []),
      ...(mode === 'sky' && sensor !== 'on' ? [{ id: 'follow', on: same(follow, picked), label: say('साथ चलें', 'Follow'), icon: <LocateFixed />, go: () => { triggerHaptic('light'); setFollow(same(follow, picked) ? null : picked); } }] : []),
      ...(solid && !born ? [{ id: 'call', on: called(k), label: say('सूचना', 'Alert'), icon: called(k) ? <BellRing /> : <Bell />, go: () => void call(k) }] : []),
      ...((solid || picked.kind === 'nak') && !born ? [{ id: 'seen', on: seen.includes(id), label: say('देखा', 'Seen'), icon: <Check />, go: () => mark(id) }] : []),
    ];
    details = (
      <div data-universe-card>
        {tools.length > 0 && <div data-card-tools className="flex flex-wrap border-y border-white/[0.12]">{tools.map((t) => <button key={t.id} type="button" data-tool={t.id} aria-pressed={t.on} disabled={t.id === 'call' && busy} onClick={t.go} className={cn('flex min-h-[48px] min-w-[22%] flex-1 flex-col items-center justify-center gap-1 text-[0.75rem] leading-none disabled:opacity-60 [&_svg]:h-[18px] [&_svg]:w-[18px]', RING, t.on ? 'font-bold text-[#FFC93C]' : 'text-white')}>{t.icon}{t.label}</button>)}</div>}
        {place0 >= 0 && <div data-beside className="flex border-b border-white/[0.12]">{([-1, 1] as const).map((by) => <button key={by} type="button" data-hop={by} onClick={() => hop(beside(by))} className={cn('flex min-h-[44px] min-w-0 flex-1 items-center gap-1 px-2.5 text-[0.9375rem] font-semibold', RING, by > 0 && 'justify-end')}>{by < 0 && <ChevronLeft className="h-5 w-5 shrink-0" aria-label={say('पिछला', 'Previous')} />}<span className="truncate">{nameOf(beside(by))}</span>{by > 0 && <ChevronRight className="h-5 w-5 shrink-0" aria-label={say('अगला', 'Next')} />}</button>)}</div>}
        <dl className="grid grid-cols-[7rem_1fr] gap-x-3 px-3.5 py-2 text-[0.9375rem] leading-[1.4]">{rows.map(([n, v]) => <React.Fragment key={n}><dt className="py-[3px] text-[#AEB9DE]">{wordFor(n) ? <button type="button" data-term={wordFor(n)!.id} onClick={() => setCard({ kind: 'word', word: wordFor(n)! })} className={cn('-my-1 min-h-[30px] text-left underline decoration-dotted underline-offset-4', RING)}>{n}</button> : n}</dt><dd className="min-w-0 py-[3px] font-semibold">{typeof v === 'string' ? num(v) : v}</dd></React.Fragment>)}</dl>
        {moonRashi === null && k && <button type="button" onClick={onAddBirth} className={cn('min-h-[44px] px-3.5 text-left text-[0.9375rem] font-semibold underline underline-offset-4', RING)}>{say('जन्म तारीख डालें, आप पर असर देखें', 'Add your birth date to see its effect on you')}</button>}
        <button type="button" data-easy aria-pressed={!look.easy} onClick={() => putLook({ easy: !look.easy })} className={cn('min-h-[46px] w-full border-t border-white/[0.12] px-3.5 text-left text-base font-bold text-[#FFC93C]', RING)}>{look.easy ? say('पूरी जानकारी देखें', 'Show full details') : say('आसान रखें', 'Keep it simple')}</button>
        {!look.easy && text && <p data-more-text className="border-t border-white/[0.12] px-3.5 py-2.5 text-[0.9375rem] leading-[1.5]">{num(text)}</p>}
        {!look.easy && k && CLOSE.includes(k) && mode !== 'dial' && <Suspense fallback={null}><CloseUp planet={k} ms={slot * 600000} bare /></Suspense>}
        {picked.kind === 'nak' && <Suspense fallback={null}><Story nak={picked.i} onSay={(t) => { if (!speak(t, false)) setNote(say('इस फ़ोन में हिन्दी आवाज़ नहीं है।', 'This device has no Hindi voice.')); }} /></Suspense>}
        {picked.kind === 'thing' && thing(picked.id).kind === 'deep' && <Suspense fallback={null}><DeepView id={picked.id} /></Suspense>}
        <div className="h-4" />
      </div>
    );
  }
  const shut = () => {
    const was = picked;
    setPicked(null);
    setWay(false);
    hush();
    // पट्टी उसी चीज़ की रहे: उसे ठीक बीच में ले आएँ
    if (was && mode === 'sky' && sensor !== 'on') aim(was, 0);
  };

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
      { go: () => { setPicked(null); setMode('sky'); }, text: say('किसी भी ग्रह या नक्षत्र को छूकर जानें। ऊपर समय छूकर आसमान घुमाएँ। नीचे की पट्टी से परतें चालू-बंद करें।', 'Tap any planet or nakshatra to learn more. Tap the time on top to move the sky. Turn layers on or off in the strip below.') },
    ];
  };
  const MORE: { id: string; label: string; on?: boolean; icon: React.ReactNode; go: () => void }[] = [
    { id: 'tonight', label: say('आज रात', 'Tonight'), icon: <Moon />, go: () => setSheet('tonight') },
    { id: 'soon', label: say('आने वाला', 'Coming up'), icon: <TrendingUp />, go: () => setSheet('soon') },
    { id: 'my', label: say('मेरा आसमान', 'My sky'), icon: <UserRound />, go: () => { if (birth) setSheet('my'); else { setSheet(null); onAddBirth(); } } },
    { id: 'panch', label: say('पंचांग', 'Panchang'), icon: <CalendarClock />, go: () => setSheet('panch') },
    { id: 'people', label: say('लोग और दिन', 'People, days'), icon: <Users />, go: () => setSheet('people') },
    { id: 'two', label: say('जन्म और आज', 'Birth, now'), icon: <Columns2 />, go: () => { if (birth) setSheet('two'); else { setSheet(null); onAddBirth(); } } },
    { id: 'eclipse', label: say('ग्रहण', 'Eclipse'), icon: <Eclipse />, go: () => setSheet('eclipse') },
    ...(mouse ? [] : [{ id: 'cam', label: say('कैमरा', 'Camera'), on: cam, icon: <Camera />, go: () => { if (cam) { camOff(); setSheet(null); } else void camOn(); } }]),
    ...(mode === 'dial' ? [] : [{ id: 'photo', label: say('फ़ोटो', 'Photo'), icon: <ImageIcon />, go: snap3 }]),
    { id: 'games', label: say('खेल', 'Games'), icon: <Gamepad2 />, go: () => setSheet('games') },
    { id: 'diary', label: say('डायरी', 'Diary'), icon: <BookOpen />, go: () => setSheet('diary') },
    { id: 'calm', label: say('ध्यान', 'Calm'), icon: <MoonStar />, go: () => startAct(() => ({ kind: 'calm' })) },
    { id: 'tour', label: say('टूर', 'Tour'), icon: <Wand2 />, go: () => startAct(() => ({ kind: 'tour', stops: tourStops() })) },
  ];
  /** छोटा पॉपअप: आसमान पीछे दिखता रहता है और चुनते ही बदलता है */
  const flip = (id: string, on: boolean, icon: React.ReactNode, label: string, go: () => void, sub = '') => <button key={id} type="button" data-pref={id} role="switch" aria-checked={on} onClick={() => { triggerHaptic('light'); go(); }} className={cn('flex min-h-[48px] w-full items-center gap-2.5 px-1 py-1 text-left text-base font-medium leading-tight [&>svg]:h-5 [&>svg]:w-5 [&>svg]:shrink-0', RING)}>{icon}<span className="flex-1">{label}{sub && <span className="block text-[0.8125rem] text-[#AEB9DE]">{sub}</span>}</span><span aria-hidden="true" className={cn('flex h-6 w-10 shrink-0 items-center rounded-full p-0.5', on ? 'justify-end bg-[#FFC93C]' : 'justify-start bg-white/25')}><span className="h-5 w-5 rounded-full bg-white" /></span></button>;
  const menuPop = sheet === 'menu' && (
    <div data-menu-pop role="group" aria-label={say('और', 'More')} className={cn('pointer-events-auto max-h-[min(66dvh,560px)] w-[292px] divide-y divide-white/[0.12] overflow-y-auto overscroll-contain rounded-[22px] px-3', GLASS)}>
      <div className="sticky top-0 z-10 -mx-3 grid grid-cols-2 bg-[#0A1024] px-3 py-1" role="group" aria-label={say('विकल्प', 'Options')}>
        {([['more', say('और देखें', 'Explore')], ['set', say('सेटिंग', 'Settings')]] as const).map(([id, t]) => <button key={id} type="button" data-tab={id} aria-pressed={tab === id} onClick={() => setTab(id)} className={cn('min-h-[42px] rounded-xl text-base', RING, tab === id ? 'font-bold text-[#FFC93C]' : 'font-medium text-white')}>{t}</button>)}
      </div>
      {tab === 'more' && (
        <div data-more className="grid grid-cols-3 gap-y-3 py-3">
          {MORE.map((t) => (
            <button key={t.id} type="button" data-go={t.id} aria-pressed={t.on} onClick={() => { triggerHaptic('light'); t.go(); }} className={cn('flex flex-col items-center gap-1 rounded-xl text-center text-[0.875rem] font-medium leading-tight', RING)}>
              <span className={cn('flex h-11 w-11 items-center justify-center rounded-full [&_svg]:h-5 [&_svg]:w-5', t.on ? 'bg-white text-[#0A1024]' : 'bg-white/[0.12] text-white')}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {tab === 'set' && (
        <div data-settings className="divide-y divide-white/[0.12]">
          <div className="py-2"><p className="px-1 text-base font-medium">{say('आप कहाँ से देख रहे हैं?', 'Where are you watching from?')}</p><div className="mt-1 grid grid-cols-3 gap-1" role="group">{([[0, say('शहर', 'City')], [1, say('कस्बा', 'Town')], [2, say('गाँव', 'Village')]] as [0 | 1 | 2, string][]).map(([v, t]) => <button key={v} type="button" data-dark={v} aria-pressed={prefs.dark === v} onClick={() => { triggerHaptic('light'); setPref('dark', v); }} className={cn('min-h-[44px] rounded-xl text-base', RING, prefs.dark === v ? 'bg-white/[0.14] font-bold text-[#FFC93C]' : 'font-medium')}>{t}</button>)}</div></div>
          {flip('twinkle', prefs.twinkle, <Sparkles aria-hidden="true" />, say('तारे टिमटिमाएँ', 'Twinkling stars'), () => setPref('twinkle', !prefs.twinkle))}
          {flip('big', prefs.big, <Type aria-hidden="true" />, say('बड़े और साफ़ अक्षर', 'Large, clear text'), () => setPref('big', !prefs.big))}
          {flip('hand', prefs.hand, <Hand aria-hidden="true" />, say('एक हाथ से चलाएँ', 'One-hand use'), () => setPref('hand', !prefs.hand))}
          {flip('autoRed', prefs.autoRed, <Eye aria-hidden="true" />, say('रात में लाल स्क्रीन अपने आप', 'Red screen at night by itself'), () => setPref('autoRed', !prefs.autoRed))}
          {flip('saver', saver, <BatteryLow aria-hidden="true" />, say('बैटरी बचाएँ', 'Battery saver'), () => { if (low) setLow(false); setPref('saver', !saver); }, low && !prefs.saver ? say('बैटरी कम है, इसलिए अपने आप चालू', 'On by itself, battery is low') : '')}
          {!mouse && <div className="py-1"><button type="button" data-compass onClick={() => { setSheet(null); setWeak('asked'); }} className={cn('min-h-[44px] w-full px-1 text-left text-base font-medium', RING)}>{say('कंपास ठीक करें', 'Fix the compass')}</button>{Math.abs(prefs.yaw) > 0.5 && <button type="button" data-yaw-reset onClick={() => { yaw.current = 0; setPref('yaw', 0); redraw(); }} className={cn('min-h-[44px] w-full px-1 text-left text-base font-medium', RING)}>{num(say(`आपका दिशा सुधार (${Math.round(prefs.yaw)}°) हटाएँ`, `Remove your ${Math.round(prefs.yaw)}° direction fix`))}</button>}</div>}
        </div>
      )}
      {tab === 'set' && mode === 'sky' && <button type="button" data-auto role="switch" aria-checked={layers.auto} onClick={() => toggle('auto')} className={cn('flex min-h-[48px] w-full items-center gap-2.5 px-1 text-left text-base font-medium', RING)}><Info className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="flex-1">{say('जानकारी अपने आप', 'Details by default')}</span><span aria-hidden="true" className={cn('flex h-6 w-10 items-center rounded-full p-0.5', layers.auto ? 'justify-end bg-[#FFC93C]' : 'justify-start bg-white/25')}><span className="h-5 w-5 rounded-full bg-white" /></span></button>}
      {tab === 'set' && !installed && !!document.documentElement.requestFullscreen && <button type="button" data-full-row role="switch" aria-checked={real} onClick={real ? closeFull : goReal} className={cn('flex min-h-[50px] w-full items-center gap-2.5 px-1 text-left text-base font-medium', RING)}>{real ? <Minimize2 className="h-5 w-5 shrink-0" aria-hidden="true" /> : <Maximize2 className="h-5 w-5 shrink-0" aria-hidden="true" />}<span className="flex-1">{say('ब्राउज़र की पट्टी भी छिपाएँ', 'Hide the browser bar too')}</span><span aria-hidden="true" className={cn('flex h-6 w-10 items-center rounded-full p-0.5', real ? 'justify-end bg-[#FFC93C]' : 'justify-start bg-white/25')}><span className="h-5 w-5 rounded-full bg-white" /></span></button>}
    </div>
  );
  /** पट्टी दिखे तो आइकन उसके ऊपर; चौड़ी स्क्रीन पर वह कोने में है */
  const under = head && !picked && mode === 'sky' && !bare && !wide ? peek : 0;
  hud.current.pill = under;
  const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
  const shift = (days: number) => { setPlaying(false); setFixed(inTime(ms + days * 86400000)); };
  const red = layers.red || (prefs.autoRed && fixed === null && scene.sunAlt < -6);
  const noonToday = date0 * 86400000 + 12 * 3600000 - cityAtUtc(city, ms).tzOffset * 3600000;
  const status = (k: PlanetKey) => {
    const { alt } = scene.alts[k];
    if (k === 'rahu' || k === 'ketu') return say('छाया ग्रह', 'Shadow point');
    if (alt > 0) return k === 'sun' || k === 'moon' || scene.sunAlt < -6 ? say('अभी ऊपर है', 'Up now') : say('ऊपर है, पर उजाला है', 'Up, but it is light');
    return say('अभी ज़मीन के नीचे', 'Below the ground now');
  };
  const spot = lookAngles(lens.current.view);
  const frontText = !front ? say('खुला आसमान', 'open sky') : front.kind === 'planet' ? `${pName(front.key)}, ${rName(scene.alts[front.key].rashi)}${say(' राशि', '')}` : front.kind === 'nak' ? `${nName(front.i)}${say(' नक्षत्र', ' nakshatra')}` : front.kind === 'rashi' ? `${rName(front.i)}${say(' राशि', '')}` : nameOf(front);
  const clockChip = (
    <div data-top className={cn('pointer-events-auto min-w-0 rounded-2xl bg-[#0A1024]/40 px-2.5 py-0.5', INK)}>
          <button type="button" data-clock aria-expanded={strip} onClick={() => { triggerHaptic('light'); setPicked(null); setStrip((v) => !v); }} className={cn('flex min-h-[36px] max-w-full items-center gap-1.5 whitespace-nowrap rounded-md text-left text-base font-bold leading-tight', RING)}>{born ? guest ? say(`${guest.name} के जन्म का आकाश`, `${guest.name}’s birth sky`) : say('मेरे जन्म का आकाश', 'My birth sky') : 'My Universe'} <span className="font-medium text-[#FFC93C]">({clock12(ms)})</span></button>
        </div>
  );

  return (
    <div
      ref={root}
      data-universe={mode}
      data-sensor={sensor}
      data-big={prefs.big || undefined}
      data-hand={prefs.hand || undefined}
      data-no-swipe
      className={cn('overflow-hidden bg-[#070A18] text-white', full ? 'fixed inset-0 z-[45]' : 'relative')}
      style={full ? undefined : { height }}
    >
      {cam && <video ref={video} muted playsInline autoPlay aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />}
      {mode !== 'dial' ? (
        <><canvas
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
        /><canvas ref={spark} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" /></>
      ) : (
        <div className="absolute inset-0 overflow-y-auto overscroll-contain pb-40 pt-[calc(5.5rem+env(safe-area-inset-top))]" style={{ '--app-ink': '#0B1130', '--app-ink-soft': '#27336F', '--app-sun': '#FFC93C', '--app-sun-fg': '#141B4D' } as React.CSSProperties}>
          <div className="mx-auto max-w-[1100px] lg:grid lg:min-h-full lg:grid-cols-[3fr_2fr] lg:items-center lg:gap-6 lg:px-6 lg:[&_[data-sky-dial]]:max-w-[min(680px,calc(100dvh-11rem))]">
          <div><SkyDial planets={scene.bodies.map((b) => ({ key: b.key, lon: b.lon, rashi: Math.floor(b.lon / 30) % 12, name: b.name }))} selected={picked?.kind === 'planet' ? picked.key : 'jupiter'} onSelect={(key) => { triggerHaptic('light'); setPicked({ kind: 'planet', key }); }} looks={looks} /></div>
          {head && <section data-dial-card aria-live="polite" className="pb-4 text-white"><h2 className="px-3.5 text-xl font-bold leading-snug text-[#FFC93C]">{head.title} <span className="text-base font-medium text-[#CFD8F5]">{num(head.tail)}</span></h2><p className="px-3.5 pb-2 text-base leading-snug">{num(head.main)}{head.care && <span className="block text-[#FFE6A8]">{num(head.care)}</span>}</p>{details}</section>}
          </div>
        </div>
      )}

      {/* ---- ऊपर: सिर्फ़ नाम और समय ---- */}
      <h1 className="sr-only">My Universe</h1>
      <div data-chrome aria-hidden={bare || act !== null || undefined} className={cn('pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 px-2 pt-[calc(0.3rem+env(safe-area-inset-top))] transition-opacity duration-200 motion-reduce:transition-none', (bare || act !== null) && 'invisible opacity-0')}>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          {(!prefs.hand || mode === 'dial') && clockChip}
          {mode === 'sky' && <button type="button" data-lookline aria-expanded={turns} onClick={() => { triggerHaptic('light'); setTurns((v) => !v); }} className={cn('pointer-events-auto flex min-h-[34px] max-w-[calc(100vw-1rem)] items-center rounded-xl bg-[#0A1024]/60 px-2.5 text-left text-[0.9375rem] leading-tight', INK, RING, !prefs.hand && '-mr-[9rem]', coach === 3 && 'ring-4 ring-[#FFC93C]')}><span className="truncate"><span ref={lookText}>{placeWord(lookAngles(lens.current.view), isEn)}</span>: <b className="text-[#FFC93C]">{frontText}</b></span></button>}
          {mode !== 'sky' && <button type="button" data-to-sky onClick={() => pickMode('sky')} className={cn('pointer-events-auto inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#141C3D] px-2.5 text-[0.9375rem] font-semibold', RING)}><ChevronLeft className="h-4 w-4" aria-hidden="true" />{say('आकाश पर लौटें', 'Back to the sky')}</button>}
          {turns && mode === 'sky' && <div data-turns role="group" aria-label={say('किधर देखें', 'Where to look')} className={cn('pointer-events-auto -mr-[9rem] w-[min(340px,calc(100vw-1rem))] rounded-2xl p-2', GLASS)}>
            <div className="grid grid-cols-4 gap-1.5">{([[0, 30, say('उत्तर', 'North')], [90, 30, say('पूर्व', 'East')], [180, 30, say('दक्षिण', 'South')], [270, 30, say('पश्चिम', 'West')]] as [number, number, string][]).map(([az, alt, t]) => <button key={az} type="button" data-dir={az} onClick={() => toDir(az, alt)} className={cn('min-h-[46px] rounded-xl bg-white/[0.12] text-base font-semibold', RING)}>{t}</button>)}</div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5"><button type="button" data-dir="up" onClick={() => toDir(lookAngles(lens.current.view).az, 86)} className={cn('min-h-[46px] rounded-xl bg-white/[0.12] text-base font-semibold', RING)}>{say('सिर के ऊपर', 'Overhead')}</button><button type="button" data-home onClick={goHome} className={cn('inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-white/[0.12] text-base font-semibold', RING)}><House className="h-[18px] w-[18px]" aria-hidden="true" />{say('शुरू वाला दृश्य', 'Start view')}</button></div>
            <button type="button" data-readout onClick={() => { setTurns(false); setSheet('info'); }} className={cn('mt-1.5 min-h-[44px] w-full rounded-xl text-left text-[0.9375rem]', RING)}><span className="px-1"><span ref={altText} /> <span ref={azText} className="ml-2" /> <span className="text-[#FFC93C]">{say('इसका मतलब?', 'What is this?')}</span></span></button>
          </div>}
          {fixed !== null && <button type="button" data-now onClick={playing ? () => setPlaying(false) : toNow} className={cn('pointer-events-auto flex min-h-[36px] max-w-[calc(100vw-1rem)] items-center gap-1.5 rounded-xl bg-[#FFC93C] px-2.5 py-1 text-left text-[0.9375rem] font-semibold leading-tight text-[#141B4D]', RING, !prefs.hand && '-mr-[9rem]')}>{playing ? <Pause className="h-4 w-4 shrink-0" aria-hidden="true" /> : <X className="h-4 w-4 shrink-0" aria-hidden="true" />}<span data-date>{playing ? say('समय चल रहा है', 'Time is running') : born ? say('जन्म का आकाश', 'Birth sky') : say('यह अभी का आसमान नहीं', 'Not the sky now')}: {day(ms, born || Math.abs(ms - nowMin * 60000) > 300 * 86400000)}, {hour(ms)}{born && birthNak !== null && `, ${nName(birthNak)}`}. <u>{playing ? say('रोकें', 'Stop') : say('अभी पर लौटें', 'Back to now')}</u></span></button>}
          {below && mode === 'sky' && fixed === null && <button type="button" data-below onClick={() => toDir(lookAngles(lens.current.view).az, 30)} className={cn('pointer-events-auto flex min-h-[36px] items-center rounded-xl bg-[#2B5FB8] px-2.5 text-left text-[0.9375rem] font-semibold', RING, '-mr-[9rem]')}>{say('यह ज़मीन के नीचे का आसमान है।', 'This is the sky under the ground.')}&nbsp;<u>{say('ऊपर लौटें', 'Look up')}</u></button>}
        </div>
        <div className="pointer-events-auto flex shrink-0 items-center rounded-full bg-[#0A1024]/50">
          {spots.length > 0 && <button type="button" data-goback onClick={goBack} aria-label={say('पिछली जगह पर वापस', 'Back to the last place')} title={say('वापस', 'Back')} className={cn(ICON, 'text-white')}><Undo2 className="h-[20px] w-[20px]" aria-hidden="true" /></button>}
          <button type="button" data-help onClick={() => { triggerHaptic('light'); setTurns(false); setSheet('help'); }} aria-label={say('इस स्क्रीन की मदद', 'Help with this screen')} title={say('मदद', 'Help')} className={cn(ICON, 'text-[#FFC93C]', coach === 3 && 'ring-4 ring-[#FFC93C]')}><CircleHelp className="h-[22px] w-[22px]" aria-hidden="true" /></button>
          <button type="button" data-full onClick={full ? closeFull : openFull} aria-label={full ? say('फ़ुल स्क्रीन बंद करें', 'Leave full screen') : say('फ़ुल स्क्रीन', 'Full screen')} title={say('फ़ुल स्क्रीन', 'Full screen')} className={cn(ICON, 'text-white')}>{full ? <Minimize2 className="h-[20px] w-[20px]" aria-hidden="true" /> : <Maximize2 className="h-[20px] w-[20px]" aria-hidden="true" />}</button>
        </div>
      </div>

      {/* ---- सिर्फ़ घुमाते समय: दिशा पट्टी, छोटा नक्शा, ज़ूम, किनारे का तीर ---- */}
      {mode === 'sky' && !picked && !act && !bare && !first && (
        <div data-movers className="pointer-events-none absolute inset-0 z-[9]">
          <canvas ref={compass} data-mover width={600} height={68} aria-hidden="true" onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); toDir((lookAngles(lens.current.view).az + ((e.clientX - b.left) / b.width - 0.5) * 120 + 360) % 360, 30); }} className={cn('absolute left-1/2 h-[34px] w-[300px] -translate-x-1/2 cursor-pointer rounded-xl bg-[#0A1024]/50', fixed !== null || below ? 'top-[calc(8.6rem+env(safe-area-inset-top))]' : 'top-[calc(5.7rem+env(safe-area-inset-top))]')} />
          <button type="button" data-mover data-mini onClick={() => { keepSpot(); goMode('dome'); }} aria-label={say('छोटा नक्शा: पूरा गोला खोलें', 'Small map: open the whole sky')} className={cn('absolute right-2 top-[30%] h-[72px] w-[72px] rounded-full', RING)}><canvas ref={mini} width={144} height={144} className="h-full w-full" aria-hidden="true" /></button>
          {!prefs.hand && <input ref={zoomBar} data-mover type="range" min={18} max={120} defaultValue={72} aria-label={say('पास या दूर', 'Zoom')} onChange={(e) => { zoom.current.sky = 138 - Number(e.target.value); redraw(); }} className="absolute right-3 top-[calc(30%+84px)] h-[120px] w-11 accent-[#FFC93C] [direction:rtl] [writing-mode:vertical-lr]" />}
          <button ref={edge} type="button" data-mover data-edge onClick={() => { if (edgeKey.current) lookTo({ kind: 'planet', key: edgeKey.current }); }} className={cn('absolute top-[24%] min-h-[40px] whitespace-nowrap rounded-full bg-[#0A1024]/85 px-3 text-[0.9375rem] font-bold text-[#FFC93C]', RING)} />
        </div>
      )}

      {/* ---- बीच में: तीर, अनुमति ---- */}
      {seek && mode === 'sky' && (
        <>
          <div ref={arrow} className="pointer-events-none absolute left-1/2 top-[44%] z-10 -ml-20 -mt-20 flex h-40 w-40 items-start justify-center" aria-hidden="true"><ArrowUp className="h-20 w-20 text-[#FFC93C] drop-shadow-[0_0_4px_#000]" strokeWidth={3} /></div>
          <p role="status" className="absolute inset-x-4 top-[24%] z-10 mx-auto max-w-[420px] rounded-xl bg-[#0E1530]/90 px-4 py-2 text-center text-lg font-semibold leading-snug">{say('तीर की ओर फ़ोन घुमाएँ', 'Turn the phone along the arrow')}: <b className="text-[#FFC93C]">{nameOf(seek)}</b>{seek.kind === 'planet' && seek.key === 'sun' && <span className="block text-[#FFB4A6]">{say('सूरज को सीधे कभी न देखें।', 'Never look straight at the Sun.')}</span>}</p>
        </>
      )}
      {sensor === 'ask' && mode === 'sky' && !picked && sheet === null && !bare && !act && !first && !coach && !card && !heap && !turns && (
        <div className="absolute inset-x-6 top-[38%] z-10 mx-auto max-w-[360px] text-center">
          <button type="button" onClick={() => void startSensor()} className={cn('inline-flex min-h-[56px] items-center gap-2 rounded-xl bg-[#FFC93C] px-5 text-lg font-bold text-[#141B4D]', RING)}><Smartphone className="h-6 w-6" aria-hidden="true" />{say('फ़ोन घुमाकर आसमान देखें', 'Move the phone to see the sky')}</button>
        </div>
      )}

      {/* ---- नीचे: एक ही लाइन में विकल्प, तीन रूप, फ़ोन, खोज, फ़ुल स्क्रीन ---- */}
      {!(picked && mode !== 'dial') && (
        <div data-chrome aria-hidden={bare || act !== null || undefined} className={cn('pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 px-2', prefs.hand ? 'items-end' : 'items-center', ' pb-[calc(0.5rem+env(safe-area-inset-bottom))] transition-opacity duration-200 motion-reduce:transition-none', (bare || act !== null || card !== null || heap !== null || first) && 'invisible opacity-0')} style={wide && head && !picked && mode !== 'dial' ? { right: 408 } : under ? { bottom: under } : goldLook && !full ? { paddingBottom: 34 } : undefined}>
          {menuPop}
          {prefs.hand && mode !== 'dial' && sheet !== 'menu' && <>
            <div data-thumb className="pointer-events-auto flex flex-col rounded-full bg-[#0A1024]/60">{([[0.8, '+', say('पास', 'Zoom in')], [1.25, '−', say('दूर', 'Zoom out')]] as [number, string, string][]).map(([k, t, l]) => <button key={t} type="button" aria-label={l} onClick={() => { triggerHaptic('light'); zoomBy(k); }} className={cn('h-12 w-12 rounded-full text-2xl font-bold', RING)}>{t}</button>)}</div>
            {clockChip}
          </>}
          {(strip || playing) && sheet !== 'menu' && <div data-speeds role="group" aria-label={say('एक सेकंड में कितना समय', 'Time per second')} className="pointer-events-auto flex max-w-full items-center rounded-full bg-[#0A1024]/70 px-1">
            <button type="button" data-back aria-pressed={back} onClick={() => { triggerHaptic('light'); setBack(!back); }} className={cn('min-h-[40px] rounded-full px-2.5 text-[0.875rem]', RING, back ? 'font-bold text-[#FFC93C]' : 'font-medium')}>{say('◀ पीछे', '◀ Back')}</button>
            {SPEEDS.map((q, i) => <button key={q.id} type="button" data-speed={q.id} aria-pressed={speed === i} onClick={() => { triggerHaptic('light'); setSpeed(i); setNote(num(say(`हर सेकंड में ${q.hi}`, `${q.en} every second`))); if (!playing) setPlaying(true); }} className={cn('min-h-[40px] whitespace-nowrap rounded-full px-2 text-[0.875rem]', RING, speed === i ? 'font-bold text-[#FFC93C]' : 'font-medium')}>{num(isEn ? q.en : q.hi)}</button>)}
          </div>}
          {strip && sheet !== 'menu' && <TimeStrip ms={ms} offset={cityAtUtc(city, ms).tzOffset * 3600000} label={`${day(ms)}, ${hour(ms)}`} hour={hour} playing={playing} moved={fixed !== null} onTime={(t) => { setPlaying(false); setFixed(inTime(t)); }} onPlay={() => setPlaying((v) => !v)} onNow={toNow} onMore={() => setSheet('time')} />}
          {born && mode === 'dome' && sheet !== 'menu' && <button type="button" onClick={share} className={cn('pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 text-base font-semibold text-[#0A1024]', RING)}><Share2 className="h-5 w-5" aria-hidden="true" />{say('शेयर', 'Share')}</button>}
          {tip && sheet !== 'menu' && <div data-tip role="status" className="pointer-events-auto flex max-w-[460px] items-center gap-2 rounded-2xl bg-white px-3.5 py-2 text-[0.9375rem] font-medium leading-snug text-[#0A1024] shadow-[0_8px_24px_rgba(0,0,0,.5)]"><span className="min-w-0 flex-1">{tip.text}</span>{tip.act && <button type="button" data-tip-act onClick={() => { const go = tip.act!.go; setTip(null); go(); }} className={cn('min-h-[40px] shrink-0 rounded-full bg-[#141B4D] px-3.5 font-bold text-white', RING)}>{tip.act.label}</button>}</div>}
          {mode !== 'dial' && sheet !== 'menu' && <div className={cn('flex w-full justify-center rounded-full', prefs.hand && 'justify-end', (coach === 1 || coach === 2) && 'ring-4 ring-[#FFC93C]')}><LayerStrip order={stripOrder(look)} layers={layers} count={crowd(layers).length} solo={solo?.id ?? null} hidden={look.hidden} canUndo={past.length > 0} onTap={tapLayer} onSolo={soloLayer} onList={() => setSheet('layers')} onClear={() => { if (nowView !== 'simple') pickView(VIEWS[0]); }} onUndo={undo} onHide={(v) => { triggerHaptic('light'); putLook({ hidden: v }); }} /></div>}
          <div data-bar
            onPointerDown={(e) => { barSkip.current = false; barDrag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; }}
            onPointerMove={(e) => { const q = barDrag.current; if (!q || q.id !== e.pointerId) return; const dx = e.clientX - q.x; if (Math.abs(dx) > 46 && Math.abs(dx) > 2 * Math.abs(e.clientY - q.y)) { barDrag.current = null; barSkip.current = true; stepView(dx < 0 ? 1 : -1); } }}
            onPointerUp={() => { barDrag.current = null; }} onPointerCancel={() => { barDrag.current = null; }}
            onClickCapture={(e) => { if (barSkip.current) { barSkip.current = false; e.stopPropagation(); e.preventDefault(); } }}
            className={cn('pointer-events-auto grid w-full max-w-[460px] touch-none grid-cols-5 rounded-2xl', mode === 'dial' ? 'bg-[#141C3D]/95' : 'bg-[#0A1024]/80')}>
            {([
              { id: 'views', label: say('नज़ारे', 'Views'), icon: <LayoutGrid />, on: sheet === 'views', go: () => setSheet('views') },
              { id: 'time', label: say('समय', 'Time'), icon: <Clock />, on: strip, go: () => { setPicked(null); setStrip((v) => !v); } },
              { id: 'search', label: say('खोज', 'Find'), icon: <Search />, on: false, go: () => setSheet('search') },
              mouse ? { id: 'home', label: say('शुरू', 'Start'), icon: <House />, on: false, go: goHome } : { id: 'phone', label: say('फ़ोन', 'Phone'), icon: <Smartphone />, on: sensor === 'on' && mode === 'sky', go: phoneTap },
              { id: 'menu', label: say('और', 'More'), icon: <Menu />, on: sheet === 'menu', go: () => { setNote(''); setSheet((v) => (v === 'menu' ? null : 'menu')); } },
            ] as { id: string; label: string; icon: React.ReactNode; on: boolean; go: () => void }[]).map((q) => <button key={q.id} type="button" {...{ [`data-${q.id}`]: true }} aria-pressed={q.on} onClick={() => { triggerHaptic('light'); setTurns(false); q.go(); }} className={cn('flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[0.8125rem] leading-none [&_svg]:h-[21px] [&_svg]:w-[21px]', RING, q.on ? 'font-bold text-[#FFC93C]' : 'font-medium text-white')}>{q.icon}{q.label}</button>)}
          </div>
        </div>
      )}
      {head && mode !== 'dial' && !(bare && !picked) && (
        <DetailSheet pick={topic} head={head} lit={facts ? facts.lit : null} waxing={waxing} open={picked !== null} lift={goldLook && !full ? 26 : 0} onOpen={() => { triggerHaptic('light'); setSheet(null); setPicked(topic); }} onClose={shut} onPeek={setPeek}>{details}</DetailSheet>
      )}
      <Suspense fallback={null}>
        {act?.kind === 'tour' && <Tour stops={act.stops} onEnd={endAct} onSay={(t) => { if (talk) speak(t, isEn); }} />}
        {act?.kind === 'quiz' && <Quiz key={act.level} level={act.level} bank={act.bank} up={act.up} nameOf={nameOf} onAsk={(p, shown) => { setAsk({ p, shown }); aim(p, 0.12); }} onEnd={endAct} />}
        {act?.kind === 'find' && <FindGame bank={act.bank} nameOf={nameOf} phone={sensor === 'on'} off={(p) => Math.acos(Math.max(-1, Math.min(1, dot(whereIs(p), lens.current.view.look)))) / D} hint={(p) => { const a = angles(whereIs(p)); return num(`${dirWord(a.az, isEn)}, ${height3(a.alt)}`); }} onHit={() => triggerHaptic('success')} onEnd={endAct} />}
        {act?.kind === 'calm' && <Calm onEnd={endAct} />}
      </Suspense>
      {(note || (sensor === 'none' && !mouse && mode === 'sky' && !picked && !bare && !act)) && <p role="status" className={cn('pointer-events-none absolute inset-x-4 z-10 mx-auto max-w-[420px]', fixed !== null || below ? 'top-[calc(8.4rem+env(safe-area-inset-top))]' : 'top-[calc(5.6rem+env(safe-area-inset-top))]', 'rounded-xl bg-[#0E1530]/85 px-3 py-1.5 text-center text-base leading-snug')}>{note || say('फ़ोन की दिशा नहीं मिली। उँगली से घुमाएँ।', 'No direction from the phone. Drag with your finger.')}</p>}
      {red && <div data-red className="pointer-events-none absolute inset-0 z-40 bg-[#FF2A12] mix-blend-multiply" aria-hidden="true" />}

      {weak && (
        <div data-weak role="status" className="absolute inset-x-6 top-[26%] z-30 mx-auto max-w-[340px] rounded-2xl bg-[#0E1530]/95 p-4 text-center">
          <svg viewBox="0 0 160 80" className="mx-auto w-40" aria-hidden="true"><path id="eight" d="M80 40C60 10 20 10 20 40S60 70 80 40 140 10 140 40 100 70 80 40Z" fill="none" stroke="#FFC93C" strokeOpacity=".5" strokeWidth="3" strokeDasharray="4 6" /><g><rect x="-8" y="-14" width="16" height="28" rx="3" fill="#fff" />{!still() && <animateMotion dur="3s" repeatCount="indefinite"><mpath href="#eight" /></animateMotion>}</g></svg>
          <p className="mt-1 text-lg font-bold leading-snug">{weak === 'found' ? say('कंपास कमज़ोर लग रहा है', 'The compass seems weak') : say('कंपास ठीक करें', 'Fix the compass')}</p>
          <p className="text-base leading-snug">{say('फ़ोन को हवा में 8 के आकार में 3-4 बार घुमाएँ। चुंबक या लोहे से दूर रहें।', 'Move the phone in a figure 8 three or four times, away from magnets and metal.')}</p>
          <button type="button" onClick={() => setWeak(false)} className={cn('mt-2 min-h-[46px] rounded-full bg-[#FFC93C] px-6 text-base font-bold text-[#141B4D]', RING)}>{say('ठीक है', 'Done')}</button>
        </div>
      )}

      {/* ---- समझाने वाली चीज़ें ---- */}
      {asking && <p data-asking role="status" className="pointer-events-none absolute inset-x-4 top-[calc(5.7rem+env(safe-area-inset-top))] z-20 mx-auto max-w-[420px] rounded-xl bg-[#FFC93C] px-3 py-2 text-center text-lg font-bold leading-snug text-[#141B4D]">{say('जिस चीज़ या रेखा का मतलब जानना हो, उसे छुएँ', 'Tap any thing or line to learn what it is')}</p>}
      <Suspense fallback={null}>
        {card && <WhatCard card={card} layers={layers} onOff={(id) => { setCard(null); tapLayer(id); }} onMore={(p) => { setCard(null); setPicked(p); }} onClose={() => setCard(null)} />}
        {first && <FirstChoice onPick={(id) => { try { localStorage.setItem(WELCOME, '1'); } catch { /* ignore */ } setFirst(false); pickView(VIEWS.find((v) => v.id === id)!); setTip(null); setCoach(1); }} onSkip={() => { try { localStorage.setItem(WELCOME, '1'); } catch { /* ignore */ } setFirst(false); setCoach(1); }} />}
        {coach > 0 && <Coach step={coach as 1 | 2 | 3} onNext={() => { triggerHaptic('light'); if (coach === 3) { setCoach(0); if (layers.me && !birth) onAddBirth(); } else setCoach((coach + 1) as 2 | 3); }} onEnd={() => setCoach(0)} />}
      </Suspense>
      {heap && (
        <section data-heap role="dialog" aria-label={say('यहाँ कई ग्रह हैं', 'Several planets here')} className={cn('absolute inset-x-3 bottom-3 z-30 mx-auto max-w-[480px] rounded-[20px] p-3.5', GLASS)}>
          <h2 className="text-lg font-bold">{num(say(`यहाँ ${heap.length} ग्रह हैं। किसे देखें?`, `${heap.length} planets here. Which one?`))}</h2>
          <div className="mt-2 flex flex-wrap gap-2">{heap.map((q) => <button key={seenId(q)} type="button" data-heap-pick onClick={() => { setHeap(null); triggerHaptic('light'); if (mode === 'sky' && sensor !== 'on') aim(q); setPicked(q); }} className={cn('min-h-[46px] rounded-full bg-white/[0.14] px-4 text-base font-bold', RING)}>{nameOf(q)}</button>)}<button type="button" onClick={() => setHeap(null)} className={cn('min-h-[46px] rounded-full px-3 text-base', RING)}>{say('बंद करें', 'Close')}</button></div>
        </section>
      )}

      {/* ---- पन्ने जो नीचे से खुलते हैं ---- */}
      <BottomSheet open={sheet === 'layers'} onClose={() => setSheet(null)} title={num(say(`परतें: ${crowd(layers).length} चालू`, `Layers: ${crowd(layers).length} on`))}><Suspense fallback={null}><LayersSheet look={look} layers={layers} onToggle={(id) => { if (id === 'red' || id === 'mark' || id === 'auto') toggle(id); else tapLayer(id); }} onSolo={(id) => { setSheet(null); soloLayer(id); }} onPower={(id, v) => { triggerHaptic('light'); remember(); putLook({ power: { ...look.power, [id]: v } }); }} onFav={(id) => { triggerHaptic('light'); putLook({ favs: look.favs.includes(id) ? look.favs.filter((q) => q !== id) : [...look.favs, id] }); }} onMove={(id, by) => {
        triggerHaptic('light');
        // पसंदीदा और बाकी अलग-अलग समूह हैं; अपने समूह के पड़ोसी से जगह बदलें
        const mates = (q: StripId) => look.favs.includes(q) === look.favs.includes(id);
        let next = look.order;
        for (let i = 0; i < next.length; i++) { const at = next.indexOf(id) + by; const other = next[at]; next = moveId(next, id, by); if (!other || mates(other)) break; }
        putLook({ order: next });
      }} /></Suspense></BottomSheet>
      <BottomSheet open={sheet === 'views'} onClose={() => setSheet(null)} title={say('नज़ारे', 'Views')}><Suspense fallback={null}><ViewsSheet now={nowView} good={goodNow(scene.sunAlt)} own={look.views} mode={mode} modes={MODES} onMode={(id) => { setSheet(null); keepSpot(); pickMode(id as Mode); }} onView={pickView} onSave={(name) => { putLook({ views: [{ id: `v${Date.now()}`, name, on: stripOrder(look).filter((id) => layers[id]), power: look.power, kids: look.kids }, ...look.views].slice(0, 12) }); triggerHaptic('success'); }} onDrop={(id) => putLook({ views: look.views.filter((v) => v.id !== id) })} /></Suspense></BottomSheet>
      <BottomSheet open={sheet === 'help'} onClose={() => { setSheet(null); hush(); }} title={say('इस स्क्रीन पर क्या है', 'What is on this screen')}>{sheet === 'help' && <Suspense fallback={null}><HelpSheet here={mode === 'dial' ? say('360° चक्र: हर ग्रह किस राशि में है और किसे देख रहा है।', '360° chart: each planet’s sign and where it looks.') : mode === 'dome' ? say('पूरा गोला: सिर के ऊपर का सारा आसमान, बीच में ठीक ऊपर, किनारे पर क्षितिज।', 'Whole sky: the centre is overhead, the rim is the horizon.') : `${placeNow()}: ${frontText}`} layers={layers} items={mode === 'dial' ? [] : onScreen()} canSpeak={canSpeak} mouse={mouse} onWhat={() => { setSheet(null); if (mode === 'dial') setMode('sky'); setBare(false); setAsking(true); }} onSpeak={speakAll} onGo={lookTo} onIntro={() => { setSheet(null); setMode('sky'); putLook({ hidden: false }); setCoach(1); }} /></Suspense>}</BottomSheet>
      <BottomSheet open={sheet === 'soon'} onClose={() => setSheet(null)} title={say('आसमान में आने वाला', 'Coming up in the sky')}><Suspense fallback={null}><Upcoming ms={Math.floor(nowMin / 60) * 3600000} city={home} words={words} natalSun={natal?.lons.sun ?? null} onShow={showAt} /></Suspense></BottomSheet>
      {birth && natal && <BottomSheet open={sheet === 'my'} onClose={() => setSheet(null)} title={guest ? guest.name : say('मेरा आसमान', 'My sky')}><Suspense fallback={null}><MySky me={birth} natal={natal} lons={lons} rising={rising} ms={ms} words={words} onShow={showAt} onBirth={() => toBirth(birth)} onWall={wallpaper} /></Suspense></BottomSheet>}
      <BottomSheet open={sheet === 'panch'} onClose={() => setSheet(null)} title={say('पंचांग, आसमान में', 'Panchang in the sky')}>{panch && <Suspense fallback={null}><PanchSheet ms={ms} panch={panch} hora={hora} lons={lons} at={(m: number) => momentMs(panch, m)} words={words} onShow={(q: Show) => { toggle('panch', true); showAt(q); }} /></Suspense>}</BottomSheet>
      <BottomSheet open={sheet === 'people'} onClose={() => setSheet(null)} title={say('लोग और दिन', 'People and days')}><Suspense fallback={null}><PeopleDays people={people} profileId={profileId} city={home} words={words} onPerson={(p: Person) => toBirth(p)} onShow={showAt} /></Suspense></BottomSheet>
      <BottomSheet open={sheet === 'games'} onClose={() => setSheet(null)} title={say('खेल और लक्ष्य', 'Games and goals')}>{sheet === 'games' && <Suspense fallback={null}><GamesFor noon={noonToday} city={home} naks={(() => { const s = makeScene(noonToday + 9 * 3600000, home, null, isEn, num); return NAK_STARS.map((_, i) => i).filter((i) => whereIs({ kind: 'nak', i }, s)[2] > 0.45); })()} day={String(date0)} seen={seen} onGo={(p) => { toNow(); setJump(p); }} onQuiz={startQuiz} onFind={startFind} onList={() => setSheet('seen')} /></Suspense>}</BottomSheet>
      <BottomSheet open={sheet === 'diary'} onClose={() => setSheet(null)} title={say('आसमान डायरी', 'Sky diary')}><Suspense fallback={null}><Diary ms={ms} place={(isEn ? city.nameEn ?? city.nameHi : city.nameHi).split(' (')[0]} words={words} onShow={showAt} snap={() => new Promise<Blob | null>((yes) => skyShot().toBlob(yes, 'image/jpeg', 0.85))} /></Suspense></BottomSheet>
      <BottomSheet open={sheet === 'time'} onClose={() => setSheet(null)} title={`${day(ms)}, ${hour(ms)}`}>
        <div className="flex flex-col gap-3">
          <Suspense fallback={null}><TimeTools ms={ms} city={city} words={words} onTime={(t: number) => { setPlaying(false); setFixed(inTime(t)); }} onShow={showAt} /></Suspense>
          <input type="range" min={0} max={1439} value={minute} aria-label={say('दिन का समय', 'Time of day')} onChange={(e) => { setPlaying(false); setFixed(ms + (Number(e.target.value) - minute) * 60000); }} className="h-11 w-full accent-[var(--app-solid)]" />
          <div className="grid grid-cols-4 gap-2">
            {([[-30, say('−30 दिन', '−30 days')], [-1, say('−1 दिन', '−1 day')], [1, say('+1 दिन', '+1 day')], [30, say('+30 दिन', '+30 days')]] as [number, string][]).map(([n, t]) => <button key={n} type="button" onClick={() => shift(n)} className="min-h-[48px] rounded-xl border border-line bg-sheet text-base font-bold text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{num(t)}</button>)}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-play onClick={() => { setPlaying((v) => !v); setSheet(null); }} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-line bg-sheet text-lg font-bold text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}{playing ? say('रोकें', 'Stop') : say('समय चलाएँ', 'Run time')}</button>
            <button type="button" onClick={() => { toNow(); setSheet(null); }} className="min-h-[52px] rounded-xl border border-line bg-sheet text-lg font-bold text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{say('अभी', 'Now')}</button>
          </div>
          <button type="button" data-birth onClick={() => toBirth()} className="min-h-[54px] rounded-xl bg-sun px-4 text-lg font-bold text-sun-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{birth ? say('मेरे जन्म का आकाश', 'The sky at my birth') : say('जन्म तारीख डालें, अपना आकाश देखें', 'Add your birth date to see your sky')}</button>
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
        <Suspense fallback={null}><FindBox onGo={(p: Pick) => { if (mode === 'dial' && p.kind !== 'planet') setMode('sky'); lookTo(p); }}>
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
        </FindBox></Suspense>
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
