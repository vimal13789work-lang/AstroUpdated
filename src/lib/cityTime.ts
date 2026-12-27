/**
 * उस दिन उस शहर की घड़ी UTC से कितनी आगे-पीछे थी।
 *
 * शहर की सूची में एक ही (मानक) अंतर रहता है। पर विदेश में गर्मियों में घड़ी एक घंटा आगे होती है,
 * कई देशों का समय बीच में बदला है, और भारत में दूसरे विश्व युद्ध के समय घड़ी एक घंटा आगे थी।
 * कुंडली, दशा, KP, वर्ग और पंचांग सब यहीं से अंतर लेते हैं।
 */
import { INDIAN_CITIES, type CityLocation } from '../data/indianCities';

const INDIA = 'Asia/Kolkata';
const ZONES: Record<string, string> = {
  kathmandu: 'Asia/Kathmandu', colombo: 'Asia/Colombo', dhaka: 'Asia/Dhaka', dubai: 'Asia/Dubai', abudhabi: 'Asia/Dubai',
  doha: 'Asia/Qatar', singapore: 'Asia/Singapore', kualalumpur: 'Asia/Kuala_Lumpur', bangkok: 'Asia/Bangkok', tokyo: 'Asia/Tokyo',
  sydney: 'Australia/Sydney', melbourne: 'Australia/Melbourne', auckland: 'Pacific/Auckland', london: 'Europe/London',
  frankfurt: 'Europe/Berlin', paris: 'Europe/Paris', amsterdam: 'Europe/Amsterdam', newyork: 'America/New_York',
  newjersey: 'America/New_York', chicago: 'America/Chicago', dallas: 'America/Chicago', sanfrancisco: 'America/Los_Angeles',
  seattle: 'America/Los_Angeles', toronto: 'America/Toronto', vancouver: 'America/Vancouver', portlouis: 'Indian/Mauritius',
  nairobi: 'Africa/Nairobi', suva: 'Pacific/Fiji',
};
const LISTED = new Map(INDIAN_CITIES.map((c) => [c.id, c.tzOffset]));

/** भारत का युद्ध-काल: 1 सितम्बर 1942 से 14 अक्टूबर 1945 तक घड़ी UTC+6:30 (जिस अवधि पर सब स्रोत सहमत हैं) */
const WAR_START = Date.UTC(1942, 8, 1) - 5.5 * 3600000;
const WAR_END = Date.UTC(1945, 9, 15) - 6.5 * 3600000;

const formatters = new Map<string, Intl.DateTimeFormat>();
function zoneOffset(zone: string, utcMs: number): number | null {
  try {
    let f = formatters.get(zone);
    if (!f) {
      f = new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
        timeZone: zone, hourCycle: 'h23', era: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
      });
      formatters.set(zone, f);
    }
    const p: Record<string, string> = {};
    for (const x of f.formatToParts(utcMs)) p[x.type] = x.value;
    if (p.era?.startsWith('B')) return null;
    const local = new Date(0);
    local.setUTCFullYear(+p.year, +p.month - 1, +p.day);
    local.setUTCHours(+p.hour, +p.minute, +p.second, 0);
    const h = (local.getTime() - Math.floor(utcMs / 1000) * 1000) / 3600000;
    return Number.isFinite(h) && Math.abs(h) <= 15 ? h : null;
  } catch {
    return null;
  }
}

const zoneOf = (cityId: string, standard: number): string | null =>
  ZONES[cityId] ?? (standard === 5.5 || LISTED.get(cityId) === 5.5 ? INDIA : null);

/** किसी असली पल (UTC) पर घड़ी का अंतर, घंटों में */
export function tzOffsetAtUtc(cityId: string, standard: number, utcMs: number): number {
  const zone = zoneOf(cityId, standard);
  if (!zone || !Number.isFinite(utcMs)) return standard;
  if (zone === INDIA) return utcMs >= WAR_START && utcMs < WAR_END ? 6.5 : 5.5;
  return zoneOffset(zone, utcMs) ?? LISTED.get(cityId) ?? standard;
}

