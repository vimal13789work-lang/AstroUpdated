import { attachNaturePlain, attachPulsePlain, type PlainReading, withPlain } from './plainReading';
import { PanchangData } from './vedicPanchang';
import { KundaliData } from './vedicKundali';
import { DashaPlanetKey, VimshottariResult } from './vimshottariDasha';

export type BehaviourMoodId =
  | 'calm'
  | 'focused'
  | 'inspired'
  | 'reflective'
  | 'restless';

export interface BehaviourCheckInEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD
  createdAtIso: string;
  mood: BehaviourMoodId;
  energy: number; // 1..5
  focus: number; // 1..5
  note: string;
  tithiHi: string;
  nakshatraHi: string;
  pakshaHi: string;
  chandraRashiHi: string;
  mahadashaHi: string;
  antardashaHi: string;
  actualMood?: BehaviourMoodId;
  actualEnergy?: number;
  actualFocus?: number;
  alignmentScore?: number;
  reflectionNote?: string;
}

export interface NatalBehaviourProfile {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  archetypeHi: string;
  archetypeEn: string;
  tattvaHi: string;
  ganaHi: string;
  cognitiveStyleHi: string;
  cognitiveStyleEn: string;
  emotionalStrengthHi: string;
  emotionalStrengthEn: string;
  stressTriggerHi: string;
  stressTriggerEn: string;
  communicationCueHi: string;
  communicationCueEn: string;
  decisionCadenceHi: string;
  decisionCadenceEn: string;
}

export interface DailyBehaviourPulse {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  harmonyScore: number; // 45..96
  weatherLabelHi: string;
  weatherLabelEn: string;
  mindToneHi: string;
  mindToneEn: string;
  activeDashaThemeHi: string;
  activeDashaThemeEn: string;
  doActionHi: string;
  doActionEn: string;
  avoidActionHi: string;
  avoidActionEn: string;
  relationshipCueHi: string;
  relationshipCueEn: string;
  chandraHouseFromNatal: number;
  mahadashaNameHi: string;
  antardashaNameHi: string;
}

export const BEHAVIOUR_MOOD_META: Record<
  BehaviourMoodId,
  {
    labelHi: string;
    labelEn: string;
    icon: string;
    toneClass: string;
  }
> = {
  calm: {
    labelHi: 'शांत व स्थिर',
    labelEn: 'Calm & Grounded',
    icon: 'self_improvement',
    toneClass: 'text-light-tertiary dark:text-dark-tertiary',
  },
  focused: {
    labelHi: 'एकाग्र व स्पष्ट',
    labelEn: 'Focused & Clear',
    icon: 'center_focus_strong',
    toneClass: 'text-light-primary dark:text-dark-primary',
  },
  inspired: {
    labelHi: 'प्रेरित व उत्साही',
    labelEn: 'Inspired & Creative',
    icon: 'lightbulb',
    toneClass: 'text-light-secondary dark:text-dark-secondary',
  },
  reflective: {
    labelHi: 'चिंतनशील',
    labelEn: 'Reflective',
    icon: 'psychology',
    toneClass: 'text-light-on-surface-variant dark:text-dark-on-surface-variant',
  },
  restless: {
    labelHi: 'चंचल / तनावग्रस्त',
    labelEn: 'Restless / Overloaded',
    icon: 'air',
    toneClass: 'text-light-error dark:text-dark-error',
  },
};

export const STORAGE_BEHAVIOUR_LOGS_KEY = 'astropi_behaviour_logs_v1';

const ELEMENT_TRAITS: Record<
  string,
  {
    archetypeHi: string;
    archetypeEn: string;
    cognitiveHi: string;
    cognitiveEn: string;
    strengthHi: string;
    strengthEn: string;
    triggerHi: string;
    triggerEn: string;
    commHi: string;
    commEn: string;
    decisionHi: string;
    decisionEn: string;
  }
