import { emitLocalMutation } from './syncEvents';
import type { PanchangData } from './vedicPanchang';
import { formatTimeShortHi } from './vedicPanchang';
import type { KundaliData } from './vedicKundali';

export interface RitucharyaProfile {
  key: string;
  rituHi: string;
  rituEn: string;
  doshaFocusHi: string;
  doshaFocusEn: string;
  rasaFavorHi: string;
  rasaFavorEn: string;
  dietCuesHi: string[];
  dietCuesEn: string[];
  lifestyleCuesHi: string[];
  lifestyleCuesEn: string[];
  /** अष्टाङ्गहृदय, सूत्रस्थान */
  verse: string;
}

/** अष्टाङ्गहृदय, सूत्रस्थान 3 (डॉ. आर. विद्यानाथ का संस्करण)। शराब, मांस और पंचकर्म वाली बातें नहीं लीं। */
const RITUCHARYA_TABLE: Record<string, RitucharyaProfile> = {
  vasanta: {
    key: 'vasanta',
    rituHi: 'वसंत ऋतु',
    rituEn: 'Vasanta (Spring)',
    doshaFocusHi: 'जाड़े में जमा कफ पिघलता है और पाचन घटता है।',
    doshaFocusEn: 'Kapha gathered in winter melts and digestion falls.',
    rasaFavorHi: 'तिक्त, कटु और कषाय',
    rasaFavorEn: 'Bitter, pungent and astringent',
    dietCuesHi: ['हल्का और रूखा भोजन: पुराना जौ, गेहूँ और शहद।', 'भारी, ठंडा, चिकना, मीठा और खट्टा न लें।'],
    dietCuesEn: ['Light, dry food: old barley, wheat and honey.', 'Avoid heavy, cold, oily, sweet and sour food.'],
    lifestyleCuesHi: ['व्यायाम करें और सूखे चूर्ण से उबटन लगाएँ।', 'दोपहर बाग़ में, मित्रों की अच्छी बातचीत में बिताएँ।', 'दिन में न सोएँ।'],
    lifestyleCuesEn: ['Exercise, and rub the body with dry powders.', 'Spend the afternoon in a garden, in good talk with friends.', 'Do not sleep in the day.'],
    verse: '3.18-26',
  },
  grishma: {
    key: 'grishma',
    rituHi: 'ग्रीष्म ऋतु',
    rituEn: 'Grishma (Summer)',
    doshaFocusHi: 'कफ घटता है और वात बढ़ता है।',
    doshaFocusEn: 'Kapha falls and Vata rises.',
    rasaFavorHi: 'मधुर',
    rasaFavorEn: 'Sweet',
    dietCuesHi: ['मीठा, हल्का, चिकना, ठंडा और पतला भोजन; चावल और चीनी वाला पतला सत्तू।', 'नमकीन, तीखा और खट्टा कम करें।'],
    dietCuesEn: ['Sweet, light, unctuous, cool and liquid food; rice, and thin flour drink with sugar.', 'Cut salty, pungent and sour food.'],
    lifestyleCuesHi: ['व्यायाम और धूप से बचें।', 'ठंडे पानी से नहाएँ, हल्के कपड़े पहनें, चंदन लगाएँ।', 'दोपहर ठंडी जगह और रात खुली छत पर।'],
    lifestyleCuesEn: ['Avoid exercise and sun.', 'Bathe in cool water, wear light clothes, apply sandal paste.', 'Noon in a cool place, night on an open terrace.'],
    verse: '3.26-41',
  },
  varsha: {
    key: 'varsha',
    rituHi: 'वर्षा ऋतु',
    rituEn: 'Varsha (Monsoon)',
    doshaFocusHi: 'पाचन कमज़ोर रहता है और तीनों दोष बिगड़ते हैं।',
    doshaFocusEn: 'Digestion is weak and all three doshas are disturbed.',
    rasaFavorHi: 'मधुर, अम्ल और लवण',
    rasaFavorEn: 'Sweet, sour and salty',
    dietCuesHi: ['पुराना अनाज: जौ, गेहूँ, चावल; खाने में शहद।', 'उबला हुआ पानी पिएँ; नदी का पानी न पिएँ।', 'जिस दिन सूरज बिल्कुल न दिखे: खट्टा, नमकीन और चिकना, पर सूखा भोजन।'],
    dietCuesEn: ['Old grain: barley, wheat, rice; honey with food.', 'Drink boiled water; not river water.', 'On a day with no sun: sour, salty and oily but dry food.'],
    lifestyleCuesHi: ['नंगे पैर न चलें; सूखी, सीलन से दूर जगह रहें।', 'दिन की नींद, ज़्यादा मेहनत और धूप से बचें।'],
    lifestyleCuesEn: ['Do not walk barefoot; live in a dry place.', 'Avoid day sleep, hard labour and sun.'],
    verse: '3.42-48',
  },
  sharad: {
    key: 'sharad',
    rituHi: 'शरद ऋतु',
    rituEn: 'Sharad (Autumn)',
    doshaFocusHi: 'बरसात में जमा पित्त धूप से भड़कता है।',
    doshaFocusEn: 'Pitta gathered in the rains flares up in the sun.',
    rasaFavorHi: 'तिक्त, मधुर और कषाय',
    rasaFavorEn: 'Bitter, sweet and astringent',
    dietCuesHi: ['भूख लगने पर हल्का भोजन: चावल, मूँग, चीनी, आँवला, परवल, शहद।', 'दही, तेल और क्षार ज़्यादा न लें।'],
    dietCuesEn: ['Light food when hungry: rice, moong, sugar, amla, pointed gourd, honey.', 'Do not take much curd, oil or alkali.'],
    lifestyleCuesHi: ['शाम चाँदनी में बिताएँ।', 'ओस, धूप, दिन की नींद और पूरब की हवा से बचें।'],
    lifestyleCuesEn: ['Spend the evening in moonlight.', 'Avoid dew, sun, day sleep and the east wind.'],
    verse: '3.49-54',
  },
  hemanta: {
    key: 'hemanta',
    rituHi: 'हेमंत ऋतु',
    rituEn: 'Hemanta (Early Winter)',
    doshaFocusHi: 'ठंड से पाचन की आग तेज़ होती है; भारी भोजन भी पचता है।',
    doshaFocusEn: 'Cold makes the digestive fire strong; even heavy food is digested.',
    rasaFavorHi: 'मधुर, अम्ल और लवण',
    rasaFavorEn: 'Sweet, sour and salty',
    dietCuesHi: ['चिकना, मीठा, खट्टा, नमकीन; गेहूँ, उड़द, गन्ने और दूध की चीज़ें, नया चावल, तिल का तेल।', 'भूखे न रहें।'],
    dietCuesEn: ['Oily, sweet, sour, salty; wheat, urad, cane and milk foods, new rice, sesame oil.', 'Do not stay hungry.'],
    lifestyleCuesHi: ['रोज़ तेल मालिश, सिर पर भी; आधी ताकत तक व्यायाम।', 'गुनगुना पानी, धूप, गर्म कपड़े और जूते।'],
    lifestyleCuesEn: ['Daily oil massage, head too; exercise to half your strength.', 'Warm water, sunshine, warm clothes and footwear.'],
    verse: '3.7-16',
  },
  shishira: {
    key: 'shishira',
    rituHi: 'शिशिर ऋतु',
    rituEn: 'Shishira (Late Winter)',
    doshaFocusHi: 'ठंड और बढ़ती है; नियम हेमंत वाले ही, और कड़ाई से।',
    doshaFocusEn: 'The cold grows; the rules of Hemanta apply, more strictly.',
    rasaFavorHi: 'मधुर, अम्ल और लवण',
    rasaFavorEn: 'Sweet, sour and salty',
    dietCuesHi: ['चिकना, मीठा, खट्टा, नमकीन; गेहूँ, उड़द, गन्ने और दूध की चीज़ें, नया चावल, तिल का तेल।', 'भूखे न रहें।'],
    dietCuesEn: ['Oily, sweet, sour, salty; wheat, urad, cane and milk foods, new rice, sesame oil.', 'Do not stay hungry.'],
    lifestyleCuesHi: ['रोज़ तेल मालिश, सिर पर भी; आधी ताकत तक व्यायाम।', 'गुनगुना पानी, धूप, गर्म कपड़े और जूते।'],
    lifestyleCuesEn: ['Daily oil massage, head too; exercise to half your strength.', 'Warm water, sunshine, warm clothes and footwear.'],
    verse: '3.17',
  },
};

