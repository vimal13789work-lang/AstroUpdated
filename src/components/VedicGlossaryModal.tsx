import { isHidden } from '../data/unverifiedFeatures';
import React, { useEffect, useMemo, useState } from 'react';
import {
  JyotishSubViewId,
  PanchangSubViewId,
} from '../lib/appRouter';
import { KundaliSubViewId, WorkspaceTabId } from '../types/navigation';
import { AppLanguageMode } from '../lib/i18n';

export type GlossaryCategoryId =
  | 'all'
  | 'panchang'
  | 'kundali'
  | 'dasha-gochar'
  | 'muhurat'
  | 'yoga-milan';

export interface GlossaryJumpTarget {
  tab: WorkspaceTabId;
  panchangSubView?: PanchangSubViewId;
  kundaliSubView?: KundaliSubViewId;
  jyotishSubView?: JyotishSubViewId;
  sectionLabelHi: string;
}

export interface VedicGlossaryTerm {
  id: string;
  termHi: string;
  sanskritRootHi: string;
  category: Exclude<GlossaryCategoryId, 'all'>;
  categoryLabelHi: string;
  definitionHi: string;
  practicalUseHi: string;
  keywords: string;
  jumpTarget: GlossaryJumpTarget;
}

const CATEGORY_FILTERS: { id: GlossaryCategoryId; labelHi: string; labelEn: string }[] = [
  { id: 'all', labelHi: 'सभी शब्द', labelEn: 'All Terms' },
  { id: 'panchang', labelHi: 'पंचांग अंग', labelEn: 'Panchang Limbs' },
  { id: 'muhurat', labelHi: 'मुहूर्त व काल', labelEn: 'Muhurat & Kaal' },
  { id: 'kundali', labelHi: 'कुंडली व वर्ग', labelEn: 'Kundali & Vargas' },
  { id: 'dasha-gochar', labelHi: 'दशा व गोचर', labelEn: 'Dasha & Gochar' },
  { id: 'yoga-milan', labelHi: 'योग, दोष व मिलान', labelEn: 'Yogas & Match' },
];