> = {
  अग्नि: {
    archetypeHi: 'तेजस्वी कर्मयोगी (अग्नि तत्व)',
    archetypeEn: 'Driven Catalyst (Agni Tattva)',
    cognitiveHi: 'तीव्र पहल, स्पष्ट दृष्टि और लक्ष्य-केंद्रित सोच',
    cognitiveEn: 'Fast initiative, visionary synthesis, and decisive execution',
    strengthHi: 'संकट में नेतृत्व और साहसी संकल्प शक्ति',
    strengthEn: 'Courage under pressure and energizing momentum',
    triggerHi: 'धीमी प्रक्रिया या अनावश्यक विलंब से अधीरता',
    triggerEn: 'Impatience with slow consensus or ambiguity',
    commHi: 'सीधा व उत्साहपूर्ण संवाद — सुनने के लिए 5 सेकंड विराम लाभकारी',
    commEn: 'Direct, candid speech — pausing 5 seconds before replying deepens trust',
    decisionHi: 'पहला आवेग प्रबल होता है; बड़े निर्णय से पहले 1 सूर्योदय प्रतीक्षा करें',
    decisionEn: 'Strong initial instinct; sleep one night on high-stakes choices',
  },
  पृथ्वी: {
    archetypeHi: 'स्थिर साधक व निर्माता (पृथ्वी तत्व)',
    archetypeEn: 'Steadfast Architect (Prithvi Tattva)',
    cognitiveHi: 'व्यावहारिक विश्लेषण, धैर्यपूर्ण निर्माण और विश्वसनीयता',
    cognitiveEn: 'Grounded analysis, methodical craftsmanship, and reliability',
    strengthHi: 'निरंतर अभ्यास, भावनात्मक संतुलन और दीर्घकालिक निष्ठा',
    strengthEn: 'Consistent follow-through, emotional steadiness, and loyalty',
    triggerHi: 'अचानक परिवर्तन या अव्यवस्थित वातावरण से मानसिक थकान',
    triggerEn: 'Sudden routine disruption or unstructured environments',
    commHi: 'शांत व सटीक संवाद — समय पर अपनी अपेक्षाएँ स्पष्ट कहना उपयोगी',
    commEn: 'Measured, sincere speech — voice expectations early rather than holding in',
    decisionHi: 'तथ्य और अनुभव आधारित निर्णय; पूर्णतावाद में अटकने से बचें',
    decisionEn: 'Evidence-led choices; guard against over-polishing before acting',
  },
  वायु: {
    archetypeHi: 'संवादशील चिंतक (वायु तत्व)',
    archetypeEn: 'Adaptive Thinker (Vayu Tattva)',
    cognitiveHi: 'बहुआयामी जिज्ञासा, त्वरित जुड़ाव और नवाचार दृष्टि',
    cognitiveEn: 'Curiosity across disciplines, pattern linking, and agile ideation',
    strengthHi: 'लचीलापन, कूटनीतिक संवाद और नए दृष्टिकोण समझना',
    strengthEn: 'Mental agility, diplomacy, and fresh perspective-taking',
    triggerHi: 'एक साथ बहुत से विकल्प या सूचना-अतिभार से चंचलता',
    triggerEn: 'Decision fatigue from juggling too many open tabs at once',
    commHi: 'आकर्षक और तार्किक संवाद — लिखित सारांश से स्पष्टता बढ़ती है',
    commEn: 'Articulate and engaging — closing talks with 1 written next step helps',
    decisionHi: 'तीन शीर्ष विकल्पों को लिखकर चुनना सर्वश्रेष्ठ परिणाम देता है',
    decisionEn: 'Narrow choices to top 3 on paper to avoid mental spinning',
  },
  जल: {
    archetypeHi: 'संवेदनशील अंतर्ज्ञानी (जल तत्व)',
    archetypeEn: 'Intuitive Empath (Jala Tattva)',
    cognitiveHi: 'गहरी अनुभूति, सूक्ष्म अंतर्दृष्टि और भावनात्मक स्मृति',
    cognitiveEn: 'Deep emotional intelligence, nuanced intuition, and empathy',
    strengthHi: 'रिश्तों की गहराई समझना और रचनात्मक करुणा',
    strengthEn: 'Reading unspoken dynamics and nurturing creative harmony',
    triggerHi: 'कठोर आलोचना या भावनात्मक सीमाओं के उल्लंघन से संकोच',
    triggerEn: 'Harsh criticism or absorbing others’ emotional stress',
    commHi: 'सहानुभूतिपूर्ण संवाद — स्पष्ट सीमाएँ रखना मन को हल्का रखता है',
    commEn: 'Warm, empathetic tone — naming gentle boundaries keeps energy clear',
    decisionHi: 'शांत मन में अंतर्ज्ञान सटीक होता है; थकान में बड़े वादे टालें',
    decisionEn: 'Intuition is sharpest when rested; avoid commitments when drained',
  },
};

