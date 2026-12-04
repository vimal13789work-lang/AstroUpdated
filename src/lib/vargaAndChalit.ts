import {
  DignityLevel,
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
  RASHI_NAMES_HI,
} from './vedicKundali';

export type VargaChartId = 'D1' | 'D2' | 'D7' | 'D9' | 'D10' | 'chalit';

export interface VargaChartMeta {
  id: VargaChartId;
  shortLabelHi: string;
  titleHi: string;
  subtitleEn: string;
  domainHi: string;
  descriptionHi: string;
}

export const VARGA_CHART_LIST: VargaChartMeta[] = [
  {
    id: 'D1',
    shortLabelHi: 'D1 लग्न',
    titleHi: 'लग्न कुंडली (D1 — राशि चक्र)',
    subtitleEn: 'Rashi / Natal Chart',
    domainHi: 'समग्र व्यक्तित्व, शरीर व जीवन का मूल आधार',
    descriptionHi:
      'जन्म के समय ग्रहों की वास्तविक राशि स्थिति। सभी वर्ग कुंडलियों और दशा फलादेश का मुख्य आधार।',
  },
  {
    id: 'D10',
    shortLabelHi: 'D10 दशमांश',
    titleHi: 'दशमांश कुंडली (D10 — कर्म व करियर)',
    subtitleEn: 'Dashamsha · Career & Status',
    domainHi: 'व्यवसाय, पदोन्नति, सामाजिक प्रतिष्ठा व कर्मक्षेत्र',
    descriptionHi:
      'प्रत्येक राशि के १० भाग (३° प्रति भाग) से निर्मित। नौकरी, व्यवसाय, नेतृत्व और कार्यक्षेत्र की सफलता का सूक्ष्म दर्पण।',
  },
  {
    id: 'D9',
    shortLabelHi: 'D9 नवांश',
    titleHi: 'नवांश कुंडली (D9 — विवाह व ग्रह बल)',
    subtitleEn: 'Navamsha · Marriage & Dharma',
    domainHi: 'दांपत्य सुख, जीवनसाथी, भाग्य व ग्रहों का वास्तविक बल',
    descriptionHi:
      'प्रत्येक राशि के ९ भाग (३°२०′ प्रति भाग)। विवाह अनुकूलता, उत्तरार्ध जीवन तथा ग्रहों के वर्गोत्तम बल का निर्णायक चक्र।',
  },
  {
    id: 'D7',
    shortLabelHi: 'D7 सप्तांश',
    titleHi: 'सप्तांश कुंडली (D7 — संतान व सृजन)',
    subtitleEn: 'Saptamsha · Progeny & Creativity',
    domainHi: 'संतान सुख, रचनात्मकता, शिष्य परंपरा व वंश वृद्धि',
    descriptionHi:
      'प्रत्येक राशि के ७ भाग (४°१७′ प्रति भाग) से निर्मित। संतान प्राप्ति, उनका स्वभाव एवं सृजनात्मक उपलब्धियों का सूचक।',
  },
  {
    id: 'D2',
    shortLabelHi: 'D2 होरा',
    titleHi: 'होरा कुंडली (D2 — धन व समृद्धि)',
    subtitleEn: 'Hora · Wealth & Resources',
    domainHi: 'संचित संपत्ति, आर्थिक क्षमता व श्रम बनाम सहज धन',
    descriptionHi:
      'प्रत्येक राशि के २ भाग (१५° सूर्य होरा / १५° चन्द्र होरा)। स्वप्रयास (सिंह) तथा परिवार-सहयोग (कर्क) से धन संचय दर्शाती है।',
  },
  {
    id: 'chalit',
    shortLabelHi: 'भाव चलित',
    titleHi: 'भाव चलित चक्र (Bhava Chalit)',
    subtitleEn: 'Cuspal Midpoint Shift Chart',
    domainHi: 'भाव संधि के अनुसार ग्रहों का वास्तविक भाव-प्रभाव',
    descriptionHi:
      'लग्न अंश को प्रथम भाव का मध्य मानकर (±१५° सीमा) गणना। जो ग्रह राशि संधि के पास हों वे अगले या पिछले भाव का फल देते हैं।',
  },
];

