/** ग्रह, नक्षत्र और राशि के अलावा जो छू सकते हैं: नाम वाले तारे, सप्तर्षि, दूर की चीज़ें, यूरेनस-नेपच्यून और 88 तारामंडल। जगह d3-celestial से। */
import raw from '../../data/constellations.json';
import type { V3 } from '../../lib/pointSky';
import { equatorial } from '../../lib/universe';

export interface Thing {
  id: string; hi: string; en: string; kind: 'star' | 'rishi' | 'deep' | 'far' | 'group';
  /** J2000; यूरेनस-नेपच्यून का हर पल अलग, इसलिए शून्य */
  v: V3 | null; mag: number;
  /** इसी नाम का नक्षत्र भी है: दोनों नाम एक साथ न लिखें */
  nak?: boolean;
  textHi: string; textEn: string;
}
const s = (id: string, hi: string, en: string, ra: number, de: number, mag: number, textHi: string, textEn: string, more: Partial<Thing> = {}): Thing => ({ id, hi, en, kind: 'star', v: equatorial(ra, de), mag, textHi, textEn, ...more });
const light = (hi: string, en: string): [string, string] => [`रोशनी को यहाँ तक आने में लगभग ${hi} साल लगते हैं।`, `Its light takes about ${en} years to reach us.`];
const plus = ([a, b]: [string, string], hi: string, en: string): [string, string] => [`${hi} ${a}`, `${en} ${b}`];
const rishi = { kind: 'rishi' as const };

