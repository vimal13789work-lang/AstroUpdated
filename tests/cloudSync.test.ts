/** दो फ़ोन का मिलान, नकली क्लाउड पर: किसी का डेटा खोए नहीं और किसी और के खाते में न जाए */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as nodeModule from 'node:module';

const FAKE = `
  const g = globalThis.__cloud;
  const path = (a) => a.slice(1).join('/');
  export const doc = (...a) => ({ path: path(a) });
  export const collection = (...a) => ({ path: path(a) });
  export const where = (field, op, value) => ({ field, value });
  export const query = (c, w) => ({ path: c.path, w });
  export const serverTimestamp = () => 'now';
  export const getFirestore = () => ({});
  export const getDocFromServer = async () => null;
  export const initializeApp = () => ({});
  export const getAuth = () => ({ currentUser: null });
  export class GoogleAuthProvider { setCustomParameters() {} }
  export const onSnapshot = (r, ok) => { g.listeners.push([r.path, ok]); return () => { g.listeners.length = 0; }; };
  const snap = (p) => ({ id: p.split('/').pop(), exists: () => g.docs.has(p), data: () => structuredClone(g.docs.get(p)) });
  export const getDoc = async (r) => snap(r.path);
  export const getDocs = async (q) => {
    const hit = [...g.docs.keys()].filter((p) => p.startsWith(q.path + '/') && p.split('/').length === q.path.split('/').length + 1 && g.docs.get(p)[q.w.field] === q.w.value);
    return { forEach: (f) => hit.map(snap).forEach(f) };
  };
  export const setDoc = async (r, v) => void g.docs.set(r.path, structuredClone(v));
  export const updateDoc = async (r, v) => {
    if (!g.docs.has(r.path)) throw new Error('no document ' + r.path);
    g.docs.set(r.path, { ...g.docs.get(r.path), ...structuredClone(v) });
  };
`;
const hooks = (nodeModule as unknown as { registerHooks?: (h: object) => void }).registerHooks;
const URL_FAKE = `data:text/javascript,${encodeURIComponent(FAKE)}`;
const g = globalThis as Record<string, unknown>;
const cloud = { docs: new Map<string, Record<string, unknown>>(), listeners: [] as [string, (s: unknown) => void][] };
g.__cloud = cloud;

const PROFILES = 'surya_panchang_family_profiles_v1';
const ACTIVE = 'surya_panchang_active_family_id_v1';
const phone = () => {
  const m = new Map<string, string>();
  const use = () => {
    g.localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k) };
  };
  return { m, use, people: () => JSON.parse(m.get(PROFILES) ?? '[]') as Record<string, unknown>[] };
};
const who = (id: string, name: string, extra = {}) => ({ id, name, relationHi: 'स्वयं', birthDateStr: '1990-01-02', birthTimeStr: '03:04', cityId: 'delhi', gotra: '', isDefault: false, ...extra });
const user = (uid: string) => ({ uid, displayName: 'T', email: 't@example.com', photoURL: '' }) as never;

test('Two phones end with the same people, and nothing is lost on the way', { skip: !hooks && 'this Node cannot swap modules' }, async () => {
  hooks!({ resolve: (name: string, ctx: unknown, next: (n: string, c: unknown) => unknown) => (/^firebase\//.test(name) ? { url: URL_FAKE, shortCircuit: true } : next(name, ctx)) });
  g.window = Object.assign(new EventTarget(), { setTimeout, clearTimeout });
  const { runCloudSync, subscribeToCloudSettings } = await import('../src/lib/cloudSyncService');
  try {
    const a = phone();
    a.m.set(PROFILES, JSON.stringify([who('p1', 'आरव', { timeTrust: 'near' }), who('p2', 'मीरा', { relationHi: 'जीवनसाथी', birthDateStr: 'खराब' })]));
    a.m.set(ACTIVE, 'p2');
    a.use();
    const first = await runCloudSync(user('u1'), 'merge');
    assert.equal(first.profilesCount, 2);
    assert.equal(cloud.docs.get('users/u1/profiles/p1')!.name, 'आरव');
    assert.match(String(cloud.docs.get('users/u1/profiles/p2')!.birthDateStr), /^\d{4}-\d{2}-\d{2}$/, 'a spoiled date never reaches the cloud');
    assert.equal(cloud.docs.get('users/u1/profiles/p1')!.timeTrust, undefined, 'the cloud rules do not take this field');
    assert.equal(a.people().find((p) => p.id === 'p1')!.timeTrust, 'near', 'how sure the birth time is must survive a sync');

    // नया फ़ोन, सिर्फ़ शुरुआती नमूना: क्लाउड के लोग आएँ, नमूना ऊपर न चढ़े
    const b = phone();
    b.m.set(PROFILES, JSON.stringify([who('p-default', 'नमूना', { isDefault: true })]));
    b.use();
    await runCloudSync(user('u1'), 'merge');
    assert.deepEqual(b.people().map((p) => p.id).sort(), ['p1', 'p2']);
    assert.equal(b.m.get(ACTIVE), 'p2');
    assert.equal(cloud.docs.has('users/u1/profiles/p-default'), false);

    // दूसरे फ़ोन पर नाम बदला, पहला फ़ोन क्लाउड से ले
    b.m.set(PROFILES, JSON.stringify(b.people().map((p) => (p.id === 'p1' ? { ...p, name: 'आरव शर्मा' } : p))));
    await runCloudSync(user('u1'), 'push');
    a.use();
    await runCloudSync(user('u1'), 'pull');
    const p1 = a.people().find((p) => p.id === 'p1')!;
    assert.equal(p1.name, 'आरव शर्मा');
    assert.equal(p1.timeTrust, 'near');

    // दूसरा खाता: कुछ भी इधर-उधर न हो
    const c = phone();
    c.m.set(PROFILES, JSON.stringify([who('p9', 'कोई और')]));
    c.use();
    await runCloudSync(user('u2'), 'merge');
    assert.deepEqual(c.people().map((p) => p.id), ['p9']);
    assert.ok([...cloud.docs].every(([path, d]) => path.startsWith(`users/${d.userId}`)));

    // सेटिंग की खबर: पहली बार की और अपनी ही लिखी बात पर नहीं, दूसरे फ़ोन की पर
    let heard = 0;
    const stop = subscribeToCloudSettings('u1', () => void heard++, () => undefined);
    const say = (pending: boolean) => cloud.listeners[0][1]({ metadata: { hasPendingWrites: pending }, exists: () => true });
    say(false); say(true); say(false);
    assert.equal(heard, 1);
    stop();
  } finally {
    delete g.localStorage;
    delete g.window;
  }
});
