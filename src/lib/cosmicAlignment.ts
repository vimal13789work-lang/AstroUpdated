import { daySky, moonStrength } from './muhuratRules';
import { attachAlignmentPlain, type PlainReading, withPlain } from './plainReading';
import {
  PanchangData,
  ChandraGocharData,
  formatTimeShortHi,
  resolveActiveHora,
} from './vedicPanchang';
import { KundaliData } from './vedicKundali';

export interface MoonSignFocusData {
  rashiIndex: number;
  rashiNameHi: string;
  rashiNameEn: string;
  symbol: string;
  elementHi: string;
  elementEn: string;
  elementIcon: string;
  headlineHi: string;
  headlineEn: string;
  mindsetGuidanceHi: string;
  mindsetGuidanceEn: string;
  actionableTipHi: string;
  actionableTipEn: string;
  pitfallToAvoidHi: string;
  pitfallToAvoidEn: string;
  microPracticeHi: string;
  microPracticeEn: string;
  lordNameHi: string;
  degreesFormatted: string;
  progressPct: number;
  hoursUntilNextTransit?: number;
  transitHouseFromLagna?: number;
  chandrabalaHouse?: number;
  isChandrabalaFavorable?: boolean;
}

export interface TithiActionData {
  tithiNumber: number; // 1..30
  nameHi: string;
  nameEn: string;
  pakshaHi: string;
  pakshaEn: string;
  tithiGroupHi: string;
  tithiGroupEn: string;
  qualityBadgeHi: string;
  qualityBadgeEn: string;
  headlineHi: string;
  headlineEn: string;
  mindfulActionHi: string;
  mindfulActionEn: string;
  recommendedActivitiesHi: string[];
  recommendedActivitiesEn: string[];
  activitiesToAvoidHi: string[];
  activitiesToAvoidEn: string[];
  mindfulReflectionHi: string;
  mindfulReflectionEn: string;
  deityHi: string;
  deityEn: string;
  endTimeMinutes: number | null;
  endTimeFormatted: string;
}

export interface NakshatraRhythmData {
  nameHi: string;
  nameEn: string;
  pada: number;
  natureHi: string;
  natureEn: string;
  lordHi: string;
  deityHi: string;
  flowStateHi: string;
  flowStateEn: string;
  workCadenceHi: string;
  workCadenceEn: string;
}

export interface LiveHoraWindowData {
  horaLordHi: string;
  horaLordEn: string;
  isDayHora: boolean;
  idealActionHi: string;
  idealActionEn: string;
  minutesRemaining: number;
  timeRangeFormatted: string;
}

export interface CosmicAlignmentSummary {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  dateFormattedHi: string;
  dateFormattedEn: string;
  moonFocus: MoonSignFocusData;
  tithiAction: TithiActionData;
  nakshatraRhythm: NakshatraRhythmData;
  liveHora: LiveHoraWindowData;
  oneLineDailyAlignmentHi: string;
  oneLineDailyAlignmentEn: string;
}

const MOON_SIGN_ALIGNMENT: Record<
  number,
  {
    nameEn: string;
    elementEn: string;
    elementIcon: string;
    headlineHi: string;
    headlineEn: string;
    mindsetHi: string;
    mindsetEn: string;
    actionTipHi: string;
    actionTipEn: string;
    pitfallHi: string;
    pitfallEn: string;
    microPracticeHi: string;
    microPracticeEn: string;
  }
