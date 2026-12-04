import {
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
} from './vedicKundali';
import { AshtakavargaPlanetKey, AshtakavargaReport } from './ashtakavarga';

export type LalKitabVerdict = 'good' | 'mixed' | 'challenging';

export interface LalKitabPlanetEvaluation {
  planet: KundaliPlanetPosition;
  verdict: LalKitabVerdict;
  verdictLabelHi: string;
  pakkaGharHi: string;
  houseStatusHi: string;
  bavBindus: number | null;
  goodEffectsHi: string[];
  badEffectsHi: string[];
  behaviourTendencyHi: string;
  improvementActionHi: string;
  lalKitabHomeRemediesHi: string[];
  precautionsHi: string[];
}

export interface LalKitabRinEvaluation {
  id: string;
  nameHi: string;
  present: boolean;
  triggerDetailHi: string;
  goodIfClearHi: string;
  badIfPresentHi: string;
  behaviourSignHi: string;
  homeRemedyHi: string;
}

export interface EasternAstrologyProfile {
  birthYear: number;
  animalNameHi: string;
  animalNameEn: string;
  easternElementHi: string;
  easternElementEn: string;
  polarityHi: string;
  vedicTattvaHi: string;
  elementBridgeSummaryHi: string;
  goodQualitiesHi: string[];
  challengingQualitiesHi: string[];
  behaviourGuidanceHi: string;
  homeHarmonyRemediesHi: string[];
}

export interface BirthChartHouseReading {
  houseNumber: number;
  rashiNameHi: string;
  titleHi: string;
  domainHi: string;
  savBindus: number;
  occupantsHi: string[];
  verdict: LalKitabVerdict;
  verdictLabelHi: string;
  goodSummaryHi: string;
  badSummaryHi: string;
  behaviourImprovementHi: string;
  homeRemedyHi: string;
}

export interface LalKitabAndEasternReport {
  planets: LalKitabPlanetEvaluation[];
  goodPlanets: LalKitabPlanetEvaluation[];
  challengingPlanets: LalKitabPlanetEvaluation[];
  rins: LalKitabRinEvaluation[];
  activeRinCount: number;
  eastern: EasternAstrologyProfile;
  birthChartHouses: BirthChartHouseReading[];
  overallBirthChartSummaryHi: string;
}

interface LalKitabPlanetSpec {
  pakkaHouses: number[];
  pakkaGharHi: string;
  exaltedHouses: number[];
  debilitatedHouses: number[];
  friendlyHouses: number[];
  challengingHouses: number[];
  goodEffectsHi: string[];
  badEffectsHi: string[];
  goodBehaviourHi: string;
  challengingBehaviourHi: string;
  improvementActionHi: string;
  lalKitabHomeRemediesHi: string[];
  precautionsHi: string[];
}

