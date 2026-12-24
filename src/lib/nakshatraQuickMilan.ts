import { attachQuickMilanPlain, type PlainReading, withPlain } from './plainReading';
import { AshtakootaItem, KootaStatus, MilanVerdictLevel } from './ashtakootaMilan';

export type PadaNumber = 1 | 2 | 3 | 4;

export type RajjuGroup = 'pada' | 'kati' | 'nabhi' | 'kantha' | 'shiro';
export type RajjuPhase = 'aroha' | 'avaroha' | 'shiro';

export interface NakshatraCatalogEntry {
  index: number; // 0..26
  nameHi: string;
  nameEn: string;
  lordHi: string;
  lordEn: string;
  deityHi: string;
  deityEn: string;
  syllablesHi: [string, string, string, string];
  syllablesEn: [string, string, string, string];
  yoniIdx: number;
  ganaIdx: number;
  nadiIdx: number;
  rajjuGroup: RajjuGroup;
  rajjuPhase: RajjuPhase;
}

export const RASHI_LIST: { nameHi: string; nameEn: string }[] = [
  { nameHi: 'मेष', nameEn: 'Aries (Mesha)' },
  { nameHi: 'वृषभ', nameEn: 'Taurus (Vrishabha)' },
  { nameHi: 'मिथुन', nameEn: 'Gemini (Mithuna)' },
  { nameHi: 'कर्क', nameEn: 'Cancer (Karka)' },
  { nameHi: 'सिंह', nameEn: 'Leo (Simha)' },
  { nameHi: 'कन्या', nameEn: 'Virgo (Kanya)' },
  { nameHi: 'तुला', nameEn: 'Libra (Tula)' },
  { nameHi: 'वृश्चिक', nameEn: 'Scorpio (Vrishchika)' },
  { nameHi: 'धनु', nameEn: 'Sagittarius (Dhanu)' },
  { nameHi: 'मकर', nameEn: 'Capricorn (Makara)' },
  { nameHi: 'कुम्भ', nameEn: 'Aquarius (Kumbha)' },
  { nameHi: 'मीन', nameEn: 'Pisces (Meena)' },
];

const VARNA_BY_RASHI: { nameHi: string; nameEn: string; rank: number }[] = [
  { nameHi: 'क्षत्रिय', nameEn: 'Kshatriya', rank: 3 },
  { nameHi: 'वैश्य', nameEn: 'Vaishya', rank: 2 },
  { nameHi: 'शूद्र', nameEn: 'Shudra', rank: 1 },
  { nameHi: 'ब्राह्मण', nameEn: 'Brahmin', rank: 4 },
  { nameHi: 'क्षत्रिय', nameEn: 'Kshatriya', rank: 3 },
  { nameHi: 'वैश्य', nameEn: 'Vaishya', rank: 2 },
  { nameHi: 'शूद्र', nameEn: 'Shudra', rank: 1 },
  { nameHi: 'ब्राह्मण', nameEn: 'Brahmin', rank: 4 },
  { nameHi: 'क्षत्रिय', nameEn: 'Kshatriya', rank: 3 },
  { nameHi: 'वैश्य', nameEn: 'Vaishya', rank: 2 },
  { nameHi: 'शूद्र', nameEn: 'Shudra', rank: 1 },
  { nameHi: 'ब्राह्मण', nameEn: 'Brahmin', rank: 4 },
];

const VASHYA_NAMES: { hi: string; en: string }[] = [
  { hi: 'चतुष्पद', en: 'Chatushpada (Quadruped)' },
  { hi: 'मानव', en: 'Manava (Human)' },
  { hi: 'जलचर', en: 'Jalachara (Aquatic)' },
  { hi: 'वनचर', en: 'Vanachara (Wild)' },
  { hi: 'कीट', en: 'Keeta (Insect)' },
];

const VASHYA_MATRIX: number[][] = [
  [2.0, 1.0, 1.0, 0.5, 1.0],
  [1.0, 2.0, 0.5, 0.0, 1.0],
  [1.0, 0.5, 2.0, 1.0, 1.0],
  [0.5, 0.0, 1.0, 2.0, 0.0],
  [1.0, 1.0, 1.0, 0.0, 2.0],
];

const TARA_NAMES: { hi: string; en: string }[] = [
  { hi: 'जन्म', en: 'Janma' },
  { hi: 'संपत्', en: 'Sampat' },
  { hi: 'विपत्', en: 'Vipat' },
  { hi: 'क्षेम', en: 'Kshema' },
  { hi: 'प्रत्यरि', en: 'Pratyari' },
  { hi: 'साधक', en: 'Sadhaka' },
  { hi: 'नैधन', en: 'Naidhana' },
  { hi: 'मित्र', en: 'Mitra' },
  { hi: 'परम मित्र', en: 'Parama Mitra' },
];

const AUSPICIOUS_TARA_NUMS = new Set([1, 2, 4, 6, 8, 9]);

const YONI_LIST: { hi: string; en: string }[] = [
  { hi: 'अश्व', en: 'Horse (Ashwa)' },
  { hi: 'गज', en: 'Elephant (Gaja)' },
  { hi: 'मेष', en: 'Sheep (Mesha)' },
  { hi: 'सर्प', en: 'Serpent (Sarpa)' },
  { hi: 'श्वान', en: 'Dog (Shwana)' },
  { hi: 'मार्जार', en: 'Cat (Marjara)' },
  { hi: 'मूषक', en: 'Rat (Mushaka)' },
  { hi: 'गौ', en: 'Cow (Gau)' },
  { hi: 'महिष', en: 'Buffalo (Mahisha)' },
  { hi: 'व्याघ्र', en: 'Tiger (Vyaghra)' },
  { hi: 'मृग', en: 'Deer (Mriga)' },
  { hi: 'वानर', en: 'Monkey (Vanara)' },
  { hi: 'नकुल', en: 'Mongoose (Nakula)' },
  { hi: 'सिंह', en: 'Lion (Simha)' },
];

const YONI_MATRIX: number[][] = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
];

const RASHI_TO_LORD_IDX: number[] = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4];

const LORD_NAMES: { hi: string; en: string }[] = [
  { hi: 'सूर्य', en: 'Sun (Surya)' },
  { hi: 'चन्द्र', en: 'Moon (Chandra)' },
  { hi: 'मंगल', en: 'Mars (Mangala)' },
  { hi: 'बुध', en: 'Mercury (Budha)' },
  { hi: 'बृहस्पति', en: 'Jupiter (Guru)' },
  { hi: 'शुक्र', en: 'Venus (Shukra)' },
  { hi: 'शनि', en: 'Saturn (Shani)' },
];

type RelType = 'F' | 'N' | 'E';

const PLANET_REL: RelType[][] = [
  ['F', 'F', 'F', 'N', 'F', 'E', 'E'],
  ['F', 'F', 'N', 'F', 'N', 'N', 'N'],
  ['F', 'F', 'F', 'E', 'F', 'N', 'N'],
  ['F', 'E', 'N', 'F', 'N', 'F', 'N'],
  ['F', 'F', 'F', 'E', 'F', 'E', 'N'],
  ['E', 'E', 'N', 'F', 'N', 'F', 'F'],
  ['E', 'E', 'E', 'F', 'N', 'F', 'F'],
];

const GANA_NAMES: { hi: string; en: string }[] = [
  { hi: 'देव', en: 'Deva (Divine)' },
  { hi: 'मनुष्य', en: 'Manushya (Human)' },
  { hi: 'राक्षस', en: 'Rakshasa (Fierce)' },
];

const GANA_MATRIX: number[][] = [
  [6, 6, 1],
  [5, 6, 0],
  [0, 0, 6],
];

const NADI_NAMES: { hi: string; en: string }[] = [
  { hi: 'आदि (वात)', en: 'Adi (Vata)' },
  { hi: 'मध्य (पित्त)', en: 'Madhya (Pitta)' },
  { hi: 'अंत्य (कफ)', en: 'Antya (Kapha)' },
];

const RAJJU_LABELS: Record<
  RajjuGroup,
  { hi: string; en: string; bodyPartHi: string; bodyPartEn: string }
> = {
  pada: { hi: 'पाद रज्जु', en: 'Pada Rajju', bodyPartHi: 'चरण (यात्रा व अस्थिरता)', bodyPartEn: 'Feet (wandering / restlessness)' },
  kati: { hi: 'कटि रज्जु', en: 'Kati Rajju', bodyPartHi: 'कमर (आर्थिक स्थिरता)', bodyPartEn: 'Waist (material stability)' },
  nabhi: { hi: 'नाभि रज्जु', en: 'Nabhi Rajju', bodyPartHi: 'नाभि (संतान व परिवार)', bodyPartEn: 'Navel (progeny & lineage)' },
  kantha: { hi: 'कंठ रज्जु', en: 'Kantha Rajju', bodyPartHi: 'कंठ (पत्नी व संवाद सौहार्द)', bodyPartEn: 'Neck (spousal wellbeing)' },
  shiro: { hi: 'शिरो रज्जु', en: 'Shiro Rajju', bodyPartHi: 'शीर्ष (पति व दीर्घायु)', bodyPartEn: 'Head (longevity & harmony)' },
};

