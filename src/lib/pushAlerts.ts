/**
 * ऐप बंद हो तब की सूचनाएँ। अगले 45 दिन के समय फ़ोन पर ही, ऐप के अपने पंचांग से, गिने जाते हैं।
 * सर्वर (worker/push.ts) को सिर्फ़ समय और छपे हुए शब्द जाते हैं; नाम या जन्म विवरण नहीं।
 */
import type { CityLocation } from '../data/indianCities';
import { cityAtLocal } from './cityTime';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from './jyotishCore';
import { dirWord } from './pointSky';
import { clockWord } from './simpleDay';
import { planetCalls } from './skyEvents';
import { getUpcomingVedicFestivals } from './vedicFestivals';
import type { PlanetKey } from './vedicKundali';
import { calculateVedicPanchang } from './vedicPanchang';

export interface AlertPrefs { rahu: boolean; abhijit: boolean; festival: boolean; /** My Universe के कार्ड से चुने ग्रह */ planets?: PlanetKey[] }
export interface AlertItem { at: number; title: string; body: string; tag: string; url: string; ttl: number }
export const ALERT_DAYS = 45;
/** सर्वर एक फ़ोन की 260 सूचनाएँ रखता है */
const MOST = 250;
const KEY = 'astropi_push_v1';
const MIN = 60000;
interface Saved { on: boolean; prefs: AlertPrefs; sentAt: number; cityId: string }
export const DEFAULT_ALERTS: Saved = { on: false, prefs: { rahu: true, abhijit: false, festival: true }, sentAt: 0, cityId: '' };

export function loadAlerts(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULT_ALERTS, ...v, prefs: { ...DEFAULT_ALERTS.prefs, ...v.prefs } };
  } catch {
    return DEFAULT_ALERTS;
  }
}
const store = (v: Saved) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    // जगह न हो तो अगली बार फिर पूछ लेंगे
  }
};

export function buildAlerts(now: Date, city: CityLocation, prefs: AlertPrefs, days = ALERT_DAYS, isEn = false): AlertItem[] {
  const out: AlertItem[] = [];
  const say = (hi: string, en: string) => (isEn ? en : hi);
  const at = (d: Date, minute: number) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + minute * MIN - cityAtLocal(city, d.getFullYear(), d.getMonth() + 1, d.getDate(), Math.max(0, Math.min(1439, Math.round(minute)))).tzOffset * 60 * MIN;
  const place = (isEn ? city.nameEn ?? city.nameHi : city.nameHi).split(' (')[0];
  for (let i = 0; i < days && (prefs.rahu || prefs.abhijit); i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
    const p = calculateVedicPanchang(d, city);
    const rahu = p.ashubhKaals.find((k) => k.id === 'rahu-kaal');
    const abhijit = p.shubhMuhurats.find((k) => k.id === 'abhijit');
    if (prefs.rahu && rahu)
      out.push({ at: at(d, rahu.startMinutes - 10), title: say('10 मिनट में राहुकाल', 'Rahu Kaal in 10 minutes'), body: say(`${place}: ${clockWord(rahu.startMinutes, false)} से ${clockWord(rahu.endMinutes, false)} तक। नया काम बाद में शुरू करें।`, `${place}: ${clockWord(rahu.startMinutes, true)} to ${clockWord(rahu.endMinutes, true)}. Start new work after it.`), tag: 'rahu', url: '/', ttl: 1200 });
    if (prefs.abhijit && abhijit)
      out.push({ at: at(d, abhijit.startMinutes), title: say('अभिजित शुरू', 'Abhijit begins'), body: say(`${clockWord(abhijit.endMinutes, false)} तक।`, `Until ${clockWord(abhijit.endMinutes, true)}.`), tag: 'abhijit', url: '/', ttl: 1500 });
  }
  if (prefs.festival) {
    const byDay = new Map<string, { date: Date; names: string[] }>();
    for (const e of getUpcomingVedicFestivals(now, city, days)) {
      if (/^मासिक .*ष्टमी/.test(e.titleHi)) continue; // हर महीने की अष्टमी छोटी तिथि है
      const k = e.date.toDateString();
      const row = byDay.get(k) ?? { date: e.date, names: [] };
      if (!row.names.includes(e.titleHi)) row.names.push(e.titleHi);
      byDay.set(k, row);
    }
    for (const { date, names } of byDay.values()) {
      const eve = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1, 12);
      out.push({ at: at(eve, 19 * 60), title: say(`कल ${names[0]} है`, `Tomorrow: ${names[0]}`), body: names.length > 1 ? say(`साथ में ${names.slice(1, 3).join(', ')}`, `Also ${names.slice(1, 3).join(', ')}`) : say('आज ही तैयारी कर लें।', 'Get ready today.'), tag: 'festival', url: '/', ttl: 14400 });
    }
  }
  for (const key of prefs.planets ?? []) {
    const name = isEn ? PLANET_NAMES_EN[key] : PLANET_NAMES_HI[key];
    for (const c of planetCalls(key, now.getTime(), city, days)) {
      const side = dirWord(c.az, isEn);
      out.push(c.kind === 'rise'
        ? { at: c.at, title: say(`10 मिनट में ${name} उगेगा`, `${name} rises in 10 minutes`), body: say(`${side} की ओर देखें।`, `Look ${side}.`), tag: `sky-${key}`, url: '/universe', ttl: 1800 }
        : { at: c.at, title: say(`${name} अभी आसमान में है`, `${name} is up now`), body: say(`${side} की ओर देखें।`, `Look ${side}.`), tag: `sky-${key}`, url: '/universe', ttl: 3600 });
    }
  }
  const all = out.filter((e) => e.at > now.getTime()).sort((a, b) => a.at - b.at);
  const live = all.slice(0, MOST);
  // 45 दिन ऐप न खुले तो सूचनाएँ ख़त्म हो जाएँगी; आख़िरी में यही बता दें
  const last = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12);
  if (live.length) live.push({ at: all.length > MOST ? live.at(-1)!.at + MIN : at(last, 10 * 60), title: say('सूचनाएँ चालू रखें', 'Keep your alerts on'), body: say('आगे के समय के लिए ऐप एक बार खोलें।', 'Open the app once for the coming days.'), tag: 'renew', url: '/', ttl: 43200 });
  return live;
}