const MONTH_RITU: [RegExp, string][] = [
  [/चैत्र|वैशाख/, 'वसंत'], [/ज्येष्ठ|आषाढ/, 'ग्रीष्म'], [/श्रावण|भाद्रपद/, 'वर्षा'], [/आश्विन|कार्तिक/, 'शरद'], [/मार्गशीर्ष|पौष/, 'हेमंत'], [/माघ|फाल्गुन/, 'शिशिर'],
];
/** अष्टाङ्गहृदय 3.1-2: माघ से दो-दो महीने की ऋतु। पंचांग की ऋतु सूर्य की सायन राशि से है, इसलिए कुछ दिन अलग हो सकती है */
export const ritucharyaForMonth = (monthHi: string): RitucharyaProfile => resolveRitucharya(MONTH_RITU.find(([re]) => re.test(monthHi))?.[1] ?? 'शिशिर');

export function resolveRitucharya(rituHi: string): RitucharyaProfile {
  if (rituHi.includes('वसंत')) return RITUCHARYA_TABLE.vasanta;
  if (rituHi.includes('ग्रीष्म')) return RITUCHARYA_TABLE.grishma;
  if (rituHi.includes('वर्षा')) return RITUCHARYA_TABLE.varsha;
  if (rituHi.includes('शरद')) return RITUCHARYA_TABLE.sharad;
  if (rituHi.includes('हेमंत')) return RITUCHARYA_TABLE.hemanta;
  return RITUCHARYA_TABLE.shishira;
}

