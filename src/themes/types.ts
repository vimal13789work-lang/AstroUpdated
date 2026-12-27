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
  header: ['top', 'cells', 'center', 'bottom', 'paper', 'story'],
  /** टैब: नीचे भरी, तैरती, खाने, गोले, ऊपर, किनारे पर, एक गोल बटन, जवाब की गोलियाँ, मेहराब */
  menu: ['block', 'float', 'cells', 'orbs', 'tabs', 'side', 'fab', 'chips', 'arches'],
  /** पहले पन्ने पर सबसे ऊपर क्या */
  home: ['wheel', 'stars', 'boxes', 'orb', 'line', 'leaf', 'story', 'ticket', 'board', 'mosaic', 'chat', 'window'],
  /** डिब्बे: घेरा, सटे खाने, गोल, बाईं रेखा, छपी तालिका, भरा पोस्टर, फटा टिकट, पट्टी, नरम, बातचीत का बुलबुला, मेहराब */
  box: ['card', 'cell', 'pill', 'rail', 'ruled', 'poster', 'ticket', 'slat', 'soft', 'bubble', 'arch'],
  /** विद्याओं के बटन */
  tile: ['row', 'cell', 'circle', 'line', 'ruled', 'poster', 'mosaic', 'chip', 'arch'],
  /** मुहूर्त की सूची */
  time: ['rows', 'grid', 'rings', 'gantt', 'table', 'stubs', 'board', 'cards'],
  /** तिथि, नक्षत्र जैसे पाँच अंग */
  facts: ['rows', 'grid', 'bubbles', 'gantt', 'table'],
  /** अच्छा और संभलकर */
  result: ['rows', 'cells', 'bubbles', 'rail', 'poster'],
  /** राशि का बड़ा निशान (कुंडली) */
  stage: ['wheel', 'square', 'orb', 'strip', 'frame', 'poster', 'arch'],
  /** डिब्बों के शीर्षक: सादे, नीचे रेखा, बीच में, भरी पट्टी, बड़े, टूटी रेखा */
  title: ['plain', 'rule', 'center', 'sign', 'huge', 'dash'],
  /** बटन: थीम के कोने, सीधे, गोली, रेखा, कुंजी */
  button: ['round', 'square', 'pill', 'line', 'key'],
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
  arch: { header: 'paper', menu: 'arches', tile: 'arch', time: 'cards', facts: 'table', result: 'cells', stage: 'arch', title: 'center', button: 'round', tabs: 'under' },
};
type Brief<I extends string> = { id: I } & Pick<Look, 'hi' | 'en' | 'noteHi' | 'noteEn' | 'colors' | 'radius' | 'box' | 'home'> & Partial<Look>;
/** छोटी सी थीम को पूरी थीम बनाना */
export const defineLook = <const I extends string>(brief: Brief<I>): Look & { id: I } => ({ heading: 'sans', space: 'tight', ...KIT[brief.box], ...brief });

/** इन पन्नों का ढाँचा हर थीम में एक ही रहता है, सिर्फ़ रंग बदलता है: My Universe, टैरो के पत्ते, पाठ पढ़ने का पन्ना */
export const menuFor = (look: Look, page: string | null): Look['menu'] => (page === 'universe' && !['block', 'float', 'cells'].includes(look.menu) ? 'block' : look.menu);
