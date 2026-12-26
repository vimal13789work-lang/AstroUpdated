/**
 * फ़ोन को सूचना भेजना (Web Push), सिर्फ़ WebCrypto से।
 * संदेश RFC 8291 (aes128gcm) से बंद होता है और भेजने वाले की पहचान RFC 8292 (VAPID) से।
 */
const enc = new TextEncoder();

export function b64url(bytes: ArrayBuffer | Uint8Array): string {
  let s = '';
  for (const b of new Uint8Array(bytes as ArrayBuffer)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unb64url(text: string): Uint8Array<ArrayBuffer> {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
function join(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const EC = { name: 'ECDH', namedCurve: 'P-256' };
async function hkdf(salt: Uint8Array<ArrayBuffer>, secret: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, length: number): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

export interface PushKeys { p256dh: string; auth: string }

/** RFC 8291: एक ही रिकॉर्ड का संदेश। fixed सिर्फ़ जाँच के लिए है। */
export async function encryptPush(text: string, keys: PushKeys, fixed?: { salt: Uint8Array<ArrayBuffer>; pair: CryptoKeyPair }): Promise<Uint8Array<ArrayBuffer>> {
  const theirs = unb64url(keys.p256dh);
  const pair = fixed?.pair ?? ((await crypto.subtle.generateKey(EC, true, ['deriveBits'])) as CryptoKeyPair);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const ours = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer);
  const peer = await crypto.subtle.importKey('raw', theirs, EC, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: peer } as unknown as AlgorithmIdentifier, pair.privateKey, 256));
  const ikm = await hkdf(unb64url(keys.auth), shared, join(enc.encode('WebPush: info\0'), theirs, ours), 32);
  const cek = await hkdf(salt, ikm, join(enc.encode('Content-Encoding: aes128gcm\0')), 16);
  const nonce = await hkdf(salt, ikm, join(enc.encode('Content-Encoding: nonce\0')), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, join(enc.encode(text), new Uint8Array([2]))));
  const head = new Uint8Array(21);
  head.set(salt);
  new DataView(head.buffer).setUint32(16, 4096);
  head[20] = ours.length;
  return join(head, ours, body);
}

export interface VapidKeys { publicKey: string; privateJwk: JsonWebKey }
export async function makeVapid(): Promise<VapidKeys> {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  return { publicKey: b64url((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer), privateJwk: (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey };
}

export async function vapidHeader(endpoint: string, vapid: VapidKeys, subject: string, now = Date.now()): Promise<string> {
  const part = (v: unknown) => b64url(enc.encode(JSON.stringify(v)));
  const data = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })}`;
  const key = await crypto.subtle.importKey('jwk', vapid.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(data));
  return `vapid t=${data}.${b64url(sig)}, k=${vapid.publicKey}`;
}

/** सिर्फ़ असली ब्राउज़र कंपनियों के पते; कोई और पता भेजे तो सर्वर वहाँ कुछ नहीं भेजता */
export function isPushEndpoint(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length > 1024) return false;
  try {
    const u = new URL(raw);
    const h = u.hostname;
    return u.protocol === 'https:' && !u.port && !u.username && (h === 'fcm.googleapis.com' || h === 'web.push.apple.com' || h.endsWith('.push.apple.com') || h.endsWith('.push.services.mozilla.com') || h.endsWith('.notify.windows.com'));
  } catch {
    return false;
  }
}

export interface AlertEvent { at: number; title: string; body: string; tag: string; url: string; /** इतने सेकंड बाद संदेश बेकार */ ttl: number }
export const MAX_EVENTS = 260;
const DAY = 86400000;

/** फ़ोन से आई सूची को साफ़ करना; गड़बड़ हो तो null */
export function cleanEvents(raw: unknown, now: number): AlertEvent[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_EVENTS) return null;
  const out: AlertEvent[] = [];
  for (const e of raw as Record<string, unknown>[]) {
    if (!e || typeof e.at !== 'number' || !Number.isFinite(e.at) || typeof e.title !== 'string' || typeof e.body !== 'string') return null;
    if (e.at < now || e.at > now + 100 * DAY) continue;
    const url = typeof e.url === 'string' && /^\/(?!\/)[\w\-/#?=&]*$/.test(e.url) ? e.url : '/';
    out.push({ at: Math.round(e.at), title: e.title.slice(0, 120), body: e.body.slice(0, 240), tag: String(e.tag ?? 'astropi').slice(0, 60), url, ttl: Math.min(43200, Math.max(60, Number(e.ttl) || 1800)) });
  }
  return out.sort((a, b) => a.at - b.at);
}
