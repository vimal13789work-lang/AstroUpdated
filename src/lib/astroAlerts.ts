import { CityLocation } from '../data/indianCities';
import {
  KundaliData,
  PlanetKey,
  RASHI_NAMES_HI,
  calculateVedicKundali,
} from './vedicKundali';
import {
  DashaPlanetMeta,
  VIMSHOTTARI_PLANETS,
  VimshottariResult,
  formatShortHindiDate,
} from './vimshottariDasha';

export type GocharPlanetScope = 'major' | 'all';
export type GocharReferenceBasis = 'moon' | 'lagna';
export type DashaAlertDepth = 'maha-antar' | 'all';
export type AstroLeadDays = 1 | 3 | 7 | 15;

export type AstroTransitionKind = 'gochar' | 'dasha';
export type AstroTransitionSubKind =
  | 'major-gochar'
  | 'regular-gochar'
  | 'mahadasha'
  | 'antardasha'
  | 'pratyantardasha';

export type AstroAlertTone = 'shubh' | 'madhyam' | 'sanyam';

export interface AstroTransitionAlert {
  id: string;
  kind: AstroTransitionKind;
  subKind: AstroTransitionSubKind;
  planetKey: PlanetKey;
  planetNameHi: string;
  planetSymbol: string;
  titleHi: string;
  subtitleHi: string;
  fromLabelHi: string;
  toLabelHi: string;
  eventDate: Date;
  eventDateKey: string;
  eventDateStrHi: string;
  daysUntil: number;
  countdownHi: string;
  tone: AstroAlertTone;
  toneLabelHi: string;
  specialMilestoneHi: string | null;
  houseFromRef?: number;
  houseDomainHi?: string;
  refBasisLabelHi?: string;
  summaryHi: string;
  guidanceHi: string;
}

export interface AstroAlertScanOptions {
  kundali: KundaliData;
  dasha: VimshottariResult;
  city: CityLocation;
  referenceDate: Date;
  includeGochar: boolean;
  gocharScope: GocharPlanetScope;
  gocharRefMode: GocharReferenceBasis;
  includeDasha: boolean;
  dashaDepth: DashaAlertDepth;
  leadDays: AstroLeadDays;
}

export interface AstroAlertScanResult {
  allUpcoming: AstroTransitionAlert[];
  gocharAlerts: AstroTransitionAlert[];
  dashaAlerts: AstroTransitionAlert[];
  imminentAlerts: AstroTransitionAlert[];
  nextGocharPreview: AstroTransitionAlert | null;
  nextDashaPreview: AstroTransitionAlert | null;
}

type TrackedGocharPlanetKey =
  | 'saturn'
  | 'jupiter'
  | 'rahu'
  | 'mars'
  | 'sun'
  | 'venus'
  | 'mercury';

const MAJOR_GOCHAR_KEYS: TrackedGocharPlanetKey[] = [
  'saturn',
  'jupiter',
  'rahu',
  'mars',
];

const ALL_GOCHAR_KEYS: TrackedGocharPlanetKey[] = [
  'saturn',
  'jupiter',
  'rahu',
  'mars',
  'sun',
  'venus',
  'mercury',
];

const PLANET_META_HI: Record<
  TrackedGocharPlanetKey,
  {
    nameHi: string;
    symbol: string;
    isMajor: boolean;
    maxScanDays: number;
    stepDays: number;
    favorableHouses: number[];
    challengingHouses: number[];
    remedyHi: string;
  }
