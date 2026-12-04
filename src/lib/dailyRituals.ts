import { PanchangData, formatTimeShortHi } from './vedicPanchang';

export type RitualPeriod = 'morning' | 'midday' | 'evening';

export type RitualCategory = 'dhyana' | 'arghya' | 'pranayama' | 'tithi-karma' | 'sandhya';

export interface BreathPattern {
  nameHi: string;
  inhaleSec: number;
  holdSec: number;
  exhaleSec: number;
  roundsHi: string;
  benefitHi: string;
}

export interface DailyRitualItem {
  id: string;
  category: RitualCategory;
  period: RitualPeriod;
  periodLabelHi: string;
  titleHi: string;
  basisLabelHi: string;
  startMinutes: number;
  endMinutes: number;
  durationHi: string;
  summaryHi: string;
  stepsHi: string[];
  spiritualSignificanceHi: string;
}

export interface DailySpiritualGuide {
  themeTitleHi: string;
  alignmentNoteHi: string;
  tithiFocusHi: string;
  nakshatraFocusHi: string;
  sattvicDietHi: string;
  mindsetSutraHi: string;
  breathPattern: BreathPattern;
}

export interface DailyRitualsPlan {
  guide: DailySpiritualGuide;
  rituals: DailyRitualItem[];
}

function getArghyaOfferingByWeekday(weekdayIndex: number): {
  ingredientsHi: string;
  mantraHi: string;
  deityNoteHi: string;
} {
  const map = [
    {
      ingredientsHi: 'तांबे के लोटे में शुद्ध जल, चुटकी भर रोली एवं लाल पुष्प',
      mantraHi: 'ॐ घृणि सूर्याय नमः',
      deityNoteHi: 'रविवार सूर्य देव का प्रमुख दिन है; उगते सूर्य को अर्घ्य देने से तेज और आत्मबल बढ़ता है।',
    },
    {
      ingredientsHi: 'शुद्ध जल में थोड़े अक्षत (अखंड चावल) एवं कुछ बूँदें कच्चा दूध',
      mantraHi: 'ॐ भास्कराय नमः · ॐ सोमाय नमः',
      deityNoteHi: 'सोमवार चन्द्र प्रधान दिन है; जल व अक्षत का अर्घ्य मन को शीतलता और स्पष्टता देता है।',
    },
    {
      ingredientsHi: 'तांबे के पात्र में शुद्ध जल, लाल चंदन एवं गुड़ का अल्प अंश',
      mantraHi: 'ॐ आदित्याय नमः',
      deityNoteHi: 'मंगलवार की ऊर्जा को सात्विक दिशा देने हेतु प्रातःकालीन सूर्य अर्घ्य अत्यंत फलदायी है।',
    },
    {
      ingredientsHi: 'शुद्ध जल एवं दूर्वा या हरे पुष्प का स्पर्श',
      mantraHi: 'ॐ मित्राय नमः',
      deityNoteHi: 'बुधवार बौद्धिक स्पष्टता और वाणी के संयम हेतु प्रातः सूर्य वंदन उत्तम माना गया है।',
    },
    {
      ingredientsHi: 'तांबे के लोटे में शुद्ध जल, चुटकी भर हल्दी एवं पीले पुष्प की पंखुड़ी',
      mantraHi: 'ॐ सूर्याय नमः · ॐ बृं बृहस्पतये नमः',
      deityNoteHi: 'गुरुवार ज्ञान और विवेक का दिन है; हल्दी मिश्रित सूर्य अर्घ्य शुभ संकल्प को बल देता है।',
    },
    {
      ingredientsHi: 'शुद्ध जल, श्वेत पुष्प एवं मिश्री के कुछ दाने',
      mantraHi: 'ॐ रवये नमः',
      deityNoteHi: 'शुक्रवार सौम्यता और कृतज्ञता के भाव के साथ सूर्य को अर्घ्य अर्पित करना मंगलकारी है।',
    },
    {
      ingredientsHi: 'शुद्ध जल एवं काले तिल के कुछ दाने',
      mantraHi: 'ॐ सवित्रे नमः',
      deityNoteHi: 'शनिवार अनुशासन और धैर्य का दिन है; तिल युक्त सूर्य अर्घ्य से मानसिक स्थिरता प्राप्त होती है।',
    },
  ];
  return map[weekdayIndex % 7];
}

