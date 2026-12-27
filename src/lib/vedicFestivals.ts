import { isHidden } from '../data/unverifiedFeatures';
import { MIN, TIE_RULES, bhaiDoojDay, buildTithiSpans, diwaliDay, holikaDay, observedDay, shivaratriDay, vasantPanchamiDay, type Kaal, type TieRule, type ObservanceDay, type TithiSpan } from './observance';
import { CityLocation } from '../data/indianCities';
import { cityAtLocal, daysBetween } from './cityTime';
import {
  PanchangData,
  calculateVedicPanchang,
  formatTimeShortHi,
  lunarMonthAtMs,
  sunRashiHiAtMs,
  tithiNameHi,
} from './vedicPanchang';

export type FestivalCategory = 'festival' | 'vrata' | 'sankranti';

export interface UpcomingVedicEvent {
  id: string;
  date: Date;
  dateStrHi: string;
  dayNum: number;
  monthShortHi: string;
  weekdayHi: string;
  daysAhead: number; // 0 = selectedDate, 1 = tomorrow, ...
  relativeLabelHi: string;
  titleHi: string;
  category: FestivalCategory;
  categoryLabelHi: string;
  tithiFullHi: string;
  deityHi: string;
  descriptionHi: string;
  observanceNoteHi: string;
  sunriseHi: string;
  tithiEndHi: string | null;
  /** तिथि कब लगती और कब उतरती है (epoch ms); संक्रांति में नहीं */
  tithiSpan?: { start: number; end: number };
}

const ADHIK_EKADASHI: { krishna: [string, string]; shukla: [string, string] } = {
  krishna: ['परमा एकादशी', 'अधिक मास के कृष्ण पक्ष की एकादशी; भगवान विष्णु की आराधना, दान और संयम का व्रत।'],
  shukla: ['पद्मिनी एकादशी', 'अधिक मास के शुक्ल पक्ष की एकादशी; भगवान विष्णु की आराधना, दान और संयम का व्रत।'],
};

const EKADASHI_NAMES: Record<string, { krishna: [string, string]; shukla: [string, string] }> = {
  चैत्र: {
    krishna: [
      'पापमोचिनी एकादशी',
      'भगवान विष्णु के चतुर्भुज स्वरूप की आराधना का पावन व्रत, जो मानसिक ग्लानि से मुक्ति और आंतरिक शुद्धि प्रदान करता है।',
    ],
    shukla: [
      'कामदा एकादशी',
      'चैत्र शुक्ल पक्ष की यह पावन एकादशी सात्विक संकल्पों की पूर्ति, सद्बुद्धि और पारिवारिक कल्याण के लिए मनाई जाती है।',
    ],
  },
  वैशाख: {
    krishna: [
      'वरूथिनी एकादशी',
      'भगवान विष्णु के वामन अवतार को समर्पित व्रत; इस दिन संयम, स्वाध्याय और जल-अन्न दान का विशेष महत्व है।',
    ],
    shukla: [
      'मोहिनी एकादशी',
      'वैशाख शुक्ल एकादशी पर भगवान श्रीहरि के मोहिनी स्वरूप का स्मरण कर मोह-आसक्ति से ऊपर उठने का संकल्प लिया जाता है।',
    ],
  },
  ज्येष्ठ: {
    krishna: [
      'अपरा एकादशी',
      'असीम पुण्य और सद्गुणों की वृद्धि करने वाली एकादशी; इस दिन तुलसी अर्चना और विष्णु सहस्रनाम पाठ शुभ माना जाता है।',
    ],
    shukla: [
      'निर्जला एकादशी',
      'भीमसेनी एकादशी के नाम से प्रसिद्ध वर्ष की सर्वाधिक तपस्वी एकादशी, जिसमें जल दान और इंद्रिय संयम का अत्यंत महत्व है।',
    ],
  },
  आषाढ़: {
    krishna: [
      'योगिनी एकादशी',
      'उत्तम स्वास्थ्य, शरीर शुद्धि और आध्यात्मिक अनुशासन के लिए समर्पित पावन एकादशी व्रत।',
    ],
    shukla: [
      'देवशयनी एकादशी',
      'इस तिथि से चातुर्मास का आरंभ होता है, जो चार माह की आत्म-साधना, सत्संग और सात्विक जीवनशैली का प्रतीक है।',
    ],
  },
  श्रावण: {
    krishna: [
      'कामिका एकादशी',
      'चातुर्मास की प्रथम एकादशी; इस दिन श्रीहरि को तुलसी दल और दीप अर्पित करना अत्यंत कल्याणकारी माना गया है।',
    ],
    shukla: [
      'श्रावण पुत्रदा एकादशी',
      'संतान के उत्तम संस्कार, दीर्घायु और परिवार में सुख-शांति की कामना हेतु रखा जाने वाला पावन वैष्णव व्रत।',
    ],
  },
  भाद्रपद: {
    krishna: [
      'अजा एकादशी',
      'सत्यनिष्ठा और धैर्य की प्रेरणा देने वाला व्रत, जिसकी कथा सत्यवादी राजा हरिश्चंद्र की साधना से जुड़ी है।',
    ],
    shukla: [
      'परिवर्तिनी एकादशी',
      'पद्मा या जलझूलनी एकादशी भी कहलाती है; यह भगवान वामन की उपासना और सात्विक परिवर्तन का पावन अवसर है।',
    ],
  },
  आश्विन: {
    krishna: [
      'इन्दिरा एकादशी',
      'पितृपक्ष में आने वाली यह पावन एकादशी पूर्वजों के प्रति कृतज्ञता, तर्पण और विष्णु स्मरण को समर्पित है।',
    ],
    shukla: [
      'पापांकुशा एकादशी',
      'भगवान पद्मनाभ की आराधना का व्रत, जो मन की नकारात्मक प्रवृत्तियों पर संयम और सन्मार्ग पर चलने की शक्ति देता है।',
    ],
  },
  कार्तिक: {
    krishna: [
      'रमा एकादशी',
      'दीपावली से पूर्व आने वाली माँ लक्ष्मी (रमा) एवं भगवान विष्णु को समर्पित अत्यंत मंगलकारी एकादशी।',
    ],
    shukla: [
      'देवउठनी एकादशी (प्रबोधिनी)',
      'चातुर्मास के समापन और मांगलिक कार्यों के पुनः शुभारंभ का पावन पर्व; इस दिन तुलसी शालिग्राम विवाह परंपरा प्रचलित है।',
    ],
  },
  मार्गशीर्ष: {
    krishna: [
      'उत्पन्ना एकादशी',
      'देवी एकादशी के प्राकट्य की तिथि; एकादशी व्रत का वार्षिक नियम आरंभ करने के लिए इसे अत्यंत शुभ माना जाता है।',
    ],
    shukla: [
      'मोक्षदा एकादशी एवं गीता जयंती',
      'कुरुक्षेत्र में श्रीकृष्ण द्वारा अर्जुन को श्रीमद्भगवद्गीता का दिव्य उपदेश देने की पावन तिथि और आत्म-कल्याण का व्रत।',
    ],
  },
  पौष: {
    krishna: [
      'सफला एकादशी',
      'भगवान नारायण की कृपा से शुभ कार्यों में सफलता, धैर्य और सात्विक प्रगति के लिए रखा जाने वाला पावन व्रत।',
    ],
    shukla: [
      'पौष पुत्रदा एकादशी',
      'परिवार की उन्नति, संतति के कल्याण और सद्भाव के लिए भगवान विष्णु की उपासना का पावन दिन।',
    ],
  },
  माघ: {
    krishna: [
      'षटतिला एकादशी',
      'शीत ऋतु में तिल के छह प्रकार के सात्विक उपयोग (स्नान, उबटन, तर्पण, हवन, भोजन व दान) और विष्णु पूजन का पर्व।',
    ],
    shukla: [
      'जया एकादशी',
      'माघ मास के शुक्ल पक्ष की यह एकादशी मानसिक निर्मलता, साहस और श्रीहरि भक्ति का पावन संदेश देती है।',
    ],
  },
  फाल्गुन: {
    krishna: [
      'विजया एकादशी',
      'कठिन परिस्थितियों में धैर्य और धर्मसम्मत विजय की प्रेरणा देने वाला व्रत, जिसे श्रीराम द्वारा पूजित माना गया है।',
    ],
    shukla: [
      'आमलकी एकादशी',
      'आँवले के वृक्ष और भगवान विष्णु की पूजा को समर्पित पावन पर्व, जो स्वास्थ्य और सद्भाव का प्रतीक है।',
    ],
  },
};

