import { attachGhatiPlain, type PlainReading, withPlain } from './plainReading';
import { PanchangData, QualityLevel } from './vedicPanchang';

export interface VedicMuhurat30Item {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  index: number; // 1 to 30
  nameHi: string;
  nameEn: string;
  deityHi: string;
  deityEn: string;
  quality: QualityLevel;
  qualityLabelHi: string;
  qualityLabelEn: string;
  startMinutes: number;
  endMinutes: number;
  isDay: boolean;
  guidanceHi: string;
  guidanceEn: string;
}

export interface VedicGhatiClockState {
  // Ishta Kaal (इष्ट काल — elapsed time from local Sunrise)
  ishtaGhati: number;
  ishtaPala: number;
  ishtaVipala: number;
  ishtaTotalDecimalGhati: number;
  formattedIshtaHi: string;
  formattedIshtaEn: string;

  // Dina-Maan & Ratri-Maan (दिनमान व रात्रिमान in Ghati & Pal)
  dinamaanGhati: number;
  dinamaanPala: number;
  ratrimaanGhati: number;
  ratrimaanPala: number;

  // Active Muhurat among the 30 Muhurats of the full 60-Ghati cycle
  activeMuhurat: VedicMuhurat30Item;
  nextMuhurat: VedicMuhurat30Item | null;
  remainingMinutesInMuhurat: number;
  progressPercentInMuhurat: number;

  // Day/Night indicator
  isDaytime: boolean;
  activePrahar: number; // 1 to 8 (4 day prahars + 4 night prahars)
  praharNameHi: string;
  praharNameEn: string;

  // Full schedule of all 30 Muhurats for the selected date & location
  allMuhurats: VedicMuhurat30Item[];
}

