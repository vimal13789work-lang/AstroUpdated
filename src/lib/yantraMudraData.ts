import type { PlanetKey } from './vedicKundali';

export type YantraId = 'shree' | 'navagraha' | 'surya' | 'guru' | 'shani';
export type YantraPlateFinish = 'copper' | 'gold' | 'bhojpatra';
export type MudraId = 'gyan' | 'prana' | 'surya' | 'apana' | 'varuna' | 'shunya';

export interface SacredYantraSpec {
  id: YantraId;
  nameHi: string;
  nameEn: string;
  deityHi: string;
  deityEn: string;
  rulingPlanet: PlanetKey | 'all';
  mantraHi: string;
  mantraEn: string;
  benefitHi: string;
  benefitEn: string;
  tratakaGuideHi: string;
  tratakaGuideEn: string;
  gridNumbers?: { num: number; planetHi: string; planetEn: string; key: PlanetKey }[];
}

export interface HastaMudraSpec {
  id: MudraId;
  nameHi: string;
  nameEn: string;
  elementHi: string;
  elementEn: string;
  balancingPlanets: PlanetKey[];
  planetNamesHi: string;
  planetNamesEn: string;
  postureHi: string;
  postureEn: string;
  benefitHi: string;
  benefitEn: string;
  durationHi: string;
  durationEn: string;
  // Thumb + 4 finger states ('touch-thumb' | 'open' | 'folded')
  fingerPosture: {
    thumb: 'active' | 'open';
    index: 'touch-thumb' | 'open' | 'folded';
    middle: 'touch-thumb' | 'open' | 'folded';
    ring: 'touch-thumb' | 'open' | 'folded';
    pinky: 'touch-thumb' | 'open' | 'folded';
  };
}

