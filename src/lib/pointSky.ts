/** फ़ोन की दिशा से आकाश: पूर्व x, उत्तर y, ऊपर z। फ़ोन का पिछला कैमरा जिधर देखे, वही बीच में। */
export type V3 = readonly [number, number, number];
export interface View { right: V3; up: V3; look: V3 }
const D = Math.PI / 180;
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** W3C deviceorientation: R = Rz(alpha) Rx(beta) Ry(gamma); खड़ी या लेटी स्क्रीन का घुमाव अलग से */
export function viewFrom(alpha: number, beta: number, gamma: number, screenAngle = 0): View {
  const [ca, sa, cb, sb, cg, sg] = [Math.cos(alpha * D), Math.sin(alpha * D), Math.cos(beta * D), Math.sin(beta * D), Math.cos(gamma * D), Math.sin(gamma * D)];
  const x: V3 = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg];
  const y: V3 = [-sa * cb, ca * cb, sb];
  const z: V3 = [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg];
  const [c, s] = [Math.cos(screenAngle * D), Math.sin(screenAngle * D)];
  const mix = (a: V3, b: V3, p: number, q: number): V3 => [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
  return { right: mix(x, y, c, s), up: mix(x, y, -s, c), look: [-z[0], -z[1], -z[2]] };
}
/** दिशा (उत्तर से घड़ी की ओर) और ऊँचाई से नज़र; सेंसर न हो तो उँगली से घुमाने के लिए */
export function viewAt(az: number, alt: number): View {
  const [s, c, sa, ca] = [Math.sin(az * D), Math.cos(az * D), Math.sin(alt * D), Math.cos(alt * D)];
  return { look: [s * ca, c * ca, sa], right: [c, -s, 0], up: [-s * sa, -c * sa, ca] };
}
export const skyVector = (az: number, alt: number): V3 => [Math.sin(az * D) * Math.cos(alt * D), Math.cos(az * D) * Math.cos(alt * D), Math.sin(alt * D)];
export function lookAngles(v: View): { az: number; alt: number } {
  return { az: (Math.atan2(v.look[0], v.look[1]) / D + 360) % 360, alt: Math.asin(Math.max(-1, Math.min(1, v.look[2]))) / D };
}
/** पर्दे पर जगह (-1..1 चौड़ाई में) और बीच से कितने अंश दूर; पीछे हो तो front false */
export function project(v: View, p: V3, fovDeg: number): { x: number; y: number; front: boolean; off: number } {
  const depth = dot(p, v.look);
  const f = 1 / Math.tan((fovDeg / 2) * D);
  const [r, u] = [dot(p, v.right), dot(p, v.up)];
  return { x: (r / Math.max(0.05, depth)) * f, y: (-u / Math.max(0.05, depth)) * f, front: depth > 0.15, off: Math.acos(Math.max(-1, Math.min(1, depth))) / D };
}
const DIRS = [['उत्तर', 'north'], ['उत्तर-पूर्व', 'north-east'], ['पूर्व', 'east'], ['दक्षिण-पूर्व', 'south-east'], ['दक्षिण', 'south'], ['दक्षिण-पश्चिम', 'south-west'], ['पश्चिम', 'west'], ['उत्तर-पश्चिम', 'north-west']] as const;
export const dirWord = (az: number, isEn: boolean): string => DIRS[Math.round((((az % 360) + 360) % 360) / 45) % 8][isEn ? 1 : 0];
