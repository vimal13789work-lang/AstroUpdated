/**
 * Authentic Vedic Mythology & 28 Nakshatras Katha Treasury (पौराणिक आख्यान एवं नक्षत्र रहस्य)
 * Includes origins, cosmological stories, esoteric astrological meanings, and sadhana wisdom.
 */

export interface VedicKathaEntry {
  id: string;
  category: 'nakshatra' | 'cosmic' | 'avatar' | 'graha' | 'jyotirlinga';
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  deityHi: string;
  deityEn: string;
  symbolHi?: string;
  symbolEn?: string;
  nakshatraIndex?: number; // 0-27, plus 28 for Abhijit
  rulingPlanetHi?: string;
  rulingPlanetEn?: string;
  readTimeHi: string;
  readTimeEn: string;
  storyHi: string[];
  astrologicalMeaningHi: string;
  astrologicalMeaningEn: string;
  practicalWisdomHi: string;
  practicalWisdomEn: string;
  keyMantraHi?: string;
  tags: string[];
}

export const VEDIC_KATHA_ENTRIES: VedicKathaEntry[] = [
  // =========================================================================
  // 1. ALL 28 NAKSHATRAS: MYTHOLOGY, ORIGIN & ASTROLOGICAL MEANING
  // =========================================================================
  {
    id: 'nakshatra-ashwini',
    category: 'nakshatra',
    nakshatraIndex: 0,
    titleHi: '१. अश्विनी नक्षत्र — अश्विनी कुमार व संजीवनी का उद्भव',
    titleEn: '1. Ashwini Nakshatra — The Celestial Twin Healers',
    subtitleHi: 'सूर्यदेव व संज्ञा के अश्व रूप से जन्मे देव-वैद्य एवं नवीन शुरुआत का रहस्य',
    subtitleEn: 'The horse-headed solar healers bringing swift rejuvenation and initiation',
    deityHi: 'अश्विनी कुमार (नासत्य व दस्र)',
    deityEn: 'Ashwini Kumars (Nasatya & Dasra)',
    symbolHi: 'अश्व का सिर (Horse Head)',
    symbolEn: 'Horse Head',
    rulingPlanetHi: 'केतु (Ketu)',
    rulingPlanetEn: 'Ketu',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'पौराणिक कथा के अनुसार, भगवान सूर्य के प्रचंड तेज को सहन न कर पाने के कारण उनकी पत्नी संज्ञा (विश्वकर्मा की पुत्री) अपनी छाया को स्थापित कर तपस्या हेतु उत्तरकुरु प्रदेश में घोड़ी (अश्विनी) का रूप धारण कर विचरण करने लगीं। जब सूर्यदेव को सत्य का भान हुआ, तो वे स्वयं दिव्य अश्व का रूप धारण कर वहाँ पहुँचे। दोनों के मिलन से दो तेजस्वी बालकों का प्रादुर्भाव हुआ—नासत्य और दस्र, जिन्हें सम्मिलित रूप से ‘अश्विनी कुमार’ कहा गया।',
      'अश्विनी कुमारों ने देवगुरु बृहस्पति व आयुर्वेद के अधिष्ठाता से संजीवनी और नाड़ी विज्ञान की सर्वोच्च विद्या प्राप्त की। जब महर्षि च्यवन वृद्धावस्था से जीर्ण-शीर्ण हो चुके थे, तब अश्विनी कुमारों ने उन्हें दिव्य कुंड में स्नान कराकर पुनः युवा, ओजस्वी व निरोगी बना दिया। उन्होंने देवराज इंद्र के वज्र प्रहार को रोककर यज्ञ में सोमरस का अपना अधिकार भी प्राप्त किया।',
    ],
    astrologicalMeaningHi:
      'ज्योतिष में अश्विनी नक्षत्र मेष राशि के ०° से १३°२०′ तक विस्तृत है। यह कालपुरुष के सिर का प्रतीक है। इसका छिपा गूढ़ अर्थ है: "अदम्य गति, त्वरित आरोग्यता, और संकट में भी चमत्कारिक नवजीवन की शुरुआत"। अश्विनी जातक जन्मजात अन्वेषक होते हैं; उनमें बिना भय के नए मार्ग प्रशस्त करने की शक्ति होती है।',
    astrologicalMeaningEn:
      'Occupying 0° to 13°20′ Aries, Ashwini represents the cosmic head and swift vitality. Its esoteric meaning signifies rapid recovery, pioneering spirit, and spontaneous breakthroughs. It carries the power to overcome stagnation through divine rejuvenation.',
    practicalWisdomHi:
      'यदि जीवन में कोई कार्य लंबे समय से अटका हो या स्वास्थ्य में जड़ता आ गई हो, तो अश्विनी के दिन सूर्योदय के समय अश्विनी कुमारों का स्मरण कर प्राणायाम और नए संकल्प की शुरुआत करनी चाहिए।',
    practicalWisdomEn:
      'Invoke Ashwini energy when initiating fresh projects, embarking on physical healing therapies, or seeking quick resolution to stagnant situations.',
    keyMantraHi: 'ॐ अश्विनीकुमाराभ्यां नमः॥ ॐ अं अश्विनीनक्षत्राय नमः॥',
    tags: ['ashwini', 'nakshatra', 'healing', 'ketu', 'aries', 'surya', 'chavanprash'],
  },
  {
    id: 'nakshatra-bharani',
    category: 'nakshatra',
    nakshatraIndex: 1,
    titleHi: '२. भरणी नक्षत्र — यमराज, संयम और पुनर्जन्म का गर्भगृह',
    titleEn: '2. Bharani Nakshatra — The Womb of Restraint & Rebirth',
    subtitleHi: 'धर्मराज यम का अनुशासन, कर्म का भार वहन और आत्म-रूपांतरण का सत्य',
    subtitleEn: 'The crucible of karmic responsibility, gestation, and spiritual endurance',
    deityHi: 'यमराज (धर्मराज)',
    deityEn: 'Yama Dharmaraja',
    symbolHi: 'योनि / गर्भगृह / संदूक (The Womb / Vessel)',
    symbolEn: 'The Womb / Sacred Vessel',
    rulingPlanetHi: 'शुक्र (Venus)',
    rulingPlanetEn: 'Venus',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'भरणी के अधिष्ठाता देव यमराज हैं—जिन्हें वेदों में प्रथम मरणधर्मा कहा गया है जिन्होंने मृत्यु के उपरांत अमरता के मार्ग को खोजा और जीवों के कर्मों के निष्पक्ष निर्णायक बने। यम का वास्तविक अर्थ है: ‘संयम, आत्म-नियंत्रण और मर्यादा’।',
      'भरणी का प्रतीक योनि अथवा गर्भगृह है। जिस प्रकार एक माता नौ मास तक असह्य पीड़ा और भार सहकर शिशु को जन्म देती है, उसी प्रकार भरणी नक्षत्र उस अवस्था को दर्शाता है जहाँ आत्मा अपने पुराने संस्कारों को त्यागकर नए सत्य के लिए तपती है। यह नक्षत्र जीवन और मृत्यु, सुख और आत्म-अनुशासन की चरम सीमा का संगम है।',
    ],
    astrologicalMeaningHi:
      'मेष राशि के १३°२०′ से २६°४०′ तक स्थित भरणी का स्वामी शुक्र और देवता यम हैं। इसका गूढ़ ज्योतिषीय रहस्य है: "जो भी भार हम उठाते हैं, वही अंततः हमारे आत्मबल को जन्म देता है"। यह नक्षत्र किसी भी विचार, प्रोजेक्ट या साधना को गर्भ में पालने और अंततः प्रकट करने की अपार क्षमता प्रदान करता है।',
    astrologicalMeaningEn:
      'Spanning 13°20′ to 26°40′ Aries, ruled by Venus under deity Yama. It symbolizes the sacred container where intense experiences are incubated into lasting spiritual gold. It teaches emotional resilience and restraint.',
    practicalWisdomHi:
      'जीवन के कठिन निर्णयों में घबराने के बजाय धैर्यपूर्वक आंतरिक तप करें। भरणी जातक को व्यर्थ के मोह से ऊपर उठकर कर्तव्य-पालन का अभ्यास करना चाहिए।',
    practicalWisdomEn:
      'Embrace responsibilities without resentment; understand that deep creation requires incubation and patience.',
    keyMantraHi: 'ॐ यमाय धर्मराजाय नमः॥ ॐ भं भरणीनक्षत्राय नमः॥',
    tags: ['bharani', 'nakshatra', 'yama', 'venus', 'rebirth', 'discipline'],
  },
  {
    id: 'nakshatra-krittika',
    category: 'nakshatra',
    nakshatraIndex: 2,
    titleHi: '३. कृत्तिका नक्षत्र — अग्निदेव, कार्तिकेय और सत्य की तीक्ष्ण धार',
    titleEn: '3. Krittika Nakshatra — The Purifying Flame & Commander Kartikeya',
    subtitleHi: 'छह मातृकाओं का वात्सल्य, भस्म करने वाली अग्नि और धर्म की कटार',
    subtitleEn: 'The sharp blade of spiritual truth, protective foster mothers, and warrior resolve',
    deityHi: 'अग्नि देव (Agni)',
    deityEn: 'Agni (The Fire God)',
    symbolHi: 'अग्नि शिखा / तीक्ष्ण कटार (Flame / Razor Blade)',
    symbolEn: 'Flame / Sharp Razor',
    rulingPlanetHi: 'सूर्य (Sun)',
    rulingPlanetEn: 'Sun',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'जब तारकासुर के संहार हेतु भगवान शिव के तेज से बालक स्कंद का जन्म हुआ, तब उस प्रचंड तेज को धारण करने में संपूर्ण ब्रह्मांड असमर्थ था। तब छह कृत्तिका नक्षत्र देवियों ने परम वात्सल्य से उस बालक का लालन-पालन किया। बालक स्कंद ने सभी माताओं को एक साथ दुग्धपान कराने हेतु अपने छह मुख प्रकट किए, जिससे उनका नाम ‘कार्तिकेय’ व ‘षडानन’ पड़ा।',
      'कृत्तिका के अधिष्ठाता साक्षात् अग्निदेव हैं, जो हविष्य को देवताओं तक पहुँचाते हैं और जो कुछ भी अशुद्ध है, उसे भस्म कर कंचन बना देते हैं। कृत्तिका का प्रतीक धारदार उस्तरा या खड्ग है, जो असत्य और भ्रम को एक क्षण में काट डालता है।',
    ],
    astrologicalMeaningHi:
      'मेष २६°४०′ से वृषभ १०°००′ तक विस्तृत कृत्तिका सूर्य का पहला नक्षत्र है। इसका छिपा रहस्य है: "पवित्रता हेतु दहन"। यह नक्षत्र व्यक्ति को असाधारण बौद्धिक तीक्ष्णता, सत्यवादिता और बुराई के विरुद्ध सीना तानकर खड़े होने का अदम्य साहस देता है।',
    astrologicalMeaningEn:
      'Bridging Aries and Taurus, Krittika is the razor of discernment. Ruled by the Sun and Agni, it cuts through delusions, fosters righteous leadership, and demands uncompromising purity of motive.',
    practicalWisdomHi:
      'कटु वचन बोलने की प्रवृत्ति से बचें; अपनी तीक्ष्ण वाणी को सत्य का प्रकाश फैलाने और दुर्बलों की रक्षा में प्रयोग करें।',
    practicalWisdomEn:
      'Channel critical intellect toward self-improvement rather than caustic judgment of others.',
    keyMantraHi: 'ॐ अग्नये नमः॥ ॐ क्रं कृत्तिकानक्षत्राय नमः॥',
    tags: ['krittika', 'nakshatra', 'agni', 'kartikeya', 'sun', 'fire', 'sharpness'],
  },
  {
    id: 'nakshatra-rohini',
    category: 'nakshatra',
    nakshatraIndex: 3,
    titleHi: '४. रोहिणी नक्षत्र — चन्द्रमा की प्रियतमा, सौंदर्य व दक्ष का शाप',
    titleEn: '4. Rohini Nakshatra — The Moon’s Beloved & The Origin of Somnath',
    subtitleHi: 'चन्द्रमा का विशेष प्रेम, कला, सम्मोहन एवं क्षय-वृद्धि चक्र की कथा',
    subtitleEn: 'The celestial red doe of supreme artistic charm, devotion, and divine surrender',
    deityHi: 'प्रजापति ब्रह्मा (Prajapati Brahma)',
    deityEn: 'Prajapati Brahma / Creator',
    symbolHi: 'बैलगाड़ी / रथ / वटवृक्ष (Chariot / Cart)',
    symbolEn: 'Chariot / Cart Laden with Harvest',
    rulingPlanetHi: 'चन्द्रमा (Moon)',
    rulingPlanetEn: 'Moon',
    readTimeHi: '४ मिनट पाठ',
    readTimeEn: '4 min read',
    storyHi: [
      'दक्ष प्रजापति की २७ कन्याओं (नक्षत्रों) का विवाह चन्द्रमा के साथ हुआ था। दक्ष ने चन्द्रमा से वचन लिया था कि वे सभी पत्नियों के साथ समान स्नेह रखेंगे। किंतु चन्द्रमा रूपवती, सुशीला और कला-निपुण रोहिणी पर इतने मुग्ध थे कि वे अपना अधिकांश समय केवल रोहिणी के महल में ही बिताते थे।',
      'अन्य बहनों की व्यथा सुनकर दक्ष ने कुपित होकर चन्द्रमा को क्षय रोग (क्षय हो जाने) का शाप दे दिया। चन्द्रमा का तेज नित्य घटने लगा और ब्रह्मांड में हाहाकार मच गया। अंततः चन्द्रमा ने प्रभास क्षेत्र (वर्तमान सोमनाथ) में भगवान शिव की घोर तपस्या की। आशुतोष शिव ने चन्द्रमा को अपने मस्तक पर धारण कर अभयदान दिया—कि वे शुक्ल पक्ष में निरंतर बढ़ेंगे और कृष्ण पक्ष में घटेंगे।',
    ],
    astrologicalMeaningHi:
      'वृषभ १०°००′ से २३°२०′ तक स्थित रोहिणी में चन्द्रमा परमोच्च (Exalted) होते हैं। यह भगवान श्रीकृष्ण का जन्म नक्षत्र भी है। इसका गूढ़ अर्थ है: "सृजन की पराकाष्ठा, चुंबकीय आकर्षण, संपन्नता और भौतिक सौंदर्य"। किंतु इसका सचेत करने वाला संदेश यह भी है कि अत्यधिक आसक्ति पतन और शाप का कारण बन सकती है।',
    astrologicalMeaningEn:
      'Rohini is the seat of the exalted Moon in Taurus (10° to 23°20′) and Sri Krishna’s Janma Nakshatra. It governs fertility, arts, commerce, and magnetic beauty, while warning against exclusive emotional fixations.',
    practicalWisdomHi:
      'अपनी कलात्मक और भौतिक प्रतिभा का उपयोग समाज कल्याण में करें; किसी एक व्यक्ति या वस्तु में अत्यधिक आसक्त न हों।',
    practicalWisdomEn:
      'Cultivate emotional balance; let worldly prosperity and creative talent flow outward as gratitude rather than possessiveness.',
    keyMantraHi: 'ॐ सोमाय नमः॥ ॐ प्रजापतये नमः॥ ॐ रों रोहिणीनक्षत्राय नमः॥',
    tags: ['rohini', 'nakshatra', 'moon', 'krishna', 'somnath', 'beauty', 'creativity'],
  },
  {
    id: 'nakshatra-mrigashira',
    category: 'nakshatra',
    nakshatraIndex: 4,
    titleHi: '५. मृगशिरा नक्षत्र — स्वर्णिम हिरण, अमृत की खोज व चंचल मन',
    titleEn: '5. Mrigashira Nakshatra — The Questing Deer & Soma of Immortality',
    subtitleHi: 'सोम देवता, चिरंतन जिज्ञासा और सत्य की निरंतर खोज का रहस्य',
    subtitleEn: 'The eternal seeker wandering the enchanted forest for divine nectar',
    deityHi: 'सोम (अमृत / चन्द्रमा)',
    deityEn: 'Soma (Nectar of Immortality)',
    symbolHi: 'मृग (हिरण) का सिर (Deer Head)',
    symbolEn: 'Deer Head',
    rulingPlanetHi: 'मंगल (Mars)',
    rulingPlanetEn: 'Mars',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'मृगशिरा के देवता सोम हैं—जो औषधियों, वनस्पतियों और अमृत के अधिपति हैं। पौराणिक कथा के अनुसार, हिरण वह जीव है जो कस्तूरी की सुगंध से व्याकुल होकर पूरे वन में भटकता रहता है, जबकि वह कस्तूरी उसकी अपनी ही नाभि में विद्यमान होती है।',
      'रामायण में भी मारीच ने स्वर्णिम मृग का रूप धारण किया था, जिसकी मनोहरता ने माता सीता का मन मोह लिया था। यह कथा प्रतीकात्मक है कि बाह्य संसार की चमकीली वस्तुएँ आत्मा को भटकाती हैं, जबकि वास्तविक अमृत आत्मा के भीतर विद्यमान है।',
    ],
    astrologicalMeaningHi:
      'वृषभ २३°२०′ से मिथुन ६°४०′ तक स्थित मृगशिरा का स्वामी मंगल है। इसका अर्थ है: "जिज्ञासा, शोध, अन्वेषण और यात्रा"। यह नक्षत्र जातक को शोधकर्ता, खोजी पत्रकार या दार्शनिक बनाता है। मन की चंचलता को साधना ही इसका मुख्य आध्यात्मिक उद्देश्य है।',
    astrologicalMeaningEn:
      'Ruling from 23°20′ Taurus to 6°40′ Gemini under Mars and Soma. It personifies curiosity, questioning, and mental agility. Its deeper lesson is discovering that the sacred musk we seek externally already resides within.',
    practicalWisdomHi:
      'जब भी मन अधिक भटके, तो ध्यान और प्राणायाम द्वारा अपनी दृष्टि को भीतर मोड़ें। अनावश्यक शंकाओं से बचें।',
    practicalWisdomEn:
      'Anchor intellectual restlessness into focused research, study, or yogic breathwork.',
    keyMantraHi: 'ॐ सोमाय नमः॥ ॐ मं मृगशिरानक्षत्राय नमः॥',
    tags: ['mrigashira', 'nakshatra', 'mars', 'soma', 'deer', 'curiosity', 'quest'],
  },
  {
    id: 'nakshatra-ardra',
    category: 'nakshatra',
    nakshatraIndex: 5,
    titleHi: '६. आर्द्रा नक्षत्र — रुद्र का महाप्रलयकारी तांडव व करुणा का अश्रु',
    titleEn: '6. Ardra Nakshatra — Rudra’s Storm & The Tear of Compassion',
    subtitleHi: 'विनाश के पश्चात नवनिर्माण, अंतःकरण की शुद्धि और घनघोर गर्जना',
    subtitleEn: 'The transformative lightning storm, tears of dissolution, and deep catharsis',
    deityHi: 'रुद्र (भगवान शिव का संहारक रूप)',
    deityEn: 'Rudra (The Storm Lord)',
    symbolHi: 'अश्रु की बूँद / मणिरत्न (Teardrop / Diamond)',
    symbolEn: 'Teardrop / Diamond under Pressure',
    rulingPlanetHi: 'राहु (Rahu)',
    rulingPlanetEn: 'Rahu',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'जब सृष्टि में अधर्म और अहंकार की सीमा पार हो जाती है, तब भगवान शिव का रौद्र रूप ‘रुद्र’ प्रकट होता है। आर्द्रा का अर्थ है ‘आर्द्र’ यानी भीगा हुआ। कथा है कि जब सती के वियोग में रुद्र ने भयंकर तांडव किया, तब उनके नेत्रों से एक तप्त अश्रु गिरा। उस अश्रु से रुद्राक्ष का प्रादुर्भाव हुआ।',
      'आर्द्रा उस भयंकर ग्रीष्मकाल के समान है जिसके अंत में गगनभेदी गर्जना के साथ प्रथम मानसूनी वर्षा होती है। वर्षा से पूर्व का तूफ़ान पेड़ों को उखाड़ता है, किंतु वही वर्षा सूखी धरती में नए अंकुरों का बीजारोपण करती है।',
    ],
    astrologicalMeaningHi:
      'मिथुन ६°४०′ से २०°००′ तक राहु द्वारा शासित आर्द्रा नक्षत्र जीवन के बड़े झंझावातों, आँसुओं और उसके बाद मिलने वाले आंतरिक ज्ञान का द्योतक है। इसका रहस्य है: "पीड़ा ही आत्मा के आभूषण को तराशने वाली छेनी है"। यह भारी भावनात्मक उथल-पुथल के बाद असीम शांति प्रदान करता है।',
    astrologicalMeaningEn:
      'Spanning 6°40′ to 20°00′ Gemini ruled by Rahu and Rudra. Represented by a teardrop or a polished gem, it signifies intense emotional thunderstorms that cleanse psychological illusions and awaken profound empathy.',
    practicalWisdomHi:
      'कठिन समय में टूटने के बजाय यह समझें कि प्रकृति आपके पुराने अहं को धो रही है। महामृत्युंजय मंत्र का जप आर्द्रा की ऊर्जा को शांत करता है।',
    practicalWisdomEn:
      'View personal crises as emotional detoxifications; chant the Maha Mrityunjaya mantra to transmute stormy agitation into crystal clarity.',
    keyMantraHi: 'ॐ रुद्राय नमः॥ ॐ नमः शिवाय॥ ॐ आं आर्द्रीनक्षत्राय नमः॥',
    tags: ['ardra', 'nakshatra', 'rudra', 'rahu', 'teardrop', 'storm', 'shiva'],
  },
  {
    id: 'nakshatra-punarvasu',
    category: 'nakshatra',
    nakshatraIndex: 6,
    titleHi: '७. पुनर्वसु नक्षत्र — माता अदिति, बाणों का तरकश व मर्यादा पुरुषोत्तम',
    titleEn: '7. Punarvasu Nakshatra — Mother Aditi & The Returning Arrow',
    subtitleHi: 'भगवान श्रीराम का जन्म नक्षत्र, प्रकाश की पुनर्वापसी और असीम सुरक्षा',
    subtitleEn: 'The divine matriarch Aditi, renewal of light, and the unshakeable bow of Dharma',
    deityHi: 'अदिति (देवताओं की माता)',
    deityEn: 'Aditi (Cosmic Mother of Gods)',
    symbolHi: 'बाणों से भरा तरकश / धनुष (Quiver of Arrows / Bow)',
    symbolEn: 'Quiver with Arrows Returning to the Bow',
    rulingPlanetHi: 'बृहस्पति (Jupiter)',
    rulingPlanetEn: 'Jupiter',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'अदिति वेदों की वह परम माता हैं जिनकी गोद कभी संकुचित नहीं होती—अदिति का अर्थ ही है ‘अखंड, असीम और बंधनमुक्त’। जब भी देवों पर संकट आया, माता अदिति ने घोर तपस्या कर भगवान विष्णु को अपने पुत्र के रूप में अवतरित कराया (जैसे वामन अवतार)।',
      'पुनर्वसु का शाब्दिक अर्थ है: "पुनः वास करना या पुनः प्रकाश का लौटना"। मर्यादा पुरुषोत्तम भगवान श्रीराम का जन्म इसी पावन नक्षत्र में हुआ था। भगवान राम का बाण कभी व्यर्थ नहीं जाता था और लक्ष्य भेदने के पश्चात पुनः तरकश में लौट आता था।',
    ],
    astrologicalMeaningHi:
      'मिथुन २०°००′ से कर्क ३°२०′ तक विस्तृत पुनर्वसु का स्वामी देवगुरु बृहस्पति हैं। इसका गूढ़ ज्योतिषीय अर्थ है: "चाहे कितनी भी बड़ी पराजय या हानि क्यों न हुई हो, पुनर्वसु में सब कुछ पुनः प्राप्त करने की दिव्य शक्ति होती है"। यह क्षमाशीलता, सदाचार और आध्यात्मिक सुरक्षा का नक्षत्र है।',
    astrologicalMeaningEn:
      'From 20°00′ Gemini to 3°20′ Cancer under Jupiter and Aditi. As Sri Rama’s birth star, it denotes forgiveness, restoration of lost fortunes, safe return home, and maternal divine grace that never fails.',
    practicalWisdomHi:
      'असफलता के बाद कभी हताश न हों। एक बार पुनः प्रयास करें; पुनर्वसु ऊर्जा द्वितीय प्रयास में निश्चित सफलता दिलाती है।',
    practicalWisdomEn:
      'Trust in second chances; launch new attempts with clean ethics and faith in restorative cosmic benevolence.',
    keyMantraHi: 'ॐ अदितये नमः॥ ॐ बृं बृहस्पतये नमः॥ ॐ पं पुनर्वसुनक्षत्राय नमः॥',
    tags: ['punarvasu', 'nakshatra', 'jupiter', 'aditi', 'ram', 'restoration', 'arrow'],
  },
  {
    id: 'nakshatra-pushya',
    category: 'nakshatra',
    nakshatraIndex: 7,
    titleHi: '८. पुष्य नक्षत्र — देवगुरु बृहस्पति व कामधेनु का अमृतमय स्तन',
    titleEn: '8. Pushya Nakshatra — Brihaspati & The Celestial Nourishment',
    subtitleHi: 'नक्षत्रों का राजा, कामधेनु की अनुकंपा, अमृत्व और निष्काम सेवा',
    subtitleEn: 'The most auspicious royal star of spiritual nourishment, guru wisdom, and thriving dharma',
    deityHi: 'बृहस्पति (देवगुरु)',
    deityEn: 'Brihaspati (Preceptor of Gods)',
    symbolHi: 'गाय का थन / खिले हुए कमल का फूल (Cow Udder / Lotus)',
    symbolEn: 'Cow Udder Dripping Milk / Blossom',
    rulingPlanetHi: 'शनि (Saturn)',
    rulingPlanetEn: 'Saturn',
    readTimeHi: '४ मिनट पाठ',
    readTimeEn: '4 min read',
    storyHi: [
      'शास्त्रों में पुष्य को ‘तिष्य’ तथा ‘नक्षत्रों का राजा’ कहा गया है। इसके देवता देवगुरु बृहस्पति हैं और स्वामी शनिदेव हैं—अर्थात ज्ञान (गुरु) और कर्म-तपस्या (शनि) का परम समन्वय! कामधेनु गौमाता का थन इसका प्रतीक है, जो बिना किसी शर्त के संपूर्ण संसार को अमृतमय दुग्ध से पोषित करती है।',
      'पौराणिक मान्यता है कि भरत जी का जन्म पुष्य नक्षत्र में हुआ था, जिन्होंने चौदह वर्षों तक बिना किसी लोभ के भगवान राम की पादुकाओं को सिंहासन पर रखकर निस्वार्थ सेवा और धर्म का पालन किया। पुष्य नक्षत्र में प्रारंभ किया गया कोई भी सत्कर्म कभी निष्फल नहीं होता।',
    ],
    astrologicalMeaningHi:
      'कर्क राशि के ३°२०′ से १६°४०′ तक स्थित पुष्य का अर्थ है "पोषण करना, समृद्ध करना"। यह नक्षत्र भौतिक समृद्धि के साथ-साथ गंभीर आंतरिक आध्यात्मिक उत्थान प्रदान करता है। केवल विवाह को छोड़कर अन्य सभी शुभ कार्यों (सोना खरीदना, दीक्षा, अध्ययन, गृह प्रवेश) हेतु पुष्य को सर्वश्रेष्ठ मुहूर्त माना जाता है।',
    astrologicalMeaningEn:
      'Occupying 3°20′ to 16°40′ Cancer, combining Jupiterian wisdom with Saturnine endurance. It represents selfless nourishment, institutional stability, and uncorrupted virtue. It is celebrated as the king of auspicious stars.',
    practicalWisdomHi:
      'दूसरों के पोषण और सेवा का भाव रखें। पुष्य के दिन स्वर्ण क्रय करने के साथ-साथ जरूरतमंदों को अन्न और विद्या का दान अवश्य करें।',
    practicalWisdomEn:
      'Engage in philanthropic charity, spiritual study, or gold acquisition on Pushya; embody generous guardianship.',
    keyMantraHi: 'ॐ बृहस्पतये नमः॥ ॐ पुं पुष्यनक्षत्राय नमः॥',
    tags: ['pushya', 'nakshatra', 'saturn', 'jupiter', 'auspicious', 'kamadhenu', 'nourishment'],
  },
  {
    id: 'nakshatra-ashlesha',
    category: 'nakshatra',
    nakshatraIndex: 8,
    titleHi: '९. आश्लेषा नक्षत्र — पाताल के नागराज व कुण्डलिनी का गूढ़ आलिंगन',
    titleEn: '9. Ashlesha Nakshatra — The Coiled Serpent & Kundalini Awakening',
    subtitleHi: 'नाग देवता, सम्मोहन, पाताल का गुप्त ज्ञान और विष को अमृत बनाना',
    subtitleEn: 'The mystic serpentine embrace of psychological depth, occult healing, and primal force',
    deityHi: 'सर्प / नागराज (Nagas)',
    deityEn: 'Nagas (Serpent Lords of the Underworld)',
    symbolHi: 'कुण्डली मारे बैठा सर्प (Coiled Snake)',
    symbolEn: 'Coiled Serpent',
    rulingPlanetHi: 'बुध (Mercury)',
    rulingPlanetEn: 'Mercury',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'आश्लेषा का शाब्दिक अर्थ है ‘आलिंगन’ या ‘जकड़ लेना’। इसके देवता पाताल लोक के नाग हैं, जो पृथ्वी के गर्भ में छिपे अमूल्य रत्नों की रक्षा करते हैं। समुद्र मंथन में नागराज वासुकि ने ही मंदराचल पर्वत की नेती बनकर देवताओं और असुरों की सहायता की थी।',
      'भगवान विष्णु स्वयं शेषनाग की शय्या पर शयन करते हैं और भगवान शिव सर्पों को अपने कंठ में आभूषण की भाँति धारण करते हैं। यह दर्शाता है कि सर्प केवल भय का प्रतीक नहीं, बल्कि जाग्रत चेतना (कुण्डलिनी शक्ति) और गहन अंतर्ज्ञान का स्वरूप है।',
    ],
    astrologicalMeaningHi:
      'कर्क १६°४०′ से ३०°००′ तक बुध द्वारा शासित आश्लेषा गण्डान्त नक्षत्र है। इसका छिपा रहस्य है: "अति-तीक्ष्ण मनोवैज्ञानिक भेदकता और आध्यात्मिक कायाकल्प"। जिस प्रकार सर्प पुरानी केंचुली उतारकर नवीन हो जाता है, आश्लेषा जातक अपने जीवन में आमूलचूल आंतरिक रूपांतरण करने में सक्षम होते हैं।',
    astrologicalMeaningEn:
      'Closing the sign of Cancer (16°40′ to 30°00′) under Mercury and the Nagas, Ashlesha marks the emotional gandanta junction. It signifies deep psychic penetration, shed skins of rebirth, and transmutation of poison into cure.',
    practicalWisdomHi:
      'ईर्ष्या, संदेह और कुटिलता से बचें। अपने तीक्ष्ण अंतर्ज्ञान का उपयोग दूसरों के मन को आहत करने में नहीं, बल्कि जटिल समस्याओं को सुलझाने और योग-साधना में करें।',
    practicalWisdomEn:
      'Transmute suspicion and secrecy into healing acumen, diagnostic depth, and yogic kundalini refinement.',
    keyMantraHi: 'ॐ नमोऽस्तु सर्पेभ्यो ये के च पृथिवीमनु॥ ॐ आं आश्लेषानक्षत्राय नमः॥',
    tags: ['ashlesha', 'nakshatra', 'mercury', 'naga', 'serpent', 'kundalini', 'gandanta'],
  },
  {
    id: 'nakshatra-magha',
    category: 'nakshatra',
    nakshatraIndex: 9,
    titleHi: '१०. मघा नक्षत्र — पितृलोक का वरदान व राजसिंहासन की गरिमा',
    titleEn: '10. Magha Nakshatra — The Ancestral Throne & Paternal Legacy',
    subtitleHi: 'पितरों का आशीर्वाद, सूर्य की सिंह राशि और स्वाभिमान का तेज',
    subtitleEn: 'The royal palanquin of lineage honor, pitri blessings, and noble sovereignty',
    deityHi: 'पितर (Pitris / Ancestors)',
    deityEn: 'Pitris (Deified Ancestral Fathers)',
    symbolHi: 'राज-सिंहासन / डोली (Royal Throne / Palanquin)',
    symbolEn: 'Royal Throne Room / Palanquin',
    rulingPlanetHi: 'केतु (Ketu)',
    rulingPlanetEn: 'Ketu',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'मघा का अर्थ है ‘महान्’ अथवा ‘भव्य’। इसके अधिष्ठाता साक्षात् पितर देव हैं। वैदिक परंपरा में मान्यता है कि जिस कुल में अपने पूर्वजों का आदर होता है और तर्पण-श्राद्ध किया जाता है, उस कुल पर कभी कोई विपत्ति नहीं आती।',
      'मघा का प्रतीक राजसिंहासन है। प्राचीन काल में राजाओं का राज्याभिषेक मघा नक्षत्र में किया जाता था ताकि सिंहासन पर बैठने वाले शासक को अपने पूर्वजों के धर्म और मर्यादा का भान रहे। यह नक्षत्र व्यक्ति को अपनी जड़ों और कुल-परंपरा से जोड़ता है।',
    ],
    astrologicalMeaningHi:
      'सिंह राशि के ०° से १३°२०′ तक केतु द्वारा शासित मघा नक्षत्र कुल-गौरव, नेतृत्व और गरिमा का द्योतक है। इसका रहस्य है: "अहंकार को त्यागकर वंश परंपरा और धर्म के प्रति समर्पित होना"। मघा जातक स्वाभाविक रूप से राजसी ठाठ-बाट और समाज में सम्मान प्राप्त करते हैं।',
    astrologicalMeaningEn:
      'Starting Leo (0° to 13°20′) ruled by Ketu and the Pitris. It represents inheritance of noble destiny, ancestral protection, leadership charisma, and the duty to leave behind an honorable legacy.',
    practicalWisdomHi:
      'अपने माता-पिता और कुल के वृद्धजनों का सदैव सम्मान करें। अमावस्या पर पितरों के निमित्त जल और तिल का अर्पण करने से मघा की समस्त बाधाएँ दूर होती हैं।',
    practicalWisdomEn:
      'Honor ancestral memory; respect parents and seniors; anchor proud individuality into selfless stewardship of heritage.',
    keyMantraHi: 'ॐ पितृभ्यो नमः॥ ॐ मां मघानक्षत्राय नमः॥',
    tags: ['magha', 'nakshatra', 'ketu', 'pitri', 'leo', 'ancestors', 'throne', 'royalty'],
  },
  {
    id: 'nakshatra-purva-phalguni',
    category: 'nakshatra',
    nakshatraIndex: 10,
    titleHi: '११. पूर्वा फाल्गुनी नक्षत्र — भग देवता, विश्राम व आनंद का झूला',
    titleEn: '11. Purva Phalguni Nakshatra — The Deity Bhaga & Joy of Union',
    subtitleHi: 'जीवन का उल्लास, सौंदर्य, वैवाहिक सुख और कलात्मक रस',
    subtitleEn: 'The relaxed hammock of affection, aesthetic delight, and auspicious creative celebration',
    deityHi: 'भग (सौभाग्य व आनंद के आदित्य)',
    deityEn: 'Bhaga (Solar Deity of Delight & Fortune)',
    symbolHi: 'झूला / शय्या के अग्र भाग (Hammock / Front Legs of Bed)',
    symbolEn: 'Hammock / Front Legs of Marriage Couch',
    rulingPlanetHi: 'शुक्र (Venus)',
    rulingPlanetEn: 'Venus',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'पूर्वा फाल्गुनी के देवता ‘भग’ हैं—जो द्वादश आदित्यों में से एक हैं और जीवन में भाग्य, भोग, उल्लास और वैवाहिक सौभाग्य का वितरण करते हैं। यह नक्षत्र शिव और पार्वती के पावन विवाह के उल्लास से भी संबंधित माना गया है।',
      'इसका प्रतीक झूला अथवा विश्राम की शय्या है। यह कठिन परिश्रम के पश्चात मिलने वाले संतोषप्रद विश्राम और उत्सव का द्योतक है। यह नक्षत्र सिखाता है कि जीवन केवल संघर्ष नहीं, बल्कि सौंदर्य और आनंद का उत्सव भी है।',
    ],
    astrologicalMeaningHi:
      'सिंह १३°२०′ से २६°४०′ तक शुक्र द्वारा शासित यह नक्षत्र संगीत, अभिनय, रोमांस और सामाजिक आकर्षण प्रदान करता है। इसका आध्यात्मिक रहस्य है: "संसार के आनंद को परमात्मा की लीला समझकर कृतज्ञता से ग्रहण करना"।',
    astrologicalMeaningEn:
      'Spanning 13°20′ to 26°40′ Leo under Venus and Bhaga. It radiates artistic magnetism, romantic harmony, generous hospitality, and playful creative self-expression.',
    practicalWisdomHi:
      'आलस्य और प्रमाद से बचें। अपने आकर्षण और भोग-विलास को मर्यादा में रखकर जीवनसाथी के प्रति निष्ठावान रहें।',
    practicalWisdomEn:
      'Avoid indolence; balance joyous social warmth with disciplined creative craftsmanship.',
    keyMantraHi: 'ॐ भगाय नमः॥ ॐ शुं शुक्राय नमः॥ ॐ पं पूर्वाफाल्गुनीनक्षत्राय नमः॥',
    tags: ['purva-phalguni', 'nakshatra', 'venus', 'bhaga', 'joy', 'marriage', 'art'],
  },
  {
    id: 'nakshatra-uttara-phalguni',
    category: 'nakshatra',
    nakshatraIndex: 11,
    titleHi: '१२. उत्तरा फाल्गुनी नक्षत्र — अर्यमा, सत्य निष्ठा व दीर्घकालिक मित्रता',
    titleEn: '12. Uttara Phalguni Nakshatra — Aryaman & Honorable Alliances',
    subtitleHi: 'संस्कार, वचन-पालन, समाज-सेवा और स्थायी संबंधों की नींव',
    subtitleEn: 'The pillar of honorable patronage, righteous contracts, and enduring marital stability',
    deityHi: 'अर्यमा (कुलीनता व मित्रता के आदित्य)',
    deityEn: 'Aryaman (Solar Deity of Honorable Contracts)',
    symbolHi: 'शय्या के पिछले पावे (Back Legs of Bed / Couch)',
    symbolEn: 'Back Legs of Couch / Solid Support',
    rulingPlanetHi: 'सूर्य (Sun)',
    rulingPlanetEn: 'Sun',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'उत्तरा फाल्गुनी के देवता ‘अर्यमा’ हैं। वेदों में अर्यमा को उन पवित्र संधियों और विवाह-संस्कारों का साक्षी माना गया है जो जीवन भर अटूट रहते हैं। जब भगवान शिव और पार्वती का विवाह हुआ, तब अर्यमा ने ही वैवाहिक गठबंधन को स्थिरता और आशीर्वाद प्रदान किया था।',
      'यदि पूर्वा फाल्गुनी प्रेम और आकर्षण की शुरुआत है, तो उत्तरा फाल्गुनी उस प्रेम को आजीवन निभाने वाली निष्ठा और पारिवारिक दायित्व का प्रतीक है। इसका प्रतीक शय्या के पिछले पाए हैं, जो संपूर्ण भार को स्थिरता से थामे रखते हैं।',
    ],
    astrologicalMeaningHi:
      'सिंह २६°४०′ से कन्या १०°००′ तक सूर्य द्वारा शासित यह नक्षत्र परोपकार, समाज में उच्च पद और दीर्घायु मित्रता देता है। इसका गुप्त अर्थ है: "वचन ही धर्म है"। उत्तरा फाल्गुनी जातक सच्चे मित्र और न्यायप्रिय संरक्षक सिद्ध होते हैं।',
    astrologicalMeaningEn:
      'Bridging Leo and Virgo under the Sun and Aryaman. It stands for duty beyond passion, steadfast philanthropy, institutional patronage, and the integrity of keeping promises.',
    practicalWisdomHi:
      'अपने वचनों पर अडिग रहें। किसी असहाय व्यक्ति या मित्र की सहायता करने का अवसर कभी न छोड़ें।',
    practicalWisdomEn:
      'Uphold promises rigorously; cultivate reliable friendships and support community welfare with regal benevolence.',
    keyMantraHi: 'ॐ अर्यम्णे नमः॥ ॐ सूं सूर्याय नमः॥ ॐ उं उत्तराफाल्गुनीनक्षत्राय नमः॥',
    tags: ['uttara-phalguni', 'nakshatra', 'sun', 'aryaman', 'friendship', 'marriage', 'integrity'],
  },
  {
    id: 'nakshatra-hasta',
    category: 'nakshatra',
    nakshatraIndex: 12,
    titleHi: '१३. हस्त नक्षत्र — सविता का वरदान, गायत्री चेतना व सिद्धहस्त कला',
    titleEn: '13. Hasta Nakshatra — Savitur’s Golden Palm & Sacred Craftsmanship',
    subtitleHi: 'सूर्य की प्राणवान किरणें, शिल्प, चिकित्सा और हाथों की करामात',
    subtitleEn: 'The blessing hand of solar inspiration, Gayatri consciousness, and magical dexterity',
    deityHi: 'सविता (प्रातःकालीन प्रेरक सूर्य)',
    deityEn: 'Savitur (The Divine Solar Inspirer)',
    symbolHi: 'खुली हुई हथेली / मुट्ठी (Open Hand / Fist of Mastery)',
    symbolEn: 'Open Blessing Palm',
    rulingPlanetHi: 'चन्द्रमा (Moon)',
    rulingPlanetEn: 'Moon',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'हस्त के अधिष्ठाता ‘सविता’ देव हैं, जिनकी आराधना विश्वविख्यात ‘गायत्री महामंत्र’ द्वारा की जाती है: "तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि"। सविता सूर्य का वह रूप हैं जो सुषुप्त संसार में चेतना, तेज और क्रियाशीलता का संचार करते हैं।',
      'हस्त का प्रतीक खुली हथेली है—जो आशीर्वाद, शिल्प, चिकित्सा, लेखन और साधन-संपन्नता का द्योतक है। पौराणिक मान्यता है कि हस्त नक्षत्र में किए गए कर्म में दैवीय जादू (हस्त-कौशल) समाहित हो जाता है।',
    ],
    astrologicalMeaningHi:
      'कन्या राशि के १०°००′ से २३°२०′ तक चन्द्रमा द्वारा शासित यह नक्षत्र बुद्धि और कला का विलक्षण संगम है। इसका गूढ़ संदेश है: "मनुष्य अपने भाग्य का निर्माण अपने ही हाथों से करता है"। हस्त जातक कुशल ज्योतिषी, वास्तुविद, सर्जन, कलाकार अथवा व्यापारी होते हैं।',
    astrologicalMeaningEn:
      'From 10°00′ to 23°20′ Virgo ruled by the Moon and Savitur. It embodies dexterity, precision, healing touch, and the mystical power of the Gayatri mantra to awaken creative intellect.',
    practicalWisdomHi:
      'हाथों से रचनात्मक और परोपकारी कार्य करें। नित्य प्रातः गायत्री मंत्र का जप करने से हस्त नक्षत्र की समस्त शक्तियाँ जाग्रत होती हैं।',
    practicalWisdomEn:
      'Channel mental energy through fine manual craftsmanship, diagnostic writing, or sacred mudras; recite the Gayatri mantra at dawn.',
    keyMantraHi: 'ॐ सवित्रे नमः॥ ॐ सोमाय नमः॥ ॐ हं हस्तनक्षत्राय नमः॥',
    tags: ['hasta', 'nakshatra', 'moon', 'savitur', 'gayatri', 'hand', 'healing', 'craft'],
  },
  {
    id: 'nakshatra-chitra',
    category: 'nakshatra',
    nakshatraIndex: 13,
    titleHi: '१४. चित्रा नक्षत्र — विश्वकर्मा का दिव्य रत्न व सौंदर्य का वास्तु',
    titleEn: '14. Chitra Nakshatra — Tvashtar-Vishwakarma & The Divine Gem',
    subtitleHi: 'देव-शिल्पी की रचना, मायावी रूप और आत्मा का जगमगाता हीरा',
    subtitleEn: 'The shining jewel of master architects, aesthetic form, and soul brilliance',
    deityHi: 'त्वष्टा / विश्वकर्मा (Celestial Architect)',
    deityEn: 'Tvashtar / Vishwakarma (The Divine Builder)',
    symbolHi: 'चमकता हुआ मोती / मणिरत्न (Shining Pearl / Jewel)',
    symbolEn: 'Bright Gem / Sparking Pearl',
    rulingPlanetHi: 'मंगल (Mars)',
    rulingPlanetEn: 'Mars',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'चित्रा के देवता त्वष्टा (विश्वकर्मा) हैं—जिन्होंने देवताओं के स्वर्गीय नगर (इंद्रपुरी, द्वारका, लंका) तथा अमोघ अस्त्र-शस्त्र (इंद्र का वज्र, शिव का त्रिशूल, विष्णु का सुदर्शन चक्र) गढ़े थे।',
      'चित्रा का प्रतीक एक जगमगाता हुआ हीरा अथवा मोती है। जिस प्रकार कोयले की खदान में अत्यधिक ताप और दाब सहकर हीरा अपने पूर्ण प्रकाश को प्राप्त करता है, उसी प्रकार चित्रा नक्षत्र व्यक्ति को सांसारिक अनुभवों की कसौटी पर कसकर उसे एक अद्वितीय रत्न बना देता है।',
    ],
    astrologicalMeaningHi:
      'कन्या २३°२०′ से तुला ६°४०′ तक मंगल द्वारा शासित चित्रा नक्षत्र सौंदर्य-बोध, वास्तुकला, डिज़ाइन और करिश्माई व्यक्तित्व प्रदान करता है। इसका आध्यात्मिक रहस्य है: "बाह्य रूप की सुंदरता से आगे बढ़कर अंतरात्मा के शाश्वत सत्य को गढ़ना"।',
    astrologicalMeaningEn:
      'Bridging Virgo and Libra under Mars and celestial architect Tvashtar. It governs sacred geometry, industrial design, radiant charm, and transforming raw worldly challenges into brilliant jewels.',
    practicalWisdomHi:
      'केवल बाहरी दिखावे और चमक-दमक के पीछे न भागें। अपने भीतर के नैतिक चरित्र को हीरे की भाँति बेदाग बनाए रखें।',
    practicalWisdomEn:
      'Look beyond surface illusions; design your inner moral architecture with the same precision applied to outer aesthetics.',
    keyMantraHi: 'ॐ विश्वकर्मणे नमः॥ ॐ भौमाय नमः॥ ॐ चं चित्रानक्षत्राय नमः॥',
    tags: ['chitra', 'nakshatra', 'mars', 'vishwakarma', 'jewel', 'architecture', 'design'],
  },
  {
    id: 'nakshatra-swati',
    category: 'nakshatra',
    nakshatraIndex: 14,
    titleHi: '१५. स्वाति नक्षत्र — पवनपुत्र की स्वतंत्रता, सीपी का मोती व वायु का वेग',
    titleEn: '15. Swati Nakshatra — Vayu Deva & The Pearl of Sacred Independence',
    subtitleHi: 'वायुदेव की गति, स्वावलंबन, प्राणायाम और हवा में झूलता नन्हा अंकुर',
    subtitleEn: 'The solitary sprout swaying in the free breeze, breathing life and transmuting rain into pearls',
    deityHi: 'वायु देव (The Wind God)',
    deityEn: 'Vayu (Lord of Wind & Prana)',
    symbolHi: 'हवा में डोलता हुआ नन्हा पौधा / सीपी (Young Sprout / Pearl in Oyster)',
    symbolEn: 'Young Shoot Bent by Wind / Coral',
    rulingPlanetHi: 'राहु (Rahu)',
    rulingPlanetEn: 'Rahu',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'स्वाति के अधिष्ठाता वायुदेव हैं—जो संपूर्ण चराचर जगत में प्राण बनकर विचरण करते हैं। वायु कभी किसी पिंजरे में बंद नहीं हो सकती; उसकी प्रकृति ही पूर्ण स्वतंत्रता, गति और निष्पक्षता है।',
      'पौराणिक मान्यता है कि जब स्वाति नक्षत्र में वर्षा की बूँद सीपी के मुँह में पड़ती है, तो वह अमूल्य मोती बन जाती है। स्वाति का प्रतीक हवा में झूलता एक कोमल अंकुर है, जो तूफ़ान के सामने झुक जाता है किंतु कभी टूटता नहीं।',
    ],
    astrologicalMeaningHi:
      'तुला राशि के ६°४०′ से २०°००′ तक राहु द्वारा शासित स्वाति नक्षत्र व्यापार, कूटनीति, भाषण-कला और स्वावलंबन का सर्वोच्च प्रतीक है। इसका गुप्त रहस्य है: "लचीलापन ही अजेयता है"। स्वाति जातक किसी के अधीन रहकर कार्य नहीं कर सकते; वे अपनी स्वतंत्रता के लिए हर चुनौती स्वीकार करते हैं।',
    astrologicalMeaningEn:
      'Spanning 6°40′ to 20°00′ Libra ruled by Rahu and Vayu. It symbolizes independence, fair diplomacy, breathing prana, and graceful adaptability that bends before gales without snapping.',
    practicalWisdomHi:
      'दृढ़ संकल्प रखें किंतु व्यवहार में लचीले बनें। अहंकार में तने रहने वाला वृक्ष टूट जाता है, जबकि झुकने वाली घास हर तूफ़ान के बाद खड़ी रहती है।',
    practicalWisdomEn:
      'Yield gracefully to inevitable circumstances while keeping your core integrity sovereign; cultivate breath-awareness.',
    keyMantraHi: 'ॐ वायवे नमः॥ ॐ रां राहवे नमः॥ ॐ स्वां स्वातीनक्षत्राय नमः॥',
    tags: ['swati', 'nakshatra', 'rahu', 'vayu', 'prana', 'wind', 'pearl', 'independence'],
  },
  {
    id: 'nakshatra-vishakha',
    category: 'nakshatra',
    nakshatraIndex: 15,
    titleHi: '१६. विशाखा नक्षत्र — इंद्र-अग्नि का वज्र संकल्प व विजय तोरण',
    titleEn: '16. Vishakha Nakshatra — The Indra-Agni Alliance & Triumphal Arch',
    subtitleHi: 'सर्वोच्च लक्ष्य-भेदन, एकनिष्ठ तपस्या, कुम्हार का चाक और विजय',
    subtitleEn: 'The dual force of lightning and sacred fire focused toward absolute spiritual and material conquest',
    deityHi: 'इंद्राग्नि (इंद्र एवं अग्नि की संयुक्त शक्ति)',
    deityEn: 'Indragni (Combined Lightning & Fire)',
    symbolHi: 'तोरण द्वार / कुम्हार का चाक (Triumphal Arch / Potter’s Wheel)',
    symbolEn: 'Decorated Archway / Potter’s Wheel',
    rulingPlanetHi: 'बृहस्पति (Jupiter)',
    rulingPlanetEn: 'Jupiter',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'विशाखा के देवता ‘इंद्राग्नि’ हैं—अर्थात स्वर्ग के अधिपति इंद्र (राजसी पराक्रम) और अग्निदेव (तपोबल) की सम्मिलित शक्ति। यह नक्षत्र तब जाग्रत होता है जब दो महान शक्तियाँ किसी असंभव लक्ष्य को प्राप्त करने के लिए एकाकार हो जाती हैं।',
      'विशाखा का प्रतीक विजय का तोरण द्वार है, जो यह संदेश देता है कि जब तक लक्ष्य की प्राप्ति न हो जाए, तब तक विश्राम वर्जित है। दूसरा प्रतीक कुम्हार का चाक है, जो निरंतर घूमकर मिट्टी को सुंदर घट का रूप देता है।',
    ],
    astrologicalMeaningHi:
      'तुला २०°००′ से वृश्चिक ३°२०′ तक देवगुरु बृहस्पति द्वारा शासित विशाखा नक्षत्र अटूट महत्वाकांक्षा, तपस्या और लक्ष्य-प्राप्ति का प्रतीक है। इसका छिपा रहस्य है: "लक्ष्य के प्रति एकाग्रता"। जब विशाखा जातक किसी कार्य को ठान लेते हैं, तो ब्रह्मांड की कोई शक्ति उन्हें रोक नहीं सकती।',
    astrologicalMeaningEn:
      'Bridging Libra and Scorpio under Jupiter and the dual deity Indra-Agni. It channels unstoppable focus, fierce spiritual ambition, and the perseverance to mold raw destiny into triumphant victory.',
    practicalWisdomHi:
      'अपने लक्ष्य को प्राप्त करने के मार्ग में ईर्ष्या अथवा किसी को नीचा दिखाने की भावना से बचें। अपनी ऊर्जा को निरंतर कर्म में लगाए रखें।',
    practicalWisdomEn:
      'Beware of obsessive jealousy or burnout; channel intense drive into selfless dharma and patient mastery.',
    keyMantraHi: 'ॐ इंद्राग्निभ्यां नमः॥ ॐ विं विशाखानक्षत्राय नमः॥',
    tags: ['vishakha', 'nakshatra', 'jupiter', 'indra', 'agni', 'victory', 'focus', 'arch'],
  },
  {
    id: 'nakshatra-anuradha',
    category: 'nakshatra',
    nakshatraIndex: 16,
    titleHi: '१७. अनुराधा नक्षत्र — मित्र देवता, कीचड़ में खिला कमल व राधा-भाव',
    titleEn: '17. Anuradha Nakshatra — The Deity Mitra & The Lotus of Divine Love',
    subtitleHi: 'राधा रानी की अनन्य भक्ति, सच्ची मित्रता, कठिन परिस्थितियों में खिलना',
    subtitleEn: 'The celestial lotus flowering above murky waters; true fellowship, devotion, and steadfast loyalty',
    deityHi: 'मित्र (मैत्री व सौहार्द्र के आदित्य)',
    deityEn: 'Mitra (Solar Deity of Friendship & Harmony)',
    symbolHi: 'कमल का फूल / विजय की पताका (Lotus / Triumphal Staff)',
    symbolEn: 'Lotus Flower Blooming above Water',
    rulingPlanetHi: 'शनि (Saturn)',
    rulingPlanetEn: 'Saturn',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'अनुराधा का शाब्दिक अर्थ है: "जो राधा के पीछे चलती है" अथवा "आराधन के पश्चात प्राप्त होने वाली अनुकंपा"। इसके देवता ‘मित्र’ हैं, जो संसार में बंधुत्व, स्नेह और निष्कपट मित्रता के अधिपति हैं।',
      'अनुराधा का प्रतीक कमल का फूल है। कमल की जड़ें कीचड़ और दलदल में होती हैं, किंतु उसकी पंखुड़ियाँ जल से ऊपर उठकर सूर्य की ओर मुस्कुराती हैं। इसी प्रकार अनुराधा नक्षत्र व्यक्ति को घोर विपदाओं और विषाद के बीच भी अकलुषित, पवित्र और समर्पित बनाए रखता है।',
    ],
    astrologicalMeaningHi:
      'वृश्चिक राशि के ३°२०′ से १६°४०′ तक शनि द्वारा शासित अनुराधा नक्षत्र भक्ति, संगठन क्षमता और आत्म-संयम का प्रतीक है। इसका रहस्य है: "कठिनाइयों के बीच भी हृदय में प्रेम का दीपक जलाए रखना"। अनुराधा जातक परदेश में भी मान-सम्मान पाते हैं और गहरे आध्यात्मिक खोजी होते हैं।',
    astrologicalMeaningEn:
      'Occupying 3°20′ to 16°40′ Scorpio ruled by Saturn and Mitra. Like a spotless lotus emerging untainted from muddy swamps, it bestows emotional endurance, spiritual fellowship, and deep bhakti.',
    practicalWisdomHi:
      'कटु परिस्थितियों में भी अपने हृदय को कठोर न होने दें। भगवान के प्रति अटूट प्रेम और मित्रों के प्रति ईमानदारी रखें।',
    practicalWisdomEn:
      'Never allow harsh surroundings to embitter your heart; remain loyal to spiritual companions and rise above toxic environments.',
    keyMantraHi: 'ॐ मित्राय नमः॥ ॐ शं शनैश्चराय नमः॥ ॐ अं अनुराधानक्षत्राय नमः॥',
    tags: ['anuradha', 'nakshatra', 'saturn', 'mitra', 'lotus', 'bhakti', 'radha', 'friendship'],
  },
  {
    id: 'nakshatra-jyeshtha',
    category: 'nakshatra',
    nakshatraIndex: 17,
    titleHi: '१८. ज्येष्ठा नक्षत्र — इंद्र की वरिष्ठता, रक्षा कवच व अहंकार की परीक्षा',
    titleEn: '18. Jyeshtha Nakshatra — King Indra & The Sovereign Talisman',
    subtitleHi: 'सबसे ज्येष्ठ होने का दायित्व, आत्मबल, अलक्ष्मी का त्याग और रक्षण',
    subtitleEn: 'The elder sovereign bearing heavy crowns, protective talismans, and conquering pride',
    deityHi: 'इंद्र (देवराज)',
    deityEn: 'Indra (King of Celestials)',
    symbolHi: 'ताबीज / कुंडल / छत्र (Round Talisman / Protective Umbrella)',
    symbolEn: 'Circular Earring / Royal Umbrella',
    rulingPlanetHi: 'बुध (Mercury)',
    rulingPlanetEn: 'Mercury',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'ज्येष्ठा का अर्थ है ‘सबसे बड़ा’ अथवा ‘ज्येष्ठ’। जब दक्ष कन्याओं में ज्येष्ठता का प्रश्न आया, तब ज्येष्ठा को सबसे वरिष्ठ बहन का स्थान मिला। इसके अधिष्ठाता साक्षात् देवराज इंद्र हैं—जिन्होंने वृत्रासुर जैसे महाअसुरों का वध कर तीनों लोकों की रक्षा की।',
      'किंतु ज्येष्ठ पद के साथ भारी दायित्व और निरंतर सतर्कता आती है। इंद्र के सिंहासन पर सदैव असुरों की दृष्टि रहती है। ज्येष्ठा का प्रतीक रक्षा कवच या कुंडल है, जो आंतरिक आत्मबल से दुर्बलों की रक्षा करने की प्रेरणा देता है।',
    ],
    astrologicalMeaningHi:
      'वृश्चिक १६°४०′ से ३०°००′ तक बुध द्वारा शासित यह नक्षत्र वृश्चिक का अंतिम गण्डान्त नक्षत्र है। इसका गूढ़ संदेश है: "अहंकार ही राजा के पतन का कारण बनता है"। ज्येष्ठा जातक परिवार या समाज में मुखिया होते हैं; उनमें संकट के समय ढाल बनकर खड़े होने की अदम्य क्षमता होती है।',
    astrologicalMeaningEn:
      'From 16°40′ to 30°00′ Scorpio ruled by Mercury and Indra. Marking the water-to-fire gandanta boundary, it grants administrative power, protective courage, and sharp intellect, while cautioning against vanity and paranoia.',
    practicalWisdomHi:
      'अपनी वरिष्ठता या ज्ञान का अहंकार न करें। दूसरों को नियंत्रित करने के स्थान पर उनकी ढाल बनें।',
    practicalWisdomEn:
      'Use senior authority to protect rather than dominate; release defensiveness and lead with humble valor.',
    keyMantraHi: 'ॐ इंद्राय नमः॥ ॐ बुं बुधाय नमः॥ ॐ ज्यं ज्येष्ठानक्षत्राय नमः॥',
    tags: ['jyeshtha', 'nakshatra', 'mercury', 'indra', 'sovereignty', 'protection', 'gandanta'],
  },
  {
    id: 'nakshatra-mula',
    category: 'nakshatra',
    nakshatraIndex: 18,
    titleHi: '१९. मूल नक्षत्र — देवी निर्ऋति, बंधे हुए मूल व सत्य की जड़ों की खुदाई',
    titleEn: '19. Mula Nakshatra — Goddess Nirriti & Digging to the Root Truth',
    subtitleHi: 'अहंकार का विनाश, जड़े उखाड़ना और संपूर्ण आध्यात्मिक पुनरुत्थान',
    subtitleEn: 'The root cause investigator, dissolution of superficial structures, and core spiritual awakening',
    deityHi: 'निर्ऋति (विनाश व मूल सत्य की देवी)',
    deityEn: 'Nirriti (Goddess of Dissolution & Calamity)',
    symbolHi: 'जड़ों का बंधा हुआ गुच्छा / अंकुश (Tied Bundle of Roots)',
    symbolEn: 'Tied Roots / Elephant Goad',
    rulingPlanetHi: 'केतु (Ketu)',
    rulingPlanetEn: 'Ketu',
    readTimeHi: '४ मिनट पाठ',
    readTimeEn: '4 min read',
    storyHi: [
      'मूल का शाब्दिक अर्थ है ‘जड़’ अथवा ‘आधार’। इसके देवता निर्ऋति हैं—जिन्हें वेदों में उस शक्ति के रूप में वर्णित किया गया है जो असत्य, अनैतिक और खोखली व्यवस्थाओं को जड़ से उखाड़ फेंकती हैं।',
      'मूल नक्षत्र आकाशगंगा के केंद्र (Galactic Center) की दिशा में स्थित है। यह वह स्थान है जहाँ से सब कुछ उत्पन्न होता है और अंततः उसी में विलीन हो जाता है। जब तक किसी वृक्ष की पुरानी और सड़ी हुई जड़ों को नहीं काटा जाता, तब तक नए और स्वस्थ अंकुर नहीं फूट सकते।',
    ],
    astrologicalMeaningHi:
      'धनु राशि के ०° से १३°२०′ तक केतु द्वारा शासित मूल एक शक्तिशाली गण्डान्त नक्षत्र है। इसका रहस्य है: "सत्य की खोज में समस्त मिथ्या आवरणों को तोड़ना"। मूल जातक गहन दार्शनिक, वैज्ञानिक, शोधकर्ता या संन्यासी होते हैं जो किसी भी समस्या की गहराई तक पहुँचे बिना चैन से नहीं बैठते।',
    astrologicalMeaningEn:
      'Opening Sagittarius (0° to 13°20′) aligned with the Galactic Center under Ketu and Nirriti. It dismantles superficial structures to reveal primal truths, fostering profound philosophical and spiritual breakthrough.',
    practicalWisdomHi:
      'जब जीवन में कोई बड़ा नुकसान या विघटन हो, तो विलाप न करें। समझें कि ईश्वर ने आपके आध्यात्मिक विकास के लिए पुरानी अड़चनों को जड़ से उखाड़ दिया है।',
    practicalWisdomEn:
      'Do not fear sudden paradigm shifts; see destruction of vanity as the essential prelude to discovering unshakeable core reality.',
    keyMantraHi: 'ॐ निर्ऋतये नमः॥ ॐ कें केतवे नमः॥ ॐ मूं मूलनक्षत्राय नमः॥',
    tags: ['mula', 'nakshatra', 'ketu', 'nirriti', 'roots', 'dissolution', 'sagittarius', 'gandanta'],
  },
  {
    id: 'nakshatra-purva-ashadha',
    category: 'nakshatra',
    nakshatraIndex: 19,
    titleHi: '२०. पूर्वाषाढ़ा नक्षत्र — आपः (जल देवता), सूप व अपराजित विजय',
    titleEn: '20. Purva Ashadha Nakshatra — Apah (Cosmic Waters) & The Invincible Will',
    subtitleHi: 'जल की बहती धारा, सत्य का छनन, आत्म-विश्वास और अपराजेय शक्ति',
    subtitleEn: 'The cleansing cosmic waters, winnowing grain from chaff, and unyielding self-belief',
    deityHi: 'आपः (जल देवी / Cosmic Waters)',
    deityEn: 'Apah (Goddess of Primordial Waters)',
    symbolHi: 'सूप / पंखा / हाथी का दाँत (Winnowing Basket / Fan)',
    symbolEn: 'Winnowing Basket / Hand Fan',
    rulingPlanetHi: 'शुक्र (Venus)',
    rulingPlanetEn: 'Venus',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'पूर्वाषाढ़ा का अर्थ है ‘प्रथम अपराजेय’। इसके देवता ‘आपः’ (पवित्र जल) हैं। जल में वह शक्ति होती है जो बड़े से बड़े पर्वत का सीना चीरकर अपना मार्ग बना लेती है। जल नम्र है, किंतु चट्टान को भी रेत बना देने में समर्थ है।',
      'इसका प्रतीक ‘सूप’ (अनाज फटकने वाला पात्र) है। सूप का कार्य है—भूसी को उड़ा देना और शुद्ध अन्न को सहेज लेना। इसी प्रकार पूर्वाषाढ़ा नक्षत्र व्यक्ति को असत्य और आडंबर को छाँटकर शुद्ध सत्य को अपनाने की विवेक-शक्ति प्रदान करता है।',
    ],
    astrologicalMeaningHi:
      'धनु १३°२०′ से २६°४०′ तक शुक्र द्वारा शासित यह नक्षत्र अदम्य आत्म-विश्वास, वक्तृत्व कला और कभी हार न मानने की जिजीविषा देता है। इसका आध्यात्मिक रहस्य है: "सत्य के जल से शुद्ध होकर अजेय बनना"।',
    astrologicalMeaningEn:
      'Spanning 13°20′ to 26°40′ Sagittarius ruled by Venus and water deities Apah. It bestows cleansing discernment (winnowing basket), persistent flow, and the quiet conviction that dharma cannot be defeated.',
    practicalWisdomHi:
      'अहंकारी जिद और आत्म-विश्वास के अंतर को समझें। अपने ज्ञान से दूसरों को शीतलता और प्रेरणा प्रदान करें।',
    practicalWisdomEn:
      'Discern between stubborn obstinacy and principled perseverance; let your confidence purify and refresh others like spring water.',
    keyMantraHi: 'ॐ अद्भ्यो नमः॥ ॐ शुं शुक्राय नमः॥ ॐ पूं पूर्वाषाढ़ानक्षत्राय नमः॥',
    tags: ['purva-ashadha', 'nakshatra', 'venus', 'apah', 'water', 'invincible', 'winnowing'],
  },
  {
    id: 'nakshatra-uttara-ashadha',
    category: 'nakshatra',
    nakshatraIndex: 20,
    titleHi: '२१. उत्तराषाढ़ा नक्षत्र — विश्वेदेव, गजदंत व स्थायी धर्म-विजय',
    titleEn: '21. Uttara Ashadha Nakshatra — Vishwadevas & Permanent Dharma Victory',
    subtitleHi: 'दस सार्वभौमिक सद्गुण, हाथी का दाँत, स्थायी विजय और निष्कलंक चरित्र',
    subtitleEn: 'The ten universal virtues, elephant tusk of nobility, and unshakeable ethical triumph',
    deityHi: 'विश्वेदेव (१० सार्वभौमिक देव-शक्तियाँ)',
    deityEn: 'Vishwadevas (Universal Divine Principles)',
    symbolHi: 'हाथी का दाँत / छोटा मंच (Elephant Tusk / Small Altar)',
    symbolEn: 'Elephant Tusk',
    rulingPlanetHi: 'सूर्य (Sun)',
    rulingPlanetEn: 'Sun',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'उत्तराषाढ़ा का अर्थ है ‘अंतिम और स्थायी विजय’। इसके अधिष्ठाता ‘विश्वेदेव’ हैं—जो धर्म, सत्य, इच्छा, दक्षता, काल, काम, धृति, कुरु, सत्य और पितृ नामक दस सार्वभौमिक दिव्य गुणों के प्रतीक हैं।',
      'इसका प्रतीक हाथी का दाँत है। हाथी का दाँत असीम शक्ति, राजसी मर्यादा और अभेद्यता का प्रतीक है। महाभारत में पांडवों ने जब धर्म की रक्षा हेतु सब कुछ न्योछावर कर दिया, तब भगवान श्रीकृष्ण के सान्निध्य में उन्हें जो अंतिम विजय मिली, वह उत्तराषाढ़ा की ऊर्जा का ही प्राकट्य थी।',
    ],
    astrologicalMeaningHi:
      'धनु २६°४०′ से मकर १०°००′ तक सूर्य द्वारा शासित उत्तराषाढ़ा किसी भी तात्कालिक लाभ के स्थान पर दीर्घकालिक, स्थायी और निष्कलंक विजय प्रदान करता है। इसका रहस्य है: "सत्यमेव जयते नानृतम्—सत्य की ही अंतिम विजय होती है"।',
    astrologicalMeaningEn:
      'Bridging Sagittarius and Capricorn under the Sun and Vishwadevas. It embodies quiet dignity, statesmanship, patient endurance, and the permanent victory of moral integrity over deceit.',
    practicalWisdomHi:
      'तात्कालिक विजय के लिए कभी अधर्म का सहारा न लें। धैर्यपूर्वक नियमों का पालन करें; आपकी विजय शाश्वत होगी।',
    practicalWisdomEn:
      'Never compromise ethics for short-term gain; practice patient alignment with universal virtues to secure permanent success.',
    keyMantraHi: 'ॐ विश्वेभ्यो देवेभ्यो नमः॥ ॐ सूं सूर्याय नमः॥ ॐ उं उत्तराषाढ़ानक्षत्राय नमः॥',
    tags: ['uttara-ashadha', 'nakshatra', 'sun', 'vishwadeva', 'victory', 'elephant', 'dharma'],
  },
  {
    id: 'nakshatra-abhijit',
    category: 'nakshatra',
    nakshatraIndex: 28,
    titleHi: '२२. अभिजित् नक्षत्र — २८वाँ मुकुट नक्षत्र, ब्रह्मा व अपराजेय मुहूर्त',
    titleEn: '22. Abhijit Nakshatra — The 28th Intercalary Crown & Supreme Victory',
    subtitleHi: 'भगवान श्रीकृष्ण का प्रिय नक्षत्र, काल के बंधनों से परे और समस्त दोषों का नाशक',
    subtitleEn: 'The auspicious intercalary crown bridging Capricorn, dispelling all doshas at high noon',
    deityHi: 'ब्रह्मा एवं श्री हरि (Brahma & Vishnu)',
    deityEn: 'Lord Brahma & Narayana',
    symbolHi: 'मोरपंख / त्रिभुज / विजय मुकुट (Crown / Peacock Feather)',
    symbolEn: 'Jeweled Crown / Victory Banner',
    rulingPlanetHi: 'सूर्य / गुरु (Sun / Jupiter Spirit)',
    rulingPlanetEn: 'Sun / Jupiter',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'वैदिक ज्योतिष में २७ नक्षत्रों के अतिरिक्त एक अत्यंत गोपनीय और पवित्र २८वाँ नक्षत्र है—‘अभिजित्’। यह मकर राशि में उत्तराषाढ़ा के अंतिम चरण और श्रवण के प्रारंभिक भाग के संगम पर स्थित है। श्रीमद्भगवद्गीता में भगवान श्रीकृष्ण स्वयं कहते हैं: "नक्षत्राणामहं शशी" तथा नक्षत्रों में उन्होंने अभिजित् को अपनी विशेष विभूति माना है।',
      'कथा है कि जब भगवान श्रीराम ने लंका पर आक्रमण और रावण का वध करने का निर्णय लिया, तो उन्होंने ‘अभिजित् मुहूर्त’ का ही वरण किया था। अभिजित् मुहूर्त वह कालखंड है जो दिन के मध्य (दोपहर लगभग ११:४५ से १२:३५) में पड़ता है और समस्त २८ प्रकार के खगोलीय दोषों को तत्काल भस्म कर देता है।',
    ],
    astrologicalMeaningHi:
      'अभिजित् का अर्थ है "सम्पूर्ण और निर्विवाद विजय"। यह कालचक्र के कर्मबंधनों से मुक्त होकर सीधे मोक्ष और ईश्वरीय अनुग्रह से जोड़ता है। जब किसी कार्य हेतु कोई अन्य मुहूर्त उपलब्ध न हो, तब अभिजित् मुहूर्त में कार्य प्रारंभ करना पूर्ण सफलता की गारंटी माना जाता है।',
    astrologicalMeaningEn:
      'The intercalary 28th star located at 6°40′ to 10°53′20″ Capricorn. Revered as Sri Krishna’s crown jewel, its daily midday occurrence (Abhijit Muhurat) dissolves countless planetary flaws and guarantees triumph.',
    practicalWisdomHi:
      'अत्यंत महत्वपूर्ण निर्णय, यात्रा या पूजन के लिए जब कोई तिथि न मिले, तो दोपहर में अभिजित् मुहूर्त का चयन करें। भगवान विष्णु का ध्यान कर कार्य प्रारंभ करें।',
    practicalWisdomEn:
      'Utilize daily Abhijit Muhurat for critical negotiations, surgery, journeys, or spiritual initiations when regular astrological charts seem conflicted.',
    keyMantraHi: 'ॐ अभिजित् नक्षत्रेभ्यो नमः॥ ॐ नमो भगवते वासुदेवाय॥',
    tags: ['abhijit', 'nakshatra', '28th', 'muhurat', 'krishna', 'vishnu', 'brahma', 'victory'],
  },
  {
    id: 'nakshatra-shravana',
    category: 'nakshatra',
    nakshatraIndex: 21,
    titleHi: '२३. श्रवण नक्षत्र — वामन अवतार, तीन पग भूमि व दिव्य श्रुति',
    titleEn: '23. Shravana Nakshatra — Vamana Avatara & The Three Sacred Footsteps',
    subtitleHi: 'भगवान विष्णु का कान, वेद वाणी का श्रवण, विनम्रता और सरस्वती का वास',
    subtitleEn: 'The ear of cosmic listening, King Bali’s surrender, and oral preservation of Vedic wisdom',
    deityHi: 'भगवान विष्णु (गोविंद / वामन)',
    deityEn: 'Lord Vishnu (Preserver of Cosmos)',
    symbolHi: 'कान / तीन पदचिह्न (The Ear / Three Footprints)',
    symbolEn: 'The Ear / Three Footsteps of Vamana',
    rulingPlanetHi: 'चन्द्रमा (Moon)',
    rulingPlanetEn: 'Moon',
    readTimeHi: '४ मिनट पाठ',
    readTimeEn: '4 min read',
    storyHi: [
      'श्रवण का अर्थ है ‘सुनना’। प्राचीन काल में वेदों को लिखकर नहीं, बल्कि गुरुमुख से सुनकर कंठस्थ किया जाता था, इसीलिए वेदों को ‘श्रुति’ कहा गया। श्रवण नक्षत्र का साक्षात् संबंध ज्ञान के संरक्षण और एकाग्र श्रवण से है।',
      'श्रवण का दूसरा प्रतीक तीन पदचिह्न हैं—जो भगवान विष्णु के ‘वामन अवतार’ की कथा का स्मरण कराते हैं। जब दानवीर राजा बलि का अहंकार बढ़ा, तब वामन रूप में भगवान ने तीन पग भूमि माँगी। पहले पग में पृथ्वी, दूसरे पग में आकाश नाप लिया। जब तीसरे पग के लिए कोई स्थान न बचा, तो राजा बलि ने नतमस्तक होकर अपना मस्तक प्रस्तुत कर दिया। भगवान ने बलि के अहंकार को मिटाकर उसे पाताल का अमर राज्य प्रदान किया।',
    ],
    astrologicalMeaningHi:
      'मकर राशि के १०°००′ से २३°२०′ तक चन्द्रमा द्वारा शासित श्रवण नक्षत्र ज्ञान-पिपासा, ध्यान, विनम्रता और लोक-कल्याण का प्रतीक है। इसका गुप्त संदेश है: "जो मौन होकर ध्यानपूर्वक सुनता है, वही जगत का गुरु बनता है"।',
    astrologicalMeaningEn:
      'Spanning 10°00′ to 23°20′ Capricorn under the Moon and Lord Vishnu. It embodies sacred auditory perception (Shruti), humility that bows before truth, and the scholarly preservation of timeless lore.',
    practicalWisdomHi:
      'बोलने से पूर्व ध्यानपूर्वक सुनने का अभ्यास करें। अहंकार से मुक्त होकर अपने गुरु और संतों की वाणी का श्रवण करें।',
    practicalWisdomEn:
      'Cultivate deep listening over reactive speech; study sacred scriptures orally and remain teachable throughout life.',
    keyMantraHi: 'ॐ विष्णवे नमः॥ ॐ श्रं श्रवणनक्षत्राय नमः॥',
    tags: ['shravana', 'nakshatra', 'moon', 'vishnu', 'vamana', 'ear', 'listening', 'shruti'],
  },
  {
    id: 'nakshatra-dhanishta',
    category: 'nakshatra',
    nakshatraIndex: 22,
    titleHi: '२४. धनिष्ठा नक्षत्र — अष्ट वसु, शिव का डमरू व ब्रह्मांडीय लय',
    titleEn: '24. Dhanishta Nakshatra — The 8 Vasus & Shiva’s Cosmic Damaru',
    subtitleHi: 'तत्वों के अधिष्ठाता आठ वसु, बांसुरी की तान, अपार धन और समय का ताल',
    subtitleEn: 'The elemental wealth of the Eight Vasus, rhythm of creation, and boundless prosperity',
    deityHi: 'अष्ट वसु (जल, अग्नि, वायु, पृथ्वी, आकाश, सूर्य, चन्द्र, ध्रुव)',
    deityEn: 'Ashta Vasus (Eight Elemental Deities of Abundance)',
    symbolHi: 'डमरू / बाँसुरी / मृदंग (Damaru / Flute / Drum)',
    symbolEn: 'Shiva’s Damaru Drum / Musical Flute',
    rulingPlanetHi: 'मंगल (Mars)',
    rulingPlanetEn: 'Mars',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'धनिष्ठा का अर्थ है ‘परम धनी’ अथवा ‘सर्वाधिक वैभवशाली’। इसके देवता ‘अष्ट वसु’ हैं—जो प्रकृति के आठ मूल तत्वों (पृथ्वी, जल, अग्नि, वायु, आकाश, सूर्य, चन्द्र और नक्षत्र) के नियंत्रक हैं।',
      'महाभारत के महानायक भीष्म पितामह का जन्म धनिष्ठा नक्षत्र में हुआ था। वे स्वयं द्यौ नामक वसु के अवतार थे। इसका प्रतीक भगवान शिव का ‘डमरू’ अथवा श्रीकृष्ण की ‘बाँसुरी’ है। जब शिव का डमरू बजता है, तो ब्रह्मांड में लय और समय की गति (नाद ब्रह्म) का सृजन होता है।',
    ],
    astrologicalMeaningHi:
      'मकर २३°२०′ से कुम्भ ६°४०′ तक मंगल द्वारा शासित धनिष्ठा नक्षत्र संगीत, नृत्य, प्रबंधन और अकूत भौतिक व आध्यात्मिक संपदा का कारक है। इसका रहस्य है: "संसार की लय के साथ एकाकार होना"। धनिष्ठा जातक कुशल प्रशासक और संगीत प्रेमी होते हैं।',
    astrologicalMeaningEn:
      'Bridging Capricorn and Aquarius under Mars and the Ashta Vasus. It rules music, cosmic rhythm, resource orchestration, and immense material and spiritual abundance, exemplified by Bhishma Pitamaha.',
    practicalWisdomHi:
      'अपने जीवन में नियम और समय की लय बनाए रखें। धन का उपयोग केवल व्यक्तिगत भोग में नहीं, बल्कि कला और समाज निर्माण में करें।',
    practicalWisdomEn:
      'Harmonize daily habits into rhythmic discipline; balance material wealth creation with musical elevation and selfless loyalty.',
    keyMantraHi: 'ॐ वसुभ्यो नमः॥ ॐ धं धनिष्ठानक्षत्राय नमः॥',
    tags: ['dhanishta', 'nakshatra', 'mars', 'vasus', 'damaru', 'flute', 'wealth', 'rhythm'],
  },
  {
    id: 'nakshatra-shatabhisha',
    category: 'nakshatra',
    nakshatraIndex: 23,
    titleHi: '२५. शतभिषा नक्षत्र — वरुण देव, सौ वैद्यों का रहस्य व शून्य चक्र',
    titleEn: '25. Shatabhisha Nakshatra — Lord Varuna & The Hundred Healers',
    subtitleHi: 'रहस्यमयी अंतरिक्ष, सौ औषधियाँ, गुप्त साधना और काल का घेरा',
    subtitleEn: 'The veiled healer of hundred physicians, cosmic ocean, and protective mystic circle',
    deityHi: 'वरुण देव (अंतरिक्ष व ब्रह्मांडीय व्यवस्था के अधिपति)',
    deityEn: 'Varuna (Lord of Cosmic Waters & Moral Order)',
    symbolHi: 'खाली गोल चक्र / सौ तारे (Empty Circle / 100 Stars)',
    symbolEn: 'Empty Circle / Hundred Physicians',
    rulingPlanetHi: 'राहु (Rahu)',
    rulingPlanetEn: 'Rahu',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'शतभिषा का अर्थ है ‘सौ वैद्य’ अथवा ‘सौ प्रकार की दिव्य औषधियाँ’। इसके अधिष्ठाता वरुण देव हैं, जो ब्रह्मांड के नैतिक नियमों (ऋत) और अदृश्य अंतरिक्ष के स्वामी हैं। वरुण देव के पास प्रत्येक उस रोग की औषधि है जिसे सामान्य चिकित्सा असाध्य मान लेती है।',
      'शतभिषा का प्रतीक एक खाली वृत्त (शून्य चक्र) है। यह वृत्त माया का सुरक्षा घेरा भी है और उस ब्रह्मांडीय शून्य (शून्यता) का प्रतीक भी, जहाँ जाकर समस्त रोग, कष्ट और भ्रम शांत हो जाते हैं।',
    ],
    astrologicalMeaningHi:
      'कुम्भ राशि के ६°४०′ से २०°००′ तक राहु द्वारा शासित शतभिषा नक्षत्र गूढ़ विज्ञान, शोध, ज्योतिष, वायुयान और रहस्यमयी हीलिंग का केंद्र है। इसका रहस्य है: "एकांत में ही सर्वोच्च सत्य प्रकट होता है"। शतभिषा जातक एकांतप्रिय, गहरे दार्शनिक और असाधारण अन्वेषक होते हैं।',
    astrologicalMeaningEn:
      'Spanning 6°40′ to 20°00′ Aquarius ruled by Rahu and Varuna. It represents esoteric healing, diagnostic breakthrough where conventional medicine fails, cosmic solitude, and protective boundaries.',
    practicalWisdomHi:
      'एकांत से डरें नहीं; ध्यान और स्वाध्याय द्वारा अपने अंतराकाश में उतरें। जब कोई शारीरिक या मानसिक पीड़ा हो, तो प्राकृतिक जल और मंत्र-चिकित्सा का आश्रय लें।',
    practicalWisdomEn:
      'Embrace restorative solitude; study holistic natural therapies and align with universal moral order.',
    keyMantraHi: 'ॐ वरुणाय नमः॥ ॐ शं शतभिषानक्षत्राय नमः॥',
    tags: ['shatabhisha', 'nakshatra', 'rahu', 'varuna', 'healer', 'circle', 'mystic', 'aquarius'],
  },
  {
    id: 'nakshatra-purva-bhadrapada',
    category: 'nakshatra',
    nakshatraIndex: 24,
    titleHi: '२६. पूर्वाभाद्रपदा नक्षत्र — अज एकपाद, प्रलय की अग्नि व उग्र तपस्या',
    titleEn: '26. Purva Bhadrapada Nakshatra — Aja Ekapada & The Fire Serpent',
    subtitleHi: 'एक पैर पर खड़े रुद्र, असीम आत्म-बलिदान और संसार से वैराग्य',
    subtitleEn: 'The cosmic one-footed dragon of transcendent tapasya, facing shadow, and spiritual trial',
    deityHi: 'अज एकपाद (एक पैर वाले रुद्र / Cosmic Fire)',
    deityEn: 'Aja Ekapada (One-Footed Unborn Serpent of Fire)',
    symbolHi: 'दो मुखी मनुष्य / श्मशान की शय्या (Two-Faced Man / Funeral Cot)',
    symbolEn: 'Two-Faced Man / Front Legs of Funeral Cot',
    rulingPlanetHi: 'बृहस्पति (Jupiter)',
    rulingPlanetEn: 'Jupiter',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'पूर्वाभाद्रपदा के देवता ‘अज एकपाद’ हैं—अर्थात वह अजन्मा परमात्मा जो एक पैर पर खड़ा होकर ब्रह्मांड के संतुलन हेतु घोर तपस्या कर रहा है। यह रुद्र का वह उग्र स्वरूप है जो प्रलय के समय संसार के समस्त भ्रमों को अपनी क्रोधाग्नि में भस्म कर देता है।',
      'इसका प्रतीक दो चेहरों वाला मनुष्य अथवा श्मशान की शय्या है। यह जीवन के दो पक्षों—सांसारिक मोह और वैराग्य—का प्रत्यक्ष दर्शन कराता है। यह नक्षत्र जीवात्मा को चेताता है कि यह संसार क्षणभंगुर है और केवल तपस्या ही शाश्वत है।',
    ],
    astrologicalMeaningHi:
      'कुम्भ २०°००′ से मीन ३°२०′ तक बृहस्पति द्वारा शासित यह नक्षत्र उग्र तप, गूढ़ तंत्र, आत्म-बलिदान और क्रांति का द्योतक है। इसका रहस्य है: "स्वयं को तपाकर सोने की भाँति शुद्ध करना"। पूर्वाभाद्रपदा जातक सामान्य सांसारिक सुखों से कभी संतुष्ट नहीं होते; वे परम सत्य के आकांक्षी होते हैं।',
    astrologicalMeaningEn:
      'Bridging Aquarius and Pisces under Jupiter and Aja Ekapada. Marked by the front of the funeral cot, it represents radical purification, burning of illusions, intense tapas, and mystical asceticism.',
    practicalWisdomHi:
      'द्वैत भाव और अतिवादी सोच से बचें। अपनी उग्र ऊर्जा को क्रोध में नष्ट न कर समाज सुधार और गहन साधना में लगाएँ।',
    practicalWisdomEn:
      'Channel intense existential discontent into profound meditation, charity, and ethical transformation.',
    keyMantraHi: 'ॐ अजैकपदे नमः॥ ॐ बृं बृहस्पतये नमः॥ ॐ पूं पूर्वाभाद्रपदानक्षत्राय नमः॥',
    tags: ['purva-bhadrapada', 'nakshatra', 'jupiter', 'aja-ekapada', 'rudra', 'tapas', 'fire'],
  },
  {
    id: 'nakshatra-uttara-bhadrapada',
    category: 'nakshatra',
    nakshatraIndex: 25,
    titleHi: '२७. उत्तराभाद्रपदा नक्षत्र — अहिर्बुध्न्य, सागर की गहराइयाँ व गहन समाधि',
    titleEn: '27. Uttara Bhadrapada Nakshatra — Ahirbudhnya & The Deep Ocean of Wisdom',
    subtitleHi: 'अथाह जल के नीचे स्थित शेषनाग, शांत आत्म-संयम और मोक्ष की पूर्वपीठिका',
    subtitleEn: 'The serpent of the celestial abyssal deeps, unshakeable tranquility, and yogic samadhi',
    deityHi: 'अहिर्बुध्न्य (समुद्र की गहराई के नागराज)',
    deityEn: 'Ahirbudhnya (The Serpent of the Deep Ocean of Space)',
    symbolHi: 'शय्या के पिछले पाए / जल में तैरता सर्प (Back Legs of Funeral Cot / Snake)',
    symbolEn: 'Back Legs of Funeral Cot / Deep Coiled Serpent',
    rulingPlanetHi: 'शनि (Saturn)',
    rulingPlanetEn: 'Saturn',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'उत्तराभाद्रपदा के अधिष्ठाता ‘अहिर्बुध्न्य’ हैं—जो उस परम शांत नाग के प्रतीक हैं जो क्षीरसागर के अतल तल में स्थित रहकर संपूर्ण सृष्टि के भार को शांतिपूर्वक धारण किए हुए हैं।',
      'यदि पूर्वाभाद्रपदा तप्त अग्नि और तूफ़ान है, तो उत्तराभाद्रपदा उस अग्नि के शांत होने के बाद प्राप्त होने वाली अगाध शांति और समाधि है। इसका प्रतीक शय्या के पिछले पाए हैं, जो स्थिर निद्रा, समाधि और शांतिपूर्ण विश्राम का द्योतक है।',
    ],
    astrologicalMeaningHi:
      'मीन राशि के ३°२०′ से १६°४०′ तक शनि द्वारा शासित उत्तराभाद्रपदा नक्षत्र परम ज्ञान, सहनशीलता, करुणा और मोक्ष का द्वार है। इसका रहस्य है: "अथाह गहराई जहाँ कोई विक्षेप नहीं पहुँच सकता"। उत्तराभाद्रपदा जातक दयालु, गंभीर, परोपकारी और आत्मज्ञानी होते हैं।',
    astrologicalMeaningEn:
      'From 3°20′ to 16°40′ Pisces ruled by Saturn and serpent Ahirbudhnya. It represents peaceful containment, oceanic wisdom, emotional stability, and the serene foundation supporting enlightened consciousness.',
    practicalWisdomHi:
      'जीवन की आपाधापी में भी अपने भीतर एक शांत कोना सुरक्षित रखें। नित्य ध्यान करें और जीवों के प्रति असीम दया का भाव रखें।',
    practicalWisdomEn:
      'Rest in the calm center of your soul amidst outer storms; practice patient equanimity and unconditional kindness.',
    keyMantraHi: 'ॐ अहिर्बुध्न्याय नमः॥ ॐ शं शनैश्चराय नमः॥ ॐ उं उत्तराभाद्रपदानक्षत्राय नमः॥',
    tags: ['uttara-bhadrapada', 'nakshatra', 'saturn', 'ahirbudhnya', 'samadhi', 'ocean', 'wisdom'],
  },
  {
    id: 'nakshatra-revati',
    category: 'nakshatra',
    nakshatraIndex: 26,
    titleHi: '२८. रेवती नक्षत्र — पूषा देवता, सुरक्षित यात्रा व परम मोक्ष का संगम',
    titleEn: '28. Revati Nakshatra — Pushan & The Safe Journey into Supreme Liberation',
    subtitleHi: 'भटके हुए जीवों के मार्गदर्शक, अंतिम भचक्र बिंदु और परमानंद',
    subtitleEn: 'The celestial shepherd deity guiding departed and wandering souls to safe harbor and Moksha',
    deityHi: 'पूषा (पोषक व पथ-प्रदर्शक देव)',
    deityEn: 'Pushan (The Divine Shepherd & Protector of Travelers)',
    symbolHi: 'मछली का जोड़ा / ढोल (Pair of Fishes Swimming / Drum)',
    symbolEn: 'Two Swimming Fishes / Drum',
    rulingPlanetHi: 'बुध (Mercury)',
    rulingPlanetEn: 'Mercury',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'रेवती भचक्र का अंतिम (२७वाँ नियमित) नक्षत्र है। इसके देवता ‘पूषा’ हैं—जिन्हें वेदों में चरवाहों, यात्रियों और भटके हुए जीवों का परम रक्षक कहा गया है। पूषा के पास कोई दाँत नहीं होते; वे सुपाच्य और कोमल अन्न ग्रहण करते हैं, जो उनके सौम्य और निर्दोष स्वभाव का प्रतीक है।',
      'रेवती का प्रतीक दो मछलियाँ हैं जो एक-दूसरे के विपरीत दिशा में तैर रही हैं—जो संसार की यात्रा के समाप्त होने और जीवात्मा के परमात्मा में विलीन होने (मोक्ष) का दृश्य प्रस्तुत करती हैं। यह नक्षत्र आत्मा को भवसागर पार कराता है।',
    ],
    astrologicalMeaningHi:
      'मीन राशि के १६°४०′ से ३०°००′ तक बुध द्वारा शासित रेवती राशिचक्र का अंतिम नक्षत्र है। इसका गूढ़ संदेश है: "सुरक्षित आश्रय और परम मुक्ति"। रेवती जातक अत्यंत दयालु, पशु-पक्षियों के रक्षक, कलाप्रेमी और आध्यात्मिक पथप्रदर्शक होते हैं।',
    astrologicalMeaningEn:
      'Concluding the zodiac in Pisces (16°40′ to 30°00′) under Mercury and Pushan. Represented by two swimming fish, it stands for spiritual completion, animal protection, and safe transit across the ocean of worldly existence.',
    practicalWisdomHi:
      'पशु-पक्षियों की सेवा करें; गायों को हरा चारा और पक्षियों को दाना-पानी दें। अपने जीवन के अंत को भय नहीं, बल्कि परमात्मा के घर लौटने का उत्सव समझें।',
    practicalWisdomEn:
      'Nourish stray animals and defenseless beings; approach life transitions with tranquil faith in divine guardianship.',
    keyMantraHi: 'ॐ पूष्णे नमः॥ ॐ बुं बुधाय नमः॥ ॐ रें रेवतीनक्षत्राय नमः॥',
    tags: ['revati', 'nakshatra', 'mercury', 'pushan', 'fishes', 'moksha', 'liberation', 'pisces'],
  },

  // =========================================================================
  // 2. COSMIC & PAURANIK HINDU MYTHOLOGICAL STORIES
  // =========================================================================
  {
    id: 'katha-samudra-manthan',
    category: 'cosmic',
    titleHi: 'समुद्र मंथन — हलाहल से अमृत, लक्ष्मी प्राकट्य व राहु-केतु का रहस्य',
    titleEn: 'Samudra Manthan — The Churning of the Ocean & Origin of Rahu-Ketu',
    subtitleHi: 'देव-दानव मंथन, शिव का नीलकंठ रूप और ज्योतिषीय नवग्रहों का उद्भव',
    subtitleEn: 'Cosmic churning for immortality, Lord Shiva drinking Halahala, and the emergence of the lunar nodes',
    deityHi: 'भगवान शिव व श्री हरि विष्णु (मोहिनी अवतार)',
    deityEn: 'Lord Shiva & Mohini Avatara',
    symbolHi: 'मंदराचल पर्वत, वासुकि नाग व अमृत कलश',
    symbolEn: 'Mount Mandara, Serpent Vasuki & Amrita Pot',
    readTimeHi: '५ मिनट पाठ',
    readTimeEn: '5 min read',
    storyHi: [
      'दुर्वासा ऋषि के शाप से जब देवराज इंद्र और देवलोक श्रीहीन हो गए, तब दैत्यराज बलि के नेतृत्व में असुरों ने स्वर्ग पर अधिकार कर लिया। हताश देवता जब भगवान नारायण की शरण में गए, तब श्री हरि ने उन्हें क्षीरसागर का मंथन कर अमृत प्राप्त करने की युक्ति बताई।',
      'मंदराचल पर्वत को मथानी और नागराज वासुकि को नेती बनाया गया। स्वयं भगवान विष्णु ने विशाल कच्छप (कूर्म अवतार) बनकर पर्वत को डूबने से बचाया। जब मंथन प्रारंभ हुआ, तो सबसे पहले कालकूट (हलाहल) नामक अति भयंकर विष निकला, जिसकी ज्वाला से तीनों लोक जलने लगे। समस्त देवी-देवताओं की प्रार्थना पर करुणासागर भगवान शिव ने उस विष को हथेली पर रखकर पी लिया और अपने कंठ में ही रोक लिया, जिससे उनका कंठ नीला पड़ गया और वे ‘नीलकंठ’ कहलाए।',
      'इसके उपरांत कामधेनु गाय, उच्चैःश्रवा घोड़ा, ऐरावत हाथी, कौस्तुभ मणि, पारिजात वृक्ष और साक्षात् भगवती महालक्ष्मी का प्राकट्य हुआ, जिनका वरण भगवान नारायण ने किया। अंत में भगवान धन्वंतरि अमृत कलश लेकर प्रकट हुए।',
      'अमृत बँटवारे के समय स्वरभानु नामक दैत्य छल से देवताओं की पंक्ति में बैठकर अमृत पीने लगा। सूर्य और चन्द्रमा ने उसे पहचानकर तुरंत संकेत किया। भगवान विष्णु ने सुदर्शन चक्र से उसका सिर काट दिया। किंतु अमृत कंठ तक पहुँच चुका था; अतः उसका सिर ‘राहु’ और धड़ ‘केतु’ के रूप में अमर हो गया। इसी कारण राहु-केतु सदैव सूर्य और चन्द्रमा को ग्रसने का प्रयास करते हैं, जिसे हम ग्रहण कहते हैं।',
    ],
    astrologicalMeaningHi:
      'समुद्र मंथन केवल बाह्य कथा नहीं, बल्कि मानव मन का गूढ़ ज्योतिषीय रूपक है। क्षीरसागर हमारा अंतर्मन है, मंदराचल हमारी एकाग्रता है, और वासुकि श्वास-प्रश्वास है। जीवन में जब साधना का मंथन होता है, तो पहले नकारात्मक विकार (हलाहल) निकलते हैं, जिन्हें शिव-भाव (वैराग्य) से पचाना पड़ता है। इसके बाद ही लक्ष्मी (समृद्धि) और अमृत (आत्म-ज्ञान) की प्राप्ति होती है। राहु-केतु हमारे भीतर के असंतुष्ट अहंकार और वैराग्य के दो ध्रुव हैं।',
    astrologicalMeaningEn:
      'The cosmic ocean is our subconscious mind, churned between higher aspirations (devas) and primal desires (asuras). Shiva swallowing poison demonstrates that spiritual awakening requires absorbing life’s bitterness without projecting it onto others. Rahu and Ketu represent the head of worldly hunger and the headless tail of spiritual liberation.',
    practicalWisdomHi:
      'जब जीवन में संकट या अपमान का विष आए, तो उसे दूसरों पर उगलने के बजाय शिव की भाँति विवेक के कंठ में धारण करें। मंथन के अंत में अमृत अवश्य मिलता है।',
    practicalWisdomEn:
      'Endure the bitter trials of spiritual discipline with Shiva-like dignity; true abundance (Lakshmi) and immortal peace (Amrita) follow patient perseverance.',
    keyMantraHi: 'ॐ नमः शिवाय॥ ॐ नमो भगवते वासुदेवाय॥',
    tags: ['samudra-manthan', 'shiva', 'vishnu', 'rahu', 'ketu', 'amrita', 'halahala', 'lakshmi'],
  },
  {
    id: 'katha-nataraja-tandava',
    category: 'cosmic',
    titleHi: 'नटराज आनंद तांडव — सृष्टि के पाँच कृत्यों का लौकिक नृत्य',
    titleEn: 'Nataraja Ananda Tandava — The Cosmic Dance of Five Divine Acts',
    subtitleHi: 'डमरू से सृष्टि, अभय से स्थिति, अग्नि से संहार और अपस्मार पर विजय',
    subtitleEn: 'Lord Shiva’s ecstatic cosmic dance manifesting, sustaining, dissolving, veiling, and liberating the universe',
    deityHi: 'भगवान नटराज (शिव)',
    deityEn: 'Lord Nataraja (Cosmic Dancer)',
    symbolHi: 'डमरू, अग्नि की ज्वाला, अपस्मार पुरुष व उठाया हुआ चरण',
    symbolEn: 'Damaru Drum, Fire Ring, Apasmara Dwarf & Uplifted Foot',
    readTimeHi: '४ मिनट पाठ',
    readTimeEn: '4 min read',
    storyHi: [
      'चिदंबरम के कनक सभा में भगवान शिव का दिव्य ‘आनंद तांडव’ निरंतर प्रवाहित हो रहा है। ऋषि-मुनियों के अहंकार को भस्म करने हेतु जब अज्ञानी तांत्रिकों ने एक भयंकर बौना असुर ‘अपस्मार’ (जो विस्मृति, आलस्य और अज्ञान का प्रतीक था) प्रकट किया, तब भगवान शिव ने अपनी अनामिका अंगुली से उसे दबाया और उसकी पीठ पर खड़े होकर दिव्य नृत्य प्रारंभ किया।',
      'नटराज के चार हाथ सृष्टि के शाश्वत नियमों को दर्शाते हैं: ऊपरी दाएँ हाथ में डमरू है (सृष्टि का नाद); ऊपरी बाएँ हाथ में अग्नि की लौ है (रूपांतरण और संहार); निचला दायाँ हाथ अभय मुद्रा में है (संरक्षण और स्थिति); और निचला बायाँ हाथ ऊपर उठे हुए चरण की ओर संकेत करता है (अहंकार से मुक्ति और अनुग्रह)।',
    ],
    astrologicalMeaningHi:
      'ज्योतिष में नटराज का नृत्य कालचक्र (Zodiac Wheel) और नवग्रहों की परिक्रमा का साक्षात् प्रतीक है। भगवान शिव के पाँच कृत्य—सृष्टि, स्थिति, संहार, तिरोभाव (माया का परदा) और अनुग्रह (मोक्ष)—प्रत्येक जीवात्मा की जन्मकुंडली में घटित होते हैं। अपस्मार पर चरण रखना यह सिखाता है कि जब तक व्यक्ति अपने अज्ञान और जड़ता को नहीं कुचलता, तब तक वह परमानंद की अनुभूति नहीं कर सकता।',
    astrologicalMeaningEn:
      'Nataraja’s five cosmic acts—Srishti (creation), Sthiti (preservation), Samhara (dissolution), Tirobhava (veiling illusion), and Anugraha (liberating grace)—mirror the continuous planetary cycles of our charts. Crushing the dwarf Apasmara symbolizes mastering intellectual arrogance and inertia.',
    practicalWisdomHi:
      'जीवन के उतार-चढ़ाव में भयभीत न हों। परिवर्तन को विनाश नहीं, बल्कि परमात्मा के नृत्य का एक अनिवार्य चरण समझें।',
    practicalWisdomEn:
      'Embrace life as dynamic cosmic choreography; celebrate beginnings, respect completions, and take refuge under the uplifted foot of divine grace.',
    keyMantraHi: 'ॐ नटराजाय नमः॥ ॐ नमः शिवाय॥',
    tags: ['nataraja', 'shiva', 'dance', 'tandava', 'cosmic', 'apasmara', 'damaru'],
  },
  {
    id: 'katha-ganga-avayaran',
    category: 'cosmic',
    titleHi: 'गंगावतरण — भगीरथ की घोर तपस्या व शिव की जटाओं का रहस्य',
    titleEn: 'Ganga Avataran — Bhagiratha’s Tapasya & The Descent of the Holy River',
    subtitleHi: '६०,००० सगर पुत्रों का उद्धार, गंगा का वेग और शिव द्वारा अहंकार का शमन',
    subtitleEn: 'The descent of celestial Ganga, Bhagiratha’s unwavering dedication, and Shiva’s sheltering locks',
    deityHi: 'माँ गंगा व भगवान शिव',
    deityEn: 'Mother Ganga & Lord Shiva (Gangadhara)',
    symbolHi: 'शिव की जटाएं, कलश व भागीरथी धारा',
    symbolEn: 'Matted Hair of Shiva & Sacred Flow',
    readTimeHi: '४ मिनट पाठ',
    readTimeEn: '4 min read',
    storyHi: [
      'इक्ष्वाकु वंश के राजा सगर के ६०,००० पुत्र कपिल मुनि के कोप से भस्म हो गए थे। उनकी मुक्ति केवल तभी संभव थी जब स्वर्ग की पावन नदी गंगा पृथ्वी पर आकर उनकी भस्म का स्पर्श करे। सगर, अंशुमान और दिलीप की कई पीढ़ियों के पश्चात महाराज भगीरथ ने राज्य त्यागकर हिमालय में घोर तपस्या प्रारंभ की।',
      'भगीरथ की तपस्या से प्रसन्न होकर ब्रह्मा जी ने गंगा को पृथ्वी पर भेजने की स्वीकृति दी, किंतु चेतावनी दी कि गंगा के प्रचंड वेग को पृथ्वी सहन नहीं कर सकेगी और वह रसातल में चली जाएगी। तब भगीरथ ने भगवान आशुतोष शिव की आराधना की। जब गंगा अपने वेग के अहंकार में स्वर्ग से उतरीं, तो भगवान शिव ने अपनी जटाओं का जाल फैलाकर उन्हें बाँध लिया। गंगा कई वर्षों तक शिव की जटाओं में भटकती रहीं। अंततः भगीरथ की प्रार्थना पर शिव ने एक लट खोली, जिससे गंगा शांत होकर सात धाराओं में बहीं और सगर पुत्रों को मुक्ति प्रदान की।',
    ],
    astrologicalMeaningHi:
      'ज्योतिषीय दृष्टिकोण से गंगा दिव्य ज्ञान और कुण्डलिनी चेतना की धारा है। जब उच्च आध्यात्मिक ऊर्जा सीधे मस्तिष्क पर गिरती है, तो अहंकार उसे झेल नहीं सकता। भगवान शिव उस गुरु-तत्व के प्रतीक हैं जो शिष्य के भीतर ज्ञान के प्रचंड वेग को अपनी शांत चेतना में समेटकर सुपाच्य और अमृतमय बना देते हैं। भगीरथ प्रयास हमें सिखाता है कि दृढ़ संकल्प के सामने विधाता भी नतमस्तक हो जाते हैं।',
    astrologicalMeaningEn:
      'Bhagiratha’s tapasya represents the sheer power of human perseverance (Bhagiratha Prayatna). Ganga descending through Shiva’s locks symbolizes how cosmic spiritual force must be mediated through mature, disciplined surrender to prevent destructive overflow.',
    practicalWisdomHi:
      'यदि आपका संकल्प नेक है, तो मार्ग में आने वाली पीढ़ियों की बाधाओं से भी विचलित न हों। ज्ञान प्राप्त होने पर गंगा की भाँति अहंकारी न बनें, बल्कि शिव की भाँति नम्र होकर जगत का उद्धार करें।',
    practicalWisdomEn:
      'Anchor immense ambition into humble service; recognize that high spiritual energy requires grounding discipline before it can benefit the world.',
    keyMantraHi: 'ॐ नमो गंगायै विश्वरूपिण्यै नारायtransportण्यै नमः॥ ॐ नमः शिवाय॥',
    tags: ['ganga', 'bhagirath', 'shiva', 'gangadhar', 'himalaya', 'tapasya', 'perseverance'],
  },
  {
    id: 'katha-markandeya-mrutunjaya',
    category: 'cosmic',
    titleHi: 'मार्कण्डेय ऋषि व महामृत्युंजय — काल पर विजय और अमरता की प्राप्ति',
    titleEn: 'Rishi Markandeya & Maha Mrityunjaya — Conquering Death through Devotion',
    subtitleHi: '१६ वर्ष की अल्पायु, शिवलिंग से लिपट जाना और यमराज का नतमस्तक होना',
    subtitleEn: 'The sixteen-year-old sage who embraced the Shiva Lingam and dissolved the fear of time',
    deityHi: 'भगवान महामृत्युंजय (शिव)',
    deityEn: 'Lord Maha Mrityunjaya (Conqueror of Death)',
    symbolHi: 'महामृत्युंजय शिवलिंग व अमरता का कमल',
    symbolEn: 'Shiva Lingam & Lotus of Immortality',
    readTimeHi: '४ मिनट पाठ',
    readTimeEn: '4 min read',
    storyHi: [
      'महर्षि मृकंडु और उनकी पत्नी मरुद्मती के कोई संतान नहीं थी। कठोर तपस्या के उपरांत भगवान शिव ने उन्हें विकल्प दिया: "या तो १०० वर्ष जीने वाला मूर्ख पुत्र ले लो, या केवल १६ वर्ष जीने वाला सर्वज्ञानी, धर्मात्मा पुत्र!" माता-पिता ने अल्पायु ज्ञानी पुत्र का चयन किया, जिनका नाम मार्कण्डेय रखा गया।',
      'जब मार्कण्डेय १६वें वर्ष में पहुँचे, तो उनके अंतिम दिन यमराज स्वयं अपने दूतों को हटाकर भैंसे पर सवार होकर प्राण हरने आए। बालक मार्कण्डेय ने भयभीत होने के स्थान पर दोनों भुजाओं से शिवलिंग को कसकर आलिंगनबद्ध कर लिया और महामृत्युंजय मंत्र का उच्चारण करने लगे: "त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्। उर्वारुकमिव बन्धनान्मृत्य pushyेय मामृतात्॥"',
      'जब यमराज ने शिवलिंग सहित मार्कण्डेय पर अपना पाश फेंका, तो साक्षात् महाकाल शिवलिंग से त्रिशूलधारी रूप में प्रकट हो गए। शिव ने काल का संहार कर यमराज को चेतावनी दी। शिव ने मार्कण्डेय को वरदान दिया: "तुम चिरंजीवी रहोगे और तुम्हारी आयु सदैव १६ वर्ष की ही रहेगी!"',
    ],
    astrologicalMeaningHi:
      'ज्योतिष में अष्टम भाव (मृत्यु और संकट) और शनि-राहु के मारक दशाओं में ‘महामृत्युंजय मंत्र’ का अनुष्ठान अचूक कवच माना जाता है। इस कथा का गूढ़ रहस्य यह है कि जो व्यक्ति परमात्मा के चरणों को कसकर पकड़ लेता है, काल भी उसका कुछ नहीं बिगाड़ सकता। "उर्वारुकमिव" का अर्थ है जैसे पका हुआ खरबूजा बेल से अनायास अलग हो जाता है, वैसे ही आत्मा बिना कष्ट के संसार के बंधनों से मुक्त हो जाती है।',
    astrologicalMeaningEn:
      'Markandeya clutching the Shiva Lingam demonstrates that total surrender to the Eternal destroys the terror of temporal death. In astrology, the Maha Mrityunjaya mantra is the premier remedy for maraka periods, critical illness, and psychological dread.',
    practicalWisdomHi:
      'संकट, बीमारी या भय के समय घबराने के बजाय भगवान शिव का आश्रय लें। नियमित महामृत्युंजय जप अकाल मृत्यु और अवसाद से मुक्ति दिलाता है।',
    practicalWisdomEn:
      'When confronted by severe health crises or existential dread, release anxiety and hold fast to the divine; meditate on the unbroken sixteen-year-old purity of Markandeya.',
    keyMantraHi: 'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्। उर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय मामृतात्॥',
    tags: ['markandeya', 'mrityunjaya', 'shiva', 'yama', 'immortality', 'astrology-remedy'],
  },
  {
    id: 'katha-daksha-yajna',
    category: 'cosmic',
    titleHi: 'दक्ष यज्ञ विध्वंस व शक्तिपीठ प्राकट्य — सती का सतीत्व व शिव का वैराग्य',
    titleEn: 'Daksha Yajna & The Shakti Peethas — Sati’s Supreme Love & Shiva’s Vow',
    subtitleHi: 'अहंकारी राजा दक्ष का अपमान, सती की योगाग्नि और ५१ शक्तिपीठों का जन्म',
    subtitleEn: 'The destruction of prideful ritualism, Sati’s yogic fire, and the sacred geography of 51 Shakti Peethas',
    deityHi: 'माँ सती (आदिशक्ति) व वीरभद्र-शिव',
    deityEn: 'Goddess Sati & Lord Veerabhadra-Shiva',
    symbolHi: 'यज्ञ कुंड, त्रिशूल व ५१ शक्तिपीठ चक्र',
    symbolEn: 'Sacred Fire Altar & 51 Shakti Peethas',
    readTimeHi: '५ मिनट पाठ',
    readTimeEn: '5 min read',
    storyHi: [
      'प्रजापति दक्ष ने कनखल (हरिद्वार) में एक विशाल महायज्ञ का आयोजन किया, जिसमें समस्त देवताओं, गंधर्वों और ऋषियों को आमंत्रित किया गया, किंतु अहंकारवश अपनी ही पुत्री सती और दामाद भगवान शिव को निमंत्रण नहीं भेजा। सती बिना निमंत्रण के ही पिता के यज्ञ में पहुँचीं, जहाँ दक्ष ने शिव का घोर अपमान किया।',
      'अपने पति के अपमान को सहन न कर पाने के कारण सती ने यज्ञ कुंड के समीप बैठकर अपनी योगाग्नि जाग्रत की और उसी क्षण अपने प्राणों का विसर्जन कर दिया। जब यह समाचार कैलाश पहुँचा, तो भगवान शिव ने अपनी एक जटा उखाड़कर पर्वत पर पटकी, जिससे प्रचंड वीरभद्र और महाकाली का प्राकट्य हुआ। वीरभद्र ने दक्ष के यज्ञ को नष्ट कर दिया और दक्ष का मस्तक काट डाला (बाद में शिव ने करुणावश दक्ष को बकरे का सिर लगाकर जीवनदान दिया)।',
      'सती के पार्थिव शरीर को कंधे पर उठाकर शिव शोकमग्न होकर तीनों लोकों में विचरण करने लगे। सृष्टि को प्रलय से बचाने हेतु भगवान विष्णु ने अपने सुदर्शन चक्र से सती के शरीर के ५१ अंग-प्रत्यंग काट दिए। जहाँ-जहाँ सती के अंग गिरे, वे स्थान पृथ्वी पर ‘५१ शक्तिपीठ’ के रूप में अमर हो गए।',
    ],
    astrologicalMeaningHi:
      'ज्योतिष में यह कथा शक्ति और शिव (प्रकृति और पुरुष) के अटूट संबंध को दर्शाती है। यदि कोई यज्ञ या कर्मकांड अहंकार, ईर्ष्या और ईश्वर के तिरस्कार से किया जाए, तो वह दक्ष यज्ञ की भाँति विनाशकारी सिद्ध होता है। ५१ शक्तिपीठ भारतवर्ष की आध्यात्मिक ऊर्जा के चक्र हैं, जो कुण्डलिनी के ५१ मातृका अक्षरों के प्रतीक हैं।',
    astrologicalMeaningEn:
      'Daksha’s hollow ritual devoid of divine love illustrates that prideful orthodoxy is doomed to collapse. Sati’s parts becoming 51 Shakti Peethas reveals how divine grief transmutes into eternal pilgrimage sanctuaries across the subcontinent.',
    practicalWisdomHi:
      'कभी भी अहंकार में आकर अपने बड़ों, संतों या भगवान का अपमान न करें। कोई भी धार्मिक अनुष्ठान तभी फलित होता है जब उसमें प्रेम, श्रद्धा और अहंकार-शून्यता हो।',
    practicalWisdomEn:
      'Divorce rituals from ego and status displays; approach the Divine with unpretentious adoration and respect for all living beings.',
    keyMantraHi: 'ॐ सर्वमंगल मांगल्ये शिवे सर्वार्थ साधिके। शरण्ये त्र्यम्बके गौरि नारायणि नमोऽस्तु ते॥',
    tags: ['daksha-yajna', 'sati', 'shakti-peeth', 'shiva', 'veerabhadra', 'haridwar'],
  },
  {
    id: 'katha-ganesha-prathama-pujya',
    category: 'cosmic',
    titleHi: 'श्री गणेश की प्रथम पूजा — माता-पिता की परिक्रमा व बुद्धि का विजय',
    titleEn: 'Sri Ganesha as Prathama Pujya — Circling Parents as the Universe',
    subtitleHi: 'कार्तिकेय की मयूर यात्रा, गणेश जी की विवेक-शक्ति और रिद्धि-सिद्धि',
    subtitleEn: 'The cosmic race between Kartikeya and Ganesha, revealing that loving parents encompass all creation',
    deityHi: 'भगवान श्री गणेश',
    deityEn: 'Lord Ganesha (Vighnaharta)',
    symbolHi: 'मोदक, मूषक व ॐ कार',
    symbolEn: 'Modaka, Mouse & Sacred Aum',
    readTimeHi: '३ मिनट पाठ',
    readTimeEn: '3 min read',
    storyHi: [
      'एक बार देवर्षि नारद कैलाश पर एक दिव्य फल लेकर आए और शिव-पार्वती से कहा कि यह फल केवल उसी को मिलना चाहिए जो सर्वज्ञ और सबसे श्रेष्ठ हो। दोनों पुत्रों—कार्तिकेय और गणेश—में इस फल को लेकर विवाद हुआ। शिव जी ने शर्त रखी: "जो भी सबसे पहले संपूर्ण ब्रह्मांड की तीन परिक्रमा कर लौटेगा, वही प्रथम पूज्य होगा और उसे यह दिव्य फल मिलेगा!"',
      'कार्तिकेय तुरंत अपने तीव्रगामी मयूर पर सवार होकर दसों दिशाओं और ब्रह्मांड की परिक्रमा हेतु उड़ चले। भारी शरीर वाले लंबोदर गणेश जी का वाहन नन्हा मूषक था। गणेश जी ने अपनी तीव्र बुद्धि का प्रयोग किया; वे शांत भाव से उठे, अपने माता-पिता (भगवान शिव और माता पार्वती) को हाथ जोड़कर प्रणाम किया और श्रद्धापूर्वक उनकी सात परिक्रमाएँ कीं।',
      'जब शिव जी ने पूछा: "वत्स! तुमने तो ब्रह्मांड की परिक्रमा नहीं की?" तब गणेश जी ने उत्तर दिया: "शास्त्र कहते हैं कि माता-पिता के चरणों में ही समस्त ब्रह्मांड, तीर्थ और वेद समाहित हैं। मैंने अपने माता-पिता की परिक्रमा कर ली, अतः मेरा संपूर्ण ब्रह्मांड परिक्रमा हो गया!" शिव-पार्वती गद्गद हो गए और उन्होंने गणेश जी को समस्त देवताओं में ‘प्रथम पूज्य’ (सर्वप्रथम पूजा पाने का अधिकार) प्रदान किया।',
    ],
    astrologicalMeaningHi:
      'ज्योतिष में बुध ग्रह बुद्धि का स्वामी है और केतु मोक्ष का, जबकि गणेश जी इन दोनों के नियंत्रक हैं। गणेश जी सिखाते हैं कि शारीरिक बल या दौड़-भाग की तुलना में आंतरिक विवेक और माता-पिता के प्रति भक्ति हजार गुना अधिक फलदायी होती है। इसीलिए किसी भी शुभ कार्य, गृह प्रवेश या कुंडली पूजन से पूर्व गणेश जी का स्मरण विघ्नों को हर लेता है।',
    astrologicalMeaningEn:
      'Ganesha’s victory demonstrates that devotion and emotional maturity surpass mere physical speed. In astrology, invoking Ganesha balances both Mercury (intellect) and Ketu (spiritual liberation), dissolving obstacles in any endeavor.',
    practicalWisdomHi:
      'बाहरी दुनिया में व्यर्थ की होड़ में दौड़ने के बजाय अपने माता-पिता की सेवा करें। समस्या कितनी भी जटिल हो, शांत बुद्धि और नम्रता से उसका समाधान निकल आता है।',
    practicalWisdomEn:
      'Do not exhaust yourself in frantic external competitions; cherish your parents and apply calm, devoted intellect to solve life’s riddles.',
    keyMantraHi: 'ॐ गं गणपतये नमः॥ वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ। निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥',
    tags: ['ganesha', 'kartikeya', 'shiva', 'parvati', 'prathama-pujya', 'parents', 'wisdom'],
  },
  {
    id: 'katha-gajendra-moksha',
    category: 'avatar',
    titleHi: 'गजेंद्र मोक्ष — अहंकार का अंत, ग्राह का फंदा व नारायण की शरणागति',
    titleEn: 'Gajendra Moksha — Surrender of Ego and Narayana’s Instant Grace',
    subtitleHi: 'हजार वर्षों का संग्राम, सूंड में कमल का फूल और साक्षात गरुड़ध्वज का अवतरण',
    subtitleEn: 'The trapped king of elephants offering the lotus of absolute surrender to Lord Vishnu',
    deityHi: 'भगवान नारायण (विष्णु)',
    deityEn: 'Lord Narayana',
    symbolHi: 'कमल पुष्प, चक्र व सुदर्शन उद्धार',
    symbolEn: 'Lotus Held in Trunk & Sudarshana Chakra',
    readTimeHi: '४ मिनट पाठ',
    readTimeEn: '4 min read',
    storyHi: [
      'त्रिकूट पर्वत के घने वन में गजेंद्र नामक एक बलशाली हाथियों का राजा रहता था। अपनी शक्ति के मद में चूर होकर वह अपने परिवार के साथ मानसरोवर जैसे सुंदर सरोवर में जलक्रीड़ा कर रहा था। उसी सरोवर में हूहू नामक गंधर्व (जो शापवश मगरमच्छ / ग्राह बन गया था) निवास करता था। ग्राह ने गजेंद्र के पैर को अपने जबड़ों में जकड़ लिया।',
      'गजेंद्र ने अपने असीम बाहुबल से बाहर निकलने का प्रयास किया। हाथियों के पूरे झुंड ने उसे खींचना चाहा, किंतु जल में मगरमच्छ का बल अजेय था। यह संग्राम एक हजार वर्षों तक चलता रहा। धीरे-धीरे गजेंद्र के सभी साथी, पत्नियाँ और पुत्र उसे छोड़कर चले गए। जब गजेंद्र का शरीर शिथिल हो गया और जल उसकी नाक तक पहुँच गया, तब उसका अहंकार टूट गया।',
      'उसने अनुभव किया कि संसार में कोई उसका रक्षक नहीं है। उसने अपनी सूंड से सरोवर का अंतिम खिला हुआ कमल का फूल तोड़ा और आकाश की ओर उठाकर आर्तनाद किया: "हे नारायण! हे सर्वेश्वर! अब मेरी रक्षा करो!" भक्त की पुकार सुनते ही भगवान विष्णु गरुड़ को भी पीछे छोड़ते हुए नंगे पाँव दौड़े चले आए और सुदर्शन चक्र से ग्राह का संहार कर गजेंद्र को मोक्ष प्रदान किया।',
    ],
    astrologicalMeaningHi:
      'गजेंद्र मनुष्य का अहंकार है, सरोवर यह मायावी संसार है, और ग्राह काल व कर्म के बंधन हैं। जब तक व्यक्ति को अपने धन, बल, मित्रों या बुद्धि का अभिमान रहता है, तब तक परमात्मा हस्तक्षेप नहीं करते। किंतु जब वह पूर्ण रूप से शरणागत होकर हृदय का कमल प्रभु के चरणों में अर्पित करता है, तो क्षण मात्र में मोक्ष मिल जाता है। राहु और शनि की महादशा में जब चारों ओर से मार्ग बंद दिखाई दें, तो गजेंद्र मोक्ष का पाठ सर्व-संकटहारी होता है।',
    astrologicalMeaningEn:
      'Gajendra represents human self-reliance; the crocodile represents relentless karmic bondage. The narrative illustrates that divine intervention occurs the precise moment egoistic struggle yields to wholehearted spiritual surrender.',
    practicalWisdomHi:
      'जब हर सहारा छूट जाए और आप स्वयं को असहाय पाएँ, तो निराश न हों। वह क्षण ईश्वर की पुकार का होता है; पूर्ण विश्वास के साथ स्वयं को प्रभु के चरणों में समर्पित कर दें।',
    practicalWisdomEn:
      'When your resources fail and human allies vanish, abandon despair and offer the lotus of absolute surrender to the Supreme.',
    keyMantraHi: 'ॐ नमो भगवते वासुदेवाय॥ ॐ ॐ विष्णवे नमः॥',
    tags: ['gajendra-moksha', 'vishnu', 'surrender', 'rahu-remedy', 'lotus', 'bhakti'],
  },
  {
    id: 'katha-hanuman-sun-guru',
    category: 'avatar',
    titleHi: 'हनुमान जी व सूर्यदेव — सूर्य को फल समझना व ज्ञान के परम शिष्य',
    titleEn: 'Hanuman & Surya Deva — The Disciple Who Swallowed the Sun',
    subtitleHi: 'बाल्यकाल की बाल-लीला, वज्र प्रहार और सूर्यदेव से वेदों का अध्ययन',
    subtitleEn: 'From mistaking the morning sun for a golden fruit to becoming the foremost scholar of scriptures',
    deityHi: 'श्री हनुमान जी व भगवान सूर्य',
    deityEn: 'Lord Hanuman & Lord Surya',
    symbolHi: 'उगता हुआ सूर्य व गदा',
    symbolEn: 'Rising Sun & Gada (Mace)',
    readTimeHi: '४ मिनट पाठ',
    readTimeEn: '4 min read',
    storyHi: [
      'बाल्यकाल में जब अंजनीपुत्र हनुमान जी को तीव्र भूख लगी, तो उन्होंने पूर्व दिशा में उदित होते हुए लाल सूर्य को एक मीठा, पक्व फल समझकर आकाश में छलांग लगा दी। उसी दिन सूर्य पर ग्रहण लगाने के लिए राहु भी पहुँच रहा था। हनुमान जी को देखकर राहु भयभीत होकर इंद्र के पास भागा। इंद्र ने आकर अपने ऐरावत हाथी पर बैठकर वज्र का प्रहार किया, जिससे बालक हनुमान की ठोड़ी (हनु) टूट गई और वे मूर्छित होकर गिर पड़े।',
      'क्रोधित होकर पवनदेव ने संपूर्ण संसार में वायु का संचार रोक दिया। जब समस्त जीव तड़पने लगे, तो ब्रह्मा जी सहित सभी देवताओं ने बालक हनुमान को अमोघ वरदान दिए—अमरता, अष्टसिद्धि, नवनिधि और वज्र से भी अभेद्य शरीर।',
      'आगे चलकर हनुमान जी ने ज्ञान प्राप्ति हेतु भगवान सूर्य को अपना गुरु माना। सूर्यदेव निरंतर अपने रथ पर चलते रहते थे। हनुमान जी ने सूर्यदेव के सम्मुख पीछे की ओर उड़ते हुए, उनके रथ की गति के साथ तालमेल बिठाकर संपूर्ण वेद, व्याकरण और वेदांगों का अध्ययन पूर्ण किया। सूर्यदेव अपने इस निष्ठावान शिष्य की एकाग्रता से अत्यधिक प्रसन्न हुए।',
    ],
    astrologicalMeaningHi:
      'ज्योतिष में सूर्य आत्मा और आत्म-सम्मान का कारक है, जबकि मंगल पराक्रम और गुरु ज्ञान का। हनुमान जी में सूर्य (ज्ञान), मंगल (साहस) और गुरु (विनम्रता) का अद्वितीय संगम है। शनि की साढ़ेसाती या ढैय्या में हनुमान चालीसा का पाठ इसीलिए किया जाता है क्योंकि हनुमान जी ने अपने ज्ञान और पराक्रम से नवग्रहों को संकट से मुक्त कराया था।',
    astrologicalMeaningEn:
      'Hanuman flying backward to match the chariot of Surya signifies that genuine discipleship requires matching the relentless pace of spiritual discipline. He embodies the harmonious unification of Sun (soul), Mars (valor), and Jupiter (wisdom).',
    practicalWisdomHi:
      'सीखने के लिए कितनी भी कठिन परिस्थिति क्यों न हो, कभी बहाना न बनाएँ। हनुमान जी की भाँति ज्ञान प्राप्ति के लिए हर असुविधा को सहने को तत्पर रहें।',
    practicalWisdomEn:
      'Be relentless in your thirst for sacred knowledge; adapt to the teacher’s conditions with supreme humility and dynamic endurance.',
    keyMantraHi: 'ॐ हं हनुमते नमः॥ मनोजवं मारुततुल्यवेगं जितेन्द्रियं बुद्धिमतां वरिष्ठम्। वातात्मजं वानरयूथमुख्यं श्रीरामदूतं शरणं प्रपद्ये॥',
    tags: ['hanuman', 'surya', 'guru', 'disciple', 'shani-remedy', 'learning'],
  },
];