const LAL_KITAB_PLANET_SPECS: Record<PlanetKey, LalKitabPlanetSpec> = {
  sun: {
    pakkaHouses: [1],
    pakkaGharHi: 'प्रथम भाव (१)',
    exaltedHouses: [1, 5, 9],
    debilitatedHouses: [7, 6, 10],
    friendlyHouses: [1, 2, 4, 5, 8, 9, 11],
    challengingHouses: [6, 7, 10, 12],
    goodEffectsHi: [
      'शासन-प्रशासन, मान-सम्मान, पिता से सहयोग और आत्मनिर्भर नेतृत्व का प्रबल योग बनता है।',
      'संकल्प शक्ति दृढ़ रहती है और समाज में विश्वसनीय छवि स्वतः निर्मित होती है।',
    ],
    badEffectsHi: [
      'अहंकार, पिता या वरिष्ठों से वैचारिक तनाव, हृदय/आँखों की थकान या सरकारी कार्यों में विलंब संभव है।',
      'आत्मविश्वास में उतार-चढ़ाव आने पर सही अवसर समय पर नहीं पकड़े जाते।',
    ],
    goodBehaviourHi:
      'तेजस्वी, सत्यनिष्ठ, उदार और वचन के पक्के स्वभाव से परिवार व कार्यस्थल में सम्मान मिलता है।',
    challengingBehaviourHi:
      'जल्दी क्रोधित होना, अनावश्यक हठ करना या श्रेय न मिलने पर निराश हो जाना सूर्य के असंतुलन के लक्षण हैं।',
    improvementActionHi:
      'सूर्योदय से पूर्व उठना, पिता व बड़ों का सम्मान करना और किए गए वादे को समय पर पूरा करना सूर्य को तुरंत नेक बनाता है।',
    lalKitabHomeRemediesHi: [
      'घर से निकलने से पहले थोड़ा गुड़ खाकर पानी पिएँ (लाल किताब का प्रमुख सूर्य उपाय)।',
      'ताँबे के लोटे से प्रातः उगते सूर्य को जल अर्पित करें और ताँबे का एक चौकोर टुकड़ा पर्स/घर में सुरक्षित रखें।',
      'रविवार को गेहूँ या गुड़ का दान करें और घर के पूर्व दिशा में पर्याप्त प्राकृतिक प्रकाश रखें।',
    ],
    precautionsHi: [
      'लाल किताब अनुसार मुफ्त या बिना परिश्रम का उपहार/इलेक्ट्रॉनिक वस्तु स्वीकार न करें।',
      'रात के समय घर में अनावश्यक कलह और झूठे आश्वासन देने से बचें।',
    ],
  },
  moon: {
    pakkaHouses: [4],
    pakkaGharHi: 'चतुर्थ भाव (४)',
    exaltedHouses: [2, 4],
    debilitatedHouses: [8, 6, 12],
    friendlyHouses: [1, 2, 3, 4, 5, 7, 9],
    challengingHouses: [6, 8, 10, 11, 12],
    goodEffectsHi: [
      'माता का आशीर्वाद, मानसिक शांति, गृह-सुख, तरल धन (कैश फ्लो) और स्नेहपूर्ण संबंधों में वृद्धि होती है।',
      'अंतर्ज्ञान और रचनात्मक कल्पना शक्ति निर्णयों को सहज व सटीक बनाती है।',
    ],
    badEffectsHi: [
      'मन में अकारण चिंता, भावनात्मक अस्थिरता, नींद की कमी या घर के सुख-साधनों में बाधा आ सकती है।',
      'शीत-कफ प्रवृत्ति और धन हाथ में न टिकने जैसी समस्याएँ बढ़ सकती हैं।',
    ],
    goodBehaviourHi:
      'सौम्य, सहानुभूतिपूर्ण, शांत और परिवार को जोड़कर चलने वाला व्यवहार सबको आकर्षित करता है।',
    challengingBehaviourHi:
      'छोटी बातों पर मन भारी होना, बार-बार विचार बदलना या पुरानी बातों को पकड़े रहना चन्द्रमा के कमजोर होने का संकेत है।',
    improvementActionHi:
      'माता के चरण स्पर्श करना, पानी की बर्बादी रोकना और रात्रि सोने से पहले शांत मन से कृतज्ञता लिखना मन को स्थिर करता है।',
    lalKitabHomeRemediesHi: [
      'चाँदी के गिलास में जल पिएँ या चाँदी का छोटा चौकोर टुकड़ा हमेशा अपने पास रखें।',
      'घर के ईशान कोण या पूजा स्थान में वर्षा का जल या गंगाजल स्वच्छ काँच की बोतल में रखें।',
      'सोमवार को चावल, दूध या सफेद मिठाई का दान करें और रात्रि में दूध पीने से बचें (यदि चन्द्रमा ६, ८, १२ में हो)।',
    ],
    precautionsHi: [
      'घर में टपकते नल, सीलन या रुका हुआ गंदा पानी न रहने दें — यह चन्द्रमा को बद करता है।',
      'माता या वृद्ध स्त्रियों का दिल दुखाने वाली कटु भाषा से पूर्णतः बचें।',
    ],
  },
  mars: {
    pakkaHouses: [3, 8],
    pakkaGharHi: 'तृतीय व अष्टम भाव (३, ८)',
    exaltedHouses: [10, 1, 3],
    debilitatedHouses: [4, 8],
    friendlyHouses: [1, 2, 3, 5, 9, 10, 11],
    challengingHouses: [4, 6, 7, 8, 12],
    goodEffectsHi: [
      'अदम्य साहस, भूमि-संपत्ति लाभ, भाई-बंधुओं का सहयोग और कठिन चुनौतियों में विजय मिलती है (मंगल नेक)।',
      'शारीरिक ऊर्जा, खेल/तकनीकी दक्षता और त्वरित क्रियान्वयन क्षमता श्रेष्ठ रहती है।',
    ],
    badEffectsHi: [
      'आवेगपूर्ण क्रोध, रक्तचाप/चोट की आशंका, भाई-बंधुओं या जीवनसाथी से टकराव और संपत्ति विवाद (मंगल बद) हो सकते हैं।',
      'बिना सोचे-समझे लिए गए कदमों से बना-बनाया कार्य बिगड़ सकता है।',
    ],
    goodBehaviourHi:
      'निडर, स्पष्टवादी, निष्ठावान और संकट में दूसरों की रक्षा करने वाला व्यवहार मंगल नेक की पहचान है।',
    challengingBehaviourHi:
      'क्षणिक गुस्सा, अधीरता, बहस में जीतने की ज़िद और कटु शब्द बोलना मंगल बद के प्रमुख व्यवहार संकेत हैं।',
    improvementActionHi:
      'नियमित शारीरिक व्यायाम से अतिरिक्त ऊर्जा को सही दिशा दें और क्रोध आने पर १० सेकंड मौन रहने का अभ्यास करें।',
    lalKitabHomeRemediesHi: [
      'लाल किताब अनुसार मंगलवार को मीठी रोटी (गुड़ मिली) या मीठे बिस्किट कुत्तों/पक्षियों को खिलाएँ।',
      'घर में शुद्ध शहद या सौंफ की छोटी लाल पोटली रसोई या शयनकक्ष में सुरक्षित रखें।',
      'भाई-बहनों व सहकर्मियों के साथ मधुर संबंध रखें और मंगलवार को हनुमान चालीसा का पाठ करें।',
    ],
    precautionsHi: [
      'रसोई या दक्षिण दिशा में जंग लगे लोहे, टूटे हथियार या बेकार का कबाड़ इकट्ठा न करें।',
      'क्रोध में आकर बड़े वित्तीय निर्णय या संबंध तोड़ने वाले शब्द न बोलें।',
    ],
  },
  mercury: {
    pakkaHouses: [7],
    pakkaGharHi: 'सप्तम भाव (७)',
    exaltedHouses: [6, 1, 2],
    debilitatedHouses: [12, 8, 9],
    friendlyHouses: [1, 2, 4, 5, 6, 7, 10, 11],
    challengingHouses: [3, 8, 9, 12],
    goodEffectsHi: [
      'तीक्ष्ण व्यापारिक बुद्धि, मधुर व प्रभावी संवाद, लेखन-गणित दक्षता और मित्रों-रिश्तेदारों से लाभ मिलता है।',
      'जटिल परिस्थितियों में भी चतुर व व्यावहारिक समाधान खोजने की क्षमता रहती है।',
    ],
    badEffectsHi: [
      'निर्णय में भ्रम, वाणी के कारण गलतफहमी, त्वचा/तंत्रिका तनाव या व्यापारिक लेन-देन में चूक हो सकती है।',
      'बहन, बुआ या मौसी से संबंधों में दूरी आने पर बुध के शुभ फल घटते हैं।',
    ],
    goodBehaviourHi:
      'हाज़िरजवाब, विनम्र, व्यवस्थित और हर बात को तार्किक ढंग से समझाने वाला व्यवहार सबको प्रभावित करता है।',
    challengingBehaviourHi:
      'अधिक बोलकर राज़ उगल देना, एक साथ कई योजनाओं में भटकना या व्यंग्यपूर्ण बोलना बुध असंतुलन दर्शाता है।',
    improvementActionHi:
      'अपने कागज़ात, हिसाब-किताब और वाणी को स्वच्छ व सटीक रखें; सुनने की आदत को बोलने से अधिक महत्व दें।',
    lalKitabHomeRemediesHi: [
      'बुधवार को हरी साबुत मूँग भिगोकर पक्षियों को डालें या गाय को हरा चारा खिलाएँ।',
      'बहन, बुआ या कन्याओं को बुधवार को हरे वस्त्र या मीठा उपहार देकर आशीर्वाद लें।',
      'लाल किताब अनुसार दाँतों को फिटकरी या नीम से स्वच्छ रखना और घर में तुलसी/हरे पौधे लगाना बुध को शुभ करता है।',
    ],
    precautionsHi: [
      'घर में चौड़े पत्तों वाले काँटेदार पौधे, बंद घड़ियाँ या टूटी कलम/इलेक्ट्रॉनिक सामान न रखें।',
      'गपशप, कटु व्यंग्य और बिना पढ़े दस्तावेज़ पर हस्ताक्षर करने से बचें।',
    ],
  },
  jupiter: {
    pakkaHouses: [2, 5, 9, 11, 12],
    pakkaGharHi: 'द्वितीय, पंचम, नवम, एकादश व द्वादश (२, ५, ९, ११, १२)',
    exaltedHouses: [4, 1, 2, 5, 9],
    debilitatedHouses: [10, 6, 7],
    friendlyHouses: [1, 2, 4, 5, 8, 9, 11, 12],
    challengingHouses: [3, 6, 7, 10],
    goodEffectsHi: [
      'उच्च विवेक, धर्म-कर्म में निष्ठा, आर्थिक समृद्धि, संतान व शिक्षा सुख और संकट में दैवीय संरक्षण प्राप्त होता है।',
      'समाज में सलाहकार, शिक्षक या मार्गदर्शक के रूप में स्थायी प्रतिष्ठा बनती है।',
    ],
    badEffectsHi: [
      'सोना/धन रुकने में बाधा, शिक्षा या कार्य में अनावश्यक विलंब, पाचन/यकृत आलस्य या बड़ों की सलाह की अनदेखी हो सकती है।',
      'अति-आत्मविश्वास में आकर व्यावहारिक पहलुओं को नज़रअंदाज़ करने का जोखिम रहता है।',
    ],
    goodBehaviourHi:
      'दूरदर्शी, न्यायप्रिय, शांत, क्षमाशील और दूसरों का मार्गदर्शन करने वाला सात्त्विक व्यवहार गुरु की कृपा दर्शाता है।',
    challengingBehaviourHi:
      'बिना पूछे उपदेश देना, आलस्य करना या गुरुजनों व परंपरागत मूल्यों के प्रति अधीर होना गुरु के मंद होने के संकेत हैं।',
    improvementActionHi:
      'प्रतिदिन कुछ मिनट ज्ञानवर्धक स्वाध्याय करें, बड़ों का सम्मान करें और अपनी वाणी में शालीनता व धैर्य रखें।',
    lalKitabHomeRemediesHi: [
      'माथे, नाभि और जीभ पर शुद्ध केसर या हल्दी का तिलक लगाएँ (लाल किताब का अत्यंत प्रभावी गुरु उपाय)।',
      'गुरुवार को चने की दाल, पीले फल या धार्मिक पुस्तक किसी मंदिर या ज़रूरतमंद विद्यार्थी को दान करें।',
      'घर में पीपल के वृक्ष को जल चढ़ाएँ (रविवार छोड़कर) और पूजा कक्ष को स्वच्छ व सुगंधित रखें।',
    ],
    precautionsHi: [
      'किसी साधु, शिक्षक या वृद्ध व्यक्ति का उपहास न करें और झूठी गवाही देने से दूर रहें।',
      'यदि गुरु सप्तम या दशम में हो तो घर के भीतर बड़े मंदिर की भारी मूर्तियाँ रखने के बजाय सादा पूजा स्थान रखें।',
    ],
  },
  venus: {
    pakkaHouses: [7],
    pakkaGharHi: 'सप्तम भाव (७)',
    exaltedHouses: [12, 2, 4, 7],
    debilitatedHouses: [6, 1, 9],
    friendlyHouses: [2, 3, 4, 5, 7, 11, 12],
    challengingHouses: [1, 6, 8, 9, 10],
    goodEffectsHi: [
      'दांपत्य प्रेम, कला-सौंदर्य बोध, वाहन व गृह-सुख, समृद्ध जीवनशैली और मधुर सामाजिक संबंध प्राप्त होते हैं।',
      'सृजनात्मकता, आतिथ्य और सुरुचिपूर्ण प्रस्तुति से करियर व व्यापार में आकर्षण बढ़ता है।',
    ],
    badEffectsHi: [
      'वैवाहिक तनाव, अनावश्यक विलासिता पर व्यय, त्वचा/हार्मोन असंतुलन या आलस्य के कारण लक्ष्य से भटकाव हो सकता है।',
      'स्वच्छता व व्यवस्था की कमी से धन-लक्ष्मी का प्रवाह मंद पड़ता है।',
    ],
    goodBehaviourHi:
      'सुरुचिपूर्ण, स्नेही, कलाप्रेमी, स्वच्छ और जीवनसाथी के प्रति सम्मानजनक व्यवहार शुक्र को प्रबल बनाता है।',
    challengingBehaviourHi:
      'दिखावे पर अधिक खर्च, संबंधों में अविश्वास या अस्त-व्यस्त रहन-सहन शुक्र के कमजोर होने का सूचक है।',
    improvementActionHi:
      'स्वच्छ, सलीकेदार वस्त्र धारण करें, जीवनसाथी का सम्मान करें और आय का एक निश्चित भाग सुरक्षित बचत में रखें।',
    lalKitabHomeRemediesHi: [
      'प्रतिदिन भोजन से पहली रोटी या ग्रास गाय के लिए निकालें (लाल किताब का श्रेष्ठ शुक्र उपाय)।',
      'शुक्रवार को दही, खीर या सफेद वस्त्र का दान करें और स्वयं स्वच्छ व हल्की प्राकृतिक सुगंध का प्रयोग करें।',
      'घर के शयनकक्ष और बैठक को व्यवस्थित, स्वच्छ और ताज़ी हवा से युक्त रखें।',
    ],
    precautionsHi: [
      'फटे-पुराने, गंदे कपड़े पहनने और घर में टूटे आइने या सूखे फूल रखने से शुक्र अशुभ फल देता है।',
      'संबंधों में निष्ठा रखें और अनावश्यक दिखावे के लिए ऋण न लें।',
    ],
  },
  saturn: {
    pakkaHouses: [8, 10],
    pakkaGharHi: 'अष्टम व दशम भाव (८, १०)',
    exaltedHouses: [7, 10, 11],
    debilitatedHouses: [1, 4, 5],
    friendlyHouses: [2, 3, 6, 7, 8, 10, 11],
    challengingHouses: [1, 4, 5, 9, 12],
    goodEffectsHi: [
      'अटूट कर्मनिष्ठा, दीर्घायु, स्थायी संपत्ति, न्यायप्रिय नेतृत्व और कठिन परिश्रम से अमिट सफलता मिलती है।',
      'तकनीक, प्रबंधन, कानून, उद्योग और दीर्घकालिक निवेश में गहरी स्थिरता आती है।',
    ],
    badEffectsHi: [
      'कार्यों में बार-बार विलंब, जोड़ों/पीठ की थकान, निराशावाद या अनुचित शॉर्टकट से हानि हो सकती है।',
      'अधीनस्थों या श्रमिकों के प्रति कठोरता शनि के अशुभ प्रभाव को तीव्र करती है।',
    ],
    goodBehaviourHi:
      'धैर्यवान, समयनिष्ठ, ईमानदार, मितव्ययी और श्रम का सम्मान करने वाला स्वभाव शनि देव को अत्यंत प्रिय है।',
    challengingBehaviourHi:
      'काम टालना (आलस्य), अनावश्यक संदेह, कठोर आलोचना या नैतिक नियम तोड़ना शनि के बद होने के लक्षण हैं।',
    improvementActionHi:
      'हर कार्य समय पर और पूरी ईमानदारी से करें, श्रमजीवियों व बुजुर्गों के प्रति विनम्र रहें और नियमित दिनचर्या अपनाएँ।',
    lalKitabHomeRemediesHi: [
      'शनिवार को कटोरी में सरसों के तेल में अपना चेहरा देखकर (छाया दान) किसी ज़रूरतमंद को दान करें।',
      'कौवों, काले कुत्ते या चींटियों को भोजन दें और शनिवार संध्या पीपल के नीचे सरसों के तेल का दीपक जलाएँ।',
      'लाल किताब अनुसार दाँतों की स्वच्छता रखें और घर के पश्चिम दिशा को साफ-सुथरा व व्यवस्थित रखें।',
    ],
    precautionsHi: [
      'कभी भी मुफ़्त में लोहा, चमड़ा, काला कपड़ा या सरसों का तेल किसी से न लें।',
      'झूठ, नशा, अनैतिक लाभ और अधीनस्थों के शोषण से पूर्णतः दूर रहें।',
    ],
  },
  rahu: {
    pakkaHouses: [12],
    pakkaGharHi: 'द्वादश भाव (१२)',
    exaltedHouses: [3, 6],
    debilitatedHouses: [9, 12, 8],
    friendlyHouses: [3, 4, 6, 10, 11],
    challengingHouses: [1, 2, 5, 7, 8, 9, 12],
    goodEffectsHi: [
      'असाधारण दूरदृष्टि, आधुनिक तकनीक/विदेश संपर्क में सफलता, अचानक बड़े अवसर और लीक से हटकर सोचने की प्रतिभा मिलती है।',
      'रणनीतिक सूझबूझ से आप जटिल आधुनिक चुनौतियों को अवसर में बदल सकते हैं।',
    ],
    badEffectsHi: [
      'अकारण भ्रम, मानसिक उद्वेग, अनिद्रा, आकस्मिक बाधा या जल्दबाज़ी में लिए गलत निवेश का जोखिम रहता है।',
      'ससुराल पक्ष या इलेक्ट्रॉनिक उपकरणों से जुड़ी अनपेक्षित उलझनें आ सकती हैं।',
    ],
    goodBehaviourHi:
      'नवाचारी, साहसी, आधुनिक दृष्टिकोण वाला और बड़े सपनों को यथार्थ में बदलने वाला व्यवहार राहु की शुभ शक्ति है।',
    challengingBehaviourHi:
      'अत्यधिक सोचना, शंका करना, रात्रि देर तक जागना या रातोंरात बड़े परिणाम की अपेक्षा रखना राहु का असंतुलन है।',
    improvementActionHi:
      'रसोई में बैठकर सात्त्विक भोजन करें, रात्रि स्क्रीन समय घटाएँ और किसी भी बड़े निर्णय से पहले तथ्य दो बार जाँचें।',
    lalKitabHomeRemediesHi: [
      'लाल किताब का प्रसिद्ध उपाय: घर की रसोई में बैठकर भोजन करें और अपनी थाली/बर्तन स्वच्छ रखें।',
      'चाँदी की छोटी ठोस गोली या चौकोर टुकड़ा पर्स में रखें तथा ससुराल पक्ष से मधुर संबंध बनाए रखें।',
      'शनिवार को जौ या सूखा नारियल बहते जल में प्रवाहित करें अथवा पक्षियों को सतनाजा (सात अनाज) डालें।',
    ],
    precautionsHi: [
      'घर की छत, सीढ़ियों के नीचे या शौचालय के पास कबाड़, टूटे इलेक्ट्रॉनिक्स और बंद घड़ियाँ बिल्कुल न रखें।',
      'जल्दबाज़ी में अज्ञात योजनाओं में धन लगाने और अफ़वाहों पर विश्वास करने से बचें।',
    ],
  },
  ketu: {
    pakkaHouses: [6],
    pakkaGharHi: 'षष्ठ भाव (६)',
    exaltedHouses: [9, 12],
    debilitatedHouses: [3, 6, 8],
    friendlyHouses: [1, 2, 6, 9, 11, 12],
    challengingHouses: [3, 4, 5, 7, 8, 10],
    goodEffectsHi: [
      'गहरी आध्यात्मिक अंतर्दृष्टि, शोध में निपुणता, निष्काम सेवा, गूढ़ ज्ञान और सूक्ष्म सत्य को पहचानने की अद्भुत शक्ति मिलती है।',
      'भौतिक कोलाहल के बीच भी आंतरिक स्पष्टता और संतोष बना रहता है।',
    ],
    badEffectsHi: [
      'अचानक वैराग्य या एकाकीपन, पैरों/जोड़ों में थकान, कार्य के बीच अचानक रुचि हट जाना या अस्पष्ट चिंता संभव है।',
      'व्यावहारिक संवाद कम होने से करीबी लोग आपको गलत समझ सकते हैं।',
    ],
    goodBehaviourHi:
      'अंतर्मुखी विवेक, सादगी, सूक्ष्म विश्लेषण और निस्वार्थ सहायता करने का भाव केतु की उच्च अवस्था है।',
    challengingBehaviourHi:
      'अचानक लोगों से कट जाना, बिना बताए योजना बदलना या मन की बात साझा न करना केतु असंतुलन का संकेत है।',
    improvementActionHi:
      'आध्यात्मिक चिंतन के साथ व्यावहारिक ज़िम्मेदारियों को संतुलित रखें और प्रियजनों से नियमित खुला संवाद करें।',
    lalKitabHomeRemediesHi: [
      'लाल किताब का सर्वश्रेष्ठ केतु उपाय: प्रतिदिन दो-रंगे (चितकबरे) या गली के कुत्ते को रोटी/बिस्किट खिलाएँ।',
      'कान में सोना पहनना या माथे पर हल्दी/केसर का तिलक लगाना केतु की ऊर्जा को शुभ बनाता है।',
      'मंगलवार या शनिवार को काला-सफेद कंबल अथवा तिल किसी ज़रूरतमंद को दान करें और श्री गणेश का स्मरण करें।',
    ],
    precautionsHi: [
      'किसी पशु, विशेषकर कुत्ते को कष्ट न दें और अपने पैरों व जूतों को स्वच्छ व व्यवस्थित रखें।',
      'संबंधों या करियर में अचानक बिना विचारे दूरी बनाने के निर्णय से बचें।',
    ],
  },
};

