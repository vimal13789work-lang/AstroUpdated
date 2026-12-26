import test from 'node:test';
import assert from 'node:assert/strict';
import { b64url, cleanEvents, encryptPush, isPushEndpoint, makeVapid, unb64url, vapidHeader } from '../worker/webpush';

test('RFC 8291 के परिशिष्ट A का उदाहरण ज्यों का त्यों निकलता है', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';
  const xy = unb64url(pub);
  const jwk = { kty: 'EC', crv: 'P-256', x: b64url(xy.slice(1, 33)), y: b64url(xy.slice(33)), ext: true };
  const pair = {
    publicKey: await crypto.subtle.importKey('raw', xy, { name: 'ECDH', namedCurve: 'P-256' }, true, []),
    privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']),
  } as CryptoKeyPair;
  const out = await encryptPush(
    'When I grow up, I want to be a watermelon',
    { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' },
    { salt: unb64url('DGv6ra1nlYgDCS1FRnbzlw'), pair },
  );
  assert.equal(b64url(out), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

test('VAPID का हस्ताक्षर अपनी ही चाबी से खुलता है', async () => {
  const keys = await makeVapid();
  const head = await vapidHeader('https://fcm.googleapis.com/fcm/send/x', keys, 'https://example.com');
  const [, t, k] = /^vapid t=([^,]+), k=(.+)$/.exec(head)!;
  const [h, p, s] = t.split('.');
  assert.equal(JSON.parse(new TextDecoder().decode(unb64url(p))).aud, 'https://fcm.googleapis.com');
  const pub = await crypto.subtle.importKey('raw', unb64url(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, unb64url(s), new TextEncoder().encode(`${h}.${p}`)));
});

test('सूचना सिर्फ़ ब्राउज़र कंपनियों के पते पर, और सूची साफ़ होकर', () => {
  assert.ok(isPushEndpoint('https://fcm.googleapis.com/fcm/send/abc'));
  assert.ok(isPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/x'));
  for (const bad of ['http://fcm.googleapis.com/x', 'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x', 'https://fcm.googleapis.com:8080/x', 'https://localhost/', 5]) assert.ok(!isPushEndpoint(bad), String(bad));
  const e = { at: 2000, title: 't', body: 'b', tag: 'x', url: '//evil.com', ttl: 5 };
  assert.deepEqual(cleanEvents([e, { ...e, at: 500 }], 1000), [{ ...e, url: '/', ttl: 60 }]);
  assert.equal(cleanEvents([{ at: 'x' }], 0), null);
});