export interface VargaPlanetPlacement {
  planet: KundaliPlanetPosition;
  rashiIndex: number; // 0..11
  rashiNameHi: string;
  house: number; // 1..12
  dignity: DignityLevel;
  dignityLabelHi: string;
  isVargottama: boolean; // same sign in D1 and D9
  shiftedFromD1House: number | null; // non-null if Bhava Chalit house != D1 house
}

export interface VargaHouseCell {
  houseNumber: number; // 1..12
  rashiIndex: number; // 0..11
  rashiNumber: number; // 1..12
  rashiNameHi: string;
  planets: VargaPlanetPlacement[];
}

export interface ComputedVargaChart {
  meta: VargaChartMeta;
  lagnaRashiIndex: number;
  lagnaRashiNameHi: string;
  houses: VargaHouseCell[];
  placements: VargaPlanetPlacement[];
  shiftedPlanets: {
    planet: KundaliPlanetPosition;
    fromHouse: number;
    toHouse: number;
    directionHi: 'अग्रिम भाव में' | 'पूर्व भाव में';
  }[];
  vargottamaPlanets: KundaliPlanetPosition[];
  horaBalance?: {
    sunHoraPlanets: KundaliPlanetPosition[];
    moonHoraPlanets: KundaliPlanetPosition[];
    summaryHi: string;
  };
  insightHeadlineHi: string;
  insightBodyHi: string;
}

const PLANET_DIGNITY_RULES: Record<
  PlanetKey,
  {
    exalted: number;
    debilitated: number;
    own: number[];
    friend: number[];
    enemy: number[];
  }
> = {
  sun: { exalted: 0, debilitated: 6, own: [4], friend: [3, 7, 8, 11], enemy: [1, 9, 10] },
  moon: { exalted: 1, debilitated: 7, own: [3], friend: [4, 2, 5], enemy: [] },
  mars: { exalted: 9, debilitated: 3, own: [0, 7], friend: [4, 8, 11], enemy: [2, 5] },
  mercury: { exalted: 5, debilitated: 11, own: [2, 5], friend: [4, 1, 6], enemy: [3] },
  jupiter: { exalted: 3, debilitated: 9, own: [8, 11], friend: [4, 0, 7], enemy: [1, 2, 5, 6] },
  venus: { exalted: 11, debilitated: 5, own: [1, 6], friend: [2, 9, 10], enemy: [4, 3] },
  saturn: { exalted: 6, debilitated: 0, own: [9, 10], friend: [2, 5, 1], enemy: [4, 3, 7] },
  rahu: { exalted: 1, debilitated: 7, own: [10], friend: [2, 5, 6, 9], enemy: [4, 3, 0] },
  ketu: { exalted: 7, debilitated: 1, own: [7], friend: [8, 11, 0], enemy: [4, 3] },
};

const DIGNITY_LABELS_HI: Record<DignityLevel, string> = {
  exalted: 'उच्च (अति प्रबल)',
  own: 'स्वराशि (प्रबल)',
  friend: 'मित्र राशि (शुभ)',
  neutral: 'सम राशि (संतुलित)',
  enemy: 'शत्रु राशि (परिश्रम)',
  debilitated: 'नीच (सावधानी)',
};

function mod360(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function evaluateVargaDignity(key: PlanetKey, rashiIndex: number): DignityLevel {
  const r = PLANET_DIGNITY_RULES[key];
  if (r.exalted === rashiIndex) return 'exalted';
  if (r.debilitated === rashiIndex) return 'debilitated';
  if (r.own.includes(rashiIndex)) return 'own';
  if (r.friend.includes(rashiIndex)) return 'friend';
  if (r.enemy.includes(rashiIndex)) return 'enemy';
  return 'neutral';
}

/** Classical Parashari D2 Hora sign (Leo = 4, Cancer = 3) */
export function getHoraRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const isOddSign = rashiIndex % 2 === 0; // Mesha=0 (1st, odd), Vrishabha=1 (2nd, even)
  if (isOddSign) {
    return degInSign < 15 ? 4 : 3; // 0-15° Leo (Sun), 15-30° Cancer (Moon)
  }
  return degInSign < 15 ? 3 : 4; // 0-15° Cancer (Moon), 15-30° Leo (Sun)
}

