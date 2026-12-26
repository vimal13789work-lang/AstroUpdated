import { antarFal, dashaFal } from './dashaFal';
import { attachDashaAnalysisPlain, type PlainReading, withPlain } from './plainReading';
import {
  DashaPlanetKey,
  DashaPlanetMeta,
  VimshottariResult,
  buildDashaBhuktiGuidance,
  formatShortHindiDate,
} from './vimshottariDasha';
import { KundaliData, KundaliPlanetPosition } from './vedicKundali';

export type VedicTattvaKey = 'agni' | 'jala' | 'prithvi' | 'vayu' | 'akasha';

export interface VedicTattvaInfo {
  key: VedicTattvaKey;
  nameHi: string;
  nameEn: string;
  manifestationHi: string;
  manifestationEn: string;
  elementIcon: string;
}

export interface GunaBalance {
  sattvaPct: number;
  rajasPct: number;
  tamasPct: number;
  dominantHi: string;
  dominantEn: string;
  elevationAdviceHi: string;
  elevationAdviceEn: string;
}

export interface AntahkaranaDimension {
  titleHi: string;
  titleEn: string;
  descHi: string;
  descEn: string;
  impulsePatternHi?: string;
  impulsePatternEn?: string;
  decisionStyleHi?: string;
  decisionStyleEn?: string;
  identityThemeHi?: string;
  identityThemeEn?: string;
  karmicSurfacingHi?: string;
  karmicSurfacingEn?: string;
  operatingScorePct: number;
}

export interface AntahkaranaProfile {
  manas: AntahkaranaDimension;
  buddhi: AntahkaranaDimension;
  ahamkara: AntahkaranaDimension;
  chitta: AntahkaranaDimension;
}

export interface ShadowArchetype {
  archetypeHi: string;
  archetypeEn: string;
  coreDistortionHi: string;
  coreDistortionEn: string;
  warningSignalsHi: string[];
  warningSignalsEn: string[];
  pratipakshaBhavanaHi: string; // Vedic cognitive reframing principle
  pratipakshaBhavanaEn: string;
}

export interface SattvavajayaProtocol {
  psychologicalTherapyHi: string;
  psychologicalTherapyEn: string;
  pranayamaNameHi: string;
  pranayamaNameEn: string;
  pranayamaRatio: string;
  pranayamaTechniqueHi: string;
  pranayamaTechniqueEn: string;
  dailyGroundingHabitsHi: string[];
  dailyGroundingHabitsEn: string[];
  atmaVicharaPromptHi: string; // Self-Inquiry contemplation
  atmaVicharaPromptEn: string;
  peaceMantraHi: string;
  peaceMantraTranslit: string;
  mantraMeaningHi: string;
  mantraMeaningEn: string;
  presidingDeityHi: string;
  presidingDeityEn: string;
}

export interface DeepDashaPlanetProfile {
  planetKey: DashaPlanetKey;
  nameHi: string;
  nameEn: string;
  archetypeHi: string;
  archetypeEn: string;
  esotericTitleHi: string;
  esotericTitleEn: string;
  karakaThemeHi: string;
  karakaThemeEn: string;
  tattva: VedicTattvaInfo;
  guna: GunaBalance;
  antahkarana: AntahkaranaProfile;
  shadow: ShadowArchetype;
  sattvavajaya: SattvavajayaProtocol;
}

export const DEEP_DASHA_PLANET_PROFILES: Record<
  DashaPlanetKey,
  DeepDashaPlanetProfile