export interface DinacharyaBlock {
  id: string;
  timeRange: string;
  titleHi: string;
  titleEn: string;
  guidanceHi: string;
  guidanceEn: string;
  verse: string;
}

/** अष्टाङ्गहृदय, सूत्रस्थान 2। समय सिर्फ़ वहाँ, जहाँ ग्रंथ देता है। */
export function buildDinacharyaTimeline(panchang: PanchangData): DinacharyaBlock[] {
  const sr = panchang.sunriseMinutes;
  const ss = panchang.sunsetMinutes;

  return [
    { id: 'brahma-wake', timeRange: `${formatTimeShortHi(sr - 96)} – ${formatTimeShortHi(sr - 48)}`, titleHi: 'ब्रह्म मुहूर्त में उठें', titleEn: 'Wake in Brahma Muhurta', guidanceHi: 'स्वस्थ आदमी सूरज निकलने से 96 मिनट पहले वाले मुहूर्त में उठे। बीमार पर यह नियम नहीं है।', guidanceEn: 'A healthy person rises in the muhurta that begins 96 minutes before sunrise. The rule is not for the sick.', verse: '2.1' },
    { id: 'clean', timeRange: '', titleHi: 'शौच और दाँत', titleEn: 'Toilet and teeth', guidanceHi: 'शौच रोकें नहीं और ज़ोर न लगाएँ। सुबह और खाने के बाद दाँत साफ़ करें, मसूड़े न छिलें।', guidanceEn: 'Do not hold back or force. Clean the teeth in the morning and after meals without hurting the gums.', verse: '2.1-3' },
    { id: 'oil', timeRange: '', titleHi: 'तेल मालिश', titleEn: 'Oil massage', guidanceHi: 'रोज़ मालिश, ख़ासकर सिर, कान और पैर के तलवे में: थकान और बुढ़ापा दूर, नींद अच्छी। कफ का रोग या अपच हो तो नहीं।', guidanceEn: 'Daily massage, mainly the head, ears and soles: less fatigue and ageing, better sleep. Not with Kapha illness or indigestion.', verse: '2.8-9' },
    { id: 'exercise', timeRange: '', titleHi: 'व्यायाम', titleEn: 'Exercise', guidanceHi: 'शरीर हल्का और पाचन तेज़ होता है। जाड़े और वसंत में आधी ताकत तक, बाकी ऋतुओं में उससे भी कम। ज़्यादा व्यायाम नुकसान करता है।', guidanceEn: 'The body turns light and digestion strong. Up to half your strength in winter and spring, less in other seasons. Too much harms.', verse: '2.10-14' },
    { id: 'bath', timeRange: '', titleHi: 'स्नान', titleEn: 'Bath', guidanceHi: 'भूख, बल और उत्साह बढ़ता है; थकान, पसीना और खुजली जाती है। गर्म पानी सिर पर न डालें। खाने के तुरंत बाद न नहाएँ।', guidanceEn: 'It raises appetite, strength and zest, and removes fatigue, sweat and itching. No hot water on the head. Not right after a meal.', verse: '2.16-18' },
    { id: 'meal', timeRange: '', titleHi: 'भोजन', titleEn: 'Meals', guidanceHi: 'पिछला भोजन पच जाए तभी खाएँ; हितकर और नाप का।', guidanceEn: 'Eat only after the last meal is digested; wholesome and measured.', verse: '2.19' },
    { id: 'conduct', timeRange: '', titleHi: 'दिन भर का व्यवहार', titleEn: 'Conduct through the day', guidanceHi: 'हिंसा, चोरी, झूठ, चुगली, कड़वी बोली, जलन और बैर से बचें। समय पर, थोड़ा, सच्चा और मीठा बोलें। दुखी और ज़रूरतमंद की मदद करें।', guidanceEn: 'Avoid violence, theft, lies, slander, harsh words, envy and hatred. Speak on time, briefly, truly and sweetly. Help those in pain or need.', verse: '2.21-26' },
    { id: 'sandhya', timeRange: `${formatTimeShortHi(ss - 24)} – ${formatTimeShortHi(ss + 24)}`, titleHi: 'संध्या का समय', titleEn: 'Twilight', guidanceHi: 'संध्या में खाना, सोना और पढ़ना नहीं।', guidanceEn: 'No eating, sleeping or study at twilight.', verse: '2.42' },
    { id: 'review', timeRange: '', titleHi: 'दिन का हिसाब', titleEn: 'Look back at the day', guidanceHi: 'रोज़ सोचें कि आज का दिन कैसे बीता। जो ऐसा करता है उसे दुख नहीं घेरता।', guidanceEn: 'Each day, think of how the day was spent. Sorrow does not touch one who does this.', verse: '2.47' },
  ];
}

