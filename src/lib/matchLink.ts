/**
 * लिंक से मिलान। जन्म विवरण पते में # के बाद रहता है; ब्राउज़र उसे सर्वर को नहीं भेजता।
 * #m= में एक का विवरण, #r= में दोनों का।
 */
import { INDIAN_CITIES, type CityLocation } from '../data/indianCities';

export interface MatchPerson { name: string; date: string; time: string; cityId: string }
export interface MatchLink { boy: MatchPerson | null; girl: MatchPerson | null }

const pack = (p: MatchPerson) => [p.name.trim().slice(0, 40), p.date.replace(/-/g, ''), p.time.slice(0, 5).replace(':', ''), p.cityId];
function unpack(raw: unknown): MatchPerson | null {
  if (!Array.isArray(raw) || raw.length !== 4 || raw.some((x) => typeof x !== 'string')) return null;
  const [name, d, t, cityId] = raw as string[];
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(d);
  const h = /^(\d{2})(\d{2})$/.exec(t);
  if (!m || !h || +h[1] > 23 || +h[2] > 59 || +m[1] < 1900 || +m[1] > 2100) return null;
  const real = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (real.getUTCMonth() !== +m[2] - 1 || real.getUTCDate() !== +m[3]) return null;
  if (!INDIAN_CITIES.some((c) => c.id === cityId)) return null;
  return { name: name.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40), date: `${m[1]}-${m[2]}-${m[3]}`, time: `${h[1]}:${h[2]}`, cityId };
}
export function makeHash(v: MatchLink): string {
  const bytes = new TextEncoder().encode(JSON.stringify([v.boy && pack(v.boy), v.girl && pack(v.girl)]));
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return `#${v.boy && v.girl ? 'r' : 'm'}=${btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
export function readHash(hash: string): MatchLink | null {
  const m = /^#[mr]=([\w-]{8,900})$/.exec(hash);
  if (!m) return null;
  try {
    const s = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    const v = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0))));
    if (!Array.isArray(v) || v.length !== 2) return null;
    const out = { boy: v[0] === null ? null : unpack(v[0]), girl: v[1] === null ? null : unpack(v[1]) };
    return (v[0] !== null && !out.boy) || (v[1] !== null && !out.girl) || (!out.boy && !out.girl) ? null : out;
  } catch {
    return null;
  }
}
export const cityOf = (id: string): CityLocation => INDIAN_CITIES.find((c) => c.id === id)!;