// Classical 27 Nakshatras complete catalog
export const NAKSHATRA_CATALOG: NakshatraCatalogEntry[] = [
  { index: 0, nameHi: 'अश्विनी', nameEn: 'Ashwini', lordHi: 'केतु', lordEn: 'Ketu', deityHi: 'अश्विनी कुमार', deityEn: 'Ashwini Kumaras', syllablesHi: ['चू', 'चे', 'चो', 'ला'], syllablesEn: ['Chu', 'Che', 'Cho', 'La'], yoniIdx: 0, ganaIdx: 0, nadiIdx: 0, rajjuGroup: 'pada', rajjuPhase: 'aroha' },
  { index: 1, nameHi: 'भरणी', nameEn: 'Bharani', lordHi: 'शुक्र', lordEn: 'Venus', deityHi: 'यम', deityEn: 'Yama', syllablesHi: ['ली', 'लू', 'ले', 'लो'], syllablesEn: ['Li', 'Lu', 'Le', 'Lo'], yoniIdx: 1, ganaIdx: 1, nadiIdx: 1, rajjuGroup: 'kati', rajjuPhase: 'aroha' },
  { index: 2, nameHi: 'कृत्तिका', nameEn: 'Krittika', lordHi: 'सूर्य', lordEn: 'Sun', deityHi: 'अग्नि', deityEn: 'Agni', syllablesHi: ['अ', 'ई', 'उ', 'ए'], syllablesEn: ['A', 'Ee', 'U', 'E'], yoniIdx: 2, ganaIdx: 2, nadiIdx: 2, rajjuGroup: 'nabhi', rajjuPhase: 'aroha' },
  { index: 3, nameHi: 'रोहिणी', nameEn: 'Rohini', lordHi: 'चन्द्र', lordEn: 'Moon', deityHi: 'ब्रह्मा', deityEn: 'Brahma', syllablesHi: ['ओ', 'वा', 'वी', 'वू'], syllablesEn: ['O', 'Va', 'Vi', 'Vu'], yoniIdx: 3, ganaIdx: 1, nadiIdx: 2, rajjuGroup: 'kantha', rajjuPhase: 'aroha' },
  { index: 4, nameHi: 'मृगशिरा', nameEn: 'Mrigashira', lordHi: 'मंगल', lordEn: 'Mars', deityHi: 'सोम', deityEn: 'Soma', syllablesHi: ['वे', 'वो', 'का', 'की'], syllablesEn: ['Ve', 'Vo', 'Ka', 'Ki'], yoniIdx: 3, ganaIdx: 0, nadiIdx: 1, rajjuGroup: 'shiro', rajjuPhase: 'shiro' },
  { index: 5, nameHi: 'आर्द्रा', nameEn: 'Ardra', lordHi: 'राहु', lordEn: 'Rahu', deityHi: 'रुद्र', deityEn: 'Rudra', syllablesHi: ['कू', 'घ', 'ङ', 'छ'], syllablesEn: ['Ku', 'Gha', 'Ng', 'Chha'], yoniIdx: 4, ganaIdx: 1, nadiIdx: 0, rajjuGroup: 'kantha', rajjuPhase: 'avaroha' },
  { index: 6, nameHi: 'पुनर्वसु', nameEn: 'Punarvasu', lordHi: 'बृहस्पति', lordEn: 'Jupiter', deityHi: 'अदिति', deityEn: 'Aditi', syllablesHi: ['के', 'को', 'हा', 'ही'], syllablesEn: ['Ke', 'Ko', 'Ha', 'Hi'], yoniIdx: 5, ganaIdx: 0, nadiIdx: 0, rajjuGroup: 'nabhi', rajjuPhase: 'avaroha' },
  { index: 7, nameHi: 'पुष्य', nameEn: 'Pushya', lordHi: 'शनि', lordEn: 'Saturn', deityHi: 'बृहस्पति', deityEn: 'Brihaspati', syllablesHi: ['हू', 'हे', 'हो', 'डा'], syllablesEn: ['Hu', 'He', 'Ho', 'Da'], yoniIdx: 2, ganaIdx: 0, nadiIdx: 1, rajjuGroup: 'kati', rajjuPhase: 'avaroha' },
  { index: 8, nameHi: 'आश्लेषा', nameEn: 'Ashlesha', lordHi: 'बुध', lordEn: 'Mercury', deityHi: 'सर्प', deityEn: 'Nagas', syllablesHi: ['डी', 'डू', 'डे', 'डो'], syllablesEn: ['Di', 'Du', 'De', 'Do'], yoniIdx: 5, ganaIdx: 2, nadiIdx: 2, rajjuGroup: 'pada', rajjuPhase: 'avaroha' },
  { index: 9, nameHi: 'मघा', nameEn: 'Magha', lordHi: 'केतु', lordEn: 'Ketu', deityHi: 'पितर', deityEn: 'Pitris', syllablesHi: ['मा', 'मी', 'मू', 'मे'], syllablesEn: ['Ma', 'Mi', 'Mu', 'Me'], yoniIdx: 6, ganaIdx: 2, nadiIdx: 2, rajjuGroup: 'pada', rajjuPhase: 'aroha' },
  { index: 10, nameHi: 'पूर्वा फाल्गुनी', nameEn: 'Purva Phalguni', lordHi: 'शुक्र', lordEn: 'Venus', deityHi: 'भग', deityEn: 'Bhaga', syllablesHi: ['मो', 'टा', 'टी', 'टू'], syllablesEn: ['Mo', 'Ta', 'Ti', 'Tu'], yoniIdx: 6, ganaIdx: 1, nadiIdx: 1, rajjuGroup: 'kati', rajjuPhase: 'aroha' },
  { index: 11, nameHi: 'उत्तरा फाल्गुनी', nameEn: 'Uttara Phalguni', lordHi: 'सूर्य', lordEn: 'Sun', deityHi: 'अर्यमा', deityEn: 'Aryaman', syllablesHi: ['टे', 'टो', 'पा', 'पी'], syllablesEn: ['Te', 'To', 'Pa', 'Pi'], yoniIdx: 7, ganaIdx: 1, nadiIdx: 0, rajjuGroup: 'nabhi', rajjuPhase: 'aroha' },
  { index: 12, nameHi: 'हस्त', nameEn: 'Hasta', lordHi: 'चन्द्र', lordEn: 'Moon', deityHi: 'सविता', deityEn: 'Savitr', syllablesHi: ['पू', 'ष', 'ण', 'ठ'], syllablesEn: ['Pu', 'Sha', 'Na', 'Tha'], yoniIdx: 8, ganaIdx: 0, nadiIdx: 0, rajjuGroup: 'kantha', rajjuPhase: 'aroha' },
  { index: 13, nameHi: 'चित्रा', nameEn: 'Chitra', lordHi: 'मंगल', lordEn: 'Mars', deityHi: 'त्वष्टा', deityEn: 'Tvashtar', syllablesHi: ['पे', 'पो', 'रा', 'री'], syllablesEn: ['Pe', 'Po', 'Ra', 'Ri'], yoniIdx: 9, ganaIdx: 2, nadiIdx: 1, rajjuGroup: 'shiro', rajjuPhase: 'shiro' },
  { index: 14, nameHi: 'स्वाति', nameEn: 'Swati', lordHi: 'राहु', lordEn: 'Rahu', deityHi: 'वायु', deityEn: 'Vayu', syllablesHi: ['रू', 'रे', 'रो', 'ता'], syllablesEn: ['Ru', 'Re', 'Ro', 'Ta'], yoniIdx: 8, ganaIdx: 0, nadiIdx: 2, rajjuGroup: 'kantha', rajjuPhase: 'avaroha' },
  { index: 15, nameHi: 'विशाखा', nameEn: 'Vishakha', lordHi: 'बृहस्पति', lordEn: 'Jupiter', deityHi: 'इन्द्राग्नि', deityEn: 'Indra-Agni', syllablesHi: ['ती', 'तू', 'ते', 'तो'], syllablesEn: ['Ti', 'Tu', 'Te', 'To'], yoniIdx: 9, ganaIdx: 2, nadiIdx: 2, rajjuGroup: 'nabhi', rajjuPhase: 'avaroha' },
  { index: 16, nameHi: 'अनुराधा', nameEn: 'Anuradha', lordHi: 'शनि', lordEn: 'Saturn', deityHi: 'मित्र', deityEn: 'Mitra', syllablesHi: ['ना', 'नी', 'नू', 'ने'], syllablesEn: ['Na', 'Ni', 'Nu', 'Ne'], yoniIdx: 10, ganaIdx: 0, nadiIdx: 1, rajjuGroup: 'kati', rajjuPhase: 'avaroha' },
  { index: 17, nameHi: 'ज्येष्ठा', nameEn: 'Jyeshtha', lordHi: 'बुध', lordEn: 'Mercury', deityHi: 'इन्द्र', deityEn: 'Indra', syllablesHi: ['नो', 'या', 'यी', 'यू'], syllablesEn: ['No', 'Ya', 'Yi', 'Yu'], yoniIdx: 10, ganaIdx: 2, nadiIdx: 0, rajjuGroup: 'pada', rajjuPhase: 'avaroha' },
  { index: 18, nameHi: 'मूल', nameEn: 'Mula', lordHi: 'केतु', lordEn: 'Ketu', deityHi: 'निरृति', deityEn: 'Nirriti', syllablesHi: ['ये', 'यो', 'भा', 'भी'], syllablesEn: ['Ye', 'Yo', 'Bha', 'Bhi'], yoniIdx: 4, ganaIdx: 2, nadiIdx: 0, rajjuGroup: 'pada', rajjuPhase: 'aroha' },
  { index: 19, nameHi: 'पूर्वाषाढ़ा', nameEn: 'Purva Ashadha', lordHi: 'शुक्र', lordEn: 'Venus', deityHi: 'आपः', deityEn: 'Apas', syllablesHi: ['भू', 'धा', 'फा', 'ढा'], syllablesEn: ['Bhu', 'Dha', 'Pha', 'Dha'], yoniIdx: 11, ganaIdx: 1, nadiIdx: 1, rajjuGroup: 'kati', rajjuPhase: 'aroha' },
  { index: 20, nameHi: 'उत्तराषाढ़ा', nameEn: 'Uttara Ashadha', lordHi: 'सूर्य', lordEn: 'Sun', deityHi: 'विश्वेदेवा', deityEn: 'Vishvedevas', syllablesHi: ['भे', 'भो', 'जा', 'जी'], syllablesEn: ['Bhe', 'Bho', 'Ja', 'Ji'], yoniIdx: 12, ganaIdx: 1, nadiIdx: 2, rajjuGroup: 'nabhi', rajjuPhase: 'aroha' },
  { index: 21, nameHi: 'श्रवण', nameEn: 'Shravana', lordHi: 'चन्द्र', lordEn: 'Moon', deityHi: 'विष्णु', deityEn: 'Vishnu', syllablesHi: ['खी', 'खू', 'खे', 'खो'], syllablesEn: ['Ju', 'Je', 'Jo', 'Gha'], yoniIdx: 11, ganaIdx: 0, nadiIdx: 2, rajjuGroup: 'kantha', rajjuPhase: 'aroha' },
  { index: 22, nameHi: 'धनिष्ठा', nameEn: 'Dhanishta', lordHi: 'मंगल', lordEn: 'Mars', deityHi: 'वसु', deityEn: 'Vasus', syllablesHi: ['गा', 'गी', 'गू', 'गे'], syllablesEn: ['Ga', 'Gi', 'Gu', 'Ge'], yoniIdx: 13, ganaIdx: 2, nadiIdx: 1, rajjuGroup: 'shiro', rajjuPhase: 'shiro' },
  { index: 23, nameHi: 'शतभिषा', nameEn: 'Shatabhisha', lordHi: 'राहु', lordEn: 'Rahu', deityHi: 'वरुण', deityEn: 'Varuna', syllablesHi: ['गो', 'सा', 'सी', 'सू'], syllablesEn: ['Go', 'Sa', 'Si', 'Su'], yoniIdx: 0, ganaIdx: 2, nadiIdx: 0, rajjuGroup: 'kantha', rajjuPhase: 'avaroha' },
  { index: 24, nameHi: 'पूर्व भाद्रपद', nameEn: 'Purva Bhadrapada', lordHi: 'बृहस्पति', lordEn: 'Jupiter', deityHi: 'अज एकपाद', deityEn: 'Aja Ekapada', syllablesHi: ['से', 'सो', 'दा', 'दी'], syllablesEn: ['Se', 'So', 'Da', 'Di'], yoniIdx: 13, ganaIdx: 1, nadiIdx: 0, rajjuGroup: 'nabhi', rajjuPhase: 'avaroha' },
  { index: 25, nameHi: 'उत्तर भाद्रपद', nameEn: 'Uttara Bhadrapada', lordHi: 'शनि', lordEn: 'Saturn', deityHi: 'अहिर्बुध्न्य', deityEn: 'Ahir Budhnya', syllablesHi: ['दू', 'थ', 'झ', 'ञ'], syllablesEn: ['Du', 'Tha', 'Jha', 'Na'], yoniIdx: 7, ganaIdx: 1, nadiIdx: 1, rajjuGroup: 'kati', rajjuPhase: 'avaroha' },
  { index: 26, nameHi: 'रेवती', nameEn: 'Revati', lordHi: 'बुध', lordEn: 'Mercury', deityHi: 'पूषा', deityEn: 'Pushan', syllablesHi: ['दे', 'दो', 'चा', 'ची'], syllablesEn: ['De', 'Do', 'Cha', 'Chi'], yoniIdx: 1, ganaIdx: 0, nadiIdx: 2, rajjuGroup: 'pada', rajjuPhase: 'avaroha' },
];

// Classical Nakshatra Vedha obstruction pairs (symmetric)
const VEDHA_PAIRS: [number, number][] = [
  [0, 17], // Ashwini - Jyeshtha
  [1, 16], // Bharani - Anuradha
  [2, 15], // Krittika - Vishakha
  [3, 14], // Rohini - Swati
  [5, 21], // Ardra - Shravana
  [6, 20], // Punarvasu - Uttara Ashadha
  [7, 19], // Pushya - Purva Ashadha
  [8, 18], // Ashlesha - Mula
  [9, 26], // Magha - Revati
  [10, 25], // Purva Phalguni - Uttara Bhadrapada
  [11, 24], // Uttara Phalguni - Purva Bhadrapada
  [12, 23], // Hasta - Shatabhisha
  [4, 22], // Mrigashira - Dhanishta
  [4, 13], // Mrigashira - Chitra
  [13, 22], // Chitra - Dhanishta
];

const MAHENDRA_COUNTS = new Set([4, 7, 10, 13, 16, 19, 22, 25]);

function hasVedha(nak1: number, nak2: number): boolean {
  if (nak1 === nak2) return false;
  return VEDHA_PAIRS.some(
    ([a, b]) => (a === nak1 && b === nak2) || (a === nak2 && b === nak1)
  );
}

function getVashyaIndex(rashiIndex: number, degreeInRashi: number): number {
  switch (rashiIndex) {
    case 0:
    case 1:
      return 0;
    case 2:
    case 5:
    case 6:
    case 10:
      return 1;
    case 3:
    case 11:
      return 2;
    case 4:
      return 3;
    case 7:
      return 4;
    case 8:
      return degreeInRashi < 15 ? 1 : 0;
    case 9:
      return degreeInRashi < 15 ? 0 : 2;
    default:
      return 1;
  }
}

function computeGrahaMaitri(lordA: number, lordB: number): {
  score: number;
  relLabelHi: string;
  relLabelEn: string;
} {
  if (lordA === lordB) {
    return {
      score: 5,
      relLabelHi: 'समान राशि स्वामी (अति मित्रता)',
      relLabelEn: 'Same Rashi Lord (Deep Affinity)',
    };
  }
  const rAB = PLANET_REL[lordA][lordB];
  const rBA = PLANET_REL[lordB][lordA];
  if (rAB === 'F' && rBA === 'F') {
    return { score: 5, relLabelHi: 'परस्पर मित्र ग्रह', relLabelEn: 'Mutual Friends' };
  }
  if ((rAB === 'F' && rBA === 'N') || (rAB === 'N' && rBA === 'F')) {
    return { score: 4, relLabelHi: 'मित्र एवं सम संबंध', relLabelEn: 'Friend & Neutral' };
  }
  if (rAB === 'N' && rBA === 'N') {
    return { score: 3, relLabelHi: 'परस्पर सम भाव', relLabelEn: 'Mutual Neutral' };
  }
  if ((rAB === 'F' && rBA === 'E') || (rAB === 'E' && rBA === 'F')) {
    return { score: 1, relLabelHi: 'एकतरफा मित्रता व विरोध', relLabelEn: 'One-Sided Enmity' };
  }
  if ((rAB === 'N' && rBA === 'E') || (rAB === 'E' && rBA === 'N')) {
    return { score: 0.5, relLabelHi: 'सम एवं शत्रु संबंध', relLabelEn: 'Neutral & Enemy' };
  }
  return { score: 0, relLabelHi: 'परस्पर शत्रु ग्रह', relLabelEn: 'Mutual Enemies' };
}

