import { emitLocalMutation } from './cloudSyncService';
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
}

const RITUCHARYA_TABLE: Record<string, RitucharyaProfile> = {
  vasanta: {
    key: 'vasanta',
    rituHi: 'वसंत ऋतु',
    rituEn: 'Vasanta (Spring)',
    doshaFocusHi: 'कफ संतुलन · हल्कापन व स्फूर्ति',
    doshaFocusEn: 'Kapha Balancing · Lightness & Renewal',
    rasaFavorHi: 'तिक्त (कड़वा), कटु व कषाय रस',
    rasaFavorEn: 'Bitter, Pungent & Astringent tastes',
    dietCuesHi: [
      'ताज़ा, हल्का व सुपाच्य भोजन (मूंग, जौ, हरी सब्ज़ियाँ) चुनें।',
      'अत्यधिक मीठे, भारी व ठंडे खाद्य पदार्थों से संयम रखें।',
    ],
    dietCuesEn: [
      'Favor light, warm, easily digestible meals (moong, barley, seasonal greens).',
      'Limit heavy, overly sweet, or chilled foods in the morning.',
    ],
    lifestyleCuesHi: [
      'प्रातः तेज चलना, सूर्य नमस्कार और भस्त्रिका/कपालभाति का सौम्य अभ्यास करें।',
      'दिन में सोने से बचें ताकि आलस्य न बढ़े।',
    ],
    lifestyleCuesEn: [
      'Start mornings with brisk walking, Surya Namaskar, and energizing breathwork.',
      'Avoid daytime naps to keep midday clarity crisp.',
    ],
  },
  grishma: {
    key: 'grishma',
    rituHi: 'ग्रीष्म ऋतु',
    rituEn: 'Grishma (Summer)',
    doshaFocusHi: 'पित्त शमन · शीतलता व जलयोजन',
    doshaFocusEn: 'Pitta Cooling · Hydration & Calm',
    rasaFavorHi: 'मधुर व शीतल (प्राकृतिक मीठास)',
    rasaFavorEn: 'Naturally Sweet & Cooling foods',
    dietCuesHi: [
      'नारियल जल, छाछ, खीरा, सत्तू व मौसमी रसीले फल लें।',
      'तीखे, अधिक तले व अत्यधिक खट्टे भोजन को कम करें।',
    ],
    dietCuesEn: [
      'Include cooling hydration like coconut water, buttermilk, cucumber, and seasonal fruit.',
      'Dial back excess spice, fried items, and sour fermented foods.',
    ],
    lifestyleCuesHi: [
      'प्रातः शीतली/चंद्रभेदी प्राणायाम और सांध्य में शांत सैर अपनाएँ।',
      'दोपहर की तेज धूप में भारी शारीरिक श्रम से बचें।',
    ],
    lifestyleCuesEn: [
      'Practice cooling pranayama in the morning and calm evening walks.',
      'Avoid intense exertion under harsh midday heat.',
    ],
  },
  varsha: {
    key: 'varsha',
    rituHi: 'वर्षा ऋतु',
    rituEn: 'Varsha (Monsoon)',
    doshaFocusHi: 'वात संतुलन · जठराग्नि संरक्षण',
    doshaFocusEn: 'Vata Grounding · Digestive Warmth',
    rasaFavorHi: 'अम्ल, लवण व मधुर (हल्का उष्ण)',
    rasaFavorEn: 'Warm Sour, Salty & Lightly Sweet',
    dietCuesHi: [
      'गर्म सूप, अदरक-तुलसी जल, ताज़ा पका हल्का भोजन और पुराना अनाज लें।',
      'कच्ची पत्तेदार सब्जियाँ व बासी भोजन टालें।',
    ],
    dietCuesEn: [
      'Prefer freshly cooked warm meals, ginger-tulsi tea, and comforting light broths.',
      'Avoid stale, cold, or overly raw salads during damp weather.',
    ],
    lifestyleCuesHi: [
      'नियमित भोजन समय रखें और स्थान को सूखा व स्वच्छ रखें।',
      'संध्या को हल्का प्राणायाम व सूक्ष्म व्यायाम करें।',
    ],
    lifestyleCuesEn: [
      'Keep meal timings predictable to steady digestion.',
      'Favor indoor mobility, gentle stretches, and calm breathwork.',
    ],
  },
  sharad: {
    key: 'sharad',
    rituHi: 'शरद ऋतु',
    rituEn: 'Sharad (Autumn)',
    doshaFocusHi: 'पित्त प्रशमन · मन की निर्मलता',
    doshaFocusEn: 'Pitta Pacifying · Clear Equanimity',
    rasaFavorHi: 'मधुर, तिक्त व कषाय',
    rasaFavorEn: 'Sweet, Bitter & Astringent',
    dietCuesHi: [
      'आंवला, लौकी, अनार, देसी घी की संतुलित मात्रा व सादा सात्त्विक अन्न लें।',
      'अति मिर्च-मसाले व देर रात के भारी भोजन से बचें।',
    ],
    dietCuesEn: [
      'Enjoy amla, bottle gourd, pomegranate, modest ghee, and clean sattvic grains.',
      'Minimize fiery spices and late-night heavy dinners.',
    ],
    lifestyleCuesHi: [
      'शरद की चंद्र-रोशनी में १५ मिनट शांत टहलना व ध्यान अत्यंत लाभकारी है।',
      'संवाद में मधुरता और क्रोध पर संयम रखें।',
    ],
    lifestyleCuesEn: [
      'Take a quiet 15-minute evening walk under soft moonlight to unwind.',
      'Keep communication measured and avoid reactive debate.',
    ],
  },
  hemanta: {
    key: 'hemanta',
    rituHi: 'हेमंत ऋतु',
    rituEn: 'Hemanta (Early Winter)',
    doshaFocusHi: 'वात-अग्नि पोषण · बल व स्थिरता',
    doshaFocusEn: 'Nourishing Agni · Strength & Grounding',
    rasaFavorHi: 'मधुर, अम्ल व लवण (स्निग्ध)',
    rasaFavorEn: 'Nourishing Sweet, Sour & Warmly Spiced',
    dietCuesHi: [
      'तिल, बादाम, गुड़, गर्म दूध, दालें व पौष्टिक गर्म भोजन लें।',
      'सुबह खाली पेट बहुत ठंडा पानी या अत्यधिक उपवास टालें।',
    ],
    dietCuesEn: [
      'Include sesame, soaked nuts, jaggery, warm soups, and hearty whole grains.',
      'Avoid icy drinks and overly dry or skipped meals.',
    ],
    lifestyleCuesHi: [
      'अभ्यंग (तिल तेल मालिश), प्रातः धूप सेवन और नियमित बलवर्धक व्यायाम करें।',
      'गर्म वस्त्र व नियमित निद्रा का पालन करें।',
    ],
    lifestyleCuesEn: [
      'Practice warm sesame oil self-massage (Abhyanga) and morning sunlight exposure.',
      'Keep a steady sleep window and stay warmly layered.',
    ],
  },
  shishira: {
    key: 'shishira',
    rituHi: 'शिशिर ऋतु',
    rituEn: 'Shishira (Late Winter)',
    doshaFocusHi: 'वात-कफ रक्षा · ऊष्मा व संकल्प',
    doshaFocusEn: 'Warmth & Resilience · Steady Routine',
    rasaFavorHi: 'मधुर, अम्ल व उष्ण कटु',
    rasaFavorEn: 'Warming Sweet, Sour & Mild Spice',
    dietCuesHi: [
      'अदरक, हल्दी, तिल, खिचड़ी व गर्म पेय शरीर की ऊष्मा बनाए रखते हैं।',
      'अत्यधिक रूखे व फ्रिज से निकाले ठंडे पदार्थ टालें।',
    ],
    dietCuesEn: [
      'Ginger, turmeric, sesame, warm khichdi, and herbal infusions support inner warmth.',
      'Avoid refrigerated drinks and excessively dry snacks.',
    ],
    lifestyleCuesHi: [
      'प्रातः सूर्योदय के बाद हल्का योग-व्यायाम और रात्रि में जल्दी विश्राम करें।',
      'भीतर के शांत स्वाध्याय व संकल्प के लिए उत्तम समय है।',
    ],
    lifestyleCuesEn: [
      'Exercise gently after sunrise and wind down early in the evening.',
      'Use crisp mornings for focused study and steady contemplation.',
    ],
  },
};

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
}

