/**
 * Personal Kundali, Dasha & Remedies Context Builder for the Interactive AI Astrologer Chat
 *
 * Compiles a complete, high-accuracy snapshot of the active user's birth chart:
 * - D1 Lagna, Moon Rashi, Janma Nakshatra & Pada
 * - All 9 Planets (house, sign, degree, dignity, Baladi Avastha, Retrograde/Combust/Vargottama/Neecha Bhanga)
 * - D9 Navamsha & D10 Dashamsha placements
 * - All 12 Houses (Bhaav & Bhavesh lord placement + SAV bindus)
 * - Top Active Parashari Graha Drishti (aspects)
 * - Shadbala strongest/weakest & Yogakaraka/Badhakesh functional roles
 * - Active Mahadasha / Antardasha / Pratyantardasha + next 3 Dasha Sandhi transitions
 * - Next 12-Month Peak & Caution Opportunity Windows
 * - Active Yogas, Doshas, Gochar transits, and Today's Panchang
 */

import { isHidden } from '../data/unverifiedFeatures';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  RASHI_LORD_KEY,
} from './advancedParashariEngine';
import { AshtakavargaReport } from './ashtakavarga';
import {
  buildUpcomingTransitionsCalendar,
  getPlanetNameEn,
} from './dashaTransitionEngine';
import { build12MonthOpportunityRoadmap } from './engagementInsightsEngine';
import { KundaliYogasReport } from './kundaliYogas';
import { computeVargaChart } from './vargaAndChalit';
import {
  calculatePlanetaryAspects,
  KundaliData,
  KundaliDoshReport,
  PlanetKey,
} from './vedicKundali';
import { PanchangData } from './vedicPanchang';
import { VimshottariResult } from './vimshottariDasha';
import { buildLalKitabDeepSuite } from './lalKitabDeepEngine';

const RASHI_EN = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

const PLANET_EN: Record<PlanetKey, string> = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

export type ConsultationLensId =
  | 'general'
  | 'career'
  | 'marriage'
  | 'health'
  | 'dasha'
  | 'remedies'
  | 'lalkitab';

export type ConsultationDepthMode = 'quick' | 'deep';

export interface AstrologerChartContextPayload {
  name: string;
  birthSummary: string;
  lagnaMoonSummary: string;
  planetsSummary: string;
  housesBhaveshSummary: string;
  drishtiSummary: string;
  vargaSummary: string;
  strengthSummary: string;
  dashaSummary: string;
  nextTransitionSummary: string;
  roadmapSummary: string;
  yogasSummary: string;
  doshaSummary: string;
  savSummary: string;
  gocharSummary: string;
  panchangSummary: string;
  lalKitabSummary: string;
  lalKitabVarshaphalSummary: string;
  lalKitabRinsSummary: string;
}

export interface ChatStarterPrompt {
  id: string;
  labelEn: string;
  labelHi: string;
  promptEn: string;
  promptHi: string;
}