> = {
  0: {
    nameEn: 'Aries (Mesha)',
    elementEn: 'Fire (Agni) · Cardinal',
    elementIcon: 'local_fire_department',
    headlineHi: 'साहसिक पहल, संकल्प-शक्ति व त्वरित क्रियान्वयन',
    headlineEn: 'Pioneering Drive & Courageous Initiative',
    mindsetHi: 'आज का दिन अनिश्चय त्याग कर लंबित कार्यों को गति देने और नए विचारों पर तुरंत कदम उठाने का है।',
    mindsetEn: 'Channel fresh vitality to break through procrastination and take clear, decisive ownership.',
    actionTipHi: 'सबसे चुनौतीपूर्ण कार्य को दिन के पहले २ घंटों में पूरा करें; बहाने बनाने से बचें।',
    actionTipEn: 'Tackle your highest-friction priority in the first 90 minutes while adrenaline is pure.',
    pitfallHi: 'जल्दबाजी में दूसरों की बात काटे बिना धैर्य से सुनें; अधीरता से बचें।',
    pitfallEn: 'Avoid impulsive sarcasm or snapping at collaborators moving at a measured pace.',
    microPracticeHi: '३ गहरी प्राणायाम श्वास लेकर रीढ़ सीधी करें और आज का मुख्य संकल्प मन में दोहराएँ।',
    microPracticeEn: 'Take 3 sharp diaphragmatic breaths, straighten your posture, and lock in your core priority.',
  },
  1: {
    nameEn: 'Taurus (Vrishabha)',
    elementEn: 'Earth (Prithvi) · Fixed (Moon Exalted)',
    elementIcon: 'terrain',
    headlineHi: 'स्थिरता, कृतज्ञता, पक्की नींव व इंद्रिय विश्राम',
    headlineEn: 'Grounded Craft, Sensory Stillness & Foundations',
    mindsetHi: 'चन्द्रमा की उच्च राशि — मन में गहरी शांति, सौहार्द और कार्यों को धैर्यपूर्वक संपन्न करने की क्षमता।',
    mindsetEn: 'Exalted lunar tranquility — optimal for durable builds, sensory gratitude, and patient mastery.',
    actionTipHi: 'गुणवत्ता पर ध्यान दें; हड़बड़ाहट के बजाय हर कार्य को सुंदरता और स्थायित्व के साथ करें।',
    actionTipEn: 'Focus on craftsmanship over rush; refine existing systems with unhurried excellence.',
    pitfallHi: 'आलस्य या सुख-सुविधाओं के लोभ में जरूरी निर्णयों को टालने से बचें।',
    pitfallEn: 'Guard against stubborn inertia or letting passive comfort delay necessary check-ins.',
    microPracticeHi: 'पेय जल या भोजन को शांत भाव से स्वाद लेकर ग्रहण करें; १० सेकंड प्रकृति या खुली हवा को निहारें।',
    microPracticeEn: 'Drink warm water mindfully; gaze at green foliage for 10 seconds to ground somatic calm.',
  },
  2: {
    nameEn: 'Gemini (Mithuna)',
    elementEn: 'Air (Vayu) · Dual',
    elementIcon: 'air',
    headlineHi: 'जिज्ञासु चिंतन, त्वरित संवाद व नवीन ज्ञान-अर्जन',
    headlineEn: 'Intellectual Synthesis, Agile Networking & Wit',
    mindsetHi: 'विचारों का त्वरित आदान-प्रदान, लेखन, नई तकनीक सीखने और संप्रेषण के लिए श्रेष्ठ दिन।',
    mindsetEn: 'High cognitive velocity — ideal for drafting proposals, creative synthesis, and lively dialogue.',
    actionTipHi: 'जटिल विचारों को सरल शब्दों में लिखकर साझा करें; महत्वपूर्ण ईमेल या संवाद आज निपटाएँ।',
    actionTipEn: 'Distill complex ideas into crisp bullet points; execute overdue communication threads.',
    pitfallHi: 'एक साथ बहुत से काम शुरू करके किसी को अधूरा छोड़ने (Mental Scatter) से बचें।',
    pitfallEn: 'Resist opening 20 new research tabs; finish one concise deliverable before pivoting.',
    microPracticeHi: 'आँखें बंद कर २ मिनट केवल अपनी नासिका से आ-जा रही श्वास पर ध्यान केंद्रित करें।',
    microPracticeEn: 'Close eyes and track 10 rhythmic nostril breaths to anchor scattered mental static.',
  },
  3: {
    nameEn: 'Cancer (Karka)',
    elementEn: 'Water (Jala) · Cardinal (Moon Own Sign)',
    elementIcon: 'water_drop',
    headlineHi: 'भावनात्मक गहराई, आत्मीय पोषण व अंतर्ज्ञान',
    headlineEn: 'Intuitive Attunement, Emotional Sanctuary & Care',
    mindsetHi: 'चन्द्रमा की स्वराशि — सूक्ष्म भावनाओं को समझने, परिवार का ध्यान रखने और अंतरात्मा की आवाज सुनने का समय।',
    mindsetEn: 'Moon in its home sign — heightened intuition, empathic resonance, and domestic restoration.',
    actionTipHi: 'अपने आंतरिक संवेगों का सम्मान करें; भावनात्मक रूप से सुरक्षित परिवेश में रचनात्मक कार्य करें।',
    actionTipEn: 'Trust your first intuitive gut hit; carve out focused work sanctuary away from social noise.',
    pitfallHi: 'अतीत की अप्रिय स्मृतियों में डूबने या दूसरों की नकारात्मकता को सोखने से बचें।',
    pitfallEn: 'Avoid brooding over old slights or making irrevocable plans while emotionally depleted.',
    microPracticeHi: 'हृदय चक्र पर हाथ रखकर एक बार “ॐ” का शांत गुंजन करें और स्वयं के प्रति दया भाव लाएँ।',
    microPracticeEn: 'Place a gentle palm over your heart center; exhale slowly with a soothing hum.',
  },
  4: {
    nameEn: 'Leo (Simha)',
    elementEn: 'Fire (Agni) · Fixed',
    elementIcon: 'wb_sunny',
    headlineHi: 'आत्म-विश्वास, उदार नेतृत्व व प्रामाणिक अभिव्यक्ति',
    headlineEn: 'Sovereign Presence, Creative Courage & Radiance',
    mindsetHi: 'अपनी स्वाभाविक प्रतिभा को निखारने, मंच पर आने और बिना झिझक अपनी बात रखने का तेजस्वी दिन।',
    mindsetEn: 'Magnanimous solar energy — lead with generosity, present bold vision, and inspire your circle.',
    actionTipHi: 'पहल करें और आगे बढ़कर टीम या परिवार का मार्गदर्शन करें; उदारता से दूसरों की सराहना करें।',
    actionTipEn: 'Step up to anchor the room; deliver feedback with warmth and acknowledge collaborators openly.',
    pitfallHi: 'आलोचना को अहंकार पर चोट न मानें; दूसरों के विचार सुनने की विनम्रता रखें।',
    pitfallEn: 'Do not mistake constructive dissent for disloyalty; let quiet excellence speak louder than pride.',
    microPracticeHi: 'सीधे खड़े होकर कंधे पीछे करें, चेहरे पर सौम्य मुस्कान लाएँ और सूर्य के प्रकाश का ध्यान करें।',
    microPracticeEn: 'Roll shoulders back, lift the chin, and visualize warm golden light filling your chest.',
  },
  5: {
    nameEn: 'Virgo (Kanya)',
    elementEn: 'Earth (Prithvi) · Dual',
    elementIcon: 'fact_check',
    headlineHi: 'सूक्ष्म विश्लेषण, व्यवस्था, स्वास्थ्य-शुद्धि व दक्षता',
    headlineEn: 'Precision Craft, Systematic Order & Service',
    mindsetHi: 'बारीकियों को पकड़ने, अव्यवस्था को सुलझाने और दैनिक जीवनशैली को व्यवस्थित करने हेतु अनुकूल।',
    mindsetEn: 'Analytical clarity — optimal for auditing numbers, pruning operational bloat, and health refinement.',
    actionTipHi: 'कार्यस्थल और डिजिटल फाइलों को व्यवस्थित करें; स्वास्थ्यवर्धक आहार व दिनचर्या पर ध्यान दें।',
    actionTipEn: 'Clean your immediate desk space; optimize code or spreadsheets with methodical focus.',
    pitfallHi: 'अति-आलोचना (Over-criticism) या पूर्णतावाद के चक्कर में काम में देरी न करें।',
    pitfallEn: 'Do not let perfectionism paralyze shipping; good execution today beats imaginary perfection.',
    microPracticeHi: 'अपने कार्यक्षेत्र से ३ व्यर्थ वस्तुएँ तुरंत हटाएँ और गहरी श्वास लेकर मन को हल्का करें।',
    microPracticeEn: 'Toss 3 pieces of clutter from your visual field; feel somatic tension release with a slow exhale.',
  },
  6: {
    nameEn: 'Libra (Tula)',
    elementEn: 'Air (Vayu) · Cardinal',
    elementIcon: 'balance',
    headlineHi: 'सौंदर्य बोध, सामंजस्य, न्यायसंगत संतुलन व मधुर संबंध',
    headlineEn: 'Relational Resonance, Aesthetic Grace & Equity',
    mindsetHi: 'पारस्परिक मतभेदों को सुलझाने, कलात्मक कार्यों और निष्पक्ष निर्णय लेने का सुंदर समय।',
    mindsetEn: 'Harmonious diplomacy — superb for negotiation, aesthetic design, and win-win consensus.',
    actionTipHi: 'कठिन बातचीत में भी शालीनता और संतुलन बनाए रखें; अपने परिवेश को सुंदर व स्वच्छ रखें।',
    actionTipEn: 'Seek collaborative common ground; refine the aesthetic polish of whatever you present.',
    pitfallHi: 'दूसरों को प्रसन्न रखने के चक्कर में अपनी आवश्यक प्राथमिकताओं की अनदेखी न करें।',
    pitfallEn: 'Avoid chronic indecision or sugarcoating crucial boundaries just to avoid brief tension.',
    microPracticeHi: 'हथेलियों को आपस में रगड़कर आँखों पर रखें और भीतर के द्वंद्व को शांत करें।',
    microPracticeEn: 'Cup warm rubbed palms over your eyes; invite balanced clarity into both hemispheres.',
  },
  7: {
    nameEn: 'Scorpio (Vrischika)',
    elementEn: 'Water (Jala) · Fixed (Moon Debilitated)',
    elementIcon: 'psychology',
    headlineHi: 'गहन अंतर्दृष्टि, मनोवैज्ञानिक रूपांतरण व एकाग्र सत्य',
    headlineEn: 'Psychological Alchemy, Depth Focus & Resolve',
    mindsetHi: 'सतही बातों से परे जाकर मूल कारणों को समझने, आंतरिक भय को जीतने और मौन साधना का काल।',
    mindsetEn: 'Penetrating depth perception — confront root truths, unblock psychological deadlocks, and heal.',
    actionTipHi: 'अनावश्यक बहस से दूर रहकर चुपचाप अपने मुख्य लक्ष्य पर गहरी एकाग्रता से काम करें।',
    actionTipEn: 'Work behind closed doors on strategic essentials; let results announce themselves.',
    pitfallHi: 'अविश्वास, ईर्ष्या या गुप्त आशंकाओं को मन पर हावी न होने दें; क्षमा का अभ्यास करें।',
    pitfallEn: 'Resist paranoia or spiraling into suspicious assumptions; ground in observable facts.',
    microPracticeHi: '१० सेकंड नाभि पर ध्यान केंद्रित कर स्थिर श्वास लें और नकारात्मक विचार विसर्जित करें।',
    microPracticeEn: 'Anchor attention deep in the naval center; exhale unexpressed resentment into the earth.',
  },
  8: {
    nameEn: 'Sagittarius (Dhanu)',
    elementEn: 'Fire (Agni) · Dual',
    elementIcon: 'explore',
    headlineHi: 'उच्च जीवन-दृष्टि, आशावाद, धर्म व ज्ञान-विस्तार',
    headlineEn: 'Expansive Perspective, Dharmic Ideals & Vision',
    mindsetHi: 'दीर्घकालिक क्षितिज देखने, बड़े लक्ष्यों की रूपरेखा बनाने और ज्ञानवर्धक अध्ययन के लिए उत्तम।',
    mindsetEn: 'Expansive optimism — step out of micro-weeds to orient toward foundational values and truth.',
    actionTipHi: 'सार्थक पुस्तकें पढ़ें या अनुभवी व्यक्तियों से मार्गदर्शन लें; आशावादी दृष्टिकोण रखें।',
    actionTipEn: 'Review your 12-month horizon; seek counsel from a trusted mentor who challenges your scope.',
    pitfallHi: 'अति-उत्साह में ऐसे वादे न करें जिन्हें पूरा करना व्यावहारिक रूप से कठिन हो।',
    pitfallEn: 'Guard against overpromising out of sheer exuberance; verify logistics before shaking hands.',
    microPracticeHi: 'आकाश की ओर देखते हुए ३ गहरी श्वास लें और जीवन के व्यापक उद्देश्य का स्मरण करें।',
    microPracticeEn: 'Look up toward the open sky; take 3 spacious breaths and reconnect with your North Star.',
  },
  9: {
    nameEn: 'Capricorn (Makara)',
    elementEn: 'Earth (Prithvi) · Cardinal',
    elementIcon: 'architecture',
    headlineHi: 'अनुशासित परिश्रम, यथार्थवाद, कर्तव्य व स्थायी निर्माण',
    headlineEn: 'Stoic Execution, Pragmatic Realism & Durability',
    mindsetHi: 'भावनाओं के भटकाव से दूर रहकर व्यावहारिक उत्तरदायित्वों को क्रमबद्ध तरीके से पूरा करने का दिन।',
    mindsetEn: 'Grounded executive realism — eliminate fluff, honor commitments, and build durable assets.',
    actionTipHi: 'कार्यों की स्पष्ट सूची बनाएँ और एक समय में एक ही काम पर अडिग रहकर निष्ठा से जुटें।',
    actionTipEn: 'Enforce a sequential checklist; execute difficult obligations with quiet, steady perseverance.',
    pitfallHi: 'मन को बहुत कठोर या निराशावादी न बनने दें; अपनों के साथ स्नेह का संवाद रखें।',
    pitfallEn: 'Do not succumb to cynical exhaustion; schedule a non-negotiable pause for nourishment.',
    microPracticeHi: 'दोनों पैरों को ज़मीन पर मजबूती से टिकाकर अनुभव करें कि आप पूर्णतः सुरक्षित व स्थिर हैं।',
    microPracticeEn: 'Press soles flat into the floor; sense structural gravity supporting every vertebra.',
  },
  10: {
    nameEn: 'Aquarius (Kumbha)',
    elementEn: 'Air (Vayu) · Fixed',
    elementIcon: 'hub',
    headlineHi: 'अपरंपरागत नवाचार, सामूहिकता व भविष्योन्मुखी विचार',
    headlineEn: 'Unorthodox Innovation, Systemic Vision & Ideals',
    mindsetHi: 'पुरानी सीमाओं से बाहर सोचने, समुदाय के कल्याण और तकनीकी प्रयोगों के लिए ऊर्जावान समय।',
    mindsetEn: 'Frontier perspective — question legacy assumptions, leverage collective networks, and experiment.',
    actionTipHi: 'किसी पुरानी समस्या को नए दृष्टिकोण से हल करें; समान विचारधारा वाले मित्रों से विचार साझा करें।',
    actionTipEn: 'Prototype an unconventional angle on a stubborn roadblock; poll trusted peers for diverse feedback.',
    pitfallHi: 'अत्यधिक बौद्धिक विरक्ति के कारण अपनों की मानवीय भावनाओं की उपेक्षा करने से बचें।',
    pitfallEn: 'Avoid emotional detachment that dismisses people’s feelings as mere operational bugs.',
    microPracticeHi: 'श्वास छोड़ते हुए मन से सभी पूर्वाग्रहों को मुक्त करें और नवीन चेतना का स्वागत करें।',
    microPracticeEn: 'Exhale with parted lips, releasing rigid dogma to make room for unexpected insight.',
  },
  11: {
    nameEn: 'Pisces (Meena)',
    elementEn: 'Water (Jala) · Dual',
    elementIcon: 'spa',
    headlineHi: 'आध्यात्मिक शांति, सूक्ष्म अंतर्ज्ञान, करुणा व समर्पण',
    headlineEn: 'Intuitive Stillness, Compassionate Flow & Surrender',
    mindsetHi: 'कोलाहल से हटकर एकांत, ध्यान, रचनात्मक कल्पना और ईश्वर के प्रति कृतज्ञता व्यक्त करने का पावन दिन।',
    mindsetEn: 'Contemplative surrender — let go of hyper-control, tune into creative flow, and practice grace.',
    actionTipHi: 'सहानुभूति और क्षमा का भाव रखें; संगीत, कला या ध्यान के माध्यम से मन को तृप्त करें।',
    actionTipEn: 'Engage in creative or meditative immersion; replace aggressive force with effortless flow.',
    pitfallHi: 'यथार्थ से पलायन करने या जिम्मेदारियों को भूलकर दिवास्वप्नों में खोने से बचें।',
    pitfallEn: 'Guard against escapism or vague boundary confusion; anchor intuition in practical checkpoints.',
    microPracticeHi: '५ मिनट मौन बैठकर यह स्मरण करें: “मैं जो भी कर रहा हूँ, वह सब उस परम चेतना को समर्पित है।”',
    microPracticeEn: 'Sit in stillness for 3 minutes, silently repeating: “I release control; grace guides my next step.”',
  },
};

