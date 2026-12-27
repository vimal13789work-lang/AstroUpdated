/** परतों की एक ही सूची: नाम, पक्का रंग, मतलब, क्रम, गाढ़ापन और तैयार नज़ारे। पट्टी, सूची, रंग-सूची और "यह क्या है" सब यहीं से। */
import type { LayerId, Layers } from './draw';

export type StripId = Exclude<LayerId, 'red' | 'mark' | 'auto'>;
export interface LayerInfo { id: StripId; hi: string; en: string; color: string; /** आसमान में सच में है या गिनती से बनी रेखा */ real: 'real' | 'calc' | 'aid'; textHi: string; textEn: string; /** रंग-सूची की अलग-अलग पंक्तियाँ */ keys?: [string, string, string][] }
export const LAYERS: readonly LayerInfo[] = [
  { id: 'planets', hi: 'ग्रह', en: 'Planets', color: '#FFFFFF', real: 'real', textHi: 'सूरज, चाँद और ग्रह, अपनी इसी समय की असली जगह पर। टूटे गोले वाले राहु-केतु आँख से नहीं दिखते।', textEn: 'The Sun, Moon and planets where they really are now. Rahu and Ketu, drawn with broken circles, cannot be seen.' },
  { id: 'naks', hi: 'नक्षत्र', en: 'Nakshatras', color: '#FFE6A8', real: 'real', textHi: 'चाँद के रास्ते के 27 तारा-समूह, अपने चिह्न के साथ।', textEn: 'The 27 star groups along the Moon’s path, with their symbols.', keys: [['#FFC93C', 'चमकता पीला: आपका जन्म नक्षत्र', 'Bright yellow: your birth nakshatra']] },
  { id: 'rashi', hi: 'राशि', en: 'Signs', color: '#8FE3DC', real: 'calc', textHi: 'सूरज का सालाना रास्ता और उस पर 12 बराबर हिस्से। हर हिस्सा एक राशि है।', textEn: 'The Sun’s yearly path, cut into 12 equal parts. Each part is a sign.', keys: [['#C99A2E', 'पतली पीली रेखा: राशि चक्र', 'Thin yellow line: the zodiac']] },
  { id: 'stars', hi: 'तारों के नाम', en: 'Star names', color: '#9FE0C4', real: 'real', textHi: 'चमकीले तारे, सप्तर्षि, ध्रुव तारा और दूर की आकाशगंगा के नाम।', textEn: 'Names of bright stars, the Saptarshi, the pole star and far galaxies.' },
  { id: 'lines', hi: 'तारामंडल', en: 'Constellations', color: '#78AAEB', real: 'aid', textHi: 'दुनिया भर में माने हुए 88 तारामंडल। तारे असली हैं, रेखाएँ पहचान के लिए।', textEn: 'The 88 official constellations. The stars are real; the lines help you spot them.' },
  { id: 'me', hi: 'मेरी कुंडली', en: 'My chart', color: '#FF9FC0', real: 'calc', textHi: 'आपके जन्म के ग्रह और दशा, आज के आसमान पर।', textEn: 'Your birth planets and dasha, over today’s sky.', keys: [['#FF9FC0', 'खोखला गोला: जन्म का ग्रह', 'Hollow circle: a birth planet'], ['#FF8FB1', 'गुलाबी हीरा: अभी उगता लग्न', 'Pink diamond: the rising degree'], ['#FF9FC0', 'ग्रह के चारों ओर घेरा: दशा', 'Ring round a planet: its dasha'], ['#5BE0A0', 'हरा, पीला, लाल टुकड़ा: आज का चंद्रबल और ताराबल', 'Green, yellow or red band: today’s Moon and star strength']] },
  { id: 'house', hi: 'भाव', en: 'Houses', color: '#CDB4FF', real: 'calc', textHi: 'कुंडली के 12 घर, आसमान पर बँटे हुए। पहला भाव आपके लग्न से।', textEn: 'The 12 houses of the chart laid on the sky, counted from your lagna.' },
  { id: 'panch', hi: 'पंचांग', en: 'Panchang', color: '#7BE0A8', real: 'calc', textHi: 'आज की तिथि, राहु काल, अभिजीत और होरा, आसमान में कहाँ हैं।', textEn: 'Where today’s tithi, Rahu Kaal, Abhijit and hora lie in the sky.', keys: [['#7BE0A8', 'टूटी हरी रेखा: सूरज से चाँद तक, यानी तिथि', 'Dotted green line: Sun to Moon, the tithi'], ['#FF6B5E', 'लाल हिस्सा: राहु काल में सूरज', 'Red part: the Sun during Rahu Kaal'], ['#5BE0A0', 'मोटा हरा हिस्सा: अभिजीत मुहूर्त', 'Thick green part: Abhijit Muhurat'], ['#7BE0A8', 'ग्रह के चारों ओर हरा घेरा: अभी की होरा', 'Green ring: the planet of this hora']] },
  { id: 'year', hi: 'साल का सूरज', en: 'Sun’s year', color: '#FFB35C', real: 'calc', textHi: 'साल के सबसे लंबे, बराबर और सबसे छोटे दिन पर सूरज का रास्ता।', textEn: 'The Sun’s path on the longest, equal and shortest days of the year.' },
  { id: 'names', hi: 'नाम', en: 'Names', color: '#E8ECFA', real: 'aid', textHi: 'हर चीज़ के पास उसका नाम।', textEn: 'A name beside everything.' },
  { id: 'light', hi: 'उजाला', en: 'Daylight', color: '#8FC3F2', real: 'real', textHi: 'दिन और शाम का असली रंग। बंद रखें तो दिन में भी तारे दिखते हैं।', textEn: 'The real colour of day and dusk. Keep it off to see stars even by day.' },
  { id: 'grid', hi: 'जाली', en: 'Grid', color: '#F0AE84', real: 'aid', textHi: 'ऊँचाई और दिशा नापने की रेखाएँ, अंशों में।', textEn: 'Lines to measure height and direction, in degrees.' },
  { id: 'ground', hi: 'ज़मीन', en: 'Ground', color: '#7F8AA8', real: 'aid', textHi: 'क्षितिज और ज़मीन। बंद करें तो पैरों के नीचे का आसमान भी दिखेगा।', textEn: 'The horizon and ground. Turn it off to see the sky under your feet.' },
];
export const STRIP_IDS: readonly StripId[] = LAYERS.map((l) => l.id);
export const info = (id: StripId): LayerInfo => LAYERS.find((l) => l.id === id)!;
/** भीड़ इन्हीं से होती है */
const CROWD: readonly StripId[] = ['planets', 'naks', 'rashi', 'stars', 'lines', 'me', 'house', 'panch', 'year', 'grid'];
export const crowd = (l: Layers): StripId[] => CROWD.filter((id) => l[id]);