export const GLOBAL_VEDIC_GLOSSARY: VedicGlossaryTerm[] = ([
  {
    id: 'tithi',
    termHi: 'तिथि',
    sanskritRootHi: 'चन्द्र-सूर्य १२° अंतर',
    category: 'panchang',
    categoryLabelHi: 'पंचांग अंग',
    definitionHi:
      'सूर्य और चन्द्रमा के बीच प्रत्येक १२° का कोणीय अंतर एक तिथि कहलाता है। एक चान्द्र मास में शुक्ल पक्ष की १५ तथा कृष्ण पक्ष की १५ (कुल ३०) तिथियाँ होती हैं।',
    practicalUseHi:
      'व्रत, एकादशी, प्रदोष, पूर्णिमा, अमावस्या तथा शुभ संकल्प आरंभ करने के लिए आधारभूत।',
    keywords: 'tithi paksha shukla krishna purnima amavasya ekadashi तिथि पक्ष',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'table',
      sectionLabelHi: 'संपूर्ण पंचांग तालिका',
    },
  },
  {
    id: 'nakshatra',
    termHi: 'नक्षत्र',
    sanskritRootHi: '२७ तारा मंडल (१३°२०′)',
    category: 'panchang',
    categoryLabelHi: 'पंचांग अंग',
    definitionHi:
      '३६०° भचक्र के २७ बराबर खंड (प्रत्येक १३°२०′), जो आगे ४ पादों (३°२०′ प्रत्येक) में विभाजित होते हैं। अश्विनी से रेवती तक २७ नक्षत्र हैं।',
    practicalUseHi:
      'जन्म स्वभाव, नामकरण अक्षर, विंशोत्तरी दशा आरंभ और दैनिक मानसिक प्रवृत्ति की पहचान।',
    keywords: 'nakshatra pada ashwini rohini revati नक्षत्र पाद',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'table',
      sectionLabelHi: 'संपूर्ण पंचांग तालिका',
    },
  },
  {
    id: 'nitya-yoga',
    termHi: 'नित्य योग',
    sanskritRootHi: 'सूर्य + चन्द्र अंश योग',
    category: 'panchang',
    categoryLabelHi: 'पंचांग अंग',
    definitionHi:
      'सूर्य और चन्द्रमा के निरयण देशांतरों के योग को १३°२०′ से विभाजित करने पर प्राप्त २७ दैनिक योग (विष्कुम्भ से वैधृति तक)।',
    practicalUseHi:
      'दिन के वातावरण की सहजता, सिद्धि, आनंद या धैर्य की आवश्यकता दर्शाता है।',
    keywords: 'yoga nitya siddha shiva brahma योग नित्य',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'summary',
      sectionLabelHi: 'आज का पंचांग सार',
    },
  },
  {
    id: 'karana',
    termHi: 'करण व भद्रा',
    sanskritRootHi: 'तिथि का अर्ध भाग (६°)',
    category: 'panchang',
    categoryLabelHi: 'पंचांग अंग',
    definitionHi:
      'एक तिथि में दो करण होते हैं (प्रत्येक ६°)। इनमें ७ चर करण (बव, बालव, कौलव, तैतिल, गर, वणिज, विष्टि/भद्रा) और ४ स्थिर करण होते हैं।',
    practicalUseHi:
      'कार्य की व्यावहारिक गति और विष्टि (भद्रा) काल में शुभ आरंभ से सावधानी के लिए।',
    keywords: 'karana bhadra vishti करण भद्रा',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'table',
      sectionLabelHi: 'संपूर्ण पंचांग तालिका',
    },
  },
  {
    id: 'ayanamsa',
    termHi: 'अयनांश (चित्रापक्ष लाहिड़ी)',
    sanskritRootHi: 'सायन-निरयण अयन अंतर',
    category: 'panchang',
    categoryLabelHi: 'पंचांग अंग',
    definitionHi:
      'पृथ्वी की धुरी के अयन-चलन के कारण सायन और निरयण राशि चक्र के बीच लगभग २४°१४′ का अंतर। भारतीय पंचांग चित्रापक्ष (लाहिड़ी) अयनांश पर आधारित हैं।',
    practicalUseHi:
      'सटीक वैदिक राशि, नक्षत्र और ग्रह अंशों की खगोलीय गणना का मूल आधार।',
    keywords: 'ayanamsa lahiri nirayana sidereal अयनांश लाहिड़ी',
    jumpTarget: {
      tab: 'jyotish',
      jyotishSubView: 'chandra-science',
      sectionLabelHi: 'चन्द्र विज्ञान व खगोल',
    },
  },
  {
    id: 'abhijit',
    termHi: 'अभिजित मुहूर्त',
    sanskritRootHi: 'मध्याह्न शुभ काल (~४८ मि.)',
    category: 'muhurat',
    categoryLabelHi: 'मुहूर्त व काल',
    definitionHi:
      'स्थानीय सौर मध्याह्न के ठीक मध्य लगभग ४८ मिनट की अत्यंत शुभ अवधि, जिसे अधिकांश सामान्य दैनिक दोषों का शमन करने वाला माना जाता है।',
    practicalUseHi:
      'महत्वपूर्ण कार्य आरंभ, अनुबंध, यात्रा प्रस्थान और निर्णायक कदम उठाने हेतु सर्वोत्तम।',
    keywords: 'abhijit muhurat shubh midday अभिजित मुहूर्त',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'muhurat',
      sectionLabelHi: 'मुहूर्त व होरा',
    },
  },
  {
    id: 'brahma-muhurat',
    termHi: 'ब्रह्म मुहूर्त',
    sanskritRootHi: 'सूर्योदय से ९६–४८ मि. पूर्व',
    category: 'muhurat',
    categoryLabelHi: 'मुहूर्त व काल',
    definitionHi:
      'सूर्योदय से दो घटी पूर्व का ४८ मिनट का अत्यंत शांत, सात्विक प्रातःकाल, जब वातावरण में प्राण-ऊर्जा और एकाग्रता सर्वोच्च होती है।',
    practicalUseHi:
      'ध्यान, मंत्र जप, प्राणायाम, स्वाध्याय और दिन की स्पष्ट योजना के लिए।',
    keywords: 'brahma muhurat morning dhyana ब्रह्म मुहूर्त प्रातः',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'muhurat',
      sectionLabelHi: 'मुहूर्त व होरा',
    },
  },
  {
    id: 'rahu-kaal',
    termHi: 'राहुकाल, यमगण्ड व गुलिक',
    sanskritRootHi: 'दिनमान का अष्टमांश (~९० मि.)',
    category: 'muhurat',
    categoryLabelHi: 'मुहूर्त व काल',
    definitionHi:
      'प्रत्येक वार को सूर्योदय से सूर्यास्त के ८ बराबर भागों में से एक निश्चित खंड राहुकाल तथा एक यमगण्ड कहलाता है।',
    practicalUseHi:
      'नए शुभ अनुष्ठान या व्यवसाय आरंभ को टालकर नियमित, शोध या आंतरिक कार्यों के लिए प्रयुक्त।',
    keywords: 'rahu kaal yamaganda gulika ashubh राहुकाल यमगण्ड गुलिक',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'muhurat',
      sectionLabelHi: 'मुहूर्त व होरा',
    },
  },
  {
    id: 'choghadiya',
    termHi: 'चौघड़िया',
    sanskritRootHi: '४ घटी (~९० मि.) खंड',
    category: 'muhurat',
    categoryLabelHi: 'मुहूर्त व काल',
    definitionHi:
      'दिन और रात्रि के ८-८ खंड — अमृत, शुभ, लाभ और चर अनुकूल माने जाते हैं, जबकि रोग, काल और उद्वेग में सावधानी रखी जाती है।',
    practicalUseHi:
      'यात्रा, लेन-देन, खरीदारी और दैनिक कार्यों के लिए त्वरित शुभ समय चयन।',
    keywords: 'choghadiya amrit labh shubh char चौघड़िया अमृत लाभ',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'muhurat',
      sectionLabelHi: 'मुहूर्त व होरा',
    },
  },
  {
    id: 'hora',
    termHi: 'ग्रह होरा',
    sanskritRootHi: 'अहोरात्र का २४वाँ भाग',
    category: 'muhurat',
    categoryLabelHi: 'मुहूर्त व काल',
    definitionHi:
      'सूर्योदय से अगले सूर्योदय तक प्रत्येक लगभग १ घंटे पर सूर्य, शुक्र, बुध, चन्द्र, शनि, गुरु और मंगल का क्रमशः आधिपत्य रहता है।',
    practicalUseHi:
      'कार्य की प्रकृति के अनुरूप ग्रह-होरा चुनने हेतु (जैसे विद्या में गुरु/बुध, व्यापार में शुक्र/बुध)।',
    keywords: 'hora planetary hour होरा ग्रह',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'muhurat',
      sectionLabelHi: 'मुहूर्त व होरा',
    },
  },
  {
    id: 'shubh-muhurat-calendar',
    termHi: 'विवाह, गृह प्रवेश व वाहन मुहूर्त',
    sanskritRootHi: 'वार्षिक संस्कार मुहूर्त',
    category: 'muhurat',
    categoryLabelHi: 'मुहूर्त व काल',
    definitionHi:
      'तिथि, वार, नक्षत्र, योग और चन्द्र-गुरु शुद्धि के समन्वय से निकाले गए वर्ष भर के विशेष मांगलिक दिवस।',
    practicalUseHi:
      'विवाह, गृह प्रवेश, नामकरण, मुंडन, वाहन या संपत्ति क्रय की तिथियाँ खोजने के लिए।',
    keywords: 'vivah griha pravesh vahan muhurat विवाह गृह प्रवेश वाहन',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'muhurat-calendar',
      sectionLabelHi: '१२-माह शुभ मुहूर्त कैलेंडर',
    },
  },
  {
    id: 'lagna',
    termHi: 'लग्न (प्रथम भाव / D1)',
    sanskritRootHi: 'पूर्वी क्षितिज उदित राशि',
    category: 'kundali',
    categoryLabelHi: 'कुंडली व वर्ग',
    definitionHi:
      'जन्म के ठीक क्षण और स्थान पर पूर्वी क्षितिज में उदित होने वाली राशि ही जन्म लग्न (प्रथम भाव) बनती है, जिससे शेष ११ भाव निर्धारित होते हैं।',
    practicalUseHi:
      'व्यक्तित्व, स्वास्थ्य, जीवन-दिशा, निर्णय शैली और संपूर्ण कुंडली की धुरी।',
    keywords: 'lagna ascendant d1 rashi chart लग्न प्रथम भाव',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'overview',
      sectionLabelHi: 'कुंडली अवलोकन',
    },
  },
  {
    id: 'navamsha',
    termHi: 'नवांश कुंडली (D9 वर्ग)',
    sanskritRootHi: 'राशि का नवमांश (३°२०′)',
    category: 'kundali',
    categoryLabelHi: 'कुंडली व वर्ग',
    definitionHi:
      'प्रत्येक ३०° राशि को ९ बराबर भागों में बाँटने से बनी सूक्ष्म कुंडली। पाराशर ज्योतिष में इसे ग्रहों के वास्तविक फल-बल की कसौटी कहा गया है।',
    practicalUseHi:
      'दांपत्य जीवन, भाग्य की परिपक्वता, धर्म-प्रवृत्ति और वर्गोत्तम ग्रह बल की पुष्टि हेतु।',
    keywords: 'navamsha d9 varga vargottama नवांश वर्ग वर्गोत्तम',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'charts',
      sectionLabelHi: 'लग्न व वर्ग चक्र (D1/D9)',
    },
  },
  {
    id: 'bhava-chalit',
    termHi: 'भाव चलित चक्र',
    sanskritRootHi: 'लग्न मध्यबिंदु ±१५° संधि',
    category: 'kundali',
    categoryLabelHi: 'कुंडली व वर्ग',
    definitionHi:
      'लग्न अंश को भाव-मध्य मानकर बनाई जाने वाली कुंडली, जिसमें भाव-संधि के समीप स्थित ग्रह कभी-कभी पिछले या अगले भाव का फल देते हैं।',
    practicalUseHi:
      'राशि कुंडली (D1) में सीमांत अंशों पर स्थित ग्रहों के वास्तविक भाव-फल को समझने हेतु।',
    keywords: 'bhava chalit cusp sandhi भाव चलित संधि',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'charts',
      sectionLabelHi: 'लग्न व वर्ग चक्र (D1/D9)',
    },
  },
  {
    id: 'ashtakavarga',
    termHi: 'अष्टकवर्ग (३३७ बिंदु)',
    sanskritRootHi: 'सर्वाष्टकवर्ग व भिन्नाष्टकवर्ग',
    category: 'kundali',
    categoryLabelHi: 'कुंडली व वर्ग',
    definitionHi:
      '७ ग्रहों व लग्न के सापेक्ष प्रत्येक भाव को प्राप्त शुभ बिंदुओं की गणना प्रणाली। कुल योग ३३७ होता है और किसी भाव में २८+ बिंदु प्रबल माने जाते हैं।',
    practicalUseHi:
      'किस जीवन-क्षेत्र में स्वाभाविक सहयोग मिलेगा और कौन-सा गोचर फलदायी होगा, इसके मापन में।',
    keywords: 'ashtakavarga bindu sav bav 337 अष्टकवर्ग बिंदु',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'charts',
      sectionLabelHi: 'कुंडली चक्र व अष्टकवर्ग',
    },
  },
  {
    id: 'shadbala',
    termHi: 'षड्बल (ग्रह शक्ति)',
    sanskritRootHi: 'स्थान, दिग, काल, चेष्टा, नैसर्गिक, दृग्बल',
    category: 'kundali',
    categoryLabelHi: 'कुंडली व वर्ग',
    definitionHi:
      'छह शास्त्रीय मानकों पर किसी ग्रह की वास्तविक कार्यान्वयन क्षमता का मूल्यांकन। उच्च षड्बल वाला ग्रह अपने भाव व दशा में स्पष्ट परिणाम देता है।',
    practicalUseHi:
      'कुंडली में सबसे प्रभावशाली ग्रहों तथा युगल तुलना में नेतृत्व संतुलन जानने हेतु।',
    keywords: 'shadbala strength dominance power षड्बल ग्रह बल',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'compatibility',
      sectionLabelHi: 'कुंडली मिलान व ग्रह बल',
    },
  },
  {
    id: 'drishti',
    termHi: 'ग्रह दृष्टि (वैदिक दृष्टि)',
    sanskritRootHi: 'सप्तम व विशेष पूर्ण दृष्टि',
    category: 'kundali',
    categoryLabelHi: 'कुंडली व वर्ग',
    definitionHi:
      'सभी ग्रह अपने स्थान से ७वें भाव पर पूर्ण दृष्टि रखते हैं। इसके अतिरिक्त मंगल (४, ८), गुरु (५, ९) और शनि (३, १०) की विशेष पूर्ण दृष्टियाँ होती हैं।',
    practicalUseHi:
      'एक भाव के ग्रह का दूसरे भाव या ग्रह पर सहयोगी या नियंत्रक प्रभाव समझने के लिए।',
    keywords: 'drishti aspect wheel mars jupiter saturn दृष्टि ग्रह दृष्टि',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'charts',
      sectionLabelHi: 'लग्न चक्र व ग्रह दृष्टि',
    },
  },
  {
    id: 'graha-yuddha',
    termHi: 'ग्रह युद्ध व अस्त (दग्ध)',
    sanskritRootHi: '१° से कम युति अंतर',
    category: 'kundali',
    categoryLabelHi: 'कुंडली व वर्ग',
    definitionHi:
      'जब मंगल, बुध, गुरु, शुक्र या शनि में से दो तारा-ग्रह एक ही राशि में १° से कम दूरी पर हों तो ग्रह युद्ध होता है। सूर्य के अत्यंत समीप आने पर ग्रह अस्त कहलाता है।',
    practicalUseHi:
      'युति में कौन-सा ग्रह प्रमुख फल देगा और किसके लिए शांति उपाय आवश्यक है, यह जानने हेतु।',
    keywords: 'graha yuddha combust asta planetary war ग्रह युद्ध अस्त',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'charts',
      sectionLabelHi: 'लग्न चक्र व ग्रह स्थिति',
    },
  },
  {
    id: 'vimshottari',
    termHi: 'विंशोत्तरी दशा (१२० वर्ष)',
    sanskritRootHi: 'महादशा · अन्तर्दशा · प्रत्यन्तरदशा',
    category: 'dasha-gochar',
    categoryLabelHi: 'दशा व गोचर',
    definitionHi:
      'जन्म नक्षत्र के स्वामी से आरंभ होने वाला १२०-वर्षीय ग्रह-काल चक्र, जो जीवन के विभिन्न अध्यायों और मानसिक प्राथमिकताओं को क्रमबद्ध दर्शाता है।',
    practicalUseHi:
      'वर्तमान समय में कौन-से ग्रह सक्रिय हैं और आगामी वर्षों के मुख्य अवसर या सावधानियाँ क्या हैं।',
    keywords: 'vimshottari dasha mahadasha antardasha विंशोत्तरी महादशा अन्तर्दशा',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'gochar-dasha',
      sectionLabelHi: 'गोचर व विंशोत्तरी दशा',
    },
  },
  {
    id: 'gochar',
    termHi: 'गोचर (ग्रह संचरण)',
    sanskritRootHi: 'वर्तमान आकाश ग्रह स्थिति',
    category: 'dasha-gochar',
    categoryLabelHi: 'दशा व गोचर',
    definitionHi:
      'आकाश में निरंतर गतिशील ग्रहों का जातक की जन्म चन्द्र राशि और लग्न से विभिन्न भावों में भ्रमण गोचर कहलाता है।',
    practicalUseHi:
      'दशा द्वारा संचित फल को वर्तमान समय में सक्रिय करने वाला तात्कालिक उत्प्रेरक।',
    keywords: 'gochar transit shani guru rahu गोचर संचरण',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'gochar-dasha',
      sectionLabelHi: 'गोचर व विंशोत्तरी दशा',
    },
  },
  {
    id: 'sade-sati',
    termHi: 'साढ़े साती व कंटक शनि (ढैय्या)',
    sanskritRootHi: 'चन्द्र से १२, १, २ व ४, ८ भाव शनि',
    category: 'dasha-gochar',
    categoryLabelHi: 'दशा व गोचर',
    definitionHi:
      'शनि का जन्म चन्द्र राशि से १२वें, १ले व २रे भाव में संचरण साढ़े साती (~७.५ वर्ष) तथा ४थे या ८वें भाव में संचरण ढैय्या / कंटक शनि कहलाता है।',
    practicalUseHi:
      'धैर्य, अनुशासन, परिश्रम और सेवा द्वारा इस काल को दीर्घकालिक उन्नति में बदलने हेतु।',
    keywords: 'sade sati kantaka shani dhaiya saturn साढ़े साती कंटक शनि ढैय्या',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'gochar-dasha',
      sectionLabelHi: 'गोचर व विंशोत्तरी दशा',
    },
  },
  {
    id: 'chandrabala',
    termHi: 'चन्द्रबल व ताराबल',
    sanskritRootHi: 'चन्द्र गोचर व नक्षत्र अनुकूलता',
    category: 'dasha-gochar',
    categoryLabelHi: 'दशा व गोचर',
    definitionHi:
      'गोचर चन्द्रमा का जन्म राशि से १, ३, ६, ७, १० या ११वें भाव में होना शुभ चन्द्रबल है। जन्म नक्षत्र से दैनिक नक्षत्र की गणना ९ ताराओं में ताराबल दर्शाती है।',
    practicalUseHi:
      'आज का गोचर, यात्रा, महत्वपूर्ण संवाद और मानसिक स्पष्टता के आकलन के लिए।',
    keywords: 'chandrabala tarabala moon transit चन्द्रबल ताराबल',
    jumpTarget: {
      tab: 'panchang',
      panchangSubView: 'summary',
      sectionLabelHi: 'आज का सार व गोचर',
    },
  },
  {
    id: 'varshaphal',
    termHi: 'ताजिक वर्षफल व मुंथा',
    sanskritRootHi: 'वार्षिक सूर्य-प्रत्यागमन कुंडली',
    category: 'dasha-gochar',
    categoryLabelHi: 'दशा व गोचर',
    definitionHi:
      'प्रतिवर्ष जन्मदिन के आसपास सूर्य के ठीक जन्म-अंश पर लौटने के क्षण की कुंडली। मुंथा प्रतिवर्ष एक राशि आगे बढ़कर उस वर्ष का प्रमुख केंद्र दिखाती है।',
    practicalUseHi:
      'आगामी वर्ष के वर्षेश, वार्षिक लक्ष्य और मुख्य अवसरों को समझने के लिए।',
    keywords: 'varshaphal tajika muntha annual वर्षफल मुंथा',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'varshaphal-prashna',
      sectionLabelHi: 'वर्षफल व प्रश्न कुंडली',
    },
  },
  {
    id: 'ashtakoota',
    termHi: 'अष्टकूट गुण मिलान (३६ गुण)',
    sanskritRootHi: 'वर्ण, वश्य, तारा, योनि, मैत्री, गण, भकूट, नाड़ी',
    category: 'yoga-milan',
    categoryLabelHi: 'योग, दोष व मिलान',
    definitionHi:
      'वर और वधू के जन्म नक्षत्र व चन्द्र राशि पर आधारित ८ कूटों (कुल ३६ गुण) का पारंपरिक विवाह सामंजस्य परीक्षण। १८+ गुण स्वीकार्य व २४+ उत्तम माने जाते हैं।',
    practicalUseHi:
      'विवाह पूर्व मानसिक, भावनात्मक, पारिवारिक और दीर्घकालिक तालमेल की जाँच हेतु।',
    keywords: 'ashtakoota guna milan marriage compatibility अष्टकूट गुण मिलान विवाह',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'compatibility',
      sectionLabelHi: 'कुंडली मिलान (३६-गुण)',
    },
  },
  {
    id: 'manglik',
    termHi: 'मांगलिक (कुज) योग व परिहार',
    sanskritRootHi: 'भाव १, ४, ७, ८, १२ में मंगल',
    category: 'yoga-milan',
    categoryLabelHi: 'योग, दोष व मिलान',
    definitionHi:
      'लग्न या चन्द्र से १, ४, ७, ८ अथवा १२वें भाव में मंगल होने पर मांगलिक योग बनता है। स्वराशि, गुरु दृष्टि या दोनों पक्षों में समान स्थिति होने पर इसका परिहार होता है।',
    practicalUseHi:
      'दांपत्य ऊर्जा संतुलन और अनावश्यक भय के बिना शास्त्रीय परिहार जाँचने के लिए।',
    keywords: 'manglik kuja dosha mars parihar मांगलिक मंगल दोष परिहार',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'yogas-doshas',
      sectionLabelHi: 'योग, दोष व उपाय',
    },
  },
  {
    id: 'pitra-dosh',
    termHi: 'पितृ दोष व ऋण संकेत',
    sanskritRootHi: 'सूर्य/नवम भाव पर राहु-शनि प्रभाव',
    category: 'yoga-milan',
    categoryLabelHi: 'योग, दोष व मिलान',
    definitionHi:
      'कुंडली में नवम भाव, नवमेश अथवा सूर्य-चन्द्र के राहु-केतु या शनि से पीड़ित होने पर पितृ ऋण/दोष के संकेत देखे जाते हैं।',
    practicalUseHi:
      'पूर्वजों के प्रति कृतज्ञता, अमावस्या तर्पण, अन्न-दान और कुल-परंपरा सम्मान हेतु।',
    keywords: 'pitra dosh ancestral remedy shraddha पितृ दोष तर्पण उपाय',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'yogas-doshas',
      sectionLabelHi: 'योग, दोष व उपाय',
    },
  },
  {
    id: 'rajyoga-dhanayoga',
    termHi: 'राजयोग, गजकेसरी व पंचमहापुरुष योग',
    sanskritRootHi: 'केंद्र-त्रिकोण शुभ संबंध',
    category: 'yoga-milan',
    categoryLabelHi: 'योग, दोष व मिलान',
    definitionHi:
      'केंद्र (१, ४, ७, १०) और त्रिकोण (१, ५, ९) स्वामियों के शुभ संयोग से राजयोग तथा गुरु-चन्द्र केंद्र संबंध से गजकेसरी योग बनता है।',
    practicalUseHi:
      'कुंडली की स्वाभाविक प्रतिभा, नेतृत्व, सम्मान और समृद्धि के प्रबल स्रोतों की पहचान।',
    keywords: 'rajyoga gajakesari panch mahapurusha yoga राजयोग गजकेसरी योग',
    jumpTarget: {
      tab: 'kundali',
      kundaliSubView: 'yogas-doshas',
      sectionLabelHi: 'योग, दोष व उपाय',
    },
  },
  {
    id: 'gana-tattva',
    termHi: 'गण, पंचतत्व व त्रिगुण स्वभाव',
    sanskritRootHi: 'देव-मनुष्य-राक्षस · सत्त्व-रजस्-तमस्',
    category: 'yoga-milan',
    categoryLabelHi: 'योग, दोष व मिलान',
    definitionHi:
      'नक्षत्र से गण (देव, मनुष्य, राक्षस) और राशि से तत्व (अग्नि, पृथ्वी, वायु, जल) निर्धारित होते हैं, जो व्यक्ति के सहज व्यवहार और तनाव-प्रतिक्रिया को दर्शाते हैं।',
    practicalUseHi:
      'दैनिक व्यवहार संतुलन, संवाद-शैली सुधार और मनःशांति साधना के चयन हेतु।',
    keywords: 'gana tattva triguna sattva behaviour स्वभाव गण तत्व त्रिगुण',
    jumpTarget: {
      tab: 'jyotish',
      jyotishSubView: 'behaviour-hub',
      sectionLabelHi: 'मनोविज्ञान व व्यवहार हब',
    },
  },
] as VedicGlossaryTerm[]).filter((t) => t.id !== 'choghadiya' || !isHidden('choghadiya'));