const TITHI_GROUP_DATA: Record<
  string,
  {
    groupEn: string;
    actionTypeEn: string;
    headlineHi: string;
    headlineEn: string;
    guidanceHi: string;
    guidanceEn: string;
    dosHi: string[];
    dosEn: string[];
    dontsHi: string[];
    dontsEn: string[];
  }
> = {
  नन्दा: {
    groupEn: 'Nanda (Joyous / Prosperity)',
    actionTypeEn: 'Initiation, Creative Joy & New Seedings',
    headlineHi: 'नवीन आरंभ, उत्साह, उत्सव व रचनात्मक बीज बोने का दिन',
    headlineEn: 'Fostering Joy, Fresh Beginnings & Harmonious Ventures',
    guidanceHi: 'नन्दा तिथि मन में उल्लास और नए उपक्रमों की शुभ नींव रखने हेतु फलदायी मानी जाती है।',
    guidanceEn: 'Nanda lunar days radiate auspicious momentum for launching creative work and building goodwill.',
    dosHi: ['नवीन योजना का आरंभ', 'कला, संगीत व वस्त्र सज्जा', 'मित्र मिलन व उत्सव भाव'],
    dosEn: ['Initiating thoughtful new projects', 'Art, design and joyful collaboration', 'Cultivating cheerfulness'],
    dontsHi: ['कटु विवाद व संकीर्णता', 'अनावश्यक शोक या चिंता'],
    dontsEn: ['Petty squabbles and pessimism', 'Dragging unresolved grief into fresh plans'],
  },
  भद्रा: {
    groupEn: 'Bhadra (Auspicious / Durable)',
    actionTypeEn: 'Stability, Durability & Long-Range Growth',
    headlineHi: 'स्थायी संरचना, समझौते, यात्रा व कल्याणकारी कार्य',
    headlineEn: 'Durable Foundations, Solid Agreements & Welfare',
    guidanceHi: 'भद्रा तिथि दीर्घकालिक स्थिरता और कल्याणकारी निर्माण कार्यों के लिए सर्वोत्तम मानी जाती है।',
    guidanceEn: 'Bhadra dates provide steady cosmic grounding for durable contracts, travel, and health roots.',
    dosHi: ['दीर्घकालिक अनुबंध व योजनाएँ', 'वाहन, भूमि व संपत्ति कार्य', 'यात्रा व सार्वजनिक कल्याण'],
    dosEn: ['Signing long-range agreements', 'Investments in durable infrastructure', 'Travel and civic commitments'],
    dontsHi: ['जल्दबाजी में शॉर्टकट लेना', 'अस्थिर या अस्थायी वादे'],
    dontsEn: ['Hastily cutting corners', 'Making promises you cannot structurally sustain'],
  },
  जया: {
    groupEn: 'Jaya (Victorious / Breakthrough)',
    actionTypeEn: 'Overcoming Obstacles, Courage & Triumph',
    headlineHi: 'कठिन चुनौतियों पर विजय, पराक्रम व बाधा निवारण',
    headlineEn: 'Conquering Obstacles, Decisive Action & Victory',
    guidanceHi: 'जया तिथि कठिन परिस्थितियों से पार पाने, संकल्प सिद्ध करने और विजय प्राप्त करने की शक्ति देती है।',
    guidanceEn: 'Jaya lunar days grant focused courage to demolish stubborn blocks and secure rightful breakthroughs.',
    dosHi: ['जटिल समस्याओं का समाधान', 'साहसिक निर्णय व वाद-विवाद निपटाना', 'शारीरिक साधना व खेल'],
    dosEn: ['Tackling stubborn backlogs', 'Holding decisive boundary discussions', 'Physical discipline and athletics'],
    dontsHi: ['अहंकार में दूसरों का उपहास', 'अनावश्यक क्रोध में निर्णय'],
    dontsEn: ['Arrogant gloating', 'Acting out of destructive, reactive anger'],
  },
  रिक्ता: {
    groupEn: 'Rikta (Cleansing / Pruning)',
    actionTypeEn: 'Pruning Clutter, Boundary Defense & Inner Cleaning',
    headlineHi: 'मानसिक शुद्धि, त्याग, अनावश्यक को छाँटना व मौन साधना',
    headlineEn: 'Conscious Pruning, Decluttering & Spiritual Stillness',
    guidanceHi: 'रिक्ता तिथि पर नए मांगलिक आरंभ टालकर पुराने बंधनों को काटने, घर/मन की सफाई और ध्यान करने का नियम है।',
    guidanceEn: 'Rikta dates are nature’s spiritual pruning window; avoid major material launches and focus on inner cleansing.',
    dosHi: ['अनावश्यक सामग्री व फाइलों का विसर्जन', 'शत्रु शमन, योग व शिव/दुर्गा उपासना', 'ऋणमुक्ति व आत्म-निरीक्षण'],
    dosEn: ['Decluttering physical and digital spaces', 'Disciplined yoga, mantra and introspection', 'Clearing outstanding debts'],
    dontsHi: ['विवाह, गृह-प्रवेश या नए व्यापार का उद्घाटन', 'बड़ा आर्थिक जोखिम लेना'],
    dontsEn: ['Inaugurating major weddings or property purchases', 'Taking reckless speculative gambles'],
  },
  पूर्णा: {
    groupEn: 'Poorna (Fullness / Culmination)',
    actionTypeEn: 'Culmination, Wholeness, Gratitude & Realization',
    headlineHi: 'कार्यों की पूर्णता, सर्वार्थ सिद्धि, सत्य व कृतज्ञता',
    headlineEn: 'Wholeness, Peaceful Culmination & Deep Realization',
    guidanceHi: 'पूर्णा तिथि सभी दिशाओं से पूर्णता, समृद्धि और आध्यात्मिक आशीर्वाद देने वाली श्रेष्ठ तिथि है।',
    guidanceEn: 'Poorna lunar days embody synthesis, abundance, and holistic alignment for celebrations and inner peace.',
    dosHi: ['महत्वपूर्ण लक्ष्यों को पूर्ण करना', 'दान, यज्ञ, सत्यनारायण पूजन व सत्संग', 'सुलह, पारिवारिक सौहार्द व उत्सव'],
    dosEn: ['Closing key milestones with excellence', 'Generous charity, meditation and gratitude', 'Reconciliation and peace treaties'],
    dontsHi: ['कृतघ्नता या स्वार्थपूर्ण छल', 'कलह अथवा अशोभनीय आचरण'],
    dontsEn: ['Ingratitude or deceitful conduct', 'Petty domestic bickering during sacred fullness'],
  },
};

