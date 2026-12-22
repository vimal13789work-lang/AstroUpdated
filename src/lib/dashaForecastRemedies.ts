import { attachTransitOverlayPlain, type PlainReading, withPlain } from './plainReading';
import type { KundaliData } from './vedicKundali';
type KundaliPlanet = KundaliData['planets'][number];
import {
  AntardashaPeriod,
  DashaPlanetKey,
  MahadashaPeriod,
  buildDashaBhuktiGuidance,
  getHouseProfessionalNoteHi,
} from './vimshottariDasha';

export type AxisHarmonyLevel = 'supportive' | 'dynamic' | 'challenging' | 'unified';

export interface DashaAxisAnalysis {
  distance: number; // 1..12 from Mahadasha lord house to Antardasha lord house
  axisCode: string; // e.g., "1/1", "5/9", "6/8", "2/12", "4/10", "3/11"
  level: AxisHarmonyLevel;
  labelEn: string;
  labelHi: string;
  insightEn: string;
  insightHi: string;
}

export interface LifeDomainForecast {
  id: 'career' | 'mind' | 'wealth' | 'relationships';
  labelEn: string;
  labelHi: string;
  score: number; // 35..96
  trendLabelEn: string;
  trendLabelHi: string;
  summaryEn: string;
  summaryHi: string;
}

export interface PsychologicalRemedyItem {
  id: string;
  pillar: 'cognitive' | 'behavioral' | 'somatic' | 'relational' | 'vedic';
  pillarLabelEn: string;
  pillarLabelHi: string;
  targetPlanetKey: DashaPlanetKey;
  targetLabelEn: string;
  targetLabelHi: string;
  titleEn: string;
  titleHi: string;
  practiceEn: string;
  practiceHi: string;
  whyItWorksEn: string;
  whyItWorksHi: string;
  cadenceEn: string;
  cadenceHi: string;
}

export interface DashaForecastBreakdown {
  mahaPlanet: {
    key: DashaPlanetKey;
    nameHi: string;
    nameEn: string;
    symbol: string;
    natalHouse: number | null;
    natalRashiHi: string;
    natalRashiEn: string;
    dignityLabelHi: string;
    dignityLabelEn: string;
    isRetrograde: boolean;
    elementEn: string;
    elementHi: string;
    archetypeEn: string;
    archetypeHi: string;
  };
  antarPlanet: {
    key: DashaPlanetKey;
    nameHi: string;
    nameEn: string;
    symbol: string;
    natalHouse: number | null;
    natalRashiHi: string;
    natalRashiEn: string;
    dignityLabelHi: string;
    dignityLabelEn: string;
    isRetrograde: boolean;
    elementEn: string;
    elementHi: string;
    archetypeEn: string;
    archetypeHi: string;
  };
  harmonyTier: 'self' | 'harmonious' | 'balanced' | 'sensitive';
  harmonyLabelEn: string;
  harmonyLabelHi: string;
  axisAnalysis: DashaAxisAnalysis;
  phaseHeadlineEn: string;
  phaseHeadlineHi: string;
  macroToMicroSynthesisEn: string;
  macroToMicroSynthesisHi: string;
  natalHouseLinkEn: string;
  natalHouseLinkHi: string;
  coreStrengthsEn: string[];
  coreStrengthsHi: string[];
  psychologicalTriggersEn: string[];
  psychologicalTriggersHi: string[];
  domains: LifeDomainForecast[];
  remedies: PsychologicalRemedyItem[];
  mantraHi: string;
  mantraEn: string;
  weekdayEn: string;
  weekdayHi: string;
  deityEn: string;
  deityHi: string;
}

const RASHI_EN_BY_INDEX = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

const HOUSE_DOMAIN_EN: Record<number, string> = {
  1: 'self-identity, vitality & personal initiative',
  2: 'earned savings, speech & family security',
  3: 'skills, communication & courageous effort',
  4: 'emotional foundations, home & inner peace',
  5: 'creative intelligence, learning & discernment',
  6: 'daily discipline, problem-solving & resilience',
  7: 'partnerships, collaboration & public trust',
  8: 'deep research, emotional renewal & transformation',
  9: 'higher purpose, mentorship & long-range vision',
  10: 'career authority, visible craft & reputation',
  11: 'income expansion, networks & long-term goals',
  12: 'restoration, introspection & conscious release',
};

interface PlanetPsychProfile {
  nameEn: string;
  elementEn: string;
  deityEn: string;
  weekdayEn: string;
  mantraEn: string;
  archetypeEn: string;
  archetypeHi: string;
  mahaThemeEn: string;
  antarFocusEn: string;
  strengthEn: string;
  shadowTriggerEn: string;
  shadowTriggerHi: string;
  cognitiveTitleEn: string;
  cognitiveTitleHi: string;
  cognitivePracticeEn: string;
  cognitivePracticeHi: string;
  cognitiveWhyEn: string;
  cognitiveWhyHi: string;
  behavioralTitleEn: string;
  behavioralTitleHi: string;
  behavioralPracticeEn: string;
  behavioralPracticeHi: string;
  behavioralWhyEn: string;
  behavioralWhyHi: string;
  somaticTitleEn: string;
  somaticTitleHi: string;
  somaticPracticeEn: string;
  somaticPracticeHi: string;
  somaticWhyEn: string;
  somaticWhyHi: string;
  relationalTitleEn: string;
  relationalTitleHi: string;
  relationalPracticeEn: string;
  relationalPracticeHi: string;
  relationalWhyEn: string;
  relationalWhyHi: string;
  cadenceEn: string;
  cadenceHi: string;
}

