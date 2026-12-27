import { taraNote, taraStrength } from './muhuratRules';
import { attachRashifalPlain, type PlainReading, withPlain } from './plainReading';
import { PanchangData, TimeWindow } from './vedicPanchang';
import { RASHI_NAMES_HI } from './vedicKundali';

export interface RashiMeta {
  rashiIndex: number;
  nameHi: string;
  nameEn: string;
  lordHi: string;
  elementHi: string;
  luckyColorHi: string;
  luckyNumber: number;
  dailyUpayaHi: string;
}

export const RASHI_META_TABLE: RashiMeta[] = [
  {
    rashiIndex: 0,
    nameHi: 'मेष',
    nameEn: 'Mesha · Aries',
    lordHi: 'मंगल',
    elementHi: 'अग्नि',
    luckyColorHi: 'सिंदूरी लाल',
    luckyNumber: 9,
    dailyUpayaHi: 'प्रातः सूर्य को अर्घ्य दें और कार्य में धैर्य रखें।',
  },
  {
    rashiIndex: 1,
    nameHi: 'वृषभ',
    nameEn: 'Vrishabha · Taurus',
    lordHi: 'शुक्र',
    elementHi: 'पृथ्वी',
    luckyColorHi: 'श्वेत एवं हल्का क्रीम',
    luckyNumber: 6,
    dailyUpayaHi: 'मधुर वाणी रखें और किसी जरूरतमंद को मिष्ठान्न भेंट करें।',
  },
  {
    rashiIndex: 2,
    nameHi: 'मिथुन',
    nameEn: 'Mithuna · Gemini',
    lordHi: 'बुध',
    elementHi: 'वायु',
    luckyColorHi: 'पन्ना हरा',
    luckyNumber: 5,
    dailyUpayaHi: 'श्री गणेश जी का स्मरण करें और महत्वपूर्ण कार्य लिखकर योजना बनाएँ।',
  },
  {
    rashiIndex: 3,
    nameHi: 'कर्क',
    nameEn: 'Karka · Cancer',
    lordHi: 'चन्द्र',
    elementHi: 'जल',
    luckyColorHi: 'मोती श्वेत',
    luckyNumber: 2,
    dailyUpayaHi: 'भगवान शिव को शुद्ध जल अर्पित करें और मन को शांत रखें।',
  },
  {
    rashiIndex: 4,
    nameHi: 'सिंह',
    nameEn: 'Simha · Leo',
    lordHi: 'सूर्य',
    elementHi: 'अग्नि',
    luckyColorHi: 'सुनहरा केसरिया',
    luckyNumber: 1,
    dailyUpayaHi: 'उदीयमान सूर्य को प्रणाम करें और नेतृत्व में विनम्रता बनाए रखें।',
  },
  {
    rashiIndex: 5,
    nameHi: 'कन्या',
    nameEn: 'Kanya · Virgo',
    lordHi: 'बुध',
    elementHi: 'पृथ्वी',
    luckyColorHi: 'हल्का हरा',
    luckyNumber: 5,
    dailyUpayaHi: 'तुलसी को जल दें और छोटी बातों पर अनावश्यक चिंता से बचें।',
  },
  {
    rashiIndex: 6,
    nameHi: 'तुला',
    nameEn: 'Tula · Libra',
    lordHi: 'शुक्र',
    elementHi: 'वायु',
    luckyColorHi: 'हल्का नीला व श्वेत',
    luckyNumber: 6,
    dailyUpayaHi: 'माँ लक्ष्मी का ध्यान करें और निर्णयों में संतुलन रखें।',
  },
  {
    rashiIndex: 7,
    nameHi: 'वृश्चिक',
    nameEn: 'Vrishchika · Scorpio',
    lordHi: 'मंगल',
    elementHi: 'जल',
    luckyColorHi: 'गेरुआ लाल',
    luckyNumber: 9,
    dailyUpayaHi: 'हनुमान चालीसा का पाठ करें और ऊर्जा को रचनात्मक कार्य में लगाएँ।',
  },
  {
    rashiIndex: 8,
    nameHi: 'धनु',
    nameEn: 'Dhanu · Sagittarius',
    lordHi: 'बृहस्पति',
    elementHi: 'अग्नि',
    luckyColorHi: 'पीला चंदन',
    luckyNumber: 3,
    dailyUpayaHi: 'गुरुजनों का आशीर्वाद लें और 10 मिनट स्वाध्याय करें।',
  },
  {
    rashiIndex: 9,
    nameHi: 'मकर',
    nameEn: 'Makara · Capricorn',
    lordHi: 'शनि',
    elementHi: 'पृथ्वी',
    luckyColorHi: 'गहरा स्लेटी नीला',
    luckyNumber: 8,
    dailyUpayaHi: 'सायं तिल के तेल का दीप जलाएँ और अनुशासन बनाए रखें।',
  },
  {
    rashiIndex: 10,
    nameHi: 'कुम्भ',
    nameEn: 'Kumbha · Aquarius',
    lordHi: 'शनि',
    elementHi: 'वायु',
    luckyColorHi: 'आसमानी नीला',
    luckyNumber: 8,
    dailyUpayaHi: 'श्रमजीवी वर्ग का सम्मान करें और शांत मनन करें।',
  },
  {
    rashiIndex: 11,
    nameHi: 'मीन',
    nameEn: 'Meena · Pisces',
    lordHi: 'बृहस्पति',
    elementHi: 'जल',
    luckyColorHi: 'केसरिया पीला',
    luckyNumber: 3,
    dailyUpayaHi: 'भगवान विष्णु का स्मरण करें और हल्दी का सौम्य तिलक धारण करें।',
  },
];

