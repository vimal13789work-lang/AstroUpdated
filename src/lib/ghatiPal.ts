/**
 * पुरानी कुंडली में लिखे घटी-पल को घड़ी के समय में बदलना।
 *
 * 1 घटी (घड़ी) = 24 मिनट, 1 पल = 24 सेकंड, 1 विपल = 0.4 सेकंड; दिन-रात मिलाकर 60 घटी।
 * इष्टकाल सूर्योदय से गिना जाता है; कुछ कागज़ों में रात का जन्म ‘रात्रि गत घटी’ यानी सूर्यास्त से लिखा होता है।
 */
import { INDIAN_CITIES } from '../data/indianCities';
import { cityAtLocal } from './cityTime';
import { calculateHighPrecisionSunTimes } from './highPrecisionEphemeris';

export interface GhatiInput {
  cityId: string;
  /** कागज़ पर लिखी तारीख, YYYY-MM-DD */
  dateStr: string;
  ghati: number;
  pal: number;
  vipal?: number;
  from: 'sunrise' | 'sunset';
  /** कागज़ पर तारीख आधी रात के बाद वाली (अगले दिन की) लिखी है */
  dateIsAfterMidnight?: boolean;
}
export interface GhatiResult {
  dateStr: string;
  timeStr: string;
  /** जिस सूर्योदय या सूर्यास्त से गिना */
  baseDateStr: string;
  baseTimeStr: string;
  crossesMidnight: boolean;
}

const p2 = (n: number) => String(n).padStart(2, '0');
const shiftDay = (dateStr: string, days: number) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d + days);
  return `${String(t.getUTCFullYear()).padStart(4, '0')}-${p2(t.getUTCMonth() + 1)}-${p2(t.getUTCDate())}`;
};
const clock = (min: number) => `${p2(Math.floor(min / 60))}:${p2(min % 60)}`;

function sunFor(cityId: string, dateStr: string) {
  const listed = INDIAN_CITIES.find((c) => c.id === cityId);
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!listed || !y || y < 1000 || !m || !d) return null;
  const city = cityAtLocal(listed, y, m, d);
  return calculateHighPrecisionSunTimes(y, m, d, city.lat, city.lon, city.tzOffset);
}

export function ghatiToClock(input: GhatiInput): GhatiResult | null {
  const { ghati, pal, vipal = 0 } = input;
  const ok = (n: number, max: number) => Number.isFinite(n) && n >= 0 && n <= max;
  if (!ok(ghati, 59) || !ok(pal, 59) || !ok(vipal, 59)) return null;
  const baseDateStr = input.dateIsAfterMidnight ? shiftDay(input.dateStr, -1) : input.dateStr;
  const sun = sunFor(input.cityId, baseDateStr);
  if (!sun) return null;
  const base = input.from === 'sunset' ? sun.sunsetMin : sun.sunriseMin;
  const total = Math.round(base + ghati * 24 + pal * 0.4 + vipal / 150);
  const day = Math.floor(total / 1440);
  return {
    dateStr: shiftDay(baseDateStr, day),
    timeStr: clock(total - day * 1440),
    baseDateStr,
    baseTimeStr: clock(Math.round(base)),
    crossesMidnight: day > 0,
  };
}

/** घड़ी का समय → सूर्योदय से बीती घटी-पल (पहले से डले समय को इसी टैब में दिखाने के लिए) */
export function clockToGhati(cityId: string, dateStr: string, timeStr: string) {
  const [h, m] = timeStr.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  let sun = sunFor(cityId, dateStr);
  if (!sun) return null;
  let min = h * 60 + m - sun.sunriseMin;
  const afterMidnight = min < 0;
  if (afterMidnight) {
    sun = sunFor(cityId, shiftDay(dateStr, -1));
    if (!sun) return null;
    min = h * 60 + m + 1440 - sun.sunriseMin;
  }
  const pals = Math.min(3599, Math.round(min * 2.5));
  return { ghati: Math.floor(pals / 60), pal: pals % 60, afterMidnight };
}