const DASHA_BEHAVIOUR_THEMES: Record<
  DashaPlanetKey,
  {
    themeHi: string;
    themeEn: string;
    doHi: string;
    doEn: string;
    avoidHi: string;
    avoidEn: string;
  }
> = {
  sun: {
    themeHi: 'सूर्य दशा: आत्म-पहचान, उत्तरदायित्व और स्पष्ट नेतृत्व की परीक्षा',
    themeEn: 'Surya Dasha: Clarity of purpose, ownership, and calm leadership',
    doHi: 'एक मुख्य कार्य चुनकर सुबह के पहले दो घंटों में पूरा करें।',
    doEn: 'Anchor your morning around one high-ownership creative priority.',
    avoidHi: 'अहंकार के कारण फीडबैक को अस्वीकार न करें।',
    avoidEn: 'Avoid defensive reactions when receiving constructive feedback.',
  },
  moon: {
    themeHi: 'चन्द्र दशा: भावनात्मक संवेदनशीलता, परिवार व मानसिक पोषण काल',
    themeEn: 'Chandra Dasha: Emotional attunement, family bonds, and inner rest',
    doHi: 'मन की बात डायरी में लिखें और पर्याप्त जल व विश्राम लें।',
    doEn: 'Journal your emotional state and protect quiet evening recovery.',
    avoidHi: 'क्षणिक मूड के आधार पर दीर्घकालिक निर्णय न लें।',
    avoidEn: 'Avoid making permanent decisions during a passing mood wave.',
  },
  mars: {
    themeHi: 'मंगल दशा: सक्रिय ऊर्जा, साहस और स्पष्ट सीमा-निर्धारण',
    themeEn: 'Mangal Dasha: High kinetic drive, courage, and decisive boundaries',
    doHi: 'अतिरिक्त ऊर्जा को व्यायाम या कठिन लंबित कार्य में लगाएँ।',
    doEn: 'Channel high energy into physical movement or tackling a hard task.',
    avoidHi: 'शीघ्र प्रतिक्रिया या तीखी बहस से बचें।',
    avoidEn: 'Avoid sharp comebacks or rushing sensitive conversations.',
  },
  mercury: {
    themeHi: 'बुध दशा: सीखना, संवाद, विश्लेषण और कौशल-विकास काल',
    themeEn: 'Budha Dasha: Learning, crisp communication, and analytical agility',
    doHi: 'नोट्स व्यवस्थित करें, कठिन विषय सीखें और स्पष्ट ईमेल/वार्ता करें।',
    doEn: 'Organize ideas in writing, study deeply, and clarify expectations.',
    avoidHi: 'अति-विश्लेषण (overthinking) में समय न गँवाएँ।',
    avoidEn: 'Avoid overthinking small details into analysis paralysis.',
  },
  jupiter: {
    themeHi: 'बृहस्पति दशा: विवेक, विस्तार, मार्गदर्शन और मूल्य-आधारित प्रगति',
    themeEn: 'Guru Dasha: Wisdom, ethical growth, mentorship, and broad perspective',
    doHi: 'दीर्घकालिक योजना बनाएँ और किसी मार्गदर्शक या पुस्तक से प्रेरणा लें।',
    doEn: 'Zoom out to long-term goals and invest 15 minutes in deep study.',
    avoidHi: 'अति-आशावाद में व्यावहारिक समय-सीमा की अनदेखी न करें।',
    avoidEn: 'Avoid overpromising timelines out of optimistic enthusiasm.',
  },
  venus: {
    themeHi: 'शुक्र दशा: सौंदर्य, सामंजस्य, संबंध-पोषण और सृजनात्मकता',
    themeEn: 'Shukra Dasha: Harmony, aesthetic craft, and relationship warmth',
    doHi: 'रिश्तों में कृतज्ञता व्यक्त करें और अपने कार्यस्थल को स्वच्छ-सुंदर रखें।',
    doEn: 'Express appreciation to a loved one and refine creative craft.',
    avoidHi: 'आराम के लोभ में आवश्यक अनुशासन न छोड़ें।',
    avoidEn: 'Avoid postponing key duties in favor of passive comfort.',
  },
  saturn: {
    themeHi: 'शनि दशा: अनुशासन, धैर्य, यथार्थवाद और मजबूत नींव निर्माण',
    themeEn: 'Shani Dasha: Discipline, patient mastery, and durable foundations',
    doHi: 'कठिन कार्य को छोटे चरणों में बाँटकर निरंतर अभ्यास करें।',
    doEn: 'Break heavy goals into small repeatable habits and track consistency.',
    avoidHi: 'स्वयं के प्रति अत्यधिक कठोर आलोचना या निराशा से बचें।',
    avoidEn: 'Avoid harsh self-criticism when progress feels gradual.',
  },
  rahu: {
    themeHi: 'राहु दशा: नवीन प्रयोग, महत्वाकांक्षा और अपरंपरागत सोच',
    themeEn: 'Rahu Dasha: Bold experimentation, ambition, and unconventional growth',
    doHi: 'नए विचारों का छोटा परीक्षण करें और तथ्यों से पुष्टि रखें।',
    doEn: 'Run small, grounded experiments before scaling bold new ideas.',
    avoidHi: 'तुलना, हड़बड़ी या डिजिटल ओवरलोड से मन को भटकने न दें।',
    avoidEn: 'Avoid doom-scrolling, comparison traps, or impulsive leaps.',
  },
  ketu: {
    themeHi: 'केतु दशा: अंतर्मुखी स्पष्टता, अनावश्यक त्याग और सूक्ष्म एकाग्रता',
    themeEn: 'Ketu Dasha: Deep focus, simplifying clutter, and inner discernment',
    doHi: 'अनावश्यक कार्यों को हटाएँ और 10 मिनट मौन ध्यान करें।',
    doEn: 'Prune low-value commitments and spend 10 minutes in quiet reflection.',
    avoidHi: 'अतिरिक्त एकाकीपन में प्रियजनों से संवाद न तोड़ें।',
    avoidEn: 'Avoid withdrawing silently without letting close ones know you need space.',
  },
};

