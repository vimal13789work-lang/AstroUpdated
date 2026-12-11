import { KundaliData, KundaliDoshReport } from './vedicKundali';
import { VimshottariResult } from './vimshottariDasha';
import { KundaliYogasReport } from './kundaliYogas';
import { AshtakavargaReport } from './ashtakavarga';
import { PanchangData } from './vedicPanchang';
import {
  DREAM_PRAHARA_META,
  DREAM_SYMBOLS,
  SwapnaAiInterpretation,
  SwapnaJournalEntry,
} from './swapnaShastra';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  RASHI_LORD_KEY,
  SevenGrahaKey,
} from './advancedParashariEngine';

export interface JyotishQaStructuredAnswer {
  directAnswerHi: string;
  chartFactorsHi: string[];
  timingGuidanceHi: string;
  practicalUpayaHi: string[];
  followUpSuggestionsHi: string[];
}

export interface OfflineAcharyaQaParams {
  question: string;
  kundali: KundaliData;
  dasha: VimshottariResult;
  yogasReport: KundaliYogasReport;
  doshReport: KundaliDoshReport;
  ashtakavargaReport: AshtakavargaReport;
  panchang?: PanchangData;
  isEn?: boolean;
}

/**
 * Deterministic Parashari-grounded client-side Acharya consultation engine.
 * Runs 100% locally on device without any network, cloud DB, or server calls.
 */