/* ---- तैयार नज़ारे ---- */
export type Power = Partial<Record<LayerId, number>>;
export const POWERS = [0.35, 0.65, 1] as const;
export interface Look { layers: Layers; power: Power; kids: boolean }
export interface View { id: string; hi: string; en: string; textHi: string; textEn: string; on: StripId[]; kids?: boolean }
export const VIEWS: readonly View[] = [
  { id: 'simple', hi: 'सादा आसमान', en: 'Simple sky', textHi: 'सिर्फ़ ग्रह और बड़े तारे', textEn: 'Planets and bright stars only', on: ['planets', 'stars', 'names', 'ground'] },
  { id: 'planets', hi: 'सिर्फ़ ग्रह', en: 'Planets only', textHi: 'बाकी सब साफ़', textEn: 'Everything else cleared', on: ['planets', 'names', 'ground'] },
  { id: 'naks', hi: 'नक्षत्र सीखें', en: 'Learn nakshatras', textHi: '27 नक्षत्र और उनके चिह्न', textEn: 'The 27 nakshatras and their symbols', on: ['naks', 'names', 'ground'] },
  { id: 'chart', hi: 'मेरी कुंडली', en: 'My chart', textHi: 'जन्म के ग्रह, भाव और दशा', textEn: 'Birth planets, houses and dasha', on: ['planets', 'rashi', 'me', 'house', 'names', 'ground'] },
  { id: 'today', hi: 'आज का पंचांग', en: 'Today’s panchang', textHi: 'तिथि, राहु काल और होरा', textEn: 'Tithi, Rahu Kaal and hora', on: ['planets', 'naks', 'panch', 'names', 'ground', 'light'] },
  { id: 'lines', hi: 'तारामंडल', en: 'Constellations', textHi: '88 तारामंडल और तारों के नाम', textEn: 'The 88 constellations and star names', on: ['lines', 'stars', 'names', 'ground'] },
  { id: 'kids', hi: 'बच्चों वाला', en: 'For children', textHi: 'बड़े चित्र, कम नाम', textEn: 'Big pictures, few names', on: ['planets', 'naks', 'names', 'ground'], kids: true },
];
export function layersOf(on: readonly StripId[], old: Layers): Layers {
  const next = { ...old };
  for (const id of STRIP_IDS) next[id] = on.includes(id);
  return next;
}
/** अभी कौन सा नज़ारा चालू है */
export const matchView = (l: Look, all: readonly Pick<View, 'id' | 'on' | 'kids'>[]): string | null => all.find((v) => !!v.kids === l.kids && STRIP_IDS.every((id) => l.layers[id] === v.on.includes(id)))?.id ?? null;
/** समय के हिसाब से: रात में ग्रह, दिन में पंचांग, शाम-सुबह सादा */
export const goodNow = (sunAlt: number): string => (sunAlt < -10 ? 'planets' : sunAlt > 6 ? 'today' : 'simple');

