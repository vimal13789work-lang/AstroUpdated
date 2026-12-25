import * as Astronomy from 'astronomy-engine';
import { romanName } from './romanName';
import { attachCyclePlain, attachLoShuPlain, attachNadiPlain, attachNamePlain, attachVibrationPlain, type PlainReading, withPlain } from './plainReading';
/**
 * Deterministic Future Prediction & Classical Vidya Calculation Engine
 * Covers:
 * - Ganitiya Jyotish / Ank Vidya (Numerology: Mulank, Bhagyank, Name, Personal Year, Graha-Rashi-Nakshatra table)
 * - Nandi Nadi Jyotish (karaka method of R. G. Rao, Bhrigu Nandi Nadi)
 * - Nakshatra Jyotish & Krishnamurti Paddhati (KP 27-Nakshatra Star Lord & 249-Sub-Lord calculator)
 * - Chinese Astrology / Shengxiao (12 Animal Years, 5 Elements, Yin/Yang, Compatibility)
 * - Hastarekha (Palmistry interactive scoring engine)
 * - Angootha Shastra (South Indian Thumb Impression oracle)
 * - Samudrika Vidya (Face, Forehead & Body Physiognomy engine)
 */

import type { LaymanVerdictBundle } from './lalKitabDeepEngine';
import type { KundaliData, KundaliPlanetPosition, PlanetKey } from './vedicKundali';
import { RASHI_LORD_KEY } from './jyotishCore';
import { kpShift } from './kpAstrologyEngine';
import { placed } from './threeSigns';

/* ============================================================================
 * 1. GANITIYA JYOTISH / ANK VIDYA (NUMEROLOGY)
 * ========================================================================== */

export interface NumerologyPlanetProfile {
  num: number;
  planetHi: string;
  planetEn: string;
  rashiHi: string;
  nakshatraHi: string;
  luckyColorsHi: string;
  luckyColorsEn: string;
  luckyDaysHi: string;
  luckyDaysEn: string;
  friendlyNumbers: number[];
  cautionNumbers: number[];
  coreTraitHi: string;
  coreTraitEn: string;
  goodHi: string;
  goodEn: string;
  badHi: string;
  badEn: string;
  laymanRemedyHi: string;
  laymanRemedyEn: string;
  lalKitabHi: string;
  lalKitabEn: string;
  lalKitabRemedyHi: string;
  lalKitabRemedyEn: string;
}

/** शुभ वार, मेल वाले और सावधानी वाले अंक: Cheiro's Book of Numbers, पृ. 38-66, 88-91। रंग: ग्रहों के प्रचलित भारतीय रंग */
export const ANK_PLANET_TABLE: Record<number, NumerologyPlanetProfile> = {
  1: {
    num: 1,
    planetHi: 'सूर्य',
    planetEn: 'Sun',
    rashiHi: 'सिंह',
    nakshatraHi: 'कृतिका, उत्तरा फाल्गुनी, उत्तराषाढ़ा',
    luckyColorsHi: 'सुनहरा, केसरिया, पीला',
    luckyColorsEn: 'Gold, Saffron, Warm Yellow',
    luckyDaysHi: 'रविवार, सोमवार',
    luckyDaysEn: 'Sunday, Monday',
    friendlyNumbers: [1, 2, 4, 7],
    cautionNumbers: [],
    coreTraitHi: 'नेतृत्व, आत्मसम्मान, स्वतंत्र निर्णय और स्पष्ट उद्देश्य।',
    coreTraitEn: 'Leadership, self-respect, independent decision-making, and clear purpose.',
    goodHi: 'आप जिस कार्य की जिम्मेदारी लेते हैं उसे आगे बढ़कर पूरा करते हैं; प्रशासन व पहल में स्वाभाविक प्रतिभा होती है।',
    goodEn: 'You naturally step up to lead projects and earn authority when you stay consistent.',
    badHi: 'अहंकार, जल्दबाज़ी या दूसरों की सलाह न सुनने से रिश्तों व साझेदारी में खिंचाव आ सकता है।',
    badEn: 'Stubbornness or dismissing quiet advice can create unnecessary friction in partnerships.',
    laymanRemedyHi: 'प्रातः उगते सूर्य को जल दें, पिता व वरिष्ठों का सम्मान करें और दिन के मुख्य काम सुबह निपटाएँ।',
    laymanRemedyEn: 'Greet the morning sun, honor elders/mentors, and schedule key work before noon.',
    lalKitabHi: 'सूर्य का अंक १ मान-सम्मान और आत्मबल का आधार है; वादा निभाने से सूर्य सदैव नेक रहता है।',
    lalKitabEn: 'Lal Kitab views Sun (1) as honor and vitality; keeping your word keeps it auspicious.',
    lalKitabRemedyHi: 'तांबे के लोटे से सूर्य को जल अर्पित करें और गुड़ खाकर तथा पानी पीकर शुभ कार्य के लिए निकलें।',
    lalKitabRemedyEn: 'Offer water from a copper vessel to Sun; take a tiny bite of jaggery + water before key meetings.',
  },
  2: {
    num: 2,
    planetHi: 'चन्द्रमा',
    planetEn: 'Moon',
    rashiHi: 'कर्क',
    nakshatraHi: 'रोहिणी, हस्त, श्रवण',
    luckyColorsHi: 'सफेद, क्रीम, हल्का हरा',
    luckyColorsEn: 'White, Cream, Soft Green',
    luckyDaysHi: 'सोमवार, रविवार, शुक्रवार',
    luckyDaysEn: 'Monday, Sunday, Friday',
    friendlyNumbers: [1, 2, 4, 7],
    cautionNumbers: [],
    coreTraitHi: 'संवेदनशीलता, कल्पनाशक्ति, सौम्य व्यवहार और दूसरों के मन को समझने की कला।',
    coreTraitEn: 'Empathy, imagination, diplomacy, and deep emotional intuition.',
    goodHi: 'रचनात्मकता, जनसंपर्क, कला, सलाहकारी और परिवार को जोड़ने की अद्भुत क्षमता।',
    goodEn: 'Strong creative flow, people-skills, healing presence, and ability to unite groups.',
    badHi: 'मन जल्दी विचलित होना, अनिर्णय या छोटी बातों को दिल से लगा लेना ऊर्जा घटाता है।',
    badEn: 'Mood swings, overthinking, or taking minor remarks personally can sap confidence.',
    laymanRemedyHi: 'रात की नींद समय पर लें, पर्याप्त जल पिएँ और बड़े निर्णय भावुक अवस्था में न लें।',
    laymanRemedyEn: 'Protect your sleep rhythm, hydrate well, and avoid major decisions during emotional highs/lows.',
    lalKitabHi: 'लाल किताब में चन्द्रमा (२) माता, मन और तरल धन का कारक है।',
    lalKitabEn: 'In Lal Kitab, Moon (2) governs mother, emotional peace, and liquid cash flow.',
    lalKitabRemedyHi: 'माता का आशीर्वाद लें, चाँदी के गिलास में जल पिएँ और घर में टपकते नल तुरंत ठीक कराएँ।',
    lalKitabRemedyEn: 'Seek mother’s blessings, drink water from a silver tumbler, and fix leaking home taps promptly.',
  },
  3: {
    num: 3,
    planetHi: 'बृहस्पति (गुरु)',
    planetEn: 'Jupiter',
    rashiHi: 'धनु, मीन',
    nakshatraHi: 'पुनर्वसु, विशाखा, पूर्वाभाद्रपद',
    luckyColorsHi: 'पीला, केसरिया, हल्का बैंगनी',
    luckyColorsEn: 'Yellow, Saffron, Soft Violet',
    luckyDaysHi: 'गुरुवार, शुक्रवार, मंगलवार',
    luckyDaysEn: 'Thursday, Friday, Tuesday',
    friendlyNumbers: [3, 6, 9],
    cautionNumbers: [],
    coreTraitHi: 'ज्ञान, अनुशासन, मार्गदर्शन, नैतिकता और दीर्घकालीन उन्नति।',
    coreTraitEn: 'Wisdom, discipline, mentorship, ethics, and steady long-term expansion.',
    goodHi: 'शिक्षा, वित्त, प्रबंधन, कानून या परामर्श में विश्वसनीय प्रतिष्ठा और सही समय पर सहायता मिलती है।',
    goodEn: 'Trusted reputation in education, finance, advisory, or leadership with timely good counsel.',
    badHi: 'अत्यधिक आदर्शवाद, सबको सुधारने की प्रवृत्ति या एक साथ बहुत काम फैलाने से थकान हो सकती है।',
    badEn: 'Over-idealism, lecturing others, or spreading effort across too many goals can delay closure.',
    laymanRemedyHi: 'हर गुरुवार कुछ नया सीखें या किसी विद्यार्थी/सहकर्मी की निस्वार्थ सहायता करें।',
    laymanRemedyEn: 'Teach, mentor, or study something meaningful every Thursday to keep expansion active.',
    lalKitabHi: 'लाल किताब में गुरु (३) सौभाग्य की वायु है—संयम और सत्य से यह अद्वितीय फल देता है।',
    lalKitabEn: 'Lal Kitab calls Jupiter (3) the breath of fortune—honesty and humility multiply its blessings.',
    lalKitabRemedyHi: 'माथे या नाभि पर केसर/हल्दी का हल्का तिलक लगाएँ और पीपल के वृक्ष को जल दें।',
    lalKitabRemedyEn: 'Apply a faint saffron/turmeric tilak on forehead and water a Peepal tree on Thursdays.',
  },
  4: {
    num: 4,
    planetHi: 'राहु',
    planetEn: 'Rahu',
    rashiHi: 'कुंभ (संबद्ध)',
    nakshatraHi: 'आर्द्रा, स्वाति, शतभिषा',
    luckyColorsHi: 'नीला, स्लेटी, खाकी',
    luckyColorsEn: 'Electric Blue, Slate Grey, Earthy Khaki',
    luckyDaysHi: 'शनिवार, रविवार, सोमवार',
    luckyDaysEn: 'Saturday, Sunday, Monday',
    friendlyNumbers: [1, 2, 7],
    cautionNumbers: [4, 8],
    coreTraitHi: 'लीक से हटकर सोच, तकनीकी दक्षता, व्यावहारिक सुधार और अचानक अवसर।',
    coreTraitEn: 'Unconventional thinking, technical mastery, practical disruption, and sudden breakthroughs.',
    goodHi: 'जटिल समस्याओं का अनूठा समाधान निकालते हैं; तकनीक, शोध, सिस्टम और रणनीति में तेज पकड़।',
    goodEn: 'Sharp problem-solving in tech, research, systems, and spotting opportunities others overlook.',
    badHi: 'अचानक उतार-चढ़ाव, अनावश्यक शंका या शॉर्टकट लेने से बना काम अटक सकता है।',
    badEn: 'Sudden mood/plan reversals, over-skepticism, or risky shortcuts can derail steady progress.',
    laymanRemedyHi: 'काम की लिखित योजना रखें, दस्तावेज़ साफ रखें और अफवाहों से दूर रहें।',
    laymanRemedyEn: 'Keep written checklists, verify paperwork carefully, and avoid speculative shortcuts.',
    lalKitabHi: 'राहु (४) विचार और अचानक घटनाओं का स्वामी है; ससुराल व स्वच्छता से इसका सीधा संबंध है।',
    lalKitabEn: 'Lal Kitab links Rahu (4) to sudden turns, mental clarity, and home clutter discipline.',
    lalKitabRemedyHi: 'घर की छत व सीढ़ियों के नीचे कबाड़ न रखें, चाँदी का चौकोर टुकड़ा पास रखें और पक्षियों को दाना डालें।',
    lalKitabRemedyEn: 'Keep rooftop and under-stairs clutter-free, keep a small silver square in wallet, and feed birds.',
  },
  5: {
    num: 5,
    planetHi: 'बुध',
    planetEn: 'Mercury',
    rashiHi: 'मिथुन, कन्या',
    nakshatraHi: 'आश्लेषा, ज्येष्ठा, रेवती',
    luckyColorsHi: 'हरा, फिरोज़ी, हल्का भूरा',
    luckyColorsEn: 'Emerald Green, Turquoise, Light Sand',
    luckyDaysHi: 'बुधवार, शुक्रवार',
    luckyDaysEn: 'Wednesday, Friday',
    friendlyNumbers: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    cautionNumbers: [],
    coreTraitHi: 'बुद्धिमत्ता, वाक्-पटुता, व्यापारिक सूझबूझ और शीघ्र अनुकूलन।',
    coreTraitEn: 'Quick intellect, persuasive speech, commercial instinct, and rapid adaptability.',
    goodHi: 'संवाद, व्यापार, लेखन, मीडिया, विश्लेषण और नई परिस्थितियों में तुरंत घुलने-मिलने का गुण।',
    goodEn: 'Thrives in business, communication, analytics, writing, and multi-skill environments.',
    badHi: 'धैर्य की कमी, एक काम अधूरा छोड़कर दूसरे पर कूदना या अधिक बोलने से उलझन।',
    badEn: 'Restlessness, jumping to new ideas before finishing current ones, or nervous over-committing.',
    laymanRemedyHi: 'एक समय में एक मुख्य लक्ष्य पूरा करें और वाणी में मधुरता व स्पष्टता बनाए रखें।',
    laymanRemedyEn: 'Finish one priority before launching the next, and keep agreements clear and written.',
    lalKitabHi: 'लाल किताब में बुध (५) व्यापार, बुद्धि और बहन-बेटी के सुख का प्रतिनिधि है।',
    lalKitabEn: 'Lal Kitab links Mercury (5) to commerce, speech, and harmonious bonds with sisters/daughters.',
    lalKitabRemedyHi: 'बुधवार को हरी मूंग या पालक गाय को खिलाएँ, घर में हरे पौधे लगाएँ और काँच के टूटे सामान हटाएँ।',
    lalKitabRemedyEn: 'Feed green moong or spinach to cows on Wednesdays, nurture indoor green plants, and discard cracked glass.',
  },
  6: {
    num: 6,
    planetHi: 'शुक्र',
    planetEn: 'Venus',
    rashiHi: 'वृषभ, तुला',
    nakshatraHi: 'भरणी, पूर्वा फाल्गुनी, पूर्वाषाढ़ा',
    luckyColorsHi: 'सफेद, गुलाबी, हल्का नीला',
    luckyColorsEn: 'Ivory White, Rose Pink, Pastel Blue',
    luckyDaysHi: 'शुक्रवार, गुरुवार, मंगलवार',
    luckyDaysEn: 'Friday, Thursday, Tuesday',
    friendlyNumbers: [3, 6, 9],
    cautionNumbers: [],
    coreTraitHi: 'सौंदर्यबोध, स्नेह, सुख-सुविधा, कला और सामंजस्यपूर्ण जीवनशैली।',
    coreTraitEn: 'Aesthetic taste, warmth, comfort, artistry, and relational harmony.',
    goodHi: 'आकर्षक व्यक्तित्व, कला-डिज़ाइन, आतिथ्य, परिवार प्रेम और संसाधनों का सुंदर प्रबंधन।',
    goodEn: 'Natural grace, design/hospitality flair, warm relationships, and ability to attract comfort.',
    badHi: 'दिखावे में खर्च, आलस्य या रिश्तों में अत्यधिक अपेक्षाएँ तनाव ला सकती हैं।',
    badEn: 'Overspending on appearances, procrastination, or unrealistic expectations in love.',
    laymanRemedyHi: 'मासिक बजट का सरल नियम बनाएँ और घर-कार्यस्थल को स्वच्छ व सुव्यवस्थित रखें।',
    laymanRemedyEn: 'Set a clear monthly savings rule first, and keep your living/work space clean and fragrant.',
    lalKitabHi: 'लाल किताब में शुक्र (६) दांपत्य सुख, लक्ष्मी और जीवन की कोमलता का कारक है।',
    lalKitabEn: 'In Lal Kitab, Venus (6) is domestic prosperity, beauty, and spousal harmony.',
    lalKitabRemedyHi: 'शुक्रवार को स्वच्छ वस्त्र व हल्की सुगंध प्रयोग करें, जीवनसाथी का सम्मान करें और दही/खीर का दान दें।',
    lalKitabRemedyEn: 'Wear clean pressed attire on Fridays, honor spouse/women in the family, and share sweet rice/curd.',
  },
  7: {
    num: 7,
    planetHi: 'केतु',
    planetEn: 'Ketu',
    rashiHi: 'मीन (संबद्ध)',
    nakshatraHi: 'अश्विनी, मघा, मूल',
    luckyColorsHi: 'हल्का पीला, धुएँ जैसा सफेद, हरा',
    luckyColorsEn: 'Pale Yellow, Mist White, Sage Green',
    luckyDaysHi: 'सोमवार, रविवार',
    luckyDaysEn: 'Monday, Sunday',
    friendlyNumbers: [1, 2, 4, 7],
    cautionNumbers: [],
    coreTraitHi: 'गहन शोध, अंतर्ज्ञान, आध्यात्मिक जिज्ञासा और सूक्ष्म विश्लेषण।',
    coreTraitEn: 'Deep research, sharp intuition, spiritual curiosity, and behind-the-scenes insight.',
    goodHi: 'सतह के नीचे का सच जल्दी भाँप लेते हैं; शोध, चिकित्सा, लेखन, ध्यान व गहन अध्ययन में उत्कृष्ट।',
    goodEn: 'Sees beneath surface noise; excels in research, healing, writing, philosophy, and analysis.',
    badHi: 'अकेलेपन की प्रवृत्ति, अपनी बात न कह पाना या बिना कारण असंतोष महसूस करना।',
    badEn: 'Withdrawing too far from loved ones, keeping worries bottled up, or restless dissatisfaction.',
    laymanRemedyHi: 'रोज़ १० मिनट शांत ध्यान या सैर करें और भरोसेमंद मित्र से खुलकर संवाद रखें।',
    laymanRemedyEn: 'Take a 10-minute silent walk daily and stay verbally connected with 1–2 trusted confidants.',
    lalKitabHi: 'लाल किताब में केतु (७) संतान, धर्मध्वजा और सच्चे अंतर्ज्ञान का प्रतीक है।',
    lalKitabEn: 'Lal Kitab regards Ketu (7) as spiritual banner, intuition, and grounded humility.',
    lalKitabRemedyHi: 'कुत्ते को रोटी खिलाएँ, काले-सफेद कंबल का दान करें और गणेश जी की आराधना करें।',
    lalKitabRemedyEn: 'Feed a stray dog kindly, donate a dual-tone blanket when able, and invoke Lord Ganesha.',
  },
  8: {
    num: 8,
    planetHi: 'शनि',
    planetEn: 'Saturn',
    rashiHi: 'मकर, कुंभ',
    nakshatraHi: 'पुष्य, अनुराधा, उत्तराभाद्रपद',
    luckyColorsHi: 'गहरा नीला, काला, बैंगनी',
    luckyColorsEn: 'Deep Navy, Charcoal, Indigo',
    luckyDaysHi: 'शनिवार, रविवार, सोमवार',
    luckyDaysEn: 'Saturday, Sunday, Monday',
    friendlyNumbers: [1, 3, 5, 6],
    cautionNumbers: [4, 8],
    coreTraitHi: 'कर्मठता, न्यायप्रियता, सहनशीलता और देर से पर स्थायी सफलता।',
    coreTraitEn: 'Perseverance, justice, endurance, and slow-built unshakeable success.',
    goodHi: 'मेहनत और व्यवस्था के बल पर बड़े संगठन, संपत्ति और दीर्घकालिक प्रतिष्ठा बनाते हैं।',
    goodEn: 'Builds durable wealth, institutions, and lasting authority through steady discipline.',
    badHi: 'आरंभिक देरी से निराशा, कठोर वाणी या काम के बोझ में सेहत की अनदेखी।',
    badEn: 'Frustration during early delays, harsh tone under pressure, or neglecting physical rest.',
    laymanRemedyHi: 'नियमित दिनचर्या रखें, अधीनस्थ कर्मियों से विनम्र रहें और धैर्यपूर्वक कदम बढ़ाएँ।',
    laymanRemedyEn: 'Maintain a reliable daily routine, treat support staff with dignity, and play the long game.',
    lalKitabHi: 'लाल किताब में शनि (८) कर्मफल और न्याय का तराजू है; ईमानदारी से शनि महाधन देता है।',
    lalKitabEn: 'In Lal Kitab, Saturn (8) is the scale of Karma; honest labor unlocks massive long-term stability.',
    lalKitabRemedyHi: 'शनिवार संध्या पीपल के नीचे सरसों के तेल का दीपक जलाएँ और श्रमिकों/जरूरतमंदों की मदद करें।',
    lalKitabRemedyEn: 'Light a mustard-oil lamp under a Peepal tree Saturday evening and support working laborers.',
  },
  9: {
    num: 9,
    planetHi: 'मंगल',
    planetEn: 'Mars',
    rashiHi: 'मेष, वृश्चिक',
    nakshatraHi: 'मृगशिरा, चित्रा, धनिष्ठा',
    luckyColorsHi: 'लाल, मूंगा, नारंगी',
    luckyColorsEn: 'Coral Red, Terracotta, Warm Orange',
    luckyDaysHi: 'मंगलवार, गुरुवार, शुक्रवार',
    luckyDaysEn: 'Tuesday, Thursday, Friday',
    friendlyNumbers: [3, 6, 9],
    cautionNumbers: [],
    coreTraitHi: 'साहस, ऊर्जा, करुणा, सेवा-भाव और चुनौतियों से लड़ने की शक्ति।',
    coreTraitEn: 'Courage, high vitality, protective compassion, and fierce determination.',
    goodHi: 'कठिन समय में डटकर खड़े रहते हैं; खेल, सुरक्षा, सर्जरी, उद्यम व समाजसेवा में प्रभावशाली।',
    goodEn: 'Fearless in crisis; strong in entrepreneurship, sports, engineering, medicine, and public service.',
    badHi: 'आवेश, क्रोध या जल्द प्रतिक्रिया देने से विवाद और अनावश्यक चोट/नुकसान हो सकता है।',
    badEn: 'Impulsive anger or sharp reactions can spark avoidable arguments or burnout.',
    laymanRemedyHi: 'नियमित व्यायाम से ऊर्जा को सही दिशा दें और क्रोध के क्षण में १० सेकंड रुककर उत्तर दें।',
    laymanRemedyEn: 'Channel energy into regular exercise and pause 10 seconds before replying when provoked.',
    lalKitabHi: 'लाल किताब में मंगल (९) "मंगल नेक" (संयमित साहस) होने पर भाइयों व भूमि का पूरा सुख देता है।',
    lalKitabEn: 'Lal Kitab celebrates disciplined "Mangal Nek" (9) for property, brotherhood, and fearless victory.',
    lalKitabRemedyHi: 'मंगलवार को हनुमान चालीसा का पाठ करें, मीठी रोटी/गुड़ बाँटें और भाइयों से मधुर संबंध रखें।',
    lalKitabRemedyEn: 'Recite Hanuman Chalisa on Tuesdays, share sweet roti/jaggery, and keep warm ties with siblings.',
  },
};