const PLANET_PSYCH_PROFILES: Record<DashaPlanetKey, PlanetPsychProfile> = {
  sun: {
    nameEn: 'Sun',
    elementEn: 'Solar Fire',
    deityEn: 'Surya Narayana',
    weekdayEn: 'Sunday',
    mantraEn: 'Om Hraam Hreem Hraum Sah Suryaya Namah',
    archetypeEn: 'Sovereign Purpose & Integrity',
    archetypeHi: 'आत्मबल, सत्यनिष्ठा व नेतृत्व',
    mahaThemeEn: 'clarifying personal authority, purpose, and visible responsibility',
    antarFocusEn: 'decisive leadership, self-respect, and standing clearly by your standards',
    strengthEn: 'Clear decision-making, dignified leadership, and steady moral conviction.',
    shadowTriggerEn: 'Status defensiveness, impatience with criticism, or over-identifying with outcomes.',
    shadowTriggerHi: 'आलोचना के प्रति संवेदनशीलता, अहं-टकराव या हर परिणाम को व्यक्तिगत मान लेना।',
    cognitiveTitleEn: 'Separate Self-Worth From Applause',
    cognitiveTitleHi: 'आत्म-सम्मान को बाहरी प्रशंसा से अलग रखें',
    cognitivePracticeEn: 'Before reacting to disagreement, ask: "Am I defending truth or defending my image?" Write one objective fact before responding.',
    cognitivePracticeHi: 'असहमति पर तुरंत प्रतिक्रिया देने से पहले स्वयं से पूछें — “क्या मैं सत्य की रक्षा कर रहा हूँ या केवल छवि की?” एक निष्पक्ष तथ्य लिखें।',
    cognitiveWhyEn: 'Transforms raw Solar ego reactivity into calm, principled authority.',
    cognitiveWhyHi: 'सूर्य की उग्र अहं-प्रतिक्रिया को शांत और विनम्र नेतृत्व में रूपांतरित करता है।',
    behavioralTitleEn: 'Morning Sunlight & Single-Priority Anchor',
    behavioralTitleHi: 'प्रातः सूर्योदय प्रकाश व एक मुख्य संकल्प',
    behavioralPracticeEn: 'Step into morning daylight for 8 minutes within an hour of waking and commit to one high-integrity priority before checking messages.',
    behavioralPracticeHi: 'जागने के एक घंटे के भीतर ८ मिनट प्रातःकालीन सूर्य प्रकाश लें और संदेश देखने से पहले दिन का एक मुख्य लक्ष्य तय करें।',
    behavioralWhyEn: 'Aligns circadian alertness with disciplined Solar focus instead of scattered urgency.',
    behavioralWhyHi: 'शरीर की जैविक लय को सूर्य की अनुशासित एकाग्रता से जोड़ता है।',
    somaticTitleEn: 'Cooling Exhale & Eye-Tension Release',
    somaticTitleHi: 'शीतल रेचक प्राणायाम व नेत्र विश्राम',
    somaticPracticeEn: 'Practice 6 rounds of 4-second inhale / 6-second slow exhale with softened shoulders and relaxed jaw whenever mental heat rises.',
    somaticPracticeHi: 'मानसिक उष्णता या चिड़चिड़ाहट बढ़ने पर कंधे ढीले कर ४ सेकंड श्वास लें और ६ सेकंड धीमे छोड़ें (६ आवृत्ति)।',
    somaticWhyEn: 'Down-regulates Pitta/sympathetic heat associated with Solar overexertion.',
    somaticWhyHi: 'अत्यधिक कार्यभार से उत्पन्न पित्त व तनाव-ऊर्जा को तुरंत शांत करता है।',
    relationalTitleEn: 'Lead With Listening First',
    relationalTitleHi: 'निर्देश से पहले सुनने का अभ्यास',
    relationalPracticeEn: 'In important conversations, paraphrase the other person’s concern accurately before presenting your decision.',
    relationalPracticeHi: 'महत्वपूर्ण संवाद में अपना निर्णय रखने से पहले सामने वाले के पक्ष को संक्षेप में दोहराकर समझ सुनिश्चित करें।',
    relationalWhyEn: 'Converts authority friction into mutual respect and loyalty.',
    relationalWhyHi: 'अधिकार के टकराव को आपसी सम्मान और सहयोग में बदल देता है।',
    cadenceEn: 'Daily morning · Peak on Sundays',
    cadenceHi: 'प्रतिदिन प्रातः · रविवार विशेष',
  },
  moon: {
    nameEn: 'Moon',
    elementEn: 'Lunar Water',
    deityEn: 'Lord Shiva & Devi Gauri',
    weekdayEn: 'Monday',
    mantraEn: 'Om Shraam Shreem Shraum Sah Chandramase Namah',
    archetypeEn: 'Emotional Attunement & Nurture',
    archetypeHi: 'संवेदनशीलता, पोषण व मनःशांति',
    mahaThemeEn: 'deepening emotional intelligence, belonging, and inner psychological safety',
    antarFocusEn: 'heightened receptivity, family warmth, and shifting moods needing gentle rhythm',
    strengthEn: 'Deep empathy, intuitive pattern recognition, and nurturing rapport with people.',
    shadowTriggerEn: 'Mood absorption from others, over-thinking past interactions, or seeking reassurance.',
    shadowTriggerHi: 'दूसरों के भाव तुरंत सोख लेना, पुरानी बातों पर अत्यधिक चिंतन या निरंतर आश्वासन की चाह।',
    cognitiveTitleEn: 'Name the Feeling Without Becoming It',
    cognitiveTitleHi: 'भावना को नाम दें, उससे एकाकार न हों',
    cognitivePracticeEn: 'When restlessness surfaces, label it neutrally ("I notice anxiety passing through") and separate facts from mood-driven stories.',
    cognitivePracticeHi: 'मन चंचल होने पर भाव को साक्षी भाव से नाम दें (“अभी चिंता की लहर है”) और तथ्य को कल्पना से अलग लिखें।',
    cognitiveWhyEn: 'Builds metacognitive distance so Lunar tides inform rather than overwhelm choices.',
    cognitiveWhyHi: 'चन्द्रमा के भावनात्मक उतार-चढ़ाव में स्पष्ट विवेक व स्थिरता बनाए रखता है।',
    behavioralTitleEn: 'Evening Digital Sunset & Hydration Ritual',
    behavioralTitleHi: 'रात्रि स्क्रीन-विराम व शांत दिनचर्या',
    behavioralPracticeEn: 'Close stimulating feeds 45 minutes before sleep, sip warm water or herbal tea, and jot down 3 small emotional wins from the day.',
    behavioralPracticeHi: 'सोने से ४५ मिनट पहले स्क्रीन बंद करें, गुनगुना जल लें और दिन के ३ शांत व सकारात्मक क्षण डायरी में लिखें।',
    behavioralWhyEn: 'Protects Lunar nervous-system recovery and reduces nighttime emotional rumination.',
    behavioralWhyHi: 'रात्रि में मन की उधेड़बुन घटाकर गहरी और पोषक निद्रा सुनिश्चित करता है।',
    somaticTitleEn: 'Left-Nostril (Chandra Bhedana) / Slow Belly Breath',
    somaticTitleHi: 'शांत उदर श्वसन व अनुलोम-विलोम',
    somaticPracticeEn: 'Spend 5 minutes on slow diaphragmatic breathing with a soft exhale, placing one hand over the heart center to settle emotional waves.',
    somaticPracticeHi: 'हृदय पर हल्का हाथ रखकर ५ मिनट धीमा अनुलोम-विलोम या उदर-श्वसन करें।',
    somaticWhyEn: 'Directly activates parasympathetic calm during emotionally charged sub-periods.',
    somaticWhyHi: 'संवेदनशील चरण में तंत्रिका तंत्र को तुरंत विश्राम और सुरक्षित संतुलन देता है।',
    relationalTitleEn: 'State Needs Clearly Instead of Hoping Others Guess',
    relationalTitleHi: 'अपनी अपेक्षाएँ कोमलता व स्पष्टता से कहें',
    relationalPracticeEn: 'Replace silent withdrawal with one calm "I feel / I would appreciate" statement when feeling unheard.',
    relationalPracticeHi: 'मौन नाराजगी या भीतर घुटन रखने के बजाय एक शांत वाक्य में अपनी आवश्यकता स्पष्ट रूप से साझा करें।',
    relationalWhyEn: 'Prevents unspoken hurt from compounding inside close relationships.',
    relationalWhyHi: 'अनकही पीड़ा को संबंधों में दूरी बनने से रोकता है।',
    cadenceEn: 'Evening ritual · Peak on Mondays',
    cadenceHi: 'सायं/रात्रि अभ्यास · सोमवार विशेष',
  },
  mars: {
    nameEn: 'Mars',
    elementEn: 'Active Fire',
    deityEn: 'Lord Hanuman & Kartikeya',
    weekdayEn: 'Tuesday',
    mantraEn: 'Om Kraam Kreem Kraum Sah Bhaumaya Namah',
    archetypeEn: 'Courageous Drive & Execution',
    archetypeHi: 'साहस, संकल्प व अनुशासित कर्म',
    mahaThemeEn: 'channeling bold energy, boundary-setting, and tangible execution',
    antarFocusEn: 'high initiative, faster tempo, and clearing stalled obstacles through action',
    strengthEn: 'Decisive momentum, physical stamina, and fearless execution under pressure.',
    shadowTriggerEn: 'Impulsive replies, frustration with slower pacing, or turning minor friction into combat.',
    shadowTriggerHi: 'आवेगपूर्ण उत्तर देना, धीमी गति पर झुंझलाहट या छोटी असहमति को संघर्ष बना लेना।',
    cognitiveTitleEn: 'The 90-Second Impulse Buffer',
    cognitiveTitleHi: '९०-सेकंड आवेग विराम नियम',
    cognitivePracticeEn: 'When irritation spikes, pause 90 seconds before speaking or sending a message; ask what action actually solves the root problem.',
    cognitivePracticeHi: 'क्रोध या तीव्र अधीरता उठने पर बोलने/लिखने से पहले ९० सेकंड रुकें और सोचें कि वास्तविक समाधान क्या है।',
    cognitiveWhyEn: 'Lets the biochemical stress surge peak and subside so Mars works as strategy, not reactivity.',
    cognitiveWhyHi: 'मंगल की प्रचंड ऊर्जा को आवेग के बजाय रणनीतिक साहस में परिवर्तित करता है।',
    behavioralTitleEn: 'Structured Physical Outlet Before Deep Work',
    behavioralTitleHi: 'नियमित शारीरिक व्यायाम व ऊर्जा निकास',
    behavioralPracticeEn: 'Channel excess Martian drive through 20 minutes of brisk walking, strength movement, or Surya Namaskar before tackling tough negotiations.',
    behavioralPracticeHi: 'कठिन कार्य या संवाद से पहले २० मिनट तेज़ चलना, व्यायाम या सूर्य नमस्कार से अतिरिक्त ऊर्जा को सही दिशा दें।',
    behavioralWhyEn: 'Discharges restless adrenaline constructively and sharpens executive patience.',
    behavioralWhyHi: 'अतिरिक्त उष्णता को रचनात्मक स्फूर्ति व संयम में बदल देता है।',
    somaticTitleEn: 'Progressive Muscle Unclenching',
    somaticTitleHi: 'मांसपेशी शिथिलीकरण व शीतली श्वास',
    somaticPracticeEn: 'Deliberately release clenched jaw, fists, and upper back three times a day paired with 5 slow exhales.',
    somaticPracticeHi: 'दिन में तीन बार जबड़े, मुट्ठियों और कंधों का तनाव ढीला छोड़ें और ५ गहरे शांत श्वास छोड़ें।',
    somaticWhyEn: 'Interrupts chronic fight-or-flight armoring common during intense Mars phases.',
    somaticWhyHi: 'लगातार बने रहने वाले युद्ध-तनाव (fight-or-flight) को शरीर से मुक्त करता है।',
    relationalTitleEn: 'Attack the Problem, Never the Person',
    relationalTitleHi: 'व्यक्ति पर नहीं, समस्या पर ध्यान दें',
    relationalPracticeEn: 'Frame disagreements around shared goals and timelines rather than tone or blame.',
    relationalPracticeHi: 'मतभेद होने पर आरोप के स्थान पर साझा लक्ष्य और अगली समय-सीमा पर संवाद केंद्रित रखें।',
    relationalWhyEn: 'Keeps Martian directness constructive without bruising trust.',
    relationalWhyHi: 'मंगल की स्पष्टवादिता को संबंधों की ढाल बनाता है, चोट नहीं।',
    cadenceEn: 'Daily movement · Peak on Tuesdays',
    cadenceHi: 'प्रतिदिन व्यायाम · मंगलवार विशेष',
  },
  mercury: {
    nameEn: 'Mercury',
    elementEn: 'Analytical Earth',
    deityEn: 'Lord Vishnu & Ganesha',
    weekdayEn: 'Wednesday',
    mantraEn: 'Om Braam Breem Braum Sah Budhaya Namah',
    archetypeEn: 'Discernment, Craft & Communication',
    archetypeHi: 'विवेक, संवाद व बौद्धिक कौशल',
    mahaThemeEn: 'mastering analytical clarity, learning systems, commerce, and agile communication',
    antarFocusEn: 'skill upgrades, contract clarity, writing, and sorting signal from mental noise',
    strengthEn: 'Quick comprehension, articulate diplomacy, and practical problem-solving.',
    shadowTriggerEn: 'Over-analysis, scattered multitasking, nervous mental chatter, or decision fatigue.',
    shadowTriggerHi: 'अत्यधिक विश्लेषण, एक साथ अनेक कार्यों में भटकाव, मानसिक थकान या निर्णय में दुविधा।',
    cognitiveTitleEn: 'Externalize Mental Loops Onto Paper',
    cognitiveTitleHi: 'मन के उलझे विचारों को कागज़ पर उतारें',
    cognitivePracticeEn: 'When thoughts loop, do a 5-minute brain dump into two columns: "Actionable Today" vs. "Park for Later" and pick only 3 items.',
    cognitivePracticeHi: 'अधिक सोचने पर ५ मिनट में विचार दो भागों में लिखें — “आज करने योग्य” और “बाद में देखें” — फिर केवल ३ काम चुनें।',
    cognitiveWhyEn: 'Frees working memory from Mercury’s tendency toward restless cognitive overload.',
    cognitiveWhyHi: 'बुध की अस्थिर बौद्धिक हलचल को स्पष्ट कार्य-योजना में बदलता है।',
    behavioralTitleEn: 'Single-Tab Deep Focus Blocks',
    behavioralTitleHi: 'एकल-कार्य एकाग्रता सत्र (नो मल्टीटास्किंग)',
    behavioralPracticeEn: 'Work in two 45-minute distraction-free blocks daily with notifications muted, followed by a 5-minute quiet walk without phone.',
    behavioralPracticeHi: 'प्रतिदिन दो ४५-मिनट के शांत सत्रों में केवल एक कार्य करें और बीच में ५ मिनट बिना फोन के टहलें।',
    behavioralWhyEn: 'Turns Mercurial mental speed into high-value craftsmanship.',
    behavioralWhyHi: 'बुध की तीव्र बुद्धि को बिखराव से बचाकर उच्च गुणवत्ता वाले परिणाम देता है।',
    somaticTitleEn: 'Sensory Grounding (5-4-3-2-1 Earth Reset)',
    somaticTitleHi: 'पृथ्वी तत्व इंद्रिय-स्थिरीकरण अभ्यास',
    somaticPracticeEn: 'Step onto natural ground or touch a cool solid surface, noticing 3 physical sensations and lengthening the exhale to quiet racing thoughts.',
    somaticPracticeHi: 'पैर ज़मीन पर स्थिर रखकर ५ मिनट प्रकृति या शांत वातावरण में अपनी श्वास और शारीरिक संवेदनाओं पर ध्यान दें।',
    somaticWhyEn: 'Anchors an overheated analytical mind back into Earth-element presence.',
    somaticWhyHi: 'थकी हुई तंत्रिकाओं को पृथ्वी तत्व की स्थिरता प्रदान करता है।',
    relationalTitleEn: 'Verify Assumptions Before Summarizing',
    relationalTitleHi: 'अनुमान के बजाय स्पष्ट पुष्टि करें',
    relationalPracticeEn: 'In sensitive talks or agreements, ask one clarifying question instead of jumping ahead to fix or finish sentences.',
    relationalPracticeHi: 'महत्वपूर्ण चर्चा या अनुबंध में निष्कर्ष पर पहुँचने से पहले एक स्पष्ट प्रश्न पूछकर अर्थ सुनिश्चित करें।',
    relationalWhyEn: 'Eliminates avoidable misunderstandings and deepens interpersonal trust.',
    relationalWhyHi: 'अनावश्यक गलतफहमियों को जड़ से समाप्त करता है।',
    cadenceEn: 'Midday focus · Peak on Wednesdays',
    cadenceHi: 'प्रतिदिन कार्य-सत्र · बुधवार विशेष',
  },
  jupiter: {
    nameEn: 'Jupiter',
    elementEn: 'Expansive Ether',
    deityEn: 'Lord Vishnu & Brihaspati',
    weekdayEn: 'Thursday',
    mantraEn: 'Om Graam Greem Graum Sah Gurave Namah',
    archetypeEn: 'Wisdom, Ethics & Meaningful Growth',
    archetypeHi: 'प्रज्ञा, धर्मनिष्ठा व सात्विक विस्तार',
    mahaThemeEn: 'expanding wisdom, mentorship, ethical prosperity, and long-horizon purpose',
    antarFocusEn: 'learning opportunities, generous guidance, faith, and aligning choices with values',
    strengthEn: 'Optimistic perspective, sound moral compass, and capacity to teach or inspire.',
    shadowTriggerEn: 'Over-promising, complacent optimism, ignoring small details, or rigid righteousness.',
    shadowTriggerHi: 'क्षमता से अधिक वादे करना, छोटे विवरणों की अनदेखी या अपने मत के प्रति अति-आग्रह।',
    cognitiveTitleEn: 'Pair Big Vision With Grounded Checkpoints',
    cognitiveTitleHi: 'बड़े लक्ष्य को ठोस मापदंडों से जोड़ें',
    cognitivePracticeEn: 'For every expansive opportunity, write two realistic constraints (time and budget) alongside your inspiring vision.',
    cognitivePracticeHi: 'किसी भी बड़े अवसर या योजना के साथ उसके समय और संसाधन की दो व्यावहारिक सीमाएँ अवश्य लिखें।',
    cognitiveWhyEn: 'Prevents Jovian over-extension while preserving joyful momentum.',
    cognitiveWhyHi: 'बृहस्पति के आशावाद को व्यावहारिक सफलता में परिवर्तित करता है।',
    behavioralTitleEn: '20-Minute Swadhyaya (Reflective Study) & Mentoring',
    behavioralTitleHi: '२० मिनट स्वाध्याय व ज्ञान साझा करना',
    behavioralPracticeEn: 'Dedicate 20 minutes to deep reading (philosophy, craft, or scripture) instead of rapid scrolling, and share one helpful insight with someone.',
    behavioralPracticeHi: 'सतही सूचनाओं के बजाय २० मिनट गहन स्वाध्याय करें और सीखी हुई एक उपयोगी बात किसी के साथ साझा करें।',
    behavioralWhyEn: 'Feeds Jupiter’s highest psychological drive: meaningful mastery and contribution.',
    behavioralWhyHi: 'बृहस्पति की उच्चतम प्रज्ञा और संतोष शक्ति को सक्रिय करता है।',
    somaticTitleEn: 'Spacious Posture & Silent Gratitude Pause',
    somaticTitleHi: 'खुले हृदय मुद्रा व मौन कृतज्ञता ध्यान',
    somaticPracticeEn: 'Sit tall with uncrossed posture for 5 quiet minutes, breathing expansively into the chest and naming three quiet blessings.',
    somaticPracticeHi: 'सीधी रीढ़ के साथ ५ मिनट शांत बैठें, गहरा श्वास लें और जीवन के तीन अनुभवों के प्रति कृतज्ञता व्यक्त करें।',
    somaticWhyEn: 'Cultivates grounded abundance rather than restless craving.',
    somaticWhyHi: 'मन में संतोष, संतुलन और आंतरिक समृद्धि का भाव सुदृढ़ करता है।',
    relationalTitleEn: 'Offer Curiosity Before Advice',
    relationalTitleHi: 'सलाह देने से पहले सहानुभूति रखें',
    relationalPracticeEn: 'Ask "Would you like perspective or just a listening ear right now?" before stepping into mentor mode.',
    relationalPracticeHi: 'उपदेश या समाधान देने से पहले पूछें — “क्या अभी आप सुझाव चाहते हैं या केवल शांत सुना जाना?”',
    relationalWhyEn: 'Keeps Jovian wisdom warm, humble, and deeply welcome.',
    relationalWhyHi: 'आपके मार्गदर्शन को विनम्र और हृदयग्राही बनाता है।',
    cadenceEn: 'Daily study · Peak on Thursdays',
    cadenceHi: 'प्रतिदिन स्वाध्याय · गुरुवार विशेष',
  },
  venus: {
    nameEn: 'Venus',
    elementEn: 'Harmonious Water',
    deityEn: 'Devi Mahalakshmi',
    weekdayEn: 'Friday',
    mantraEn: 'Om Draam Dreem Draum Sah Shukraya Namah',
    archetypeEn: 'Harmony, Beauty & Conscious Pleasure',
    archetypeHi: 'सौंदर्य, सौहार्द व सृजनात्मक समृद्धि',
    mahaThemeEn: 'cultivating relational grace, artistic creativity, comfort, and refined value',
    antarFocusEn: 'diplomacy, aesthetic renewal, affection, and mindful balance between enjoyment and discipline',
    strengthEn: 'Warm diplomacy, creative taste, emotional charm, and gift for building harmony.',
    shadowTriggerEn: 'People-pleasing, avoiding hard conversations, comfort-driven procrastination, or impulse spending.',
    shadowTriggerHi: 'सबको खुश रखने में अपनी सीमा भूलना, कठिन संवाद टालना या सुख-सुविधा में अनावश्यक व्यय।',
    cognitiveTitleEn: 'Choose Honest Harmony Over Polite Avoidance',
    cognitiveTitleHi: 'संकोच के बजाय ईमानदार सौहार्द चुनें',
    cognitivePracticeEn: 'Notice where saying "yes" creates hidden resentment; practice kind, clear refusals that protect genuine goodwill.',
    cognitivePracticeHi: 'जहाँ “हाँ” कहने से भीतर असंतोष उपजे, वहाँ विनम्र किंतु स्पष्ट “नहीं” कहने का अभ्यास करें।',
    cognitiveWhyEn: 'Elevates Venus from fragile approval-seeking into authentic relational grace.',
    cognitiveWhyHi: 'शुक्र की कोमलता को आत्म-सम्मान और सच्चे सौहार्द से जोड़ता है।',
    behavioralTitleEn: 'Curate One Orderly, Beautiful Daily Corner',
    behavioralTitleHi: 'परिवेश स्वच्छता व सचेत सृजन समय',
    behavioralPracticeEn: 'Keep your desk or living nook uncluttered and dedicate 15 minutes daily to non-screen creativity (music, sketching, cooking, or craft).',
    behavioralPracticeHi: 'अपने कार्यस्थल को स्वच्छ व सुरुचिपूर्ण रखें और प्रतिदिन १५ मिनट संगीत, कला या किसी सृजनात्मक रुचि को दें।',
    behavioralWhyEn: 'Nourishes Venusian sensory harmony cleanly without mindless consumption.',
    behavioralWhyHi: 'अनावश्यक भोग के बिना शुक्र की सात्विक प्रसन्नता और रचनात्मकता बढ़ाता है।',
    somaticTitleEn: 'Sensory Slowing & Mindful Enjoyment',
    somaticTitleHi: 'सचेत विश्राम व सौम्य श्वास अभ्यास',
    somaticPracticeEn: 'Eat one meal a day slowly without screens, savoring taste and calm breathing to restore nervous-system sweetness.',
    somaticPracticeHi: 'दिन का कम से कम एक भोजन बिना फोन के शांत मन से करें और श्वास की सहज लय महसूस करें।',
    somaticWhyEn: 'Replaces stress-numbing indulgence with restorative presence.',
    somaticWhyHi: 'तनावजनित आवेग को संतोषपूर्ण शांति में बदल देता है।',
    relationalTitleEn: 'Express Appreciation Specifically & Check Financial Alignment',
    relationalTitleHi: 'स्पष्ट सराहना एवं पारदर्शी संसाधन संवाद',
    relationalPracticeEn: 'Share one specific appreciation daily with loved ones, while reviewing discretionary expenses calmly once a week.',
    relationalPracticeHi: 'प्रियजनों के किसी एक गुण की स्पष्ट सराहना करें और सप्ताह में एक बार बजट व बचत की शांत समीक्षा करें।',
    relationalWhyEn: 'Balances Venusian warmth with lasting stability and mutual respect.',
    relationalWhyHi: 'प्रेम की मधुरता के साथ व्यावहारिक स्थिरता भी बनाए रखता है।',
    cadenceEn: 'Daily craft · Peak on Fridays',
    cadenceHi: 'प्रतिदिन सृजन · शुक्रवार विशेष',
  },
  saturn: {
    nameEn: 'Saturn',
    elementEn: 'Structured Air',
    deityEn: 'Lord Shiva & Hanuman',
    weekdayEn: 'Saturday',
    mantraEn: 'Om Praam Preem Praum Sah Shanaischaraya Namah',
    archetypeEn: 'Endurance, Craft & Structural Integrity',
    archetypeHi: 'धैर्य, अनुशासन व स्थायी परिपक्वता',
    mahaThemeEn: 'building durable foundations, ethical accountability, and quiet long-term mastery',
    antarFocusEn: 'steady pacing, pruning weak commitments, honoring duties, and trusting compound effort',
    strengthEn: 'Unshakeable reliability, realistic judgment, humility, and stamina for long projects.',
    shadowTriggerEn: 'Harsh inner critic, pessimism under delays, emotional withdrawal, or carrying excess guilt.',
    shadowTriggerHi: 'स्वयं के प्रति कठोर आलोचना, विलंब से निराशा, भावनात्मक संकोच या अनावश्यक अपराधबोध।',
    cognitiveTitleEn: 'Reframe Delays as Structural Refinement',
    cognitiveTitleHi: 'विलंब को असफलता नहीं, सुदृढ़ीकरण मानें',
    cognitivePracticeEn: 'When progress feels slow, replace "I am falling behind" with "What foundation is being stress-tested right now?" Track weekly milestones, not daily moods.',
    cognitivePracticeHi: 'गति धीमी लगने पर “मैं पिछड़ गया” के बजाय पूछें — “अभी कौन-सी नींव मजबूत हो रही है?” दैनिक भाव के बजाय साप्ताहिक प्रगति मापें।',
    cognitiveWhyEn: 'Disarms Saturn’s harsh self-judgment and turns patience into quiet confidence.',
    cognitiveWhyHi: 'शनि के भारी आत्म-संदेह को शांत कर धैर्यपूर्ण आत्मविश्वास जगाता है।',
    behavioralTitleEn: 'Small Non-Negotiable Daily Ritual (Minimum Viable Discipline)',
    behavioralTitleHi: 'छोटा किंतु अटल दैनिक अनुशासन नियम',
    behavioralPracticeEn: 'Pick one realistic 20-minute habit (accounting, skill drill, or tidying) and keep it unbroken at the same time each day—consistency beats intensity.',
    behavioralPracticeHi: 'एक व्यावहारिक २०-मिनट का नियम चुनें और प्रतिदिन निश्चित समय पर निभाएँ — शनि तीव्रता से अधिक निरंतरता का फल देते हैं।',
    behavioralWhyEn: 'Directly satisfies Saturn’s karmic principle of steady, verifiable effort.',
    behavioralWhyHi: 'शनि के कर्म-नियम के अनुरूप स्थायी और विश्वसनीय प्रगति का निर्माण करता है।',
    somaticTitleEn: 'Joint Mobility, Warmth & Spinal Grounding',
    somaticTitleHi: 'संधि-संचालन, उष्णता व मेरुदंड स्थिरीकरण',
    somaticPracticeEn: 'Take 10 minutes for gentle joint stretches, warm oil self-massage (or warm shower), and slow steady walking to counter Vata stiffness.',
    somaticPracticeHi: 'वात-जकड़न घटाने हेतु १० मिनट सौम्य संधि व्यायाम, गुनगुना स्नान और शांत स्थिर पदयात्रा करें।',
    somaticWhyEn: 'Releases physical heaviness and somatic constriction linked to Saturnian stress.',
    somaticWhyHi: 'शनि के दबाव से शरीर में जमा भारीपन व थकान को दूर करता है।',
    relationalTitleEn: 'Practice Humble Service Without Silent Martyrdom',
    relationalTitleHi: 'विनम्र सेवा करें, मौन बोझ न ढोएँ',
    relationalPracticeEn: 'Honor your commitments reliably, yet communicate honest capacity limits before exhaustion builds resentment.',
    relationalPracticeHi: 'अपने दायित्व निष्ठा से निभाएँ, पर थकान से पहले अपनी वास्तविक सीमा विनम्रता से स्पष्ट कर दें।',
    relationalWhyEn: 'Keeps Saturnian duty dignified and prevents quiet emotional burnout.',
    relationalWhyHi: 'कर्तव्यनिष्ठा को गरिमामय रखते हुए मानसिक थकान से बचाता है।',
    cadenceEn: 'Consistent daily hour · Peak on Saturdays',
    cadenceHi: 'निश्चित दैनिक समय · शनिवार विशेष',
  },
  rahu: {
    nameEn: 'Rahu',
    elementEn: 'Electric Air',
    deityEn: 'Devi Durga & Saraswati',
    weekdayEn: 'Saturday / Wednesday',
    mantraEn: 'Om Bhraam Bhreem Bhraum Sah Rahave Namah',
    archetypeEn: 'Unconventional Horizon & Breakthrough',
    archetypeHi: 'नवीन क्षितिज, प्रयोग व विवेक-परीक्षा',
    mahaThemeEn: 'breaking outdated limits, embracing modern domains, and mastering ambition with clarity',
    antarFocusEn: 'sudden curiosity, rapid pivots, heightened ambition, and testing illusion against reality',
    strengthEn: 'Visionary originality, adaptability in unfamiliar environments, and bold innovation.',
    shadowTriggerEn: 'Restless comparison, FOMO, chasing shortcuts, over-stimulation, or catastrophic imagination.',
    shadowTriggerHi: 'अशांत तुलना, शीघ्र परिणाम की व्याकुलता, भ्रामक आकर्षण या काल्पनिक चिंताएँ।',
    cognitiveTitleEn: 'Reality-Check Stories With a 24-Hour Fact Audit',
    cognitiveTitleHi: 'बड़े निर्णय से पहले २४-घंटे का तथ्य परीक्षण',
    cognitivePracticeEn: 'Before acting on an urgent impulse or bold rumor, write down 3 verifiable facts and wait 24 hours; ask a grounded mentor to sanity-check assumptions.',
    cognitivePracticeHi: 'किसी तीव्र आकर्षण या अचानक विचार पर कदम उठाने से पहले ३ प्रमाणित तथ्य लिखें और २४ घंटे रुककर शांत समीक्षा करें।',
    cognitiveWhyEn: 'Cuts cleanly through Rahu’s fog of exaggeration and comparison anxiety.',
    cognitiveWhyHi: 'राहु के भ्रम और अतिरंजित कल्पना को स्पष्ट विवेक से नियंत्रित करता है।',
    behavioralTitleEn: 'Information Diet & Fixed Anchor Meals/Sleep',
    behavioralTitleHi: 'सूचना-संयम एवं नियमित भोजन-निद्रा समय',
    behavioralPracticeEn: 'Cap doom-scrolling and speculative media to one scheduled window; keep wake time, meals, and sleep anchored to stabilize erratic Air energy.',
    behavioralPracticeHi: 'अनावश्यक डिजिटल स्क्रॉलिंग सीमित करें और जागने, भोजन व सोने का निश्चित समय बनाए रखें।',
    behavioralWhyEn: 'Grounds Rahu’s high-voltage novelty drive so innovation stays productive.',
    behavioralWhyHi: 'राहु की तीव्र वायु-ऊर्जा को बिखराव के बजाय रचनात्मक नवाचार में साधता है।',
    somaticTitleEn: 'Barefoot Grounding & Box Breathing (4-4-4-4)',
    somaticTitleHi: 'भू-संपर्क एवं सम-वृत्ति (४-४-४-४) श्वसन',
    somaticPracticeEn: 'Sit with both feet flat on the floor and do 6 cycles of 4-second inhale, hold, exhale, hold to pull racing thoughts back into the body.',
    somaticPracticeHi: 'दोनों पैर भूमि पर टिकाकर ६ बार ४-४-४-४ लय में शांत श्वास लें — इससे भटकता मन तुरंत स्थिर होता है।',
    somaticWhyEn: 'Calms hyper-vigilant nervous arousal triggered by Rahu’s relentless future-chasing.',
    somaticWhyHi: 'भविष्य की अनावश्यक बेचैनी को शांत कर वर्तमान क्षण में लौटाता है।',
    relationalTitleEn: 'Practice Radical Transparency Over Impression Management',
    relationalTitleHi: 'दिखावे के बजाय सहज पारदर्शिता रखें',
    relationalPracticeEn: 'Speak plainly about intentions and boundaries instead of over-curating how others perceive you.',
    relationalPracticeHi: 'छवि गढ़ने की चिंता छोड़कर अपने इरादे और सीमाएँ सरल व स्पष्ट शब्दों में रखें।',
    relationalWhyEn: 'Builds rock-solid credibility during rapid external change.',
    relationalWhyHi: 'तीव्र बदलाव के दौर में भी आपकी विश्वसनीयता अडिग बनाए रखता है।',
    cadenceEn: 'Daily anchor routine · Saturday evening review',
    cadenceHi: 'नियमित दिनचर्या · शनिवार सायं समीक्षा',
  },
  ketu: {
    nameEn: 'Ketu',
    elementEn: 'Subtle Fire',
    deityEn: 'Lord Ganesha',
    weekdayEn: 'Tuesday / Thursday',
    mantraEn: 'Om Sraam Sreem Sraum Sah Ketave Namah',
    archetypeEn: 'Distillation, Insight & Inner Freedom',
    archetypeHi: 'अंतर्मुखी बोध, वैराग्य व सूक्ष्म प्रज्ञा',
    mahaThemeEn: 'shedding noisy attachments, sharpening intuition, and discovering quiet inner certainty',
    antarFocusEn: 'subtle detachment, deep research, simplifying clutter, and recalibrating what truly matters',
    strengthEn: 'Razor-sharp intuition, depth in specialized craft, and freedom from shallow validation.',
    shadowTriggerEn: 'Emotional numbness, sudden disengagement, self-doubt about worldly goals, or isolating too far.',
    shadowTriggerHi: 'अचानक विरक्ति या उदासीनता, सांसारिक लक्ष्यों में असमंजस या अपनों से अत्यधिक अलगाव।',
    cognitiveTitleEn: 'Distinguish Wise Detachment From Avoidance',
    cognitiveTitleHi: 'विवेकपूर्ण अनासक्ति और पलायन में अंतर पहचानें',
    cognitivePracticeEn: 'When wanting to walk away from a responsibility, ask: "Is this peaceful clarity or tired avoidance?" Complete one small concrete step before deciding.',
    cognitivePracticeHi: 'किसी दायित्व से मन हटने पर पूछें — “क्या यह शांत स्पष्टता है या थकान से उपजा पलायन?” निर्णय से पहले एक छोटा ठोस कदम पूर्ण करें।',
    cognitiveWhyEn: 'Keeps Ketu’s spiritual clarity grounded in healthy agency and follow-through.',
    cognitiveWhyHi: 'केतु के सूक्ष्म वैराग्य को निष्क्रियता के बजाय सजग कर्मयोग से जोड़ता है।',
    behavioralTitleEn: '10-Minute Silent Sit + Simplify One Cluttered Zone',
    behavioralTitleHi: '१० मिनट मौन ध्यान व एक स्थान की सरलता',
    behavioralPracticeEn: 'Begin the day with 10 minutes of unadorned silence (no audio, no phone), then clear one physical or digital clutter point.',
    behavioralPracticeHi: 'दिन की शुरुआत १० मिनट शांत मौन ध्यान से करें और अपने परिवेश या डिजिटल सूची से एक अनावश्यक बोझ हटाएँ।',
    behavioralWhyEn: 'Honors Ketu’s natural instinct for minimalism and intuitive clarity.',
    behavioralWhyHi: 'केतु की सूक्ष्म सरलता और अंतर्दृष्टि को रचनात्मक दिशा देता है।',
    somaticTitleEn: 'Warm Grounded Movement & Breath Awareness',
    somaticTitleHi: 'सौम्य पदयात्रा व श्वास-साक्षी अभ्यास',
    somaticPracticeEn: 'Take a quiet 15-minute walk feeling each footstep and noticing natural breath rhythm to stay warmly embodied.',
    somaticPracticeHi: '१५ मिनट शांत टहलते हुए प्रत्येक कदम और सहज श्वास का अनुभव करें ताकि मन शरीर से जुड़ा रहे।',
    somaticWhyEn: 'Prevents dissociative fog and anchors intuitive depth in everyday vitality.',
    somaticWhyHi: 'मानसिक भटकाव या शून्यता की भावना को दूर कर सहज स्फूर्ति बनाए रखता है।',
    relationalTitleEn: 'Communicate Quiet Space Gently Instead of Vanishing',
    relationalTitleHi: 'अचानक चुप होने के बजाय एकांत की आवश्यकता बताएं',
    relationalPracticeEn: 'When needing solitude to recharge, tell close people warmly ("I need an hour to reset and will reconnect at 7 PM").',
    relationalPracticeHi: 'एकांत चाहने पर अचानक दूरी बनाने के बजाय स्नेह से कहें — “मुझे थोड़ा शांत समय चाहिए, मैं शाम को बात करूँगा।”',
    relationalWhyEn: 'Preserves deep intimacy while honoring Ketu’s need for inner space.',
    relationalWhyHi: 'आंतरिक एकांत और आत्मीय संबंधों के बीच सुंदर संतुलन बनाए रखता है।',
    cadenceEn: 'Morning silence · Tuesday & Thursday reflection',
    cadenceHi: 'प्रातः मौन ध्यान · मंगलवार/गुरुवार चिंतन',
  },
};

