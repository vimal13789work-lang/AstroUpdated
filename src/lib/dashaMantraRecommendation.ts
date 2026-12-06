import { DashaPlanetKey } from './vimshottariDasha';
import { DeepDashaPlanetProfile } from './vedicDashaPsychology';

export type MantraVariantId = 'beej' | 'gayatri';

export interface DashaMantraRecommendation {
  planetKey: DashaPlanetKey;
  planetNameHi: string;
  planetNameEn: string;
  presidingDeityHi: string;
  presidingDeityEn: string;
  recommendedDayHi: string;
  recommendedDayEn: string;
  bestTimeHi: string;
  bestTimeEn: string;
  recommendedJapaCount: number;
  quickJapaCount: number;
  beejMantra: {
    titleHi: string;
    titleEn: string;
    devanagari: string;
    translit: string;
    meaningHi: string;
    meaningEn: string;
    chantScriptHi: string;
  };
  gayatriMantra: {
    titleHi: string;
    titleEn: string;
    devanagari: string;
    translit: string;
    meaningHi: string;
    meaningEn: string;
    chantScriptHi: string;
  };
  psychologicalBalance: {
    tensionToBalanceHi: string;
    tensionToBalanceEn: string;
    nadaMechanismHi: string;
    nadaMechanismEn: string;
    svaraCadenceHi: string;
    svaraCadenceEn: string;
    mudraAndPostureHi: string;
    mudraAndPostureEn: string;
  };
  ttsStyleHint: string;
}

interface GrahaMantraSpec {
  recommendedDayHi: string;
  recommendedDayEn: string;
  bestTimeHi: string;
  bestTimeEn: string;
  recommendedJapaCount: number;
  quickJapaCount: number;
  gayatriDevanagari: string;
  gayatriTranslit: string;
  gayatriMeaningHi: string;
  gayatriMeaningEn: string;
  nadaMechanismHi: string;
  nadaMechanismEn: string;
  svaraCadenceHi: string;
  svaraCadenceEn: string;
  mudraAndPostureHi: string;
  mudraAndPostureEn: string;
  ttsStyleHint: string;
}