interface MajorFestivalSpec {
  titleHi: string;
  category: FestivalCategory;
  deityHi: string;
  descriptionHi: string;
  observanceNoteHi: string;
}

/**
 * Key format: `${purnimantaMonthHi}|${isShukla ? 'S' : 'K'}|${tithiMod15}`
 * where tithiMod15 is 1..15 (15 = Purnima for Shukla, 15 = Amavasya for Krishna)
 */
const MAJOR_LUNAR_FESTIVALS: Record<string, MajorFestivalSpec> = {
  // चैत्र
  'चैत्र|K|1': {
    titleHi: 'होली (धुलेंडी / रंगोत्सव)',
    category: 'festival',
    deityHi: 'भगवान श्रीकृष्ण एवं वसंत प्रकृति',
    descriptionHi:
      'वसंत ऋतु के स्वागत, आपसी प्रेम, क्षमा और सामाजिक सौहार्द का उल्लासमय भारतीय महापर्व।',
    observanceNoteHi: 'प्राकृतिक रंगों से प्रेमपूर्वक उत्सव मनाएँ और बड़ों का आशीर्वाद लें।',
  },
  'चैत्र|K|8': {
    titleHi: 'शीतला अष्टमी (बसौड़ा)',
    category: 'festival',
    deityHi: 'माँ शीतला',
    descriptionHi:
      'ऋतु परिवर्तन के समय आरोग्य, स्वच्छता और संक्रामक रोगों से रक्षा की कामना का पारंपरिक पर्व।',
    observanceNoteHi: 'शीतल, सादा भोजन ग्रहण करें और घर-परिवेश की स्वच्छता पर ध्यान दें।',
  },
  'चैत्र|S|1': {
    titleHi: 'चैत्र नवरात्रि आरंभ एवं विक्रम नवसंवत्सर',
    category: 'festival',
    deityHi: 'माँ दुर्गा एवं सृष्टि कर्ता ब्रह्मा जी',
    descriptionHi:
      'हिंदू नववर्ष (विक्रम संवत्) का प्रथम दिन तथा नौ दिवसीय वासंतिक शक्ति साधना एवं कलश स्थापना का शुभारंभ।',
    observanceNoteHi: 'प्रातः शुभ मुहूर्त में कलश स्थापना करें और नीम की कोमल पत्तियाँ व मिश्री ग्रहण करें।',
  },
  'चैत्र|S|3': {
    titleHi: 'गणगौर तीज एवं मत्स्य जयंती',
    category: 'festival',
    deityHi: 'भगवान शिव एवं माँ पार्वती',
    descriptionHi:
      'अखंड सौभाग्य, दांपत्य सौहार्द और प्रकृति के सृजन की उपासना का पारंपरिक उत्सव।',
    observanceNoteHi: 'शिव-पार्वती का संयुक्त पूजन कर परिवार में प्रेम व समृद्धि की कामना करें।',
  },
  'चैत्र|S|9': {
    titleHi: 'श्री राम नवमी',
    category: 'festival',
    deityHi: 'मर्यादा पुरुषोत्तम भगवान श्रीराम',
    descriptionHi:
      'चैत्र नवरात्रि की पूर्णाहुति और मर्यादा, सत्य तथा धर्म के आदर्श भगवान श्रीराम के प्राकट्य का महापर्व।',
    observanceNoteHi: 'मध्याह्न (अभिजित वेला) में श्रीराम स्तुति, रामचरितमानस पाठ और सात्विक दान करें।',
  },
  'चैत्र|S|15': {
    titleHi: 'श्री हनुमान जयंती एवं चैत्र पूर्णिमा',
    category: 'festival',
    deityHi: 'संकटमोचन श्री हनुमान जी',
    descriptionHi:
      'भक्ति, निष्काम सेवा, साहस और आत्मबल के प्रतीक श्री हनुमान जी का जन्मोत्सव एवं पावन चैत्र पूर्णिमा।',
    observanceNoteHi: 'सुंदरकांड या हनुमान चालीसा का शांत पाठ करें और सिंदूर-चमेली अर्पित करें।',
  },

  // वैशाख
  'वैशाख|S|3': {
    titleHi: 'अक्षय तृतीया एवं परशुराम जयंती',
    category: 'festival',
    deityHi: 'भगवान विष्णु एवं माँ लक्ष्मी',
    descriptionHi:
      'स्वयंसिद्ध अबूझ मुहूर्त का पावन पर्व; इस दिन किया गया दान, जप, विद्या आरंभ और शुभ कार्य अक्षय फल देता है।',
    observanceNoteHi: 'शीतल जल, सत्तू या अन्न का दान करें और दीर्घकालिक शुभ कार्यों का आरंभ करें।',
  },
  'वैशाख|S|7': {
    titleHi: 'गंगा सप्तमी',
    category: 'festival',
    deityHi: 'माँ गंगा',
    descriptionHi:
      'पावन नदी माँ गंगा के पुनर्जन्म व पृथ्वी पर पूजन की स्मृति में मनाया जाने वाला जल-संरक्षण व शुद्धि पर्व।',
    observanceNoteHi: 'स्नान जल में गंगाजल की कुछ बूँदें मिलाकर माँ गंगा का कृतज्ञ स्मरण करें।',
  },
  'वैशाख|S|14': {
    titleHi: 'श्री नृसिंह जयंती',
    category: 'festival',
    deityHi: 'भगवान नृसिंह (विष्णु अवतार)',
    descriptionHi:
      'भक्त प्रह्लाद की रक्षा और धर्म की स्थापना हेतु भगवान विष्णु के नृसिंह अवतार के प्राकट्य का पावन दिन।',
    observanceNoteHi: 'संध्या समय भगवान विष्णु का ध्यान कर निर्भयता और सत्यनिष्ठा की प्रार्थना करें।',
  },
  'वैशाख|S|15': {
    titleHi: 'बुद्ध पूर्णिमा एवं वैशाख पूर्णिमा',
    category: 'festival',
    deityHi: 'भगवान बुद्ध एवं श्रीहरि विष्णु',
    descriptionHi:
      'करुणा, अहिंसा और आत्मज्ञान का संदेश देने वाले भगवान गौतम बुद्ध के जन्म, बोधि व महापरिनिर्वाण का त्रिसंयोग पर्व।',
    observanceNoteHi: 'ध्यान, मौन चिंतन और जरूरतमंदों को जल व भोजन दान का अभ्यास करें।',
  },

  // ज्येष्ठ
  'ज्येष्ठ|K|15': {
    titleHi: 'वट सावित्री व्रत एवं शनि जयंती',
    category: 'festival',
    deityHi: 'वट वृक्ष (त्रिदेव) एवं शनि देव',
    descriptionHi:
      'सती सावित्री के संकल्प बल, दीर्घायु और वट वृक्ष के संरक्षण का पर्व तथा न्याय के देवता शनि देव की जयंती।',
    observanceNoteHi: 'वट वृक्ष में जल अर्पित कर परिक्रमा करें और सायं तिल के तेल का दीप जलाएँ।',
  },
  'ज्येष्ठ|S|10': {
    titleHi: 'गंगा दशहरा',
    category: 'festival',
    deityHi: 'माँ भागीरथी गंगा',
    descriptionHi:
      'भगीरथ की तपस्या से माँ गंगा के स्वर्ग से पृथ्वी पर अवतरण का पावन महापर्व, जो दस प्रकार के दोषों की शुद्धि का प्रतीक है।',
    observanceNoteHi: 'पवित्र स्नान, जल संरक्षण का संकल्प और शरबत या शीतल जल का दान करें।',
  },

  // आषाढ़
  'आषाढ़|S|2': {
    titleHi: 'श्री जगन्नाथ रथ यात्रा',
    category: 'festival',
    deityHi: 'भगवान जगन्नाथ, बलभद्र एवं सुभद्रा',
    descriptionHi:
      'लोकमंगल, समरसता और भक्ति का भव्य उत्सव, जिसमें भगवान जगन्नाथ भक्तों के मध्य विराजमान होकर यात्रा करते हैं।',
    observanceNoteHi: 'भगवान विष्णु के नाम का संकीर्तन करें और सेवा-भाव से दिन व्यतीत करें।',
  },
  'आषाढ़|S|15': {
    titleHi: 'गुरु पूर्णिमा (व्यास पूर्णिमा)',
    category: 'festival',
    deityHi: 'महर्षि वेदव्यास एवं गुरु परंपरा',
    descriptionHi:
      'चारों वेदों के संकलक महर्षि वेदव्यास की जयंती और जीवन को दिशा देने वाले आचार्यों व गुरुओं के प्रति कृतज्ञता का महापर्व।',
    observanceNoteHi: 'अपने गुरुजनों और माता-पिता को नमन करें तथा स्वाध्याय का संकल्प लें।',
  },

  // श्रावण
  'श्रावण|K|15': {
    titleHi: 'हरियाली अमावस्या',
    category: 'festival',
    deityHi: 'प्रकृति, वृक्ष देव एवं पितृ गण',
    descriptionHi:
      'वर्षा ऋतु में हरियाली के सम्मान, वृक्षारोपण और पूर्वजों के तर्पण को समर्पित पावन अमावस्या।',
    observanceNoteHi: 'कम से कम एक पौधा अवश्य लगाएँ और पितृ स्मरण में अन्न दान करें।',
  },
  'श्रावण|S|3': {
    titleHi: 'हरियाली तीज',
    category: 'festival',
    deityHi: 'भगवान शिव एवं माँ पार्वती',
    descriptionHi:
      'श्रावण मास के सौंदर्य, शिव-पार्वती के पुनर्मिलन और पारिवारिक हर्षोल्लास का पारंपरिक पर्व।',
    observanceNoteHi: 'शिव-पार्वती की शांत आराधना करें और प्रकृति की हरियाली का उत्सव मनाएँ।',
  },
  'श्रावण|S|5': {
    titleHi: 'नाग पंचमी',
    category: 'festival',
    deityHi: 'नाग देवता एवं भगवान शिव',
    descriptionHi:
      'प्रकृति व पारिस्थितिकी संतुलन में जीव-जंतुओं के प्रति करुणा और सह-अस्तित्व के सम्मान का वैदिक पर्व।',
    observanceNoteHi: 'जीवों के प्रति अहिंसा का संकल्प लें और शिव जी का जलाभिषेक करें।',
  },
  'श्रावण|S|15': {
    titleHi: 'रक्षाबंधन एवं श्रावणी पूर्णिमा',
    category: 'festival',
    deityHi: 'वैदिक ऋषि परंपरा एवं पारिवारिक बंधन',
    descriptionHi:
      'भाई-बहन के अटूट स्नेह, रक्षा-संकल्प और वेदाध्ययन के आरंभ (उपाकर्म) का पावन महापर्व।',
    observanceNoteHi: 'भद्रा रहित शुभ मुहूर्त में रक्षासूत्र बाँधें और मधुर वचनों से संबंध सुदृढ़ करें।',
  },

  // भाद्रपद
  'भाद्रपद|K|8': {
    titleHi: 'श्रीकृष्ण जन्माष्टमी',
    category: 'festival',
    deityHi: 'योगेश्वर भगवान श्रीकृष्ण',
    descriptionHi:
      'धर्म, प्रेम और निष्काम कर्मयोग के प्रणेता भगवान श्रीकृष्ण के अर्धरात्रि प्राकट्य का पावन महापर्व।',
    observanceNoteHi: 'दिन में सात्विक उपवास व गीता पाठ करें तथा निशिता काल (मध्यरात्रि) में श्रीकृष्ण पूजन करें।',
  },
  'भाद्रपद|S|3': {
    titleHi: 'हरतालिका तीज',
    category: 'vrata',
    deityHi: 'भगवान शिव एवं माँ पार्वती',
    descriptionHi:
      'माँ पार्वती की निष्ठा व तपस्या की स्मृति में दांपत्य सौहार्द और अखंड सौभाग्य हेतु रखा जाने वाला पावन व्रत।',
    observanceNoteHi: 'प्रदोष काल में पार्थिव शिव-पार्वती की पूजा और शांत स्तुति करें।',
  },
  'भाद्रपद|S|4': {
    titleHi: 'श्री गणेश चतुर्थी (गणेशोत्सव आरंभ)',
    category: 'festival',
    deityHi: 'विघ्नहर्ता भगवान श्री गणेश',
    descriptionHi:
      'बुद्धि, विवेक और मंगल के अधिपति भगवान श्री गणेश के जन्मोत्सव एवं दस दिवसीय गणेशोत्सव का शुभारंभ।',
    observanceNoteHi: 'मध्याह्न शुभ मुहूर्त में मिट्टी के गणेश की स्थापना कर दूर्वा व मोदक अर्पित करें।',
  },
  'भाद्रपद|S|5': {
    titleHi: 'ऋषि पंचमी',
    category: 'vrata',
    deityHi: 'सप्तर्षि (कश्यप, अत्रि, भारद्वाज, विश्वामित्र, गौतम, जमदग्नि, वसिष्ठ)',
    descriptionHi:
      'भारतीय ज्ञान परंपरा के संवाहक सप्तर्षियों के प्रति श्रद्धा और आत्म-शुद्धि को समर्पित पावन तिथि।',
    observanceNoteHi: 'सप्तर्षियों का स्मरण करें और सात्विक आचरण व स्वाध्याय का नियम निभाएँ।',
  },
  'भाद्रपद|S|8': {
    titleHi: 'श्री राधा अष्टमी',
    category: 'festival',
    deityHi: 'किशोरी श्री राधा रानी',
    descriptionHi:
      'निःस्वार्थ भक्ति, करुणा और दिव्य प्रेम की अधिष्ठात्री श्री राधा रानी के प्राकट्य का मंगल उत्सव।',
    observanceNoteHi: 'मध्याह्न काल में राधा-कृष्ण का स्मरण और संकीर्तन करें।',
  },
  'भाद्रपद|S|14': {
    titleHi: 'अनंत चतुर्दशी',
    category: 'festival',
    deityHi: 'भगवान अनंत विष्णु एवं श्री गणेश',
    descriptionHi:
      'भगवान विष्णु के अनंत स्वरूप की उपासना और दस दिवसीय गणेशोत्सव के श्रद्धापूर्ण समापन का पर्व।',
    observanceNoteHi: 'अनंत सूत्र का पूजन करें और पर्यावरण-अनुकूल रीति से गणेश विसर्जन करें।',
  },

  // आश्विन
  'आश्विन|K|15': {
    titleHi: 'सर्वपितृ अमावस्या (पितृ विसर्जन)',
    category: 'festival',
    deityHi: 'पितृ गण',
    descriptionHi:
      'सोलह दिवसीय पितृपक्ष का समापन दिवस, जब सभी ज्ञात-अज्ञात पूर्वजों के प्रति कृतज्ञता व तर्पण अर्पित किया जाता है।',
    observanceNoteHi: 'मध्याह्न में पितृ स्मरण, अन्न-जल दान और सायं दक्षिण दिशा में दीप प्रज्वलन करें।',
  },
  'आश्विन|S|1': {
    titleHi: 'शारदीय नवरात्रि आरंभ (घटस्थापना)',
    category: 'festival',
    deityHi: 'माँ शैलपुत्री एवं आदिशक्ति दुर्गा',
    descriptionHi:
      'शरद ऋतु में नौ दिवसीय आदिशक्ति माँ दुर्गा की उपासना, सात्विक साधना और आत्मिक जागरण का महापर्व।',
    observanceNoteHi: 'प्रातः शुभ मुहूर्त या अभिजित वेला में घटस्थापना और देवी स्तुति आरंभ करें।',
  },
  'आश्विन|S|8': {
    titleHi: 'दुर्गा महाष्टमी',
    category: 'festival',
    deityHi: 'माँ महागौरी',
    descriptionHi:
      'शारदीय नवरात्रि का आठवाँ पावन दिवस; माँ महागौरी की आराधना, संधि पूजा और कन्या पूजन का विशेष महत्व है।',
    observanceNoteHi: 'माँ दुर्गा की आरती, शांत हवन और बालिकाओं का सम्मानपूर्वक आतिथ्य करें।',
  },
  'आश्विन|S|9': {
    titleHi: 'महानवमी (नवरात्रि पूर्णाहुति)',
    category: 'festival',
    deityHi: 'माँ सिद्धिदात्री',
    descriptionHi:
      'नवरात्रि साधना के नौवें दिन माँ सिद्धिदात्री की आराधना एवं ज्ञान, कौशल व उपकरणों के सम्मान का पर्व।',
    observanceNoteHi: 'नवरात्रि हवन-पूर्णाहुति करें और अपने कर्म-साधनों व पुस्तकों का सम्मान करें।',
  },
  'आश्विन|S|10': {
    titleHi: 'विजयदशमी (दशहरा)',
    category: 'festival',
    deityHi: 'भगवान श्रीराम एवं माँ अपराजिता',
    descriptionHi:
      'असत्य पर सत्य, अहंकार पर विनम्रता और अधर्म पर धर्म की शाश्वत विजय का स्वयंसिद्ध महापर्व।',
    observanceNoteHi: 'विजय मुहूर्त में शमी वृक्ष का पूजन करें और भीतर के किसी एक दोष को त्यागने का संकल्प लें।',
  },
  'आश्विन|S|15': {
    titleHi: 'शरद पूर्णिमा (कोजागरी पूर्णिमा)',
    category: 'festival',
    deityHi: 'चन्द्र देव एवं माँ लक्ष्मी',
    descriptionHi:
      'वर्ष की सबसे उज्ज्वल और शीतल पूर्णिमा, जब पूर्ण चन्द्र की सोलह कलाओं का प्रकाश आरोग्य और शांति प्रदान करता है।',
    observanceNoteHi: 'रात्रि में चन्द्र किरणों के नीचे रखी सात्विक खीर अगले प्रातः प्रसाद रूप में ग्रहण करें।',
  },

  // कार्तिक
  'कार्तिक|K|4': {
    titleHi: 'करवा चौथ एवं संकष्टी चतुर्थी',
    category: 'vrata',
    deityHi: 'माँ पार्वती, भगवान शिव एवं श्री गणेश',
    descriptionHi:
      'दांपत्य प्रेम, विश्वास और जीवनसाथी के दीर्घायु व मंगल की कामना से रखा जाने वाला पावन व्रत।',
    observanceNoteHi: 'रात्रि में चन्द्रोदय के पश्चात चन्द्र देव को अर्घ्य देकर व्रत का पारण करें।',
  },
  'कार्तिक|K|13': {
    titleHi: 'धनतेरस (धन्वंतरि जयंती)',
    category: 'festival',
    deityHi: 'आयुर्वेद के जनक भगवान धन्वंतरि एवं कुबेर',
    descriptionHi:
      'पाँच दिवसीय दीपोत्सव का प्रथम दिन, जो उत्तम स्वास्थ्य (आयुर्वेद), स्वच्छता और सात्विक समृद्धि का प्रतीक है।',
    observanceNoteHi: 'प्रदोष काल में भगवान धन्वंतरि का स्मरण करें और घर के बाहर यम दीप प्रज्वलित करें।',
  },
  'कार्तिक|K|14': {
    titleHi: 'नरक चतुर्दशी (छोटी दीपावली)',
    category: 'festival',
    deityHi: 'भगवान श्रीकृष्ण एवं श्री हनुमान जी',
    descriptionHi:
      'आलस्य व नकारात्मकता के अंत तथा आंतरिक प्रकाश के स्वागत का पर्व; प्रातः अभ्यंग स्नान की परंपरा है।',
    observanceNoteHi: 'सूर्योदय से पूर्व तिल के तेल से अभ्यंग स्नान कर सायं चौमुखी दीप जलाएँ।',
  },
  'कार्तिक|K|15': {
    titleHi: 'दीपावली (महालक्ष्मी पूजन)',
    category: 'festival',
    deityHi: 'माँ महालक्ष्मी एवं भगवान श्री गणेश',
    descriptionHi:
      'अंधकार पर प्रकाश और अज्ञान पर ज्ञान की विजय का महापर्व — श्रीराम के अयोध्या आगमन एवं लक्ष्मी-गणेश पूजन का उत्सव।',
    observanceNoteHi: 'प्रदोष व स्थिर लग्न में शांत भाव से लक्ष्मी-गणेश पूजन कर मिट्टी के दीप जलाएँ।',
  },
  'कार्तिक|S|1': {
    titleHi: 'गोवर्धन पूजा एवं अन्नकूट',
    category: 'festival',
    deityHi: 'भगवान श्रीकृष्ण एवं गिरिराज गोवर्धन',
    descriptionHi:
      'प्रकृति, पर्वत, गौ-वंश और अन्नदाता धरती के प्रति कृतज्ञता व्यक्त करने का लोकमंगलकारी पर्व।',
    observanceNoteHi: 'अन्न के सम्मान का संकल्प लें और ताज़े व्यंजनों का अन्नकूट प्रसाद अर्पित करें।',
  },
  'कार्तिक|S|2': {
    titleHi: 'भाई दूज (यम द्वितीया)',
    category: 'festival',
    deityHi: 'यमराज एवं माँ यमुना',
    descriptionHi:
      'दीपोत्सव के समापन पर भाई-बहन के स्नेह, दीर्घायु और पारिवारिक सद्भाव का पावन उत्सव।',
    observanceNoteHi: 'अपराह्न के शुभ समय में तिलक व पारिवारिक मिलन का आयोजन करें।',
  },
  'कार्तिक|S|6': {
    titleHi: 'सूर्य षष्ठी (छठ महापर्व)',
    category: 'festival',
    deityHi: 'भगवान भास्कर (सूर्य देव) एवं छठी मैया',
    descriptionHi:
      'प्रत्यक्ष देव सूर्य के अस्त और उदय दोनों रूपों को समान श्रद्धा से अर्घ्य देने वाला लोक-आस्था और स्वच्छता का महापर्व।',
    observanceNoteHi: 'सूर्यास्त पर अस्ताचलगामी सूर्य और अगले प्रातः उदीयमान सूर्य को अर्घ्य अर्पित करें।',
  },
  'कार्तिक|S|15': {
    titleHi: 'कार्तिक पूर्णिमा एवं देव दीपावली',
    category: 'festival',
    deityHi: 'भगवान शिव, श्रीहरि एवं गुरु नानक देव जी',
    descriptionHi:
      'पवित्र स्नान, दीपदान और प्रकाश पर्व (गुरु नानक जयंती) का महासंगम; काशी के घाटों पर देव दीपावली मनाई जाती है।',
    observanceNoteHi: 'प्रातः पवित्र स्नान व दान करें तथा संध्या में तुलसी व जलाशय के पास दीपदान करें।',
  },

  // मार्गशीर्ष
  'मार्गशीर्ष|K|8': {
    titleHi: 'काल भैरव जयंती',
    category: 'festival',
    deityHi: 'श्री काल भैरव (शिव स्वरूप)',
    descriptionHi:
      'समय (काल) के अनुशासन, धर्म की रक्षा और निर्भयता के अधिपति श्री काल भैरव के प्राकट्य की पावन तिथि।',
    observanceNoteHi: 'सायं भगवान शिव व भैरव का स्मरण करें तथा मूक जीवों को भोजन दें।',
  },
  'मार्गशीर्ष|S|5': {
    titleHi: 'विवाह पंचमी',
    category: 'festival',
    deityHi: 'प्रभु श्रीराम एवं माता सीता',
    descriptionHi:
      'जनकपुर में प्रभु श्रीराम और माता जानकी के पावन विवाह की स्मृति में समर्पित आदर्श गृहस्थ धर्म का उत्सव।',
    observanceNoteHi: 'रामचरितमानस के बालकांड का पाठ करें और परिवार में मर्यादा व प्रेम बढ़ाएँ।',
  },
  'मार्गशीर्ष|S|15': {
    titleHi: 'मार्गशीर्ष पूर्णिमा एवं दत्तात्रेय जयंती',
    category: 'festival',
    deityHi: 'भगवान दत्तात्रेय एवं चन्द्र देव',
    descriptionHi:
      'त्रिदेव के समन्वित स्वरूप भगवान दत्तात्रेय का प्राकट्य दिवस तथा अगहन मास की पावन स्नान-दान पूर्णिमा।',
    observanceNoteHi: 'प्रकृति से सीखने वाले गुरु-तत्व का स्मरण करें और यथाशक्ति अन्न-वस्त्र दान करें।',
  },

  // पौष
  'पौष|S|15': {
    titleHi: 'पौष पूर्णिमा (माघ स्नान आरंभ)',
    category: 'festival',
    deityHi: 'भगवान सूर्य एवं श्रीहरि विष्णु',
    descriptionHi:
      'सूर्य-चन्द्र के पावन संगम की पौष पूर्णिमा, जिससे प्रयागराज व पवित्र नदियों में कल्पवास एवं माघ स्नान आरंभ होता है।',
    observanceNoteHi: 'प्रातः सूर्य अर्घ्य, पवित्र स्नान और ऊनी वस्त्र या तिल-गुड़ का दान करें।',
  },

  // माघ
  'माघ|K|15': {
    titleHi: 'मौनी अमावस्या (माघी अमावस्या)',
    category: 'festival',
    deityHi: 'पितृ गण एवं मुनि परंपरा',
    descriptionHi:
      'आंतरिक मौन, संयम, पवित्र स्नान और पितृ तर्पण के लिए वर्ष की सर्वाधिक पुण्यदायी अमावस्या।',
    observanceNoteHi: 'प्रातः कुछ समय मौन साधना का अभ्यास करें और तिल, कंबल या अन्न का दान करें।',
  },
  'माघ|S|5': {
    titleHi: 'बसंत पंचमी (सरस्वती पूजा)',
    category: 'festival',
    deityHi: 'विद्या की देवी माँ सरस्वती',
    descriptionHi:
      'वसंत ऋतु के आगमन और विद्या, संगीत, कला व विवेक की अधिष्ठात्री माँ सरस्वती के पूजन का अबूझ शुभ पर्व।',
    observanceNoteHi: 'पीले वस्त्र या पुष्प अर्पित कर पुस्तक, लेखनी व वाद्य यंत्रों का पूजन करें।',
  },
  'माघ|S|7': {
    titleHi: 'रथ सप्तमी (सूर्य जयंती)',
    category: 'festival',
    deityHi: 'भगवान सूर्य नारायण',
    descriptionHi:
      'सूर्य देव के सात अश्वों वाले रथ के उत्तर दिशा में गतिशील होने का आरोग्य व तेज-प्रदायक महापर्व।',
    observanceNoteHi: 'सूर्योदय के समय सूर्य नमस्कार और आदित्य हृदय स्तोत्र का पाठ करें।',
  },
  'माघ|S|15': {
    titleHi: 'माघ पूर्णिमा (संत रविदास जयंती)',
    category: 'festival',
    deityHi: 'भगवान विष्णु एवं संत शिरोमणि रविदास',
    descriptionHi:
      'माघ मास के एक माह के कल्पवास एवं स्नान-दान अनुष्ठान की पूर्णाहुति तथा समरसता के संत रविदास की जयंती।',
    observanceNoteHi: 'स्नान-दान के साथ मन की शुद्धता ("मन चंगा तो कठौती में गंगा") का चिंतन करें।',
  },

  // फाल्गुन
  'फाल्गुन|K|14': {
    titleHi: 'महाशिवरात्रि',
    category: 'festival',
    deityHi: 'देवाधिदेव भगवान शिव एवं माँ पार्वती',
    descriptionHi:
      'शिव-शक्ति के मिलन और आत्म-जागरण की महा-रात्रि; चार प्रहर की शांत शिव आराधना व ध्यान का महापर्व।',
    observanceNoteHi: 'बेलपत्र व शुद्ध जल से शिव अभिषेक करें तथा निशिता काल में "ॐ नमः शिवाय" का ध्यान करें।',
  },
  'फाल्गुन|S|15': {
    titleHi: 'होलिका दहन एवं फाल्गुन पूर्णिमा',
    category: 'festival',
    deityHi: 'अग्नि देव एवं भक्त प्रह्लाद की भक्ति',
    descriptionHi:
      'नकारात्मकता व अहंकार के दहन और भक्ति की अडिग आस्था की विजय का पावन पर्व।',
    observanceNoteHi: 'प्रदोष काल में भद्रा रहित शुभ मुहूर्त में होलिका पूजन और अग्नि प्रदक्षिणा करें।',
  },
};