const MUHURAT_30_DEFINITIONS: Array<{
  nameHi: string;
  nameEn: string;
  deityHi: string;
  deityEn: string;
  quality: QualityLevel;
  guidanceHi: string;
  guidanceEn: string;
}> = [
  // Day Muhurats 1-15 (from Sunrise to Sunset)
  {
    nameHi: 'रुद्र',
    nameEn: 'Rudra',
    deityHi: 'रुद्र (शिव)',
    deityEn: 'Rudra (Lord Shiva)',
    quality: 'ashubh',
    guidanceHi: 'उग्र स्वभाव, शांत साधना व शिव मंत्र जाप हेतु उपयुक्त। नए मांगलिक कार्य टालें।',
    guidanceEn: 'Fierce nature. Suitable for inward Shiva japa and meditation; defer auspicious beginnings.',
  },
  {
    nameHi: 'अहि',
    nameEn: 'Ahi (Sarpa)',
    deityHi: 'सर्प (नाग देवता)',
    deityEn: 'Serpent Deities',
    quality: 'ashubh',
    guidanceHi: 'सर्प मुहूर्त; कलह, विवाद व यात्रा से बचें। गुप्त साधना शुभ।',
    guidanceEn: 'Avoid disputes and journeys; good for secret research and spiritual purification.',
  },
  {
    nameHi: 'मित्र',
    nameEn: 'Mitra',
    deityHi: 'मित्र (सूर्य)',
    deityEn: 'Mitra (Solar Deity)',
    quality: 'shubh',
    guidanceHi: 'मित्रता, संधि, साझेदारी व नए अनुबंध करने हेतु अत्यंत मंगलकारी मुहूर्त।',
    guidanceEn: 'Highly auspicious for forging partnerships, friendships, and agreements.',
  },
  {
    nameHi: 'पितृ',
    nameEn: 'Pitru',
    deityHi: 'पितृगण',
    deityEn: 'Ancestral Spirits',
    quality: 'ashubh',
    guidanceHi: 'पितृ तर्पण व दान हेतु उत्तम; सांसारिक शुभ शुभारंभ टालें।',
    guidanceEn: 'Favorable for ancestral remembrance and charity; avoid worldly celebrations.',
  },
  {
    nameHi: 'वसु',
    nameEn: 'Vasu',
    deityHi: 'अष्ट वसु',
    deityEn: 'Ashta Vasus (Elemental Deities)',
    quality: 'shubh',
    guidanceHi: 'धन, संपत्ति, भूमि व स्थिर कार्यों के लिए कल्याणकारी।',
    guidanceEn: 'Blessed for acquiring assets, property investments, and stable foundations.',
  },
  {
    nameHi: 'वाराह',
    nameEn: 'Varaha',
    deityHi: 'श्री वाराह भगवान',
    deityEn: 'Lord Varaha',
    quality: 'shubh',
    guidanceHi: 'संकट निवारण, साहस, निर्माण व प्रतियोगी कार्यों में सफलतादायक।',
    guidanceEn: 'Overcoming obstacles, construction, physical vitality, and courageous actions.',
  },
  {
    nameHi: 'विश्वेदेव',
    nameEn: 'Vishwadeva',
    deityHi: 'विश्वेदेवा',
    deityEn: 'Universal Deities',
    quality: 'shubh',
    guidanceHi: 'सर्वकल्याणकारी; सामूहिक आयोजन, यज्ञ व लोकहित के कार्य सिद्ध होते हैं।',
    guidanceEn: 'Universal blessings; excellent for community initiatives, ceremonies, and good deeds.',
  },
  {
    nameHi: 'विधि',
    nameEn: 'Vidhi (Brahma)',
    deityHi: 'ब्रह्मा जी',
    deityEn: 'Lord Brahma',
    quality: 'shubh',
    guidanceHi: 'विद्यारंभ, योजना निर्माण, लेख व बौद्धिक कार्यों में उत्तम सिद्धि।',
    guidanceEn: 'Superb for learning, strategy planning, creative writing, and intellect.',
  },
  {
    nameHi: 'अभिजित',
    nameEn: 'Abhijit (Sutamukhi)',
    deityHi: 'श्री हरि विष्णु',
    deityEn: 'Lord Vishnu (Solar Zenith)',
    quality: 'ati-shubh',
    guidanceHi: 'अति-शुभ मध्याह्न मुहूर्त; समस्त दोषों का शमन करता है। सभी मांगलिक कार्य सिद्ध होते हैं।',
    guidanceEn: 'Supreme zenith window; dispels planetary flaws. Ideal for initiating vital ventures.',
  },
  {
    nameHi: 'पुरुहूत',
    nameEn: 'Puruhuta (Indra)',
    deityHi: 'इन्द्र देव',
    deityEn: 'Indra (King of Devas)',
    quality: 'shubh',
    guidanceHi: 'राजकार्य, प्रशासनिक भेंट, पदभार ग्रहण व अधिकार प्राप्ति हेतु शुभ।',
    guidanceEn: 'Auspicious for meeting authorities, taking charge, and leadership decisions.',
  },
  {
    nameHi: 'वह्नि',
    nameEn: 'Vahni (Agni)',
    deityHi: 'अग्नि देव',
    deityEn: 'Agni (Fire Deity)',
    quality: 'ashubh',
    guidanceHi: 'अग्निकारक; धातु कार्य, शोधन व भट्टी कार्य ठीक हैं। नए शांति कार्य न करें।',
    guidanceEn: 'Fiery nature; suitable for technical/metallurgy work; avoid tranquil celebrations.',
  },
  {
    nameHi: 'नक्तंचर',
    nameEn: 'Naktanchara',
    deityHi: 'राक्षस गण',
    deityEn: 'Nocturnal Energies',
    quality: 'ashubh',
    guidanceHi: 'नकारात्मक ऊर्जा का समय; नया कार्य, क्रय-विक्रय व यात्रा न करें।',
    guidanceEn: 'Unstable vibration; avoid major contracts, travel, and material purchases.',
  },
  {
    nameHi: 'वरुण',
    nameEn: 'Varuna',
    deityHi: 'वरुण देव',
    deityEn: 'Varuna (Ocean & Water Deity)',
    quality: 'shubh',
    guidanceHi: 'जल कार्य, यात्रा, चिकित्सा, औषधि सेवन व जनसंपर्क हेतु फलदायी।',
    guidanceEn: 'Beneficial for medical consultations, wellness treatments, and travel.',
  },
  {
    nameHi: 'अर्यमा',
    nameEn: 'Aryama',
    deityHi: 'अर्यमा (आदित्य)',
    deityEn: 'Aryama (Aditya of Nobility)',
    quality: 'shubh',
    guidanceHi: 'पारिवारिक सौहार्द, विवाह चर्चा व दीर्घकालिक संबंधों के लिए उत्तम।',
    guidanceEn: 'Warm and noble; superb for family alliances and long-term relationships.',
  },
  {
    nameHi: 'भग',
    nameEn: 'Bhaga',
    deityHi: 'भग (आदित्य)',
    deityEn: 'Bhaga (Solar Deity of Fortune)',
    quality: 'samanya',
    guidanceHi: 'दिन का अंतिम मुहूर्त; संध्या पूर्व संपादन, विश्राम व समीक्षा हेतु संतुलित।',
    guidanceEn: 'Pre-sunset closing window; balanced for wrap-ups, rest, and review.',
  },

  // Night Muhurats 16-30 (from Sunset to next Sunrise)
  {
    nameHi: 'गिरीश',
    nameEn: 'Girisha',
    deityHi: 'गिरीश (महादेव)',
    deityEn: 'Girisha (Shiva)',
    quality: 'samanya',
    guidanceHi: 'प्रदोष व संध्या आरती का समय; दीपक प्रज्वलन व देव वंदना फलदायी।',
    guidanceEn: 'Evening twilight lighting; ideal for lighting lamps and prayer chant.',
  },
  {
    nameHi: 'अजपाद',
    nameEn: 'Ajapada',
    deityHi: 'अजैकपाद',
    deityEn: 'Ajaikapat',
    quality: 'ashubh',
    guidanceHi: 'कठोर प्रभाव; आत्म-अनुशासन व ध्यान साधना करें।',
    guidanceEn: 'Challenging wave; focus on self-discipline and quiet contemplation.',
  },
  {
    nameHi: 'अहिर्बुध्न्य',
    nameEn: 'Ahirbudhnya',
    deityHi: 'अहिर्बुध्न्य',
    deityEn: 'Ahirbudhnya (Deep Consciousness)',
    quality: 'shubh',
    guidanceHi: 'गूढ़ ज्ञान, कुंडली जागरण व गहन ध्यान के लिए उत्कृष्ट मुहूर्त।',
    guidanceEn: 'Mystic depth; superb for esoteric studies, breath awareness, and dhyana.',
  },
  {
    nameHi: 'पुष्य',
    nameEn: 'Pushya',
    deityHi: 'बृहस्पति',
    deityEn: 'Brihaspati (Spiritual Guru)',
    quality: 'shubh',
    guidanceHi: 'पोषणकारी व पावन; स्वाध्याय, मंत्र जप व गुरु आराधना हेतु शुभ।',
    guidanceEn: 'Nourishing and holy; excellent for scripture study, mantras, and gratitude.',
  },
  {
    nameHi: 'अश्विनी',
    nameEn: 'Ashwini',
    deityHi: 'अश्विनी कुमार',
    deityEn: 'Ashwini Kumaras (Divine Physicians)',
    quality: 'shubh',
    guidanceHi: 'आरोग्यवर्धक; औषधि निर्माण, विश्राम व कायाकल्प हेतु लाभकारी।',
    guidanceEn: 'Healing energies; restorative sleep, wellness healing, and rejuvenation.',
  },
  {
    nameHi: 'यम',
    nameEn: 'Yama',
    deityHi: 'यमराज',
    deityEn: 'Lord Yama',
    quality: 'ashubh',
    guidanceHi: 'संयम काल; अनावश्यक विचार त्यागें, शांतिपूर्वक निद्रा लें।',
    guidanceEn: 'Period of restraint; clear mind of worries and embrace sound sleep.',
  },
  {
    nameHi: 'अग्नि',
    nameEn: 'Agni (Night)',
    deityHi: 'अग्नि देव',
    deityEn: 'Agni (Inner Flame)',
    quality: 'samanya',
    guidanceHi: 'मध्यरात्रि चक्र; शारीरिक ऊर्जा पुनर्चक्रण व विश्राम।',
    guidanceEn: 'Midnight stillness; restorative rejuvenation for body organs.',
  },
  {
    nameHi: 'विधाता',
    nameEn: 'Vidhata',
    deityHi: 'विधाता',
    deityEn: 'Vidhata (Cosmic Ordainer)',
    quality: 'shubh',
    guidanceHi: 'भाग्य विधाता का शांत मुहूर्त; अंतरात्मा से प्रार्थना सिद्ध होती है।',
    guidanceEn: 'Quiet cosmic resonance; heartfelt prayers align with destiny.',
  },
  {
    nameHi: 'कण्ड',
    nameEn: 'Kanda',
    deityHi: 'चन्द्रमा',
    deityEn: 'Chandra (The Moon)',
    quality: 'samanya',
    guidanceHi: 'चंद्र किरण प्रभाव; मानसिक शांति व स्वप्न विश्राम।',
    guidanceEn: 'Gentle lunar waves; peaceful dreams and sub-conscious healing.',
  },
  {
    nameHi: 'अदिति',
    nameEn: 'Aditi',
    deityHi: 'माता अदिति',
    deityEn: 'Mother Aditi (Cosmic Mother)',
    quality: 'shubh',
    guidanceHi: 'असीम चेतना; भयमुक्ति व सकारात्मक ऊर्जा का संचार।',
    guidanceEn: 'Boundless grace; alleviates fear and fills the aura with protective light.',
  },
  {
    nameHi: 'जीव',
    nameEn: 'Jeeva',
    deityHi: 'बृहस्पति (जीव)',
    deityEn: 'Jupiter (Jeeva Karaka)',
    quality: 'ati-shubh',
    guidanceHi: 'अति-कल्याणकारी; ब्रह्म मुहूर्त के निकट का अत्यंत पवित्र समय।',
    guidanceEn: 'Supremely blessed window preceding Brahma Muhurat; ideal for awakening.',
  },
  {
    nameHi: 'विष्णु',
    nameEn: 'Vishnu',
    deityHi: 'परब्रह्म विष्णु',
    deityEn: 'Maha Vishnu',
    quality: 'ati-shubh',
    guidanceHi: 'दिव्य संरक्षण; प्रातः जागरण व ईश्वर स्मरण से संपूर्ण दिन तेजस्वी बनता है।',
    guidanceEn: 'Divine sustenance; early awakening fills the day with vitality and clarity.',
  },
  {
    nameHi: 'द्युतिमान',
    nameEn: 'Dyutimana',
    deityHi: 'सूर्य कांति',
    deityEn: 'Solar Radiance',
    quality: 'shubh',
    guidanceHi: 'उषा काल; प्राणायाम, योग व ज्ञानार्जन हेतु अत्यंत लाभकारी।',
    guidanceEn: 'Pre-dawn dawn light; superb for pranayama, yoga, and meditation.',
  },
  {
    nameHi: 'ब्रह्म',
    nameEn: 'Brahma (Brahma Muhurat)',
    deityHi: 'ब्रह्मा जी (ज्ञान)',
    deityEn: 'Lord Brahma (Supreme Wisdom)',
    quality: 'ati-shubh',
    guidanceHi: 'सर्वश्रेष्ठ ब्रह्म मुहूर्त! सूर्योदय से पूर्व का यह समय बुद्धि, स्वास्थ्य व साधना के लिए अमृततुल्य है।',
    guidanceEn: 'The supreme Brahma Muhurat! Divine nectar for memory, mental peace, and spiritual elevation.',
  },
  {
    nameHi: 'समुद्र',
    nameEn: 'Samudra',
    deityHi: 'समुद्र देव',
    deityEn: 'Ocean of Consciousness',
    quality: 'shubh',
    guidanceHi: 'सूर्योदय से ठीक पूर्व का मुहूर्त; सूर्य नमस्कार व दिन के संकल्प का समय।',
    guidanceEn: 'Immediate pre-sunrise window; optimal for Surya Namaskar and morning sankalpa.',
  },
];