export function reduceToSingleDigit(n: number): number {
  let x = Math.abs(Math.trunc(n));
  if (x === 0) return 9;
  while (x > 9) {
    let s = 0;
    while (x > 0) {
      s += x % 10;
      x = Math.floor(x / 10);
    }
    x = s;
  }
  return x;
}

export const CHALDEAN_MAP: Record<string, number> = {
  a: 1, i: 1, j: 1, q: 1, y: 1,
  b: 2, k: 2, r: 2,
  c: 3, g: 3, l: 3, s: 3,
  d: 4, m: 4, t: 4,
  e: 5, h: 5, n: 5, x: 5,
  u: 6, v: 6, w: 6,
  o: 7, z: 7,
  f: 8, p: 8,
};

export const PYTHAGOREAN_MAP: Record<string, number> = {
  a: 1, j: 1, s: 1,
  b: 2, k: 2, t: 2,
  c: 3, l: 3, u: 3,
  d: 4, m: 4, v: 4,
  e: 5, n: 5, w: 5,
  f: 6, o: 6, x: 6,
  g: 7, p: 7, y: 7,
  h: 8, q: 8, z: 8,
  i: 9, r: 9,
};

export const VOWEL_CHARS = new Set([
  'a', 'e', 'i', 'o', 'u',
  'A', 'E', 'I', 'O', 'U',
  'अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ऋ', 'ए', 'ऐ', 'ओ', 'औ',
]);

export interface NumerologyReport {
  birthDateStr: string;
  name: string;
  mulank: number; // Birth day reduced (1-9)
  bhagyank: number; // Full DOB reduced (1-9)
  nameNumber: number; // Chaldean/Devanagari hash reduced (1-9)
  personalYear: number;
  mulankProfile: NumerologyPlanetProfile;
  bhagyankProfile: NumerologyPlanetProfile;
  nameProfile: NumerologyPlanetProfile;
  harmonyScore: number; // 0..100
  verdict: LaymanVerdictBundle;
}

export function calculateGanitiyaNumerology(
  birthDateStr: string,
  name: string,
  referenceYear: number
): NumerologyReport {
  const parts = birthDateStr.split('-').map((p) => Number(p));
  const year = Number.isFinite(parts[0]) && parts[0] > 0 ? parts[0] : 1995;
  const month = Number.isFinite(parts[1]) && parts[1] >= 1 && parts[1] <= 12 ? parts[1] : 8;
  const day = Number.isFinite(parts[2]) && parts[2] >= 1 && parts[2] <= 31 ? parts[2] : 15;

  const mulank = reduceToSingleDigit(day);
  const allDigitsSum = `${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`
    .split('')
    .reduce((acc, ch) => acc + (Number(ch) || 0), 0);
  const bhagyank = reduceToSingleDigit(allDigitsSum);

  const cleanName = romanName((name || 'साधक').trim());
  let nameSum = 0;
  for (const ch of cleanName.toLowerCase()) {
    if (CHALDEAN_MAP[ch]) {
      nameSum += CHALDEAN_MAP[ch];
    }
  }
  const nameNumber = nameSum > 0 ? reduceToSingleDigit(nameSum) : mulank;
  const personalYear = reduceToSingleDigit(day + month + referenceYear);

  const mulankProfile = ANK_PLANET_TABLE[mulank];
  const bhagyankProfile = ANK_PLANET_TABLE[bhagyank];
  const nameProfile = ANK_PLANET_TABLE[nameNumber];

  const isFriendly = mulankProfile.friendlyNumbers.includes(bhagyank);
  const isCaution = mulankProfile.cautionNumbers.includes(bhagyank);
  const nameFriendly = mulankProfile.friendlyNumbers.includes(nameNumber);
  const harmonyScore = Math.min(
    96,
    Math.max(48, 68 + (isFriendly ? 18 : isCaution ? -12 : 6) + (nameFriendly ? 10 : 0))
  );

  const tone: LaymanVerdictBundle['tone'] =
    harmonyScore >= 78 ? 'good' : harmonyScore <= 60 ? 'caution' : 'mixed';

  const verdict: LaymanVerdictBundle = {
    titleHi: `मूलांक ${mulank} (${mulankProfile.planetHi}) व भाग्यांक ${bhagyank} (${bhagyankProfile.planetHi}) का जीवन-योग`,
    titleEn: `Driver ${mulank} (${mulankProfile.planetEn}) & Destiny ${bhagyank} (${bhagyankProfile.planetEn}) Synthesis`,
    subtitleHi: `नामांक ${nameNumber} · व्यक्तिगत वर्ष ${personalYear} (${ANK_PLANET_TABLE[personalYear].planetHi})`,
    subtitleEn: `Name No. ${nameNumber} · Personal Year ${personalYear} (${ANK_PLANET_TABLE[personalYear].planetEn})`,
    tone,
    goodPct: harmonyScore,
    lifeStoryHi: `आपका स्वभाव मूलांक ${mulank} (${mulankProfile.planetHi}) से चलता है और जीवन का दीर्घकालिक मार्ग भाग्यांक ${bhagyank} (${bhagyankProfile.planetHi}) तय करता है। ${
      isFriendly
        ? 'दोनों अंकों में स्वाभाविक मित्रता है—इसलिए आपके प्रयास अपेक्षाकृत सरलता से परिणाम देते हैं।'
        : isCaution
          ? 'दोनों अंकों की ऊर्जाएँ भिन्न स्वभाव की हैं—धैर्य और योजना से आप इस विरोधाभास को बड़ी ताकत बना सकते हैं।'
          : 'दोनों अंक मिलकर संतुलित व व्यावहारिक जीवन पथ बनाते हैं; निरंतरता ही आपकी सबसे बड़ी कुंजी है।'
    }`,
    lifeStoryEn: `Your daily nature runs on Driver ${mulank} (${mulankProfile.planetEn}) while your long-term destiny follows Conductor ${bhagyank} (${bhagyankProfile.planetEn}). ${
      isFriendly
        ? 'These two numbers are natural allies, helping your efforts align smoothly with life opportunities.'
        : isCaution
          ? 'These two planetary vibrations pull in different rhythms—conscious planning turns that contrast into rare mastery.'
          : 'Together they create a balanced, grounded life curve where steady habits outperform sudden bursts.'
    }`,
    goodHi: `${mulankProfile.goodHi} साथ ही भाग्यांक ${bhagyank} से: ${bhagyankProfile.goodHi}`,
    goodEn: `${mulankProfile.goodEn} Destiny ${bhagyank} adds: ${bhagyankProfile.goodEn}`,
    badHi: `${mulankProfile.badHi} व्यक्तिगत वर्ष ${personalYear} में ${ANK_PLANET_TABLE[personalYear].badHi}`,
    badEn: `${mulankProfile.badEn} In Personal Year ${personalYear}: ${ANK_PLANET_TABLE[personalYear].badEn}`,
    laymanRemedyHi: `${mulankProfile.laymanRemedyHi} शुभ दिन (${mulankProfile.luckyDaysHi}) व शुभ रंग (${mulankProfile.luckyColorsHi}) महत्वपूर्ण कार्यों में चुनें।`,
    laymanRemedyEn: `${mulankProfile.laymanRemedyEn} Prefer your lucky days (${mulankProfile.luckyDaysEn}) and tones (${mulankProfile.luckyColorsEn}) for major launches.`,
    lalKitabAnalysisHi: `${mulankProfile.lalKitabHi} ${bhagyankProfile.lalKitabHi}`,
    lalKitabAnalysisEn: `${mulankProfile.lalKitabEn} ${bhagyankProfile.lalKitabEn}`,
    lalKitabRemedyHi: `${mulankProfile.lalKitabRemedyHi}`,
    lalKitabRemedyEn: `${mulankProfile.lalKitabRemedyEn}`,
    precautionHi: mulankProfile.cautionNumbers.length
      ? `चुनौतीपूर्ण अंक (${mulankProfile.cautionNumbers.join(', ')}) वाली तिथियों पर जल्दबाज़ी में हस्ताक्षर या बड़ा जोखिम न लें।`
      : 'आपके मूलांक के लिए कोई अंक मना नहीं है।',
    precautionEn: mulankProfile.cautionNumbers.length
      ? `Avoid rushed contracts or impulsive risks on caution-number dates (${mulankProfile.cautionNumbers.join(', ')}).`
      : 'No number is ruled out for your birth number.',
    calculationReasonHi: `मूलांक ${mulank} (${mulankProfile.planetHi}) व भाग्यांक ${bhagyank} (${bhagyankProfile.planetHi}): आधार मान 68% + ${isFriendly ? 'मित्र ग्रह योग (+18%)' : isCaution ? 'विरोधी ऊर्जा समायोजन (-12%)' : 'सम ग्रह (+6%)'} + ${nameFriendly ? 'नामांक मित्रता (+10%)' : 'नामांक तटस्थ (+0%)'} = ${harmonyScore}%`,
    calculationReasonEn: `Driver ${mulank} (${mulankProfile.planetEn}) & Destiny ${bhagyank} (${bhagyankProfile.planetEn}): Base 68% + ${isFriendly ? 'Planetary friendship (+18%)' : isCaution ? 'Opposing energy adjust (-12%)' : 'Neutral (+6%)'} + ${nameFriendly ? 'Name harmony (+10%)' : 'Neutral (+0%)'} = ${harmonyScore}%`,
    calculationFormula: `68 + ${isFriendly ? 18 : isCaution ? -12 : 6} + ${nameFriendly ? 10 : 0} = ${harmonyScore}%`,
  };

  return {
    birthDateStr,
    name: cleanName,
    mulank,
    bhagyank,
    nameNumber,
    personalYear,
    mulankProfile,
    bhagyankProfile,
    nameProfile,
    harmonyScore,
    verdict,
  };
}

/* --------------------------------------------------------------------------
 * ADVANCED INTERACTIVE NUMEROLOGY ENGINE EXTENSIONS
 * ------------------------------------------------------------------------ */

export interface CompoundNumberMeaning {
  num: number;
  titleHi: string;
  titleEn: string;
  descHi: string;
  descEn: string;
  isMaster?: boolean;
}

export const COMPOUND_NUMBER_MEANINGS: Record<number, CompoundNumberMeaning> = {
  10: {
    num: 10,
    titleHi: 'भाग्य चक्र (Wheel of Fortune)',
    titleEn: 'The Wheel of Fortune',
    descHi: 'सम्मान, नई शुरुआत और योजनाओं की निर्बाध पूर्णता का शुभ प्रतीक।',
    descEn: 'Auspicious compound of rise to honor, fresh momentum, and smooth accomplishment.',
  },
  11: {
    num: 11,
    titleHi: 'मास्टर नंबर ११ (प्रबल अंतर्ज्ञान)',
    titleEn: 'Master Number 11 (High Intuition)',
    descHi: 'गहन अंतर्दृष्टि, आध्यात्मिक संवेदनशीलता और अन्यों को राह दिखाने की क्षमता।',
    descEn: 'Master vibration of illuminator, sharp spiritual intuition, and quiet leadership.',
    isMaster: true,
  },
  12: {
    num: 12,
    titleHi: 'त्याग व विद्या (Sacrifice & Learning)',
    titleEn: 'The Sacrifice & Pupil',
    descHi: 'निस्वार्थ सेवा और ज्ञानार्जन; अनुभव से परिपक्वता प्राप्त होती है।',
    descEn: 'Wisdom earned through patience, service, and disciplined learning.',
  },
  13: {
    num: 13,
    titleHi: 'नूतन रूपांतरण (Transformation)',
    titleEn: 'Regeneration & Breakthrough',
    descHi: 'पुरानी सीमाओं को तोड़कर नई राह गढ़ने की अदम्य शक्ति; अचानक बदलाव।',
    descEn: 'Power to shatter stagnant boundaries and rebuild anew with resilient authority.',
  },
  14: {
    num: 14,
    titleHi: 'गति व संतुलन (Movement & Challenge)',
    titleEn: 'Movement & Calculated Speed',
    descHi: 'व्यापार, यात्रा और जनसंपर्क में गतिशीलता; वित्तीय संतुलन आवश्यक।',
    descEn: 'Dynamic commercial movement, travel, and public rapport with financial care.',
  },
  15: {
    num: 15,
    titleHi: 'सम्मोहन व कला (Magician & Charm)',
    titleEn: 'Magician & Artistic Magnetism',
    descHi: 'वाणी का प्रभाव, कलात्मक सौंदर्य और आकर्षण; साधन व धन को खींचने वाला अंक।',
    descEn: 'Mesmeric speech, creative arts, charisma, and steady attraction of comfort.',
  },
  16: {
    num: 16,
    titleHi: 'आत्म-खोज व जागरण (The Citadel Awakened)',
    titleEn: 'The Shattered Citadel & Awakening',
    descHi: 'अहंकार को त्यागकर आंतरिक सत्य की खोज; आध्यात्मिक विकास में अत्यंत फलदायी।',
    descEn: 'Warning against vanity; unlocks deep philosophical growth and rebirth of true self.',
  },
  17: {
    num: 17,
    titleHi: 'सौभाग्य तारा (Star of the Magi)',
    titleEn: 'The Star of the Magi',
    descHi: 'अत्यंत शुभ अंक—नाम की अमरता, कठिनाइयों पर स्थायी विजय और दैवी संरक्षण।',
    descEn: 'Highly fortunate compound promising enduring reputation, peace, and divine shield.',
  },
  18: {
    num: 18,
    titleHi: 'संघर्ष से विजय (Spiritual Conflict)',
    titleEn: 'Spiritual Conflict to Triumph',
    descHi: 'आरंभिक विरोध व धोखे से सतर्कता; सत्य और निष्ठा से अंतिम विजय मिलती है।',
    descEn: 'Requires sharp discernment against deception; unwavering integrity guarantees victory.',
  },
  19: {
    num: 19,
    titleHi: 'स्वर्ग का राजकुमार (Prince of Heaven)',
    titleEn: 'The Prince of Heaven',
    descHi: 'सूर्य का परम शुभ अंक—सफलता, उच्च पद, आरोग्य और जीवन में चौतरफा प्रकाश।',
    descEn: 'One of the most fortunate vibrations—brings vitality, honor, and radiant happiness.',
  },
  20: {
    num: 20,
    titleHi: 'नूतन जागरण (The Awakening)',
    titleEn: 'The Awakening Call',
    descHi: 'नए उद्देश्यों का प्राकट्य, पारिवारिक दायित्व और समाज हित में कार्य।',
    descEn: 'Fresh mission in life, family responsibility, and constructive public service.',
  },
  21: {
    num: 21,
    titleHi: 'सर्वोच्च मुकुट (The Crown of the Magi)',
    titleEn: 'The Crown of the Magi',
    descHi: 'दीर्घकालीन परिश्रम का सर्वोच्च फल—पूर्ण सफलता, प्रतिष्ठा और उन्नति।',
    descEn: 'Supreme triumph after steady effort—advancement, respect, and global success.',
  },
  22: {
    num: 22,
    titleHi: 'मास्टर बिल्डर २२ (महान निर्माण)',
    titleEn: 'Master Builder 22',
    descHi: 'सपनों को धरातल पर उतारने की क्षमता; बड़े उद्यमों और संस्थाओं का निर्माण।',
    descEn: 'Master vibration turning visionary ideals into enduring practical reality.',
    isMaster: true,
  },
  23: {
    num: 23,
    titleHi: 'सिंह-तारा (Royal Star of the Lion)',
    titleEn: 'The Royal Star of the Lion',
    descHi: 'सर्वश्रेष्ठ नामांकों में से एक—वरिष्ठों की कृपा, संरक्षण और सहज सफलता।',
    descEn: 'Regarded as a promise of royal success, patron protection, and high achievement.',
  },
  24: {
    num: 24,
    titleHi: 'प्रेम, धन व सहयोग (Love, Money & Aid)',
    titleEn: 'Love, Money & Support',
    descHi: 'मित्रों और उच्चाधिकारियों से सहयोग; दांपत्य व आर्थिक सुख में अत्यंत सहायक।',
    descEn: 'Gentle magnetism bringing reliable friends, patrons, and harmonious abundance.',
  },
  25: {
    num: 25,
    titleHi: 'अनुभव से विवेक (Wisdom through Trials)',
    titleEn: 'Wisdom from Experience',
    descHi: 'सूक्ष्म विश्लेषण, शांत अवलोकन और जीवन के उत्तरार्ध में स्थायी समृद्धि।',
    descEn: 'Sharp analysis, observation, and enduring prosperity in mid and later life.',
  },
  27: {
    num: 27,
    titleHi: 'अधिकार दंड (The Sceptre)',
    titleEn: 'The Sceptre of Authority',
    descHi: 'प्रशासनिक प्रभाव, लेखन/साहित्य में प्रतिभा और निष्पक्ष निर्णय शक्ति।',
    descEn: 'Command, literary or research excellence, and courageous executive force.',
  },
  28: {
    num: 28,
    titleHi: 'सावधानी व संतुलन (The Trusting Seeker)',
    titleEn: 'The Trusting Seeker',
    descHi: 'प्रतिभाशाली व्यक्तित्व; साझेदारी व दस्तावेज़ों में सतर्कता आवश्यक।',
    descEn: 'Great promise; calls for vigilant contract reading and avoiding blind trust.',
  },
  33: {
    num: 33,
    titleHi: 'मास्टर शिक्षक ३३ (परम गुरु)',
    titleEn: 'Master Teacher 33',
    descHi: 'करुणा, विश्व सेवा, उपचार और जन-कल्याण की सर्वोच्च आध्यात्मिक ऊर्जा।',
    descEn: 'Master vibration of compassion, universal teaching, and selfless healing.',
    isMaster: true,
  },
  37: {
    num: 37,
    titleHi: 'मैत्री व पराक्रम (Brave Vanguard)',
    titleEn: 'Brave Vanguard & Alliances',
    descHi: 'उत्तम साझेदारी, साहसिक निर्णय और सार्वजनिक प्रतिष्ठा का शुभ योग।',
    descEn: 'Favorable partnerships, daring enterprise, and earned public esteem.',
  },
  41: {
    num: 41,
    titleHi: 'सक्रिय उद्यम (Inspiring Enterprise)',
    titleEn: 'Inspiring Enterprise',
    descHi: 'तीव्र गति से कार्य विस्तार, उत्तम स्वास्थ्य और नेतृत्व क्षमता।',
    descEn: 'Fast commercial expansion, strong health, and clear organizational drive.',
  },
};

export interface NameLetterDetail {
  char: string;
  upper: string;
  isVowel: boolean;
  chaldeanVal: number;
  pythagoreanVal: number;
}

export interface DetailedNameAnalysis {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  rawName: string;
  cleanName: string;
  system: 'chaldean' | 'pythagorean';
  letters: NameLetterDetail[];
  totalCompound: number;
  singleNumber: number;
  isMaster: boolean;
  compoundTitleHi: string;
  compoundTitleEn: string;
  compoundDescHi: string;
  compoundDescEn: string;
  soulUrgeCompound: number;
  soulUrgeNumber: number;
  personalityCompound: number;
  personalityNumber: number;
  harmonyWithMulank: 'best' | 'friendly' | 'neutral' | 'caution';
  harmonyWithBhagyank: 'best' | 'friendly' | 'neutral' | 'caution';
  compatibilityScore: number;
  calculationReasonHi?: string;
  calculationReasonEn?: string;
  calculationFormula?: string;
  summaryHi: string;
  summaryEn: string;
}

