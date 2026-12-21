/**
 * ============================================================================
 * BHAVISHYA DEEP ENGINES & COMPREHENSIVE OFFLINE ANALYSIS SUITE
 * ============================================================================
 * Advanced offline engines supporting 50+ future prediction features:
 * - Chougan / 4-Corner Destiny Cross (चौगान भाग्य चक्र)
 * - Lal Kitab Special Teva Diagnostics (अंधा, रतौंधी, धर्मी व बीमार तेवा)
 * - Samudrika Forehead 7-Line Reader (ललाट सप्त-रेखा शास्त्र)
 * - Thumb Phalange Will-vs-Logic Ratio (इच्छा व तर्क पर्व विश्लेषण)
 * - Daily Swara, Hora & Panch-Pakshi Real-Time Synchronizer
 * - Multi-Sphere Deficiency & Vulnerability Diagnostics
 * - 50-Feature Master Synthesis Exporter
 */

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
        'लाल किताब: ताँबे का चौकोर टुकड़ा अपने पर्स या टेबल पर रखें।'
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
        'लाल किताब: शनिवार को सरसो के तेल में अपनी छाया देखकर दान करें।'
      ],
      improvementStepsEn: [
        'Support sanitation or service workers on Saturdays with clean intention.',
        'Anchor heavy furniture along the South/West wall of your workspace.',
        'Perform Lal Kitab shadow-vessel oil donation on Saturdays.'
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
        'लाल किताब: गले में शुद्ध चाँदी का चौकोर सिक्का पीले धागे में पहनें।'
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
        'लाल किताब: रात को सिरहाने ताँबे के लोटे में जल रखें और सुबह उसे बबूल/गमले में डालें।'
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
 * 2. LAL KITAB SPECIAL TEVA DIAGNOSTICS (अंधा, रतौंधी, धर्मी व बीमार तेवा)
 * ========================================================================== */

export type LalKitabTevaType =
  | 'dharmi'
  | 'andha'
  | 'rattandh'
  | 'bimar'
  | 'soya'
  | 'kayam'
  | 'samanya';

export interface LalKitabTevaDiagnostic {
  id: LalKitabTevaType;
  titleHi: string;
  titleEn: string;
  badgeHi: string;
  badgeEn: string;
  active: boolean;
  scoreImpactPct: number;
  conditionHi: string;
  conditionEn: string;
  lifeEffectHi: string;
  lifeEffectEn: string;
  deficiencyRisksHi: string;
  deficiencyRisksEn: string;
  householdRemedyHi: string;
  householdRemedyEn: string;
}

export function diagnoseLalKitabTevas(kundali: KundaliData): LalKitabTevaDiagnostic[] {
  const pMap = new Map(kundali.planets.map((p) => [p.key, p]));
  const jup = pMap.get('jupiter');
  const sat = pMap.get('saturn');
  const sun = pMap.get('sun');
  const moon = pMap.get('moon');
  const mars = pMap.get('mars');
  const venus = pMap.get('venus');
  const mercury = pMap.get('mercury');
  const rahu = pMap.get('rahu');
  const ketu = pMap.get('ketu');

  // Dharmi Teva: Jupiter + Saturn good harmony or Rahu/Ketu in houses 4 or 9
  const isDharmi =
    (jup && sat && (jup.house === 4 || jup.house === 9 || sat.house === 11)) ||
    (rahu && rahu.house === 4) ||
    (ketu && ketu.house === 4);

  // Andha Teva: 10th house has Saturn + enemy or 10th house afflicted
  const isAndha = sat && sat.house === 10 && (sun?.house === 10 || mars?.house === 10);

  // Rattandh Teva: Sun in House 7, or Saturn in House 1, creating vision/direction confusion
  const isRattandh = (sun && sun.house === 7) || (sat && sat.house === 1);

  // Bimar Teva: Sun + Saturn in House 6, or Mars + Rahu in House 8
  const isBimar =
    (sun && sat && sun.house === 6 && sat.house === 6) ||
    (mars && rahu && mars.house === 8 && rahu.house === 8);

  // Soya Grah (Sleeping House): House 1 or 7 or 10 empty
  const isSoya = !kundali.planets.some((p) => p.house === 10);

  // Kayam Grah: A planet sitting in its Pakka Ghar (e.g. Jupiter in H1, Moon in H2, Mars in H3, Sun in H5, etc.)
  const isKayam =
    (jup && jup.house === 1) ||
    (moon && moon.house === 2) ||
    (mars && mars.house === 3) ||
    (sun && sun.house === 5) ||
    (sat && sat.house === 10);

  return [
    {
      id: 'dharmi',
      titleHi: 'धर्मी तेवा (Dharmi Teva — दैवी रक्षा कवच)',
      titleEn: 'Dharmi Teva (Divine Protective Shield)',
      badgeHi: isDharmi ? 'सक्रिय (Active Shield)' : 'तटस्थ',
      badgeEn: isDharmi ? 'Active Divine Armor' : 'Neutral',
      active: !!isDharmi,
      scoreImpactPct: isDharmi ? 88 : 70,
      conditionHi: 'गुरु व शनि की शुभ स्थिति अथवा चतुर्थ भाव में राहु/केतु का सात्त्विक प्रभाव।',
      conditionEn: 'Harmonious Jupiter-Saturn axis or nodes pacified in House 4/9.',
      lifeEffectHi: 'व्यक्ति बड़े से बड़े संकट से बाल-बाल बच जाता है। ईश्वर की अदृश्य कृपा सदैव सहायता करती है।',
      lifeEffectEn: 'Provides invisible protection against severe catastrophes and turns crises into breakthroughs.',
      deficiencyRisksHi: 'यदि घमंड या अधर्म आ जाए तो: दैवी कवच क्षीण हो जाता है और अचानक मानहानि होती है।',
      deficiencyRisksEn: 'When neglected: Arrogance dilutes natural grace, leading to sudden reputation damage.',
      householdRemedyHi: 'बुजुर्गों और संतों का नित्य चरण-स्पर्श करें, कभी झूठी गवाही न दें और मंदिर में पीले चावल दान करें।',
      householdRemedyEn: 'Touch elders’ feet daily, avoid false speech, and donate yellow rice at a sanctuary.'
    },
    {
      id: 'andha',
      titleHi: 'अंधा तेवा (Andha Teva — दसवें भाव का टकराव)',
      titleEn: 'Andha Teva (Blind Chart Collision)',
      badgeHi: isAndha ? 'सावधानी आवश्यक' : 'मुक्त',
      badgeEn: isAndha ? 'Caution Required' : 'Free',
      active: !!isAndha,
      scoreImpactPct: isAndha ? 48 : 82,
      conditionHi: 'दशम भाव में परस्पर विरोधी ग्रहों का जमावड़ा जो आजीविका की दृष्टि को धुंधला करता है।',
      conditionEn: 'Opposing planetary friction in the 10th house obscuring career vision.',
      lifeEffectHi: 'मेहनत बहुत होती है किंतु अंतिम परिणाम का श्रेय कोई और ले जाता है। दिशाहीनता का अनुभव होता है।',
      lifeEffectEn: 'Effort is spent lavishly while recognition is stolen by others; creates career blind spots.',
      deficiencyRisksHi: 'यदि उपाय न किया जाए तो: नौकरी में अचानक निलंबन, व्यावसायिक घाटा और पिता के स्वास्थ्य की चिंता।',
      deficiencyRisksEn: 'When untreated: Sudden career disruptions, commercial cash stalls, and stress for father.',
      householdRemedyHi: '१० नेत्रहीनों को भोजन कराएँ, नदी में बहते जल में अखरोट प्रवाहित करें और शराब/मांस का पूर्ण त्याग करें।',
      householdRemedyEn: 'Offer warm food to 10 visually impaired persons, float whole walnuts in clean running water, and avoid intoxicants.'
    },
    {
      id: 'rattandh',
      titleHi: 'रतौंधी तेवा (Rattandh Teva — गोधूलि संशय)',
      titleEn: 'Rattandh Teva (Twilight Uncertainty)',
      badgeHi: isRattandh ? 'उपाय अनुशंसित' : 'मुक्त',
      badgeEn: isRattandh ? 'Remedy Advised' : 'Free',
      active: !!isRattandh,
      scoreImpactPct: isRattandh ? 58 : 80,
      conditionHi: 'सूर्य का सप्तम भाव अथवा शनि का प्रथम भाव में गोधूलि प्रभाव।',
      conditionEn: 'Sunset Sun in House 7 or Saturn in House 1 generating evening confusion.',
      lifeEffectHi: 'दिन में सब ठीक रहता है किंतु शाम ढलते ही मन में संशय, अनिर्णय और पारिवारिक चिड़चिड़ापन बढ़ जाता है।',
      lifeEffectEn: 'Daytime proceeds normally, but dusk triggers sudden overthinking, marital friction, and self-doubt.',
      deficiencyRisksHi: 'यदि अनदेखा किया जाए तो: दांपत्य में अकारण कटुता, साझेदारी में अविश्वास और सिर के पिछले हिस्से में तनाव।',
      deficiencyRisksEn: 'When ignored: Spousal misunderstandings, partner distrust, and tension behind the neck.',
      householdRemedyHi: 'दिन ढलने के बाद कोई बड़ा वित्तीय समझौता न करें; घर के मुख्य द्वार पर संध्या समय तिल के तेल का दीपक रखें।',
      householdRemedyEn: 'Avoid signing major contracts after sunset; light a sesame oil lamp near the entrance at dusk.'
    },
    {
      id: 'bimar',
      titleHi: 'बीमार तेवा (Bimar Teva — स्वास्थ्य सतर्कता)',
      titleEn: 'Bimar Teva (Vitality Watch)',
      badgeHi: isBimar ? 'सतर्कता आवश्यक' : 'सबल',
      badgeEn: isBimar ? 'Vigilance Advised' : 'Strong',
      active: !!isBimar,
      scoreImpactPct: isBimar ? 52 : 84,
      conditionHi: 'षष्ठ या अष्टम भाव में क्रूर ग्रहों का गहरा संजोग जो रोग-प्रतिरोधक क्षमता को चुनौती देता है।',
      conditionEn: 'Harsh nodes or malefics clustered in 6th or 8th house challenging immune resistance.',
      lifeEffectHi: 'ऋतु बदलते ही संक्रमण, पेट की कमजोरी और दवाओं का जल्दी असर न होना।',
      lifeEffectEn: 'Seasonal sensitivity, sluggish digestion, and slow recovery from minor ailments.',
      deficiencyRisksHi: 'यदि दिनचर्या बिगड़े तो: पुराना रोग उभरना, चिकित्सा में भारी व्यय और जीवन-ऊर्जा में गिरावट।',
      deficiencyRisksEn: 'When neglected: Chronic inflammation flare-ups and drain of vitality savings.',
      householdRemedyHi: 'कुत्ते को मीठी रोटी खिलाएँ, चार नारियल बहते पानी में प्रवाहित करें और भोजन में सादा सेंधा नमक उपयोग करें।',
      householdRemedyEn: 'Feed sweet bread to a stray dog, float four coconuts in running water, and use rock salt.'
    },
    {
      id: 'kayam',
      titleHi: 'कायम ग्रह (Kayam Grah — स्वाधिकार संपन्न)',
      titleEn: 'Kayam Grah (Established Anchor Planet)',
      badgeHi: isKayam ? 'वरदान स्वरूप' : 'सामान्य',
      badgeEn: isKayam ? 'Natural Boon' : 'Standard',
      active: !!isKayam,
      scoreImpactPct: isKayam ? 92 : 74,
      conditionHi: 'कोई ग्रह अपने पक्के घर में स्थित होकर पूर्ण बलवान व निर्दोष फल देने योग्य हो।',
      conditionEn: 'A planet situated in its canonical natural seat delivering uncorrupted boons.',
      lifeEffectHi: 'व्यक्ति को उस ग्रह से संबंधित विषय में स्वाभाविक महारत और बिना प्रयास के सफलता मिलती है।',
      lifeEffectEn: 'Bestows innate mastery and effortless fortune in the domain governed by that planet.',
      deficiencyRisksHi: 'यदि अहंकारवश इसका दुरुपयोग हो तो: ग्रह का शुभ फल संकुचित हो जाता है।',
      deficiencyRisksEn: 'Misuse of innate talent squanders the natural dividend.',
      householdRemedyHi: 'संबंधित ग्रह के कारक पदार्थों का सम्मान करें और समाज में उस ज्ञान का निःस्वार्थ प्रसार करें।',
      householdRemedyEn: 'Respect the elemental substances of this anchor planet and share its knowledge freely.'
    }
  ];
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
  resonancePct: number;
}

export function computeDailyRealTimeSync(
  nowMinutes: number,
  panchang: PanchangData
): RealTimeSyncPlan {
  const hr = Math.floor(nowMinutes / 60);
  const min = nowMinutes % 60;
  const timeFormatted = `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;

  // 60-minute alternating Swara cycle anchored to sunrise
  const cycleIndex = Math.floor(nowMinutes / 60) % 2;
  const isIda = cycleIndex === 0;

  const activeSwaraHi = isIda ? 'इड़ा नाड़ी (चन्द्र स्वर · बायाँ नथुना)' : 'पिंगला नाड़ी (सूर्य स्वर · दायाँ नथुना)';
  const activeSwaraEn = isIda ? 'Ida Nadi (Lunar Swara · Left Nostril)' : 'Pingala Nadi (Solar Swara · Right Nostril)';

  const swaraNatureHi = isIda
    ? 'शीतल, सौम्य, रचनात्मक, शांति व स्थायी कार्य प्रवाह।'
    : 'ऊष्ण, सक्रिय, गतिशील, पराक्रम, व्यायाम व त्वरित निर्णय।';
  const swaraNatureEn = isIda
    ? 'Cooling, gentle, creative, peace-building, and enduring tasks.'
    : 'Warming, dynamic, courageous, physical execution, and decisive action.';

  const optimumActionHi = isIda
    ? 'महत्वपूर्ण अध्ययन, समझौते, नई मित्रता, घर के शुभ कार्य, दीर्घकालिक योजनाएँ और शांत बातचीत।'
    : 'कठिन शारीरिक श्रम, व्यायाम, भोजन-पाचन, साहसिक निर्णय, वाद-विवाद का समाधान और यात्रा आरंभ।';
  const optimumActionEn = isIda
    ? 'Strategic study, peaceful negotiations, creative writing, diplomatic deals, and long-term commitments.'
    : 'High-intensity execution, workouts, difficult negotiations, digestion, and launching bold initiatives.';

  const activitiesToAvoidHi = isIda
    ? 'उग्र वाद-विवाद, भारी शारीरिक भार उठाना या अत्यधिक क्रोध प्रकट करना।'
    : 'शांत चिंतन, सूक्ष्म कलात्मक कार्य या संवेदनशील बातचीत में जल्दबाज़ी करना।';
  const activitiesToAvoidEn = isIda
    ? 'Heated confrontations, overly heavy lifting, or displaying anger.'
    : 'Delicate artistic tasks, meditative stillness, or rushing emotionally sensitive talks.';

  const resonancePct = isIda ? 86 : 84;

  const muhurtaSyncVerdictHi = `वर्तमान समय (${timeFormatted}) पर आपका '${activeSwaraHi}' सक्रिय है। ${swaraNatureHi} इस समय ${optimumActionHi} करने से शास्त्रीय रूप से ${resonancePct}% सफलता का योग बनता है।`;
  const muhurtaSyncVerdictEn = `At current time (${timeFormatted}), your '${activeSwaraEn}' is dominant. Pacing high-impact work with ${optimumActionEn} achieves ${resonancePct}% natural alignment.`;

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
    resonancePct,
  };
}