> = {
  sun: {
    planetKey: 'sun',
    nameHi: 'सूर्य (Surya)',
    nameEn: 'Sun (Surya)',
    archetypeHi: 'आत्म-संप्रभुता, तेजस् व प्रामाणिक नेतृत्व',
    archetypeEn: 'Sovereign Identity, Tejas & Authentic Authority',
    esotericTitleHi: 'जीवात्मा का प्रकाशक एवं आत्मबल कारक',
    esotericTitleEn: 'Illuminator of the Atman & Executive Will',
    karakaThemeHi: 'आत्मा, पिता, राज्य-कृपा, आत्मविश्वास, जीवन-शक्ति',
    karakaThemeEn: 'Atman (Soul essence), self-respect, vitality, executive agency',
    tattva: {
      key: 'agni',
      nameHi: 'अग्नि तत्व (तेजस्)',
      nameEn: 'Agni (Fire Element / Tejas)',
      manifestationHi: 'निर्णायक दृष्टि, पाचन शक्ति, स्पष्टता और व्यक्तिगत तेज',
      manifestationEn: 'Piercing vision, cognitive illumination, metabolic fire, and presence',
      elementIcon: 'local_fire_department',
    },
    guna: {
      sattvaPct: 70,
      rajasPct: 25,
      tamasPct: 5,
      dominantHi: 'सत्त्व-प्रधान (राजस क्रियाशीलता सहित)',
      dominantEn: 'Sattva Dominant (with Rajasic execution drive)',
      elevationAdviceHi: 'सत्यनिष्ठा और उदारता से अहंकार को निष्काम सेवा में बदलें।',
      elevationAdviceEn: 'Transmute personal pride into magnanimous, selfless stewardship.',
    },
    antahkarana: {
      manas: {
        titleHi: 'मन (संवेदी अनुभूति)',
        titleEn: 'Manas (Sensory Processing)',
        descHi: 'सीधे प्रकाश, सत्यवादिता और स्पष्ट आदेश की लालसा; अस्पष्टता व झूठ से तीव्र अरुचि।',
        descEn: 'Craves high clarity, authentic truth, and direct speech; rejects deceit and ambiguity.',
        impulsePatternHi: 'सम्मान न मिलने या उपेक्षा होने पर मन में तत्काल उष्णता और स्वाभिमान का उभार।',
        impulsePatternEn: 'Quick flare of wounded pride when unacknowledged or interrupted.',
        operatingScorePct: 82,
      },
      buddhi: {
        titleHi: 'बुद्धि (विवेक व निर्णय)',
        titleEn: 'Buddhi (Executive Discernment)',
        descHi: 'दीर्घकालिक नैतिक सिद्धांतों और व्यक्तिगत उत्तरदायित्व पर आधारित अचूक निर्णय शैली।',
        descEn: 'Values-led, principled logic that accepts full accountability for outcomes.',
        decisionStyleHi: 'त्वरित, स्पष्ट और अधिकारपूर्ण; दूसरों के मत को सुनकर भी अंतिम निर्णय स्वयं लेना।',
        decisionStyleEn: 'Decisive, authoritative, and sovereign; bears the weight of final decisions calmly.',
        operatingScorePct: 92,
      },
      ahamkara: {
        titleHi: 'अहंकार (अस्मिता व पहचान)',
        titleEn: 'Ahamkara (Ego-Principle & Sovereignty)',
        descHi: 'स्वतंत्रता, आत्म-गौरव और किसी के अधीन न रहने की प्रबल आंतरिक चेतना।',
        descEn: 'Unyielding sense of self-respect, autonomy, and reluctance to beg for validation.',
        identityThemeHi: '“मैं अपने जीवन का स्वयं स्वामी व उत्तरदायी हूँ।”',
        identityThemeEn: '“I am the sovereign architect and caretaker of my destiny.”',
        operatingScorePct: 95,
      },
      chitta: {
        titleHi: 'चित्त (गहन संस्कार व स्मृति)',
        titleEn: 'Chitta (Subconscious Impressions)',
        descHi: 'पिता के संस्कार, सम्मान-हानि की स्मृतियाँ और श्रेष्ठता सिद्ध करने की पुरानी अभिलाषा।',
        descEn: 'Subconscious karmic imprints around fatherhood, honor, legacy, and worthiness.',
        karmicSurfacingHi: 'पिता या प्राधिकारियों के साथ अनसुलझे संबंध वर्तमान निर्णयों को प्रभावित कर सकते हैं।',
        karmicSurfacingEn: 'Dormant tensions with paternal authorities surface to be healed through forgiveness.',
        operatingScorePct: 74,
      },
    },
    shadow: {
      archetypeHi: 'निरंकुश सम्राट (The Tyrant / Narcissistic Shield)',
      archetypeEn: 'The Imperious Monarch (Ego Rigidity)',
      coreDistortionHi: 'असुरक्षा को छिपाने के लिए श्रेष्ठता का आवरण और आलोचना को व्यक्तिगत हमला मानना।',
      coreDistortionEn: 'Masking vulnerability with rigid self-righteousness; treating honest dissent as disloyalty.',
      warningSignalsHi: [
        'जब कोई असहमत हो तो तुरंत बातचीत बंद कर देना या व्यंग्य कसना।',
        'दूसरों को श्रेय देने में हिचकिचाहट और हर कार्य में अपना नियंत्रण चाहना।',
        'शारीरिक रूप से सिरदर्द, आँखों में जलन या अत्यधिक पित्त-उष्णता।',
      ],
      warningSignalsEn: [
        'Snapping impatiently when collaborators take longer than expected.',
        'Difficulty apologizing or acknowledging when a plan miscalculated.',
        'Physical tension in eyes, elevated blood pressure, or hyper-acidic burnout.',
      ],
      pratipakshaBhavanaHi:
        '“सच्चा तेज दूसरों को दबाने में नहीं, बल्कि अपने प्रकाश से दूसरों को प्रकाशित करने में है।”',
      pratipakshaBhavanaEn:
        '“True radiance does not demand submission; it quietly illuminates and elevates others.”',
    },
    sattvavajaya: {
      psychologicalTherapyHi:
        'सत्त्वावजय चिकित्सा: अहंकार के स्थान पर “अहं-शून्यता” व कृतज्ञता का दैनिक अभ्यास।',
      psychologicalTherapyEn:
        'Sattvavajaya: Daily practice of cognitive humility and selfless stewardship (Nishkama Seva).',
      pranayamaNameHi: 'सूर्यभेदन व समवृत्ति प्राणायाम',
      pranayamaNameEn: 'Surya Bhedana & Sama Vritti (Box Breathing)',
      pranayamaRatio: '४:४:४:४ (पूरक ४, कुंभक ४, रेचक ४, बाह्य कुंभक ४)',
      pranayamaTechniqueHi:
        'दाहिने नथुने से श्वास भरकर ऊर्जा जाग्रत करें, फिर ४ सेकंड आंतरिक कुंभक में आत्म-शांति का अनुभव करें।',
      pranayamaTechniqueEn:
        'Inhale through right nostril for 4s, hold for 4s sensing steady inner light, exhale left for 4s.',
      dailyGroundingHabitsHi: [
        'सूर्योदय के समय १० मिनट खुली धूप में खड़े होकर आँखों को शांत प्रकाश दें।',
        'संवाद में पहले दूसरे की बात पूरी सुनें और "मैं" के बजाय "हम" का प्रयोग बढ़ाएँ।',
        'ताँबे के लोटे का जल पिएँ और दोपहर का मुख्य भोजन समय पर लें।',
      ],
      dailyGroundingHabitsEn: [
        'Spend 10 minutes facing morning dawn light before opening digital screens.',
        'In meetings, ask one curious question before offering your authoritative conclusion.',
        'Drink copper-charged water at room temperature and eat unhurried meals.',
      ],
      atmaVicharaPromptHi:
        '“यदि मुझे आज किसी का अनुमोदन या प्रशंसा न मिले, तो क्या मेरी आत्म-गरिमा स्थिर रहेगी?”',
      atmaVicharaPromptEn:
        '“If no external recognition validates my actions today, is my self-worth entirely intact?”',
      peaceMantraHi: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
      peaceMantraTranslit: 'Om Hram Hrim Hraum Sah Suryaya Namah',
      mantraMeaningHi: 'परमात्मा के जाग्रत आत्म-प्रकाश को नमन, जो अंतःकरण को सत्य और ओज प्रदान करता है।',
      mantraMeaningEn: 'Salutations to the Supreme Solar Consciousness that dispels mental fog and grants luminous will.',
      presidingDeityHi: 'भगवान सूर्य नारायण एवं गायत्री माता',
      presidingDeityEn: 'Bhagavan Surya Narayana & Gayatri Mata',
    },
  },

  moon: {
    planetKey: 'moon',
    nameHi: 'चन्द्र (Chandra)',
    nameEn: 'Moon (Chandra)',
    archetypeHi: 'भावनात्मक ग्राह्यता, अंतर्ज्ञान व मातृत्व पोषण',
    archetypeEn: 'Emotional Receptivity, Intuitive Sanctuary & Nurture',
    esotericTitleHi: 'मनःकारक एवं प्राणमय चेतना का संवाहक',
    esotericTitleEn: 'Conductor of Manas & Ocean of Prana',
    karakaThemeHi: 'मन, माता, मानसिक शांति, जल तत्व, जन-समूह, संवेदनशीलता',
    karakaThemeEn: 'Manas, mother, emotional equilibrium, public empathy, fluidity',
    tattva: {
      key: 'jala',
      nameHi: 'जल तत्व (आपस् / रस)',
      nameEn: 'Jala (Water Element / Rasa)',
      manifestationHi: 'तरलता, सहानुभूति, आत्मीयता, संवेगात्मक स्मृति और अनुकूलन',
      manifestationEn: 'Fluidity, intuitive empathy, somatic resonance, and emotional adaptation',
      elementIcon: 'water_drop',
    },
    guna: {
      sattvaPct: 65,
      rajasPct: 20,
      tamasPct: 15,
      dominantHi: 'सत्त्व-प्रधान (संवेदी तरलता सहित)',
      dominantEn: 'Sattva Dominant (with emotional responsiveness)',
      elevationAdviceHi: 'भावनाओं को दबाने के स्थान पर साक्षी भाव से बहने दें और जल-सात्विकता बढ़ाएँ।',
      elevationAdviceEn: 'Allow feelings to wash through without clinging; ground in non-reactive stillness.',
    },
    antahkarana: {
      manas: {
        titleHi: 'मन (संवेदी अनुभूति)',
        titleEn: 'Manas (Sensory Processing)',
        descHi: 'अत्यंत संवेदनशील, सूक्ष्म स्पंदनों को ग्रहण करने वाला और परिवेश से शीघ्र प्रभावित।',
        descEn: 'Highly porous somatic antennae; registers ambient social tone instantaneously.',
        impulsePatternHi: 'असुरक्षा का आभास होते ही भीतर सिमटने या किसी आत्मीय संबल को तलाशने की प्रवृत्ति।',
        impulsePatternEn: 'Tendency to withdraw or seek emotional re-assurance when ambiguity is felt.',
        operatingScorePct: 96,
      },
      buddhi: {
        titleHi: 'बुद्धि (विवेक व निर्णय)',
        titleEn: 'Buddhi (Holistic Synthesis)',
        descHi: 'तर्क के बजाय अंतःप्रेरणा (intuition) और भावनात्मक संतुलन को प्राथमिकता देने वाला विवेक।',
        descEn: 'Intuitive pattern synthesis; gauges how decisions will land on human hearts.',
        decisionStyleHi: 'परिस्थितियों को समग्र रूप से देखना; दूसरों के भावनात्मक कल्याण का ध्यान रखना।',
        decisionStyleEn: 'Empathic and consensual; seeks emotional harmony alongside practical utility.',
        operatingScorePct: 76,
      },
      ahamkara: {
        titleHi: 'अहंकार (अस्मिता व पहचान)',
        titleEn: 'Ahamkara (Emotional Identity)',
        descHi: 'पहचान मुख्य रूप से रिश्तों, पारिवारिक भूमिका और दूसरों की देखभाल से बँधी होती है।',
        descEn: 'Identity grounded in belonging, domestic sanctum, and empathic resonance.',
        identityThemeHi: '“मैं प्रेम, स्नेह और आत्मीय सुरक्षा का संवाहक हूँ।”',
        identityThemeEn: '“I am safe within the embrace of unconditional caring and belonging.”',
        operatingScorePct: 70,
      },
      chitta: {
        titleHi: 'चित्त (गहन संस्कार व स्मृति)',
        titleEn: 'Chitta (Nostalgic Imprints)',
        descHi: 'बचपन की स्मृतियाँ, पारिवारिक बंधन और मातृ-तत्व से जुड़े गहरे भावनात्मक संस्कार।',
        descEn: 'Deep reservoir of past impressions, childhood nostalgia, and sensitivity to abandonment.',
        karmicSurfacingHi: 'पुरानी भावनात्मक चोटें या किसी से बिछड़ने का भय अचानक मन को घेर सकता है।',
        karmicSurfacingEn: 'Old emotional memories surface during dark moon phases; needs mindful release.',
        operatingScorePct: 90,
      },
    },
    shadow: {
      archetypeHi: 'असुरक्षित आलिंगक (The Porous Martyr / Mood Cycler)',
      archetypeEn: 'The Boundaryless Empath (Emotional Reactivity)',
      coreDistortionHi: 'दूसरों की मनोस्थिति को अपनी जिम्मेदारी मान लेना और अपनी सीमाएँ खो देना।',
      coreDistortionEn: 'Absorbing collective emotional distress; mood swings driven by external approval.',
      warningSignalsHi: [
        'भावुक होकर ऐसे वादे कर देना जो बाद में बोझ लगने लगें।',
        'अकेले रहने से घबराहट या अतीत की बातों को बार-बार सोचकर रोना।',
        'नींद में बेचैनी, जल-प्रतिधारण (water retention) या अत्यधिक मीठा खाने की ललक।',
      ],
      warningSignalsEn: [
        'Making heavy commitments purely to avoid interpersonal awkwardness.',
        'Looping over past conversations looking for imagined slights or rejection.',
        'Disturbed sleep around Ekadashi/Purnima; craving comfort foods during stress.',
      ],
      pratipakshaBhavanaHi:
        '“मन एक शांत सरोवर है; विचार व भावनाएँ केवल लहरें हैं, मैं वह अचल जल हूँ।”',
      pratipakshaBhavanaEn:
        '“My feelings are weather across the sky; I am the expansive space in which they come and go.”',
    },
    sattvavajaya: {
      psychologicalTherapyHi:
        'सत्त्वावजय चिकित्सा: भावनात्मक सीमाओं (Healthy Boundaries) का निर्माण और मन का साक्षीकरण।',
      psychologicalTherapyEn:
        'Sattvavajaya: Somatic emotional processing and conscious boundary enforcement.',
      pranayamaNameHi: 'चन्द्रभेदन व शीतली प्राणायाम',
      pranayamaNameEn: 'Chandra Bhedana & Sheetali Pranayama',
      pranayamaRatio: '४:२:६ (बायाँ पूरक ४, कुंभक २, दायाँ रेचक ६)',
      pranayamaTechniqueHi:
        'बाएँ नथुने से शीतल श्वास भरकर चित्त को शांत करें और लंबे रेचक द्वारा मानसिक उद्वेग विसर्जित करें।',
      pranayamaTechniqueEn:
        'Inhale smoothly via left nostril for 4s, pause 2s, exhale right nostril for 6s to soothe pitta/vata.',
      dailyGroundingHabitsHi: [
        'भावनात्मक उफान की स्थिति में कोई भी बड़ा वित्तीय या व्यक्तिगत निर्णय २४ घंटे टालें।',
        'रात्रि को हल्के गर्म दूध में जायफल या केसर मिलाकर लें और स्क्रीन से १ घंटा पहले दूर रहें।',
        'प्रतिदिन जल तत्व का सम्मान करते हुए शांत भाव से जल पिएँ।',
      ],
      dailyGroundingHabitsEn: [
        'Impose a strict 24-hour pause before reacting to emotionally charged messages.',
        'Take warm restorative bath or foot soak before sleep; avoid stimulating news at night.',
        'Savor water mindfully, treating hydration as an emotional cleansing ritual.',
      ],
      atmaVicharaPromptHi:
        '“क्या यह भावना मेरी अपनी प्रामाणिक अनुभूति है, या मैंने किसी अन्य का तनाव सोख लिया है?”',
      atmaVicharaPromptEn:
        '“Is this emotional ache truly my own, or have I absorbed the unexpressed anxiety of those around me?”',
      peaceMantraHi: 'ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः',
      peaceMantraTranslit: 'Om Shram Shrim Shraum Sah Chandramase Namah',
      mantraMeaningHi: 'शीतलता और शांति प्रदान करने वाले चन्द्रदेव को नमन, जो मानसिक चंचलता को शांत करते हैं।',
      mantraMeaningEn: 'Salutations to the Lunar Essence that stills the stormy waters of the human mind.',
      presidingDeityHi: 'भगवान शिव (चन्द्रमौली) एवं माता पार्वती',
      presidingDeityEn: 'Bhagavan Shiva (Chandramouli) & Mata Gauri',
    },
  },

  mars: {
    planetKey: 'mars',
    nameHi: 'मंगल (Mangal)',
    nameEn: 'Mars (Mangal)',
    archetypeHi: 'साहस, संकल्प-शक्ति, सीमा-निर्धारण व कर्मवीर',
    archetypeEn: 'Kinetic Will, Valiant Boundaries & Unwavering Drive',
    esotericTitleHi: 'बल एवं पराक्रम का स्वामी, भूमिपुत्र',
    esotericTitleEn: 'Commander of Vital Will & Courageous Force',
    karakaThemeHi: 'पराक्रम, छोटे भाई, रक्त, भूमि, तकनीकी कौशल, साहस, नेतृत्व',
    karakaThemeEn: 'Courage, vitality, firm boundaries, technical execution, physical drive',
    tattva: {
      key: 'agni',
      nameHi: 'अग्नि तत्व (तीव्र पावक)',
      nameEn: 'Agni (Kinetic Heat / Penetrating Fire)',
      manifestationHi: 'अदम्य ऊर्जा, बाधाओं को चीरने की शक्ति, तात्कालिक गतिशीलता',
      manifestationEn: 'Raw kinetic velocity, friction tolerance, and barrier demolition',
      elementIcon: 'bolt',
    },
    guna: {
      sattvaPct: 40,
      rajasPct: 50,
      tamasPct: 10,
      dominantHi: 'राजस-प्रधान (तीव्र क्रियाशीलता)',
      dominantEn: 'Rajas Dominant (High-octane kinetic impulse)',
      elevationAdviceHi: 'ऊर्जा को क्रोध या वाद-विवाद में व्यर्थ न कर रचनात्मक कर्मयोग में लगाएँ।',
      elevationAdviceEn: 'Channel excess adrenaline into rigorous discipline and boundary defense.',
    },
    antahkarana: {
      manas: {
        titleHi: 'मन (संवेदी अनुभूति)',
        titleEn: 'Manas (Action Impulse)',
        descHi: 'प्रत्यक्ष कर्म की तीव्र माँग; निष्क्रियता या विलंब होने पर तत्काल बेचैनी व आक्रामकता।',
        descEn: 'Driven by immediate action; experiences delay as an intolerable friction.',
        impulsePatternHi: 'चुनौती देखते ही पीछे हटने के बजाय आगे बढ़कर भिड़ जाने की स्वाभाविक वृत्ति।',
        impulsePatternEn: 'Instinct to lean into conflict and attack problems head-on.',
        operatingScorePct: 88,
      },
      buddhi: {
        titleHi: 'बुद्धि (रणनीतिक विवेक)',
        titleEn: 'Buddhi (Tactical Acumen)',
        descHi: 'संकट में तुरंत निर्णय लेने, प्राथमिकताओं को छाँटने और बाधाओं को हटाने वाली बुद्धि।',
        descEn: 'Crisis triage logic; excels under pressure when clarity requires fast cuts.',
        decisionStyleHi: 'स्पष्ट, बिना लाग-लपेट के सीधी बात; रणनीति को तत्काल क्रियान्वयन में बदलना।',
        decisionStyleEn: 'Blunt, candid, and swift; bridges vision into physical reality rapidly.',
        operatingScorePct: 85,
      },
      ahamkara: {
        titleHi: 'अहंकार (योद्धा अस्मिता)',
        titleEn: 'Ahamkara (The Warrior Stance)',
        descHi: 'स्वयं को रक्षक, कर्मठ और कभी हार न मानने वाले योद्धा के रूप में देखना।',
        descEn: 'Identifies with resilience, self-reliance, physical vigor, and grit.',
        identityThemeHi: '“मैं किसी भी बाधा को पार करने का सामर्थ्य रखता हूँ।”',
        identityThemeEn: '“I conquer adversity through focused discipline and fearless action.”',
        operatingScorePct: 92,
      },
      chitta: {
        titleHi: 'चित्त (गहन संस्कार व स्मृति)',
        titleEn: 'Chitta (Primal Instincts)',
        descHi: 'संघर्ष, प्रतिस्पर्धा और आत्म-रक्षा से जुड़े आदिम संस्कार जो त्वरित प्रतिक्रिया कराते हैं।',
        descEn: 'Karmic imprints of ancient battlefields, competitive urges, and survival vigilance.',
        karmicSurfacingHi: 'अकारण शत्रुता का आभास होना या किसी के सामान्य व्यवहार को चुनौती समझ लेना।',
        karmicSurfacingEn: 'Tendency to perceive routine friction as a hostile challenge.',
        operatingScorePct: 80,
      },
    },
    shadow: {
      archetypeHi: 'उग्र विध्वंसक (The Reactive Berserker)',
      archetypeEn: 'The Combative Bulldozer (Impulsive Friction)',
      coreDistortionHi: 'अधीरता में संबंधों को चोट पहुँचाना और हर मतभेद को युद्ध समझ लेना।',
      coreDistortionEn: 'Treating patience as weakness; speaking with scorched-earth finality under tension.',
      warningSignalsHi: [
        'बातचीत में टोकना, ऊँची आवाज़ में बोलना या दरवाजे पटकना।',
        'शारीरिक रूप से मांसपेशियों में अकड़न, चोट लगना या मुँह में छाले।',
        'दूसरे की राय को समझे बिना केवल अपना पक्ष सिद्ध करने पर अड़ना।',
      ],
      warningSignalsEn: [
        'Interrupting others mid-sentence; sending abrasive, unedited text replies.',
        'Clenching jaw, physical clumsiness, cutting corners causing minor accidents.',
        'Viewing compromise as personal humiliation or surrender.',
      ],
      pratipakshaBhavanaHi:
        '“सच्चा बल क्रोध में नहीं, बल्कि अपने वेग को वश में रखकर न्यायपूर्ण कर्म करने में है।”',
      pratipakshaBhavanaEn:
        '“Supreme mastery is not overpowering the opponent; it is absolute mastery over my own impulse.”',
    },
    sattvavajaya: {
      psychologicalTherapyHi:
        'सत्त्वावजय चिकित्सा: आवेग नियंत्रण (Impulse Restraint) और शारीरिक ऊर्जा का सात्विक निष्कासन।',
      psychologicalTherapyEn:
        'Sattvavajaya: Adrenaline sublimation through structured physical exertion and disciplined silence.',
      pranayamaNameHi: 'शीतकारी व नाड़ी शोधन प्राणायाम',
      pranayamaNameEn: 'Sheetkari & Nadi Shodhana (Cooling Breath)',
      pranayamaRatio: '४:४:४ (संतुलित श्वास चक्र)',
      pranayamaTechniqueHi:
        'दाँतों के पीछे से सी-सी की ध्वनि के साथ श्वास खींचकर अग्नि को शांत करें, नासिका से छोड़ें।',
      pranayamaTechniqueEn:
        'Draw breath through parted teeth with cooling sound, retain gently for 4s, exhale nostrils for 4s.',
      dailyGroundingHabitsHi: [
        'कठिन वार्तालाप से पहले ५ सेकंड का मौन विराम लें; तुरंत उत्तर न दें।',
        'प्रतिदिन पसीना बहाने वाला व्यायाम या योगासन अवश्य करें।',
        'हनुमान चालीसा का पाठ कर बल को सेवा और रक्षा में समर्पित करें।',
      ],
      dailyGroundingHabitsEn: [
        'Enforce a strict 5-second silence rule before responding in contentious debates.',
        'Engage in heavy resistance training or martial flow to vent somatic cortisol.',
        'Chant Hanuman Chalisa to transmute raw aggression into heroic devotion.',
      ],
      atmaVicharaPromptHi:
        '“क्या मेरा यह कदम वास्तव में धर्म सम्मत है, या केवल मेरा अहंकार अपनी विजय चाहता है?”',
      atmaVicharaPromptEn:
        '“Is this confrontation genuinely in service of righteousness, or is my ego merely trying to win?”',
      peaceMantraHi: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
      peaceMantraTranslit: 'Om Kram Krim Kraum Sah Bhaumaya Namah',
      mantraMeaningHi: 'साहस और ऊर्जा के अधिष्ठाता भौम (मंगल) को नमन, जो भय को परास्त कर सदकर्म की शक्ति देते हैं।',
      mantraMeaningEn: 'Salutations to the Courageous Mars that grants valor and destroys self-doubt.',
      presidingDeityHi: 'भगवान कार्तिकेय (स्कंद) एवं श्री हनुमान जी',
      presidingDeityEn: 'Bhagavan Kartikeya & Shri Hanuman Ji',
    },
  },

  mercury: {
    planetKey: 'mercury',
    nameHi: 'बुध (Budha)',
    nameEn: 'Mercury (Budha)',
    archetypeHi: 'विवेक, विश्लेषण, संवाद-कौशल व बौद्धिक चपलता',
    archetypeEn: 'Intellectual Synthesis, Eloquent Articulation & Curiosity',
    esotericTitleHi: 'बुद्धि व वाणी का कारक, विद्यापति',
    esotericTitleEn: 'Master of Discernment & The Linguistic Bridge',
    karakaThemeHi: 'बुद्धि, वाणी, व्यापार, तर्क, हास्य, लेखन, तंत्रिका तंत्र, गणित',
    karakaThemeEn: 'Intellect, communication, trade, tactical humor, nervous system, logic',
    tattva: {
      key: 'prithvi',
      nameHi: 'पृथ्वी-वायु सम्मिश्रण (व्यवहार-प्रज्ञा)',
      nameEn: 'Prithvi-Vayu (Practical Intellectual Grounding)',
      manifestationHi: 'व्यावहारिक वर्गीकरण, तीव्र संप्रेषण और विचारों को मूर्त रूप देना',
      manifestationEn: 'Taxonomic categorization, quick wit, commerce, and mental plasticity',
      elementIcon: 'psychology',
    },
    guna: {
      sattvaPct: 60,
      rajasPct: 35,
      tamasPct: 5,
      dominantHi: 'सत्त्व-राजस (जिज्ञासु विचारशीलता)',
      dominantEn: 'Sattva-Rajas (Insatiable intellectual curiosity)',
      elevationAdviceHi: 'अति-विचार (overthinking) से बचकर व्यावहारिक क्रियान्वयन पर ध्यान केंद्रित करें।',
      elevationAdviceEn: 'Curb intellectual churn by committing ideas directly onto physical paper.',
    },
    antahkarana: {
      manas: {
        titleHi: 'मन (संवेदी अनुभूति)',
        titleEn: 'Manas (Cognitive Restlessness)',
        descHi: 'लगातार नई सूचनाओं की तलाश; एकरसता या विचारहीनता से शीघ्र ऊब जाना।',
        descEn: 'Endless appetite for novel data; hypersensitive to cognitive stagnation.',
        impulsePatternHi: 'एक साथ कई विषयों को पढ़ने या कई कार्यों को एक साथ हाथ में लेने की तीव्र ललक।',
        impulsePatternEn: 'Multi-tab browsing mindset; splits attention across multiple topics.',
        operatingScorePct: 94,
      },
      buddhi: {
        titleHi: 'बुद्धि (तार्किक विश्लेषण)',
        titleEn: 'Buddhi (Analytical Synthesis)',
        descHi: 'जटिल समस्याओं को छोटे घटकों में बाँटने और स्पष्ट भाषा में समझाने की विशिष्ट क्षमता।',
        descEn: 'Exquisite taxonomy; dissects ambiguous problems into lucid, actionable rubrics.',
        decisionStyleHi: 'तथ्यों और व्यावहारिक लाभ-हानि (cost-benefit) पर आधारित संतुलित दृष्टिकोण।',
        decisionStyleEn: 'Rational, flexible, and adaptive; pivots seamlessly when new evidence arrives.',
        operatingScorePct: 96,
      },
      ahamkara: {
        titleHi: 'अहंकार (विद्वत्ता व चतुराई)',
        titleEn: 'Ahamkara (The Articulate Mind)',
        descHi: 'पहचान बुद्धि की तीव्रता, वाक-चातुर्य और समस्या-समाधान की क्षमता से जुड़ी होती है।',
        descEn: 'Pride anchored in cleverness, communicative wit, and intellectual agility.',
        identityThemeHi: '“मैं किसी भी पहेली को समझकर उसका समाधान खोज सकता हूँ।”',
        identityThemeEn: '“I understand the underlying system and can explain it simply.”',
        operatingScorePct: 78,
      },
      chitta: {
        titleHi: 'चित्त (गहन संस्कार व स्मृति)',
        titleEn: 'Chitta (Data Imprints)',
        descHi: 'पढ़ी हुई बातें, सुने हुए शब्द और संवादों की सूक्ष्म कड़ियाँ स्मृति में सजीव रहती हैं।',
        descEn: 'Vast mental library of trivia, verbal memories, and semantic associations.',
        karmicSurfacingHi: 'निर्णय लेने में असमंजस (analysis paralysis) या अत्यधिक शंका उत्पन्न होना।',
        karmicSurfacingEn: 'Tendency to spin in decision fatigue due to considering infinite micro-permutations.',
        operatingScorePct: 82,
      },
    },
    shadow: {
      archetypeHi: 'संशयवादी बौद्धिक (The Overthinking Skeptic)',
      archetypeEn: 'The Hyperactive Rationalizer (Nervous Scatter)',
      coreDistortionHi: 'भावनाओं को भी केवल तर्क से तौलना और अत्यधिक सोचने के चक्रव्यूह में फँसना।',
      coreDistortionEn: 'Treating vulnerability as a logic defect; avoiding emotional presence via witty banter.',
      warningSignalsHi: [
        'रात को सोते समय दिमाग में विचारों का पहिया लगातार घूमना।',
        'छोटे निर्णयों में भी अंतहीन विश्लेषण करना और काम को टालते रहना।',
        'बातचीत में दूसरों की व्याकरण या शब्दों की बारीकियाँ पकड़कर टोकना।',
      ],
      warningSignalsEn: [
        'Inability to quiet the mind at bedtime; looping mental rehearsals of past dialogues.',
        'Endless research rabbit holes that delay actual product delivery.',
        'Sarcastic or cynical humor used to deflect heartfelt intimacy.',
      ],
      pratipakshaBhavanaHi:
        '“ज्ञान का अंत मौन में है; जब विचार शांत होते हैं, तभी वास्तविक सत्य प्रकाशित होता है।”',
      pratipakshaBhavanaEn:
        '“Intellect is the map, not the territory; profound understanding ripens in silence.”',
    },
    sattvavajaya: {
      psychologicalTherapyHi:
        'सत्त्वावजय चिकित्सा: विचार-विश्राम (Cognitive De-cluttering) व पृथ्वी-तत्व से जुड़ना।',
      psychologicalTherapyEn:
        'Sattvavajaya: Prithvi grounding, digital noise reduction, and mental fasting.',
      pranayamaNameHi: 'भ्रामरी व अनुलोम-विलोम प्राणायाम',
      pranayamaNameEn: 'Bhramari & Anuloma-Viloma (Resonant Humming)',
      pranayamaRatio: '४:४ (धीमी, सूक्ष्म श्वास)',
      pranayamaTechniqueHi:
        'भ्रामरी की गुंजन ध्वनि द्वारा मस्तिष्क की तंत्रिकाओं को शांत करें, विचारों का वेग धीमा करें।',
      pranayamaTechniqueEn:
        'Smooth inhale, exhale with a resonant bee hum to soothe the vagus nerve and quiet mental churn.',
      dailyGroundingHabitsHi: [
        'दिन में कम से कम २ घंटे फोन और इंटरनेट से पूरी तरह दूर रहने का नियम बनाएँ।',
        'घास पर नंगे पाँव टहलें (Earthing) ताकि मस्तिष्क की अतिरिक्त विद्युत शांत हो।',
        'तुलसी पत्र का सेवन करें और विचारों को डायरी में केवल ३ बिंदुओं में संक्षेप में लिखें।',
      ],
      dailyGroundingHabitsEn: [
        'Enforce a 2-hour digital twilight window free of incoming notifications.',
        'Walk barefoot on damp grass or earth to discharge electrostatic nervous tension.',
        'Write thoughts onto physical paper in max 3 bullet points before sleeping.',
      ],
      atmaVicharaPromptHi:
        '“यदि मैं आज इस समस्या के बारे में सोचना बंद कर दूँ, तो क्या वास्तविक स्थिति बिगड़ जाएगी?”',
      atmaVicharaPromptEn:
        '“If I cease analyzing this issue for the next 12 hours, will reality truly collapse?”',
      peaceMantraHi: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
      peaceMantraTranslit: 'Om Bram Brim Braum Sah Budhaya Namah',
      mantraMeaningHi: 'बुद्धि और वाणी के स्वामी बुधदेव को नमन, जो विवेक को निर्मल और वाणी को मधुर बनाते हैं।',
      mantraMeaningEn: 'Salutations to Mercury, Lord of the intellect, who harmonizes speech and sharpens wisdom.',
      presidingDeityHi: 'भगवान श्री विष्णु एवं महासरस्वती',
      presidingDeityEn: 'Bhagavan Shri Vishnu & Devi Mahasaraswati',
    },
  },

  jupiter: {
    planetKey: 'jupiter',
    nameHi: 'गुरु / बृहस्पति (Guru)',
    nameEn: 'Jupiter (Guru)',
    archetypeHi: 'प्रज्ञा, धर्मनिष्ठा, उच्च जीवन-दृष्टि व नैतिक विस्तार',
    archetypeEn: 'Philosophical Wisdom, Dharma, Benevolence & Mentorship',
    esotericTitleHi: 'देवगुरु, ज्ञान व सत्त्व का सर्वोपरि भंडार',
    esotericTitleEn: 'Preceptor of Gods, Reservoir of Grace & Truth',
    karakaThemeHi: 'ज्ञान, धर्म, संतान, धन, गुरु, न्याय, उच्च विद्या, उदारता',
    karakaThemeEn: 'Higher wisdom, dharma, children, abundance, mentorship, moral vision',
    tattva: {
      key: 'akasha',
      nameHi: 'आकाश तत्व (अनंत विस्तार)',
      nameEn: 'Akasha (Ether / Boundless Space)',
      manifestationHi: 'उदारता, व्यापक दृष्टिकोण, श्रवण शक्ति और सबका समावेशन',
      manifestationEn: 'Expansive awareness, deep listening, magnanimity, and grace',
      elementIcon: 'all_inclusive',
    },
    guna: {
      sattvaPct: 85,
      rajasPct: 10,
      tamasPct: 5,
      dominantHi: 'विशुद्ध सत्त्व (धार्मिक विस्तार)',
      dominantEn: 'Pure Sattva (Expansive moral optimism)',
      elevationAdviceHi: 'अति-आशावाद में ज़मीनी यथार्थ न भूलें और ज्ञान को अहंकार से मुक्त रखें।',
      elevationAdviceEn: 'Anchor grand moral ideals with humble, ground-level operational rigor.',
    },
    antahkarana: {
      manas: {
        titleHi: 'मन (संवेदी अनुभूति)',
        titleEn: 'Manas (Expansive Benevolence)',
        descHi: 'सद्भावना, दूसरों के कल्याण की कामना और जीवन के अर्थ की निरंतर खोज।',
        descEn: 'Radiates good-will; constantly seeks higher purpose behind mundane occurrences.',
        impulsePatternHi: 'किसी भी विवाद में बड़े चित्र (Big Picture) को देखकर क्षमा करने की सहज प्रवृत्ति।',
        impulsePatternEn: 'Natural instinct to forgive, mentor, and re-frame conflict into educational lessons.',
        operatingScorePct: 88,
      },
      buddhi: {
        titleHi: 'बुद्धि (दार्शनिक प्रज्ञा)',
        titleEn: 'Buddhi (Dharmic Intuition)',
        descHi: 'नैतिकता, न्याय और प्राकृतिक नियमों (ऋत) के आलोक में समग्र समाधान गढ़ने वाला विवेक।',
        descEn: 'Dharmic vision; weighs decisions against generational ethics and universal equity.',
        decisionStyleHi: 'उदार, मार्गदर्शक और दीर्घकालिक लाभ को देखने वाला दृष्टिकोण।',
        decisionStyleEn: 'Mentoring and visionary; seeks win-win solutions that uplift the whole collective.',
        operatingScorePct: 98,
      },
      ahamkara: {
        titleHi: 'अहंकार (आचार्य अस्मिता)',
        titleEn: 'Ahamkara (The Wise Counselor)',
        descHi: 'पहचान ज्ञान, संस्कार और दूसरों को सही मार्ग दिखाने की भूमिका से स्थापित होती है।',
        descEn: 'Identity grounded in virtue, scholarly integrity, and spiritual stewardship.',
        identityThemeHi: '“मैं सत्य, न्याय और ज्ञान का विनम्र संवाहक हूँ।”',
        identityThemeEn: '“I serve the higher truth and nurture the seeds of wisdom in others.”',
        operatingScorePct: 72,
      },
      chitta: {
        titleHi: 'चित्त (गहन संस्कार व स्मृति)',
        titleEn: 'Chitta (Sacred Memory)',
        descHi: 'पूर्वजन्मों के धार्मिक संस्कार, गुरु-कृपा की अनुभूति और उच्च आदर्शों के प्रति निष्ठा।',
        descEn: 'Sacred samskaras of spiritual study, reverence for lineages, and devotion to truth.',
        karmicSurfacingHi: 'अति-आशावाद के कारण व्यावहारिक सावधानियों की अनदेखी कर देना।',
        karmicSurfacingEn: 'Vulnerability to blind trust or overlooking fine print out of noble optimism.',
        operatingScorePct: 86,
      },
    },
    shadow: {
      archetypeHi: 'कट्टर उपदेशक (The Dogmatic Preacher / Blind Idealist)',
      archetypeEn: 'The Self-Righteous Moralizer (Over-Expansion)',
      coreDistortionHi: 'अपने सिद्धांतों को ही एकमात्र सत्य मानना और व्यावहारिक सीमाओं की उपेक्षा करना।',
      coreDistortionEn: 'Assuming personal wisdom is infallible; promising more than operational capacity allows.',
      warningSignalsHi: [
        'दूसरों को बिना माँगे उपदेश देना और उनके व्यक्तिगत संघर्षों को सरलीकृत कर देना।',
        'वित्तीय या व्यावहारिक मामलों में अत्यधिक जोखिम ले लेना कि "सब ठीक हो जाएगा"।',
        'वजन बढ़ना, यकृत (liver) में भारीपन या आलस्य में समय गँवाना।',
      ],
      warningSignalsEn: [
        'Unsolicited moral lecturing; spiritual bypassing of valid human grievances.',
        'Over-committing resources based on abstract faith without concrete verification.',
        'Metabolic stagnation or weight gain from sedentary philosophical indulgence.',
      ],
      pratipakshaBhavanaHi:
        '“वास्तविक ज्ञान विनम्रता में फलता है; मैं किसी का शिक्षक नहीं, केवल सत्य का एक छात्र हूँ।”',
      pratipakshaBhavanaEn:
        '“True wisdom bows low like a fruit-laden tree; I am ever an humble apprentice to life.”',
    },
    sattvavajaya: {
      psychologicalTherapyHi:
        'सत्त्वावजय चिकित्सा: स्वाध्याय (Sacred Self-Study), यथार्थवादी योजना व ज्ञान-दान।',
      psychologicalTherapyEn:
        'Sattvavajaya: Systematic Svadhyaya study, grounded reality-testing, and humble charity.',
      pranayamaNameHi: 'उज्जायी व समवृत्ति प्राणायाम',
      pranayamaNameEn: 'Ujjayi & Sama Vritti (Ocean Breath)',
      pranayamaRatio: '४:४:४:४ (आकाश तत्व विस्तार)',
      pranayamaTechniqueHi:
        'कंठ से हल्की मधुर ध्वनि करते हुए श्वास लें, अंतःकरण में असीम आकाश की शांति का ध्यान करें।',
      pranayamaTechniqueEn:
        'Inhale with subtle throat resonance (ocean sound), sensing consciousness expanding like open sky.',
      dailyGroundingHabitsHi: [
        'प्रतिदिन १५ मिनट किसी उच्च दार्शनिक या आध्यात्मिक ग्रंथ का मननपूर्वक अध्ययन करें।',
        'विद्यार्थियों या जरूरतमंदों को ज्ञान, पुस्तकें या भोजन का गुप्त दान करें।',
        'बृहस्पतिवार को हल्दी या केसर का हल्का तिलक लगाएँ और गुरुजनों का स्मरण करें।',
      ],
      dailyGroundingHabitsEn: [
        'Devote 15 unhurried minutes to foundational philosophical or sacred scripture.',
        'Silently support a student, teacher, or scholar without attaching your name to the gift.',
        'Break vast philosophical visions down into concrete weekly execution checkpoints.',
      ],
      atmaVicharaPromptHi:
        '“क्या मेरा यह विश्वास वास्तव में मेरा प्रत्यक्ष अनुभव है, या केवल एक दोहराया गया सिद्धांत?”',
      atmaVicharaPromptEn:
        '“Is this conviction born of my living direct experience, or am I repeating an inherited doctrine?”',
      peaceMantraHi: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
      peaceMantraTranslit: 'Om Gram Grim Graum Sah Gurave Namah',
      mantraMeaningHi: 'अज्ञान के अंधकार को मिटाकर प्रज्ञा का प्रकाश देने वाले देवगुरु बृहस्पति को नमन।',
      mantraMeaningEn: 'Salutations to the Divine Preceptor who dispels mental darkness with the golden light of truth.',
      presidingDeityHi: 'भगवान दक्षिणामूर्ति (शिव) एवं भगवान ब्रह्मा',
      presidingDeityEn: 'Bhagavan Dakshinamurti (Shiva) & Hayagriva',
    },
  },

  venus: {
    planetKey: 'venus',
    nameHi: 'शुक्र (Shukra)',
    nameEn: 'Venus (Shukra)',
    archetypeHi: 'सौंदर्य बोध, संबंधों की मधुरता, कला व सात्विक सामंजस्य',
    archetypeEn: 'Aesthetic Refinement, Relational Grace & Devotional Beauty',
    esotericTitleHi: 'दैत्यगुरु, संजीवनी विद्या के ज्ञाता एवं कलापति',
    esotericTitleEn: 'Holder of Sanjeevani Vidya & Master of Harmony',
    karakaThemeHi: 'प्रेम, विवाह, सौंदर्य, वाहन, कला, रचनात्मकता, वीर्य/ओजस, सौहार्द',
    karakaThemeEn: 'Relational resonance, design refinement, affection, luxury, creative ojas',
    tattva: {
      key: 'jala',
      nameHi: 'जल तत्व (सूक्ष्म अमृत / ओजस्)',
      nameEn: 'Subtle Jala (Nectarine Ojas / Aesthetic Flow)',
      manifestationHi: 'माधुर्य, आकर्षण, पारस्परिक कृतज्ञता और उत्कृष्ट रचनात्मकता',
      manifestationEn: 'Sweetness, aesthetic appreciation, mutual validation, and tactile grace',
      elementIcon: 'spa',
    },
    guna: {
      sattvaPct: 60,
      rajasPct: 35,
      tamasPct: 5,
      dominantHi: 'राजस-सत्त्व (कलात्मक आनंद)',
      dominantEn: 'Rajas-Sattva (Artistic and devotional beauty)',
      elevationAdviceHi: 'भौतिक सुखों के प्रति आसक्ति को उच्चतर कला और भक्ति-रस में रूपांतरित करें।',
      elevationAdviceEn: 'Elevate sensory pleasure into elevated craftsmanship, devotion, and shared joy.',
    },
    antahkarana: {
      manas: {
        titleHi: 'मन (संवेदी अनुभूति)',
        titleEn: 'Manas (Sensory Refinement)',
        descHi: 'सौंदर्य, स्वच्छता, मधुर संगीत और स्नेहपूर्ण वातावरण में ही मन सहज और एकाग्र होता है।',
        descEn: 'Thrives in pristine, elegant surroundings; deeply disturbed by coarseness or vulgarity.',
        impulsePatternHi: 'विवाद से बचकर शांति बनाए रखने के लिए अपनी इच्छाओं को दबा लेने की प्रवृत्ति।',
        impulsePatternEn: 'Tendency to acquiesce or appease others to preserve superficial aesthetic peace.',
        operatingScorePct: 92,
      },
      buddhi: {
        titleHi: 'बुद्धि (सौंदर्यशास्त्रीय विवेक)',
        titleEn: 'Buddhi (Diplomatic Synthesis)',
        descHi: 'पारस्परिक संबंधों में सामंजस्य स्थापित करने, कलात्मक चयन और संतुलन बनाने वाली बुद्धि।',
        descEn: 'Diplomatic finesse; recognizes win-win relational geometry and exquisite taste.',
        decisionStyleHi: 'सहानुभूतिपूर्ण, सुरुचिपूर्ण और संबंधों की दीर्घकालिक गरिमा को सुरक्षित रखने वाला।',
        decisionStyleEn: 'Collaborative, graceful, and value-additive; honors emotional safety.',
        operatingScorePct: 84,
      },
      ahamkara: {
        titleHi: 'अहंकार (सौंदर्य अस्मिता)',
        titleEn: 'Ahamkara (The Refined Soul)',
        descHi: 'पहचान आकर्षण, शिष्टाचार, सुरुचि और संबंधों की मधुरता से परिभाषित होती है।',
        descEn: 'Identity expressed through elegance, generosity of spirit, and relational warmth.',
        identityThemeHi: '“मैं जीवन में सौहार्द, माधुर्य और आनंद का संचार करता हूँ।”',
        identityThemeEn: '“I cultivate sanctuary, beauty, and emotional grace wherever I walk.”',
        operatingScorePct: 75,
      },
      chitta: {
        titleHi: 'चित्त (गहन संस्कार व स्मृति)',
        titleEn: 'Chitta (Romantic Imprints)',
        descHi: 'प्रेम, उपेक्षा के भय और सौंदर्य के प्रति गहरे आकर्षण से जुड़े चित्त संस्कार।',
        descEn: 'Subconscious imprints around love, fear of rejection, and pursuit of bliss.',
        karmicSurfacingHi: 'कठिन सच्चाइयों का सामना करने के बजाय सुख-सुविधाओं या विलासिता में शरण लेना।',
        karmicSurfacingEn: 'Tendency to flee unpleasant accountability by indulging in sensory comforts.',
        operatingScorePct: 82,
      },
    },
    shadow: {
      archetypeHi: 'सुखवादी पलायनवादी (The Conflict-Avoidant Hedonist)',
      archetypeEn: 'The Passive Appeaser (Sensory Indulgence)',
      coreDistortionHi: 'कड़वी सच्चाई कहने से बचना और केवल बाहरी सुंदरता या समझौते पर टिके रहना।',
      coreDistortionEn: 'Sacrificing truth for polite approval; substituting shopping or luxury for inner work.',
      warningSignalsHi: [
        'जरूरी बातचीत को यह कहकर टालना कि "सब ठीक हो जाएगा, तनाव मत लो"।',
        'अनावश्यक विलासिता या दिखावे पर बजट से अधिक धन खर्च करना।',
        'आलस्य, काम-वासना का अतिरेक या शारीरिक श्रम से जी चुराना।',
      ],
      warningSignalsEn: [
        'Dodging crucial boundary conversations to maintain temporary domestic peace.',
        'Impulse shopping for aesthetic luxuries to soothe an underlying emotional emptiness.',
        'Passive indulgence eroding productive work routines.',
      ],
      pratipakshaBhavanaHi:
        '“सच्चा प्रेम सत्य के साथ खड़ा होता है; केवल वही संबंध शाश्वत हैं जो सत्य पर टिके हों।”',
      pratipakshaBhavanaEn:
        '“Authentic intimacy requires truthful boundaries; beauty without integrity is mere illusion.”',
    },
    sattvavajaya: {
      psychologicalTherapyHi:
        'सत्त्वावजय चिकित्सा: स्पष्ट संवाद (Honest Truth-Telling) व ओजस का सात्विक संरक्षण।',
      psychologicalTherapyEn:
        'Sattvavajaya: Assertive boundary practice and sublimating sensory energy into sacred art.',
      pranayamaNameHi: 'भ्रामरी व शीतली प्राणायाम',
      pranayamaNameEn: 'Bhramari & Sheetali (Sweet Resonant Calming)',
      pranayamaRatio: '४:४ (माधुर्य युक्त लय)',
      pranayamaTechniqueHi:
        'कोमल श्वास लेते हुए हृदय चक्र (अनाहत) पर ध्यान केंद्रित करें और प्रेमपूर्ण भाव से श्वास छोड़ें।',
      pranayamaTechniqueEn:
        'Soft inhale into heart chakra (Anahata), visualizing gentle radiant rose-gold light.',
      dailyGroundingHabitsHi: [
        'अपने कार्यस्थल और शयनकक्ष को अत्यंत स्वच्छ, सुव्यवस्थित और सुगंधित रखें।',
        'अप्रिय सत्य को भी प्रेम और स्पष्टता के साथ कहने का अभ्यास करें; टालें नहीं।',
        'सफेद सुगंधित पुष्पों या चंदन की सुगंध से मन को सात्विक पोषण दें।',
      ],
      dailyGroundingHabitsEn: [
        'Transform your workspace into an uncluttered sanctuary with clean visual lines.',
        'Speak uncomfortable truths with warmth rather than swallowing resentment.',
        'Treat your creative output as sacred devotion rather than a transactional chore.',
      ],
      atmaVicharaPromptHi:
        '“क्या मैं यह समझौता प्रेम के कारण कर रहा हूँ, या केवल टकराव के डर से?”',
      atmaVicharaPromptEn:
        '“Am I accommodating this situation out of genuine love, or merely out of cowardice toward conflict?”',
      peaceMantraHi: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
      peaceMantraTranslit: 'Om Dram Drim Draum Sah Shukraya Namah',
      mantraMeaningHi: 'सौंदर्य, प्रेम और संजीवनी शक्ति के प्रदाता शुक्रदेव को नमन, जो जीवन को आनंद से भरते हैं।',
      mantraMeaningEn: 'Salutations to Venus, preceptor of rejuvenation, who bestows refined perception and joyful love.',
      presidingDeityHi: 'माता महालक्ष्मी एवं भगवान परशुराम',
      presidingDeityEn: 'Mata Mahalakshmi & Sri Lalita Tripurasundari',
    },
  },

  saturn: {
    planetKey: 'saturn',
    nameHi: 'शनि (Shani)',
    nameEn: 'Saturn (Shani)',
    archetypeHi: 'अनुशासन, धैर्य, कर्म-शुद्धि व स्थायी संरचना निर्माण',
    archetypeEn: 'Stoic Mastery, Patient Discipline, Realism & Foundations',
    esotericTitleHi: 'कर्मफलदाता, काल एवं यथार्थ का कठोर शिक्षक',
    esotericTitleEn: 'Dispenser of Karma, Master of Time & Sacred Grit',
    karakaThemeHi: 'आयु, कर्म, अनुशासन, श्रम, वैराग्य, सेवक, न्याय, स्थायी रचनाएँ',
    karakaThemeEn: 'Longevity, karmic duty, realism, patience, structural mastery, endurance',
    tattva: {
      key: 'vayu',
      nameHi: 'वायु तत्व (शीतल, शुष्क व गहन)',
      nameEn: 'Vayu (Dry, Cool Wind of Reality)',
      manifestationHi: 'तपस्या, संकोच, यथार्थवाद, गंभीरता और गहन आत्म-परीक्षण',
      manifestationEn: 'Sobriety, realistic risk assessment, stoic endurance, and structural permanence',
      elementIcon: 'air',
    },
    guna: {
      sattvaPct: 40,
      rajasPct: 20,
      tamasPct: 40,
      dominantHi: 'तमस-सत्त्व (तपस्या व गंभीरता)',
      dominantEn: 'Tamas-Sattva (Contraction turning into diamond endurance)',
      elevationAdviceHi: 'उदासीनता और निराशा को कर्मयोग और निष्काम सेवा के माध्यम से तपाकर स्वर्ण बनाएँ।',
      elevationAdviceEn: 'Transmute chronic worry into relentless, patient micro-habits and selfless seva.',
    },
    antahkarana: {
      manas: {
        titleHi: 'मन (संवेदी अनुभूति)',
        titleEn: 'Manas (Solemn Gravity)',
        descHi: 'गंभीर, सतर्क और संभावित बाधाओं के प्रति पहले से सजग; सतही बातों से शीघ्र विरक्त।',
        descEn: 'Quiet, deliberate, vigilant; refuses to be swayed by cheap hype or empty promises.',
        impulsePatternHi: 'कठिनाइयों में घबराने के बजाय भीतर सिमटकर चुपचाप परिश्रम में जुट जाना।',
        impulsePatternEn: 'Instinct to hunker down, absorb pressure, and carry the burden without complaints.',
        operatingScorePct: 80,
      },
      buddhi: {
        titleHi: 'बुद्धि (यथार्थवादी विवेक)',
        titleEn: 'Buddhi (Cold Structural Realism)',
        descHi: 'दीर्घकालिक परिणामों, जोखिमों और नियमों को ध्यान में रखकर पक्की नींव रखने वाली बुद्धि।',
        descEn: 'Architectural realism; calculates failure modes, downside protection, and durability.',
        decisionStyleHi: 'धीमी, परखी हुई और कभी जल्दबाजी न करने वाली; स्थायित्व को प्राथमिकता देना।',
        decisionStyleEn: 'Slow, methodical, and conservative; builds systems designed to endure decades.',
        operatingScorePct: 94,
      },
      ahamkara: {
        titleHi: 'अहंकार (तपस्वी अस्मिता)',
        titleEn: 'Ahamkara (The Stoic Endurer)',
        descHi: 'पहचान सहनशक्ति, सत्यनिष्ठा, परिश्रम और कठिनाइयों से न घबराने से बनती है।',
        descEn: 'Pride in endurance, uncomplaining diligence, and holding up heavy structures.',
        identityThemeHi: '“मैं समय और परिश्रम की कसौटी पर खरा उतरकर स्थायी रचना करूँगा।”',
        identityThemeEn: '“I endure the winter to build unshakeable foundations that stand the test of time.”',
        operatingScorePct: 76,
      },
      chitta: {
        titleHi: 'चित्त (गहन संस्कार व स्मृति)',
        titleEn: 'Chitta (Ancestral Karma)',
        descHi: 'पुराने ऋण, उत्तरदायित्वों का बोझ, एकाकीपन और मृत्यु/काल की वास्तविकता का गहरा बोध।',
        descEn: 'Subconscious imprints of scarcity, heavy duty, isolation, and existential sobriety.',
        karmicSurfacingHi: 'अकारण उदासी, अकेलेपन की भावना या यह लगना कि सारा बोझ केवल मेरे ऊपर है।',
        karmicSurfacingEn: 'Dread of impending failure or feeling isolated under systemic responsibilities.',
        operatingScorePct: 88,
      },
    },
    shadow: {
      archetypeHi: 'निराशावादी एकाकी (The Cynical Hermit / Taskmaster)',
      archetypeEn: 'The Paralyzed Stoic (Chronic Melancholy)',
      coreDistortionHi: 'जीवन को केवल एक अंतहीन संघर्ष मानना और दूसरों पर अविश्वास कर स्वयं को अलग कर लेना।',
      coreDistortionEn: 'Believing joy is dangerous; harsh self-punishment and emotional stinginess.',
      warningSignalsHi: [
        'हर नई योजना में केवल कमियाँ खोजना और सकारात्मक संभावनाओं को नकारना।',
        'मित्रों व परिवार से संपर्क तोड़कर एकांत में घुटते रहना।',
        'जोड़ों में दर्द, रीढ़ में जकड़न, त्वचा का सूखापन या कब्ज की शिकायत।',
      ],
      warningSignalsEn: [
        'Assuming cynical motives in others; viewing spontaneous joy as irresponsible.',
        'Withdrawing into silent isolation and refusing to ask for collaborative help.',
        'Stiff joints, lower back ache, dry skin, and chronic exhaustion from unrelenting grind.',
      ],
      pratipakshaBhavanaHi:
        '“काल मेरा शत्रु नहीं, मित्र है; हर कठिनाई मेरे चित्त को निर्मल करने वाला दिव्य ताप है।”',
      pratipakshaBhavanaEn:
        '“Time is polishing me, not punishing me; patience reveals the diamond hidden within the coal.”',
    },
    sattvavajaya: {
      psychologicalTherapyHi:
        'सत्त्वावजय चिकित्सा: कर्म-विभाजन (Micro-Habit Pacing), सेवा (Seva) व वात-शमन।',
      psychologicalTherapyEn:
        'Sattvavajaya: Breaking colossal burdens into tiny repeatable micro-steps and voluntary seva.',
      pranayamaNameHi: 'नाड़ी शोधन व दीर्घ श्वास प्राणायाम',
      pranayamaNameEn: 'Nadi Shodhana & Deergha Swasa (Full Diaphragmatic Breath)',
      pranayamaRatio: '४:४:४ (धीमा, स्थिर व सम)',
      pranayamaTechniqueHi:
        'दोनों नथुनों से बारी-बारी शांत, धीमी श्वास लें ताकि वात की शुष्कता शांत हो और चित्त स्थिर बने।',
      pranayamaTechniqueEn:
        'Slow, measured alternate nostril breathing to warm the nervous system and clear mental chill.',
      dailyGroundingHabitsHi: [
        'विशाल लक्ष्यों को छोटे-छोटे दैनिक कार्यों में बाँटें; एक दिन में एक ही पत्थर जोड़ें।',
        'प्रतिदिन तिल के तेल की हल्की मालिश (अभ्यंग) करें और गर्म, सात्विक भोजन लें।',
        'शनिवार को वृद्धों, श्रमिकों या दिव्यांगों की निस्वार्थ सेवा या सहायता करें।',
      ],
      dailyGroundingHabitsEn: [
        'Deconstruct massive mountain goals into 3 non-negotiable daily micro-tasks.',
        'Practice warm sesame oil self-massage (Abhyanga) to counteract vata dryness and stiffness.',
        'Perform unconditional, unpublicized service for elders, sanitation workers, or laborers.',
      ],
      atmaVicharaPromptHi:
        '“क्या मैं यह भार वास्तव में उठाना चाहता हूँ, या केवल स्वयं को कष्ट देकर संतुष्ट हो रहा हूँ?”',
      atmaVicharaPromptEn:
        '“Is this heavy burden truly mine to carry, or am I wearing martyrdom as an ego identity?”',
      peaceMantraHi: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
      peaceMantraTranslit: 'Om Pram Prim Praum Sah Shanaishcharaya Namah',
      mantraMeaningHi: 'कर्म के न्यायदाता और धैर्य के स्वामी शनिदेव को नमन, जो तपस्या द्वारा आत्मा को शुद्ध करते हैं।',
      mantraMeaningEn: 'Salutations to Saturn, Lord of justice and time, who purifies the soul through patient endurance.',
      presidingDeityHi: 'भगवान यमराज, श्री हनुमान जी एवं भगवान शिव',
      presidingDeityEn: 'Bhagavan Shiva (Mahakala) & Shri Hanuman Ji',
    },
  },

  rahu: {
    planetKey: 'rahu',
    nameHi: 'राहु (Rahu)',
    nameEn: 'Rahu (North Node)',
    archetypeHi: 'नवीन क्षितिज, अपरंपरागत प्रयोग व तीव्र रूपांतरण',
    archetypeEn: 'Unorthodox Innovation, Frontier Ambition & Disruption',
    esotericTitleHi: 'छायाग्रह, माया का जाल एवं भविष्योन्मुखी चेतना',
    esotericTitleEn: 'The Shadow Weaver & Catalyst of Evolutionary Leaps',
    karakaThemeHi: 'विदेशी संबंध, अनुसंधान, प्रौद्योगिकी, महत्वाकांक्षा, भ्रम, अपरंपरा',
    karakaThemeEn: 'Technological disruption, unconventional frontiers, future hunger, ambition',
    tattva: {
      key: 'vayu',
      nameHi: 'छाया-वायु तत्व (विद्युत-तरंगीय ऊर्जा)',
      nameEn: 'Shadow-Vayu (Electromagnetic Field of Maya)',
      manifestationHi: 'तीव्र कल्पनाशीलता, लीक से हटकर सोचना, वैश्विक दृष्टि और आकर्षण',
      manifestationEn: 'Lateral thinking, out-of-the-box leaps, technical mastery, and magnetic focus',
      elementIcon: 'radar',
    },
    guna: {
      sattvaPct: 30,
      rajasPct: 60,
      tamasPct: 10,
      dominantHi: 'अति-राजस (तीव्र तृष्णा व अन्वेषण)',
      dominantEn: 'Hyper-Rajasic (Fierce appetite for worldly breakthroughs)',
      elevationAdviceHi: 'महत्वाकांक्षा को अहंकार के स्थान पर मानवता के लिए नवीन तकनीक व शोध में लगाएँ।',
      elevationAdviceEn: 'Anchor hungry futuristic vision with strict physical routine and fact verification.',
    },
    antahkarana: {
      manas: {
        titleHi: 'मन (संवेदी अनुभूति)',
        titleEn: 'Manas (Future-Hungry Restlessness)',
        descHi: 'भविष्य की संभावनाओं, अज्ञात विषयों और विदेशी/आधुनिक तकनीकों के प्रति अत्यधिक आकर्षण।',
        descEn: 'Intensely hungry for the future; easily mesmerized by cutting-edge innovations and frontiers.',
        impulsePatternHi: 'स्थापित नियमों को तोड़ने और पारंपरिक सीमाओं से बाहर जाकर प्रयोग करने की उत्कंठा।',
        impulsePatternEn: 'Urge to discard conventions, test unorthodox hypotheses, and seize sudden leaps.',
        operatingScorePct: 95,
      },
      buddhi: {
        titleHi: 'बुद्धि (अपरंपरागत मेधा)',
        titleEn: 'Buddhi (Lateral Maverick Genius)',
        descHi: 'प्रणालियों की कमियों को तुरंत भांपने, शॉर्टकट खोजने और गैर-पारंपरिक समाधान रचने की मेधा।',
        descEn: 'Disruptive lateral genius; spots systemic loopholes and combines disparate ideas brilliantly.',
        decisionStyleHi: 'साहसी, अप्रत्याशित और जोखिम से न डरने वाली; पुरानी परंपराओं को चुनौती देना।',
        decisionStyleEn: 'Audacious, non-linear, and bold; thrives in complex ambiguity and technological pivots.',
        operatingScorePct: 90,
      },
      ahamkara: {
        titleHi: 'अहंकार (विद्रोही अन्वेषक)',
        titleEn: 'Ahamkara (The Frontier Pioneer)',
        descHi: 'पहचान विशिष्टता, दुनिया से अलग होने और सामान्य भीड़ से ऊपर उठने की चाह से बनती है।',
        descEn: 'Pride in standing outside the herd, being misunderstood, or ahead of one’s time.',
        identityThemeHi: '“मैं उन सीमाओं को पार करूँगा जहाँ तक कोई नहीं पहुँचा।”',
        identityThemeEn: '“I pioneer uncharted territories and transcend traditional limitations.”',
        operatingScorePct: 88,
      },
      chitta: {
        titleHi: 'चित्त (गहन संस्कार व स्मृति)',
        titleEn: 'Chitta (Unfulfilled Worldly Desires)',
        descHi: 'अतृप्त सांसारिक आकांक्षाएँ, मायावी भ्रम, अचानक भय और इम्पोस्टर सिंड्रोम के संस्कार।',
        descEn: 'Deep karmic cravings for worldly impact; underlying terror of being exposed as an imposter.',
        karmicSurfacingHi: 'अचानक बहुत कुछ पाने की होड़ या भ्रामक आशंकाओं से रातों की नींद उड़ जाना।',
        karmicSurfacingEn: 'Intense FOMO (fear of missing out), manic hyperfocus followed by sudden paranoia.',
        operatingScorePct: 85,
      },
    },
    shadow: {
      archetypeHi: 'मायावी भ्रमित (The Obsessive Illusionist / Mirage Chaser)',
      archetypeEn: 'The Obsessive Hustler (Paranoid Overdrive)',
      coreDistortionHi: 'शॉर्टकट के फेर में पड़ना, असत्य को सच मान लेना और अवास्तविक आकांक्षाओं में जलना।',
      coreDistortionEn: 'Chasing shiny mirages; severe digital addiction and paranoia toward colleagues.',
      warningSignalsHi: [
        'रात को देर तक स्क्रीन पर सूचनाओं को खंगालना (Doom-scrolling) और अनियमित दिनचर्या।',
        'यथार्थवादी तथ्यों की अनदेखी कर किसी भ्रामक विचार पर सारा धन या समय लगा देना।',
        'अकारण घबराहट (anxiety), अनिद्रा या यह संदेह कि कोई मेरे विरुद्ध षड्यंत्र कर रहा है।',
      ],
      warningSignalsEn: [
        'Late-night doom-scrolling, fragmented sleep, and compulsive checking of metrics.',
        'Abandoning proven execution paths for speculative, unverified moonshots.',
        'Sudden waves of existential anxiety and irrational suspicions of betrayal.',
      ],
      pratipakshaBhavanaHi:
        '“माया केवल एक दर्पण है; मुझे बाहर कुछ नहीं जीतना है, आंतरिक शांति ही मेरा वास्तविक लक्ष्य है।”',
      pratipakshaBhavanaEn:
        '“Desire is a receding horizon; the fulfillment I seek is already here in this grounded breath.”',
    },
    sattvavajaya: {
      psychologicalTherapyHi:
        'सत्त्वावजय चिकित्सा: यथार्थ-परीक्षण (Reality-Checking), दिनचर्या की स्थिरता व पृथ्वी-स्पर्श।',
      psychologicalTherapyEn:
        'Sattvavajaya: Grounded sanity-checking with trusted elders, digital fasts, and strict circadian discipline.',
      pranayamaNameHi: 'नाड़ी शोधन व भ्रामरी प्राणायाम',
      pranayamaNameEn: 'Nadi Shodhana with Mula Bandha (Root Grounding)',
      pranayamaRatio: '४:४:४ (स्थिर व नियंत्रित गति)',
      pranayamaTechniqueHi:
        'श्वास को नाभि और मूलाधार तक गहराई से उतारें, ताकि मस्तिष्क में चढ़ी वायु शांत होकर ज़मीन से जुड़े।',
      pranayamaTechniqueEn:
        'Draw breath all the way down into the pelvic bowl/root chakra, anchoring floating mental static.',
      dailyGroundingHabitsHi: [
        'सोने से कम से कम १ घंटा पहले सभी डिजिटल उपकरणों को बंद कर दें।',
        'नियमित समय पर सोएँ और जागें; दिनचर्या की अनियमितता राहु के भ्रम को बढ़ाती है।',
        'नंगे पाँव ज़मीन पर चलें और माँ दुर्गा के मंत्र का शांत मन से जप करें।',
      ],
      dailyGroundingHabitsEn: [
        'Strict curfew on all digital screens at least 60 minutes before bed.',
        'Lock in a non-negotiable sleep schedule; circadian rhythm is Rahu’s ultimate stabilizer.',
        'Run speculative leaps past a grounded, pragmatic mentor before signing or committing.',
      ],
      atmaVicharaPromptHi:
        '“क्या यह नई महत्वाकांक्षा मेरी आत्मा की पुकार है, या केवल दूसरों को प्रभावित करने का एक मुखौटा?”',
      atmaVicharaPromptEn:
        '“Is this intense hunger born of my authentic dharma, or am I chasing a mirage to outrun my fear?”',
      peaceMantraHi: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः',
      peaceMantraTranslit: 'Om Bhram Bhrim Bhraum Sah Rahave Namah',
      mantraMeaningHi: 'माया के आवरण को हटाकर अंतर्दृष्टि देने वाले राहुदेव को नमन, जो भ्रम को शांत करते हैं।',
      mantraMeaningEn: 'Salutations to Rahu, dispeller of illusions, who turns worldly ambition into spiritual illumination.',
      presidingDeityHi: 'माता दुर्गा एवं भगवान भैरव',
      presidingDeityEn: 'Mata Durga & Bhagavan Bhairava',
    },
  },

  ketu: {
    planetKey: 'ketu',
    nameHi: 'केतु (Ketu)',
    nameEn: 'Ketu (South Node)',
    archetypeHi: 'अंतर्मुखी चिंतन, वैराग्य, अनासक्ति व सूक्ष्म बोध',
    archetypeEn: 'Contemplative Stillness, Detachment & Esoteric Insight',
    esotericTitleHi: 'मोक्षकारक, ध्वजा एवं सूक्ष्म आध्यात्मिक प्रज्ञा',
    esotericTitleEn: 'Harbinger of Moksha & Piercer of Worldly Pretense',
    karakaThemeHi: 'मोक्ष, वैराग्य, सूक्ष्म विद्या, आत्म-साक्षात्कार, एकांत, शून्यता',
    karakaThemeEn: 'Spiritual liberation, non-attachment, root simplicity, quiet focus, intuition',
    tattva: {
      key: 'agni',
      nameHi: 'सूक्ष्म अग्नि (कैवल्य पावक)',
      nameEn: 'Subtle Agni (The Fire of Transcendence)',
      manifestationHi: 'अनासक्ति, ढोंग से तीव्र विरक्ति, सूक्ष्म अंतर्ज्ञान और मौन',
      manifestationEn: 'Essentialism, piercing hypocrisy, spiritual discernment, and quietude',
      elementIcon: 'self_improvement',
    },
    guna: {
      sattvaPct: 75,
      rajasPct: 5,
      tamasPct: 20,
      dominantHi: 'सत्त्व-तमस (अंतर्मुखी संन्यास)',
      dominantEn: 'Sattva-Tamas (Quiet introspection and radical simplicity)',
      elevationAdviceHi: 'सांसारिक विरक्ति को पलायन न बनाकर समाज में रहते हुए साक्षी भाव से कर्म करें।',
      elevationAdviceEn: 'Do not confuse spiritual detachment with apathy; participate in duty as selfless play.',
    },
    antahkarana: {
      manas: {
        titleHi: 'मन (संवेदी अनुभूति)',
        titleEn: 'Manas (Detached Indifference)',
        descHi: 'सतही कोलाहल, सामाजिक दिखावे और व्यर्थ की बातचीत से तुरंत दूर हटने की तीव्र इच्छा।',
        descEn: 'Instinctively allergic to shallow small-talk and social posturing; craves pure silence.',
        impulsePatternHi: 'जब कोई संबंध या काम अपनी सार्थकता खो दे, तो चुपचाप वहाँ से अलग हो जाने की वृत्ति।',
        impulsePatternEn: 'Tendency to abruptly cut cords or withdraw when authenticity feels compromised.',
        operatingScorePct: 70,
      },
      buddhi: {
        titleHi: 'बुद्धि (सूक्ष्म प्रज्ञा)',
        titleEn: 'Buddhi (Esoteric Perception)',
        descHi: 'दिखाई देने वाले रूपों के पीछे छिपे सत्य को एक नज़र में पहचान लेने वाली सूक्ष्म बुद्धि।',
        descEn: 'Piercing intuition; sees through facade and recognizes the hollow nature of ego vanity.',
        decisionStyleHi: 'अति-सरल, अनावश्यक विवरणों को छाँटने वाली और मूल तत्व पर सीधी चोट करने वाली।',
        decisionStyleEn: 'Radical essentialism; ruthlessly prunes non-essential bloat down to pure truth.',
        operatingScorePct: 92,
      },
      ahamkara: {
        titleHi: 'अहंकार (शून्य अस्मिता)',
        titleEn: 'Ahamkara (The Dissolving Persona)',
        descHi: 'अहंकार का क्षय; स्वयं को कोई विशेष व्यक्ति सिद्ध करने की इच्छा का शांत हो जाना।',
        descEn: 'Dissolution of personal vanity; indifferent to worldly titles, awards, and applause.',
        identityThemeHi: '“मैं केवल एक साक्षी हूँ; यह संसार आत्मा का एक अस्थायी खेल है।”',
        identityThemeEn: '“I am the unmoving awareness behind the drama of worldly roles.”',
        operatingScorePct: 55,
      },
      chitta: {
        titleHi: 'चित्त (गहन संस्कार व स्मृति)',
        titleEn: 'Chitta (Past-Life Transcendence)',
        descHi: 'पूर्वजन्मों की सिद्धियाँ, एकांत साधना के गहरे संस्कार और भौतिक बंधनों से मुक्ति की ललक।',
        descEn: 'Deep karmic memory of past spiritual disciplines; latent craving for ultimate liberation.',
        karmicSurfacingHi: 'अचानक सांसारिक कार्यों से मन उचटना या अपनों के बीच भी स्वयं को अजनबी पाना।',
        karmicSurfacingEn: 'Sudden feelings of alienation or questioning the point of all ambition.',
        operatingScorePct: 94,
      },
    },
    shadow: {
      archetypeHi: 'निराशावादी विरक्त (The Disconnected Nihilist / Apathetic Ghost)',
      archetypeEn: 'The Silent Abandoner (Spiritual Nihilism)',
      coreDistortionHi: 'अनासक्ति के नाम पर कर्तव्यों से मुँह मोड़ना और अपनों की भावनाओं की उपेक्षा करना।',
      coreDistortionEn: 'Using spirituality as an excuse to neglect practical duties or emotional presence.',
      warningSignalsHi: [
        'बिना किसी कारण अचानक फोन उठाना बंद कर देना या लोगों से संपर्क काट लेना।',
        'स्वास्थ्य, भोजन या आर्थिक दायित्वों की यह कहकर अनदेखी करना कि "सब माया है"।',
        'शरीर में ऊर्जा की कमी, पैरों में सुन्नता या सिर के पिछले हिस्से में भारीपन।',
      ],
      warningSignalsEn: [
        'Ghosting collaborators or loved ones without explanation under the guise of "needing space".',
        'Neglecting health, taxes, or domestic duties with cynical spiritual bypassing.',
        'Somatic dissociation, numbness in extremities, or pervasive sluggish apathy.',
      ],
      pratipakshaBhavanaHi:
        '“वैराग्य का अर्थ जीवन से भागना नहीं, बल्कि बिना चिपके प्रेम से कर्म करना है।”',
      pratipakshaBhavanaEn:
        '“True detachment is not cold indifference; it is unconditional love without grasping.”',
    },
    sattvavajaya: {
      psychologicalTherapyHi:
        'सत्त्वावजय चिकित्सा: निष्काम कर्म (Selfless Action), सौम्य संवाद व ध्यान-विश्राम।',
      psychologicalTherapyEn:
        'Sattvavajaya: Gentle relational re-entry, selfless practical duty, and grounding silence.',
      pranayamaNameHi: 'सोऽहम् ध्यान व पूर्ण श्वसन',
      pranayamaNameEn: 'So-Hum Breath Awareness & Heart Centering',
      pranayamaRatio: 'सहज, स्वाभाविक श्वास',
      pranayamaTechniqueHi:
        'श्वास लेते हुए "सो" और छोड़ते हुए "हम्" का मानसिक उच्चारण कर साक्षी भाव में स्थित रहें।',
      pranayamaTechniqueEn:
        'Effortless mental resonance: "So" on natural inhale, "Hum" on natural exhale, abiding as observer.',
      dailyGroundingHabitsHi: [
        'प्रतिदिन १० मिनट मौन ध्यान करें, पर एकांत में जाने से पहले अपनों को प्रेम से सूचित करें।',
        'दैनिक छोटे व्यावहारिक दायित्वों को ईश्वर-पूजा मानकर पूरे ध्यान से पूरा करें।',
        'भगवान श्री गणेश का स्मरण करें जो सभी विघ्नों का नाश कर बुद्धि को स्थिरता देते हैं।',
      ],
      dailyGroundingHabitsEn: [
        'Reserve 10 minutes for silent witness meditation, but gently notify partners before unplugging.',
        'Treat humble daily chores (washing dishes, filing papers) as sacred grounding rituals.',
        'Cultivate warm, embodied presence rather than floating into intellectual detachment.',
      ],
      atmaVicharaPromptHi:
        '“क्या मेरी यह विरक्ति वास्तविक शांति है, या किसी छिपी हुई चोट से बचने का प्रयास?”',
      atmaVicharaPromptEn:
        '“Is my withdrawal a genuine ripening of peace, or am I hiding from vulnerability?”',
      peaceMantraHi: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः',
      peaceMantraTranslit: 'Om Sram Srim Sraum Sah Ketave Namah',
      mantraMeaningHi: 'मोक्ष और आत्म-ज्ञान के प्रदाता केतुदेव को नमन, जो चित्त के बंधनों को काटते हैं।',
      mantraMeaningEn: 'Salutations to Ketu, harbinger of liberation, who dissolves the knot of ego identity.',
      presidingDeityHi: 'भगवान श्री गणेश एवं मत्स्य अवतार',
      presidingDeityEn: 'Bhagavan Shri Ganesha & Matsya Avatar',
    },
  },
};

