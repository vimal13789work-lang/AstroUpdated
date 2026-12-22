import { plainMantra, plainSkyFact, type PlainReading } from './plainReading';
import { computeNatalBehaviourProfile } from './vedicBehaviour';
import { PanchangData, formatDegreesHi } from './vedicPanchang';
import { KundaliData } from './vedicKundali';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  RASHI_LORD_KEY,
  SevenGrahaKey,
} from './advancedParashariEngine';

export interface OfflinePanchangWisdomData {
  /** आम भाषा में मतलब */
  plain?: PlainReading;
  headlineHi: string;
  synthesisHi: string;
  yogaAdviceHi: string;
  karanaAdviceHi: string;
  actionStepsHi: string[];
  avoidNoteHi: string;
  closingSutraHi: string;
}

export interface OfflineVedicInsightData {
  /** आम भाषा में मतलब */
  plain?: PlainReading;
  titleHi: string;
  kickerHi: string;
  significanceHi: string;
  traditionHi: string;
  dailyPracticeHi: string;
  reflectionQuoteHi: string;
}

export type OfflineMantraBasis = 'vara' | 'nakshatra';

export interface OfflineVedicMantraData {
  /** आम भाषा में मतलब */
  plain?: PlainReading;
  basis: OfflineMantraBasis;
  mantraTitleHi: string;
  deityHi: string;
  mantraDevanagari: string;
  transliteration: string;
  hindiMeaning: string;
  chantingGuidanceHi: string;
  benefitHi: string;
}

export type OfflineAstronomyTopic = 'auto' | 'solstice' | 'equinox' | 'eclipse' | 'ayanamsa';

export interface OfflineAstronomyFactData {
  /** आम भाषा में मतलब */
  plain?: PlainReading;
  resolvedTopic: Exclude<OfflineAstronomyTopic, 'auto'>;
  topicLabelHi: string;
  headlineHi: string;
  factBodyHi: string;
  vedicConnectionHi: string;
  keyMetricLabelHi: string;
  keyMetricValueHi: string;
  observeTipHi: string;
}

export interface OfflineKundaliReading {
  /** आम भाषा में मतलब */
  plain?: PlainReading;
  headlineHi: string;
  personalityHi: string;
  careerWealthHi: string;
  relationshipsHi: string;
  wellnessBalanceHi: string;
  keyStrengthsHi: string[];
  simpleRemediesHi: string[];
  closingGuidanceHi: string;
}

/**
 * Authentic traditional Sanskrit mantras for all 7 weekdays (Vara)
 */
const VARA_MANTRA_LIBRARY: Record<
  string,
  Omit<OfflineVedicMantraData, 'basis'>