const SANKRANTI_META: Record<string, { titleHi: string; descHi: string; tipHi: string }> = {
  मेष: {
    titleHi: 'मेष संक्रांति (सौर नववर्ष / वैशाखी)',
    descHi: 'सूर्य देव के निरयण मेष राशि में प्रवेश का पावन दिन, जो सौर नववर्ष और फसल उत्सव का प्रतीक है।',
    tipHi: 'प्रातः सूर्य अर्घ्य दें और सत्तू, जल व मौसमी फलों का दान करें।',
  },
  वृषभ: {
    titleHi: 'वृषभ संक्रांति',
    descHi: 'सूर्य के वृषभ राशि में संचरण का दिवस; इसे कृषि, स्थिरता और गौ-सेवा के लिए पुण्यदायी माना गया है।',
    tipHi: 'शीतल जल व अन्न का दान करें और प्रातः सूर्य वंदन करें।',
  },
  मिथुन: {
    titleHi: 'मिथुन संक्रांति',
    descHi: 'सूर्य का मिथुन राशि में गोचर, जो वर्षा ऋतु के आगमन और प्रकृति के नवसृजन का संकेत देता है।',
    tipHi: 'धरती माता के प्रति कृतज्ञता व्यक्त करें और सात्विक दान करें।',
  },
  कर्क: {
    titleHi: 'कर्क संक्रांति (दक्षिणायन संक्रांति)',
    descHi: 'सूर्य देव का कर्क राशि में प्रवेश — वैदिक परंपरा में इसे आध्यात्मिक साधना व संयम के काल का द्वार माना जाता है।',
    tipHi: 'स्नान के बाद भगवान विष्णु और सूर्य देव का ध्यान कर वस्त्र या अन्न दान करें।',
  },
  सिंह: {
    titleHi: 'सिंह संक्रांति',
    descHi: 'सूर्य देव का अपनी स्वराशि सिंह में तेजस्वी प्रवेश; यह आत्मविश्वास और आरोग्य के लिए विशेष शुभ संक्रांति है।',
    tipHi: 'सूर्योदय पर तांबे के पात्र से अर्घ्य दें और आदित्य स्तोत्र का पाठ करें।',
  },
  कन्या: {
    titleHi: 'कन्या संक्रांति (विश्वकर्मा पूजन परंपरा)',
    descHi: 'सूर्य के कन्या राशि में प्रवेश का दिन, जो शिल्प, सृजनशीलता और कर्म-कौशल के सम्मान से जुड़ा है।',
    tipHi: 'अपने कार्य-उपकरणों की स्वच्छता व सम्मान करें तथा सूर्य उपासना करें।',
  },
  तुला: {
    titleHi: 'तुला संक्रांति',
    descHi: 'सूर्य का तुला राशि में गोचर; जीवन में संतुलन, न्याय और शरद ऋतु के स्वागत का पुण्यकाल।',
    tipHi: 'अन्न व दीप दान करें और प्रातःकालीन ध्यान का अभ्यास करें।',
  },
  वृश्चिक: {
    titleHi: 'वृश्चिक संक्रांति',
    descHi: 'सूर्य देव के वृश्चिक राशि में संचरण का दिन, जो आत्मनिरीक्षण और पितृ-तर्पण हेतु पुण्यदायी माना गया है।',
    tipHi: 'सूर्य अर्घ्य दें और जरूरतमंदों को गर्म वस्त्र या भोजन का योगदान दें।',
  },
  धनु: {
    titleHi: 'धनु संक्रांति (खरमास आरंभ)',
    descHi: 'सूर्य देव का गुरु की राशि धनु में प्रवेश; इस माह में मांगलिक उत्सव के स्थान पर भक्ति व स्वाध्याय का विशेष महत्व है।',
    tipHi: 'प्रातः भगवान विष्णु और सूर्य देव की आराधना तथा गीता-स्वाध्याय करें।',
  },
  मकर: {
    titleHi: 'मकर संक्रांति (उत्तरायण महापर्व)',
    descHi: 'सूर्य देव के मकर राशि में प्रवेश और उत्तरायण पुण्यकाल का महान भारतीय पर्व — प्रकाश, ऊर्जा और दान का उत्सव।',
    tipHi: 'पवित्र स्नान के पश्चात तिल-गुड़, खिचड़ी और ऊनी वस्त्रों का दान करें।',
  },
  कुम्भ: {
    titleHi: 'कुम्भ संक्रांति',
    descHi: 'सूर्य का कुम्भ राशि में प्रवेश; तीर्थ स्नान, सेवा और सामाजिक सद्भाव के लिए अत्यंत शुभ पुण्यकाल।',
    tipHi: 'प्रातः सूर्य को अर्घ्य दें और अन्न व जल का दान करें।',
  },
  मीन: {
    titleHi: 'मीन संक्रांति',
    descHi: 'सूर्य देव का मीन राशि में संचरण — सौर वर्ष के अंतिम माह में भक्ति, दान और आत्म-शुद्धि का पुण्यकाल।',
    tipHi: 'सूर्य वंदन करें और शांति व स्वाध्याय के साथ दिन व्यतीत करें।',
  },
};