interface VedicGlossaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpToSection: (target: GlossaryJumpTarget) => void;
  languageMode?: AppLanguageMode;
}

export const VedicGlossaryModal: React.FC<VedicGlossaryModalProps> = ({
  isOpen,
  onClose,
  onJumpToSection,
  languageMode = 'hi',
}) => {
  const isEn = languageMode === 'en';
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<GlossaryCategoryId>('all');
  const [copiedTermId, setCopiedTermId] = useState<string | null>(null);

  const handleCopyTerm = async (item: VedicGlossaryTerm) => {
    try {
      const text = `${item.termHi} (${item.sanskritRootHi})\n${item.definitionHi}\n${
        isEn ? 'Practical Use' : 'व्यावहारिक उपयोग'
      }: ${item.practicalUseHi}`;
      await navigator.clipboard.writeText(text);
      setCopiedTermId(item.id);
      window.setTimeout(() => setCopiedTermId((prev) => (prev === item.id ? null : prev)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOBAL_VEDIC_GLOSSARY.filter((entry) => {
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        entry.termHi.toLowerCase().includes(q) ||
        entry.sanskritRootHi.toLowerCase().includes(q) ||
        entry.definitionHi.toLowerCase().includes(q) ||
        entry.practicalUseHi.toLowerCase().includes(q) ||
        entry.keywords.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Vedic Jyotish & Panchang Glossary' : 'वैदिक ज्योतिष एवं पंचांग शब्दकोश'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90dvh] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-headline text-xl sm:text-2xl font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {isEn ? 'Vedic Jyotish & Panchang Glossary' : 'वैदिक ज्योतिष एवं पंचांग शब्दकोश'}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              {isEn
                ? 'Explore classical Sanskrit concepts and jump directly to the live interactive section.'
                : 'शास्त्रीय शब्दों का सरल अर्थ समझें और एक क्लिक में संबंधित अनुभाग पर सीधे जाएँ।'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close glossary' : 'शब्दकोश बंद करें'}
            className="w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </header>

        {/* Search & Interactive Category Filters */}
        <div className="px-4 sm:px-5 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface flex flex-col gap-3 shrink-0">
          <div className="flex items-center gap-2.5 px-3 min-h-[42px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container">
            <span
              className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary shrink-0"
              aria-hidden="true"
            >
              search
            </span>
            <input aria-label="Search"
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Search Tithi, Ashtakavarga, Rahu Kaal, Sade Sati, Navamsha, Guna Milan...'
                  : 'तिथि, अष्टकवर्ग, राहुकाल, साढ़े साती, नवांश, गुण मिलान खोजें...'
              }
              className="flex-1 bg-transparent text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? 'Clear' : 'साफ़ करें'}
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div
              className="flex items-center gap-1.5 max-w-full flex-wrap pb-0.5"
              role="tablist"
              aria-label={isEn ? 'Glossary Categories' : 'शब्दकोश श्रेणियाँ'}
            >
              {CATEGORY_FILTERS.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 min-h-[34px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    {isEn ? cat.labelEn : cat.labelHi}
                  </button>
                );
              })}
            </div>

            <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
              {filteredTerms.length} / {GLOBAL_VEDIC_GLOSSARY.length}{' '}
              {isEn ? 'terms' : 'प्रविष्टियाँ'}
            </span>
          </div>
        </div>

        {/* Terms List */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {filteredTerms.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center gap-3">
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `No Vedic terms matched “${query}”.`
                  : `“${query}” से संबंधित कोई वैदिक शब्द नहीं मिला।`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedCategory('all');
                }}
                className="px-4 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? 'Show All Terms' : 'सभी शब्द देखें'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTerms.map((item) => (
                <article
                  key={item.id}
                  className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-light-secondary dark:text-dark-secondary">
                          {item.categoryLabelHi}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.sanskritRootHi}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyTerm(item)}
                        aria-label={isEn ? 'Copy definition' : 'परिभाषा कॉपी करें'}
                        title={isEn ? 'Copy term & meaning' : 'परिभाषा कॉपी करें'}
                        className="w-8 h-8 rounded-md flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high shrink-0 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          {copiedTermId === item.id ? 'check' : 'content_copy'}
                        </span>
                      </button>
                    </div>

                    <h3 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {item.termHi}
                    </h3>

                    <p className="text-xs sm:text-[13px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                      {item.definitionHi}
                    </p>

                    <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
                      <span className="font-medium text-light-tertiary dark:text-dark-tertiary">
                        {isEn ? 'Practical Use:' : 'व्यावहारिक उपयोग:'}
                      </span>{' '}
                      {item.practicalUseHi}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {isEn ? 'Section' : 'अनुभाग'}: {item.jumpTarget.sectionLabelHi}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToSection(item.jumpTarget);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-light-primary dark:border-dark-primary text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{isEn ? 'Open Section' : 'यहाँ देखें'}</span>
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