export const THINGS: readonly Thing[] = [
  s('sirius', 'लुब्धक', 'Sirius', 101.29, -16.72, -1.44, ...plus(light('साढ़े 8', '8.6'), 'रात के आसमान का सबसे चमकीला तारा।', 'The brightest star of the night sky.')),
  s('canopus', 'अगस्त्य', 'Canopus', 95.99, -52.7, -0.62, ...plus(light('310', '310'), 'दूसरा सबसे चमकीला तारा। दक्षिण में नीचे दिखता है; उत्तर भारत से सर्दियों में थोड़ी देर ही।', 'The second brightest star, low in the south; from north India only for a while in winter.')),
  s('arcturus', 'स्वाति तारा', 'Arcturus', 213.92, 19.18, -0.05, ...plus(light('37', '37'), 'नारंगी रंग का विशाल तारा, उत्तरी आधे आसमान में सबसे चमकीला।', 'An orange giant, the brightest star of the northern half of the sky.'), { nak: true }),
  s('vega', 'अभिजित', 'Vega', 279.23, 38.78, 0.03, ...plus(light('25', '25'), 'नीला-सफ़ेद तारा। लगभग 12,000 साल बाद ध्रुव तारे की जगह यही होगा।', 'A blue-white star. In about 12,000 years it will be the pole star.')),
  s('capella', 'ब्रह्महृदय', 'Capella', 79.17, 46, 0.08, ...plus(light('43', '43'), 'एक दिखता है, पर असल में चार तारों का परिवार है।', 'It looks like one star but is a family of four.')),
  s('rigel', 'राइजेल', 'Rigel', 78.63, -8.2, 0.18, ...plus(light('860', '860'), 'ओरायन का पैर। सूरज से हज़ारों गुना ज़्यादा चमकीला नीला तारा।', 'The foot of Orion, a blue star many thousand times brighter than the Sun.')),
  s('procyon', 'प्रश्वा', 'Procyon', 114.83, 5.23, 0.4, ...plus(light('साढ़े 11', '11.5'), 'लुब्धक से थोड़ा पहले उगता है।', 'It rises a little before Sirius.')),
  s('betelgeuse', 'आर्द्रा तारा', 'Betelgeuse', 88.79, 7.41, 0.45, ...plus(light('600', '600'), 'लाल महादानव। सूरज की जगह होता तो मंगल तक सब इसके अंदर होता।', 'A red supergiant. In the Sun’s place it would swallow everything out to Mars.'), { nak: true }),
  s('altair', 'श्रवण तारा', 'Altair', 297.7, 8.87, 0.76, ...plus(light('17', '17'), 'इतना तेज़ घूमता है कि बीच से फूला हुआ है।', 'It spins so fast that it bulges at the middle.'), { nak: true }),
  s('aldebaran', 'रोहिणी तारा', 'Aldebaran', 68.98, 16.51, 0.87, ...plus(light('65', '65'), 'वृषभ की लाल आँख।', 'The red eye of the bull.'), { nak: true }),
  s('spica', 'चित्रा तारा', 'Spica', 201.3, -11.16, 0.98, ...plus(light('250', '250'), 'लाहिरी अयनांश इसी तारे से जुड़ा है, यानी निरयण राशि चक्र की नींव।', 'The Lahiri ayanamsa is tied to this star, so the sidereal zodiac rests on it.'), { nak: true }),
  s('antares', 'ज्येष्ठा तारा', 'Antares', 247.35, -26.43, 1.06, ...plus(light('550', '550'), 'वृश्चिक का लाल दिल। अक्सर मंगल समझ लिया जाता है।', 'The red heart of the scorpion, often mistaken for Mars.'), { nak: true }),
  s('pollux', 'पुनर्वसु (पोलक्स)', 'Pollux', 116.33, 28.03, 1.16, ...plus(light('34', '34'), 'जुड़वाँ तारों में ज़्यादा चमकीला।', 'The brighter of the twins.'), { nak: true }),
  s('castor', 'पुनर्वसु (कैस्टर)', 'Castor', 113.65, 31.89, 1.58, ...plus(light('51', '51'), 'असल में छह तारों का परिवार।', 'Really a family of six stars.'), { nak: true }),
  s('fomalhaut', 'फ़ोमलहॉट', 'Fomalhaut', 344.41, -29.62, 1.17, ...plus(light('25', '25'), 'सर्दियों की शाम दक्षिण में अकेला चमकता तारा।', 'A lone bright star in the south on winter evenings.')),
  s('deneb', 'डेनेब', 'Deneb', 310.36, 45.28, 1.25, 'हंस की पूँछ। बहुत दूर है, 1,500 प्रकाश वर्ष से भी ज़्यादा; ठीक दूरी पर वैज्ञानिक एकमत नहीं।', 'The tail of the swan. It is over 1,500 light years away; the exact distance is still debated.'),
  s('regulus', 'मघा तारा', 'Regulus', 152.09, 11.97, 1.36, ...plus(light('79', '79'), 'सिंह का दिल, सूरज के रास्ते के लगभग ठीक ऊपर।', 'The heart of the lion, almost exactly on the Sun’s path.'), { nak: true }),
  s('alphacen', 'अल्फ़ा सेंटॉरी', 'Alpha Centauri', 219.9, -60.83, -0.27, 'सूरज के बाद सबसे पास का तारा परिवार। रोशनी को सवा 4 साल से थोड़ा ज़्यादा लगता है। दक्षिण भारत से नीचे दिखता है।', 'The nearest star system after the Sun, a little over 4 light years away. Seen low from south India.'),
  s('achernar', 'अचरनार', 'Achernar', 24.43, -57.24, 0.45, ...plus(light('140', '140'), 'यमुना तारामंडल का आख़िरी तारा, दक्षिण में बहुत नीचे।', 'The end of the river Eridanus, very low in the south.')),
  s('algol', 'अलगोल', 'Algol', 47.04, 40.96, 2.09, ...plus(light('90', '90'), 'हर 2 दिन 21 घंटे में कुछ घंटों के लिए धुंधला पड़ता है, क्योंकि साथी तारा सामने आ जाता है।', 'It fades for a few hours every 2 days 21 hours, when its partner passes in front.')),
  s('polaris', 'ध्रुव तारा', 'Polaris', 37.95, 89.26, 1.97, ...plus(light('430', '430'), 'हमेशा उत्तर में, लगभग एक ही जगह। जितनी इसकी ऊँचाई, उतना ही आपका अक्षांश।', 'Always north, almost fixed. Its height is about the same as your latitude.')),
  s('dubhe', 'क्रतु', 'Dubhe', 165.93, 61.75, 1.81, 'सप्तर्षि का पहला तारा। पुलह से क्रतु की सीध में पाँच गुना आगे ध्रुव तारा है।', 'First of the Saptarshi. The line from Merak to Dubhe, five times on, reaches the pole star.', rishi),
  s('merak', 'पुलह', 'Merak', 165.46, 56.38, 2.34, ...plus(light('80', '80'), 'ध्रुव की ओर इशारा करने वाले दो तारों में से एक।', 'One of the two pointers to the pole star.'), rishi),
  s('phecda', 'पुलस्त्य', 'Phecda', 178.46, 53.69, 2.41, ...light('83', '83'), rishi),
  s('megrez', 'अत्रि', 'Megrez', 183.86, 57.03, 3.32, ...plus(light('80', '80'), 'सातों में सबसे धुंधला।', 'The faintest of the seven.'), rishi),
  s('alioth', 'अंगिरा', 'Alioth', 193.51, 55.96, 1.76, ...plus(light('83', '83'), 'सातों में सबसे चमकीला।', 'The brightest of the seven.'), rishi),
  s('mizar', 'वसिष्ठ', 'Mizar', 200.98, 54.93, 2.23, ...plus(light('80', '80'), 'इसके ठीक पास छोटा तारा अरुन्धती है; अच्छी आँख से दोनों अलग दिखते हैं।', 'Right beside it is the small star Arundhati (Alcor); good eyes can split the two.'), rishi),
  s('alkaid', 'मरीचि', 'Alkaid', 206.89, 49.31, 1.85, ...plus(light('100', '100'), 'सप्तर्षि की पूँछ का सिरा।', 'The tip of the tail.'), rishi),
  s('andromeda', 'एंड्रोमेडा आकाशगंगा', 'Andromeda Galaxy', 10.68, 41.27, 3.4, 'आँख से दिखने वाली सबसे दूर की चीज़ों में से एक: लगभग 25 लाख प्रकाश वर्ष। अँधेरी जगह से धुंधला धब्बा दिखता है, पर यह हमारी जैसी पूरी आकाशगंगा है।', 'One of the farthest things the eye can see, about 2.5 million light years away. A faint smudge from a dark place, but a whole galaxy like ours.', { kind: 'deep' }),
  s('pleiades', 'कृत्तिका तारा-गुच्छ', 'Pleiades', 56.75, 24.12, 1.6, ...plus(light('440', '440'), 'एक साथ जन्मे हज़ार से ज़्यादा तारे; आँख से 6 या 7 दिखते हैं।', 'Over a thousand stars born together; the eye sees six or seven.'), { kind: 'deep', nak: true }),
  s('orionneb', 'ओरायन नीहारिका', 'Orion Nebula', 83.82, -5.39, 4, ...plus(light('1,340', '1,340'), 'गैस का बादल जहाँ नए तारे बन रहे हैं। ओरायन की तलवार में धुंधला सा।', 'A gas cloud where new stars are forming, a haze in Orion’s sword.'), { kind: 'deep' }),
  { id: 'uranus', hi: 'यूरेनस', en: 'Uranus', kind: 'far', v: null, mag: 5.7, textHi: 'लेटकर घूमने वाला ठंडा ग्रह। सूरज का एक चक्कर 84 साल में। इसका फल यहाँ नहीं देते, क्योंकि नौ ग्रहों में यह नहीं है।', textEn: 'A cold planet that spins on its side and circles the Sun in 84 years. No reading is given, as it is not one of the nine grahas.' },
  { id: 'neptune', hi: 'नेपच्यून', en: 'Neptune', kind: 'far', v: null, mag: 7.8, textHi: 'सबसे दूर का ग्रह, बिना दूरबीन नहीं दिखता। सूरज का एक चक्कर 165 साल में। इसका फल यहाँ नहीं देते, क्योंकि नौ ग्रहों में यह नहीं है।', textEn: 'The farthest planet, not visible without a telescope. It circles the Sun in 165 years. No reading is given, as it is not one of the nine grahas.' },
];
export const RISHI = ['dubhe', 'merak', 'phecda', 'megrez', 'alioth', 'mizar', 'alkaid'] as const;

