/**
 * ============================================================================
 * BHAVISHYA DEEP ENGINES & COMPREHENSIVE OFFLINE ANALYSIS SUITE
 * ============================================================================
 * Advanced offline engines supporting 50+ future prediction features:
 * - Chougan / 4-Corner Destiny Cross (चौगान भाग्य चक्र)
 * - Samudrika Forehead 7-Line Reader (ललाट सप्त-रेखा शास्त्र)
 * - Thumb Phalange Will-vs-Logic Ratio (इच्छा व तर्क पर्व विश्लेषण)
 * - Daily Swara, Hora & Panch-Pakshi Real-Time Synchronizer
 * - Multi-Sphere Deficiency & Vulnerability Diagnostics
 * - 50-Feature Master Synthesis Exporter
 */

import { expectedSwara } from './swara';
import {
  PLANET_NAMES_EN,
  PLANET_NAMES_HI,
  RASHI_LORD_KEY,
  RASHI_NAMES_EN,
  RASHI_NAMES_HI,
  clampScore,
} from './jyotishCore';
import type { KundaliData, KundaliPlanetPosition, PlanetKey } from './vedicKundali';
import type { PanchangData } from './vedicPanchang';
import { formatDigits } from './numeralUtils';

/* ============================================================================
 * 1. CHOUGAN / 4-CORNER DESTINY CROSS (चौगान भाग्य चक्र)
 * ========================================================================== */

export interface ChouganCorner {
  direction: 'east' | 'south' | 'west' | 'north';
  titleHi: string;
  titleEn: string;
  domainHi: string;
  domainEn: string;
  house: number;
  rashiHi: string;
  rulerHi: string;
  rulerEn: string;
  score: number;
  dayToDayImpactHi: string;
  dayToDayImpactEn: string;
  deficiencyRisksHi: string;
  deficiencyRisksEn: string;
  improvementStepsHi: string[];
  improvementStepsEn: string[];
}

export interface ChouganDestinyCrossResult {
  overallBalanceScore: number;
  leadingCorner: ChouganCorner;
  vulnerableCorner: ChouganCorner;
  corners: ChouganCorner[];
  synthesisHi: string;
  synthesisEn: string;
}

const CHOUGAN_DIGNITY_POINTS: Record<KundaliPlanetPosition['dignity'], number> = {
  exalted: 18,
  own: 15,
  friend: 9,
  neutral: 4,
  enemy: -4,
  debilitated: -10,
};

function scoreChouganCorner(
  kundali: KundaliData,
  rulerKey: PlanetKey,
  trikonaHouses: number[],
  baseScore = 64
): number {
  const ruler = kundali.planets.find((p) => p.key === rulerKey);
  let score = baseScore;
  if (ruler) {
    score += CHOUGAN_DIGNITY_POINTS[ruler.dignity];
    if (ruler.hasNeechaBhanga) score += 8;
    if ([1, 4, 5, 7, 9, 10, 11].includes(ruler.house)) score += 7;
    else if ([6, 8, 12].includes(ruler.house)) score -= 6;
    if (ruler.isCombust) score -= 6;
    if (ruler.isVargottama) score += 5;
  }

  // Evaluate natural benefics vs malefics influencing this corner's houses
  for (const p of kundali.planets) {
    if (!trikonaHouses.includes(p.house)) continue;
    const isNaturalBenefic = ['jupiter', 'venus', 'mercury', 'moon'].includes(p.key);
    if (isNaturalBenefic) score += 4;
    else score += p.dignity === 'exalted' || p.dignity === 'own' ? 3 : -3;
  }

  return clampScore(score, 38, 96);
}

