import * as Astronomy from 'astronomy-engine';
import { getPlanetApparentTropicalLon } from './highPrecisionEphemeris';
import { cityAtUtc } from './cityTime';
import { attachGrahanPlain, attachVakriPlain, type PlainReading, withPlain } from './plainReading';
import { CityLocation } from '../data/indianCities';
import {
  KundaliData,
  PlanetKey,
  RASHI_NAMES_HI,
  calculateVedicKundali,
} from './vedicKundali';
import { RASHI_NAMES_EN } from './observatory3d';

export type GrahanKind = 'surya' | 'chandra';
export type GrahanVisibilityRegion = 'india-full' | 'india-partial' | 'outside-india';

export interface GrahanRawEvent {
  id: string;
  kind: GrahanKind;
  subTypeHi: string;
  subTypeEn: string;
  utcPeakIso: string; // ISO UTC peak moment
  durationMinutes: number;
  visibility: GrahanVisibilityRegion;
  regionNoteHi: string;
  regionNoteEn: string;
}

export interface EvaluatedGrahanEvent extends GrahanRawEvent {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  peakDate: Date;
  sparshLocalStr: string;
  madhyaLocalStr: string;
  mokshaLocalStr: string;
  sutakStartLocalStr: string | null;
  sutakApplicable: boolean;
  dateFormattedHi: string;
  dateFormattedEn: string;
  daysUntil: number;
  rashiIndex: number;
  rashiNameHi: string;
  rashiNameEn: string;
  nakshatraNameHi: string;
  natalHouseFromMoon: number;
  personalTone: 'shubh' | 'madhyam' | 'sanyam';
  personalLabelHi: string;
  personalLabelEn: string;
  personalGuidanceHi: string;
  personalGuidanceEn: string;
  mantraHi: string;
}

export interface VakriRetrogradeWindow {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  planetKey: PlanetKey;
  planetNameHi: string;
  planetNameEn: string;
  symbol: string;
  isCurrentlyActive: boolean;
  startDate: Date;
  endDate: Date;
  durationDays: number;
  daysUntilStart: number;
  rashiIndex: number;
  rashiNameHi: string;
  rashiNameEn: string;
  nakshatraNameHi: string;
  natalHouseFromLagna: number;
  natalHouseFromMoon: number;
  guidanceHi: string;
  guidanceEn: string;
}

const LUNAR_NAME: Record<string, [string, string]> = {
  total: ['खग्रास चन्द्र ग्रहण (पूर्ण)', 'Total Lunar Eclipse'],
  partial: ['खण्डग्रास चन्द्र ग्रहण (आंशिक)', 'Partial Lunar Eclipse'],
  penumbral: ['मान्द्य चन्द्र ग्रहण (उपच्छाया)', 'Penumbral Lunar Eclipse'],
};
const SOLAR_NAME: Record<string, [string, string]> = {
  total: ['खग्रास सूर्य ग्रहण (पूर्ण)', 'Total Solar Eclipse'],
  annular: ['कंकणाकृति सूर्य ग्रहण', 'Annular Solar Eclipse'],
  partial: ['खण्डग्रास सूर्य ग्रहण (आंशिक)', 'Partial Solar Eclipse'],
};

interface ComputedGrahan extends GrahanRawEvent {
  sparsh: Date | null;
  moksha: Date | null;
  isPenumbral: boolean;
}

/**
 * ग्रहण हाथ से लिखी सूची से नहीं, सीधे गणना से (astronomy-engine): इस साल से अगले तीन साल तक।
 * स्पर्श, मोक्ष और दिखना आपके चुने हुए शहर के लिए निकलता है।
 */