function evaluateLalKitabPlanets(
  kundali: KundaliData,
  ashtakavargaReport: AshtakavargaReport
): LalKitabPlanetEvaluation[] {
  return kundali.planets.map((planet) => {
    const spec = LAL_KITAB_PLANET_SPECS[planet.key];
    const isPakka = spec.pakkaHouses.includes(planet.house);
    const isLkExalted = spec.exaltedHouses.includes(planet.house);
    const isLkDebilitated = spec.debilitatedHouses.includes(planet.house);
    const isLkFriendly = spec.friendlyHouses.includes(planet.house);
    const isLkChallenging = spec.challengingHouses.includes(planet.house);

    let bavBindus: number | null = null;
    if (planet.key !== 'rahu' && planet.key !== 'ketu') {
      const row = ashtakavargaReport.planetRows.find(
        (r) => r.key === (planet.key as AshtakavargaPlanetKey)
      );
      if (row) {
        bavBindus = row.bindusByHouse[planet.house - 1] ?? null;
      }
    }

    // Score combining Lal Kitab house rules + Vedic dignity + combustion + BAV
    let score = 50;
    if (isPakka) score += 20;
    if (isLkExalted) score += 16;
    if (isLkFriendly) score += 8;
    if (isLkDebilitated) score -= 20;
    if (isLkChallenging) score -= 10;

    if (planet.dignity === 'exalted' || planet.dignity === 'own') score += 12;
    else if (planet.dignity === 'debilitated') score -= 14;
    else if (planet.dignity === 'enemy') score -= 6;

    if (planet.isCombust) score -= 12;
    if (bavBindus !== null) {
      if (bavBindus >= 5) score += 8;
      else if (bavBindus <= 2) score -= 10;
    }

    let verdict: LalKitabVerdict = 'mixed';
    let verdictLabelHi = 'मिश्रित / संतुलित प्रभाव';
    if (score >= 66) {
      verdict = 'good';
      verdictLabelHi = 'नेक / शुभ स्थिति';
    } else if (score <= 42) {
      verdict = 'challenging';
      verdictLabelHi = 'बद / सुधार आवश्यक';
    }

    let houseStatusHi = `${planet.house}वाँ भाव (सामान्य स्थिति)`;
    if (isPakka && isLkExalted) {
      houseStatusHi = `भाव ${planet.house} — पक्का घर एवं लाल किताब उच्च स्थान`;
    } else if (isPakka) {
      houseStatusHi = `भाव ${planet.house} — लाल किताब पक्का घर (स्व-स्थान)`;
    } else if (isLkExalted) {
      houseStatusHi = `भाव ${planet.house} — लाल किताब उच्च / शुभ भाव`;
    } else if (isLkDebilitated) {
      houseStatusHi = `भाव ${planet.house} — लाल किताब नीच / संवेदनशील भाव`;
    } else if (isLkChallenging) {
      houseStatusHi = `भाव ${planet.house} — चुनौतीपूर्ण / श्रमसाध्य भाव`;
    } else if (isLkFriendly) {
      houseStatusHi = `भाव ${planet.house} — मित्र एवं सहायक भाव`;
    }

    const behaviourTendencyHi =
      verdict === 'good'
        ? spec.goodBehaviourHi
        : verdict === 'challenging'
        ? spec.challengingBehaviourHi
        : `${spec.goodBehaviourHi} (तनाव बढ़ने पर: ${spec.challengingBehaviourHi})`;

    return {
      planet,
      verdict,
      verdictLabelHi,
      pakkaGharHi: spec.pakkaGharHi,
      houseStatusHi,
      bavBindus,
      goodEffectsHi: spec.goodEffectsHi,
      badEffectsHi: spec.badEffectsHi,
      behaviourTendencyHi,
      improvementActionHi: spec.improvementActionHi,
      lalKitabHomeRemediesHi: spec.lalKitabHomeRemediesHi,
      precautionsHi: spec.precautionsHi,
    };
  });
}

