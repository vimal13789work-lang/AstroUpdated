import type { PlainReading } from './plainReading';

type AutoSource = NonNullable<PlainReading['auto']>;

const ready = new Map<string, PlainReading>();
const pending = new Map<string, Promise<PlainReading | null>>();
const keyOf = (a: AutoSource, isEn: boolean) => `${isEn ? 'en' : 'hi'}|${a.title}|${a.text}`;

export function peekAutoPlain(a: AutoSource, isEn: boolean): PlainReading | undefined {
  return ready.get(keyOf(a, isEn));
}

/** नए तरह के टेक्निकल नतीजे का आसान मतलब सर्वर से; एक पाठ के लिए एक ही बार। */
export function fetchAutoPlain(a: AutoSource, isEn: boolean): Promise<PlainReading | null> {
  const key = keyOf(a, isEn);
  const running = pending.get(key);
  if (running) return running;
  const job = (async () => {
    try {
      const res = await fetch('/api/plain-meaning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ ...a, languageMode: isEn ? 'en' : 'hi' }),
      });
      const data = (await res.json()) as { plain?: PlainReading };
      if (!res.ok || !data.plain) return null;
      ready.set(key, data.plain);
      return data.plain;
    } catch {
      return null;
    }
  })();
  pending.set(key, job);
  // असफल रहे तो दोबारा कोशिश हो सके
  void job.then((r) => {
    if (!r) pending.delete(key);
  });
  return job;
}