const QUALITY_LABELS: Record<QualityLevel, { hi: string; en: string }> = {
  'ati-shubh': { hi: 'अति-शुभ', en: 'Supremely Auspicious' },
  shubh: { hi: 'शुभ', en: 'Auspicious' },
  samanya: { hi: 'सामान्य', en: 'Neutral' },
  ashubh: { hi: 'अशुभ / वर्जित', en: 'Inauspicious / Defer' },
};

/**
 * Calculates the exact real-time Vedic Ghati-Pala, Ishta Kaal, Dina-Maan, and
 * the active one among the 30 Vedic Muhurats for a given Panchang day and local time.
 */
function calculateVedicGhatiClockCore(
  panchang: PanchangData,
  nowMinutes: number
): VedicGhatiClockState {
  const sunrise = panchang.sunriseMinutes;
  const sunset = panchang.sunsetMinutes;
  const nextSunrise = panchang.nextSunriseMinutes || sunrise + 1440;

  const daySpan = Math.max(1, sunset - sunrise);
  const nightSpan = Math.max(1, nextSunrise - sunset);

  // 1 Savana day = 60 Ghatis. Dina-Maan = daySpan in minutes / 24
  const dinamaanTotalGhati = daySpan / 24;
  const dinamaanGhati = Math.floor(dinamaanTotalGhati);
  const dinamaanPala = Math.floor((dinamaanTotalGhati - dinamaanGhati) * 60);

  const ratrimaanTotalGhati = nightSpan / 24;
  const ratrimaanGhati = Math.floor(ratrimaanTotalGhati);
  const ratrimaanPala = Math.floor((ratrimaanTotalGhati - ratrimaanGhati) * 60);

  // Ishta Kaal calculation (elapsed minutes from Sunrise of the astrological day)
  let elapsedMinutesFromSunrise: number;
  if (nowMinutes >= sunrise) {
    elapsedMinutesFromSunrise = nowMinutes - sunrise;
  } else {
    // Pre-sunrise (after midnight, part of the previous Vedic day)
    elapsedMinutesFromSunrise = 1440 - sunrise + nowMinutes;
  }

  const ishtaTotalDecimalGhati = elapsedMinutesFromSunrise / 24;
  const ishtaGhati = Math.floor(ishtaTotalDecimalGhati);
  const remainingMinutesForPala = elapsedMinutesFromSunrise - ishtaGhati * 24;
  const ishtaPalaDecimal = remainingMinutesForPala / 0.4;
  const ishtaPala = Math.floor(ishtaPalaDecimal);
  const ishtaVipala = Math.floor((ishtaPalaDecimal - ishtaPala) * 60);

  const formattedIshtaHi = `${ishtaGhati} घटी ${ishtaPala} पल ${ishtaVipala} विपल`;
  const formattedIshtaEn = `${ishtaGhati} Ghati ${ishtaPala} Pal ${ishtaVipala} Vipala`;

  // Calculate the 30 Muhurats (15 during day, 15 during night)
  const dayMuhuratDuration = daySpan / 15;
  const nightMuhuratDuration = nightSpan / 15;

  const allMuhurats: VedicMuhurat30Item[] = [];

  // Day Muhurats (1-15)
  for (let i = 0; i < 15; i++) {
    const def = MUHURAT_30_DEFINITIONS[i];
    const startM = sunrise + i * dayMuhuratDuration;
    const endM = sunrise + (i + 1) * dayMuhuratDuration;
    allMuhurats.push({
      index: i + 1,
      nameHi: def.nameHi,
      nameEn: def.nameEn,
      deityHi: def.deityHi,
      deityEn: def.deityEn,
      quality: def.quality,
      qualityLabelHi: QUALITY_LABELS[def.quality].hi,
      qualityLabelEn: QUALITY_LABELS[def.quality].en,
      startMinutes: Math.round(startM),
      endMinutes: Math.round(endM),
      isDay: true,
      guidanceHi: def.guidanceHi,
      guidanceEn: def.guidanceEn,
    });
  }

  // Night Muhurats (16-30)
  for (let i = 0; i < 15; i++) {
    const def = MUHURAT_30_DEFINITIONS[15 + i];
    const startM = sunset + i * nightMuhuratDuration;
    const endM = sunset + (i + 1) * nightMuhuratDuration;
    allMuhurats.push({
      index: 16 + i,
      nameHi: def.nameHi,
      nameEn: def.nameEn,
      deityHi: def.deityHi,
      deityEn: def.deityEn,
      quality: def.quality,
      qualityLabelHi: QUALITY_LABELS[def.quality].hi,
      qualityLabelEn: QUALITY_LABELS[def.quality].en,
      startMinutes: Math.round(startM),
      endMinutes: Math.round(endM),
      isDay: false,
      guidanceHi: def.guidanceHi,
      guidanceEn: def.guidanceEn,
    });
  }

  // Normalize nowMinutes to day/night timeline
  let effectiveNow = nowMinutes;
  if (effectiveNow < sunrise && effectiveNow < 360) {
    // If it's early morning (e.g. 03:30 AM), it's part of the night ending at today's sunrise
    effectiveNow += 1440;
  }

  // Find active Muhurat
  let activeIndex = allMuhurats.findIndex(
    (m) => effectiveNow >= m.startMinutes && effectiveNow < m.endMinutes
  );
  if (activeIndex === -1) {
    // Edge case: if past end, point to last or first
    activeIndex = effectiveNow >= sunset ? allMuhurats.length - 1 : 0;
  }

  const activeMuhurat = allMuhurats[activeIndex];
  const nextMuhurat = activeIndex < allMuhurats.length - 1 ? allMuhurats[activeIndex + 1] : allMuhurats[0];

  const dur = Math.max(1, activeMuhurat.endMinutes - activeMuhurat.startMinutes);
  const elapsed = Math.max(0, effectiveNow - activeMuhurat.startMinutes);
  const remainingMinutesInMuhurat = Math.max(0, activeMuhurat.endMinutes - effectiveNow);
  const progressPercentInMuhurat = Math.min(100, Math.max(0, Math.round((elapsed / dur) * 100)));

  const isDaytime = effectiveNow >= sunrise && effectiveNow < sunset;

  // Active Prahar (4 day prahars, 4 night prahars)
  let activePrahar = 1;
  let praharNameHi = 'प्रथम प्रहर (प्रातः)';
  let praharNameEn = '1st Prahar (Morning)';

  if (isDaytime) {
    const praharDuration = daySpan / 4;
    const dayElapsed = effectiveNow - sunrise;
    const pIdx = Math.min(3, Math.floor(dayElapsed / praharDuration));
    activePrahar = pIdx + 1;
    const dayPraharNames = [
      { hi: 'प्रथम प्रहर (प्रातः)', en: '1st Prahar (Morning)' },
      { hi: 'द्वितीय प्रहर (मध्याह्न पूर्व)', en: '2nd Prahar (Forenoon)' },
      { hi: 'तृतीय प्रहर (अपराह्न)', en: '3rd Prahar (Afternoon)' },
      { hi: 'चतुर्थ प्रहर (सायं)', en: '4th Prahar (Evening)' },
    ];
    praharNameHi = dayPraharNames[pIdx].hi;
    praharNameEn = dayPraharNames[pIdx].en;
  } else {
    const praharDuration = nightSpan / 4;
    const nightElapsed = effectiveNow >= sunset ? effectiveNow - sunset : (effectiveNow + 1440) - sunset;
    const pIdx = Math.min(3, Math.floor(nightElapsed / praharDuration));
    activePrahar = 5 + pIdx;
    const nightPraharNames = [
      { hi: 'पंचम प्रहर (प्रदोष)', en: '5th Prahar (Pradosh / Dusk)' },
      { hi: 'षष्ठ प्रहर (निशीथ)', en: '6th Prahar (Nisheeth / Midnight)' },
      { hi: 'सप्तम प्रहर (त्रियामा)', en: '7th Prahar (Deep Night)' },
      { hi: 'अष्टम प्रहर (उषा / ब्रह्म काल)', en: '8th Prahar (Pre-Dawn / Brahma)' },
    ];
    praharNameHi = nightPraharNames[pIdx].hi;
    praharNameEn = nightPraharNames[pIdx].en;
  }

  return {
    ishtaGhati,
    ishtaPala,
    ishtaVipala,
    ishtaTotalDecimalGhati,
    formattedIshtaHi,
    formattedIshtaEn,
    dinamaanGhati,
    dinamaanPala,
    ratrimaanGhati,
    ratrimaanPala,
    activeMuhurat,
    nextMuhurat,
    remainingMinutesInMuhurat,
    progressPercentInMuhurat,
    isDaytime,
    activePrahar,
    praharNameHi,
    praharNameEn,
    allMuhurats,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function calculateVedicGhatiClock(
  ...args: Parameters<typeof calculateVedicGhatiClockCore>
): ReturnType<typeof calculateVedicGhatiClockCore> {
  return withPlain(attachGhatiPlain, calculateVedicGhatiClockCore(...args));
}