function getPradoshName(weekdayIndex: number): string {
  switch (weekdayIndex) {
    case 0:
      return 'रवि प्रदोष व्रत';
    case 1:
      return 'सोम प्रदोष व्रत';
    case 2:
      return 'भौम प्रदोष व्रत';
    case 3:
      return 'बुध प्रदोष व्रत';
    case 4:
      return 'गुरु प्रदोष व्रत';
    case 5:
      return 'शुक्र प्रदोष व्रत';
    default:
      return 'शनि प्रदोष व्रत';
  }
}

function getRelativeDayLabel(daysAhead: number): string {
  if (daysAhead === 0) return 'आज';
  if (daysAhead === 1) return 'कल';
  if (daysAhead === 2) return 'परसों';
  return `${daysAhead} दिन बाद`;
}

const MAJOR_KAAL: Record<string, Kaal> = {
  'चैत्र|S|9': 'madhyahna',
  'वैशाख|S|3': 'udaya3',
  'वैशाख|S|7': 'madhyahna',
  'वैशाख|S|14': 'sunset',
  'आषाढ़|S|15': 'udaya3',
  'श्रावण|S|15': 'udaya3',
  'भाद्रपद|K|8': 'nishita',
  'भाद्रपद|S|4': 'madhyahna',
  'भाद्रपद|S|5': 'madhyahna',
  'भाद्रपद|S|8': 'madhyahna',
  'मार्गशीर्ष|K|8': 'pradosh',
  'आश्विन|K|15': 'aparahna',
  'आश्विन|S|10': 'aparahna',
  'आश्विन|S|15': 'pradosh',
  'कार्तिक|K|4': 'moonrise',
  'कार्तिक|K|13': 'pradosh',
  'कार्तिक|K|14': 'arunodaya',
  'कार्तिक|K|15': 'pradosh',
  'कार्तिक|S|2': 'aparahna',
  'माघ|S|5': 'purvahna',
  'फाल्गुन|K|14': 'nishita',
};

