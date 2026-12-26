/**
 * फ़ोन की दिशा (पूर्व x, उत्तर y, ऊपर z) से राशि चक्र की दिशा, और वहाँ से 3D खगोल के मॉडल की।
 * 3D मॉडल में ग्रह अपने निरयण भोगांश पर हैं, इसलिए आसमान में जिधर फ़ोन है, मॉडल का वही हिस्सा सामने आता है।
 */
import * as Astronomy from 'astronomy-engine';
import { getIAU2000BNutation } from './highPrecisionEphemeris';
import type { V3, View } from './pointSky';

const D = Math.PI / 180;
export type ToEcliptic = (v: V3) => V3;

/** क्रांतिवृत्त: x = मेष 0° (निरयण), z = उत्तर ध्रुव */
export function skyToEcliptic(ms: number, lat: number, lon: number, ayanamsaDeg: number): ToEcliptic {
  const lst = (Astronomy.SiderealTime(new Date(ms)) * 15 + lon) * D;
  const eps = getIAU2000BNutation(ms / 86400000 + 2440587.5).trueObliquityDeg * D;
  const [sf, cf, sl, cl, se, ce, sa, ca] = [Math.sin(lat * D), Math.cos(lat * D), Math.sin(lst), Math.cos(lst), Math.sin(eps), Math.cos(eps), Math.sin(ayanamsaDeg * D), Math.cos(ayanamsaDeg * D)];
  return ([e, n, u]) => {
    const a = u * cf - n * sf; // मध्याह्न रेखा और विषुवत का मिलन
    const p = u * sf + n * cf; // उत्तर ध्रुव
    const [x, y] = [a * cl - e * sl, a * sl + e * cl];
    const [ye, ze] = [y * ce + p * se, -y * se + p * ce];
    return [x * ca + ye * sa, -x * sa + ye * ca, ze];
  };
}
export const lonLat = (v: V3): { lon: number; lat: number } => ({ lon: (Math.atan2(v[1], v[0]) / D + 360) % 360, lat: Math.asin(Math.max(-1, Math.min(1, v[2]))) / D });

/** मॉडल ग्रह के अक्षांश को 2.2 गुना दिखाता है; पास में वही, दूर जाकर ध्रुव पर बराबर */
export const modelLat = (lat: number): number => {
  const a = Math.abs(lat);
  return Math.sign(lat) * (a <= 10 ? a * 2.2 : 22 + ((a - 10) * 68) / 80);
};

export interface ModelView { dir: V3; up: V3 }
/** मॉडल के अक्ष (x, y ऊपर, z): बाहर से केंद्र की ओर देखने पर बाएँ-दाएँ असली आसमान जैसे ही रहते हैं */
export function modelView(view: View, to: ToEcliptic): ModelView {
  const look = to(view.look);
  const up = to(view.up);
  const { lon, lat } = lonLat(look);
  const [sl, cl, sb, cb] = [Math.sin(lon * D), Math.cos(lon * D), Math.sin(lat * D), Math.cos(lat * D)];
  // असली आसमान में फ़ोन का "ऊपर": भोगांश और अक्षांश की ओर कितना
  const alongLon = -sl * up[0] + cl * up[1];
  const alongLat = -sb * cl * up[0] - sb * sl * up[1] + cb * up[2];
  const m = modelLat(lat) * D;
  const [sm, cm] = [Math.sin(m), Math.cos(m)];
  const eLon: V3 = [-sl, 0, cl];
  const eLat: V3 = [-sm * cl, cm, -sm * sl];
  return {
    dir: [cm * cl, sm, cm * sl],
    up: [0, 1, 2].map((i) => eLon[i] * alongLon + eLat[i] * alongLat) as unknown as V3,
  };
}