function evaluateLalKitabRins(kundali: KundaliData): LalKitabRinEvaluation[] {
  const byKey = new Map<PlanetKey, KundaliPlanetPosition>();
  for (const p of kundali.planets) {
    byKey.set(p.key, p);
  }

  const sun = byKey.get('sun');
  const moon = byKey.get('moon');
  const mercury = byKey.get('mercury');
  const venus = byKey.get('venus');
  const saturn = byKey.get('saturn');
  const rahu = byKey.get('rahu');
  const ketu = byKey.get('ketu');

  // 1. Pitra Rin (Mercury, Venus or Rahu in 2, 5, 9, or 12)
  const pitraTriggers = [mercury, venus, rahu]
    .filter((p): p is KundaliPlanetPosition => Boolean(p && [2, 5, 9, 12].includes(p.house)))
    .map((p) => `${p.nameHi} (भाव ${p.house})`);
  const pitraPresent = pitraTriggers.length >= 2 || Boolean(rahu && [2, 5, 9].includes(rahu.house));

  // 2. Matri Rin (Ketu in 4th house)
  const matriPresent = Boolean(ketu && ketu.house === 4);

  // 3. Self / Swayam Rin (Venus, Saturn or Rahu in 5th house)
  const selfTriggers = [venus, saturn, rahu]
    .filter((p): p is KundaliPlanetPosition => Boolean(p && p.house === 5))
    .map((p) => `${p.nameHi} (भाव 5)`);
  const selfPresent = selfTriggers.length > 0;

  // 4. Stri Rin (Sun, Moon or Rahu in 2nd or 7th house)
  const striTriggers = [sun, moon, rahu]
    .filter((p): p is KundaliPlanetPosition => Boolean(p && [2, 7].includes(p.house)))
    .map((p) => `${p.nameHi} (भाव ${p.house})`);
  const striPresent = striTriggers.length >= 2 || Boolean(rahu && rahu.house === 7);

  // 5. Relatives / Sambandhi Rin (Mercury or Ketu in 1st or 8th house)
  const relTriggers = [mercury, ketu]
    .filter((p): p is KundaliPlanetPosition => Boolean(p && [1, 8].includes(p.house)))
    .map((p) => `${p.nameHi} (भाव ${p.house})`);
  const relPresent = relTriggers.length > 0;

  return [
    {
      id: 'pitra-rin',
      nameHi: 'पितृ ऋण (पूर्वज व कुल-परंपरा ऋण)',
      present: pitraPresent,
      triggerDetailHi: pitraPresent
        ? `जन्म कुंडली में ${pitraTriggers.join(', ')} की स्थिति पितृ ऋण का संकेत देती है।`
        : 'द्वितीय, पंचम व नवम भाव में प्रमुख पितृ-ऋण योग नहीं बना है।',
      goodIfClearHi:
        'कुल-परंपरा, बुजुर्गों के आशीर्वाद और परिवार के नैतिक आधार से सहज सुरक्षा प्राप्त रहती है।',
      badIfPresentHi:
        'बनते कार्यों में अंतिम क्षण पर अड़चन, मान-सम्मान में अनावश्यक संदेह या पारिवारिक संपत्ति में विलंब आ सकता है।',
      behaviourSignHi:
        'बड़ों की परंपरागत सलाह के प्रति अधीरता या घर में बुजुर्गों के साथ संवाद कम होना।',
      homeRemedyHi:
        'परिवार के सभी सदस्यों से बराबर-बराबर धन एकत्र कर मंदिर में अन्न/पीपल सेवा में अर्पित करें और अमावस्या को पूर्वजों के निमित्त अन्नदान करें।',
    },
    {
      id: 'matri-rin',
      nameHi: 'मातृ ऋण (माता व गृह-शांति ऋण)',
      present: matriPresent,
      triggerDetailHi: matriPresent
        ? 'चतुर्थ भाव में केतु स्थित होने से लाल किताब अनुसार मातृ ऋण का योग बनता है।'
        : 'चतुर्थ भाव केतु-मुक्त है — मातृ ऋण सक्रिय नहीं है।',
      goodIfClearHi:
        'माता का स्नेह, गृह-सुख और मानसिक शांति स्वाभाविक रूप से सहयोगी बनी रहती है।',
      badIfPresentHi:
        'घर बदलने पर असुविधा, मानसिक अशांति या माता के स्वास्थ्य/सुख को लेकर चिंता बढ़ सकती है।',
      behaviourSignHi:
        'घर के भीतर छोटी बातों पर बेचैनी या माता के प्रति कृतज्ञता व्यक्त न कर पाना।',
      homeRemedyHi:
        'परिवार के सदस्यों से बराबर चाँदी/सिक्के एकत्र कर एक ही दिन बहते जल में प्रवाहित करें या माता के हाथों से मीठा ग्रहण कर आशीर्वाद लें।',
    },
    {
      id: 'swayam-rin',
      nameHi: 'स्वयं का ऋण (स्वावलंबन व विवेक ऋण)',
      present: selfPresent,
      triggerDetailHi: selfPresent
        ? `पंचम भाव में ${selfTriggers.join(', ')} की उपस्थिति स्वयं के ऋण का संकेत देती है।`
        : 'पंचम भाव में शुक्र/शनि/राहु का ऋण योग नहीं है।',
      goodIfClearHi:
        'व्यक्तिगत निर्णयों, शिक्षा और रचनात्मक योजनाओं में स्पष्ट दिशा बनी रहती है।',
      badIfPresentHi:
        'अपनी ही जल्दबाज़ी या पुराने नियमों की अनदेखी से शिक्षा, निवेश या प्रतिष्ठा में अनावश्यक बाधा आ सकती है।',
      behaviourSignHi:
        'बिना पूर्ण तैयारी जोखिम उठाना या स्वयं से किए गए अनुशासन के वादे तोड़ देना।',
      homeRemedyHi:
        'परिवार के सदस्यों के सहयोग से यज्ञ/सात्त्विक अन्न-सेवा कराएँ और प्रतिदिन प्रातः अपने कार्य का स्पष्ट संकल्प लिखें।',
    },
    {
      id: 'stri-rin',
      nameHi: 'स्त्री ऋण (दांपत्य व गृह-लक्ष्मी ऋण)',
      present: striPresent,
      triggerDetailHi: striPresent
        ? `द्वितीय/सप्तम भाव में ${striTriggers.join(', ')} की स्थिति स्त्री ऋण की ओर संकेत करती है।`
        : 'द्वितीय व सप्तम भाव में स्त्री ऋण का तीव्र योग नहीं है।',
      goodIfClearHi:
        'दांपत्य सौहार्द, परिवार की महिलाओं का सम्मान और गृह-लक्ष्मी की कृपा स्थिर रहती है।',
      badIfPresentHi:
        'मांगलिक अवसरों पर तनाव, वैवाहिक संवाद में दूरी या घर में समृद्धि रुकने जैसा अनुभव हो सकता है।',
      behaviourSignHi:
        'जीवनसाथी या घर की स्त्रियों के विचारों को अनसुना करना या संवाद में कठोरता।',
      homeRemedyHi:
        'घर की सभी स्त्रियों का सम्मान करें, शुक्रवार को सौ गायों/गौशाला में चारा सेवा में योगदान दें और जीवनसाथी को मीठा उपहार दें।',
    },
    {
      id: 'sambandhi-rin',
      nameHi: 'संबंधी ऋण (भाई-बंधु व मित्र ऋण)',
      present: relPresent,
      triggerDetailHi: relPresent
        ? `प्रथम/अष्टम भाव में ${relTriggers.join(', ')} होने से संबंधी ऋण का योग बनता है।`
        : 'प्रथम व अष्टम भाव में संबंधी ऋण योग सक्रिय नहीं है।',
      goodIfClearHi:
        'भाई-बहनों, मित्रों और सहकर्मियों के साथ सहयोगपूर्ण व भरोसेमंद संबंध बने रहते हैं।',
      badIfPresentHi:
        'जरूरत के समय रिश्तेदारों से गलतफहमी या त्यौहारों के समय स्वास्थ्य/मनमुटाव संभव है।',
      behaviourSignHi:
        'छोटी पारिवारिक बातों को मन में रखकर संवाद बंद कर लेना।',
      homeRemedyHi:
        'ज़रूरतमंद रोगियों को औषधि दान करें और भाई-बहनों/रिश्तेदारों के साथ विनम्र पहल कर संवाद पुनः जोड़ें।',
    },
  ];
}