/** वहाँ की घड़ी में लिखे समय पर अंतर। month 1..12 */
export function tzOffsetAtLocal(cityId: string, standard: number, y: number, month: number, d: number, minutes = 720): number {
  const local = new Date(0);
  local.setUTCFullYear(y, month - 1, d);
  const ms = local.getTime() + minutes * 60000;
  const base = LISTED.get(cityId) ?? standard;
  // घड़ी पीछे होते समय एक घंटा दो बार आता है; तब पहला (गर्मियों वाला) माना जाता है
  const before = tzOffsetAtUtc(cityId, standard, ms - (base + 1) * 3600000);
  if (tzOffsetAtUtc(cityId, standard, ms - before * 3600000) === before) return before;
  return tzOffsetAtUtc(cityId, standard, ms - base * 3600000);
}

const withOffset = (city: CityLocation, tzOffset: number): CityLocation => (tzOffset === city.tzOffset ? city : { ...city, tzOffset });

export const cityAtLocal = (city: CityLocation, y: number, month: number, d: number, minutes = 720): CityLocation =>
  withOffset(city, tzOffsetAtLocal(city.id, city.tzOffset, y, month, d, minutes));

export const cityAtUtc = (city: CityLocation, utcMs: number): CityLocation =>
  withOffset(city, tzOffsetAtUtc(city.id, city.tzOffset, utcMs));

/** जन्म के समय घड़ी मानक से कितनी अलग थी (घंटे); पॉपअप में बताने के लिए */
export function clockShiftAtBirth(cityId: string, dateStr: string, timeStr: string): number {
  const standard = LISTED.get(cityId);
  const [y, m, d] = dateStr.split('-').map(Number);
  const [h, min] = timeStr.split(':').map(Number);
  if (standard === undefined || !y || y < 1900 || !m || !d) return 0;
  return tzOffsetAtLocal(cityId, standard, y, m, d, (h || 0) * 60 + (min || 0)) - standard;
}

/* ---- ऐप की तारीख: हमेशा शहर की घड़ी ----
 * ऐप में हर Date अपने getFullYear/getDate/getHours में शहर की घड़ी रखता है, फ़ोन की नहीं।
 * फ़ोन भारत में हो और शहर भी भारत का, तो दोनों एक ही हैं। फ़ोन विदेश के समय पर हो तब भी
 * दशा, ग्रहण और गोचर की तारीख वही रहे, इसलिए असली पल (UTC) यहाँ से होकर ही दिखते हैं।
 */

/** असली पल → ऐसी Date जिसके अपने अंक `offsetHours` वाली घड़ी के हों */
export function wallDate(utcMs: number, offsetHours: number): Date {
  const w = new Date(utcMs + offsetHours * 3600000);
  return new Date(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate(), w.getUTCHours(), w.getUTCMinutes(), w.getUTCSeconds(), w.getUTCMilliseconds());
}
export const cityWall = (utcMs: number, city: CityLocation): Date => wallDate(utcMs, cityAtUtc(city, utcMs).tzOffset);

/** उल्टा: शहर की घड़ी वाली Date → असली पल (UTC ms) */
export function instantOf(wall: Date, city: CityLocation): number {
  const minutes = wall.getHours() * 60 + wall.getMinutes();
  const offset = tzOffsetAtLocal(city.id, city.tzOffset, wall.getFullYear(), wall.getMonth() + 1, wall.getDate(), minutes);
  return Date.UTC(wall.getFullYear(), wall.getMonth(), wall.getDate(), wall.getHours(), wall.getMinutes(), wall.getSeconds(), wall.getMilliseconds()) - offset * 3600000;
}

let clockCity: CityLocation | null = null;
/** App चुना हुआ शहर यहाँ रखता है, ताकि "आज" और "अभी" उसी शहर के हों */
export const setClockCity = (city: CityLocation): void => {
  clockCity = city;
};
/** अभी, चुने हुए शहर की घड़ी में */
export const appNow = (): Date => (clockCity ? cityWall(Date.now(), clockCity) : new Date());
/** ऐप की Date (चुने हुए शहर की घड़ी) → असली पल। आकाश की गणना हमेशा असली पल से होती है। */
export const appInstant = (wall: Date, fallback?: CityLocation): number => {
  const city = clockCity ?? fallback;
  return city ? instantOf(wall, city) : wall.getTime();
};
/** असली पल → ऐप की Date */
export const appWall = (utcMs: number, fallback?: CityLocation): Date => {
  const city = clockCity ?? fallback;
  return city ? cityWall(utcMs, city) : new Date(utcMs);
};
/** दो तारीखों के बीच कितने दिन; घड़ी एक घंटा आगे-पीछे होने का असर नहीं पड़ता */
export const daysBetween = (a: Date, b: Date): number =>
  Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