> = {
  रविवार: {
    mantraTitleHi: 'सूर्य देव प्रातः ध्यान मंत्र',
    deityHi: 'भगवान सूर्य नारायण',
    mantraDevanagari: 'ॐ घृणिः सूर्याय नमः॥',
    transliteration: 'Om Ghṛṇiḥ Sūryāya Namaḥ',
    hindiMeaning:
      'तेज, प्राणशक्ति और प्रकाश के आदि स्रोत भगवान सूर्य देव को मैं श्रद्धापूर्वक नमन करता हूँ।',
    chantingGuidanceHi:
      'सूर्योदय के समय पूर्व दिशा की ओर मुख करके तांबे के पात्र से अर्घ्य देते हुए 11 या 21 बार शांत भाव से जप करें।',
    benefitHi:
      'यह मंत्र चित्त में स्पष्टता, आत्मबल, अनुशासन और दिनभर की सकारात्मक ऊर्जा को स्थिर करता है।',
  },
  सोमवार: {
    mantraTitleHi: 'भगवान शिव एवं सोम शांति मंत्र',
    deityHi: 'भगवान शिव व चन्द्र देव',
    mantraDevanagari: 'ॐ नमः शिवाय। ॐ सों सोमाय नमः॥',
    transliteration: 'Om Namaḥ Śivāya · Om Soṁ Somāya Namaḥ',
    hindiMeaning:
      'मंगलकारी भगवान शिव और शीतलता प्रदान करने वाले चन्द्र देव को मेरा विनम्र प्रणाम।',
    chantingGuidanceHi:
      'प्रातः स्नान के उपरांत उत्तर-पूर्व दिशा में बैठकर शांत श्वास के साथ 11, 21 या 108 बार स्मरण करें।',
    benefitHi:
      'मन की चंचलता शांत होती है, भावनात्मक संतुलन बढ़ता है और भीतर करुणा व धैर्य का विकास होता है।',
  },
  मंगलवार: {
    mantraTitleHi: 'मंगल एवं श्री हनुमान साहस मंत्र',
    deityHi: 'श्री हनुमान एवं मंगल देव',
    mantraDevanagari: 'ॐ हं हनुमते नमः। ॐ अं अङ्गारकाय नमः॥',
    transliteration: 'Om Haṁ Hanumate Namaḥ · Om Aṁ Aṅgārakāya Namaḥ',
    hindiMeaning:
      'अतुलित बल और भक्ति के प्रतीक श्री हनुमान जी तथा ऊर्जा के कारक मंगल देव को नमन।',
    chantingGuidanceHi:
      'प्रातः अथवा संध्या समय स्वच्छ आसन पर बैठकर स्पष्ट उच्चारण के साथ 11 या 21 बार जप करें।',
    benefitHi:
      'संकल्प शक्ति सुदृढ़ होती है, आलस्य दूर होता है और कठिन कार्यों को धैर्यपूर्वक पूर्ण करने का साहस मिलता है।',
  },
  बुधवार: {
    mantraTitleHi: 'श्री गणेश एवं बुध प्रज्ञा मंत्र',
    deityHi: 'श्री गणेश व बुध देव',
    mantraDevanagari: 'ॐ गं गणपतये नमः। ॐ बुं बुधाय नमः॥',
    transliteration: 'Om Gaṁ Gaṇapataye Namaḥ · Om Buṁ Budhāya Namaḥ',
    hindiMeaning:
      'विघ्नहर्ता श्री गणेश तथा विवेक और वाणी के अधिष्ठाता बुध देव को मैं नमन करता हूँ।',
    chantingGuidanceHi:
      'अध्ययन या दिन के मुख्य कार्य आरंभ करने से पूर्व उत्तर दिशा की ओर मुख करके 11 बार जप करें।',
    benefitHi:
      'विचारों में स्पष्टता, संवाद में मधुरता और निर्णय क्षमता में संतुलित विवेक का संचार होता है।',
  },
  गुरुवार: {
    mantraTitleHi: 'देवगुरु बृहस्पति ज्ञान स्तुति मंत्र',
    deityHi: 'भगवान विष्णु व देवगुरु बृहस्पति',
    mantraDevanagari: 'ॐ बृं बृहस्पतये नमः। ॐ नमो भगवते वासुदेवाय॥',
    transliteration: 'Om Bṛṁ Bṛhaspataye Namaḥ · Om Namo Bhagavate Vāsudevāya',
    hindiMeaning:
      'ज्ञान, धर्म और शुभ संकल्प के प्रदाता देवगुरु बृहस्पति एवं सर्वव्यापी भगवान विष्णु को प्रणाम।',
    chantingGuidanceHi:
      'प्रातः ब्रह्म मुहूर्त या सूर्योदय के बाद पूर्व दिशा की ओर बैठकर पीले पुष्प या शांत ध्यान के साथ 11 या 21 बार जप करें।',
    benefitHi:
      'सद्बुद्धि, कृतज्ञता, अध्ययन में रुचि और जीवन में सकारात्मक दृष्टिकोण को बल मिलता है।',
  },
  शुक्रवार: {
    mantraTitleHi: 'माँ लक्ष्मी एवं शुक्र सौम्य मंत्र',
    deityHi: 'माँ महालक्ष्मी व शुक्र देव',
    mantraDevanagari: 'ॐ श्रीं महालक्ष्म्यै नमः। ॐ शुं शुक्राय नमः॥',
    transliteration: 'Om Śrīṁ Mahālakṣmyai Namaḥ · Om Śuṁ Śukrāya Namaḥ',
    hindiMeaning:
      'समृद्धि, सौंदर्य और सौहार्द की अधिष्ठात्री माँ महालक्ष्मी तथा शुक्र देव को विनम्र नमन।',
    chantingGuidanceHi:
      'प्रातः स्वच्छ वातावरण में अथवा गोधूलि बेला में दीप प्रज्वलित कर शांत चित्त से 11 या 21 बार जप करें।',
    benefitHi:
      'गृहस्थ जीवन में मधुरता, रचनात्मकता, कृतज्ञता और मानसिक प्रसन्नता की वृद्धि होती है।',
  },
  शनिवार: {
    mantraTitleHi: 'शनि देव संयम एवं कर्म-निष्ठा मंत्र',
    deityHi: 'भगवान शनि देव व हनुमान जी',
    mantraDevanagari: 'ॐ शं शनैश्चराय नमः॥',
    transliteration: 'Om Śaṁ Śanaiścarāya Namaḥ',
    hindiMeaning:
      'न्याय, अनुशासन और धैर्यपूर्ण कर्म के प्रतीक भगवान शनि देव को मैं श्रद्धापूर्वक नमन करता हूँ।',
    chantingGuidanceHi:
      'प्रातः अथवा सूर्यास्त के पश्चात शांत मन से पश्चिम दिशा की ओर मुख करके 11 या 21 बार जप करें।',
    benefitHi:
      'धैर्य, समय-अनुशासन, विनम्रता और निरंतर परिश्रम के प्रति स्थिर निष्ठा का विकास होता है।',
  },
};

/**
 * Authentic Nakshatra-Lord Sanskrit mantras (covers all 27 Nakshatras via their planetary lord)
 */
const NAKSHATRA_LORD_MANTRAS: Record<
  string,
  Omit<OfflineVedicMantraData, 'basis' | 'mantraTitleHi'>