const EASTERN_ANIMALS: {
  nameHi: string;
  nameEn: string;
  goodHi: string[];
  challengingHi: string[];
  behaviourHi: string;
  remedyHi: string;
}[] = [
  {
    nameHi: 'मूषक (Rat)',
    nameEn: 'Rat',
    goodHi: ['तीव्र सूझबूझ, संसाधन प्रबंधन और त्वरित अवसर पहचानने की कुशलता।', 'परिवार व मित्रों के प्रति निष्ठा और चतुर आर्थिक योजना।'],
    challengingHi: ['अधिक चिंता करना या छोटी-छोटी बातों को लेकर तनाव पाल लेना।'],
    behaviourHi: 'चंचलता घटाकर एक समय में एक मुख्य लक्ष्य पर केंद्रित रहें।',
    remedyHi: 'उत्तर दिशा को स्वच्छ व प्रकाशमय रखें और कार्य-मेज़ पर अनावश्यक कागज़ इकट्ठा न होने दें।',
  },
  {
    nameHi: 'वृषभ (Ox)',
    nameEn: 'Ox',
    goodHi: ['अडिग धैर्य, विश्वसनीयता, दीर्घकालिक परिश्रम और शांत नेतृत्व।', 'कठिन कार्य को भी बिना घबराए क्रमबद्ध पूर्ण करने की क्षमता।'],
    challengingHi: ['परिवर्तन के प्रति हठ या अपनी बात पर अत्यधिक अड़े रहना।'],
    behaviourHi: 'नए विचारों और लचीले दृष्टिकोण के लिए मन खुला रखें।',
    remedyHi: 'घर के पूर्वोत्तर हिस्से में स्वच्छ मिट्टी का पात्र या जीवंत हरा पौधा रखें।',
  },
  {
    nameHi: 'व्याघ्र (Tiger)',
    nameEn: 'Tiger',
    goodHi: ['स्वाभाविक साहस, करिश्माई व्यक्तित्व और अन्याय के विरुद्ध खड़े होने की शक्ति।', 'नए अभियान प्रारंभ करने में अद्भुत उत्साह।'],
    challengingHi: ['अधीरता, आवेगपूर्ण प्रतिक्रिया या दूसरों पर शीघ्र निर्णय सुना देना।'],
    behaviourHi: 'बड़ी प्रतिक्रिया देने से पूर्व शांत श्वास लेकर परिस्थिति का पूर्ण आकलन करें।',
    remedyHi: 'शयनकक्ष में सौम्य प्राकृतिक रंग (हल्का हरा/क्रीम) रखें और प्रातः शांत ध्यान करें।',
  },
  {
    nameHi: 'शशक (Rabbit)',
    nameEn: 'Rabbit',
    goodHi: ['सौम्य कूटनीति, कलात्मक रुचि, संवेदनशीलता और शांतिपूर्ण समाधान क्षमता।', 'रिश्तों में कोमलता और सौहार्द बनाए रखने की स्वाभाविक कला।'],
    challengingHi: ['टकराव से बचने के चक्कर में अपने आवश्यक अधिकार या सीमाएँ स्पष्ट न करना।'],
    behaviourHi: 'विनम्रता के साथ स्पष्ट “हाँ” या “नहीं” कहना सीखें।',
    remedyHi: 'घर की पूर्व दिशा में ताजे हरे पौधे और प्रातः सूर्य की किरणों का प्रवेश सुनिश्चित करें।',
  },
  {
    nameHi: 'नाग / ड्रैगन (Dragon)',
    nameEn: 'Dragon',
    goodHi: ['विराट दृष्टि, आत्मविश्वास, रचनात्मक ऊर्जा और समाज को प्रेरित करने का तेज।', 'बड़े लक्ष्यों को साधने का साहस और स्वाभाविक आकर्षण।'],
    challengingHi: ['अत्यधिक पूर्णतावाद (Perfectionism) और धीमी गति से चलने वालों पर झुँझलाहट।'],
    behaviourHi: 'बड़े सपनों को छोटे व्यावहारिक कदमों में बाँटकर विनम्रता से टीम को साथ लें।',
    remedyHi: 'दक्षिण-पूर्व कोण में स्वच्छ जल/पौधा रखें और प्रतिदिन ५ मिनट शांत प्राणायाम करें।',
  },
  {
    nameHi: 'सर्प (Snake)',
    nameEn: 'Snake',
    goodHi: ['गहन अंतर्ज्ञान, रणनीतिक शांत बुद्धि, शोध क्षमता और परिपक्व निर्णय।', 'कम शब्दों में सटीक व प्रभावशाली बात रखने की कला।'],
    challengingHi: ['अति-गोपनीयता या दूसरों पर शीघ्र भरोसा न कर पाना।'],
    behaviourHi: 'विश्वसनीय प्रियजनों से मन की बात साझा करें और अनावश्यक संदेह छोड़ें।',
    remedyHi: 'कार्यस्थल पर स्वच्छ गर्म प्रकाश (Warm Lamp) रखें और संध्या को शांति-पाठ करें।',
  },
  {
    nameHi: 'अश्व (Horse)',
    nameEn: 'Horse',
    goodHi: ['स्वतंत्र चेतना, उच्च ऊर्जा, त्वरित क्रियाशीलता और यात्रा/संवाद में सफलता।', 'भीड़ में भी अपनी जीवंत उपस्थिति दर्ज कराने की क्षमता।'],
    challengingHi: ['एक कार्य पूरा हुए बिना दूसरे की ओर भागने की अधीरता।'],
    behaviourHi: 'आरंभ किए गए कार्यों की समाप्ति-तिथि तय करें और नियमित विश्राम लें।',
    remedyHi: 'घर की दक्षिण दिशा को अव्यवस्था से मुक्त रखें और रात्रि समय शांत संगीत/ध्यान अपनाएँ।',
  },
  {
    nameHi: 'मेष / अजा (Goat)',
    nameEn: 'Goat',
    goodHi: ['गहरी करुणा, सृजनात्मक सौंदर्य बोध, सहयोगी स्वभाव और पारिवारिक निष्ठा।', 'शांतिपूर्ण वातावरण में उत्कृष्ट रचनात्मक कार्य करने की क्षमता।'],
    challengingHi: ['अनिर्णय की स्थिति या दूसरों की भावनाओं का अत्यधिक बोझ अपने ऊपर ले लेना।'],
    behaviourHi: 'निर्णय लेते समय तर्क और तथ्यों को भी भावनाओं के बराबर स्थान दें।',
    remedyHi: 'दक्षिण-पश्चिम क्षेत्र में स्वच्छता व पारिवारिक समरसता के प्रतीक रखें।',
  },
  {
    nameHi: 'वानर (Monkey)',
    nameEn: 'Monkey',
    goodHi: ['तीव्र हाज़िरजवाबी, नवाचार, समस्या-समाधान कौशल और बहुमुखी प्रतिभा।', 'कठिन तकनीकी या व्यापारिक पहेलियों को सहज सुलझाने की क्षमता।'],
    challengingHi: ['अति-चंचलता या गंभीर विषयों को हल्के में टाल देने की प्रवृत्ति।'],
    behaviourHi: 'अपनी बुद्धि को गहरे अनुशासन और दीर्घकालिक प्रतिबद्धता के साथ जोड़ें।',
    remedyHi: 'पश्चिम दिशा को सुव्यवस्थित रखें और प्रतिदिन १० मिनट एकाग्र स्वाध्याय करें।',
  },
  {
    nameHi: 'कुक्कुट (Rooster)',
    nameEn: 'Rooster',
    goodHi: ['अनुशासन, समय-पालन, सूक्ष्म निरीक्षण, स्पष्टवादिता और उच्च कार्य-मानक।', 'व्यवस्थित योजना और सटीक क्रियान्वयन में अग्रणी।'],
    challengingHi: ['अत्यधिक आलोचनात्मक दृष्टि या छोटी त्रुटियों पर असंतोष।'],
    behaviourHi: 'सुधार सुझाते समय सराहना पहले करें और स्वयं के प्रति भी कोमलता रखें।',
    remedyHi: 'घर के पश्चिम क्षेत्र में धातु के स्वच्छ पात्र और व्यवस्थित कार्य-मेज़ रखें।',
  },
  {
    nameHi: 'श्वान (Dog)',
    nameEn: 'Dog',
    goodHi: ['अटूट ईमानदारी, न्यायप्रियता, निष्ठा और संकट में भरोसेमंद साथ।', 'समुदाय और परिवार की रक्षा व सेवा में सदैव तत्पर।'],
    challengingHi: ['अकारण चिंता, भविष्य की आशंका या अति-रक्षात्मक स्वभाव।'],
    behaviourHi: 'नियंत्रण से बाहर की बातों को ईश्वर पर छोड़कर वर्तमान क्षण का आनंद लें।',
    remedyHi: 'उत्तर-पश्चिम दिशा को हल्का व हवादार रखें और नियमित प्रातः भ्रमण करें।',
  },
  {
    nameHi: 'वराह (Pig)',
    nameEn: 'Pig',
    goodHi: ['उदार हृदय, निष्कपट सरलता, समृद्धि आकर्षण और शांत सहनशीलता।', 'लोगों में अच्छाई देखने और सद्भाव बढ़ाने की अद्भुत प्रकृति।'],
    challengingHi: ['अधिक विश्वास कर लेना या दूसरों को “नहीं” कहने में संकोच।'],
    behaviourHi: 'उदारता के साथ आर्थिक व व्यक्तिगत सीमाओं की स्पष्ट रक्षा करें।',
    remedyHi: 'उत्तर-पश्चिम व उत्तर दिशा में स्वच्छता रखें और बजट की साप्ताहिक समीक्षा करें।',
  },
];

