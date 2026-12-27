import { moonStrength, skyOfPlanets } from './muhuratRules';
import { attachSectionPlain, type PlainReading, withPlain } from './plainReading';
import {
  KundaliData,
  KundaliDoshReport,
  KundaliPlanetPosition,
  PlanetKey,
} from './vedicKundali';
import { KundaliYogasReport } from './kundaliYogas';
import { AshtakavargaReport } from './ashtakavarga';
import { VimshottariResult } from './vimshottariDasha';

export type KundaliDeepSectionId =
  | 'overview'
  | 'lagna-main'
  | 'rashi-chakra'
  | 'graha-sthiti'
  | 'ashtakavarga'
  | 'remedies-dashboard'
  | 'kundali-yogas'
  | 'dosh-analysis'
  | 'graha-nakshatra-remedies'
  | 'dosh-remedies'
  | 'gochar-timeline'
  | 'vimshottari-dasha'
  | 'kundali-milan'
  | 'panchang-compatibility';

export interface VedicScriptureRef {
  nameHi: string;
  authorHi: string;
  chapterCitationHi: string;
  relevanceHi: string;
  url: string;
  sourceLabelHi: string;
}

export interface HomeRemedyItem {
  titleHi: string;
  stepHi: string;
  timingHi: string;
}

export interface SectionDeepAnalysis {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  sectionId: KundaliDeepSectionId;
  titleHi: string;
  subtitleHi: string;
  verdictLabelHi: string;
  verdictTone: 'positive' | 'balanced' | 'caution';
  keyMetricsHi: string[];
  analysisResultHi: string;
  effectsHi: string[];
  benefitsHi: string[];
  precautionsHi: string[];
  homeRemediesHi: HomeRemedyItem[];
  scriptures: VedicScriptureRef[];
}

export interface DeepAnalysisInput {
  kundali: KundaliData;
  transitKundali: KundaliData;
  doshReport: KundaliDoshReport;
  yogasReport: KundaliYogasReport;
  ashtakavargaReport: AshtakavargaReport;
  dasha: VimshottariResult;
}

// ============================================================================
// AUTHORITATIVE VEDIC SCRIPTURE CATALOG (REAL OPEN-ACCESS REFERENCES)
// ============================================================================