function getNakshatraMeditationProfile(nakshatraName: string, natureHi: string, deityHi: string): {
  titleHi: string;
  focusHi: string;
  summaryHi: string;
  stepsHi: string[];
  significanceHi: string;
} {
  if (natureHi.includes('ध्रुव') || natureHi.includes('स्थिर')) {
    return {
      titleHi: 'स्थिरता एवं आधार ध्यान (ब्रह्म मुहूर्त)',
      focusHi: `${nakshatraName} नक्षत्र की स्थिर प्रकृति दीर्घकालिक संकल्प और शांत मनन के लिए अनुकूल है।`,
      summaryHi: `ध्रुव संज्ञक ${nakshatraName} नक्षत्र में शांत आसन पर बैठकर स्थिर संकल्प और आंतरिक संतुलन का ध्यान करें।`,
      stepsHi: [
        'सीधी रीढ़ रखकर सुखासन या पद्मासन में पूर्व दिशा की ओर मुख करके बैठें।',
        'आँखें बंद कर 5 मिनट तक नाभि-केंद्र और स्वाभाविक श्वास की लय पर ध्यान टिकाएँ।',
        `आज के दिन के एक प्रमुख सात्विक लक्ष्य का मन में स्पष्ट और शांत संकल्प लें (${deityHi} का स्मरण करें)।`,
      ],
      significanceHi:
        'स्थिर नक्षत्र में किया गया प्रातःकालीन ध्यान मन की चंचलता को शांत कर कार्यों में धैर्य और निरंतरता लाता है।',
    };
  }

  if (natureHi.includes('मृदु') || natureHi.includes('मैत्र')) {
    return {
      titleHi: 'मैत्री एवं हृदय-शांति ध्यान (ब्रह्म मुहूर्त)',
      focusHi: `${nakshatraName} नक्षत्र की कोमल व मैत्रीपूर्ण ऊर्जा करुणा, सौहार्द और कृतज्ञता को पुष्ट करती है।`,
      summaryHi: `मृदु संज्ञक ${nakshatraName} नक्षत्र में हृदय-केंद्र पर ध्यान लगाकर कृतज्ञता एवं सद्भाव की साधना करें।`,
      stepsHi: [
        'प्रातः शांत स्थान पर बैठकर दोनों हथेलियों को घुटनों पर ऊपर की ओर खुला रखें।',
        'धीमी श्वास के साथ हृदय क्षेत्र में कोमल प्रकाश की भावना करें और सभी के कल्याण की कामना करें।',
        `अधिपति देवता ${deityHi} का स्मरण करते हुए परिवार व संबंधों में मधुरता का संकल्प लें।`,
      ],
      significanceHi:
        'मृदु नक्षत्र में मैत्री-ध्यान करने से भावनात्मक संतुलन गहराता है और दिन भर संवाद में सौम्यता बनी रहती है।',
    };
  }

  if (natureHi.includes('तीक्ष्ण') || natureHi.includes('उग्र')) {
    return {
      titleHi: 'अंतर्मुखी मौन एवं संयम ध्यान (ब्रह्म मुहूर्त)',
      focusHi: `${nakshatraName} नक्षत्र की तीव्र ऊर्जा को शांत मौन और आत्म-संयम द्वारा सकारात्मक दिशा दें।`,
      summaryHi: `${nakshatraName} नक्षत्र में आवेग को शांत करने के लिए मौन बैठकर साक्षी-भाव ध्यान का अभ्यास करें।`,
      stepsHi: [
        'प्रातः उठकर 10 मिनट बिना किसी उपकरण या वार्तालाप के पूर्ण मौन धारण करें।',
        'मन में उठने वाले विचारों को बिना प्रतिक्रिया दिए केवल साक्षी भाव से आता-जाता देखें।',
        `अधिपति देवता ${deityHi} का स्मरण कर क्रोध और जल्दबाज़ी से दूर रहने का संकल्प लें।`,
      ],
      significanceHi:
        'तीक्ष्ण या उग्र नक्षत्रों में मौन ध्यान अतिरिक्त मानसिक वेग को अनुशासित और एकाग्र ऊर्जा में रूपांतरित करता है।',
    };
  }

  if (natureHi.includes('क्षिप्र') || natureHi.includes('लघु')) {
    return {
      titleHi: 'सचेत एकाग्रता एवं तेजस ध्यान (ब्रह्म मुहूर्त)',
      focusHi: `${nakshatraName} नक्षत्र की क्षिप्र व स्फूर्तिदायक प्रकृति सीखने, स्पष्ट निर्णय और जागरूकता को बढ़ाती है।`,
      summaryHi: `क्षिप्र संज्ञक ${nakshatraName} नक्षत्र में भ्रूमध्य (आज्ञा चक्र) पर कोमल ध्यान लगाकर मानसिक स्पष्टता बढ़ाएँ।`,
      stepsHi: [
        'स्वच्छ आसन पर सीधी कमर करके बैठें और कंधों को शिथिल छोड़ दें।',
        'दोनों भौंहों के मध्य शांत ज्योति की कल्पना करते हुए धीमी, एकसमान श्वास लें।',
        `अधिपति देवता ${deityHi} को प्रणाम कर दिन के महत्वपूर्ण कार्यों की स्पष्ट प्राथमिकता तय करें।`,
      ],
      significanceHi:
        'क्षिप्र नक्षत्र में प्रातःकालीन एकाग्रता अभ्यास से कार्यक्षमता, स्मरण शक्ति और निर्णायक स्पष्टता में वृद्धि होती है।',
    };
  }

  return {
    titleHi: 'प्रवाह एवं सचेतन श्वास ध्यान (ब्रह्म मुहूर्त)',
    focusHi: `${nakshatraName} नक्षत्र की गतिशील प्रकृति परिवर्तन के साथ सहज सामंजस्य और सृजनशीलता लाती है।`,
    summaryHi: `${nakshatraName} नक्षत्र के अनुरूप प्रातःकाल शांत श्वास-प्रवाह पर ध्यान केंद्रित कर दिन की सजग शुरुआत करें।`,
    stepsHi: [
      'ताज़ी हवा वाले स्थान पर सुखपूर्वक बैठें और शरीर को शिथिल करें।',
      'प्रत्येक भीतर आती श्वास के साथ ऊर्जा और बाहर जाती श्वास के साथ तनाव विसर्जित होने का अनुभव करें।',
      `अधिपति देवता ${deityHi} का स्मरण कर दिन भर लचीलेपन और शांत चित्त का संकल्प लें।`,
    ],
    significanceHi:
      'प्रातःकाल श्वास-सचेतन ध्यान करने से गतिशील दिनचर्या में भी मन भीतर से स्थिर और प्रसन्न बना रहता है।',
  };
}