export interface GocharHouseForecast {
  toneHi: string;
  toneLevel: 'uttam' | 'shubh' | 'sanyam';
  chandrabalaLabelHi: string;
  summaryHi: string;
  careerHi: string;
  financeHi: string;
  familyHi: string;
  healthHi: string;
  focusHi: string;
}

export const CHANDRA_GOCHAR_FORECASTS: Record<number, GocharHouseForecast> = {
  1: {
    toneHi: 'अति शुभ · आत्मविश्वास दिवस',
    toneLevel: 'uttam',
    chandrabalaLabelHi: 'प्रबल चन्द्रबल',
    summaryHi:
      'चन्द्रमा आज आपकी ही जन्म राशि में गोचर कर रहे हैं। मन प्रसन्न, ऊर्जावान और रचनात्मक निर्णयों के लिए अत्यंत अनुकूल रहेगा।',
    careerHi:
      'नए विचारों और पहल को कार्यक्षेत्र में सकारात्मक स्वीकृति मिलेगी। लंबित कार्यों को गति देने का उत्तम दिन है।',
    financeHi:
      'आर्थिक स्थिति स्थिर रहेगी; भविष्य के लिए संतुलित बचत योजना बनाना लाभदायक सिद्ध होगा।',
    familyHi:
      'परिवार और जीवनसाथी के साथ आत्मीयता बढ़ेगी। सौम्य संवाद से पुराने मतभेद सुलझेंगे।',
    healthHi:
      'शारीरिक स्फूर्ति और मानसिक ताज़गी उत्तम रहेगी। प्रातः स्वच्छ वायु में टहलना लाभकारी है।',
    focusHi: 'नई शुरुआत एवं महत्वपूर्ण व्यक्तिगत निर्णय',
  },
  2: {
    toneHi: 'संतुलित · वाणी व धन संयम',
    toneLevel: 'shubh',
    chandrabalaLabelHi: 'मध्यम चन्द्रबल',
    summaryHi:
      'द्वितीय भाव का चन्द्र गोचर परिवार, वाणी और संचित धन पर ध्यान केंद्रित करता है। मधुर संवाद आज आपकी सबसे बड़ी शक्ति है।',
    careerHi:
      'टीम के साथ स्पष्ट व शांत संवाद से कार्य समय पर पूर्ण होंगे। लिखित दस्तावेज़ ध्यान से जाँचें।',
    financeHi:
      'अनावश्यक खरीदारी से बचें; पारिवारिक बजट की समीक्षा करने से धन-प्रवाह सुदृढ़ रहेगा।',
    familyHi:
      'कुटुंब के साथ भोजन और शांत बातचीत से घर का वातावरण सुखद बनेगा।',
    healthHi:
      'सात्त्विक व सुपाच्य भोजन लें और पर्याप्त जल का सेवन करें।',
    focusHi: 'बजट समीक्षा एवं मधुर पारिवारिक संवाद',
  },
  3: {
    toneHi: 'उत्तम · पराक्रम एवं सफलता',
    toneLevel: 'uttam',
    chandrabalaLabelHi: 'प्रबल चन्द्रबल',
    summaryHi:
      'तृतीय भाव में चन्द्रमा का गोचर साहस, आत्मबल और प्रयासों में प्रत्यक्ष सफलता प्रदान करने वाला श्रेष्ठ योग है।',
    careerHi:
      'नए संपर्क, मीटिंग और छोटी यात्राएँ लाभदायक रहेंगी। सहकर्मियों का भरपूर सहयोग प्राप्त होगा।',
    financeHi:
      'परिश्रम से अतिरिक्त आय या रुका हुआ धन प्राप्त होने के शुभ संकेत बन रहे हैं।',
    familyHi:
      'भाई-बहनों व मित्रों से शुभ समाचार या सहयोग मिलने से मन प्रफुल्लित रहेगा।',
    healthHi:
      'ऊर्जा स्तर ऊँचा रहेगा; हल्का योग व प्राणायाम उत्साह को दिन भर बनाए रखेगा।',
    focusHi: 'संपर्क विस्तार, मीटिंग एवं साहसिक पहल',
  },
  4: {
    toneHi: 'संयम · शांति व गृह-सुख',
    toneLevel: 'sanyam',
    chandrabalaLabelHi: 'संयम आवश्यक',
    summaryHi:
      'चतुर्थ भाव का चन्द्र गोचर मन को थोड़ा संवेदनशील बना सकता है। भागदौड़ के बजाय शांत कार्यशैली और विश्राम चुनें।',
    careerHi:
      'कार्यस्थल पर धैर्य बनाए रखें और किसी विवाद में उलझने के बजाय अपने मुख्य दायित्व पर केंद्रित रहें।',
    financeHi:
      'बड़े संपत्ति या वाहन संबंधी निवेश को एक-दो दिन सोच-विचारकर आगे बढ़ाना उचित होगा।',
    familyHi:
      'माता व वरिष्ठजनों के स्वास्थ्य और भावनाओं का विशेष ध्यान रखें; घर में शांति बनाए रखें।',
    healthHi:
      'पर्याप्त विश्राम और रात्रि में समय पर शयन मानसिक शांति के लिए आवश्यक है।',
    focusHi: 'मानसिक शांति, विश्राम एवं गृह-व्यवस्था',
  },
  5: {
    toneHi: 'शुभ · बुद्धि एवं रचनात्मकता',
    toneLevel: 'shubh',
    chandrabalaLabelHi: 'अनुकूल चन्द्रबल',
    summaryHi:
      'पंचम भाव का चन्द्र गोचर बौद्धिक स्पष्टता, अध्ययन, कलात्मक सोच और संतान-सुख को सशक्त करता है।',
    careerHi:
      'रणनीतिक योजना, शिक्षण, लेखन और रचनात्मक प्रोजेक्ट्स में आपकी प्रतिभा की सराहना होगी।',
    financeHi:
      'विवेकपूर्ण व दीर्घकालिक आर्थिक निर्णय लाभ देंगे; जल्दबाज़ी के जोखिम से बचें।',
    familyHi:
      'संतान व प्रियजनों के साथ समय बिताने से हृदय को संतोष मिलेगा।',
    healthHi:
      'मानसिक प्रसन्नता उत्तम रहेगी; एकाग्रता हेतु 10 मिनट ध्यान करना श्रेष्ठ है।',
    focusHi: 'अध्ययन, योजना निर्माण एवं रचनात्मक कार्य',
  },
  6: {
    toneHi: 'अति शुभ · विजय एवं कार्यसिद्धि',
    toneLevel: 'uttam',
    chandrabalaLabelHi: 'प्रबल चन्द्रबल',
    summaryHi:
      'षष्ठ भाव में चन्द्र गोचर प्रतिस्पर्धा में विजय, स्वास्थ्य सुधार और अटके कार्यों के समाधान का प्रबल योग बनाता है।',
    careerHi:
      'कठिन जिम्मेदारियों को आप सहजता से पूर्ण करेंगे। वरिष्ठ अधिकारियों से प्रशंसा मिल सकती है।',
    financeHi:
      'पुराने ऋण या बकाया हिसाब सुलझाने के लिए दिन अत्यंत अनुकूल है।',
    familyHi:
      'सेवा और सहयोग के भाव से घर तथा कार्यस्थल दोनों जगह सम्मान बढ़ेगा।',
    healthHi:
      'रोग-प्रतिरोधक ऊर्जा प्रबल रहेगी; नियमित व्यायाम से शरीर हल्का व स्वस्थ रहेगा।',
    focusHi: 'लंबित कार्यों का समाधान एवं अनुशासन',
  },
  7: {
    toneHi: 'अति शुभ · साझेदारी एवं सौहार्द',
    toneLevel: 'uttam',
    chandrabalaLabelHi: 'प्रबल चन्द्रबल',
    summaryHi:
      'सप्तम भाव का चन्द्र गोचर दांपत्य सुख, व्यापारिक साझेदारी और जन-संपर्क के लिए अत्यंत शुभदायी है।',
    careerHi:
      'व्यापारिक अनुबंध, ग्राहक संवाद और संयुक्त परियोजनाओं में सफलता के प्रबल अवसर हैं।',
    financeHi:
      'साझेदारी के कार्यों से आर्थिक लाभ और नए अवसर प्राप्त होने का योग है।',
    familyHi:
      'जीवनसाथी के साथ मधुर तालमेल और आपसी विश्वास गहरा होगा।',
    healthHi:
      'स्वास्थ्य सामान्यतः उत्तम रहेगा; शाम को हल्की सैर ताज़गी देगी।',
    focusHi: 'साझेदारी, जन-संपर्क एवं आपसी तालमेल',
  },
  8: {
    toneHi: 'सावधानी · चन्द्रबल न्यून (धैर्य)',
    toneLevel: 'sanyam',
    chandrabalaLabelHi: 'चन्द्रबल न्यून',
    summaryHi:
      'अष्टम भाव का चन्द्र गोचर आज शांत चिंतन, शोध और सावधानीपूर्वक कार्य करने का संकेत देता है। बड़े जोखिम आज टालें।',
    careerHi:
      'नए बड़े प्रयोग करने के बजाय पुराने कार्यों की समीक्षा और सुधार पर ध्यान केंद्रित करें।',
    financeHi:
      'अप्रत्याशित खर्च पर नियंत्रण रखें और उधार लेन-देन से दूर रहें।',
    familyHi:
      'संवाद में शांत और विनम्र रहें ताकि किसी गलतफहमी को स्थान न मिले।',
    healthHi:
      'थकान से बचें, वाहन सावधानी से चलाएँ और प्राणायाम द्वारा मन को स्थिर रखें।',
    focusHi: 'आत्मचिंतन, समीक्षा एवं अनावश्यक जोखिम से बचाव',
  },
  9: {
    toneHi: 'शुभ · भाग्य एवं धर्म सहयोग',
    toneLevel: 'shubh',
    chandrabalaLabelHi: 'अनुकूल चन्द्रबल',
    summaryHi:
      'नवम भाव में चन्द्रमा का गोचर भाग्योदय, आध्यात्मिक रुचि और गुरुजनों के मार्गदर्शन का सुंदर संयोग बनाता है।',
    careerHi:
      'दीर्घकालिक करियर लक्ष्यों और उच्च अध्ययन की दिशा में शुभ अवसर सामने आएँगे।',
    financeHi:
      'सही सलाह और धर्मसम्मत प्रयास से आर्थिक स्थिति में क्रमिक सुधार होगा।',
    familyHi:
      'पिता, गुरु या वरिष्ठ सदस्यों से प्रेरणा व सहयोग प्राप्त होगा।',
    healthHi:
      'सकारात्मक विचार और सात्त्विक दिनचर्या से मन व शरीर दोनों शांत रहेंगे।',
    focusHi: 'स्वाध्याय, दीर्घकालिक लक्ष्य एवं मार्गदर्शन',
  },
  10: {
    toneHi: 'अति शुभ · कर्म एवं प्रतिष्ठा',
    toneLevel: 'uttam',
    chandrabalaLabelHi: 'प्रबल चन्द्रबल',
    summaryHi:
      'दशम भाव का चन्द्र गोचर करियर, पद-प्रतिष्ठा और सामाजिक सम्मान के लिए श्रेष्ठतम दिनों में से एक है।',
    careerHi:
      'महत्वपूर्ण निर्णय, प्रस्तुति या नेतृत्व भूमिका में आपको स्पष्ट सफलता और सम्मान मिलेगा।',
    financeHi:
      'कार्यक्षेत्र की उपलब्धियों से आर्थिक उन्नति का मार्ग प्रशस्त होगा।',
    familyHi:
      'कार्य और परिवार के बीच अच्छा संतुलन बना रहेगा; घर के लोग आपकी प्रगति पर प्रसन्न होंगे।',
    healthHi:
      'ऊर्जा उत्तम रहेगी; कार्य के बीच छोटे विश्राम लेना न भूलें।',
    focusHi: 'नेतृत्व, प्रमुख दायित्व एवं कर्म-सिद्धि',
  },
  11: {
    toneHi: 'अति शुभ · लाभ एवं इच्छापूर्ति',
    toneLevel: 'uttam',
    chandrabalaLabelHi: 'प्रबल चन्द्रबल',
    summaryHi:
      'एकादश (लाभ) भाव का चन्द्र गोचर आय वृद्धि, मित्र-सहयोग और मनोकामना पूर्ति का उत्कृष्ट संयोग बना रहा है।',
    careerHi:
      'नेटवर्किंग, नए प्रस्ताव और महत्वपूर्ण लक्ष्यों की सिद्धि के लिए दिन अत्यंत अनुकूल है।',
    financeHi:
      'वित्तीय लाभ, बोनस या पूर्व निवेश से शुभ परिणाम मिलने की प्रबल संभावना है।',
    familyHi:
      'मित्रों और परिवार के साथ उत्सव या सुखद मुलाकात का अवसर बनेगा।',
    healthHi:
      'उत्साह और शारीरिक तंदुरुस्ती दोनों उत्तम स्तर पर रहेंगे।',
    focusHi: 'लक्ष्य-पूर्ति, लाभ संयोग एवं शुभ संपर्क',
  },
  12: {
    toneHi: 'संयम · विश्राम एवं आध्यात्मिकता',
    toneLevel: 'sanyam',
    chandrabalaLabelHi: 'संयम आवश्यक',
    summaryHi:
      'द्वादश भाव का चन्द्र गोचर बाहरी व्यस्तता कम कर विश्राम, ध्यान और व्यय-नियंत्रण का संदेश देता है।',
    careerHi:
      'पर्दे के पीछे की तैयारी, शोध या विदेशी संपर्कों से जुड़े कार्य शांत भाव से आगे बढ़ेंगे।',
    financeHi:
      'व्यर्थ व्यय पर अंकुश रखें और बजट के अनुसार ही खर्च करें।',
    familyHi:
      'थोड़ा एकांत और शांत संवाद पारिवारिक सौहार्द को बनाए रखेगा।',
    healthHi:
      'आँखों व निद्रा का विशेष ध्यान रखें; सोने से पूर्व शांत ध्यान लाभकारी है।',
    focusHi: 'व्यय-संयम, ध्यान एवं शांत तैयारी',
  },
};