const SCRIPTURES = {
  bphsLagna: {
    nameHi: 'बृहत् पाराशर होरा शास्त्र (Brihat Parashara Hora Shastra)',
    authorHi: 'महर्षि पाराशर',
    chapterCitationHi: 'अध्याय ३–१२ (ग्रह स्वरूप, राशि गुणधर्म एवं द्वादश भाव फल)',
    relevanceHi: 'जन्म लग्न, नवांश (D9) तथा द्वादश भावों के फलादेश का मूल प्रामाणिक ग्रंथ।',
    url: 'https://www.wisdomlib.org/hinduism/book/brihat-parashara-hora-sastra',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  bphsAshtakavarga: {
    nameHi: 'बृहत् पाराशर होरा शास्त्र — अष्टकवर्ग प्रकरण',
    authorHi: 'महर्षि पाराशर',
    chapterCitationHi: 'अध्याय ६६–७२ (भिन्नाष्टकवर्ग, सर्वाष्टकवर्ग ३३७ बिंदु एवं गोचर फल)',
    relevanceHi: 'सप्तग्रहों व लग्न के संयुक्त ३३७ बिंदुओं से भाव-बल और गोचर शुभाशुभ गणना का शास्त्रीय आधार।',
    url: 'https://www.wisdomlib.org/hinduism/book/brihat-parashara-hora-sastra',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  bphsYogas: {
    nameHi: 'बृहत् पाराशर होरा शास्त्र — राजयोग एवं नाभस योग अध्याय',
    authorHi: 'महर्षि पाराशर',
    chapterCitationHi: 'अध्याय ३५–४३ (पंचमहापुरुष, राजयोग, धनयोग एवं अरिष्ट भंग)',
    relevanceHi: 'केंद्र-त्रिकोण संबंधों, गजकेसरी, बुधादित्य व पंचमहापुरुष योगों के फलित नियम।',
    url: 'https://www.wisdomlib.org/hinduism/book/brihat-parashara-hora-sastra',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  bphsDasha: {
    nameHi: 'बृहत् पाराशर होरा शास्त्र — विंशोत्तरी दशाफल प्रकरण',
    authorHi: 'महर्षि पाराशर',
    chapterCitationHi: 'अध्याय ४६–५३ (१२०-वर्षीय विंशोत्तरी महादशा एवं अन्तर्दशा फल)',
    relevanceHi: 'जन्म नक्षत्र आधारित महादशा, भुक्ति एवं प्रत्यन्तरदशा के फल और शांति उपाय।',
    url: 'https://www.wisdomlib.org/hinduism/book/brihat-parashara-hora-sastra',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  bphsShanti: {
    nameHi: 'बृहत् पाराशर होरा शास्त्र — शांति एवं उपाय प्रकरण',
    authorHi: 'महर्षि पाराशर',
    chapterCitationHi: 'अध्याय ८३–९७ (दोष शांति, ग्रह जप, हवन व दान विधान)',
    relevanceHi: 'पीड़ित ग्रहों, अनिष्ट योगों और जन्मकालीन दोषों की सात्त्विक वैदिक शांति विधि।',
    url: 'https://www.wisdomlib.org/hinduism/book/brihat-parashara-hora-sastra',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  brihatJataka: {
    nameHi: 'बृहत् जातक (Brihat Jataka)',
    authorHi: 'आचार्य वराहमिहिर',
    chapterCitationHi: 'अध्याय १–२ (राशि प्रभेद, ग्रह बल, उच्च-नीच व नवांश सिद्धान्त)',
    relevanceHi: 'राशि चक्र, ग्रहों की दीप्तादि अवस्था और दक्षिण-भारतीय राशि विन्यास का शास्त्रीय विवेचन।',
    url: 'https://www.wisdomlib.org/hinduism/book/the-brihat-jataka-of-varaha-mihira',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  brihatSamhita: {
    nameHi: 'बृहत् संहिता (Brihat Samhita)',
    authorHi: 'आचार्य वराहमिहिर',
    chapterCitationHi: 'ग्रहचार, नक्षत्र व्यूह एवं गोचर प्रभाव प्रकरण',
    relevanceHi: 'नक्षत्र प्रकृति, ग्रह गोचर के सामाजिक-व्यक्तिगत परिणाम और सावधानियों का वर्णन।',
    url: 'https://www.wisdomlib.org/hinduism/book/brihat-samhita',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  suryaSiddhanta: {
    nameHi: 'सूर्य सिद्धान्त (Surya Siddhanta)',
    authorHi: 'प्राचीन वैदिक खगोल परंपरा',
    chapterCitationHi: 'मध्यमाधिकार, स्पष्टाधिकार एवं गोल-अध्याय',
    relevanceHi: 'निरयण क्रांतिवृत्त (360°), वक्री-मार्गी गति, अस्त सीमा और ग्रह स्पष्ट की गणितीय पद्धति।',
    url: 'https://www.wisdomlib.org/hinduism/book/surya-siddhanta-english',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  phaladeepika: {
    nameHi: 'फलदीपिका (Phaladeepika)',
    authorHi: 'आचार्य मंत्रेश्वर',
    chapterCitationHi: 'अध्याय ६ (योग), अध्याय १५ (भाव फल) एवं अध्याय २६ (गोचर फल)',
    relevanceHi: 'ग्रहों के गोचर, साढ़ेसाती, राजयोग सक्रियता और अष्टकवर्ग फल का व्यवहारिक शास्त्रीय ग्रंथ।',
    url: 'https://archive.org/search?query=Phaladeepika+Mantreswara',
    sourceLabelHi: 'Internet Archive संग्रह',
  },
  saravali: {
    nameHi: 'सारावली (Saravali)',
    authorHi: 'आचार्य कल्याण वर्मा',
    chapterCitationHi: 'अध्याय ४–१० (ग्रह बल, वक्री-अस्त फल एवं राशि-दृष्टि विवेचन)',
    relevanceHi: 'ग्रहों की वक्री, अस्त, उच्च और नीच अवस्थाओं के सूक्ष्म जीवन-प्रभाव का विस्तृत विश्लेषण।',
    url: 'https://archive.org/search?query=Saravali+Kalyana+Varma',
    sourceLabelHi: 'Internet Archive संग्रह',
  },
  jatakaParijata: {
    nameHi: 'जातक पारिजात (Jataka Parijata)',
    authorHi: 'आचार्य वैद्यनाथ दीक्षित',
    chapterCitationHi: 'अध्याय ७ (राजयोग) एवं अध्याय १४ (विवाह व मांगलिक भंग नियम)',
    relevanceHi: 'दोष भंग, सौम्य ग्रह दृष्टि के रक्षक प्रभाव और दांपत्य संतुलन के प्रामाणिक सूत्र।',
    url: 'https://archive.org/search?query=Jataka+Parijata+Vaidyanatha',
    sourceLabelHi: 'Internet Archive संग्रह',
  },
  muhurtaChintamani: {
    nameHi: 'मुहूर्त चिन्तामणि (Muhurta Chintamani)',
    authorHi: 'आचार्य राम दैवज्ञ',
    chapterCitationHi: 'विवाह प्रकरण (अष्टकूट ३६ गुण) एवं शुभाशुभ ताराबल–चन्द्रबल प्रकरण',
    relevanceHi: 'वर्ण, वश्य, तारा, योनि, ग्रह मैत्री, गण, भकूट, नाड़ी मिलान तथा दैनिक ताराबल का मूल शास्त्र।',
    url: 'https://archive.org/search?query=Muhurta+Chintamani+Rama+Daivajna',
    sourceLabelHi: 'Internet Archive संग्रह',
  },
  uttaraKalamrita: {
    nameHi: 'उत्तर कालामृत (Uttara Kalamrita)',
    authorHi: 'आचार्य कालिदास',
    chapterCitationHi: 'खण्ड ४–६ (दशा-भुक्ति फल एवं कारकत्व विस्तार)',
    relevanceHi: 'महादशा और अन्तर्दशा के पारस्परिक मैत्री-शत्रुता एवं व्यावहारिक फल का विशिष्ट ग्रंथ।',
    url: 'https://archive.org/search?query=Uttara+Kalamrita+Kalidasa',
    sourceLabelHi: 'Internet Archive संग्रह',
  },
  matsyaPurana: {
    nameHi: 'मत्स्य पुराण — नवग्रह शांति व दान विधान',
    authorHi: 'महर्षि वेदव्यास परंपरा',
    chapterCitationHi: 'अध्याय ९३ (नवग्रह शांति, समिधा, मंत्र एवं सात्त्विक दान)',
    relevanceHi: 'प्रत्येक ग्रह के शांति मंत्र, गृहस्थ दान और सरल सात्त्विक उपायों का पौराणिक प्रमाण।',
    url: 'https://www.wisdomlib.org/hinduism/book/the-matsya-purana',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  garudaPurana: {
    nameHi: 'गरुड़ पुराण एवं पितृ शांति प्रकरण',
    authorHi: 'महर्षि वेदव्यास परंपरा',
    chapterCitationHi: 'प्रेतकल्प एवं आचारकाण्ड (पितृ तर्पण, श्राद्ध व वंश कल्याण)',
    relevanceHi: 'पितृ दोष की शांति, अमावस्या तर्पण, अन्नदान और पारिवारिक समृद्धि का शास्त्रीय आधार।',
    url: 'https://www.wisdomlib.org/hinduism/book/the-garuda-purana-dutt',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  yajnavalkyaSmriti: {
    nameHi: 'याज्ञवल्क्य स्मृति — ग्रहशांति प्रकरण',
    authorHi: 'महर्षि याज्ञवल्क्य',
    chapterCitationHi: 'आचाराध्याय, श्लोक २९५–३०८ (विनायक व नवग्रह शांति)',
    relevanceHi: 'गृहस्थों के लिए ग्रहों की प्रतिकूलता शांत करने के सरल स्नान, दान और जप नियम।',
    url: 'https://www.wisdomlib.org/hinduism/book/yajnavalkya-smriti',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  atharvaveda: {
    nameHi: 'अथर्ववेद संहिता — नक्षत्र व शांति सूक्त',
    authorHi: 'वैदिक ऋषि परंपरा',
    chapterCitationHi: 'काण्ड १९, सूक्त ७–८ (२७ नक्षत्र प्रार्थना एवं सर्वशांति सूक्त)',
    relevanceHi: 'जन्म नक्षत्र के अनुकूल दैनिक प्रार्थना, मानसिक शांति और सकारात्मक जीवन-लय का वैदिक स्रोत।',
    url: 'https://www.wisdomlib.org/hinduism/book/atharva-veda-samhita',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  naradaPurana: {
    nameHi: 'नारद पुराण — ज्योतिष स्कन्ध (पंचांग व विवाह मिलान)',
    authorHi: 'महर्षि वेदव्यास परंपरा',
    chapterCitationHi: 'पूर्वभाग, अध्याय ५४–५६ (पंचांग अंग, ताराबल एवं गुण मिलान)',
    relevanceHi: 'दैनिक पंचांग संगति, तिथि-वार-नक्षत्र शुद्धि और मांगलिक कार्यों की अनुकूलता का स्रोत।',
    url: 'https://www.wisdomlib.org/hinduism/book/the-narada-purana',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
} satisfies Record<string, VedicScriptureRef>;

// ============================================================================
// PLANET-SPECIFIC HOME REMEDIES & PRECAUTIONS FOR DYNAMIC PERSONALIZATION
// ============================================================================

const PLANET_HOME_REMEDY_MAP: Record<PlanetKey, HomeRemedyItem> = {
  sun: {
    titleHi: 'सूर्य बल हेतु प्रातः ताम्र अर्घ्य',
    stepHi: 'तांबे के लोटे में शुद्ध जल व चुटकी भर रोली मिलाकर उगते सूर्य को अर्घ्य दें तथा पिता या बड़े-बुजुर्गों का सम्मान करें।',
    timingHi: 'प्रतिदिन सूर्योदय के १ घंटे के भीतर (रविवार विशेष)',
  },
  moon: {
    titleHi: 'चन्द्र शांति व मानसिक स्थिरता उपाय',
    stepHi: 'चाँदी या स्टील के पात्र से जल पिएँ, सोमवार को कच्चा दूध या शुद्ध जल शिवलिंग पर अर्पित करें और रात्रि में ५ मिनट गहरी श्वास लें।',
    timingHi: 'सोमवार प्रातः व रात्रि सोने से पूर्व',
  },
  mars: {
    titleHi: 'मंगल ऊर्जा संतुलन व क्रोध शमन',
    stepHi: 'मंगलवार को गुड़-चने का प्रसाद बाँटें, हनुमान चालीसा का शांत पाठ करें और नियमित शारीरिक व्यायाम से अतिरिक्त ऊर्जा को दिशा दें।',
    timingHi: 'मंगलवार प्रातः या संध्याकाल',
  },
  mercury: {
    titleHi: 'बुध वाणी-बुद्धि परिष्कार उपाय',
    stepHi: 'घर में तुलसी के पौधे को जल दें, बुधवार को हरी मूंग या पालक का सात्त्विक दान करें और श्री गणेश को दूर्वा अर्पित करें।',
    timingHi: 'बुधवार प्रातःकाल',
  },
  jupiter: {
    titleHi: 'गुरु कृपा व विवेक वृद्धि उपाय',
    stepHi: 'गुरुवार को मस्तक पर हल्दी या केसर का तिलक लगाएँ, केले के वृक्ष को जल दें तथा किसी विद्यार्थी या गुरुजन की सेवा करें।',
    timingHi: 'गुरुवार प्रातः स्नान के पश्चात्',
  },
  venus: {
    titleHi: 'शुक्र सौहार्द व समृद्धि उपाय',
    stepHi: 'घर का मुख्य कक्ष स्वच्छ व सुगंधित रखें, शुक्रवार को सफेद मिठाई या चावल का दान करें और जीवनसाथी के प्रति कृतज्ञता व्यक्त करें।',
    timingHi: 'शुक्रवार प्रातः या गोधूलि बेला',
  },
  saturn: {
    titleHi: 'शनि अनुशासन व कर्म-शुद्धि उपाय',
    stepHi: 'शनिवार संध्या को पीपल के नीचे सरसों के तेल का दीपक जलाएँ, काले तिल या अन्न का दान करें और श्रमिक वर्ग के प्रति विनम्र रहें।',
    timingHi: 'शनिवार सूर्यास्त के पश्चात्',
  },
  rahu: {
    titleHi: 'राहु भ्रम निवारण व एकाग्रता उपाय',
    stepHi: 'घर के उत्तर-पूर्व कोने को अव्यवस्था से मुक्त रखें, पक्षियों को सात अनाज (सप्तधान्य) डालें और सोने से पहले स्क्रीन का उपयोग सीमित करें।',
    timingHi: 'शनिवार प्रातः एवं प्रतिदिन रात्रि',
  },
  ketu: {
    titleHi: 'केतु आध्यात्मिक संतुलन उपाय',
    stepHi: 'प्रतिदिन ५–१० मिनट मौन ध्यान करें, श्री गणेश का स्मरण करें तथा मूक जीवों (श्वान या गौ) को रोटी अर्पित करें।',
    timingHi: 'प्रातः ध्यान काल या मंगलवार/शनिवार',
  },
};

const PLANET_PRECAUTION_MAP: Record<PlanetKey, string> = {
  sun: 'अहंकार, जल्दबाज़ी में अधिकार जताने या वरिष्ठों से अनावश्यक टकराव से बचें; नेत्र व हृदय विश्राम का ध्यान रखें।',
  moon: 'भावनात्मक अस्थिरता, अत्यधिक चिंता और देर रात तक जागने से बचें; क्रोध या उदासी में बड़े निर्णय न लें।',
  mars: 'वाहन चलाते समय गति पर नियंत्रण रखें, तीखी प्रतिक्रिया से बचें और भूमि/साझेदारी कागजात बिना पढ़े हस्ताक्षर न करें।',
  mercury: 'बिना जाँचे वादे करने, त्वचा/तंत्रिका तनाव और दस्तावेज़ी लापरवाही से बचें; वाणी में स्पष्टता रखें।',
  jupiter: 'अति-आत्मविश्वास, अनावश्यक ऋण गारंटी देने और गुरुजनों की सलाह की अनदेखी करने से बचें; मीठे व वसायुक्त भोजन में संयम रखें।',
  venus: 'विलासिता पर अनियंत्रित व्यय, भावनात्मक आसक्ति और दिखावे की प्रवृत्ति से बचें; संबंधों में पारदर्शिता बनाए रखें।',
  saturn: 'कार्य टालने (आलस्य), शॉर्टकट अपनाने और जोड़ों/कमर की अनदेखी से बचें; दीर्घकालिक धैर्य व न्यायशीलता बनाए रखें।',
  rahu: 'त्वरित लाभ के प्रलोभन, अफवाहों पर विश्वास और अनियमित दिनचर्या से दूर रहें; आर्थिक योजनाओं की दोहरी जाँच करें।',
  ketu: 'अचानक कार्य छोड़ने, अकारण विरक्ति या संवादहीनता से बचें; व्यावहारिक कर्तव्यों और आध्यात्मिकता में संतुलन रखें।',
};

const RASHI_LORD_KEY_BY_INDEX: PlanetKey[] = [
  'mars',
  'venus',
  'mercury',
  'moon',
  'sun',
  'mercury',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'saturn',
  'jupiter',
];

function houseDiff(fromRashi: number, toRashi: number): number {
  return ((toRashi - fromRashi + 12) % 12) + 1;
}

function getPlanet(kundali: KundaliData, key: PlanetKey): KundaliPlanetPosition {
  return (
    kundali.planets.find((p) => p.key === key) ?? kundali.planets[0]
  );
}

function getWeakPlanets(kundali: KundaliData): KundaliPlanetPosition[] {
  return kundali.planets.filter(
    (p) =>
      p.dignity === 'debilitated' ||
      p.dignity === 'enemy' ||
      p.isCombust
  );
}

function getStrongPlanets(kundali: KundaliData): KundaliPlanetPosition[] {
  return kundali.planets.filter(
    (p) => p.dignity === 'exalted' || p.dignity === 'own'
  );
}

function getRetrogradePlanets(kundali: KundaliData): KundaliPlanetPosition[] {
  return kundali.planets.filter(
    (p) => p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu'
  );
}

function dedupeRemedies(items: HomeRemedyItem[]): HomeRemedyItem[] {
  const seen = new Set<string>();
  const out: HomeRemedyItem[] = [];
  for (const item of items) {
    if (!seen.has(item.titleHi)) {
      seen.add(item.titleHi);
      out.push(item);
    }
  }
  return out.slice(0, 4);
}

// ============================================================================
// MAIN GENERATOR: DYNAMIC SECTION-SPECIFIC VEDIC ANALYSIS ENGINE
// ============================================================================

function buildKundaliSectionDeepAnalysisCore(
  sectionId: KundaliDeepSectionId,
  input: DeepAnalysisInput
): SectionDeepAnalysis {
  const {
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  } = input;

  const lagnaLordKey = RASHI_LORD_KEY_BY_INDEX[kundali.lagnaRashiIndex] ?? 'sun';
  const lagnaLord = getPlanet(kundali, lagnaLordKey);
  const moon = getPlanet(kundali, 'moon');
  const sun = getPlanet(kundali, 'sun');
  const jupiter = getPlanet(kundali, 'jupiter');
  const saturn = getPlanet(kundali, 'saturn');
  const mars = getPlanet(kundali, 'mars');
  const venus = getPlanet(kundali, 'venus');
  const rahu = getPlanet(kundali, 'rahu');

  const strongPlanets = getStrongPlanets(kundali);
  const weakPlanets = getWeakPlanets(kundali);
  const retroPlanets = getRetrogradePlanets(kundali);
  const activeDoshas = doshReport.items.filter((d) => d.present);
  const activeYogas = yogasReport.activeAuspicious;
  const topHouse = ashtakavargaReport.topThreeHouses[0] ?? ashtakavargaReport.houses[0];
  const weakestHouse = [...ashtakavargaReport.houses].sort(
    (a, b) => a.savBindus - b.savBindus
  )[0];

  const mahaKey = dasha.activeMahadasha.planet.key as PlanetKey;
  const antarKey = dasha.activeAntardasha.planet.key as PlanetKey;
  const mahaName = dasha.activeMahadasha.planet.nameHi;
  const antarName = dasha.activeAntardasha.planet.nameHi;

  // Transit positions relative to Janma Rashi
  const tSat = getPlanet(transitKundali, 'saturn');
  const tJup = getPlanet(transitKundali, 'jupiter');
  const tRahu = getPlanet(transitKundali, 'rahu');
  const tMoon = getPlanet(transitKundali, 'moon');
  const satFromMoon = houseDiff(moon.rashiIndex, tSat.rashiIndex);
  const jupFromMoon = houseDiff(moon.rashiIndex, tJup.rashiIndex);
  const rahuFromMoon = houseDiff(moon.rashiIndex, tRahu.rashiIndex);
  const moonFromMoon = houseDiff(moon.rashiIndex, tMoon.rashiIndex);

  switch (sectionId) {
    // ------------------------------------------------------------------------
    // 1. OVERVIEW — PERSONAL KUNDALI DASHBOARD
    // ------------------------------------------------------------------------
    case 'overview': {
      const strongNames =
        strongPlanets.length > 0
          ? strongPlanets.map((p) => `${p.nameHi} (${p.dignityLabelHi})`).join(', ')
          : `${lagnaLord.nameHi} (लग्नेश, भाव ${lagnaLord.house})`;
      const weakNames =
        weakPlanets.length > 0
          ? weakPlanets.map((p) => p.nameHi).join(', ')
          : 'कोई प्रमुख नीच/अस्त ग्रह नहीं';
      const verdictTone: SectionDeepAnalysis['verdictTone'] =
        activeYogas.length >= 2 && doshReport.highestSeverity !== 'high'
          ? 'positive'
          : doshReport.highestSeverity === 'high'
          ? 'caution'
          : 'balanced';

      return {
        sectionId,
        titleHi: 'समग्र जन्म कुंडली शास्त्रोक्त महाविश्लेषण',
        subtitleHi: 'लग्न, चन्द्र राशि, योग, दोष, अष्टकवर्ग व वर्तमान दशा का संयुक्त निचोड़',
        verdictLabelHi:
          verdictTone === 'positive'
            ? 'सुदृढ़ एवं उन्नतिकारक कुंडली विन्यास'
            : verdictTone === 'caution'
            ? 'सजगता व नियमित शांति से शुभ फलदायी'
            : 'संतुलित कर्म-प्रधान कुंडली विन्यास',
        verdictTone,
        keyMetricsHi: [
          `लग्न: ${kundali.lagnaRashiNameHi} (लग्नेश ${lagnaLord.nameHi} भाव ${lagnaLord.house})`,
          `शुभ योग: ${activeYogas.length}`,
          `दोष: ${activeDoshas.length}`,
          `दशा: ${mahaName}–${antarName}`,
        ],
        analysisResultHi: `आपकी कुंडली ${kundali.lagnaRashiNameHi} लग्न व ${kundali.avakahada.janmaRashiHi} चन्द्र राशि (${kundali.avakahada.janmaNakshatraHi} नक्षत्र, चरण ${kundali.avakahada.janmaPada}) पर आधारित है। लग्नेश ${lagnaLord.nameHi} भाव ${lagnaLord.house} (${lagnaLord.rashiNameHi}) में स्थित हैं। कुंडली में ${strongNames} विशेष बल प्रदान कर रहे हैं, जबकि ${topHouse.titleHi} (${topHouse.savBindus} SAV बिंदु) जीवन का सर्वाधिक समर्थ क्षेत्र है। वर्तमान ${mahaName} महादशा व ${antarName} अन्तर्दशा इस समय आपके कर्म और निर्णयों को प्रत्यक्ष दिशा दे रही है।`,
        effectsHi: [
          `लग्नेश ${lagnaLord.nameHi} के भाव ${lagnaLord.house} में होने से व्यक्तित्व, स्वास्थ्य और जीवन-प्राथमिकताएँ मुख्यतः ${kundali.houses[lagnaLord.house - 1]?.domainHi ?? 'आत्म-विकास'} से जुड़ी रहती हैं।`,
          `जन्म राशि ${kundali.avakahada.janmaRashiHi} एवं ${kundali.avakahada.tattvaHi} तत्व के प्रभाव से आपकी मानसिक प्रकृति संवेदनशील व व्यवहारिक निर्णय लेने में सक्षम बनती है।`,
          activeYogas.length > 0
            ? `सक्रिय ${activeYogas.slice(0, 2).map((y) => y.nameHi).join(' व ')} जीवन में अवसर, प्रतिष्ठा और कठिन समय से उबरने की शक्ति देते हैं।`
            : 'कुंडली में निरंतर परिश्रम, अनुशासन और स्व-निर्मित प्रगति का कर्मयोग प्रमुख प्रभाव डालता है।',
          `कमज़ोर/ध्यान योग्य पक्ष (${weakNames}) व भाव ${weakestHouse.houseNumber} (${weakestHouse.savBindus} बिंदु) वाले क्षेत्र में धैर्य और योजनाबद्ध प्रयास आवश्यक रहते हैं।`,
        ],
        benefitsHi: [
          `${topHouse.titleHi} (${topHouse.savBindus} अष्टकवर्ग बिंदु) में उच्च ग्रह-समर्थन के कारण इस क्षेत्र में अपेक्षाकृत कम बाधाओं से स्थायी सफलता मिलती है।`,
          `नवांश लग्न ${kundali.navamshaLagnaRashiNameHi} होने से आयु के दूसरे चरण और दांपत्य/साझेदारी में परिपक्वता व स्थिरता बढ़ती है।`,
          strongPlanets.length > 0
            ? `${strongPlanets[0].nameHi} के ${strongPlanets[0].dignityLabelHi} बल से संबंधित कारकत्व में स्वाभाविक आत्मविश्वास और संरक्षण प्राप्त होता है।`
            : `वर्तमान ${mahaName}–${antarName} दशा आत्म-विकास और नई कौशल-वृद्धि का ठोस अवसर दे रही है।`,
        ],
        precautionsHi: [
          PLANET_PRECAUTION_MAP[mahaKey],
          weakPlanets.length > 0
            ? `${weakPlanets[0].nameHi} (${weakPlanets[0].dignityLabelHi}${weakPlanets[0].isCombust ? ', अस्त' : ''}) से जुड़े विषयों में जल्दबाज़ी या जोखिम से बचें।`
            : `भाव ${weakestHouse.houseNumber} (${weakestHouse.domainHi}) से जुड़े बड़े निर्णयों में अनुभवी परामर्श लें।`,
          activeDoshas.length > 0
            ? `${activeDoshas[0].nameHi} के कारण आवेशपूर्ण प्रतिक्रिया से बचें और नियमित सात्त्विक शांति नियम अपनाएँ।`
            : 'कुंडली में बड़े दोष न होने पर भी अनियमित दिनचर्या व अहंकार से बचना शुभ फलों की रक्षा करता है।',
        ],
        homeRemediesHi: dedupeRemedies([
          PLANET_HOME_REMEDY_MAP[lagnaLordKey],
          PLANET_HOME_REMEDY_MAP[mahaKey],
          weakPlanets[0]
            ? PLANET_HOME_REMEDY_MAP[weakPlanets[0].key]
            : PLANET_HOME_REMEDY_MAP.sun,
          {
            titleHi: 'प्रातः कुलदेवता एवं तुलसी-दीपक नियम',
            stepHi: 'प्रातः स्नान के बाद तांबे के लोटे से सूर्य को जल दें और संध्या समय घर के ईशान कोण या तुलसी के पास घी का दीपक जलाएँ।',
            timingHi: 'प्रतिदिन प्रातः व संध्याकाल',
          },
        ]),
        scriptures: [
          SCRIPTURES.bphsLagna,
          SCRIPTURES.phaladeepika,
          SCRIPTURES.brihatJataka,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 2. LAGNA, NAVAMSHA (D9) & 12-HOUSE CHART ANALYSIS
    // ------------------------------------------------------------------------
    case 'lagna-main': {
      const kendraPlanets = kundali.planets.filter((p) => [1, 4, 7, 10].includes(p.house));
      const trikonaPlanets = kundali.planets.filter((p) => [1, 5, 9].includes(p.house));
      const dusthanaPlanets = kundali.planets.filter((p) => [6, 8, 12].includes(p.house));
      const vargottama = kundali.planets.filter(
        (p) => p.rashiIndex === p.navamshaRashiIndex
      );

      return {
        sectionId,
        titleHi: 'लग्न, नवांश (D9) एवं द्वादश भाव गहन विश्लेषण',
        subtitleHi: 'केंद्र–त्रिकोण संतुलन, वर्गोत्तम बल एवं लग्नेश स्थिति का शास्त्रोक्त फल',
        verdictLabelHi:
          kendraPlanets.length >= 3 || vargottama.length > 0
            ? 'प्रबल केंद्र व नवांश आधार'
            : dusthanaPlanets.length >= 4
            ? 'संघर्ष के बाद रूपांतरणकारी उन्नति'
            : 'संतुलित द्वादश-भाव संरचना',
        verdictTone:
          kendraPlanets.length >= 3 || vargottama.length > 0
            ? 'positive'
            : dusthanaPlanets.length >= 4
            ? 'caution'
            : 'balanced',
        keyMetricsHi: [
          `केंद्र ग्रह: ${kendraPlanets.length}`,
          `त्रिकोण ग्रह: ${trikonaPlanets.length}`,
          `दुस्थान (6/8/12): ${dusthanaPlanets.length}`,
          `वर्गोत्तम ग्रह: ${vargottama.length}`,
        ],
        analysisResultHi: `${kundali.lagnaRashiNameHi} लग्न (${kundali.avakahada.lagnaDegreeFormatted}) के स्वामी ${lagnaLord.nameHi} भाव ${lagnaLord.house} (${lagnaLord.rashiNameHi}) में और नवांश लग्न ${kundali.navamshaLagnaRashiNameHi} में है। केंद्र भावों (1, 4, 7, 10) में ${kendraPlanets.length} ग्रह तथा त्रिकोण (1, 5, 9) में ${trikonaPlanets.length} ग्रह स्थित हैं।${
          vargottama.length > 0
            ? ` विशेष रूप से ${vargottama.map((p) => p.nameHi).join(', ')} वर्गोत्तम (D1 व D9 दोनों में समान राशि) होकर अत्यंत स्थायी शुभ बल प्रदान कर रहे हैं।`
            : ' D1 लग्न चक्र और D9 नवांश चक्र का संयुक्त अध्ययन दर्शाता है कि निरंतर अनुभव के साथ आपके निर्णयों की परिपक्वता बढ़ती जाती है।'
        }`,
        effectsHi: [
          `लग्न नक्षत्र ${kundali.lagnaNakshatraHi} (चरण ${kundali.lagnaPada}) आपके बाह्य व्यक्तित्व, शारीरिक ऊर्जा और प्रथम प्रभाव को विशिष्ट पहचान देता है।`,
          kendraPlanets.length > 0
            ? `केंद्र में स्थित ${kendraPlanets.map((p) => p.nameHi).join(', ')} कर्मक्षेत्र, गृह-सुख और सामाजिक प्रतिष्ठा के स्तंभ बनते हैं।`
            : 'केंद्र भाव रिक्त होने पर भावेशों की स्थिति और दृष्टि जीवन में स्थिरता प्रदान करती है।',
          dusthanaPlanets.length > 0
            ? `भाव 6, 8 या 12 में स्थित ${dusthanaPlanets.map((p) => `${p.nameHi} (भाव ${p.house})`).join(', ')} शोध, सेवा, विदेश संपर्क या प्रतिस्पर्धा के माध्यम से अनुभव देते हैं।`
            : 'दुस्थान भावों में अधिक भार न होने से अनावश्यक बाधाएँ व आकस्मिक व्यय नियंत्रित रहते हैं।',
        ],
        benefitsHi: [
          vargottama.length > 0
            ? `वर्गोत्तम ${vargottama.map((p) => p.nameHi).join(', ')} दशा-अन्तर्दशा में स्थायी सम्मान, विश्वास और दीर्घकालिक फल देते हैं।`
            : `नवांश लग्न ${kundali.navamshaLagnaRashiNameHi} जीवन के उत्तरार्ध में धर्म, विवाह और कौशल को परिपक्व करता है।`,
          `लग्नेश ${lagnaLord.nameHi} की सक्रियता आत्मबल, स्वास्थ्य पुनर्प्राप्ति और स्वतंत्र निर्णय लेने की क्षमता को सहारा देती है।`,
          `त्रिकोण व केंद्र भावों के समन्वय से शिक्षा, संतान, भाग्य और कर्म के मध्य संतुलन स्थापित होता है।`,
        ],
        precautionsHi: [
          `लग्नेश ${lagnaLord.nameHi} से संबंधित सावधानी: ${PLANET_PRECAUTION_MAP[lagnaLordKey]}`,
          dusthanaPlanets.length > 0
            ? `भाव 6/8/12 में स्थित ग्रहों (${dusthanaPlanets.map((p) => p.nameHi).join(', ')}) की दशा में ऋण, वाद-विवाद और गुप्त तनाव से दूर रहें।`
            : 'किसी भी रिक्त भाव को कमज़ोर न समझें; उसके भावेश के दिन व कारकत्व का सम्मान करें।',
          'नवांश (D9) में कमजोर या शत्रु राशि में जाने वाले ग्रह के क्षेत्र में धैर्य और सतत अभ्यास आवश्यक है।',
        ],
        homeRemediesHi: dedupeRemedies([
          PLANET_HOME_REMEDY_MAP[lagnaLordKey],
          dusthanaPlanets[0]
            ? PLANET_HOME_REMEDY_MAP[dusthanaPlanets[0].key]
            : PLANET_HOME_REMEDY_MAP.jupiter,
          {
            titleHi: 'लग्न शुद्धि हेतु ब्रह्ममुहूर्त जल व प्राणायाम',
            stepHi: 'प्रातः उठकर दोनों हथेलियों का दर्शन करें, तांबे के बर्तन में रखा जल पिएँ और ५ मिनट अनुलोम-विलोम कर लग्न-ऊर्जा संतुलित करें।',
            timingHi: 'प्रतिदिन प्रातःकाल',
          },
        ]),
        scriptures: [
          SCRIPTURES.bphsLagna,
          SCRIPTURES.brihatJataka,
          SCRIPTURES.saravali,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 3. SOUTH INDIAN RASHI CHAKRA (राशि चक्र एवं तत्व-स्वभाव)
    // ------------------------------------------------------------------------
    case 'rashi-chakra': {
      const counts = { fire: 0, earth: 0, air: 0, water: 0 };
      const modalities = { movable: 0, fixed: 0, dual: 0 };
      for (const p of kundali.planets) {
        const mod4 = p.rashiIndex % 4;
        if (mod4 === 0) counts.fire += 1;
        else if (mod4 === 1) counts.earth += 1;
        else if (mod4 === 2) counts.air += 1;
        else counts.water += 1;

        const mod3 = p.rashiIndex % 3;
        if (mod3 === 0) modalities.movable += 1;
        else if (mod3 === 1) modalities.fixed += 1;
        else modalities.dual += 1;
      }

      const dominantTattva = [
        { name: 'अग्नि तत्व (मेष/सिंह/धनु)', count: counts.fire },
        { name: 'पृथ्वी तत्व (वृषभ/कन्या/मकर)', count: counts.earth },
        { name: 'वायु तत्व (मिथुन/तुला/कुम्भ)', count: counts.air },
        { name: 'जल तत्व (कर्क/वृश्चिक/मीन)', count: counts.water },
      ].sort((a, b) => b.count - a.count)[0];

      const weakestTattva = [
        { name: 'अग्नि तत्व', count: counts.fire },
        { name: 'पृथ्वी तत्व', count: counts.earth },
        { name: 'वायु तत्व', count: counts.air },
        { name: 'जल तत्व', count: counts.water },
      ].sort((a, b) => a.count - b.count)[0];

      const dominantModality =
        modalities.movable >= modalities.fixed && modalities.movable >= modalities.dual
          ? 'चर (गतिशील व पहल करने वाली)'
          : modalities.fixed >= modalities.dual
          ? 'स्थिर (दृढ़ निश्चयी व टिकाऊ)'
          : 'द्विस्वभाव (लचीली व बहुमुखी)';

      return {
        sectionId,
        titleHi: 'राशि चक्र, पंचतत्व एवं चर–स्थिर–द्विस्वभाव विश्लेषण',
        subtitleHi: 'दक्षिण भारतीय स्थिर-राशि पद्धति में ग्रह-राशि वितरण व कालपुरुष संतुलन',
        verdictLabelHi: `${dominantTattva.name.split(' ')[0]} तत्व प्रधान · ${dominantModality.split(' ')[0]} प्रवृत्ति`,
        verdictTone: weakestTattva.count === 0 ? 'caution' : 'balanced',
        keyMetricsHi: [
          `अग्नि: ${counts.fire} · पृथ्वी: ${counts.earth}`,
          `वायु: ${counts.air} · जल: ${counts.water}`,
          `चर/स्थिर/द्वि: ${modalities.movable}/${modalities.fixed}/${modalities.dual}`,
        ],
        analysisResultHi: `दक्षिण भारतीय स्थिर राशि चक्र में आपके नवग्रहों का सर्वाधिक संकेंद्रण ${dominantTattva.name} (${dominantTattva.count} ग्रह) में तथा ${dominantModality} राशियों में दिखाई देता है। लग्न ${kundali.lagnaRashiNameHi} राशि में और चन्द्रमा ${kundali.avakahada.janmaRashiHi} राशि में होने से कालपुरुष चक्र के प्राकृतिक स्वाभाव और आपके व्यक्तिगत कर्मभावों के बीच एक स्पष्ट ऊर्जा-प्रवाह बनता है।`,
        effectsHi: [
          `${dominantTattva.name} की प्रधानता आपके निर्णयों, कार्यशैली और समस्या-समाधान के दृष्टिकोण को प्रत्यक्ष प्रभावित करती है।`,
          `${dominantModality} राशियों के प्रभाव से आप परिवर्तनों और दीर्घकालिक लक्ष्यों के प्रति एक निश्चित गति व स्थिरता बनाए रखते हैं।`,
          weakestTattva.count <= 1
            ? `${weakestTattva.name} में ग्रह संख्या कम (${weakestTattva.count}) होने से उस तत्व से जुड़े गुण (धैर्य, व्यावहारिकता, संवाद या संवेदनशीलता) सचेत अभ्यास से विकसित करने होते हैं।`
            : 'चारों तत्वों (अग्नि, पृथ्वी, वायु, जल) में ग्रहों की उपस्थिति आपको हर परिस्थिति में ढलने का संतुलित गुण देती है।',
        ],
        benefitsHi: [
          'दक्षिण भारतीय राशि चक्र में राशियाँ स्थिर होने से ग्रह-दृष्टि, राशि-मैत्री और गोचर तुलना एक दृष्टि में सटीक समझ आती है।',
          `प्रबल ${dominantTattva.name.split(' ')[0]} ऊर्जा आपको अपने प्रमुख कौशल क्षेत्र में तेज पकड़ और आत्मविश्वास प्रदान करती है।`,
          `नवांश (D9) से राशि चक्र की तुलना करने पर विवाह, साझेदारी और आध्यात्मिक परिपक्वता के शुभ संकेत स्पष्ट होते हैं।`,
        ],
        precautionsHi: [
          counts.fire >= 4
            ? 'अग्नि तत्व की अधिकता से जल्दबाज़ी, पित्त-प्रकोप व क्रोध बढ़ सकता है — शीतल पेय और धैर्य रखें।'
            : counts.water >= 4
            ? 'जल तत्व की अधिकता से अधिक भावुकता या अनिर्णय हो सकता है — तर्क और सीमा-निर्धारण का अभ्यास करें।'
            : counts.air >= 4
            ? 'वायु तत्व की अधिकता से विचारों का बिखराव हो सकता है — एक समय में एक मुख्य लक्ष्य पर केंद्रित रहें।'
            : 'पृथ्वी तत्व की अधिकता में जड़ता या परिवर्तन के प्रति संकोच से बचें; समय के साथ लचीलापन रखें।',
          'राशि स्वामी की स्थिति देखे बिना केवल खाली राशि-वर्ग को अशुभ न मानें।',
          `कमज़ोर तत्व (${weakestTattva.name}) के संतुलन हेतु उचित आहार, विश्राम और दिनचर्या का ध्यान रखें।`,
        ],
        homeRemediesHi: dedupeRemedies([
          {
            titleHi: 'अग्नि–जल पंचतत्व संतुलन अभ्यास',
            stepHi: 'प्रातः खुले आकाश के नीचे ५ मिनट सूर्य प्रकाश में बैठें और मिट्टी या तांबे के पात्र का शुद्ध जल ग्रहण करें।',
            timingHi: 'प्रतिदिन सूर्योदय के समय',
          },
          PLANET_HOME_REMEDY_MAP[lagnaLordKey],
          PLANET_HOME_REMEDY_MAP.moon,
        ]),
        scriptures: [
          SCRIPTURES.brihatJataka,
          SCRIPTURES.bphsLagna,
          SCRIPTURES.saravali,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 4. GRAHA STHITI SKY MAP (ग्रह बल, वक्री, अस्त, उच्च–नीच)
    // ------------------------------------------------------------------------
    case 'graha-sthiti': {
      const combustPlanets = kundali.planets.filter((p) => p.isCombust);
      const exaltedList = kundali.planets.filter((p) => p.dignity === 'exalted');
      const ownList = kundali.planets.filter((p) => p.dignity === 'own');
      const debilList = kundali.planets.filter((p) => p.dignity === 'debilitated');

      return {
        sectionId,
        titleHi: 'नवग्रह खगोलीय बल, उच्च–नीच, वक्री व अस्त विश्लेषण',
        subtitleHi: 'निरयण क्रांतिवृत्त (360°), ग्रह दीप्तादि अवस्था एवं चेष्टा बल का परिणाम',
        verdictLabelHi:
          exaltedList.length + ownList.length >= 2 && debilList.length === 0
            ? 'उच्च ग्रह-तेज एवं सुदृढ़ खगोलीय बल'
            : debilList.length > 0 || combustPlanets.length >= 2
            ? 'कुछ ग्रहों को पोषण व शांति अपेक्षित'
            : 'मध्यम व व्यावहारिक ग्रह-बल संतुलन',
        verdictTone:
          exaltedList.length + ownList.length >= 2 && debilList.length === 0
            ? 'positive'
            : debilList.length > 0 || combustPlanets.length >= 2
            ? 'caution'
            : 'balanced',
        keyMetricsHi: [
          `उच्च/स्वराशि: ${exaltedList.length + ownList.length}`,
          `नीच/शत्रु: ${weakPlanets.length}`,
          `वक्री: ${retroPlanets.length}`,
          `सूर्य-अस्त: ${combustPlanets.length}`,
        ],
        analysisResultHi: `लाहड़ी निरयण अयनांश (${kundali.ayanamsaFormatted}) के आधार पर आपकी जन्म कुंडली में ${
          strongPlanets.length > 0
            ? `${strongPlanets.map((p) => `${p.nameHi} (${p.rashiNameHi}, ${p.dignityLabelHi})`).join(', ')} प्रबल अवस्था में हैं`
            : 'सभी ग्रह मध्यम व व्यावहारिक अवस्था में हैं'
        }।${
          retroPlanets.length > 0
            ? ` ${retroPlanets.map((p) => p.nameHi).join(', ')} वक्री होकर उच्च चेष्टा बल (गहन आंतरिक प्रयास) दर्शाते हैं।`
            : ' सभी मुख्य ग्रह मार्गी गति में होकर सीधी और स्पष्ट प्रगति दर्शाते हैं।'
        }${
          combustPlanets.length > 0
            ? ` सूर्य से अत्यंत निकट होने के कारण ${combustPlanets.map((p) => p.nameHi).join(', ')} अस्त अवस्था में हैं।`
            : ''
        }`,
        effectsHi: [
          strongPlanets.length > 0
            ? `उच्च/स्वराशि ग्रह (${strongPlanets.map((p) => p.nameHi).join(', ')}) अपने कारकत्व और भाव-स्वामित्व में स्पष्ट सफलता व संरक्षण देते हैं।`
            : 'मित्र व सम राशि स्थित ग्रह निरंतर प्रयास और अच्छे संग से क्रमशः उन्नति देते हैं।',
          retroPlanets.length > 0
            ? `वक्री ${retroPlanets.map((p) => p.nameHi).join(', ')} जीवन में पुनर्मूल्यांकन, गहरी एकाग्रता और दूसरे प्रयास में बड़ी सफलता का संकेत देते हैं।`
            : 'मार्गी ग्रहों के कारण जीवन के प्रमुख निर्णय अपेक्षाकृत सीधे क्रम में आगे बढ़ते हैं।',
          combustPlanets.length > 0
            ? `अस्त ${combustPlanets.map((p) => p.nameHi).join(', ')} के बाहरी फल में थोड़ी देरी या संकोच हो सकता है, किंतु सूर्य की सात्त्विकता से आंतरिक तेज बढ़ता है।`
            : 'सूर्य से सुरक्षित दूरी के कारण किसी ग्रह का तेज दब नहीं रहा है।',
        ],
        benefitsHi: [
          'सटीक निरयण अंश व नक्षत्र पाद से यह स्पष्ट होता है कि कौन-सा ग्रह युवावस्था (12°–18°) में सर्वाधिक पूर्ण फल दे रहा है।',
          retroPlanets.length > 0
            ? `वक्री ग्रहों का चेष्टा बल कठिन चुनौतियों में असाधारण धैर्य और गहरा शोध-कौशल देता है।`
            : `सूर्य (${sun.degreeFormatted}) व चन्द्र (${moon.degreeFormatted}) की स्पष्ट स्थिति आत्मा व मन के बीच व्यावहारिक तालमेल बनाती है।`,
          'जन्म आकाश और वर्तमान गोचर आकाश की तुलना से शुभ समय व संवेदनशील अंश तुरंत पहचाने जा सकते हैं।',
        ],
        precautionsHi: [
          combustPlanets.length > 0
            ? `अस्त ${combustPlanets.map((p) => p.nameHi).join(', ')} के कारकत्व में अहंकार से बचें और नियमित दान/मंत्र से उस ग्रह को शांत व पुष्ट करें।`
            : '0°–2° (बाल्यावस्था) या 28°–30° (वृद्धावस्था) संधि अंश वाले ग्रह के विषयों में अतिरिक्त धैर्य रखें।',
          debilList.length > 0
            ? `नीच राशि में स्थित ${debilList.map((p) => p.nameHi).join(', ')} के लिए बिना योग्य परामर्श के रत्न न पहनें — मंत्र व घरेलू दान सर्वोत्तम हैं।`
            : 'किसी भी ग्रह के प्रतिकूल गोचर में त्वरित जोखिम लेने के बजाय क्रमिक योजना अपनाएँ।',
          retroPlanets.length > 0
            ? `वक्री ${retroPlanets[0].nameHi} के क्षेत्र में बार-बार संदेह करने से बचें; निर्णय लेकर उस पर टिके रहें।`
            : 'ग्रह बल के अनुसार अपनी दिनचर्या में प्रातःकालीन सूर्य व ध्यान को स्थान दें।',
        ],
        homeRemediesHi: dedupeRemedies([
          ...(weakPlanets.slice(0, 2).map((p) => PLANET_HOME_REMEDY_MAP[p.key])),
          ...(combustPlanets.slice(0, 1).map((p) => PLANET_HOME_REMEDY_MAP[p.key])),
          PLANET_HOME_REMEDY_MAP.sun,
          PLANET_HOME_REMEDY_MAP.jupiter,
        ]),
        scriptures: [
          SCRIPTURES.suryaSiddhanta,
          SCRIPTURES.saravali,
          SCRIPTURES.bphsLagna,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 5. ASHTAKAVARGA & SARVASHTAKAVARGA (अष्टकवर्ग ३३७ बिंदु विश्लेषण)
    // ------------------------------------------------------------------------
    case 'ashtakavarga': {
      const strongCount = ashtakavargaReport.strongHouses.length;
      const effortCount = ashtakavargaReport.effortHouses.length;
      const house11 = ashtakavargaReport.houses[10];
      const house12 = ashtakavargaReport.houses[11];
      const incomeStronger = house11.savBindus >= house12.savBindus;

      return {
        sectionId,
        titleHi: 'सर्वाष्टकवर्ग (337 बिंदु) एवं भिन्नाष्टकवर्ग फल विश्लेषण',
        subtitleHi: 'पाराशरी बिंदु-बल के अनुसार सर्वाधिक समर्थ भाव, आय-व्यय संतुलन व गोचर निर्देश',
        verdictLabelHi:
          strongCount >= 4 && incomeStronger
            ? 'उच्च बिंदु-बल व सुदृढ़ संचय योग'
            : effortCount >= 4
            ? 'लक्ष्य-केंद्रित प्रयास व संयम अपेक्षित'
            : 'संतुलित ३३७-बिंदु वितरण',
        verdictTone:
          strongCount >= 4 && incomeStronger
            ? 'positive'
            : effortCount >= 4
            ? 'caution'
            : 'balanced',
        keyMetricsHi: [
          `प्रबल भाव (30+): ${strongCount}`,
          `प्रयास भाव (≤24): ${effortCount}`,
          `केंद्र औसत: ${ashtakavargaReport.kendraAvg}`,
          `लाभ/व्यय: ${house11.savBindus}/${house12.savBindus}`,
        ],
        analysisResultHi: `पाराशरी सर्वाष्टकवर्ग (कुल 337 बिंदु) में आपके सर्वाधिक प्रबल भाव ${ashtakavargaReport.topThreeHouses
          .map((h) => `भाव ${h.houseNumber} (${h.savBindus} बिंदु)`)
          .join(', ')} हैं। केंद्र भावों का औसत ${ashtakavargaReport.kendraAvg} तथा त्रिकोण भावों का औसत ${ashtakavargaReport.trikonaAvg} बिंदु है। ${ashtakavargaReport.incomeVsExpenseHi} वहीं भाव ${weakestHouse.houseNumber} (${weakestHouse.titleHi}) में ${weakestHouse.savBindus} बिंदु होने से इस क्षेत्र में अनुशासन व योजना विशेष फलदायी रहेगी।`,
        effectsHi: [
          `भाव ${topHouse.houseNumber} (${topHouse.domainHi}) में ${topHouse.savBindus} बिंदु होने से जब भी कोई ग्रह यहाँ से गोचर करेगा, तब उत्तम परिणाम मिलने की संभावना अधिक रहेगी।`,
          incomeStronger
            ? `लाभ भाव (${house11.savBindus}) व्यय भाव (${house12.savBindus}) से अधिक होने से आर्थिक संचय और निवेश संरक्षण का स्वाभाविक लाभ मिलता है।`
            : `व्यय भाव (${house12.savBindus}) लाभ भाव (${house11.savBindus}) से अधिक होने से बजट अनुशासन और दान/आध्यात्मिक कार्यों में धन का सदुपयोग आवश्यक है।`,
          `प्रयास-योग्य भाव (${ashtakavargaReport.effortHouses.map((h) => `भाव ${h.houseNumber}`).join(', ') || 'कोई नहीं'}) में सफलता तुरंत न मिलकर निरंतर साधना और धैर्य से प्राप्त होती है।`,
        ],
        benefitsHi: [
          `केंद्र (${ashtakavargaReport.kendraAvg}) व त्रिकोण (${ashtakavargaReport.trikonaAvg}) का बिंदु संतुलन जीवन में कठिन गोचरों के दौरान भी सुरक्षा कवच देता है।`,
          'भिन्नाष्टकवर्ग में 5 या अधिक बिंदु वाली राशियों में ग्रहों का गोचर नई शुरुआत, यात्रा, निवेश और उन्नति के लिए अत्यंत श्रेष्ठ माना गया है।',
          'अष्टकवर्ग गणितीय रूप से यह तय करने में सहायक है कि किस जीवन-क्षेत्र में स्वाभाविक गति है और कहाँ अतिरिक्त कौशल लगाना चाहिए।',
        ],
        precautionsHi: [
          `भाव ${weakestHouse.houseNumber} (${weakestHouse.domainHi}, ${weakestHouse.savBindus} बिंदु) से जुड़े मामलों में उधार, जल्दबाज़ी या बिना अनुबंध के कार्य से बचें।`,
          'जिस राशि में किसी ग्रह के भिन्नाष्टकवर्ग में 0–2 बिंदु हों, उस ग्रह के वहाँ गोचर करने पर बड़े जोखिम टालें।',
          !incomeStronger
            ? 'आय की तुलना में आकस्मिक खर्च बढ़ने की प्रवृत्ति से बचने हेतु मासिक बचत को स्वचालित (नियमित) रखें।'
            : 'उच्च बिंदु वाले भावों में अति-आत्मविश्वास न करें; निरंतर कर्म ही बिंदुओं को फलित करता है।',
        ],
        homeRemediesHi: dedupeRemedies([
          {
            titleHi: 'कम बिंदु वाले भाव-स्वामी का साप्ताहिक दान',
            stepHi: `भाव ${weakestHouse.houseNumber} (${weakestHouse.rashiNameHi}) के स्वामी ग्रह के वार पर अन्न, जल या वस्त्र का छोटा सात्त्विक दान करें।`,
            timingHi: 'सप्ताह में एक बार प्रातःकाल',
          },
          PLANET_HOME_REMEDY_MAP.jupiter,
          PLANET_HOME_REMEDY_MAP.saturn,
        ]),
        scriptures: [
          SCRIPTURES.bphsAshtakavarga,
          SCRIPTURES.phaladeepika,
          SCRIPTURES.jatakaParijata,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 6. REMEDIES DASHBOARD (एकीकृत उपाय एवं साधना योजना)
    // ------------------------------------------------------------------------
    case 'remedies-dashboard': {
      return {
        sectionId,
        titleHi: 'व्यक्तिगत वैदिक उपाय एवं सात्त्विक साधना विश्लेषण',
        subtitleHi: 'कमज़ोर ग्रह, जन्म नक्षत्र, दोष व वर्तमान दशा के संयुक्त निवारण का शास्त्रीय क्रम',
        verdictLabelHi:
          activeDoshas.length === 0 && weakPlanets.length <= 1
            ? 'नियमित पोषण व शुभवृद्धि उपाय पर्याप्त'
            : 'क्रमिक सात्त्विक शांति व अनुशासन अपेक्षित',
        verdictTone:
          activeDoshas.length === 0 && weakPlanets.length <= 1
            ? 'positive'
            : 'balanced',
        keyMetricsHi: [
          `प्राथमिक ग्रह: ${Math.max(1, weakPlanets.length)}`,
          `सक्रिय दोष: ${activeDoshas.length}`,
          `जन्म नक्षत्र: ${kundali.avakahada.janmaNakshatraHi}`,
          `दशा: ${mahaName}–${antarName}`,
        ],
        analysisResultHi: `शास्त्रों के अनुसार उपाय का अर्थ ग्रहों से भयभीत होना नहीं, बल्कि अपने आचरण, मन, दान और मंत्र-ध्वनि द्वारा ग्रह-ऊर्जा के साथ समरसता स्थापित करना है। आपकी कुंडली के अनुसार प्रथम प्राथमिकता वर्तमान ${mahaName}–${antarName} दशा, जन्म नक्षत्र ${kundali.avakahada.janmaNakshatraHi}${
          weakPlanets.length > 0 ? ` तथा ${weakPlanets.map((p) => p.nameHi).join(', ')} के बल-संतुलन` : ''
        } को देनी चाहिए।`,
        effectsHi: [
          'नियमित सात्त्विक मंत्र व दान से मानसिक उद्वेग घटता है और निर्णय लेने की स्पष्टता बढ़ती है।',
          'सप्ताह के वार के अनुसार छोटे घरेलू नियम अपनाने से अनुशासन स्वतः जीवन का हिस्सा बन जाता है।',
          'क्रूर ग्रहों की शांति और शुभ ग्रहों के पोषण से कठिन दशा-गोचर के तीव्र प्रभाव सौम्य हो जाते हैं।',
        ],
        benefitsHi: [
          'बिना किसी महँगे कर्मकाण्ड के घर पर ही श्रद्धापूर्वक किए जाने वाले दान, जल-अर्पण और जप दीर्घकालिक शांति देते हैं।',
          'सकारात्मक दिनचर्या, सत्यवादिता और माता-पिता/गुरुजनों की सेवा से नवग्रह स्वतः अनुकूल होने लगते हैं।',
          'उपायों को नियमित ट्रैक करने से साधना में निरंतरता और आत्मबल दोनों बढ़ते हैं।',
        ],
        precautionsHi: [
          'एक साथ १०–१५ उपाय आरंभ न करें; पहले केवल २–३ सरल घरेलू व मंत्र उपाय चुनकर कम-से-कम ४१ दिन नियमित करें।',
          'बिना जन्म-कुंडली की पूर्ण दशा व मारक-योगकारक जाँच के कोई भी महंगा रत्न (Gemstone) धारण न करें।',
          'अंधविश्वास, भय दिखाने वाले महंगे टोटकों या तामसिक विधियों से सर्वथा दूर रहें।',
        ],
        homeRemediesHi: dedupeRemedies([
          PLANET_HOME_REMEDY_MAP[mahaKey],
          PLANET_HOME_REMEDY_MAP[antarKey],
          weakPlanets[0]
            ? PLANET_HOME_REMEDY_MAP[weakPlanets[0].key]
            : PLANET_HOME_REMEDY_MAP[lagnaLordKey],
          {
            titleHi: 'पंचमहायज्ञ — प्रतिदिन प्रथम ग्रास दान',
            stepHi: 'प्रतिदिन भोजन से पहले गौ, पक्षी या किसी जरूरतमंद के निमित्त थोड़ा सात्त्विक अन्न निकालना सर्वग्रह शांति का श्रेष्ठ गृहस्थ उपाय है।',
            timingHi: 'प्रतिदिन भोजन से पूर्व',
          },
        ]),
        scriptures: [
          SCRIPTURES.bphsShanti,
          SCRIPTURES.matsyaPurana,
          SCRIPTURES.yajnavalkyaSmriti,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 7. KUNDALI YOGAS (राजयोग, धनयोग व पंचमहापुरुष योग)
    // ------------------------------------------------------------------------
    case 'kundali-yogas': {
      const challengeCount = yogasReport.activeChallenging.length;
      const topYogaNames = activeYogas.slice(0, 3).map((y) => y.nameHi).join(', ');

      return {
        sectionId,
        titleHi: 'कुंडली राजयोग, धनयोग एवं शुभ–अशुभ योग फल विश्लेषण',
        subtitleHi: 'योगों की सक्रियता, दशा-काल में फलित होने की शर्तें एवं संरक्षण उपाय',
        verdictLabelHi:
          activeYogas.length >= 3
            ? `उच्च योग-संपन्न (${activeYogas.length} शुभ योग सक्रिय)`
            : activeYogas.length >= 1
            ? `सक्रिय शुभ योग (${activeYogas.length}) · कर्म से फलित`
            : 'स्व-परिश्रम व कर्मयोग प्रधान कुंडली',
        verdictTone:
          activeYogas.length >= 2 && challengeCount === 0
            ? 'positive'
            : challengeCount >= 2
            ? 'caution'
            : 'balanced',
        keyMetricsHi: [
          `शुभ योग: ${activeYogas.length}`,
          `चुनौतीपूर्ण योग: ${challengeCount}`,
          `भंग/सौम्य योग: ${yogasReport.neutralizedYogas.length}`,
        ],
        analysisResultHi:
          activeYogas.length > 0
            ? `आपकी कुंडली में ${topYogaNames} सहित कुल ${activeYogas.length} शुभ योग सक्रिय हैं। शास्त्रीय नियम के अनुसार कोई भी राजयोग या धनयोग तब अपने पूर्ण उत्कर्ष पर फलित होता है जब उस योग को बनाने वाले ग्रहों की महादशा, अन्तर्दशा या शुभ गोचर चले और वे ग्रह नीच या अस्त न हों।${
                challengeCount > 0
                  ? ` साथ ही ${yogasReport.activeChallenging.map((y) => y.nameHi).join(', ')} के प्रति जागरूक रहकर शांति उपाय अपनाना लाभप्रद रहेगा।`
                  : ''
              }`
            : 'आपकी कुंडली में विशिष्ट पारंपरिक राजयोग कम होने पर भी लग्नेश, अष्टकवर्ग बल और दशा-क्रम के आधार पर निरंतर परिश्रम व व्यावहारिक कौशल से स्थायी सफलता प्राप्त होती है।',
        effectsHi: [
          activeYogas.length > 0
            ? `${activeYogas[0].nameHi} के प्रभाव से जीवन में बुद्धि, प्रतिष्ठा, नेतृत्व या आर्थिक विस्तार के महत्वपूर्ण अवसर बनते हैं।`
            : 'सामान्य ग्रह योगों में सफलता धीरे-धीरे किंतु अत्यंत मजबूत और स्थायी आधार पर निर्मित होती है।',
          yogasReport.neutralizedYogas.length > 0
            ? `${yogasReport.neutralizedYogas.map((y) => y.nameHi).join(', ')} का भंग/सौम्यीकरण होने से प्रारंभिक बाधा के बाद विशेष उन्नति मिलती है।`
            : 'योगकारक ग्रहों के मित्र-क्षेत्र या केंद्र-त्रिकोण में होने से समाज व कार्यक्षेत्र में सम्मान प्राप्त होता है।',
          'योग बनाने वाले ग्रहों की दशा में अचानक अवसर, पदोन्नति या शुभ पारिवारिक घटनाएँ घटित होती हैं।',
        ],
        benefitsHi: [
          'सक्रिय शुभ योग कठिन परिस्थितियों में भी मार्गदर्शक, संसाधन और सही निर्णय-क्षमता उपलब्ध कराते हैं।',
          'बृहस्पति या बुध से जुड़े शुभ योग शिक्षा, परामर्श, व्यवसाय और वाणी-प्रभाव को दीर्घकालिक रूप से बढ़ाते हैं।',
          'सही समय (संबंधित ग्रह की दशा/गोचर) पहचानकर प्रयास करने से योग का फल कई गुना बढ़ जाता है।',
        ],
        precautionsHi: [
          'केवल शुभ योग होने से आलस्य न करें — शास्त्र कहते हैं कि उद्यम (कर्म) के बिना राजयोग भी सुप्त रहते हैं।',
          challengeCount > 0
            ? `${yogasReport.activeChallenging[0].nameHi} के कारण अनियोजित ऋण, व्यर्थ विवाद या भावनात्मक एकाकीपन से बचें।`
            : 'अहंकार और नैतिक नियमों के उल्लंघन से शुभ योगों का फल क्षीण होता है — सदैव धर्मसम्मत मार्ग चुनें।',
          'यदि योगकारक ग्रह अस्त या पीड़ित हो तो पहले उसकी शांति और पोषण पर ध्यान दें।',
        ],
        homeRemediesHi: dedupeRemedies([
          PLANET_HOME_REMEDY_MAP.jupiter,
          PLANET_HOME_REMEDY_MAP[lagnaLordKey],
          {
            titleHi: 'शुभ योग जाग्रति हेतु श्री सूक्त / विष्णु सहस्रनाम पाठ',
            stepHi: 'गुरुवार या शुक्रवार प्रातः शुद्ध मन से श्री सूक्त या विष्णु स्तुति का पाठ करें और घर में सत्य व स्वच्छता का वातावरण रखें।',
            timingHi: 'गुरुवार व शुक्रवार प्रातः',
          },
        ]),
        scriptures: [
          SCRIPTURES.bphsYogas,
          SCRIPTURES.phaladeepika,
          SCRIPTURES.jatakaParijata,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 8. KUNDALI DOSH ANALYSIS (मांगलिक, कालसर्प, पितृ, ग्रहण, साढ़ेसाती)
    // ------------------------------------------------------------------------
    case 'dosh-analysis': {
      const presentList = activeDoshas.map((d) => `${d.nameHi} (${d.severityLabelHi})`);
      const hasHigh = doshReport.highestSeverity === 'high';
      const hasAny = activeDoshas.length > 0;

      return {
        sectionId,
        titleHi: 'दोष परीक्षण — प्रभाव, भंग नियम, सावधानियाँ व घरेलू शांति',
        subtitleHi: 'मांगलिक, कालसर्प, पितृ, ग्रहण, गुरु-चाण्डाल एवं शनि साढ़ेसाती का संतुलित विवेचन',
        verdictLabelHi: !hasAny
          ? 'प्रमुख शास्त्रीय दोषों से मुक्त'
          : hasHigh
          ? `${activeDoshas.length} दोष सक्रिय · शांति व धैर्य अपेक्षित`
          : `${activeDoshas.length} सौम्य/मध्यम प्रभाव · सरल उपायों से नियंत्रित`,
        verdictTone: !hasAny ? 'positive' : hasHigh ? 'caution' : 'balanced',
        keyMetricsHi: [
          `सक्रिय दोष: ${doshReport.presentCount}`,
          `दोष मुक्त: ${doshReport.clearCount}`,
          `मंगल: ${kundali.manglik.present ? 'प्रभावी' : 'मुक्त'}`,
          `शनि स्थिति: ${kundali.sadeSati.statusLabelHi}`,
        ],
        analysisResultHi: hasAny
          ? `आपके जन्म चक्र की छह प्रमुख कसौटियों पर जाँच में ${presentList.join(', ')} का प्रभाव चिन्हित हुआ है, जबकि ${doshReport.clearCount} परीक्षण पूर्णतः दोष-मुक्त हैं। वैदिक ज्योतिष में दोष का अर्थ स्थायी बाधा नहीं, बल्कि वे विशेष जीवन-परीक्षाएँ हैं जहाँ अधिक धैर्य, सही मिलान और नियमित सात्त्विक शांति से शुभ परिवर्तन संभव होता है।`
          : `आपकी जन्म कुंडली छहों प्रमुख दोष परीक्षणों (मंगल, कालसर्प, पितृ, ग्रहण, गुरु-चाण्डाल व शनि गोचर) में संतुलित और प्रमुख बाधाओं से मुक्त है। यह स्थिति आपके पारिवारिक सौहार्द, मानसिक स्थिरता और कार्यों की निरंतरता के लिए अत्यंत शुभ संकेत है।`,
        effectsHi: [
          kundali.manglik.present
            ? 'मंगल की सक्रिय स्थिति उच्च ऊर्जा, स्पष्टवादिता और साझेदारी/दांपत्य में धैर्य की आवश्यकता दर्शाती है।'
            : 'मंगल दोष न होने से पारिवारिक व दांपत्य तालमेल में अनावश्यक क्रोध या टकराव कम रहता है।',
          activeDoshas.some((d) => d.id === 'pitra')
            ? 'पितृ दोष संकेत वंश-परंपरा, बुजुर्गों के सम्मान और समय-समय पर पूर्वजों के निमित्त दान-तर्पण की आवश्यकता बताते हैं।'
            : 'पितृ व सूर्य-गुरु पक्ष संतुलित होने से वरिष्ठों व परिवार का सहयोग मिलता है।',
          activeDoshas.some((d) => d.id === 'kaal-sarp' || d.id === 'grahan' || d.id === 'guru-chandal')
            ? 'राहु-केतु आधारित प्रभाव कभी-कभी अचानक उतार-चढ़ाव या मानसिक भ्रम देते हैं, पर ध्यान और अनुशासन से यही तीव्र अंतर्दृष्टि देते हैं।'
            : 'राहु-केतु अक्ष का अवरोध न होने से जीवन की प्रगति अपेक्षाकृत सहज क्रम में चलती है।',
        ],
        benefitsHi: [
          'दोष और उनके सौम्य भंग (गुरु दृष्टि, स्वराशि, उच्च बल) की स्पष्ट पहचान से अनावश्यक भय दूर होता है।',
          kundali.manglik.present
            ? 'मंगल की प्रबल ऊर्जा सही दिशा में लगने पर असाधारण साहस, नेतृत्व और भूमि/प्रशासनिक सफलता भी देती है।'
            : 'दोष-मुक्त स्थिति में शुभ ग्रहों के फल बिना अधिक अवरोध के प्राप्त होते हैं।',
          'समय रहते सरल सात्त्विक उपाय करने से विवाह, स्वास्थ्य और आर्थिक क्षेत्र में स्थिरता बनी रहती है।',
        ],
        precautionsHi: [
          kundali.manglik.present
            ? 'विवाह से पूर्व योग्य कुंडली मिलान (विशेषकर मंगल भंग व सप्तमेश बल) अवश्य कराएँ और संवाद में कोमलता रखें।'
            : 'पारिवारिक निर्णयों में अहंकार या कटु वाणी से बचें।',
          activeDoshas.some((d) => d.id === 'pitra')
            ? 'माता-पिता व बुजुर्गों की उपेक्षा कदापि न करें; अमावस्या के दिन कलह से बचें।'
            : 'पितृपक्ष और अमावस्या पर पूर्वजों का कृतज्ञतापूर्वक स्मरण बनाए रखें।',
          'दोष निवारण के नाम पर भय-आधारित महँगे अनुष्ठानों से बचें; प्रामाणिक वैदिक मंत्र, दान और सदाचार ही सर्वोत्तम मार्ग हैं।',
        ],
        homeRemediesHi: dedupeRemedies([
          ...(kundali.manglik.present ? [PLANET_HOME_REMEDY_MAP.mars] : []),
          ...(activeDoshas.some((d) => d.id === 'pitra')
            ? [
                {
                  titleHi: 'अमावस्या पितृ तर्पण व पीपल जल अर्पण',
                  stepHi: 'प्रत्येक अमावस्या को दक्षिण दिशा की ओर मुख कर पूर्वजों का स्मरण करें, पीपल को जल दें और जरूरतमंद को सात्त्विक भोजन कराएँ।',
                  timingHi: 'प्रत्येक अमावस्या प्रातःकाल',
                },
              ]
            : []),
          ...(activeDoshas.some((d) => d.id === 'kaal-sarp' || d.id === 'grahan')
            ? [
                {
                  titleHi: 'महामृत्युंजय एवं शिव अभिषेक शांति',
                  stepHi: 'सोमवार को शिवलिंग पर शुद्ध जल व काले तिल अर्पित करें और प्रतिदिन ११ बार “ॐ नमः शिवाय” का शांत जप करें।',
                  timingHi: 'सोमवार व प्रदोष प्रातः',
                },
              ]
            : []),
          PLANET_HOME_REMEDY_MAP.saturn,
          PLANET_HOME_REMEDY_MAP.jupiter,
        ]),
        scriptures: [
          SCRIPTURES.bphsShanti,
          SCRIPTURES.garudaPurana,
          SCRIPTURES.jatakaParijata,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 9. GRAHA & NAKSHATRA REMEDIES (ग्रह एवं जन्म नक्षत्र शांति)
    // ------------------------------------------------------------------------
    case 'graha-nakshatra-remedies': {
      const nakLordName = moon.nakshatraLordHi;
      return {
        sectionId,
        titleHi: 'ग्रह–नक्षत्र ऊर्जा संतुलन एवं जन्म नक्षत्र विश्लेषण',
        subtitleHi: `${kundali.avakahada.janmaNakshatraHi} नक्षत्र (चरण ${kundali.avakahada.janmaPada}) एवं नवग्रह शांति का व्यावहारिक फल`,
        verdictLabelHi: `${kundali.avakahada.janmaNakshatraHi} नक्षत्र स्वामी ${nakLordName} · ${kundali.avakahada.ganaHi} गण`,
        verdictTone: weakPlanets.length >= 2 ? 'caution' : 'positive',
        keyMetricsHi: [
          `नक्षत्र: ${kundali.avakahada.janmaNakshatraHi} (पा.${kundali.avakahada.janmaPada})`,
          `नक्षत्र स्वामी: ${nakLordName}`,
          `नाड़ी: ${kundali.avakahada.nadiHi}`,
          `योनि: ${kundali.avakahada.yoniHi}`,
        ],
        analysisResultHi: `आपका जन्म चन्द्रमा ${kundali.avakahada.janmaNakshatraHi} नक्षत्र के चरण ${kundali.avakahada.janmaPada} में है, जिसके स्वामी ${nakLordName} हैं। अथर्ववेद एवं बृहत् संहिता के अनुसार जन्म नक्षत्र व्यक्ति के अवचेतन स्वभाव, स्वास्थ्य-संवेदनशीलता और साधना की ग्रहणशीलता को निर्धारित करता है। ${
          weakPlanets.length > 0
            ? `साथ ही ${weakPlanets.map((p) => p.nameHi).join(', ')} को नियमित मंत्र व दान से बल देने पर जीवन के अवरोध सरलता से दूर होते हैं।`
            : 'नवग्रहों की समग्र स्थिति अनुकूल होने से नक्षत्र-आधारित दैनिक ध्यान व मंत्र जप तीव्र आध्यात्मिक व भौतिक लाभ देते हैं।'
        }`,
        effectsHi: [
          `${kundali.avakahada.janmaNakshatraHi} नक्षत्र व ${kundali.avakahada.ganaHi} गण आपकी सामाजिक संवेदनशीलता, आचरण और संबंध-शैली को विशिष्ट स्वरूप देते हैं।`,
          `${kundali.avakahada.nadiHi} नाड़ी (वात/पित्त/कफ प्रकृति संकेत) के अनुसार आहार व निद्रा में संतुलन रखने से प्राण-शक्ति सुदृढ़ रहती है।`,
          'जन्म नक्षत्र के दिन (प्रत्येक २७ दिन बाद) शुभ संकल्प और मौन साधना करने से मानसिक नवीनीकरण होता है।',
        ],
        benefitsHi: [
          'अपने जन्म नक्षत्र के आराध्य वृक्ष की रक्षा व जल-सिंचन करने से पारिस्थितिक व आध्यात्मिक दोनों स्तरों पर शुभता बढ़ती है।',
          'ग्रह-बीज मंत्रों के शुद्ध उच्चारण से वाणी-दोष, चिंता और कार्य-अवरोधों में उल्लेखनीय कमी आती है।',
          'नक्षत्र स्वामी के अनुकूल वार व रंग के उपयोग से आत्मविश्वास और कार्य-कुशलता बढ़ती है।',
        ],
        precautionsHi: [
          'अपने जन्म नक्षत्र (जन्म तारा) के दिन अत्यधिक तनावपूर्ण विवाद, शल्य-चिकित्सा (गैर-आपातकालीन) या बड़े जोखिम से बचना परंपरागत रूप से श्रेयस्कर माना जाता है।',
          'मंत्र जप यांत्रिक रूप से नहीं, बल्कि शांत मन और स्पष्ट उच्चारण के साथ करें।',
          `${kundali.avakahada.nadiHi} नाड़ी के अनुरूप अत्यधिक विरुद्ध आहार व अनियमित भोजन से बचें।`,
        ],
        homeRemediesHi: dedupeRemedies([
          {
            titleHi: 'जन्म नक्षत्र दिवस शांति संकल्प',
            stepHi: `प्रत्येक माह जब पंचांग में ${kundali.avakahada.janmaNakshatraHi} नक्षत्र आए, तब प्रातः स्वच्छ जल से स्नान कर अपने इष्टदेव को पुष्प व फल अर्पित करें और थोड़ा अन्न दान करें।`,
            timingHi: `प्रत्येक २७ दिन में (${kundali.avakahada.janmaNakshatraHi} नक्षत्र के दिन)`,
          },
          PLANET_HOME_REMEDY_MAP.moon,
          weakPlanets[0]
            ? PLANET_HOME_REMEDY_MAP[weakPlanets[0].key]
            : PLANET_HOME_REMEDY_MAP[lagnaLordKey],
        ]),
        scriptures: [
          SCRIPTURES.atharvaveda,
          SCRIPTURES.brihatSamhita,
          SCRIPTURES.matsyaPurana,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 10. DOSH REMEDIES SECTION (शास्त्रोक्त दोष निवारण व अनुष्ठान)
    // ------------------------------------------------------------------------
    case 'dosh-remedies': {
      return {
        sectionId,
        titleHi: 'शास्त्रोक्त दोष निवारण — विधि, लाभ व गृहस्थ सावधानियाँ',
        subtitleHi: 'सरल गृहस्थ शांति, मंत्र अनुष्ठान और सात्त्विक दान से कर्म-संतुलन',
        verdictLabelHi:
          activeDoshas.length > 0
            ? `${activeDoshas.length} सक्रिय दोषों हेतु लक्षित शांति विधान`
            : 'निवारक एवं रक्षक शांति नियम पर्याप्त',
        verdictTone: activeDoshas.length > 0 ? 'balanced' : 'positive',
        keyMetricsHi: [
          `लक्षित दोष: ${activeDoshas.length}`,
          `मानक अनुष्ठान चक्र: 41 दिन`,
          `माध्यम: मंत्र · दान · सदाचार`,
        ],
        analysisResultHi:
          activeDoshas.length > 0
            ? `आपकी कुंडली में चिन्हित ${activeDoshas.map((d) => d.nameHi).join(', ')} की शांति के लिए शास्त्रों ने तीन स्तंभ बताए हैं — औषधि (संतुलित जीवनशैली), मणि/मंत्र (आध्यात्मिक जप) और दान (निस्वार्थ सेवा)। इन तीनों का समन्वित अभ्यास किसी भी प्रतिकूल योग की तीव्रता को सौम्य कर जीवन में सहजता लाता है।`
            : 'आपकी कुंडली में कोई प्रबल अनिष्ट दोष न होने से विशेष जटिल अनुष्ठान की आवश्यकता नहीं है। सामान्य दैनिक सूर्य-अर्घ्य, गायत्री/इष्ट मंत्र और अमावस्या-पूर्णिमा दान से ही कुंडली का शुभ तेज सुरक्षित रहता है।',
        effectsHi: [
          'सच्चे भाव से किया गया सात्त्विक दान (अन्न, जल, विद्या, औषधि) अहंकार घटाकर कर्म-बाधाओं को शांत करता है।',
          'नियमित ४१-दिवसीय मंत्र जप से अवचेतन मन के भय व नकारात्मक पैटर्न धीरे-धीरे समाप्त होते हैं।',
          'परिवार के साथ मिलकर संध्या दीपदान करने से गृह-वातावरण में सौहार्द और सकारात्मकता आती है।',
        ],
        benefitsHi: [
          'घरेलू व सात्त्विक उपाय किसी भी आयु व परिस्थिति में बिना आर्थिक बोझ के किए जा सकते हैं।',
          'ग्रह शांति के साथ-साथ व्यवहारिक सुधार (धैर्य, क्षमा, समय-पालन) जुड़ने से फल स्थायी होता है।',
          'अमावस्या, पूर्णिमा, एकादशी और ग्रहण काल में किया गया जप सामान्य दिनों की तुलना में कई गुना प्रभावी माना गया है।',
        ],
        precautionsHi: [
          'दान हमेशा गुप्त, विनम्र और सुपात्र व्यक्ति को दें — दिखावे या अहंकार से दान का पुण्य क्षीण होता है।',
          'दोष शांति के दिनों में क्रोध, असत्य और तामसिक आचरण से दूर रहें।',
          'यदि किसी अनुष्ठान के लिए विशेष संकल्प लें, तो उसे बीच में बिना कारण अधूरा न छोड़ें।',
        ],
        homeRemediesHi: dedupeRemedies([
          {
            titleHi: 'शनि–राहु–पितृ सर्वशांति सप्तधान्य उपाय',
            stepHi: 'शनिवार या अमावस्या को सात अनाज (गेहूँ, चावल, जौ, मूंग, चना, उड़द, तिल) पक्षियों को डालें या किसी आश्रम में दान करें।',
            timingHi: 'शनिवार प्रातः या अमावस्या',
          },
          {
            titleHi: 'गृह शुद्धि हेतु कपूर व लौंग संध्या आरती',
            stepHi: 'संध्या समय घर में घी का दीपक व दो लौंग के साथ शुद्ध भीमसेनी कपूर जलाकर शांत वातावरण बनाएँ।',
            timingHi: 'प्रतिदिन गोधूलि बेला में',
          },
          PLANET_HOME_REMEDY_MAP.sun,
        ]),
        scriptures: [
          SCRIPTURES.bphsShanti,
          SCRIPTURES.yajnavalkyaSmriti,
          SCRIPTURES.garudaPurana,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 11. GOCHAR TRANSIT TIMELINE (गोचर संक्रमण — शनि, गुरु, राहु–केतु)
    // ------------------------------------------------------------------------
    case 'gochar-timeline': {
      const jupGood = [2, 5, 7, 9, 11].includes(jupFromMoon);
      const satGood = [3, 6, 11].includes(satFromMoon);
      const satChallenging = [1, 4, 8, 12].includes(satFromMoon);
      const rahuGood = [3, 6, 11].includes(rahuFromMoon);

      const tone: SectionDeepAnalysis['verdictTone'] =
        jupGood && !satChallenging
          ? 'positive'
          : !jupGood && satChallenging
          ? 'caution'
          : 'balanced';

      return {
        sectionId,
        titleHi: 'वर्तमान महागोचर (शनि, गुरु, राहु–केतु) फल एवं सावधानी विश्लेषण',
        subtitleHi: `जन्म चन्द्र राशि (${kundali.avakahada.janmaRashiHi}) से प्रमुख ग्रहों की वर्तमान गोचर स्थिति`,
        verdictLabelHi:
          tone === 'positive'
            ? 'अनुकूल महागोचर · विस्तार व उन्नति का समय'
            : tone === 'caution'
            ? 'परीक्षात्मक गोचर · धैर्य व संयम आवश्यक'
            : 'मिश्रित गोचर · संतुलित प्रगति का चरण',
        verdictTone: tone,
        keyMetricsHi: [
          `गुरु गोचर: भाव ${jupFromMoon} (${tJup.rashiNameHi})`,
          `शनि गोचर: भाव ${satFromMoon} (${tSat.rashiNameHi})`,
          `राहु गोचर: भाव ${rahuFromMoon} (${tRahu.rashiNameHi})`,
        ],
        analysisResultHi: `आपकी जन्म चन्द्र राशि ${kundali.avakahada.janmaRashiHi} से वर्तमान में बृहस्पति ${jupFromMoon}वें भाव (${tJup.rashiNameHi}), शनि ${satFromMoon}वें भाव (${tSat.rashiNameHi}) और राहु ${rahuFromMoon}वें भाव (${tRahu.rashiNameHi}) में गोचर कर रहे हैं। ${
          jupGood
            ? 'बृहस्पति का शुभ गोचर ज्ञान, शुभ अवसर, पारिवारिक सुख और आर्थिक सुरक्षा का बड़ा संबल दे रहा है।'
            : 'बृहस्पति के वर्तमान गोचर में विवेकपूर्ण परामर्श और खर्च-नियंत्रण से कार्य सिद्ध होंगे।'
        } ${
          satGood
            ? 'शनि का उपचय गोचर (3/6/11) परिश्रम का ठोस प्रतिफल और शत्रुओं/बाधाओं पर विजय देता है।'
            : satChallenging
            ? 'शनि का वर्तमान गोचर कर्म-शुद्धि, धैर्य और अनुशासन की परीक्षा लेता है — जल्दबाज़ी से बचें।'
            : 'शनि का गोचर क्रमिक और स्थिर कार्य-प्रगति का संकेत दे रहा है।'
        }`,
        effectsHi: [
          `बृहस्पति गोचर (भाव ${jupFromMoon}): ${
            jupGood
              ? 'शिक्षा, धर्म, विवाह/परिवार और करियर विस्तार में शुभ सहयोग प्राप्त होता है।'
              : 'नए बड़े निवेश या परिवर्तन से पहले गहराई से जाँच-परख करना लाभदायक रहेगा।'
          }`,
          `शनि गोचर (भाव ${satFromMoon}): ${
            satGood
              ? 'दीर्घकालिक योजनाओं में सफलता, पद-प्रतिष्ठा और श्रम का पूर्ण फल प्राप्त होता है।'
              : satChallenging
              ? 'कार्यभार बढ़ सकता है, किंतु ईमानदार परिश्रम और समय-पालन से अंततः मजबूत नींव बनती है।'
              : 'नियमित दिनचर्या और संयम से स्थिर प्रगति बनी रहती है।'
          }`,
          `राहु गोचर (भाव ${rahuFromMoon}): ${
            rahuGood
              ? 'नए तकनीकी कौशल, विदेशी अवसर और साहसिक निर्णयों से लाभ मिलता है।'
              : 'अनावश्यक भ्रम, अफवाह या उतावलेपन से दूर रहकर स्पष्ट तथ्यों पर निर्णय लें।'
          }`,
        ],
        benefitsHi: [
          'गोचर कालरेखा से आगामी राशि-परिवर्तन की तिथियाँ पहले से ज्ञात हो जाती हैं, जिससे बड़े निर्णयों की सही योजना बनती है।',
          jupGood
            ? 'गुरु का शुभ गोचर अन्य ग्रहों के प्रतिकूल गोचर को भी बड़ी सीमा तक संतुलित कर देता है।'
            : 'चुनौतीपूर्ण गोचर काल आत्म-सुधार, कौशल सीखने और अनुशासन मजबूत करने के लिए सर्वश्रेष्ठ होता है।',
          'अष्टकवर्ग के उच्च बिंदु वाली राशि में ग्रह का गोचर विशेष रूप से अनुकूल परिणाम देता है।',
        ],
        precautionsHi: [
          satChallenging
            ? 'शनि के संवेदनशील गोचर में नौकरी अचानक न छोड़ें, कानूनी दस्तावेज़ों में पूर्ण पारदर्शिता रखें और स्वास्थ्य की अनदेखी न करें।'
            : 'शनि गोचर में आलस्य और कार्यों को टालने की प्रवृत्ति से बचें।',
          !jupGood
            ? 'गुरु के मध्यम गोचर में किसी की आर्थिक गारंटी न दें और गुरुजनों/वरिष्ठों से मतभेद न बढ़ाएँ।'
            : 'शुभ गुरु गोचर में अति-विस्तार या अनावश्यक उधार से बचें।',
          'राहु-केतु संधि (राशि परिवर्तन के 15 दिन पहले व बाद) में आवेगपूर्ण निर्णय टालें।',
        ],
        homeRemediesHi: dedupeRemedies([
          satChallenging ? PLANET_HOME_REMEDY_MAP.saturn : PLANET_HOME_REMEDY_MAP.jupiter,
          !jupGood ? PLANET_HOME_REMEDY_MAP.jupiter : PLANET_HOME_REMEDY_MAP.sun,
          !rahuGood ? PLANET_HOME_REMEDY_MAP.rahu : PLANET_HOME_REMEDY_MAP.moon,
        ]),
        scriptures: [
          SCRIPTURES.phaladeepika,
          SCRIPTURES.brihatSamhita,
          SCRIPTURES.bphsAshtakavarga,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 12. VIMSHOTTARI DASHA (महादशा, अन्तर्दशा व प्रत्यन्तरदशा)
    // ------------------------------------------------------------------------
    case 'vimshottari-dasha': {
      const mahaPlanetObj = getPlanet(kundali, mahaKey);
      const antarPlanetObj = getPlanet(kundali, antarKey);
      const mahaStrong =
        mahaPlanetObj.dignity === 'exalted' ||
        mahaPlanetObj.dignity === 'own' ||
        mahaPlanetObj.dignity === 'friend';
      const antarWeak =
        antarPlanetObj.dignity === 'debilitated' ||
        antarPlanetObj.dignity === 'enemy' ||
        antarPlanetObj.isCombust;

      return {
        sectionId,
        titleHi: `${mahaName} महादशा — ${antarName} अन्तर्दशा गहन फलित विश्लेषण`,
        subtitleHi: 'जन्म कुंडली में दशानाथ व भुक्तिनाथ के भाव, बल, सावधानियाँ एवं साधना उपाय',
        verdictLabelHi:
          mahaStrong && !antarWeak
            ? 'उन्नतिकारक एवं समर्थ दशा-भुक्ति चरण'
            : antarWeak
            ? 'परिवर्तनशील भुक्ति · संयम व शांति अपेक्षित'
            : 'संतुलित अनुभव व विकासकारी दशा चरण',
        verdictTone:
          mahaStrong && !antarWeak ? 'positive' : antarWeak ? 'caution' : 'balanced',
        keyMetricsHi: [
          `महादशानाथ: ${mahaName} (भाव ${mahaPlanetObj.house}, ${mahaPlanetObj.dignityLabelHi})`,
          `अन्तर्दशानाथ: ${antarName} (भाव ${antarPlanetObj.house})`,
          `शेष भुक्ति: ${dasha.remainingAntarHi}`,
        ],
        analysisResultHi: `आप इस समय ${mahaName} महादशा (${dasha.mahaElapsed.elapsedPctExact.toFixed(1)}% पूर्ण) के अंतर्गत ${antarName} अन्तर्दशा (${dasha.antarElapsed.elapsedPctExact.toFixed(1)}% पूर्ण) से गुजर रहे हैं। आपकी जन्म कुंडली में महादशानाथ ${mahaName} भाव ${mahaPlanetObj.house} (${mahaPlanetObj.rashiNameHi}, ${mahaPlanetObj.dignityLabelHi}) में तथा भुक्तिनाथ ${antarName} भाव ${antarPlanetObj.house} (${antarPlanetObj.rashiNameHi}, ${antarPlanetObj.dignityLabelHi}) में स्थित हैं। इस अवधि में मुख्य जीवन-घटनाएँ भाव ${mahaPlanetObj.house} और भाव ${antarPlanetObj.house} के विषयों के इर्द-गिर्द सक्रिय रहेंगी।`,
        effectsHi: [
          `महादशानाथ ${mahaName} का दीर्घकालिक विषय — “${dasha.activeMahadasha.planet.mahadashaThemeHi}” — आपके करियर, मानसिक दिशा और जीवन मूल्यों को आकार दे रहा है।`,
          `अन्तर्दशानाथ ${antarName} (भाव ${antarPlanetObj.house}) वर्तमान अवधि में ${kundali.houses[antarPlanetObj.house - 1]?.domainHi ?? 'व्यक्तिगत विकास'} से जुड़े कार्यों में विशेष सक्रियता ला रहे हैं।`,
          `महादशा व अन्तर्दशा के स्वामी ${mahaKey === antarKey ? 'एक ही होने (स्व-भुक्ति)' : 'अलग-अलग होने'} से ${
            mahaKey === antarKey
              ? 'इस ग्रह के मूल फल अत्यंत स्पष्टता व तीव्रता से सामने आते हैं।'
              : `${mahaName} के लक्ष्य और ${antarName} की व्यावहारिक ऊर्जा के बीच समन्वय साधना महत्वपूर्ण है।`
          }`,
        ],
        benefitsHi: [
          `वर्तमान दशा के आराध्य (${dasha.activeMahadasha.planet.deityHi} एवं ${dasha.activeAntardasha.planet.deityHi}) के स्मरण से कार्यों में सहज मार्गदर्शन मिलता है।`,
          mahaStrong
            ? `महादशानाथ ${mahaName} की ${mahaPlanetObj.dignityLabelHi} स्थिति इस पूरे दीर्घकाल में प्रतिष्ठा और विकास का आधार देती है।`
            : `इस दशा में अर्जित अनुभव, धैर्य और कौशल आगामी दशाओं के लिए अत्यंत लाभदायक सिद्ध होते हैं।`,
          `दशा-संधि की तिथियाँ ज्ञात होने से आप बड़े परिवर्तन, अध्ययन या निवेश को सर्वोत्तम प्रत्यन्तरदशा में नियोजित कर सकते हैं।`,
        ],
        precautionsHi: [
          `महादशानाथ ${mahaName} सावधानी: ${PLANET_PRECAUTION_MAP[mahaKey]}`,
          mahaKey !== antarKey
            ? `अन्तर्दशानाथ ${antarName} सावधानी: ${PLANET_PRECAUTION_MAP[antarKey]}`
            : 'स्व-अन्तर्दशा (प्रारंभिक चरण) में अचानक बड़े जोखिम के बजाय नींव मजबूत करने पर ध्यान दें।',
          'अन्तर्दशा समाप्त होने के अंतिम ३० दिनों (दशा-छिद्र/संधि काल) में शांत रहें और बड़े वाद-विवाद या जल्दबाज़ी के अनुबंध टालें।',
        ],
        homeRemediesHi: dedupeRemedies([
          PLANET_HOME_REMEDY_MAP[mahaKey],
          PLANET_HOME_REMEDY_MAP[antarKey],
          {
            titleHi: `दशा-शांति बीज मंत्र जप (${mahaName})`,
            stepHi: `प्रातः या संध्या शांत बैठकर २१ या १०८ बार “${dasha.activeMahadasha.planet.mantraHi}” का स्पष्ट जप करें।`,
            timingHi: 'प्रतिदिन एक निश्चित समय पर',
          },
        ]),
        scriptures: [
          SCRIPTURES.bphsDasha,
          SCRIPTURES.uttaraKalamrita,
          SCRIPTURES.phaladeepika,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 13. KUNDALI MILAN / ASHTAKOOTA (३६-गुण वैवाहिक मिलान)
    // ------------------------------------------------------------------------
    case 'kundali-milan': {
      return {
        sectionId,
        titleHi: 'अष्टकूट ३६-गुण मिलान — शास्त्रीय मापदण्ड, दोष-परिहार व दांपत्य सूत्र',
        subtitleHi: 'चन्द्र नक्षत्र आधारित अष्टकूट संगति, नाड़ी/भकूट अपवाद व सप्तम भाव विश्लेषण',
        verdictLabelHi: `स्वतः जुड़ा आधार: ${kundali.avakahada.janmaRashiHi} राशि · ${kundali.avakahada.janmaNakshatraHi} · ${kundali.avakahada.nadiHi} नाड़ी`,
        verdictTone: kundali.manglik.present ? 'balanced' : 'positive',
        keyMetricsHi: [
          `गण: ${kundali.avakahada.ganaHi}`,
          `नाड़ी: ${kundali.avakahada.nadiHi}`,
          `सप्तमेश: ${kundali.houses[6]?.lordHi ?? 'शुक्र'}`,
          `मंगल: ${kundali.manglik.present ? 'प्रभावी' : 'मुक्त'}`,
        ],
        analysisResultHi: `आपकी जन्म कुंडली में ${kundali.avakahada.janmaRashiHi} राशि, ${kundali.avakahada.janmaNakshatraHi} नक्षत्र (${kundali.avakahada.ganaHi} गण, ${kundali.avakahada.nadiHi} नाड़ी) और सप्तम भाव में ${kundali.houses[6]?.rashiNameHi ?? ''} राशि (स्वामी ${kundali.houses[6]?.lordHi ?? ''}) विवाह व साझेदारी का आधार बनाती है। मुहूर्त चिन्तामणि के अनुसार १८+ गुण न्यूनतम, २४+ श्रेष्ठ और २८+ अत्यंत उत्तम माने जाते हैं — किंतु अंतिम निर्णय में गुणांक के साथ सप्तमेश बल, नवांश (D9), शुक्र/बृहस्पति स्थिति और नाड़ी/भकूट परिहार अवश्य देखना चाहिए।`,
        effectsHi: [
          'नाड़ी (8 अंक) व भकूट (7 अंक) कुल १५ अंक धारण करते हैं, जो शारीरिक-स्वास्थ्य तालमेल, संतान और दीर्घकालिक पारिवारिक समृद्धि दर्शाते हैं।',
          'गण (6 अंक) व ग्रह मैत्री (5 अंक) दंपति के स्वभाव, मानसिक समझ और दैनिक संवाद की सहजता तय करते हैं।',
          `आपकी कुंडली में शुक्र (भाव ${venus.house}, ${venus.dignityLabelHi}) और बृहस्पति (भाव ${jupiter.house}, ${jupiter.dignityLabelHi}) दांपत्य स्नेह और पारस्परिक सम्मान की गहराई बताते हैं।`,
        ],
        benefitsHi: [
          'विवाह पूर्व अष्टकूट और मंगल जाँच से संभावित स्वभावगत अंतरों को समय रहते समझकर संवाद सुधारा जा सकता है।',
          'समान राशि-स्वामी या मित्र राशि होने पर अनेक बार भकूट या गण की कमी का शास्त्रीय परिहार (रद्दीकरण) स्वतः हो जाता है।',
          'नवांश (D9) और दशा-संतुलन देखने से केवल सतही अंकों के बजाय वास्तविक वैवाहिक स्थिरता का सटीक आकलन होता है।',
        ],
        precautionsHi: [
          'केवल १८–३६ अंकों की संख्या देखकर निर्णय न लें — यदि नाड़ी दोष (0/8) या प्रबल मांगलिक असंतुलन हो तो उसके शास्त्रीय अपवाद (पाद-भेद/राशि-भेद) की जाँच अवश्य करें।',
          kundali.manglik.present
            ? 'आपकी कुंडली में मंगल प्रभाव होने से जीवनसाथी की कुंडली में मंगल संतुलन या गुरु-दृष्टि भंग देखना श्रेयस्कर रहेगा।'
            : 'दांपत्य में पारदर्शिता, परस्पर सम्मान और परिवारों के बीच मधुर संवाद सदैव ग्रह-संगति को प्रबल करता है।',
          'किसी भी आंशिक दोष के लिए भयभीत न हों; उचित शुभ विवाह मुहूर्त और सात्त्विक शांति उपाय उत्तम फल देते हैं।',
        ],
        homeRemediesHi: dedupeRemedies([
          PLANET_HOME_REMEDY_MAP.venus,
          PLANET_HOME_REMEDY_MAP.jupiter,
          {
            titleHi: 'दांपत्य सौहार्द हेतु गौरी-शंकर व तुलसी पूजन',
            stepHi: 'सोमवार व शुक्रवार को भगवान शिव एवं माँ पार्वती का स्मरण करें तथा घर के आँगन/बालकनी में तुलसी के पास संध्या दीपक जलाएँ।',
            timingHi: 'सोमवार व शुक्रवार संध्याकाल',
          },
        ]),
        scriptures: [
          SCRIPTURES.muhurtaChintamani,
          SCRIPTURES.jatakaParijata,
          SCRIPTURES.naradaPurana,
        ],
      };
    }

    // ------------------------------------------------------------------------
    // 14. PANCHANG COMPATIBILITY (दैनिक ताराबल, चन्द्रबल व पंचांग संगति)
    // ------------------------------------------------------------------------
    case 'panchang-compatibility': {
      const chandraGood = moonStrength(moon.rashiIndex, skyOfPlanets(transitKundali.planets)).quality === 'shubh';
      const isChandraAshtama = moonFromMoon === 8;

      return {
        sectionId,
        titleHi: 'दैनिक ताराबल, चन्द्रबल एवं व्यक्तिगत पंचांग संगति विश्लेषण',
        subtitleHi: `आज के चन्द्र गोचर (जन्म राशि से भाव ${moonFromMoon}) व नक्षत्र संगति का व्यावहारिक उपयोग`,
        verdictLabelHi: isChandraAshtama
          ? 'चन्द्राष्टम सावधानी दिवस · मौन व धैर्य श्रेष्ठ'
          : chandraGood
          ? `शुभ चन्द्रबल (भाव ${moonFromMoon}) · नवीन कार्य अनुकूल`
          : `मध्यम चन्द्रबल (भाव ${moonFromMoon}) · नियमित कार्य श्रेष्ठ`,
        verdictTone: isChandraAshtama
          ? 'caution'
          : chandraGood
          ? 'positive'
          : 'balanced',
        keyMetricsHi: [
          `गोचर चन्द्र: ${tMoon.rashiNameHi} (भाव ${moonFromMoon})`,
          `जन्म राशि: ${kundali.avakahada.janmaRashiHi}`,
          `जन्म नक्षत्र: ${kundali.avakahada.janmaNakshatraHi}`,
        ],
        analysisResultHi: `आज गोचर चन्द्रमा ${tMoon.rashiNameHi} राशि में होकर आपकी जन्म चन्द्र राशि ${kundali.avakahada.janmaRashiHi} से ${moonFromMoon}वें भाव में संचरण कर रहे हैं। ${
          isChandraAshtama
            ? 'यह चन्द्राष्टम की स्थिति है — ऐसे दिन नए बड़े अनुबंध, लंबी जोखिमभरी यात्रा या आवेगपूर्ण चर्चा के बजाय नियमित कार्य, ध्यान और आत्म-चिंतन सर्वोत्तम रहते हैं।'
            : chandraGood
            ? 'चन्द्रबल अनुकूल होने से मन में उत्साह, स्पष्टता और जन-सहयोग प्राप्त होता है; शुभ मुहूर्त में नए कार्य, बैठक और यात्रा करना फलदायी रहेगा।'
            : 'आज चन्द्रमा संवेदनशील भाव (4 या 12) में होने से अनावश्यक व्यय और भावनात्मक थकान से बचकर सुव्यवस्थित दिनचर्या अपनाना श्रेष्ठ रहेगा।'
        }`,
        effectsHi: [
          'अनुकूल ताराबल (संपत्, क्षेम, साधक, मित्र, अतिमित्र) वाले दिन प्रारंभ किए गए कार्य कम प्रयास में सफल होते हैं।',
          'चन्द्रबल मन की एकाग्रता और दूसरे व्यक्तियों से मिलने वाले व्यवहारिक सहयोग को सीधे प्रभावित करता है।',
          'व्यक्तिगत पंचांग संगति को अभिजित मुहूर्त और शुभ होरा के साथ जोड़ने पर कार्य-सिद्धि की संभावना बहुत बढ़ जाती है।',
        ],
        benefitsHi: [
          'केवल सामान्य पंचांग देखने के बजाय अपनी जन्म राशि व नक्षत्र से दिन की संगति जानने से सटीक व्यक्तिगत समय-चयन संभव होता है।',
          'महत्वपूर्ण साक्षात्कार, यात्रा, गृह-कार्य, निवेश या चिकित्सा-परामर्श हेतु सर्वोत्तम दिन पहले से चुना जा सकता है।',
          'कमजोर ताराबल/चन्द्रबल वाले दिन को पहले से जान लेने पर आप तनावमुक्त रहकर शांतिपूर्वक कार्य पूरा कर सकते हैं।',
        ],
        precautionsHi: [
          isChandraAshtama
            ? 'चन्द्राष्टम के दिन वाद-विवाद, वाहन की तेज गति और बिना विचारे आर्थिक निर्णय से विशेष रूप से बचें।'
            : 'प्रतिकूल ताराबल (विपत्, प्रत्यरि, नैधन) या राहुकाल में नए मांगलिक कार्य प्रारंभ न करें।',
          'यदि किसी अत्यावश्यक कार्य को कम चन्द्रबल वाले दिन करना पड़े, तो पहले इष्ट-स्मरण, हल्का मीठा/गुड़-जल ग्रहण और अभिजित मुहूर्त का चयन करें।',
          'अपर्याप्त नींद या जल्दबाज़ी में निर्णय लेने से अनुकूल दिन का लाभ भी कम हो जाता है।',
        ],
        homeRemediesHi: dedupeRemedies([
          {
            titleHi: 'ताराबल–चन्द्रबल शुद्धि प्रातः संकल्प',
            stepHi: 'घर से महत्वपूर्ण कार्य हेतु निकलने से पहले शुद्ध जल पिएँ, श्री गणेश का स्मरण करें और दायाँ पैर पहले बाहर रखें।',
            timingHi: 'महत्वपूर्ण कार्य या यात्रा से पूर्व',
          },
          PLANET_HOME_REMEDY_MAP.moon,
          PLANET_HOME_REMEDY_MAP.sun,
        ]),
        scriptures: [
          SCRIPTURES.muhurtaChintamani,
          SCRIPTURES.naradaPurana,
          SCRIPTURES.atharvaveda,
        ],
      };
    }
  }
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function buildKundaliSectionDeepAnalysis(
  ...args: Parameters<typeof buildKundaliSectionDeepAnalysisCore>
): ReturnType<typeof buildKundaliSectionDeepAnalysisCore> {
  return withPlain(attachSectionPlain, buildKundaliSectionDeepAnalysisCore(...args));
}