const GRAHA_MANTRA_SPECS: Record<DashaPlanetKey, GrahaMantraSpec> = {
  sun: {
    recommendedDayHi: 'रविवार',
    recommendedDayEn: 'Sunday',
    bestTimeHi: 'सूर्योदय के १ घंटे भीतर',
    bestTimeEn: 'Within 1 hour of sunrise',
    recommendedJapaCount: 108,
    quickJapaCount: 12,
    gayatriDevanagari:
      'ॐ भास्कराय विद्महे महाद्युतिकराय धीमहि तन्नो आदित्यः प्रचोदयात्॥',
    gayatriTranslit:
      'Om Bhaskaraya Vidmahe Mahadyutikaraya Dhimahi Tanno Adityah Prachodayat',
    gayatriMeaningHi:
      'हम अनंत तेजस्वी सूर्य देव का ध्यान करते हैं; वे हमारी बुद्धि को सत्य, स्पष्टता और निष्काम नेतृत्व की ओर प्रेरित करें।',
    gayatriMeaningEn:
      'We meditate upon the radiant Solar Spirit; may that Supreme Light awaken steady clarity and humble leadership within us.',
    nadaMechanismHi:
      '‘ह्रां ह्रीं ह्रौं’ का दीर्घ नाद भ्रूमध्य और हृदय चक्र में संचित अहंकार की उष्णता को शांत कर आत्मविश्वास को सात्विक तेज में बदलता है।',
    nadaMechanismEn:
      'The resonant solar syllables channel excess fiery pride from defensive ego into calm, radiant self-respect and clear decision-making.',
    svaraCadenceHi: 'प्रत्येक मंत्र के अंत में ४ सेकंड शांत विश्राम व पूर्वाभिमुख दृष्टि',
    svaraCadenceEn: 'Steady diaphragmatic resonance facing East with a 4-second pause after each line',
    mudraAndPostureHi: 'सूर्य मुद्रा (अनामिका अंगूठे के मूल में) व सीधा मेरुदंड',
    mudraAndPostureEn: 'Surya Mudra (ring finger lightly held by thumb) with upright spine',
    ttsStyleHint:
      'Recite in a calm, luminous, deeply reverent Sanskrit Vedic chanting cadence with unhurried pauses between syllables.',
  },
  moon: {
    recommendedDayHi: 'सोमवार',
    recommendedDayEn: 'Monday',
    bestTimeHi: 'सायंकाल / चंद्रोदय बेला',
    bestTimeEn: 'Evening / Moonrise stillness',
    recommendedJapaCount: 108,
    quickJapaCount: 11,
    gayatriDevanagari:
      'ॐ पद्मध्वजाय विद्महे हेमरूपाय धीमहि तन्नो सोमः प्रचोदयात्॥',
    gayatriTranslit:
      'Om Padmadhvajaya Vidmahe Hemarupaya Dhimahi Tanno Somah Prachodayat',
    gayatriMeaningHi:
      'हम कमल-ध्वजधारी अमृत-स्वरूप सोमदेव का ध्यान करते हैं; वे हमारे मन को शीतल स्थिरता और भावनात्मक संतुलन प्रदान करें।',
    gayatriMeaningEn:
      'We meditate upon the serene, lotus-bannered Lunar Light; may Soma soothe emotional turbulence and grant inner tranquility.',
    nadaMechanismHi:
      '‘श्रां श्रीं श्रौं’ के कोमल श्वास-स्पंदन अत्यधिक चिंता, भावुक अस्थिरता और मन की चंचल तरंगों को शीतल लय में स्थिर करते हैं।',
    nadaMechanismEn:
      'Soft sibilant lunar vibrations lengthen the exhalation, soothing hyper-reactive emotional currents and easing night-time overthinking.',
    svaraCadenceHi: 'मृदु, मंद और शीतल स्वर में दीर्घ निःश्वास के साथ उच्चारण',
    svaraCadenceEn: 'Soft, unhurried whispering resonance synchronized with slow exhalations',
    mudraAndPostureHi: 'वरुण मुद्रा (कनिष्ठा व अंगूठे का स्पर्श) · पद्मासन या सुखासन',
    mudraAndPostureEn: 'Varuna Mudra (tip of little finger & thumb) seated comfortably',
    ttsStyleHint:
      'Chant softly and soothingly like an evening temple prayer, slow tempo, comforting and peaceful.',
  },
  mars: {
    recommendedDayHi: 'मंगलवार',
    recommendedDayEn: 'Tuesday',
    bestTimeHi: 'प्रातःकाल (सूर्योदय पश्चात)',
    bestTimeEn: 'Morning (post-sunrise)',
    recommendedJapaCount: 108,
    quickJapaCount: 21,
    gayatriDevanagari:
      'ॐ वीरध्वजाय विद्महे विघ्नहस्ताय धीमहि तन्नो भौमः प्रचोदयात्॥',
    gayatriTranslit:
      'Om Viradhvajaya Vidmahe Vighnahastaya Dhimahi Tanno Bhaumah Prachodayat',
    gayatriMeaningHi:
      'हम धैर्य और साहस के प्रतीक मंगल देव का स्मरण करते हैं; वे हमारे आवेग को संयम और धर्मनिष्ठ पराक्रम में रूपांतरित करें।',
    gayatriMeaningEn:
      'We contemplate the courageous Lord Mars; may he refine impulsive restlessness into disciplined courage and obstacle-clearing focus.',
    nadaMechanismHi:
      '‘क्रां क्रीं क्रौं’ की लयबद्ध ध्वनि मणिपुर चक्र में संचित क्रोध और अधीरता को निष्कासित कर शांत, केंद्रित संकल्प-शक्ति जगाती है।',
    nadaMechanismEn:
      'Crisp rhythmic syllables give restless Mars energy a clean acoustic outlet, cooling irritability into poised, deliberate willpower.',
    svaraCadenceHi: 'स्पष्ट, समतापूर्ण और नियंत्रित श्वास में उच्चारण (अति-वेग से बचें)',
    svaraCadenceEn: 'Measured, grounded pacing — avoid rushing syllables to cool reactive haste',
    mudraAndPostureHi: 'अंजलि या ध्यान मुद्रा · पीठ सीधी और कंधे शिथिल',
    mudraAndPostureEn: 'Dhyana Mudra with relaxed shoulders and grounded seated posture',
    ttsStyleHint:
      'Recite with clear, steady, grounded dignity—neither aggressive nor rushed, calm disciplined Vedic tone.',
  },
  mercury: {
    recommendedDayHi: 'बुधवार',
    recommendedDayEn: 'Wednesday',
    bestTimeHi: 'प्रातःकाल (अध्ययन पूर्व)',
    bestTimeEn: 'Morning (before mental work)',
    recommendedJapaCount: 108,
    quickJapaCount: 17,
    gayatriDevanagari:
      'ॐ गजध्वजाय विद्महे शुकहस्ताय धीमहि तन्नो बुधः प्रचोदयात्॥',
    gayatriTranslit:
      'Om Gajadhvajaya Vidmahe Shukahastaya Dhimahi Tanno Budhah Prachodayat',
    gayatriMeaningHi:
      'हम प्रज्ञा-स्वरूप बुध देव का ध्यान करते हैं; वे हमारे बिखरे विचारों को एक सूत्र में पिरोकर निर्मल विवेक प्रदान करें।',
    gayatriMeaningEn:
      'We invoke Mercury, Sovereign of Discernment; may Budha unite scattered thought into lucid intelligence and harmonious speech.',
    nadaMechanismHi:
      '‘ब्रां ब्रीं ब्रौं’ की नासिक्य और ओष्ठ्य ध्वनि वाणी की चंचलता और विश्लेषणात्मक तनाव को शांत कर एकाग्रता बढ़ाती है।',
    nadaMechanismEn:
      'Balanced labial and nasal resonance interrupts rapid mental chatter and anchors analytical overthinking into quiet coherence.',
    svaraCadenceHi: 'स्पष्ट उच्चारण, मध्य गति और श्वास-निःश्वास में एकरूपता',
    svaraCadenceEn: 'Articulate, unhurried cadence focusing on crisp syllable endings',
    mudraAndPostureHi: 'ज्ञान मुद्रा (तर्जनी व अंगूठे का स्पर्श) · पूर्व या उत्तर मुख',
    mudraAndPostureEn: 'Jnana Mudra (index finger & thumb touching) facing North or East',
    ttsStyleHint:
      'Clear, articulate, harmonious Sanskrit recitation with serene precision and peaceful intervals.',
  },
  jupiter: {
    recommendedDayHi: 'गुरुवार',
    recommendedDayEn: 'Thursday',
    bestTimeHi: 'ब्राह्म मुहूर्त / प्रातः',
    bestTimeEn: 'Brahma Muhurta / Dawn',
    recommendedJapaCount: 108,
    quickJapaCount: 19,
    gayatriDevanagari:
      'ॐ वृषभध्वजाय विद्महे क्रुणिहस्ताय धीमहि तन्नो गुरुः प्रचोदयात्॥',
    gayatriTranslit:
      'Om Vrishabhadhvajaya Vidmahe Krunihastaya Dhimahi Tanno Guruh Prachodayat',
    gayatriMeaningHi:
      'हम करुणा व ज्ञान के आगार देवगुरु बृहस्पति का ध्यान करते हैं; वे अहंकारी उपदेश के स्थान पर विनम्र प्रज्ञा जागृत करें।',
    gayatriMeaningEn:
      'We contemplate Brihaspati, Lord of Sacred Wisdom; may Guru awaken humble discernment beyond spiritual complacency.',
    nadaMechanismHi:
      '‘ग्रां ग्रीं ग्रौं’ का गंभीर नाद कंठ व हृदय को विस्तृत कर अति-आशावाद या जड़ धारणाओं के स्थान पर यथार्थ विवेक जगाता है।',
    nadaMechanismEn:
      'Warm resonant syllables quiet dogmatic certainty and reconnect expansive intellect with grounded compassion and listening.',
    svaraCadenceHi: 'गंभीर, मधुर और आस्थापूर्ण स्वर में मंद गति से पाठ',
    svaraCadenceEn: 'Warm, unhurried, deeply contemplative tone with spacious pauses',
    mudraAndPostureHi: 'आकाश मुद्रा या ज्ञान मुद्रा · पीले वस्त्र अथवा चंदन तिलक',
    mudraAndPostureEn: 'Jnana or Akasha Mudra in a quiet, clean space facing North-East',
    ttsStyleHint:
      'Recite in a warm, scholarly, serene temple priest cadence with calm gravity and resonance.',
  },
  venus: {
    recommendedDayHi: 'शुक्रवार',
    recommendedDayEn: 'Friday',
    bestTimeHi: 'प्रातः या गोधूलि संध्या',
    bestTimeEn: 'Morning or twilight dusk',
    recommendedJapaCount: 108,
    quickJapaCount: 16,
    gayatriDevanagari:
      'ॐ अश्वध्वजाय विद्महे धनुर्हस्ताय धीमहि तन्नो शुक्रः प्रचोदयात्॥',
    gayatriTranslit:
      'Om Ashvadhvajaya Vidmahe Dhanurhastaya Dhimahi Tanno Shukrah Prachodayat',
    gayatriMeaningHi:
      'हम संजीवनी विद्या के स्वामी शुक्राचार्य का स्मरण करते हैं; वे मोह-आसक्ति से परे विशुद्ध प्रेम व सृजनात्मक तृप्ति प्रदान करें।',
    gayatriMeaningEn:
      'We meditate upon Shukra, Master of Sanjivani Grace; may Venus lift sensory craving into refined joy and heartfelt harmony.',
    nadaMechanismHi:
      '‘द्रां द्रीं द्रौं’ की मधुर स्वर-लहरी बाहरी सुखों पर निर्भरता कम कर हृदय में आंतरिक संतोष और सौंदर्य-बोध विकसित करती है।',
    nadaMechanismEn:
      'Melodic harmonic recitation shifts attention away from external approval or sensory restlessness toward deep internal contentment.',
    svaraCadenceHi: 'मधुर, समस्वर और हृदय-केंद्रित सहज लय',
    svaraCadenceEn: 'Gentle, melodious cadence felt calmly at the heart center',
    mudraAndPostureHi: 'हृदय मुद्रा या पद्म मुद्रा · स्वच्छ, सुगंधित एकांत स्थान',
    mudraAndPostureEn: 'Padma or Hridaya Mudra in a tidy, serene room',
    ttsStyleHint:
      'Melodious, gentle, soothing devotional Sanskrit chanting with smooth harmonic flow.',
  },
  saturn: {
    recommendedDayHi: 'शनिवार',
    recommendedDayEn: 'Saturday',
    bestTimeHi: 'सायंकाल / गोधूलि बेला',
    bestTimeEn: 'Dusk / Sunset twilight',
    recommendedJapaCount: 108,
    quickJapaCount: 23,
    gayatriDevanagari:
      'ॐ काकध्वजाय विद्महे खड्गहस्ताय धीमहि तन्नो मन्दः प्रचोदयात्॥',
    gayatriTranslit:
      'Om Kakadhvajaya Vidmahe Khadgahastaya Dhimahi Tanno Mandah Prachodayat',
    gayatriMeaningHi:
      'हम कर्म-न्यायाधीश शनि देव का ध्यान करते हैं; वे मन से भय, अवसाद और आत्म-निंदा मिटाकर धैर्यशील समत्व प्रदान करें।',
    gayatriMeaningEn:
      'We contemplate Shani, Sovereign of Time and Karma; may Saturn dissolve dread and self-criticism into patient inner steadiness.',
    nadaMechanismHi:
      '‘प्रां प्रीं प्रौं’ का धीर कंपन तमस-जनित भय, एकाकीपन और विलंब की घबराहट को शांत कर धैर्य व कर्म-निष्ठा दृढ़ करता है।',
    nadaMechanismEn:
      'Deep, deliberate acoustic grounding stabilizes Vata-aggravated anxiety, loneliness, and harsh self-judgment into stoic equanimity.',
    svaraCadenceHi: 'अत्यंत धीमी, स्थिर और गंभीर ध्वनि — श्वास को लंबा रखें',
    svaraCadenceEn: 'Slow, measured, meditative chanting — prioritize calm continuity over speed',
    mudraAndPostureHi: 'प्राण मुद्रा या अभय मुद्रा · पश्चिमी या उत्तरी दिशा',
    mudraAndPostureEn: 'Prana Mudra (ring & little finger to thumb) for quiet vitality',
    ttsStyleHint:
      'Slow, steady, deep, reassuring devotional recitation with calm breathing intervals.',
  },
  rahu: {
    recommendedDayHi: 'बुधवार / शनिवार',
    recommendedDayEn: 'Wednesday / Saturday',
    bestTimeHi: 'रात्रि या संध्या एकांत',
    bestTimeEn: 'Quiet dusk or evening',
    recommendedJapaCount: 108,
    quickJapaCount: 18,
    gayatriDevanagari:
      'ॐ नागध्वजाय विद्महे पद्महस्ताय धीमहि तन्नो राहुः प्रचोदयात्॥',
    gayatriTranslit:
      'Om Nagadhvajaya Vidmahe Padmahastaya Dhimahi Tanno Rahuh Prachodayat',
    gayatriMeaningHi:
      'हम महामाया के पार देखने वाले राहु देव का ध्यान करते हैं; वे मानसिक भ्रम, अति-महत्वाकांक्षा और बेचैनी को स्पष्ट दृष्टि में बदलें।',
    gayatriMeaningEn:
      'We contemplate Rahu holding the lotus of discernment; may restless craving and mental fog give way to lucid focus.',
    nadaMechanismHi:
      '‘भ्रां भ्रीं भ्रौं’ की महाप्राण ध्वनि मस्तिष्क की अत्यधिक सूचना-अशांति को काटकर भ्रम और आवेगी लालसा से मन को विरक्त करती है।',
    nadaMechanismEn:
      'Grounded aspirate resonance interrupts obsessive over-stimulation and anchors scattered ambition back into present-moment clarity.',
    svaraCadenceHi: 'स्थिर नाभि-श्वास के साथ एक ही एकतान गति में पाठ',
    svaraCadenceEn: 'Anchor breath low in the belly with an unwavering, screen-free rhythm',
    mudraAndPostureHi: 'पृथ्वी मुद्रा (अनामिका व अंगूठे का स्पर्श) · भूमि पर आसन',
    mudraAndPostureEn: 'Prithvi Mudra (ring finger & thumb touching) on a floor mat for grounding',
    ttsStyleHint:
      'Deep, calm, grounding Sanskrit mantra recitation with firm clarity and unhurried stillness.',
  },
  ketu: {
    recommendedDayHi: 'मंगलवार / गुरुवार',
    recommendedDayEn: 'Tuesday / Thursday',
    bestTimeHi: 'प्रातःकाल शांत वेला',
    bestTimeEn: 'Quiet early morning',
    recommendedJapaCount: 108,
    quickJapaCount: 7,
    gayatriDevanagari:
      'ॐ अश्वध्वजाय विद्महे शूलहस्ताय धीमहि तन्नो केतुः प्रचोदयात्॥',
    gayatriTranslit:
      'Om Ashvadhvajaya Vidmahe Shulahastaya Dhimahi Tanno Ketuh Prachodayat',
    gayatriMeaningHi:
      'हम विवेक और मोक्ष के कारक केतु देव का ध्यान करते हैं; वे शुष्क अलगाव से बचाकर जीवन में करुण साक्षी-भाव जगाएँ।',
    gayatriMeaningEn:
      'We meditate upon Ketu, Torch of Inner Insight; may cold detachment mature into warm, grounded witness-consciousness.',
    nadaMechanismHi:
      '‘स्रां स्रीं स्रौं’ की सूक्ष्म ध्वनि अकारण उदासीनता व पलायनवादी वृत्ति को संतुलित कर व्यावहारिक कर्तव्य और आंतरिक शांति का सेतु बनाती है।',
    nadaMechanismEn:
      'Subtle upward resonance harmonizes sudden emotional withdrawal, bridging contemplative stillness with warm worldly engagement.',
    svaraCadenceHi: 'मौन अंतरालों सहित अत्यंत शांत व सौम्य पाठ',
    svaraCadenceEn: 'Quiet, intimate pace leaving 3 seconds of silent awareness between rounds',
    mudraAndPostureHi: 'हकीनी मुद्रा (सभी उंगलियों के अग्रभाग का स्पर्श) · एकाग्र ध्यान',
    mudraAndPostureEn: 'Hakini Mudra (all fingertips lightly joined) for balanced integration',
    ttsStyleHint:
      'Ultra-calm, subtle, meditative Vedic chanting with gentle silence between phrases.',
  },
};