function computeGrahans(referenceDate: Date, city: CityLocation): ComputedGrahan[] {
  const observer = new Astronomy.Observer(city.lat, city.lon, 0);
  const from = new Date(Date.UTC(referenceDate.getFullYear(), 0, 1));
  const to = Date.UTC(referenceDate.getFullYear() + 3, 0, 1);
  const out: ComputedGrahan[] = [];
  const altitude = (body: Astronomy.Body, at: Date) => {
    const eq = Astronomy.Equator(body, at, observer, true, true);
    return Astronomy.Horizon(at, observer, eq.ra, eq.dec, 'normal').altitude;
  };
  const note = (v: GrahanVisibilityRegion): [string, string] =>
    v === 'india-full'
      ? [`${city.nameHi} में पूरा ग्रहण दिखेगा`, `Fully visible in ${city.nameEn}`]
      : v === 'india-partial'
        ? [`${city.nameHi} में ग्रहण का कुछ हिस्सा दिखेगा`, `Partly visible in ${city.nameEn}`]
        : [`${city.nameHi} में नहीं दिखेगा`, `Not visible in ${city.nameEn}`];
  const push = (kind: GrahanKind, name: [string, string], peak: Date, sparsh: Date | null, moksha: Date | null, isPenumbral: boolean) => {
    let visibility: GrahanVisibilityRegion = 'outside-india';
    if (sparsh && moksha) {
      const body = kind === 'surya' ? Astronomy.Body.Sun : Astronomy.Body.Moon;
      let up = 0;
      for (let i = 0; i <= 24; i++) {
        if (altitude(body, new Date(sparsh.getTime() + ((moksha.getTime() - sparsh.getTime()) * i) / 24)) > 0) up++;
      }
      visibility = up === 25 ? 'india-full' : up > 0 ? 'india-partial' : 'outside-india';
    }
    const [regionNoteHi, regionNoteEn] = note(visibility);
    out.push({
      id: `${kind === 'surya' ? 'sg' : 'cg'}-${peak.toISOString().slice(0, 10)}`,
      kind,
      subTypeHi: name[0],
      subTypeEn: name[1],
      utcPeakIso: peak.toISOString(),
      durationMinutes: sparsh && moksha ? Math.round((moksha.getTime() - sparsh.getTime()) / 60000) : 0,
      visibility,
      regionNoteHi,
      regionNoteEn,
      sparsh,
      moksha,
      isPenumbral,
    });
  };

  for (let e = Astronomy.SearchLunarEclipse(from); e.peak.date.getTime() < to; e = Astronomy.NextLunarEclipse(e.peak)) {
    const isPenumbral = e.kind === 'penumbral';
    const half = (isPenumbral ? e.sd_penum : e.sd_partial) * 60000;
    const at = e.peak.date.getTime();
    push('chandra', LUNAR_NAME[e.kind] ?? LUNAR_NAME.partial, e.peak.date, new Date(at - half), new Date(at + half), isPenumbral);
  }
  for (let g = Astronomy.SearchGlobalSolarEclipse(from); g.peak.date.getTime() < to; g = Astronomy.NextGlobalSolarEclipse(g.peak)) {
    const local = Astronomy.SearchLocalSolarEclipse(new Date(g.peak.date.getTime() - 86400000), observer);
    const here = Math.abs(local.peak.time.date.getTime() - g.peak.date.getTime()) < 12 * 3600000;
    push(
      'surya',
      SOLAR_NAME[g.kind] ?? SOLAR_NAME.partial,
      here ? local.peak.time.date : g.peak.date,
      here ? local.partial_begin.time.date : null,
      here ? local.partial_end.time.date : null,
      false
    );
  }
  return out.sort((a, b) => a.utcPeakIso.localeCompare(b.utcPeakIso));
}