const MAJOR_TIE: Record<string, TieRule> = {
  'चैत्र|S|9': TIE_RULES.ramNavami,
  'भाद्रपद|K|8': TIE_RULES.janmashtami,
  'भाद्रपद|S|4': TIE_RULES.ganesh,
  'आश्विन|S|10': TIE_RULES.vijayadashami,
};

/** जिन पर्वों का दो दिन वाला नियम धर्मसिन्धु में अपना है */
const MAJOR_DAY: Record<string, (span: TithiSpan, days: ObservanceDay[]) => number> = {
  'फाल्गुन|K|14': shivaratriDay,
  'कार्तिक|K|15': diwaliDay,
  'कार्तिक|S|2': bhaiDoojDay,
  'माघ|S|5': vasantPanchamiDay,
};

interface FestivalDay extends ObservanceDay {
  panchang: PanchangData;
}

function buildDay(date: Date, city: CityLocation): FestivalDay {
  const local = cityAtLocal(city, date.getFullYear(), date.getMonth() + 1, date.getDate());
  const panchang = calculateVedicPanchang(date, city);
  const midnightMs = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - local.tzOffset * 3600000;
  const sunrise = midnightMs + panchang.sunriseMinutes * MIN;
  return { panchang, moonriseMinutes: panchang.moonriseMinutes, midnightMs, sunrise, sunset: midnightMs + panchang.sunsetMinutes * MIN, nextSunrise: sunrise + 1440 * MIN };
}

