import { DurableObject } from 'cloudflare:workers';
import { cleanEvents, encryptPush, isPushEndpoint, makeVapid, vapidHeader, type AlertEvent, type PushKeys, type VapidKeys } from './webpush';

const SUBJECT = 'https://astro.privacy360.online';
interface Env { ALERTS: DurableObjectNamespace<AlertBox> }
interface Sub { endpoint: string; keys: PushKeys }

/**
 * हर फ़ोन का अपना छोटा डिब्बा: सिर्फ़ सूचना का पता, समय और छपे हुए शब्द। जन्म विवरण यहाँ कभी नहीं आता।
 * नाम 'vapid' वाला एक डिब्बा सर्वर की अपनी चाबी रखता है, जो पहली बार में खुद बन जाती है।
 */
export class AlertBox extends DurableObject<Env> {
  async vapid(): Promise<VapidKeys> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const old = await this.ctx.storage.get<VapidKeys>('vapid');
      if (old) return old;
      const made = await makeVapid();
      await this.ctx.storage.put('vapid', made);
      return made;
    });
  }

  /** एक घंटे में 30 से ज़्यादा बार नहीं */
  private async allowed(): Promise<boolean> {
    const hour = Math.floor(Date.now() / 3600000);
    const used = (await this.ctx.storage.get<{ hour: number; n: number }>('used')) ?? { hour, n: 0 };
    const n = used.hour === hour ? used.n + 1 : 1;
    if (n > 30) return false;
    await this.ctx.storage.put('used', { hour, n });
    return true;
  }

  async save(sub: Sub, events: AlertEvent[]): Promise<boolean> {
    if (!(await this.allowed())) return false;
    await this.ctx.storage.put({ sub, events });
    if (events.length) await this.ctx.storage.setAlarm(events[0].at);
    else await this.ctx.storage.deleteAlarm();
    return true;
  }

  async forget(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }

  async test(sub: Sub, event: AlertEvent): Promise<number> {
    if (!(await this.allowed())) return 429;
    return this.send(sub, event);
  }

  private async send(sub: Sub, e: AlertEvent): Promise<number> {
    const vapid = await this.env.ALERTS.get(this.env.ALERTS.idFromName('vapid')).vapid();
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      redirect: 'manual',
      headers: { Authorization: await vapidHeader(sub.endpoint, vapid, SUBJECT), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(e.ttl), Urgency: 'high' },
      body: await encryptPush(JSON.stringify({ title: e.title, body: e.body, tag: e.tag, url: e.url }), sub.keys),
    });
    return res.status;
  }

  async alarm(): Promise<void> {
    const sub = await this.ctx.storage.get<Sub>('sub');
    const events = (await this.ctx.storage.get<AlertEvent[]>('events')) ?? [];
    if (!sub) return this.ctx.storage.deleteAll();
    const now = Date.now();
    const due = events.filter((e) => e.at <= now + 1000);
    const rest = events.filter((e) => e.at > now + 1000);
    // पहले सूची छोटी, फिर भेजना: दोबारा चलने पर वही सूचना दो बार न जाए
    await this.ctx.storage.put('events', rest);
    if (rest.length) await this.ctx.storage.setAlarm(rest[0].at);
    for (const e of due) {
      if (now - e.at > e.ttl * 1000) continue;
      const status = await this.send(sub, e).catch(() => 0);
      if (status === 404 || status === 410) return this.ctx.storage.deleteAll(); // फ़ोन ने सूचना बंद कर दी
      if (status < 200 || status >= 300) console.warn('push failed', status);
    }
    if (!rest.length) await this.ctx.storage.deleteAll();
  }
}

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

const boxOf = async (env: Env, endpoint: string) => {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return env.ALERTS.get(env.ALERTS.idFromName('sub:' + Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')));
};

/** /api/push/key, /api/push/save, /api/push/test, /api/push/off */
export async function handlePush(request: Request, env: Env): Promise<Response> {
  const what = new URL(request.url).pathname.slice('/api/push/'.length);
  if (request.method === 'GET' && what === 'key') return reply({ key: (await env.ALERTS.get(env.ALERTS.idFromName('vapid')).vapid()).publicKey });
  if (request.method !== 'POST') return reply({ error: 'not found' }, 404);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return reply({ error: 'origin' }, 403);
  const text = await request.text();
  if (text.length > 120_000) return reply({ error: 'too big' }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return reply({ error: 'json' }, 400);
  }
  const raw = body?.sub as Partial<Sub> | undefined;
  if (!isPushEndpoint(raw?.endpoint)) return reply({ error: 'endpoint' }, 400);
  const box = await boxOf(env, raw!.endpoint!);
  if (what === 'off') {
    await box.forget();
    return reply({ ok: true });
  }
  const keys = raw!.keys;
  if (!keys || !/^[\w-]{86,88}$/.test(keys.p256dh ?? '') || !/^[\w-]{20,24}$/.test(keys.auth ?? '')) return reply({ error: 'keys' }, 400);
  const sub: Sub = { endpoint: raw!.endpoint!, keys: { p256dh: keys.p256dh, auth: keys.auth } };
  if (what === 'save') {
    const events = cleanEvents(body.events, Date.now());
    if (!events) return reply({ error: 'events' }, 400);
    return (await box.save(sub, events)) ? reply({ ok: true, count: events.length }) : reply({ error: 'slow down' }, 429);
  }
  if (what === 'test') {
    const [event] = cleanEvents([{ ...(body.event as object), at: Date.now() + 1000 }], Date.now()) ?? [];
    if (!event) return reply({ error: 'event' }, 400);
    const status = await box.test(sub, event).catch(() => 0);
    return reply({ ok: status >= 200 && status < 300, status }, status === 429 ? 429 : 200);
  }
  return reply({ error: 'not found' }, 404);
}