> = {
  saturn: {
    nameHi: 'शनि',
    symbol: '♄',
    isMajor: true,
    maxScanDays: 540,
    stepDays: 15,
    favorableHouses: [3, 6, 11],
    challengingHouses: [1, 2, 4, 8, 12],
    remedyHi: 'शनिवार को सायं तिल के तेल का दीप जलाएँ और कार्यों में अनुशासन व धैर्य रखें।',
  },
  jupiter: {
    nameHi: 'बृहस्पति',
    symbol: '♃',
    isMajor: true,
    maxScanDays: 540,
    stepDays: 15,
    favorableHouses: [2, 5, 7, 9, 11],
    challengingHouses: [3, 6, 8, 12],
    remedyHi: 'गुरुवार को स्वाध्याय, गुरुजनों का सम्मान व हल्दी तिलक से शुभ फल बढ़ाएँ।',
  },
  rahu: {
    nameHi: 'राहु–केतु',
    symbol: '☊',
    isMajor: true,
    maxScanDays: 540,
    stepDays: 15,
    favorableHouses: [3, 6, 10, 11],
    challengingHouses: [1, 4, 7, 8, 12],
    remedyHi: 'नियमित ध्यान, स्पष्ट विवेक और जल्दबाज़ी के निर्णयों से संयम रखना श्रेष्ठ रहेगा।',
  },
  mars: {
    nameHi: 'मंगल',
    symbol: '♂',
    isMajor: true,
    maxScanDays: 120,
    stepDays: 5,
    favorableHouses: [3, 6, 11],
    challengingHouses: [1, 4, 7, 8, 12],
    remedyHi: 'ऊर्जा को योग व रचनात्मक लक्ष्य में लगाएँ; मंगलवार को हनुमान चालीसा का पाठ शुभ है।',
  },
  sun: {
    nameHi: 'सूर्य',
    symbol: '☉',
    isMajor: false,
    maxScanDays: 45,
    stepDays: 4,
    favorableHouses: [3, 6, 10, 11],
    challengingHouses: [4, 8, 12],
    remedyHi: 'प्रातः सूर्य को अर्घ्य दें और वाणी व नेतृत्व में विनम्रता बनाए रखें।',
  },
  venus: {
    nameHi: 'शुक्र',
    symbol: '♀',
    isMajor: false,
    maxScanDays: 90,
    stepDays: 5,
    favorableHouses: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    challengingHouses: [6, 7, 10],
    remedyHi: 'संबंधों में मधुरता, संतुलित व्यय और स्वच्छता का ध्यान रखना शुभकारी रहेगा।',
  },
  mercury: {
    nameHi: 'बुध',
    symbol: '☿',
    isMajor: false,
    maxScanDays: 90,
    stepDays: 4,
    favorableHouses: [2, 4, 6, 8, 10, 11],
    challengingHouses: [3, 9, 12],
    remedyHi: 'महत्वपूर्ण दस्तावेज़ व संवाद में स्पष्टता रखें; बुधवार को गणेश स्मरण करें।',
  },
};