function computeNatalBehaviourProfileCore(
  kundali: KundaliData
): NatalBehaviourProfile {
  // avakahada stores 'अग्नि तत्व'; the table keys are just 'अग्नि'. Without this, every chart fell back to पृथ्वी.
  const tattvaKey = kundali.avakahada.tattvaHi.replace(/\s*तत्व$/, '').trim();
  const traits = ELEMENT_TRAITS[tattvaKey] ?? ELEMENT_TRAITS['पृथ्वी'];

  return {
    archetypeHi: traits.archetypeHi,
    archetypeEn: traits.archetypeEn,
    tattvaHi: kundali.avakahada.tattvaHi,
    ganaHi: kundali.avakahada.ganaHi,
    cognitiveStyleHi: traits.cognitiveHi,
    cognitiveStyleEn: traits.cognitiveEn,
    emotionalStrengthHi: traits.strengthHi,
    emotionalStrengthEn: traits.strengthEn,
    stressTriggerHi: traits.triggerHi,
    stressTriggerEn: traits.triggerEn,
    communicationCueHi: traits.commHi,
    communicationCueEn: traits.commEn,
    decisionCadenceHi: traits.decisionHi,
    decisionCadenceEn: traits.decisionEn,
  };
}

function calculateDailyBehaviourPulseCore(
  panchang: PanchangData,
  kundali: KundaliData,
  dasha: VimshottariResult
): DailyBehaviourPulse {
  const moonPlanet = kundali.planets.find((p) => p.key === 'moon');
  const natalMoonRashiIdx = moonPlanet ? moonPlanet.rashiIndex : kundali.lagnaRashiIndex;
  const transitMoonRashiIdx = Math.floor((((panchang.moonLongitude % 360) + 360) % 360) / 30);
  const chandraHouse = ((transitMoonRashiIdx - natalMoonRashiIdx + 12) % 12) + 1;

  const dashaKey: DashaPlanetKey = dasha.activeMahadasha.planet.key;
  const dashaTheme = DASHA_BEHAVIOUR_THEMES[dashaKey] ?? DASHA_BEHAVIOUR_THEMES.saturn;

  const supportiveHouses = new Set([1, 3, 6, 7, 10, 11]);
  const reflectiveHouses = new Set([2, 5, 9]);
  const isSupportive = supportiveHouses.has(chandraHouse);
  const isReflective = reflectiveHouses.has(chandraHouse);

  const illuminationBoost = Math.round((panchang.moonIllumination / 100) * 8);
  const baseScore = isSupportive ? 82 : isReflective ? 72 : 61;
  const harmonyScore = Math.min(96, Math.max(48, baseScore + illuminationBoost));

  const weatherLabelHi = isSupportive
    ? 'उच्च स्पष्टता व सकारात्मक प्रवाह'
    : isReflective
      ? 'संतुलित चिंतन व सृजनात्मक गति'
      : 'संयम व धीमी गति का दिवस';

  const weatherLabelEn = isSupportive
    ? 'High Clarity & Constructive Flow'
    : isReflective
      ? 'Balanced Reflection & Creative Pace'
      : 'Mindful Pacing & Emotional Care';

  const mindToneHi = isSupportive
    ? `चन्द्र गोचर (भाव ${chandraHouse}) और ${panchang.limbs[2]?.nameHi ?? 'आज का नक्षत्र'} मन को स्पष्ट और सहयोगी बना रहे हैं।`
    : isReflective
      ? `चन्द्र गोचर (भाव ${chandraHouse}) गहन अध्ययन, योजना और शांत संवाद के लिए अनुकूल है।`
      : `चन्द्र गोचर (भाव ${chandraHouse}) संवेदनशील है — बड़े भावनात्मक निर्णयों से पहले विश्राम व श्वास-साधना सहायक रहेगी।`;

  const mindToneEn = isSupportive
    ? `Moon transiting your House ${chandraHouse} supports clear judgment, initiative, and collaborative momentum.`
    : isReflective
      ? `Moon in House ${chandraHouse} favors thoughtful planning, study, and steady unhurried dialogue.`
      : `Moon in House ${chandraHouse} increases inner sensitivity — slow your cadence and pause before reacting.`;

  const relationshipCueHi = isSupportive
    ? 'खुलकर सराहना व्यक्त करें और महत्वपूर्ण पारिवारिक या टीम चर्चा आगे बढ़ाएँ।'
    : isReflective
      ? 'दूसरों का दृष्टिकोण ध्यान से सुनें; शांत प्रश्न गहरी समझ बनाते हैं।'
      : 'संवेदनशील विषयों को कल तक टालना या कोमल वाणी अपनाना संबंधों की रक्षा करेगा।';

  const relationshipCueEn = isSupportive
    ? 'Great window for appreciative dialogue and resolving shared plans.'
    : isReflective
      ? 'Lead with curiosity and listening; calm questions build strong alignment.'
      : 'Keep sensitive conversations gentle or defer high-friction talks until tomorrow.';

  return {
    harmonyScore,
    weatherLabelHi,
    weatherLabelEn,
    mindToneHi,
    mindToneEn,
    activeDashaThemeHi: dashaTheme.themeHi,
    activeDashaThemeEn: dashaTheme.themeEn,
    doActionHi: dashaTheme.doHi,
    doActionEn: dashaTheme.doEn,
    avoidActionHi: dashaTheme.avoidHi,
    avoidActionEn: dashaTheme.avoidEn,
    relationshipCueHi,
    relationshipCueEn,
    chandraHouseFromNatal: chandraHouse,
    mahadashaNameHi: dasha.activeMahadasha.planet.nameHi,
    antardashaNameHi: dasha.activeAntardasha.planet.nameHi,
  };
}