> = {
  केतु: {
    deityHi: 'श्री गणेश एवं केतु देव',
    mantraDevanagari: 'ॐ कें केतवे नमः। ॐ गं गणपतये नमः॥',
    transliteration: 'Om Keṁ Ketave Namaḥ · Om Gaṁ Gaṇapataye Namaḥ',
    hindiMeaning:
      'अंतर्ज्ञान और आध्यात्मिक स्पष्टता के कारक केतु देव तथा श्री गणेश को मेरा सादर नमन।',
    chantingGuidanceHi:
      'प्रातः शांत स्थान पर बैठकर आँखें बंद कर 11 बार धीमे स्वर में उच्चारण करें।',
    benefitHi:
      'मन में वैराग्य-संतुलन, एकाग्रता और सूक्ष्म निर्णय क्षमता को शांति प्राप्त होती है।',
  },
  शुक्र: {
    deityHi: 'माँ लक्ष्मी एवं शुक्र देव',
    mantraDevanagari: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः॥',
    transliteration: 'Om Drāṁ Drīṁ Drauṁ Saḥ Śukrāya Namaḥ',
    hindiMeaning:
      'सौहार्द, कला और संतुलित समृद्धि के दाता शुक्र देव को मेरा विनम्र प्रणाम।',
    chantingGuidanceHi:
      'प्रातः अथवा सायंकाल स्वच्छ वस्त्र धारण कर शांत चित्त से 11 या 21 बार जप करें।',
    benefitHi:
      'संबंधों में सौम्यता, कलात्मक दृष्टि और चित्त में संतोष का भाव विकसित होता है।',
  },
  सूर्य: {
    deityHi: 'भगवान सूर्य देव',
    mantraDevanagari: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः॥',
    transliteration: 'Om Hrāṁ Hrīṁ Hrauṁ Saḥ Sūryāya Namaḥ',
    hindiMeaning:
      'जगत को प्रकाश और जीवन ऊर्जा देने वाले भगवान सूर्य देव को मैं नमन करता हूँ।',
    chantingGuidanceHi:
      'सूर्योदय के समय पूर्व दिशा की ओर मुख कर 11 बार स्पष्ट उच्चारण के साथ स्मरण करें।',
    benefitHi:
      'आत्मविश्वास, शारीरिक स्फूर्ति और कर्तव्य के प्रति स्पष्ट दृष्टिकोण प्राप्त होता है।',
  },
  चन्द्र: {
    deityHi: 'चन्द्र देव एवं भगवान शिव',
    mantraDevanagari: 'ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः॥',
    transliteration: 'Om Śrāṁ Śrīṁ Śrauṁ Saḥ Candramase Namaḥ',
    hindiMeaning:
      'शीतलता, करुणा और मन के अधिष्ठाता चन्द्र देव को मैं श्रद्धापूर्वक प्रणाम करता हूँ।',
    chantingGuidanceHi:
      'प्रातः अथवा रात्रि विश्राम से पूर्व शांत श्वास के साथ 11 बार मनन करें।',
    benefitHi:
      'मानसिक तनाव कम होता है, नींद शांत होती है और भावनाओं में स्थिरता आती है।',
  },
  मंगल: {
    deityHi: 'मंगल देव एवं श्री कार्तिकेय',
    mantraDevanagari: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः॥',
    transliteration: 'Om Krāṁ Krīṁ Krauṁ Saḥ Bhaumāya Namaḥ',
    hindiMeaning:
      'साहस, पराक्रम और रचनात्मक ऊर्जा के प्रदाता भूमिपुत्र मंगल देव को नमन।',
    chantingGuidanceHi:
      'प्रातः स्नान के बाद शांत भाव से बैठकर 11 या 21 बार स्पष्ट स्वर में जप करें।',
    benefitHi:
      'उत्साह, संकल्प-बल और सकारात्मक दिशा में कार्य करने की शक्ति जागृत होती है।',
  },
  राहु: {
    deityHi: 'माँ सरस्वती एवं राहु शांति',
    mantraDevanagari: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः। ॐ ऐं सरस्वत्यै नमः॥',
    transliteration: 'Om Bhrāṁ Bhrīṁ Bhrauṁ Saḥ Rāhave Namaḥ · Om Aiṁ Sarasvatyai Namaḥ',
    hindiMeaning:
      'भ्रम को दूर कर स्पष्ट विवेक देने वाली माँ सरस्वती तथा शांति हेतु राहु देव को प्रणाम।',
    chantingGuidanceHi:
      'संध्या बेला या प्रातः शांत वातावरण में 11 बार स्थिर मन से जप करें।',
    benefitHi:
      'विचारों की उलझन शांत होती है और नवीन परिस्थितियों में धैर्यपूर्ण स्पष्टता मिलती है।',
  },
  गुरु: {
    deityHi: 'देवगुरु बृहस्पति',
    mantraDevanagari: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः॥',
    transliteration: 'Om Grāṁ Grīṁ Grauṁ Saḥ Gurave Namaḥ',
    hindiMeaning:
      'सद्ज्ञान, विवेक और शुभ मार्गदर्शन के स्रोत देवगुरु बृहस्पति को मैं नमन करता हूँ।',
    chantingGuidanceHi:
      'प्रातः उत्तर-पूर्व दिशा में बैठकर शांत मन से 11 या 21 बार उच्चारण करें।',
    benefitHi:
      'अध्ययन, नैतिक स्पष्टता, कृतज्ञता और दीर्घकालिक निर्णयों में शुभ संतुलन प्राप्त होता है।',
  },
  शनि: {
    deityHi: 'भगवान शनि देव',
    mantraDevanagari: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः॥',
    transliteration: 'Om Prāṁ Prīṁ Prauṁ Saḥ Śanaiścarāya Namaḥ',
    hindiMeaning:
      'धैर्य, न्याय और निष्काम कर्म की प्रेरणा देने वाले भगवान शनि देव को प्रणाम।',
    chantingGuidanceHi:
      'प्रातः अथवा सायंकाल शांत आसन पर बैठकर 11 बार धीमे और स्थिर स्वर में जप करें।',
    benefitHi:
      'कार्य में निरंतरता, आत्म-अनुशासन और कठिन परिस्थितियों में शांत धैर्य बना रहता है।',
  },
  बुध: {
    deityHi: 'बुध देव एवं भगवान विष्णु',
    mantraDevanagari: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः॥',
    transliteration: 'Om Brāṁ Brīṁ Brauṁ Saḥ Budhāya Namaḥ',
    hindiMeaning:
      'बुद्धि, वाणी और कौशल के अधिष्ठाता बुध देव को मैं श्रद्धापूर्वक नमन करता हूँ।',
    chantingGuidanceHi:
      'प्रातः कार्य या अध्ययन से पहले 11 बार शांत मन से जप करें।',
    benefitHi:
      'एकाग्रता, स्मरण शक्ति और संवाद कौशल में सहज निखार आता है।',
  },
};

/**
 * Deterministic 100% offline Panchang Wisdom generator using live Yoga + Karana data
 */