export interface DerivedMoonSignature {
  nakshatraIndex: number;
  pada: PadaNumber;
  nakshatraNameHi: string;
  nakshatraNameEn: string;
  nakshatraLordHi: string;
  nakshatraLordEn: string;
  syllableHi: string;
  syllableEn: string;
  rashiIndex: number;
  rashiNameHi: string;
  rashiNameEn: string;
  degreeInRashi: number;
  lordIdx: number;
  rashiLordHi: string;
  rashiLordEn: string;
  varnaRank: number;
  varnaHi: string;
  varnaEn: string;
  vashyaIdx: number;
  vashyaHi: string;
  vashyaEn: string;
  yoniIdx: number;
  yoniHi: string;
  yoniEn: string;
  ganaIdx: number;
  ganaHi: string;
  ganaEn: string;
  nadiIdx: number;
  nadiHi: string;
  nadiEn: string;
  rajjuGroup: RajjuGroup;
  rajjuPhase: RajjuPhase;
  rajjuLabelHi: string;
  rajjuLabelEn: string;
}

export function deriveMoonSignatureFromNakshatraPada(
  nakshatraIndex: number,
  pada: PadaNumber,
  exactDegreeInRashi?: number
): DerivedMoonSignature {
  const safeNak = ((Math.floor(nakshatraIndex) % 27) + 27) % 27;
  const safePada = (Math.min(4, Math.max(1, Math.floor(pada))) as PadaNumber);
  const entry = NAKSHATRA_CATALOG[safeNak];

  // Exact 108-pada sidereal zodiac mapping (9 padas = 1 Rashi of 30°)
  const globalPada = safeNak * 4 + (safePada - 1);
  const rashiIndex = Math.floor(globalPada / 9);
  const padaInRashi = globalPada % 9;
  const degreeInRashi = exactDegreeInRashi ?? (padaInRashi + 0.5) * (30 / 9);

  const rashi = RASHI_LIST[rashiIndex];
  const varna = VARNA_BY_RASHI[rashiIndex];
  const vashyaIdx = getVashyaIndex(rashiIndex, degreeInRashi);
  const lordIdx = RASHI_TO_LORD_IDX[rashiIndex];

  return {
    nakshatraIndex: safeNak,
    pada: safePada,
    nakshatraNameHi: entry.nameHi,
    nakshatraNameEn: entry.nameEn,
    nakshatraLordHi: entry.lordHi,
    nakshatraLordEn: entry.lordEn,
    syllableHi: entry.syllablesHi[safePada - 1],
    syllableEn: entry.syllablesEn[safePada - 1],
    rashiIndex,
    rashiNameHi: rashi.nameHi,
    rashiNameEn: rashi.nameEn,
    degreeInRashi,
    lordIdx,
    rashiLordHi: LORD_NAMES[lordIdx].hi,
    rashiLordEn: LORD_NAMES[lordIdx].en,
    varnaRank: varna.rank,
    varnaHi: varna.nameHi,
    varnaEn: varna.nameEn,
    vashyaIdx,
    vashyaHi: VASHYA_NAMES[vashyaIdx].hi,
    vashyaEn: VASHYA_NAMES[vashyaIdx].en,
    yoniIdx: entry.yoniIdx,
    yoniHi: YONI_LIST[entry.yoniIdx].hi,
    yoniEn: YONI_LIST[entry.yoniIdx].en,
    ganaIdx: entry.ganaIdx,
    ganaHi: GANA_NAMES[entry.ganaIdx].hi,
    ganaEn: GANA_NAMES[entry.ganaIdx].en,
    nadiIdx: entry.nadiIdx,
    nadiHi: NADI_NAMES[entry.nadiIdx].hi,
    nadiEn: NADI_NAMES[entry.nadiIdx].en,
    rajjuGroup: entry.rajjuGroup,
    rajjuPhase: entry.rajjuPhase,
    rajjuLabelHi: RAJJU_LABELS[entry.rajjuGroup].hi,
    rajjuLabelEn: RAJJU_LABELS[entry.rajjuGroup].en,
  };
}

export interface BilingualAshtakootaItem extends AshtakootaItem {
  nameEn: string;
  domainEn: string;
  person1ValueEn: string;
  person2ValueEn: string;
  statusLabelEn: string;
  explanationEn: string;
  pariharNoteEn: string | null;
}

export type DoshaSeverityStatus = 'clear' | 'cancelled' | 'moderate' | 'high';

export interface GunaDoshaDetail {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id:
    | 'nadi'
    | 'bhakoot'
    | 'gana'
    | 'yoni-vaira'
    | 'tara'
    | 'graha-maitri'
    | 'rajju'
    | 'vedha';
  nameHi: string;
  nameEn: string;
  category: 'ashtakoota' | 'nakshatra-extra';
  status: DoshaSeverityStatus;
  statusLabelHi: string;
  statusLabelEn: string;
  pointsObtained: number | null;
  maxPoints: number | null;
  subtypeHi: string;
  subtypeEn: string;
  shastricRuleHi: string;
  shastricRuleEn: string;
  impactDomainHi: string;
  impactDomainEn: string;
  pariharApplied: boolean;
  pariharRuleHi: string | null;
  pariharRuleEn: string | null;
  remediesHi: string[];
  remediesEn: string[];
  practicalGuidanceHi: string;
  practicalGuidanceEn: string;
}

export interface ExtraNakshatraCheck {
  mahendra: {
    present: boolean;
    countFromP2ToP1: number;
    labelHi: string;
    labelEn: string;
    noteHi: string;
    noteEn: string;
  };
  streeDeergha: {
    present: boolean;
    countFromP2ToP1: number;
    labelHi: string;
    labelEn: string;
    noteHi: string;
    noteEn: string;
  };
  rajju: {
    sameGroup: boolean;
    group: RajjuGroup;
    mitigatedByPhase: boolean;
    labelHi: string;
    labelEn: string;
  };
  vedha: {
    present: boolean;
    labelHi: string;
    labelEn: string;
  };
}

export interface NakshatraQuickMilanReport {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  person1: DerivedMoonSignature;
  person2: DerivedMoonSignature;
  kootas: BilingualAshtakootaItem[];
  totalObtained: number;
  maxTotal: 36;
  percentage: number;
  verdictLevel: MilanVerdictLevel;
  verdictTitleHi: string;
  verdictTitleEn: string;
  verdictSummaryHi: string;
  verdictSummaryEn: string;
  doshas: GunaDoshaDetail[];
  doshaSummary: {
    activeHighCount: number;
    activeModerateCount: number;
    cancelledCount: number;
    clearCount: number;
    overallRisk: 'clear' | 'mitigated' | 'caution' | 'high-attention';
    headlineHi: string;
    headlineEn: string;
  };
  extras: ExtraNakshatraCheck;
}

export interface QuickMatchInput {
  nakshatraIndex: number;
  pada: PadaNumber;
  /** असली कुंडली से आए तो चन्द्र के सही अंश: धनु व मकर का वश्य 15° पर बदलता है, जो एक पाद के बीच पड़ता है */
  degreeInRashi?: number;
}