/** ऐप का अपना मेल (चन्द्र राशि के तत्व से आदत), सिर्फ़ "अनवेरिफ़ाइड" पॉपअप में */
export function getElementalChartCue(
  kundali: KundaliData
): { elementHi: string; elementEn: string; cueHi: string; cueEn: string } {
  const moonRashiIdx = kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 0;
  const mod = moonRashiIdx % 4;
  if (mod === 0) {
    return {
      elementHi: 'अग्नि तत्त्व प्रधान जन्म-चन्द्र (पित्त-तेजस् प्रकृति)',
      elementEn: 'Fire-Element Natal Moon (High Drive & Tejas)',
      cueHi: 'नियमित भोजन समय, पर्याप्त शीतल जल और क्रोध/जल्दबाज़ी से बचाव आपके लिए मुख्य संतुलन कुंजी है।',
      cueEn: 'Consistent meal times, cooling hydration, and unhurried pauses keep your drive steady.',
    };
  }
  if (mod === 1) {
    return {
      elementHi: 'पृथ्वी तत्त्व प्रधान जन्म-चन्द्र (कफ-स्थिर प्रकृति)',
      elementEn: 'Earth-Element Natal Moon (Steady & Grounded)',
      cueHi: 'प्रातःकालिक सक्रिय व्यायाम और हल्का ताज़ा भोजन आपकी स्फूर्ति व उत्साह को जागृत रखता है।',
      cueEn: 'Brisk morning movement and lighter warm meals keep your natural steadiness energized.',
    };
  }
  if (mod === 2) {
    return {
      elementHi: 'वायु तत्त्व प्रधान जन्म-चन्द्र (वात-चंचल प्रकृति)',
      elementEn: 'Air-Element Natal Moon (Quick Mind & Sensitive)',
      cueHi: 'निश्चित निद्रा समय, गर्म सुपाच्य भोजन और दिन में ५ मिनट मौन श्वास मन की चंचलता थामता है।',
      cueEn: 'Predictable sleep hours, warm grounding meals, and quiet breathwork calm mental chatter.',
    };
  }
  return {
    elementHi: 'जल तत्त्व प्रधान जन्म-चन्द्र (भाव-संवेदनशील प्रकृति)',
    elementEn: 'Water-Element Natal Moon (Empathic & Intuitive)',
    cueHi: 'भावनात्मक स्वच्छता, प्रातः सूर्य-प्रकाश और शाम को हल्की सैर आपके मन को निर्मल रखती है।',
    cueEn: 'Morning sunlight, emotional boundaries, and calm evening walks keep your mind clear.',
  };
}

const STORAGE_DINACHARYA_CHECKS_KEY = 'astropi_dinacharya_checks_v1';

export type DinacharyaCheckMap = Record<string, string[]>;

export function loadDinacharyaChecks(): DinacharyaCheckMap {
  try {
    const raw = localStorage.getItem(STORAGE_DINACHARYA_CHECKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as DinacharyaCheckMap) : {};
  } catch {
    return {};
  }
}

export function toggleDinacharyaCheck(
  map: DinacharyaCheckMap,
  dateKey: string,
  blockId: string
): DinacharyaCheckMap {
  const current = map[dateKey] ?? [];
  const nextList = current.includes(blockId)
    ? current.filter((x) => x !== blockId)
    : [...current, blockId];
  const nextMap: DinacharyaCheckMap = { ...map, [dateKey]: nextList };
  try {
    localStorage.setItem(STORAGE_DINACHARYA_CHECKS_KEY, JSON.stringify(nextMap));
    emitLocalMutation();
  } catch {
    // ignore
  }
  return nextMap;
}