export interface TarabalaResult {
  taraNumber: number; // 1..9
  nameHi: string;
  quality: 'shubh' | 'madhyam' | 'sanyam';
  summaryHi: string;
}

const TARABALA_TABLE: Record<number, Omit<TarabalaResult, 'taraNumber'>> = {
  1: {
    nameHi: 'जन्म तारा',
    quality: 'madhyam',
    summaryHi: 'शारीरिक ऊर्जा व संयम पर ध्यान दें',
  },
  2: {
    nameHi: 'सम्पत् तारा',
    quality: 'shubh',
    summaryHi: 'समृद्धि, कार्यसिद्धि एवं शुभ लाभ',
  },
  3: {
    nameHi: 'विपत् तारा',
    quality: 'sanyam',
    summaryHi: 'जल्दबाज़ी व बड़े जोखिम से बचें',
  },
  4: {
    nameHi: 'क्षेम तारा',
    quality: 'shubh',
    summaryHi: 'सुख, सुरक्षा एवं शांतिदायक दिवस',
  },
  5: {
    nameHi: 'प्रत्यरि तारा',
    quality: 'sanyam',
    summaryHi: 'वाद-विवाद टालकर धैर्य रखें',
  },
  6: {
    nameHi: 'साधक तारा',
    quality: 'shubh',
    summaryHi: 'प्रयासों व साधना में स्पष्ट सफलता',
  },
  7: {
    nameHi: 'नैधन (वध) तारा',
    quality: 'sanyam',
    summaryHi: 'नए बड़े संकल्प स्थगित रखना श्रेष्ठ',
  },
  8: {
    nameHi: 'मित्र तारा',
    quality: 'shubh',
    summaryHi: 'मित्रों व सहयोगियों से अनुकूल सहायता',
  },
  9: {
    nameHi: 'अतिमित्र तारा',
    quality: 'shubh',
    summaryHi: 'अत्यंत शुभ, सौहार्दपूर्ण एवं फलदायी',
  },
};