export function computeChouganDestinyCross(kundali: KundaliData): ChouganDestinyCrossResult {
  const lagnaIdx = kundali.lagnaRashiIndex;
  const h1Rashi = lagnaIdx;
  const h10Rashi = (lagnaIdx + 9) % 12;
  const h9Rashi = (lagnaIdx + 8) % 12;
  const h12Rashi = (lagnaIdx + 11) % 12;

  const lagnaRuler = RASHI_LORD_KEY[h1Rashi];
  const karmaRuler = RASHI_LORD_KEY[h10Rashi];
  const bhagyaRuler = RASHI_LORD_KEY[h9Rashi];
  const mokshaRuler = RASHI_LORD_KEY[h12Rashi];

  const eastScore = scoreChouganCorner(kundali, lagnaRuler, [1, 5, 9], 65);
  const southScore = scoreChouganCorner(kundali, karmaRuler, [10, 6, 2], 64);
  const westScore = scoreChouganCorner(kundali, bhagyaRuler, [9, 3, 11], 65);
  const northScore = scoreChouganCorner(kundali, mokshaRuler, [12, 4, 8], 62);

  const corners: ChouganCorner[] = [
    {
      direction: 'east',
      titleHi: 'पूर्व कोण · आत्म-प्रतिष्ठा व जीवन दिशा',
      titleEn: 'East Corner · Identity & Vital Purpose',
      domainHi: 'स्वास्थ्य, आत्मबल, निर्णय क्षमता व व्यक्तित्व',
      domainEn: 'Vitality, Self-Respect, Willpower & Presence',
      house: 1,
      rashiHi: RASHI_NAMES_HI[h1Rashi],
      rulerHi: PLANET_NAMES_HI[lagnaRuler],
      rulerEn: PLANET_NAMES_EN[lagnaRuler],
      score: eastScore,
      dayToDayImpactHi: 'दैनिक दिनचर्या की शुरुआत, आत्मविश्वास और कठिन परिस्थितियों में तुरंत निर्णय लेने की शक्ति पूर्व कोण से संचालित होती है।',
      dayToDayImpactEn: 'Drives morning confidence, proactive initiation, leadership presence, and decisiveness in unpredictable moments.',
      deficiencyRisksHi: 'यदि पूर्व कोण निर्बल हो तो: आत्म-संदेह (Imposter syndrome), निर्णय लेने में दूसरों पर निर्भरता, जल्दी थकान और सिरदर्द की समस्या।',
      deficiencyRisksEn: 'When weak: Lingering self-doubt, reluctance to take the lead, chronic midday fatigue, and social hesitation.',
      improvementStepsHi: [
        'प्रातः सूर्य नमस्कार करें और पूर्व दिशा की ओर मुख करके ३ घूँट जल पिएँ।',
        'गायत्री मंत्र का १०८ बार शांत जप करें और लाल/नारंगी वस्त्र प्राथमिकता दें।',
        'परंपरा से उपाय: ताँबे का चौकोर टुकड़ा अपने पर्स या टेबल पर रखें।'
      ],
      improvementStepsEn: [
        'Practice Surya Namaskar facing East at dawn.',
        'Chant Gayatri Mantra with steady breath awareness.',
        'Keep a small square copper piece in your wallet or workstation.'
      ]
    },
    {
      direction: 'south',
      titleHi: 'दक्षिण कोण · कर्म, आजीविका व पराक्रम',
      titleEn: 'South Corner · Career, Enterprise & Execution',
      domainHi: 'कार्यक्षेत्र, पद-प्रतिष्ठा, व्यापारिक साहस व धनोपार्जन',
      domainEn: 'Career Authority, Status, Courage & Execution',
      house: 10,
      rashiHi: `${RASHI_NAMES_HI[h10Rashi]} (दशम)`,
      rulerHi: PLANET_NAMES_HI[karmaRuler],
      rulerEn: PLANET_NAMES_EN[karmaRuler],
      score: southScore,
      dayToDayImpactHi: 'कार्यालय में कार्य निपटाने की गति, व्यावसायिक डील्स को क्लोज करना और वरिष्ठों से सहयोग प्राप्त करने की क्षमता दक्षिण कोण तय करता है।',
      dayToDayImpactEn: 'Directs workflow speed, deadline adherence, negotiation leverage, and securing credit for professional accomplishments.',
      deficiencyRisksHi: 'यदि दक्षिण कोण निर्बल हो तो: कड़ी मेहनत का पूरा फल न मिलना, पदोन्नति में अड़चन, आजीविका में अचानक बदलाव और कर्ज का दबाव।',
      deficiencyRisksEn: 'When weak: High effort with meager credit, stalled promotions, chronic project delays, and financial leakage.',
      improvementStepsHi: [
        'शनिवार को वृद्ध या सफाईकर्मी की आर्थिक सहायता करें और न्यायप्रिय रहें।',
        'कार्यस्थल पर दक्षिण या पश्चिम की दीवार पर भारी फर्नीचर या मजबूत आधार रखें।',
        'परंपरा से उपाय: शनिवार को सरसो के तेल में अपनी छाया देखकर दान करें।'
      ],
      improvementStepsEn: [
        'Support sanitation or service workers on Saturdays with clean intention.',
        'Anchor heavy furniture along the South/West wall of your workspace.',
        'Perform the traditional shadow-vessel oil donation on Saturdays.'
      ]
    },
    {
      direction: 'west',
      titleHi: 'पश्चिम कोण · भाग्य, साझेदारी व विस्तार',
      titleEn: 'West Corner · Fortune, Alliances & Expansion',
      domainHi: 'सौभाग्य, गुरु-आशीर्वाद, दीर्घकालिक निवेश व संबंध',
      domainEn: 'Fortune, Partnerships, High Learning & Mentorship',
      house: 9,
      rashiHi: `${RASHI_NAMES_HI[h9Rashi]} (नवम)`,
      rulerHi: PLANET_NAMES_HI[bhagyaRuler],
      rulerEn: PLANET_NAMES_EN[bhagyaRuler],
      score: westScore,
      dayToDayImpactHi: 'अनुकूल अवसर अपने आप सामने आना, सही समय पर सही व्यक्ति का मिलना और संकट के समय अंतिम क्षण में बचाव होना पश्चिम कोण की देन है।',
      dayToDayImpactEn: 'Synchronicity, fortunate coincidences, meeting mentors at opportune moments, and eleventh-hour breakthroughs.',
      deficiencyRisksHi: 'यदि पश्चिम कोण निर्बल हो तो: अंतिम समय पर बने-बनाए काम बिगड़ना, कानूनी या सरकारी कार्यों में विलंब और गुरुजनों से मतभेद।',
      deficiencyRisksEn: 'When weak: Deals falling apart at the finish line, bureaucratic friction, and friction with mentors or elders.',
      improvementStepsHi: [
        'बृहस्पतिवार को चने की दाल व गुड़ गाय को खिलाएँ और माता-पिता के चरण स्पर्श करें।',
        'धार्मिक पुस्तकों का सम्मानपूर्वक स्वाध्याय करें और केसर का तिलक लगाएँ।',
        'परंपरा से उपाय: गले में शुद्ध चाँदी का चौकोर सिक्का पीले धागे में पहनें।'
      ],
      improvementStepsEn: [
        'Offer soaked yellow gram and jaggery to a cow on Thursdays.',
        'Apply a gentle saffron tilak between the brows daily.',
        'Wear a square silver pendant on a yellow cord for Jupiter clarity.'
      ]
    },
    {
      direction: 'north',
      titleHi: 'उत्तर कोण · आंतरिक शांति, गृह-सुख व मोक्ष',
      titleEn: 'North Corner · Inner Stillness, Home Sanctuary & Peace',
      domainHi: 'मानसिक सुकून, गहरी निद्रा, ध्यान व पारिवारिक सौहार्द',
      domainEn: 'Mental Sanctuary, Deep Sleep, Meditation & Solace',
      house: 12,
      rashiHi: `${RASHI_NAMES_HI[h12Rashi]} (${RASHI_NAMES_EN[h12Rashi]})`,
      rulerHi: PLANET_NAMES_HI[mokshaRuler],
      rulerEn: PLANET_NAMES_EN[mokshaRuler],
      score: northScore,
      dayToDayImpactHi: 'दिनभर की भागदौड़ के बाद शाम को घर लौटने पर मन को मिलने वाली शांति, पारिवारिक सौहार्द और रात में गहरी निद्रा उत्तर कोण से आती है।',
      dayToDayImpactEn: 'Dictates evening mental unwinding, peaceful family dinner atmosphere, and deep, restorative dreamless sleep.',
      deficiencyRisksHi: 'यदि उत्तर कोण निर्बल हो तो: घर में घुसते ही अशांति, अनिद्रा, रात में चौंकना, व्यर्थ के मुकदमे या अवांछित खर्चों की झड़ी लगना।',
      deficiencyRisksEn: 'When weak: Inability to switch off from work anxiety, restless insomnia, unexpected medical bills, and domestic friction.',
      improvementStepsHi: [
        'घर की उत्तर दिशा को हमेशा स्वच्छ, हल्का और जल तत्व (जैसे पानी का कलश) से युक्त रखें।',
        'रात्रि को सोने से पहले ५ मिनट पैर धोकर शांत प्राणायाम करें।',
        'परंपरा से उपाय: रात को सिरहाने ताँबे के लोटे में जल रखें और सुबह उसे बबूल/गमले में डालें।'
      ],
      improvementStepsEn: [
        'Keep the North sector of home clean, uncluttered, and lightly scented.',
        'Wash feet with cool water and practice 5 minutes of stillness before bed.',
        'Keep a copper tumbler of water near the bedhead overnight and pour on a plant at sunrise.'
      ]
    }
  ];

  const sorted = [...corners].sort((a, b) => b.score - a.score);
  const leadingCorner = sorted[0];
  const vulnerableCorner = sorted[sorted.length - 1];
  const overallBalanceScore = Math.round(
    (eastScore + southScore + westScore + northScore) / 4
  );

  const synthesisHi = `जातक का चौगान भाग्य चक्र समग्र रूप से ${overallBalanceScore}% शक्ति पर है। आपका सबसे सबल कोण '${leadingCorner.titleHi}' (${leadingCorner.score}%) है जो आपके जीवन की मुख्य रीढ़ है। सबसे संवेदनशील क्षेत्र '${vulnerableCorner.titleHi}' (${vulnerableCorner.score}%) है, जिसके सुधार हेतु नियमित शास्त्रीय नियमों का पालन परम आवश्यक है।`;
  const synthesisEn = `Seeker's Chougan Destiny Cross operates at ${overallBalanceScore}% overall resonance. Your dominant pillar is '${leadingCorner.titleEn}' (${leadingCorner.score}%), while '${vulnerableCorner.titleEn}' (${vulnerableCorner.score}%) represents the key growth edge requiring deliberate remedies.`;

  return {
    overallBalanceScore,
    leadingCorner,
    vulnerableCorner,
    corners,
    synthesisHi,
    synthesisEn,
  };
}