type Kind =
  | 'major'
  | 'ekadashi'
  | 'pradosh'
  | 'chaturthi'
  | 'masik-shivaratri'
  | 'purnima'
  | 'amavasya'
  | 'ashtami'
  | 'sankranti';

/** एक दिन पर एक तरह का पर्व बनाना; दिन पहले ही काल-निर्णय से तय हो चुका है */
function buildEvents(
  day: FestivalDay,
  daysAhead: number,
  kind: Kind,
  monthHi: string,
  span: TithiSpan | null
): UpcomingVedicEvent[] {
  const { panchang } = day;
  const events: UpcomingVedicEvent[] = [];
  const tithiNum = span?.tithi ?? panchang.tithiNumber; // 1..30
  const isShukla = tithiNum <= 15;
  const tithiMod15 = isShukla ? tithiNum : tithiNum - 15;

  const tithiFullHi = span
    ? `${monthHi} ${tithiNameHi(tithiNum)}`
    : `${panchang.purnimantaMonthHi} ${panchang.limbs[0].nameHi}`;
  const sunriseHi = formatTimeShortHi(panchang.sunriseMinutes);
  const tithiEndHi = span
    ? formatTimeShortHi(Math.round((span.end - day.midnightMs) / MIN))
    : panchang.limbs[0].endTimeMinutes !== null
      ? formatTimeShortHi(panchang.limbs[0].endTimeMinutes)
      : null;
  const dateParts = panchang.dateStrHi.split(' ');
  const monthShortHi = dateParts[1] ?? '';
  const relativeLabelHi = getRelativeDayLabel(daysAhead);

  const pushEvent = (
    suffix: string,
    titleHi: string,
    category: FestivalCategory,
    deityHi: string,
    descriptionHi: string,
    observanceNoteHi: string
  ) => {
    const categoryLabelHi =
      category === 'festival'
        ? 'प्रमुख पर्व'
        : category === 'sankranti'
        ? 'सूर्य संक्रांति'
        : 'पावन व्रत';
    events.push({
      id: `${panchang.date.getFullYear()}-${panchang.date.getMonth() + 1}-${panchang.date.getDate()}-${suffix}`,
      date: new Date(
        panchang.date.getFullYear(),
        panchang.date.getMonth(),
        panchang.date.getDate()
      ),
      dateStrHi: panchang.dateStrHi,
      dayNum: panchang.date.getDate(),
      monthShortHi,
      weekdayHi: panchang.weekdayHi,
      daysAhead,
      relativeLabelHi,
      titleHi,
      category,
      categoryLabelHi,
      tithiFullHi,
      deityHi,
      descriptionHi,
      observanceNoteHi,
      sunriseHi,
      tithiEndHi,
    });
  };

  // 1. Check Solar Sankranti (Sun entering a new Nirayana Rashi)
  if (kind === 'sankranti') {
    const sankMeta = SANKRANTI_META[monthHi];
    if (sankMeta) {
      pushEvent(
        `sankranti-${monthHi}`,
        sankMeta.titleHi,
        'sankranti',
        'भगवान सूर्य नारायण',
        sankMeta.descHi,
        sankMeta.tipHi
      );
    }
  }

  // 2. Check Major Annual Lunar Festival for this Month + Paksha + Tithi
  const majorKey = `${monthHi}|${isShukla ? 'S' : 'K'}|${tithiMod15}`;
  const majorSpec = MAJOR_LUNAR_FESTIVALS[majorKey];
  if (kind === 'major' && majorSpec) {
    pushEvent(
      `major-${tithiNum}`,
      majorSpec.titleHi,
      majorSpec.category,
      majorSpec.deityHi,
      majorSpec.descriptionHi,
      majorSpec.observanceNoteHi
    );
  }

  // 3. Named Ekadashi (11th Tithi of both Shukla & Krishna Paksha)
  if (kind === 'ekadashi') {
    const monthEk = monthHi.startsWith('अधिक') ? ADHIK_EKADASHI : EKADASHI_NAMES[monthHi];
    const [ekTitle, ekDesc] = monthEk
      ? isShukla
        ? monthEk.shukla
        : monthEk.krishna
      : ['पावन एकादशी व्रत', 'भगवान विष्णु की आराधना, सात्विक उपवास और तुलसी अर्चना का पावन दिन।'];
    pushEvent(
      'ekadashi',
      ekTitle,
      'vrata',
      'भगवान श्रीहरि विष्णु',
      ekDesc,
      'सात्विक फलाहार या संयमित भोजन रखें, तुलसी के समीप दीप जलाएँ और द्वादशी को पारण करें।'
    );
  }

  // 4. Pradosh Vrat (13th Tithi of both Pakshas — skip if Dhanteras already listed on same day? Keep both or label clearly)
  if (kind === 'pradosh') {
    const pradoshTitle = getPradoshName(panchang.weekdayIndex);
    pushEvent(
      'pradosh',
      pradoshTitle,
      'vrata',
      'भगवान शिव एवं माँ पार्वती',
      'त्रयोदशी तिथि की संध्या (प्रदोष काल) में भगवान शिव की शांत उपासना से मानसिक शांति, आरोग्य और सौभाग्य की प्राप्ति होती है।',
      'सूर्यास्त के 45 मिनट पूर्व से 45 मिनट बाद तक प्रदोष काल में शिव स्तुति व दीप अर्पण करें।'
    );
  }

  // 5. Sankashti & Vinayaka Chaturthi (4th Tithi)
  if (kind === 'chaturthi') {
    if (!isShukla) {
      const isAngaraki = panchang.weekdayIndex === 2;
      pushEvent(
        'sankashti',
        isAngaraki ? 'अंगारकी संकष्टी चतुर्थी' : 'संकष्टी श्री गणेश चतुर्थी',
        'vrata',
        'विघ्नहर्ता भगवान श्री गणेश',
        isAngaraki
          ? 'मंगलवार को पड़ने वाली विशेष संकष्टी चतुर्थी अत्यंत फलदायी मानी जाती है; यह विघ्न-निवारण और कार्य सिद्धि का पावन व्रत है।'
          : 'कृष्ण पक्ष की चतुर्थी भगवान गणेश को समर्पित है; इस व्रत से बाधाओं का शमन और विवेक की वृद्धि होती है।',
        'गणेश जी को दूर्वा अर्पित करें और रात्रि में चन्द्र दर्शन व अर्घ्य के बाद व्रत पूर्ण करें।'
      );
    } else {
      pushEvent(
        'vinayaka',
        'विनायक चतुर्थी व्रत',
        'vrata',
        'भगवान श्री गणेश',
        'शुक्ल पक्ष की चतुर्थी ज्ञान, धैर्य और नवीन शुभ संकल्पों में सफलता के लिए भगवान गणेश की आराधना का दिन है।',
        'मध्याह्न काल में गणेश स्तुति करें और सिंदूर व मोदक या गुड़ का भोग लगाएँ।'
      );
    }
  }

  // 6. Masik Shivaratri (Krishna Chaturdashi — skip if Mahashivratri or Narak Chaturdashi already listed)
  if (kind === 'masik-shivaratri') {
    pushEvent(
      'masik-shivaratri',
      'मासिक शिवरात्रि',
      'vrata',
      'देवाधिदेव भगवान शिव',
      'प्रत्येक मास के कृष्ण पक्ष की चतुर्दशी शिव-ध्यान, संयम और आंतरिक शांति की साधना को समर्पित है।',
      'प्रदोष या निशिता काल में बेलपत्र व जल अर्पित कर "ॐ नमः शिवाय" का शांत जप करें।'
    );
  }

  // 7. Purnima (15th Shukla — only if not already covered by a specific named Purnima festival)
  if (kind === 'purnima') {
    pushEvent(
      'purnima',
      `${monthHi} पूर्णिमा व्रत`,
      'vrata',
      'भगवान सत्यनारायण एवं चन्द्र देव',
      `${monthHi} मास की पूर्ण चन्द्र तिथि पवित्र स्नान, सत्यनारायण कथा, ध्यान और अन्न-जल दान के लिए अत्यंत पुण्यदायी है।`,
      'प्रातः स्नान-दान करें और सायंकाल पूर्ण चन्द्रमा का शांत दर्शन करें।'
    );
  }

  // 8. Amavasya (15th Krishna — only if not already covered by a specific named Amavasya festival)
  if (kind === 'amavasya') {
    const specialPrefix =
      panchang.weekdayIndex === 1
        ? 'सोमवती अमावस्या'
        : panchang.weekdayIndex === 6
        ? 'शनिश्चरी अमावस्या'
        : `${monthHi} अमावस्या`;
    pushEvent(
      'amavasya',
      specialPrefix,
      'vrata',
      'पितृ गण एवं भगवान विष्णु',
      panchang.weekdayIndex === 1
        ? 'सोमवार को पड़ने वाली सोमवती अमावस्या अत्यंत पुण्यकारी मानी जाती है; यह पवित्र स्नान, मौन और पितृ-तर्पण का विशेष पर्व है।'
        : `${monthHi} मास की दर्श अमावस्या पूर्वजों के प्रति कृतज्ञता, तर्पण, दान और शांत आत्म-चिंतन का पावन अवसर है।`,
      'प्रातः पितृ स्मरण व अन्न दान करें तथा पीपल या तुलसी के समक्ष दीप प्रज्वलित करें।'
    );
  }

  // 9. Masik Durgashtami (Shukla Ashtami) & Kalashtami (Krishna Ashtami) if not already a major festival
  if (kind === 'ashtami') {
    if (isShukla) {
      pushEvent(
        'durgashtami',
        'मासिक दुर्गाष्टमी व्रत',
        'vrata',
        'माँ दुर्गा',
        'शुक्ल पक्ष की अष्टमी आदिशक्ति माँ दुर्गा की उपासना, साहस और सकारात्मक ऊर्जा के संवर्धन के लिए समर्पित है।',
        'माँ दुर्गा के नामों का स्मरण करें और कन्या या जरूरतमंद को सात्विक भोजन अर्पित करें।'
      );
    } else {
      pushEvent(
        'kalashtami',
        'मासिक कालाष्टमी',
        'vrata',
        'श्री काल भैरव',
        'कृष्ण पक्ष की अष्टमी समय के अनुशासन, संयम और निर्भयता के प्रतीक श्री काल भैरव की आराधना का दिन है।',
        'संध्या समय शांत मन से शिव-भैरव स्मरण करें और सेवा कार्य में भाग लें।'
      );
    }
  }

  return events;
}