function buildOfflinePanchangWisdomCore(
  panchang: PanchangData
): OfflinePanchangWisdomData {
  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];
  const yogaLimb = panchang.limbs[3];
  const karanaLimb = panchang.limbs[4];

  const isCautionYoga =
    yogaLimb.quality === 'ashubh' ||
    yogaLimb.qualityLabelHi.includes('सावधान') ||
    yogaLimb.qualityLabelHi.includes('संयम');

  const isBhadraKarana =
    karanaLimb.nameHi.includes('विष्टि') || karanaLimb.nameHi.includes('भद्रा');

  const headlineHi = isCautionYoga || isBhadraKarana
    ? `${yogaLimb.nameHi} योग व ${karanaLimb.nameHi} करण: धैर्य और संतुलित कर्म का दिन`
    : `${yogaLimb.nameHi} योग व ${karanaLimb.nameHi} करण: रचनात्मक प्रगति का सुयोग`;

  const synthesisHi = `आज ${panchang.weekdayHi} को ${tithiLimb.nameHi} एवं ${nakshatraLimb.nameHi} नक्षत्र के साथ ${yogaLimb.nameHi} योग (${yogaLimb.qualityLabelHi}) और ${karanaLimb.nameHi} करण सक्रिय हैं। ${
    isCautionYoga || isBhadraKarana
      ? 'यह संयोग जल्दबाज़ी से दूर रहकर नियमित कर्तव्य, आत्म-निरीक्षण और लंबित कार्यों को शांत मन से व्यवस्थित करने की प्रेरणा देता है।'
      : 'यह शुभ संयोग संकल्पपूर्वक कार्य प्रारंभ करने, स्पष्ट संवाद रखने और अपने दैनिक लक्ष्य को अनुशासन से आगे बढ़ाने के लिए अनुकूल है।'
  }`;

  const yogaAdviceHi = yogaLimb.guidanceHi
    ? `${yogaLimb.nameHi} योग का संकेत: ${yogaLimb.guidanceHi}`
    : `${yogaLimb.nameHi} योग में चित्त को शांत रखकर मुख्य कार्यों पर क्रमबद्ध ध्यान केंद्रित करना श्रेष्ठ रहता है।`;

  const karanaAdviceHi = `${karanaLimb.nameHi} करण (${karanaLimb.natureHi}, अधिपति: ${karanaLimb.deityHi}) ${
    isBhadraKarana
      ? 'में नए बड़े अनुबंध या शीघ्र निर्णय टालना और पुराने कार्य पूर्ण करना उपयोगी रहता है।'
      : `व्यावहारिक कर्म-गति को संतुलित रखता है; इसके उपरांत ${panchang.karanaSecondHi || 'आगामी'} करण में सहज प्रगति होती है।`
  }`;

  const actionStepsHi = [
    `प्रातः 5 मिनट शांत श्वास लेकर आज के ${yogaLimb.nameHi} योग के अनुरूप एक स्पष्ट प्राथमिकता तय करें।`,
    `${nakshatraLimb.nameHi} नक्षत्र के प्रभाव में वाणी को मधुर रखें और अपने सबसे महत्वपूर्ण कार्य को बिना विकर्षण पूरा करें।`,
    `संध्या समय दिन के कार्यों के प्रति कृतज्ञता व्यक्त करें और अगले दिन की सरल रूपरेखा तैयार करें।`,
  ];

  const avoidNoteHi =
    isCautionYoga || isBhadraKarana
      ? 'आज आवेश में आकर निर्णय लेने, अनावश्यक वाद-विवाद या बिना जाँचे जोखिम उठाने से विनम्रतापूर्वक बचें।'
      : 'आज एक साथ अनेक अधूरे काम फैलाने के बजाय चुने हुए मुख्य कार्य पर एकाग्र रहें और समय की मर्यादा रखें।';

  const closingSutraHi =
    isCautionYoga || isBhadraKarana
      ? 'धैर्य, विवेक और शांत चित्त ही कठिन समय को भी शुभ अवसर में बदल देते हैं।'
      : 'शुभ समय तब सार्थक होता है जब उसके साथ सत्यनिष्ठ और नियमित कर्म जुड़ता है।';

  return {
    headlineHi,
    synthesisHi,
    yogaAdviceHi,
    karanaAdviceHi,
    actionStepsHi,
    avoidNoteHi,
    closingSutraHi,
  };
}

/**
 * Deterministic 100% offline Vedic Insights generator (Tithi or Nakshatra focus)
 */