function formatDignityEn(dignity: KundaliPlanet['dignity'] | undefined): string {
  switch (dignity) {
    case 'exalted':
      return 'Exalted';
    case 'own':
      return 'Own Sign';
    case 'friend':
      return 'Friendly';
    case 'neutral':
      return 'Neutral';
    case 'enemy':
      return 'Enemy Sign';
    case 'debilitated':
      return 'Debilitated';
    default:
      return 'Active';
  }
}

function getDignityScoreDelta(dignity: KundaliPlanet['dignity'] | undefined): number {
  switch (dignity) {
    case 'exalted':
      return 14;
    case 'own':
      return 10;
    case 'friend':
      return 5;
    case 'neutral':
      return 0;
    case 'enemy':
      return -6;
    case 'debilitated':
      return -10;
    default:
      return 0;
  }
}

function computeNatalAxis(
  mahaHouse: number | null,
  antarHouse: number | null,
  mahaEn: string,
  antarEn: string,
  mahaHi: string,
  antarHi: string
): DashaAxisAnalysis {
  if (!mahaHouse || !antarHouse) {
    return {
      distance: 1,
      axisCode: '1/1',
      level: 'unified',
      labelEn: 'Unified Axis',
      labelHi: 'एकीकृत अक्ष',
      insightEn: `${mahaEn} and ${antarEn} reinforce a focused theme in this period.`,
      insightHi: `${mahaHi} और ${antarHi} इस अवधि में एक केंद्रित ऊर्जा प्रवाह बना रहे हैं।`,
    };
  }

  const dist = ((antarHouse - mahaHouse + 12) % 12) + 1;

  if (dist === 1) {
    return {
      distance: 1,
      axisCode: '1/1',
      level: 'unified',
      labelEn: 'Conjoined / Same House (1/1)',
      labelHi: 'समान भाव युति (१/१ अक्ष)',
      insightEn: `${mahaEn} and ${antarEn} occupy the same natal house (H${mahaHouse}), concentrating results sharply in ${HOUSE_DOMAIN_EN[mahaHouse]}.`,
      insightHi: `${mahaHi} और ${antarHi} दोनों जन्मकुंडली के भाव ${mahaHouse} में स्थित हैं, जिससे इस भाव के परिणाम अत्यंत स्पष्ट और केंद्रित रहते हैं।`,
    };
  }
  if (dist === 5 || dist === 9) {
    return {
      distance: dist,
      axisCode: '5/9',
      level: 'supportive',
      labelEn: 'Trikona Flow (5/9 Axis)',
      labelHi: 'नवपंचम त्रिकोण योग (५/९ अक्ष)',
      insightEn: `Classical 5/9 Trine between ${mahaEn} (H${mahaHouse}) and ${antarEn} (H${antarHouse}) — natural harmony, insight, and smoother opportunity flow.`,
      insightHi: `${mahaHi} (भाव ${mahaHouse}) और ${antarHi} (भाव ${antarHouse}) के मध्य शुभ नवपंचम (५/९) त्रिकोण बन रहा है — यह स्वाभाविक सौहार्द, भाग्य-सहयोग व प्रगति देता है।`,
    };
  }
  if (dist === 4 || dist === 7 || dist === 10) {
    return {
      distance: dist,
      axisCode: dist === 7 ? '1/7' : '4/10',
      level: 'dynamic',
      labelEn: dist === 7 ? 'Mutual Kendra (1/7 Axis)' : 'Kendra Action (4/10 Axis)',
      labelHi: dist === 7 ? 'समसप्तक केंद्र (१/७ अक्ष)' : 'चतुर्दशम केंद्र योग (४/१० अक्ष)',
      insightEn: `Angular Kendra spacing (${dist === 7 ? '1/7' : '4/10'}) drives active breakthroughs, visible work milestones, and dynamic relationship growth.`,
      insightHi: `केंद्र संबंध (${dist === 7 ? '१/७' : '४/१०'}) कर्म, प्रत्यक्ष पहल, कार्य-विस्तार और ठोस उपलब्धियों को सक्रिय करता है।`,
    };
  }
  if (dist === 3 || dist === 11) {
    return {
      distance: dist,
      axisCode: '3/11',
      level: 'supportive',
      labelEn: 'Upachaya Growth (3/11 Axis)',
      labelHi: 'तृतीय-एकादश उपचय योग (३/११ अक्ष)',
      insightEn: `3/11 Upachaya geometry rewards initiative, networking, and steady skill-building with compounding gains.`,
      insightHi: `३/११ उपचय संबंध पुरुषार्थ, कौशल-विकास और सामाजिक संपर्कों के माध्यम से क्रमिक लाभ व सफलता देता है।`,
    };
  }
  if (dist === 6 || dist === 8) {
    return {
      distance: dist,
      axisCode: '6/8',
      level: 'challenging',
      labelEn: 'Shadashtak Transformation (6/8 Axis)',
      labelHi: 'षडाष्टक रूपांतरण अक्ष (६/८)',
      insightEn: `Classical 6/8 Shadashtak spacing between ${mahaEn} (H${mahaHouse}) and ${antarEn} (H${antarHouse}) brings internal friction that catalyzes resilience—psychological grounding is high leverage now.`,
      insightHi: `${mahaHi} (भाव ${mahaHouse}) व ${antarHi} (भाव ${antarHouse}) में षडाष्टक (६/८) संबंध है — यह अप्रत्याशित बदलाव और धैर्य-परीक्षा लाता है; मनोवैज्ञानिक उपाय विशेष लाभकारी रहेंगे।`,
    };
  }
  return {
    distance: dist,
    axisCode: '2/12',
    level: 'challenging',
    labelEn: 'Dwirdwadash Recalibration (2/12 Axis)',
    labelHi: 'द्विर्द्वादश पुनर्संतुलन अक्ष (२/१२)',
    insightEn: `2/12 axis between ${mahaEn} (H${mahaHouse}) and ${antarEn} (H${antarHouse}) highlights resource leaks vs. conscious investments; intentional pacing keeps finances and energy steady.`,
    insightHi: `${mahaHi} (भाव ${mahaHouse}) और ${antarHi} (भाव ${antarHouse}) में द्विर्द्वादश (२/१२) अक्ष है — व्यय नियंत्रण, विश्राम और स्पष्ट प्राथमिकताएँ संतुलन बनाए रखेंगी।`,
  };
}