function getBreathPatternForDay(panchang: PanchangData): {
  pattern: BreathPattern;
  basisLabelHi: string;
  stepsHi: string[];
  significanceHi: string;
} {
  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];
  const isRikta = tithiLimb.natureHi.includes('रिक्ता');
  const isPurna = tithiLimb.natureHi.includes('पूर्णा');
  const isIntenseNakshatra =
    nakshatraLimb.natureHi.includes('तीक्ष्ण') || nakshatraLimb.natureHi.includes('उग्र');
  const isNearPurnimaOrAmavasya =
    panchang.tithiNumber === 15 || panchang.tithiNumber === 30 || panchang.tithiNumber === 14 || panchang.tithiNumber === 29;

  if (isRikta || isIntenseNakshatra) {
    return {
      pattern: {
        nameHi: 'भ्रामरी एवं शीतल दीर्घ रेचक प्राणायाम',
        inhaleSec: 4,
        holdSec: 2,
        exhaleSec: 6,
        roundsHi: '7 से 11 आवृत्तियाँ (लगभग 8 मिनट)',
        benefitHi: 'मानसिक तनाव, आवेग और उद्वेग को शांत कर स्नायु-तंत्र को संतुलित करता है।',
      },
      basisLabelHi: `${tithiLimb.natureHi} · ${nakshatraLimb.nameHi} नक्षत्र`,
      stepsHi: [
        '4 सेकंड तक नासिका से कोमल और गहरा श्वास भीतर लें (पूरक)।',
        '2 सेकंड सहज रूप से श्वास को भीतर स्थिर रखें (अन्तः कुंभक)।',
        '6 सेकंड तक धीमी गुंजन (भँवरे की मधुर ध्वनि) या शांत रेचक के साथ श्वास बाहर छोड़ें।',
      ],
      significanceHi:
        'लंबा रेचक (श्वास छोड़ना) मन के अतिरिक्त वेग को शांत करता है, जो रिक्ता तिथि या तीव्र नक्षत्रों में अत्यंत उपयोगी है।',
    };
  }

  if (isPurna || isNearPurnimaOrAmavasya || panchang.tithiNumber === 11 || panchang.tithiNumber === 26) {
    return {
      pattern: {
        nameHi: 'उद्गीथ (ॐ दीर्घ श्वास) एवं नाड़ी शोधन',
        inhaleSec: 4,
        holdSec: 4,
        exhaleSec: 6,
        roundsHi: '9 आवृत्तियाँ (लगभग 10 मिनट)',
        benefitHi: 'प्राण-ऊर्जा को सूक्ष्म और शांत बनाकर ध्यान व आध्यात्मिक स्पष्टता को गहराता है।',
      },
      basisLabelHi: `${tithiLimb.nameHi} · ${panchang.pakshaHi}`,
      stepsHi: [
        'पहले 5 चक्र बाईं और दाईं नासिका से क्रमशः धीमा नाड़ी शोधन (अनुलोम-विलोम) करें।',
        '4 सेकंड गहरा श्वास लें, 4 सेकंड सहज ठहरें, फिर 6 सेकंड शांत स्वर में ॐ उच्चारण के साथ श्वास छोड़ें।',
        'अंत में 1 मिनट मौन बैठकर ध्वनि के सूक्ष्म स्पंदन को अनुभव करें।',
      ],
      significanceHi:
        'पूर्णा, एकादशी, पूर्णिमा और अमावस्या जैसी प्रमुख चन्द्र तिथियों पर उद्गीथ प्राणायाम चित्त को सात्विक और एकाग्र बनाता है।',
    };
  }

  if (panchang.isShuklaPaksha && (nakshatraLimb.natureHi.includes('क्षिप्र') || nakshatraLimb.natureHi.includes('ध्रुव'))) {
    return {
      pattern: {
        nameHi: 'समवृत्ति एवं सौम्य सूर्य-प्राण साधना',
        inhaleSec: 4,
        holdSec: 4,
        exhaleSec: 4,
        roundsHi: '10 आवृत्तियाँ (लगभग 8 मिनट)',
        benefitHi: 'बढ़ते शुक्ल पक्ष में जीवन-ऊर्जा, उत्साह और कार्य-क्षमता में संतुलित वृद्धि करता है।',
      },
      basisLabelHi: `शुक्ल पक्ष · ${nakshatraLimb.nameHi} नक्षत्र`,
      stepsHi: [
        'सीधी मुद्रा में बैठकर 4 सेकंड में गहरी, समान श्वास भीतर भरें।',
        '4 सेकंड सहज स्थिरता बनाए रखें (बिना किसी जोर या तनाव के)।',
        '4 सेकंड में पूरी श्वास धीरे-धीरे बाहर निकालें और अगले चक्र में सहजता से प्रवेश करें।',
      ],
      significanceHi:
        'शुक्ल पक्ष की वर्धमान चन्द्र ऊर्जा के साथ समवृत्ति श्वास साधना शरीर और मन में स्पष्ट स्फूर्ति का संचार करती है।',
    };
  }

  return {
    pattern: {
      nameHi: 'नाड़ी शोधन (अनुलोम-विलोम) प्राणायाम',
      inhaleSec: 4,
      holdSec: 2,
      exhaleSec: 6,
      roundsHi: '9 से 12 चक्र (लगभग 10 मिनट)',
      benefitHi: 'इड़ा (चन्द्र) और पिंगला (सूर्य) नाड़ियों में संतुलन लाकर दिन भर मन को शांत रखता है।',
    },
    basisLabelHi: `${tithiLimb.nameHi} · ${nakshatraLimb.nameHi} नक्षत्र`,
    stepsHi: [
      'दाएँ अंगूठे से दाईं नासिका बंद कर बाईं नासिका से 4 सेकंड धीमी श्वास लें।',
      '2 सेकंड सहज रुकें, फिर बाईं नासिका बंद कर दाईं से 6 सेकंड में श्वास छोड़ें।',
      'अब दाईं से श्वास लेकर बाईं से छोड़ें — यह एक पूर्ण चक्र है; ऐसे 9 से 12 चक्र करें।',
    ],
    significanceHi:
      'नाड़ी शोधन प्राणायाम सूर्य और चन्द्र ऊर्जा के बीच सेतु का कार्य करता है और प्रत्येक तिथि-नक्षत्र में सर्वथा सुरक्षित व लाभकारी है।',
  };
}