function computeFestivals(
  startDate: Date,
  city: CityLocation,
  days = 30,
  /** true: ऐप के लिखे महत्व और पूजा-सुझाव भी (सिर्फ़ पॉपअप के लिए) */
  ownTexts = !isHidden('festival-texts')
): UpcomingVedicEvent[] {
  const y = startDate.getFullYear();
  const m = startDate.getMonth();
  const base = startDate.getDate();
  // दोनों ओर कुछ दिन ज़्यादा, ताकि किनारे की तिथियाँ भी सही दिन पर पड़ें
  const PAD = 3;
  const list: FestivalDay[] = [];
  for (let i = -PAD; i < days + PAD; i++) list.push(buildDay(new Date(y, m, base + i), city));

  const found: { index: number; events: UpcomingVedicEvent[] }[] = [];
  const add = (index: number, kind: Kind, monthHi: string, span: TithiSpan | null) => {
    const ahead = index - PAD;
    if (index < 0 || ahead < 0 || ahead >= days) return;
    found.push({ index, events: buildEvents(list[index], ahead, kind, monthHi, span).map((e) => (span ? { ...e, tithiSpan: { start: span.start, end: span.end } } : e)) });
  };

  // सूर्यास्त से पहले राशि बदली तो उसी दिन की संक्रांति, नहीं तो अगले दिन
  for (let i = 1; i < list.length; i++) {
    const now = sunRashiHiAtMs(list[i].sunset);
    if (now !== sunRashiHiAtMs(list[i - 1].sunset)) add(i, 'sankranti', now, null);
  }

  let ganeshDay = -10;
  const first = list[0].sunrise;
  const last = list[list.length - 1].nextSunrise;
  const spans = buildTithiSpans(first, last);
  for (const span of spans) {
    const isShukla = span.tithi <= 15;
    const n = isShukla ? span.tithi : span.tithi - 15;
    const month = lunarMonthAtMs((span.start + span.end) / 2);
    const key = `${month}|${isShukla ? 'S' : 'K'}|${n}`;
    const on = (kaal: Kaal, tie?: TieRule) => observedDay(span, kaal, list, tie);

    if (key === 'फाल्गुन|S|15') {
      const h = holikaDay(span, list);
      add(h, 'major', month, span);
      // होली हमेशा होलिका दहन के अगले दिन
      if (h >= 0) add(h + 1, 'major', 'चैत्र', { tithi: 16, start: span.end, end: span.end + 86400000 });
      continue;
    }
    if (key === 'चैत्र|K|1') continue;

    // गंगा दशहरा अधिक ज्येष्ठ हो तो उसी में मनता है, फिर दोबारा नहीं
    const gangaInAdhik = key === 'अधिक ज्येष्ठ|S|10';
    const gangaDone =
      key === 'ज्येष्ठ|S|10' && lunarMonthAtMs((span.start + span.end) / 2 - 29.5 * 86400000).startsWith('अधिक');
    const major = Boolean(MAJOR_LUNAR_FESTIVALS[key]) && !gangaDone;
    if (major) {
      let day = MAJOR_DAY[key] ? MAJOR_DAY[key](span, list) : on(MAJOR_KAAL[key] ?? 'udaya', MAJOR_TIE[key]);
      if (key === 'भाद्रपद|S|4') ganeshDay = day;
      if (key === 'भाद्रपद|S|5' && day <= ganeshDay) day = ganeshDay + 1; // ऋषि पंचमी गणेश चतुर्थी के बाद
      add(day, 'major', month, span);
      // जन्माष्टमी: आधी रात की अष्टमी स्मार्त परंपरा की है; वैष्णव मंदिर सूर्योदय की अष्टमी मानते हैं
      const vaishnava = on('udaya');
      if (key === 'भाद्रपद|K|8' && vaishnava !== day) {
        const before = found.length;
        add(vaishnava, 'major', month, span);
        for (const e of found.slice(before).flatMap((f) => f.events)) {
          e.id += '-vaishnava';
          e.titleHi = 'श्रीकृष्ण जन्माष्टमी (वैष्णव)';
        }
      }
    }
    if (gangaInAdhik) add(on('udaya'), 'major', 'ज्येष्ठ', span);

    if (n === 11) add(on('udaya'), 'ekadashi', month, span);
    if (n === 13 && key !== 'कार्तिक|K|13') add(on('pradosh'), 'pradosh', month, span);
    if (major) continue;
    if (n === 4) add(isShukla ? on('madhyahna', TIE_RULES.ganesh) : on('moonrise'), 'chaturthi', month, span);
    if (n === 8) add(on('udaya'), 'ashtami', month, span);
    if (n === 14 && !isShukla) add(shivaratriDay(span, list), 'masik-shivaratri', month, span);
    if (n === 15) add(on('udaya'), isShukla ? 'purnima' : 'amavasya', month, span);
  }

  const events = found.sort((a, b) => a.index - b.index).flatMap((f) => f.events);
  return ownTexts ? events : events.map((e) => ({ ...e, deityHi: '', descriptionHi: '', observanceNoteHi: '' }));
}