function clampScore(n: number): number {
  return Math.max(38, Math.min(95, Math.round(n)));
}

function trendFromScore(score: number): { en: string; hi: string } {
  if (score >= 78) return { en: 'Strong Tailwind', hi: 'प्रबल अनुकूलता' };
  if (score >= 64) return { en: 'Steady Growth', hi: 'स्थिर प्रगति' };
  if (score >= 52) return { en: 'Balanced · Mindful', hi: 'संतुलित · सजग रहें' };
  return { en: 'Needs Grounding', hi: 'संयम व उपाय आवश्यक' };
}

export function buildDashaForecastBreakdown(
  kundali: KundaliData,
  maha: MahadashaPeriod,
  antar: AntardashaPeriod
): DashaForecastBreakdown {
  const mahaKey = maha.planet.key;
  const antarKey = antar.planet.key;
  const mahaPsych = PLANET_PSYCH_PROFILES[mahaKey];
  const antarPsych = PLANET_PSYCH_PROFILES[antarKey];

  const guidance = buildDashaBhuktiGuidance(maha.planet, antar.planet);

  const mahaPos = kundali.planets.find((p) => p.key === mahaKey);
  const antarPos = kundali.planets.find((p) => p.key === antarKey);

  const mahaHouse = mahaPos?.house ?? null;
  const antarHouse = antarPos?.house ?? null;

  const axisAnalysis = computeNatalAxis(
    mahaHouse,
    antarHouse,
    mahaPsych.nameEn,
    antarPsych.nameEn,
    maha.planet.nameHi,
    antar.planet.nameHi
  );

  const harmonyLabelEn =
    guidance.harmonyTier === 'self'
      ? 'Swabhukti · Pure Planetary Signature'
      : guidance.harmonyTier === 'harmonious'
      ? 'Friendly Synergy · Supportive Momentum'
      : guidance.harmonyTier === 'sensitive'
      ? 'Contrast Pair · Conscious Pacing Needed'
      : 'Neutral Balance · Steady Effort Pays';

  // Deterministic 4-domain intensity scoring anchored in actual natal chart positions
  const baseHarmony =
    guidance.harmonyTier === 'harmonious'
      ? 74
      : guidance.harmonyTier === 'self'
      ? 72
      : guidance.harmonyTier === 'balanced'
      ? 66
      : 54;

  const axisBoost =
    axisAnalysis.level === 'supportive'
      ? 8
      : axisAnalysis.level === 'unified'
      ? 6
      : axisAnalysis.level === 'dynamic'
      ? 5
      : -10;

  const dignityBoost = Math.round(
    (getDignityScoreDelta(mahaPos?.dignity) * 0.45 +
      getDignityScoreDelta(antarPos?.dignity) * 0.55)
  );

  const careerHouses = new Set([1, 6, 9, 10, 11]);
  const mindHouses = new Set([1, 4, 5, 9]);
  const wealthHouses = new Set([2, 5, 9, 11]);
  const relHouses = new Set([1, 4, 5, 7, 11]);

  const careerScore = clampScore(
    baseHarmony +
      axisBoost +
      dignityBoost +
      (antarHouse && careerHouses.has(antarHouse) ? 8 : 0) +
      (mahaHouse && careerHouses.has(mahaHouse) ? 4 : 0) +
      (antarKey === 'sun' || antarKey === 'saturn' || antarKey === 'jupiter' || antarKey === 'mercury' ? 4 : 0)
  );

  const mindScore = clampScore(
    baseHarmony +
      (axisAnalysis.level === 'challenging' ? -12 : 6) +
      dignityBoost +
      (antarHouse && mindHouses.has(antarHouse) ? 7 : 0) +
      (antarHouse === 8 || antarHouse === 12 ? -6 : 0) +
      (antarKey === 'rahu' || antarKey === 'ketu' ? -5 : antarKey === 'jupiter' || antarKey === 'moon' ? 5 : 0)
  );

  const wealthScore = clampScore(
    baseHarmony +
      (axisAnalysis.axisCode === '2/12' ? -11 : axisBoost) +
      dignityBoost +
      (antarHouse && wealthHouses.has(antarHouse) ? 9 : 0) +
      (antarKey === 'venus' || antarKey === 'jupiter' || antarKey === 'mercury' ? 5 : 0)
  );

  const relScore = clampScore(
    baseHarmony +
      (axisAnalysis.axisCode === '6/8' ? -10 : axisBoost * 0.8) +
      dignityBoost +
      (antarHouse && relHouses.has(antarHouse) ? 8 : 0) +
      (antarKey === 'venus' || antarKey === 'moon' || antarKey === 'jupiter' ? 5 : antarKey === 'mars' || antarKey === 'ketu' ? -4 : 0)
  );

  const careerTrend = trendFromScore(careerScore);
  const mindTrend = trendFromScore(mindScore);
  const wealthTrend = trendFromScore(wealthScore);
  const relTrend = trendFromScore(relScore);

  const domains: LifeDomainForecast[] = [
    {
      id: 'career',
      labelEn: 'Career & Craft',
      labelHi: 'करियर एवं कर्म-क्षेत्र',
      score: careerScore,
      trendLabelEn: careerTrend.en,
      trendLabelHi: careerTrend.hi,
      summaryEn: antarHouse
        ? `${antarPsych.nameEn} in H${antarHouse} activates ${HOUSE_DOMAIN_EN[antarHouse]} inside your ${mahaPsych.nameEn} macro-cycle.`
        : `Focus on ${antarPsych.antarFocusEn}.`,
      summaryHi: antarHouse
        ? getHouseProfessionalNoteHi(antarHouse, antar.planet.nameHi)
        : guidance.professionalOutlookHi,
    },
    {
      id: 'mind',
      labelEn: 'Mind & Emotional Balance',
      labelHi: 'मन एवं भावनात्मक संतुलन',
      score: mindScore,
      trendLabelEn: mindTrend.en,
      trendLabelHi: mindTrend.hi,
      summaryEn:
        axisAnalysis.level === 'challenging'
          ? `The ${axisAnalysis.axisCode} natal axis heightens inner tension — prioritize daily nervous-system regulation.`
          : `${antarPsych.nameEn} brings ${antarPsych.archetypeEn.toLowerCase()} with steady emotional resilience.`,
      summaryHi: guidance.emotionalTendenciesHi,
    },
    {
      id: 'wealth',
      labelEn: 'Wealth & Stability',
      labelHi: 'अर्थ एवं संसाधन स्थिरता',
      score: wealthScore,
      trendLabelEn: wealthTrend.en,
      trendLabelHi: wealthTrend.hi,
      summaryEn:
        axisAnalysis.axisCode === '2/12'
          ? `2/12 axis favors structured budgeting and avoiding impulsive outlays during ${antarPsych.nameEn} Bhukti.`
          : `Consistent effort around ${mahaPsych.nameEn}–${antarPsych.nameEn} priorities supports steady material consolidation.`,
      summaryHi:
        axisAnalysis.axisCode === '2/12'
          ? `२/१२ अक्ष के कारण ${antar.planet.nameHi} अन्तर्दशा में अनावश्यक व्यय से बचकर सुनियोजित बचत लाभकारी रहेगी।`
          : `${maha.planet.nameHi}–${antar.planet.nameHi} संयोग क्रमिक संसाधन सुदृढ़ीकरण और विवेकपूर्ण निवेश का संकेत देता है।`,
    },
    {
      id: 'relationships',
      labelEn: 'Relationships & Boundaries',
      labelHi: 'संबंध एवं संवाद सौहार्द',
      score: relScore,
      trendLabelEn: relTrend.en,
      trendLabelHi: relTrend.hi,
      summaryEn:
        guidance.harmonyTier === 'sensitive' || axisAnalysis.axisCode === '6/8'
          ? `Contrasting ${mahaPsych.nameEn}–${antarPsych.nameEn} temperaments reward calm boundaries and non-reactive listening.`
          : `Mutual clarity and shared routines deepen trust across family and close partnerships.`,
      summaryHi:
        guidance.harmonyTier === 'sensitive' || axisAnalysis.axisCode === '6/8'
          ? `${maha.planet.nameHi} व ${antar.planet.nameHi} के भिन्न स्वभाव के कारण संबंधों में धैर्यपूर्ण संवाद और शांत सीमाएँ आवश्यक हैं।`
          : `आपसी सम्मान और स्पष्ट संवाद से पारिवारिक व निकट संबंधों में सहज विश्वास बढ़ेगा।`,
    },
  ];

  // Synthesize Personalized Psychological Planetary Remedies (5 pillars, persisted via completedRemedyIds)
  const pairPrefix = `dasha-psy-${mahaKey}-${antarKey}`;
  const remedies: PsychologicalRemedyItem[] = [
    {
      id: `${pairPrefix}-cognitive`,
      pillar: 'cognitive',
      pillarLabelEn: 'Cognitive Reframe',
      pillarLabelHi: 'मानसिक दृष्टिकोण सुधार',
      targetPlanetKey: antarKey,
      targetLabelEn: `${antarPsych.nameEn} Bhukti Trigger`,
      targetLabelHi: `${antar.planet.nameHi} अन्तर्दशा`,
      titleEn: antarPsych.cognitiveTitleEn,
      titleHi: antarPsych.cognitiveTitleHi,
      practiceEn: antarPsych.cognitivePracticeEn,
      practiceHi: antarPsych.cognitivePracticeHi,
      whyItWorksEn: antarPsych.cognitiveWhyEn,
      whyItWorksHi: antarPsych.cognitiveWhyHi,
      cadenceEn: antarPsych.cadenceEn,
      cadenceHi: antarPsych.cadenceHi,
    },
    {
      id: `${pairPrefix}-behavioral`,
      pillar: 'behavioral',
      pillarLabelEn: 'Daily Habit Anchor',
      pillarLabelHi: 'दैनिक व्यवहार अभ्यास',
      targetPlanetKey: mahaKey,
      targetLabelEn: `${mahaPsych.nameEn} Mahadasha Base`,
      targetLabelHi: `${maha.planet.nameHi} महादशा आधार`,
      titleEn: mahaPsych.behavioralTitleEn,
      titleHi: mahaPsych.behavioralTitleHi,
      practiceEn: mahaPsych.behavioralPracticeEn,
      practiceHi: mahaPsych.behavioralPracticeHi,
      whyItWorksEn: mahaPsych.behavioralWhyEn,
      whyItWorksHi: mahaPsych.behavioralWhyHi,
      cadenceEn: mahaPsych.cadenceEn,
      cadenceHi: mahaPsych.cadenceHi,
    },
    {
      id: `${pairPrefix}-somatic`,
      pillar: 'somatic',
      pillarLabelEn: 'Nervous-System Grounding',
      pillarLabelHi: 'प्राण व श्वास स्थिरीकरण',
      targetPlanetKey: antarKey,
      targetLabelEn: `${antarPsych.elementEn} Balance`,
      targetLabelHi: `${antar.planet.elementHi} संतुलन`,
      titleEn: antarPsych.somaticTitleEn,
      titleHi: antarPsych.somaticTitleHi,
      practiceEn: antarPsych.somaticPracticeEn,
      practiceHi: antarPsych.somaticPracticeHi,
      whyItWorksEn: antarPsych.somaticWhyEn,
      whyItWorksHi: antarPsych.somaticWhyHi,
      cadenceEn: '5–10 min daily reset',
      cadenceHi: 'प्रतिदिन ५–१० मिनट',
    },
    {
      id: `${pairPrefix}-relational`,
      pillar: 'relational',
      pillarLabelEn: 'Relational Boundary',
      pillarLabelHi: 'संबंध व संवाद संयम',
      targetPlanetKey: mahaKey === antarKey ? antarKey : mahaKey,
      targetLabelEn: `${axisAnalysis.axisCode} Axis Buffer`,
      targetLabelHi: `${axisAnalysis.axisCode} अक्ष संतुलन`,
      titleEn:
        axisAnalysis.level === 'challenging'
          ? antarPsych.relationalTitleEn
          : mahaPsych.relationalTitleEn,
      titleHi:
        axisAnalysis.level === 'challenging'
          ? antarPsych.relationalTitleHi
          : mahaPsych.relationalTitleHi,
      practiceEn:
        axisAnalysis.level === 'challenging'
          ? antarPsych.relationalPracticeEn
          : mahaPsych.relationalPracticeEn,
      practiceHi:
        axisAnalysis.level === 'challenging'
          ? antarPsych.relationalPracticeHi
          : mahaPsych.relationalPracticeHi,
      whyItWorksEn:
        axisAnalysis.level === 'challenging'
          ? antarPsych.relationalWhyEn
          : mahaPsych.relationalWhyEn,
      whyItWorksHi:
        axisAnalysis.level === 'challenging'
          ? antarPsych.relationalWhyHi
          : mahaPsych.relationalWhyHi,
      cadenceEn: 'During key conversations',
      cadenceHi: 'महत्वपूर्ण संवादों में',
    },
    {
      id: `${pairPrefix}-vedic`,
      pillar: 'vedic',
      pillarLabelEn: 'Classical Mantra & Seva',
      pillarLabelHi: 'शास्त्रीय मंत्र व सात्विक उपाय',
      targetPlanetKey: antarKey,
      targetLabelEn: `${antarPsych.weekdayEn} · ${antarPsych.deityEn}`,
      targetLabelHi: `${guidance.weekdayHi} · ${antar.planet.deityHi}`,
      titleEn: `${antarPsych.nameEn} Quiet Chanting & Mindful Charity`,
      titleHi: `${antar.planet.nameHi} शांत जप एवं सात्विक दान`,
      practiceEn: `Recite "${antarPsych.mantraEn}" 11 or 27 times calmly on ${antarPsych.weekdayEn}s, paired with an act of quiet service.`,
      practiceHi: `${guidance.homeRemedyHi}`,
      whyItWorksEn:
        'Combines rhythmic breath-paced mantra focus with pro-social generosity to anchor planetary peace.',
      whyItWorksHi:
        'लयबद्ध मंत्र-ध्यान और निस्वार्थ सेवा मन के सूक्ष्म तनाव को शांत कर ग्रह-सामंजस्य बढ़ाते हैं।',
      cadenceEn: `Weekly · ${antarPsych.weekdayEn}`,
      cadenceHi: `साप्ताहिक · ${guidance.weekdayHi}`,
    },
  ];

  const natalHouseLinkEn =
    mahaHouse && antarHouse
      ? `In your birth chart, Mahadasha lord ${mahaPsych.nameEn} sits in House ${mahaHouse} (${RASHI_EN_BY_INDEX[mahaPos!.rashiIndex]}, ${formatDignityEn(mahaPos?.dignity)}) while Antardasha lord ${antarPsych.nameEn} activates House ${antarHouse} (${RASHI_EN_BY_INDEX[antarPos!.rashiIndex]}, ${formatDignityEn(antarPos?.dignity)}), linking ${HOUSE_DOMAIN_EN[mahaHouse]} with ${HOUSE_DOMAIN_EN[antarHouse]}.`
      : `Mahadasha lord ${mahaPsych.nameEn} sets the overarching trajectory while ${antarPsych.nameEn} drives immediate daily themes.`;

  const natalHouseLinkHi =
    mahaHouse && antarHouse
      ? `आपकी जन्मकुंडली में महादशा स्वामी ${maha.planet.nameHi} भाव ${mahaHouse} (${mahaPos!.rashiNameHi}, ${mahaPos!.dignityLabelHi}) में तथा अन्तर्दशा स्वामी ${antar.planet.nameHi} भाव ${antarHouse} (${antarPos!.rashiNameHi}, ${antarPos!.dignityLabelHi}) में स्थित है — दोनों भावों के विषय इस चरण में प्रमुख रूप से सक्रिय रहेंगे।`
      : guidance.behaviourSummaryHi;

  const phaseHeadlineEn =
    mahaKey === antarKey
      ? `${mahaPsych.nameEn} Swabhukti: ${mahaPsych.archetypeEn}`
      : `${mahaPsych.nameEn} Mahadasha × ${antarPsych.nameEn} Antardasha`;

  const phaseHeadlineHi =
    mahaKey === antarKey
      ? `${maha.planet.nameHi} स्व-अन्तर्दशा: ${mahaPsych.archetypeHi}`
      : `${maha.planet.nameHi} महादशा में ${antar.planet.nameHi} अन्तर्दशा`;

  const macroToMicroSynthesisEn =
    mahaKey === antarKey
      ? `You are in ${mahaPsych.nameEn}'s own sub-period (Swabhukti), magnifying its core curriculum of ${mahaPsych.mahaThemeEn}. Habits established now set the psychological tone for the entire ${maha.planet.years}-year cycle.`
      : `${mahaPsych.nameEn} Mahadasha establishes a long-term backdrop of ${mahaPsych.mahaThemeEn}, while active ${antarPsych.nameEn} Antardasha focuses daily life on ${antarPsych.antarFocusEn}.`;

  const macroToMicroSynthesisHi = guidance.behaviourSummaryHi;

  const coreStrengthsEn =
    mahaKey === antarKey
      ? [mahaPsych.strengthEn]
      : [antarPsych.strengthEn, mahaPsych.strengthEn];

  const psychologicalTriggersEn =
    mahaKey === antarKey
      ? [antarPsych.shadowTriggerEn]
      : [antarPsych.shadowTriggerEn, mahaPsych.shadowTriggerEn];

  const psychologicalTriggersHi =
    mahaKey === antarKey
      ? [antarPsych.shadowTriggerHi]
      : [antarPsych.shadowTriggerHi, mahaPsych.shadowTriggerHi];

  return {
    mahaPlanet: {
      key: mahaKey,
      nameHi: maha.planet.nameHi,
      nameEn: mahaPsych.nameEn,
      symbol: maha.planet.symbol,
      natalHouse: mahaHouse,
      natalRashiHi: mahaPos?.rashiNameHi ?? '—',
      natalRashiEn: mahaPos ? RASHI_EN_BY_INDEX[mahaPos.rashiIndex] : '—',
      dignityLabelHi: mahaPos?.dignityLabelHi ?? 'सामान्य',
      dignityLabelEn: formatDignityEn(mahaPos?.dignity),
      isRetrograde: Boolean(mahaPos?.isRetrograde),
      elementEn: mahaPsych.elementEn,
      elementHi: maha.planet.elementHi,
      archetypeEn: mahaPsych.archetypeEn,
      archetypeHi: mahaPsych.archetypeHi,
    },
    antarPlanet: {
      key: antarKey,
      nameHi: antar.planet.nameHi,
      nameEn: antarPsych.nameEn,
      symbol: antar.planet.symbol,
      natalHouse: antarHouse,
      natalRashiHi: antarPos?.rashiNameHi ?? '—',
      natalRashiEn: antarPos ? RASHI_EN_BY_INDEX[antarPos.rashiIndex] : '—',
      dignityLabelHi: antarPos?.dignityLabelHi ?? 'सामान्य',
      dignityLabelEn: formatDignityEn(antarPos?.dignity),
      isRetrograde: Boolean(antarPos?.isRetrograde),
      elementEn: antarPsych.elementEn,
      elementHi: antar.planet.elementHi,
      archetypeEn: antarPsych.archetypeEn,
      archetypeHi: antarPsych.archetypeHi,
    },
    harmonyTier: guidance.harmonyTier,
    harmonyLabelEn,
    harmonyLabelHi: guidance.harmonyLabelHi,
    axisAnalysis,
    phaseHeadlineEn,
    phaseHeadlineHi,
    macroToMicroSynthesisEn,
    macroToMicroSynthesisHi,
    natalHouseLinkEn,
    natalHouseLinkHi,
    coreStrengthsEn,
    coreStrengthsHi: guidance.positiveBehaviourHi,
    psychologicalTriggersEn,
    psychologicalTriggersHi,
    domains,
    remedies,
    mantraHi: antar.planet.mantraHi,
    mantraEn: antarPsych.mantraEn,
    weekdayEn: antarPsych.weekdayEn,
    weekdayHi: guidance.weekdayHi,
    deityEn: antarPsych.deityEn,
    deityHi: antar.planet.deityHi,
  };
}