function calculateDetailedNameAnalysisCore(
  name: string,
  system: 'chaldean' | 'pythagorean',
  mulank: number,
  bhagyank: number
): DetailedNameAnalysis {
  const cleanName = romanName((name || '').trim());
  const letters: NameLetterDetail[] = [];
  let totalCompound = 0;
  let soulUrgeCompound = 0;
  let personalityCompound = 0;

  for (const ch of cleanName) {
    if (ch === ' ' || ch === '-' || ch === '.') continue;
    const lower = ch.toLowerCase();
    const isVowel = VOWEL_CHARS.has(ch) || VOWEL_CHARS.has(lower);

    let chalVal = 0;
    let pythVal = 0;

    if (CHALDEAN_MAP[lower]) {
      chalVal = CHALDEAN_MAP[lower];
    } else if (/[0-9]/.test(ch)) {
      chalVal = Number(ch);
    }

    if (PYTHAGOREAN_MAP[lower]) {
      pythVal = PYTHAGOREAN_MAP[lower];
    } else if (/[0-9]/.test(ch)) {
      pythVal = Number(ch);
    }

    const activeVal = system === 'chaldean' ? chalVal : pythVal;

    letters.push({
      char: ch,
      upper: ch.toUpperCase(),
      isVowel,
      chaldeanVal: chalVal,
      pythagoreanVal: pythVal,
    });

    totalCompound += activeVal;
    if (isVowel) {
      soulUrgeCompound += activeVal;
    } else {
      personalityCompound += activeVal;
    }
  }

  if (totalCompound === 0) {
    totalCompound = mulank;
    soulUrgeCompound = mulank;
    personalityCompound = mulank;
  }

  const singleNumber = reduceToSingleDigit(totalCompound);
  const soulUrgeNumber = reduceToSingleDigit(soulUrgeCompound);
  const personalityNumber = reduceToSingleDigit(personalityCompound);
  const isMaster = totalCompound === 11 || totalCompound === 22 || totalCompound === 33;

  const compoundMeta = COMPOUND_NUMBER_MEANINGS[totalCompound] ?? {
    num: totalCompound,
    titleHi: `संयुक्त अंक ${totalCompound} (${singleNumber})`,
    titleEn: `Compound ${totalCompound} (Root ${singleNumber})`,
    descHi: `ग्रह स्वामी: ${ANK_PLANET_TABLE[singleNumber].planetHi} · ${ANK_PLANET_TABLE[singleNumber].coreTraitHi}`,
    descEn: `Ruling Planet: ${ANK_PLANET_TABLE[singleNumber].planetEn} · ${ANK_PLANET_TABLE[singleNumber].coreTraitEn}`,
  };

  const mulankProf = ANK_PLANET_TABLE[mulank];
  const bhagyankProf = ANK_PLANET_TABLE[bhagyank];

  const harmonyWithMulank: 'best' | 'friendly' | 'neutral' | 'caution' =
    singleNumber === mulank
      ? 'best'
      : mulankProf.friendlyNumbers.includes(singleNumber)
        ? 'friendly'
        : mulankProf.cautionNumbers.includes(singleNumber)
          ? 'caution'
          : 'neutral';

  const harmonyWithBhagyank: 'best' | 'friendly' | 'neutral' | 'caution' =
    singleNumber === bhagyank
      ? 'best'
      : bhagyankProf.friendlyNumbers.includes(singleNumber)
        ? 'friendly'
        : bhagyankProf.cautionNumbers.includes(singleNumber)
          ? 'caution'
          : 'neutral';

  let score = 70;
  if (harmonyWithMulank === 'best') score += 15;
  else if (harmonyWithMulank === 'friendly') score += 10;
  else if (harmonyWithMulank === 'caution') score -= 14;

  if (harmonyWithBhagyank === 'best') score += 15;
  else if (harmonyWithBhagyank === 'friendly') score += 10;
  else if (harmonyWithBhagyank === 'caution') score -= 14;

  if (isMaster) score += 5;
  const compatibilityScore = Math.max(45, Math.min(98, score));

  const summaryHi = `${cleanName || 'साधक'} का नामांक ${singleNumber} (संयुक्त योग ${totalCompound}) स्वामी ${ANK_PLANET_TABLE[singleNumber].planetHi} से संचालित है। हृदयांक ${soulUrgeNumber} व व्यक्तित्व अंक ${personalityNumber} है।`;
  const summaryEn = `Name ${cleanName || 'Seeker'} vibrates to Expression Number ${singleNumber} (Compound ${totalCompound}) governed by ${ANK_PLANET_TABLE[singleNumber].planetEn}, with Soul Urge ${soulUrgeNumber} and Personality ${personalityNumber}.`;

  return {
    rawName: name,
    cleanName: cleanName || 'साधक',
    system,
    letters,
    totalCompound,
    singleNumber,
    isMaster,
    compoundTitleHi: compoundMeta.titleHi,
    compoundTitleEn: compoundMeta.titleEn,
    compoundDescHi: compoundMeta.descHi,
    compoundDescEn: compoundMeta.descEn,
    soulUrgeCompound,
    soulUrgeNumber,
    personalityCompound,
    personalityNumber,
    harmonyWithMulank,
    harmonyWithBhagyank,
    compatibilityScore,
    calculationReasonHi: `नामांक ${singleNumber} (${ANK_PLANET_TABLE[singleNumber].planetHi}): आधार मान 70% + मूलांक मेल (${harmonyWithMulank === 'best' ? '+15%' : harmonyWithMulank === 'friendly' ? '+10%' : harmonyWithMulank === 'caution' ? '-14%' : '+0%'}) + भाग्यांक मेल (${harmonyWithBhagyank === 'best' ? '+15%' : harmonyWithBhagyank === 'friendly' ? '+10%' : harmonyWithBhagyank === 'caution' ? '-14%' : '+0%'})${isMaster ? ' + मास्टर अंक (+5%)' : ''} = ${compatibilityScore}% अनुकूलता`,
    calculationReasonEn: `Name Expression ${singleNumber} (${ANK_PLANET_TABLE[singleNumber].planetEn}): Base 70% + Driver fit (${harmonyWithMulank === 'best' ? '+15%' : harmonyWithMulank === 'friendly' ? '+10%' : harmonyWithMulank === 'caution' ? '-14%' : '+0%'}) + Destiny fit (${harmonyWithBhagyank === 'best' ? '+15%' : harmonyWithBhagyank === 'friendly' ? '+10%' : harmonyWithBhagyank === 'caution' ? '-14%' : '+0%'})${isMaster ? ' + Master No (+5%)' : ''} = ${compatibilityScore}%`,
    calculationFormula: `70 + ${harmonyWithMulank === 'best' ? 15 : harmonyWithMulank === 'friendly' ? 10 : harmonyWithMulank === 'caution' ? -14 : 0} + ${harmonyWithBhagyank === 'best' ? 15 : harmonyWithBhagyank === 'friendly' ? 10 : harmonyWithBhagyank === 'caution' ? -14 : 0}${isMaster ? ' + 5' : ''} = ${compatibilityScore}%`,
    summaryHi,
    summaryEn,
  };
}

export interface LoShuPlane {
  id: string;
  nameHi: string;
  nameEn: string;
  numbers: number[];
  presentCount: number;
  status: 'complete' | 'partial' | 'missing';
  strengthPct: number;
  meaningHi: string;
  meaningEn: string;
}

export interface LoShuGridResult {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  birthDateStr: string;
  counts: Record<number, number>;
  planes: LoShuPlane[];
  missingNumbers: number[];
  missingRemedies: {
    num: number;
    planetHi: string;
    remedyHi: string;
    remedyEn: string;
  }[];
  verdictHi: string;
  verdictEn: string;
}

function calculateLoShuGridCore(birthDateStr: string): LoShuGridResult {
  const digits = birthDateStr.replace(/[^1-9]/g, '').split('').map(Number);
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  for (const d of digits) {
    if (d >= 1 && d <= 9) {
      counts[d] = (counts[d] || 0) + 1;
    }
  }

  const planeDefs = [
    {
      id: 'mental',
      nameHi: 'मानसिक तल (Mental Plane)',
      nameEn: 'Mental Plane (4-9-2)',
      numbers: [4, 9, 2],
      meaningHi: 'स्मृति शक्ति, बौद्धिक विश्लेषण और सैद्धांतिक समझ।',
      meaningEn: 'Sharp memory, analytical intelligence, and clear mental strategy.',
    },
    {
      id: 'emotional',
      nameHi: 'भावनात्मक तल (Soul / Emotional Plane)',
      nameEn: 'Soul Plane (3-5-7)',
      numbers: [3, 5, 7],
      meaningHi: 'करुणा, अंतर्ज्ञान, मानवीय संवेदनशीलता और आध्यात्मिक आकर्षण।',
      meaningEn: 'Empathy, inner intuition, emotional depth, and spiritual receptivity.',
    },
    {
      id: 'practical',
      nameHi: 'व्यावहारिक तल (Practical Plane)',
      nameEn: 'Practical Plane (8-1-6)',
      numbers: [8, 1, 6],
      meaningHi: 'ठोस कर्म, व्यापारिक प्रबंधन, भौतिक स्थिरता और क्रियान्वयन।',
      meaningEn: 'Grounded execution, financial order, practical skills, and persistence.',
    },
    {
      id: 'thought',
      nameHi: 'विचार शक्ति (Thought Arrow)',
      nameEn: 'Thought Arrow (4-3-8)',
      numbers: [4, 3, 8],
      meaningHi: 'दीर्घकालीन योजना, राजनीतिक सूझबूझ और संगठनात्मक क्षमता।',
      meaningEn: 'Strategic foresight, political acumen, and organizational vision.',
    },
    {
      id: 'will',
      nameHi: 'संकल्प शक्ति (Willpower Arrow)',
      nameEn: 'Willpower Arrow (9-5-1)',
      numbers: [9, 5, 1],
      meaningHi: 'अटल निश्चय, विपरीत परिस्थितियों में न झुकने वाला आत्मविश्वास।',
      meaningEn: 'Unshakable determination, resilience under pressure, and drive to succeed.',
    },
    {
      id: 'action',
      nameHi: 'कर्म शक्ति (Action Arrow)',
      nameEn: 'Action Arrow (2-7-6)',
      numbers: [2, 7, 6],
      meaningHi: 'विचारों को तुरंत कार्य में बदलना; खेल, कला व व्यावहारिक गति।',
      meaningEn: 'Swift execution, converting ideas directly into tangible results.',
    },
    {
      id: 'golden',
      nameHi: 'स्वर्ण राजयोग (Golden Success Arrow)',
      nameEn: 'Golden Raj Yoga (4-5-6)',
      numbers: [4, 5, 6],
      meaningHi: 'अत्यंत दुर्लभ राजयोग—समृद्धि, प्रतिष्ठा, संतुलन और चौतरफा सफलता।',
      meaningEn: 'Extremely fortunate Raj Yoga bringing balanced wealth, fame, and harmony.',
    },
    {
      id: 'silver',
      nameHi: 'रजत संपत्ति योग (Silver Property Arrow)',
      nameEn: 'Silver Property Arrow (2-5-8)',
      numbers: [2, 5, 8],
      meaningHi: 'भूमि, भवन, अचल संपत्ति और वित्तीय सुरक्षा का उत्कृष्ट योग।',
      meaningEn: 'Real estate fortune, physical property acquisition, and steady material security.',
    },
  ];

  const planes: LoShuPlane[] = planeDefs.map((p) => {
    const present = p.numbers.filter((n) => counts[n] > 0);
    const presentCount = present.length;
    const status: LoShuPlane['status'] =
      presentCount === p.numbers.length ? 'complete' : presentCount > 0 ? 'partial' : 'missing';
    const strengthPct = Math.round((presentCount / p.numbers.length) * 100);

    return {
      ...p,
      presentCount,
      status,
      strengthPct,
    };
  });

  const missingNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => counts[n] === 0);

  const missingRemedies = missingNumbers.map((num) => {
    const prof = ANK_PLANET_TABLE[num];
    const remedies: Record<number, { hi: string; en: string }> = {
      1: {
        hi: 'सूर्य को तांबे के लोटे से जल दें और पिता का सम्मान करें; लाल/केसरिया रंग अपनाएँ।',
        en: 'Offer water to morning Sun in a copper pot, honor father figures, and wear warm saffron/red tones.',
      },
      2: {
        hi: 'चांदी के गिलास में जल पिएँ, माता का आशीर्वाद लें और सफेद वस्त्र/मोती धारण करें।',
        en: 'Drink water from a silver tumbler, seek maternal blessings, and wear soothing white or pearl accents.',
      },
      3: {
        hi: 'गुरुवार को हल्दी/केसर का तिलक लगाएँ, विद्यार्थियों की मदद करें और पीले रंग का प्रयोग करें।',
        en: 'Apply a turmeric/saffron tilak, mentor students or colleagues, and wear yellow tones on Thursdays.',
      },
      4: {
        hi: 'घर की छत व सीढ़ियों के नीचे स्वच्छता रखें और पक्षियों को दाना डालें; चांदी का चौकोर टुकड़ा रखें।',
        en: 'Keep roof and under-stairs tidy, feed birds daily, and keep a small solid silver square in pocket.',
      },
      5: {
        hi: 'हरा रूमाल पास रखें, घर में तुलसी व हरे पौधे लगाएँ और गाय को हरी घास/पालक खिलाएँ।',
        en: 'Carry a green handkerchief, nurture indoor green plants, and feed green fodder to cows on Wednesdays.',
      },
      6: {
        hi: 'सुगंधित इत्र/चंदन का प्रयोग करें, महिलाओं का सम्मान करें और शुक्रवार को खीर बाँटें।',
        en: 'Use mild natural fragrances, respect women in family, and share sweet rice pudding on Fridays.',
      },
      7: {
        hi: 'कुत्ते को रोटी खिलाएँ, गणेश जी की आराधना करें और ध्यान/मौन का अभ्यास करें।',
        en: 'Feed stray dogs with care, chant Ganesha mantras, and practice 10 minutes of daily silent contemplation.',
      },
      8: {
        hi: 'शनिवार संध्या पीपल के नीचे सरसों तेल का दीपक जलाएँ और मेहनतकश श्रमिकों की सहायता करें।',
        en: 'Light a mustard oil lamp under a Peepal tree on Saturday evenings and aid honest laborers.',
      },
      9: {
        hi: 'मंगलवार को हनुमान चालीसा पढ़ें, नियमित व्यायाम करें और भाइयों से मधुर संबंध रखें।',
        en: 'Recite Hanuman Chalisa on Tuesdays, engage in vigorous exercise, and keep loving bonds with siblings.',
      },
    };

    return {
      num,
      planetHi: prof.planetHi,
      remedyHi: remedies[num]?.hi || prof.laymanRemedyHi,
      remedyEn: remedies[num]?.en || prof.laymanRemedyEn,
    };
  });

  const completePlanes = planes.filter((p) => p.status === 'complete');
  const verdictHi =
    completePlanes.length > 0
      ? `लो-शू ग्रिड में ${completePlanes.map((p) => p.nameHi.split('(')[0].trim()).join(', ')} पूर्ण है, जो आपकी स्वाभाविक जन्मजात शक्ति दर्शाता है।`
      : 'लो-शू ग्रिड में संतुलित अंक वितरण है; अनुपस्थित अंकों के सरल उपायों से समग्र जीवन शक्ति बढ़ाई जा सकती है।';

  const verdictEn =
    completePlanes.length > 0
      ? `Your Lo Shu Grid completes ${completePlanes.map((p) => p.nameEn).join(', ')}, signaling dominant natural strengths.`
      : 'Your Lo Shu Grid exhibits a balanced spread; targeted remedies for missing digits optimize energy flow.';

  return {
    birthDateStr,
    counts,
    planes,
    missingNumbers,
    missingRemedies,
    verdictHi,
    verdictEn,
  };
}

export interface PersonalCycleReport {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  personalYear: number;
  personalYearThemeHi: string;
  personalYearThemeEn: string;
  personalMonth: number;
  personalMonthThemeHi: string;
  personalMonthThemeEn: string;
  personalDay: number;
  nineYearCycle: {
    year: number;
    planetHi: string;
    planetEn: string;
    themeHi: string;
    themeEn: string;
    actionHi: string;
    actionEn: string;
    isCurrent: boolean;
  }[];
}

function calculatePersonalCycleCore(birthDateStr: string, refDate: Date): PersonalCycleReport {
  const parts = birthDateStr.split('-').map(Number);
  const day = parts[2] || 15;
  const month = parts[1] || 8;
  const curYear = refDate.getFullYear();
  const curMonth = refDate.getMonth() + 1;
  const curDay = refDate.getDate();

  const personalYear = reduceToSingleDigit(day + month + curYear);
  const personalMonth = reduceToSingleDigit(personalYear + curMonth);
  const personalDay = reduceToSingleDigit(personalMonth + curDay);

  const yearThemes: Record<number, { hi: string; en: string }> = {
    1: { hi: 'नई शुरुआत, नई योजनाएँ और आत्मनिर्भर पहल का वर्ष।', en: 'Year of new beginnings, independent seeds, and fresh momentum.' },
    2: { hi: 'साझेदारी, धैर्य, सहयोग और भावनात्मक सामंजस्य का वर्ष।', en: 'Year of patience, cooperation, alliances, and quiet growth.' },
    3: { hi: 'रचनात्मकता, आत्म-अभिव्यक्ति, सामाजिक विस्तार और आनंद का वर्ष।', en: 'Year of creative expansion, public communication, and joy.' },
    4: { hi: 'कठिन परिश्रम, नींव निर्माण, व्यवस्था और अनुशासन का वर्ष।', en: 'Year of solid foundation, disciplined labor, and organization.' },
    5: { hi: 'परिवर्तन, यात्रा, नए अवसर और स्वतंत्रता का गतिशील वर्ष।', en: 'Year of dynamic change, progressive travel, and adaptability.' },
    6: { hi: 'परिवार, दांपत्य, गृह-सुख और जिम्मेदारी निभाने का वर्ष।', en: 'Year of family devotion, domestic harmony, and service.' },
    7: { hi: 'आत्म-चिंतन, शोध, अध्ययन, स्वास्थ्य और आध्यात्मिक साधना का वर्ष।', en: 'Year of introspection, quiet study, healing, and spiritual depth.' },
    8: { hi: 'आर्थिक उपलब्धि, व्यावसायिक विस्तार, अधिकार और कर्मफल का वर्ष।', en: 'Year of material harvest, executive authority, and business yield.' },
    9: { hi: 'समापन, क्षमा, व्यर्थ त्याग और अगले ९-वर्षीय चक्र की तैयारी का वर्ष।', en: 'Year of closure, completion, letting go, and humanitarian grace.' },
  };

  const monthThemes: Record<number, { hi: string; en: string }> = {
    1: { hi: 'नया प्रोजेक्ट शुरू करने और नेतृत्व करने के लिए श्रेष्ठ मास।', en: 'Prime month to initiate goals and take bold leadership.' },
    2: { hi: 'धैर्य रखने, सलाह लेने और संबंधों को मधुर बनाने का मास।', en: 'Month for diplomacy, deep listening, and spousal harmony.' },
    3: { hi: 'संवाद, विपणन, कला और सामाजिक संपर्कों में प्रगति का मास।', en: 'Month for social outreach, marketing, writing, and presentation.' },
    4: { hi: 'कागज़ी काम, व्यवस्था और वित्तीय बजट सुदृढ़ करने का मास।', en: 'Month for detail-polishing, systems, budgeting, and routine.' },
    5: { hi: 'यात्रा, नए संपर्कों और बदलावों को अपनाने का मास।', en: 'Month for dynamic pivots, networking, travel, and agility.' },
    6: { hi: 'घर, परिवार और स्वास्थ्य की देखभाल करने का सर्वोत्तम मास।', en: 'Month for domestic comfort, home improvements, and loved ones.' },
    7: { hi: 'गहन अध्ययन, शांति और जल्दबाज़ी भरे निर्णयों से बचने का मास।', en: 'Month for research, rest, meditation, and thoughtful review.' },
    8: { hi: 'वित्तीय सौदे, ऋण चुकाने और पेशेवर मुकाम हासिल करने का मास।', en: 'Month for commercial wins, investments, and professional strides.' },
    9: { hi: 'अधूरे कार्यों को निपटाने, सफाई और कृतज्ञता व्यक्त करने का मास।', en: 'Month for completing pending tasks, detox, and charitable acts.' },
  };

  const nineYearCycle = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((y) => {
    const prof = ANK_PLANET_TABLE[y];
    return {
      year: y,
      planetHi: prof.planetHi,
      planetEn: prof.planetEn,
      themeHi: yearThemes[y].hi,
      themeEn: yearThemes[y].en,
      actionHi: prof.goodHi,
      actionEn: prof.goodEn,
      isCurrent: y === personalYear,
    };
  });

  return {
    personalYear,
    personalYearThemeHi: yearThemes[personalYear]?.hi || '',
    personalYearThemeEn: yearThemes[personalYear]?.en || '',
    personalMonth,
    personalMonthThemeHi: monthThemes[personalMonth]?.hi || '',
    personalMonthThemeEn: monthThemes[personalMonth]?.en || '',
    personalDay,
    nineYearCycle,
  };
}

export interface VibrationCheckResult {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  input: string;
  reducedDigit: number;
  compoundSum: number;
  planetHi: string;
  planetEn: string;
  compatibility: 'best' | 'friendly' | 'neutral' | 'caution';
  compatibilityPct: number;
  calculationReasonHi?: string;
  calculationReasonEn?: string;
  calculationFormula?: string;
  verdictHi: string;
  verdictEn: string;
}

function checkVibrationCompatibilityCore(
  inputStr: string,
  mulank: number,
  bhagyank: number
): VibrationCheckResult {
  const clean = inputStr.trim();
  let sum = 0;

  for (const ch of clean) {
    if (/[0-9]/.test(ch)) {
      sum += Number(ch);
    } else {
      const lower = ch.toLowerCase();
      if (CHALDEAN_MAP[lower]) {
        sum += CHALDEAN_MAP[lower];
      }
    }
  }

  const reduced = sum > 0 ? reduceToSingleDigit(sum) : 1;
  const prof = ANK_PLANET_TABLE[reduced];
  const mulankProf = ANK_PLANET_TABLE[mulank];
  const bhagyankProf = ANK_PLANET_TABLE[bhagyank];

  const friendlyWithMulank = mulankProf.friendlyNumbers.includes(reduced);
  const friendlyWithBhagyank = bhagyankProf.friendlyNumbers.includes(reduced);
  const cautionWithMulank = mulankProf.cautionNumbers.includes(reduced);
  const cautionWithBhagyank = bhagyankProf.cautionNumbers.includes(reduced);

  let compatibility: VibrationCheckResult['compatibility'] = 'neutral';
  let pct = 70;

  if (reduced === mulank || reduced === bhagyank) {
    compatibility = 'best';
    pct = 95;
  } else if (friendlyWithMulank && friendlyWithBhagyank) {
    compatibility = 'best';
    pct = 92;
  } else if (friendlyWithMulank || friendlyWithBhagyank) {
    compatibility = 'friendly';
    pct = 82;
  } else if (cautionWithMulank || cautionWithBhagyank) {
    compatibility = 'caution';
    pct = 52;
  }

  const verdictHi =
    compatibility === 'best'
      ? `यह संख्या अंक ${reduced} (${prof.planetHi}) का उत्तम कंपन रखती है, जो आपके मूलांक ${mulank} व भाग्यांक ${bhagyank} दोनों के लिए परम शुभ है।`
      : compatibility === 'friendly'
        ? `यह संख्या अंक ${reduced} (${prof.planetHi}) का अनुकूल कंपन देती है, जो आपके लक्ष्यों को गति देने में सहायक है।`
        : compatibility === 'caution'
          ? `यह संख्या अंक ${reduced} (${prof.planetHi}) का कंपन देती है, जो आपके मूलांक/भाग्यांक से थोड़ा विरोधी है; यदि संभव हो तो अंक ${mulankProf.friendlyNumbers[0]} या ${bhagyankProf.friendlyNumbers[0]} का योग चुनें।`
          : `यह संख्या अंक ${reduced} (${prof.planetHi}) का सामान्य/तटस्थ कंपन रखती है।`;

  const verdictEn =
    compatibility === 'best'
      ? `This yields Root Number ${reduced} (${prof.planetEn}), harmonizing exceptionally with your Driver ${mulank} and Destiny ${bhagyank}.`
      : compatibility === 'friendly'
        ? `This gives favorable vibration ${reduced} (${prof.planetEn}), naturally supporting your efforts.`
        : compatibility === 'caution'
          ? `This yields vibration ${reduced} (${prof.planetEn}), which creates slight friction with your birth numbers. Aim for ${mulankProf.friendlyNumbers[0]} or ${bhagyankProf.friendlyNumbers[0]} if choosing anew.`
          : `This holds neutral baseline vibration ${reduced} (${prof.planetEn}).`;

  return {
    input: clean,
    reducedDigit: reduced,
    compoundSum: sum,
    planetHi: prof.planetHi,
    planetEn: prof.planetEn,
    compatibility,
    compatibilityPct: pct,
    calculationReasonHi: `अंक योग ${sum} → मूलांक ${reduced} (${prof.planetHi}): ${
      compatibility === 'best'
        ? `साधक के मूलांक ${mulank} / भाग्यांक ${bhagyank} से सीधा तालमेल (सर्वोत्तम श्रेणी 92-95%)`
        : compatibility === 'friendly'
          ? `मूलांक/भाग्यांक के मित्र ग्रह के कंपन में अनुकूल योग (82%)`
          : compatibility === 'caution'
            ? `मूलांक/भाग्यांक के विरोधी ग्रह का कंपन (-18% कटौती → 52%)`
            : `सम ग्रह कंपन (70% आधार मान)`
    }`,
    calculationReasonEn: `Digit Sum ${sum} → Root ${reduced} (${prof.planetEn}): ${
      compatibility === 'best'
        ? `Direct match or dual ally with Driver ${mulank} / Destiny ${bhagyank} (Top tier 92-95%)`
        : compatibility === 'friendly'
          ? `Harmonizes with birth numbers through friendly planetary resonance (82%)`
          : compatibility === 'caution'
            ? `Contrasting planetary vibration creates energetic friction (-18% adjustment → 52%)`
            : `Neutral baseline resonance (70%)`
    }`,
    calculationFormula: `योग ${sum} → एकल अंक ${reduced} (${prof.planetHi}) → अनुकूलता ${pct}%`,
    verdictHi,
    verdictEn,
  };
}