function buildOfflineVedicInsightCore(
  panchang: PanchangData,
  focus: 'tithi' | 'nakshatra'
): OfflineVedicInsightData {
  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];
  const yogaLimb = panchang.limbs[3];

  if (focus === 'tithi') {
    return {
      kickerHi: `${panchang.purnimantaMonthHi} मास · ${panchang.pakshaHi} · तिथि विवेचन`,
      titleHi: `${tithiLimb.nameHi} — ${tithiLimb.natureHi} प्रकृति और आध्यात्मिक महत्व`,
      significanceHi: `${tithiLimb.nameHi} के अधिपति देवता ${tithiLimb.deityHi} हैं और पंचांग परंपरा में इसे ${tithiLimb.natureHi} श्रेणी की तिथि माना जाता है। ${
        tithiLimb.guidanceHi
          ? tithiLimb.guidanceHi
          : 'सूर्य और चन्द्र के कोणीय अंतर से निर्मित यह तिथि मन, दिनचर्या और शुभ संकल्पों को संतुलित दिशा देती है।'
      }`,
      traditionHi: `${panchang.purnimantaMonthHi} मास के ${panchang.pakshaHi} में ${panchang.weekdayHi} और ${yogaLimb.nameHi} योग के साथ ${tithiLimb.nameHi} का संयोग शास्त्रों में संयम, सात्त्विक आहार, स्वाध्याय और पारिवारिक सौहार्द के लिए विशेष उपयोगी माना गया है।`,
      dailyPracticeHi: `आज ${tithiLimb.deityHi} का स्मरण करते हुए किसी एक आवश्यक कार्य को पूर्ण निष्ठा से संपन्न करें और जरूरतमंद के प्रति सद्भाव रखें।`,
      reflectionQuoteHi:
        'तिथि केवल समय की गणना नहीं, बल्कि मन और प्रकृति के सामंजस्य को समझने का वैदिक सेतु है।',
    };
  }

  return {
    kickerHi: `नक्षत्र मंडल · स्वामी ${nakshatraLimb.lordHi} · शास्त्रीय विवेचन`,
    titleHi: `${nakshatraLimb.nameHi} नक्षत्र — ${nakshatraLimb.deityHi} की ऊर्जा व स्वभाव`,
    significanceHi: `चन्द्रमा आज ${nakshatraLimb.nameHi} नक्षत्र में संचरण कर रहे हैं, जिसके स्वामी ग्रह ${nakshatraLimb.lordHi} और अधिपति देवता ${nakshatraLimb.deityHi} हैं। ${
      nakshatraLimb.guidanceHi
        ? nakshatraLimb.guidanceHi
        : 'यह नक्षत्र भावनात्मक स्पष्टता, रचनात्मक सोच और स्थिर कार्य-प्रवृत्ति को पोषित करता है।'
    }`,
    traditionHi: `वैदिक ज्योतिष में 27 नक्षत्रों को आकाश के सूक्ष्म ऊर्जा-क्षेत्र माना गया है। ${nakshatraLimb.nameHi} नक्षत्र का गुणधर्म (${nakshatraLimb.natureHi}) आज के ${panchang.weekdayHi} और ${tithiLimb.nameHi} के साथ मिलकर विचारशील और सार्थक कार्यों को बल देता है।`,
    dailyPracticeHi: `आज ${nakshatraLimb.lordHi} ग्रह के सकारात्मक गुणों—अनुशासन, स्पष्टता और विनम्रता—को अपने व्यवहार में उतारें तथा प्रातः कुछ क्षण मौन ध्यान करें।`,
    reflectionQuoteHi:
      'नक्षत्र आकाश के वे दीपस्तंभ हैं जो हमारे भीतर के शांत स्वभाव को दिशा दिखाते हैं।',
  };
}

/**
 * Deterministic 100% offline Daily Vedic Mantra generator (Vara or Nakshatra)
 */
function buildOfflineVedicMantraCore(
  panchang: PanchangData,
  basis: OfflineMantraBasis
): OfflineVedicMantraData {
  const nakshatraLimb = panchang.limbs[2];

  if (basis === 'vara') {
    const matched =
      VARA_MANTRA_LIBRARY[panchang.weekdayHi] ?? VARA_MANTRA_LIBRARY['रविवार'];
    return {
      basis: 'vara',
      ...matched,
    };
  }

  // Resolve Nakshatra planetary lord cleanly
  const lordKey = Object.keys(NAKSHATRA_LORD_MANTRAS).find((key) =>
    nakshatraLimb.lordHi.includes(key)
  );
  const matched =
    (lordKey ? NAKSHATRA_LORD_MANTRAS[lordKey] : null) ??
    NAKSHATRA_LORD_MANTRAS['गुरु'];

  return {
    basis: 'nakshatra',
    mantraTitleHi: `${nakshatraLimb.nameHi} नक्षत्र शांति मंत्र (${nakshatraLimb.lordHi} स्वामी)`,
    ...matched,
  };
}

/**
 * Deterministic 100% offline Vedic Astronomy Fact generator using live astronomical metrics
 */
