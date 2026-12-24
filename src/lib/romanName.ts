/**
 * हिंदी में लिखा नाम रोमन में। अंक ज्योतिष की तालिका रोमन अक्षरों की है,
 * इसलिए 'विमल' और 'Vimal' का नामांक एक ही आना चाहिए।
 */
const VOWELS: Record<string, string> = {
  अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e',
};
const SIGNS: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
};
const CONSONANTS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h', ळ: 'l',
};
const NUKTA: Record<string, string> = { ज: 'z', फ: 'f', ड: 'd', ढ: 'dh', क: 'q', ख: 'kh', ग: 'g' };

export function romanName(name: string): string {
  return name
    .normalize('NFD')
    .split(/(\s+)/)
    .map((word) => (/[\u0900-\u097f]/.test(word) ? romanWord(word) : word))
    .join('');
}

function romanWord(word: string): string {
  // हर अक्षर: व्यंजन + स्वर; 'a*' यानी छिपा हुआ अ, जो बोलने में कभी गिर जाता है
  const units: { c: string; v: string; hidden: boolean; nasal: string }[] = [];
  const chars = [...word];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (CONSONANTS[ch]) {
      let c = CONSONANTS[ch];
      if (chars[i + 1] === '\u093c') {
        c = NUKTA[ch] ?? c;
        i++;
      }
      if (ch === 'ज' && chars[i + 1] === '\u094d' && chars[i + 2] === 'ञ') {
        c = 'gy';
        i += 2;
      }
      const next = chars[i + 1];
      if (next === '\u094d') {
        units.push({ c, v: '', hidden: false, nasal: '' });
        i++;
      } else if (next && SIGNS[next]) {
        units.push({ c, v: SIGNS[next], hidden: false, nasal: '' });
        i++;
      } else units.push({ c, v: 'a', hidden: true, nasal: '' });
    } else if (VOWELS[ch]) units.push({ c: '', v: VOWELS[ch], hidden: false, nasal: '' });
    else if (ch === '\u0902' || ch === '\u0901') {
      if (units.length) units[units.length - 1].nasal = 'n';
    } else if (/[a-z]/i.test(ch)) units.push({ c: ch.toLowerCase(), v: '', hidden: false, nasal: '' });
  }
  // आख़िरी छिपा अ नहीं बोला जाता (विमल = vimal); संयुक्त अक्षर के बाद रहता है (कृष्ण = krishna)
  const last = units.length - 1;
  if (last > 0 && units[last].hidden && !units[last].nasal && units[last - 1].v !== '') units[last].v = '';
  // बीच का छिपा अ: स्वर + व्यंजन + अ + व्यंजन + स्वर (सपना = sapna)
  for (let i = last - 1; i > 0; i--) {
    const next = units[i + 1];
    if (units[i].hidden && !units[i].nasal && units[i - 1].v !== '' && next.v !== '' && next.c && !next.hidden) units[i].v = '';
  }
  return units.map((u) => u.c + u.v + u.nasal).join('');
}
