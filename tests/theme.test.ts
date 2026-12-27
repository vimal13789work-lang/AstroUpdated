import assert from 'node:assert/strict';
import test from 'node:test';
import { PLANET_THEME, chartTones, resolveThemeVars, type KundaliTheme } from '../src/lib/kundaliTheme';
import { ACCENT_PALETTES, ACCENT_PALETTE_IDS } from '../src/lib/uxEnhancements';
import { readFileSync } from 'node:fs';
import { LOOKS } from '../src/themes';
import { FORMS, type Slot } from '../src/themes/types';
import { PARTS, tagParts, takesParts } from '../tools/themeParts';
import { COLORS } from '../src/themes/colors';
import { choicesOf, codeOf, idOf, lookVars, myLook, paint, readCode } from '../src/themes/looks';
import type { PlanetKey } from '../src/lib/vedicKundali';

function luminance(color: string): number {
  if (color.startsWith('#')) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const [L, c, h] = color.match(/[\d.]+/g)!.map(Number);
  const [a, b] = [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return 0.2126 * clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) + 0.7152 * clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) + 0.0722 * clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('every palette has a name and a colour set', () => {
  assert.deepEqual(ACCENT_PALETTES.map((p) => p.id), [...ACCENT_PALETTE_IDS]);
});

test('text stays readable in every theme, light and dark', () => {
  const planets = Object.keys(PLANET_THEME) as PlanetKey[];
  const autos = planets.flatMap((a) => planets.map((b) => ({ tones: [a, b, b], vividness: 1.1 }) as unknown as KundaliTheme));
  for (const dark of [false, true]) {
    const all = [
      ...ACCENT_PALETTE_IDS.filter((p) => p !== 'classic').map((palette) => resolveThemeVars({ auto: null, palette, dark, highContrast: false })),
      ...autos.map((auto) => resolveThemeVars({ auto, palette: 'classic', dark, highContrast: false })),
    ];
    for (const v of all) {
      assert.ok(contrast(v['--app-ink'], '#FFFFFF') >= 7);
      assert.ok(contrast(v['--app-ink-soft'], '#FFFFFF') >= 4.5);
      assert.ok(contrast(v['--app-solid'], v['--app-solid-fg']) >= 7);
      assert.ok(contrast(v['--app-sun'], v['--app-sun-fg']) >= 4.5);
      assert.ok(contrast(v['--app-text'], v['--app-tint']) >= 7);
      assert.ok(contrast(v['--app-text'], v['--app-card']) >= 12);
      assert.ok(contrast(v['--app-dim'], v['--app-tint']) >= 5.5);
      assert.ok(contrast(v['--app-dim'], v['--app-card']) >= 7);
      assert.ok(contrast(v['--color-theme-700'], '#FFFFFF') >= 4.5);
    }
  }
});

test('golden night is dark whatever the light setting, and sets no colour that other themes keep', () => {
  const [day, night] = [false, true].map((dark) => resolveThemeVars({ auto: null, palette: 'gold', dark, highContrast: false }));
  assert.deepEqual(day, night);
  assert.ok(contrast(day['--app-page'], '#FFFFFF') >= 18);
  assert.ok(contrast(day['--app-sun'], day['--app-page']) >= 10);
  // धातु वाले बटन के सबसे गहरे किनारे पर भी अक्षर साफ़
  assert.ok(contrast('#b3934c', day['--app-sun-fg']) >= 4.5);
  assert.deepEqual(resolveThemeVars({ auto: null, palette: 'classic', dark: true, highContrast: false }), {});
});