export const SACRED_YANTRAS: SacredYantraSpec[] = [
  {
    id: 'shree',
    nameHi: 'श्री यन्त्र (नवचक्र)',
    nameEn: 'Shree Yantra (Navachakra)',
    deityHi: 'माँ त्रिपुरसुंदरी व श्री महालक्ष्मी',
    deityEn: 'Maa Lalita Tripurasundari & Mahalakshmi',
    rulingPlanet: 'venus',
    mantraHi: 'ॐ श्रीं ह्रीं श्रीं कमले कमलालये प्रसीद प्रसीद नमः।',
    mantraEn: 'Om Shreem Hreem Shreem Mahalakshmyai Namah',
    benefitHi: 'मानसिक समता, सात्विक समृद्धि, एकाग्रता एवं शुक्र ग्रह की शुभता।',
    benefitEn: 'Cultivates inner poise, clarity, abundance, and harmonious Venusian energy.',
    tratakaGuideHi:
      'भूपुर के बाहरी द्वार से दृष्टि को धीरे-धीरे १६-दल, ८-दल कमल व ९ त्रिकोणों से होते हुए मध्य बिंदु पर केंद्रित करें।',
    tratakaGuideEn:
      'Trace your gaze gently from the outer Bhupura gates inward through the lotus petals and interlocking triangles to rest on the center Bindu.',
  },
  {
    id: 'navagraha',
    nameHi: 'नवग्रह मंडल यन्त्र',
    nameEn: 'Navagraha 3×3 Mandala Yantra',
    deityHi: 'संपूर्ण नवग्रह अधिपति मंडल',
    deityEn: 'Nine Planetary Deities (Navagraha)',
    rulingPlanet: 'all',
    mantraHi: 'ॐ ब्रह्मा मुरारिस्त्रिपुरान्तकारी भानुः शशी भूमिसुतो बुधश्च।',
    mantraEn: 'Om Brahma Muraris Tripurantakari Bhanuh Shashi...',
    benefitHi: 'दशा-अन्तर्दशा संतुलन, सभी ९ ग्रहों के दोषों का शमन और पारिवारिक शांति।',
    benefitEn: 'Harmonizes active Mahadasha/Antardasha currents across all nine Vedic grahas.',
    tratakaGuideHi:
      'अपने वर्तमान दशा स्वामी ग्रह के कोष्ठक संख्या पर श्वास के साथ ध्यान केंद्रित करें।',
    tratakaGuideEn:
      'Focus gently on the cell corresponding to your currently active Dasha lord while breathing steadily.',
    gridNumbers: [
      { num: 4, planetHi: 'राहु', planetEn: 'Rahu', key: 'rahu' },
      { num: 9, planetHi: 'मंगल', planetEn: 'Mars', key: 'mars' },
      { num: 2, planetHi: 'चन्द्र', planetEn: 'Moon', key: 'moon' },
      { num: 3, planetHi: 'गुरु', planetEn: 'Jupiter', key: 'jupiter' },
      { num: 5, planetHi: 'सूर्य', planetEn: 'Sun', key: 'sun' },
      { num: 7, planetHi: 'केतु', planetEn: 'Ketu', key: 'ketu' },
      { num: 8, planetHi: 'शनि', planetEn: 'Saturn', key: 'saturn' },
      { num: 1, planetHi: 'बुध', planetEn: 'Mercury', key: 'mercury' },
      { num: 6, planetHi: 'शुक्र', planetEn: 'Venus', key: 'venus' },
    ],
  },
  {
    id: 'surya',
    nameHi: 'सूर्य तेज यन्त्र',
    nameEn: 'Surya Solar Mandala Yantra',
    deityHi: 'भगवान आदित्य (सूर्य नारायण)',
    deityEn: 'Lord Aditya (Surya)',
    rulingPlanet: 'sun',
    mantraHi: 'ॐ घृणिः सूर्याय नमः।',
    mantraEn: 'Om Ghrinih Suryaya Namah',
    benefitHi: 'आत्मविश्वास, प्राण-तेज, नेतृत्व क्षमता और नेत्र/अग्नि संतुलन।',
    benefitEn: 'Awakens vitality, steady confidence, clarity of purpose, and Surya strength.',
    tratakaGuideHi:
      'प्रातःकाल १२-रश्मियों वाले सूर्य चक्र के केंद्र में स्थित स्वर्ण बिंदु का शांत दर्शन करें।',
    tratakaGuideEn:
      'Gaze softly at the solar center surrounded by twelve radiance rays during morning breath cycles.',
  },
  {
    id: 'guru',
    nameHi: 'बृहस्पति ज्ञान यन्त्र',
    nameEn: 'Brihaspati (Guru) Wisdom Yantra',
    deityHi: 'देवगुरु बृहस्पति एवं श्री दत्तात्रेय',
    deityEn: 'Brihaspati (Jupiter)',
    rulingPlanet: 'jupiter',
    mantraHi: 'ॐ बृं बृहस्पतये नमः।',
    mantraEn: 'Om Brim Brihaspataye Namah',
    benefitHi: 'सद्विवेक, विद्या, आध्यात्मिक उन्नति व निर्णय-क्षमता की वृद्धि।',
    benefitEn: 'Deepens wisdom, ethical discernment, study focus, and Jupiterian grace.',
    tratakaGuideHi:
      'अष्टदल कमल के भीतर स्थित ऊर्ध्वमुखी ज्ञान त्रिकोण पर शांत मन से ध्यान टिकाएँ।',
    tratakaGuideEn:
      'Anchor attention on the upward wisdom triangle nestled inside the 8-petal lotus.',
  },
  {
    id: 'shani',
    nameHi: 'शनि स्थिरता यन्त्र',
    nameEn: 'Shani Discipline Yantra',
    deityHi: 'श्री शनैश्चर देव व हनुमान जी',
    deityEn: 'Lord Shani',
    rulingPlanet: 'saturn',
    mantraHi: 'ॐ शं शनैश्चराय नमः।',
    mantraEn: 'Om Sham Shanaischaraya Namah',
    benefitHi: 'साढ़ेसाती/ढैय्या में धैर्य, कर्म-स्थिरता, निर्भयता एवं अनुशासन।',
    benefitEn: 'Supports steadiness, resilience, and grounded discipline during Shani transits.',
    tratakaGuideHi:
      'समचतुर्भुज षट्कोण की स्थिर ज्यामिति को देखते हुए दीर्घ निःश्वास (६ सेकंड) छोड़ें।',
    tratakaGuideEn:
      'Hold steady focus on the balanced hexagram while extending each exhale slowly.',
  },
];