export function generateOfflineAcharyaQa(
  params: OfflineAcharyaQaParams
): JyotishQaStructuredAnswer {
  const {
    question,
    kundali,
    dasha,
    yogasReport,
    doshReport,
    ashtakavargaReport,
    isEn = false,
  } = params;

  const qLower = question.toLowerCase();
  const md = dasha.activeMahadasha;
  const ad = dasha.activeAntardasha;
  const lagna = kundali.lagnaRashiNameHi;
  const lagnaLord = kundali.avakahada.lagnaLordHi;
  const moonRashi = kundali.avakahada.janmaRashiHi;
  const nakshatra = kundali.avakahada.janmaNakshatraHi;

  const activeYogas = yogasReport.activeAuspicious.map((y) => y.nameHi);
  const activeYogasStr =
    activeYogas.length > 0 ? activeYogas.slice(0, 3).join(', ') : 'प्राकृतिक सामंजस्य';

  const house10 = kundali.houses[9]; // 10th House: Karma
  const house2 = kundali.houses[1]; // 2nd House: Dhana
  const house7 = kundali.houses[6]; // 7th House: Jaya / Partnership
  const house11 = kundali.houses[10]; // 11th House: Labha

  const sav10 = ashtakavargaReport.houses[9]?.savBindus ?? 28;
  const sav11 = ashtakavargaReport.houses[10]?.savBindus ?? 28;
  const sav2 = ashtakavargaReport.houses[1]?.savBindus ?? 28;
  const sav7 = ashtakavargaReport.houses[6]?.savBindus ?? 28;

  const topHousesStr = ashtakavargaReport.topThreeHouses
    .slice(0, 3)
    .map((h) => (isEn ? `H${h.houseNumber}(${h.savBindus}b)` : `भाव ${h.houseNumber} (${h.savBindus} बिंदु)`))
    .join(', ');

  // Advanced Parashari Shadbala, Functional Nature & Micro-Dignity extraction
  const shadbala = calculateFullShadbala(kundali);
  const functional = analyzeLagnaFunctionalNature(kundali);
  const strongestSb = shadbala.strongestPlanet;
  const weakestSb = shadbala.weakestPlanet;
  const vargottamaPlanets = kundali.planets.filter((p) => p.isVargottama);
  const pushkaraPlanets = kundali.planets.filter((p) => p.isPushkaraNavamsha);
  const gandantaPlanets = kundali.planets.filter((p) => p.isGandanta);
  const lord10Key = RASHI_LORD_KEY[house10.rashiIndex] as SevenGrahaKey;
  const lord2Key = RASHI_LORD_KEY[house2.rashiIndex] as SevenGrahaKey;
  const lord7Key = RASHI_LORD_KEY[house7.rashiIndex] as SevenGrahaKey;
  const lord10Sb = shadbala.planets[lord10Key];
  const lord2Sb = shadbala.planets[lord2Key];
  const lord7Sb = shadbala.planets[lord7Key];
  const mdFunc = functional.profiles[md.planet.key as keyof typeof functional.profiles];
  const adFunc = functional.profiles[ad.planet.key as keyof typeof functional.profiles];
  const yogakarakaNamesHi = functional.yogakarakaKeys
    .map((k) => shadbala.planets[k]?.nameHi || k)
    .join(', ');
  const yogakarakaNamesEn = functional.yogakarakaKeys
    .map((k) => shadbala.planets[k]?.nameEn || k)
    .join(', ');

  const isCareer =
    qLower.includes('career') ||
    qLower.includes('job') ||
    qLower.includes('business') ||
    qLower.includes('work') ||
    qLower.includes('नौकरी') ||
    qLower.includes('करियर') ||
    qLower.includes('व्यापार') ||
    qLower.includes('व्यवसाय') ||
    qLower.includes('कर्म');

  const isFinance =
    qLower.includes('money') ||
    qLower.includes('finance') ||
    qLower.includes('wealth') ||
    qLower.includes('invest') ||
    qLower.includes('धन') ||
    qLower.includes('पैसा') ||
    qLower.includes('आर्थिक') ||
    qLower.includes('निवेश') ||
    qLower.includes('बचत') ||
    qLower.includes('लाभ');

  const isRelationship =
    qLower.includes('marriage') ||
    qLower.includes('wife') ||
    qLower.includes('husband') ||
    qLower.includes('partner') ||
    qLower.includes('love') ||
    qLower.includes('विवाह') ||
    qLower.includes('शादी') ||
    qLower.includes('पत्नी') ||
    qLower.includes('पति') ||
    qLower.includes('संबंध') ||
    qLower.includes('दांपत्य');

  const isHealth =
    qLower.includes('health') ||
    qLower.includes('disease') ||
    qLower.includes('stress') ||
    qLower.includes('mental') ||
    qLower.includes('स्वास्थ्य') ||
    qLower.includes('रोग') ||
    qLower.includes('तनाव') ||
    qLower.includes('मानसिक') ||
    qLower.includes('आरोग्य');

  if (isEn) {
    let directAnswer = '';
    const chartFactors: string[] = [
      `Ascendant: ${lagna} (Lord: ${lagnaLord}) · Moon: ${moonRashi} (${nakshatra})`,
      `Active Dasha: ${md.planet.nameHi} MD (${mdFunc?.roleLabelEn || 'Active'}) / ${ad.planet.nameHi} AD (${adFunc?.roleLabelEn || 'Sub-lord'}) until ${ad.endStrHi}`,
      `6-Fold Shadbala Peak: ${strongestSb.nameEn} (${strongestSb.totalRupas} Rupas, ${Math.round(strongestSb.strengthRatio * 100)}% BPHS min) · Needs support: ${weakestSb.nameEn} (${weakestSb.totalRupas}R)`,
      `Functional Map: ${yogakarakaNamesEn ? `Yogakaraka ${yogakarakaNamesEn} · ` : ''}Badhakesh H${functional.badhakaHouse}: ${functional.badhakeshNameEn} · Top SAV: ${topHousesStr}`,
    ];
    if (vargottamaPlanets.length > 0 || pushkaraPlanets.length > 0) {
      chartFactors.push(
        `Special Dignities: ${vargottamaPlanets.length ? `Vargottama (${vargottamaPlanets.map((p) => p.nameHi).join(', ')})` : ''}${vargottamaPlanets.length && pushkaraPlanets.length ? ' · ' : ''}${pushkaraPlanets.length ? `Pushkara Navamsha (${pushkaraPlanets.map((p) => p.nameHi).join(', ')})` : ''}`
      );
    }

    if (isCareer) {
      directAnswer = `Your 10th house of Karma (${house10.rashiNameHi}, Lord: ${house10.lordHi}) holds ${sav10} SAV bindus, and its lord scores ${lord10Sb?.totalRupas ?? '-'} Rupas in 6-fold Shadbala (Ishta ${lord10Sb?.ishtaPhala ?? '-'} vs Kashta ${lord10Sb?.kashtaPhala ?? '-'}). Under the active ${md.planet.nameHi}–${ad.planet.nameHi} Dasha (${adFunc?.roleLabelEn || 'current sub-lord'}), career growth responds best to structured execution and leveraging your strongest planet ${strongestSb.nameEn}. Active yogas (${activeYogasStr}) reinforce durable progress.`;
      chartFactors.push(`10th Lord Shadbala: ${lord10Sb?.totalRupas ?? '-'} / ${lord10Sb?.requiredRupas ?? '-'} Rupas · 11th House Gains: ${sav11} SAV`);
    } else if (isFinance) {
      directAnswer = `Your 2nd house of wealth (${house2.rashiNameHi}, Lord: ${house2.lordHi}) holds ${sav2} SAV bindus (2nd lord Shadbala: ${lord2Sb?.totalRupas ?? '-'} Rupas, Ishta ${lord2Sb?.ishtaPhala ?? '-'}), while 11th house of gains carries ${sav11} bindus. With ${ad.planet.nameHi} Antardasha active (${adFunc?.isBadhakesh ? 'Badhakesh watchout — keep contracts conservative' : adFunc?.roleLabelEn || 'steady phase'}), prioritize disciplined compounding over speculative haste.`;
      chartFactors.push(`2nd House Wealth: ${sav2} SAV (${lord2Sb?.totalRupas ?? '-'}R) · 11th Gains: ${sav11} SAV`);
    } else if (isRelationship) {
      directAnswer = `Your 7th house of partnerships (${house7.rashiNameHi}, Lord: ${house7.lordHi}) holds ${sav7} SAV bindus with 7th lord Shadbala at ${lord7Sb?.totalRupas ?? '-'} Rupas (Ishta ${lord7Sb?.ishtaPhala ?? '-'}). Manglik status: ${kundali.manglik.statusLabelHi}. In the ${md.planet.nameHi}–${ad.planet.nameHi} cycle, transparent dialogue and mindful patience protect harmony${functional.badhakaHouse === 7 ? ` (Dual Lagna note: 7th is Badhaka house ruled by ${functional.badhakeshNameEn}, so gentle diplomacy is extra valuable)` : ''}.`;
      chartFactors.push(`7th Lord Shadbala: ${lord7Sb?.totalRupas ?? '-'} Rupas · Manglik: ${kundali.manglik.statusLabelHi}`);
    } else if (isHealth) {
      directAnswer = `For ${lagna} Lagna and ${moonRashi} Moon, vitality rests on Lagnesh ${lagnaLord} and your peak Shadbala graha ${strongestSb.nameEn} (${strongestSb.totalRupas}R). Watch over-exertion related to ${weakestSb.nameEn} (${weakestSb.totalRupas}R)${gandantaPlanets.length ? ` and Gandanta sensitivity (${gandantaPlanets.map((p) => p.nameHi).join(', ')})` : ''}. Sade Sati status: ${kundali.sadeSati.statusLabelHi}.`;
      chartFactors.push(`Lagnesh: ${lagnaLord} · Weakest Shadbala: ${weakestSb.nameEn} (${weakestSb.totalRupas}R) · Sade Sati: ${kundali.sadeSati.statusLabelHi}`);
    } else {
      directAnswer = `Based on ${lagna} Lagna, ${moonRashi} Moon (${nakshatra}), and full 6-fold Shadbala (strongest: ${strongestSb.nameEn} at ${strongestSb.totalRupas} Rupas), the active ${md.planet.nameHi}–${ad.planet.nameHi} Dasha (${adFunc?.roleLabelEn || 'active sub-period'}) highlights steady ethical action. Active yogas (${activeYogasStr}) and SAV peaks (${topHousesStr}) indicate your clearest growth channels.`;
    }

    return {
      directAnswerHi: directAnswer,
      chartFactorsHi: chartFactors,
      timingGuidanceHi: `${md.planet.nameHi} Mahadasha (${md.startStrHi} – ${md.endStrHi}) with ${ad.planet.nameHi} Antardasha until ${ad.endStrHi} (Pratyantardasha: ${dasha.activePratyantardasha.planet.nameHi}).`,
      practicalUpayaHi: [
        ad.planet.sadhanaUpayaHi,
        `Daily Mantra: ${ad.planet.mantraHi}`,
        `Strengthen ${weakestSb.nameEn} (lowest Shadbala at ${weakestSb.totalRupas}/${weakestSb.requiredRupas} Rupas) through mindful weekly discipline and charity.`,
      ],
      followUpSuggestionsHi: [
        'How does my 10th house Shadbala & Ashtakavarga support new career initiatives?',
        'Which daily mantra best balances my active Antardasha and Badhakesh?',
        'What are the best Vedha-free Muhurats for upcoming decisions?',
      ],
    };
  }

  // Hindi-first response
  let directAnswer = '';
  const chartFactors: string[] = [
    `लग्न: ${lagna} (लग्नेश: ${lagnaLord}) · चन्द्र राशि: ${moonRashi} (${nakshatra})`,
    `सक्रिय दशा: ${md.planet.nameHi} महादशा (${mdFunc?.roleLabelHi || 'सक्रिय'}) में ${ad.planet.nameHi} अन्तर्दशा (${ad.endStrHi} तक)`,
    `षड्बल शिखर: ${strongestSb.nameHi} (${strongestSb.totalRupas} रूप, मानक का ${Math.round(strongestSb.strengthRatio * 100)}%) · न्यून बल: ${weakestSb.nameHi} (${weakestSb.totalRupas} रूप)`,
    `कार्यात्मक कुंडली: ${yogakarakaNamesHi ? `योगकारक ${yogakarakaNamesHi} · ` : ''}बाधकेश (${functional.badhakaHouse}वाँ भाव): ${functional.badhakeshNameHi} · शीर्ष SAV: ${topHousesStr}`,
  ];
  if (vargottamaPlanets.length > 0 || pushkaraPlanets.length > 0) {
    chartFactors.push(
      `विशेष सूक्ष्म बल: ${vargottamaPlanets.length ? `वर्गोत्तम (${vargottamaPlanets.map((p) => p.nameHi).join(', ')})` : ''}${vargottamaPlanets.length && pushkaraPlanets.length ? ' · ' : ''}${pushkaraPlanets.length ? `पुष्कर नवांश (${pushkaraPlanets.map((p) => p.nameHi).join(', ')})` : ''}`
    );
  }

  if (isCareer) {
    directAnswer = `आपकी कुंडली का दशम (कर्म) भाव ${house10.rashiNameHi} राशि में है जिसके स्वामी ${house10.lordHi} हैं — इस भाव में ${sav10} SAV बिंदु और दशमेश का षड्बल ${lord10Sb?.totalRupas ?? '-'} रूप (इष्टफल ${lord10Sb?.ishtaPhala ?? '-'}, कष्टफल ${lord10Sb?.kashtaPhala ?? '-'}) है। वर्तमान ${md.planet.nameHi}–${ad.planet.nameHi} दशा (${adFunc?.roleLabelHi || 'सक्रिय चरण'}) में सर्वाधिक बली ग्रह ${strongestSb.nameHi} की ऊर्जा व सक्रिय योगों (${activeYogasStr}) के सहारे योजनाबद्ध कर्म से श्रेष्ठ उन्नति मिलेगी।`;
    chartFactors.push(`दशमेश षड्बल: ${lord10Sb?.totalRupas ?? '-'}/${lord10Sb?.requiredRupas ?? '-'} रूप · एकादश लाभ भाव: ${sav11} SAV बिंदु`);
  } else if (isFinance) {
    directAnswer = `द्वितीय (धन) भाव ${house2.rashiNameHi} में ${sav2} SAV बिंदु (धनेश ${house2.lordHi} षड्बल: ${lord2Sb?.totalRupas ?? '-'} रूप, इष्टफल ${lord2Sb?.ishtaPhala ?? '-'}) तथा एकादश (लाभ) भाव में ${sav11} बिंदु हैं। वर्तमान ${ad.planet.nameHi} अन्तर्दशा (${adFunc?.isBadhakesh ? 'बाधकेश सावधानी — सुरक्षित पूँजी संरक्षण प्रमुख रखें' : adFunc?.roleLabelHi || 'संतुलित चरण'}) में अनुशासित बचत व दीर्घकालिक सुरक्षित निवेश सर्वाधिक लाभकारी रहेगा।`;
    chartFactors.push(`धन भाव (${house2.lordHi}): ${sav2} SAV (${lord2Sb?.totalRupas ?? '-'} रूप) · लाभ भाव (${house11.lordHi}): ${sav11} SAV`);
  } else if (isRelationship) {
    directAnswer = `सप्तम (दांपत्य व साझेदारी) भाव ${house7.rashiNameHi} में ${sav7} SAV बिंदु और सप्तमेश ${house7.lordHi} का षड्बल ${lord7Sb?.totalRupas ?? '-'} रूप (इष्टफल ${lord7Sb?.ishtaPhala ?? '-'}) है। मांगलिक स्थिति ${kundali.manglik.statusLabelHi} है। वर्तमान दशा में सौम्य संवाद व धैर्य संबंधों को प्रगाढ़ करेंगे${functional.badhakaHouse === 7 ? ` (द्विस्वभाव लग्न में सप्तम भाव बाधक स्थान होने से संवाद में विशेष कोमलता लाभकारी है)` : ''}।`;
    chartFactors.push(`सप्तमेश षड्बल: ${lord7Sb?.totalRupas ?? '-'} रूप · मांगलिक स्थिति: ${kundali.manglik.statusLabelHi}`);
  } else if (isHealth) {
    directAnswer = `आपकी ${lagna} लग्न (स्वामी ${lagnaLord}) और ${moonRashi} चन्द्र राशि के अनुसार कुंडली में सर्वाधिक षड्बल ${strongestSb.nameHi} (${strongestSb.totalRupas} रूप) के पास है, जबकि ${weakestSb.nameHi} (${weakestSb.totalRupas} रूप) को अतिरिक्त संतुलन चाहिए।${gandantaPlanets.length ? ` गंडांत संवेदनशील ग्रह: ${gandantaPlanets.map((p) => p.nameHi).join(', ')}।` : ''} शनि गोचर (${kundali.sadeSati.statusLabelHi}) में नियमित निद्रा, प्रातःकालीन धूप व प्राणायाम सर्वोत्तम आरोग्य देंगे।`;
    chartFactors.push(`लग्नेश: ${lagnaLord} · न्यून षड्बल ग्रह: ${weakestSb.nameHi} (${weakestSb.totalRupas} रूप) · शनि प्रभाव: ${kundali.sadeSati.statusLabelHi}`);
  } else {
    directAnswer = `आपकी ${lagna} लग्न, ${moonRashi} राशि (${nakshatra}) एवं पूर्ण षड्बल गणना (सर्वाधिक बली ग्रह: ${strongestSb.nameHi} — ${strongestSb.totalRupas} रूप) के आधार पर वर्तमान ${md.planet.nameHi} महादशा व ${ad.planet.nameHi} अन्तर्दशा (${adFunc?.roleLabelHi || 'सक्रिय'}) का सार धैर्य, विवेकपूर्ण कर्म और आत्मविश्वास है। सक्रिय योग (${activeYogasStr}) एवं उच्च SAV भाव (${topHousesStr}) आपके प्रमुख सफलता क्षेत्र हैं।`;
  }

  return {
    directAnswerHi: directAnswer,
    chartFactorsHi: chartFactors,
    timingGuidanceHi: `${md.planet.nameHi} महादशा (${md.startStrHi} से ${md.endStrHi}) में वर्तमान ${ad.planet.nameHi} अन्तर्दशा ${ad.endStrHi} तक तथा ${dasha.activePratyantardasha.planet.nameHi} प्रत्यन्तर्दशा सक्रिय है।`,
    practicalUpayaHi: [
      ad.planet.sadhanaUpayaHi,
      `दशा शांति मंत्र: ${ad.planet.mantraHi}`,
      `न्यून षड्बल ग्रह ${weakestSb.nameHi} (${weakestSb.totalRupas}/${weakestSb.requiredRupas} रूप) के संतुलन हेतु नियमित सात्त्विक दिनचर्या, मौन ध्यान व दान अपनाएँ।`,
    ],
    followUpSuggestionsHi: [
      'मेरी कुंडली के दशमेश षड्बल व अष्टकवर्ग के अनुसार करियर प्रगति कैसी है?',
      'वर्तमान अन्तर्दशा व बाधकेश के संतुलन हेतु सर्वश्रेष्ठ साधना क्या है?',
      'वेध-मुक्त गोचर व कक्ष्या बिंदु के अनुसार अगले शुभ कार्य कब करें?',
    ],
  };
}

