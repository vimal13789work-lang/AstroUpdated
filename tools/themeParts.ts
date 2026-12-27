/**
 * थीम के हिस्सों की अपने आप पहचान।
 *
 * हर पन्ने में अलग-अलग कोड लिखने की जगह, ऐप बनते समय यह फ़ाइल हर पुराने पन्ने का JSX पढ़ती है और
 * डिब्बे, शीर्षक, बटन, टैब, खाने, तालिका... पर data-part लिख देती है। थीम (src/themes/css/parts.css) उसी नाम पर अपना रूप लगाती है।
 * फ़ोन पर कुछ नहीं चलता: पहचान सिर्फ़ एक बार, बनाते समय।
 * पहचान गलत लगे तो उस टैग पर खुद data-part="..." लिख दो; यहाँ वाला नाम तब नहीं लगता। data-part="none" = थीम इसे न छुए।
 */
import { parseAst } from 'vite';

export const PARTS = ['title', 'heading', 'panel', 'note', 'action', 'button', 'option', 'chip', 'tabs', 'tab', 'field', 'badge', 'table', 'grid'] as const;
export type Part = (typeof PARTS)[number];

type Node = { type: string; start: number; end: number; [key: string]: unknown };
const isNode = (x: unknown): x is Node => typeof x === 'object' && x !== null && typeof (x as Node).type === 'string';

/** className में लिखे सारे शब्द, cn(), शर्त और `${}` के अंदर वाले भी */
function words(node: unknown, out: string[] = []): string[] {
  if (Array.isArray(node)) for (const x of node) words(x, out);
  else if (isNode(node)) {
    if (node.type === 'Literal' && typeof node.value === 'string') out.push(node.value);
    else if (node.type === 'TemplateElement') out.push((node.value as { cooked: string | null }).cooked ?? '');
    else for (const [key, value] of Object.entries(node)) if (key !== 'type' && typeof value === 'object') words(value, out);
  }
  return out;
}

const TONE = /^bg-(amber|yellow|orange|rose|red|pink|emerald|green|teal|sky|blue|cyan|indigo|violet|purple|fuchsia)-(50|100|200|500)(\/|$)/;
const FILLED = /^bg-(light-primary|primary|solid|sun|ink|theme-[5-9]00|(amber|orange|rose|red|emerald|teal|sky|blue|indigo|violet|purple|fuchsia)-(500|600|700|800))$/;
const PADDED = /^(sm:|md:)?p-(gutter|2\.5|3|3\.5|4|5|6|8)/;

export interface Seen { tag: string; cls: string; attrs: ReadonlyMap<string, string>; inTabs: boolean }

/** एक टैग कौन सा हिस्सा है; पक्का न हो तो null */
export function partOf({ tag, cls, attrs, inTabs }: Seen): Part | null {
  const list = cls.split(/\s+/);
  const has = (re: RegExp) => list.some((c) => re.test(c));
  const plain = (re: RegExp) => list.some((c) => !c.includes(':') && re.test(c));
  if (tag === 'h1') return 'title';
  if (/^h[2-4]$/.test(tag)) return 'heading';
  if (tag === 'table') return 'table';
  if (tag === 'select' || tag === 'textarea' || (tag === 'input' && !/^(range|checkbox|radio|file|color|hidden)$/.test(attrs.get('type') ?? ''))) return 'field';
  if (attrs.get('role') === 'tablist') return 'tabs';
  if (tag === 'button' || tag === 'a') {
    if (attrs.get('role') === 'switch' || plain(/^(fixed|absolute)$/)) return null;
    if (attrs.get('role') === 'tab' || inTabs) return 'tab';
    if (plain(FILLED) && !attrs.has('aria-pressed')) return 'action';
    if (!plain(/^border$/) || plain(/^tarot-back$/)) return null;
    // कई पंक्तियों वाला छूने का खाना, जैसे तारीख या कार्ड
    if (plain(/^(flex-col|text-left|items-start|aspect-.+|block)$/)) return 'option';
    return attrs.has('aria-pressed') || plain(/^rounded-full$/) ? 'chip' : 'button';
  }
  if (tag === 'span' || tag === 'strong') return plain(/^px-/) && plain(/^(rounded|rounded-(sm|md|lg|full))$/) && plain(/^(bg-|border$)/) ? 'badge' : null;
  if (tag === 'div' || tag === 'section' || tag === 'article' || tag === 'li' || tag === 'aside') {
    if (plain(/^(fixed|absolute|sticky)$/)) return null;
    if (plain(/^(rounded|rounded-.+)$/) && plain(/^border$/) && (has(PADDED) || (has(/^px-[3-6]$/) && has(/^py-/)))) return plain(TONE) || plain(/^border-dashed$/) ? 'note' : 'panel';
    if (plain(/^grid$/) && plain(/^grid-cols-[2-4]$/)) return 'grid';
  }
  return null;
}

/** फ़ाइल में हर टैग पर data-part; पंक्तियाँ नहीं बदलतीं, इसलिए त्रुटि की जगह भी वही रहती है */
export function tagParts(code: string): { code: string; count: Partial<Record<Part, number>> } {
  const marks: [number, Part][] = [];
  const walk = (node: unknown, inTabs: boolean): void => {
    if (Array.isArray(node)) { for (const x of node) walk(x, inTabs); return; }
    if (!isNode(node)) return;
    let inside = inTabs;
    if (node.type === 'JSXElement') {
      const open = node.openingElement as Node;
      const name = open.name as Node;
      const attrs = new Map<string, string>();
      let cls = '';
      for (const a of open.attributes as Node[]) {
        if (a.type !== 'JSXAttribute') continue;
        const key = (a.name as Node).name as string;
        const text = words(a.value).join(' ');
        attrs.set(key, text);
        if (key === 'className') cls = text;
      }
      if (name.type === 'JSXIdentifier' && /^[a-z]/.test(name.name as string)) {
        const part = attrs.has('data-part') ? null : partOf({ tag: name.name as string, cls, attrs, inTabs });
        if (part) marks.push([name.end, part]);
        if (attrs.get('role') === 'tablist') inside = true;
      }
    }
    for (const [key, value] of Object.entries(node)) if (key !== 'type' && typeof value === 'object') walk(value, inside);
  };
  walk(parseAst(code, { lang: 'tsx' }), false);
  const count: Partial<Record<Part, number>> = {};
  let out = code;
  for (const [at, part] of marks.sort((a, b) => b[0] - a[0])) {
    out = `${out.slice(0, at)} data-part="${part}"${out.slice(at)}`;
    count[part] = (count[part] ?? 0) + 1;
  }
  return { code: out, count };
}

/** इन फ़ोल्डरों के हिस्से थीम खुद बनाती है, या हर थीम में एक जैसे रहते हैं */
const OWN = /src\/components\/(gold|look|universe|sky)\//;
export const takesParts = (file: string): boolean => /src\/components\/.+\.tsx$/.test(file.replace(/\\/g, '/')) && !OWN.test(file.replace(/\\/g, '/'));

/** vite.config.ts के लिए */
export const themeParts = () => ({
  name: 'theme-parts',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    return takesParts(id.split('?')[0]) ? { code: tagParts(code).code, map: null } : null;
  },
});