function buildOfflineAstronomyFactCore(
  panchang: PanchangData,
  topic: OfflineAstronomyTopic
): OfflineAstronomyFactData {
  const ayanamsaStrHi = formatDegreesHi(panchang.ayanamsa);
  const startOfYear = new Date(panchang.date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor(
    (panchang.date.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)
  );

  let resolvedTopic: Exclude<OfflineAstronomyTopic, 'auto'>;
  if (topic === 'auto') {
    const cycle: Exclude<OfflineAstronomyTopic, 'auto'>[] = [
      'ayanamsa',
      'solstice',
      'equinox',
      'eclipse',
    ];
    resolvedTopic = cycle[dayOfYear % cycle.length];
  } else {
    resolvedTopic = topic;
  }

  switch (resolvedTopic) {
    case 'solstice':
      return {
        resolvedTopic: 'solstice',
        topicLabelHi: 'अयन (संक्रांति) विज्ञान',
        headlineHi: `वर्तमान ${panchang.ayanaHi} और सूर्य की क्रांतिवृत्त यात्रा`,
        factBodyHi:
          'पृथ्वी अपनी धुरी पर लगभग 23.44° झुकी हुई है, जिसके कारण सूर्य वर्ष के छह माह उत्तर की ओर (उत्तरायण) और छह माह दक्षिण की ओर (दक्षिणायन) गतिमान प्रतीत होता है। यही झुकाव दिन-रात की लंबाई और भारत की छह ऋतुओं का वैज्ञानिक आधार है।',
        vedicConnectionHi: `सूर्य सिद्धांत एवं वैदिक पंचांग में मकर संक्रांति से कर्क संक्रांति के मध्य की सौर गति को विशेष महत्व दिया गया है। आज सूर्य निरयण ${panchang.suryaRashiHi} राशि में और ${panchang.rituHi} में स्थित हैं।`,
        keyMetricLabelHi: 'पृथ्वी का अक्षीय झुकाव',
        keyMetricValueHi: '23° 26′',
        observeTipHi: `आज ${panchang.ayanaHi} के प्रभाव में सूर्योदय के बिंदु को पूर्वी क्षितिज पर देखें — वर्ष भर यह धीरे-धीरे उत्तर और दक्षिण के बीच सरकता है।`,
      };

    case 'equinox':
      return {
        resolvedTopic: 'equinox',
        topicLabelHi: 'विषुव (समान दिन-रात) खगोल',
        headlineHi: 'वसंत एवं शरद विषुव: जब सूर्य खगोलीय विषुवत वृत्त को पार करते हैं',
        factBodyHi:
          'वर्ष में दो बार (लगभग 20-21 मार्च और 22-23 सितंबर) सूर्य ठीक खगोलीय विषुवत रेखा (Celestial Equator) पर आते हैं। इन तिथियों पर पृथ्वी के लगभग सभी भागों में दिन और रात की अवधि बराबर (12-12 घंटे) होती है।',
        vedicConnectionHi: `भारतीय खगोल में इन्हें क्रमशः महाविषुव और जलविषुव कहा जाता है। आज की ${panchang.rituHi} और ${panchang.ayanaHi} स्थिति इसी वार्षिक सौर चक्र का एक सटीक चरण है।`,
        keyMetricLabelHi: 'सौर वर्ष की वास्तविक अवधि',
        keyMetricValueHi: '365.2422 दिन',
        observeTipHi:
          'दोपहर के समय किसी सीधी छड़ी की छाया की लंबाई प्रति सप्ताह नोट करने पर आप स्वयं सूर्य के उत्तरायण व दक्षिणायन का अनुभव कर सकते हैं।',
      };

    case 'eclipse':
      return {
        resolvedTopic: 'eclipse',
        topicLabelHi: 'ग्रहण विज्ञान एवं राहु-केतु पात',
        headlineHi: 'चन्द्र कक्षा के पात बिंदु (राहु–केतु) और ग्रहण की ज्यामिति',
        factBodyHi:
          'चन्द्रमा की कक्षा पृथ्वी के क्रांतिवृत्त (Ecliptic) से लगभग 5.14° झुकी हुई है। इसीलिए हर अमावस्या या पूर्णिमा को ग्रहण नहीं लगता — ग्रहण तभी संभव है जब सूर्य और चन्द्रमा कक्षा के दो कटान बिंदुओं (Nodes) के निकट एक सीध में आ जाएँ।',
        vedicConnectionHi: `प्राचीन भारतीय खगोलशास्त्र (आर्यभट्ट व भास्कराचार्य) ने इन्हीं दो गणितीय कटान बिंदुओं को राहु (आरोही पात) और केतु (अवरोही पात) नाम दिया। आज ${panchang.pakshaHi} में चन्द्र प्रकाश ${panchang.moonIllumination}% है।`,
        keyMetricLabelHi: 'चन्द्र कक्षा का झुकाव',
        keyMetricValueHi: '5° 09′',
        observeTipHi: `आज चन्द्रमा ${panchang.chandraRashiHi} राशि में ${panchang.moonIllumination}% प्रकाशित हैं; सूर्यास्त के बाद आकाश में उनकी स्थिति का अवलोकन करें।`,
      };

    case 'ayanamsa':
    default:
      return {
        resolvedTopic: 'ayanamsa',
        topicLabelHi: 'लाहिड़ी चित्रपक्ष अयनांश',
        headlineHi: `निरयण वैदिक गणना और आज का अयनांश (${ayanamsaStrHi})`,
        factBodyHi:
          'पृथ्वी की धुरी एक लट्टू की भाँति अत्यंत धीमी गति से (लगभग 50.29 विकला प्रति वर्ष) घूमती है, जिसे अयन-चलन (Precession of Equinoxes) कहते हैं। इस गति के कारण पाश्चात्य सायन राशिचक्र और स्थिर तारों पर आधारित वैदिक निरयण राशिचक्र के बीच का अंतर धीरे-धीरे बढ़ता है।',
        vedicConnectionHi: `भारत सरकार की पंचांग सुधार समिति द्वारा स्वीकृत लाहिड़ी चित्रपक्ष अयनांश चित्रा तारे (Spica) को ठीक 180° पर स्थिर मानकर सभी तिथि, नक्षत्र और कुंडली ग्रह-स्पष्ट की सटीक गणना करता है।`,
        keyMetricLabelHi: 'आज का लाहिड़ी अयनांश',
        keyMetricValueHi: ayanamsaStrHi,
        observeTipHi: `निरयण पद्धति के अनुसार आज सूर्य ${panchang.suryaRashiHi} और चन्द्रमा ${panchang.chandraRashiHi} राशि के वास्तविक तारा-मंडल की पृष्ठभूमि में स्थित हैं।`,
      };
  }
}

/**
 * Deterministic 100% offline Personalized Kundali Reading built directly from real KundaliData
 */
function buildOfflineKundaliReadingCore(
  kundali: KundaliData
): OfflineKundaliReading {
  const activeYogas = kundali.yogasAndChecks.filter((y) => y.present);
  const exaltedOrOwn = kundali.planets.filter(
    (p) => p.dignity === 'exalted' || p.dignity === 'own' || p.isMooltrikona
  );
  const vargottamaPlanets = kundali.planets.filter((p) => p.isVargottama);
  const pushkaraPlanets = kundali.planets.filter((p) => p.isPushkaraNavamsha);
  const gandantaPlanets = kundali.planets.filter((p) => p.isGandanta);
  const neechaBhangaPlanets = kundali.planets.filter((p) => p.hasNeechaBhanga);
  const grahaYuddhaPlanets = kundali.planets.filter((p) => p.inGrahaYuddha && !p.grahaYuddhaWinner);
  const dormantPlanets = kundali.planets.filter(
    (p) => p.baladiAvastha === 'mrita' || p.baladiAvastha === 'vriddha'
  );

  const shadbala = calculateFullShadbala(kundali);
  const functional = analyzeLagnaFunctionalNature(kundali);
  const strongestSb = shadbala.strongestPlanet;
  const weakestSb = shadbala.weakestPlanet;
  const strongestPos = kundali.planets.find((p) => p.key === strongestSb.key);

  const careerHouse = kundali.houses[9]; // 10th house
  const wealthHouse = kundali.houses[1]; // 2nd house
  const relationHouse = kundali.houses[6]; // 7th house
  const healthHouse = kundali.houses[0]; // 1st house

  const careerLordSb = shadbala.planets[RASHI_LORD_KEY[careerHouse.rashiIndex] as SevenGrahaKey];
  const relationLordSb = shadbala.planets[RASHI_LORD_KEY[relationHouse.rashiIndex] as SevenGrahaKey];
  const yogakarakaNames = functional.yogakarakaKeys
    .map((k) => shadbala.planets[k]?.nameHi || k)
    .join(', ');

  const strongPlanetsNames = exaltedOrOwn.map((p) => p.nameHi).join(', ');
  const careerPlanetsNames = careerHouse.planets.map((p) => p.nameHi).join(', ');
  const relationPlanetsNames = relationHouse.planets.map((p) => p.nameHi).join(', ');

  const headlineHi = `${kundali.lagnaRashiNameHi} लग्न व ${kundali.avakahada.janmaRashiHi} राशि — ${strongestSb.nameHi} प्रधान जीवन-दिशा (सरल आचार्य सार)`;

  const personalityHi = `सरल भाषा में समझें तो आपका जन्म ${kundali.lagnaRashiNameHi} लग्न (स्वामी ${kundali.avakahada.lagnaLordHi}) और ${kundali.avakahada.janmaRashiHi} चन्द्र राशि के ${kundali.avakahada.janmaNakshatraHi} नक्षत्र (चरण ${kundali.avakahada.janmaPada}) में हुआ है। आपकी पूरी कुंडली का सबसे मज़बूत इंजन ${strongestSb.nameHi} (षड्बल ${strongestSb.totalRupas} रूप${strongestPos ? `, ${strongestPos.baladiAvasthaLabelHi}` : ''}) है — यानी जीवन में बड़े फ़ैसले लेते समय इसी ग्रह के स्वभाव से आपको सबसे तेज़ सफलता मिलती है। ${
    healthHouse.planets.length > 0
      ? `लग्न (प्रथम भाव) में ${healthHouse.planets.map((p) => p.nameHi).join(', ')} होने से लोग आपकी उपस्थिति और आत्मविश्वास को तुरंत महसूस करते हैं।`
      : `आपके लग्नेश ${kundali.avakahada.lagnaLordHi} का बल आपके व्यक्तित्व को शांत, व्यावहारिक और लक्ष्य-केन्द्रित बनाता है।`
  }`;

  const careerWealthHi = `आपका कामकाज (दशम भाव) ${careerHouse.rashiNameHi} राशि (स्वामी ${careerHouse.lordHi}, बल ${careerLordSb?.totalRupas ?? '-'} रूप) और धन-बचत (द्वितीय भाव) ${wealthHouse.rashiNameHi} राशि से संचालित है। ${
    careerPlanetsNames
      ? `दशम भाव में ${careerPlanetsNames} होने से कार्यक्षेत्र में सीधी ज़िम्मेदारी, कौशल और पहचान बनने के प्रबल योग हैं।`
      : `कर्मेश ${careerHouse.lordHi} का स्पष्ट संदेश है कि जल्दबाज़ी के बजाय विशेषज्ञता, नियमित नेटवर्क और धैर्यपूर्ण रणनीति से बड़ी स्थिरता मिलेगी।`
  } ${
    yogakarakaNames
      ? `आपके लग्न का सबसे शुभ राजयोग-कारक ग्रह ${yogakarakaNames} है — इसकी दशा या वार में किए गए बड़े कार्य दीर्घकालिक उन्नति देते हैं। `
      : ''
  }${
    neechaBhangaPlanets.length > 0
      ? `विशेष शुभ संकेत: ${neechaBhangaPlanets.map((p) => p.nameHi).join(', ')} का नीच भंग हो रहा है, अर्थात शुरुआती संघर्ष के बाद यही क्षेत्र आपकी सबसे बड़ी कामयाबी बनेगा। `
      : ''
  }${
    activeYogas.length > 0
      ? `कुंडली में ${activeYogas.slice(0, 2).map((y) => y.nameHi).join(' व ')} जैसे शुभ योग आर्थिक व सामाजिक उन्नति को गति देते हैं।`
      : 'नियमित मासिक बचत और लिखित वित्तीय अनुशासन से आर्थिक स्थिति लगातार सुदृढ़ होगी।'
  }`;

  const relationshipsHi = `दांपत्य और साझेदारी (सप्तम भाव) ${relationHouse.rashiNameHi} राशि में है जिसके स्वामी ${relationHouse.lordHi} (${relationLordSb?.totalRupas ?? '-'} रूप) हैं। ${
    relationPlanetsNames
      ? `इस भाव में ${relationPlanetsNames} होने का व्यावहारिक अर्थ है कि रिश्तों में अनकही अपेक्षाओं के बजाय सीधी, सम्मानजनक बातचीत सबसे बड़ा कवच है।`
      : `रिश्तों में धैर्य, परस्पर आदर और समय देने से पारिवारिक सुख सहज ही बढ़ता है।`
  } मांगलिक प्रभाव (${kundali.manglik.statusLabelHi}) व बाधक भाव (${functional.badhakaHouse}वाँ भाव, स्वामी ${functional.badhakeshNameHi}) को देखते हुए क्रोध या आवेश में कोई अंतिम निर्णय न लेने की सावधानी रखें।`;

  const wellnessBalanceHi = `चन्द्र राशि ${kundali.avakahada.janmaRashiHi} व वर्तमान शनि गोचर (${kundali.sadeSati.statusLabelHi}) के अनुसार नींद का नियमित समय, सुबह की धूप और १० मिनट का शांत श्वास अभ्यास आपके मन व शरीर के लिए अमृत समान है। सावधानी बिंदु: कमज़ोर षड्बल ग्रह ${weakestSb.nameHi} (${weakestSb.totalRupas} रूप)${
    grahaYuddhaPlanets.length ? `, ग्रह युद्ध में दबाव झेल रहे ${grahaYuddhaPlanets.map((p) => p.nameHi).join(', ')}` : ''
  }${
    gandantaPlanets.length ? `, व गंडांत संधि (${gandantaPlanets.map((p) => p.nameHi).join(', ')})` : ''
  } के मामलों में जल्दबाज़ी या अधिक तनाव से बचें।`;

  const keyStrengthsHi: string[] = [
    `मुख्य शक्ति: ${strongestSb.nameHi} (${strongestSb.totalRupas} रूप, मानक का ${Math.round(strongestSb.strengthRatio * 100)}%) आपके जीवन की सबसे भरोसेमंद ऊर्जा है।`,
    strongPlanetsNames
      ? `${strongPlanetsNames} उच्च/मूलत्रिकोण/स्वराशि में होकर आपको प्राकृतिक सुरक्षा व अवसर प्रदान करते हैं।`
      : `${kundali.lagnaRashiNameHi} लग्न और ${kundali.avakahada.janmaNakshatraHi} नक्षत्र का संतुलन स्पष्ट व्यावहारिक दृष्टि देता है।`,
    neechaBhangaPlanets.length > 0
      ? `नीच भंग राजयोग (${neechaBhangaPlanets.map((p) => p.nameHi).join(', ')}): प्रारंभिक चुनौती के बाद असाधारण उत्कर्ष देने वाला दुर्लभ योग।`
      : vargottamaPlanets.length > 0 || pushkaraPlanets.length > 0
        ? `नवांश पुष्टि: ${vargottamaPlanets.length ? `वर्गोत्तम (${vargottamaPlanets.map((p) => p.nameHi).join(', ')})` : ''}${vargottamaPlanets.length && pushkaraPlanets.length ? ' · ' : ''}${pushkaraPlanets.length ? `पुष्कर नवांश (${pushkaraPlanets.map((p) => p.nameHi).join(', ')})` : ''} दीर्घकालिक फल को पक्का करता है।`
        : activeYogas.length > 0
          ? `कुंडली में ${activeYogas.length} सक्रिय वैदिक योग (${activeYogas[0].nameHi} आदि) जीवन में सार्थक अवसर लाते हैं।`
          : `नवांश लग्न (${kundali.navamshaLagnaRashiNameHi}) परिपक्व उम्र और रिश्तों में स्थिरता का समर्थन करता है।`,
  ];

  const simpleRemediesHi: string[] = [
    `प्रातः सूर्योदय के समय सूर्य देव को जल अर्पित करें और दिन की शुरुआत बिना फ़ोन देखे १० मिनट शांत चिंतन से करें।`,
    `अपेक्षाकृत कमज़ोर ग्रह ${weakestSb.nameHi} (${weakestSb.totalRupas}/${weakestSb.requiredRupas} रूप)${
      dormantPlanets.length ? ` तथा सुप्त/वृद्ध अवस्था ग्रह (${dormantPlanets.slice(0, 2).map((p) => p.nameHi).join(', ')})` : ''
    } को बल देने हेतु धैर्य, नियमित दिनचर्या और ज़रूरतमंदों को अन्न-जल सेवा अपनाएँ।`,
    `बाधकेश ${functional.badhakeshNameHi} (${functional.badhakaHouse}वाँ भाव) की शांति हेतु बड़े अनुबंध, विवाद या निवेश से पहले २४ घंटे का शांत विराम लेने की व्यावहारिक सावधानी रखें।`,
  ];

  const closingGuidanceHi =
    'तीस वर्षों के ज्योतिष अनुभव का सार यही है — ग्रह मौसम बताते हैं, पर नाव की पतवार आपके शांत कर्म, अनुशासन और सही सावधानी के हाथ में होती है।';

  return {
    headlineHi,
    personalityHi,
    careerWealthHi,
    relationshipsHi,
    wellnessBalanceHi,
    keyStrengthsHi,
    simpleRemediesHi,
    closingGuidanceHi,
  };
}

/* आम भाषा की परत */
export function buildOfflinePanchangWisdom(
  ...args: Parameters<typeof buildOfflinePanchangWisdomCore>
): ReturnType<typeof buildOfflinePanchangWisdomCore> {
  const out = buildOfflinePanchangWisdomCore(...args);
  return { ...out, plain: args[0].limbs[3]?.plain };
}

export function buildOfflineVedicInsight(
  ...args: Parameters<typeof buildOfflineVedicInsightCore>
): ReturnType<typeof buildOfflineVedicInsightCore> {
  const out = buildOfflineVedicInsightCore(...args);
  return { ...out, plain: args[0].limbs[args[1] === 'tithi' ? 0 : 2]?.plain };
}

export function buildOfflineVedicMantra(
  ...args: Parameters<typeof buildOfflineVedicMantraCore>
): ReturnType<typeof buildOfflineVedicMantraCore> {
  const out = buildOfflineVedicMantraCore(...args);
  return { ...out, plain: plainMantra(out.deityHi) };
}

export function buildOfflineAstronomyFact(
  ...args: Parameters<typeof buildOfflineAstronomyFactCore>
): ReturnType<typeof buildOfflineAstronomyFactCore> {
  const out = buildOfflineAstronomyFactCore(...args);
  return { ...out, plain: plainSkyFact(out.resolvedTopic) };
}

export function buildOfflineKundaliReading(
  ...args: Parameters<typeof buildOfflineKundaliReadingCore>
): ReturnType<typeof buildOfflineKundaliReadingCore> {
  const out = buildOfflineKundaliReadingCore(...args);
  return { ...out, plain: computeNatalBehaviourProfile(args[0]).plain };
}