function calculateNakshatraQuickMilanCore(
  input1: QuickMatchInput,
  input2: QuickMatchInput
): NakshatraQuickMilanReport {
  const p1 = deriveMoonSignatureFromNakshatraPada(input1.nakshatraIndex, input1.pada, input1.degreeInRashi);
  const p2 = deriveMoonSignatureFromNakshatraPada(input2.nakshatraIndex, input2.pada, input2.degreeInRashi);

  // 1. Varna (1 pt)
  const varnaScore = p1.varnaRank >= p2.varnaRank ? 1 : 0;
  const varnaStatus: KootaStatus = varnaScore === 1 ? 'uttam' : 'madhyam';

  // 2. Vashya (2 pts)
  const vashyaScore = VASHYA_MATRIX[p1.vashyaIdx][p2.vashyaIdx];
  const vashyaStatus: KootaStatus =
    vashyaScore >= 1.5 ? 'uttam' : vashyaScore >= 1 ? 'madhyam' : 'dosh';

  // 3. Tara (3 pts)
  const diff12 = (p2.nakshatraIndex - p1.nakshatraIndex + 27) % 27;
  const diff21 = (p1.nakshatraIndex - p2.nakshatraIndex + 27) % 27;
  const taraNum12 = (diff12 % 9) + 1;
  const taraNum21 = (diff21 % 9) + 1;
  const good12 = AUSPICIOUS_TARA_NUMS.has(taraNum12);
  const good21 = AUSPICIOUS_TARA_NUMS.has(taraNum21);
  const taraScore = good12 && good21 ? 3 : good12 || good21 ? 1.5 : 0;
  const taraStatus: KootaStatus =
    taraScore === 3 ? 'uttam' : taraScore === 1.5 ? 'madhyam' : 'dosh';

  // 4. Yoni (4 pts)
  const yoniScore = YONI_MATRIX[p1.yoniIdx][p2.yoniIdx];
  const yoniStatus: KootaStatus =
    yoniScore >= 3 ? 'uttam' : yoniScore >= 2 ? 'madhyam' : 'dosh';

  // 5. Graha Maitri (5 pts)
  const gm = computeGrahaMaitri(p1.lordIdx, p2.lordIdx);
  const gmStatus: KootaStatus =
    gm.score >= 4 ? 'uttam' : gm.score >= 3 ? 'madhyam' : 'dosh';

  // 6. Gana (6 pts)
  const ganaScore = GANA_MATRIX[p1.ganaIdx][p2.ganaIdx];
  const ganaParihar = ganaScore <= 1 && gm.score >= 4;
  const ganaStatus: KootaStatus =
    ganaScore >= 5 ? 'uttam' : ganaParihar ? 'parihar' : 'dosh';

  // 7. Bhakoot (7 pts)
  const rashiDiff = ((p2.rashiIndex - p1.rashiIndex + 12) % 12) + 1;
  const isShadashtak = rashiDiff === 6 || rashiDiff === 8;
  const isDwirdwadash = rashiDiff === 2 || rashiDiff === 12;
  const isNavapancham = rashiDiff === 5 || rashiDiff === 9;
  const isBhakootDoshRaw = isShadashtak || isDwirdwadash || isNavapancham;
  const bhakootScore = isBhakootDoshRaw ? 0 : 7;
  const bhakootSameLord = p1.lordIdx === p2.lordIdx;
  const bhakootFriendlyLords = gm.score >= 4;
  const bhakootParihar = isBhakootDoshRaw && (bhakootSameLord || bhakootFriendlyLords);
  const bhakootStatus: KootaStatus = !isBhakootDoshRaw
    ? 'uttam'
    : bhakootParihar
    ? 'parihar'
    : 'dosh';

  const bhakootRelationHi = `${rashiDiff}–${((14 - rashiDiff) % 12) || 12} राशि अंतर`;
  const bhakootRelationEn = `${rashiDiff}–${((14 - rashiDiff) % 12) || 12} Rashi Axis`;

  // 8. Nadi (8 pts)
  const isSameNadi = p1.nadiIdx === p2.nadiIdx;
  const nadiScore = isSameNadi ? 0 : 8;
  const sameRashiDiffNak =
    isSameNadi && p1.rashiIndex === p2.rashiIndex && p1.nakshatraIndex !== p2.nakshatraIndex;
  const sameNakDiffRashi =
    isSameNadi && p1.nakshatraIndex === p2.nakshatraIndex && p1.rashiIndex !== p2.rashiIndex;
  const sameNakSameRashiDiffPada =
    isSameNadi &&
    p1.nakshatraIndex === p2.nakshatraIndex &&
    p1.rashiIndex === p2.rashiIndex &&
    p1.pada !== p2.pada;
  const nadiFullParihar = sameRashiDiffNak || sameNakDiffRashi;
  const nadiPartialParihar = !nadiFullParihar && sameNakSameRashiDiffPada;
  const nadiStatus: KootaStatus = !isSameNadi
    ? 'uttam'
    : nadiFullParihar
    ? 'parihar'
    : 'dosh';

  // Assemble 8 Bilingual Kootas
  const kootas: BilingualAshtakootaItem[] = [
    {
      id: 'varna',
      order: 1,
      nameHi: 'वर्ण कूट',
      nameEn: 'Varna Koota',
      domainHi: 'आध्यात्मिक झुकाव व कार्य-संस्कार',
      domainEn: 'Spiritual alignment & work ethic',
      person1ValueHi: p1.varnaHi,
      person1ValueEn: p1.varnaEn,
      person2ValueHi: p2.varnaHi,
      person2ValueEn: p2.varnaEn,
      obtained: varnaScore,
      maxPoints: 1,
      status: varnaStatus,
      statusLabelHi: varnaScore === 1 ? 'अनुकूल' : 'सामान्य',
      statusLabelEn: varnaScore === 1 ? 'Favorable' : 'Neutral',
      explanationHi:
        varnaScore === 1
          ? 'दोनों के वैचारिक और नैतिक दृष्टिकोण में स्वाभाविक सामंजस्य है।'
          : 'वर्ण क्रम भिन्न है; आधुनिक जीवन में आपसी सम्मान से यह पूर्णतः संतुलित रहता है।',
      explanationEn:
        varnaScore === 1
          ? 'Values and vocational temperaments align smoothly.'
          : 'Different Varna order; minor weight (1 pt) easily balanced by mutual respect.',
      pariharNoteHi: null,
      pariharNoteEn: null,
    },
    {
      id: 'vashya',
      order: 2,
      nameHi: 'वश्य कूट',
      nameEn: 'Vashya Koota',
      domainHi: 'आपसी आकर्षण व सहज सहयोग',
      domainEn: 'Mutual magnetism & cooperation',
      person1ValueHi: p1.vashyaHi,
      person1ValueEn: p1.vashyaEn,
      person2ValueHi: p2.vashyaHi,
      person2ValueEn: p2.vashyaEn,
      obtained: vashyaScore,
      maxPoints: 2,
      status: vashyaStatus,
      statusLabelHi: vashyaScore >= 1.5 ? 'उत्तम' : vashyaScore >= 1 ? 'मध्यम' : 'कमज़ोर',
      statusLabelEn: vashyaScore >= 1.5 ? 'Excellent' : vashyaScore >= 1 ? 'Moderate' : 'Low',
      explanationHi:
        vashyaScore >= 1.5
          ? 'परस्पर समझ, स्नेह और भावनात्मक आकर्षण प्रबल रहता है।'
          : vashyaScore >= 1
          ? 'दैनिक निर्णयों में संतुलित सहयोग बना रहता है।'
          : 'स्वभावगत पहल अलग हो सकती है; खुले संवाद से सहजता बढ़ती है।',
      explanationEn:
        vashyaScore >= 1.5
          ? 'Strong instinctive pull, mutual affection, and effortless coordination.'
          : vashyaScore >= 1
          ? 'Workable harmony with conscious give-and-take in daily decisions.'
          : 'Different instinctive styles; active listening bridges expectations.',
      pariharNoteHi: null,
      pariharNoteEn: null,
    },
    {
      id: 'tara',
      order: 3,
      nameHi: 'तारा कूट',
      nameEn: 'Tara Koota',
      domainHi: 'भाग्य, स्वास्थ्य व दीर्घायु सहयोग',
      domainEn: 'Destiny rhythm, health & vitality',
      person1ValueHi: `${TARA_NAMES[taraNum12 - 1].hi} (${taraNum12})`,
      person1ValueEn: `${TARA_NAMES[taraNum12 - 1].en} (#${taraNum12})`,
      person2ValueHi: `${TARA_NAMES[taraNum21 - 1].hi} (${taraNum21})`,
      person2ValueEn: `${TARA_NAMES[taraNum21 - 1].en} (#${taraNum21})`,
      obtained: taraScore,
      maxPoints: 3,
      status: taraStatus,
      statusLabelHi: taraScore === 3 ? 'शुभ तारा' : taraScore === 1.5 ? 'आंशिक शुभ' : 'तारा दोष',
      statusLabelEn: taraScore === 3 ? 'Auspicious' : taraScore === 1.5 ? 'Partial' : 'Tara Dosha',
      explanationHi:
        taraScore === 3
          ? 'दोनों ओर से नक्षत्र तारा शुभ है — सौभाग्य और स्वास्थ्य में उत्तम सहयोग मिलता है।'
          : taraScore === 1.5
          ? 'एक दिशा से तारा शुभ है; महत्वपूर्ण कार्यों में धैर्य और योजना लाभकारी रहेगी।'
          : 'दोनों दिशाओं में विपत्/प्रत्यरि/नैधन तारा आ रहा है — तारा दोष का विचार करें।',
      explanationEn:
        taraScore === 3
          ? 'Both directional Taras are favorable, supporting fortune and steady vitality.'
          : taraScore === 1.5
          ? 'One-sided favorable Tara; steady pacing keeps life milestones harmonious.'
          : 'Both directions fall in Vipat (3), Pratyari (5), or Naidhana (7) — Tara Dosha flagged.',
      pariharNoteHi: null,
      pariharNoteEn: null,
    },
    {
      id: 'yoni',
      order: 4,
      nameHi: 'योनि कूट',
      nameEn: 'Yoni Koota',
      domainHi: 'प्रवृत्ति, आत्मीयता व दांपत्य सुख',
      domainEn: 'Instinctive intimacy & temperament',
      person1ValueHi: p1.yoniHi,
      person1ValueEn: p1.yoniEn,
      person2ValueHi: p2.yoniHi,
      person2ValueEn: p2.yoniEn,
      obtained: yoniScore,
      maxPoints: 4,
      status: yoniStatus,
      statusLabelHi:
        yoniScore === 4
          ? 'समान योनि'
          : yoniScore === 3
          ? 'मित्र योनि'
          : yoniScore === 2
          ? 'सम योनि'
          : yoniScore === 1
          ? 'अल्प मैत्री'
          : 'शत्रु योनि (वैर)',
      statusLabelEn:
        yoniScore === 4
          ? 'Same Yoni'
          : yoniScore === 3
          ? 'Friendly'
          : yoniScore === 2
          ? 'Neutral'
          : yoniScore === 1
          ? 'Low Affinity'
          : 'Enemy Yoni',
      explanationHi:
        yoniScore >= 3
          ? 'अंतरंग सामंजस्य, ऊर्जा स्तर और प्राकृतिक प्रवृत्ति में उत्तम मेल है।'
          : yoniScore === 2
          ? 'सामान्य व व्यावहारिक आत्मीयता — आपसी समझ से निकटता बढ़ती है।'
          : yoniScore === 1
          ? 'भावनात्मक अपेक्षाओं और ऊर्जा लय में अंतर हो सकता है।'
          : 'महावैर योनि योग (० अंक) — दांपत्य अपेक्षाओं में संवेदनशील संवाद आवश्यक है।',
      explanationEn:
        yoniScore >= 3
          ? 'Natural physical and emotional rhythm with high instinctive rapport.'
          : yoniScore === 2
          ? 'Balanced compatibility that deepens smoothly with shared routines.'
          : yoniScore === 1
          ? 'Noticeable difference in pace and emotional expression.'
          : 'Sworn enemy Yoni pair (0/4) — calls for patience and empathetic intimacy.',
      pariharNoteHi: null,
      pariharNoteEn: null,
    },
    {
      id: 'graha-maitri',
      order: 5,
      nameHi: 'ग्रह मैत्री कूट',
      nameEn: 'Graha Maitri',
      domainHi: 'मानसिक मित्रता, संवाद व विचार मेल',
      domainEn: 'Mental friendship & emotional rapport',
      person1ValueHi: `${p1.rashiNameHi} (${p1.rashiLordHi})`,
      person1ValueEn: `${p1.rashiNameEn} (${p1.rashiLordEn})`,
      person2ValueHi: `${p2.rashiNameHi} (${p2.rashiLordHi})`,
      person2ValueEn: `${p2.rashiNameEn} (${p2.rashiLordEn})`,
      obtained: gm.score,
      maxPoints: 5,
      status: gmStatus,
      statusLabelHi: gm.relLabelHi,
      statusLabelEn: gm.relLabelEn,
      explanationHi:
        gm.score >= 4
          ? 'दोनों चन्द्र राशियों के स्वामी मित्र हैं — मानसिक तालमेल और निर्णय क्षमता प्रबल रहती है।'
          : gm.score >= 3
          ? 'राशि स्वामियों में सम भाव है — व्यावहारिक संवाद से संबंध स्थिर रहते हैं।'
          : 'राशि स्वामियों में वैचारिक विरोध है — अहं टकराव से बचना महत्वपूर्ण है।',
      explanationEn:
        gm.score >= 4
          ? 'Friendly Moon-sign lords foster natural psychological warmth and shared decisions.'
          : gm.score >= 3
          ? 'Neutral planetary lords create a steady, pragmatic partnership.'
          : 'Planetary enmity between Moon lords can spark ego friction if left unchecked.',
      pariharNoteHi: null,
      pariharNoteEn: null,
    },
    {
      id: 'gana',
      order: 6,
      nameHi: 'गण कूट',
      nameEn: 'Gana Koota',
      domainHi: 'स्वभाव, प्रतिक्रिया शैली व जीवनशैली',
      domainEn: 'Core temperament & lifestyle values',
      person1ValueHi: `${p1.ganaHi} गण`,
      person1ValueEn: p1.ganaEn,
      person2ValueHi: `${p2.ganaHi} गण`,
      person2ValueEn: p2.ganaEn,
      obtained: ganaScore,
      maxPoints: 6,
      status: ganaStatus,
      statusLabelHi:
        ganaScore >= 5 ? 'उत्तम गण' : ganaParihar ? 'गण दोष परिहार' : 'गण दोष',
      statusLabelEn:
        ganaScore >= 5 ? 'Harmonious' : ganaParihar ? 'Cancelled (Parihar)' : 'Gana Dosha',
      explanationHi:
        ganaScore >= 5
          ? 'दैनिक स्वभाव, संवेदनशीलता और जीवनशैली में मजबूत सामंजस्य है।'
          : ganaParihar
          ? 'गण भिन्न होने के बावजूद प्रबल ग्रह मैत्री (≥४) से गण दोष का शास्त्रीय परिहार हो रहा है।'
          : 'देव/मनुष्य और राक्षस गण के अंतर से प्रतिक्रिया शैली और सीमाओं में भिन्नता रह सकती है।',
      explanationEn:
        ganaScore >= 5
          ? 'Daily temperament, conflict response, and social rhythms harmonize cleanly.'
          : ganaParihar
          ? 'Gana mismatch is classically mitigated because Graha Maitri is strong (≥ 4/5).'
          : 'Contrasting Gana temperaments (e.g., Deva/Manushya vs Rakshasa) create differing emotional reflexes.',
      pariharNoteHi: ganaParihar
        ? 'परिहार सक्रिय: चन्द्र राशि स्वामियों की मित्रता (ग्रह मैत्री ≥ ४) से गण दोष शांत माना जाता है।'
        : null,
      pariharNoteEn: ganaParihar
        ? 'Parihar active: Strong Moon-lord friendship (Graha Maitri ≥ 4) cancels classical Gana Dosha.'
        : null,
    },
    {
      id: 'bhakoot',
      order: 7,
      nameHi: 'भकूट कूट',
      nameEn: 'Bhakoot Koota',
      domainHi: 'गृहस्थ समृद्धि, परिवार व दीर्घकालीन सुख',
      domainEn: 'Domestic prosperity & long-term growth',
      person1ValueHi: `${p1.rashiNameHi} (${bhakootRelationHi})`,
      person1ValueEn: `${p1.rashiNameEn} (${bhakootRelationEn})`,
      person2ValueHi: p2.rashiNameHi,
      person2ValueEn: p2.rashiNameEn,
      obtained: bhakootScore,
      maxPoints: 7,
      status: bhakootStatus,
      statusLabelHi: !isBhakootDoshRaw
        ? 'शुभ भकूट'
        : bhakootParihar
        ? 'भकूट परिहार'
        : isShadashtak
        ? 'षडाष्टक भकूट दोष'
        : isDwirdwadash
        ? 'द्विर्द्वादश भकूट दोष'
        : 'नवपंचम भकूट दोष',
      statusLabelEn: !isBhakootDoshRaw
        ? 'Auspicious'
        : bhakootParihar
        ? 'Cancelled (Parihar)'
        : isShadashtak
        ? 'Shadashtak (6–8)'
        : isDwirdwadash
        ? 'Dwirdwadash (2–12)'
        : 'Navapancham (5–9)',
      explanationHi: !isBhakootDoshRaw
        ? 'चन्द्र राशियों का अंतर गृहस्थ समृद्धि, स्वास्थ्य और पारिवारिक विस्तार के लिए अत्यंत शुभ है।'
        : bhakootParihar
        ? 'भकूट अंक ० होने पर भी राशि स्वामियों की समानता/मित्रता से भकूट दोष का परिहार मान्य है।'
        : 'चन्द्र राशियों में ६-८, २-१२ या ५-९ अंतर होने से भकूट दोष बन रहा है; विशेष विश्लेषण नीचे देखें।',
      explanationEn: !isBhakootDoshRaw
        ? 'Moon signs stand in an auspicious geometric axis supporting prosperity and family continuity.'
        : bhakootParihar
        ? 'Raw Bhakoot is 0/7, yet same or friendly Moon-sign lords trigger classical Bhakoot cancellation.'
        : 'Moon signs fall on a challenging 6–8, 2–12, or 5–9 axis; inspect the Dosha panel below.',
      pariharNoteHi: bhakootParihar
        ? bhakootSameLord
          ? `परिहार सक्रिय: दोनों राशियों के स्वामी समान (${p1.rashiLordHi}) होने से भकूट दोष भंग है।`
          : 'परिहार सक्रिय: राशि स्वामियों में प्रबल ग्रह मैत्री (≥ ४) से भकूट दोष का निवारण होता है।'
        : null,
      pariharNoteEn: bhakootParihar
        ? bhakootSameLord
          ? `Parihar active: Both Moon signs share the same lord (${p1.rashiLordEn}), cancelling Bhakoot Dosha.`
          : 'Parihar active: Strong Graha Maitri (≥ 4/5) between Moon lords cancels Bhakoot Dosha.'
        : null,
    },
    {
      id: 'nadi',
      order: 8,
      nameHi: 'नाड़ी कूट',
      nameEn: 'Nadi Koota',
      domainHi: 'संतान सुख, प्राण-ऊर्जा व स्वास्थ्य संतुलन',
      domainEn: 'Vitality, progeny & constitutional balance',
      person1ValueHi: p1.nadiHi,
      person1ValueEn: p1.nadiEn,
      person2ValueHi: p2.nadiHi,
      person2ValueEn: p2.nadiEn,
      obtained: nadiScore,
      maxPoints: 8,
      status: nadiStatus,
      statusLabelHi: !isSameNadi
        ? 'शुभ नाड़ी'
        : nadiFullParihar
        ? 'नाड़ी परिहार'
        : nadiPartialParihar
        ? 'आंशिक परिहार (चरण भेद)'
        : 'नाड़ी दोष',
      statusLabelEn: !isSameNadi
        ? 'Clear (8/8)'
        : nadiFullParihar
        ? 'Cancelled (Parihar)'
        : nadiPartialParihar
        ? 'Partial Mitigation'
        : 'Nadi Dosha',
      explanationHi: !isSameNadi
        ? 'भिन्न नाड़ी (वात/पित्त/कफ पूरकता) — स्वास्थ्य, जीवनी शक्ति और संतति के लिए पूर्ण ८ गुण।'
        : nadiFullParihar
        ? 'समान नाड़ी होते हुए भी राशि/नक्षत्र भेद के कारण शास्त्रोक्त नाड़ी दोष परिहार लागू है।'
        : nadiPartialParihar
        ? 'समान नक्षत्र व राशि है परंतु चरण (पाद) भिन्न हैं — आंशिक परिहार माना जाता है।'
        : 'दोनों की नाड़ी समान होने से नाड़ी दोष बन रहा है; विस्तृत परिहार व उपाय नीचे देखें।',
      explanationEn: !isSameNadi
        ? 'Distinct Nadis (complementary dosha constitution) grant the full 8/8 for vitality and progeny.'
        : nadiFullParihar
        ? 'Same Nadi is classically cancelled under the distinct-Rashi or distinct-Nakshatra exception.'
        : nadiPartialParihar
        ? 'Same Nakshatra and Rashi but different Padas provide partial classical relief.'
        : 'Both share the same Nadi (0/8) — active Nadi Dosha requires careful evaluation.',
      pariharNoteHi: nadiFullParihar
        ? sameRashiDiffNak
          ? 'परिहार सक्रिय: समान राशि परंतु भिन्न नक्षत्र होने से नाड़ी दोष भंग माना जाता है।'
          : 'परिहार सक्रिय: समान नक्षत्र परंतु भिन्न राशि होने से नाड़ी दोष भंग माना जाता है।'
        : nadiPartialParihar
        ? 'आंशिक परिहार: एक ही नक्षत्र-राशि में भिन्न चरण (पाद) होने से दोष तीव्रता कम होती है।'
        : null,
      pariharNoteEn: nadiFullParihar
        ? sameRashiDiffNak
          ? 'Parihar active: Same Moon Rashi with different Nakshatras cancels Nadi Dosha.'
          : 'Parihar active: Same Nakshatra in different Moon Rashis cancels Nadi Dosha.'
        : nadiPartialParihar
        ? 'Partial relief: Different Padas inside the same Nakshatra/Rashi reduce traditional severity.'
        : null,
    },
  ];

  const totalObtained =
    Math.round(kootas.reduce((sum, k) => sum + k.obtained, 0) * 10) / 10;
  const percentage = Math.round((totalObtained / 36) * 100);

  // ============================================================================
  // CLASSICAL EXTRA NAKSHATRA CHECKS (RAJJU, VEDHA, MAHENDRA, STREE DEERGHA)
  // ============================================================================
  const sameRajju = p1.rajjuGroup === p2.rajjuGroup;
  const rajjuMitigatedByPhase =
    sameRajju &&
    p1.rajjuGroup !== 'shiro' &&
    p1.rajjuPhase !== p2.rajjuPhase;

  const vedhaPresent = hasVedha(p1.nakshatraIndex, p2.nakshatraIndex);

  // Count inclusive from Person 2 (Bride/Partner) to Person 1 (Groom/Primary)
  const countP2ToP1 = ((p1.nakshatraIndex - p2.nakshatraIndex + 27) % 27) + 1;
  const mahendraPresent = MAHENDRA_COUNTS.has(countP2ToP1);
  const streeDeerghaPresent = countP2ToP1 >= 13;

  // ============================================================================
  // DETAILED GUNA DOSHA ANALYSIS (8 COMPREHENSIVE CHECKS)
  // ============================================================================
  const doshas: GunaDoshaDetail[] = [];

  // 1. Nadi Dosha
  doshas.push({
    id: 'nadi',
    nameHi: 'नाड़ी दोष विश्लेषण',
    nameEn: 'Nadi Dosha Analysis',
    category: 'ashtakoota',
    status: !isSameNadi
      ? 'clear'
      : nadiFullParihar
      ? 'cancelled'
      : nadiPartialParihar
      ? 'moderate'
      : 'high',
    statusLabelHi: !isSameNadi
      ? 'दोष मुक्त'
      : nadiFullParihar
      ? 'परिहार से भंग'
      : nadiPartialParihar
      ? 'आंशिक परिहार'
      : 'प्रबल दोष सक्रिय',
    statusLabelEn: !isSameNadi
      ? 'Clear'
      : nadiFullParihar
      ? 'Cancelled (Parihar)'
      : nadiPartialParihar
      ? 'Partial Relief'
      : 'Active High Dosha',
    pointsObtained: nadiScore,
    maxPoints: 8,
    subtypeHi: !isSameNadi
      ? `${p1.nadiHi} × ${p2.nadiHi} (भिन्न नाड़ी)`
      : `समान ${p1.nadiHi} नाड़ी`,
    subtypeEn: !isSameNadi
      ? `${p1.nadiEn} × ${p2.nadiEn} (Distinct)`
      : `Identical ${p1.nadiEn} Nadi`,
    shastricRuleHi:
      'अष्टकूट में सर्वाधिक ८ अंक नाड़ी को दिए गए हैं। समान वात (आदि), पित्त (मध्य) या कफ (अंत्य) नाड़ी होने पर नाड़ी दोष बनता है।',
    shastricRuleEn:
      'Carries the highest weight (8/36). Occurs when both partners share the same Adi (Vata), Madhya (Pitta), or Antya (Kapha) Nadi.',
    impactDomainHi: 'जीवनी शक्ति, स्वास्थ्य संतुलन, वंश-वृद्धि एवं दीर्घकालीन ऊर्जा तालमेल',
    impactDomainEn: 'Vitality, physiological harmony, progeny & constitutional balance',
    pariharApplied: nadiFullParihar || nadiPartialParihar,
    pariharRuleHi: !isSameNadi
      ? null
      : sameRashiDiffNak
      ? 'एकराशि भिन्ननक्षत्र परिहार: दोनों की चन्द्र राशि समान है पर नक्षत्र अलग हैं, अतः मुहूर्त चिंतामणि के अनुसार नाड़ी दोष भंग है।'
      : sameNakDiffRashi
      ? 'एकनक्षत्र भिन्नराशि परिहार: दोनों का नक्षत्र समान है पर चन्द्र राशि भिन्न है, अतः नाड़ी दोष स्वतः शांत है।'
      : sameNakSameRashiDiffPada
      ? 'चरण भेद आंशिक परिहार: एक ही नक्षत्र-राशि में पाद अलग हैं (पाद ' +
        p1.pada +
        ' बनाम ' +
        p2.pada +
        '), जिससे दोष का प्रभाव कम होता है।'
      : 'कोई स्वतः परिहार शर्त लागू नहीं हुई (भिन्न राशि व भिन्न नक्षत्र में समान नाड़ी)।',
    pariharRuleEn: !isSameNadi
      ? null
      : sameRashiDiffNak
      ? 'Same Rashi + Different Nakshatra exception applies — classical texts declare Nadi Dosha cancelled.'
      : sameNakDiffRashi
      ? 'Same Nakshatra + Different Moon Rashi exception applies — Nadi Dosha is classically cancelled.'
      : sameNakSameRashiDiffPada
      ? `Different Pada partial relief (Pada ${p1.pada} vs Pada ${p2.pada}) reduces severity, though full chart review is advised.`
      : 'No automatic cancellation triggered (different Rashis & different Nakshatras sharing the same Nadi).',
    remediesHi: !isSameNadi
      ? ['किसी विशेष नाड़ी शांति उपाय की आवश्यकता नहीं है।']
      : [
          'महामृत्युंजय मंत्र का जप एवं नाड़ी दोष शांति संकल्प पूजन।',
          'विवाह पूर्व अन्नदान, वस्त्रदान एवं सुवर्ण/गौ दान की शास्त्रीय परंपरा।',
          'पूर्ण जन्मकुंडली में बृहस्पति, पंचम भाव एवं सप्तमेश के बल का परीक्षण अवश्य कराएं।',
        ],
    remediesEn: !isSameNadi
      ? ['No Nadi remedy needed — full 8/8 points awarded.']
      : [
          'Mahamrityunjaya Mantra recitation and traditional Nadi Shanti Sankalpa.',
          'Charitable Anna-Daan (food donation) and health/wellness charity.',
          'Cross-check Jupiter, 5th house, and 7th lord strength in both full natal charts.',
        ],
    practicalGuidanceHi: !isSameNadi
      ? 'दोनों की शारीरिक और ऊर्जा प्रकृति एक-दूसरे की पूरक है।'
      : 'समान नाड़ी वाले युगलों के लिए प्री-मैरिटल हेल्थ चेकअप, संतुलित दिनचर्या और शांत संवाद विशेष लाभकारी रहता है।',
    practicalGuidanceEn: !isSameNadi
      ? 'Complementary temperamental and constitutional energies support long-term vitality.'
      : 'For same-Nadi couples, proactive medical/genetic wellness checks and complementary lifestyle routines are wise.',
  });

  // 2. Bhakoot Dosha
  const bhakootSubtypeHi = !isBhakootDoshRaw
    ? `शुभ ${bhakootRelationHi}`
    : isShadashtak
    ? 'षडाष्टक भकूट (६–८ राशि अंतर)'
    : isDwirdwadash
    ? 'द्विर्द्वादश भकूट (२–१२ राशि अंतर)'
    : 'नवपंचम भकूट (५–९ राशि अंतर)';
  const bhakootSubtypeEn = !isBhakootDoshRaw
    ? `Auspicious ${bhakootRelationEn}`
    : isShadashtak
    ? 'Shadashtak Bhakoot (6–8 Axis)'
    : isDwirdwadash
    ? 'Dwirdwadash Bhakoot (2–12 Axis)'
    : 'Navapancham Bhakoot (5–9 Axis)';

  doshas.push({
    id: 'bhakoot',
    nameHi: 'भकूट दोष विश्लेषण',
    nameEn: 'Bhakoot Dosha Analysis',
    category: 'ashtakoota',
    status: !isBhakootDoshRaw
      ? 'clear'
      : bhakootParihar
      ? 'cancelled'
      : isShadashtak
      ? 'high'
      : 'moderate',
    statusLabelHi: !isBhakootDoshRaw
      ? 'दोष मुक्त'
      : bhakootParihar
      ? 'परिहार से भंग'
      : isShadashtak
      ? 'प्रबल दोष (षडाष्टक)'
      : 'मध्यम दोष सक्रिय',
    statusLabelEn: !isBhakootDoshRaw
      ? 'Clear'
      : bhakootParihar
      ? 'Cancelled (Parihar)'
      : isShadashtak
      ? 'Active High (6–8)'
      : 'Active Moderate',
    pointsObtained: bhakootScore,
    maxPoints: 7,
    subtypeHi: bhakootSubtypeHi,
    subtypeEn: bhakootSubtypeEn,
    shastricRuleHi:
      'दोनों चन्द्र राशियों के बीच ६–८ (षडाष्टक), २–१२ (द्विर्द्वादश) या ५–९ (नवपंचम) अंतर होने पर ७ अंक का भकूट दोष बनता है।',
    shastricRuleEn:
      'Occurs (0/7 pts) when Moon Rashis sit in 6–8 (Shadashtak), 2–12 (Dwirdwadash), or 5–9 (Navapancham) relative positions.',
    impactDomainHi: isShadashtak
      ? 'भावनात्मक तनाव, स्वास्थ्य व आपसी समझ में उतार-चढ़ाव'
      : isDwirdwadash
      ? 'आर्थिक प्रबंधन, व्यय संतुलन एवं पारिवारिक बजट'
      : isNavapancham
      ? 'जीवन लक्ष्य, संतान योजना एवं वैचारिक दिशा'
      : 'गृहस्थ समृद्धि, आर्थिक प्रगति व पारिवारिक सुख',
    impactDomainEn: isShadashtak
      ? 'Emotional friction, stress management & conflict resolution'
      : isDwirdwadash
      ? 'Financial flow, shared budgeting & resource priorities'
      : isNavapancham
      ? 'Long-term vision, family planning & philosophical pacing'
      : 'Domestic prosperity, mutual growth & family harmony',
    pariharApplied: bhakootParihar,
    pariharRuleHi: !isBhakootDoshRaw
      ? null
      : bhakootSameLord
      ? `समान राशि स्वामी परिहार: दोनों राशियों के स्वामी ${p1.rashiLordHi} हैं — भकूट दोष पूर्णतः भंग है।`
      : bhakootFriendlyLords
      ? `ग्रह मैत्री परिहार: ${p1.rashiLordHi} और ${p2.rashiLordHi} के बीच मित्रता (ग्रह मैत्री ${gm.score}/५) से भकूट दोष शांत होता है।`
      : `राशि स्वामी (${p1.rashiLordHi} बनाम ${p2.rashiLordHi}) में प्रबल मैत्री नहीं है, अतः भकूट परिहार लागू नहीं हुआ।`,
    pariharRuleEn: !isBhakootDoshRaw
      ? null
      : bhakootSameLord
      ? `Same Moon-sign lord (${p1.rashiLordEn}) cancels Bhakoot Dosha completely.`
      : bhakootFriendlyLords
      ? `Strong planetary friendship between ${p1.rashiLordEn} and ${p2.rashiLordEn} (Graha Maitri ${gm.score}/5) cancels Bhakoot Dosha.`
      : `Moon lords (${p1.rashiLordEn} vs ${p2.rashiLordEn}) lack strong mutual friendship, so Bhakoot Dosha remains active.`,
    remediesHi: !isBhakootDoshRaw
      ? ['भकूट पूर्ण ७ अंक प्राप्त है; कोई उपाय आवश्यक नहीं।']
      : [
          'दोनों चन्द्र राशि स्वामियों के अनुकूल मंत्र/दान एवं सोमवार को शिव अभिषेक।',
          isDwirdwadash
            ? 'विवाह के आरंभ से पारदर्शी संयुक्त वित्तीय योजना और बचत अनुशासन अपनाएं।'
            : 'विवाद के समय शीघ्र प्रतिक्रिया से बचें और साप्ताहिक संवाद नियम बनाएं।',
          'यदि नाड़ी और ग्रह मैत्री शुभ हों तो भकूट का व्यवहारिक प्रभाव काफी नियंत्रित रहता है।',
        ],
    remediesEn: !isBhakootDoshRaw
      ? ['No Bhakoot remedy needed — full 7/7 points awarded.']
      : [
          'Moon-lord pacification (Shiva Abhisheka on Mondays or respective lord mantra).',
          isDwirdwadash
            ? 'Establish transparent shared budgeting and financial alignment early.'
            : 'Practice deliberate de-escalation and scheduled open communication during stress.',
          'Verify Venus, Jupiter, and Navamsha (D9) Moon support in full birth charts.',
        ],
    practicalGuidanceHi: !isBhakootDoshRaw
      ? 'राशियों का ज्यामितीय संबंध दीर्घकालीन समृद्धि और परिवारिक स्थिरता को बल देता है।'
      : bhakootParihar
      ? 'शास्त्रीय परिहार सक्रिय होने से व्यावहारिक वैवाहिक जीवन पर इसका नकारात्मक असर न्यूनतम रहता है।'
      : 'स्पष्ट अपेक्षाएं, आर्थिक पारदर्शिता और धैर्यपूर्ण संवाद से इस अक्ष की चुनौती को सहजता से संभाला जा सकता है।',
    practicalGuidanceEn: !isBhakootDoshRaw
      ? 'The Moon-sign axis naturally nurtures shared stability and household prosperity.'
      : bhakootParihar
      ? 'With classical cancellation active, real-world friction is significantly softened.'
      : 'Clear expectations around finances, boundaries, and conflict styles turn this axis into mutual growth.',
  });

  // 3. Gana Dosha
  const hasGanaMismatch = ganaScore <= 1;
  doshas.push({
    id: 'gana',
    nameHi: 'गण दोष विश्लेषण',
    nameEn: 'Gana Dosha Analysis',
    category: 'ashtakoota',
    status: !hasGanaMismatch ? 'clear' : ganaParihar ? 'cancelled' : 'moderate',
    statusLabelHi: !hasGanaMismatch
      ? 'दोष मुक्त'
      : ganaParihar
      ? 'परिहार से भंग'
      : 'मध्यम दोष सक्रिय',
    statusLabelEn: !hasGanaMismatch
      ? 'Clear'
      : ganaParihar
      ? 'Cancelled (Parihar)'
      : 'Active Moderate',
    pointsObtained: ganaScore,
    maxPoints: 6,
    subtypeHi: `${p1.ganaHi} × ${p2.ganaHi} गण (${ganaScore}/६)`,
    subtypeEn: `${p1.ganaEn} × ${p2.ganaEn} (${ganaScore}/6)`,
    shastricRuleHi:
      'देव/मनुष्य गण और राक्षस गण के संयोग में ० या १ अंक मिलने पर गण दोष माना जाता है, जो स्वभावगत लय को प्रभावित करता है।',
    shastricRuleEn:
      'Triggered (0–1/6 pts) when Rakshasa Gana pairs with Deva or Manushya Gana, indicating contrasting emotional reflexes.',
    impactDomainHi: 'क्रोध प्रबंधन, सामाजिक पसंद, संवेदनशीलता व दैनिक व्यवहार',
    impactDomainEn: 'Emotional reactivity, social boundaries & daily temperament',
    pariharApplied: ganaParihar,
    pariharRuleHi: !hasGanaMismatch
      ? null
      : ganaParihar
      ? `ग्रह मैत्री परिहार: चन्द्र राशि स्वामियों की मैत्री (${gm.score}/५) प्रबल होने से गण दोष शांत माना जाता है।`
      : 'ग्रह मैत्री ४ से कम होने के कारण स्वतः गण परिहार नहीं बन रहा है।',
    pariharRuleEn: !hasGanaMismatch
      ? null
      : ganaParihar
      ? `Graha Maitri cancellation applies (${gm.score}/5) — friendly Moon lords harmonize temperament differences.`
      : 'Graha Maitri is below 4/5, so classical Gana cancellation does not trigger.',
    remediesHi: !hasGanaMismatch
      ? ['गण सामंजस्य उत्तम है; किसी उपाय की आवश्यकता नहीं।']
      : [
          'भगवान शिव-पार्वती की संयुक्त आराधना एवं सोमवार को मधुर वाणी का संकल्प।',
          'दोनों की भिन्न ऊर्जा (सौम्य बनाम निर्णायक) को पूरक शक्ति के रूप में स्वीकार करें।',
        ],
    remediesEn: !hasGanaMismatch
      ? ['No Gana remedy needed — temperaments harmonize naturally.']
      : [
          'Joint Shiva-Parvati devotion (symbolizing complementary temperaments).',
          'Frame contrasting styles (gentle vs assertive) as complementary strengths rather than opposition.',
        ],
    practicalGuidanceHi: !hasGanaMismatch
      ? 'जीवनशैली और भावनात्मक प्रतिक्रियाओं में स्वाभाविक लय बनी रहती है।'
      : 'असहमति के समय शांत विराम लेना और एक-दूसरे की संवेदनशीलता का सम्मान करना सर्वोत्तम कुंजी है।',
    practicalGuidanceEn: !hasGanaMismatch
      ? 'Both partners respond to stress and social life on a comfortable shared wavelength.'
      : 'Respecting different pacing—giving space during heated moments—neutralizes most Gana friction.',
  });

  // 4. Yoni Vaira Dosha
  const isYoniEnemy = yoniScore === 0;
  const isYoniLow = yoniScore === 1;
  doshas.push({
    id: 'yoni-vaira',
    nameHi: 'योनि वैर दोष विश्लेषण',
    nameEn: 'Yoni Vaira (Compatibility) Analysis',
    category: 'ashtakoota',
    status: isYoniEnemy ? 'high' : isYoniLow ? 'moderate' : 'clear',
    statusLabelHi: isYoniEnemy
      ? 'शत्रु योनि (वैर)'
      : isYoniLow
      ? 'अल्प मैत्री'
      : 'दोष मुक्त',
    statusLabelEn: isYoniEnemy
      ? 'Sworn Enemy Yoni'
      : isYoniLow
      ? 'Low Affinity'
      : 'Clear',
    pointsObtained: yoniScore,
    maxPoints: 4,
    subtypeHi: `${p1.yoniHi} × ${p2.yoniHi} (${yoniScore}/४)`,
    subtypeEn: `${p1.yoniEn} × ${p2.yoniEn} (${yoniScore}/4)`,
    shastricRuleHi:
      '१४ पशु-प्रतीक योनियों में ७ शत्रु युगल (अश्व-महिष, गज-सिंह, मेष-वानर, सर्प-नकुल, श्वान-मृग, मार्जार-मूषक, गौ-व्याघ्र) ० अंक देते हैं।',
    shastricRuleEn:
      'Across 14 animal Yonis, 7 sworn enemy pairs (Horse-Buffalo, Elephant-Lion, Sheep-Monkey, Serpent-Mongoose, Dog-Deer, Cat-Rat, Cow-Tiger) score 0/4.',
    impactDomainHi: 'दांपत्य आत्मीयता, सहज निकटता, शारीरिक-भावनात्मक लय',
    impactDomainEn: 'Intimate chemistry, instinctive comfort & affectionate rhythm',
    pariharApplied: false,
    pariharRuleHi: isYoniEnemy
      ? 'यदि शुक्र और सप्तम भाव जन्मकुंडली में बली हों तथा ग्रह मैत्री ≥ ४ हो, तो व्यावहारिक प्रभाव कम होता है।'
      : null,
    pariharRuleEn: isYoniEnemy
      ? 'Strong Venus, healthy 7th house in natal charts, and Graha Maitri ≥ 4 help moderate Yoni Vaira.'
      : null,
    remediesHi:
      !isYoniEnemy && !isYoniLow
        ? ['योनि सामंजस्य संतोषजनक है; किसी उपाय की आवश्यकता नहीं।']
        : [
            'शुक्रवार को सफेद पुष्प/सुगंध अर्पण एवं लक्ष्मी-नारायण आराधना।',
            'आपसी निकटता व अपेक्षाओं पर खुलकर और बिना संकोच संवाद रखें।',
          ],
    remediesEn:
      !isYoniEnemy && !isYoniLow
        ? ['No Yoni remedy needed — healthy instinctive affinity.']
        : [
            'Friday Venus harmony practices and Lakshmi-Narayana devotion.',
            'Prioritize gentle, explicit communication about affection needs and personal comfort.',
          ],
    practicalGuidanceHi:
      !isYoniEnemy && !isYoniLow
        ? 'सहज आकर्षण और दांपत्य तालमेल अच्छा रहने के संकेत हैं।'
        : 'योनि वैर का अर्थ असंभव संबंध नहीं है, बल्कि यह संकेत है कि आत्मीयता में धैर्य और संवेदनशीलता की अतिरिक्त देखभाल करें।',
    practicalGuidanceEn:
      !isYoniEnemy && !isYoniLow
        ? 'Natural warmth and mutual ease support intimate bonding.'
        : 'Enemy Yoni highlights different instinctive tempos—thoughtful attentiveness bridges the gap.',
  });

  // 5. Tara Dosha
  const isTaraDosh = taraScore === 0;
  const isTaraPartial = taraScore === 1.5;
  doshas.push({
    id: 'tara',
    nameHi: 'तारा दोष विश्लेषण',
    nameEn: 'Tara Dosha Analysis',
    category: 'ashtakoota',
    status: isTaraDosh ? 'high' : isTaraPartial ? 'moderate' : 'clear',
    statusLabelHi: isTaraDosh
      ? 'द्वि-दिशा तारा दोष'
      : isTaraPartial
      ? 'एकतरफा तारा सावधानी'
      : 'दोष मुक्त',
    statusLabelEn: isTaraDosh
      ? 'Dual Tara Dosha'
      : isTaraPartial
      ? 'One-Sided Caution'
      : 'Clear',
    pointsObtained: taraScore,
    maxPoints: 3,
    subtypeHi: `${TARA_NAMES[taraNum12 - 1].hi} (${taraNum12}) / ${TARA_NAMES[taraNum21 - 1].hi} (${taraNum21})`,
    subtypeEn: `${TARA_NAMES[taraNum12 - 1].en} (#${taraNum12}) / ${TARA_NAMES[taraNum21 - 1].en} (#${taraNum21})`,
    shastricRuleHi:
      'दोनों नक्षत्रों से एक-दूसरे की गिनती ९ से विभाजित करने पर ३ (विपत्), ५ (प्रत्यरि) या ७ (नैधन) आने पर तारा दोष बनता है।',
    shastricRuleEn:
      'Counting Nakshatras mod 9 in both directions: counts 3 (Vipat), 5 (Pratyari), or 7 (Naidhana) are inauspicious Taras.',
    impactDomainHi: 'संयुक्त भाग्य-प्रवाह, स्वास्थ्य सुरक्षा एवं कठिन समय में सहारा',
    impactDomainEn: 'Shared fortune cycles, resilience & health steadiness',
    pariharApplied: false,
    pariharRuleHi:
      isTaraDosh || isTaraPartial
        ? 'दोनों के जन्म नक्षत्र स्वामी यदि मित्र हों या महादशा अनुकूल हो, तो तारा दोष का प्रभाव हल्का रहता है।'
        : null,
    pariharRuleEn:
      isTaraDosh || isTaraPartial
        ? 'Friendly Nakshatra lords and supportive Dasha periods soften Tara challenges.'
        : null,
    remediesHi:
      !isTaraDosh && !isTaraPartial
        ? ['दोनों ओर से तारा शुभ है; कोई विशेष उपाय आवश्यक नहीं।']
        : [
            'जन्म नक्षत्र के दिन इष्ट देव स्मरण व नवग्रह शांति स्तोत्र पाठ।',
            'बड़े आर्थिक या जीवन निर्णयों में शुभ मुहूर्त और संयुक्त परामर्श अपनाएं।',
          ],
    remediesEn:
      !isTaraDosh && !isTaraPartial
        ? ['No Tara remedy needed — both directions are auspicious.']
        : [
            'Navagraha Shanti prayer on respective Janma Nakshatra days.',
            'Plan major shared milestones carefully with balanced financial cushions.',
          ],
    practicalGuidanceHi:
      !isTaraDosh && !isTaraPartial
        ? 'भाग्य और अवसरों की लय एक-दूसरे के अनुकूल है।'
        : 'कठिन दौर में दोषारोपण के बजाय टीम की तरह साथ खड़े रहना तारा दोष का श्रेष्ठ व्यावहारिक उपाय है।',
    practicalGuidanceEn:
      !isTaraDosh && !isTaraPartial
        ? 'Life rhythms and fortunate timing reinforce each other.'
        : 'Treating external setbacks as shared challenges rather than personal blame keeps the bond resilient.',
  });

  // 6. Graha Maitri Dosha
  const isGrahaMaitriDosh = gm.score <= 1;
  doshas.push({
    id: 'graha-maitri',
    nameHi: 'ग्रह मैत्री (राश्याधिपति) विश्लेषण',
    nameEn: 'Graha Maitri (Moon-Lord) Analysis',
    category: 'ashtakoota',
    status: gm.score === 0 ? 'high' : isGrahaMaitriDosh ? 'moderate' : 'clear',
    statusLabelHi:
      gm.score === 0 ? 'शत्रु स्वामित्व' : isGrahaMaitriDosh ? 'आंशिक विरोध' : 'दोष मुक्त',
    statusLabelEn:
      gm.score === 0 ? 'Mutual Enmity' : isGrahaMaitriDosh ? 'Partial Friction' : 'Clear',
    pointsObtained: gm.score,
    maxPoints: 5,
    subtypeHi: `${p1.rashiLordHi} × ${p2.rashiLordHi} (${gm.score}/५)`,
    subtypeEn: `${p1.rashiLordEn} × ${p2.rashiLordEn} (${gm.score}/5)`,
    shastricRuleHi:
      'चन्द्र राशि स्वामियों के बीच नैसर्गिक शत्रुता होने पर ० से १ अंक मिलते हैं, जिससे वैचारिक व भावनात्मक समझ में अतिरिक्त प्रयास लगता है।',
    shastricRuleEn:
      'Natural enmity between Moon-sign rulers yields 0–1/5 pts, affecting spontaneous mental rapport and also removing Bhakoot/Gana cancellations.',
    impactDomainHi: 'मित्रता, मानसिक शांति, निर्णय लेने की शैली व अहं संतुलन',
    impactDomainEn: 'Friendship, mental peace, decision-making & ego balance',
    pariharApplied: false,
    pariharRuleHi: isGrahaMaitriDosh
      ? 'यदि जन्मकुंडली में बुध और चन्द्रमा शुभ दृष्ट हों तथा तात्कालिक मैत्री बनती हो, तो मानसिक तालमेल सुधरता है।'
      : null,
    pariharRuleEn: isGrahaMaitriDosh
      ? 'Strong Mercury/Moon and temporary (Tatkalika) planetary friendship in full charts improve rapport.'
      : null,
    remediesHi: !isGrahaMaitriDosh
      ? ['मानसिक मैत्री प्रबल है; किसी उपाय की आवश्यकता नहीं।']
      : [
          'दोनों चन्द्र राशियों के स्वामियों के प्रति सम्मान व शांत संवाद अभ्यास।',
          'विष्णु सहस्रनाम या गायत्री मंत्र का नियमित पाठ मानसिक सौहार्द बढ़ाता है।',
        ],
    remediesEn: !isGrahaMaitriDosh
      ? ['No Graha Maitri remedy needed — healthy planetary friendship.']
      : [
          'Cultivate deliberate curiosity and avoid power struggles during disagreements.',
          'Regular mindfulness or Gayatri/Vishnu Sahasranama recitation calms mental friction.',
        ],
    practicalGuidanceHi: !isGrahaMaitriDosh
      ? 'दोनों में मित्रवत् संवाद और साझा दृष्टिकोण सहजता से विकसित होता है।'
      : 'मित्रता को प्राथमिकता दें — महत्वपूर्ण विषयों पर शांत मन से एक-दूसरे का पक्ष सुनना संबंध को मजबूत बनाता है।',
    practicalGuidanceEn: !isGrahaMaitriDosh
      ? 'Genuine friendship and intuitive understanding anchor the partnership.'
      : 'Invest consciously in friendship rituals and transparent decision-making frameworks.',
  });

  // 7. Rajju Dosha (Classical Nakshatra Extra)
  doshas.push({
    id: 'rajju',
    nameHi: 'रज्जु दोष परीक्षण (नक्षत्र विशेष)',
    nameEn: 'Rajju Dosha Check (Classical Nakshatra)',
    category: 'nakshatra-extra',
    status: !sameRajju
      ? 'clear'
      : p1.rajjuGroup === 'shiro'
      ? 'high'
      : rajjuMitigatedByPhase
      ? 'cancelled'
      : 'moderate',
    statusLabelHi: !sameRajju
      ? 'रज्जु शुभ'
      : p1.rajjuGroup === 'shiro'
      ? 'शिरो रज्जु (उच्च सावधानी)'
      : rajjuMitigatedByPhase
      ? 'आरोह-अवरोह परिहार'
      : `समान ${p1.rajjuLabelHi}`,
    statusLabelEn: !sameRajju
      ? 'Clear'
      : p1.rajjuGroup === 'shiro'
      ? 'Shiro Rajju (High)'
      : rajjuMitigatedByPhase
      ? 'Aroha–Avaroha Relief'
      : `Same ${p1.rajjuLabelEn}`,
    pointsObtained: null,
    maxPoints: null,
    subtypeHi: !sameRajju
      ? `${p1.rajjuLabelHi} × ${p2.rajjuLabelHi}`
      : `${p1.rajjuLabelHi} (${RAJJU_LABELS[p1.rajjuGroup].bodyPartHi})`,
    subtypeEn: !sameRajju
      ? `${p1.rajjuLabelEn} × ${p2.rajjuLabelEn}`
      : `${p1.rajjuLabelEn} (${RAJJU_LABELS[p1.rajjuGroup].bodyPartEn})`,
    shastricRuleHi:
      '२७ नक्षत्रों को ५ रज्जु (पाद, कटि, नाभि, कंठ, शिरो) में बाँटा गया है। समान रज्जु होने पर रज्जु दोष माना जाता है; भिन्न आरोह-अवरोह क्रम में परिहार मिलता है।',
    shastricRuleEn:
      'The 27 Nakshatras map to 5 Rajju cords (Pada, Kati, Nabhi, Kantha, Shiro). Matching Rajju flags Rajju Dosha; opposite Aroha/Avaroha direction softens non-Shiro Rajju.',
    impactDomainHi: RAJJU_LABELS[p1.rajjuGroup].bodyPartHi,
    impactDomainEn: RAJJU_LABELS[p1.rajjuGroup].bodyPartEn,
    pariharApplied: rajjuMitigatedByPhase,
    pariharRuleHi: !sameRajju
      ? null
      : rajjuMitigatedByPhase
      ? 'आरोह–अवरोह परिहार: एक नक्षत्र आरोह (ऊर्ध्व) और दूसरा अवरोह (अधो) क्रम में होने से रज्जु दोष का तीव्र प्रभाव शांत होता है।'
      : p1.rajjuGroup === 'shiro'
      ? 'शिरो रज्जु (मृगशिरा, चित्रा, धनिष्ठा) में दीर्घायु और सप्तम-अष्टम भाव का पूर्ण कुंडली परीक्षण अत्यंत आवश्यक है।'
      : 'समान दिशा रज्जु होने से पूर्ण कुंडली में अष्टम भाव व मांगल्य बल का मिलान अवश्य देखें।',
    pariharRuleEn: !sameRajju
      ? null
      : rajjuMitigatedByPhase
      ? 'Aroha–Avaroha exception: One Nakshatra is ascending and the other descending, substantially mitigating non-Shiro Rajju Dosha.'
      : p1.rajjuGroup === 'shiro'
      ? 'Shiro Rajju (Mrigashira, Chitra, Dhanishta) carries highest classical weight — verify longevity & 7th/8th houses in full charts.'
      : 'Same-direction Rajju — verify 7th/8th house strength and Jupiter protection in full birth charts.',
    remediesHi: !sameRajju
      ? ['दोनों की रज्जु भिन्न और शुभ हैं; कोई उपाय आवश्यक नहीं।']
      : [
          'दक्षिण एवं उत्तर भारतीय परंपरा में रज्जु शांति व आयुष्य सूक्त पाठ।',
          'पूर्ण कुंडली में बृहस्पति की सप्तम/लग्न पर दृष्टि एवं दीर्घायु योग का सत्यापन।',
        ],
    remediesEn: !sameRajju
      ? ['Distinct Rajju groups — auspicious for marital longevity.']
      : [
          'Traditional Rajju Shanti and Ayushya Sukta / Mrityunjaya prayers.',
          'Cross-check Jupiter protection and 7th/8th house vitality in full birth charts.',
        ],
    practicalGuidanceHi: !sameRajju
      ? 'वैवाहिक निरंतरता और पारिवारिक सुरक्षा के लिए रज्जु संयोग अनुकूल है।'
      : 'केवल नक्षत्र रज्जु के आधार पर निर्णय न लें; पूर्ण जन्मकुंडली के भाव बल और दशा का समन्वित विश्लेषण करें।',
    practicalGuidanceEn: !sameRajju
      ? 'Distinct Rajju groups support long-term marital durability.'
      : 'Always weigh Rajju alongside full natal chart 7th/8th house strength rather than in isolation.',
  });

  // 8. Vedha Dosha (Classical Nakshatra Obstruction)
  doshas.push({
    id: 'vedha',
    nameHi: 'वेध दोष परीक्षण (नक्षत्र अवरोध)',
    nameEn: 'Vedha Dosha Check (Obstruction Pairs)',
    category: 'nakshatra-extra',
    status: vedhaPresent ? 'high' : 'clear',
    statusLabelHi: vedhaPresent ? 'वेध दोष सक्रिय' : 'वेध मुक्त',
    statusLabelEn: vedhaPresent ? 'Active Vedha' : 'Clear',
    pointsObtained: null,
    maxPoints: null,
    subtypeHi: vedhaPresent
      ? `${p1.nakshatraNameHi} ↔ ${p2.nakshatraNameHi} वेध युगल`
      : 'कोई शास्त्रीय वेध युगल नहीं',
    subtypeEn: vedhaPresent
      ? `${p1.nakshatraNameEn} ↔ ${p2.nakshatraNameEn} Vedha Pair`
      : 'No Vedha obstruction pair',
    shastricRuleHi:
      'शास्त्रों में १३ विशिष्ट नक्षत्र युगलों (जैसे अश्विनी-ज्येष्ठा, भरणी-अनुराधा, रोहिणी-स्वाति आदि) को परस्पर वेधकारी माना गया है।',
    shastricRuleEn:
      'Classical Muhurta texts identify 13 specific mutually obstructive Nakshatra pairs (e.g., Ashwini–Jyeshtha, Rohini–Swati, Hasta–Shatabhisha).',
    impactDomainHi: 'आपसी विश्वास, अनावश्यक मनमुटाव व मानसिक अवरोध से सुरक्षा',
    impactDomainEn: 'Frictionless understanding & absence of chronic misunderstandings',
    pariharApplied: false,
    pariharRuleHi: vedhaPresent
      ? 'उच्च अष्टकूट स्कोर (≥ २४) तथा शुभ ग्रह मैत्री व गुरु-शुक्र बल होने पर वेध का प्रभाव काफी कम हो जाता है।'
      : null,
    pariharRuleEn: vedhaPresent
      ? 'High overall Ashtakoota (≥ 24/36) plus strong Graha Maitri and natal Jupiter/Venus cushion Vedha effects.'
      : null,
    remediesHi: !vedhaPresent
      ? ['वेध दोष नहीं है; नक्षत्र स्तर पर मार्ग निर्बाध है।']
      : [
          'विवाह पूर्व नक्षत्र शांति पूजन एवं दोनों नक्षत्र देवताओं का स्मरण।',
          'अहं और संदेह से बचकर स्पष्ट संवाद की आदत बनाएं।',
        ],
    remediesEn: !vedhaPresent
      ? ['No Vedha pair — unobstructed Nakshatra resonance.']
      : [
          'Nakshatra Shanti honoring both Nakshatra presiding deities.',
          'Build transparent communication habits to prevent small misunderstandings from compounding.',
        ],
    practicalGuidanceHi: !vedhaPresent
      ? 'नक्षत्रों के बीच किसी प्रकार का पारंपरिक वेध अवरोध नहीं है।'
      : 'वेध युगल होने पर आपसी अपेक्षाओं को आरंभ से स्पष्ट रखना और पूर्ण कुंडली मिलान देखना उपयोगी होता है।',
    practicalGuidanceEn: !vedhaPresent
      ? 'The two Nakshatras do not obstruct each other classically.'
      : 'When Vedha is present, pair this quick check with full natal chart synastry before deciding.',
  });

  // Summarize Dosha counts & Verdict
  const activeHighCount = doshas.filter((d) => d.status === 'high').length;
  const activeModerateCount = doshas.filter((d) => d.status === 'moderate').length;
  const cancelledCount = doshas.filter((d) => d.status === 'cancelled').length;
  const clearCount = doshas.filter((d) => d.status === 'clear').length;

  let verdictLevel: MilanVerdictLevel;
  let verdictTitleHi: string;
  let verdictTitleEn: string;
  let verdictSummaryHi: string;
  let verdictSummaryEn: string;

  if (totalObtained >= 28 && activeHighCount === 0) {
    verdictLevel = 'ati-uttam';
    verdictTitleHi = 'अति उत्तम नक्षत्र मिलान';
    verdictTitleEn = 'Exceptional Nakshatra Match';
    verdictSummaryHi = `${totalObtained}/३६ गुण प्राप्त हैं और कोई प्रबल सक्रिय दोष नहीं है। नक्षत्र व राशि स्तर पर अत्यंत शुभ सामंजस्य है।`;
    verdictSummaryEn = `${totalObtained}/36 Gunas with zero active high-severity doshas — highly auspicious alignment across Nakshatra and Rashi dimensions.`;
  } else if (totalObtained >= 22 && activeHighCount <= 1) {
    verdictLevel = 'uttam';
    verdictTitleHi = 'उत्तम मिलान';
    verdictTitleEn = 'Strong Compatibility';
    verdictSummaryHi = `${totalObtained}/३६ गुण प्राप्त हैं।${
      activeHighCount === 0
        ? ' प्रमुख अष्टकूट दोष शांत या अनुपस्थित हैं।'
        : ' नीचे दर्शाये गए १ प्रमुख दोष और पूर्ण कुंडली बल का संज्ञान लें।'
    }`;
    verdictSummaryEn = `${totalObtained}/36 Gunas.${
      activeHighCount === 0
        ? ' Major Ashtakoota doshas are clear or cancelled via classical Parihar.'
        : ' Review the flagged high-priority dosha below alongside full natal charts.'
    }`;
  } else if (totalObtained >= 18) {
    verdictLevel = 'madhyam';
    verdictTitleHi = 'मध्यम मिलान (दोष परीक्षण आवश्यक)';
    verdictTitleEn = 'Moderate Match (Review Doshas)';
    verdictSummaryHi = `${totalObtained}/३६ गुण न्यूनतम शास्त्रीय सीमा (१८) से ऊपर हैं, परंतु ${activeHighCount} प्रबल एवं ${activeModerateCount} मध्यम दोषों का परिहार व पूर्ण कुंडली परीक्षण आवश्यक है।`;
    verdictSummaryEn = `${totalObtained}/36 Gunas meets the 18-point baseline, with ${activeHighCount} high and ${activeModerateCount} moderate dosha points to inspect closely.`;
  } else {
    verdictLevel = 'vicharniya';
    verdictTitleHi = 'विचारणीय मिलान (१८ से कम गुण)';
    verdictTitleEn = 'Challenging Match (< 18 Gunas)';
    verdictSummaryHi = `${totalObtained}/३६ गुण पारंपरिक १८-गुण सीमा से कम हैं। केवल नक्षत्र के स्थान पर पूर्ण जन्मकुंडली (सप्तमेश, गुरु, शुक्र व नवांश) का विस्तृत विश्लेषण अनिवार्य है।`;
    verdictSummaryEn = `${totalObtained}/36 Gunas falls below the traditional 18-point threshold. Full birth-chart evaluation (7th lord, Jupiter, Venus, D9) is strongly advised.`;
  }

  let overallRisk: 'clear' | 'mitigated' | 'caution' | 'high-attention';
  let headlineHi: string;
  let headlineEn: string;

  if (activeHighCount === 0 && activeModerateCount === 0) {
    overallRisk = cancelledCount > 0 ? 'mitigated' : 'clear';
    headlineHi =
      cancelledCount > 0
        ? `सभी प्रमुख दोष शांत — ${cancelledCount} दोष शास्त्रीय परिहार से भंग`
        : 'सभी ८ प्रमुख गुण व नक्षत्र दोष परीक्षण पूर्णतः शुभ';
    headlineEn =
      cancelledCount > 0
        ? `All major doshas clear — ${cancelledCount} cancelled via classical Parihar`
        : 'All 8 Ashtakoota & Nakshatra Dosha checks are completely clear';
  } else if (activeHighCount === 0) {
    overallRisk = 'caution';
    headlineHi = `${activeModerateCount} मध्यम सावधानी बिंदु सक्रिय (कोई प्रबल दोष नहीं)`;
    headlineEn = `${activeModerateCount} moderate watch-point(s) active, zero high-severity doshas`;
  } else {
    overallRisk = 'high-attention';
    headlineHi = `${activeHighCount} प्रबल दोष सक्रिय — विस्तृत परिहार व पूर्ण कुंडली मिलान देखें`;
    headlineEn = `${activeHighCount} high-priority dosha(s) active — inspect remedies & full birth chart`;
  }

  return {
    person1: p1,
    person2: p2,
    kootas,
    totalObtained,
    maxTotal: 36,
    percentage,
    verdictLevel,
    verdictTitleHi,
    verdictTitleEn,
    verdictSummaryHi,
    verdictSummaryEn,
    doshas,
    doshaSummary: {
      activeHighCount,
      activeModerateCount,
      cancelledCount,
      clearCount,
      overallRisk,
      headlineHi,
      headlineEn,
    },
    extras: {
      mahendra: {
        present: mahendraPresent,
        countFromP2ToP1: countP2ToP1,
        labelHi: mahendraPresent ? 'महेन्द्र कूट शुभ' : 'महेन्द्र अनुपस्थित',
        labelEn: mahendraPresent ? 'Mahendra Present' : 'Mahendra Absent',
        noteHi: mahendraPresent
          ? `वधू से वर नक्षत्र ${countP2ToP1}वाँ है — संतान, स्नेह व समृद्धि के लिए शुभ।`
          : `वधू से वर नक्षत्र ${countP2ToP1}वाँ है (शुभ स्थान: ४, ७, १०, १३, १६, १९, २२, २५)।`,
        noteEn: mahendraPresent
          ? `Partner-to-Primary count is #${countP2ToP1} — classically auspicious for lineage & affection.`
          : `Count is #${countP2ToP1} (Mahendra falls on 4, 7, 10, 13, 16, 19, 22, 25).`,
      },
      streeDeergha: {
        present: streeDeerghaPresent,
        countFromP2ToP1: countP2ToP1,
        labelHi: streeDeerghaPresent ? 'स्त्री दीर्घ शुभ' : 'स्त्री दीर्घ सामान्य',
        labelEn: streeDeerghaPresent ? 'Stree Deergha Present' : 'Stree Deergha Short',
        noteHi: streeDeerghaPresent
          ? `नक्षत्र दूरी ${countP2ToP1} (≥१३) — दीर्घकालीन समृद्धि व स्थायित्व का संकेत।`
          : `नक्षत्र दूरी ${countP2ToP1} (<१३) — सामान्य संयोग; अन्य कूट प्रबल होने पर चिंता नहीं।`,
        noteEn: streeDeerghaPresent
          ? `Nakshatra span is ${countP2ToP1} (≥ 13) — supports sustained household prosperity.`
          : `Nakshatra span is ${countP2ToP1} (< 13) — neutral when core Ashtakoota is strong.`,
      },
      rajju: {
        sameGroup: sameRajju,
        group: p1.rajjuGroup,
        mitigatedByPhase: rajjuMitigatedByPhase,
        labelHi: !sameRajju
          ? `${p1.rajjuLabelHi} × ${p2.rajjuLabelHi} (शुभ)`
          : rajjuMitigatedByPhase
          ? `${p1.rajjuLabelHi} (आरोह-अवरोह परिहार)`
          : `समान ${p1.rajjuLabelHi} (दोष)`,
        labelEn: !sameRajju
          ? `${p1.rajjuLabelEn} × ${p2.rajjuLabelEn} (Clear)`
          : rajjuMitigatedByPhase
          ? `${p1.rajjuLabelEn} (Phase Mitigated)`
          : `Same ${p1.rajjuLabelEn} (Dosha)`,
      },
      vedha: {
        present: vedhaPresent,
        labelHi: vedhaPresent ? 'वेध युगल उपस्थित' : 'वेध मुक्त (शुभ)',
        labelEn: vedhaPresent ? 'Vedha Pair Active' : 'Vedha Free',
      },
    },
  };
}

