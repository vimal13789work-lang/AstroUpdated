import { isHidden } from '../data/unverifiedFeatures';
import { bhaveshRow } from './bhavesh';
import { attachYogaPlain, type PlainReading, withPlain } from './plainReading';
import { buildNormalizedPlanetMap } from './planetNormalizer';
import { runRules, YOGA_RULES } from './ruleEngine';
import type { ShastraSource } from './shastraSources';
import {
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
  RASHI_NAMES_HI,
} from './vedicKundali';

export type YogaNature = 'auspicious' | 'challenging' | 'neutralized';
/** पूर्ण: सब शर्तें; आंशिक: बना है पर बल या शुद्धि कम; भंग: कट गया */
export type YogaGrade = 'full' | 'partial' | 'cancelled' | 'none';
export const YOGA_GRADE_HI: Record<YogaGrade, string> = { full: 'पूर्ण', partial: 'आंशिक', cancelled: 'भंग', none: 'नहीं' };

export interface AnalyzedKundaliYoga {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  /** yogas.json के plain.states की चाबियाँ */
  plainKeys?: string[];
  id: string;
  nameHi: string;
  categoryHi: string;
  nature: YogaNature;
  present: boolean;
  grade: YogaGrade;
  statusLabelHi: string;
  planetsInvolvedHi: string[];
  formationDetailHi: string;
  /** इसी कुंडली के भावों पर दूसरे ग्रंथ का फल (अभी सिर्फ़ परिवर्तन योग में) */
  secondText?: readonly { hi: string; en: string }[];
  significanceHi: string;
  guidanceHi: string;
  /** किस ग्रंथ से */
  source: ShastraSource;
}

export interface KundaliYogasReport {
  yogas: AnalyzedKundaliYoga[];
  activeAuspicious: AnalyzedKundaliYoga[];
  activeChallenging: AnalyzedKundaliYoga[];
  neutralizedYogas: AnalyzedKundaliYoga[];
  absentYogas: AnalyzedKundaliYoga[];
  overallSummaryHi: string;
}

// Rashi index (0..11) -> Ruling PlanetKey
const RASHI_LORD_KEY: PlanetKey[] = [
  'mars', // मेष
  'venus', // वृषभ
  'mercury', // मिथुन
  'moon', // कर्क
  'sun', // सिंह
  'mercury', // कन्या
  'venus', // तुला
  'mars', // वृश्चिक
  'jupiter', // धनु
  'saturn', // मकर
  'saturn', // कुम्भ
  'jupiter', // मीन
];

function houseDistance(fromRashi: number, toRashi: number): number {
  return ((toRashi - fromRashi + 12) % 12) + 1;
}

/** नाम, मतलब, सलाह और स्रोत नियम-फ़ाइल से */
function fromRule(id: string, state: 'yes' | 'partial' | 'cancelled' | 'maha' | 'dainya' | 'no', traits = '', plainKeys: string[] = [state]) {
  const r = YOGA_RULES.find((x) => x.id === id)!;
  return {
    id, nameHi: r.nameHi, categoryHi: r.categoryHi!, source: r.source, plainKeys,
    significanceHi: (r.textHi[state] ?? r.textHi.yes).replace('{traits}', traits),
    guidanceHi: r.guidanceHi![state] ?? r.guidanceHi!.yes,
  };
}

const VIPAREETA_FAL = YOGA_RULES.find((x) => x.id === 'vipareeta-rajayoga')!.plain!.states!;

function angularGap(lonA: number, lonB: number): number {
  const diff = Math.abs(lonA - lonB) % 360;
  return diff > 180 ? 360 - diff : diff;
}