function formatUtcInCityOffset(utcDate: Date, tzOffsetHours: number): string {
  const shifted = new Date(utcDate.getTime() + tzOffsetHours * 3600000);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  const day = shifted.getUTCDate();
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${day} ${monthNames[shifted.getUTCMonth()]} · ${hh}:${mm}`;
}

function getTimeOnlyInCityOffset(utcDate: Date, tzOffsetHours: number): string {
  const shifted = new Date(utcDate.getTime() + tzOffsetHours * 3600000);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function evaluateGrahanCatalogCore(
  referenceDate: Date,
  city: CityLocation,
  natalKundali: KundaliData
): EvaluatedGrahanEvent[] {
  const natalMoonRashi =
    natalKundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 0;

  return computeGrahans(referenceDate, city).map(({ sparsh, moksha, isPenumbral, ...item }) => {
    const peakDate = new Date(item.utcPeakIso);
    const tzOffset = cityAtUtc(city, peakDate.getTime()).tzOffset ?? 5.5;
    const sutakApplicable = item.visibility !== 'outside-india' && !isPenumbral && sparsh !== null;
    const sutakHours = item.kind === 'surya' ? 12 : 9;

    const localRef = new Date(peakDate.getTime() + tzOffset * 3600000);
    const y = localRef.getUTCFullYear();
    const m = String(localRef.getUTCMonth() + 1).padStart(2, '0');
    const d = String(localRef.getUTCDate()).padStart(2, '0');
    const hh = String(localRef.getUTCHours()).padStart(2, '0');
    const mm = String(localRef.getUTCMinutes()).padStart(2, '0');

    const chartAtEclipse = calculateVedicKundali({
      name: 'Grahan',
      birthDateStr: `${y}-${m}-${d}`,
      birthTimeStr: `${hh}:${mm}`,
      city,
    });
    const keyPlanet = chartAtEclipse.planets.find(
      (p) => p.key === (item.kind === 'surya' ? 'sun' : 'moon')
    );
    const rashiIndex = keyPlanet?.rashiIndex ?? 0;
    const nakshatraNameHi = keyPlanet?.nakshatraNameHi ?? '';

    const houseFromMoon = ((rashiIndex - natalMoonRashi + 12) % 12) + 1;

    // Classical Grahan Phal from Janma Rashi: 3, 6, 10, 11 = Shubh; 2, 5, 7, 9 = Madhyam; 1, 4, 8, 12 = Sanyam/Kashtakari
    let personalTone: 'shubh' | 'madhyam' | 'sanyam' = 'madhyam';
    if ([3, 6, 10, 11].includes(houseFromMoon)) {
      personalTone = 'shubh';
    } else if ([1, 4, 8, 12].includes(houseFromMoon)) {
      personalTone = 'sanyam';
    }

    const daysUntil = Math.round(
      (peakDate.getTime() - referenceDate.getTime()) / 86400000
    );

    const dateFormattedHi = peakDate.toLocaleDateString('hi-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const dateFormattedEn = peakDate.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const personalLabelHi =
      personalTone === 'shubh'
        ? `आपकी राशि से ${houseFromMoon}वां भाव · शुभ फल`
        : personalTone === 'madhyam'
          ? `आपकी राशि से ${houseFromMoon}वां भाव · मध्यम फल`
          : `आपकी राशि से ${houseFromMoon}वां भाव · संयम व जप आवश्यक`;

    const personalLabelEn =
      personalTone === 'shubh'
        ? `House ${houseFromMoon} from Moon · Favorable`
        : personalTone === 'madhyam'
          ? `House ${houseFromMoon} from Moon · Neutral`
          : `House ${houseFromMoon} from Moon · Mindful Caution`;

    const personalGuidanceHi =
      personalTone === 'shubh'
        ? 'यह ग्रहण आपकी जन्म राशि के लिए लाभ व प्रगति का सूचक है; ग्रहण काल में इष्ट मंत्र स्मरण विशेष सिद्धि देगा।'
        : personalTone === 'madhyam'
          ? 'मिश्रित परिणाम रहेंगे—महत्वपूर्ण निर्णयों को ग्रहण समाप्त होने के पश्चात लेना उत्तम रहेगा।'
          : 'चूंकि यह ग्रहण आपकी चन्द्र राशि के संवेदनशील भाव (1/4/8/12) में घटित हो रहा है, अतः सीधे दर्शन से बचें, शांत रहें और ग्रहण के बाद स्नान व अन्न दान करें।';

    const personalGuidanceEn =
      personalTone === 'shubh'
        ? 'Occurs in an upachaya house from your Moon sign—favorable for spiritual clarity, mantra chanting, and fresh resolve.'
        : personalTone === 'madhyam'
          ? 'Balanced impact on your Moon chart—pause non-essential decisions until eclipse completion.'
          : 'Occurs across a sensitive axis from your Moon sign—prefer quiet meditation, rest, and charity afterward.';

    return {
      ...item,
      peakDate,
      sparshLocalStr: sparsh ? getTimeOnlyInCityOffset(sparsh, tzOffset) : '—',
      madhyaLocalStr: getTimeOnlyInCityOffset(peakDate, tzOffset),
      mokshaLocalStr: moksha ? getTimeOnlyInCityOffset(moksha, tzOffset) : '—',
      sutakStartLocalStr:
        sutakApplicable && sparsh
          ? formatUtcInCityOffset(new Date(sparsh.getTime() - sutakHours * 3600000), tzOffset)
          : null,
      sutakApplicable,
      dateFormattedHi,
      dateFormattedEn,
      daysUntil,
      rashiIndex,
      rashiNameHi: RASHI_NAMES_HI[rashiIndex],
      rashiNameEn: RASHI_NAMES_EN[rashiIndex],
      nakshatraNameHi,
      natalHouseFromMoon: houseFromMoon,
      personalTone,
      personalLabelHi,
      personalLabelEn,
      personalGuidanceHi,
      personalGuidanceEn,
      mantraHi:
        item.kind === 'surya'
          ? 'ॐ घृणि सूर्याय नमः · आदित्य हृदय स्तोत्र'
          : 'ॐ नमः शिवाय · महामृत्युंजय मंत्र',
    };
  });
}

const VAKRI_TRACKED_PLANETS: {
  key: PlanetKey;
  nameHi: string;
  nameEn: string;
  symbol: string;
  guidanceHi: string;
  guidanceEn: string;
}[] = [
  {
    key: 'mercury',
    nameHi: 'बुध',
    nameEn: 'Mercury',
    symbol: '☿',
    guidanceHi:
      'अनुबंध, यात्रा टिकट, डिजिटल डेटा बैकअप और संवाद में दोहराव/पुनरीक्षण आवश्यक होता है।',
    guidanceEn:
      'Double-check contracts, travel schedules, digital backups, and clear communication.',
  },
  {
    key: 'venus',
    nameHi: 'शुक्र',
    nameEn: 'Venus',
    symbol: '♀',
    guidanceHi:
      'संबंधों, कलात्मक प्रोजेक्ट और वित्तीय खर्चों के पुनः मूल्यांकन का समय—आवेगपूर्ण खरीदारी टालें।',
    guidanceEn:
      'Time to revisit relationship values and creative priorities; delay impulse luxury buys.',
  },
  {
    key: 'mars',
    nameHi: 'मंगल',
    nameEn: 'Mars',
    symbol: '♂',
    guidanceHi:
      'अंदरूनी ऊर्जा व धैर्य की परीक्षा—अधूरे कार्यों को पूरा करने पर ध्यान दें, विवादों से बचें।',
    guidanceEn:
      'Redirect drive toward finishing pending work rather than forcing new confrontations.',
  },
  {
    key: 'jupiter',
    nameHi: 'बृहस्पति',
    nameEn: 'Jupiter',
    symbol: '♃',
    guidanceHi:
      'गहन स्वाध्याय, गुरु-उपदेश के मनन और पुरानी योजनाओं को परिपक्व करने का उत्तम काल।',
    guidanceEn:
      'Ideal window for deep study, revisiting wisdom, and refining long-term growth plans.',
  },
  {
    key: 'saturn',
    nameHi: 'शनि',
    nameEn: 'Saturn',
    symbol: '♄',
    guidanceHi:
      'कर्म-संशोधन, अनुशासन और जीवन की आधारशिला को मजबूत करने का समय—धीमी प्रगति स्थायी होगी।',
    guidanceEn:
      'Audit commitments and strengthen foundational structures; steady patience pays off.',
  },
];

function computeChartForOffsetDays(
  baseDate: Date,
  offsetDays: number,
  city: CityLocation
): KundaliData {
  const d = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + offsetDays
  );
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return calculateVedicKundali({
    name: 'Scan',
    birthDateStr: `${y}-${m}-${day}`,
    birthTimeStr: '12:00',
    city,
  });
}

/** वक्री ग्रह `insideMs` पर उल्टा चल रहा है; उस ओर (dir) वह पल जहाँ उसकी चाल पलटती है */
function stationNear(key: PlanetKey, insideMs: number, dir: 1 | -1): Date {
  const H = 6 * 3600000;
  const retro = (ms: number) => {
    const lon = (t: number) => getPlanetApparentTropicalLon(key as Parameters<typeof getPlanetApparentTropicalLon>[0], t / 86400000 + 2440587.5);
    return ((lon(ms + H) - lon(ms - H) + 540) % 360) - 180 < 0;
  };
  const DAY = 86400000;
  let inside = insideMs;
  for (let i = 0; i < 6 && !retro(inside); i++) inside -= dir * DAY; // नमूना किनारे पर हो तो थोड़ा भीतर
  let outside = inside + dir * DAY;
  for (let i = 0; i < 200 && retro(outside); i++) {
    inside = outside;
    outside += dir * DAY;
  }
  while (Math.abs(outside - inside) > 10 * 60000) {
    const mid = (inside + outside) / 2;
    if (retro(mid)) inside = mid;
    else outside = mid;
  }
  return new Date((inside + outside) / 2);
}

function scanVakriRetrogradeWindowsCore(
  referenceDate: Date,
  city: CityLocation,
  natalKundali: KundaliData
): VakriRetrogradeWindow[] {
  const natalMoonRashi =
    natalKundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 0;

  // Sample from -60 days to +365 days in 3-day increments (~142 lightweight calls)
  const STEP = 3;
  const START_OFFSET = -60;
  const END_OFFSET = 365;
  const samples: {
    offset: number;
    date: Date;
    chart: KundaliData;
  }[] = [];

  for (let off = START_OFFSET; off <= END_OFFSET; off += STEP) {
    const dt = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() + off
    );
    samples.push({
      offset: off,
      date: dt,
      chart: computeChartForOffsetDays(referenceDate, off, city),
    });
  }

  const dayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  ).getTime();

  const windows: VakriRetrogradeWindow[] = [];

  for (const spec of VAKRI_TRACKED_PLANETS) {
    let inRetro = false;
    let startIdx = -1;

    for (let i = 0; i < samples.length; i++) {
      const p = samples[i].chart.planets.find((pl) => pl.key === spec.key);
      const isR = Boolean(p?.isRetrograde);

      if (isR && !inRetro) {
        inRetro = true;
        startIdx = i;
      } else if ((!isR || i === samples.length - 1) && inRetro) {
        const endIdx = isR ? i : i - 1;
        const sSample = samples[startIdx];
        const eSample = samples[endIdx];
        const midSample = samples[Math.floor((startIdx + endIdx) / 2)];
        const midPlanet = midSample.chart.planets.find(
          (pl) => pl.key === spec.key
        );

        const startDate = stationNear(spec.key, sSample.date.getTime(), -1);
        const endDate = stationNear(spec.key, eSample.date.getTime(), 1);
        const isUpcoming = endDate.getTime() >= dayStart;
        const isCurrentlyActive = startDate.getTime() < dayStart + 86400000 && isUpcoming;
        const daysUntilStart = Math.floor((startDate.getTime() - dayStart) / 86400000);

        if (isUpcoming && midPlanet) {
          const durationDays = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 86400000));
          const natalHouseFromLagna =
            ((midPlanet.rashiIndex - natalKundali.lagnaRashiIndex + 12) % 12) + 1;
          const natalHouseFromMoon =
            ((midPlanet.rashiIndex - natalMoonRashi + 12) % 12) + 1;

          windows.push({
            id: `${spec.key}-${sSample.offset}`,
            planetKey: spec.key,
            planetNameHi: spec.nameHi,
            planetNameEn: spec.nameEn,
            symbol: spec.symbol,
            isCurrentlyActive,
            startDate,
            endDate,
            durationDays,
            daysUntilStart,
            rashiIndex: midPlanet.rashiIndex,
            rashiNameHi: midPlanet.rashiNameHi,
            rashiNameEn: RASHI_NAMES_EN[midPlanet.rashiIndex],
            nakshatraNameHi: midPlanet.nakshatraNameHi,
            natalHouseFromLagna,
            natalHouseFromMoon,
            guidanceHi: spec.guidanceHi,
            guidanceEn: spec.guidanceEn,
          });
        }
        inRetro = false;
        startIdx = -1;
      }
    }
  }

  windows.sort((a, b) => {
    if (a.isCurrentlyActive !== b.isCurrentlyActive) {
      return a.isCurrentlyActive ? -1 : 1;
    }
    return a.daysUntilStart - b.daysUntilStart;
  });

  return windows;
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function evaluateGrahanCatalog(
  ...args: Parameters<typeof evaluateGrahanCatalogCore>
): ReturnType<typeof evaluateGrahanCatalogCore> {
  return withPlain(attachGrahanPlain, evaluateGrahanCatalogCore(...args));
}

export function scanVakriRetrogradeWindows(
  ...args: Parameters<typeof scanVakriRetrogradeWindowsCore>
): ReturnType<typeof scanVakriRetrogradeWindowsCore> {
  return withPlain(attachVakriPlain, scanVakriRetrogradeWindowsCore(...args));
}