/* ---- फ़ोन पर याद ---- */
export interface OwnView { id: string; name: string; on: StripId[]; power: Power; kids: boolean }
export interface LookPrefs { order: StripId[]; favs: StripId[]; power: Power; kids: boolean; views: OwnView[]; hidden: boolean; learned: string[]; easy: boolean }
const KEY = 'astropi_universe_look_v1';
const ids = (v: unknown): StripId[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is StripId => STRIP_IDS.includes(x as StripId)))] : []);
const powers = (v: unknown): Power => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, n]) => STRIP_IDS.includes(k as StripId) && (POWERS as readonly unknown[]).includes(n)));
export function readLook(raw: string | null): LookPrefs {
  let v: Record<string, unknown> = {};
  try { const p: unknown = JSON.parse(raw ?? '{}'); if (p && typeof p === 'object' && !Array.isArray(p)) v = p as Record<string, unknown>; } catch { /* नया शुरू */ }
  const order = ids(v.order);
  return {
    // बाद में जुड़ी परतें भी सूची में आ जाएँ
    order: [...order, ...STRIP_IDS.filter((id) => !order.includes(id))],
    favs: ids(v.favs), power: powers(v.power), kids: v.kids === true, hidden: v.hidden === true, easy: v.easy !== false,
    learned: Array.isArray(v.learned) ? v.learned.filter((x): x is string => typeof x === 'string') : [],
    views: Array.isArray(v.views) ? v.views.flatMap((q: Record<string, unknown> | null) => (q && typeof q.id === 'string' && typeof q.name === 'string' ? [{ id: q.id, name: q.name, on: ids(q.on), power: powers(q.power), kids: q.kids === true }] : [])).slice(0, 12) : [],
  };
}
export const loadLook = (): LookPrefs => { try { return readLook(localStorage.getItem(KEY)); } catch { return readLook(null); } };
export const saveLook = (p: LookPrefs) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* जगह नहीं */ } };
/** पसंदीदा पहले, फिर अपना क्रम */
export const stripOrder = (p: Pick<LookPrefs, 'order' | 'favs'>): StripId[] => [...p.order.filter((id) => p.favs.includes(id)), ...p.order.filter((id) => !p.favs.includes(id))];
export function moveId(order: readonly StripId[], id: StripId, by: -1 | 1): StripId[] {
  const next = [...order];
  const i = next.indexOf(id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= next.length) return next;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/* ---- रेखा या निशान छूने पर मतलब ---- */
export interface What { hi: string; en: string; textHi: string; textEn: string; layer: StripId | null; real: LayerInfo['real'] }
const w = (layer: StripId | null, real: What['real'], hi: string, en: string, textHi: string, textEn: string): What => ({ layer, real, hi, en, textHi, textEn });
export const WHAT = {
  zodiac: w('rashi', 'calc', 'राशि चक्र की रेखा', 'The zodiac line', 'सूरज साल भर इसी रास्ते पर चलता है। चाँद और सारे ग्रह भी इसी के आसपास रहते हैं।', 'The Sun travels this path through the year. The Moon and planets stay close to it.'),
  edge: w('rashi', 'calc', 'राशि की सीमा', 'Edge of a sign', 'यहाँ एक राशि ख़त्म होती है और अगली शुरू। हर राशि 30° की है।', 'One sign ends here and the next begins. Each sign is 30° wide.'),
  grid: w('grid', 'aid', 'ऊँचाई-दिशा की जाली', 'Height and direction grid', 'आड़ी रेखा ऊँचाई बताती है, खड़ी रेखा दिशा।', 'Level lines show height, upright lines show direction.'),
  group: w('lines', 'aid', 'तारामंडल की रेखा', 'Constellation line', 'तारों को जोड़कर बनी आकृति, ताकि पहचान आसान हो।', 'Lines that join stars into a shape, so you can spot it.'),
  rishi: w('stars', 'aid', 'सप्तर्षि', 'Saptarshi', 'सात चमकीले तारे। आगे के दो तारों की सीध में ध्रुव तारा मिलता है, जो हमेशा उत्तर में है।', 'Seven bright stars. The front two point to the pole star, which is always north.'),
  house: w('house', 'calc', 'भाव की रेखा', 'House line', 'कुंडली का एक घर यहाँ ख़त्म होता है और अगला शुरू।', 'One house of the chart ends here and the next begins.'),
  natal: w('me', 'calc', 'आपके जन्म का ग्रह', 'Your birth planet', 'आपके जन्म के समय वह ग्रह यहाँ था। अभी वह कहीं और हो सकता है।', 'This planet stood here when you were born. It may be elsewhere now.'),
  lagna: w('me', 'calc', 'लग्न', 'Lagna', 'राशि चक्र का वह बिंदु जो अभी पूरब में उग रहा है। लगभग हर 2 घंटे में राशि बदलती है।', 'The point of the zodiac rising in the east now. Its sign changes about every 2 hours.'),
  dasha: w('me', 'calc', 'दशा का घेरा', 'Dasha ring', 'आपके जीवन में अभी इसी ग्रह का समय चल रहा है।', 'This planet’s period is running in your life now.'),
  power: w('me', 'calc', 'आज का चंद्रबल और ताराबल', 'Today’s Moon and star strength', 'चाँद आज जहाँ है, वह जगह आपके लिए कैसी है: हरा अच्छा, पीला सामान्य, लाल कमज़ोर।', 'How the Moon’s place today is for you: green good, yellow neutral, red weak.'),
  near: w('me', 'calc', 'जन्म के ग्रह के पास', 'Close to a birth planet', 'आज का ग्रह आपके जन्म वाले ग्रह के 2° के अंदर है।', 'Today’s planet is within 2° of a birth planet.'),
  tithi: w('panch', 'calc', 'तिथि', 'Tithi', 'सूरज से चाँद तक की दूरी। हर 12° पर नई तिथि।', 'The gap from the Sun to the Moon. A new tithi starts every 12°.'),
  sunday: w('panch', 'calc', 'आज सूरज का रास्ता', 'The Sun’s path today', 'सूरज आज यहीं से उगकर यहीं डूबता है।', 'Today the Sun rises and sets along this line.'),
  rahu: w('panch', 'calc', 'राहु काल', 'Rahu Kaal', 'राहु काल के समय सूरज इस लाल हिस्से में होता है।', 'The Sun is on this red part during Rahu Kaal.'),
  abhijit: w('panch', 'calc', 'अभिजीत मुहूर्त', 'Abhijit Muhurat', 'दोपहर के आसपास, जब सूरज सबसे ऊपर होता है।', 'Around noon, when the Sun is highest.'),
  hora: w('panch', 'calc', 'होरा', 'Hora', 'इस घंटे का स्वामी यह ग्रह है।', 'This planet rules the present hour.'),
  year: w('year', 'calc', 'साल के खास दिन का रास्ता', 'Path on a key day', 'गर्मी में सूरज ऊँचा और देर तक, सर्दी में नीचा और कम देर रहता है।', 'The Sun runs high and long in summer, low and short in winter.'),
  trail: w(null, 'calc', 'ग्रह की चाल', 'The planet’s trail', 'पिछले दिनों में ग्रह यहाँ-यहाँ था। नीला सीधी चाल, नारंगी उल्टी (वक्री)।', 'Where the planet has been. Blue is forward, orange is backward (retrograde).'),
  sankranti: w(null, 'calc', 'संक्रांति की रेखा', 'Sankranti line', 'सूरज यह रेखा पार करते ही नई राशि में पहुँचता है।', 'The Sun enters a new sign as it crosses this line.'),
  looks: w(null, 'calc', 'दृष्टि', 'Drishti', 'चुना हुआ ग्रह इन राशियों को देख रहा है।', 'The chosen planet looks at these signs.'),
  path: w(null, 'calc', 'आज का रास्ता', 'Path today', 'चुना हुआ ग्रह उगने से डूबने तक इस रास्ते पर चलेगा।', 'The chosen planet moves along this from rise to set.'),
  meteor: w(null, 'aid', 'उल्का की दिशा', 'Meteor directions', 'उल्काएँ इसी बीच वाली जगह से निकलती लगती हैं। रेखाएँ चित्र हैं।', 'Meteors seem to fly out from the middle spot. The streaks are drawn.'),
} as const satisfies Record<string, What>;
export type WhatId = keyof typeof WHAT;

export interface Trace { what: WhatId; pts: [number, number][] }
/** छूने की जगह के सबसे पास की रेखा, reach पिक्सेल के अंदर */
export function nearestTrace(list: readonly Trace[], x: number, y: number, reach: number): WhatId | null {
  let best: { d: number; what: WhatId } | null = null;
  for (const { what, pts } of list)
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1] ?? pts[i];
      const len = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = len ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / len)) : 0;
      const d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
      if (d <= reach && (!best || d < best.d)) best = { d, what };
    }
  return best?.what ?? null;
}