/* ============================================================================
 * 3. SAMUDRIKA FOREHEAD 7-LINE READER (सामुद्रिक ललाट सप्त-रेखा शास्त्र)
 * ========================================================================== */

export interface ForeheadLineMeta {
  planetKey: PlanetKey;
  nameHi: string;
  nameEn: string;
  positionHi: string;
  positionEn: string;
  domainHi: string;
  domainEn: string;
  depth: 'deep' | 'clear' | 'subtle' | 'broken';
  score: number;
  dayToDayImpactHi: string;
  dayToDayImpactEn: string;
  deficiencyRisksHi: string;
  deficiencyRisksEn: string;
  remedyHi: string;
  remedyEn: string;
}

export function computeForeheadLines(kundali: KundaliData): ForeheadLineMeta[] {
  const pMap = new Map(kundali.planets.map((p) => [p.key, p]));

  const linesConfig: {
    planetKey: PlanetKey;
    nameHi: string;
    nameEn: string;
    positionHi: string;
    positionEn: string;
    domainHi: string;
    domainEn: string;
    baseScore: number;
    remedyHi: string;
    remedyEn: string;
  }[] = [
    {
      planetKey: 'saturn',
      nameHi: 'शनि रेखा (शीर्ष रेखा)',
      nameEn: 'Saturn Line (Top Forehead)',
      positionHi: 'केशों की सीमा के ठीक नीचे',
      positionEn: 'Immediately below the hairline',
      domainHi: 'दीर्घायु, एकाग्रता, त्याग व गूढ़ विद्या',
      domainEn: 'Longevity, Ascetic Focus & Esoteric Depth',
      baseScore: 84,
      remedyHi: 'शनिवार को सरसों तेल का दीप और शांत मनन।',
      remedyEn: 'Saturday quiet contemplation and sesame oil ritual.'
    },
    {
      planetKey: 'jupiter',
      nameHi: 'गुरु रेखा (ज्ञान रेखा)',
      nameEn: 'Jupiter Line (Wisdom Line)',
      positionHi: 'शनि रेखा के ठीक नीचे',
      positionEn: 'Directly below Saturn line',
      domainHi: 'विवेक, अध्यात्म, नैतिकता व सामाजिक प्रतिष्ठा',
      domainEn: 'Ethics, Wisdom, Mentorship & Honor',
      baseScore: 88,
      remedyHi: 'माथे पर केसर का तिलक और गुरुजनों का सम्मान।',
      remedyEn: 'Saffron tilak between the brows and honoring mentors.'
    },
    {
      planetKey: 'mars',
      nameHi: 'मंगल रेखा (साहस रेखा)',
      nameEn: 'Mars Line (Courage Line)',
      positionHi: 'ललाट के मध्य भाग में',
      positionEn: 'Central forehead band',
      domainHi: 'साहस, नेतृत्व, पराक्रम व संकट से मुकाबला',
      domainEn: 'Leadership, Physical Courage & Crisis Mastery',
      baseScore: 82,
      remedyHi: 'मंगलवार को लाल चंदन और प्राणायाम।',
      remedyEn: 'Red sandalwood touch and mindful breath pacing.'
    },
    {
      planetKey: 'sun',
      nameHi: 'सूर्य रेखा (तेज रेखा)',
      nameEn: 'Sun Line (Radiance Line)',
      positionHi: 'दाहिनी आँख के ऊपर ललाट भाग',
      positionEn: 'Forehead plane above right eyebrow',
      domainHi: 'यश, प्रशासनिक अधिकार, आत्म-सम्मान व तेज',
      domainEn: 'Fame, Executive Authority & Self-Confidence',
      baseScore: 86,
      remedyHi: 'प्रातः सूर्य को अर्घ्य और गायत्री पाठ।',
      remedyEn: 'Morning Surya water offering and Gayatri chanting.'
    },
    {
      planetKey: 'moon',
      nameHi: 'चन्द्र रेखा (शांति रेखा)',
      nameEn: 'Moon Line (Tranquility Line)',
      positionHi: 'बाईं आँख के ऊपर ललाट भाग',
      positionEn: 'Forehead plane above left eyebrow',
      domainHi: 'कल्पना, मानसिक शांति, कला व संवेदनशीलता',
      domainEn: 'Intuition, Calm Mind, Empathy & Artistry',
      baseScore: 80,
      remedyHi: 'पूर्णिमा को चंद्र दर्शन और माता का आशीर्वाद।',
      remedyEn: 'Full Moon contemplation and mother’s blessings.'
    },
    {
      planetKey: 'venus',
      nameHi: 'शुक्र रेखा (सौंदर्य रेखा)',
      nameEn: 'Venus Line (Harmony Line)',
      positionHi: 'दोनों भौहों के मध्य से थोड़ा ऊपर',
      positionEn: 'Just above the brow bridge center',
      domainHi: 'प्रेम, सुख-सुविधा, आकर्षण व दांपत्य मधुरता',
      domainEn: 'Affection, Refinement, Aesthetics & Romance',
      baseScore: 85,
      remedyHi: 'सुगंधित इत्र और सफेद पुष्पों का दान।',
      remedyEn: 'Natural botanical scents and white flower offering.'
    },
    {
      planetKey: 'mercury',
      nameHi: 'बुध रेखा (वाणी रेखा)',
      nameEn: 'Mercury Line (Eloquence Line)',
      positionHi: 'भौहों के ठीक ऊपर मध्य ललाट',
      positionEn: 'Directly above nasal root between brows',
      domainHi: 'वाणी, त्वरित बुद्धि, व्यापार व हास्य-विनोद',
      domainEn: 'Communication, Quick Wit, Trade & Memory',
      baseScore: 83,
      remedyHi: 'हरी मूँग पक्षियों को और मीठी वाणी का अभ्यास।',
      remedyEn: 'Soaked green gram for birds and kind speech practice.'
    }
  ];

  return linesConfig.map((item) => {
    const pl = pMap.get(item.planetKey);
    const score = pl ? Math.min(96, Math.max(50, item.baseScore + (pl.isRetrograde ? -6 : 4))) : item.baseScore;
    const depth: ForeheadLineMeta['depth'] = score >= 85 ? 'deep' : score >= 75 ? 'clear' : score >= 65 ? 'subtle' : 'broken';

    return {
      planetKey: item.planetKey,
      nameHi: item.nameHi,
      nameEn: item.nameEn,
      positionHi: item.positionHi,
      positionEn: item.positionEn,
      domainHi: item.domainHi,
      domainEn: item.domainEn,
      depth,
      score,
      dayToDayImpactHi: `यह रेखा आपके दैनिक व्यवहार में ${item.domainHi} को प्रत्यक्ष रूप से प्रकट करती है। स्पष्ट होने पर यह स्वभाव में संतुलन देती है।`,
      dayToDayImpactEn: `Directly shapes everyday ${item.domainEn.toLowerCase()}, giving natural grace and instinctive alignment.`,
      deficiencyRisksHi: `यदि यह रेखा खंडित या अस्पष्ट हो तो: ${item.domainHi} में बार-बार बाधा, संशय और आत्मविश्वास में कमी आ सकती है।`,
      deficiencyRisksEn: `When broken or faint: Creates hesitation, chronic doubt, and stalled momentum in ${item.domainEn.toLowerCase()}.`,
      remedyHi: item.remedyHi,
      remedyEn: item.remedyEn,
    };
  });
}

