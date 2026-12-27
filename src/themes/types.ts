/** एक थीम = एक Look: पन्ने का ढाँचा, और उसके अपने रंग। रंग अलग से भी चुने जा सकते हैं (colors.ts), हर थीम पर हर रंग।
    बाकी सब looks.ts, css/parts.css और index.css (html[data-look="studio"]) करते हैं। नई थीम कैसे जोड़ें: README.md */
export interface LookColors {
  page: string;
  card: string;
  raised: string;
  line: string;
  text: string;
  dim: string;
  /** चुना हुआ टैब, मुख्य बटन, चक्र की रेखाएँ */
  accent: string;
  onAccent: string;
  good: string;
  bad: string;
}

/**
 * हर हिस्से के सारे रूप, एक ही जगह। थीम इन्हीं में से चुनती है; नया रूप चाहिए तो यहाँ नाम और उसका एक कोड।
 * tests/theme.test.ts जाँचता है कि हर नाम का कोड सच में है।
 */
export const FORMS = {
  /** ऊपर की पट्टी: सादी, खानों में, बीच में, नीचे, छपे पन्ने जैसी, बड़े अक्षरों में */
  header: ['top', 'cells', 'center', 'bottom', 'paper', 'story', 'line'],
  /** टैब: नीचे भरी, तैरती, खाने, गोले, ऊपर, किनारे पर, एक गोल बटन, जवाब की गोलियाँ, मेहराब */
  menu: ['block', 'float', 'cells', 'orbs', 'tabs', 'side', 'fab', 'chips', 'arches', 'swell', 'stops', 'grow', 'words', 'petals', 'dots'],
  /** पहले पन्ने पर सबसे ऊपर क्या */
  home: ['wheel', 'stars', 'boxes', 'orb', 'line', 'leaf', 'story', 'ticket', 'board', 'mosaic', 'chat', 'window', 'wave', 'watch', 'news', 'metro', 'deck', 'type', 'score', 'lotus', 'forecast', 'player'],
  /** डिब्बे: घेरा, सटे खाने, गोल, बाईं रेखा, छपी तालिका, भरा पोस्टर, फटा टिकट, पट्टी, नरम, बातचीत का बुलबुला, मेहराब */
  box: ['card', 'cell', 'pill', 'rail', 'ruled', 'poster', 'ticket', 'slat', 'soft', 'bubble', 'arch', 'swell', 'bezel', 'column', 'platform', 'stack', 'bare', 'band', 'petal', 'pane', 'track'],
  /** विद्याओं के बटन */
  tile: ['row', 'cell', 'circle', 'line', 'ruled', 'poster', 'mosaic', 'chip', 'arch', 'level', 'dial', 'index', 'sign', 'folder', 'words', 'block', 'petal', 'pane', 'album'],
  /** मुहूर्त की सूची */
  time: ['rows', 'grid', 'rings', 'gantt', 'table', 'stubs', 'board', 'cards', 'lanes', 'dials', 'brief', 'stops', 'deck', 'words', 'overs', 'petals', 'hours', 'queue'],
  /** तिथि, नक्षत्र जैसे पाँच अंग */
  facts: ['rows', 'grid', 'bubbles', 'gantt', 'table', 'levels', 'gauges', 'columns', 'stops', 'deck', 'words', 'stats', 'petals', 'panes', 'track'],
  /** अच्छा और संभलकर */
  result: ['rows', 'cells', 'bubbles', 'rail', 'poster', 'swell', 'columns', 'sign', 'words', 'band', 'petals', 'track'],
  /** राशि का बड़ा निशान (कुंडली) */
  stage: ['wheel', 'square', 'orb', 'strip', 'frame', 'poster', 'arch', 'bare', 'petal', 'album'],
  /** डिब्बों के शीर्षक: सादे, नीचे रेखा, बीच में, भरी पट्टी, बड़े, टूटी रेखा */
  title: ['plain', 'rule', 'center', 'sign', 'huge', 'dash', 'news', 'dot', 'band'],
  /** बटन: थीम के कोने, सीधे, गोली, रेखा, कुंजी */
  button: ['round', 'square', 'pill', 'line', 'key', 'leaf'],
  /** अंदर के टैब: भरे, सटे, नीचे रेखा, गोलियाँ */
  tabs: ['fill', 'join', 'under', 'pill'],
} as const;
export type Slot = keyof typeof FORMS;
export type Form<S extends Slot> = (typeof FORMS)[S][number];
export type Forms = { [S in Slot]: Form<S> };

export interface Look extends Forms {
  id: string;
  /** थीम का ढाँचा; रंग या कोने बदलने पर भी यही रहता है */
  base?: string;
  /** चुना हुआ रंग: own, kundali, colors.ts का नाम, या #RRGGBB */
  color?: string;
  hi: string;
  en: string;
  noteHi: string;
  noteEn: string;
  colors: LookColors;
  /** डिब्बे के कोने, px */
  radius: number;
  /** शीर्षक के अक्षर */
  heading: 'sans' | 'serif';
  /** tight = कम खाली जगह */
  space: 'tight' | 'normal';
  /** उजली थीम: सफ़ेद पन्ना, गहरे अक्षर */
  light?: boolean;
}