export function buildAstrologerChartContext(params: {
  kundali: KundaliData;
  transitKundali: KundaliData;
  dasha: VimshottariResult;
  doshReport: KundaliDoshReport;
  yogasReport: KundaliYogasReport;
  ashtakavargaReport: AshtakavargaReport;
  selectedDate: Date;
  panchang?: PanchangData | null;
}): AstrologerChartContextPayload {
  const {
    kundali,
    transitKundali,
    dasha,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    selectedDate,
    panchang,
  } = params;

  const shadbala = calculateFullShadbala(kundali);
  const functional = analyzeLagnaFunctionalNature(kundali);
  const d10 = computeVargaChart(kundali, 'D10');
  const moonPos = kundali.planets.find((p) => p.key === 'moon')!;

  const cityName = kundali.city.nameEn ?? kundali.city.nameHi;
  const birthSummary = `${kundali.birthDateStr} at ${kundali.birthTimeStr}, ${cityName} (${kundali.city.lat.toFixed(2)}N, ${kundali.city.lon.toFixed(2)}E), Lahiri Ayanamsa ${kundali.ayanamsaFormatted}`;

  const lagnaMoonSummary = `Lagna: ${RASHI_EN[kundali.lagnaRashiIndex]} (${kundali.lagnaRashiNameHi}, Lord ${kundali.avakahada.lagnaLordHi}); Moon Rashi: ${RASHI_EN[moonPos.rashiIndex]} (${kundali.avakahada.janmaRashiHi}); Janma Nakshatra: ${kundali.avakahada.janmaNakshatraHi} Pada ${kundali.avakahada.janmaPada}; Gana: ${kundali.avakahada.ganaHi}, Nadi: ${kundali.avakahada.nadiHi}`;

  const planetsSummary = kundali.planets
    .map((p) => {
      const flags = [
        p.isRetrograde ? 'R' : '',
        p.isCombust ? 'Combust' : '',
        p.hasNeechaBhanga ? 'NeechaBhanga' : '',
        p.rashiIndex === p.navamshaRashiIndex ? 'Vargottama' : '',
      ]
        .filter(Boolean)
        .join(',');
      return `${PLANET_EN[p.key]}: H${p.house} ${RASHI_EN[p.rashiIndex]} ${p.degreeFormatted} (${p.dignity}${flags ? `, ${flags}` : ''}, ${p.baladiAvasthaLabelEn ?? ''})`;
    })
    .join('; ');

  // Full 12-House Bhavesh (House Lord) placement + SAV bindus
  const housesBhaveshSummary = kundali.houses
    .map((h) => {
      const lordKey = RASHI_LORD_KEY[h.rashiIndex] as PlanetKey;
      const lordPos = kundali.planets.find((p) => p.key === lordKey);
      const sav = ashtakavargaReport.houses[h.houseNumber - 1]?.savBindus ?? 28;
      return `H${h.houseNumber} ${RASHI_EN[h.rashiIndex]}(Lord ${PLANET_EN[lordKey]}->H${lordPos?.house ?? '?'}, SAV ${sav})`;
    })
    .join('; ');

  // Top Active Parashari Planetary Aspects (Drishti)
  const aspectAnalysis = calculatePlanetaryAspects(kundali);
  const topAspects = aspectAnalysis.aspects;
  const drishtiSummary =
    topAspects.length > 0
      ? topAspects
          .slice(0, 8)
          .map(
            (a) =>
              `${PLANET_EN[a.from.key]}(H${a.from.house})->${PLANET_EN[a.to.key]}(H${a.to.house}, ${a.aspectTypeHi}, ${a.nature}, ${a.strengthPct}%)`
          )
          .join('; ')
      : 'Clean house distribution without tight mutual aspect friction';

  const d9Summary = kundali.planets
    .map((p) => `${PLANET_EN[p.key]}:${RASHI_EN[p.navamshaRashiIndex]}(H${p.navamshaHouse})`)
    .join(', ');
  const d10Top = d10.placements
    .filter((p) => ['sun', 'saturn', 'jupiter', 'mercury', 'mars', 'venus'].includes(p.planet.key))
    .map((p) => `${PLANET_EN[p.planet.key]}:${RASHI_EN[p.rashiIndex]}(H${p.house})`)
    .join(', ');
  const vargaSummary = `D9 Lagna ${RASHI_EN[kundali.navamshaLagnaRashiIndex]} [${d9Summary}] | D10 Career [${d10Top}]`;

  const ykNames =
    functional.yogakarakaKeys.length > 0
      ? functional.yogakarakaKeys.map((k) => PLANET_EN[k]).join(', ')
      : 'Combined Benefics';
  const strengthSummary = `Strongest Shadbala: ${shadbala.strongestPlanet.nameEn} (${Math.round(shadbala.strongestPlanet.strengthRatio * 100)}%); Weakest: ${shadbala.weakestPlanet.nameEn} (${Math.round(shadbala.weakestPlanet.strengthRatio * 100)}%); Yogakaraka: ${ykNames}; Badhakesh: ${PLANET_EN[functional.badhakeshKey]} (H${functional.badhakaHouse})`;

  const maha = dasha.activeMahadasha;
  const antar = dasha.activeAntardasha;
  const prat = dasha.activePratyantardasha;
  const dashaSummary = `MD: ${getPlanetNameEn(maha.planet.key)} (${maha.startStrHi} to ${maha.endStrHi}, ${dasha.mahaElapsed.elapsedPctExact}% done) | AD: ${getPlanetNameEn(antar.planet.key)} (${antar.startStrHi} to ${antar.endStrHi}, ${dasha.antarElapsed.elapsedPctExact}% done) | PD: ${getPlanetNameEn(prat.planet.key)} (${prat.startStrHi} to ${prat.endStrHi})`;

  const upcomingTransitions = buildUpcomingTransitionsCalendar({
    kundali,
    dasha,
    referenceDate: selectedDate,
    horizonMonths: 18,
  });
  const nextThree = upcomingTransitions.filter((t) => t.daysFromRef >= -5).slice(0, 3);
  const nextTransitionSummary =
    nextThree.length > 0
      ? nextThree
          .map(
            (tr) =>
              `${tr.level === 'antardasha' ? 'AD' : 'PD'} ${getPlanetNameEn(tr.fromPlanet.key)}->${getPlanetNameEn(tr.toPlanet.key)} on ${tr.transitionDateStrEn} (${tr.severityLabelEn}${isHidden('sandhi-remedies') ? '' : `, Mantra: ${tr.remedy.mantraTranslit}`})`
          )
          .join(' | ')
      : 'Steady mid-period flow';

  // Next 12-Month Peak & Caution Opportunity Windows
  const roadmap = build12MonthOpportunityRoadmap({
    kundali,
    ashtakavargaReport,
    birthDateStr: kundali.birthDateStr,
    birthTimeStr: kundali.birthTimeStr,
    birthCity: kundali.city,
    startDate: selectedDate,
  });
  const sortedMonths = [...roadmap].sort((a, b) => b.score - a.score);
  const top2Months = sortedMonths
    .slice(0, 2)
    .map((m) => `${m.labelEn} (${m.score}/100)`)
    .join(', ');
  const caution2Months = sortedMonths
    .slice(-2)
    .map((m) => `${m.labelEn} (${m.score}/100)`)
    .join(', ');
  const roadmapSummary = isHidden('own-scores') ? '' : `Peak Months: ${top2Months} | Caution Months: ${caution2Months}`;

  const yogasSummary =
    yogasReport.activeAuspicious.length > 0
      ? yogasReport.activeAuspicious
          .slice(0, 6)
          .map((y) => `${y.nameHi} (${y.statusLabelHi})`)
          .join(', ')
      : 'Steady karma-driven chart';

  const activeDoshas = doshReport.items
    .filter((d) => d.present)
    .map((d) => `${d.nameHi} (${d.severityLabelHi})`);
  const doshaSummary = [
    kundali.manglik.present ? `Manglik: ${kundali.manglik.statusLabelHi}` : 'Non-Manglik',
    kundali.sadeSati.present ? `Sade Sati: ${kundali.sadeSati.statusLabelHi}` : 'No Sade Sati',
    ...activeDoshas,
  ].join('; ');

  const sortedSav = [...ashtakavargaReport.houses].sort((a, b) => b.savBindus - a.savBindus);
  const topSav = sortedSav
    .slice(0, 3)
    .map((h) => `H${h.houseNumber}(${h.savBindus})`)
    .join(', ');
  const lowSav = sortedSav
    .slice(-3)
    .map((h) => `H${h.houseNumber}(${h.savBindus})`)
    .join(', ');
  const savSummary = `Strongest Houses: ${topSav} | Lower Effort Houses: ${lowSav}`;

  const gocharSummary = transitKundali.planets
    .filter((p) => ['saturn', 'jupiter', 'rahu', 'ketu', 'mars'].includes(p.key))
    .map((p) => {
      const hFromMoon = ((p.rashiIndex - moonPos.rashiIndex + 12) % 12) + 1;
      return `${PLANET_EN[p.key]} in ${RASHI_EN[p.rashiIndex]} (H${hFromMoon} from Moon)`;
    })
    .join('; ');

  const panchangSummary = panchang
    ? panchang.limbs
        .filter((l) => l.key === 'tithi' || l.key === 'nakshatra' || l.key === 'vara')
        .map((l) => `${l.key}: ${l.nameHi}`)
        .join(' · ')
    : selectedDate.toDateString();

  // Deep Lal Kitab Context Injection
  const lkDeep = buildLalKitabDeepSuite(kundali, ashtakavargaReport, selectedDate);
  const doNotDonateList = lkDeep.donationCautions
    .filter((c) => c.status === 'do-not-donate')
    .slice(0, 3)
    .map((c) => `${c.planetEn} (${c.itemsEn})`)
    .join('; ');
  const lalKitabSummary = `${isHidden('own-scores') ? '' : `Nek Score: ${lkDeep.nekScorePct}% `}(${lkDeep.nekCount} Nek, ${lkDeep.mixedCount} Mixed, ${lkDeep.badCount} Needs Upaay); 35-Yr Cycle: ${lkDeep.activeCycle35.planetEn}; Do NOT Donate: ${doNotDonateList || 'Standard caution'}; Top Upaay: ${lkDeep.overallLaymanVerdict.lalKitabRemedyEn}`;
  const lalKitabVarshaphalSummary = `Running Age ${lkDeep.runningAge}: ${lkDeep.varshaphalShifts
    .map((s) => `${PLANET_EN[s.planet.key]} H${s.natalHouse}->H${s.annualHouse}(${s.annualVerdict})`)
    .join(', ')}`;
  const activeRinNames = lkDeep.extendedRins
    .filter((r) => r.present)
    .map((r) => `${r.nameEn} [Upaay: ${r.remedyEn}]`);
  const activeTevas = lkDeep.tevaTypes.filter((t) => t.active).map((t) => t.nameEn);
  const lalKitabRinsSummary = `Teva: ${activeTevas.join(', ') || 'Balanced'} | Active Rins (${lkDeep.activeExtendedRinCount}/9): ${activeRinNames.slice(0, 3).join('; ') || 'None active'}`;

  return {
    name: kundali.name.trim() || 'Native',
    birthSummary,
    lagnaMoonSummary,
    planetsSummary,
    housesBhaveshSummary,
    drishtiSummary,
    vargaSummary,
    strengthSummary,
    dashaSummary,
    nextTransitionSummary,
    roadmapSummary,
    yogasSummary,
    doshaSummary,
    savSummary,
    gocharSummary,
    panchangSummary,
    lalKitabSummary,
    lalKitabVarshaphalSummary,
    lalKitabRinsSummary,
  };
}

