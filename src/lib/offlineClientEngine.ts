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
      `Active Dasha: ${md.planet.nameHi} MD with ${ad.planet.nameHi} AD until ${ad.endStrHi}`,
      `Top SAV Houses: ${topHousesStr} (Total SAV: ${ashtakavargaReport.totalSavBindus}/337)`,
    ];

    if (isCareer) {
      directAnswer = `Your 10th house of Karma (${house10.rashiNameHi}, Lord: ${house10.lordHi}) holds ${sav10} SAV bindus. Under the current ${md.planet.nameHi} Mahadasha and ${ad.planet.nameHi} Antardasha, your career path benefits from structured planning, technical skill cultivation, and steady execution. Active auspicious factors (${activeYogasStr}) support professional endurance.`;
      chartFactors.push(`10th House Karma Lord: ${house10.lordHi} · 11th House Gains: ${sav11} SAV bindus`);
    } else if (isFinance) {
      directAnswer = `Your 2nd house of accumulated wealth (${house2.rashiNameHi}, Lord: ${house2.lordHi}) has ${sav2} SAV bindus, while 11th house of gains has ${sav11} bindus. The ${ad.planet.nameHi} Antardasha advises prudent budgeting and disciplined asset protection rather than speculative haste.`;
      chartFactors.push(`2nd House Wealth: ${sav2} bindus · 11th House Gains: ${sav11} bindus`);
    } else if (isRelationship) {
      directAnswer = `Your 7th house of partnerships (${house7.rashiNameHi}, Lord: ${house7.lordHi}) holds ${sav7} bindus. In ${md.planet.nameHi}–${ad.planet.nameHi} period, mutual respect, active listening, and calm emotional communication foster marital harmony. Manglik indicator: ${kundali.manglik.statusLabelHi}.`;
      chartFactors.push(`7th House Lord: ${house7.lordHi} · Manglik Status: ${kundali.manglik.statusLabelHi}`);
    } else if (isHealth) {
      directAnswer = `For ${lagna} Lagna and ${moonRashi} Moon, physical vitality is anchored by Lagnesh ${lagnaLord}. Current Sade Sati status: ${kundali.sadeSati.statusLabelHi}. Emphasize regular circadian sleep, moderate hydration, and daily morning sunlight.`;
      chartFactors.push(`1st House Vitality: Lagnesh ${lagnaLord} · Sade Sati: ${kundali.sadeSati.statusLabelHi}`);
    } else {
      directAnswer = `Based on your ${lagna} Lagna and ${moonRashi} Moon (${nakshatra}), the active ${md.planet.nameHi} Mahadasha and ${ad.planet.nameHi} Antardasha emphasize ethical steadiness, steady focus, and aligned daily discipline. Active Yogas (${activeYogasStr}) offer clear avenues for gradual spiritual and material progress.`;
    }

    return {
      directAnswerHi: directAnswer,
      chartFactorsHi: chartFactors,
      timingGuidanceHi: `${md.planet.nameHi} Mahadasha is active (${md.startStrHi} – ${md.endStrHi}) with ${ad.planet.nameHi} Antardasha running until ${ad.endStrHi}.`,
      practicalUpayaHi: [
        ad.planet.sadhanaUpayaHi,
        `Daily Mantra: ${ad.planet.mantraHi}`,
        `Honor ${lagnaLord} with early morning quiet meditation or prayer.`,
      ],
      followUpSuggestionsHi: [
        'How does my 10th house Ashtakavarga support new career initiatives?',
        'Which daily mantra is most balancing for my active Antardasha?',
        'What are the best auspicious Muhurats for upcoming decisions?',
      ],
    };
  }

  // Hindi-first response
  let directAnswer = '';
  const chartFactors: string[] = [
    `लग्न: ${lagna} (लग्नेश: ${lagnaLord}) · चन्द्र राशि: ${moonRashi} (${nakshatra})`,
    `सक्रिय दशा: ${md.planet.nameHi} महादशा में ${ad.planet.nameHi} अन्तर्दशा (${ad.endStrHi} तक)`,
    `प्रबल सर्वाष्टकवर्ग भाव: ${topHousesStr} (कुल योग: ${ashtakavargaReport.totalSavBindus}/337)`,
  ];

  if (isCareer) {
    directAnswer = `आपकी जन्म कुंडली का दशम (कर्म) भाव ${house10.rashiNameHi} राशि में स्थित है जिसके स्वामी ${house10.lordHi} हैं और इस भाव में ${sav10} सर्वाष्टकवर्ग बिंदु हैं। वर्तमान ${md.planet.nameHi} महादशा एवं ${ad.planet.nameHi} अन्तर्दशा में कार्यक्षेत्र में जल्दबाजी से बचकर विशेषज्ञता, नियमित परिश्रम और योजनाबद्ध दायित्वों पर ध्यान देना सबसे उत्तम फल देगा। सक्रिय योग (${activeYogasStr}) स्थिरता प्रदान कर रहे हैं।`;
    chartFactors.push(`दशमेश: ${house10.lordHi} (कर्म भाव: ${sav10} बिंदु) · एकादश लाभ भाव: ${sav11} बिंदु`);
  } else if (isFinance) {
    directAnswer = `द्वितीय (धन व संचय) भाव ${house2.rashiNameHi} (स्वामी ${house2.lordHi}) में ${sav2} बिंदु तथा एकादश (आय व लाभ) भाव में ${sav11} बिंदु हैं। वर्तमान ${ad.planet.nameHi} अन्तर्दशा में संचित धन की सुरक्षा, संतुलित बजट और दीर्घकालिक सुरक्षित निवेश पर ध्यान देना श्रेयस्कर रहेगा। सट्टेबाजी या आकस्मिक जोखिम से बचें।`;
    chartFactors.push(`धन भाव (${house2.lordHi}): ${sav2} बिंदु · लाभ भाव (${house11.lordHi}): ${sav11} बिंदु`);
  } else if (isRelationship) {
    directAnswer = `सप्तम (दांपत्य व साझेदारी) भाव ${house7.rashiNameHi} (स्वामी ${house7.lordHi}) में ${sav7} बिंदु हैं। आपकी कुंडली में मांगलिक स्थिति ${kundali.manglik.statusLabelHi} है। वर्तमान दशा में संवाद में मधुरता, परस्पर सम्मान और धैर्य रखने से संबंधों में सामंजस्य और विश्वास की वृद्धि होगी।`;
    chartFactors.push(`सप्तमेश: ${house7.lordHi} · मांगलिक स्थिति: ${kundali.manglik.statusLabelHi}`);
  } else if (isHealth) {
    directAnswer = `आपकी ${lagna} लग्न के लग्नेश ${lagnaLord} और चन्द्र राशि ${moonRashi} के अनुसार वर्तमान में शनि गोचर (${kundali.sadeSati.statusLabelHi}) के प्रभाव में मानसिक शांति और दिनचर्या का नियमन सबसे महत्वपूर्ण है। प्रातःकालीन सूर्य-अर्घ्य, संतुलित जल-सेवन और नियमित प्राणायाम से स्वास्थ्य सुदृढ़ रहेगा।`;
    chartFactors.push(`आरोग्य कारक लग्नेश: ${lagnaLord} · शनि प्रभाव: ${kundali.sadeSati.statusLabelHi}`);
  } else {
    directAnswer = `आपकी ${lagna} लग्न (स्वामी ${lagnaLord}) और ${moonRashi} राशि (${nakshatra}) के आधार पर वर्तमान ${md.planet.nameHi} महादशा एवं ${ad.planet.nameHi} अन्तर्दशा का मुख्य संदेश धैर्य, विवेकपूर्ण कर्म और आत्म-विश्वास को बनाए रखना है। आपकी कुंडली में सक्रिय शुभ योग (${activeYogasStr}) जीवन को सकारात्मक दिशा दे रहे हैं।`;
  }

  return {
    directAnswerHi: directAnswer,
    chartFactorsHi: chartFactors,
    timingGuidanceHi: `${md.planet.nameHi} महादशा (${md.startStrHi} से ${md.endStrHi}) में वर्तमान ${ad.planet.nameHi} अन्तर्दशा ${ad.endStrHi} तक सक्रिय है।`,
    practicalUpayaHi: [
      ad.planet.sadhanaUpayaHi,
      `दशा शांति मंत्र: ${ad.planet.mantraHi}`,
      `लग्नेश ${lagnaLord} के निमित्त प्रातः 5 मिनट शांत मन से ध्यान या सूर्य-स्मरण करें।`,
    ],
    followUpSuggestionsHi: [
      'मेरी कुंडली के अनुसार दशम भाव और करियर की प्रगति का समय क्या है?',
      'वर्तमान अन्तर्दशा के लिए सबसे प्रभावी दैनिक साधना कौन-सी है?',
      'अष्टकवर्ग के आधार पर किस कार्य के लिए कौन-सा समय श्रेष्ठ है?',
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