const NAKSHATRA_NATURE_MAP: Record<
  string,
  {
    natureEn: string;
    flowStateHi: string;
    flowStateEn: string;
    cadenceHi: string;
    cadenceEn: string;
  }
> = {
  'क्षिप्र (लघु)': {
    natureEn: 'Swift & Light (Kshipra)',
    flowStateHi: 'त्वरित निर्णय, व्यापारिक लेन-देन व कार्य निपटाने का तीव्र प्रवाह',
    flowStateEn: 'High cognitive agility, rapid transactions, and agile execution',
    cadenceHi: 'छोटे-छोटे कार्यों को फुर्ती से पूरा करें; बैठकों में स्पष्ट व संक्षिप्त रहें।',
    cadenceEn: 'Knock out quick sprint tasks; keep meetings crisp and outcome-driven.',
  },
  'ध्रुव (स्थिर)': {
    natureEn: 'Fixed & Enduring (Dhruva)',
    flowStateHi: 'स्थायी नींव रखने, गहन एकाग्रता व दीर्घकालिक परियोजनाओं का प्रवाह',
    flowStateEn: 'Deep architectural focus, rock-solid endurance, and lasting foundations',
    cadenceHi: 'बिना भटकाव के ३-४ घंटे का डीप वर्क (Deep Work) सत्र आयोजित करें।',
    cadenceEn: 'Block an uninterrupted 3-hour deep work session for your most durable asset.',
  },
  'चर (चल)': {
    natureEn: 'Movable & Dynamic (Chara)',
    flowStateHi: 'गतिशीलता, यात्रा, तकनीक प्रयोग व लचीले बदलावों का प्रवाह',
    flowStateEn: 'Kinetic dynamism, mobility, experimentation, and adaptable pivots',
    cadenceHi: 'योजना में नए प्रयोग करें; शारीरिक गतिशीलता और अनुकूलन बनाए रखें।',
    cadenceEn: 'Embrace dynamic pivots; introduce technical iteration and movement.',
  },
  'मृदु (मैत्र)': {
    natureEn: 'Gentle & Harmonious (Mridu)',
    flowStateHi: 'सौहार्द, कला, साझेदारी व सुरुचिपूर्ण शिल्प का प्रवाह',
    flowStateEn: 'Gentle collaboration, aesthetic refinement, and diplomatic grace',
    cadenceHi: 'दूसरों के साथ मिलकर काम करें; संवाद में मधुरता और सम्मान रखें।',
    cadenceEn: 'Focus on relational bridges, creative design, and empathetic feedback.',
  },
  'उग्र (क्रूर)': {
    natureEn: 'Fierce & Bold (Ugra)',
    flowStateHi: 'साहस, कठिन सीमा-निर्धारण व बाधाओं को चीरने का तीव्र प्रवाह',
    flowStateEn: 'Intense courage, boundary defense, and dismantling stubborn roadblocks',
    cadenceHi: 'अप्रिय लेकिन आवश्यक काम पहले निपटाएँ; अपनी सीमाओं को दृढ़ रखें।',
    cadenceEn: 'Handle uncomfortable structural pruning; enforce firm boundaries.',
  },
  'मिश्र (साधारण)': {
    natureEn: 'Mixed & Balanced (Mishra)',
    flowStateHi: 'दैनिक कार्यों, शोध व संतुलन साधने का व्यावहारिक प्रवाह',
    flowStateEn: 'Pragmatic balance, routine maintenance, and measured research',
    cadenceHi: 'सामान्य दिनचर्या पर टिके रहें; नए बड़े जोखिम लेने के बजाय आधार मजबूत करें।',
    cadenceEn: 'Stick to steady daily execution; balance administrative maintenance with progress.',
  },
  'तीक्ष्ण (दारुण)': {
    natureEn: 'Sharp & Incisive (Tikshna)',
    flowStateHi: 'गूढ़ चिंतन, सर्जरी जैसे सटीक समाधान व पुराने बंधनों से मुक्ति',
    flowStateEn: 'Incisive diagnosis, root-cause audits, and radical pattern-breaking',
    cadenceHi: 'समस्या की जड़ तक पहुँचें; सतही उपायों के बजाय मूल कारण ठीक करें।',
    cadenceEn: 'Audit underlying root causes; excise outdated technical or emotional debt.',
  },
};

