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
  /** पहला पन्ना: राशि चक्र, या तारों वाला नमस्ते */
  home: 'wheel' | 'stars';
  /** नीचे के टैब: पूरी पट्टी, या तैरती हुई */
  dock: 'block' | 'float';
}