function getTithiSpecificRitual(panchang: PanchangData): {
  titleHi: string;
  summaryHi: string;
  stepsHi: string[];
  significanceHi: string;
  sattvicDietHi: string;
} {
  const tithiNum = panchang.tithiNumber; // 1..30
  const mod15 = ((tithiNum - 1) % 15) + 1;
  const tithiLimb = panchang.limbs[0];

  if (tithiNum === 15) {
    return {
      titleHi: 'पूर्णिमा सत्य-संकल्प, दान एवं चन्द्र दर्शन',
      summaryHi:
        'पूर्ण चन्द्र की पावन तिथि पर जल, अन्न या मिष्ठान्न का यथाशक्ति दान करें और सायंकाल चन्द्रमा का शांत अवलोकन करें।',
      stepsHi: [
        'स्नान के उपरांत घर के पूजा स्थान पर शुद्ध घी का दीप प्रज्वलित कर सत्यनारायण या इष्ट देव का स्मरण करें।',
        'किसी जरूरतमंद को अन्न, फल या स्वच्छ जल का विनम्र भाव से दान करें।',
        'रात्रि में कुछ क्षण खुली छत या आँगन में पूर्ण चन्द्र के शीतल प्रकाश में शांत बैठें।',
      ],
      significanceHi:
        'पूर्णिमा पर चन्द्र कला पूर्ण होती है; इस दिन किया गया दान और कृतज्ञता अभ्यास मन को व्यापक संतोष प्रदान करता है।',
      sattvicDietHi: 'हल्का, ताज़ा सात्विक भोजन, खीर या मौसमी फल ग्रहण करें तथा रात्रि भोजन सूर्यास्त के शीघ्र बाद लें।',
    };
  }

  if (tithiNum === 30) {
    return {
      titleHi: 'अमावस्या पितृ स्मरण एवं सेवा-दान',
      summaryHi:
        'दर्श अमावस्या पर पूर्वजों के प्रति कृतज्ञता व्यक्त करें, पीपल या तुलसी में जल अर्पित करें और सात्विक सेवा करें।',
      stepsHi: [
        'प्रातः दक्षिण दिशा की ओर श्रद्धा भाव रखकर पूर्वजों का कृतज्ञ स्मरण करें।',
        'पक्षियों को दाना-पानी रखें या किसी जरूरतमंद को अन्न-वस्त्र का योगदान दें।',
        'अनावश्यक विवाद व कोलाहल से दूर रहकर दिन का कुछ समय मौन और आत्म-चिंतन में बिताएँ।',
      ],
      significanceHi:
        'अमावस्या बाहरी प्रदर्शन की नहीं बल्कि आंतरिक शुद्धि, कृतज्ञता और पूर्वजों के संस्कारों के सम्मान की तिथि है।',
      sattvicDietHi: 'सादा, सुपाच्य और कम मसालेदार सात्विक आहार लें; पर्याप्त गुनगुना जल पिएँ।',
    };
  }

  if (mod15 === 11) {
    return {
      titleHi: 'एकादशी तुलसी अर्चना एवं सात्विक संयम',
      summaryHi:
        'पावन एकादशी पर भगवान विष्णु का स्मरण करें, तुलसी के समीप दीप प्रज्वलित करें और आहार-विचार में संयम रखें।',
      stepsHi: [
        'प्रातः स्नान के पश्चात भगवान विष्णु के नामों का शांत पाठ या "ॐ नमो भगवते वासुदेवाय" का जप करें।',
        'तुलसी पौधे के समक्ष स्वच्छ जल (सूर्योदय बाद) व संध्या में घी का दीप अर्पित करें।',
        'आज आहार में हल्कापन और वाणी में संयम बनाए रखें; यथाशक्ति फलाहार या सात्विक भोजन चुनें।',
      ],
      significanceHi:
        'एकादशी शरीर के पाचन तंत्र को विश्राम देने और मन को आध्यात्मिक अनुशासन से जोड़ने की श्रेष्ठ वैदिक तिथि है।',
      sattvicDietHi: 'हल्का सात्विक आहार, फल, मेवे व जल का सेवन करें; भारी एवं तामसिक भोजन से परहेज़ रखें।',
    };
  }

  if (mod15 === 4) {
    return {
      titleHi: 'चतुर्थी गणेश वंदन एवं कार्य-संकल्प शुद्धि',
      summaryHi:
        'भगवान गणेश को समर्पित चतुर्थी पर लंबित कार्यों को व्यवस्थित करें और विघ्न-निवारण हेतु शांत प्रार्थना करें।',
      stepsHi: [
        'प्रातः भगवान गणेश का स्मरण कर स्वच्छ दूर्वा या पुष्प अर्पित करें।',
        'अधूरे पड़े एक महत्वपूर्ण कार्य की बाधाओं को शांत मन से लिखकर उसका व्यावहारिक समाधान निकालें।',
        'आज नए बड़े समझौते या जल्दबाज़ी के निर्णयों के स्थान पर तैयारी व शुद्धि पर ध्यान दें।',
      ],
      significanceHi:
        'चतुर्थी तिथि विवेक और विघ्न-शमन की प्रतीक है; इस दिन की गई सूक्ष्म योजना आगे के मार्ग को सुगम बनाती है।',
      sattvicDietHi: 'संतुलित घर का बना भोजन लें और थोड़ा गुड़ या तिल का सात्विक सेवन करें।',
    };
  }

  if (mod15 === 13) {
    return {
      titleHi: 'त्रयोदशी प्रदोष शिव स्मरण एवं दीप अर्पण',
      summaryHi:
        'प्रदोष काल से जुड़ी त्रयोदशी तिथि पर भगवान शिव का ध्यान करें और सूर्यास्त के समय शांत दीप प्रज्वलित करें।',
      stepsHi: [
        'दिन के मध्य में मन की किसी पुरानी चिंता को छोड़ने का सचेत अभ्यास करें।',
        'सूर्यास्त के आस-पास (प्रदोष काल में) "ॐ नमः शिवाय" का 21 बार शांत जप करें।',
        'घर के मुख्य द्वार व पूजा कक्ष में शुद्ध घी का दीप जलाकर शांति की कामना करें।',
      ],
      significanceHi:
        'त्रयोदशी और प्रदोष काल का संयोग मानसिक भार को हल्का करने और भीतर के शांत शिव-तत्व से जुड़ने हेतु उत्तम है।',
      sattvicDietHi: 'सौम्य, ताज़ा और हल्का शाकाहारी भोजन ग्रहण करें।',
    };
  }

  if (tithiLimb.natureHi.includes('जया')) {
    return {
      titleHi: `${tithiLimb.nameHi} — रचनात्मक संकल्प एवं कौशल साधना`,
      summaryHi:
        'जया तिथि उत्साह, कला और सकारात्मक प्रयास में सफलता की सूचक है; आज किसी सृजनात्मक कार्य या स्वाध्याय को समय दें।',
      stepsHi: [
        `तिथि अधिपति (${tithiLimb.deityHi}) का स्मरण कर आज के सबसे महत्वपूर्ण कार्य का शुभ आरंभ करें।`,
        'मध्याह्न के शुभ समय में कम से कम 15 मिनट अध्ययन, लेखन या कौशल विकास को समर्पित करें।',
        'सहयोगियों और परिवार के प्रति उत्साहवर्धक व मधुर वाणी का प्रयोग करें।',
      ],
      significanceHi:
        'जया तिथि में किया गया सचेत और अनुशासित प्रयास आत्मविश्वास तथा कार्य-सिद्धि की भावना को मजबूत करता है।',
      sattvicDietHi: 'ऊर्जावान, ताज़ा मौसमी सब्ज़ियाँ, दाल और पर्याप्त जल का संतुलित सेवन करें।',
    };
  }

  if (tithiLimb.natureHi.includes('भद्रा')) {
    return {
      titleHi: `${tithiLimb.nameHi} — कल्याणकारी सेवा एवं व्यवस्थित कर्म`,
      summaryHi:
        'भद्रा तिथि शुभता, मित्रता और व्यवस्थित प्रगति की प्रतीक है; आज घर-कार्यस्थल की स्वच्छता और सहयोग कर्म करें।',
      stepsHi: [
        `तिथि देवता (${tithiLimb.deityHi}) को प्रणाम कर अपने कार्य-स्थान और पूजा कक्ष को व्यवस्थित करें।`,
        'अभिजित या शुभ मध्याह्न वेला में किसी लंबे समय से रुके उपयोगी कार्य को पूर्ण करें।',
        'प्रकृति (पौधों को जल देना या पक्षियों को दाना रखना) के प्रति एक छोटा सेवा कार्य करें।',
      ],
      significanceHi:
        'भद्रा तिथि का अर्थ ही "कल्याणकारी" है; स्वच्छ परिवेश और परोपकारी आचरण इस तिथि की शुभता को कई गुना बढ़ाते हैं।',
      sattvicDietHi: 'ताज़ा पका हुआ सादा भोजन, दही या छाछ और मौसमी फल ग्रहण करें।',
    };
  }

  if (tithiLimb.natureHi.includes('रिक्ता')) {
    return {
      titleHi: `${tithiLimb.nameHi} — आत्म-शुद्धि एवं अनावश्यक त्याग`,
      summaryHi:
        'रिक्ता तिथि बाहरी विस्तार के बजाय आंतरिक स्वच्छता, क्षमा-भाव और अनावश्यक बोझ छोड़ने के लिए श्रेष्ठ मानी गई है।',
      stepsHi: [
        `तिथि देवता (${tithiLimb.deityHi}) का स्मरण कर मन के भीतर के किसी पुराने तनाव को क्षमा-भाव से मुक्त करें।`,
        'अपने कार्य-स्थान या घर से अनुपयोगी वस्तुओं को हटाकर व्यवस्था व स्वच्छता लाएँ।',
        'बड़े जोखिमपूर्ण आरंभ के बजाय नियमित कर्तव्य, स्वाध्याय और शांत चिंतन को प्राथमिकता दें।',
      ],
      significanceHi:
        'रिक्ता तिथि हमें सिखाती है कि नवीन और शुभ के आगमन के लिए पहले भीतर और बाहर स्थान रिक्त करना आवश्यक है।',
      sattvicDietHi: 'हल्का, सुपाच्य भोजन और तुलसी-अदरक युक्त गुनगुना जल लें।',
    };
  }

  return {
    titleHi: `${tithiLimb.nameHi} — कृतज्ञता अर्पण एवं सात्विक स्वाध्याय`,
    summaryHi: `${tithiLimb.natureHi} के शुभ प्रभाव में आज कुछ क्षण सत्संग, वैदिक पाठ या शांत कृतज्ञता लेखन को समर्पित करें।`,
    stepsHi: [
      `तिथि अधिपति (${tithiLimb.deityHi}) का स्मरण करते हुए दिन की तीन सकारात्मक बातों के लिए कृतज्ञता व्यक्त करें।`,
      'अभिजित मुहूर्त या दोपहर के शांत समय में 10 मिनट किसी प्रेरणादायक ग्रंथ या स्वाध्याय का पठन करें।',
      'दिन के दौरान किसी एक व्यक्ति के प्रति निःस्वार्थ सहयोग या मधुर व्यवहार का भाव रखें।',
    ],
    significanceHi:
      'नन्दा एवं पूर्णा तिथियाँ आनंद, पूर्णता और कृतज्ञता के अभ्यास से जीवन में सकारात्मक लय स्थापित करती हैं।',
    sattvicDietHi: 'ताज़ा, हल्का और सुपाच्य सात्विक आहार लें; भोजन शांत मन से ग्रहण करें।',
  };
}