/* ---- कठिन शब्द ---- */
export interface Word { id: string; hi: string; en: string; textHi: string; textEn: string }
const word = (id: string, hi: string, en: string, textHi: string, textEn: string): Word => ({ id, hi, en, textHi, textEn });
export const WORDS: readonly Word[] = [
  word('lagna', 'लग्न', 'Lagna', WHAT.lagna.textHi, WHAT.lagna.textEn),
  word('house', 'भाव', 'House', 'कुंडली के 12 घर। हर घर जीवन का एक हिस्सा, जैसे पैसा, घर या काम।', 'The 12 houses of a chart. Each stands for a part of life, such as money, home or work.'),
  word('retro', 'वक्री', 'Retrograde', 'ग्रह पीछे चलता दिखता है। असल में पृथ्वी उससे आगे निकल रही होती है, जैसे तेज़ गाड़ी से दूसरी गाड़ी पीछे जाती लगे।', 'The planet seems to move backward. Really the Earth is overtaking it, as a slower car seems to slip back.'),
  word('combust', 'अस्त', 'Combust', 'ग्रह सूरज के इतने पास है कि उसकी चमक में छिप जाता है।', 'The planet is so near the Sun that its glare hides it.'),
  word('drishti', 'दृष्टि', 'Drishti', 'ग्रह जिस राशि को "देखता" है। हर ग्रह अपने से सातवीं राशि को देखता है; मंगल, बृहस्पति और शनि दो-दो और को।', 'The signs a planet “looks at”. Every planet looks at the 7th from itself; Mars, Jupiter and Saturn at two more each.'),
  word('karak', 'कारक', 'Stands for', 'जिन बातों का संकेत उस ग्रह से लिया जाता है।', 'The matters that are read from that planet.'),
  word('nak', 'नक्षत्र', 'Nakshatra', 'राशि चक्र के 27 बराबर हिस्से, हर एक 13° 20′ का। चाँद लगभग हर दिन अगले में जाता है।', 'The zodiac in 27 equal parts of 13° 20′. The Moon moves to the next about once a day.'),
  word('pada', 'चरण', 'Pada', 'एक नक्षत्र के चार बराबर हिस्से।', 'One of the four equal parts of a nakshatra.'),
  word('dasha', 'दशा', 'Dasha', 'जीवन का समय ग्रहों में बँटा माना जाता है। अभी जिसकी बारी है, वह महादशा; उसके अंदर की छोटी बारी अंतर्दशा।', 'Life is divided into planet periods. The main one now is the mahadasha; the smaller one inside is the antardasha.'),
  word('gochar', 'गोचर', 'Transit', 'ग्रह अभी जहाँ चल रहे हैं।', 'Where the planets are moving now.'),
  word('tithi', 'तिथि', 'Tithi', WHAT.tithi.textHi, WHAT.tithi.textEn),
  word('hora', 'होरा', 'Hora', 'दिन और रात के 12-12 हिस्से; हर हिस्से का स्वामी एक ग्रह।', 'Day and night in 12 parts each; every part has a ruling planet.'),
  word('lord', 'स्वामी', 'Lord', 'वह ग्रह जो उस राशि या नक्षत्र का मालिक माना जाता है।', 'The planet said to own that sign or nakshatra.'),
  word('gana', 'गण, नाड़ी', 'Gana, nadi', 'नक्षत्रों के समूह। कुंडली मिलान में काम आते हैं।', 'Groups of nakshatras, used when matching charts.'),
  word('alt', 'ऊँचाई', 'Height', 'ज़मीन की सीध से कितना ऊपर। 0° ज़मीन की सीध, 90° ठीक सिर के ऊपर।', 'How far above level ground. 0° is level, 90° is overhead.'),
];
const ALSO: Record<string, string> = { चाल: 'retro', Motion: 'retro', 'चारों चरण': 'pada', 'Four padas': 'pada', 'Looks at': 'drishti' };
/** कार्ड की पंक्ति के नाम से शब्द */
export const wordFor = (label: string): Word | null => WORDS.find((q) => q.hi === label || q.en === label || q.id === ALSO[label]) ?? null;