/** `only: 'khala'` सिर्फ़ सेटिंग के पॉपअप के लिए: वहाँ छिपा हुआ खल योग अकेला देखा जाता है */
function analyzeKundaliYogasCore(kundali: KundaliData, only?: 'khala'): KundaliYogasReport {
  const byKey = {} as Record<PlanetKey, KundaliPlanetPosition>;
  for (const p of kundali.planets) {
    byKey[p.key] = p;
  }
  const normMap = buildNormalizedPlanetMap(kundali);

  const { sun, moon, mars, mercury, jupiter, venus, saturn, rahu, ketu } = byKey;
  const yogas: Omit<AnalyzedKundaliYoga, 'grade'>[] = [];
  // कौन सा योग बना और उसका मतलब src/data/rules/yogas.json से; बल, शुद्धि और पेचीदा जोड़ यहाँ कोड में
  const applied = new Map(runRules(kundali).map((r) => [r.rule.id, r]));
  const has = (id: string) => applied.has(id);
  // जिन योगों में बल या शुद्धि की शर्त अधूरी है
  const partial = new Set<string>();
  /** ग्रह फल देने लायक है: षड्बल पूरा, अस्त या युद्ध में हारा नहीं */
  const able = (p: KundaliPlanetPosition) => {
    const n = normMap[p.key];
    return n.meetsShadbalaThreshold && !n.isCombust && !(n.inGrahaYuddha && !n.grahaYuddhaWinner);
  };

  const getHouseLord = (houseNum: number): KundaliPlanetPosition => {
    const rashiIdx = kundali.houses[houseNum - 1].rashiIndex;
    return byKey[RASHI_LORD_KEY[rashiIdx]];
  };

  const describeNormNote = (p: KundaliPlanetPosition): string => {
    const n = normMap[p.key];
    const parts: string[] = [];
    if (n.shiftedByChalit) {
      parts.push(`${p.nameHi} चलित में भाव ${n.chalitHouse}`);
    }
    if (n.inGrahaYuddha) {
      parts.push(
        n.grahaYuddhaWinner ? `${p.nameHi} ग्रह-युद्ध विजयी` : `${p.nameHi} ग्रह-युद्ध प्रभावित`
      );
    }
    if (n.combustionPct >= 45) {
      parts.push(`${p.nameHi} अस्त ${n.combustionPct}%`);
    }
    if (!n.meetsShadbalaThreshold) {
      parts.push(`${p.nameHi} षड्बल ${n.shadbalaRatio}x`);
    }
    return parts.join(' · ');
  };

  // ==========================================================================
  // 1. GAJA KESARI YOGA (गजकेसरी योग)
  // ==========================================================================
  const jupFromMoon = houseDistance(moon.rashiIndex, jupiter.rashiIndex);
  const gajaKesariPresent = has('gaja-kesari');
  const jupNorm = normMap.jupiter;
  const moonNorm = normMap.moon;
  const gajaStrong =
    gajaKesariPresent &&
    jupiter.dignity !== 'debilitated' &&
    !jupNorm.isCombust &&
    !(jupNorm.inGrahaYuddha && !jupNorm.grahaYuddhaWinner) &&
    jupNorm.shadbalaRatio >= 0.9 &&
    moon.dignity !== 'debilitated';
  const gajaNormNotes = [describeNormNote(jupiter), describeNormNote(moon)].filter(Boolean);

  yogas.push({
    ...fromRule('gaja-kesari', gajaKesariPresent ? 'yes' : 'no'),
    nature: 'auspicious',
    present: gajaKesariPresent,
    statusLabelHi: gajaKesariPresent
      ? gajaStrong
        ? jupNorm.kakshaHasBindu
          ? 'प्रबल सक्रिय (कक्ष्या पुष्ट)'
          : 'प्रबल सक्रिय'
        : 'मध्यम सक्रिय'
      : 'अनुपस्थित',
    planetsInvolvedHi: ['चन्द्र', 'बृहस्पति'],
    formationDetailHi: gajaKesariPresent
      ? `बृहस्पति (${jupiter.rashiNameHi}, भाव ${jupiter.house}) जन्म चन्द्र (${moon.rashiNameHi}, भाव ${moon.house}) से केंद्र (भाव ${jupFromMoon}) में स्थित हैं${gajaNormNotes.length > 0 ? ` · [${gajaNormNotes.join(' · ')}]` : moonNorm.kakshaHasBindu ? ' · कक्ष्या व षड्बल समर्थित' : ''}।`
      : `बृहस्पति जन्म चन्द्र से ${jupFromMoon}वें स्थान पर हैं (केंद्र 1, 4, 7 या 10 में न होने से यह योग नहीं बन रहा)।`,
  });

  // ==========================================================================
  // 2. BUDH-ADITYA YOGA (बुधादित्य योग)
  // ==========================================================================
  const budhAdityaPresent = has('budh-aditya');
  const sunMercOrb = angularGap(sun.siderealLon, mercury.siderealLon);
  const mercNorm = normMap.mercury;
  const budhAdityaClean = budhAdityaPresent && !mercNorm.isCombust && mercNorm.combustionPct < 35;

  yogas.push({
    ...fromRule('budh-aditya', !budhAdityaPresent ? 'no' : budhAdityaClean ? 'yes' : 'partial'),
    nature: 'auspicious',
    present: budhAdityaPresent,
    statusLabelHi: budhAdityaPresent
      ? budhAdityaClean
        ? 'प्रबल सक्रिय'
        : `आंशिक (बुध अस्त ${mercNorm.combustionPct}%)`
      : 'अनुपस्थित',
    planetsInvolvedHi: ['सूर्य', 'बुध'],
    formationDetailHi: budhAdityaPresent
      ? `सूर्य एवं बुध दोनों भाव ${sun.house} (${sun.rashiNameHi} राशि) में युति बना रहे हैं · आपसी दूरी ${sunMercOrb.toFixed(1)}°${mercNorm.shiftedByChalit ? ` (चलित भाव ${mercNorm.chalitHouse})` : ''}।`
      : `सूर्य भाव ${sun.house} (${sun.rashiNameHi}) और बुध भाव ${mercury.house} (${mercury.rashiNameHi}) में अलग-अलग स्थित हैं।`,
  });

  // ==========================================================================
  // 3. KEMADRUMA YOGA & KEMADRUMA BHANGA (केमद्रुम योग एवं भंग)
  // ==========================================================================
  const realPlanetsExceptSunMoon = [mars, mercury, jupiter, venus, saturn];
  const moonPrevRashi = (moon.rashiIndex + 11) % 12;
  const moonNextRashi = (moon.rashiIndex + 1) % 12;
  const flankingMoon = realPlanetsExceptSunMoon.filter(
    (p) => p.rashiIndex === moonPrevRashi || p.rashiIndex === moonNextRashi
  );
  const rawKemadruma = has('kemadruma');

  const conjunctMoon = realPlanetsExceptSunMoon.some(
    (p) => p.rashiIndex === moon.rashiIndex
  );

  const kemadrumaBhanga = applied.get('kemadruma')?.status === 'cancelled';
  const activeKemadruma = rawKemadruma && !kemadrumaBhanga;

  yogas.push({
    ...fromRule('kemadruma', !rawKemadruma ? 'no' : kemadrumaBhanga ? 'cancelled' : 'yes'),
    nature: activeKemadruma
      ? 'challenging'
      : kemadrumaBhanga
      ? 'neutralized'
      : 'auspicious',
    present: rawKemadruma,
    statusLabelHi: activeKemadruma
      ? 'सक्रिय (सावधानी)'
      : kemadrumaBhanga
      ? 'केमद्रुम भंग (संतुलित)'
      : 'मुक्त / अनुपस्थित',
    planetsInvolvedHi: ['चन्द्र'],
    formationDetailHi: !rawKemadruma
      ? `चन्द्र (${moon.rashiNameHi}) के द्वितीय या द्वादश स्थान में ${flankingMoon
          .map((p) => p.nameHi)
          .join(', ')} स्थित होने से केमद्रुम योग नहीं बनता।`
      : kemadrumaBhanga
      ? `चन्द्र (${moon.rashiNameHi}) के दोनों ओर कोई ग्रह नहीं है, किंतु ${
          conjunctMoon
            ? 'चन्द्र के साथ ग्रह युति'
            : 'केंद्र भावों में ग्रह उपस्थिति'
        } के कारण शास्त्रीय केमद्रुम भंग हो रहा है।`
      : `चन्द्र (${moon.rashiNameHi}, भाव ${moon.house}) के द्वितीय व द्वादश भावों में कोई ग्रह (सूर्य-राहु-केतु को छोड़कर) नहीं है।`,
  });

  // ==========================================================================
  // 4. PANCHA MAHAPURUSHA YOGA (पंच महापुरुष योग: रुचक, भद्र, हंस, मालव्य, शश)
  // ==========================================================================
  const activeMahapurushas = [...applied.values()]
    .filter((r) => r.rule.partOf === 'pancha-mahapurusha')
    .map((r) => ({ planet: byKey[r.planets[0]], id: r.rule.id, yogaNameHi: r.rule.nameHi, traitHi: r.rule.textHi.yes }));

  yogas.push({
    ...fromRule('pancha-mahapurusha', activeMahapurushas.length > 0 ? 'yes' : 'no', activeMahapurushas.map((r) => r.traitHi).join(' '), activeMahapurushas.map((r) => r.id)),
    nameHi:
      activeMahapurushas.length > 0
        ? activeMahapurushas.map((m) => m.yogaNameHi).join(' · ')
        : 'पंच महापुरुष योग',
    nature: 'auspicious',
    present: activeMahapurushas.length > 0,
    statusLabelHi:
      activeMahapurushas.length > 0
        ? `${activeMahapurushas.length} योग सक्रिय`
        : 'अनुपस्थित',
    planetsInvolvedHi:
      activeMahapurushas.length > 0
        ? activeMahapurushas.map((m) => m.planet.nameHi)
        : ['मंगल', 'बुध', 'बृहस्पति', 'शुक्र', 'शनि'],
    formationDetailHi:
      activeMahapurushas.length > 0
        ? activeMahapurushas
            .map((m) => {
              const n = normMap[m.planet.key];
              const extra = [
                n.shiftedByChalit ? `चलित भाव ${n.chalitHouse}` : '',
                `षड्बल ${n.shadbalaRatio}x`,
                n.isCombust ? `अस्त ${n.combustionPct}%` : '',
                n.inGrahaYuddha
                  ? n.grahaYuddhaWinner
                    ? 'युद्ध विजयी'
                    : 'युद्ध प्रभावित'
                  : '',
              ]
                .filter(Boolean)
                .join(', ');
              return `${m.planet.nameHi} केंद्र भाव ${m.planet.house} (${m.planet.rashiNameHi}) में ${m.planet.dignityLabelHi}${extra ? ` [${extra}]` : ''}`;
            })
            .join(' · ')
        : 'मंगल, बुध, बृहस्पति, शुक्र या शनि में से कोई भी ग्रह केंद्र (1, 4, 7, 10) में स्वराशि या उच्च अवस्था में नहीं है।',
  });

  // ==========================================================================
  // 5. DHARMA-KARMADHIPATI RAJAYOGA (धर्म-कर्माधिपति राजयोग — 9th & 10th Lords)
  // ==========================================================================
  const lord9 = getHouseLord(9);
  const lord10 = getHouseLord(10);
  const dkConjunct = lord9.key !== lord10.key && lord9.rashiIndex === lord10.rashiIndex;
  const dkMutualAspect =
    lord9.key !== lord10.key &&
    houseDistance(lord9.rashiIndex, lord10.rashiIndex) === 7;
  const dkExchange =
    lord9.key !== lord10.key &&
    lord9.house === 10 &&
    lord10.house === 9;
  const dkSameYogakaraka = lord9.key === lord10.key;
  const dkPresent = dkConjunct || dkMutualAspect || dkExchange || dkSameYogakaraka;

  yogas.push({
    ...fromRule('dharma-karmadhipati', dkPresent ? 'yes' : 'no'),
    nature: 'auspicious',
    present: dkPresent,
    statusLabelHi: dkPresent ? 'प्रबल सक्रिय' : 'अनुपस्थित',
    planetsInvolvedHi:
      lord9.key === lord10.key
        ? [lord9.nameHi]
        : [lord9.nameHi, lord10.nameHi],
    formationDetailHi: dkSameYogakaraka
      ? `${lord9.nameHi} नवम (भाग्य) व दशम (कर्म) दोनों के योगकारक स्वामी होकर भाव ${lord9.house} (${lord9.rashiNameHi}) में स्थित हैं।`
      : dkPresent
      ? `भाग्येश ${lord9.nameHi} (भाव ${lord9.house}) और कर्मेश ${lord10.nameHi} (भाव ${lord10.house}) के बीच ${
          dkExchange
            ? 'राशि परिवर्तन'
            : dkConjunct
            ? 'युति'
            : 'समसप्तक दृष्टि'
        } संबंध है।`
      : `भाग्येश ${lord9.nameHi} (भाव ${lord9.house}) और कर्मेश ${lord10.nameHi} (भाव ${lord10.house}) के मध्य सीधा युति/परिवर्तन संबंध नहीं है।`,
  });

  // ==========================================================================
  // 6. DHANA YOGA (धन योग — 2nd, 11th, 1st, 5th, 9th Lords)
  // ==========================================================================
  const lord1 = getHouseLord(1);
  const lord2 = getHouseLord(2);
  const lord5 = getHouseLord(5);
  const lord11 = getHouseLord(11);
  const dhanaMatches: string[] = [];

  // पाराशर 13.4: धनेश-लाभेश की युति केंद्र या त्रिकोण में; अदला-बदली 13.4, 24.23, 24.122; त्रिकोण स्वामी 24.59, 24.107, 41.16
  if (lord2.key !== lord11.key && lord2.rashiIndex === lord11.rashiIndex && [1, 4, 5, 7, 9, 10].includes(lord2.house)) {
    dhanaMatches.push(`धनेश ${lord2.nameHi} व लाभेश ${lord11.nameHi} भाव ${lord2.house} में साथ`);
  }
  if (lord2.house === 11 || lord11.house === 2) {
    dhanaMatches.push(
      lord2.house === 11
        ? `धनेश ${lord2.nameHi} लाभ (11वें) भाव में`
        : `लाभेश ${lord11.nameHi} धन (2रे) भाव में`
    );
  }
  if (
    (lord5.key !== lord9.key && lord5.rashiIndex === lord9.rashiIndex) ||
    lord5.house === 11 ||
    lord9.house === 11
  ) {
    dhanaMatches.push('त्रिकोण स्वामी (पंचम/नवम) का धन-लाभ संबंध');
  }

  const dhanaPresent = dhanaMatches.length > 0;

  yogas.push({
    ...fromRule('dhana-yoga', dhanaPresent ? 'yes' : 'no'),
    nature: 'auspicious',
    present: dhanaPresent,
    statusLabelHi: dhanaPresent
      ? dhanaMatches.length >= 2
        ? 'प्रबल सक्रिय'
        : 'सक्रिय'
      : 'सामान्य आर्थिक प्रवाह',
    planetsInvolvedHi: Array.from(
      new Set([lord1.nameHi, lord2.nameHi, lord11.nameHi])
    ),
    formationDetailHi: dhanaPresent
      ? dhanaMatches.join(' · ')
      : `धनेश ${lord2.nameHi} भाव ${lord2.house} में तथा लाभेश ${lord11.nameHi} भाव ${lord11.house} में स्वतंत्र रूप से स्थित हैं।`,
  });

  // ==========================================================================
  // 7. CHANDRA-MANGAL YOGA (चन्द्र-मंगल योग)
  // ==========================================================================
  const cmRel = houseDistance(moon.rashiIndex, mars.rashiIndex);
  const chandraMangalPresent = has('chandra-mangal');

  yogas.push({
    ...fromRule('chandra-mangal', chandraMangalPresent ? 'yes' : 'no'),
    nature: 'auspicious',
    present: chandraMangalPresent,
    statusLabelHi: chandraMangalPresent ? 'सक्रिय' : 'अनुपस्थित',
    planetsInvolvedHi: ['चन्द्र', 'मंगल'],
    formationDetailHi: chandraMangalPresent
      ? `चन्द्र व मंगल दोनों भाव ${moon.house} (${moon.rashiNameHi}) में युति में हैं।`
      : `चन्द्र (${moon.rashiNameHi}) से मंगल ${cmRel}वें स्थान पर हैं।`,
  });

  // ==========================================================================
  // 8. AMALA YOGA (अमला योग — Benefic in 10th from Lagna or Moon)
  // ==========================================================================
  const naturalBenefics = [jupiter, venus, mercury];
  const tenthFromLagnaBenefics = naturalBenefics.filter((p) => p.house === 10);
  const tenthFromMoonBenefics = naturalBenefics.filter(
    (p) => houseDistance(moon.rashiIndex, p.rashiIndex) === 10
  );
  const amalaPlanets = Array.from(
    new Set([...tenthFromLagnaBenefics, ...tenthFromMoonBenefics])
  );
  const amalaPresent = has('amala-yoga');

  yogas.push({
    ...fromRule('amala-yoga', amalaPresent ? 'yes' : 'no'),
    nature: 'auspicious',
    present: amalaPresent,
    statusLabelHi: amalaPresent ? 'सक्रिय' : 'अनुपस्थित',
    planetsInvolvedHi:
      amalaPlanets.length > 0
        ? amalaPlanets.map((p) => p.nameHi)
        : ['बृहस्पति', 'शुक्र', 'बुध'],
    formationDetailHi: amalaPresent
      ? `${amalaPlanets.map((p) => p.nameHi).join(', ')} लग्न या चन्द्र से दशम (कर्म) भाव में विराजमान हैं।`
      : 'लग्न अथवा चन्द्र से दशम भाव में बृहस्पति, शुक्र या बुध स्थित नहीं हैं।',
  });

  // ==========================================================================
  // 9. ADHI YOGA (अधि योग — Benefics in 6, 7, 8 from Moon)
  // ==========================================================================
  const adhiMatches = naturalBenefics.filter((p) =>
    [6, 7, 8].includes(houseDistance(moon.rashiIndex, p.rashiIndex))
  );
  const adhiPresent = has('adhi-yoga');

  yogas.push({
    ...fromRule('adhi-yoga', adhiPresent ? 'yes' : 'no'),
    nature: 'auspicious',
    present: adhiPresent,
    statusLabelHi:
      adhiMatches.length === 3
        ? 'पूर्ण सक्रिय'
        : adhiMatches.length === 2
        ? 'आंशिक सक्रिय'
        : 'अनुपस्थित',
    planetsInvolvedHi:
      adhiMatches.length > 0
        ? adhiMatches.map((p) => p.nameHi)
        : ['बृहस्पति', 'शुक्र', 'बुध'],
    formationDetailHi:
      adhiMatches.length > 0
        ? `चन्द्र से 6, 7 या 8वें स्थान में ${adhiMatches
            .map(
              (p) =>
                `${p.nameHi} (चन्द्र से ${houseDistance(moon.rashiIndex, p.rashiIndex)}वाँ)`
            )
            .join(', ')} स्थित हैं।`
        : 'चन्द्र से 6, 7 या 8वें भाव में शुभ ग्रहों का समूह नहीं बन रहा।',
  });

  // ==========================================================================
  // 10. VIPAREETA RAJAYOGA (विपरीत राजयोग — 6/8/12 Lords in 6/8/12)
  // ==========================================================================
  const dusthanaHouses = [6, 8, 12];
  const vipareetaList: { id: 'harsha' | 'sarala' | 'vimala'; nameHi: string; detail: string; planet: string }[] = [];
  const l6 = getHouseLord(6);
  const l8 = getHouseLord(8);
  const l12 = getHouseLord(12);

  if (dusthanaHouses.includes(l6.house)) {
    vipareetaList.push({
      id: 'harsha',
      nameHi: 'हर्ष योग',
      detail: `षष्ठेश ${l6.nameHi} भाव ${l6.house} में`,
      planet: l6.nameHi,
    });
  }
  if (dusthanaHouses.includes(l8.house)) {
    vipareetaList.push({
      id: 'sarala',
      nameHi: 'सरल योग',
      detail: `अष्टमेश ${l8.nameHi} भाव ${l8.house} में`,
      planet: l8.nameHi,
    });
  }
  if (dusthanaHouses.includes(l12.house)) {
    vipareetaList.push({
      id: 'vimala',
      nameHi: 'विमल योग',
      detail: `द्वादशेश ${l12.nameHi} भाव ${l12.house} में`,
      planet: l12.nameHi,
    });
  }

  const vipareetaPresent = vipareetaList.length > 0;
  // राजयोग (उत्तर कालामृत 4.22): 6-8-12 के दो स्वामी अपने नहीं, एक-दूसरे वाले भावों में; आपस में युति, दृष्टि या अदला-बदली; किसी और ग्रह से वही संबंध नहीं
  const trik = [{ l: l6, own: 6 }, { l: l8, own: 8 }, { l: l12, own: 12 }];
  const seesFully = (from: KundaliPlanetPosition, to: KundaliPlanetPosition) => {
    const n = houseDistance(from.rashiIndex, to.rashiIndex);
    return n === 7 || (from.key === 'mars' && (n === 4 || n === 8)) || (from.key === 'jupiter' && (n === 5 || n === 9)) || (from.key === 'saturn' && (n === 3 || n === 10));
  };
  const linked = (a: KundaliPlanetPosition, b: KundaliPlanetPosition) =>
    a.rashiIndex === b.rashiIndex || (seesFully(a, b) && seesFully(b, a)) || (RASHI_LORD_KEY[a.rashiIndex] === b.key && RASHI_LORD_KEY[b.rashiIndex] === a.key);
  const trikKeys = new Set(trik.map((t) => t.l.key));
  const outsiders = [sun, moon, mars, mercury, jupiter, venus, saturn].filter((p) => !trikKeys.has(p.key));
  const fit = trik.filter((t) => dusthanaHouses.includes(t.l.house) && t.l.house !== t.own && !outsiders.some((p) => linked(p, t.l)));
  const vipareetaPure = fit.some((x) => fit.some((y) => x.l.key !== y.l.key && linked(x.l, y.l)));

  yogas.push({
    ...fromRule('vipareeta-rajayoga', vipareetaPresent ? 'yes' : 'no', vipareetaList.map((v) => VIPAREETA_FAL[v.id][0]).join(' '), vipareetaList.map((v) => v.id)),
    nameHi: vipareetaPresent
      ? vipareetaList.map((v) => v.nameHi).join(' · ')
      : 'विपरीत राजयोग (हर्ष / सरल / विमल)',
    nature: 'auspicious',
    present: vipareetaPresent,
    statusLabelHi: vipareetaPresent
      ? vipareetaPure
        ? 'पूर्ण सक्रिय'
        : 'शुभ योग, पर पूरा राजयोग नहीं'
      : 'अनुपस्थित',
    planetsInvolvedHi: vipareetaPresent
      ? Array.from(new Set(vipareetaList.map((v) => v.planet)))
      : [l6.nameHi, l8.nameHi, l12.nameHi],
    formationDetailHi: vipareetaPresent
      ? vipareetaList.map((v) => v.detail).join(' · ')
      : 'षष्ठेश, अष्टमेश या द्वादशेश में से कोई भी त्रिक भाव (6, 8, 12) में स्थित नहीं है।',
  });

  // ==========================================================================
  // 11. SHAKATA YOGA & BHANGA (शकट योग — Jupiter in 6, 8, 12 from Moon)
  // ==========================================================================
  const rawShakata = has('shakata-yoga');
  const shakataBhanga = applied.get('shakata-yoga')?.status === 'cancelled';
  const activeShakata = rawShakata && !shakataBhanga;

  yogas.push({
    ...fromRule('shakata-yoga', !rawShakata ? 'no' : shakataBhanga ? 'cancelled' : 'yes'),
    nature: activeShakata
      ? 'challenging'
      : shakataBhanga
      ? 'neutralized'
      : 'auspicious',
    present: rawShakata,
    statusLabelHi: activeShakata
      ? 'सक्रिय (संयम उपयोगी)'
      : shakataBhanga
      ? 'शकट भंग (संतुलित)'
      : 'मुक्त / अनुपस्थित',
    planetsInvolvedHi: ['चन्द्र', 'बृहस्पति'],
    formationDetailHi: !rawShakata
      ? `बृहस्पति चन्द्र से ${jupFromMoon}वें स्थान पर हैं (6, 8 या 12 में न होने से शकट योग नहीं है)।`
      : shakataBhanga
      ? `बृहस्पति चन्द्र से ${jupFromMoon}वें स्थान पर हैं, किंतु चन्द्र स्वयं लग्न से केंद्र (भाव ${moon.house}) में होने से शकट योग का भंग हो रहा है।`
      : `बृहस्पति जन्म चन्द्र (${moon.rashiNameHi}) से ${jupFromMoon}वें स्थान पर स्थित हैं।`,
  });

  // ==========================================================================
  // 12. VISHA / SHANI-CHANDRA YOGA (विष / पुनर्फू योग — Saturn & Moon)
  // ==========================================================================
  const vishaPresent = has('visha-yoga');
  const satMoonOrb = angularGap(saturn.siderealLon, moon.siderealLon);

  yogas.push({
    ...fromRule('visha-yoga', vishaPresent ? 'yes' : 'no'),
    nature: vishaPresent ? 'challenging' : 'auspicious',
    present: vishaPresent,
    statusLabelHi: vishaPresent
      ? satMoonOrb <= 12
        ? 'सक्रिय (संयम उपयोगी)'
        : 'सौम्य सक्रिय'
      : 'मुक्त / अनुपस्थित',
    planetsInvolvedHi: ['शनि', 'चन्द्र'],
    formationDetailHi: vishaPresent
      ? `शनि व चन्द्र दोनों भाव ${moon.house} (${RASHI_NAMES_HI[moon.rashiIndex]}) में युति में हैं · कोणीय दूरी ${satMoonOrb.toFixed(1)}°।`
      : `चन्द्र (भाव ${moon.house}) और शनि (भाव ${saturn.house}) अलग-अलग राशियों में हैं।`,
  });

  // ==========================================================================
  // 13. NEECHA BHANGA RAJAYOGA (नीच भंग राजयोग — Debilitation Cancellation)
  // ==========================================================================
  const neechaBhangaPlanets = kundali.planets.filter(
    (p) => p.dignity === 'debilitated' && p.hasNeechaBhanga
  );
  const rawDebilitatedPlanets = kundali.planets.filter(
    (p) => p.dignity === 'debilitated'
  );
  const nbPresent = neechaBhangaPlanets.length > 0;
  // एक नियम से नीचता कटती है; राजयोग के लिए दो नियम, और ग्रह अस्त या 6-8-12 में न हो
  const nbRajayoga = neechaBhangaPlanets.some(
    (p) => (p.neechaBhangaCount ?? 0) >= 2 && !normMap[p.key].isCombust && !dusthanaHouses.includes(p.house)
  );

  yogas.push({
    ...fromRule('neecha-bhanga', nbPresent ? (nbRajayoga ? 'yes' : 'partial') : 'no'),
    nameHi: nbPresent && !nbRajayoga ? 'नीच भंग (राजयोग नहीं)' : 'नीच भंग राजयोग',
    nature: nbPresent
      ? 'auspicious'
      : rawDebilitatedPlanets.length > 0
        ? 'challenging'
        : 'auspicious',
    present: nbPresent,
    statusLabelHi: nbPresent
      ? nbRajayoga
        ? 'पूर्ण सक्रिय'
        : 'आंशिक (कमज़ोरी घटी, राजयोग नहीं)'
      : rawDebilitatedPlanets.length > 0
        ? 'नीच ग्रह (बिना भंग)'
        : 'अनुपस्थित',
    planetsInvolvedHi:
      neechaBhangaPlanets.length > 0
        ? neechaBhangaPlanets.map((p) => p.nameHi)
        : rawDebilitatedPlanets.map((p) => p.nameHi),
    formationDetailHi: nbPresent
      ? neechaBhangaPlanets
          .map(
            (p) =>
              `${p.nameHi} (भाव ${p.house}, ${p.rashiNameHi}) का नीचत्व भंग: ${p.neechaBhangaReasonHi ?? 'केंद्र/नवांश समर्थन'}`
          )
          .join(' · ')
      : rawDebilitatedPlanets.length > 0
        ? `${rawDebilitatedPlanets.map((p) => `${p.nameHi} (भाव ${p.house})`).join(', ')} नीच राशि में हैं और सीधा केंद्र-भंग नहीं बना।`
        : 'कुंडली में कोई ग्रह नीच राशि में नहीं है, अतः नीच भंग की आवश्यकता नहीं।',
  });

  // ==========================================================================
  // 14. PARIVARTANA YOGA (परिवर्तन योग — Mutual Sign Exchange between 2 Lords)
  // ==========================================================================
  const parivartanaPairs: {
    p1: KundaliPlanetPosition;
    p2: KundaliPlanetPosition;
    h1: number;
    h2: number;
    kind: 'maha' | 'khala' | 'dainya';
    kindLabelHi: string;
  }[] = [];
  const seenExch = new Set<string>();
  const sevenClassic: PlanetKey[] = [
    'sun',
    'moon',
    'mars',
    'mercury',
    'jupiter',
    'venus',
    'saturn',
  ];

  for (let i = 0; i < sevenClassic.length; i++) {
    for (let j = i + 1; j < sevenClassic.length; j++) {
      const a = byKey[sevenClassic[i]];
      const b = byKey[sevenClassic[j]];
      const lordOfA = RASHI_LORD_KEY[a.rashiIndex];
      const lordOfB = RASHI_LORD_KEY[b.rashiIndex];
      if (lordOfA === b.key && lordOfB === a.key) {
        const pairId = `${a.key}-${b.key}`;
        if (seenExch.has(pairId)) continue;
        seenExch.add(pairId);
        const involvesDusthana =
          [6, 8, 12].includes(a.house) || [6, 8, 12].includes(b.house);
        const involvesThird = a.house === 3 || b.house === 3;
        const kind: 'maha' | 'khala' | 'dainya' = involvesDusthana
          ? 'dainya'
          : involvesThird
            ? 'khala'
            : 'maha';
        const kindLabelHi =
          kind === 'maha'
            ? 'महा परिवर्तन योग'
            : kind === 'khala'
              ? 'खल परिवर्तन योग'
              : 'दैन्य परिवर्तन योग';
        if (only ? kind !== only : kind === 'khala' && isHidden('khala-yoga')) continue;
        parivartanaPairs.push({
          p1: a,
          p2: b,
          h1: a.house,
          h2: b.house,
          kind,
          kindLabelHi,
        });
      }
    }
  }

  /** अदला-बदली के दोनों आधे हिस्से पाराशर 24 में अलग-अलग लिखे हैं: h1 का स्वामी h2 में, और h2 का h1 में */
  const parasharaHalves = (h1: number, h2: number) =>
    [bhaveshRow(h1, h2), bhaveshRow(h2, h1)].map((r) => ({
      hi: `पाराशर 24.${r.verse}, भाव ${r.lord} का स्वामी भाव ${r.house} में: ${r.views?.hi ?? r.hi}`,
      en: `Parashara 24.${r.verse}, lord of house ${r.lord} in house ${r.house}: ${r.views?.en ?? r.en}`,
    }));
  const pariPresent = parivartanaPairs.length > 0;
  const hasMahaPari = parivartanaPairs.some((x) => x.kind === 'maha');
  const onlyDainyaPari =
    pariPresent && parivartanaPairs.every((x) => x.kind === 'dainya');

  yogas.push({
    ...fromRule('parivartana-yoga', !pariPresent ? 'no' : hasMahaPari ? 'maha' : onlyDainyaPari ? 'dainya' : 'yes'),
    nameHi: pariPresent
      ? parivartanaPairs.map((x) => x.kindLabelHi).join(' · ')
      : 'राशि परिवर्तन योग',
    categoryHi: hasMahaPari ? 'उच्च संबंध राजयोग' : 'भाव-विनिमय योग',
    nature: onlyDainyaPari ? 'challenging' : 'auspicious',
    present: pariPresent,
    secondText: parivartanaPairs.flatMap((x) => parasharaHalves(x.h1, x.h2)),
    statusLabelHi: pariPresent
      ? hasMahaPari
        ? 'प्रबल महा-परिवर्तन'
        : onlyDainyaPari
          ? 'सक्रिय (धैर्य अपेक्षित)'
          : 'मिला-जुला'
      : 'अनुपस्थित',
    planetsInvolvedHi: pariPresent
      ? Array.from(
          new Set(parivartanaPairs.flatMap((x) => [x.p1.nameHi, x.p2.nameHi]))
        )
      : [],
    formationDetailHi: pariPresent
      ? parivartanaPairs
          .map(
            (x) =>
              `${x.p1.nameHi} (भाव ${x.h1}) व ${x.p2.nameHi} (भाव ${x.h2}) एक-दूसरे की राशि में बैठकर परस्पर घर बदल रहे हैं`
          )
          .join(' · ')
      : 'महा या दैन्य परिवर्तन (दो स्वामियों का एक-दूसरे के घर में बैठना) नहीं बन रहा।',
  });

  void rahu;
  void ketu;

  if (gajaKesariPresent && !gajaStrong) partial.add('gaja-kesari');
  if (budhAdityaPresent && !budhAdityaClean) partial.add('budh-aditya');
  if (activeMahapurushas.length > 0 && !activeMahapurushas.some((m) => able(m.planet))) partial.add('pancha-mahapurusha');
  if (dkPresent && !(able(lord9) && able(lord10))) partial.add('dharma-karmadhipati');
  if (dhanaMatches.length === 1) partial.add('dhana-yoga');
  if (amalaPresent && !amalaPlanets.some(able)) partial.add('amala-yoga');
  if (adhiPresent && adhiMatches.length < 3) partial.add('adhi-yoga');
  if (vipareetaPresent && !vipareetaPure) partial.add('vipareeta-rajayoga');
  if (nbPresent && !nbRajayoga) partial.add('neecha-bhanga');
  if (pariPresent && !hasMahaPari && !onlyDainyaPari) partial.add('parivartana-yoga');
  if (chandraMangalPresent && !(able(moon) && able(mars))) partial.add('chandra-mangal');

  const yogasGraded: AnalyzedKundaliYoga[] = yogas.map((y) => ({
    ...y,
    grade: !y.present ? 'none' : y.nature === 'neutralized' ? 'cancelled' : partial.has(y.id) ? 'partial' : 'full',
  }));

  // गिनती में सिर्फ़ पूर्ण योग; आंशिक अलग दिखते हैं, ताकि हर कुंडली राजयोगों से भरी न लगे
  const activeAuspicious = yogasGraded.filter(
    (y) => y.present && y.nature === 'auspicious' && y.grade === 'full'
  );
  const activeChallenging = yogasGraded.filter(
    (y) => y.present && y.nature === 'challenging'
  );
  const neutralizedYogas = yogasGraded.filter(
    (y) => y.grade === 'cancelled' || (y.grade === 'partial' && y.nature === 'auspicious')
  );
  const absentYogas = yogasGraded.filter((y) => !y.present);

  const partialCount = yogasGraded.filter((y) => y.grade === 'partial' && y.nature === 'auspicious').length;
  const overallSummaryHi =
    `पूरे शुभ योग: ${activeAuspicious.length}। आधे-अधूरे शुभ योग: ${partialCount}। सावधानी वाले योग: ${activeChallenging.length}। ` +
    'फल हर योग के नीचे लिखे ग्रंथ से है; ‘क्या करें’ ऐप की सामान्य सलाह है।';

  return {
    yogas: yogasGraded,
    activeAuspicious,
    activeChallenging,
    neutralizedYogas,
    absentYogas,
    overallSummaryHi,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function analyzeKundaliYogas(
  ...args: Parameters<typeof analyzeKundaliYogasCore>
): ReturnType<typeof analyzeKundaliYogasCore> {
  return withPlain(
    (r: KundaliYogasReport) => attachYogaPlain(r, (id) => YOGA_RULES.find((x) => x.id === id)?.plain),
    analyzeKundaliYogasCore(...args)
  );
}