test('every colour works on every theme, stays readable, and the short code opens the same theme', () => {
  const colors = ['own', ...COLORS.map((c) => c.id), '#000000', '#1A2B7C', '#FF0000', '#00FF00', '#FFFFFF', '#6B2A0C'];
  const read = (v: Record<string, string>, tag: string) => {
    assert.ok(contrast(v['--app-solid'], v['--app-solid-fg']) >= 7, tag);
    assert.ok(contrast(v['--app-sun'], v['--app-tint']) >= 5, tag);
    assert.ok(contrast(v['--app-text'], v['--app-card']) >= 12, tag);
    assert.ok(contrast(v['--app-dim'], v['--app-tint']) >= 5.5, tag);
    assert.ok(contrast(v['--color-go-lit'], v['--app-card']) >= 5, tag);
    assert.ok(contrast(v['--color-stop-lit'], v['--app-card']) >= 5, tag);
    assert.ok(contrast(v['--app-go-text'], v['--app-go-soft']) >= 7, tag);
    assert.ok(contrast(v['--app-stop-text'], v['--app-stop-soft']) >= 7, tag);
    for (const i of [1, 2, 3, 4, 5]) assert.ok(contrast(v[`--story-${i}`], v[`--story-${i}-fg`]) >= 6, `${tag} story ${i}`);
  };
  const planets = Object.keys(PLANET_THEME) as PlanetKey[];
  for (const base of LOOKS) {
    for (const color of colors)
      for (const radius of [0, 8, 16]) {
        const choice = { base: base.id, color, radius, heading: 'serif', space: 'normal' } as const;
        assert.deepEqual(readCode(codeOf(choice)), choice);
        for (const high of [false, true]) read(lookVars(paint(myLook(codeOf(choice))!, null), high), `${base.id} ${color}`);
      }
    const look = myLook(`${base.id}-kundali-8-s-t`)!;
    for (const a of planets) for (const b of planets) read(lookVars(paint(look, chartTones({ tones: [a, b, b], vividness: 1.1 } as unknown as KundaliTheme)), false), `${base.id} ${a} ${b}`);
    assert.equal(idOf(choicesOf(base)), base.id);
  }
  for (const bad of ['', 'gold-F08A45-8-s-t', 'copper-XYZ-8-s-t', 'copper-F08A45-8-s-t;x', 'copper-nocolor-8-s-t']) assert.equal(myLook(bad), null);
});

test('every theme picks only forms that exist, and every form has its code', () => {
  const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  const css = read('themes/css/parts.css');
  const look = (f: string) => read(`components/look/${f}.tsx`);
  const many = look('groups') + look('groupsTen');
  const code: Record<Slot, string> = {
    box: css, title: css, button: css, tabs: css,
    home: look('DayHero') + look('LookToday'), menu: look('LookTabs'), tile: many, facts: many, result: many, stage: look('groups'),
    time: read('components/app/DayTimes.tsx') + read('components/app/dayTimesTen.tsx'), header: read('components/pro/ProChrome.tsx') + look('LookToday'),
  };
  // बिना नाम वाला रूप ही उस हिस्से का सादा रूप है
  const usual: Partial<Record<Slot, string>> = { box: 'card', title: 'plain', tabs: 'fill', menu: 'block', tile: 'row', facts: 'rows', result: 'rows', stage: 'wheel', home: 'wheel', header: 'top' };
  for (const slot of Object.keys(FORMS) as Slot[]) {
    for (const l of LOOKS) assert.ok((FORMS[slot] as readonly string[]).includes(l[slot]), `${l.id} ${slot}`);
    for (const form of FORMS[slot]) if (form !== usual[slot]) assert.ok(code[slot].includes(`"${form}"`) || code[slot].includes(`'${form}'`) || code[slot].includes(`${form}: `), `${slot} ${form} has no code`);
  }
});

test('the parts of a page are found by themselves', () => {
  const { code, count } = tagParts(`export const A = () => (<section className={cn('rounded-xl border p-4', on && 'x')}><h2 className="t">a</h2><div role="tablist"><button aria-selected className="border">1</button></div><button className={\`border \${b ? 'a' : 'b'}\`}>2</button><button data-part="none" className="border">3</button><Card className="rounded border p-4" /></section>);`);
  assert.deepEqual(count, { panel: 1, heading: 1, tabs: 1, tab: 1, button: 1 });
  assert.ok(code.includes('<section data-part="panel"') && code.includes('<Card className'));
  assert.equal(code.split('\n').length, 1);
  assert.ok(takesParts('/x/src/components/kundali/A.tsx') && !takesParts('/x/src/components/universe/A.tsx'));
  const css = readFileSync(new URL('../src/themes/css/parts.css', import.meta.url), 'utf8');
  for (const [, part] of css.matchAll(/data-part="([a-z]+)"/g)) assert.ok((PARTS as readonly string[]).includes(part), part);
});