/* ============================================================================
 * 2. NANDI NADI JYOTISH (TADPATRA 12 KANDAMS + PLANETARY COMBINATIONS)
 * ========================================================================== */


export interface NandiNadiKandam {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  kandamNumber: number; // 1..12
  titleHi: string;
  titleEn: string;
  focusHi: string;
  focusEn: string;
  karakaHi: string;
  karakaEn: string;
  predictionHi: string;
  predictionEn: string;
  remedyHi: string;
  remedyEn: string;
  strengthPct: number;
}

export interface NandiNadiReport {
  jeevaKarakaHi: string;
  jeevaKarakaEn: string;
  shareeraKarakaHi: string;
  shareeraKarakaEn: string;
  kandams: NandiNadiKandam[];
  keyCombinations: {
    pairHi: string;
    pairEn: string;
    meaningHi: string;
    meaningEn: string;
  }[];
  verdict: LaymanVerdictBundle;
}

const KANDAM_META = [
  { hi: 'सामान्य जीवन व देह', en: 'Life Overview & Self', focusHi: 'स्वभाव, जीवन-दिशा और मुख्य पहचान', focusEn: 'Core nature, destiny arc & identity', karakaHi: 'बृहस्पति (जीव कारक)', karakaEn: 'Jupiter (Jeeva Karaka)' },
  { hi: 'धन, कुटुम्ब व वाणी', en: 'Wealth, Family & Speech', focusHi: 'संचित धन, परिवार-सुख व शिक्षा', focusEn: 'Savings, family harmony & early speech', karakaHi: 'शुक्र व बुध', karakaEn: 'Venus & Mercury' },
  { hi: 'सहोदर व पराक्रम', en: 'Siblings & Courage', focusHi: 'भाई-बहन, साहस और प्रयास', focusEn: 'Siblings, initiative & short journeys', karakaHi: 'मंगल', karakaEn: 'Mars' },
  { hi: 'माता, भूमि व वाहन', en: 'Mother, Home & Vehicles', focusHi: 'मातृ-सुख, मकान, जमीन और मन की शांति', focusEn: 'Mother, real estate, comfort & peace', karakaHi: 'चन्द्र व शुक्र', karakaEn: 'Moon & Venus' },
  { hi: 'संतान व पूर्वपुण्य', en: 'Children & Purva Punya', focusHi: 'संतान सुख, बुद्धि व पूर्वजन्म के पुण्य', focusEn: 'Progeny, intellect & past-life merit', karakaHi: 'बृहस्पति', karakaEn: 'Jupiter' },
  { hi: 'रोग, ऋण व शत्रु-विजय', en: 'Health, Debts & Resilience', focusHi: 'स्वास्थ्य रक्षा, कर्ज मुक्ति व प्रतिस्पर्धा', focusEn: 'Health defense, debt clearance & victory', karakaHi: 'शनि व मंगल', karakaEn: 'Saturn & Mars' },
  { hi: 'विवाह व जीवनसाथी', en: 'Marriage & Partnership', focusHi: 'दांपत्य योग, साथी का स्वभाव व साझेदारी', focusEn: 'Spouse traits, marriage timing & alliances', karakaHi: 'शुक्र / मंगल', karakaEn: 'Venus / Mars' },
  { hi: 'आयु, गूढ़ ज्ञान व परिवर्तन', en: 'Longevity & Transformation', focusHi: 'आयुष्य, अचानक लाभ और आध्यात्मिक गहराई', focusEn: 'Longevity, windfalls & deep renewal', karakaHi: 'शनि व केतु', karakaEn: 'Saturn & Ketu' },
  { hi: 'पिता, भाग्य व गुरु-कृपा', en: 'Father, Dharma & Fortune', focusHi: 'पितृ-आशीर्वाद, तीर्थ व भाग्योदय', focusEn: 'Father’s blessings, travel & grace', karakaHi: 'सूर्य व गुरु', karakaEn: 'Sun & Jupiter' },
  { hi: 'कर्म, आजीविका व यश', en: 'Career, Karma & Status', focusHi: 'नौकरी, व्यापार, पदोन्नति और कर्म-सिद्धि', focusEn: 'Profession, authority & karmic work', karakaHi: 'शनि (कर्म कारक)', karakaEn: 'Saturn (Karma Karaka)' },
  { hi: 'लाभ व इच्छा-पूर्ति', en: 'Gains & Fulfillment', focusHi: 'आय के स्रोत, बड़े मित्र व मनोकामना पूर्ति', focusEn: 'Income streams, networks & aspirations', karakaHi: 'गुरु व राहु', karakaEn: 'Jupiter & Rahu' },
  { hi: 'व्यय, विदेश व मोक्ष', en: 'Expenses, Foreign & Moksha', focusHi: 'विदेश यात्रा, दान, साधना और अंतिम शांति', focusEn: 'Foreign ties, charity & spiritual liberation', karakaHi: 'केतु व शनि', karakaEn: 'Ketu & Saturn' },
];

/** विषय और कारक: भूमिका पृ. iii और कुंडली 1 की व्याख्या (पृ. 9-11); पति का कारक मंगल स्त्री की कुंडलियों से */
const NADI_TOPICS: { karaka: KundaliPlanetPosition['key']; hi: string; en: string }[] = [
  { karaka: 'jupiter', hi: 'आप खुद और संतान', en: 'Yourself and children' },
  { karaka: 'saturn', hi: 'काम-धंधा', en: 'Work' },
  { karaka: 'mercury', hi: 'पढ़ाई', en: 'Education' },
  { karaka: 'venus', hi: 'पत्नी और धन', en: 'Wife and money' },
  { karaka: 'mars', hi: 'भाई, और स्त्री की कुंडली में पति', en: 'Brothers, and the husband in a woman’s chart' },
  { karaka: 'sun', hi: 'पिता', en: 'Father' },
  { karaka: 'moon', hi: 'माता और मन', en: 'Mother and mind' },
];
const NADI_EN: Partial<Record<KundaliPlanetPosition['key'], string>> = {
  sun: 'Sun', moon: 'Moon', mars: 'Mars', mercury: 'Mercury', jupiter: 'Jupiter', venus: 'Venus', saturn: 'Saturn', rahu: 'Rahu', ketu: 'Ketu',
};
const NADI_MEANS: Partial<Record<KundaliPlanetPosition['key'], readonly [string, string]>> = {
  sun: ['पिता', 'father'], moon: ['माता, मन', 'mother, mind'], mars: ['भाई', 'brothers'], mercury: ['पढ़ाई', 'education'],
  jupiter: ['स्वयं', 'the self'], venus: ['पत्नी, धन', 'wife, money'], saturn: ['काम', 'work'], rahu: ['राहु का असर', 'Rahu’s influence'], ketu: ['तीर्थ, धर्म', 'pilgrimage, religion'],
};

function buildNandiNadiReportCore(kundali: KundaliData): NandiNadiReport {
  const getP = (key: KundaliPlanetPosition['key']) =>
    kundali.planets.find((p) => p.key === key) ?? kundali.planets[0];

  const jupiter = getP('jupiter');
  const saturn = getP('saturn');
  const venus = getP('venus');
  const mercury = getP('mercury');
  const sun = getP('sun');
  const moon = getP('moon');
  const mars = getP('mars');

  const trineMatches = (a: KundaliPlanetPosition, b: KundaliPlanetPosition): boolean => {
    const diff = ((b.rashiIndex - a.rashiIndex) % 12 + 12) % 12;
    return diff === 0 || diff === 4 || diff === 8 || diff === 6 || diff === 1 || diff === 11;
  };

  // सिर्फ़ ऐप के अपने अंक के लिए; पढ़ने का नतीजा नीचे कारकों से बनता है
  const linkCount = [[jupiter, saturn], [jupiter, mercury], [venus, mars], [sun, jupiter]].filter(([a, b]) => trineMatches(a, b)).length;

  /**
   * आर. जी. राव, भृगु नंदी नाड़ी, भूमिका पृ. iii-iv: विषय का कारक ग्रह लो; उसकी राशि, साथ के ग्रह,
   * उससे दूसरे, बारहवें और सातवें के ग्रह, और राशि परिवर्तन देखो। लग्न इसमें मुख्य नहीं।
   */
  const keyCombinations: NandiNadiReport['keyCombinations'] = NADI_TOPICS.map((t) => {
    const k = getP(t.karaka);
    const inSign = (step: number) =>
      kundali.planets.filter((p) => p.key !== k.key && p.rashiIndex === (k.rashiIndex + step) % 12);
    const own = kundali.planets.find((p) => p.key === RASHI_LORD_KEY[k.rashiIndex]);
    const swap = own && own.key !== k.key && RASHI_LORD_KEY[own.rashiIndex] === k.key ? own : null;
    const places = ([[0, 'साथ', 'with it'], [1, 'दूसरे में', 'in the 2nd'], [11, 'बारहवें में', 'in the 12th'], [6, 'सातवें में', 'in the 7th']] as const)
      .map(([step, hi, en]) => ({ hi, en, ps: inSign(step) }))
      .filter((x) => x.ps.length > 0);
    const say = (l: 0 | 1) =>
      places.map((x) => `${l ? x.en : x.hi}: ${x.ps.map((p) => `${l ? NADI_EN[p.key] : p.nameHi} (${NADI_MEANS[p.key]?.[l] ?? ''})`).join(', ')}`).join('; ');
    return {
      pairHi: `${t.hi}: ${k.nameHi}, ${k.rashiNameHi} राशि`,
      pairEn: `${t.en}: ${NADI_EN[k.key]}, sign ${k.rashiIndex + 1}`,
      meaningHi: `${places.length ? `जुड़े ग्रह: ${say(0)}।` : 'कोई ग्रह जुड़ा नहीं; फल अकेले कारक और उसकी राशि से।'}${swap ? ` ${swap.nameHi} से राशि परिवर्तन है, इसलिए दोनों एक-दूसरे की जगह का फल भी देते हैं।` : ''}`,
      meaningEn: `${places.length ? `Linked planets: ${say(1)}.` : 'No planet is linked; the result rests on the karaka and its sign alone.'}${swap ? ` It exchanges signs with ${NADI_EN[swap.key]}, so each also gives results of the other’s place.` : ''}`,
    };
  });

  // भाव का स्वामी अपनी जगह पर कितना मज़बूत है
  const lordStrength = (sign: number) => {
    const lord = getP(RASHI_LORD_KEY[sign]);
    return placed(lord.key, lord.rashiIndex);
  };
  const kandams: NandiNadiKandam[] = KANDAM_META.map((m, idx) => {
    const houseNo = idx + 1;
    const hInfo = kundali.houses[idx];
    const occupants = hInfo?.planets ?? [];
    const occNamesHi = occupants.map((p) => p.nameHi).join(', ');
    const hasBenefic = occupants.some((p) => ['jupiter', 'venus', 'mercury', 'moon'].includes(p.key));
    const hasHeavy = occupants.some((p) => ['saturn', 'rahu', 'ketu', 'mars'].includes(p.key));
    const strengthPct = Math.min(95, Math.max(46, Math.round(
      66 + (hasBenefic ? 12 : 0) - (hasHeavy ? 8 : 0) + (lordStrength((kundali.lagnaRashiIndex + idx) % 12) - 62) * 0.4
    )));

    return {
      kandamNumber: houseNo,
      titleHi: m.hi,
      titleEn: m.en,
      focusHi: m.focusHi,
      focusEn: m.focusEn,
      karakaHi: m.karakaHi,
      karakaEn: m.karakaEn,
      predictionHi: occupants.length > 0
        ? `इस भाव में ${occNamesHi} की उपस्थिति दर्शाती है कि ${m.focusHi} आपके जीवन का सक्रिय केंद्र रहेगा। सही समय पर निर्णायक पहल करने से उल्लेखनीय प्रगति होगी।`
        : `इस भाव के स्वामी ${hInfo?.lordHi ?? 'ग्रह'} शांत गति से ${m.focusHi} में स्थायी फल देते हैं; नियमित प्रयास और धैर्य से बाधाएँ स्वयं हटती हैं।`,
      predictionEn: occupants.length > 0
        ? `Planetary focus here highlights ${m.focusEn.toLowerCase()} as an active life chapter. Disciplined timing unlocks tangible progress.`
        : `This chapter unfolds smoothly through its sign lord, rewarding quiet consistency and patience in ${m.focusEn.toLowerCase()}.`,
      remedyHi: houseNo % 2 === 1
        ? 'सोमवार या प्रदोष को भगवान शिव एवं नंदी का स्मरण कर जल व बिल्वपत्र अर्पित करें।'
        : 'गुरुवार को जरूरतमंद को अन्न/हल्दी दान करें और प्रातः ५ मिनट मौन प्रार्थना करें।',
      remedyEn: houseNo % 2 === 1
        ? 'Offer clean water & gratitude to Lord Shiva and Nandi on Mondays or Pradosh.'
        : 'Donate food/turmeric on Thursdays and practice 5 minutes of silent morning gratitude.',
      strengthPct,
    };
  });

  const verdict: LaymanVerdictBundle = {
    titleHi: 'नंदी नाड़ी: कारक ग्रहों से',
    titleEn: 'Nandi Nadi: from the karaka planets',
    subtitleHi: `जीव कारक: गुरु (${jupiter.rashiNameHi}, भाव ${jupiter.house}) · कर्म कारक: शनि (${saturn.rashiNameHi}, भाव ${saturn.house})`,
    subtitleEn: `Jeeva Karaka: Jupiter (H${jupiter.house}) · Karma Karaka: Saturn (H${saturn.house})`,
    tone: linkCount >= 2 ? 'good' : 'mixed',
    goodPct: Math.min(92, 68 + linkCount * 8),
    lifeStoryHi: `दक्षिण भारतीय नंदी नाड़ी परंपरा में व्यक्ति (जीव) को गुरु से और कर्म को शनि से देखा जाता है। आपकी कुंडली में गुरु ${jupiter.rashiNameHi} राशि (भाव ${jupiter.house}) में और शनि ${saturn.rashiNameHi} राशि (भाव ${saturn.house}) में होकर यह बताते हैं कि आपका वास्तविक भाग्योदय ईमानदार कर्म, सेवा और गुरुजनों के सम्मान से जुड़ा है।`,
    lifeStoryEn: `In South Indian Nandi Nadi, Jupiter signifies the living soul (Jeeva) and Saturn signifies livelihood (Karma). With Jupiter in House ${jupiter.house} and Saturn in House ${saturn.house}, your destiny blossoms through steady craft, ethical choices, and honoring elders/mentors.`,
    goodHi: 'नीचे हर विषय के साथ उसका कारक ग्रह और उससे जुड़े ग्रह दिए हैं।',
    goodEn: 'Below, each topic is shown with its karaka planet and the planets linked to it.',
    badHi: `मंगल (भाव ${mars.house}) व चन्द्र (भाव ${moon.house}) की संवेदनशीलता के कारण कभी-कभी कार्य में विलंब या मन में व्यर्थ चिंता आ सकती है।`,
    badEn: `Emotional impatience or rushing major career shifts during slow Saturn phases can create avoidable stress.`,
    laymanRemedyHi: 'हर प्रदोष या सोमवार को शिव-नंदी के समक्ष दीप जलाएँ और अपने कार्यक्षेत्र में एक निश्चित नियम का पालन करें।',
    laymanRemedyEn: 'Keep a steady weekly gratitude ritual on Mondays/Pradosh and honor one disciplined daily work habit.',
    lalKitabAnalysisHi: 'नाड़ी के जीव (गुरु) व कर्म (शनि) का लाल किताब में भी गहरा मेल है—दोनों को शुद्ध रखने से कर्ज व अड़चनें दूर होती हैं।',
    lalKitabAnalysisEn: 'Lal Kitab echoes Nadi’s Jupiter-Saturn axis: combining clean ethics with honest labor removes chronic obstacles.',
    lalKitabRemedyHi: 'माथे पर केसर का तिलक लगाएँ, बुजुर्गों के चरण स्पर्श करें और शनिवार को गरीब को भोजन कराएँ।',
    lalKitabRemedyEn: 'Apply a mild saffron tilak, respect elders daily, and offer a warm meal to someone in need on Saturdays.',
    calculationReasonHi: 'पढ़ने की रीति: आर. जी. राव, भृगु नंदी नाड़ी। अंक ऐप का अपना है, किताब में नहीं।',
    calculationReasonEn: 'Method: R. G. Rao, Bhrigu Nandi Nadi. The score is the app’s own and is not in the book.',
    calculationFormula: `68 + (${linkCount} × 8) = ${Math.min(92, 68 + linkCount * 8)}%`,
  };

  return {
    jeevaKarakaHi: `बृहस्पति · ${jupiter.rashiNameHi} (${jupiter.nakshatraNameHi}, भाव ${jupiter.house})`,
    jeevaKarakaEn: `Jupiter · House ${jupiter.house} (${jupiter.degreeFormatted})`,
    shareeraKarakaHi: `शनि · ${saturn.rashiNameHi} (${saturn.nakshatraNameHi}, भाव ${saturn.house})`,
    shareeraKarakaEn: `Saturn · House ${saturn.house} (${saturn.degreeFormatted})`,
    kandams,
    keyCombinations,
    verdict,
  };
}

/* ============================================================================
 * 3. NAKSHATRA JYOTISH & KRISHNAMURTI PADDHATI (KP SUB-LORD CALCULATOR)
 * ========================================================================== */

const KP_VIMSHOTTARI_ORDER = [
  { key: 'ketu', hi: 'केतु', en: 'Ketu', years: 7 },
  { key: 'venus', hi: 'शुक्र', en: 'Venus', years: 20 },
  { key: 'sun', hi: 'सूर्य', en: 'Sun', years: 6 },
  { key: 'moon', hi: 'चन्द्र', en: 'Moon', years: 10 },
  { key: 'mars', hi: 'मंगल', en: 'Mars', years: 7 },
  { key: 'rahu', hi: 'राहु', en: 'Rahu', years: 18 },
  { key: 'jupiter', hi: 'गुरु', en: 'Jupiter', years: 16 },
  { key: 'saturn', hi: 'शनि', en: 'Saturn', years: 19 },
  { key: 'mercury', hi: 'बुध', en: 'Mercury', years: 17 },
] as const;

const RASHI_LORDS_KP = [
  { hi: 'मंगल', en: 'Mars' },
  { hi: 'शुक्र', en: 'Venus' },
  { hi: 'बुध', en: 'Mercury' },
  { hi: 'चन्द्र', en: 'Moon' },
  { hi: 'सूर्य', en: 'Sun' },
  { hi: 'बुध', en: 'Mercury' },
  { hi: 'शुक्र', en: 'Venus' },
  { hi: 'मंगल', en: 'Mars' },
  { hi: 'गुरु', en: 'Jupiter' },
  { hi: 'शनि', en: 'Saturn' },
  { hi: 'शनि', en: 'Saturn' },
  { hi: 'गुरु', en: 'Jupiter' },
];