export function buildDailyRitualsPlan(panchang: PanchangData): DailyRitualsPlan {
  const tithiLimb = panchang.limbs[0];
  const varaLimb = panchang.limbs[1];
  const nakshatraLimb = panchang.limbs[2];

  const brahma = panchang.shubhMuhurats.find((w) => w.id === 'brahma');
  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const godhuli = panchang.shubhMuhurats.find((w) => w.id === 'godhuli');

  const brahmaStart = brahma ? brahma.startMinutes : Math.max(0, panchang.sunriseMinutes - 96);
  const brahmaEnd = brahma ? brahma.endMinutes : Math.max(30, panchang.sunriseMinutes - 48);

  const sunriseStart = panchang.sunriseMinutes;
  const sunriseEnd = panchang.sunriseMinutes + 45;

  const pranayamaStart = panchang.sunriseMinutes + 25;
  const pranayamaEnd = panchang.sunriseMinutes + 75;

  const middayStart = abhijit ? abhijit.startMinutes : panchang.solarNoonMinutes - 24;
  const middayEnd = abhijit ? abhijit.endMinutes : panchang.solarNoonMinutes + 24;

  const eveningStart = godhuli ? godhuli.startMinutes : panchang.sunsetMinutes - 12;
  const eveningEnd = godhuli ? godhuli.endMinutes : panchang.sunsetMinutes + 36;

  const meditationProfile = getNakshatraMeditationProfile(
    nakshatraLimb.nameHi,
    nakshatraLimb.natureHi,
    nakshatraLimb.deityHi
  );
  const arghyaProfile = getArghyaOfferingByWeekday(panchang.weekdayIndex);
  const breathProfile = getBreathPatternForDay(panchang);
  const tithiRitual = getTithiSpecificRitual(panchang);

  const rituals: DailyRitualItem[] = [
    {
      id: 'brahma-dhyana',
      category: 'dhyana',
      period: 'morning',
      periodLabelHi: 'ब्रह्म मुहूर्त · प्रातः',
      titleHi: meditationProfile.titleHi,
      basisLabelHi: `${nakshatraLimb.nameHi} नक्षत्र (${nakshatraLimb.natureHi})`,
      startMinutes: brahmaStart,
      endMinutes: brahmaEnd,
      durationHi: '10–15 मिनट',
      summaryHi: meditationProfile.summaryHi,
      stepsHi: meditationProfile.stepsHi,
      spiritualSignificanceHi: meditationProfile.significanceHi,
    },
    {
      id: 'surya-arghya',
      category: 'arghya',
      period: 'morning',
      periodLabelHi: 'सूर्योदय वेला',
      titleHi: 'सूर्य अर्घ्य एवं उषः वंदन',
      basisLabelHi: `${panchang.weekdayHi} · सूर्य राशि: ${panchang.suryaRashiHi}`,
      startMinutes: sunriseStart,
      endMinutes: sunriseEnd,
      durationHi: '5 मिनट',
      summaryHi: `${formatTimeShortHi(sunriseStart)} पर सूर्योदय के उपरांत पूर्व दिशा की ओर मुख कर ${arghyaProfile.ingredientsHi} से भगवान सूर्य को अर्घ्य दें।`,
      stepsHi: [
        `तांबे के स्वच्छ पात्र में ${arghyaProfile.ingredientsHi} तैयार करें।`,
        `दोनों हाथों को मस्तक से थोड़ा ऊपर उठाकर धीमी जलधारा से अर्घ्य दें और "${arghyaProfile.mantraHi}" का तीन बार उच्चारण करें।`,
        'जल की गिरती धारा से उदित होते सूर्य की कोमल किरणों का दर्शन करें और तीन बार अपने स्थान पर परिक्रमा करें।',
      ],
      spiritualSignificanceHi: arghyaProfile.deityNoteHi,
    },
    {
      id: 'pranayama-sadhana',
      category: 'pranayama',
      period: 'morning',
      periodLabelHi: 'प्रातःकाल · खाली पेट',
      titleHi: breathProfile.pattern.nameHi,
      basisLabelHi: breathProfile.basisLabelHi,
      startMinutes: pranayamaStart,
      endMinutes: pranayamaEnd,
      durationHi: breathProfile.pattern.roundsHi,
      summaryHi: `${breathProfile.pattern.benefitHi} (${breathProfile.pattern.inhaleSec} सेकंड पूरक · ${breathProfile.pattern.holdSec} सेकंड कुंभक · ${breathProfile.pattern.exhaleSec} सेकंड रेचक)`,
      stepsHi: breathProfile.stepsHi,
      spiritualSignificanceHi: breathProfile.significanceHi,
    },
    {
      id: 'tithi-special-karma',
      category: 'tithi-karma',
      period: 'midday',
      periodLabelHi: 'अभिजित / मध्याह्न',
      titleHi: tithiRitual.titleHi,
      basisLabelHi: `${tithiLimb.nameHi} · अधिपति: ${tithiLimb.deityHi}`,
      startMinutes: middayStart,
      endMinutes: middayEnd,
      durationHi: '10–15 मिनट',
      summaryHi: tithiRitual.summaryHi,
      stepsHi: tithiRitual.stepsHi,
      spiritualSignificanceHi: tithiRitual.significanceHi,
    },
    {
      id: 'sandhya-deepdan',
      category: 'sandhya',
      period: 'evening',
      periodLabelHi: 'गोधूलि · संध्याकाल',
      titleHi: 'संध्या दीपदान एवं कृतज्ञता विश्राम',
      basisLabelHi: `${panchang.pakshaHi} · चन्द्र कला ${panchang.moonIllumination}%`,
      startMinutes: eveningStart,
      endMinutes: eveningEnd,
      durationHi: '10 मिनट',
      summaryHi: `${formatTimeShortHi(panchang.sunsetMinutes)} के सूर्यास्त संधि काल में तुलसी या पूजा स्थान पर दीप प्रज्वलित कर दिन के कर्मों का शांत समापन करें।`,
      stepsHi: [
        'सूर्यास्त के समय हाथ-मुँह धोकर स्वच्छ मन से पूजा कक्ष या तुलसी के पास घी अथवा तिल के तेल का दीप जलाएँ।',
        `आज के ${panchang.pakshaHi} के शांत वातावरण में 5 गहरी धीमी श्वास लेकर दिन भर की थकान छोड़ दें।`,
        'दिन के लिए कृतज्ञता व्यक्त करें और रात्रि विश्राम से पहले शांत स्वाध्याय का नियम अपनाएँ।',
      ],
      spiritualSignificanceHi:
        panchang.isShuklaPaksha
          ? 'शुक्ल पक्ष की संध्या वेला में दीपदान और कृतज्ञता अभ्यास मन में आशा, प्रकाश और सकारात्मकता को स्थिर करता है।'
          : 'कृष्ण पक्ष की संध्या वेला में शांत दीपदान और आत्म-चिंतन दिन के तनाव को शांत कर गहरी निद्रा व शांति देता है।',
    },
  ];

  const guide: DailySpiritualGuide = {
    themeTitleHi: `${tithiLimb.nameHi} एवं ${nakshatraLimb.nameHi} नक्षत्र साधना दिशा`,
    alignmentNoteHi: `आज ${panchang.pakshaHi} की ${tithiLimb.nameHi} (${tithiLimb.natureHi}) और ${nakshatraLimb.nameHi} नक्षत्र (${nakshatraLimb.natureHi}) का संयोग बन रहा है। ${panchang.weekdayHi} के स्वामी ${varaLimb.lordHi} के प्रभाव में आज प्रातःकालीन सजगता, संतुलित श्वास और शांत कर्मयोग का अभ्यास विशेष फलदायी रहेगा।`,
    tithiFocusHi: `${tithiLimb.nameHi} (${tithiLimb.deityHi}): ${tithiLimb.guidanceHi}`,
    nakshatraFocusHi: meditationProfile.focusHi,
    sattvicDietHi: tithiRitual.sattvicDietHi,
    mindsetSutraHi: panchang.isShuklaPaksha
      ? '“सजग प्रातःकाल, संतुलित श्वास और शुभ संकल्प — यही सात्विक दिनचर्या का आधार है।”'
      : '“मौन की गहराई, सरलता और कृतज्ञता से चित्त स्वतः शांत और निर्मल हो जाता है।”',
    breathPattern: breathProfile.pattern,
  };

  return { guide, rituals };
}