const EASTERN_ELEMENTS: {
  hi: string;
  en: string;
  remedyHi: string;
}[] = [
  { hi: 'धातु (Metal)', en: 'Metal', remedyHi: 'ताँबा/चाँदी के स्वच्छ पात्र का उपयोग और कार्यक्षेत्र में न्यूनतम अव्यवस्था धातु तत्व को संतुलित करती है।' },
  { hi: 'जल (Water)', en: 'Water', remedyHi: 'पर्याप्त शुद्ध जल सेवन, शांत रात्रि निद्रा और उत्तर दिशा की स्वच्छता जल तत्व को प्रबल करती है।' },
  { hi: 'काष्ठ (Wood)', en: 'Wood', remedyHi: 'घर में जीवंत हरे पौधे (तुलसी/मनी प्लांट) और प्रातः प्रकृति भ्रमण काष्ठ तत्व को पोषित करता है।' },
  { hi: 'अग्नि (Fire)', en: 'Fire', remedyHi: 'संध्या समय घी का दीपक, सूर्य दर्शन और शांत प्राणायाम अग्नि तत्व को रचनात्मक बनाए रखता है।' },
  { hi: 'पृथ्वी (Earth)', en: 'Earth', remedyHi: 'नंगे पाँव घास पर चलना, मिट्टी के बर्तन का जल और नियमित दिनचर्या पृथ्वी तत्व को स्थिर करती है।' },
];