/** Classical Parashari D7 Saptamsha sign */
export function getSaptamshaRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const part = Math.min(6, Math.floor(degInSign / (30 / 7)));
  const isOddSign = rashiIndex % 2 === 0;
  const startSign = isOddSign ? rashiIndex : (rashiIndex + 6) % 12;
  return (startSign + part) % 12;
}

/** Classical Parashari D9 Navamsha sign */
export function getNavamshaSignIndex(siderealLon: number): number {
  return Math.floor(mod360(siderealLon) / (30 / 9)) % 12;
}

/** Classical Parashari D10 Dashamsha sign */
export function getDashamshaRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const part = Math.min(9, Math.floor(degInSign / 3));
  const isOddSign = rashiIndex % 2 === 0;
  const startSign = isOddSign ? rashiIndex : (rashiIndex + 8) % 12;
  return (startSign + part) % 12;
}

/** Bhava Chalit house (1..12) using Equal-Midpoint Cuspal Sandhi (±15° around Lagna degree) */
export function getBhavaChalitHouse(planetLon: number, lagnaLon: number): number {
  const rel = mod360(planetLon - lagnaLon + 15);
  return (Math.floor(rel / 30) % 12) + 1;
}

function getVargaRashiForLon(vargaId: VargaChartId, siderealLon: number): number {
  switch (vargaId) {
    case 'D1':
    case 'chalit':
      return Math.floor(mod360(siderealLon) / 30) % 12;
    case 'D2':
      return getHoraRashiIndex(siderealLon);
    case 'D7':
      return getSaptamshaRashiIndex(siderealLon);
    case 'D9':
      return getNavamshaSignIndex(siderealLon);
    case 'D10':
      return getDashamshaRashiIndex(siderealLon);
  }
}

