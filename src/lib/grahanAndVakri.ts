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

// Astronomically accurate 2025–2028 Solar & Lunar Eclipse catalog (NASA/JPL Five Millennium Canon UTC times)
const GRAHAN_CATALOG: GrahanRawEvent[] = [
  {
    id: 'cg-2025-09-07',
    kind: 'chandra',
    subTypeHi: 'खग्रास चन्द्र ग्रहण (पूर्ण)',
    subTypeEn: 'Total Lunar Eclipse',
    utcPeakIso: '2025-09-07T18:11:00Z',
    durationMinutes: 328,
    visibility: 'india-full',
    regionNoteHi: 'संपूर्ण भारत, एशिया, यूरोप एवं ऑस्ट्रेलिया में दृश्यमान',
    regionNoteEn: 'Fully visible across India, Asia, Europe & Australia',
  },
  {
    id: 'sg-2025-09-21',
    kind: 'surya',
    subTypeHi: 'खण्डग्रास सूर्य ग्रहण (आंशिक)',
    subTypeEn: 'Partial Solar Eclipse',
    utcPeakIso: '2025-09-21T19:41:00Z',
    durationMinutes: 264,
    visibility: 'outside-india',
    regionNoteHi: 'भारत में अदृश्य (न्यूज़ीलैंड व दक्षिणी प्रशांत क्षेत्र)',
    regionNoteEn: 'Not visible in India (New Zealand & South Pacific)',
  },
  {
    id: 'sg-2026-02-17',
    kind: 'surya',
    subTypeHi: 'कंकणाकृति सूर्य ग्रहण',
    subTypeEn: 'Annular Solar Eclipse',
    utcPeakIso: '2026-02-17T12:12:00Z',
    durationMinutes: 262,
    visibility: 'outside-india',
    regionNoteHi: 'भारत में अदृश्य (अंटार्कटिका व दक्षिणी अफ्रीका)',
    regionNoteEn: 'Not visible in India (Antarctica & Southern Africa)',
  },
  {
    id: 'cg-2026-03-03',
    kind: 'chandra',
    subTypeHi: 'खग्रास चन्द्र ग्रहण (ग्रस्तोदय)',
    subTypeEn: 'Total Lunar Eclipse',
    utcPeakIso: '2026-03-03T11:33:00Z',
    durationMinutes: 338,
    visibility: 'india-partial',
    regionNoteHi: 'भारत में चंद्रोदय के समय अंतिम चरण आंशिक दृश्यमान (पूर्वोत्तर व पूर्व भारत स्पष्ट)',
    regionNoteEn: 'Visible at moonrise in India (closing phases; clear in East/NE India)',
  },
  {
    id: 'sg-2026-08-12',
    kind: 'surya',
    subTypeHi: 'खग्रास सूर्य ग्रहण (पूर्ण)',
    subTypeEn: 'Total Solar Eclipse',
    utcPeakIso: '2026-08-12T17:46:00Z',
    durationMinutes: 258,
    visibility: 'outside-india',
    regionNoteHi: 'भारत में अदृश्य (आर्कटिक, ग्रीनलैंड, आइसलैंड व स्पेन)',
    regionNoteEn: 'Not visible in India (Greenland, Iceland, Spain & Europe)',
  },
  {
    id: 'cg-2026-08-28',
    kind: 'chandra',
    subTypeHi: 'खण्डग्रास चन्द्र ग्रहण (आंशिक)',
    subTypeEn: 'Partial Lunar Eclipse',
    utcPeakIso: '2026-08-28T04:13:00Z',
    durationMinutes: 204,
    visibility: 'outside-india',
    regionNoteHi: 'भारत में अदृश्य (अमेरिका, यूरोप व अफ्रीका)',
    regionNoteEn: 'Not visible in India (Americas, Europe & Africa)',
  },
  {
    id: 'sg-2027-02-06',
    kind: 'surya',
    subTypeHi: 'कंकणाकृति सूर्य ग्रहण',
    subTypeEn: 'Annular Solar Eclipse',
    utcPeakIso: '2027-02-06T16:00:00Z',
    durationMinutes: 300,
    visibility: 'outside-india',
    regionNoteHi: 'भारत में अदृश्य (दक्षिण अमेरिका व अटलांटिक)',
    regionNoteEn: 'Not visible in India (South America & Atlantic)',
  },
  {
    id: 'cg-2027-02-20',
    kind: 'chandra',
    subTypeHi: 'मान्द्य चन्द्र ग्रहण (उपच्छाया)',
    subTypeEn: 'Penumbral Lunar Eclipse',
    utcPeakIso: '2027-02-20T23:12:00Z',
    durationMinutes: 240,
    visibility: 'india-full',
    regionNoteHi: 'भारत, एशिया व यूरोप में उपच्छाया दृश्यमान (शास्त्रीय सूतक मान्य नहीं)',
    regionNoteEn: 'Penumbral phase visible across India & Asia (minor astronomical shadow)',
  },
  {
    id: 'sg-2027-08-02',
    kind: 'surya',
    subTypeHi: 'खग्रास सूर्य ग्रहण (पूर्ण)',
    subTypeEn: 'Total Solar Eclipse',
    utcPeakIso: '2027-08-02T10:07:00Z',
    durationMinutes: 306,
    visibility: 'india-partial',
    regionNoteHi: 'दक्षिण-पश्चिम भारत में आंशिक रूप से दृश्यमान (मुख्य पथ अरब-मिस्र)',
    regionNoteEn: 'Partially visible in Western/Southern India (totality across North Africa & Arabia)',
  },
  {
    id: 'cg-2028-01-12',
    kind: 'chandra',
    subTypeHi: 'खण्डग्रास चन्द्र ग्रहण',
    subTypeEn: 'Partial Lunar Eclipse',
    utcPeakIso: '2028-01-12T04:13:00Z',
    durationMinutes: 156,
    visibility: 'outside-india',
    regionNoteHi: 'भारत में अदृश्य (अमेरिका व पश्चिमी यूरोप)',
    regionNoteEn: 'Not visible in India (Americas & Western Europe)',
  },
  {
    id: 'cg-2028-07-06',
    kind: 'chandra',
    subTypeHi: 'खण्डग्रास चन्द्र ग्रहण',
    subTypeEn: 'Partial Lunar Eclipse',
    utcPeakIso: '2028-07-06T18:19:00Z',
    durationMinutes: 222,
    visibility: 'india-full',
    regionNoteHi: 'संपूर्ण भारत एवं एशिया में दृश्यमान',
    regionNoteEn: 'Visible across India, Asia, Africa & Australia',
  },
  {
    id: 'sg-2028-07-22',
    kind: 'surya',
    subTypeHi: 'खग्रास सूर्य ग्रहण',
    subTypeEn: 'Total Solar Eclipse',
    utcPeakIso: '2028-07-22T02:56:00Z',
    durationMinutes: 280,
    visibility: 'outside-india',
    regionNoteHi: 'भारत में अदृश्य (ऑस्ट्रेलिया व न्यूज़ीलैंड)',
    regionNoteEn: 'Not visible in India (Australia & New Zealand)',
  },
];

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

  return GRAHAN_CATALOG.map((item) => {
    const peakDate = new Date(item.utcPeakIso);
    const tzOffset = cityAtUtc(city, peakDate.getTime()).tzOffset ?? 5.5;
    const halfDurMs = (item.durationMinutes / 2) * 60000;
    const sparshDate = new Date(peakDate.getTime() - halfDurMs);
    const mokshaDate = new Date(peakDate.getTime() + halfDurMs);

    const isPenumbral = item.id === 'cg-2027-02-20';
    const sutakApplicable =
      item.visibility !== 'outside-india' && !isPenumbral;
    const sutakHours = item.kind === 'surya' ? 12 : 9;
    const sutakStartDate = new Date(
      sparshDate.getTime() - sutakHours * 3600000
    );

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
      sparshLocalStr: getTimeOnlyInCityOffset(sparshDate, tzOffset),
      madhyaLocalStr: getTimeOnlyInCityOffset(peakDate, tzOffset),
      mokshaLocalStr: getTimeOnlyInCityOffset(mokshaDate, tzOffset),
      sutakStartLocalStr: sutakApplicable
        ? formatUtcInCityOffset(sutakStartDate, tzOffset)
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

        const isCurrentlyActive = sSample.offset <= 0 && eSample.offset >= 0;
        const isUpcoming = eSample.offset >= 0;

        if (isUpcoming && midPlanet) {
          const durationDays = Math.max(
            3,
            eSample.offset - sSample.offset + STEP
          );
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
            startDate: sSample.date,
            endDate: eSample.date,
            durationDays,
            daysUntilStart: sSample.offset,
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