function evaluateEasternAstrology(
  birthDateStr: string,
  kundali: KundaliData
): EasternAstrologyProfile {
  const parts = birthDateStr.split('-').map((x) => parseInt(x, 10));
  let year = Number.isFinite(parts[0]) ? parts[0] : 1995;
  const month = Number.isFinite(parts[1]) ? parts[1] : 8;
  const day = Number.isFinite(parts[2]) ? parts[2] : 15;

  // Approximate Lunar New Year boundary (~Feb 4) for Eastern year cycle
  if (month === 1 || (month === 2 && day < 4)) {
    year -= 1;
  }

  // 1900 was Metal Rat (index 0)
  const animalIdx = ((year - 1900) % 12 + 12) % 12;
  const animal = EASTERN_ANIMALS[animalIdx];

  // Last digit stem mapping: 0-1 Metal, 2-3 Water, 4-5 Wood, 6-7 Fire, 8-9 Earth
  const lastDigit = ((year % 10) + 10) % 10;
  const elemIdx = Math.floor(lastDigit / 2);
  const elem = EASTERN_ELEMENTS[elemIdx];
  const polarityHi = year % 2 === 0 ? 'यांग (Yang · सक्रिय-प्रसार ऊर्जा)' : 'यिन (Yin · शांत-अंतर्मुखी ऊर्जा)';

  const vedicTattvaHi = kundali.avakahada.tattvaHi;
  const elementBridgeSummaryHi = `आपकी वैदिक जन्म राशि (${kundali.avakahada.janmaRashiHi}) का तत्व “${vedicTattvaHi}” है और प्राच्य ज्योतिष वर्ष-तत्व “${elem.hi}” (${polarityHi}) है। इन दोनों का समन्वय दर्शाता है कि शांत दैनिक अनुशासन और संतुलित घरेलू परिवेश से आपकी स्वाभाविक प्रतिभा सर्वश्रेष्ठ फल देती है।`;

  return {
    birthYear: year,
    animalNameHi: animal.nameHi,
    animalNameEn: animal.nameEn,
    easternElementHi: elem.hi,
    easternElementEn: elem.en,
    polarityHi,
    vedicTattvaHi,
    elementBridgeSummaryHi,
    goodQualitiesHi: animal.goodHi,
    challengingQualitiesHi: animal.challengingHi,
    behaviourGuidanceHi: animal.behaviourHi,
    homeHarmonyRemediesHi: [animal.remedyHi, elem.remedyHi],
  };
}

const HOUSE_HOME_REMEDY_BY_NUMBER: Record<
  number,
  { behaviourImprovementHi: string; homeRemedyHi: string }