/* ---- फ़ोन में रखी सूची: एक बार बनी तो दो हफ़्ते तक दोबारा गिनना नहीं पड़ता ---- */

declare const __BUILD_ID__: string | undefined;
const BUILD = typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev';
const STORE_KEY = 'astropi_festivals_v1';
/** इतने दिन आगे तक एक साथ बनाकर रखते हैं */
const AHEAD = 75;
interface Kept { key: string; start: string; days: number; list: (Omit<UpcomingVedicEvent, 'date'> & { date: string })[] }
let kept: Kept[] | null = null;
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };

/** शहर, गिनती की सेटिंग और ऐप का वर्शन: इनमें से कुछ भी बदले तो सूची नई बनती है */
function settingsKey(city: CityLocation, ownTexts: boolean): string {
  const prefs = ['astropi_panchang_ruleset_v1', 'astropi_ayanamsa_system_v1', 'astropi_ayanamsa_custom_offset_v1', 'astropi_topocentric_moon_v1'];
  let saved = '';
  try {
    saved = typeof localStorage === 'undefined' ? '' : prefs.map((p) => localStorage.getItem(p) ?? '').join('|');
  } catch { /* सेटिंग न पढ़ी जाए तो आम गिनती */ }
  return [BUILD, city.id, city.lat, city.lon, city.tzOffset, ownTexts, saved].join('~');
}
function readKept(): Kept[] {
  if (kept) return kept;
  kept = [];
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(STORE_KEY);
    const list = raw ? (JSON.parse(raw) as Kept[]) : [];
    if (Array.isArray(list)) kept = list.filter((k) => k && typeof k.key === 'string' && k.key.startsWith(`${BUILD}~`) && Array.isArray(k.list));
  } catch { /* खराब हो तो खाली से शुरू */ }
  return kept;
}

export function getUpcomingVedicFestivals(startDate: Date, city: CityLocation, days = 30, ownTexts = !isHidden('festival-texts')): UpcomingVedicEvent[] {
  const key = settingsKey(city, ownTexts);
  const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const hit = readKept().find((k) => k.key === key && daysBetween(fromKey(k.start), start) >= 0 && daysBetween(fromKey(k.start), start) + days <= k.days);
  if (!hit) return computeFestivals(startDate, city, days, ownTexts);
  const shift = daysBetween(fromKey(hit.start), start);
  return hit.list
    .filter((e) => e.daysAhead >= shift && e.daysAhead < shift + days)
    .map((e) => ({ ...e, date: fromKey(e.date), daysAhead: e.daysAhead - shift, relativeLabelHi: getRelativeDayLabel(e.daysAhead - shift) }));
}

/** ऐप खाली बैठी हो तब आगे की सूची बनाकर फ़ोन में रख दें; पन्ना खुलते ही तैयार मिले। थोड़ा-थोड़ा गिनते हैं ताकि स्क्रीन न अटके। */
export async function warmFestivals(today: Date, city: CityLocation, stopped: () => boolean = () => false): Promise<boolean> {
  const STEP = 5;
  const ownTexts = !isHidden('festival-texts');
  const key = settingsKey(city, ownTexts);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const fresh = readKept().some((k) => { const past = daysBetween(fromKey(k.start), start); return k.key === key && past >= 0 && past + 60 <= k.days; });
  if (fresh) return false;
  const list: Kept['list'] = [];
  for (let from = 0; from < AHEAD; from += STEP) {
    if (stopped() || settingsKey(city, ownTexts) !== key) return false;
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + from);
    for (const e of computeFestivals(day, city, STEP, ownTexts)) list.push({ ...e, daysAhead: e.daysAhead + from, date: dayKey(e.date) });
    await new Promise((next) => setTimeout(next, 30));
  }
  kept = [{ key, start: dayKey(start), days: AHEAD, list }, ...readKept().filter((k) => k.key !== key)].slice(0, 3);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORE_KEY, JSON.stringify(kept));
  } catch { /* जगह न हो तो सिर्फ़ इस बार की याद में */ }
  return true;
}