const NAKSHATRA_NAMES_27 = [
  { hi: 'अश्विनी', en: 'Ashwini', deityHi: 'अश्विनी कुमार', symbolHi: 'अश्व मुख', natureHi: 'क्षिप्र (तीव्र व उपचारक)' },
  { hi: 'भरणी', en: 'Bharani', deityHi: 'यमराज', symbolHi: 'योनि / सृजन पात्र', natureHi: 'उग्र (धैर्य व रूपांतरण)' },
  { hi: 'कृतिका', en: 'Krittika', deityHi: 'अग्नि देव', symbolHi: 'अग्निशिखा / क्षुर', natureHi: 'मिश्र (तेजस्वी व शुद्धिकारक)' },
  { hi: 'रोहिणी', en: 'Rohini', deityHi: 'ब्रह्मा जी', symbolHi: 'रथ', natureHi: 'ध्रुव (स्थायी व समृद्ध)' },
  { hi: 'मृगशिरा', en: 'Mrigashira', deityHi: 'सोम (चन्द्र)', symbolHi: 'मृग शिर', natureHi: 'मृदु (जिज्ञासु व सौम्य)' },
  { hi: 'आर्द्रा', en: 'Ardra', deityHi: 'रुद्र (शिव)', symbolHi: 'अश्रु / हीरा', natureHi: 'तीक्ष्ण (शोध व नवनिर्माण)' },
  { hi: 'पुनर्वसु', en: 'Punarvasu', deityHi: 'माता अदिति', symbolHi: 'धनुष-बाण', natureHi: 'चर (पुनर्निर्माण व सुरक्षा)' },
  { hi: 'पुष्य', en: 'Pushya', deityHi: 'बृहस्पति', symbolHi: 'कमल / गो-स्तन', natureHi: 'क्षिप्र (पोषक व सर्वोत्तम शुभ)' },
  { hi: 'आश्लेषा', en: 'Ashlesha', deityHi: 'सर्प देव', symbolHi: 'कुंडलित नाग', natureHi: 'तीक्ष्ण (गूढ़ बुद्धि व रणनीति)' },
  { hi: 'मघा', en: 'Magha', deityHi: 'पितृगण', symbolHi: 'राजसिंहासन', natureHi: 'उग्र (राजसी सम्मान व परंपरा)' },
  { hi: 'पूर्वा फाल्गुनी', en: 'Purva Phalguni', deityHi: 'भग देव', symbolHi: 'शय्या / विश्राम', natureHi: 'उग्र (कला, प्रेम व सृजन)' },
  { hi: 'उत्तरा फाल्गुनी', en: 'Uttara Phalguni', deityHi: 'अर्यमा', symbolHi: 'शय्या-पाय', natureHi: 'ध्रुव (मित्रता, सेवा व वचनबद्धता)' },
  { hi: 'हस्त', en: 'Hasta', deityHi: 'सविता (सूर्य)', symbolHi: 'हथेली', natureHi: 'क्षिप्र (हस्तकौशल व निपुणता)' },
  { hi: 'चित्रा', en: 'Chitra', deityHi: 'त्वष्टा (विश्वकर्मा)', symbolHi: 'चमकता रत्न', natureHi: 'मृदु (वास्तु, कला व आकर्षण)' },
  { hi: 'स्वाति', en: 'Swati', deityHi: 'वायु देव', symbolHi: 'अंकुर / तलवार', natureHi: 'चर (स्वतंत्रता व व्यापार कौशल)' },
  { hi: 'विशाखा', en: 'Vishakha', deityHi: 'इन्द्राग्नि', symbolHi: 'तोरण द्वार', natureHi: 'मिश्र (लक्ष्य-सिद्धि व संकल्प)' },
  { hi: 'अनुराधा', en: 'Anuradha', deityHi: 'मित्र देव', symbolHi: 'कमल पुष्प', natureHi: 'मृदु (भक्ति, मित्रता व संगठन)' },
  { hi: 'ज्येष्ठा', en: 'Jyeshtha', deityHi: 'इन्द्र देव', symbolHi: 'कुंडल / छत्र', natureHi: 'तीक्ष्ण (वरिष्ठता व संरक्षण)' },
  { hi: 'मूल', en: 'Mula', deityHi: 'निरृति', symbolHi: 'जड़ का गुच्छा', natureHi: 'तीक्ष्ण (मूल सत्य की खोज)' },
  { hi: 'पूर्वाषाढ़ा', en: 'Purva Ashadha', deityHi: 'अपः (जल देव)', symbolHi: 'पंखा / सूप', natureHi: 'उग्र (अजेय उत्साह व शुद्धता)' },
  { hi: 'उत्तराषाढ़ा', en: 'Uttara Ashadha', deityHi: 'विश्वेदेव', symbolHi: 'गजदंत', natureHi: 'ध्रुव (स्थायी विजय व धर्म)' },
  { hi: 'श्रवण', en: 'Shravana', deityHi: 'भगवान विष्णु', symbolHi: 'तीन पदचिह्न / कान', natureHi: 'चर (श्रवण, ज्ञान व प्रसिद्धि)' },
  { hi: 'धनिष्ठा', en: 'Dhanishta', deityHi: 'अष्ट वसु', symbolHi: 'मृदंग / डमरू', natureHi: 'चर (लय, संपदा व गतिशीलता)' },
  { hi: 'शतभिषा', en: 'Shatabhisha', deityHi: 'वरुण देव', symbolHi: 'सौ तारे / वृत्त', natureHi: 'चर (चिकित्सा व रहस्य शोध)' },
  { hi: 'पूर्वाभाद्रपद', en: 'Purva Bhadrapada', deityHi: 'अज एकपाद', symbolHi: 'द्विमुखी तलवार', natureHi: 'उग्र (तपस्या व दूरदृष्टि)' },
  { hi: 'उत्तराभाद्रपद', en: 'Uttara Bhadrapada', deityHi: 'अहिर्बुध्न्य', symbolHi: 'जुड़वाँ स्तंभ', natureHi: 'ध्रुव (गहन धैर्य व आध्यात्मिक शांति)' },
  { hi: 'रेवती', en: 'Revati', deityHi: 'पूषा देव', symbolHi: 'मछली / मृदंग', natureHi: 'मृदु (यात्रा सुरक्षा, करुणा व पूर्णता)' },
];

export interface KpBodyRow {
  labelHi: string;
  labelEn: string;
  siderealDeg: string;
  house: number;
  rashiLordHi: string;
  rashiLordEn: string;
  nakshatraHi: string;
  nakshatraEn: string;
  pada: number;
  starLordHi: string;
  starLordEn: string;
  subLordHi: string;
  subLordEn: string;
  kpVerdictHi: string;
  kpVerdictEn: string;
}

export interface NakshatraKpReport {
  janmaNakshatra: (typeof NAKSHATRA_NAMES_27)[number] & { index: number; pada: number; starLordHi: string; starLordEn: string };
  rows: KpBodyRow[];
  verdict: LaymanVerdictBundle;
}

function resolveKpSignStarSub(siderealLon: number) {
  const norm = ((siderealLon % 360) + 360) % 360;
  const rashiIdx = Math.floor(norm / 30);
  const nakSpan = 360 / 27; // 13.333333°
  const nakIdx = Math.floor(norm / nakSpan) % 27;
  const offsetInNak = norm - nakIdx * nakSpan;
  const pada = Math.min(4, Math.floor(offsetInNak / (nakSpan / 4)) + 1);
  const starIdx = nakIdx % 9;
  const starLord = KP_VIMSHOTTARI_ORDER[starIdx];

  // Authentic KP proportional sub-lord division (120 years mapped across 13°20')
  let acc = 0;
  let subLord: (typeof KP_VIMSHOTTARI_ORDER)[number] = starLord;
  for (let i = 0; i < 9; i++) {
    const candidate = KP_VIMSHOTTARI_ORDER[(starIdx + i) % 9];
    const span = (candidate.years / 120) * nakSpan;
    if (offsetInNak <= acc + span + 1e-9) {
      subLord = candidate;
      break;
    }
    acc += span;
  }

  return {
    rashiLord: RASHI_LORDS_KP[rashiIdx],
    nakIdx,
    nakMeta: NAKSHATRA_NAMES_27[nakIdx],
    pada,
    starLord,
    subLord,
  };
}

export function buildNakshatraKpReport(kundali: KundaliData): NakshatraKpReport {
  // उप-स्वामी केपी के अपने अयनांश पर; जन्म नक्षत्र नीचे लाहिरी पर ही रहता है
  const shift = kpShift(kundali);
  const lagnaKp = resolveKpSignStarSub(kundali.lagnaLon + shift);
  const rows: KpBodyRow[] = [
    {
      labelHi: 'लग्न (Ascendant)',
      labelEn: 'Lagna (Ascendant)',
      siderealDeg: `${kundali.lagnaDegreeInRashi.toFixed(2)}°`,
      house: 1,
      rashiLordHi: lagnaKp.rashiLord.hi,
      rashiLordEn: lagnaKp.rashiLord.en,
      nakshatraHi: lagnaKp.nakMeta.hi,
      nakshatraEn: lagnaKp.nakMeta.en,
      pada: lagnaKp.pada,
      starLordHi: lagnaKp.starLord.hi,
      starLordEn: lagnaKp.starLord.en,
      subLordHi: lagnaKp.subLord.hi,
      subLordEn: lagnaKp.subLord.en,
      kpVerdictHi: `लग्न उप-स्वामी ${lagnaKp.subLord.hi} जीवन-दिशा व निर्णय क्षमता का मुख्य नियंत्रक है।`,
      kpVerdictEn: `Lagna Sub-Lord ${lagnaKp.subLord.en} is the master judge of life trajectory and willpower.`,
    },
  ];

  const PLANET_EN_MAP: Record<string, string> = {
    sun: 'Sun', moon: 'Moon', mars: 'Mars', mercury: 'Mercury',
    jupiter: 'Jupiter', venus: 'Venus', saturn: 'Saturn', rahu: 'Rahu', ketu: 'Ketu',
  };

  for (const p of kundali.planets) {
    const kp = resolveKpSignStarSub(p.siderealLon + shift);
    const sameLord = kp.starLord.key === kp.subLord.key;
    rows.push({
      labelHi: p.nameHi,
      labelEn: PLANET_EN_MAP[p.key] ?? p.key,
      siderealDeg: p.degreeFormatted,
      house: p.house,
      rashiLordHi: kp.rashiLord.hi,
      rashiLordEn: kp.rashiLord.en,
      nakshatraHi: kp.nakMeta.hi,
      nakshatraEn: kp.nakMeta.en,
      pada: kp.pada,
      starLordHi: kp.starLord.hi,
      starLordEn: kp.starLord.en,
      subLordHi: kp.subLord.hi,
      subLordEn: kp.subLord.en,
      kpVerdictHi: sameLord
        ? `नक्षत्र व उप-स्वामी दोनों ${kp.subLord.hi} हैं—इस ग्रह के परिणाम अत्यंत स्पष्ट व निर्णायक होंगे।`
        : `परिणाम ${kp.starLord.hi} (नक्षत्र) के माध्यम से आएँगे और अंतिम स्वीकृति ${kp.subLord.hi} (उप-स्वामी) देगा।`,
      kpVerdictEn: sameLord
        ? `Star & Sub-Lord are both ${kp.subLord.en}—delivers unmistakable, self-directed results.`
        : `Events trigger via Star Lord ${kp.starLord.en}, while final outcome is sealed by Sub-Lord ${kp.subLord.en}.`,
    });
  }

  const moon = kundali.planets.find((p) => p.key === 'moon') ?? kundali.planets[0];
  const moonKp = { ...resolveKpSignStarSub(moon.siderealLon), subLord: resolveKpSignStarSub(moon.siderealLon + shift).subLord };

  const verdict: LaymanVerdictBundle = {
    titleHi: `जन्म नक्षत्र ${moonKp.nakMeta.hi} (पाद ${moonKp.pada}) व KP उप-स्वामी विश्लेषण`,
    titleEn: `Janma Nakshatra ${moonKp.nakMeta.en} (Pada ${moonKp.pada}) & KP Sub-Lord`,
    subtitleHi: `अधिष्ठाता: ${moonKp.nakMeta.deityHi} · नक्षत्र स्वामी: ${moonKp.starLord.hi} · KP उप-स्वामी: ${moonKp.subLord.hi}`,
    subtitleEn: `Star Lord: ${moonKp.starLord.en} · KP Sub-Lord: ${moonKp.subLord.en}`,
    tone: 'good',
    goodPct: 81,
    lifeStoryHi: `वैदिक काल में जन्म नक्षत्र से ही व्यक्ति का स्वभाव और विंशोत्तरी महादशा तय होती थी। आपका जन्म नक्षत्र ${moonKp.nakMeta.hi} (${moonKp.nakMeta.natureHi}) है और कृष्णमूर्ति पद्धति (KP) के अनुसार चन्द्रमा का उप-स्वामी ${moonKp.subLord.hi} है—अर्थात् आपके मन के संकल्प ${moonKp.subLord.hi} के गुणों से पूर्णता पाते हैं।`,
    lifeStoryEn: `In Vedic Nakshatra Jyotish, your Moon Nakshatra ${moonKp.nakMeta.en} sets both inner temperament and your Vimshottari Dasha sequence. In Krishnamurti Paddhati (KP), Moon’s Sub-Lord is ${moonKp.subLord.en}, which acts as the final arbiter of how your intentions materialize.`,
    goodHi: `${moonKp.nakMeta.hi} नक्षत्र के देवता ${moonKp.nakMeta.deityHi} की कृपा से आप अपने क्षेत्र में विशिष्ट पहचान और समय पर अंतर्ज्ञान प्राप्त करते हैं।`,
    goodEn: `${moonKp.nakMeta.en} confers intuitive timing and distinct strengths aligned with Star Lord ${moonKp.starLord.en}.`,
    badHi: `जब गोचर चन्द्रमा जन्म नक्षत्र से विपत्/प्रत्यरि/वध तारा में होता है, तब अनावश्यक मानसिक थकान या देरी हो सकती है।`,
    badEn: `During challenging Tara Bala transits or mismatched Sub-Lord timings, projects may face temporary friction.`,
    laymanRemedyHi: `अपने जन्म नक्षत्र (${moonKp.nakMeta.hi}) के दिन नए कार्य प्रारंभ करें और देवता ${moonKp.nakMeta.deityHi} का स्मरण करें।`,
    laymanRemedyEn: `Launch key tasks on favorable Tara days and keep a steady routine aligned with Star Lord ${moonKp.starLord.en}.`,
    lalKitabAnalysisHi: `नक्षत्र स्वामी (${moonKp.starLord.hi}) और KP उप-स्वामी (${moonKp.subLord.hi}) के भावों को स्वच्छ व सक्रिय रखने से दशाएँ शीघ्र शुभ फल देती हैं।`,
    lalKitabAnalysisEn: `Keeping the significations of Star Lord (${moonKp.starLord.en}) and Sub-Lord (${moonKp.subLord.en}) clean accelerates positive Dasha results.`,
    lalKitabRemedyHi: `प्रत्येक मास जन्म नक्षत्र के दिन मीठा अन्न/फल बाँटें और घर के ईशान कोण को स्वच्छ व प्रकाशित रखें।`,
    lalKitabRemedyEn: 'Share sweet fruit/food on your monthly Janma Nakshatra day and keep the northeast corner bright and tidy.',
  };

  return {
    janmaNakshatra: {
      ...moonKp.nakMeta,
      index: moonKp.nakIdx,
      pada: moonKp.pada,
      starLordHi: moonKp.starLord.hi,
      starLordEn: moonKp.starLord.en,
    },
    rows,
    verdict,
  };
}

/* ============================================================================
 * 4. CHINESE ASTROLOGY (SHENGXIAO — 12 ANIMAL YEARS + 5 ELEMENTS)
 * ========================================================================== */

export interface ChineseAnimalMeta {
  index: number; // 0..11
  nameHi: string;
  nameEn: string;
  hanzi: string;
  yinYangHi: string;
  yinYangEn: string;
  fixedElementHi: string;
  fixedElementEn: string;
  traitsHi: string;
  traitsEn: string;
  bestMatchIndices: number[];
  cautionMatchIndices: number[];
  luckyNumbers: number[];
  luckyColorsHi: string;
  luckyColorsEn: string;
  goodHi: string;
  goodEn: string;
  badHi: string;
  badEn: string;
  remedyHi: string;
  remedyEn: string;
}