> = {
  1: {
    behaviourImprovementHi: 'आत्म-अनुशासन, सीधी मुद्रा और प्रातः सकारात्मक संकल्प से व्यक्तित्व तेज बढ़ता है।',
    homeRemedyHi: 'प्रातः सूर्य को ताँबे के लोटे से जल दें और घर के मुख्य द्वार को स्वच्छ व प्रकाशित रखें।',
  },
  2: {
    behaviourImprovementHi: 'मधुर, संयत वाणी बोलें और आय का निश्चित अंश पहले बचत में अलग रखें।',
    homeRemedyHi: 'रसोई में अन्न का सम्मान करें, हल्दी/केसर तिलक लगाएँ और परिवार संग सप्ताह में एक सात्त्विक भोजन करें।',
  },
  3: {
    behaviourImprovementHi: 'अधूरे छोटे कार्यों को पूरा करने की आदत डालें और भाई-बंधुओं से स्नेहपूर्ण संवाद रखें।',
    homeRemedyHi: 'मंगलवार को पक्षियों को अनाज या मीठी रोटी दें और कार्य-मेज़ पर अनावश्यक कागज़ न जमा होने दें।',
  },
  4: {
    behaviourImprovementHi: 'घर में तनाव की चर्चा कम करें, पर्याप्त नींद लें और माता व बुजुर्गों के साथ समय बिताएँ।',
    homeRemedyHi: 'घर के ईशान कोण में स्वच्छ जल व संध्या को घी का दीपक जलाएँ तथा टपकते नल तुरंत ठीक कराएँ।',
  },
  5: {
    behaviourImprovementHi: 'जल्दबाज़ी के जोखिम/सट्टे से बचें और प्रतिदिन १५ मिनट एकाग्र स्वाध्याय या रचनात्मक लेखन करें।',
    homeRemedyHi: 'प्रातः इष्ट-मंत्र या गायत्री मंत्र का ११ बार जप करें और विद्यार्थियों को लेखन सामग्री भेंट करें।',
  },
  6: {
    behaviourImprovementHi: 'अनावश्यक बहस टालें, ऋण-नियंत्रण रखें और समयबद्ध स्वास्थ्य दिनचर्या का पालन करें।',
    homeRemedyHi: 'प्रतिदिन पशुओं (कुत्ते/पक्षियों) को भोजन दें और घर की उत्तर-पश्चिम दिशा स्वच्छ रखें।',
  },
  7: {
    behaviourImprovementHi: 'वैवाहिक व व्यापारिक संबंधों में पारदर्शी संवाद, धैर्यपूर्ण श्रवण और स्पष्ट समझौते अपनाएँ।',
    homeRemedyHi: 'शुक्रवार को गाय को रोटी/मीठा खिलाएँ और शयनकक्ष को स्वच्छ, सौम्य व व्यवस्थित रखें।',
  },
  8: {
    behaviourImprovementHi: 'आकस्मिक निर्णय टालें, सुरक्षा व बीमा दस्तावेज़ अद्यतन रखें और शांत ध्यान का अभ्यास करें।',
    homeRemedyHi: 'शनिवार को काले तिल या सरसों के तेल का दीपदान करें और महामृत्युंजय मंत्र का शांत स्मरण करें।',
  },
  9: {
    behaviourImprovementHi: 'गुरुजनों व पिता का सम्मान करें, नैतिक मार्ग पर अडिग रहें और कर्म के साथ धैर्य बनाए रखें।',
    homeRemedyHi: 'गुरुवार को चने की दाल या पीले फल का दान करें और माथे पर केसर/हल्दी का तिलक लगाएँ।',
  },
  10: {
    behaviourImprovementHi: 'समयनिष्ठा, कौशल-उन्नयन और अधीनस्थों के प्रति विनम्रता से कर्मक्षेत्र में स्थायी उत्थान मिलता है।',
    homeRemedyHi: 'प्रातः कार्य आरंभ से पहले २ मिनट शांत कर्म-संकल्प लें और शनिवार को श्रमिक/ज़रूरतमंद की सहायता करें।',
  },
  11: {
    behaviourImprovementHi: 'स्पष्ट मासिक लक्ष्य तय करें, उपयोगी मित्र-संपर्क जीवंत रखें और अनावश्यक खर्च सीमित रखें।',
    homeRemedyHi: 'आय का छोटा अंश नियमित परोपकार/अन्नदान में लगाएँ और गुरुवार को पीले पुष्प अर्पित करें।',
  },
  12: {
    behaviourImprovementHi: 'सोने से १ घंटा पूर्व स्क्रीन बंद करें, अनावश्यक व्यय पर नियंत्रण रखें और नियमित ध्यान करें।',
    homeRemedyHi: 'रात्रि में शयनकक्ष स्वच्छ रखें, तामसिक विचार त्यागें और अमावस्या/शनिवार को सात्त्विक दान करें।',
  },
};

function evaluateBirthChartHouses(
  kundali: KundaliData,
  ashtakavargaReport: AshtakavargaReport
): BirthChartHouseReading[] {
  return ashtakavargaReport.houses.map((house) => {
    const occupants = kundali.planets.filter((p) => p.house === house.houseNumber);
    const occupantsHi = occupants.map((p) => `${p.nameHi} (${p.dignityLabelHi})`);

    const hasBenefic = occupants.some((p) =>
      ['jupiter', 'venus', 'mercury', 'moon'].includes(p.key)
    );
    const hasChallengingPlanet = occupants.some(
      (p) =>
        p.dignity === 'debilitated' ||
        p.isCombust ||
        ['saturn', 'rahu', 'ketu', 'mars'].includes(p.key)
    );

    let verdict: LalKitabVerdict = 'mixed';
    let verdictLabelHi = 'मिश्रित / संतुलित भाव';
    if (house.savBindus >= 30 || (house.savBindus >= 28 && hasBenefic && !hasChallengingPlanet)) {
      verdict = 'good';
      verdictLabelHi = 'शुभ / प्रबल भाव';
    } else if (house.savBindus <= 24 || (house.savBindus < 28 && hasChallengingPlanet && !hasBenefic)) {
      verdict = 'challenging';
      verdictLabelHi = 'सुधार व सावधानी आवश्यक';
    }

    const goodSummaryHi =
      occupants.length > 0
        ? `${house.outcomeHi} इस भाव में ${occupants.map((p) => p.nameHi).join(', ')} की उपस्थिति से ${house.domainHi} से जुड़े विषय सक्रिय रहते हैं।`
        : `${house.outcomeHi} (${house.rashiNameHi} राशि व ${house.savBindus} अष्टकवर्ग बिंदु स्वाभाविक आधार देते हैं।)`;

    const badSummaryHi =
      verdict === 'challenging'
        ? `इस भाव में अष्टकवर्ग बल (${house.savBindus} बिंदु) या ग्रह दबाव के कारण ${house.domainHi} में विलंब, अतिरिक्त परिश्रम अथवा धैर्य की परीक्षा संभव है।`
        : verdict === 'mixed'
        ? `${house.domainHi} में परिणाम आपके नियमित अनुशासन पर निर्भर रहेंगे — लापरवाही या जल्दबाज़ी से अवसर मंद पड़ सकते हैं।`
        : `भाव प्रबल होने पर भी अति-आत्मविश्वास या संतुलन की कमी से बचना आवश्यक है ताकि शुभ परिणाम स्थायी रहें।`;

    const remedySpec = HOUSE_HOME_REMEDY_BY_NUMBER[house.houseNumber];

    return {
      houseNumber: house.houseNumber,
      rashiNameHi: house.rashiNameHi,
      titleHi: house.titleHi,
      domainHi: house.domainHi,
      savBindus: house.savBindus,
      occupantsHi,
      verdict,
      verdictLabelHi,
      goodSummaryHi,
      badSummaryHi,
      behaviourImprovementHi: remedySpec.behaviourImprovementHi,
      homeRemedyHi: remedySpec.homeRemedyHi,
    };
  });
}

export function buildLalKitabAndEasternReport(
  kundali: KundaliData,
  ashtakavargaReport: AshtakavargaReport,
  birthDateStr: string
): LalKitabAndEasternReport {
  const planets = evaluateLalKitabPlanets(kundali, ashtakavargaReport);
  const goodPlanets = planets.filter((p) => p.verdict === 'good');
  const challengingPlanets = planets.filter((p) => p.verdict === 'challenging');
  const rins = evaluateLalKitabRins(kundali);
  const activeRinCount = rins.filter((r) => r.present).length;
  const eastern = evaluateEasternAstrology(birthDateStr, kundali);
  const birthChartHouses = evaluateBirthChartHouses(kundali, ashtakavargaReport);

  const overallBirthChartSummaryHi = `आपकी ${kundali.lagnaRashiNameHi} लग्न एवं ${kundali.avakahada.janmaRashiHi} राशि की जन्म कुंडली में लाल किताब के अनुसार ${goodPlanets.length} ग्रह नेक (शुभ) स्थिति में और ${challengingPlanets.length} ग्रह विशेष सुधार/उपाय श्रेणी में हैं। प्राच्य ज्योतिष का “${eastern.animalNameHi} · ${eastern.easternElementHi}” स्वभाव आपके वैदिक ${eastern.vedicTattvaHi} तत्व के साथ मिलकर व्यावहारिक कर्म और शांत घरेलू अनुशासन से श्रेष्ठ फल देता है।`;

  return {
    planets,
    goodPlanets,
    challengingPlanets,
    rins,
    activeRinCount,
    eastern,
    birthChartHouses,
    overallBirthChartSummaryHi,
  };
}