export interface SuggestedNakshatraMatch {
  nakshatraIndex: number;
  bestPada: PadaNumber;
  nameHi: string;
  nameEn: string;
  rashiNameHi: string;
  rashiNameEn: string;
  score: number;
  activeHighCount: number;
  activeModerateCount: number;
  cancelledCount: number;
  mahendra: boolean;
}

export function findBestNakshatraMatches(
  person1NakshatraIndex: number,
  person1Pada: PadaNumber,
  limit: number = 6
): SuggestedNakshatraMatch[] {
  const candidates: SuggestedNakshatraMatch[] = [];

  for (let nak = 0; nak < 27; nak++) {
    let bestForNak: SuggestedNakshatraMatch | null = null;
    for (let pada = 1; pada <= 4; pada++) {
      const report = calculateNakshatraQuickMilan(
        { nakshatraIndex: person1NakshatraIndex, pada: person1Pada },
        { nakshatraIndex: nak, pada: pada as PadaNumber }
      );
      const item: SuggestedNakshatraMatch = {
        nakshatraIndex: nak,
        bestPada: pada as PadaNumber,
        nameHi: report.person2.nakshatraNameHi,
        nameEn: report.person2.nakshatraNameEn,
        rashiNameHi: report.person2.rashiNameHi,
        rashiNameEn: report.person2.rashiNameEn,
        score: report.totalObtained,
        activeHighCount: report.doshaSummary.activeHighCount,
        activeModerateCount: report.doshaSummary.activeModerateCount,
        cancelledCount: report.doshaSummary.cancelledCount,
        mahendra: report.extras.mahendra.present,
      };

      if (
        !bestForNak ||
        item.activeHighCount < bestForNak.activeHighCount ||
        (item.activeHighCount === bestForNak.activeHighCount &&
          item.score > bestForNak.score) ||
        (item.activeHighCount === bestForNak.activeHighCount &&
          item.score === bestForNak.score &&
          item.activeModerateCount < bestForNak.activeModerateCount)
      ) {
        bestForNak = item;
      }
    }
    if (bestForNak) candidates.push(bestForNak);
  }

  candidates.sort((a, b) => {
    if (a.activeHighCount !== b.activeHighCount) {
      return a.activeHighCount - b.activeHighCount;
    }
    if (b.score !== a.score) return b.score - a.score;
    if (a.activeModerateCount !== b.activeModerateCount) {
      return a.activeModerateCount - b.activeModerateCount;
    }
    return Number(b.mahendra) - Number(a.mahendra);
  });

  return candidates.slice(0, limit);
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function calculateNakshatraQuickMilan(
  ...args: Parameters<typeof calculateNakshatraQuickMilanCore>
): ReturnType<typeof calculateNakshatraQuickMilanCore> {
  return withPlain(attachQuickMilanPlain, calculateNakshatraQuickMilanCore(...args));
}
