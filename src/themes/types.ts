/** एक थीम = एक Look: पन्ने का ढाँचा, और उसके अपने रंग। रंग अलग से भी चुने जा सकते हैं (colors.ts), हर थीम पर हर रंग।
    बाकी सब looks.ts और index.css (html[data-look="studio"]) करते हैं। */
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
export interface Look {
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
  /* ---- एलिमेंट के ग्रुप: थीम सिर्फ़ बताती है कौन सा रूप लेना है ---- */
  /** ऊपर की पट्टी: सादी, खानों में, बीच में, नीचे, छपे पन्ने जैसी, बड़े अक्षरों में */
  header: 'top' | 'cells' | 'center' | 'bottom' | 'paper' | 'story';
  /** टैब: नीचे भरी, नीचे तैरती, नीचे खाने, गोले, ऊपर, किनारे पर, एक गोल बटन */
  menu: 'block' | 'float' | 'cells' | 'orbs' | 'tabs' | 'side' | 'fab';
  /** पहले पन्ने पर सबसे ऊपर क्या */
  home: 'wheel' | 'stars' | 'boxes' | 'orb' | 'line' | 'leaf' | 'story';
  /** डिब्बे: घेरा, सटे खाने, गोल, बाईं रेखा, छपी तालिका, भरा पोस्टर */
  box: 'card' | 'cell' | 'pill' | 'rail' | 'ruled' | 'poster';
  /** विद्याओं के बटन */
  tile: 'row' | 'cell' | 'circle' | 'line' | 'ruled' | 'poster';
  /** मुहूर्त की सूची */
  time: 'rows' | 'grid' | 'rings' | 'gantt' | 'table';
  /** तिथि, नक्षत्र जैसे पाँच अंग */
  facts: 'rows' | 'grid' | 'bubbles' | 'gantt' | 'table';
  /** अच्छा और संभलकर */
  result: 'rows' | 'cells' | 'bubbles' | 'rail' | 'poster';
  /** राशि का बड़ा निशान (मैं, पूछें) */
  stage: 'wheel' | 'square' | 'orb' | 'strip' | 'frame' | 'poster';
}
/** इन पन्नों का ढाँचा हर थीम में एक ही रहता है, सिर्फ़ रंग बदलता है: My Universe, 3D खगोल, टैरो के पत्ते, पाठ पढ़ने का पन्ना */
export const menuFor = (look: Look, page: string | null): Look['menu'] => (page === 'universe' && !['block', 'float', 'cells'].includes(look.menu) ? 'block' : look.menu);