/**
 * Deterministic classical Swapna Shastra interpretation engine.
 * Synthesizes dream symbols, prahara timing, and planetary indicators 100% offline.
 */
export function generateOfflineSwapnaInterpretation(params: {
  entry: SwapnaJournalEntry;
  kundali: KundaliData;
  isEn?: boolean;
}): SwapnaAiInterpretation {
  const { entry, kundali, isEn = false } = params;

  const praharaMeta = DREAM_PRAHARA_META.find((p) => p.id === entry.prahara);
  const symbols = entry.symbolIds
    .map((id) => DREAM_SYMBOLS.find((s) => s.id === id))
    .filter(Boolean);

  const primarySymbol = symbols[0];
  const symbolNames = symbols
    .map((s) => (isEn ? s!.labelEn : s!.labelHi))
    .join(', ');

  const hasAuspicious = symbols.some((s) => s!.auspiciousLean === 'shubh');
  const hasCaution = symbols.some((s) => s!.auspiciousLean === 'caution');

  if (isEn) {
    const headline = hasAuspicious
      ? `Auspicious Vedic Guidance: ${primarySymbol?.labelEn || 'Symbolic Vision'}`
      : hasCaution
      ? `Reflective Wisdom: ${primarySymbol?.labelEn || 'Inner Contemplation'}`
      : `Subconscious Resonance: ${primarySymbol?.labelEn || 'Dream Perception'}`;

    const classicalLens = `${praharaMeta?.nameEn || 'Night Watch'} (${praharaMeta?.classicalManifestEn || 'Classical Indicator'}). In Parashari and Agni Purana Swapna Shastra, ${
      primarySymbol
        ? `the symbol of ${primarySymbol.labelEn} (${primarySymbol.classicalMeaningEn})`
        : 'this dream pattern'
    } reflects ${praharaMeta?.reliabilityNoteEn || 'inner discernment'}.`;

    const dashaMoonLink = `With natal Moon in ${kundali.avakahada.janmaRashiHi} (${kundali.avakahada.janmaNakshatraHi}) and Lagna ${kundali.lagnaRashiNameHi}, this dream surfaced during ${entry.tithiHi} tithi. It channels emotional clearing and intuitive alignment.`;

    const psychologicalReflection = primarySymbol
      ? primarySymbol.behaviourCueEn
      : 'Take time to note down lingering subconscious thoughts without judgment; clarity emerges from peaceful observation.';

    const gentleAction = hasCaution
      ? 'Chant the Gayatri Mantra or Maha Mrityunjaya 11 times and offer water to the Sun at dawn for clarity and mental grounding.'
      : 'Offer a moment of silent gratitude and proceed with your day in balanced confidence.';

    return {
      headline,
      classicalLens,
      dashaMoonLink,
      psychologicalReflection,
      gentleAction,
    };
  }

  // Hindi-first classical analysis
  const headline = hasAuspicious
    ? `शुभ वैदिक संकेत: ${primarySymbol?.labelHi || 'प्रतीकात्मक दर्शन'}`
    : hasCaution
    ? `सावधानी व आत्म-निरीक्षण: ${primarySymbol?.labelHi || 'आंतरिक विचार'}`
    : `अवचेतन संस्कार विवेचन: ${primarySymbol?.labelHi || 'स्वप्न दर्शन'}`;

  const classicalLens = `${praharaMeta?.nameHi || 'रात्रि प्रहर'} (${praharaMeta?.classicalManifestHi || 'शास्त्रीय फल'})। अग्नि पुराण एवं स्वप्न शास्त्र के अनुसार ${
    primarySymbol
      ? `“${primarySymbol.labelHi}” का दर्शन (${primarySymbol.classicalMeaningHi})`
      : 'यह स्वप्न'
  } ${praharaMeta?.reliabilityNoteHi || 'मन के भावों को संतुलित करता है'}।${
    symbols.length > 1 ? ` जुड़े प्रतीक: ${symbolNames}।` : ''
  }`;

  const dashaMoonLink = `आपकी जन्म कुंडली में ${kundali.lagnaRashiNameHi} लग्न एवं ${kundali.avakahada.janmaRashiHi} चन्द्र राशि (${kundali.avakahada.janmaNakshatraHi} नक्षत्र) के प्रभाव तथा आज की ${entry.tithiHi} तिथि में अवचेतन मन की यह अभिव्यक्ति मानसिक शुद्धिकरण और दिशा-संकेत का सूचक है।`;

  const psychologicalReflection = primarySymbol
    ? primarySymbol.behaviourCueHi
    : 'दिन भर की आपाधापी से अलग होकर अपने अंतर्मन की प्राथमिकताओं को समझें और मन में चल रहे द्वंद्व को शांत करें।';

  const gentleAction = hasCaution
    ? 'प्रातः स्नान के उपरांत सूर्य नारायण को तांबे के लोटे से जल अर्पित करें और 11 बार ॐ नमः शिवाय अथवा गायत्री मंत्र का शांत जप करें।'
    : 'प्रातःकाल शांत चित्त से अपने इष्टदेव का स्मरण करें और शुभ संकल्प के साथ दिन के कर्तव्यों का प्रारंभ करें।';

  return {
    headline,
    classicalLens,
    dashaMoonLink,
    psychologicalReflection,
    gentleAction,
  };
}
