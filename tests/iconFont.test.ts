import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

/** <span className="material-symbols-outlined">नाम</span> का हर नाम हमारे छोटे फ़ॉन्ट में हो; नहीं तो स्क्रीन पर अंग्रेज़ी अक्षर दिखेंगे */
test('every icon written in the screens is inside the bundled icon font', () => {
  const have = new Set(JSON.parse(readFileSync('src/assets/fonts/app-icons.json', 'utf8')) as string[]);
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.tsx') ? [join(dir, e.name)] : []));
  const missing = new Set<string>();
  for (const file of files('src')) {
    const code = readFileSync(file, 'utf8');
    for (const m of code.matchAll(/material-symbols-outlined[^>]*>\s*([a-z][a-z0-9_]+)\s*</g)) if (!have.has(m[1])) missing.add(m[1]);
    for (const m of code.matchAll(/\bicon: '([a-z][a-z0-9_]+)'/g)) if (!have.has(m[1])) missing.add(m[1]);
  }
  assert.deepEqual([...missing], [], 'run scripts/subset-icons.py');
});
