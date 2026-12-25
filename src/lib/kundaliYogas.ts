import { attachYogaPlain, type PlainReading, withPlain } from './plainReading';
import { buildNormalizedPlanetMap } from './planetNormalizer';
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
  id: string;
  nameHi: string;
  categoryHi: string;
  nature: YogaNature;
  present: boolean;
  grade: YogaGrade;
  statusLabelHi: string;
  planetsInvolvedHi: string[];
  formationDetailHi: string;
  significanceHi: string;
  guidanceHi: string;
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

function angularGap(lonA: number, lonB: number): number {
  const diff = Math.abs(lonA - lonB) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function analyzeKundaliYogasCore(kundali: KundaliData): KundaliYogasReport {
  const byKey = {} as Record<PlanetKey, KundaliPlanetPosition>;
  for (const p of kundali.planets) {
    byKey[p.key] = p;
  }
  const normMap = buildNormalizedPlanetMap(kundali);

  const { sun, moon, mars, mercury, jupiter, venus, saturn, rahu, ketu } = byKey;
  const yogas: Omit<AnalyzedKundaliYoga, 'grade'>[] = [];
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
  const gajaKesariPresent = [1, 4, 7, 10].includes(jupFromMoon);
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
    id: 'gaja-kesari',
    nameHi: 'गजकेसरी योग',
    categoryHi: 'श्रेष्ठ शुभ राजयोग',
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
    significanceHi: gajaKesariPresent
      ? 'गजकेसरी योग वैदिक ज्योतिष के सर्वाधिक प्रसिद्ध शुभ योगों में से एक है। यह तेजस्वी बुद्धि, समाज में सम्मान, नैतिक नेतृत्व, वाकपटुता और जीवन में दीर्घकालिक समृद्धि प्रदान करता है।'
      : 'इस कुंडली में प्रत्यक्ष गजकेसरी योग नहीं बन रहा, किंतु बृहस्पति और चन्द्र की अपनी भाव स्थितियाँ स्वतंत्र रूप से शुभ फल दे सकती हैं।',
    guidanceHi: gajaKesariPresent
      ? 'गुरुजनों का सम्मान, ज्ञान-साझाकरण और न्यायसंगत निर्णयों से इस योग का प्रभाव जीवन भर और प्रबल होता है।'
      : 'गुरुवार का स्वाध्याय और शांत मनन बृहस्पति व चन्द्र के सामंजस्य को बढ़ाता है।',
  });

  // ==========================================================================
  // 2. BUDH-ADITYA YOGA (बुधादित्य योग)
  // ==========================================================================
  const budhAdityaPresent = sun.rashiIndex === mercury.rashiIndex;
  const sunMercOrb = angularGap(sun.siderealLon, mercury.siderealLon);
  const mercNorm = normMap.mercury;
  const budhAdityaClean = budhAdityaPresent && !mercNorm.isCombust && mercNorm.combustionPct < 35;

  yogas.push({
    id: 'budh-aditya',
    nameHi: 'बुधादित्य योग',
    categoryHi: 'बुद्धि एवं यश योग',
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
    significanceHi: budhAdityaPresent
      ? 'सूर्य का तेज और बुध का विवेक मिलकर तीव्र विश्लेषण क्षमता, प्रशासनिक कुशलता, उच्च शिक्षा, प्रभावी संवाद और व्यवसाय या करियर में विशिष्ट पहचान दिलाते हैं।'
      : 'सूर्य और बुध भिन्न राशियों में हैं, अतः प्रत्येक ग्रह अपने स्वतंत्र भाव के अनुसार फल देता है।',
    guidanceHi: budhAdityaPresent
      ? budhAdityaClean
        ? 'लेखन, प्रबंधन, शिक्षण या तकनीकी रणनीति में आपकी बौद्धिक क्षमता विशेष सफलता दिलाएगी।'
        : 'बुध सूर्य के समीप (अस्त) होने से जल्दबाज़ी के बजाय लिखकर स्पष्ट योजना बनाना अत्यंत लाभकारी रहेगा।'
      : 'नियमित अध्ययन और प्रातः सूर्य वंदना से बौद्धिक स्पष्टता सुदृढ़ रहती है।',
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
  const rawKemadruma = flankingMoon.length === 0;

  // Classical Kemadruma Bhanga checks:
  // (a) Any planet conjunct Moon, OR (b) Any planet in Kendra from Lagna or Moon, OR (c) Jupiter aspects Moon
  const conjunctMoon = realPlanetsExceptSunMoon.some(
    (p) => p.rashiIndex === moon.rashiIndex
  );
  const planetInLagnaKendra = [sun, mars, mercury, jupiter, venus, saturn].some(
    (p) => [1, 4, 7, 10].includes(p.house)
  );
  const planetInMoonKendra = realPlanetsExceptSunMoon.some((p) =>
    [1, 4, 7, 10].includes(houseDistance(moon.rashiIndex, p.rashiIndex))
  );
  const jupAspectsMoon = [1, 5, 7, 9].includes(
    houseDistance(jupiter.rashiIndex, moon.rashiIndex)
  );

  const kemadrumaBhanga =
    rawKemadruma &&
    (conjunctMoon || planetInLagnaKendra || planetInMoonKendra || jupAspectsMoon);
  const activeKemadruma = rawKemadruma && !kemadrumaBhanga;

  yogas.push({
    id: 'kemadruma',
    nameHi: 'केमद्रुम योग',
    categoryHi: 'चन्द्र मानसिक संवेदनशीलता योग',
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
          jupAspectsMoon
            ? 'बृहस्पति की शुभ दृष्टि'
            : conjunctMoon
            ? 'चन्द्र के साथ ग्रह युति'
            : 'केंद्र भावों में ग्रह उपस्थिति'
        } के कारण शास्त्रीय केमद्रुम भंग हो रहा है।`
      : `चन्द्र (${moon.rashiNameHi}, भाव ${moon.house}) के द्वितीय व द्वादश भावों में कोई ग्रह (सूर्य-राहु-केतु को छोड़कर) नहीं है।`,
    significanceHi: !rawKemadruma
      ? 'चन्द्रमा को समीपवर्ती ग्रहों का भावनात्मक सहारा प्राप्त है, जिससे मानसिक संतुलन और सामाजिक सहयोग बना रहता है।'
      : kemadrumaBhanga
      ? 'केमद्रुम भंग होने से प्रारंभिक एकाकीपन या आत्म-निर्भर संघर्ष के पश्चात व्यक्ति स्वयं के बल पर उच्च स्वावलंबन और सफलता प्राप्त करता है।'
      : 'केमद्रुम योग कभी-कभी आंतरिक एकाकीपन, अधिक विचारशीलता या आर्थिक उतार-चढ़ाव की अनुभूति देता है; परंतु यह गहरी आत्मनिर्भरता और आध्यात्मिक परिपक्वता भी जगाता है।',
    guidanceHi: rawKemadruma
      ? 'सोमवार को शिव स्मरण, नियमित प्राणायाम, सार्थक मित्र-संपर्क और वित्तीय बचत अनुशासन इस योग को पूर्णतः शांत करते हैं।'
      : 'चन्द्र बल स्वाभाविक रूप से समर्थ है।',
  });

  // ==========================================================================
  // 4. PANCHA MAHAPURUSHA YOGA (पंच महापुरुष योग: रुचक, भद्र, हंस, मालव्य, शश)
  // ==========================================================================
  const mahapurushaCandidates: {
    planet: KundaliPlanetPosition;
    yogaNameHi: string;
    traitHi: string;
  }[] = [
    {
      planet: mars,
      yogaNameHi: 'रुचक महापुरुष योग',
      traitHi: 'निर्भीक साहस, प्रशासनिक नेतृत्व और प्रबल संकल्प-शक्ति',
    },
    {
      planet: mercury,
      yogaNameHi: 'भद्र महापुरुष योग',
      traitHi: 'तीक्ष्ण मेधा, वाक्-कौशल, व्यापारिक दक्षता और विवेक',
    },
    {
      planet: jupiter,
      yogaNameHi: 'हंस महापुरुष योग',
      traitHi: 'उच्च प्रज्ञा, धर्मनिष्ठा, समाज में आदर और सात्त्विक समृद्धि',
    },
    {
      planet: venus,
      yogaNameHi: 'मालव्य महापुरुष योग',
      traitHi: 'सौंदर्य बोध, कलात्मक प्रतिभा, वाहन-सुख और मधुर संबंध',
    },
    {
      planet: saturn,
      yogaNameHi: 'शश महापुरुष योग',
      traitHi: 'अडिग अनुशासन, दीर्घकालिक राजयोग, न्यायप्रियता और जन-नेतृत्व',
    },
  ];

  const activeMahapurushas = mahapurushaCandidates.filter((c) => {
    return (
      [1, 4, 7, 10].includes(c.planet.house) &&
      (c.planet.dignity === 'own' || c.planet.dignity === 'exalted')
    );
  });

  yogas.push({
    id: 'pancha-mahapurusha',
    nameHi:
      activeMahapurushas.length > 0
        ? activeMahapurushas.map((m) => m.yogaNameHi).join(' · ')
        : 'पंच महापुरुष योग',
    categoryHi: 'महान राजयोग',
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
    significanceHi:
      activeMahapurushas.length > 0
        ? `यह अत्यंत दुर्लभ एवं प्रतिष्ठित महापुरुष योग है जो ${activeMahapurushas
            .map((m) => m.traitHi)
            .join(' तथा ')} प्रदान करता है।`
        : 'पंच महापुरुष योग न होने पर भी अन्य धनयोग, केंद्र-त्रिकोण संबंध और दशा बल जीवन में उच्च उन्नति देते हैं।',
    guidanceHi:
      activeMahapurushas.length > 0
        ? 'संबंधित ग्रह की महादशा या अन्तर्दशा में यह योग अपने पूर्ण वैभव व सफलता के साथ प्रकट होता है।'
        : 'अपने लग्नेश और दशमेश को सशक्त बनाए रखना श्रेष्ठ प्रगति का मार्ग है।',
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
    id: 'dharma-karmadhipati',
    nameHi: 'धर्म-कर्माधिपति राजयोग',
    categoryHi: 'करियर एवं भाग्य राजयोग',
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
    significanceHi: dkPresent
      ? 'नवम (धर्म-भाग्य) और दशम (कर्म-राज्य) भाव के स्वामियों का यह संगम उच्च पद, सामाजिक प्रतिष्ठा, सही समय पर भाग्य का साथ और सार्थक कार्यक्षेत्र सफलता दिलाता है।'
      : 'भाग्येश व कर्मेश अपने-अपने भावों में स्वतंत्र रूप से कार्य कर रहे हैं।',
    guidanceHi: dkPresent
      ? 'नैतिक मूल्यों के साथ किए गए दीर्घकालिक कर्म इस राजयोग को शीघ्र फलित करते हैं।'
      : 'सत्कर्म और निरंतर कौशल-विकास से दशम भाव सदैव सुदृढ़ होता है।',
  });

  // ==========================================================================
  // 6. DHANA YOGA (धन योग — 2nd, 11th, 1st, 5th, 9th Lords)
  // ==========================================================================
  const lord1 = getHouseLord(1);
  const lord2 = getHouseLord(2);
  const lord5 = getHouseLord(5);
  const lord11 = getHouseLord(11);
  const dhanaMatches: string[] = [];

  if (lord2.key !== lord11.key && lord2.rashiIndex === lord11.rashiIndex) {
    dhanaMatches.push(`धनेश ${lord2.nameHi} व लाभेश ${lord11.nameHi} भाव ${lord2.house} में साथ`);
  }
  if (lord1.key !== lord11.key && lord1.rashiIndex === lord11.rashiIndex) {
    dhanaMatches.push(`लग्नेश ${lord1.nameHi} व लाभेश ${lord11.nameHi} की युति`);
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
    id: 'dhana-yoga',
    nameHi: 'लक्ष्मी / धन योग',
    categoryHi: 'आर्थिक समृद्धि योग',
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
    significanceHi: dhanaPresent
      ? 'धन व लाभ भावों का यह शुभ संयोग संचित संपत्ति, आय के स्थिर स्रोत और वित्तीय आत्मनिर्भरता के उत्तम अवसर निर्मित करता है।'
      : 'विशेष संयुक्त धनयोग न होने पर भी अनुशासित बचत, कर्म-दक्षता और अष्टकवर्ग के लाभ बिंदु उत्तम आर्थिक प्रगति देते हैं।',
    guidanceHi:
      'आय का एक छोटा अंश नियमित बचत व सात्त्विक सेवा में लगाने से लक्ष्मी योग दीर्घकालिक रूप से स्थिर रहता है।',
  });

  // ==========================================================================
  // 7. CHANDRA-MANGAL YOGA (चन्द्र-मंगल योग)
  // ==========================================================================
  const cmRel = houseDistance(moon.rashiIndex, mars.rashiIndex);
  const chandraMangalPresent = cmRel === 1 || cmRel === 7;

  yogas.push({
    id: 'chandra-mangal',
    nameHi: 'चन्द्र-मंगल योग',
    categoryHi: 'उद्यम एवं धन योग',
    nature: 'auspicious',
    present: chandraMangalPresent,
    statusLabelHi: chandraMangalPresent ? 'सक्रिय' : 'अनुपस्थित',
    planetsInvolvedHi: ['चन्द्र', 'मंगल'],
    formationDetailHi: chandraMangalPresent
      ? cmRel === 1
        ? `चन्द्र व मंगल दोनों भाव ${moon.house} (${moon.rashiNameHi}) में युति में हैं।`
        : `चन्द्र (भाव ${moon.house}) और मंगल (भाव ${mars.house}) परस्पर सप्तम दृष्टि संबंध में हैं।`
      : `चन्द्र (${moon.rashiNameHi}) से मंगल ${cmRel}वें स्थान पर हैं।`,
    significanceHi: chandraMangalPresent
      ? 'यह योग त्वरित निर्णय-क्षमता, उद्यमिता, व्यावहारिक आर्थिक सूझबूझ और स्वयं के परिश्रम से धन अर्जित करने का प्रबल सामर्थ्य देता है।'
      : 'चन्द्र और मंगल के बीच प्रत्यक्ष युति या समसप्तक दृष्टि नहीं है।',
    guidanceHi: chandraMangalPresent
      ? 'मन की तीव्र गति को संयम व दीर्घकालिक योजना से जोड़ने पर यह योग अद्भुत आर्थिक लाभ देता है।'
      : 'व्यावसायिक निर्णयों में धैर्य और संतुलन बनाए रखें।',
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
  const amalaPresent = amalaPlanets.length > 0;

  yogas.push({
    id: 'amala-yoga',
    nameHi: 'अमला कीर्ति योग',
    categoryHi: 'निर्मल यश एवं प्रतिष्ठा योग',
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
    significanceHi: amalaPresent
      ? '“अमला” का अर्थ है निष्कलंक। यह योग स्वच्छ चरित्र, कार्यक्षेत्र में विश्वसनीय प्रतिष्ठा, नैतिक सम्मान और स्थायी कीर्ति प्रदान करता है।'
      : 'दशम भाव पर अन्य ग्रहों या दशमेश की स्थिति के अनुसार करियर फल मिलता है।',
    guidanceHi:
      'ईमानदारी, परोपकार और उच्च कार्य-गुणवत्ता इस योग की कीर्ति को चिरस्थायी बनाती है।',
  });

  // ==========================================================================
  // 9. ADHI YOGA (अधि योग — Benefics in 6, 7, 8 from Moon)
  // ==========================================================================
  const adhiMatches = naturalBenefics.filter((p) =>
    [6, 7, 8].includes(houseDistance(moon.rashiIndex, p.rashiIndex))
  );
  const adhiPresent = adhiMatches.length >= 2;

  yogas.push({
    id: 'adhi-yoga',
    nameHi: 'चन्द्र अधि योग',
    categoryHi: 'नेतृत्व एवं सुख योग',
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
    significanceHi: adhiPresent
      ? 'अधि योग व्यक्ति को भरोसेमंद नेतृत्व, शत्रुओं पर सहज विजय, उत्तम स्वास्थ्य और जीवन में उच्च सम्मान व सुख-साधन प्रदान करता है।'
      : 'चन्द्र से षष्ठ-सप्तम-अष्टम भावों में दो या अधिक शुभ ग्रह न होने से पूर्ण अधि योग अनुपस्थित है।',
    guidanceHi:
      'विश्वसनीय टीम और अनुशासित जीवनशैली से इस योग का लाभ कई गुना बढ़ता है।',
  });

  // ==========================================================================
  // 10. VIPAREETA RAJAYOGA (विपरीत राजयोग — 6/8/12 Lords in 6/8/12)
  // ==========================================================================
  const dusthanaHouses = [6, 8, 12];
  const vipareetaList: { nameHi: string; detail: string; planet: string }[] = [];
  const l6 = getHouseLord(6);
  const l8 = getHouseLord(8);
  const l12 = getHouseLord(12);

  if (dusthanaHouses.includes(l6.house)) {
    vipareetaList.push({
      nameHi: 'हर्ष विपरीत राजयोग',
      detail: `षष्ठेश ${l6.nameHi} भाव ${l6.house} में`,
      planet: l6.nameHi,
    });
  }
  if (dusthanaHouses.includes(l8.house)) {
    vipareetaList.push({
      nameHi: 'सरल विपरीत राजयोग',
      detail: `अष्टमेश ${l8.nameHi} भाव ${l8.house} में`,
      planet: l8.nameHi,
    });
  }
  if (dusthanaHouses.includes(l12.house)) {
    vipareetaList.push({
      nameHi: 'विमल विपरीत राजयोग',
      detail: `द्वादशेश ${l12.nameHi} भाव ${l12.house} में`,
      planet: l12.nameHi,
    });
  }

  const vipareetaPresent = vipareetaList.length > 0;
  // पूर्ण तभी जब ये स्वामी 6-8-12 के स्वामियों को छोड़ किसी और ग्रह से युति या दृष्टि में न हों (उत्तर कालामृत 4.22)
  const trikKeys = new Set([l6.key, l8.key, l12.key]);
  const seesFully = (from: KundaliPlanetPosition, to: KundaliPlanetPosition) => {
    const n = houseDistance(from.rashiIndex, to.rashiIndex);
    return n === 1 || n === 7 || (from.key === 'mars' && (n === 4 || n === 8)) || (from.key === 'jupiter' && (n === 5 || n === 9)) || (from.key === 'saturn' && (n === 3 || n === 10));
  };
  const outsiders = [sun, moon, mars, mercury, jupiter, venus, saturn].filter((p) => !trikKeys.has(p.key));
  const ownsGood = (key: PlanetKey) => [1, 4, 5, 7, 9, 10].some((h) => getHouseLord(h).key === key);
  const vipareetaPure = [l6, l8, l12].some(
    (l) => dusthanaHouses.includes(l.house) && !ownsGood(l.key) && !outsiders.some((p) => seesFully(p, l) || p.rashiIndex === l.rashiIndex)
  );

  yogas.push({
    id: 'vipareeta-rajayoga',
    nameHi: vipareetaPresent
      ? vipareetaList.map((v) => v.nameHi).join(' · ')
      : 'विपरीत राजयोग (हर्ष / सरल / विमल)',
    categoryHi: 'संकट से उत्थान राजयोग',
    nature: 'auspicious',
    present: vipareetaPresent,
    statusLabelHi: vipareetaPresent
      ? vipareetaPure
        ? 'पूर्ण सक्रिय'
        : 'आंशिक (दूसरे ग्रहों का संबंध या शुभ भाव का स्वामित्व)'
      : 'अनुपस्थित',
    planetsInvolvedHi: vipareetaPresent
      ? Array.from(new Set(vipareetaList.map((v) => v.planet)))
      : [l6.nameHi, l8.nameHi, l12.nameHi],
    formationDetailHi: vipareetaPresent
      ? vipareetaList.map((v) => v.detail).join(' · ')
      : 'षष्ठेश, अष्टमेश या द्वादशेश में से कोई भी त्रिक भाव (6, 8, 12) में स्थित नहीं है।',
    significanceHi: vipareetaPresent
      ? 'विपरीत राजयोग कठिन परिस्थितियों, प्रतिस्पर्धा या अप्रत्याशित मोड़ों से अचानक बड़ी सफलता, आत्मबल और उच्च पद दिलाने वाला अद्वितीय योग है।'
      : 'आपकी कुंडली में त्रिक भाव स्वामियों का विपरीत राजयोग नहीं बन रहा।',
    guidanceHi:
      'चुनौतियों के समय घबराने के बजाय डटे रहना इस योग में अप्रत्याशित विजय का द्वार खोलता है।',
  });

  // ==========================================================================
  // 11. SHAKATA YOGA & BHANGA (शकट योग — Jupiter in 6, 8, 12 from Moon)
  // ==========================================================================
  const rawShakata = [6, 8, 12].includes(jupFromMoon);
  const shakataBhanga = rawShakata && [1, 4, 7, 10].includes(moon.house);
  const activeShakata = rawShakata && !shakataBhanga;

  yogas.push({
    id: 'shakata-yoga',
    nameHi: 'शकट योग',
    categoryHi: 'उतार-चढ़ाव परीक्षण योग',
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
    significanceHi: !rawShakata
      ? 'चन्द्र और बृहस्पति के बीच शकट बाधा न होने से जीवन में निरंतरता बनी रहती है।'
      : shakataBhanga
      ? 'शकट भंग होने से समय-समय पर आने वाले उतार-चढ़ाव के बाद व्यक्ति पुनः और अधिक मज़बूती से उभरता है।'
      : 'शकट का अर्थ “पहिया” होता है — यह योग जीवन व आर्थिक गति में चक्रीय उतार-चढ़ाव देता है, जो धैर्य और आपातकालीन बचत से सहज ही नियंत्रित रहता है।',
    guidanceHi: rawShakata
      ? 'आर्थिक योजनाओं में सुरक्षित बचत रखें तथा गुरुवार को बृहस्पति स्मरण व विष्णु पाठ करें।'
      : 'चन्द्र-गुरु प्रवाह सहज है।',
  });

  // ==========================================================================
  // 12. VISHA / SHANI-CHANDRA YOGA (विष / पुनर्फू योग — Saturn & Moon)
  // ==========================================================================
  const vishaPresent = saturn.rashiIndex === moon.rashiIndex;
  const satMoonOrb = angularGap(saturn.siderealLon, moon.siderealLon);

  yogas.push({
    id: 'visha-yoga',
    nameHi: 'शनि-चन्द्र (विष / तपस्या) योग',
    categoryHi: 'धैर्य एवं भावनात्मक गहराई योग',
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
    significanceHi: vishaPresent
      ? 'यह योग मन को अत्यंत गंभीर, गहन चिंतनशील और जिम्मेदार बनाता है। कभी-कभी अनावश्यक चिंता या भावनात्मक संकोच आ सकता है, किंतु यही योग उच्च शोध, ध्यान और तपस्या में अद्भुत एकाग्रता भी देता है।'
      : 'शनि-चन्द्र की प्रत्यक्ष युति न होने से मन अपेक्षाकृत हल्का व आशावादी रहता है।',
    guidanceHi: vishaPresent
      ? 'प्रतिदिन प्राणायाम, भगवान शिव का जलाभिषेक और अपनी भावनाओं को विश्वसनीय प्रियजनों से साझा करना अत्यंत शुभकारी है।'
      : 'मानसिक शांति हेतु नियमित ध्यान सदैव उत्तम है।',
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
    id: 'neecha-bhanga',
    nameHi: nbPresent && !nbRajayoga ? 'नीच भंग (राजयोग नहीं)' : 'नीच भंग राजयोग',
    categoryHi: 'संघर्ष से शिखर राजयोग',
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
    significanceHi: nbPresent
      ? 'अनुभवी ज्योतिषियों की दृष्टि में यह सबसे व्यावहारिक “कमबैक राजयोग” है — प्रारंभिक जीवन या करियर की शुरुआत में कठिन परीक्षा के बाद व्यक्ति अपेक्षा से कहीं अधिक ऊँचा पद, अनुभव और स्थायी प्रतिष्ठा प्राप्त करता है।'
      : 'यदि कोई नीच ग्रह बिना भंग के हो तो उस क्षेत्र में शॉर्टकट न लेकर अनुशासित तैयारी व सरल उपाय से पूरा संतुलन बनता है।',
    guidanceHi: nbPresent
      ? 'शुरुआती अड़चनों से निराश न हों — ३० वर्ष की आयु या संबंधित ग्रह की दशा के बाद यही कमज़ोरी आपकी सबसे बड़ी ताकत बनती है।'
      : 'नीच या कमज़ोर ग्रह के क्षेत्र में अनुभवी मार्गदर्शक की सलाह और धैर्य सर्वोत्तम सुरक्षा है।',
  });

  // ==========================================================================
  // 14. PARIVARTANA YOGA (परिवर्तन योग — Mutual Sign Exchange between 2 Lords)
  // ==========================================================================
  const parivartanaPairs: {
    p1: KundaliPlanetPosition;
    p2: KundaliPlanetPosition;
    h1: number;
    h2: number;
    kind: 'maha' | 'kahala' | 'dainya';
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
        const kind: 'maha' | 'kahala' | 'dainya' = involvesDusthana
          ? 'dainya'
          : involvesThird
            ? 'kahala'
            : 'maha';
        const kindLabelHi =
          kind === 'maha'
            ? 'महा परिवर्तन राजयोग'
            : kind === 'kahala'
              ? 'कहल (पराक्रम) परिवर्तन योग'
              : 'दैन्य (रूपांतरण) परिवर्तन योग';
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

  const pariPresent = parivartanaPairs.length > 0;
  const hasMahaPari = parivartanaPairs.some((x) => x.kind === 'maha');
  const onlyDainyaPari =
    pariPresent && parivartanaPairs.every((x) => x.kind === 'dainya');

  yogas.push({
    id: 'parivartana-yoga',
    nameHi: pariPresent
      ? parivartanaPairs.map((x) => x.kindLabelHi).join(' · ')
      : 'राशि परिवर्तन योग',
    categoryHi: hasMahaPari ? 'उच्च संबंध राजयोग' : 'भाव-विनिमय योग',
    nature: onlyDainyaPari ? 'challenging' : 'auspicious',
    present: pariPresent,
    statusLabelHi: pariPresent
      ? hasMahaPari
        ? 'प्रबल महा-परिवर्तन'
        : onlyDainyaPari
          ? 'सक्रिय (धैर्य अपेक्षित)'
          : 'सक्रिय परिवर्तन'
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
      : 'किन्हीं दो ग्रहों के बीच सीधा राशि परिवर्तन (एक-दूसरे के घर में बैठना) नहीं बन रहा।',
    significanceHi: pariPresent
      ? hasMahaPari
        ? 'परिवर्तन योग को अनुभवी ज्योतिषी “दो घरों का पक्का गठबंधन” कहते हैं — दोनों ग्रह मिलकर एक-दूसरे के भावों की रक्षा करते हैं और करियर, धन व परिवार में स्थायी बल देते हैं।'
        : onlyDainyaPari
          ? 'दैन्य परिवर्तन (6/8/12 भाव से जुड़ाव) जीवन में अचानक जिम्मेदारियाँ या बदलाव लाता है, किंतु संकट के समय यही योग आपको असाधारण जुझारूपन और समाधान शक्ति देता है।'
          : 'दोनों ग्रह आपसी सहयोग से साहस, कौशल और लक्ष्य-प्राप्ति में निरंतर गति देते हैं।'
      : 'ग्रह अपने-अपने भावों में स्वतंत्र रूप से फल दे रहे हैं।',
    guidanceHi: pariPresent
      ? onlyDainyaPari
        ? 'अनावश्यक जोखिम, उधार या जल्दबाज़ी से बचें — व्यवस्थित दिनचर्या से यही परिवर्तन योग अचानक लाभ का माध्यम बनता है।'
        : 'दोनों ग्रहों से जुड़े जीवन-क्षेत्रों को एक साथ जोड़कर काम करने से दुगुना परिणाम मिलता है।'
      : 'लग्नेश और दशमेश के आपसी बल पर ध्यान देना सर्वोत्तम है।',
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

  let overallSummaryHi = '';
  if (activeAuspicious.length >= 3 && activeChallenging.length === 0) {
    overallSummaryHi = `आपकी कुंडली में ${activeAuspicious.length} प्रमुख शुभ योग सक्रिय हैं और कोई प्रबल अशुभ योग नहीं है — यह उन्नति, विवेक और स्थायी सफलता का अत्यंत उज्ज्वल संयोग है।`;
  } else if (activeAuspicious.length > activeChallenging.length) {
    overallSummaryHi = `कुंडली में ${activeAuspicious.length} शुभ योग सक्रिय हैं जो आपके व्यक्तित्व और कर्मक्षेत्र को सशक्त आधार देते हैं; साथ ही ${activeChallenging.length} सावधानी योग धैर्य और संतुलन की शिक्षा देते हैं।`;
  } else if (activeChallenging.length > 0) {
    overallSummaryHi = `इस कुंडली में ${activeChallenging.length} संयम-परीक्षण योग व ${activeAuspicious.length} शुभ योग चिह्नित हुए हैं। नियमित साधना, स्पष्ट योजना और दशा के सही उपयोग से चुनौतियाँ सुदृढ़ अनुभव में बदलती हैं।`;
  } else {
    overallSummaryHi =
      'आपकी कुंडली संतुलित ग्रह-विन्यास रखती है जहाँ प्रत्येक ग्रह अपने भाव और दशा के अनुसार क्रमिक एवं स्थिर फल प्रदान करता है।';
  }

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
  return withPlain(attachYogaPlain, analyzeKundaliYogasCore(...args));
}