export interface Group { id: string; hi: string; en: string; v: V3; rank: number; lines: V3[][] }
export const GROUPS: readonly Group[] = (raw as [string, string, string, number, number, number, number[][][]][]).map(([id, hi, en, ra, de, rank, lines]) => ({ id: `c:${id}`, hi, en, v: equatorial(ra, de), rank, lines: lines.map((l) => l.map(([a, b]) => equatorial(a, b))) }));

const byId = new Map<string, Thing>([
  ...THINGS.map((t) => [t.id, t] as const),
  ...GROUPS.map((g) => [g.id, { id: g.id, hi: g.hi, en: g.en, kind: 'group' as const, v: g.v, mag: 9, textHi: `आसमान के 88 माने हुए तारामंडलों में से एक${g.en === g.hi ? '' : `, अंग्रेज़ी में ${g.en}`}।`, textEn: 'One of the 88 official constellations.' }] as const),
]);
export const thing = (id: string): Thing => byId.get(id)!;
export const isThing = (id: string): boolean => byId.has(id);

/** खोज के लिए एक जैसा रूप: नुक़्ता, चंद्रबिंदु और छोटे-बड़े अक्षर का फ़र्क नहीं */
export const plain = (t: string) => t.normalize('NFD').replace(/[\u093c\u0300-\u036f]/g, '').replace(/ँ/g, 'ं').replace(/ी/g, 'ि').replace(/ू/g, 'ु').replace(/[\s\-_.()’']/g, '').toLowerCase();