const HOUSE_DOMAINS_HI: Record<number, string> = {
  1: 'स्वभाव व स्वास्थ्य',
  2: 'धन व कुटुंब',
  3: 'पराक्रम व संवाद',
  4: 'गृह-सुख व मनःशांति',
  5: 'बुद्धि व संतान',
  6: 'सेवा व कार्यसिद्धि',
  7: 'दांपत्य व साझेदारी',
  8: 'परिवर्तन व शोध',
  9: 'भाग्य व धर्म',
  10: 'करियर व प्रतिष्ठा',
  11: 'लाभ व इच्छापूर्ति',
  12: 'व्यय व आध्यात्मिकता',
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Lightweight memo cache for planetary sign indices by YYYY-MM-DD|cityId
const skyRashiCache = new Map<string, Record<TrackedGocharPlanetKey, number>>();

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(base: Date, days: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDaysCountdownHi(daysUntil: number): string {
  if (daysUntil <= 0) return 'आज परिवर्तन';
  if (daysUntil === 1) return 'कल (1 दिन शेष)';
  if (daysUntil < 30) return `${daysUntil} दिन शेष`;
  if (daysUntil < 365) {
    const months = Math.floor(daysUntil / 30);
    const remDays = daysUntil % 30;
    return remDays >= 5 ? `${months} माह ${remDays} दिन शेष` : `लगभग ${months} माह शेष`;
  }
  const years = Math.floor(daysUntil / 365);
  const remMonths = Math.round((daysUntil % 365) / 30);
  return remMonths > 0 ? `${years} वर्ष ${remMonths} माह शेष` : `${years} वर्ष शेष`;
}

function getSkyRashiMap(
  date: Date,
  city: CityLocation
): Record<TrackedGocharPlanetKey, number> {
  const dateKey = toDateKey(date);
  const cacheKey = `${dateKey}|${city.id}`;
  const cached = skyRashiCache.get(cacheKey);
  if (cached) return cached;

  const chart = calculateVedicKundali({
    name: 'गोचर जांच',
    birthDateStr: dateKey,
    birthTimeStr: '12:00',
    city,
    referenceDate: date,
  });

  const map = {} as Record<TrackedGocharPlanetKey, number>;
  for (const key of ALL_GOCHAR_KEYS) {
    const p = chart.planets.find((pl) => pl.key === key);
    map[key] = p ? p.rashiIndex : 0;
  }

  if (skyRashiCache.size > 450) {
    const firstKey = skyRashiCache.keys().next().value;
    if (firstKey) skyRashiCache.delete(firstKey);
  }
  skyRashiCache.set(cacheKey, map);
  return map;
}

function findNextSignIngress(
  planetKey: TrackedGocharPlanetKey,
  baseDay: Date,
  city: CityLocation
): {
  daysUntil: number;
  eventDate: Date;
  fromRashiIndex: number;
  toRashiIndex: number;
} | null {
  const meta = PLANET_META_HI[planetKey];
  const baseMap = getSkyRashiMap(baseDay, city);
  const startRashi = baseMap[planetKey];

  // Check if planet ALREADY transitioned today relative to yesterday
  const yesterdayMap = getSkyRashiMap(addDays(baseDay, -1), city);
  if (yesterdayMap[planetKey] !== startRashi) {
    return {
      daysUntil: 0,
      eventDate: baseDay,
      fromRashiIndex: yesterdayMap[planetKey],
      toRashiIndex: startRashi,
    };
  }

  let prevOffset = 0;
  let prevRashi = startRashi;

  for (let offset = meta.stepDays; offset <= meta.maxScanDays; offset += meta.stepDays) {
    const sampleDate = addDays(baseDay, offset);
    const sampleRashi = getSkyRashiMap(sampleDate, city)[planetKey];
    if (sampleRashi !== prevRashi) {
      // Binary search exact day between prevOffset and offset
      let low = prevOffset;
      let high = offset;
      while (high - low > 1) {
        const mid = Math.floor((low + high) / 2);
        const midRashi = getSkyRashiMap(addDays(baseDay, mid), city)[planetKey];
        if (midRashi === prevRashi) {
          low = mid;
        } else {
          high = mid;
        }
      }
      const exactDate = addDays(baseDay, high);
      const exactRashi = getSkyRashiMap(exactDate, city)[planetKey];
      return {
        daysUntil: high,
        eventDate: exactDate,
        fromRashiIndex: prevRashi,
        toRashiIndex: exactRashi,
      };
    }
    prevOffset = offset;
    prevRashi = sampleRashi;
  }

  return null;
}

function buildGocharAlert(
  planetKey: TrackedGocharPlanetKey,
  ingress: {
    daysUntil: number;
    eventDate: Date;
    fromRashiIndex: number;
    toRashiIndex: number;
  },
  kundali: KundaliData,
  gocharRefMode: GocharReferenceBasis
): AstroTransitionAlert {
  const meta = PLANET_META_HI[planetKey];
  const natalMoonRashiIdx =
    kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 0;
  const baseRashiIdx =
    gocharRefMode === 'lagna' ? kundali.lagnaRashiIndex : natalMoonRashiIdx;
  const refBasisLabelHi =
    gocharRefMode === 'lagna'
      ? `${kundali.lagnaRashiNameHi} लग्न से`
      : `${kundali.avakahada.janmaRashiHi} जन्म राशि से`;

  const houseFromRef = ((ingress.toRashiIndex - baseRashiIdx + 12) % 12) + 1;
  const houseFromMoon = ((ingress.toRashiIndex - natalMoonRashiIdx + 12) % 12) + 1;
  const prevHouseFromMoon =
    ((ingress.fromRashiIndex - natalMoonRashiIdx + 12) % 12) + 1;

  const fromRashiHi = RASHI_NAMES_HI[ingress.fromRashiIndex];
  const toRashiHi = RASHI_NAMES_HI[ingress.toRashiIndex];
  const houseDomainHi = HOUSE_DOMAINS_HI[houseFromRef] ?? '';

  let tone: AstroAlertTone = 'madhyam';
  let toneLabelHi = 'संतुलित गोचर';
  if (meta.favorableHouses.includes(houseFromRef)) {
    tone = 'shubh';
    toneLabelHi = 'अति शुभ गोचर';
  } else if (meta.challengingHouses.includes(houseFromRef)) {
    tone = 'sanyam';
    toneLabelHi = 'संयम अपेक्षित';
  }

  // Birth-chart specific special milestone detection
  let specialMilestoneHi: string | null = null;
  if (planetKey === 'saturn') {
    if ([12, 1, 2].includes(houseFromMoon)) {
      specialMilestoneHi = 'शनि साढ़ेसाती चरण परिवर्तन';
    } else if ([4, 8].includes(houseFromMoon)) {
      specialMilestoneHi = 'शनि ढैय्या प्रारंभ';
    } else if ([12, 1, 2].includes(prevHouseFromMoon) && houseFromMoon === 3) {
      specialMilestoneHi = 'साढ़ेसाती समाप्त · शुभ चरण';
    }
  } else if (planetKey === 'jupiter' && meta.favorableHouses.includes(houseFromMoon)) {
    specialMilestoneHi = 'गुरु बल एवं भाग्योदय योग';
  } else if (planetKey === 'rahu') {
    specialMilestoneHi = '१८-मासीय राहु–केतु अक्ष परिवर्तन';
  } else if (planetKey === 'sun') {
    specialMilestoneHi = `${toRashiHi} संक्रांति`;
  }

  const eventDateKey = toDateKey(ingress.eventDate);
  const eventDateStrHi = formatShortHindiDate(ingress.eventDate);

  const summaryHi =
    tone === 'shubh'
      ? `${meta.nameHi} देव ${fromRashiHi} से ${toRashiHi} राशि में प्रवेश कर आपकी कुंडली (${refBasisLabelHi}) के ${houseFromRef}वें भाव (${houseDomainHi}) को प्रबल शुभ ऊर्जा प्रदान करेंगे।`
      : tone === 'sanyam'
      ? `${meta.nameHi} का ${toRashiHi} राशि में गोचर आपके ${houseFromRef}वें भाव (${houseDomainHi}) को प्रभावित करेगा। धैर्य, नियमित साधना और सुविचारित निर्णय हितकारी रहेंगे।`
      : `${meta.nameHi} ${fromRashiHi} से ${toRashiHi} राशि में प्रवेश कर आपके ${houseFromRef}वें भाव (${houseDomainHi}) में संतुलित और क्रमिक प्रगति का वातावरण बनाएँगे।`;

  return {
    id: `gochar-${planetKey}-${eventDateKey}-r${ingress.toRashiIndex}`,
    kind: 'gochar',
    subKind: meta.isMajor ? 'major-gochar' : 'regular-gochar',
    planetKey,
    planetNameHi: meta.nameHi,
    planetSymbol: meta.symbol,
    titleHi: `${meta.nameHi} गोचर: ${fromRashiHi} → ${toRashiHi}`,
    subtitleHi: `${refBasisLabelHi} ${houseFromRef}वाँ भाव · ${houseDomainHi}`,
    fromLabelHi: fromRashiHi,
    toLabelHi: toRashiHi,
    eventDate: ingress.eventDate,
    eventDateKey,
    eventDateStrHi,
    daysUntil: ingress.daysUntil,
    countdownHi: formatDaysCountdownHi(ingress.daysUntil),
    tone,
    toneLabelHi,
    specialMilestoneHi,
    houseFromRef,
    houseDomainHi,
    refBasisLabelHi,
    summaryHi,
    guidanceHi: meta.remedyHi,
  };
}

function getDashaTone(planet: DashaPlanetMeta): {
  tone: AstroAlertTone;
  toneLabelHi: string;
} {
  if (['jupiter', 'venus', 'mercury', 'moon'].includes(planet.key)) {
    return { tone: 'shubh', toneLabelHi: 'सौम्य व शुभ दशा' };
  }
  if (['saturn', 'rahu', 'ketu'].includes(planet.key)) {
    return { tone: 'sanyam', toneLabelHi: 'कर्म व साधना चरण' };
  }
  return { tone: 'madhyam', toneLabelHi: 'ऊर्जावान परिवर्तन' };
}

function scanDashaTransitions(
  dasha: VimshottariResult,
  baseDay: Date,
  includePratyantar: boolean
): AstroTransitionAlert[] {
  const alerts: AstroTransitionAlert[] = [];
  const baseMs = baseDay.getTime();

  // 1. Next Mahadasha transition
  const activeMahaIdx = dasha.mahadashas.findIndex(
    (m) =>
      m.planet.key === dasha.activeMahadasha.planet.key &&
      m.startDate.getTime() === dasha.activeMahadasha.startDate.getTime()
  );

  if (activeMahaIdx >= 0 && activeMahaIdx + 1 < dasha.mahadashas.length) {
    const nextMaha = dasha.mahadashas[activeMahaIdx + 1];
    const eventDay = startOfLocalDay(nextMaha.startDate);
    const daysUntil = Math.max(0, Math.round((eventDay.getTime() - baseMs) / MS_PER_DAY));
    const { tone, toneLabelHi } = getDashaTone(nextMaha.planet);
    const eventDateKey = toDateKey(eventDay);

    alerts.push({
      id: `dasha-maha-${nextMaha.planet.key}-${eventDateKey}`,
      kind: 'dasha',
      subKind: 'mahadasha',
      planetKey: nextMaha.planet.key,
      planetNameHi: nextMaha.planet.nameHi,
      planetSymbol: nextMaha.planet.symbol,
      titleHi: `महादशा परिवर्तन: ${dasha.activeMahadasha.planet.nameHi} → ${nextMaha.planet.nameHi}`,
      subtitleHi: `${nextMaha.planet.nameHi} महादशा (${nextMaha.durationYears.toFixed(0)} वर्ष) प्रारंभ`,
      fromLabelHi: `${dasha.activeMahadasha.planet.nameHi} महादशा`,
      toLabelHi: `${nextMaha.planet.nameHi} महादशा`,
      eventDate: eventDay,
      eventDateKey,
      eventDateStrHi: formatShortHindiDate(eventDay),
      daysUntil,
      countdownHi: formatDaysCountdownHi(daysUntil),
      tone,
      toneLabelHi,
      specialMilestoneHi: 'प्रमुख महादशा संधि',
      summaryHi: `${dasha.activeMahadasha.planet.nameHi} महादशा पूर्ण होकर ${nextMaha.planet.nameHi} महादशा प्रारंभ हो रही है। मुख्य विषय: ${nextMaha.planet.mahadashaThemeHi}।`,
      guidanceHi: nextMaha.planet.sadhanaUpayaHi,
    });
  }

  // 2. Next Antardasha transition
  const antars = dasha.activeMahadasha.antardashas;
  const activeAntarIdx = antars.findIndex(
    (a) =>
      a.planet.key === dasha.activeAntardasha.planet.key &&
      a.startDate.getTime() === dasha.activeAntardasha.startDate.getTime()
  );

  let nextAntarPlanet: DashaPlanetMeta | null = null;
  let nextAntarStart: Date | null = null;
  let parentMahaNameHi = dasha.activeMahadasha.planet.nameHi;

  if (activeAntarIdx >= 0 && activeAntarIdx + 1 < antars.length) {
    const nextAntar = antars[activeAntarIdx + 1];
    nextAntarPlanet = nextAntar.planet;
    nextAntarStart = nextAntar.startDate;
  } else if (activeMahaIdx >= 0 && activeMahaIdx + 1 < dasha.mahadashas.length) {
    const nextMaha = dasha.mahadashas[activeMahaIdx + 1];
    if (nextMaha.antardashas.length > 0) {
      nextAntarPlanet = nextMaha.antardashas[0].planet;
      nextAntarStart = nextMaha.antardashas[0].startDate;
      parentMahaNameHi = nextMaha.planet.nameHi;
    }
  }

  if (nextAntarPlanet && nextAntarStart) {
    const eventDay = startOfLocalDay(nextAntarStart);
    const daysUntil = Math.max(0, Math.round((eventDay.getTime() - baseMs) / MS_PER_DAY));
    const { tone, toneLabelHi } = getDashaTone(nextAntarPlanet);
    const eventDateKey = toDateKey(eventDay);

    alerts.push({
      id: `dasha-antar-${parentMahaNameHi}-${nextAntarPlanet.key}-${eventDateKey}`,
      kind: 'dasha',
      subKind: 'antardasha',
      planetKey: nextAntarPlanet.key,
      planetNameHi: nextAntarPlanet.nameHi,
      planetSymbol: nextAntarPlanet.symbol,
      titleHi: `अन्तर्दशा संधि: ${dasha.activeAntardasha.planet.nameHi} → ${nextAntarPlanet.nameHi}`,
      subtitleHi: `${parentMahaNameHi} महादशा में ${nextAntarPlanet.nameHi} अन्तर्दशा`,
      fromLabelHi: `${dasha.activeAntardasha.planet.nameHi} अन्तर्दशा`,
      toLabelHi: `${nextAntarPlanet.nameHi} अन्तर्दशा`,
      eventDate: eventDay,
      eventDateKey,
      eventDateStrHi: formatShortHindiDate(eventDay),
      daysUntil,
      countdownHi: formatDaysCountdownHi(daysUntil),
      tone,
      toneLabelHi,
      specialMilestoneHi: 'अन्तर्दशा परिवर्तन',
      summaryHi: `${parentMahaNameHi} महादशा के अंतर्गत ${nextAntarPlanet.nameHi} अन्तर्दशा आरंभ होने वाली है। ${nextAntarPlanet.antardashaNuanceHi}`,
      guidanceHi: nextAntarPlanet.sadhanaUpayaHi,
    });
  }

  // 3. Next Pratyantardasha transition (when user opts for full depth)
  if (includePratyantar) {
    const currentPratyantar = dasha.activePratyantardasha;
    const pratyantarEndDay = startOfLocalDay(currentPratyantar.endDate);
    const antarEndDay = startOfLocalDay(dasha.activeAntardasha.endDate);
    const endsWithAntar =
      Math.abs(pratyantarEndDay.getTime() - antarEndDay.getTime()) <= 2 * MS_PER_DAY;

    if (!endsWithAntar) {
      const curIdx = VIMSHOTTARI_PLANETS.findIndex(
        (p) => p.key === currentPratyantar.planet.key
      );
      const nextPratPlanet =
        VIMSHOTTARI_PLANETS[(curIdx + 1 + VIMSHOTTARI_PLANETS.length) % VIMSHOTTARI_PLANETS.length];
      const daysUntil = Math.max(
        0,
        Math.round((pratyantarEndDay.getTime() - baseMs) / MS_PER_DAY)
      );
      const { tone, toneLabelHi } = getDashaTone(nextPratPlanet);
      const eventDateKey = toDateKey(pratyantarEndDay);

      alerts.push({
        id: `dasha-pratyantar-${dasha.activeAntardasha.planet.key}-${nextPratPlanet.key}-${eventDateKey}`,
        kind: 'dasha',
        subKind: 'pratyantardasha',
        planetKey: nextPratPlanet.key,
        planetNameHi: nextPratPlanet.nameHi,
        planetSymbol: nextPratPlanet.symbol,
        titleHi: `प्रत्यन्तर्दशा परिवर्तन: ${currentPratyantar.planet.nameHi} → ${nextPratPlanet.nameHi}`,
        subtitleHi: `${dasha.activeMahadasha.planet.nameHi}–${dasha.activeAntardasha.planet.nameHi} में ${nextPratPlanet.nameHi} प्रत्यन्तर`,
        fromLabelHi: `${currentPratyantar.planet.nameHi} प्रत्यन्तर`,
        toLabelHi: `${nextPratPlanet.nameHi} प्रत्यन्तर`,
        eventDate: pratyantarEndDay,
        eventDateKey,
        eventDateStrHi: formatShortHindiDate(pratyantarEndDay),
        daysUntil,
        countdownHi: formatDaysCountdownHi(daysUntil),
        tone,
        toneLabelHi,
        specialMilestoneHi: 'सूक्ष्म दशा परिवर्तन',
        summaryHi: `${dasha.activeMahadasha.planet.nameHi}–${dasha.activeAntardasha.planet.nameHi} दशा में ${nextPratPlanet.nameHi} प्रत्यन्तर्दशा प्रारंभ हो रही है। ${nextPratPlanet.antardashaNuanceHi}`,
        guidanceHi: nextPratPlanet.sadhanaUpayaHi,
      });
    }
  }

  return alerts.sort((a, b) => a.daysUntil - b.daysUntil);
}

export function scanUpcomingAstroAlerts(
  options: AstroAlertScanOptions
): AstroAlertScanResult {
  const baseDay = startOfLocalDay(options.referenceDate);

  // Always compute preview candidates for both categories so preview & test triggers work cleanly
  const targetGocharKeys =
    options.gocharScope === 'all' ? ALL_GOCHAR_KEYS : MAJOR_GOCHAR_KEYS;

  const computedGochar: AstroTransitionAlert[] = [];
  for (const key of targetGocharKeys) {
    const ingress = findNextSignIngress(key, baseDay, options.city);
    if (ingress) {
      computedGochar.push(
        buildGocharAlert(key, ingress, options.kundali, options.gocharRefMode)
      );
    }
  }
  computedGochar.sort((a, b) => a.daysUntil - b.daysUntil);

  const computedDasha = scanDashaTransitions(
    options.dasha,
    baseDay,
    options.dashaDepth === 'all'
  );

  const gocharAlerts = options.includeGochar ? computedGochar : [];
  const dashaAlerts = options.includeDasha ? computedDasha : [];

  const allUpcoming = [...gocharAlerts, ...dashaAlerts].sort(
    (a, b) => a.daysUntil - b.daysUntil
  );

  const imminentAlerts = allUpcoming.filter(
    (alert) => alert.daysUntil >= 0 && alert.daysUntil <= options.leadDays
  );

  return {
    allUpcoming,
    gocharAlerts,
    dashaAlerts,
    imminentAlerts,
    nextGocharPreview: computedGochar[0] ?? null,
    nextDashaPreview: computedDasha[0] ?? null,
  };
}