const HORA_ACTION_GUIDE: Record<
  string,
  {
    nameEn: string;
    idealActionHi: string;
    idealActionEn: string;
  }
> = {
  सूर्य: {
    nameEn: 'Sun (Surya)',
    idealActionHi: 'उच्च अधिकारियों से संपर्क, प्रशासनिक निर्णय, नेतृत्व व व्यक्तिगत संकल्प।',
    idealActionEn: 'Executive decisions, leadership check-ins, and high-visibility presentations.',
  },
  चन्द्र: {
    nameEn: 'Moon (Chandra)',
    idealActionHi: 'पारिवारिक सौहार्द, भोजन, रचनात्मक लेखन व भावनात्मक समन्वय।',
    idealActionEn: 'Empathetic communications, team morale checks, and creative ideation.',
  },
  मंगल: {
    nameEn: 'Mars (Mangal)',
    idealActionHi: 'शारीरिक व्यायाम, कठिन समस्याओं का सामना, तकनीकी व कानूनी कार्य।',
    idealActionEn: 'High-energy physical tasks, debugging difficult roadblocks, and athletic output.',
  },
  बुध: {
    nameEn: 'Mercury (Budha)',
    idealActionHi: 'व्यापारिक बातचीत, कोडिंग, हिसाब-किताब, लेखन व नए ज्ञान का अर्जन।',
    idealActionEn: 'Coding, data analysis, sending critical emails, and structured learning.',
  },
  बृहस्पति: {
    nameEn: 'Jupiter (Guru)',
    idealActionHi: 'रणनीतिक योजना, गुरु-परामर्श, अध्ययन, दान व बड़े दीर्घकालिक अनुबंध।',
    idealActionEn: 'Strategic roadmap planning, advisory meetings, mentorship, and high ethics.',
  },
  शुक्र: {
    nameEn: 'Venus (Shukra)',
    idealActionHi: 'कलात्मक डिज़ाइन, सौंदर्य प्रसाधन, मधुर संवाद व खरीदारी।',
    idealActionEn: 'UI/UX design polish, relational diplomacy, creative craft, and celebration.',
  },
  शनि: {
    nameEn: 'Saturn (Shani)',
    idealActionHi: 'गहन एकाग्रता, व्यवस्थित कार्य, पुराना हिसाब निपटाना व निष्काम सेवा।',
    idealActionEn: 'Deep architectural focus, tedious administrative cleanups, and patient routine.',
  },
};