export function computeVargaChart(
  kundali: KundaliData,
  vargaId: VargaChartId
): ComputedVargaChart {
  const meta =
    VARGA_CHART_LIST.find((v) => v.id === vargaId) ?? VARGA_CHART_LIST[0];

  const lagnaRashiIndex = getVargaRashiForLon(vargaId, kundali.lagnaLon);
  const lagnaRashiNameHi = RASHI_NAMES_HI[lagnaRashiIndex];

  const placements: VargaPlanetPlacement[] = kundali.planets.map((planet) => {
    const isVargottama = planet.rashiIndex === planet.navamshaRashiIndex;

    if (vargaId === 'chalit') {
      const chalitHouse = getBhavaChalitHouse(planet.siderealLon, kundali.lagnaLon);
      const chalitHouseRashi = (kundali.lagnaRashiIndex + chalitHouse - 1) % 12;
      const shiftedFromD1House = chalitHouse !== planet.house ? planet.house : null;
      return {
        planet,
        rashiIndex: chalitHouseRashi,
        rashiNameHi: RASHI_NAMES_HI[planet.rashiIndex],
        house: chalitHouse,
        dignity: planet.dignity,
        dignityLabelHi: planet.dignityLabelHi,
        isVargottama,
        shiftedFromD1House,
      };
    }

    const rashiIndex = getVargaRashiForLon(vargaId, planet.siderealLon);
    const house = ((rashiIndex - lagnaRashiIndex + 12) % 12) + 1;
    const dignity = evaluateVargaDignity(planet.key, rashiIndex);

    return {
      planet,
      rashiIndex,
      rashiNameHi: RASHI_NAMES_HI[rashiIndex],
      house,
      dignity,
      dignityLabelHi: DIGNITY_LABELS_HI[dignity],
      isVargottama,
      shiftedFromD1House: null,
    };
  });

  const houses: VargaHouseCell[] = Array.from({ length: 12 }, (_, idx) => {
    const houseNumber = idx + 1;
    const rashiIndex = (lagnaRashiIndex + idx) % 12;
    return {
      houseNumber,
      rashiIndex,
      rashiNumber: rashiIndex + 1,
      rashiNameHi: RASHI_NAMES_HI[rashiIndex],
      planets: placements.filter((pl) => pl.house === houseNumber),
    };
  });

  const shiftedPlanets =
    vargaId === 'chalit'
      ? placements
          .filter((pl) => pl.shiftedFromD1House !== null)
          .map((pl) => {
            const from = pl.shiftedFromD1House as number;
            const forward = (pl.house - from + 12) % 12 === 1;
            return {
              planet: pl.planet,
              fromHouse: from,
              toHouse: pl.house,
              directionHi: (forward ? 'अग्रिम भाव में' : 'पूर्व भाव में') as
                | 'अग्रिम भाव में'
                | 'पूर्व भाव में',
            };
          })
      : [];

  const vargottamaPlanets = kundali.planets.filter(
    (p) => p.rashiIndex === p.navamshaRashiIndex
  );

  // Domain-specific Hindi insights
  const strongInVarga = placements.filter(
    (p) => p.dignity === 'exalted' || p.dignity === 'own'
  );
  const kendraTrikona = placements.filter((p) =>
    [1, 4, 5, 7, 9, 10].includes(p.house)
  );

  let horaBalance: ComputedVargaChart['horaBalance'];
  let insightHeadlineHi = '';
  let insightBodyHi = '';

  if (vargaId === 'D2') {
    const sunHoraPlanets = placements
      .filter((p) => p.rashiIndex === 4)
      .map((p) => p.planet);
    const moonHoraPlanets = placements
      .filter((p) => p.rashiIndex === 3)
      .map((p) => p.planet);
    const summaryHi =
      sunHoraPlanets.length > moonHoraPlanets.length
        ? `सूर्य होरा (सिंह) में ${sunHoraPlanets.length} ग्रह हैं — यह स्व-परिश्रम, नेतृत्व, स्वतंत्र निर्णय और कर्म-बल से धन अर्जन की प्रबल क्षमता दर्शाता है।`
        : moonHoraPlanets.length > sunHoraPlanets.length
        ? `चन्द्र होरा (कर्क) में ${moonHoraPlanets.length} ग्रह हैं — यह पारिवारिक सहयोग, कला, व्यापारिक संवाद और सहज समृद्धि के योग दर्शाता है।`
        : `सूर्य होरा (${sunHoraPlanets.length}) और चन्द्र होरा (${moonHoraPlanets.length}) में संतुलित ग्रह-वितरण है — परिश्रम और सहज भाग्य दोनों से स्थिर धन-संचय होगा।`;
    horaBalance = { sunHoraPlanets, moonHoraPlanets, summaryHi };
    insightHeadlineHi = `D2 होरा लग्न: ${lagnaRashiNameHi} (${lagnaRashiIndex === 4 ? 'सूर्य होरा' : 'चन्द्र होरा'})`;
    insightBodyHi = summaryHi;
  } else if (vargaId === 'D10') {
    const tenthPlanets = houses[9]?.planets ?? [];
    insightHeadlineHi = `D10 दशमांश लग्न: ${lagnaRashiNameHi} · कर्म भाव में ${tenthPlanets.length} ग्रह`;
    insightBodyHi =
      tenthPlanets.length > 0
        ? `दशमांश के दशम भाव में ${tenthPlanets
            .map((p) => p.planet.nameHi)
            .join(', ')} की उपस्थिति कार्यक्षेत्र में स्पष्ट पहचान और उच्च दायित्व दर्शाती है। ${
            strongInVarga.length > 0
              ? `${strongInVarga.map((p) => p.planet.nameHi).join(', ')} उच्च/स्वराशि में होने से करियर को दीर्घकालिक स्थायित्व मिलेगा।`
              : 'निरंतर कौशल विकास और अनुशासन से पदोन्नति के अवसर प्रबल रहेंगे।'
          }`
        : `दशमांश के केंद्र व त्रिकोण भावों में ${kendraTrikona.length} ग्रह सक्रिय हैं। ${
            strongInVarga.length > 0
              ? `${strongInVarga.map((p) => p.planet.nameHi).join(', ')} प्रबल अवस्था में होकर पेशेवर प्रगति को सहयोग देते हैं।`
              : 'सही दिशा और दीर्घकालिक योजना से करियर में क्रमिक उन्नति सुनिश्चित होगी।'
          }`;
  } else if (vargaId === 'D7') {
    const fifthPlanets = houses[4]?.planets ?? [];
    insightHeadlineHi = `D7 सप्तांश लग्न: ${lagnaRashiNameHi} · पंचम भाव में ${fifthPlanets.length} ग्रह`;
    insightBodyHi =
      fifthPlanets.length > 0
        ? `सप्तांश के पंचम भाव में ${fifthPlanets
            .map((p) => p.planet.nameHi)
            .join(', ')} की उपस्थिति संतान पक्ष, सृजनात्मक प्रतिभा और बौद्धिक विरासत को विशिष्ट बल प्रदान करती है।`
        : `सप्तांश लग्न ${lagnaRashiNameHi} तथा केंद्र-त्रिकोण में ${kendraTrikona.length} ग्रहों की स्थिति पारिवारिक सौहार्द, संतान कल्याण और सृजनात्मक कार्यों के लिए सकारात्मक संकेत देती है।`;
  } else if (vargaId === 'D9') {
    insightHeadlineHi = `D9 नवांश लग्न: ${lagnaRashiNameHi}${
      vargottamaPlanets.length > 0
        ? ` · ${vargottamaPlanets.length} वर्गोत्तम ग्रह`
        : ''
    }`;
    insightBodyHi =
      vargottamaPlanets.length > 0
        ? `आपकी कुंडली में ${vargottamaPlanets
            .map((p) => p.nameHi)
            .join(', ')} वर्गोत्तम हैं (D1 और D9 दोनों में समान राशि) — ऐसे ग्रह अपनी महादशा व अन्तर्दशा में अत्यंत स्पष्ट और शुभ फल प्रदान करते हैं।`
        : `नवांश कुंडली में ${strongInVarga.length} ग्रह उच्च या स्वराशि बल प्राप्त कर रहे हैं, जो विवाह, धर्म और जीवन के उत्तरार्ध में स्थिरता दर्शाते हैं।`;
  } else if (vargaId === 'chalit') {
    insightHeadlineHi =
      shiftedPlanets.length > 0
        ? `भाव चलित में ${shiftedPlanets.length} ग्रहों का भाव परिवर्तन`
        : 'सभी ग्रह लग्न और भाव चलित में समान भाव में स्थिर';
    insightBodyHi =
      shiftedPlanets.length > 0
        ? `${shiftedPlanets
            .map((s) => `${s.planet.nameHi} (भाव ${s.fromHouse} → ${s.toHouse})`)
            .join(', ')} संधि के निकट होने से चलित में भाव बदल रहे हैं। दशा काल में इन ग्रहों के फल में नए भाव का प्रभाव भी सम्मिलित समझें।`
        : 'आपकी कुंडली में सभी नौ ग्रह अपने-अपने भाव मध्य के समीप स्थित हैं, इसलिए लग्न चक्र के फल सीधे और स्पष्ट रूप से घटित होते हैं।';
  } else {
    insightHeadlineHi = `D1 लग्न: ${lagnaRashiNameHi} · ${strongInVarga.length} ग्रह उच्च/स्वराशि में`;
    insightBodyHi = `मूल जन्म कुंडली में ${kendraTrikona.length} ग्रह केंद्र व त्रिकोण भावों में स्थित हैं। बाईं और दाईं ओर किसी भी वर्ग (D10, D9, D7, D2 या भाव चलित) से इसकी सीधी तुलना करें।`;
  }

  return {
    meta,
    lagnaRashiIndex,
    lagnaRashiNameHi,
    houses,
    placements,
    shiftedPlanets,
    vargottamaPlanets,
    horaBalance,
    insightHeadlineHi,
    insightBodyHi,
  };
}