// ============================================================================
// LIVE GOCHAR TRANSIT & PARASHARI HOUSE-ASPECT OVERLAY ENGINE
// ============================================================================

export type TransitAspectKind = 'conjunction' | 'dasha-lord' | 'benefic' | 'malefic';

export interface TransitHouseAspectRay {
  id: string;
  fromPlanetKey: DashaPlanetKey;
  fromPlanetSymbol: string;
  fromPlanetNameEn: string;
  fromPlanetNameHi: string;
  fromHouse: number; // 1..12 from Natal Lagna
  toHouse: number; // 1..12 from Natal Lagna
  aspectOffset: number; // 1 (conjunction/occupying), 3, 4, 5, 7, 8, 9, 10
  aspectLabelEn: string;
  aspectLabelHi: string;
  kind: TransitAspectKind;
  hitsMahaNatalHouse: boolean;
  hitsAntarNatalHouse: boolean;
  isFromDashaLord: boolean;
}

export interface ActiveTransitPlanetOverlay {
  key: DashaPlanetKey;
  symbol: string;
  nameEn: string;
  nameHi: string;
  rashiIndex: number;
  rashiEn: string;
  rashiHi: string;
  degreeInRashi: number;
  isRetrograde: boolean;
  transitHouseFromLagna: number; // 1..12
  transitHouseFromMoon: number; // 1..12
  aspectOffsets: number[];
  aspectedHouses: number[];
  role: 'both' | 'mahadasha' | 'antardasha' | 'benefic' | 'malefic';
  occupiesMahaHouse: boolean;
  occupiesAntarHouse: boolean;
  aspectsMahaHouse: boolean;
  aspectsAntarHouse: boolean;
  mahaAspectOffset: number | null;
  antarAspectOffset: number | null;
  summaryEn: string;
  summaryHi: string;
}