function buildCosmicAlignmentSummaryCore(
  panchang: PanchangData,
  chandraGochar: ChandraGocharData,
  nowMinutes: number,
  kundali?: KundaliData
): CosmicAlignmentSummary {
  // 1. Moon Sign Alignment
  const rIdx = chandraGochar.currentRashi.nameHi
    ? Math.max(0, Math.min(11, Math.floor(chandraGochar.currentMoonLongitude / 30) % 12))
    : 0;
  const moonMeta = MOON_SIGN_ALIGNMENT[rIdx] ?? MOON_SIGN_ALIGNMENT[0];
  const rashiSpiritual = chandraGochar.currentRashi;

  const natalMoon = kundali?.planets.find((p) => p.key === 'moon');
  const transitHouseFromLagna = kundali
    ? ((rIdx - kundali.lagnaRashiIndex + 12) % 12) + 1
    : undefined;
  const moonBala = natalMoon ? moonStrength(natalMoon.rashiIndex, daySky(panchang)) : undefined;
  const chandrabalaHouse = moonBala?.house;
  const isChandrabalaFavorable = moonBala ? moonBala.quality === 'shubh' : undefined;

  const moonFocus: MoonSignFocusData = {
    rashiIndex: rIdx,
    rashiNameHi: rashiSpiritual.nameHi,
    rashiNameEn: moonMeta.nameEn,
    symbol: rashiSpiritual.symbol,
    elementHi: rashiSpiritual.elementHi,
    elementEn: moonMeta.elementEn,
    elementIcon: moonMeta.elementIcon,
    headlineHi: moonMeta.headlineHi,
    headlineEn: moonMeta.headlineEn,
    mindsetGuidanceHi: moonMeta.mindsetHi,
    mindsetGuidanceEn: moonMeta.mindsetEn,
    actionableTipHi: moonMeta.actionTipHi,
    actionableTipEn: moonMeta.actionTipEn,
    pitfallToAvoidHi: moonMeta.pitfallHi,
    pitfallToAvoidEn: moonMeta.pitfallEn,
    microPracticeHi: moonMeta.microPracticeHi,
    microPracticeEn: moonMeta.microPracticeEn,
    lordNameHi: rashiSpiritual.lordHi,
    degreesFormatted: `${chandraGochar.currentRashiDegree.toFixed(1)}°`,
    progressPct: Math.round(chandraGochar.currentRashiProgressPct),
    transitHouseFromLagna,
    chandrabalaHouse,
    isChandrabalaFavorable,
  };

  // 2. Tithi Action Alignment
  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const tithiNum = panchang.tithiNumber; // 1..30
  const isShukla = panchang.isShuklaPaksha;

  // Determine Tithi Group
  let groupKey = 'नन्दा';
  const subInfo = tithiLimb?.subInfoHi ?? '';
  if (subInfo.includes('नन्दा') || [1, 6, 11, 16, 21, 26].includes(tithiNum)) groupKey = 'नन्दा';
  else if (subInfo.includes('भद्रा') || [2, 7, 12, 17, 22, 27].includes(tithiNum)) groupKey = 'भद्रा';
  else if (subInfo.includes('जया') || [3, 8, 13, 18, 23, 28].includes(tithiNum)) groupKey = 'जया';
  else if (subInfo.includes('रिक्ता') || [4, 9, 14, 19, 24, 29].includes(tithiNum)) groupKey = 'रिक्ता';
  else groupKey = 'पूर्णा';

  const groupMeta = TITHI_GROUP_DATA[groupKey] ?? TITHI_GROUP_DATA['नन्दा'];

  const tithiNameHi = tithiLimb?.nameHi ?? `${panchang.pakshaHi} तिथि`;
  const tithiAction: TithiActionData = {
    tithiNumber: tithiNum,
    nameHi: tithiNameHi,
    nameEn: isShukla ? `Shukla ${tithiNum}` : `Krishna ${tithiNum > 15 ? tithiNum - 15 : tithiNum}`,
    pakshaHi: panchang.pakshaHi,
    pakshaEn: isShukla ? 'Waxing Moon (Shukla Paksha)' : 'Waning Moon (Krishna Paksha)',
    tithiGroupHi: `${groupKey} तिथि`,
    tithiGroupEn: groupMeta.groupEn,
    qualityBadgeHi: tithiLimb?.qualityLabelHi ?? 'शुभ',
    qualityBadgeEn: tithiLimb?.quality === 'ati-shubh' ? 'Highly Auspicious' : tithiLimb?.quality === 'shubh' ? 'Auspicious' : 'Moderate / Mindful',
    headlineHi: groupMeta.headlineHi,
    headlineEn: groupMeta.headlineEn,
    mindfulActionHi: groupMeta.guidanceHi,
    mindfulActionEn: groupMeta.guidanceEn,
    recommendedActivitiesHi: groupMeta.dosHi,
    recommendedActivitiesEn: groupMeta.dosEn,
    activitiesToAvoidHi: groupMeta.dontsHi,
    activitiesToAvoidEn: groupMeta.dontsEn,
    mindfulReflectionHi: tithiLimb?.guidanceHi ?? groupMeta.guidanceHi,
    mindfulReflectionEn: `Align your day with ${groupMeta.actionTypeEn.toLowerCase()} and observe non-reactive presence.`,
    deityHi: tithiLimb?.deityHi ?? 'परमेश्वर',
    deityEn: tithiLimb?.deityHi ?? 'Divine Presiding Energy',
    endTimeMinutes: tithiLimb?.endTimeMinutes ?? null,
    endTimeFormatted: tithiLimb?.endTimeMinutes !== null && tithiLimb?.endTimeMinutes !== undefined
      ? formatTimeShortHi(tithiLimb.endTimeMinutes)
      : '',
  };

  // 3. Nakshatra Flow Cadence
  const nakLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
  const nakNameHi = nakLimb?.nameHi ?? chandraGochar.currentNakshatraNameHi ?? 'नक्षत्र';
  const nakNatureHi = nakLimb?.natureHi ?? 'चर (चल)';
  const nakNatureMeta = NAKSHATRA_NATURE_MAP[nakNatureHi] ?? NAKSHATRA_NATURE_MAP['चर (चल)'];

  const nakshatraRhythm: NakshatraRhythmData = {
    nameHi: nakNameHi,
    nameEn: nakNameHi,
    pada: chandraGochar.currentNakshatraPada,
    natureHi: nakNatureHi,
    natureEn: nakNatureMeta.natureEn,
    lordHi: nakLimb?.lordHi ?? chandraGochar.currentNakshatraLordHi,
    deityHi: nakLimb?.deityHi ?? chandraGochar.currentNakshatraDeityHi,
    flowStateHi: nakNatureMeta.flowStateHi,
    flowStateEn: nakNatureMeta.flowStateEn,
    workCadenceHi: nakNatureMeta.cadenceHi,
    workCadenceEn: nakNatureMeta.cadenceEn,
  };

  // 4. Live Hora Window
  const horaState = resolveActiveHora(panchang, nowMinutes);
  const horaNameHi = horaState.activeHora.nameHi.replace(' की होरा', '').trim();
  const horaGuide = HORA_ACTION_GUIDE[horaNameHi] ?? HORA_ACTION_GUIDE['सूर्य'];
  const isDayHora =
    nowMinutes >= panchang.sunriseMinutes && nowMinutes < panchang.sunsetMinutes;

  const liveHora: LiveHoraWindowData = {
    horaLordHi: horaState.activeHora.nameHi,
    horaLordEn: `${horaGuide.nameEn} Hora`,
    isDayHora,
    idealActionHi: horaGuide.idealActionHi,
    idealActionEn: horaGuide.idealActionEn,
    minutesRemaining: horaState.remainingMinutes,
    timeRangeFormatted: `${formatTimeShortHi(horaState.activeHora.startMinutes)}–${formatTimeShortHi(horaState.activeHora.endMinutes)}`,
  };

  // 5. One-line daily alignment synthesis
  const oneLineDailyAlignmentHi = `आज ${moonFocus.rashiNameHi} चन्द्र गोचर एवं ${tithiAction.nameHi} का संयोग: “${moonFocus.actionableTipHi}”`;
  const oneLineDailyAlignmentEn = `${moonFocus.rashiNameEn} Moon with ${tithiAction.tithiGroupEn}: “${moonFocus.actionableTipEn}”`;

  return {
    dateFormattedHi: panchang.dateStrHi,
    dateFormattedEn: panchang.date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }),
    moonFocus,
    tithiAction,
    nakshatraRhythm,
    liveHora,
    oneLineDailyAlignmentHi,
    oneLineDailyAlignmentEn,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function buildCosmicAlignmentSummary(
  ...args: Parameters<typeof buildCosmicAlignmentSummaryCore>
): ReturnType<typeof buildCosmicAlignmentSummaryCore> {
  return withPlain(attachAlignmentPlain, buildCosmicAlignmentSummaryCore(...args));
}