export function buildDashaMantraRecommendation(
  mahaPlanet: DeepDashaPlanetProfile
): DashaMantraRecommendation {
  const spec = GRAHA_MANTRA_SPECS[mahaPlanet.planetKey];
  const beejDevanagari = `${mahaPlanet.sattvavajaya.peaceMantraHi}॥`;

  return {
    planetKey: mahaPlanet.planetKey,
    planetNameHi: mahaPlanet.nameHi,
    planetNameEn: mahaPlanet.nameEn,
    presidingDeityHi: mahaPlanet.sattvavajaya.presidingDeityHi,
    presidingDeityEn: mahaPlanet.sattvavajaya.presidingDeityEn,
    recommendedDayHi: spec.recommendedDayHi,
    recommendedDayEn: spec.recommendedDayEn,
    bestTimeHi: spec.bestTimeHi,
    bestTimeEn: spec.bestTimeEn,
    recommendedJapaCount: spec.recommendedJapaCount,
    quickJapaCount: spec.quickJapaCount,
    beejMantra: {
      titleHi: 'तांत्रोक्त शांति बीज मंत्र',
      titleEn: 'Tantrokta Peace Beej Mantra',
      devanagari: beejDevanagari,
      translit: mahaPlanet.sattvavajaya.peaceMantraTranslit,
      meaningHi: mahaPlanet.sattvavajaya.mantraMeaningHi,
      meaningEn: mahaPlanet.sattvavajaya.mantraMeaningEn,
      chantScriptHi: `${beejDevanagari} ${beejDevanagari}`,
    },
    gayatriMantra: {
      titleHi: 'वैदिक ग्रह गायत्री मंत्र',
      titleEn: 'Vedic Graha Gayatri Mantra',
      devanagari: spec.gayatriDevanagari,
      translit: spec.gayatriTranslit,
      meaningHi: spec.gayatriMeaningHi,
      meaningEn: spec.gayatriMeaningEn,
      chantScriptHi: spec.gayatriDevanagari,
    },
    psychologicalBalance: {
      tensionToBalanceHi: mahaPlanet.shadow.coreDistortionHi,
      tensionToBalanceEn: mahaPlanet.shadow.coreDistortionEn,
      nadaMechanismHi: `${spec.nadaMechanismHi} (${mahaPlanet.guna.elevationAdviceHi})`,
      nadaMechanismEn: `${spec.nadaMechanismEn} (${mahaPlanet.guna.elevationAdviceEn})`,
      svaraCadenceHi: spec.svaraCadenceHi,
      svaraCadenceEn: spec.svaraCadenceEn,
      mudraAndPostureHi: spec.mudraAndPostureHi,
      mudraAndPostureEn: spec.mudraAndPostureEn,
    },
    ttsStyleHint: spec.ttsStyleHint,
  };
}