export interface TransitOverlayHouseSlot {
  houseNum: number; // 1..12
  rashiIndex: number;
  rashiShortEn: string;
  rashiShortHi: string;
  isMahaNatalHouse: boolean;
  isAntarNatalHouse: boolean;
  natalPlanetSymbols: string[];
  transitPlanets: ActiveTransitPlanetOverlay[];
  incomingAspectCount: number;
}

export interface DashaTransitOverlayData {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  dateLabelEn: string;
  dateLabelHi: string;
  mahaNatalHouse: number | null;
  antarNatalHouse: number | null;
  mahaPlanetKey: DashaPlanetKey;
  antarPlanetKey: DashaPlanetKey;
  houses: TransitOverlayHouseSlot[];
  planets: ActiveTransitPlanetOverlay[];
  aspectRays: TransitHouseAspectRay[];
  dashaHitRays: TransitHouseAspectRay[];
  headlineEn: string;
  headlineHi: string;
}

const RASHI_SHORT_EN_LIST = [
  'Ari',
  'Tau',
  'Gem',
  'Can',
  'Leo',
  'Vir',
  'Lib',
  'Sco',
  'Sag',
  'Cap',
  'Aqu',
  'Pis',
];

const RASHI_SHORT_HI_LIST = [
  'मेष',
  'वृष',
  'मिथु',
  'कर्क',
  'सिंह',
  'कन्या',
  'तुला',
  'वृश्चि',
  'धनु',
  'मकर',
  'कुम्भ',
  'मीन',
];