export const CHINESE_ANIMALS: ChineseAnimalMeta[] = [
  {
    index: 0, nameHi: 'चूहा (मूषक)', nameEn: 'Rat', hanzi: '鼠',
    yinYangHi: 'यांग (Yang)', yinYangEn: 'Yang', fixedElementHi: 'जल (Water)', fixedElementEn: 'Water',
    traitsHi: 'चतुर, दूरदर्शी, संसाधन-संपन्न और अवसर पहचानने में निपुण।',
    traitsEn: 'Quick-witted, resourceful, alert, and adept at spotting opportunity.',
    bestMatchIndices: [4, 8, 1], cautionMatchIndices: [6, 7], luckyNumbers: [2, 3],
    luckyColorsHi: 'नीला, सुनहरा, हरा', luckyColorsEn: 'Blue, Gold, Green',
    goodHi: 'आर्थिक सूझबूझ, नेटवर्किंग और कठिन परिस्थितियों में रास्ता निकालने की अद्भुत क्षमता।',
    goodEn: 'Strong financial instinct, sharp adaptability, and clever problem-solving.',
    badHi: 'अधिक चिंता, छोटी बातों पर संशय या ऊर्जा को कई दिशाओं में बाँट लेना।',
    badEn: 'Over-worrying about minor setbacks or scattering focus across too many side plans.',
    remedyHi: 'कार्यस्थल के उत्तर दिशा में स्वच्छ जल/पौधा रखें और निर्णय लिखित योजना से लें।',
    remedyEn: 'Keep the north desk area clean and commit to one clear quarterly goal.',
  },
  {
    index: 1, nameHi: 'बैल (वृषभ)', nameEn: 'Ox', hanzi: '牛',
    yinYangHi: 'यिन (Yin)', yinYangEn: 'Yin', fixedElementHi: 'पृथ्वी (Earth)', fixedElementEn: 'Earth',
    traitsHi: 'परिश्रमी, विश्वसनीय, शांत संकल्पवान और धैर्यशील।',
    traitsEn: 'Dependable, methodical, patient, and steadfast under pressure.',
    bestMatchIndices: [0, 5, 9], cautionMatchIndices: [7, 10], luckyNumbers: [1, 4],
    luckyColorsHi: 'सफेद, पीला, हरा', luckyColorsEn: 'White, Yellow, Green',
    goodHi: 'निरंतर परिश्रम से स्थायी धन, परिवार का भरोसा और दीर्घकालीन सफलता अर्जित करते हैं।',
    goodEn: 'Earns deep trust and durable wealth through unshakeable follow-through.',
    badHi: 'हठी स्वभाव या नए बदलाव को देर से स्वीकार करने से कुछ तेज अवसर छूट सकते हैं।',
    badEn: 'Stubbornness or resisting new methods can slow adaptation in fast markets.',
    remedyHi: 'समय-समय पर नए कौशल सीखें और संवाद में लचीलापन लाएँ।',
    remedyEn: 'Schedule periodic skill updates and invite fresh perspectives before locking plans.',
  },
  {
    index: 2, nameHi: 'चीता / बाघ', nameEn: 'Tiger', hanzi: '虎',
    yinYangHi: 'यांग (Yang)', yinYangEn: 'Yang', fixedElementHi: 'काष्ठ (Wood)', fixedElementEn: 'Wood',
    traitsHi: 'साहसी, करिश्माई, स्वतंत्र और अन्याय के विरुद्ध खड़े होने वाले।',
    traitsEn: 'Brave, magnetic, fiercely independent, and natural trailblazer.',
    bestMatchIndices: [6, 10, 11], cautionMatchIndices: [8, 5], luckyNumbers: [1, 3, 4],
    luckyColorsHi: 'नीला, स्लेटी, नारंगी', luckyColorsEn: 'Blue, Grey, Orange',
    goodHi: 'बड़े जोखिम उठाकर नेतृत्व स्थापित करना और कठिन चुनौतियों में प्रेरणा बनना।',
    goodEn: 'Bold leadership, fierce loyalty, and inspiring others through decisive action.',
    badHi: 'आवेग में कदम उठाना या अधीरता से सहयोगियों पर दबाव बनाना।',
    badEn: 'Impatience or acting before checking all details can spark friction.',
    remedyHi: 'महत्वपूर्ण निर्णय से पहले २४ घंटे का शांत विराम रखें और नियमित व्यायाम करें।',
    remedyEn: 'Use a 24-hour cooling-off rule on high-stakes moves and channel drive into fitness.',
  },
  {
    index: 3, nameHi: 'बिल्ली / खरगोश', nameEn: 'Rabbit / Cat', hanzi: '兔',
    yinYangHi: 'यिन (Yin)', yinYangEn: 'Yin', fixedElementHi: 'काष्ठ (Wood)', fixedElementEn: 'Wood',
    traitsHi: 'सौम्य, कूटनीतिक, कलाप्रिय और शांतिपूर्ण वातावरण रचने वाले।',
    traitsEn: 'Graceful, diplomatic, perceptive, and drawn to harmony and craft.',
    bestMatchIndices: [7, 11, 10], cautionMatchIndices: [9, 4], luckyNumbers: [3, 4, 6],
    luckyColorsHi: 'गुलाबी, बैंगनी, नीला', luckyColorsEn: 'Pink, Purple, Soft Blue',
    goodHi: 'कूटनीति, सौंदर्यबोध और बिना विवाद के कठिन समझौते हल करने की दक्षता।',
    goodEn: 'Resolves conflict tactfully, excels in creative/advisory fields, and attracts goodwill.',
    badHi: 'अत्यधिक संकोच या टकराव से बचने के लिए अपने हक की बात न कह पाना।',
    badEn: 'Conflict avoidance or hesitation can delay claiming deserved credit.',
    remedyHi: 'अपने विचारों को विनम्र पर स्पष्ट शब्दों में लिखकर प्रस्तुत करें।',
    remedyEn: 'Practice stating clear boundaries politely and early.',
  },
  {
    index: 4, nameHi: 'ड्रैगन', nameEn: 'Dragon', hanzi: '龙',
    yinYangHi: 'यांग (Yang)', yinYangEn: 'Yang', fixedElementHi: 'पृथ्वी (Earth)', fixedElementEn: 'Earth',
    traitsHi: 'तेजस्वी, महत्वाकांक्षी, रचनात्मक और बड़े स्वप्न साकार करने वाले।',
    traitsEn: 'Charismatic, visionary, energetic, and drawn to ambitious impact.',
    bestMatchIndices: [0, 8, 9], cautionMatchIndices: [10, 3], luckyNumbers: [1, 6, 7],
    luckyColorsHi: 'सुनहरा, चाँदी, सफेद', luckyColorsEn: 'Gold, Silver, Hoary White',
    goodHi: 'असाधारण आत्मविश्वास, नवाचार और बड़े मंच पर सफलता प्राप्त करने की शक्ति।',
    goodEn: 'Magnetic presence, bold innovation, and strong momentum in leadership roles.',
    badHi: 'अपेक्षाएँ बहुत ऊँची रखने से स्वयं व टीम पर अनावश्यक दबाव।',
    badEn: 'Perfectionism or dominating discussions can exhaust teammates.',
    remedyHi: 'छोटी उपलब्धियों का सम्मान करें और टीम की बात धैर्य से सुनें।',
    remedyEn: 'Celebrate incremental milestones and share spotlight generously with allies.',
  },
  {
    index: 5, nameHi: 'सर्प (साँप)', nameEn: 'Snake', hanzi: '蛇',
    yinYangHi: 'यिन (Yin)', yinYangEn: 'Yin', fixedElementHi: 'अग्नि (Fire)', fixedElementEn: 'Fire',
    traitsHi: 'गूढ़ चिंतक, विवेकी, शांत रणनीतिकार और सूक्ष्म पारखी।',
    traitsEn: 'Wise, enigmatic, deeply analytical, and quietly strategic.',
    bestMatchIndices: [1, 9, 8], cautionMatchIndices: [11, 2], luckyNumbers: [2, 8, 9],
    luckyColorsHi: 'लाल, हल्का पीला, काला', luckyColorsEn: 'Crimson, Pale Yellow, Black',
    goodHi: 'गहन अंतर्ज्ञान, वित्त व शोध में सटीक निर्णय और शांत आत्मनियंत्रण।',
    goodEn: 'Uncanny intuition, composed decision-making, and refined taste.',
    badHi: 'अधिक गोपनीयता या दूसरों पर देर से भरोसा करने से दूरी बन सकती है।',
    badEn: 'Over-secrecy or slowness to trust can keep helpful allies at arm’s length.',
    remedyHi: 'करीबी संबंधों में पारदर्शिता बढ़ाएँ और सुबह की धूप में समय बिताएँ।',
    remedyEn: 'Share intentions openly with trusted partners and invite warmth into routines.',
  },
  {
    index: 6, nameHi: 'अश्व (घोड़ा)', nameEn: 'Horse', hanzi: '马',
    yinYangHi: 'यांग (Yang)', yinYangEn: 'Yang', fixedElementHi: 'अग्नि (Fire)', fixedElementEn: 'Fire',
    traitsHi: 'ऊर्जावान, स्वतंत्रचेता, उत्साही और यात्रा-प्रेमी।',
    traitsEn: 'Energetic, warm-hearted, freedom-loving, and swift in execution.',
    bestMatchIndices: [2, 7, 10], cautionMatchIndices: [0, 1], luckyNumbers: [2, 3, 7],
    luckyColorsHi: 'पीला, हरा', luckyColorsEn: 'Yellow, Green',
    goodHi: 'तेज गति से कार्य संपन्न करना, लोकप्रियता और नए क्षेत्रों में अग्रणी बनना।',
    goodEn: 'High stamina, upbeat charisma, and natural momentum in dynamic ventures.',
    badHi: 'ऊब जल्दी होना या कार्य के अंतिम १०% विवरण को अधूरा छोड़ना।',
    badEn: 'Restlessness or losing interest during the final detail-polishing stage.',
    remedyHi: 'हर बड़े प्रोजेक्ट के लिए समापन तिथि और चेकलिस्ट तय करें।',
    remedyEn: 'Pair your speed with a finish-line checklist and scheduled recovery breaks.',
  },
  {
    index: 7, nameHi: 'बकरी (मेष/भेड़)', nameEn: 'Goat / Sheep', hanzi: '羊',
    yinYangHi: 'यिन (Yin)', yinYangEn: 'Yin', fixedElementHi: 'पृथ्वी (Earth)', fixedElementEn: 'Earth',
    traitsHi: 'दयालु, कलात्मक, संवेदनशील और सहयोगी स्वभाव।',
    traitsEn: 'Compassionate, artistic, gentle, and deeply supportive of community.',
    bestMatchIndices: [3, 6, 11], cautionMatchIndices: [1, 0], luckyNumbers: [2, 7],
    luckyColorsHi: 'भूरा, लाल, बैंगनी', luckyColorsEn: 'Warm Brown, Red, Purple',
    goodHi: 'कला, उपचार, शिक्षा और प्रेमपूर्ण पारिवारिक वातावरण के निर्माण में श्रेष्ठ।',
    goodEn: 'Creative depth, nurturing loyalty, and quiet resilience in caring professions.',
    badHi: 'दूसरों की राय पर अधिक निर्भर होना या अनिश्चितता में घबरा जाना।',
    badEn: 'Second-guessing yourself or absorbing other people’s stress.',
    remedyHi: 'नियमित आर्थिक बचत व स्पष्ट साप्ताहिक लक्ष्य से आत्मविश्वास सुदृढ़ करें।',
    remedyEn: 'Build an automatic savings cushion and make one decisive solo choice each week.',
  },
  {
    index: 8, nameHi: 'वानर (बंदर)', nameEn: 'Monkey', hanzi: '猴',
    yinYangHi: 'यांग (Yang)', yinYangEn: 'Yang', fixedElementHi: 'धातु (Metal)', fixedElementEn: 'Metal',
    traitsHi: 'तीव्र बुद्धि, हास्यप्रिय, बहुमुखी प्रतिभा और आविष्कारक।',
    traitsEn: 'Inventive, playful, versatile, and lightning-fast learner.',
    bestMatchIndices: [0, 4, 5], cautionMatchIndices: [2, 11], luckyNumbers: [4, 9],
    luckyColorsHi: 'सफेद, नीला, सुनहरा', luckyColorsEn: 'White, Blue, Gold',
    goodHi: 'जटिल समस्याओं का चुटकियों में हल, तकनीकी नवाचार और आकर्षक संवाद शैली।',
    goodEn: 'Clever innovation, persuasive wit, and quick mastery of complex tools.',
    badHi: 'एक साथ बहुत से प्रयोग करने से ध्यान भटकना या गंभीर विषयों को हल्के में लेना।',
    badEn: 'Over-juggling projects or relying on improvisation where structure is needed.',
    remedyHi: 'अपनी शीर्ष २ प्राथमिकताओं पर गहराई से टिके रहें।',
    remedyEn: 'Cap active goals to two at a time so brilliance converts into finished results.',
  },
  {
    index: 9, nameHi: 'मुर्ग (कुक्कुट)', nameEn: 'Rooster', hanzi: '鸡',
    yinYangHi: 'यिन (Yin)', yinYangEn: 'Yin', fixedElementHi: 'धातु (Metal)', fixedElementEn: 'Metal',
    traitsHi: 'समयबद्ध, स्पष्टवादी, मेहनती और सूक्ष्म विवरण के पारखी।',
    traitsEn: 'Punctual, observant, diligent, and proud of crisp standards.',
    bestMatchIndices: [1, 4, 5], cautionMatchIndices: [3, 10], luckyNumbers: [5, 7, 8],
    luckyColorsHi: 'सुनहरा, भूरा, पीला', luckyColorsEn: 'Gold, Brown, Yellow',
    goodHi: 'उत्कृष्ट संगठन, ईमानदारी, समय प्रबंधन और गुणवत्तापूर्ण परिणाम।',
    goodEn: 'High reliability, sharp eye for quality, and disciplined financial control.',
    badHi: 'अधिक स्पष्ट बोलने या आलोचनात्मक लहजे से सहकर्मियों को ठेस लग सकती है।',
    badEn: 'Blunt critique or nitpicking details can strain team morale.',
    remedyHi: 'फीडबैक देते समय पहले दो प्रशंसा की बातें कहें, फिर सुधार सुझाएँ।',
    remedyEn: 'Lead with appreciation before offering corrections to unlock full cooperation.',
  },
  {
    index: 10, nameHi: 'कुत्ता (श्वान)', nameEn: 'Dog', hanzi: '狗',
    yinYangHi: 'यांग (Yang)', yinYangEn: 'Yang', fixedElementHi: 'पृथ्वी (Earth)', fixedElementEn: 'Earth',
    traitsHi: 'निष्ठावान, ईमानदार, रक्षक और न्याय के पक्षधर।',
    traitsEn: 'Loyal, ethical, protective, and steadfast friend in adversity.',
    bestMatchIndices: [2, 3, 6], cautionMatchIndices: [4, 7], luckyNumbers: [3, 4, 9],
    luckyColorsHi: 'लाल, हरा, बैंगनी', luckyColorsEn: 'Red, Green, Purple',
    goodHi: 'अटूट विश्वसनीयता, सच्चे मित्रों का सहयोग और सेवा/प्रबंधन में स्थायी सम्मान।',
    goodEn: 'Unwavering integrity, deep lifelong alliances, and strong ethical leadership.',
    badHi: 'अनावश्यक चिंता या भविष्य की बुरी संभावनाओं की कल्पना से तनाव।',
    badEn: 'Defensive worrying or assuming worst-case scenarios prematurely.',
    remedyHi: 'सकारात्मक कृतज्ञता डायरी लिखें और प्रकृति में समय बिताएँ।',
    remedyEn: 'Log three daily wins each night to balance vigilance with optimism.',
  },
  {
    index: 11, nameHi: 'सूअर (वराह)', nameEn: 'Pig', hanzi: '猪',
    yinYangHi: 'यिन (Yin)', yinYangEn: 'Yin', fixedElementHi: 'जल (Water)', fixedElementEn: 'Water',
    traitsHi: 'उदार, निश्छल, आनंदप्रिय और सौभाग्य को आकर्षित करने वाले।',
    traitsEn: 'Generous, sincere, warm-hearted, and grounded in abundance.',
    bestMatchIndices: [2, 3, 7], cautionMatchIndices: [5, 8], luckyNumbers: [2, 5, 8],
    luckyColorsHi: 'पीला, स्लेटी, भूरा, सुनहरा', luckyColorsEn: 'Yellow, Grey, Brown, Gold',
    goodHi: 'सच्चे दिल से किए प्रयासों में दैवी सहायता, मित्रता और भौतिक समृद्धि का योग।',
    goodEn: 'Attracts loyal help, steady abundance, and joyful domestic harmony.',
    badHi: 'अत्यधिक भोलेपन में गलत लोगों पर भरोसा या आराम में समय निकल जाना।',
    badEn: 'Over-trusting fast talkers or indulging comfort when discipline is due.',
    remedyHi: 'आर्थिक लेन-देन में जाँच-पड़ताल अवश्य करें और नियमित लक्ष्य-समीक्षा रखें।',
    remedyEn: 'Verify financial agreements carefully and keep a simple weekly accountability check.',
  },
];

const CHINESE_ELEMENTS = [
  { hi: 'धातु (Metal)', en: 'Metal', descHi: 'दृढ़ता, स्पष्ट नियम और वित्तीय अनुशासन।', descEn: 'Resolve, structure, and financial clarity.' },
  { hi: 'जल (Water)', en: 'Water', descHi: 'प्रवाह, कूटनीति, अंतर्ज्ञान और अनुकूलन।', descEn: 'Flow, diplomacy, intuition, and adaptability.' },
  { hi: 'काष्ठ (Wood)', en: 'Wood', descHi: 'वृद्धि, करुणा, रचनात्मकता और विस्तार।', descEn: 'Growth, kindness, creativity, and expansion.' },
  { hi: 'अग्नि (Fire)', en: 'Fire', descHi: 'उत्साह, नेतृत्व, आकर्षण और तीव्र पहल।', descEn: 'Passion, leadership, warmth, and swift action.' },
  { hi: 'पृथ्वी (Earth)', en: 'Earth', descHi: 'स्थिरता, व्यावहारिकता, भरोसा और संतुलन।', descEn: 'Stability, practicality, trust, and balance.' },
];

export interface ChineseAstrologyReport {
  year: number;
  animal: ChineseAnimalMeta;
  yearElement: (typeof CHINESE_ELEMENTS)[number];
  verdict: LaymanVerdictBundle;
}

/**
 * चीनी नववर्ष, असली नियम से (बीजिंग समय): पिछले साल की शीत अयनांत (winter solstice) वाला चान्द्रमास 11वाँ है,
 * उसके बाद की दूसरी अमावस्या नववर्ष है; बीच में अधिक मास हो (जैसे 2034) तो तीसरी।
 */