export function loadBehaviourCheckIns(): BehaviourCheckInEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_BEHAVIOUR_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBehaviourCheckIn(
  entry: Omit<BehaviourCheckInEntry, 'id' | 'createdAtIso'>
): BehaviourCheckInEntry[] {
  const existing = loadBehaviourCheckIns();
  const created: BehaviourCheckInEntry = {
    ...entry,
    id: `beh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAtIso: new Date().toISOString(),
  };
  const updated = [created, ...existing].slice(0, 180);
  try {
    localStorage.setItem(STORAGE_BEHAVIOUR_LOGS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function deleteBehaviourCheckIn(id: string): BehaviourCheckInEntry[] {
  const updated = loadBehaviourCheckIns().filter((item) => item.id !== id);
  try {
    localStorage.setItem(STORAGE_BEHAVIOUR_LOGS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function computeNatalBehaviourProfile(
  ...args: Parameters<typeof computeNatalBehaviourProfileCore>
): ReturnType<typeof computeNatalBehaviourProfileCore> {
  return withPlain(attachNaturePlain, computeNatalBehaviourProfileCore(...args));
}

export function calculateDailyBehaviourPulse(
  ...args: Parameters<typeof calculateDailyBehaviourPulseCore>
): ReturnType<typeof calculateDailyBehaviourPulseCore> {
  return withPlain(attachPulsePlain, calculateDailyBehaviourPulseCore(...args));
}