export function buildStarterPromptsForLens(
  kundali: KundaliData,
  dasha: VimshottariResult,
  lens: ConsultationLensId
): ChatStarterPrompt[] {
  const mahaEn = getPlanetNameEn(dasha.activeMahadasha.planet.key);
  const antarEn = getPlanetNameEn(dasha.activeAntardasha.planet.key);
  const mahaHi = dasha.activeMahadasha.planet.nameHi;
  const antarHi = dasha.activeAntardasha.planet.nameHi;
  const lagnaEn = RASHI_EN[kundali.lagnaRashiIndex];
  const lagnaHi = kundali.lagnaRashiNameHi;

  switch (lens) {
    case 'career':
      return [
        {
          id: 'career-growth',
          labelEn: 'Job Change / Promotion Timing',
          labelHi: 'नौकरी बदलाव व पदोन्नति समय',
          promptEn: `Based on my 10th house, D10 Dashamsha, and ${mahaEn}/${antarEn} Dasha, when are my best months for a job change, promotion, or business expansion?`,
          promptHi: `मेरे दशम भाव, D10 दशमांश और ${mahaHi}/${antarHi} दशा के अनुसार नौकरी बदलने, पदोन्नति या व्यवसाय विस्तार के सबसे शुभ महीने कौन-से हैं?`,
        },
        {
          id: 'money-savings',
          labelEn: 'Wealth & Savings Leaks',
          labelHi: 'धन वृद्धि व बचत के उपाय',
          promptEn: `What do my 2nd, 11th, and 12th houses plus SAV bindus say about building wealth and avoiding financial leaks right now?`,
          promptHi: `मेरे द्वितीय, एकादश और द्वादश भाव व SAV बिंदु धन संचय और अनावश्यक खर्च रोकने के लिए क्या संकेत देते हैं?`,
        },
      ];
    case 'marriage':
      return [
        {
          id: 'marriage-d9',
          labelEn: '7th House & D9 Marriage Outlook',
          labelHi: 'सप्तम भाव व D9 विवाह संकेत',
          promptEn: `Explain my 7th house lord, Venus/Jupiter, and D9 Navamsha in simple words—what brings lasting relationship harmony and what should I be mindful of?`,
          promptHi: `मेरे सप्तमेश, शुक्र/बृहस्पति और नवांश (D9) को सरल शब्दों में समझाइए—दांपत्य सौहार्द कैसे बढ़ेगा और किन बातों में सावधानी रखनी चाहिए?`,
        },
        {
          id: 'manglik-harmony',
          labelEn: 'Dosha & Partner Harmony Upaay',
          labelHi: 'दोष निवारण व संबंध उपाय',
          promptEn: `Do any chart placements or Doshas affect my peace in relationships, and what gentle spiritual remedies strengthen emotional harmony?`,
          promptHi: `क्या मेरी कुंडली का कोई ग्रह या दोष रिश्तों की शांति को प्रभावित करता है, और इसके लिए सबसे सरल आध्यात्मिक उपाय क्या हैं?`,
        },
      ];
    case 'health':
      return [
        {
          id: 'mind-stress',
          labelEn: 'Mental Peace & Stress Triggers',
          labelHi: 'मानसिक शांति व तनाव निवारण',
          promptEn: `Looking at my Moon, Lagna lord, and active ${mahaEn}/${antarEn} Dasha, what triggers stress or fatigue for me and what daily routine restores my energy?`,
          promptHi: `मेरे चन्द्रमा, लग्नेश और वर्तमान ${mahaHi}/${antarHi} दशा के अनुसार मुझे तनाव या थकान क्यों होती है और कौन-सी दिनचर्या मन शांत रखेगी?`,
        },
        {
          id: 'health-precautions',
          labelEn: '6th/8th House Health Precautions',
          labelHi: 'स्वास्थ्य सावधानियाँ व दिनचर्या',
          promptEn: `What gentle lifestyle precautions do my 1st, 6th, and 8th houses suggest for long-term vitality?`,
          promptHi: `दीर्घकालिक स्वास्थ्य और ऊर्जा के लिए मेरे प्रथम, षष्ठ और अष्टम भाव कौन-सी सरल जीवनशैली सावधानियाँ सुझाते हैं?`,
        },
      ];
    case 'dasha':
      return [
        {
          id: 'dasha-sandhi',
          labelEn: 'Upcoming Dasha Sandhi & Mantra',
          labelHi: 'आने वाली दशा संधि व मंत्र',
          promptEn: `Walk me through my next upcoming Antardasha/Pratyantardasha transition (Sandhi)—what shifts in daily life and what Mantra/ritual helps me bridge it smoothly?`,
          promptHi: `मेरी आने वाली अगली अन्तर्दशा/प्रत्यन्तर्दशा संधि को विस्तार से बताइए—जीवन में क्या बदलाव आएगा और कौन-सा मंत्र व साधना इसे सहज बनाएगी?`,
        },
        {
          id: 'best-caution-months',
          labelEn: 'Best vs. Caution Months Ahead',
          labelHi: 'आगामी श्रेष्ठ व सावधानी माह',
          promptEn: `Which upcoming months in the next year are strongest for bold decisions, and which months call for patience and defense?`,
          promptHi: `आने वाले वर्ष में कौन-से महीने बड़े निर्णयों के लिए सबसे उत्तम हैं और किन महीनों में धैर्य व सावधानी रखनी चाहिए?`,
        },
      ];
    case 'remedies':
      return [
        {
          id: 'top-3-upaay',
          labelEn: 'Top 3 Daily Upaay for Me',
          labelHi: 'मेरे लिए ३ सर्वश्रेष्ठ उपाय',
          promptEn: `Based on my weakest Shadbala planet, Badhakesh, and active ${mahaEn}/${antarEn} Dasha, give me my top 3 zero-superstition daily spiritual remedies (Mantra, Daan, and habit).`,
          promptHi: `मेरे सबसे कमजोर षड्बल ग्रह, बाधकेश और वर्तमान ${mahaHi}/${antarHi} दशा के आधार पर मेरे लिए ३ सरल, वैज्ञानिक व सात्त्विक उपाय (मंत्र, दान, आदत) बताइए।`,
        },
        {
          id: 'mantra-sadhana',
          labelEn: 'Personal Beej Mantra & Timing',
          labelHi: 'व्यक्तिगत बीज मंत्र व जप विधि',
          promptEn: `Which single deity and Beej Mantra suits my ${lagnaEn} Lagna and current Dasha best right now, and how should I practice it daily?`,
          promptHi: `मेरे ${lagnaHi} लग्न और वर्तमान दशा के लिए किस देवता की उपासना और कौन-सा एक बीज मंत्र अभी सर्वाधिक शुभ है, और इसे कैसे जपें?`,
        },
      ];
    case 'lalkitab':
      return [
        {
          id: 'lk-varshaphal-year',
          labelEn: 'My Running Year Lal Kitab Varshaphal',
          labelHi: 'मेरे इस वर्ष का लाल किताब वर्षफल',
          promptEn: `Explain my running age Lal Kitab Varshaphal house shifts in simple layman words — what is good this year, what to watch out for, and my #1 daytime Lal Kitab Upaay.`,
          promptHi: `मेरी चलित आयु के लाल किताब वर्षफल को सरल शब्दों में समझाइए — इस वर्ष क्या शुभ है, किस बात की सावधानी रखनी है, और सबसे असरदार दिन-कालीन लाल किताब उपाय क्या है?`,
        },
        {
          id: 'lk-rin-donate',
          labelEn: 'My Karmic Rins & Do-Not-Donate Rules',
          labelHi: 'कर्मिक ऋण व दान सावधानी नियम',
          promptEn: `Check my active Lal Kitab Karmic Rins, Nek vs Bad planets, and clearly list which items I must NEVER donate and which 43-day household remedy helps me most.`,
          promptHi: `मेरी कुंडली में कौन-से लाल किताब कर्मिक ऋण सक्रिय हैं, किन वस्तुओं का दान कदापि नहीं करना चाहिए, और कौन-सा ४३-दिवसीय घरेलू उपाय सर्वाधिक लाभकारी होगा?`,
        },
      ];
    case 'general':
    default:
      return [
        {
          id: 'active-dasha',
          labelEn: `${mahaEn}/${antarEn} Dasha & Career`,
          labelHi: `${mahaHi}/${antarHi} दशा और करियर`,
          promptEn: `How will my current ${mahaEn} Mahadasha and ${antarEn} Antardasha affect my career and finances over the next 6 months, and what remedies should I follow?`,
          promptHi: `मेरी वर्तमान ${mahaHi} महादशा और ${antarHi} अन्तर्दशा अगले ६ महीनों में मेरे करियर और धन पर क्या असर डालेगी, और मुझे कौन-से सरल उपाय करने चाहिए?`,
        },
        {
          id: 'remedies-dosha',
          labelEn: 'Best Remedies for My Chart',
          labelHi: 'मेरी कुंडली के श्रेष्ठ उपाय',
          promptEn: `Looking at my ${lagnaEn} Lagna chart, weak planets, and Doshas, what are the top 3 simple daily spiritual remedies and precautions tailored specifically for me?`,
          promptHi: `मेरे ${lagnaHi} लग्न, कमजोर ग्रहों और दोषों को देखते हुए, मेरे लिए सबसे असरदार ३ सरल दैनिक आध्यात्मिक उपाय और सावधानियाँ क्या हैं?`,
        },
        {
          id: 'relationships-d9',
          labelEn: 'Marriage & Family Harmony',
          labelHi: 'विवाह व पारिवारिक सुख',
          promptEn: `What do my 7th house, Venus/Jupiter, and D9 Navamsha reveal about relationships, marriage harmony, and key watch-outs?`,
          promptHi: `मेरा सप्तम भाव, शुक्र/बृहस्पति और नवांश (D9) कुंडली मेरे विवाह, रिश्तों की मधुरता और सावधानियों के बारे में क्या बताते हैं?`,
        },
        {
          id: 'next-transition',
          labelEn: 'Next Dasha Transition & Mantra',
          labelHi: 'अगली दशा संधि व मंत्र',
          promptEn: `Tell me about my upcoming planetary Dasha transition (Sandhi) and give me a personalized Mantra and Sandhi ritual to navigate it smoothly.`,
          promptHi: `मेरी आने वाली अगली ग्रह दशा संधि के बारे में बताइए और उसे सहज बनाने के लिए एक विशेष मंत्र व संधि साधना सुझाइए।`,
        },
      ];
  }
}