/** डिब्बे के साथ क्या जँचता है। थीम सिर्फ़ वही लिखे जो इससे अलग चाहिए। */
const KIT: Record<Form<'box'>, Omit<Forms, 'box' | 'home'>> = {
  card: { header: 'top', menu: 'block', tile: 'row', time: 'rows', facts: 'rows', result: 'rows', stage: 'wheel', title: 'plain', button: 'round', tabs: 'fill' },
  cell: { header: 'cells', menu: 'cells', tile: 'cell', time: 'grid', facts: 'grid', result: 'cells', stage: 'square', title: 'plain', button: 'square', tabs: 'join' },
  pill: { header: 'center', menu: 'orbs', tile: 'circle', time: 'rings', facts: 'bubbles', result: 'bubbles', stage: 'orb', title: 'center', button: 'pill', tabs: 'pill' },
  rail: { header: 'bottom', menu: 'tabs', tile: 'line', time: 'gantt', facts: 'gantt', result: 'rail', stage: 'strip', title: 'plain', button: 'line', tabs: 'under' },
  ruled: { header: 'paper', menu: 'side', tile: 'ruled', time: 'table', facts: 'table', result: 'rows', stage: 'frame', title: 'rule', button: 'square', tabs: 'join' },
  poster: { header: 'story', menu: 'fab', tile: 'poster', time: 'rows', facts: 'grid', result: 'poster', stage: 'poster', title: 'huge', button: 'pill', tabs: 'pill' },
  ticket: { header: 'top', menu: 'block', tile: 'row', time: 'stubs', facts: 'grid', result: 'cells', stage: 'strip', title: 'dash', button: 'round', tabs: 'fill' },
  slat: { header: 'cells', menu: 'cells', tile: 'line', time: 'board', facts: 'rows', result: 'rail', stage: 'square', title: 'sign', button: 'key', tabs: 'join' },
  soft: { header: 'center', menu: 'float', tile: 'mosaic', time: 'cards', facts: 'grid', result: 'bubbles', stage: 'poster', title: 'huge', button: 'pill', tabs: 'pill' },
  bubble: { header: 'top', menu: 'chips', tile: 'chip', time: 'rows', facts: 'rows', result: 'bubbles', stage: 'orb', title: 'plain', button: 'pill', tabs: 'pill' },
  swell: { header: 'story', menu: 'swell', tile: 'level', time: 'lanes', facts: 'levels', result: 'swell', stage: 'orb', title: 'plain', button: 'pill', tabs: 'pill' },
  bezel: { header: 'top', menu: 'float', tile: 'dial', time: 'dials', facts: 'gauges', result: 'cells', stage: 'orb', title: 'center', button: 'pill', tabs: 'pill' },
  column: { header: 'paper', menu: 'words', tile: 'index', time: 'brief', facts: 'columns', result: 'columns', stage: 'frame', title: 'news', button: 'square', tabs: 'under' },
  platform: { header: 'line', menu: 'stops', tile: 'sign', time: 'stops', facts: 'stops', result: 'sign', stage: 'strip', title: 'dot', button: 'round', tabs: 'join' },
  stack: { header: 'top', menu: 'grow', tile: 'folder', time: 'deck', facts: 'deck', result: 'poster', stage: 'poster', title: 'plain', button: 'round', tabs: 'fill' },
  bare: { header: 'story', menu: 'words', tile: 'words', time: 'words', facts: 'words', result: 'words', stage: 'bare', title: 'huge', button: 'line', tabs: 'under' },
  band: { header: 'cells', menu: 'cells', tile: 'block', time: 'overs', facts: 'stats', result: 'band', stage: 'square', title: 'band', button: 'round', tabs: 'join' },
  petal: { header: 'center', menu: 'petals', tile: 'petal', time: 'petals', facts: 'petals', result: 'petals', stage: 'petal', title: 'center', button: 'leaf', tabs: 'pill' },
  pane: { header: 'center', menu: 'float', tile: 'pane', time: 'hours', facts: 'panes', result: 'bubbles', stage: 'orb', title: 'plain', button: 'pill', tabs: 'pill' },
  track: { header: 'top', menu: 'dots', tile: 'album', time: 'queue', facts: 'track', result: 'track', stage: 'album', title: 'plain', button: 'pill', tabs: 'under' },
  arch: { header: 'paper', menu: 'arches', tile: 'arch', time: 'cards', facts: 'table', result: 'cells', stage: 'arch', title: 'center', button: 'round', tabs: 'under' },
};
type Brief<I extends string> = { id: I } & Pick<Look, 'hi' | 'en' | 'noteHi' | 'noteEn' | 'colors' | 'radius' | 'box' | 'home'> & Partial<Look>;
/** छोटी सी थीम को पूरी थीम बनाना */
export const defineLook = <const I extends string>(brief: Brief<I>): Look & { id: I } => ({ heading: 'sans', space: 'tight', ...KIT[brief.box], ...brief });

/** इन पन्नों का ढाँचा हर थीम में एक ही रहता है, सिर्फ़ रंग बदलता है: My Universe, टैरो के पत्ते, पाठ पढ़ने का पन्ना */
export const menuFor = (look: Look, page: string | null): Look['menu'] => (page === 'universe' && !['block', 'float', 'cells'].includes(look.menu) ? 'block' : look.menu);