export interface ComprehensiveDashaAnalysis {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  mahaPlanet: DeepDashaPlanetProfile;
  antarPlanet: DeepDashaPlanetProfile;
  guidance: ReturnType<typeof buildDashaBhuktiGuidance>;
  mahaNatal?: KundaliPlanetPosition;
  antarNatal?: KundaliPlanetPosition;
  mahaHouseTitleHi: string;
  mahaHouseTitleEn: string;
  mahaHouseDomainHi: string;
  mahaHouseDomainEn: string;
  dignityImpactHi: string;
  dignityImpactEn: string;
  interplaySynthesisHi: string;
  interplaySynthesisEn: string;
  compositeGuna: {
    sattvaPct: number;
    rajasPct: number;
    tamasPct: number;
  };
}

export const HOUSE_THEMES: Record<
  number,
  {
    nameHi: string;
    nameEn: string;
    domainHi: string;
    domainEn: string;
    psychologicalFocusHi: string;
    psychologicalFocusEn: string;
  }
> = {
  1: {
    nameHi: 'प्रथम भाव (तनु / लग्न)',
    nameEn: '1st House (Tanu / Lagna)',
    domainHi: 'आत्म-पहचान, व्यक्तिगत ऊर्जा और जीवन दिशा',
    domainEn: 'Core identity, vitality, personal agency and self-concept',
    psychologicalFocusHi:
      'यह काल आपकी व्यक्तिगत अस्मिता, शारीरिक ऊर्जा और नए आत्म-विश्वास को जाग्रत करता है। दुनिया आपको किस रूप में देखे, यह आपके प्रत्यक्ष आचरण पर निर्भर करेगा।',
    psychologicalFocusEn:
      'This period pivots heavily around self-definition, personal vitality, and leadership posture. You are actively rewiring your primary life trajectory.',
  },
  2: {
    nameHi: 'द्वितीय भाव (धन / कुटुम्ब)',
    nameEn: '2nd House (Dhana / Kutumba)',
    domainHi: 'आत्म-सम्मान, वाणी, पारिवारिक मूल्य और संसाधन सुरक्षा',
    domainEn: 'Self-worth, authentic speech, family lineage, and resource security',
    psychologicalFocusHi:
      'वाणी का प्रभाव, पारिवारिक उत्तरदायित्व और अपनी योग्यता के मूल्यबोध (Self-worth) पर मनोवैज्ञानिक ध्यान केंद्रित रहता है।',
    psychologicalFocusEn:
      'Deep focus on authentic articulation, family roots, financial autonomy, and inner feelings of deserving abundance.',
  },
  3: {
    nameHi: 'तृतीय भाव (सहज / पराक्रम)',
    nameEn: '3rd House (Sahaja / Parakrama)',
    domainHi: 'साहस, मानसिक गति, संप्रेषण और नए उपक्रम',
    domainEn: 'Courage, cognitive velocity, communication, and proactive initiative',
    psychologicalFocusHi:
      'निर्णायक पहल करने, नई दक्षताओं को सीखने और अपनी सीमाओं को साहसपूर्वक आगे बढ़ाने की मानसिक ऊर्जा मिलती है।',
    psychologicalFocusEn:
      'High cognitive velocity, proactive risk-taking, and desire to master new communicative and technical crafts.',
  },
  4: {
    nameHi: 'चतुर्थ भाव (सुख / मातृ)',
    nameEn: '4th House (Sukha / Matru)',
    domainHi: 'आंतरिक सुख, भावनात्मक आधार, मातृत्व और मानसिक शांति',
    domainEn: 'Emotional sanctuary, inner peace, home, and psychological rooting',
    psychologicalFocusHi:
      'बाहरी भागदौड़ के स्थान पर आंतरिक शांति, पारिवारिक सौहार्द और अपने भावनात्मक आधार को सुदृढ़ करने की तीव्र आवश्यकता अनुभव होती है।',
    psychologicalFocusEn:
      'Strong somatic drive for psychological safety, emotional grounding, home sanctuary, and restorative peace.',
  },
  5: {
    nameHi: 'पंचम भाव (बुद्धि / सुत)',
    nameEn: '5th House (Buddhi / Suta)',
    domainHi: 'सृजनात्मक प्रज्ञा, मौलिक विचार, संतान और आनंदमय अंतर्ज्ञान',
    domainEn: 'Creative intellect, intuitive joy, expressive spark, and discipleship',
    psychologicalFocusHi:
      'मौलिक चिंतन, रचनात्मक परियोजनाओं और अपनी बुद्धि द्वारा समाधान गढ़ने का स्वर्णिम अवसर मिलता है।',
    psychologicalFocusEn:
      'Elevated creative inspiration, joyful intellectual flow, speculative discernment, and authentic self-expression.',
  },
  6: {
    nameHi: 'षष्ठ भाव (रिपु / रोग)',
    nameEn: '6th House (Ripu / Roga)',
    domainHi: 'चुनौती समाधान, अनुशासित कर्मयोग और दैनिक जीवन की शुद्धि',
    domainEn: 'Problem resolution, daily discipline, crisis triage, and resilience',
    psychologicalFocusHi:
      'बाधाओं का सामना करने, दिनचर्या को अनुशासित करने और लंबित विवादों को समाप्त करने का मनोवैज्ञानिक दबाव व सामर्थ्य।',
    psychologicalFocusEn:
      'Rigorous focus on daily operational habits, resolving chronic friction, health refinement, and stoic problem-solving.',
  },
  7: {
    nameHi: 'सप्तम भाव (जाया / कलत्र)',
    nameEn: '7th House (Jaya / Kalatra)',
    domainHi: 'पारस्परिक सामंजस्य, सहयोगात्मक समझ और संबंधों का दर्पण',
    domainEn: 'Interpersonal mirrors, partnership dynamics, empathy, and contracts',
    psychologicalFocusHi:
      'दूसरों के साथ संवाद, साझेदारी की मर्यादा और संबंधों के माध्यम से अपने स्वयं के छाया-पक्षों को समझने का समय।',
    psychologicalFocusEn:
      'Partnerships act as active psychological mirrors; learning diplomatic balance and emotional reciprocity.',
  },
  8: {
    nameHi: 'अष्टम भाव (रंध्र / आयु)',
    nameEn: '8th House (Randhra / Ayur)',
    domainHi: 'मनोवैज्ञानिक रूपांतरण, गुप्त सत्य और गहन आंतरिक अन्वेषण',
    domainEn: 'Psychological alchemy, shadow integration, regeneration, and depth truth',
    psychologicalFocusHi:
      'गहन मानसिक मंथन, पुराने भय का विसर्जन और जीवन के गूढ़ सत्यों को समझकर पुनर्जन्म जैसी आंतरिक चेतना पाना।',
    psychologicalFocusEn:
      'Profound psychological alchemy; confronting repressed shadow material, unearthing hidden reserves of resilience.',
  },
  9: {
    nameHi: 'नवम भाव (धर्म / भाग्य)',
    nameEn: '9th House (Dharma / Bhagya)',
    domainHi: 'उच्च जीवन-दृष्टि, मूल्य-आधारित सोच, गुरु-मार्गदर्शन व ज्ञान',
    domainEn: 'Guiding worldview, ethical purpose, mentorship, and spiritual expansion',
    psychologicalFocusHi:
      'संकीर्ण सीमाओं से बाहर निकलकर उच्च नैतिक सिद्धांतों, धार्मिक मूल्यों और गुरु के मार्गदर्शन में जीवन को दिशा देना।',
    psychologicalFocusEn:
      'Expansive search for meaning, philosophical worldview shifts, high ethics, and fortunate synchronicity.',
  },
  10: {
    nameHi: 'दशम भाव (कर्म / राज्य)',
    nameEn: '10th House (Karma / Rajya)',
    domainHi: 'सामाजिक उत्तरदायित्व, नेतृत्व, कार्य-प्रतिष्ठा और लक्ष्य-निष्ठा',
    domainEn: 'Vocation, public accountability, leadership, and purposeful authority',
    psychologicalFocusHi:
      'समाज में अपने स्थान, कार्यक्षेत्र में प्रतिष्ठा और बड़े दायित्वों को संभालने की प्रबल आकांक्षा व उत्तरदायित्व।',
    psychologicalFocusEn:
      'Peak vocational drive, public accountability, desire to build an enduring legacy, and executive presence.',
  },
  11: {
    nameHi: 'एकादश भाव (लाभ / आय)',
    nameEn: '11th House (Labha / Aaya)',
    domainHi: 'दीर्घकालिक आकांक्षाएँ, मित्र-सद्भाव और सामूहिक प्रभाव',
    domainEn: 'Aspirational horizon, collective ideals, community gains, and network impact',
    psychologicalFocusHi:
      'बड़े सामूहिक लक्ष्यों, समान विचारधारा वाले मित्रों के सहयोग और दीर्घकालिक सपनों को साकार करने की प्रेरणा।',
    psychologicalFocusEn:
      'Expansion into community networks, collaborative achievements, future visioning, and realizing cherished goals.',
  },
  12: {
    nameHi: 'द्वादश भाव (व्यय / मोक्ष)',
    nameEn: '12th House (Vyaya / Moksha)',
    domainHi: 'अचेतन मन का विश्राम, आध्यात्मिक समर्पण और एकांत चिंतन',
    domainEn: 'Subconscious release, spiritual recharge, foreign horizons, and stillness',
    psychologicalFocusHi:
      'सांसारिक दौड़ से हटकर एकांत, ध्यान और पुराने बंधनों को विसर्जित कर मन को विश्राम देने की गहरी आवश्यकता।',
    psychologicalFocusEn:
      'Deep call for quiet sanctuary, subconscious healing, meditation, and letting go of outdated ego attachments.',
  },
};