export function chineseNewYear(year: number): { month: number; day: number } {
  const DAY = 86400000;
  const beijingDay = (t: Date) => Math.floor((t.getTime() + 8 * 3600000) / DAY);
  const solstice = beijingDay(Astronomy.Seasons(year - 1).dec_solstice.date);
  const newMoonAfter = (ms: number) => Astronomy.SearchMoonPhase(0, new Date(ms), 35)!.date;
  let moon = newMoonAfter((solstice - 32) * DAY);
  let next = newMoonAfter(moon.getTime() + DAY);
  while (beijingDay(next) <= solstice) {
    moon = next;
    next = newMoonAfter(moon.getTime() + DAY);
  }
  let ny = newMoonAfter(next.getTime() + DAY);
  if (beijingDay(ny) < Math.floor(Date.UTC(year, 0, 21) / DAY)) ny = newMoonAfter(ny.getTime() + DAY);
  const d = new Date(beijingDay(ny) * DAY);
  return { month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export function calculateChineseAstrology(birthDateStr: string): ChineseAstrologyReport {
  const parts = birthDateStr.split('-').map(Number);
  let y = Number.isFinite(parts[0]) && parts[0] > 1900 ? parts[0] : 1995;
  const m = Number.isFinite(parts[1]) ? parts[1] : 8;
  const d = Number.isFinite(parts[2]) ? parts[2] : 15;
  // चीनी नववर्ष असली अमावस्या से (बीजिंग समय): उससे पहले जन्मे हों तो पिछला साल
  const ny = chineseNewYear(y);
  if (m < ny.month || (m === ny.month && d < ny.day)) {
    y -= 1;
  }

  const animalIdx = (((y - 1900) % 12) + 12) % 12;
  const elemIdx = Math.floor((((y % 10) + 10) % 10) / 2);
  const animal = CHINESE_ANIMALS[animalIdx];
  const yearElement = CHINESE_ELEMENTS[elemIdx];

  const verdict: LaymanVerdictBundle = {
    titleHi: `चीनी राशि: ${yearElement.hi} ${animal.nameHi} (${animal.hanzi}) · वर्ष ${y}`,
    titleEn: `Chinese Sign: ${yearElement.en} ${animal.nameEn} (${animal.hanzi}) · Year ${y}`,
    subtitleHi: `${animal.yinYangHi} · शुभ अंक: ${animal.luckyNumbers.join(', ')} · रंग: ${animal.luckyColorsHi}`,
    subtitleEn: `${animal.yinYangEn} · Lucky Numbers: ${animal.luckyNumbers.join(', ')} · Colors: ${animal.luckyColorsEn}`,
    tone: 'good',
    goodPct: 82,
    lifeStoryHi: `चीनी पशु-नामांकित राशि चक्र के अनुसार आपका जन्म '${animal.nameHi}' वर्ष व '${yearElement.hi}' तत्व में हुआ है। ${animal.traitsHi} तत्व का प्रभाव: ${yearElement.descHi}`,
    lifeStoryEn: `In the 12-animal Chinese Shengxiao cycle, your birth year aligns with the ${yearElement.en} ${animal.nameEn}. ${animal.traitsEn} Element note: ${yearElement.descEn}`,
    goodHi: animal.goodHi,
    goodEn: animal.goodEn,
    badHi: animal.badHi,
    badEn: animal.badEn,
    laymanRemedyHi: animal.remedyHi,
    laymanRemedyEn: animal.remedyEn,
    lalKitabAnalysisHi: `चीनी पंचतत्व (${yearElement.hi}) और वैदिक/लाल किताब के ग्रह-तत्व एक ही संतुलन पर चलते हैं—घर की दिशा व रंग में सौम्यता रखने से भाग्य खुलता है।`,
    lalKitabAnalysisEn: `Chinese Five Elements (${yearElement.en}) harmonize with Lal Kitab’s elemental Vastu—balancing colors and home flow supports fortune.`,
    lalKitabRemedyHi: `अपने शुभ रंग (${animal.luckyColorsHi}) का रूमाल/वस्तु कार्यस्थल पर रखें और घर के मुख्य द्वार को स्वच्छ व प्रकाशित रखें।`,
    lalKitabRemedyEn: `Keep an accent in your lucky tones (${animal.luckyColorsEn}) at your desk and keep your home entrance bright and welcoming.`,
  };

  return { year: y, animal, yearElement, verdict };
}

/* ============================================================================
 * 5. HASTAREKHA (PALMISTRY), ANGOOTHA SHASTRA & SAMUDRIKA VIDYA ENGINES
 * ========================================================================== */

export interface PalmSelection {
  lifeLine: 'deep-long' | 'chained' | 'forked';
  headLine: 'straight' | 'sloping' | 'short-sharp';
  heartLine: 'curved-up' | 'straight-deep' | 'branched';
  fateLine: 'clear-saturn' | 'broken-shift' | 'subtle';
  signs: ('chakra' | 'trishul' | 'fish' | 'cross' | 'island' | 'star')[];
}

type LinePair = readonly [hi: string, en: string];
/** चार रेखाएँ: कीरो, Language of the Hand, अध्याय जीवन, मस्तिष्क, हृदय और भाग्य रेखा। सामुद्रिकतिलक में रेखाओं के नाम अलग हैं (नीचे PALM_LINE_NOTE)। */
const LIFE_LINE: Record<PalmSelection['lifeLine'], LinePair> = {
  'deep-long': ['लंबी, पतली और गहरी जीवन रेखा अच्छी सेहत और ताकत की निशानी है।', 'A long, narrow, deep life line stands for good health and vitality.'],
  chained: ['ज़ंजीर जैसी जीवन रेखा सेहत पर ध्यान माँगती है; जहाँ रेखा फिर साफ़ हो, वहाँ से सुधार मानते हैं।', 'A chained life line asks for care of health; where the line clears, health is said to return.'],
  forked: ['जीवन रेखा की एक शाखा चन्द्र की ओर जाए तो मन बदलाव और यात्रा चाहता है, और यह चाह पूरी होती है।', 'A branch of the life line towards the Moon mount shows a wish for change and travel, which is fulfilled.'],
};
const HEAD_LINE: Record<PalmSelection['headLine'], LinePair> = {
  straight: ['सीधी और साफ़ मस्तिष्क रेखा व्यावहारिक समझ बताती है।', 'A straight, clear head line shows practical common sense.'],
  sloping: ['झुकी हुई मस्तिष्क रेखा कल्पना, कला और लेखन की ओर रुझान बताती है।', 'A sloping head line leans towards imagination, art and writing.'],
  'short-sharp': ['छोटी मस्तिष्क रेखा काम की बातों में पक्की पकड़, पर कल्पना कम बताती है।', 'A short head line shows a firm hold on practical matters, with less imagination.'],
};
const HEART_LINE: Record<PalmSelection['heartLine'], LinePair> = {
  'curved-up': ['गुरु की ओर जाती हृदय रेखा प्रेम में ऊँचे आदर्श बताती है।', 'A heart line running to Jupiter shows high ideals in love.'],
  branched: ['सिरे पर छोटी शाखा वाली हृदय रेखा सच्चा और ईमानदार स्वभाव बताती है।', 'A small fork at the start of the heart line shows a true, honest nature.'],
  'straight-deep': ['सीधी जाती हृदय रेखा में लगाव गहरा होता है, पर जताना कम।', 'A straight heart line shows deep attachment that is not often expressed.'],
};
const FATE_LINE: Record<PalmSelection['fateLine'], LinePair> = {
  'clear-saturn': ['कलाई से शनि तक सीधी भाग्य रेखा बहुत अच्छी मानी गई है। सामुद्रिकतिलक भी बिना टूटी ऊर्ध्व रेखा को बहुतों का पालन करने वाला कहता है।', 'A fate line straight from wrist to Saturn is held very fortunate. The Samudrika Tilaka also praises an unbroken upward line.'],
  'broken-shift': ['टूटकर आगे बढ़ती भाग्य रेखा काम में बदलाव बताती है; दूसरा टुकड़ा पहले से शुरू हो तो बदलाव अपनी मर्ज़ी का।', 'A fate line that breaks and moves on shows a change in work; if the second part begins early, the change is by choice.'],
  subtle: ['हल्की या न दिखने वाली भाग्य रेखा के साथ भी लोग अच्छी सफलता पाते हैं।', 'People with a faint or missing fate line are often very successful too.'],
};
/** चक्र और मछली: सामुद्रिकतिलक 170-176; त्रिशूल: वही ग्रंथ, स्त्री प्रकरण 120; तारा, क्रॉस, द्वीप: कीरो */
const PALM_SIGN_TEXT: Record<PalmSelection['signs'][number], LinePair> = {
  chakra: ['चक्र: अधिकार और ऊँचे पद का चिह्न।', 'Wheel: a mark of authority and high position.'],
  fish: ['मछली: धन और अच्छी बुद्धि का चिह्न; मुख भीतर की ओर हो तो फल सदा, बाहर की ओर हो तो बाद की उम्र में।', 'Fish: a mark of money and good sense; facing inward it helps all life, facing outward in later years.'],
  star: ['तारा: ज़्यादातर जगह शुभ, फल उसकी जगह पर निर्भर है।', 'Star: fortunate in most places; the result depends on where it sits.'],
  trishul: ['त्रिशूल: जय और यश का चिह्न। यह श्लोक स्त्रियों के प्रकरण में है।', 'Trident: a mark of victory and fame. The verse is in the chapter on women.'],
  cross: ['क्रॉस: उस रेखा से जुड़े काम में थोड़ी रुकावट; सावधानी से निकल जाती है।', 'Cross: some trouble in the matter of that line; care sees it through.'],
  island: ['द्वीप: उतने समय की कमज़ोरी, रेखा साफ़ होते ही असर कम।', 'Island: a weak spell for that stretch; it eases once the line clears.'],
};
export const PALM_LINE_NOTE: LinePair = [
  'रेखाओं के ये नाम और फल कीरो की किताब से हैं। पुराने सामुद्रिकतिलक में नाम अलग हैं: कनिष्ठा के नीचे से चलने वाली रेखा वहाँ आयु की है, और अँगूठे के पास की रेखा कुल की।',
  'These line names and meanings are from Cheiro. The older Samudrika Tilaka names them differently: there the line under the little finger is for lifespan, and the one near the thumb is for family.',
];

export function analyzeHastarekha(sel: PalmSelection): {
  /** हर रेखा का फल शब्दों में */
  lines: { labelHi: string; labelEn: string; readingHi: string; readingEn: string }[];
  summaryHi: string;
  summaryEn: string;
  /** ऐप के अपने अंक, सिर्फ़ फ़ोटो की तुलना के लिए; पर्दे पर नहीं दिखते */
  scores: { labelHi: string; labelEn: string; pct: number }[];
  verdict: LaymanVerdictBundle;
} {
  let vitality = sel.lifeLine === 'deep-long' ? 88 : sel.lifeLine === 'forked' ? 80 : 62;
  let intellect = sel.headLine === 'straight' ? 86 : sel.headLine === 'sloping' ? 84 : 76;
  let emotion = sel.heartLine === 'curved-up' ? 85 : sel.heartLine === 'branched' ? 82 : 74;
  let career = sel.fateLine === 'clear-saturn' ? 88 : sel.fateLine === 'broken-shift' ? 72 : 68;

  const auspiciousSigns = sel.signs.filter((s) => ['chakra', 'trishul', 'fish', 'star'].includes(s));
  const cautionSigns = sel.signs.filter((s) => ['cross', 'island'].includes(s));
  career = Math.min(96, career + auspiciousSigns.length * 4 - cautionSigns.length * 5);
  vitality = Math.min(96, vitality + (sel.signs.includes('fish') ? 5 : 0) - (sel.signs.includes('island') ? 6 : 0));

  const avg = Math.round((vitality + intellect + emotion + career) / 4);
  const tone: LaymanVerdictBundle['tone'] = avg >= 80 ? 'good' : avg <= 66 ? 'caution' : 'mixed';

  const life = LIFE_LINE[sel.lifeLine];
  const head = HEAD_LINE[sel.headLine];
  const heart = HEART_LINE[sel.heartLine];
  const fate = FATE_LINE[sel.fateLine];
  const say = (ids: PalmSelection['signs'], k: 0 | 1) => ids.map((x) => PALM_SIGN_TEXT[x][k]).join(' ');

  const verdict: LaymanVerdictBundle = {
    titleHi: 'हस्तरेखा ज्योतिष व्यक्तिगत फलित विश्लेषण',
    titleEn: 'Personalized Hastarekha (Palmistry) Reading',
    subtitleHi: 'जीवन, मस्तिष्क, हृदय, भाग्य रेखा और हथेली के चिह्न',
    subtitleEn: 'Life, head, heart and fate lines with palm marks',
    tone,
    goodPct: avg,
    lifeStoryHi: `${life[0]} ${head[0]} ${PALM_LINE_NOTE[0]}`,
    lifeStoryEn: `${life[1]} ${head[1]} ${PALM_LINE_NOTE[1]}`,
    goodHi: `${heart[0]} ${fate[0]} ${say(auspiciousSigns, 0)}`.trim(),
    goodEn: `${heart[1]} ${fate[1]} ${say(auspiciousSigns, 1)}`.trim(),
    badHi: say(cautionSigns, 0) || 'हाथ की रेखाएँ समय के साथ बदलती हैं, इसलिए किसी एक रेखा से डरें नहीं।',
    badEn: say(cautionSigns, 1) || 'Lines change over time, so do not fear any single one.',
    laymanRemedyHi: 'प्रातः उठकर दोनों हथेलियों का दर्शन करें ("कराग्रे वसते लक्ष्मी...") और नियमित प्राणायाम से जीवन-ऊर्जा सुदृढ़ रखें।',
    laymanRemedyEn: 'Begin mornings with Karagre Vasate Lakshmi gratitude, mindful breathwork, and steady hand-craft/writing discipline.',
    lalKitabAnalysisHi: 'लाल किताब के अनुसार हथेली के पर्वत (बृहस्पति, शनि, सूर्य, बुध, शुक्र) कुंडली के भावों का दर्पण हैं—अच्छे कर्मों से रेखाएँ स्वतः शुभ बनती हैं।',
    lalKitabAnalysisEn: 'Lal Kitab explicitly links palm mounts to Kundali houses—conscious karmic habits literally refine palm lines over time.',
    lalKitabRemedyHi: 'दाहिने हाथ से नियमित शुभ दान (अन्न/जल) करें, नाखून स्वच्छ रखें और चाँदी या ताँबे का सरल छल्ला आवश्यकतानुसार धारण करें।',
    lalKitabRemedyEn: 'Practice small weekly charity with the right hand, keep hands/nails tidy, and honor Jupiter/Saturn mounts with honesty.',
  };

  return {
    summaryHi: `${life[0]} ${head[0]} ${heart[0]} ${fate[0]}`,
    summaryEn: `${life[1]} ${head[1]} ${heart[1]} ${fate[1]}`,
    lines: [
      { labelHi: 'जीवन रेखा', labelEn: 'Life line', readingHi: life[0], readingEn: life[1] },
      { labelHi: 'मस्तिष्क रेखा', labelEn: 'Head line', readingHi: head[0], readingEn: head[1] },
      { labelHi: 'हृदय रेखा', labelEn: 'Heart line', readingHi: heart[0], readingEn: heart[1] },
      { labelHi: 'भाग्य रेखा', labelEn: 'Fate line', readingHi: fate[0], readingEn: fate[1] },
    ],
    scores: [
      { labelHi: 'आयु व जीवन-ऊर्जा', labelEn: 'Vitality & Life', pct: vitality },
      { labelHi: 'बुद्धि व विश्लेषण', labelEn: 'Intellect & Mind', pct: intellect },
      { labelHi: 'हृदय व संबंध', labelEn: 'Heart & Bonds', pct: emotion },
      { labelHi: 'भाग्य व कर्म-रेखा', labelEn: 'Fate & Career', pct: career },
    ],
    verdict,
  };
}

export type ThumbPatternId = 'chakra' | 'shankh' | 'seep' | 'padma' | 'yava' | 'dhwaj';

export interface ThumbPatternMeta {
  id: ThumbPatternId;
  nameHi: string;
  nameEn: string;
  nadiGroupHi: string;
  nadiGroupEn: string;
  essenceHi: string;
  essenceEn: string;
  verdict: LaymanVerdictBundle;
}

export const THUMB_PATTERNS: Record<ThumbPatternId, ThumbPatternMeta> = {
  chakra: {
    id: 'chakra',
    nameHi: 'चक्र चिह्न (Whorl)',
    nameEn: 'Chakra (Whorl Print)',
    nadiGroupHi: 'सूर्य-गुरु नाड़ी वर्ग',
    nadiGroupEn: 'Solar-Jupiterian Nadi Class',
    essenceHi: 'अंगूठे के केंद्र में गोल चक्करदार रेखाएँ—स्वतंत्र नेतृत्व, प्रबल इच्छाशक्ति और मौलिक विचारों का संकेत।',
    essenceEn: 'Concentric circular ridges on the thumb—signals independent leadership, strong resolve, and original thinking.',
    verdict: {
      titleHi: 'अंगूठा शास्त्र · चक्र (Whorl) छाप फलित',
      titleEn: 'Angootha Shastra · Chakra (Whorl) Destiny',
      subtitleHi: 'दक्षिण भारतीय नाड़ी वर्ग: सूर्य-गुरु प्रधान',
      subtitleEn: 'South Indian Nadi Group: Solar-Jupiterian',
      tone: 'good',
      goodPct: 88,
      lifeStoryHi: 'चक्र छाप वाले जातक अपने मार्ग स्वयं गढ़ते हैं। जीवन के आरंभिक वर्षों में संघर्ष के बाद ये प्रशासन, व्यवसाय या विशेषज्ञता में ऊँचा मुकाम पाते हैं।',
      lifeStoryEn: 'Holders of a Chakra whorl carve their own path. After self-built early years, they rise into respected authority, business, or specialist mastery.',
      goodHi: 'प्रबल एकाग्रता, आत्मसम्मान, संपत्ति निर्माण और कठिन लक्ष्यों को पूरा करने की अद्भुत शक्ति।',
      goodEn: 'Deep concentration, wealth-building drive, and fierce follow-through on ambitious goals.',
      badHi: 'अधिक स्वाभिमान के कारण सहायता माँगने में संकोच या अकेले सारा बोझ उठाने की आदत।',
      badEn: 'High pride can make you reluctant to delegate or ask for support when overloaded.',
      laymanRemedyHi: 'टीमवर्क व विनम्रता का अभ्यास करें; वरिष्ठों के अनुभव को सम्मान दें।',
      laymanRemedyEn: 'Delegate calmly and honor experienced counsel to accelerate growth.',
      lalKitabAnalysisHi: 'अंगूठा शुक्र व इच्छाशक्ति का प्रतीक है; चक्र चिह्न पर सूर्य का तेज होने से नेतृत्व चमकता है।',
      lalKitabAnalysisEn: 'Lal Kitab links the thumb to Venus and willpower; a whorl adds Solar radiance and command.',
      lalKitabRemedyHi: 'रविवार को सूर्य को जल दें और दाहिने अंगूठे से चंदन/केसर का तिलक लगाएँ।',
      lalKitabRemedyEn: 'Offer morning water to Sun on Sundays and apply a gentle sandalwood tilak with the thumb.',
    },
  },
  shankh: {
    id: 'shankh',
    nameHi: 'शंख चिह्न (Loop)',
    nameEn: 'Shankh (Loop Print)',
    nadiGroupHi: 'चन्द्र-बुध नाड़ी वर्ग',
    nadiGroupEn: 'Lunar-Mercurian Nadi Class',
    essenceHi: 'लहराती शंखाकार रेखाएँ—लचीलापन, मधुर व्यवहार, विद्या-प्रेम और सामाजिक लोकप्रियता का सूचक।',
    essenceEn: 'Flowing loop ridges—indicates adaptability, diplomacy, scholarship, and wide social warmth.',
    verdict: {
      titleHi: 'अंगूठा शास्त्र · शंख (Loop) छाप फलित',
      titleEn: 'Angootha Shastra · Shankh (Loop) Destiny',
      subtitleHi: 'दक्षिण भारतीय नाड़ी वर्ग: चन्द्र-बुध प्रधान',
      subtitleEn: 'South Indian Nadi Group: Lunar-Mercurian',
      tone: 'good',
      goodPct: 84,
      lifeStoryHi: 'शंख छाप वाले व्यक्ति हर वातावरण में सहजता से ढल जाते हैं। इनकी वाणी, मित्रता और व्यावहारिक समझ इन्हें जीवन में लगातार आगे बढ़ाती है।',
      lifeStoryEn: 'Shankh loop natives adapt effortlessly to changing environments, winning steady advancement through diplomacy, learning, and loyal alliances.',
      goodHi: 'शिक्षा, परामर्श, जनसंपर्क, मीडिया और पारिवारिक सामंजस्य में स्वाभाविक सौभाग्य।',
      goodEn: 'Natural harmony in education, advisory, communication, and happy family life.',
      badHi: 'अधिक संवेदनशीलता या दूसरों को खुश रखने के चक्कर में अपने निर्णय टाल देना।',
      badEn: 'Over-accommodating others can delay personal priorities.',
      laymanRemedyHi: 'सप्ताह में एक बार अपने व्यक्तिगत लक्ष्यों की समीक्षा करें और स्पष्ट प्राथमिकता तय करें।',
      laymanRemedyEn: 'Review personal goals weekly and say no politely to distractions.',
      lalKitabAnalysisHi: 'शंख आकृति चन्द्रमा के शांत जल व बुध की बुद्धि का संगम है—संयम से अखंड लक्ष्मी प्राप्त होती है।',
      lalKitabAnalysisEn: 'Shankh reflects Moon’s grace and Mercury’s tact—steady routines bring smooth prosperity.',
      lalKitabRemedyHi: 'पूजा स्थल पर छोटा शंख या चाँदी की वस्तु रखें और सोमवार को जल/दूध अर्पित करें।',
      lalKitabRemedyEn: 'Keep a small clean conch or silver accent at your altar and offer water on Mondays.',
    },
  },
  seep: {
    id: 'seep',
    nameHi: 'सीप / चाप चिह्न (Arch)',
    nameEn: 'Seep (Arch Print)',
    nadiGroupHi: 'शनि-पृथ्वी नाड़ी वर्ग',
    nadiGroupEn: 'Saturnian-Earth Nadi Class',
    essenceHi: 'धनुषाकार लहरदार रेखाएँ—व्यावहारिकता, ईमानदारी, ठोस कार्यशैली और धीमी पर अडिग उन्नति।',
    essenceEn: 'Layered arch ridges—signifies realism, rock-solid honesty, craftsmanship, and durable progress.',
    verdict: {
      titleHi: 'अंगूठा शास्त्र · सीप / चाप (Arch) छाप फलित',
      titleEn: 'Angootha Shastra · Seep (Arch) Destiny',
      subtitleHi: 'दक्षिण भारतीय नाड़ी वर्ग: शनि-पृथ्वी प्रधान',
      subtitleEn: 'South Indian Nadi Group: Saturnian-Earth',
      tone: 'mixed',
      goodPct: 76,
      lifeStoryHi: 'सीप आकृति वाले जातक कोरे वादों के बजाय ठोस प्रमाण और मेहनत में विश्वास करते हैं। जीवन के मध्य भाग से इन्हें स्थायी संपत्ति और सम्मान मिलता है।',
      lifeStoryEn: 'Arch-print individuals trust tangible work over hype, building unshakeable savings, property, and respect steadily over time.',
      goodHi: 'ईमानदारी, वित्तीय सुरक्षा, तकनीकी कौशल और संकट में शांत रहने की क्षमता।',
      goodEn: 'High trustworthiness, steady finances, technical precision, and calm crisis response.',
      badHi: 'बदलाव के प्रति अधिक सतर्कता या अपनी भावनाएँ खुलकर व्यक्त न कर पाना।',
      badEn: 'Over-caution around new opportunities or keeping emotions tightly guarded.',
      laymanRemedyHi: 'नए अवसरों का छोटे स्तर पर परीक्षण करें और प्रियजनों से खुलकर संवाद रखें।',
      laymanRemedyEn: 'Run low-risk experiments to embrace growth and express warmth openly at home.',
      lalKitabAnalysisHi: 'चाप रेखा शनि की मजबूत नींव बताती है; परिश्रम और सेवा से भाग्य स्थायी होता है।',
      lalKitabAnalysisEn: 'Arch ridges align with Saturn’s firm foundation—service and discipline unlock lasting wealth.',
      lalKitabRemedyHi: 'शनिवार को जरूरतमंद को तिल/अन्न दान करें और घर में लोहे के पुराने जंग लगे सामान न रखें।',
      lalKitabRemedyEn: 'Donate sesame/grains on Saturdays and remove rusted unused iron clutter at home.',
    },
  },
  yava: {
    id: 'yava',
    nameHi: 'यव चिह्न (Barley / Phœnix Eye)',
    nameEn: 'Yava (Barley-Corn Mark)',
    nadiGroupHi: 'लक्ष्मी-बुध नाड़ी वर्ग',
    nadiGroupEn: 'Lakshmi-Mercurian Nadi Class',
    essenceHi: 'अंगूठे के प्रथम व द्वितीय पोर के जोड़ पर जौ के दाने जैसी बंद आकृति—अन्न-धन, तीक्ष्ण अंतर्ज्ञान और समृद्धि का दुर्लभ योग।',
    essenceEn: 'Closed barley-grain eye at the thumb joint—classical mark of prosperity, sharp intuition, and never lacking sustenance.',
    verdict: {
      titleHi: 'अंगूठा शास्त्र · यव (जौ) चिह्न विशेष फलित',
      titleEn: 'Angootha Shastra · Yava (Barley Eye) Reading',
      subtitleHi: 'अत्यंत शुभ सामुद्रिक व नाड़ी चिह्न',
      subtitleEn: 'Highly Auspicious Classical Samudrika & Nadi Sign',
      tone: 'good',
      goodPct: 92,
      lifeStoryHi: 'अंगूठे के जोड़ पर स्पष्ट पूर्ण यव चिह्न अत्यंत शुभ माना जाता है। ऐसे व्यक्ति के जीवन में अन्न, धन, विद्या और सही समय पर सूझबूझ की कमी नहीं रहती।',
      lifeStoryEn: 'A complete closed Yava mark on the thumb joint is celebrated across South & North Indian texts as a sign of lifelong sustenance, keen intuition, and family prosperity.',
      goodHi: 'आकस्मिक आर्थिक सहायता, दूरदर्शिता, सुखी गृहस्थी और आध्यात्मिक संवेदनशीलता।',
      goodEn: 'Strong financial cushion, uncanny intuition, domestic comfort, and spiritual grace.',
      badHi: 'यदि यव चिह्न बीच से खुला या कटा हो, तो आय के साथ अनावश्यक खर्च बढ़ सकता है।',
      badEn: 'If the Yava eye is open/broken at the edges, money comes in well but leaks without budgeting.',
      laymanRemedyHi: 'अन्न का कभी अपमान न करें और नियमित बचत को प्रथम नियम बनाएँ।',
      laymanRemedyEn: 'Never waste food and automate savings each month to seal the prosperity cycle.',
      lalKitabAnalysisHi: 'लाल किताब में अंगूठे का यव शुक्र व गुरु के संयुक्त आशीर्वाद का संकेत है।',
      lalKitabAnalysisEn: 'Lal Kitab connects this mark to combined Venus-Jupiter blessings for family abundance.',
      lalKitabRemedyHi: 'शुक्रवार को कन्याओं या जरूरतमंद परिवार को चावल/खीर भेंट करें।',
      lalKitabRemedyEn: 'Offer rice/sweets to a deserving family on Fridays to honor Lakshmi-Shukra.',
    },
  },
  padma: {
    id: 'padma',
    nameHi: 'पद्म / कमल आकृति (Peacock Eye)',
    nameEn: 'Padma (Lotus / Composite)',
    nadiGroupHi: 'गुरु-शुक्र नाड़ी वर्ग',
    nadiGroupEn: 'Jupiter-Venus Nadi Class',
    essenceHi: 'केंद्र में आंख या कमल-दल जैसी संयुक्त आकृति—कलात्मक प्रतिभा, करुणा, प्रसिद्धि और उच्च नैतिक दृष्टि।',
    essenceEn: 'Lotus-like central pocket—denotes artistic brilliance, refinement, grace, and protective fortune.',
    verdict: {
      titleHi: 'अंगूठा शास्त्र · पद्म (कमल) छाप फलित',
      titleEn: 'Angootha Shastra · Padma (Lotus) Destiny',
      subtitleHi: 'गुरु-शुक्र नाड़ी वर्ग · कला व सौभाग्य योग',
      subtitleEn: 'Jupiter-Venus Class · Grace & Recognition',
      tone: 'good',
      goodPct: 89,
      lifeStoryHi: 'पद्म चिह्न वाले व्यक्ति सौंदर्य, ज्ञान और करुणा के संगम होते हैं। ये जिस क्षेत्र में जाते हैं वहाँ अपनी विशिष्ट छाप और सम्मान छोड़ते हैं।',
      lifeStoryEn: 'Padma-print individuals blend wisdom with aesthetic grace, earning loyal admirers and meaningful recognition in creative, scholarly, or leadership paths.',
      goodHi: 'उच्च मान-सम्मान, आध्यात्मिक रुचि, कलात्मक सफलता और संकट से सहज बचाव।',
      goodEn: 'High esteem, refined creativity, spiritual depth, and timely rescue from troubles.',
      badHi: 'अधिक आदर्शवाद या कठोर प्रतिस्पर्धा वाले माहौल में भावनात्मक थकान।',
      badEn: 'Sensitivity to harsh environments or expecting everyone to match your high ideals.',
      laymanRemedyHi: 'सृजनात्मक साधना व ध्यान को दिनचर्या का अंग बनाएँ और व्यावहारिक सीमाएँ रखें।',
      laymanRemedyEn: 'Protect daily creative/meditative time while keeping realistic boundaries.',
      lalKitabAnalysisHi: 'कमल चिह्न गुरु की सात्विक ऊर्जा व शुक्र के सौंदर्य का संतुलन दिखाता है।',
      lalKitabAnalysisEn: 'The Lotus pattern reflects balanced Jupiter wisdom and Venusian charm.',
      lalKitabRemedyHi: 'गुरुवार को पीले पुष्प अर्पित करें और घर में स्वच्छता व सुगंध बनाए रखें।',
      lalKitabRemedyEn: 'Offer yellow flowers on Thursdays and keep home spaces serene and fragrant.',
    },
  },
  dhwaj: {
    id: 'dhwaj',
    nameHi: 'ध्वज / शूल रेखा (Tented Arch)',
    nameEn: 'Dhwaj (Tented Ridge)',
    nadiGroupHi: 'मंगल-केतु नाड़ी वर्ग',
    nadiGroupEn: 'Mars-Ketu Nadi Class',
    essenceHi: 'ऊपर की ओर उठती तीखी शिखर-रेखा—विजय, शोध, अदम्य उत्साह और आध्यात्मिक उत्थान।',
    essenceEn: 'Upward-peaking ridge spire—signals pioneering spirit, victory in competition, and spiritual ascent.',
    verdict: {
      titleHi: 'अंगूठा शास्त्र · ध्वज (Tented) छाप फलित',
      titleEn: 'Angootha Shastra · Dhwaj (Spire) Destiny',
      subtitleHi: 'मंगल-केतु नाड़ी वर्ग · विजय व पराक्रम',
      subtitleEn: 'Mars-Ketu Class · Courage & Breakthrough',
      tone: 'good',
      goodPct: 83,
      lifeStoryHi: 'ध्वज आकृति वाले जातक तीव्र ऊर्जा, साहस और नए प्रयोग करने की प्रवृत्ति रखते हैं। ये बाधाओं को पार कर अपनी अलग पहचान बनाते हैं।',
      lifeStoryEn: 'Dhwaj-ridge individuals radiate pioneering energy, breaking through obstacles in entrepreneurship, research, or high-intensity vocations.',
      goodHi: 'अदम्य साहस, त्वरित समस्या-समाधान, प्रतियोगिता में विजय और आध्यात्मिक झुकाव।',
      goodEn: 'Fearless initiative, rapid troubleshooting, competitive victory, and strong intuition.',
      badHi: 'अधीरता या ऊर्जा के अधिक वेग से बार-बार दिशा बदलने की प्रवृत्ति।',
      badEn: 'Impatience or switching directions too quickly before reaping full rewards.',
      laymanRemedyHi: 'नियमित व्यायाम व श्वास-साधना करें और हर बड़े लक्ष्य को ९० दिन लगातार निभाएँ।',
      laymanRemedyEn: 'Channel drive through daily exercise and commit to 90-day focus sprints.',
      lalKitabAnalysisHi: 'ध्वज चिह्न केतु की ऊँचाई और मंगल के पराक्रम को जोड़ता है—संयम से अद्वितीय यश मिलता है।',
      lalKitabAnalysisEn: 'Lal Kitab views Dhwaj as Ketu’s banner paired with Mars’s drive—calm focus brings lasting fame.',
      lalKitabRemedyHi: 'मंगलवार को हनुमान जी का स्मरण करें और किसी धार्मिक स्थल पर ध्वजा या दीप अर्पित करें।',
      lalKitabRemedyEn: 'Invoke Lord Hanuman on Tuesdays and light a ghee lamp at a temple or home altar.',
    },
  },
};

export interface SamudrikaSelection {
  foreheadLines: '3-clear' | '1-2-deep' | 'broad-smooth';
  faceShape: 'oval' | 'round' | 'square' | 'long';
  eyes: 'large-bright' | 'deep-calm' | 'almond-sharp';
  nose: 'straight-high' | 'rounded-full' | 'sharp-refined';
  moleLocation: 'forehead-right' | 'eyebrow-center' | 'cheek' | 'palm' | 'chin' | 'none';
}

export function analyzeSamudrikaVidya(sel: SamudrikaSelection): {
  traits: { areaHi: string; areaEn: string; readingHi: string; readingEn: string }[];
  verdict: LaymanVerdictBundle;
} {
  // सामुद्रिकतिलक (दुर्लभराज), शारीराधिकार: ललाट 277-289, मुख 213-216, नेत्र 245-252, नाक 237-242, तिल: दाहिना अंग (भोज) और मशक-तिलक प्रकरण
  const foreheadText = {
    '3-clear': { hi: 'ललाट पर तीन लंबी आड़ी रेखाएँ लंबी उम्र का लक्षण कही गई हैं।', en: 'Three long lines across the forehead are given as a sign of long life.' },
    'broad-smooth': { hi: 'चौड़ा, ऊँचा और चमकदार ललाट ऊँचे पद और गुरु जैसे मान का लक्षण है; बिना रेखा का ललाट जल्दी धन देता है।', en: 'A broad, high, bright forehead marks high position and a teacher’s respect; one without lines brings early wealth.' },
    '1-2-deep': { hi: 'एक या दो रेखाएँ बीच का लक्षण हैं। किताब रेखाओं से उम्र गिनती है; वह गिनती हम जानबूझकर नहीं दिखाते।', en: 'One or two lines are a middling sign. The book counts lifespan from them; we leave that count out on purpose.' },
  }[sel.foreheadLines];

  const faceText = {
    round: { hi: 'गोल, सम और सौम्य मुख सुख और भाग्य का लक्षण है।', en: 'A round, even, gentle face is a sign of comfort and good fortune.' },
    oval: { hi: 'अंडाकार मुख का अलग फल इस ग्रंथ में नहीं मिला। सम और सौम्य मुख को शुभ कहा गया है।', en: 'We found no separate result for an oval face in this text. An even, gentle face is called good.' },
    square: { hi: 'चौकोर मुख को ग्रंथ चतुराई से जोड़ता है और शुभ लक्षणों में नहीं गिनता। चतुराई सीधे काम में लगे तो बात बनती है।', en: 'The text links a square face with cunning and does not count it as a good sign. Put to honest use, that sharpness helps.' },
    long: { hi: 'लंबे मुख को ग्रंथ धन की कमी से जोड़ता है। इसे बचत की याद दिलाने वाली बात मानें।', en: 'The text links a long face with less money. Take it as a reminder to save.' },
  }[sel.faceShape];

  const eyesText = {
    'large-bright': { hi: 'बड़े नेत्र सुख का और बहुत लंबे नेत्र लंबी उम्र का लक्षण हैं।', en: 'Wide eyes are a sign of comfort, and very long eyes of long life.' },
    'deep-calm': { hi: 'शांत, सीधी दृष्टि सरल मन की निशानी है। गहरे नेत्रों का अलग फल इस ग्रंथ में नहीं मिला।', en: 'A calm, straight gaze shows a simple heart. We found no separate result for deep-set eyes in this text.' },
    'almond-sharp': { hi: 'कमल की पंखुड़ी जैसे नेत्र विद्या और स्वाभिमान का लक्षण हैं।', en: 'Eyes like a lotus petal are a sign of learning and self-respect.' },
  }[sel.eyes];

  const noseText = {
    'straight-high': { hi: 'ऊँची नाक सौभाग्य और सीधी नाक सुख का लक्षण है।', en: 'A high nose is a sign of good fortune, and a straight one of comfort.' },
    'rounded-full': { hi: 'भरी हुई नाक सुख और धन का लक्षण है, पर सिरे से बहुत मोटी न हो।', en: 'A full nose is a sign of comfort and wealth, as long as the tip is not too thick.' },
    'sharp-refined': { hi: 'तोते जैसी सुडौल नाक ऊँचे पद का लक्षण कही गई है।', en: 'A shapely nose like a parrot’s is given as a sign of high position.' },
  }[sel.nose];

  const side = {
    hi: 'पुरुष के दाहिने अंग का चिकना तिल शुभ कहा गया है।',
    en: 'A smooth mole on the right side of a man’s body is called good.',
  };
  const moleMap: Record<SamudrikaSelection['moleLocation'], { hi: string; en: string; bonus: number }> = {
    'forehead-right': { hi: `ललाट का सुंदर तिल मान बढ़ाने वाला है। ${side.hi}`, en: `A neat mole on the forehead raises respect. ${side.en}`, bonus: 6 },
    'eyebrow-center': { hi: 'भौंहों के बीच का तिल ऊँचे मान का लक्षण है। यह श्लोक स्त्रियों के प्रकरण में है।', en: 'A mole between the eyebrows is a sign of high standing. The verse is in the chapter on women.', bonus: 7 },
    cheek: { hi: 'बाएँ गाल का लाल तिल अच्छे भोजन और सुख का लक्षण है। यह श्लोक स्त्रियों के प्रकरण में है।', en: 'A reddish mole on the left cheek is a sign of good food and comfort. The verse is in the chapter on women.', bonus: 5 },
    palm: { hi: `हथेली के तिल का अलग श्लोक हमें नहीं मिला। ${side.hi}`, en: `We found no separate verse for a mole on the palm. ${side.en}`, bonus: 3 },
    chin: { hi: `ठोड़ी के तिल का अलग श्लोक हमें नहीं मिला। ${side.hi}`, en: `We found no separate verse for a mole on the chin. ${side.en}`, bonus: 3 },
    none: { hi: 'कोई खास तिल न हो तो इस हिस्से से कुछ नहीं जोड़ा जाता।', en: 'With no notable mole, nothing is added from this part.', bonus: 3 },
  };
  const mole = moleMap[sel.moleLocation];
  const score = Math.min(94, 78 + mole.bonus);

  const verdict: LaymanVerdictBundle = {
    titleHi: 'सामुद्रिक विद्या · मुख, ललाट व अंग-लक्षण फलित',
    titleEn: 'Samudrika Shastra · Face, Forehead & Body Profile',
    subtitleHi: 'प्राचीन भारतीय शरीर-लक्षण शास्त्र पर आधारित समग्र व्यक्तित्व सार',
    subtitleEn: 'Holistic character & destiny portrait from classical Indian physiognomy',
    tone: 'good',
    goodPct: score,
    lifeStoryHi: `सामुद्रिक शास्त्र शरीर की बनावट को मन के संस्कारों का दर्पण मानता है। ${foreheadText.hi} ${faceText.hi} ${mole.hi}`,
    lifeStoryEn: `Samudrika Shastra reads facial and bodily harmony as a mirror of inner samskaras. ${foreheadText.en} ${faceText.en} ${mole.en}`,
    goodHi: `${eyesText.hi} ${noseText.hi}`,
    goodEn: `${eyesText.en} ${noseText.en}`,
    badHi: 'अधिक तनाव, अपर्याप्त नींद या कठोर वाणी से मुख का स्वाभाविक तेज (ओज) कम हो सकता है।',
    badEn: 'Chronic fatigue, harsh speech, or unmanaged stress can dull natural facial radiance (Ojas).',
    laymanRemedyHi: 'प्रातः ठंडे स्वच्छ जल से मुख प्रक्षालन, शांत मुस्कान और मधुर वाणी से सामुद्रिक तेज बढ़ता है।',
    laymanRemedyEn: 'Morning splash of cool water, calm posture, adequate rest, and gentle speech elevate natural Ojas.',
    lalKitabAnalysisHi: 'लाल किताब में ललाट को सूर्य-गुरु और नेत्रों को सूर्य-चन्द्र माना गया है—सत्य व प्रसन्नता से ये भाव प्रबल होते हैं।',
    lalKitabAnalysisEn: 'Lal Kitab maps the forehead to Sun-Jupiter and eyes to Sun-Moon; honesty and cheer strengthen both.',
    lalKitabRemedyHi: 'प्रातः हल्का चंदन/केसर तिलक लगाएँ, सूर्य नमस्कार करें और दर्पण को सदैव स्वच्छ रखें।',
    lalKitabRemedyEn: 'Apply a light sandalwood/saffron tilak, keep home mirrors spotless, and greet morning sunlight.',
  };

  return {
    traits: [
      { areaHi: 'ललाट रेखा (Forehead)', areaEn: 'Forehead Lines', readingHi: foreheadText.hi, readingEn: foreheadText.en },
      { areaHi: 'मुख आकृति (Face)', areaEn: 'Face Contour', readingHi: faceText.hi, readingEn: faceText.en },
      { areaHi: 'नेत्र लक्षण (Eyes)', areaEn: 'Eyes & Gaze', readingHi: eyesText.hi, readingEn: eyesText.en },
      { areaHi: 'नासिका (Nose)', areaEn: 'Nose Structure', readingHi: noseText.hi, readingEn: noseText.en },
      { areaHi: 'तिल विचार (Mole Sign)', areaEn: 'Mole Placement', readingHi: mole.hi, readingEn: mole.en },
    ],
    verdict,
  };
}

/**
 * Classical mappings correlating Natal Kundali (Lagna, Moon, planetary placements)
 * with Palmistry, Thumbprint (Nadi Angootha), and Samudrika Vidya traits.
 */
export function getRecommendedThumbPattern(kundali: KundaliData): ThumbPatternId {
  const lagnaRashi = kundali.lagnaRashiIndex + 1; // 1 to 12
  // Fire signs (Aries 1, Leo 5, Sagittarius 9): Chakra (Whorl - Sun/Guru)
  if (lagnaRashi === 1 || lagnaRashi === 5 || lagnaRashi === 9) {
    return 'chakra';
  }
  // Water signs (Cancer 4, Scorpio 8, Pisces 12): Shankh (Loop - Moon/Mercury)
  if (lagnaRashi === 4 || lagnaRashi === 8 || lagnaRashi === 12) {
    return 'shankh';
  }
  // Earth signs (Taurus 2, Virgo 6, Capricorn 10): Yava (Barley - Lakshmi/Venus/Earth)
  if (lagnaRashi === 2 || lagnaRashi === 6 || lagnaRashi === 10) {
    return 'yava';
  }
  // Air signs (Gemini 3, Libra 7, Aquarius 11): Padma (Lotus / Composite)
  return 'padma';
}

export function getRecommendedPalmSelection(kundali: KundaliData): PalmSelection {
  const jupiter = kundali.planets.find((p) => p.key === 'jupiter');
  const saturn = kundali.planets.find((p) => p.key === 'saturn');
  const mercury = kundali.planets.find((p) => p.key === 'mercury');
  const rahu = kundali.planets.find((p) => p.key === 'rahu');

  // Jupiter in Kendra/Trikona (1, 4, 5, 7, 9, 10) gives strong curved heart line toward Jupiter
  const heartLine: PalmSelection['heartLine'] =
    jupiter && [1, 4, 5, 7, 9, 10].includes(jupiter.house)
      ? 'curved-up'
      : 'straight-deep';

  // Mercury in Kendra/Trikona or strong analytical house gives straight head line, else sloping
  const headLine: PalmSelection['headLine'] =
    mercury && [1, 5, 10].includes(mercury.house) ? 'straight' : 'sloping';

  // Saturn in 1, 9, 10, 11 gives clear rising fate line
  const fateLine: PalmSelection['fateLine'] =
    saturn && [1, 9, 10, 11].includes(saturn.house) ? 'clear-saturn' : 'broken-shift';

  // Rahu in 12, 9 or 7 often gives travel fork at base of life line
  const lifeLine: PalmSelection['lifeLine'] =
    rahu && [9, 12].includes(rahu.house) ? 'forked' : 'deep-long';

  // Auspicious signs based on benefics
  const signs: PalmSelection['signs'] = ['chakra'];
  if (jupiter && [1, 4, 5, 9, 10].includes(jupiter.house)) {
    signs.push('trishul');
  }
  if (kundali.planets.some((p) => p.key === 'venus' && [1, 4, 9, 10].includes(p.house))) {
    signs.push('fish');
  }

  return {
    lifeLine,
    headLine,
    heartLine,
    fateLine,
    signs,
  };
}

const RASHI_LORDS: PlanetKey[] = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'];

/**
 * भाव का मुख्य ग्रह: उसमें बैठा वह ग्रह जो लग्न के अंश के सबसे पास है; भाव खाली हो
 * (या सिर्फ़ स्वामी चाहिए) तो उस राशि का स्वामी।
 */
export function faceRulerFor(kundali: KundaliData, house: number, lordOnly = false): PlanetKey {
  const inside = lordOnly ? [] : kundali.planets.filter((p) => p.house === house);
  if (inside.length) {
    const gap = (p: KundaliPlanetPosition) => Math.abs(p.degreeInRashi - kundali.lagnaDegreeInRashi);
    return [...inside].sort((x, y) => gap(x) - gap(y))[0].key;
  }
  return RASHI_LORDS[(kundali.lagnaRashiIndex + house - 1) % 12];
}

export const FACE_BY_PLANET: Record<PlanetKey, Omit<SamudrikaSelection, 'eyes'>> = {
  sun: { foreheadLines: '3-clear', faceShape: 'oval', nose: 'straight-high', moleLocation: 'forehead-right' },
  jupiter: { foreheadLines: '3-clear', faceShape: 'oval', nose: 'straight-high', moleLocation: 'forehead-right' },
  venus: { foreheadLines: 'broad-smooth', faceShape: 'oval', nose: 'sharp-refined', moleLocation: 'cheek' },
  saturn: { foreheadLines: '1-2-deep', faceShape: 'square', nose: 'straight-high', moleLocation: 'chin' },
  mars: { foreheadLines: '1-2-deep', faceShape: 'square', nose: 'straight-high', moleLocation: 'eyebrow-center' },
  mercury: { foreheadLines: 'broad-smooth', faceShape: 'oval', nose: 'rounded-full', moleLocation: 'palm' },
  moon: { foreheadLines: 'broad-smooth', faceShape: 'round', nose: 'rounded-full', moleLocation: 'palm' },
  rahu: { foreheadLines: '1-2-deep', faceShape: 'long', nose: 'sharp-refined', moleLocation: 'chin' },
  ketu: { foreheadLines: '1-2-deep', faceShape: 'long', nose: 'sharp-refined', moleLocation: 'eyebrow-center' },
};
const EYES_BY_PLANET: Record<PlanetKey, SamudrikaSelection['eyes']> = {
  sun: 'large-bright', jupiter: 'large-bright', venus: 'large-bright', mars: 'large-bright',
  mercury: 'almond-sharp', moon: 'almond-sharp', saturn: 'deep-calm', rahu: 'deep-calm', ketu: 'deep-calm',
};

/** चेहरा पहले भाव के मुख्य ग्रह से, आँखें दूसरे भाव के मुख्य ग्रह से। */
export function getRecommendedSamudrika(kundali: KundaliData): SamudrikaSelection {
  return { ...FACE_BY_PLANET[faceRulerFor(kundali, 1)], eyes: EYES_BY_PLANET[faceRulerFor(kundali, 2)] };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function calculateDetailedNameAnalysis(
  ...args: Parameters<typeof calculateDetailedNameAnalysisCore>
): ReturnType<typeof calculateDetailedNameAnalysisCore> {
  return withPlain(attachNamePlain, calculateDetailedNameAnalysisCore(...args));
}

export function calculateLoShuGrid(
  ...args: Parameters<typeof calculateLoShuGridCore>
): ReturnType<typeof calculateLoShuGridCore> {
  return withPlain(attachLoShuPlain, calculateLoShuGridCore(...args));
}

/** सिंपल मोड का "आज का अंक और रंग": पर्सनल डे अंक (1-9) और उसके रंग (DAY_NUMBER_COLOR) का मिला-जुला नतीजा, एक ही वाक्य में */
type EasyDayPair = readonly [hi: string, en: string];
export const EASY_DAY_NUMBER: Record<number, EasyDayPair> = {
  1: [
    'आज अंक 1 और सुनहरा रंग आपका आत्मविश्वास बढ़ा रहे हैं, इसलिए कुछ सुनहरा पहनकर टलता हुआ काम शुरू करें, बस हर काम अकेले करने की ज़िद न करें।',
    'Number 1 and gold lift your confidence today, so wear a touch of gold and start what you kept putting off; just do not insist on doing it all alone.',
  ],
  2: [
    'आज अंक 2 और सफ़ेद रंग मन को शांत रख रहे हैं, इसलिए कुछ सफ़ेद पहनें और किसी अपने के साथ मिलकर काम करें, बस छोटी बात दिल पर न लें।',
    'Number 2 and white keep your mind calm today, so wear white and work together with someone close; just do not take small things to heart.',
  ],
  3: [
    'आज अंक 3 और पीला रंग आपकी समझ बढ़ा रहे हैं, इसलिए कुछ पीला पहनकर अपनी बात लोगों के सामने रखें, बस एक साथ बहुत सारे काम न पकड़ें।',
    'Number 3 and yellow sharpen your thinking today, so wear yellow and share your ideas; just do not take on too much at once.',
  ],
  4: [
    'आज अंक 4 और नीला रंग टिककर मेहनत करने की ताकत दे रहे हैं, इसलिए कुछ नीला पहनकर कागज़ और हिसाब-किताब ठीक करें, बस जल्दी नतीजे की उम्मीद न करें।',
    'Number 4 and blue give you staying power today, so wear blue and set your papers and accounts right; just do not expect quick results.',
  ],
  5: [
    'आज अंक 5 और हरा रंग ताज़गी और बदलाव ला रहे हैं, इसलिए कुछ हरा पहनकर नए लोगों से मिलें और रुके फ़ोन-मैसेज निपटाएँ, बस बिना सोचे हाँ न कहें।',
    'Number 5 and green bring freshness and change today, so wear green, meet new people and clear pending calls; just do not say yes without thinking.',
  ],
  6: [
    'आज अंक 6 और गुलाबी रंग घर में प्यार बढ़ा रहे हैं, इसलिए कुछ गुलाबी पहनें और घर का रुका काम पूरा करें, बस दूसरों की चिंता में खुद को न भूलें।',
    'Number 6 and pink add warmth at home today, so wear pink and finish a pending task at home; just do not forget yourself while caring for others.',
  ],
  7: [
    'आज अंक 7 और हल्का पीला रंग मन को गहराई दे रहे हैं, इसलिए हल्के पीले कपड़े पहनकर थोड़ा समय शांति से सोचने में बिताएँ, बस शक में बात न बिगाड़ें।',
    'Number 7 and pale yellow deepen your thoughts today, so wear pale yellow and spend some quiet time thinking; just do not spoil things out of doubt.',
  ],
  8: [
    'आज अंक 8 और गहरा नीला रंग धैर्य दे रहे हैं, इसलिए कुछ गहरा नीला पहनकर पैसे और ज़रूरी हिसाब के काम निपटाएँ, बस दिखावे में खर्च न करें।',
    'Number 8 and deep blue give you patience today, so wear deep blue and settle money matters; just do not spend to impress.',
  ],
  9: [
    'आज अंक 9 और लाल रंग आपकी हिम्मत बढ़ा रहे हैं, इसलिए कुछ लाल पहनकर अधूरा काम पूरा करें और किसी की मदद करें, बस जोश को गुस्सा न बनने दें।',
    'Number 9 and red build your courage today, so wear red, finish pending work and help someone; just do not let energy turn to anger.',
  ],
};

/** आज के अंक का रंग: अंक के ग्रह का मुख्य रंग (ANK_PLANET_TABLE के शुभ रंगों में से); ink = उस पर साफ़ दिखने वाला अक्षर */
export const DAY_NUMBER_COLOR: Record<number, { name: EasyDayPair; hex: string; ink: string }> = {
  1: { name: ['सुनहरा', 'Gold'], hex: '#E9A820', ink: '#2A1A00' },
  2: { name: ['सफ़ेद', 'White'], hex: '#FFFFFF', ink: '#1A1423' },
  3: { name: ['पीला', 'Yellow'], hex: '#FFD93B', ink: '#2A1F00' },
  4: { name: ['नीला', 'Blue'], hex: '#1D5FD1', ink: '#FFFFFF' },
  5: { name: ['हरा', 'Green'], hex: '#15803D', ink: '#FFFFFF' },
  6: { name: ['गुलाबी', 'Pink'], hex: '#F9A8D4', ink: '#3B0A24' },
  7: { name: ['हल्का पीला', 'Pale yellow'], hex: '#FFF3B0', ink: '#2A1F00' },
  8: { name: ['गहरा नीला', 'Deep blue'], hex: '#1E2A5E', ink: '#FFFFFF' },
  9: { name: ['लाल', 'Red'], hex: '#C81E1E', ink: '#FFFFFF' },
};

export function calculatePersonalCycle(
  ...args: Parameters<typeof calculatePersonalCycleCore>
): ReturnType<typeof calculatePersonalCycleCore> {
  return withPlain(attachCyclePlain, calculatePersonalCycleCore(...args));
}

export function checkVibrationCompatibility(
  ...args: Parameters<typeof checkVibrationCompatibilityCore>
): ReturnType<typeof checkVibrationCompatibilityCore> {
  return withPlain(attachVibrationPlain, checkVibrationCompatibilityCore(...args));
}

export function buildNandiNadiReport(
  ...args: Parameters<typeof buildNandiNadiReportCore>
): ReturnType<typeof buildNandiNadiReportCore> {
  return withPlain(attachNadiPlain, buildNandiNadiReportCore(...args));
}

/** आज की तारीख के सारे अंकों का जोड़, 1 से 9 तक (सबके लिए एक) */
export function dateNumber(d: Date): number {
  const sum = `${d.getDate()}${d.getMonth() + 1}${d.getFullYear()}`.split('').reduce((a, c) => a + Number(c), 0);
  return reduceToSingleDigit(sum);
}

/**
 * "आज का अंक और रंग" पूरी ऐप में यहीं से: जन्म तारीख हो तो उस व्यक्ति का, न हो तो आज की तारीख का।
 */
export function dayNumberAndColor(birthDateStr: string | null | undefined, today: Date) {
  const personal = Boolean(birthDateStr && /^(19|20)\d{2}-\d{2}-\d{2}$/.test(birthDateStr));
  const num = personal ? calculatePersonalCycleCore(birthDateStr!, today).personalDay : dateNumber(today);
  return { number: num, personal, color: DAY_NUMBER_COLOR[num], meaning: EASY_DAY_NUMBER[num] };
}