const NATURAL_BENEFICS = new Set<DashaPlanetKey>(['jupiter', 'venus', 'moon', 'mercury']);

function getParashariAspectOffsets(planetKey: DashaPlanetKey): number[] {
  switch (planetKey) {
    case 'mars':
      return [4, 7, 8];
    case 'jupiter':
      return [5, 7, 9];
    case 'saturn':
      return [3, 7, 10];
    case 'rahu':
    case 'ketu':
      return [5, 7, 9];
    default:
      return [7];
  }
}

function formatOrdinalEn(n: number): string {
  if (n === 1) return '1st';
  if (n === 3) return '3rd';
  return `${n}th`;
}

function formatOrdinalHi(n: number): string {
  switch (n) {
    case 1:
      return 'युति (१ली)';
    case 3:
      return '३री दृष्टि';
    case 4:
      return '४थी दृष्टि';
    case 5:
      return '५वीं दृष्टि';
    case 7:
      return '७वीं दृष्टि';
    case 8:
      return '८वीं दृष्टि';
    case 9:
      return '९वीं दृष्टि';
    case 10:
      return '१०वीं दृष्टि';
    default:
      return `${n}वीं दृष्टि`;
  }
}

function buildDashaTransitOverlayCore(
  kundali: KundaliData,
  transitKundali: KundaliData,
  mahaKey: DashaPlanetKey,
  antarKey: DashaPlanetKey,
  referenceDate: Date
): DashaTransitOverlayData {
  const lagnaIdx = kundali.lagnaRashiIndex;
  const natalMoon = kundali.planets.find((p) => p.key === 'moon');
  const natalMoonRashi = natalMoon ? natalMoon.rashiIndex : lagnaIdx;

  const mahaNatal = kundali.planets.find((p) => p.key === mahaKey);
  const antarNatal = kundali.planets.find((p) => p.key === antarKey);
  const mahaNatalHouse = mahaNatal?.house ?? null;
  const antarNatalHouse = antarNatal?.house ?? null;

  const dateLabelEn = referenceDate.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const dateLabelHi = referenceDate.toLocaleDateString('hi-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const planets: ActiveTransitPlanetOverlay[] = [];
  const aspectRays: TransitHouseAspectRay[] = [];

  for (const tp of transitKundali.planets) {
    const key = tp.key as DashaPlanetKey;
    const psych = PLANET_PSYCH_PROFILES[key];
    if (!psych) continue;

    const transitHouseFromLagna = ((tp.rashiIndex - lagnaIdx + 12) % 12) + 1;
    const transitHouseFromMoon = ((tp.rashiIndex - natalMoonRashi + 12) % 12) + 1;
    const offsets = getParashariAspectOffsets(key);
    const aspectedHouses = offsets.map((off) => ((transitHouseFromLagna + off - 2) % 12) + 1);

    const isMaha = key === mahaKey;
    const isAntar = key === antarKey;
    const isFromDashaLord = isMaha || isAntar;
    const isBenefic = NATURAL_BENEFICS.has(key);

    const role: ActiveTransitPlanetOverlay['role'] =
      isMaha && isAntar
        ? 'both'
        : isMaha
        ? 'mahadasha'
        : isAntar
        ? 'antardasha'
        : isBenefic
        ? 'benefic'
        : 'malefic';

    const occupiesMahaHouse = mahaNatalHouse !== null && transitHouseFromLagna === mahaNatalHouse;
    const occupiesAntarHouse = antarNatalHouse !== null && transitHouseFromLagna === antarNatalHouse;

    let mahaAspectOffset: number | null = occupiesMahaHouse ? 1 : null;
    let antarAspectOffset: number | null = occupiesAntarHouse ? 1 : null;

    offsets.forEach((off, idx) => {
      const targetHouse = aspectedHouses[idx];
      const hitsMaha = mahaNatalHouse !== null && targetHouse === mahaNatalHouse;
      const hitsAntar = antarNatalHouse !== null && targetHouse === antarNatalHouse;

      if (hitsMaha && mahaAspectOffset === null) mahaAspectOffset = off;
      if (hitsAntar && antarAspectOffset === null) antarAspectOffset = off;

      const kind: TransitAspectKind = isFromDashaLord
        ? 'dasha-lord'
        : isBenefic
        ? 'benefic'
        : 'malefic';

      aspectRays.push({
        id: `${key}-${transitHouseFromLagna}-to-${targetHouse}-${off}`,
        fromPlanetKey: key,
        fromPlanetSymbol: tp.symbol,
        fromPlanetNameEn: psych.nameEn,
        fromPlanetNameHi: tp.nameHi,
        fromHouse: transitHouseFromLagna,
        toHouse: targetHouse,
        aspectOffset: off,
        aspectLabelEn: `${formatOrdinalEn(off)} Aspect`,
        aspectLabelHi: formatOrdinalHi(off),
        kind,
        hitsMahaNatalHouse: hitsMaha,
        hitsAntarNatalHouse: hitsAntar,
        isFromDashaLord,
      });
    });

    const aspectsMahaHouse = mahaAspectOffset !== null && mahaAspectOffset > 1;
    const aspectsAntarHouse = antarAspectOffset !== null && antarAspectOffset > 1;

    const hitTagsEn: string[] = [];
    const hitTagsHi: string[] = [];
    if (occupiesMahaHouse) {
      hitTagsEn.push(`Transiting Natal Mahadasha H${mahaNatalHouse}`);
      hitTagsHi.push(`जन्म महादशा भाव ${mahaNatalHouse} में गोचर`);
    } else if (aspectsMahaHouse && mahaAspectOffset) {
      hitTagsEn.push(`${formatOrdinalEn(mahaAspectOffset)} Drishti on MD H${mahaNatalHouse}`);
      hitTagsHi.push(`महादशा भाव ${mahaNatalHouse} पर ${formatOrdinalHi(mahaAspectOffset)}`);
    }
    if (occupiesAntarHouse && antarNatalHouse !== mahaNatalHouse) {
      hitTagsEn.push(`Transiting Natal Antardasha H${antarNatalHouse}`);
      hitTagsHi.push(`जन्म अन्तर्दशा भाव ${antarNatalHouse} में गोचर`);
    } else if (aspectsAntarHouse && antarAspectOffset && antarNatalHouse !== mahaNatalHouse) {
      hitTagsEn.push(`${formatOrdinalEn(antarAspectOffset)} Drishti on AD H${antarNatalHouse}`);
      hitTagsHi.push(`अन्तर्दशा भाव ${antarNatalHouse} पर ${formatOrdinalHi(antarAspectOffset)}`);
    }

    const summaryEn =
      hitTagsEn.length > 0
        ? hitTagsEn.join(' · ')
        : `Activating ${HOUSE_DOMAIN_EN[transitHouseFromLagna]} (H${transitHouseFromLagna} Lagna, H${transitHouseFromMoon} Moon).`;

    const summaryHi =
      hitTagsHi.length > 0
        ? hitTagsHi.join(' · ')
        : `लग्न से भाव ${transitHouseFromLagna} व चन्द्र से भाव ${transitHouseFromMoon} में सक्रिय गोचर।`;

    planets.push({
      key,
      symbol: tp.symbol,
      nameEn: psych.nameEn,
      nameHi: tp.nameHi,
      rashiIndex: tp.rashiIndex,
      rashiEn: RASHI_EN_BY_INDEX[tp.rashiIndex] ?? '—',
      rashiHi: tp.rashiNameHi,
      degreeInRashi: tp.degreeInRashi,
      isRetrograde: tp.isRetrograde,
      transitHouseFromLagna,
      transitHouseFromMoon,
      aspectOffsets: offsets,
      aspectedHouses,
      role,
      occupiesMahaHouse,
      occupiesAntarHouse,
      aspectsMahaHouse,
      aspectsAntarHouse,
      mahaAspectOffset,
      antarAspectOffset,
      summaryEn,
      summaryHi,
    });
  }

  // Sort planets so Mahadasha & Antardasha lords appear first, followed by Dasha-house activators
  const roleWeight = (p: ActiveTransitPlanetOverlay): number => {
    if (p.role === 'both') return 0;
    if (p.role === 'mahadasha') return 1;
    if (p.role === 'antardasha') return 2;
    if (p.occupiesMahaHouse || p.occupiesAntarHouse || p.aspectsMahaHouse || p.aspectsAntarHouse) {
      return 3;
    }
    return 4;
  };
  planets.sort((a, b) => roleWeight(a) - roleWeight(b));

  // Build 12 House Slots oriented from Natal Lagna
  const houses: TransitOverlayHouseSlot[] = Array.from({ length: 12 }, (_, idx) => {
    const houseNum = idx + 1;
    const rashiIndex = (lagnaIdx + idx) % 12;
    const natalInHouse = kundali.planets
      .filter((p) => p.house === houseNum)
      .map((p) => p.symbol);
    const transitInHouse = planets.filter((p) => p.transitHouseFromLagna === houseNum);
    const incomingAspectCount = aspectRays.filter((r) => r.toHouse === houseNum).length;

    return {
      houseNum,
      rashiIndex,
      rashiShortEn: RASHI_SHORT_EN_LIST[rashiIndex],
      rashiShortHi: RASHI_SHORT_HI_LIST[rashiIndex],
      isMahaNatalHouse: mahaNatalHouse === houseNum,
      isAntarNatalHouse: antarNatalHouse === houseNum,
      natalPlanetSymbols: natalInHouse,
      transitPlanets: transitInHouse,
      incomingAspectCount,
    };
  });

  const dashaHitRays = aspectRays.filter(
    (r) => r.hitsMahaNatalHouse || r.hitsAntarNatalHouse
  );

  const mahaTransit = planets.find((p) => p.key === mahaKey);
  const antarTransit = planets.find((p) => p.key === antarKey);

  const headlineEn =
    mahaTransit && antarTransit
      ? `${mahaTransit.nameEn} transits H${mahaTransit.transitHouseFromLagna} & ${antarTransit.nameEn} transits H${antarTransit.transitHouseFromLagna} · ${dashaHitRays.length} live aspect hit${dashaHitRays.length === 1 ? '' : 's'} on your Dasha houses`
      : `${dashaHitRays.length} live planetary aspect hits on your active Dasha houses`;

  const headlineHi =
    mahaTransit && antarTransit
      ? `गोचर ${mahaTransit.nameHi} भाव ${mahaTransit.transitHouseFromLagna} में एवं ${antarTransit.nameHi} भाव ${antarTransit.transitHouseFromLagna} में · दशा भावों पर ${dashaHitRays.length} सक्रिय दृष्टियाँ`
      : `आपकी सक्रिय दशा भावों पर ${dashaHitRays.length} लाइव गोचर दृष्टियाँ`;

  return {
    dateLabelEn,
    dateLabelHi,
    mahaNatalHouse,
    antarNatalHouse,
    mahaPlanetKey: mahaKey,
    antarPlanetKey: antarKey,
    houses,
    planets,
    aspectRays,
    dashaHitRays,
    headlineEn,
    headlineHi,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function buildDashaTransitOverlay(
  ...args: Parameters<typeof buildDashaTransitOverlayCore>
): ReturnType<typeof buildDashaTransitOverlayCore> {
  return withPlain(attachTransitOverlayPlain, buildDashaTransitOverlayCore(...args));
}