export function computeTarabala(
  janmaNakshatraIdx: number,
  todayMoonLongitude: number
): TarabalaResult {
  const t = taraStrength(janmaNakshatraIdx, todayMoonLongitude);
  const entry = TARABALA_TABLE[t.number] ?? TARABALA_TABLE[1];
  if (!t.relieved) return { taraNumber: t.number, ...entry, quality: t.quality };
  return { taraNumber: t.number, ...entry, quality: t.quality, nameHi: `${entry.nameHi}${taraNote(t).hi}`, summaryHi: 'इस आवृत्ति में वर्जित नहीं; रोज़ के काम चल सकते हैं' };
}

export interface ComputedDailyRashifal {
  /** आम भाषा में मतलब */
  plain?: PlainReading;
  rashiMeta: RashiMeta;
  todayMoonRashiHi: string;
  gocharHouse: number;
  forecast: GocharHouseForecast;
  tarabala: TarabalaResult | null;
  abhijit: TimeWindow | undefined;
}

function computeDailyRashifalCore(
  panchang: PanchangData,
  activeRashiIdx: number,
  janmaNakshatraIdx?: number | null
): ComputedDailyRashifal {
  const safeRashiIdx = ((activeRashiIdx % 12) + 12) % 12;
  const todayMoonRashiIdx = Math.max(
    0,
    RASHI_NAMES_HI.indexOf(panchang.chandraRashiHi)
  );
  const gocharHouse = ((todayMoonRashiIdx - safeRashiIdx + 12) % 12) + 1;

  const rashiMeta = RASHI_META_TABLE[safeRashiIdx] ?? RASHI_META_TABLE[0];
  const forecast =
    CHANDRA_GOCHAR_FORECASTS[gocharHouse] ?? CHANDRA_GOCHAR_FORECASTS[1];

  const tarabala =
    typeof janmaNakshatraIdx === 'number' && janmaNakshatraIdx >= 0
      ? computeTarabala(janmaNakshatraIdx, panchang.moonLongitude)
      : null;

  const abhijit = panchang.shubhMuhurats.find((m) => m.id === 'abhijit');

  return {
    rashiMeta,
    todayMoonRashiHi: panchang.chandraRashiHi,
    gocharHouse,
    forecast,
    tarabala,
    abhijit,
  };
}

export function computeDailyRashifal(
  ...args: Parameters<typeof computeDailyRashifalCore>
): ComputedDailyRashifal {
  return withPlain(attachRashifalPlain, computeDailyRashifalCore(...args));
}