export function buildDinacharyaTimeline(panchang: PanchangData): DinacharyaBlock[] {
  const sr = panchang.sunriseMinutes;
  const noon = panchang.solarNoonMinutes;
  const ss = panchang.sunsetMinutes;

  return [
    {
      id: 'brahma-wake',
      timeRange: `${formatTimeShortHi(sr - 96)} – ${formatTimeShortHi(sr - 36)}`,
      titleHi: 'ब्राह्म मुहूर्त जागरण व स्मरण',
      titleEn: 'Brahma Muhurta Wake & Stillness',
      guidanceHi: 'गुनगुना जल, ५ मिनट धीमा प्राणायाम और आज का एक शांत संकल्प।',
      guidanceEn: 'Warm water, 5 minutes of calm breathing, and setting one clear daily intention.',
    },
    {
      id: 'pratah-surya',
      timeRange: `${formatTimeShortHi(sr)} – ${formatTimeShortHi(sr + 75)}`,
      titleHi: 'प्रातः सूर्य दर्शन व गति',
      titleEn: 'Morning Sunlight & Movement',
      guidanceHi: 'सूर्योदय के प्रकाश में टहलना या हल्का योग-अभ्यास ताकि दिन भर ऊर्जा स्थिर रहे।',
      guidanceEn: 'Brief walk or gentle yoga in morning light to anchor circadian energy.',
    },
    {
      id: 'purvahna-focus',
      timeRange: `${formatTimeShortHi(sr + 90)} – ${formatTimeShortHi(noon - 45)}`,
      titleHi: 'पूर्वाह्न एकाग्र कर्म काल',
      titleEn: 'Morning Deep Work Block',
      guidanceHi: 'मस्तिष्क सर्वाधिक स्पष्ट रहता है — मुख्य चिंतन, अध्ययन व निर्णय कार्य पूर्ण करें।',
      guidanceEn: 'Peak mental clarity window — tackle analytical work, writing, or decisions.',
    },
    {
      id: 'madhyahna-meal',
      timeRange: `${formatTimeShortHi(noon - 30)} – ${formatTimeShortHi(noon + 60)}`,
      titleHi: 'मध्याह्न मुख्य भोजन (तीव्र अग्नि)',
      titleEn: 'Midday Main Meal (Peak Agni)',
      guidanceHi: 'सूर्य मध्याह्न के निकट पाचन सर्वाधिक सबल होता है; मुख्य संतुलित भोजन इस समय लें।',
      guidanceEn: 'Digestive fire peaks near solar noon; enjoy your primary balanced meal calmly.',
    },
    {
      id: 'sayam-sandhya',
      timeRange: `${formatTimeShortHi(ss - 30)} – ${formatTimeShortHi(ss + 45)}`,
      titleHi: 'सायं संध्या व मानसिक विश्राम',
      titleEn: 'Evening Transition & Wind-Down',
      guidanceHi: 'सूर्यास्त पर कार्य विराम लें, हल्का टहलें और संध्या दीप/मौन का अभ्यास करें।',
      guidanceEn: 'Step away from intense work at sunset; take a brief stroll or quiet pause.',
    },
    {
      id: 'ratri-rest',
      timeRange: `${formatTimeShortHi(ss + 165)} – ${formatTimeShortHi(ss + 225)}`,
      titleHi: 'रात्रि हल्का आहार व निद्रा तैयारी',
      titleEn: 'Early Rest & Digital Sunset',
      guidanceHi: 'सूर्यास्त के २–३ घंटे बाद स्क्रीन कम करें और गहरी निद्रा हेतु शांत वातावरण रखें।',
      guidanceEn: 'Dim screens 2.5–3 hours post-sunset to support restorative deep sleep.',
    },
  ];
}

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