export type PushProblem = 'unsupported' | 'install-first' | 'denied' | 'offline';
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** इस फ़ोन पर सूचना चल सकती है? */
export function pushProblem(): PushProblem | null {
  if (isIos() && !installed()) return 'install-first';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  return Notification.permission === 'denied' ? 'denied' : null;
}

async function call(what: string, body?: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(`/api/push/${what}`, body === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw new Error(`push ${what} ${res.status}`);
  return res.json();
}
const keyBytes = (k: string) => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function registration(): Promise<ServiceWorkerRegistration> {
  const wait = new Promise<never>((_, no) => window.setTimeout(() => no(new Error('service worker')), 10000));
  return Promise.race([navigator.serviceWorker.ready, wait]);
}
async function subscription(create: boolean): Promise<PushSubscription | null> {
  const reg = await registration();
  const old = await reg.pushManager.getSubscription();
  if (old || !create) return old;
  const { key } = await call('key');
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(String(key)) });
}

async function send(sub: PushSubscription, city: CityLocation, prefs: AlertPrefs, isEn: boolean): Promise<number> {
  const events = buildAlerts(new Date(), city, prefs, ALERT_DAYS, isEn);
  await call('save', { sub: sub.toJSON(), events });
  store({ on: true, prefs, sentAt: Date.now(), cityId: city.id });
  return events.length;
}

/** बटन दबाने पर: अनुमति, फिर इस फ़ोन की सूची सर्वर पर */
export async function turnOnAlerts(city: CityLocation, prefs: AlertPrefs, isEn: boolean): Promise<PushProblem | null> {
  const problem = pushProblem();
  if (problem) return problem;
  if ((await Notification.requestPermission()) !== 'granted') return 'denied';
  try {
    await send((await subscription(true))!, city, prefs, isEn);
    return null;
  } catch {
    return 'offline';
  }
}
export async function turnOffAlerts(): Promise<void> {
  store({ ...loadAlerts(), on: false });
  try {
    const sub = await subscription(false);
    if (!sub) return;
    const json = sub.toJSON();
    await sub.unsubscribe();
    await call('off', { sub: json });
  } catch {
    // नेट न हो तो भी फ़ोन ने सूचना लेना बंद कर दिया; सर्वर अगली बार खुद हटा देगा
  }
}
export async function testAlert(isEn: boolean): Promise<boolean> {
  try {
    const sub = await subscription(false);
    if (!sub) return false;
    return Boolean((await call('test', { sub: sub.toJSON(), event: { title: isEn ? 'Alerts are working' : 'सूचना चल रही है', body: isEn ? 'You will get them even when the app is closed.' : 'ऐप बंद होने पर भी ऐसे ही आएगी।', tag: 'test', url: '/', ttl: 600 } })).ok);
  } catch {
    return false;
  }
}
/** ऐप खुलने पर, तीन दिन में एक बार या शहर बदलने पर, आगे की सूची ताज़ा */
export async function refreshAlerts(city: CityLocation, isEn: boolean): Promise<void> {
  const s = loadAlerts();
  if (!s.on || pushProblem() || Notification.permission !== 'granted' || (s.cityId === city.id && Date.now() - s.sentAt < 3 * 86400000)) return;
  try {
    const sub = await subscription(true);
    if (sub) await send(sub, city, s.prefs, isEn);
  } catch {
    // अगली बार
  }
}