function buildComprehensiveDashaAnalysisCore(
  dasha: VimshottariResult,
  kundali?: KundaliData
): ComprehensiveDashaAnalysis {
  const mahaKey = dasha.activeMahadasha.planet.key;
  const antarKey = dasha.activeAntardasha.planet.key;

  const mahaPlanet = DEEP_DASHA_PLANET_PROFILES[mahaKey];
  const antarPlanet = DEEP_DASHA_PLANET_PROFILES[antarKey];

  const guidance = buildDashaBhuktiGuidance(
    dasha.activeMahadasha.planet,
    dasha.activeAntardasha.planet
  );

  const mahaNatal = kundali?.planets.find((p) => p.key === mahaKey);
  const antarNatal = kundali?.planets.find((p) => p.key === antarKey);

  const mahaHouseInfo = mahaNatal ? HOUSE_THEMES[mahaNatal.house] : null;

  const mahaHouseTitleHi = mahaHouseInfo?.nameHi ?? 'जन्म भाव प्रभाव';
  const mahaHouseTitleEn = mahaHouseInfo?.nameEn ?? 'Natal House Influence';
  const mahaHouseDomainHi = mahaHouseInfo?.domainHi ?? 'व्यक्तिगत चेतना';
  const mahaHouseDomainEn = mahaHouseInfo?.domainEn ?? 'Personal Consciousness';

  // Dignity impact text
  let dignityImpactHi = 'ग्रह की सामान्य स्थिति संतुलित चेतना देती है।';
  let dignityImpactEn = 'Planetary placement maintains balanced cognitive resilience.';

  if (mahaNatal) {
    switch (mahaNatal.dignity) {
      case 'exalted':
        dignityImpactHi = `${mahaNatal.nameHi} आपकी जन्म कुंडली में उच्च (Exalted) राशि में स्थित होकर असाधारण मानसिक स्थिरता, स्पष्टता और आत्म-विश्वास प्रदान करते हैं।`;
        dignityImpactEn = `${mahaPlanet.nameEn} sits in its exalted sign in your birth chart, providing peak psychological resilience, natural sovereignty, and unwavering clarity.`;
        break;
      case 'own':
        dignityImpactHi = `${mahaNatal.nameHi} स्वराशि में होकर अपने नैसर्गिक गुणों को पूर्ण प्रामाणिकता और निर्भीकता से व्यक्त करते हैं।`;
        dignityImpactEn = `${mahaPlanet.nameEn} occupies its own sign, granting authentic self-expression, grounded integrity, and high stress tolerance.`;
        break;
      case 'friend':
        dignityImpactHi = `${mahaNatal.nameHi} मित्र राशि में होकर सहज सहयोग, अनुकूलता और सात्विक सोच को बढ़ावा देते हैं।`;
        dignityImpactEn = `${mahaPlanet.nameEn} rests in a friendly sign, facilitating cooperative rapport, adaptable discernment, and smooth execution.`;
        break;
      case 'debilitated':
        dignityImpactHi = `${mahaNatal.nameHi} नीच (Debilitated) राशि में होकर भीतर असुरक्षा या आत्म-संदेह की लहरें ला सकते हैं, जिसे सत्त्वावजय साधना से शुद्ध किया जा सकता है।`;
        dignityImpactEn = `${mahaPlanet.nameEn} is in its sign of debilitation, which can trigger vulnerability, self-doubt, or boundary fatigue requiring proactive grounding.`;
        break;
      case 'enemy':
        dignityImpactHi = `${mahaNatal.nameHi} शत्रु राशि में होने से मानसिक संघर्ष व अतिरिक्त परिश्रम की आवश्यकता का संकेत देते हैं।`;
        dignityImpactEn = `${mahaPlanet.nameEn} sits in an inimical sign, suggesting internal friction that is best transmuted through structured discipline.`;
        break;
      default:
        dignityImpactHi = `${mahaNatal.nameHi} सम राशि में स्थित होकर सामान्य व संतुलित प्रभाव देते हैं।`;
        dignityImpactEn = `${mahaPlanet.nameEn} occupies a neutral sign, offering steady and measured cognitive guidance.`;
        break;
    }
  }

  // Interplay synthesis text
  const isSwabhukti = mahaKey === antarKey;
  let interplaySynthesisHi = '';
  let interplaySynthesisEn = '';

  if (isSwabhukti) {
    interplaySynthesisHi = `वर्तमान में आप ${mahaPlanet.nameHi} की स्व-अन्तर्दशा (Swabhukti) में हैं। इसका अर्थ है कि ${mahaPlanet.archetypeHi} का प्रभाव अपने विशुद्ध रूप में काम कर रहा है। बाहरी विक्षेप कम होकर मन सीधे अपने मूल जीवन-उद्देश्य की ओर उन्मुख है।`;
    interplaySynthesisEn = `You are currently experiencing the pure self-subperiod (Swabhukti) of ${mahaPlanet.nameEn}. The ${mahaPlanet.archetypeEn} archetype operates at full unmediated concentration, clearing away secondary distractions to re-anchor your primary life calling.`;
  } else {
    interplaySynthesisHi = `${mahaPlanet.nameHi} महादशा आपके जीवन का दीर्घकालिक परिवेश (“${mahaPlanet.archetypeHi}”) निर्मित करती है, जबकि वर्तमान ${antarPlanet.nameHi} अन्तर्दशा दैनिक स्तर पर “${antarPlanet.archetypeHi}” की सक्रिय चेतना को जाग्रत करती है। जब इन दोनों शक्तियों में सामंजस्य स्थापित होता है, तो कर्म में अप्रतिम सफलता प्राप्त होती है।`;
    interplaySynthesisEn = `${mahaPlanet.nameEn} establishes your overarching psychological horizon (“${mahaPlanet.archetypeEn}”), while ${antarPlanet.nameEn} provides your daily active cognitive trigger (“${antarPlanet.archetypeEn}”). Aligning the macro vision of ${mahaPlanet.nameEn} with the operational drive of ${antarPlanet.nameEn} unlocks high-performance flow.`;
  }

  // Composite Guna calculation
  const compositeGuna = {
    sattvaPct: Math.round(
      mahaPlanet.guna.sattvaPct * 0.6 + antarPlanet.guna.sattvaPct * 0.4
    ),
    rajasPct: Math.round(
      mahaPlanet.guna.rajasPct * 0.6 + antarPlanet.guna.rajasPct * 0.4
    ),
    tamasPct: Math.round(
      mahaPlanet.guna.tamasPct * 0.6 + antarPlanet.guna.tamasPct * 0.4
    ),
  };

  return {
    mahaPlanet,
    antarPlanet,
    guidance,
    mahaNatal,
    antarNatal,
    mahaHouseTitleHi,
    mahaHouseTitleEn,
    mahaHouseDomainHi,
    mahaHouseDomainEn,
    dignityImpactHi,
    dignityImpactEn,
    interplaySynthesisHi,
    interplaySynthesisEn,
    compositeGuna,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function buildComprehensiveDashaAnalysis(
  ...args: Parameters<typeof buildComprehensiveDashaAnalysisCore>
): ReturnType<typeof buildComprehensiveDashaAnalysisCore> {
  const [dasha, kundali] = args;
  const maha = dasha.activeMahadasha.planet.key;
  const antar = dasha.activeAntardasha.planet.key;
  const book = antarFal(maha, antar);
  const line = kundali && dashaFal(kundali, maha).lines;
  const fal = line && {
    tone: book?.tone ?? ('mixed' as const),
    hi: `${book ? book.hi : 'इस छोटे दौर पर ग्रंथों के मत अलग हैं।'} बड़े दौर का फल: ${line.map((x) => x.line.hi).join(' ')}`,
    en: `${book ? book.en : 'The texts disagree on this sub-period.'} Result of the main period: ${line.map((x) => x.line.en).join(' ')}`,
  };
  return withPlain((r) => attachDashaAnalysisPlain(r, fal), buildComprehensiveDashaAnalysisCore(...args));
}