export const HASTA_MUDRAS: HastaMudraSpec[] = [
  {
    id: 'gyan',
    nameHi: 'ज्ञान / चिन्मय मुद्रा',
    nameEn: 'Gyan Mudra (Seal of Wisdom)',
    elementHi: 'वायु + अग्नि संतुलन',
    elementEn: 'Air & Fire Harmony',
    balancingPlanets: ['jupiter', 'mercury'],
    planetNamesHi: 'बृहस्पति व बुध',
    planetNamesEn: 'Jupiter & Mercury',
    postureHi: 'अंगूठे और तर्जनी (पहली अंगुली) के अग्रभाग को कोमलता से मिलाएँ; शेष तीन अंगुलियाँ सीधी रखें।',
    postureEn: 'Lightly join the tips of thumb and index finger; keep the remaining three fingers relaxed and extended.',
    benefitHi: 'एकाग्रता, स्मरण शक्ति, शांत निद्रा व गुरु दशा में विवेक बढ़ाती है।',
    benefitEn: 'Sharpens memory, calms scattered thoughts, and strengthens Jupiter/Mercury clarity.',
    durationHi: '१०–१५ मिनट प्रातः',
    durationEn: '10–15 mins morning',
    fingerPosture: {
      thumb: 'active',
      index: 'touch-thumb',
      middle: 'open',
      ring: 'open',
      pinky: 'open',
    },
  },
  {
    id: 'prana',
    nameHi: 'प्राण मुद्रा',
    nameEn: 'Prana Mudra (Vitality Seal)',
    elementHi: 'पृथ्वी + जल + अग्नि',
    elementEn: 'Earth, Water & Fire',
    balancingPlanets: ['sun', 'mars'],
    planetNamesHi: 'सूर्य व मंगल',
    planetNamesEn: 'Sun & Mars',
    postureHi: 'अंगूठे के सिरे से अनामिका (Ring) और कनिष्ठा (Little) अंगुली के सिरे मिलाएँ; तर्जनी व मध्यमा सीधी रखें।',
    postureEn: 'Touch the tips of ring and little fingers to the thumb tip; keep index and middle fingers straight.',
    benefitHi: 'थकान दूर कर जीवनी शक्ति (प्राण), नेत्र-ज्योति व आत्मबल जाग्रत करती है।',
    benefitEn: 'Revitalizes energy reserves, reduces fatigue, and supports Sun/Mars vitality.',
    durationHi: '१०–२० मिनट',
    durationEn: '10–20 mins daily',
    fingerPosture: {
      thumb: 'active',
      index: 'open',
      middle: 'open',
      ring: 'touch-thumb',
      pinky: 'touch-thumb',
    },
  },
  {
    id: 'surya',
    nameHi: 'सूर्य मुद्रा',
    nameEn: 'Surya Mudra (Solar Fire)',
    elementHi: 'पृथ्वी शमन · अग्नि वर्धन',
    elementEn: 'Elevates Agni Element',
    balancingPlanets: ['sun'],
    planetNamesHi: 'सूर्य देव',
    planetNamesEn: 'Surya (Sun)',
    postureHi: 'अनामिका (Ring) अंगुली को मोड़कर अंगूठे की जड़ में लगाएँ और ऊपर से अंगूठे से हल्का दबाएँ।',
    postureEn: 'Fold the ring finger inward toward the base of the thumb and gently press it with the thumb.',
    benefitHi: 'आलस्य व भारीपन कम कर पाचन अग्नि, संकल्प शक्ति और तेज बढ़ाती है।',
    benefitEn: 'Clears lethargy, kindles digestive fire, and uplifts solar resolve.',
    durationHi: '८–१२ मिनट (भोजन पूर्व)',
    durationEn: '8–12 mins before meals',
    fingerPosture: {
      thumb: 'active',
      index: 'open',
      middle: 'open',
      ring: 'folded',
      pinky: 'open',
    },
  },
  {
    id: 'apana',
    nameHi: 'अपान मुद्रा',
    nameEn: 'Apana Mudra (Grounding)',
    elementHi: 'आकाश + पृथ्वी संतुलन',
    elementEn: 'Space & Earth Detox',
    balancingPlanets: ['saturn', 'rahu'],
    planetNamesHi: 'शनि व राहु',
    planetNamesEn: 'Saturn & Rahu',
    postureHi: 'अंगूठे के अग्रभाग को मध्यमा और अनामिका अंगुलियों के सिरों से मिलाएँ; तर्जनी व कनिष्ठा सीधी रखें।',
    postureEn: 'Bring thumb, middle, and ring fingertips together while keeping index and little fingers straight.',
    benefitHi: 'मानसिक अस्थिरता व शरीर के विजातीय तत्वों को शांत कर गहरी स्थिरता देती है।',
    benefitEn: 'Grounds restless Rahu energy and harmonizes Saturnian detoxification.',
    durationHi: '१०–१५ मिनट',
    durationEn: '10–15 mins',
    fingerPosture: {
      thumb: 'active',
      index: 'open',
      middle: 'touch-thumb',
      ring: 'touch-thumb',
      pinky: 'open',
    },
  },
  {
    id: 'varuna',
    nameHi: 'वरुण मुद्रा',
    nameEn: 'Varuna Mudra (Lunar Calm)',
    elementHi: 'जल तत्व संतुलन',
    elementEn: 'Water Balance',
    balancingPlanets: ['moon', 'venus'],
    planetNamesHi: 'चन्द्र व शुक्र',
    planetNamesEn: 'Moon & Venus',
    postureHi: 'अंगूठे के सिरे से कनिष्ठा (सबसे छोटी अंगुली) के सिरे को हल्के से स्पर्श करें।',
    postureEn: 'Gently touch the tip of the little finger to the tip of the thumb.',
    benefitHi: 'भावनात्मक उद्वेग शांत कर वाणी में मधुरता और चन्द्र-शुक्र सौम्यता लाती है।',
    benefitEn: 'Soothes emotional heat, hydrates mental dryness, and harmonizes Moon/Venus.',
    durationHi: '१०–१५ मिनट',
    durationEn: '10–15 mins',
    fingerPosture: {
      thumb: 'active',
      index: 'open',
      middle: 'open',
      ring: 'open',
      pinky: 'touch-thumb',
    },
  },
  {
    id: 'shunya',
    nameHi: 'शून्य मुद्रा',
    nameEn: 'Shunya Mudra (Stillness)',
    elementHi: 'आकाश तत्व संतुलन',
    elementEn: 'Akasha Stillness',
    balancingPlanets: ['ketu', 'saturn'],
    planetNamesHi: 'केतु व शनि',
    planetNamesEn: 'Ketu & Saturn',
    postureHi: 'मध्यमा (सबसे लंबी) अंगुली को हथेली के बीच मोड़कर अंगूठे से हल्के से दबाएँ।',
    postureEn: 'Fold the middle finger down toward the palm base and gently rest the thumb over it.',
    benefitHi: 'अंतर्मन का कोलाहल शांत कर ध्यान की गहराई व श्रवण संवेदनशीलता बढ़ाती है।',
    benefitEn: 'Quiets inner noise and supports meditative stillness during Ketu/Saturn cycles.',
    durationHi: '८–१२ मिनट',
    durationEn: '8–12 mins',
    fingerPosture: {
      thumb: 'active',
      index: 'open',
      middle: 'folded',
      ring: 'open',
      pinky: 'open',
    },
  },
];