export interface StoryAstroPills {
  nakshatraInfluenceHi: string;
  nakshatraInfluenceEn: string;
  hiddenMeaningHi: string;
  hiddenMeaningEn: string;
}

export const STORY_ASTRO_PILLS_MAP: Record<string, StoryAstroPills> = {
  'nakshatra-ashwini': {
    nakshatraInfluenceHi: 'मेष ०°–१३°२०′ · अश्विनी कुमार व संजीवनी शक्ति',
    nakshatraInfluenceEn: 'Aries 0°–13°20′ · Sanjeevani Healing & Renewal',
    hiddenMeaningHi: 'त्वरित आरोग्यता, अन्वेषक चेतना व संकट निवारण',
    hiddenMeaningEn: 'Rapid recovery, pioneering vitality & breakthrough',
  },
  'nakshatra-bharani': {
    nakshatraInfluenceHi: 'मेष १३°२०′–२६°४०′ · यमराज व कर्म शुद्धि ऊर्जा',
    nakshatraInfluenceEn: 'Aries 13°20′–26°40′ · Yama Energy & Restraint',
    hiddenMeaningHi: 'आत्म-संयम, भोग नियंत्रण व पुनर्जन्म रूपांतरण',
    hiddenMeaningEn: 'Restraint, karmic purge & transformative discipline',
  },
  'nakshatra-krittika': {
    nakshatraInfluenceHi: 'मेष २६°४०′–वृषभ १०° · अग्नि देव व सत्य का तीक्ष्ण भेदन',
    nakshatraInfluenceEn: 'Aries–Taurus · Agni’s Flame & Piercing Truth',
    hiddenMeaningHi: 'अहंकार दहन, पवित्रता व अमोघ संकल्प शक्ति',
    hiddenMeaningEn: 'Purifying ego, burning illusion & steadfast will',
  },
  'nakshatra-rohini': {
    nakshatraInfluenceHi: 'वृषभ १०°–२३°२०′ · प्रजापति ब्रह्मा व सौंदर्य-समृद्धि',
    nakshatraInfluenceEn: 'Taurus 10°–23°20′ · Brahma & Creative Abundance',
    hiddenMeaningHi: 'आकर्षण, भौतिक प्रचुरता, उर्वरता व कला सृजन',
    hiddenMeaningEn: 'Fertility, material attraction & artistic beauty',
  },
  'nakshatra-mrigashira': {
    nakshatraInfluenceHi: 'वृषभ २३°२०′–मिथुन ६°४०′ · चंद्र सोम व दिव्य अन्वेषण',
    nakshatraInfluenceEn: 'Taurus–Gemini · Soma & Incessant Divine Quest',
    hiddenMeaningHi: 'सत्य की खोज, चंचलता शमन व आंतरिक शांति',
    hiddenMeaningEn: 'Spiritual seeker, transcending illusory chase',
  },
  'nakshatra-ardra': {
    nakshatraInfluenceHi: 'मिथुन ६°४०′–२०° · रुद्र देव, महाकाल वज्र व अश्रु शुद्धि',
    nakshatraInfluenceEn: 'Gemini 6°40′–20° · Rudra’s Lightning & Cathartic Tears',
    hiddenMeaningHi: 'प्रचंड संहार के पश्चात नवचेतना व अहंकार विसर्जन',
    hiddenMeaningEn: 'Destruction of delusions & cathartic renewal',
  },
  'nakshatra-punarvasu': {
    nakshatraInfluenceHi: 'मिथुन २०°–कर्क ३°२०′ · माता अदिति व प्रकाश की पुनर्वापसी',
    nakshatraInfluenceEn: 'Gemini–Cancer · Aditi & Return of Auspicious Light',
    hiddenMeaningHi: 'क्षति के बाद पुनर्निर्माण, सुरक्षित आश्रय व आशा',
    hiddenMeaningEn: 'Resilience, resource renewal & virtuous safety',
  },
  'nakshatra-pushya': {
    nakshatraInfluenceHi: 'कर्क ३°२०′–१६°४०′ · देवगुरु बृहस्पति व अमृत पोषण',
    nakshatraInfluenceEn: 'Cancer 3°20′–16°40′ · Brihaspati & Divine Nourishment',
    hiddenMeaningHi: 'सर्वार्थ सिद्धि, आध्यात्मिक विकास व कल्याणकारी योग',
    hiddenMeaningEn: 'Highest auspiciousness, spiritual sustenance & guru grace',
  },
  'nakshatra-ashlesha': {
    nakshatraInfluenceHi: 'कर्क १६°४०′–३०° · सर्प देवता व कुण्डलिनी रहस्य',
    nakshatraInfluenceEn: 'Cancer 16°40′–30° · Sarpas & Kundalini Serpent Power',
    hiddenMeaningHi: 'गूढ़ अंतर्दृष्टि, सम्मोहन रक्षा व विष का अमृत बनना',
    hiddenMeaningEn: 'Occult wisdom, penetrating instinct & subtle mastery',
  },
  'nakshatra-magha': {
    nakshatraInfluenceHi: 'सिंह ०°–१३°२०′ · पितृ गण व कुल परम्परा का राजसी तेज',
    nakshatraInfluenceEn: 'Leo 0°–13°20′ · Pitrus & Ancestral Regal Authority',
    hiddenMeaningHi: 'कुल-गौरव, पितृ ऋण मुक्ति, सम्मान व नेतृत्व',
    hiddenMeaningEn: 'Lineage blessings, noble leadership & ancestral honor',
  },
  'nakshatra-purva-phalguni': {
    nakshatraInfluenceHi: 'सिंह १३°२०′–२६°४०′ · भग देव व दांपत्य सुख-सौभाग्य',
    nakshatraInfluenceEn: 'Leo 13°20′–26°40′ · Bhaga & Marital Joy and Relaxation',
    hiddenMeaningHi: 'सृजन विश्राम, प्रेम माधुर्य, कला व सहज समृद्धि',
    hiddenMeaningEn: 'Creative repose, affection & generous fortune',
  },
  'nakshatra-uttara-phalguni': {
    nakshatraInfluenceHi: 'सिंह २६°४०′–कन्या १०° · अर्यमा देव व सत्य मैत्री अनुबंध',
    nakshatraInfluenceEn: 'Leo–Virgo · Aryaman & Noble Friendship and Duty',
    hiddenMeaningHi: 'वचन पालन, सामाजिक सेवा, निष्ठा व स्थाई संबंध',
    hiddenMeaningEn: 'Honor bound pacts, service & steadfast loyalty',
  },
  'nakshatra-hasta': {
    nakshatraInfluenceHi: 'कन्या १०°–२३°२०′ · सविता सूर्य व हस्त-शिल्प सिद्धि',
    nakshatraInfluenceEn: 'Virgo 10°–23°20′ · Savitar & Dexterous Golden Touch',
    hiddenMeaningHi: 'कर्म कौशल, हस्तरेखा प्रभाव व संकल्प से प्रकटीकरण',
    hiddenMeaningEn: 'Practical mastery, manifesting ideas through hands',
  },
  'nakshatra-chitra': {
    nakshatraInfluenceHi: 'कन्या २३°२०′–तुला ६°४०′ · त्वष्टा विश्वकर्मा व वास्तु रूप',
    nakshatraInfluenceEn: 'Virgo–Libra · Twashtar & Architecture of Form',
    hiddenMeaningHi: 'अद्वितीय शिल्प सौंदर्य, आभा व मायावी चमक से परे देखना',
    hiddenMeaningEn: 'Celestial aesthetics, design & substance over sparkle',
  },
  'nakshatra-swati': {
    nakshatraInfluenceHi: 'तुला ६°४०′–२०° · पवन देव व स्वतंत्र प्राण ऊर्जा',
    nakshatraInfluenceEn: 'Libra 6°40′–20° · Vayu & Independent Dynamic Breeze',
    hiddenMeaningHi: 'लचीलापन, अनुकूलन क्षमता व स्वावलंबी प्रगति',
    hiddenMeaningEn: 'Adaptability, breath equilibrium & gentle freedom',
  },
  'nakshatra-vishakha': {
    nakshatraInfluenceHi: 'तुला २०°–वृश्चिक ३°२०′ · इंद्र-अग्नि द्वैत व एकाग्र लक्ष्य',
    nakshatraInfluenceEn: 'Libra–Scorpio · Indra-Agni & Single-Pointed Triumph',
    hiddenMeaningHi: 'अडिग संकल्प, तीव्र महत्वाकांक्षा व विजय सिद्धि',
    hiddenMeaningEn: 'Relentless drive, focused ambition & conquering aim',
  },
  'nakshatra-anuradha': {
    nakshatraInfluenceHi: 'वृश्चिक ३°२०′–१६°४०′ · मित्र देव व निष्काम भक्ति का कमल',
    nakshatraInfluenceEn: 'Scorpio 3°20′–16°40′ · Mitra & Lotus of Pure Devotion',
    hiddenMeaningHi: 'राधा-भाव, मित्रता, संकट में धैर्य व चक्र जाग्रति',
    hiddenMeaningEn: 'Unconditional love, loyalty & blossoming through mud',
  },
  'nakshatra-jyeshtha': {
    nakshatraInfluenceHi: 'वृश्चिक १६°४०′–३०° · देवराज इंद्र व वरिष्ठता की परीक्षा',
    nakshatraInfluenceEn: 'Scorpio 16°40′–30° · Indra & Seniority and Protection',
    hiddenMeaningHi: 'अहंकार दमन, आत्म-संयम व संकट में सुरक्षा कवच',
    hiddenMeaningEn: 'Taming jealousy, shielding vulnerable & inner power',
  },
  'nakshatra-mula': {
    nakshatraInfluenceHi: 'धनु ०°–१३°२०′ · निर्ऋति देवी व मूल कारण का विखंडन',
    nakshatraInfluenceEn: 'Sagittarius 0°–13°20′ · Nirriti & Root Destruction',
    hiddenMeaningHi: 'अहंकार विसर्जन, मोह का अंत व सर्वोच्च ज्ञान प्राकट्य',
    hiddenMeaningEn: 'Uprooting illusions, core truth & profound renewal',
  },
  'nakshatra-purva-ashadha': {
    nakshatraInfluenceHi: 'धनु १३°२०′–२६°४०′ · अपः जल देव व अजेय पवित्रता',
    nakshatraInfluenceEn: 'Sagittarius 13°20′–26°40′ · Apah & Invincible Cleansing',
    hiddenMeaningHi: 'अपराजित आत्मविश्वास, आंतरिक शुद्धि व विजय प्रवाह',
    hiddenMeaningEn: 'Unyielding purity, spiritual conviction & triumph',
  },
  'nakshatra-uttara-ashadha': {
    nakshatraInfluenceHi: 'धनु २६°४०′–मकर १०° · विश्वेदेवा गण व धर्म की अंतिम विजय',
    nakshatraInfluenceEn: 'Sagittarius–Capricorn · Vishwadevas & Cosmic Order',
    hiddenMeaningHi: 'सत्यनिष्ठा, सार्वभौमिक धर्म व अविचल विजय',
    hiddenMeaningEn: 'Enduring righteousness, noble impact & final victory',
  },
  'nakshatra-abhijit': {
    nakshatraInfluenceHi: 'मकर ६°४०′–१०°५३′ · ब्रह्मा जी व २८वाँ विजय मुहूर्त',
    nakshatraInfluenceEn: 'Capricorn (Intercalary) · Brahma & Supreme Victory Zenith',
    hiddenMeaningHi: 'सर्वदोष निवारक अमृत काल, मोक्ष सिद्धि व मुकुट प्रतिष्ठा',
    hiddenMeaningEn: 'Dissolving all planetary doshas & sovereign grace',
  },
  'nakshatra-shravana': {
    nakshatraInfluenceHi: 'मकर १०°–२३°२०′ · भगवान विष्णु व श्रुति ज्ञान धारा',
    nakshatraInfluenceEn: 'Capricorn 10°–23°20′ · Vishnu & The Sacred Art of Listening',
    hiddenMeaningHi: 'एकाग्र श्रवण, विद्या अर्जन, संयम व आंतरिक दिव्य नाद',
    hiddenMeaningEn: 'Attuned awareness, spiritual absorption & receptivity',
  },
  'nakshatra-dhanishta': {
    nakshatraInfluenceHi: 'मकर २३°२०′–कुंभ ६°४०′ · अष्ट-वसु व ब्रह्मांडीय संगीत',
    nakshatraInfluenceEn: 'Capricorn–Aquarius · Ashta Vasus & Universal Rhythm',
    hiddenMeaningHi: 'लयबद्ध समृद्धि, नाद ब्रह्म व सामूहिक उत्थान',
    hiddenMeaningEn: 'Symphonic wealth, tuned frequency & communal harmony',
  },
  'nakshatra-shatabhisha': {
    nakshatraInfluenceHi: 'कुंभ ६°४०′–२०° · वरुण देव व शत-वैद्य रहस्य',
    nakshatraInfluenceEn: 'Aquarius 6°40′–20° · Varuna & Hundred Celestial Healers',
    hiddenMeaningHi: 'असाध्य रोग निवारण, एकांत तप व मायाजाल विच्छेदन',
    hiddenMeaningEn: 'Occult panacea, meditative solitude & cosmic veils',
  },
  'nakshatra-purva-bhadrapada': {
    nakshatraInfluenceHi: 'कुंभ २०°–मीन ३°२०′ · अजैकपाद व उग्र तपस्या की अग्नि',
    nakshatraInfluenceEn: 'Aquarius–Pisces · Aja Ekapada & Fire of Transformation',
    hiddenMeaningHi: 'द्वंद्व मुक्ति, वैराग्य, गहन शोध व आत्म-बलिदान',
    hiddenMeaningEn: 'Transcendence of duality, ascetic heat & rebirth',
  },
  'nakshatra-uttara-bhadrapada': {
    nakshatraInfluenceHi: 'मीन ३°२०′–१६°४०′ · अहिर्बुध्न्य शेषनाग व प्रशांत स्थिरता',
    nakshatraInfluenceEn: 'Pisces 3°20′–16°40′ · Ahirbudhnya & Cosmic Serpent Peace',
    hiddenMeaningHi: 'कुण्डलिनी स्थिरता, गंभीर धैर्य, योगनिद्रा व मोक्ष',
    hiddenMeaningEn: 'Deep ground of being, meditative stillness & moksha',
  },
  'nakshatra-revati': {
    nakshatraInfluenceHi: 'मीन १६°४०′–३०° · पूषन देव व अंतिम मोक्ष यात्रा',
    nakshatraInfluenceEn: 'Pisces 16°40′–30° · Pushan & Celestial Soul Shepherd',
    hiddenMeaningHi: 'पूर्णता, निष्कपट करुणा, यात्रा रक्षा व परम मुक्ति',
    hiddenMeaningEn: 'Graceful completion, unconditional safety & liberation',
  },
  'katha-samudra-manthan': {
    nakshatraInfluenceHi: 'रोहिणी-मघा-आर्द्रा प्रभाव · क्षीरसागर मंथन व राहु-केतु उत्पत्ति',
    nakshatraInfluenceEn: 'Rohini-Magha-Ardra Nexus · Cosmic Churning & Nodal Birth',
    hiddenMeaningHi: 'कष्टों के मंथन से अमृत प्राप्ति व छाया ग्रहों का संतुलन',
    hiddenMeaningEn: 'Karmic churning yielding amrita & balancing Rahu-Ketu',
  },
  'katha-nataraja-tandava': {
    nakshatraInfluenceHi: 'धनिष्ठा-आर्द्रा प्रभाव · कालचक्र लय व पंचकृत्य ब्रह्मांडीय नृत्य',
    nakshatraInfluenceEn: 'Dhanishta-Ardra Pulse · Shiva’s Cosmic Dance of Cycles',
    hiddenMeaningHi: 'ग्रहों की गति का कॉस्मिक सामंजस्य व अज्ञान का दलन',
    hiddenMeaningEn: 'Planetary rhythmic calibration & crushing ignorance',
  },
  'katha-ganga-avataran': {
    nakshatraInfluenceHi: 'श्रवण-रोहिणी प्रभाव · दिव्य चेतना का अवतरण व शिव जटा संयम',
    nakshatraInfluenceEn: 'Shravana-Rohini Current · Descent of Sacred Grace',
    hiddenMeaningHi: 'अहंकार रहित साधना, गुरु मध्यस्थता व कुल मुक्ति',
    hiddenMeaningEn: 'Channeling high spiritual power with humble grounding',
  },
  'katha-markandeya-mrutunjaya': {
    nakshatraInfluenceHi: 'अनुराधा-पुष्य प्रभाव · अकाल मृत्यु निवारण व अष्टम भाव विजय',
    nakshatraInfluenceEn: 'Anuradha-Pushya Shield · Maraka Defeat & Eternal Youth',
    hiddenMeaningHi: 'महामृत्युंजय कवच, काल पर विजय व शनि-राहु मारक शांति',
    hiddenMeaningEn: 'Immunity to existential fear & dissolving maraka dosha',
  },
  'katha-daksha-yajna': {
    nakshatraInfluenceHi: 'मूला-भरणी प्रभाव · शक्तिपीठ प्राकट्य व २७ नक्षत्र-चंद्र संबंध',
    nakshatraInfluenceEn: 'Mula-Bharani Fire · 27 Nakshatras & 51 Shakti Peethas',
    hiddenMeaningHi: 'कर्मकांडीय अहंकार शमन, कुंडलिनी मातृका व चंद्र शांति',
    hiddenMeaningEn: 'Ego surrender, divine grief into sacred pilgrimages',
  },
  'katha-ganesha-prathama-pujya': {
    nakshatraInfluenceHi: 'हस्त-रोहिणी प्रभाव · चतुर्थी चंद्र दोष निवारण व विवेक विजय',
    nakshatraInfluenceEn: 'Hasta-Rohini Grace · Ganesha Remedy for Lunar & Mercury Afflictions',
    hiddenMeaningHi: 'बुध-केतु समन्वय, विघ्न विनाश व माता-पिता भक्ति फल',
    hiddenMeaningEn: 'Balancing intellect and spiritual release, removing blocks',
  },
  'katha-gajendra-moksha': {
    nakshatraInfluenceHi: 'मघा-उत्तराषाढ़ा प्रभाव · संकट मोचन व साक्षात विष्णु शरणागति',
    nakshatraInfluenceEn: 'Magha-Uttara Ashadha · Instant Grace & Total Surrender',
    hiddenMeaningHi: 'राहु-शनि के मायावी फंदे से मुक्ति व आर्तभाव से प्रभु रक्षा',
    hiddenMeaningEn: 'Deliverance from grasping karmic traps via true surrender',
  },
  'katha-hanuman-sun-guru': {
    nakshatraInfluenceHi: 'अश्विनी-उत्तराभाद्रपद प्रभाव · सूर्य-गुरु तेज व नवग्रह पीड़ा शांति',
    nakshatraInfluenceEn: 'Ashwini-Uttarabhadra · Solar Discipleship & Nine Graha Mastery',
    hiddenMeaningHi: 'सूर्य आत्मा, मंगल पराक्रम व गुरु ज्ञान का महा-समन्वय',
    hiddenMeaningEn: 'Harmonious synthesis of Sun, Mars & Jupiter remedies',
  },
};

export function getStoryAstroPills(story: VedicKathaEntry): StoryAstroPills {
  if (STORY_ASTRO_PILLS_MAP[story.id]) {
    return STORY_ASTRO_PILLS_MAP[story.id];
  }
  return {
    nakshatraInfluenceHi:
      story.category === 'nakshatra'
        ? `नक्षत्र #${(story.nakshatraIndex ?? 0) + 1} उद्भव · ${story.deityHi}`
        : `पौराणिक आख्यान · ${story.deityHi}`,
    nakshatraInfluenceEn:
      story.category === 'nakshatra'
        ? `Nakshatra #${(story.nakshatraIndex ?? 0) + 1} · ${story.deityEn}`
        : `Cosmic Legend · ${story.deityEn}`,
    hiddenMeaningHi: story.astrologicalMeaningHi.slice(0, 48) + '...',
    hiddenMeaningEn: story.astrologicalMeaningEn.slice(0, 48) + '...',
  };
}