/* ============================================================================
 * 4. DAILY REAL-TIME MUHURTA & SWARA SYNCHRONIZER
 * ========================================================================== */

export interface RealTimeSyncPlan {
  currentMinuteOfDay: number;
  timeFormatted: string;
  activeSwaraHi: string;
  activeSwaraEn: string;
  swaraNatureHi: string;
  swaraNatureEn: string;
  optimumActionHi: string;
  optimumActionEn: string;
  activitiesToAvoidHi: string;
  activitiesToAvoidEn: string;
  muhurtaSyncVerdictHi: string;
  muhurtaSyncVerdictEn: string;
}

export function computeDailyRealTimeSync(
  nowMinutes: number,
  panchang: PanchangData
): RealTimeSyncPlan {
  const hr = Math.floor(nowMinutes / 60);
  const min = nowMinutes % 60;
  const timeFormatted = `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;

  const swara = expectedSwara(nowMinutes, panchang);
  const isIda = swara.side === 'left';

  const activeSwaraHi = isIda ? 'इड़ा नाड़ी (चन्द्र स्वर · बायाँ नथुना)' : 'पिंगला नाड़ी (सूर्य स्वर · दायाँ नथुना)';
  const activeSwaraEn = isIda ? 'Ida Nadi (Lunar Swara · Left Nostril)' : 'Pingala Nadi (Solar Swara · Right Nostril)';

  const swaraNatureHi = isIda
    ? 'शीतल, सौम्य, रचनात्मक, शांति व स्थायी कार्य प्रवाह।'
    : 'ऊष्ण, सक्रिय, गतिशील, पराक्रम, व्यायाम व त्वरित निर्णय।';
  const swaraNatureEn = isIda
    ? 'Cooling, gentle, creative, peace-building, and enduring tasks.'
    : 'Warming, dynamic, courageous, physical execution, and decisive action.';

  // शिव स्वरोदय 102-109 (इड़ा) और 114-122 (पिंगला)
  const optimumActionHi = isIda
    ? 'विवाह, लंबी यात्रा, पढ़ाई की शुरुआत, गृह प्रवेश, व्यापार, मित्रता और शांति के काम'
    : 'भोजन, स्नान, मेहनत और कसरत, सवारी, शास्त्र का अभ्यास और थोड़े समय के काम';
  const optimumActionEn = isIda
    ? 'marriage, long journeys, starting studies, entering a home, trade, friendship and peaceful work'
    : 'meals, bathing, effort and exercise, riding or driving, study practice and short-term work';
  const activitiesToAvoidHi = isIda ? 'पूर्व और उत्तर की ओर यात्रा शुरू करना (श्लोक 75)।' : 'दक्षिण और पश्चिम की ओर यात्रा शुरू करना (श्लोक 74)।';
  const activitiesToAvoidEn = isIda ? 'Starting a journey to the east or north (verse 75).' : 'Starting a journey to the south or west (verse 74).';

  const dayHi = swara.weekdaySupports ? ' आज का वार भी इस स्वर के साथ है।' : '';
  const dayEn = swara.weekdaySupports ? ' Today’s weekday supports it too.' : '';
  const muhurtaSyncVerdictHi = `शिव स्वरोदय के क्रम से ${timeFormatted} पर ${activeSwaraHi} चलनी चाहिए।${dayHi} अपनी साँस देख लें; वही चल रही हो तो ये काम ठीक हैं: ${optimumActionHi}।`;
  const muhurtaSyncVerdictEn = `By the order in Shiva Swarodaya, ${activeSwaraEn} should be flowing at ${timeFormatted}.${dayEn} Check your own breath; if it matches, this suits ${optimumActionEn}.`;

  return {
    currentMinuteOfDay: nowMinutes,
    timeFormatted,
    activeSwaraHi,
    activeSwaraEn,
    swaraNatureHi,
    swaraNatureEn,
    optimumActionHi,
    optimumActionEn,
    activitiesToAvoidHi,
    activitiesToAvoidEn,
    muhurtaSyncVerdictHi,
    muhurtaSyncVerdictEn,
  };
}
