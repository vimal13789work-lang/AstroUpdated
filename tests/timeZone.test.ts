/** एक ही जन्म और शहर, अलग-अलग देश के फ़ोन: हर इंजन का जवाब एक ही रहे */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const probe = fileURLToPath(new URL('./probes/timeZoneProbe.ts', import.meta.url));
const run = (TZ: string) =>
  new Promise<Record<string, unknown>>((ok, bad) =>
    execFile(process.execPath, ['--import', 'tsx', probe], { env: { ...process.env, TZ, NODE_TEST_CONTEXT: '' }, maxBuffer: 1 << 28 }, (err, out) => (err ? bad(err) : ok(JSON.parse(out))))
  );

test('The phone’s time zone never changes an answer', async () => {
  const home = await run('Asia/Kolkata');
  assert.ok(Object.keys(home).length >= 20);
  // पश्चिम, पूर्व (गर्मी का समय चालू) और वह जगह जहाँ तारीख ही अलग होती है
  for (const zone of ['America/New_York', 'Pacific/Auckland', 'Pacific/Honolulu']) {
    const there = await run(zone);
    for (const name of Object.keys(home)) assert.deepEqual(there[name], home[name], `${name} differs on a phone in ${zone}`);
  }
});
