/**
 * Extended Archival A4 PDF Page Renderers & Shared Report Metadata
 * for the Complete 11-Page Printable & Exportable Kundali Analysis Dossier.
 *
 * Covers:
 * - Page 2: Divisional Charts (D10 Dashamsha, Bhava Chalit, D2 Hora, D7 Saptamsha),
 *           Jaimini 7-Charakarakas & Ishta Devata, and Panchatatva / Triguna Balance.
 * - Page 7: Complete 120-Year Vimshottari Mahadasha Schedule, Active Antardasha &
 *           Pratyantardasha Spotlight, Current 9 Antardashas & Upcoming 24-Month Sandhi Transitions.
 * - Page 8: Major Life Turning Points Timeline, Spouse & Marriage Partner Profile (7th + DK + D9),
 *           and Classical Sensitivity Guardrails.
 * - Page 10: Complete Lal Kitab Analysis, Running-Age Varshaphal Rotation, 35-Year Cycle,
 *            Teva & Sleeping Planets, 9 Extended Karmic Rins, Do-Not-Donate Caution Table & Layman Story.
 * - Shared Lagna-safe Gemstone (Ratna) & Rudraksha prescription helper.
 */

import { AshtakavargaReport } from './ashtakavarga';
import {
  LagnaFunctionalAnalysis,
  RASHI_LORD_KEY,
  SevenGrahaKey,
} from './advancedParashariEngine';
import { buildUpcomingTransitionsCalendar } from './dashaTransitionEngine';
import {
  calculateElementAndGunaBalance,
  calculateJaiminiProfile,
  RASHI_NAMES_EN,
} from './kundaliDeepSuiteEngine';
import {
  CONTENT_W,
  drawNorthIndianChart,
  drawRoundedRect,
  drawSouthIndianChart,
  drawWrappedText,
  FONT_DISPLAY,
  FONT_MONO,
  FONT_SANS,
  KundaliExportChartStyle,
  MARGIN_X,
  PAGE_H,
  PAGE_W,
} from './kundaliReportExporter';
import {
  buildLalKitabDeepSuite,
  PLANET_NAMES_EN,
} from './lalKitabDeepEngine';
import { generateLifeEventsPrediction } from './lifeEventsPrediction';
import { computeVargaChart } from './vargaAndChalit';
import { KundaliData, PlanetKey, RASHI_NAMES_HI } from './vedicKundali';
import { VimshottariResult } from './vimshottariDasha';

export type KundaliReportPageId =
  | 'charts'
  | 'vargaJaimini'
  | 'shadbala'
  | 'planets'
  | 'houses'
  | 'domainsYogasDoshas'
  | 'dashaTransitions'
  | 'lifeEventsSpouse'
  | 'precautionsGemsUpaay'
  | 'lalKitab'
  | 'plainSummary';

export interface KundaliReportPageMeta {
  id: KundaliReportPageId;
  order: number;
  shortEn: string;
  shortHi: string;
  titleEn: string;
  titleHi: string;
  coreIncluded: boolean;
}

export const KUNDALI_REPORT_PAGES: KundaliReportPageMeta[] = [
  {
    id: 'charts',
    order: 1,
    shortEn: 'P1 Charts',
    shortHi: '१ चक्र व ग्रह',
    titleEn: 'Birth Charts (D1/D9), Avakahada & Navagraha',
    titleHi: 'लग्न (D1), नवांश (D9), अवकाहड़ा व नवग्रह',
    coreIncluded: true,
  },
  {
    id: 'vargaJaimini',
    order: 2,
    shortEn: 'P2 Varga & Jaimini',
    shortHi: '२ वर्ग व जैमिनी',
    titleEn: 'Divisional Charts (D10/Chalit/D2/D7), Jaimini & Elements',
    titleHi: 'वर्ग कुंडली (D10/चलित/D2/D7), जैमिनी व तत्व संतुलन',
    coreIncluded: false,
  },
  {
    id: 'shadbala',
    order: 3,
    shortEn: 'P3 Shadbala & SAV',
    shortHi: '३ षड्बल व SAV',
    titleEn: 'Planetary Strength (Shadbala, SAV 337) & Birth Nakshatra',
    titleHi: 'ग्रह-बल (षड्बल व सर्वाष्टकवर्ग) एवं जन्म नक्षत्र',
    coreIncluded: true,
  },
  {
    id: 'planets',
    order: 4,
    shortEn: 'P4 9 Planets',
    shortHi: '४ नवग्रह फल',
    titleEn: 'All 9 Planets — Everyday Effect, Pros, Cons & Upaay',
    titleHi: 'सभी ९ ग्रह — व्यावहारिक प्रभाव, लाभ, सावधानी व उपाय',
    coreIncluded: false,
  },
  {
    id: 'houses',
    order: 5,
    shortEn: 'P5 12 Houses',
    shortHi: '५ १२ भाव',
    titleEn: 'All 12 Houses (Bhaav & Bhavesh) Life Blueprint',
    titleHi: 'संपूर्ण १२ भाव व भावेश जीवन मानचित्र',
    coreIncluded: false,
  },
  {
    id: 'domainsYogasDoshas',
    order: 6,
    shortEn: 'P6 Life, Yogas & Doshas',
    shortHi: '६ योग, दोष व क्षेत्र',
    titleEn: '6 Life Domains, Auspicious Yogas, 6-Dosha Audit & Drishti',
    titleHi: '६ जीवन क्षेत्र, शुभ योग, ६-दोष परीक्षण एवं ग्रह दृष्टि',
    coreIncluded: true,
  },
  {
    id: 'dashaTransitions',
    order: 7,
    shortEn: 'P7 Dasha & Sandhi',
    shortHi: '७ १२०-वर्ष दशा',
    titleEn: '120-Year Vimshottari Dasha, Antardasha & Sandhi Remedies',
    titleHi: '१२० वर्षीय विंशोत्तरी दशा, अन्तर्दशा व संधि उपाय',
    coreIncluded: true,
  },
  {
    id: 'lifeEventsSpouse',
    order: 8,
    shortEn: 'P8 Life & Spouse',
    shortHi: '८ जीवन व विवाह',
    titleEn: 'Life Turning Points, Spouse Profile & Classical Checks',
    titleHi: 'जीवन के प्रमुख मोड़, जीवनसाथी विश्लेषण व संवेदनशील योग',
    coreIncluded: false,
  },
  {
    id: 'precautionsGemsUpaay',
    order: 9,
    shortEn: 'P9 Gems & Upaay',
    shortHi: '९ रत्न व उपाय',
    titleEn: 'Precautions, 12-Month Roadmap, Gemstones & 7-Day Upaay',
    titleHi: 'सावधानियाँ, १२-माह अवसर, रत्न-रुद्राक्ष व ७-दिवसीय उपाय',
    coreIncluded: true,
  },
  {
    id: 'lalKitab',
    order: 10,
    shortEn: 'P10 Lal Kitab',
    shortHi: '१० लाल किताब',
    titleEn: 'Lal Kitab Analysis, Annual Varshaphal, Rins & Layman Guide',
    titleHi: 'लाल किताब विश्लेषण, वर्षफल, कर्मिक ऋण एवं सरल जीवन उपाय',
    coreIncluded: true,
  },
  {
    id: 'plainSummary',
    order: 11,
    shortEn: 'P11 Simple Words',
    shortHi: '११ आसान भाषा',
    titleEn: 'The Whole Report in Simple Words',
    titleHi: 'पूरी रिपोर्ट आसान भाषा में',
    coreIncluded: true,
  },
];

export const ALL_KUNDALI_REPORT_PAGE_IDS: KundaliReportPageId[] =
  KUNDALI_REPORT_PAGES.map((p) => p.id);

export interface PersonalizedGemstoneSlot {
  roleEn: string;
  roleHi: string;
  planetKey: SevenGrahaKey;
  planetEn: string;
  planetHi: string;
  gemEn: string;
  gemHi: string;
  metalEn: string;
  metalHi: string;
  fingerEn: string;
  fingerHi: string;
  dayEn: string;
  dayHi: string;
  rudrakshaEn: string;
  rudrakshaHi: string;
  tone: 'benefic' | 'avoid';
}

const PLANET_RATNA_MAP: Record<
  SevenGrahaKey,
  {
    planetEn: string;
    planetHi: string;
    gemEn: string;
    gemHi: string;
    metalEn: string;
    metalHi: string;
    fingerEn: string;
    fingerHi: string;
    dayEn: string;
    dayHi: string;
    rudrakshaEn: string;
    rudrakshaHi: string;
  }
> = {
  sun: {
    planetEn: 'Sun',
    planetHi: 'सूर्य',
    gemEn: 'Ruby (Manikya)',
    gemHi: 'माणिक्य (Ruby)',
    metalEn: 'Gold / Copper',
    metalHi: 'स्वर्ण / तांबा',
    fingerEn: 'Ring Finger',
    fingerHi: 'अनामिका अंगुली',
    dayEn: 'Sunday AM',
    dayHi: 'रविवार प्रातः',
    rudrakshaEn: '1 or 12 Mukhi',
    rudrakshaHi: '१ या १२ मुखी',
  },
  moon: {
    planetEn: 'Moon',
    planetHi: 'चन्द्र',
    gemEn: 'Natural Pearl (Moti)',
    gemHi: 'मोती (Pearl)',
    metalEn: 'Silver',
    metalHi: 'चांदी',
    fingerEn: 'Little Finger',
    fingerHi: 'कनिष्ठिका अंगुली',
    dayEn: 'Monday AM',
    dayHi: 'सोमवार प्रातः',
    rudrakshaEn: '2 Mukhi',
    rudrakshaHi: '२ मुखी',
  },
  mars: {
    planetEn: 'Mars',
    planetHi: 'मंगल',
    gemEn: 'Red Coral (Moonga)',
    gemHi: 'मूंगा (Red Coral)',
    metalEn: 'Copper / Gold',
    metalHi: 'तांबा / स्वर्ण',
    fingerEn: 'Ring Finger',
    fingerHi: 'अनामिका अंगुली',
    dayEn: 'Tuesday AM',
    dayHi: 'मंगलवार प्रातः',
    rudrakshaEn: '3 Mukhi',
    rudrakshaHi: '३ मुखी',
  },
  mercury: {
    planetEn: 'Mercury',
    planetHi: 'बुध',
    gemEn: 'Emerald (Panna)',
    gemHi: 'पन्ना (Emerald)',
    metalEn: 'Gold / Silver',
    metalHi: 'स्वर्ण / चांदी',
    fingerEn: 'Little Finger',
    fingerHi: 'कनिष्ठिका अंगुली',
    dayEn: 'Wednesday AM',
    dayHi: 'बुधवार प्रातः',
    rudrakshaEn: '4 Mukhi',
    rudrakshaHi: '४ मुखी',
  },
  jupiter: {
    planetEn: 'Jupiter',
    planetHi: 'बृहस्पति',
    gemEn: 'Yellow Sapphire (Pukhraj)',
    gemHi: 'पुखराज (Yellow Sapphire)',
    metalEn: 'Gold',
    metalHi: 'स्वर्ण',
    fingerEn: 'Index Finger',
    fingerHi: 'तर्जनी अंगुली',
    dayEn: 'Thursday AM',
    dayHi: 'गुरुवार प्रातः',
    rudrakshaEn: '5 Mukhi',
    rudrakshaHi: '५ मुखी',
  },
  venus: {
    planetEn: 'Venus',
    planetHi: 'शुक्र',
    gemEn: 'Opal / Diamond (Heera)',
    gemHi: 'ओपल / हीरा (Diamond)',
    metalEn: 'Silver / Platinum',
    metalHi: 'चांदी / प्लेटिनम',
    fingerEn: 'Middle / Ring',
    fingerHi: 'मध्यमा / अनामिका',
    dayEn: 'Friday AM',
    dayHi: 'शुक्रवार प्रातः',
    rudrakshaEn: '6 Mukhi',
    rudrakshaHi: '६ मुखी',
  },
  saturn: {
    planetEn: 'Saturn',
    planetHi: 'शनि',
    gemEn: 'Blue Sapphire (Neelam — trial req.)',
    gemHi: 'नीलम (परीक्षण अनिवार्य)',
    metalEn: 'Silver / Ashtadhatu',
    metalHi: 'चांदी / अष्टधातु',
    fingerEn: 'Middle Finger',
    fingerHi: 'मध्यमा अंगुली',
    dayEn: 'Saturday PM',
    dayHi: 'शनिवार सायंकाल',
    rudrakshaEn: '7 Mukhi',
    rudrakshaHi: '७ मुखी',
  },
};

export function buildLagnaGemstoneAndRudrakshaSummary(
  kundali: KundaliData,
  functional: LagnaFunctionalAnalysis
): PersonalizedGemstoneSlot[] {
  const lagnaIdx = kundali.lagnaRashiIndex;
  const lagnaLord = RASHI_LORD_KEY[lagnaIdx];
  const fifthLord = RASHI_LORD_KEY[(lagnaIdx + 4) % 12];
  const ninthLord = RASHI_LORD_KEY[(lagnaIdx + 8) % 12];

  const slots: PersonalizedGemstoneSlot[] = [];
  const used = new Set<SevenGrahaKey>();

  const pushBenefic = (
    key: SevenGrahaKey,
    roleEn: string,
    roleHi: string
  ) => {
    if (used.has(key)) return;
    used.add(key);
    const meta = PLANET_RATNA_MAP[key];
    slots.push({ roleEn, roleHi, planetKey: key, ...meta, tone: 'benefic' });
  };

  pushBenefic(lagnaLord, 'Life Stone (Lagna Lord)', 'जीवन रत्न (लग्नेश)');
  if (functional.yogakarakaKeys[0]) {
    pushBenefic(
      functional.yogakarakaKeys[0],
      'Rajayoga / Fortune Stone (Yogakaraka)',
      'राजयोग रत्न (योगकारक)'
    );
  }
  pushBenefic(ninthLord, 'Bhagya Stone (9th Lord)', 'भाग्य रत्न (भाग्येश)');
  pushBenefic(fifthLord, 'Intellect Stone (5th Lord)', 'विद्या व संतान रत्न (पंचमेश)');

  const badhakesh = functional.badhakeshKey;
  if (!used.has(badhakesh)) {
    const meta = PLANET_RATNA_MAP[badhakesh];
    slots.push({
      roleEn: 'Caution — Avoid Without Trial (Badhakesh)',
      roleHi: 'सावधानी — बिना परीक्षण न पहनें (बाधकेश)',
      planetKey: badhakesh,
      ...meta,
      tone: 'avoid',
    });
  }

  return slots.slice(0, 4);
}

interface ShellDrawFns {
  paintPageShell: (
    ctx: CanvasRenderingContext2D,
    pageNumber: number,
    totalPages: number,
    subtitle: string,
    userName: string,
    isEn: boolean
  ) => void;
  drawSectionHeading: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    title: string,
    rightNote?: string
  ) => number;
}

// ============================================================================
// EXTRA PAGE A (DEFAULT P2): DIVISIONAL CHARTS (D10, CHALIT, D2, D7), JAIMINI & ELEMENTS
// ============================================================================

export function renderDivisionalJaiminiPage(
  params: {
    kundali: KundaliData;
    chartStyle: KundaliExportChartStyle;
    isEn: boolean;
    pageNumber: number;
    totalPages: number;
  },
  shell: ShellDrawFns
): HTMLCanvasElement {
  const { kundali, chartStyle, isEn, pageNumber, totalPages } = params;
  const d10 = computeVargaChart(kundali, 'D10');
  const chalit = computeVargaChart(kundali, 'chalit');
  const d2 = computeVargaChart(kundali, 'D2');
  const d7 = computeVargaChart(kundali, 'D7');
  const jaimini = calculateJaiminiProfile(kundali);
  const elGuna = calculateElementAndGunaBalance(kundali);

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;

  shell.paintPageShell(
    ctx,
    pageNumber,
    totalPages,
    isEn
      ? 'Divisional Charts (D10, Chalit, D2, D7), Jaimini Karakas & Elements'
      : 'वर्ग कुंडली (D10, चलित, D2, D7), जैमिनी कारक एवं तत्व संतुलन',
    kundali.name,
    isEn
  );

  let y = 108;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Key Divisional Charts — Dashamsha (D10 Career) & Bhava Chalit (Cuspal Shifts)'
      : 'प्रमुख वर्ग कुंडली — दशमांश (D10 करियर) एवं भाव चलित चक्र',
    isEn
      ? `Chalit Shifted Planets: ${chalit.shiftedPlanets.length}`
      : `चलित भाव-परिवर्तित ग्रह: ${chalit.shiftedPlanets.length}`
  );

  const chartBoxSize = 510;
  const leftChartX = MARGIN_X + 70;
  const rightChartX = PAGE_W - MARGIN_X - 70 - chartBoxSize;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1C1814';
  ctx.font = `700 21px ${FONT_DISPLAY}`;
  ctx.fillText(
    isEn
      ? `Dashamsha (D10 Career) — ${RASHI_NAMES_EN[d10.lagnaRashiIndex]}`
      : `दशमांश कुंडली (D10) — ${d10.lagnaRashiNameHi} लग्न`,
    leftChartX + chartBoxSize / 2,
    y + 4
  );
  ctx.fillText(
    isEn
      ? `Bhava Chalit (Cuspal Midpoint) — ${RASHI_NAMES_EN[chalit.lagnaRashiIndex]}`
      : `भाव चलित चक्र — ${chalit.lagnaRashiNameHi} लग्न`,
    rightChartX + chartBoxSize / 2,
    y + 4
  );

  const mapVargaHousesNorth = (v: ReturnType<typeof computeVargaChart>) =>
    v.houses.map((h) => ({
      houseNumber: h.houseNumber,
      rashiNumber: h.rashiNumber,
      planets: h.planets.map((p) => p.planet),
    }));

  const mapVargaHousesSouth = (v: ReturnType<typeof computeVargaChart>) =>
    v.houses.map((h) => ({
      houseNumber: h.houseNumber,
      rashiIndex: h.rashiIndex,
      planets: h.planets.map((p) => p.planet),
    }));

  const chartsTopY = y + 18;
  if (chartStyle === 'north') {
    drawNorthIndianChart(ctx, leftChartX, chartsTopY, chartBoxSize, mapVargaHousesNorth(d10), 'D10 कर्म');
    drawNorthIndianChart(ctx, rightChartX, chartsTopY, chartBoxSize, mapVargaHousesNorth(chalit), 'भाव चलित');
  } else {
    drawSouthIndianChart(ctx, leftChartX, chartsTopY, chartBoxSize, mapVargaHousesSouth(d10), 'D10 दशमांश', d10.lagnaRashiNameHi);
    drawSouthIndianChart(ctx, rightChartX, chartsTopY, chartBoxSize, mapVargaHousesSouth(chalit), 'भाव चलित', chalit.lagnaRashiNameHi);
  }

  // Chalit & Hora synthesis strip
  y = chartsTopY + chartBoxSize + 24;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 82, 8);
  ctx.fillStyle = '#F7F1E5';
  ctx.fill();
  ctx.strokeStyle = '#DDD1C0';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const shiftedSummary =
    chalit.shiftedPlanets.length === 0
      ? isEn
        ? 'No planets shift houses in Bhava Chalit — D1 house results remain clean and direct.'
        : 'भाव चलित में किसी भी ग्रह का भाव परिवर्तन नहीं हुआ — लग्न कुंडली के भाव फल स्पष्ट हैं।'
      : chalit.shiftedPlanets
          .map((s) =>
            isEn
              ? `${PLANET_NAMES_EN[s.planet.key]} (H${s.fromHouse}→H${s.toHouse})`
              : `${s.planet.nameHi} (${s.fromHouse}→${s.toHouse})`
          )
          .join('  ·  ');

  const sunHoraCount = d2.horaBalance?.sunHoraPlanets.length ?? 0;
  const moonHoraCount = d2.horaBalance?.moonHoraPlanets.length ?? 0;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#6E091C';
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(
    isEn ? 'BHAVA CHALIT SHIFTS & D2 HORA WEALTH BALANCE:' : 'भाव चलित परिवर्तन एवं D2 होरा धन संतुलन:',
    MARGIN_X + 18,
    y + 28
  );
  ctx.fillStyle = '#1C1814';
  ctx.font = `500 15.5px ${FONT_SANS}`;
  ctx.fillText(
    `${isEn ? 'Chalit Shifts' : 'चलित अंतर'}: ${shiftedSummary}`,
    MARGIN_X + 18,
    y + 52
  );
  ctx.fillStyle = '#4A4035';
  ctx.fillText(
    isEn
      ? `D2 Hora Wealth: ${sunHoraCount} planets in Sun Hora (self-effort wealth) · ${moonHoraCount} in Moon Hora (family/supportive wealth) · Vargottama: ${d10.vargottamaPlanets.map((p) => PLANET_NAMES_EN[p.key]).join(', ') || 'None'}`
      : `D2 होरा धन: ${sunHoraCount} ग्रह सूर्य होरा (स्व-परिश्रम धन) · ${moonHoraCount} ग्रह चन्द्र होरा (परिवार/सहयोग धन) · वर्गोत्तम: ${d10.vargottamaPlanets.map((p) => p.nameHi).join(', ') || 'कोई नहीं'}`,
    MARGIN_X + 18,
    y + 74
  );

  // Varga Multi-Chart Matrix (D1 / D2 / D7 / D9 / D10 / Chalit)
  y += 126;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Multi-Varga Planetary Placement Matrix (D1 · D2 Hora · D7 Saptamsha · D9 · D10 · Chalit)'
      : 'संपूर्ण वर्ग कुंडली ग्रह तालिका (D1 · D2 होरा · D7 सप्तांश · D9 नवांश · D10 दशमांश · चलित)',
    isEn ? 'Cross-Chart Dignity Verification' : 'संपूर्ण वर्ग समन्वय'
  );

  const vHeaders = isEn
    ? ['Planet', 'D1 Lagna', 'Chalit', 'D2 Hora (Wealth)', 'D7 Saptamsha', 'D9 Navamsha', 'D10 Dashamsha']
    : ['ग्रह', 'D1 लग्न', 'भाव चलित', 'D2 होरा (धन)', 'D7 सप्तांश', 'D9 नवांश', 'D10 दशमांश'];
  const vCols = [0, 200, 390, 560, 775, 1005, 1230];

  ctx.fillStyle = '#EFE5D5';
  ctx.fillRect(MARGIN_X, y, CONTENT_W, 38);
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(MARGIN_X, y, CONTENT_W, 38);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4A4035';
  ctx.font = `700 15.5px ${FONT_SANS}`;
  vHeaders.forEach((h, i) => ctx.fillText(h, MARGIN_X + vCols[i] + 10, y + 19));

  y += 38;
  const vRowH = 40;
  kundali.planets.forEach((p, idx) => {
    const ry = y + idx * vRowH;
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#FAF6EE';
    ctx.fillRect(MARGIN_X, ry, CONTENT_W, vRowH);
    ctx.strokeStyle = '#E5DAC8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, ry + vRowH);
    ctx.lineTo(MARGIN_X + CONTENT_W, ry + vRowH);
    ctx.stroke();

    const pD2 = d2.placements.find((x) => x.planet.key === p.key);
    const pD7 = d7.placements.find((x) => x.planet.key === p.key);
    const pD10 = d10.placements.find((x) => x.planet.key === p.key);
    const pCh = chalit.placements.find((x) => x.planet.key === p.key);

    const mid = ry + vRowH / 2;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(`${p.symbol} ${isEn ? PLANET_NAMES_EN[p.key] : p.nameHi}`, MARGIN_X + vCols[0] + 10, mid);

    ctx.font = `500 15px ${FONT_SANS}`;
    ctx.fillStyle = '#2C241D';
    ctx.fillText(
      `${isEn ? RASHI_NAMES_EN[p.rashiIndex] : p.rashiNameHi} (H${p.house})`,
      MARGIN_X + vCols[1] + 10,
      mid
    );

    const shifted = pCh && pCh.shiftedFromD1House !== null;
    ctx.fillStyle = shifted ? '#B83B1D' : '#4A4035';
    ctx.font = shifted ? `700 15px ${FONT_MONO}` : `500 15px ${FONT_MONO}`;
    ctx.fillText(
      pCh ? `H${pCh.house}${shifted ? '*' : ''}` : `H${p.house}`,
      MARGIN_X + vCols[2] + 10,
      mid
    );

    ctx.fillStyle = '#2C241D';
    ctx.font = `500 15px ${FONT_SANS}`;
    ctx.fillText(
      pD2
        ? pD2.rashiIndex === 4
          ? isEn ? 'Leo (Sun Hora)' : 'सिंह (सूर्य)'
          : isEn ? 'Cancer (Moon)' : 'कर्क (चन्द्र)'
        : '—',
      MARGIN_X + vCols[3] + 10,
      mid
    );

    ctx.fillText(
      pD7 ? `${isEn ? RASHI_NAMES_EN[pD7.rashiIndex] : pD7.rashiNameHi} (H${pD7.house})` : '—',
      MARGIN_X + vCols[4] + 10,
      mid
    );

    ctx.fillStyle = p.rashiIndex === p.navamshaRashiIndex ? '#1B6B46' : '#2C241D';
    ctx.font = p.rashiIndex === p.navamshaRashiIndex ? `700 15px ${FONT_SANS}` : `500 15px ${FONT_SANS}`;
    ctx.fillText(
      `${isEn ? RASHI_NAMES_EN[p.navamshaRashiIndex] : p.navamshaRashiNameHi}${p.rashiIndex === p.navamshaRashiIndex ? ' ★' : ''}`,
      MARGIN_X + vCols[5] + 10,
      mid
    );

    ctx.fillStyle = '#2C241D';
    ctx.font = `500 15px ${FONT_SANS}`;
    ctx.fillText(
      pD10 ? `${isEn ? RASHI_NAMES_EN[pD10.rashiIndex] : pD10.rashiNameHi} (H${pD10.house})` : '—',
      MARGIN_X + vCols[6] + 10,
      mid
    );
  });
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(MARGIN_X, y - 38, CONTENT_W, 38 + kundali.planets.length * vRowH);

  // Bottom Row: Jaimini 7-Charakaraka & Ishta Devata (Left) + Panchatatva & Triguna Balance (Right)
  y += kundali.planets.length * vRowH + 42;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Jaimini 7-Charakarakas, Ishta Devata & Panchatatva / Triguna Temperament'
      : 'जैमिनी ७-चरकारक, इष्ट देव एवं पंचतत्व / त्रिगुण प्रकृति संतुलन',
    isEn
      ? `Karakamsa: ${RASHI_NAMES_EN[jaimini.karakamsaRashiIndex]}`
      : `कारकांश राशि: ${RASHI_NAMES_HI[jaimini.karakamsaRashiIndex]}`
  );

  const boxH = PAGE_H - y - 106;
  const leftW = Math.round(CONTENT_W * 0.56);
  const rightW = CONTENT_W - leftW - 22;
  const rightX = MARGIN_X + leftW + 22;

  // Left Card: Jaimini Charakarakas + Ishta Devata
  drawRoundedRect(ctx, MARGIN_X, y, leftW, boxH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E091C';
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(
    isEn ? 'JAIMINI 7 CHARAKARAKAS (SOUL & LIFE SIGNIFIERS)' : 'जैमिनी ७ चरकारक (आत्मा एवं जीवन के मुख्य सूचक)',
    MARGIN_X + 16,
    y + 30
  );

  jaimini.karakas.forEach((k, idx) => {
    const ky = y + 52 + idx * 42;
    if (idx % 2 === 1) {
      ctx.fillStyle = '#FAF6EE';
      ctx.fillRect(MARGIN_X + 10, ky - 8, leftW - 20, 40);
    }
    ctx.textBaseline = 'middle';
    ctx.fillStyle = idx === 0 ? '#6E091C' : '#1C1814';
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText(k.code, MARGIN_X + 18, ky + 12);

    ctx.font = `700 15.5px ${FONT_SANS}`;
    ctx.fillText(
      `${isEn ? k.titleEn : k.titleHi} (${isEn ? PLANET_NAMES_EN[k.planetKey] : k.planetNameHi} · ${k.degreeInSign.toFixed(1)}°)`,
      MARGIN_X + 76,
      ky + 12
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#645B50';
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillText(isEn ? k.domainEn : k.domainHi, MARGIN_X + leftW - 18, ky + 12);
    ctx.textAlign = 'left';
  });

  // Ishta Devata strip inside bottom of Jaimini box
  const ishtaY = y + 52 + 7 * 42 + 12;
  drawRoundedRect(ctx, MARGIN_X + 14, ishtaY, leftW - 28, Math.max(105, y + boxH - ishtaY - 14), 8);
  ctx.fillStyle = '#F7F1E5';
  ctx.fill();
  ctx.strokeStyle = '#DDD1C0';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `700 15.5px ${FONT_SANS}`;
  ctx.fillText(
    `${isEn ? '★ ISHTA DEVATA (12th from Karakamsa): ' : '★ इष्ट देव (कारकांश से १२वाँ भाव): '}${
      isEn ? jaimini.ishtaDevataEn : jaimini.ishtaDevataHi
    }`,
    MARGIN_X + 26,
    ishtaY + 28
  );
  ctx.fillStyle = '#1B6B46';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText(
    `${isEn ? 'Sacred Mantra: ' : 'पवित्र मंत्र: '}${isEn ? jaimini.ishtaMantraEn : jaimini.ishtaMantraHi}`,
    MARGIN_X + 26,
    ishtaY + 54
  );
  ctx.fillStyle = '#2C241D';
  ctx.font = `500 14.5px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    `${isEn ? 'Soul Lesson: ' : 'आत्मिक उद्देश्य: '}${isEn ? jaimini.soulLessonEn : jaimini.soulLessonHi}`,
    MARGIN_X + 26,
    ishtaY + 80,
    leftW - 52,
    20,
    2
  );

  // Right Card: Panchatatva & Triguna Balance
  drawRoundedRect(ctx, rightX, y, rightW, boxH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#6E091C';
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(
    isEn ? 'PANCHATATVA (ELEMENTS)' : 'पंचतत्व (तत्व संतुलन)',
    rightX + 16,
    y + 30
  );

  const elColors: Record<string, string> = {
    fire: '#C2410C',
    earth: '#9A6314',
    air: '#0284C7',
    water: '#1B6B46',
  };

  elGuna.elements.forEach((el, idx) => {
    const ey = y + 54 + idx * 42;
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 15px ${FONT_SANS}`;
    ctx.fillText(isEn ? el.labelEn : el.labelHi, rightX + 16, ey + 14);

    ctx.textAlign = 'right';
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText(`${el.pct}% (${el.count})`, rightX + rightW - 16, ey + 14);
    ctx.textAlign = 'left';

    const barX = rightX + 16;
    const barW = rightW - 32;
    ctx.fillStyle = '#F2EBE0';
    drawRoundedRect(ctx, barX, ey + 22, barW, 11, 4);
    ctx.fill();
    ctx.fillStyle = elColors[el.key] ?? '#6E091C';
    drawRoundedRect(ctx, barX, ey + 22, Math.max(10, (barW * el.pct) / 100), 11, 4);
    ctx.fill();
  });

  const gunaTopY = y + 234;
  ctx.fillStyle = '#6E091C';
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(isEn ? 'TRIGUNA TEMPERAMENT' : 'त्रिगुण स्वभाव (सत्व/रज/तम)', rightX + 16, gunaTopY);

  const gunaColors: Record<string, string> = {
    sattva: '#1B6B46',
    rajas: '#B83B1D',
    tamas: '#4F46E5',
  };

  elGuna.gunas.forEach((g, idx) => {
    const gy = gunaTopY + 18 + idx * 42;
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 15px ${FONT_SANS}`;
    ctx.fillText(isEn ? g.labelEn : g.labelHi, rightX + 16, gy + 14);

    ctx.textAlign = 'right';
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText(`${g.pct}% (${g.count})`, rightX + rightW - 16, gy + 14);
    ctx.textAlign = 'left';

    const barX = rightX + 16;
    const barW = rightW - 32;
    ctx.fillStyle = '#F2EBE0';
    drawRoundedRect(ctx, barX, gy + 22, barW, 11, 4);
    ctx.fill();
    ctx.fillStyle = gunaColors[g.key] ?? '#6E091C';
    drawRoundedRect(ctx, barX, gy + 22, Math.max(10, (barW * g.pct) / 100), 11, 4);
    ctx.fill();
  });

  const tipY = gunaTopY + 154;
  drawRoundedRect(ctx, rightX + 14, tipY, rightW - 28, Math.max(84, y + boxH - tipY - 14), 8);
  ctx.fillStyle = '#FAFDFB';
  ctx.fill();
  ctx.strokeStyle = '#BDD8C9';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#1B6B46';
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText(
    `${isEn ? 'Dominant: ' : 'प्रधान तत्व: '}${isEn ? elGuna.dominantElementEn : elGuna.dominantElementHi}`,
    rightX + 26,
    tipY + 26
  );
  ctx.fillStyle = '#2C241D';
  ctx.font = `500 14.5px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    isEn ? elGuna.balanceTipEn : elGuna.balanceTipHi,
    rightX + 26,
    tipY + 50,
    rightW - 52,
    19,
    3
  );

  return canvas;
}

// ============================================================================
// EXTRA PAGE B (DEFAULT P7): COMPLETE 120-YEAR VIMSHOTTARI DASHA & SANDHI REMEDIES
// ============================================================================

export function renderDashaTransitionsPage(
  params: {
    kundali: KundaliData;
    dasha: VimshottariResult;
    selectedDate: Date;
    isEn: boolean;
    pageNumber: number;
    totalPages: number;
  },
  shell: ShellDrawFns
): HTMLCanvasElement {
  const { kundali, dasha, selectedDate, isEn, pageNumber, totalPages } = params;
  const upcomingTransitions = buildUpcomingTransitionsCalendar({
    kundali,
    dasha,
    referenceDate: selectedDate,
    horizonMonths: 24,
  });

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;

  shell.paintPageShell(
    ctx,
    pageNumber,
    totalPages,
    isEn
      ? '120-Year Vimshottari Dasha, Active Antardashas & Sandhi Transition Remedies'
      : '१२० वर्षीय विंशोत्तरी दशा, अन्तर्दशा एवं ग्रह-संधि उपाय',
    kundali.name,
    isEn
  );

  let y = 108;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Active Vimshottari Dasha Triad (Mahadasha · Antardasha · Pratyantardasha)'
      : 'वर्तमान सक्रिय विंशोत्तरी दशा चक्र (महादशा · अन्तर्दशा · प्रत्यन्तर्दशा)',
    isEn
      ? `Birth Balance: ${dasha.birthBalanceLabelHi}`
      : `जन्म दशा शेष: ${dasha.birthBalanceLabelHi}`
  );

  // Active Triad Card
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 134, 10);
  ctx.fillStyle = '#FBF5F0';
  ctx.fill();
  ctx.strokeStyle = '#DFC4B4';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const triadCols = [
    {
      label: isEn ? 'ACTIVE MAHADASHA' : 'वर्तमान महादशा',
      val: `${dasha.activeMahadasha.planet.symbol} ${
        isEn
          ? PLANET_NAMES_EN[dasha.activeMahadasha.planet.key as PlanetKey]
          : dasha.activeMahadasha.planet.nameHi
      }`,
      span: `${dasha.activeMahadasha.startStrHi} – ${dasha.activeMahadasha.endStrHi}`,
      sub: `${dasha.mahaElapsed.elapsedPctExact.toFixed(1)}% · ${dasha.remainingMahaHi}`,
    },
    {
      label: isEn ? 'ACTIVE ANTARDASHA (BHUKTI)' : 'वर्तमान अन्तर्दशा (भुक्ति)',
      val: `${dasha.activeAntardasha.planet.symbol} ${
        isEn
          ? PLANET_NAMES_EN[dasha.activeAntardasha.planet.key as PlanetKey]
          : dasha.activeAntardasha.planet.nameHi
      }`,
      span: `${dasha.activeAntardasha.startStrHi} – ${dasha.activeAntardasha.endStrHi}`,
      sub: `${dasha.antarElapsed.elapsedPctExact.toFixed(1)}% · ${dasha.remainingAntarHi}`,
    },
    {
      label: isEn ? 'ACTIVE PRATYANTARDASHA' : 'वर्तमान प्रत्यन्तर्दशा',
      val: `${dasha.activePratyantardasha.planet.symbol} ${
        isEn
          ? PLANET_NAMES_EN[dasha.activePratyantardasha.planet.key as PlanetKey]
          : dasha.activePratyantardasha.planet.nameHi
      }`,
      span: `${dasha.activePratyantardasha.startStrHi} – ${dasha.activePratyantardasha.endStrHi}`,
      sub: `${isEn ? 'Element' : 'तत्व'}: ${dasha.activeAntardasha.planet.elementHi}`,
    },
  ];

  const tColW = CONTENT_W / 3;
  triadCols.forEach((tc, i) => {
    const cx = MARGIN_X + i * tColW + 20;
    if (i > 0) {
      ctx.strokeStyle = '#E5D3C7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X + i * tColW, y + 16);
      ctx.lineTo(MARGIN_X + i * tColW, y + 118);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#6E091C';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(tc.label, cx, y + 32);

    ctx.fillStyle = '#1C1814';
    ctx.font = `700 24px ${FONT_DISPLAY}`;
    ctx.fillText(tc.val, cx, y + 66);

    ctx.fillStyle = '#4A4035';
    ctx.font = `600 14.5px ${FONT_MONO}`;
    ctx.fillText(tc.span, cx, y + 92);

    ctx.fillStyle = '#645B50';
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillText(tc.sub, cx, y + 116);
  });

  // Section 2: Complete 9-Planet 120-Year Mahadasha Table
  y += 174;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn ? 'Complete 120-Year Vimshottari Mahadasha Schedule' : 'संपूर्ण १२० वर्षीय विंशोत्तरी महादशा सारणी',
    isEn ? 'Birth to Full Lifespan Cycle' : 'जन्म से संपूर्ण जीवन चक्र'
  );

  const mCols = [0, 210, 330, 520, 710, 860];
  const mHeaders = isEn
    ? ['Mahadasha', 'Duration', 'Start Date', 'End Date', 'Status', 'Core Life Theme']
    : ['महादशा ग्रह', 'अवधि', 'प्रारंभ तिथि', 'समाप्ति तिथि', 'स्थिति', 'प्रमुख जीवन विषय'];

  ctx.fillStyle = '#EFE5D5';
  ctx.fillRect(MARGIN_X, y, CONTENT_W, 38);
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(MARGIN_X, y, CONTENT_W, 38);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4A4035';
  ctx.font = `700 15px ${FONT_SANS}`;
  mHeaders.forEach((h, i) => ctx.fillText(h, MARGIN_X + mCols[i] + 10, y + 19));

  y += 38;
  const mRowH = 42;
  dasha.mahadashas.forEach((m, idx) => {
    const ry = y + idx * mRowH;
    ctx.fillStyle = m.isActive ? '#FBF2EC' : idx % 2 === 0 ? '#FFFFFF' : '#FAF6EE';
    ctx.fillRect(MARGIN_X, ry, CONTENT_W, mRowH);
    ctx.strokeStyle = '#E5DAC8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, ry + mRowH);
    ctx.lineTo(MARGIN_X + CONTENT_W, ry + mRowH);
    ctx.stroke();

    const mid = ry + mRowH / 2;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = m.isActive ? '#B83B1D' : '#1C1814';
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(
      `${m.planet.symbol} ${
        isEn ? PLANET_NAMES_EN[m.planet.key as PlanetKey] : m.planet.nameHi
      }${m.isBirthBalance ? (isEn ? ' (Bal)' : ' (शेष)') : ''}`,
      MARGIN_X + mCols[0] + 10,
      mid
    );

    ctx.fillStyle = '#2C241D';
    ctx.font = `600 15px ${FONT_MONO}`;
    ctx.fillText(`${m.durationYears.toFixed(1)}y`, MARGIN_X + mCols[1] + 10, mid);

    ctx.font = `500 14.5px ${FONT_SANS}`;
    ctx.fillText(m.startStrHi, MARGIN_X + mCols[2] + 10, mid);
    ctx.fillText(m.endStrHi, MARGIN_X + mCols[3] + 10, mid);

    const status = m.isActive
      ? isEn ? '● Active' : '● सक्रिय'
      : m.progressPct >= 100
        ? isEn ? 'Done' : 'पूर्ण'
        : isEn ? 'Upcoming' : 'आगामी';
    ctx.fillStyle = m.isActive ? '#B83B1D' : m.progressPct >= 100 ? '#1B6B46' : '#645B50';
    ctx.font = `700 14.5px ${FONT_SANS}`;
    ctx.fillText(status, MARGIN_X + mCols[4] + 10, mid);

    ctx.fillStyle = '#4A4035';
    ctx.font = `500 14px ${FONT_SANS}`;
    const maxW = CONTENT_W - mCols[5] - 18;
    let theme = m.planet.mahadashaThemeHi;
    while (theme.length > 8 && ctx.measureText(theme).width > maxW) {
      theme = `${theme.slice(0, -2)}…`;
    }
    ctx.fillText(theme, MARGIN_X + mCols[5] + 10, mid);
  });
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(MARGIN_X, y - 38, CONTENT_W, 38 + dasha.mahadashas.length * mRowH);

  // Section 3: Current Mahadasha's All 9 Antardashas (3x3 compact grid)
  y += dasha.mahadashas.length * mRowH + 40;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? `All 9 Antardashas in Current ${PLANET_NAMES_EN[dasha.activeMahadasha.planet.key as PlanetKey]} Mahadasha`
      : `वर्तमान ${dasha.activeMahadasha.planet.nameHi} महादशा की सभी ९ अन्तर्दशाएँ (भुक्ति)`,
    `${dasha.activeMahadasha.startStrHi} – ${dasha.activeMahadasha.endStrHi}`
  );

  const aGap = 14;
  const aCardW = (CONTENT_W - aGap * 2) / 3;
  const aCardH = 82;
  dasha.activeMahadasha.antardashas.forEach((ad, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const ax = MARGIN_X + col * (aCardW + aGap);
    const ay = y + row * (aCardH + 10);

    drawRoundedRect(ctx, ax, ay, aCardW, aCardH, 7);
    ctx.fillStyle = ad.isActive ? '#FBF2EC' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = ad.isActive ? '#B83B1D' : '#D4C5B3';
    ctx.lineWidth = ad.isActive ? 1.8 : 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ad.isActive ? '#B83B1D' : '#1C1814';
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(
      `${ad.planet.symbol} ${
        isEn ? PLANET_NAMES_EN[ad.planet.key as PlanetKey] : ad.planet.nameHi
      }${ad.isActive ? (isEn ? ' ● ACTIVE' : ' ● सक्रिय') : ''}`,
      ax + 14,
      ay + 28
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#645B50';
    ctx.font = `600 13.5px ${FONT_MONO}`;
    const adMonths = (ad.endDate.getTime() - ad.startDate.getTime()) / (30.437 * 86400000);
    ctx.fillText(`${adMonths.toFixed(1)}m`, ax + aCardW - 14, ay + 28);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#4A4035';
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillText(`${ad.startStrHi} – ${ad.endStrHi}`, ax + 14, ay + 54);

    ctx.fillStyle = '#645B50';
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(`${ad.planet.elementHi}`, ax + 14, ay + 73);
  });

  // Section 4: Upcoming 24-Month Planetary Transitions (Sandhi) & Spiritual Remedies
  y += 3 * (aCardH + 10) + 34;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Upcoming Antardasha & Pratyantardasha Transitions (Next 24 Months) + Sandhi Remedies'
      : 'आगामी २४ माह के ग्रह-संधि परिवर्तन (अन्तर्दशा / प्रत्यन्तर्दशा) एवं आध्यात्मिक उपाय',
    isEn ? 'Prepare Before Every Planetary Shift' : 'प्रत्येक दशा संधि हेतु मंत्र व साधना'
  );

  const transitionsToShow = upcomingTransitions.slice(0, 6);
  const trRowH = 128;
  const trCardW = (CONTENT_W - 18) / 2;

  if (transitionsToShow.length === 0) {
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 90, 8);
    ctx.fillStyle = '#EDF7F1';
    ctx.fill();
    ctx.strokeStyle = '#1B6B46';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#1B6B46';
    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillText(
      isEn
        ? 'No major planetary transition falls in the next 24 months — steady continuation of current Dasha remedies.'
        : 'आगामी २४ माह में कोई तीव्र ग्रह-संधि नहीं है — वर्तमान दशा के नियमित उपाय जारी रखें।',
      MARGIN_X + 20,
      y + 52
    );
  } else {
    transitionsToShow.forEach((tr, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = MARGIN_X + col * (trCardW + 18);
      const ty = y + row * (trRowH + 12);
      if (ty + trRowH > PAGE_H - 96) return;

      drawRoundedRect(ctx, tx, ty, trCardW, trRowH, 8);
      ctx.fillStyle = tr.severity === 'sandhi-caution' ? '#FFFDFB' : '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = tr.severity === 'sandhi-caution' ? '#C98989' : '#D4C5B3';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = tr.severity === 'sandhi-caution' ? '#FCEEEE' : '#F7F1E5';
      ctx.fillRect(tx + 1, ty + 1, trCardW - 2, 34);

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6E091C';
      ctx.font = `700 14.5px ${FONT_SANS}`;
      ctx.fillText(
        `${tr.level === 'antardasha' ? 'AD' : 'PD'}: ${tr.fromPlanet.symbol} ${
          isEn ? PLANET_NAMES_EN[tr.fromPlanet.key as PlanetKey] : tr.fromPlanet.nameHi
        } → ${tr.toPlanet.symbol} ${
          isEn ? PLANET_NAMES_EN[tr.toPlanet.key as PlanetKey] : tr.toPlanet.nameHi
        }`,
        tx + 12,
        ty + 18
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = tr.severity === 'sandhi-caution' ? '#9F2B2B' : '#1B6B46';
      ctx.font = `700 13.5px ${FONT_MONO}`;
      ctx.fillText(
        isEn ? tr.transitionDateStrEn : tr.transitionDateStrHi,
        tx + trCardW - 12,
        ty + 18
      );

      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2C241D';
      ctx.font = `500 13.5px ${FONT_SANS}`;
      drawWrappedText(
        ctx,
        isEn ? tr.shiftMeaningEn : tr.shiftMeaningHi,
        tx + 12,
        ty + 54,
        trCardW - 24,
        18,
        2
      );

      ctx.fillStyle = '#1B6B46';
      ctx.font = `600 13.5px ${FONT_SANS}`;
      drawWrappedText(
        ctx,
        `${isEn ? 'Upaay' : 'उपाय'}: ${isEn ? tr.remedy.deityEn : tr.remedy.deityHi} · ${
          isEn ? tr.remedy.mantraTranslit : tr.remedy.mantraDevanagari
        } · ${isEn ? tr.remedy.daanEn : tr.remedy.daanHi}`,
        tx + 12,
        ty + 96,
        trCardW - 24,
        17,
        2
      );
    });
  }

  return canvas;
}

// ============================================================================
// EXTRA PAGE C (DEFAULT P8): MAJOR LIFE EVENTS TIMELINE, SPOUSE PROFILE & CHECKS
// ============================================================================

export function renderLifeEventsSpousePage(
  params: {
    kundali: KundaliData;
    dasha: VimshottariResult;
    selectedDate: Date;
    isEn: boolean;
    pageNumber: number;
    totalPages: number;
  },
  shell: ShellDrawFns
): HTMLCanvasElement {
  const { kundali, dasha, selectedDate, isEn, pageNumber, totalPages } = params;
  const lifeReport = generateLifeEventsPrediction(kundali, dasha, selectedDate);
  const { spouseProfile, turningPoints, sensitiveYogas } = lifeReport;

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;

  shell.paintPageShell(
    ctx,
    pageNumber,
    totalPages,
    isEn
      ? 'Major Life Events Timeline, Spouse Profile & Classical Checks'
      : 'जीवन के प्रमुख मोड़, जीवनसाथी विश्लेषण एवं संवेदनशील योग परीक्षण',
    kundali.name,
    isEn
  );

  let y = 108;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? `Chronological Life Turning Points (Current Age: ${lifeReport.currentAge} Years)`
      : `जीवन के प्रमुख मोड़ एवं महत्वपूर्ण कालखंड (वर्तमान आयु: ${lifeReport.currentAge} वर्ष)`,
    isEn ? 'Dasha + Planetary Maturity Windows' : 'दशा व ग्रह परिपक्वता काल'
  );

  const tpCardW = (CONTENT_W - 20) / 2;
  const tpCardH = 192;
  const tpGap = 12;
  const pointsToShow = turningPoints.slice(0, 6);

  pointsToShow.forEach((tp, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = MARGIN_X + col * (tpCardW + 20);
    const ty = y + row * (tpCardH + tpGap);

    drawRoundedRect(ctx, tx, ty, tpCardW, tpCardH, 8);
    ctx.fillStyle = tp.status === 'active' ? '#FBF5F0' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = tp.status === 'active' ? '#B83B1D' : '#D4C5B3';
    ctx.lineWidth = tp.status === 'active' ? 1.6 : 1.1;
    ctx.stroke();

    ctx.fillStyle = tp.status === 'active' ? '#FCEAE2' : '#F7F1E5';
    ctx.fillRect(tx + 1, ty + 1, tpCardW - 2, 38);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6E091C';
    ctx.font = `700 15.5px ${FONT_SANS}`;
    ctx.fillText(`${tp.categoryLabelHi} · ${tp.titleHi}`, tx + 14, ty + 20);

    ctx.textAlign = 'right';
    ctx.fillStyle = tp.status === 'active' ? '#B83B1D' : '#645B50';
    ctx.font = `700 13.5px ${FONT_MONO}`;
    ctx.fillText(`${tp.ageRangeHi} (${tp.yearRangeHi})`, tx + tpCardW - 14, ty + 20);

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#645B50';
    ctx.font = `600 13.5px ${FONT_SANS}`;
    ctx.fillText(tp.triggerLabelHi, tx + 14, ty + 58);

    ctx.fillStyle = '#1C1814';
    ctx.font = `500 14.5px ${FONT_SANS}`;
    const afterPred = drawWrappedText(ctx, tp.predictionHi, tx + 14, ty + 82, tpCardW - 28, 19, 3);

    ctx.fillStyle = '#1B6B46';
    ctx.font = `600 14px ${FONT_SANS}`;
    drawWrappedText(ctx, `● ${tp.actionAdviceHi}`, tx + 14, afterPred + 6, tpCardW - 28, 19, 2);
  });

  // Section 2: Spouse & Marriage Partner Profile (7th House + Darakaraka + D9)
  y += Math.ceil(pointsToShow.length / 2) * (tpCardH + tpGap) + 34;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Marriage & Spouse Profile (7th House · Darakaraka · Navamsha D9)'
      : 'विवाह एवं जीवनसाथी विश्लेषण (सप्तम भाव · दारकारक · नवांश D9)',
    `${isEn ? 'Harmony Index' : 'दांपत्य सौहार्द'}: ${spouseProfile.harmonyIndexPct}%`
  );

  const spBoxH = 420;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, spBoxH, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Top key metrics strip inside Spouse card
  ctx.fillStyle = '#F7F1E5';
  ctx.fillRect(MARGIN_X + 1, y + 1, CONTENT_W - 2, 52);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1C1814';
  ctx.font = `700 15.5px ${FONT_SANS}`;
  ctx.fillText(
    `${isEn ? '7th Sign' : 'सप्तम राशि'}: ${spouseProfile.seventhRashiHi}  ·  ${isEn ? '7th Lord' : 'सप्तमेश'}: ${spouseProfile.seventhLordHi} (H${spouseProfile.seventhLordHouse}, ${spouseProfile.seventhLordDignityHi})  ·  ${isEn ? 'Darakaraka' : 'दारकारक'}: ${spouseProfile.darakarakaHi}`,
    MARGIN_X + 18,
    y + 27
  );

  const sHalf = (CONTENT_W - 44) / 2;
  const sx1 = MARGIN_X + 18;
  const sx2 = MARGIN_X + 18 + sHalf + 20;

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#6E091C';
  ctx.font = `700 15.5px ${FONT_SANS}`;
  ctx.fillText(isEn ? 'APPEARANCE, AURA & PERSONALITY' : 'व्यक्तित्व, आभा एवं स्वभाव', sx1, y + 82);
  ctx.fillStyle = '#2C241D';
  ctx.font = `500 15px ${FONT_SANS}`;
  const afterAura = drawWrappedText(ctx, spouseProfile.appearanceAndAuraHi, sx1, y + 108, sHalf - 10, 21, 4);

  ctx.fillStyle = '#1B6B46';
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText(isEn ? '● Key Traits:' : '● प्रमुख गुण:', sx1, afterAura + 14);
  ctx.fillStyle = '#2C241D';
  ctx.font = `500 14.5px ${FONT_SANS}`;
  drawWrappedText(ctx, spouseProfile.personalityTraitsHi.join(' · '), sx1, afterAura + 38, sHalf - 10, 20, 3);

  ctx.fillStyle = '#6E091C';
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText(isEn ? 'Navamsha (D9) Support:' : 'नवांश (D9) सहयोग:', sx1, y + 322);
  ctx.fillStyle = '#4A4035';
  ctx.font = `500 14.5px ${FONT_SANS}`;
  drawWrappedText(ctx, spouseProfile.navamshaSupportHi, sx1, y + 346, sHalf - 10, 20, 3);

  // Vertical divider
  ctx.strokeStyle = '#E5DAC8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X + CONTENT_W / 2, y + 64);
  ctx.lineTo(MARGIN_X + CONTENT_W / 2, y + spBoxH - 16);
  ctx.stroke();

  ctx.fillStyle = '#6E091C';
  ctx.font = `700 15.5px ${FONT_SANS}`;
  ctx.fillText(isEn ? 'CAREER BACKGROUND & MEETING DYNAMIC' : 'कार्यक्षेत्र एवं मिलन का माध्यम', sx2, y + 82);
  ctx.fillStyle = '#2C241D';
  ctx.font = `500 15px ${FONT_SANS}`;
  const afterCar = drawWrappedText(ctx, spouseProfile.careerBackgroundHi, sx2, y + 108, sHalf - 10, 21, 3);

  ctx.fillStyle = '#4A4035';
  const afterMeet = drawWrappedText(ctx, spouseProfile.meetingAndDynamicHi, sx2, afterCar + 10, sHalf - 10, 21, 3);

  ctx.fillStyle = '#1B6B46';
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText(
    isEn ? '● Favorable Marriage / Bond Windows:' : '● विवाह व शुभ दांपत्य कालखंड:',
    sx2,
    Math.max(afterMeet + 16, y + 296)
  );
  ctx.fillStyle = '#1C1814';
  ctx.font = `500 14.5px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    spouseProfile.marriageTimingWindowsHi.join('  |  '),
    sx2,
    Math.max(afterMeet + 40, y + 322),
    sHalf - 10,
    20,
    3
  );

  // Section 3: Classical Sensitive Yogas Check (3 cards in a row)
  y += spBoxH + 38;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Classical Sensitivity Checks & Protective Remedies (Balanced Parashari Audit)'
      : 'शास्त्रीय संवेदनशील योग परीक्षण एवं रक्षात्मक उपाय',
    isEn ? 'Guidance for Stability — Zero Fear' : 'स्थिरता व संरक्षण हेतु विवेकपूर्ण विश्लेषण'
  );

  const sGap = 16;
  const sCardW = (CONTENT_W - sGap * 2) / 3;
  const sCardH = Math.max(250, PAGE_H - y - 104);

  sensitiveYogas.slice(0, 3).forEach((sy, idx) => {
    const cx = MARGIN_X + idx * (sCardW + sGap);
    drawRoundedRect(ctx, cx, y, sCardW, sCardH, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = sy.level === 'strong' ? '#C98989' : '#D4C5B3';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = sy.level === 'clear' ? '#EDF7F1' : sy.level === 'strong' ? '#FCEEEE' : '#F7F1E5';
    ctx.fillRect(cx + 1, y + 1, sCardW - 2, 44);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = sy.level === 'clear' ? '#1B6B46' : sy.level === 'strong' ? '#9F2B2B' : '#B45309';
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.fillText(sy.titleHi, cx + 12, y + 18);
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillText(`${sy.statusLabelHi} · ${sy.scoreLabelHi}`, cx + 12, y + 36);

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#2C241D';
    ctx.font = `500 14px ${FONT_SANS}`;
    const afterInt = drawWrappedText(ctx, sy.classicalInterpretationHi, cx + 12, y + 66, sCardW - 24, 19, 4);

    ctx.fillStyle = '#1B6B46';
    ctx.font = `600 13.5px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `● ${sy.remediesAndGuidanceHi.slice(0, 2).join(' ')}`,
      cx + 12,
      afterInt + 8,
      sCardW - 24,
      18,
      4
    );
  });

  return canvas;
}

// ============================================================================
// EXTRA PAGE D (DEFAULT P10): COMPLETE LAL KITAB ANALYSIS, VARSHAPHAL, RINS & LAYMAN GUIDE
// ============================================================================

export function renderLalKitabFullPage(
  params: {
    kundali: KundaliData;
    ashtakavargaReport: AshtakavargaReport;
    selectedDate: Date;
    isEn: boolean;
    pageNumber: number;
    totalPages: number;
  },
  shell: ShellDrawFns
): HTMLCanvasElement {
  const { kundali, ashtakavargaReport, selectedDate, isEn, pageNumber, totalPages } = params;
  const lk = buildLalKitabDeepSuite(kundali, ashtakavargaReport, selectedDate);
  const verdict = lk.overallLaymanVerdict;

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;

  shell.paintPageShell(
    ctx,
    pageNumber,
    totalPages,
    isEn
      ? `Lal Kitab Analysis, Annual Varshaphal (Age ${lk.runningAge}) & Layman Remedies`
      : `लाल किताब विश्लेषण, वार्षिक वर्षफल (आयु ${lk.runningAge}) एवं सरल जीवन उपाय`,
    kundali.name,
    isEn
  );

  let y = 108;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Plain-Spoken Layman General Life Narration & Lal Kitab Overall Verdict'
      : 'सरल जीवन-सार (Layman Narration) एवं लाल किताब समग्र निष्कर्ष',
    isEn
      ? `Nek Balance: ${lk.nekScorePct}% (${lk.nekCount} Nek · ${lk.badCount} Needs Upaay)`
      : `नेक संतुलन: ${lk.nekScorePct}% (${lk.nekCount} नेक · ${lk.badCount} उपाय योग्य)`
  );

  // General Life Story Banner
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 118, 10);
  ctx.fillStyle = '#F7F1E5';
  ctx.fill();
  ctx.strokeStyle = '#D4C5B3';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#6E091C';
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(
    isEn ? 'GENERAL LIFE NARRATION (IN EVERYDAY LANGUAGE):' : 'सामान्य जीवन-सार (सरल आम भाषा में):',
    MARGIN_X + 18,
    y + 28
  );
  ctx.fillStyle = '#1C1814';
  ctx.font = `500 16px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    isEn ? verdict.lifeStoryEn : verdict.lifeStoryHi,
    MARGIN_X + 18,
    y + 54,
    CONTENT_W - 36,
    22,
    3
  );

  // 4-Pillar Verdict Grid (Good / Bad / Layman Remedy / Lal Kitab Upaay)
  y += 132;
  const pCardW = (CONTENT_W - 18) / 2;
  const pCardH = 126;
  const pillars = [
    {
      title: isEn ? '● GOOD / NEK STRENGTHS' : '● शुभ / नेक पक्ष',
      body: isEn ? verdict.goodEn : verdict.goodHi,
      color: '#1B6B46',
      bg: '#FAFDFB',
      border: '#BDD8C9',
    },
    {
      title: isEn ? '▲ BAD / WATCH-OUT POINTS' : '▲ सावधानी / अशुभ बिंदु',
      body: isEn ? verdict.badEn : verdict.badHi,
      color: '#9F2B2B',
      bg: '#FFFDFC',
      border: '#DFB8B8',
    },
    {
      title: isEn ? '◆ EVERYDAY LAYMAN REMEDY' : '◆ सरल व्यावहारिक उपाय',
      body: isEn ? verdict.laymanRemedyEn : verdict.laymanRemedyHi,
      color: '#1D4ED8',
      bg: '#F7FAFD',
      border: '#C8D8E8',
    },
    {
      title: isEn ? '★ LAL KITAB HOUSEHOLD UPAAY' : '★ लाल किताब घरेलू उपाय',
      body: isEn ? verdict.lalKitabRemedyEn : verdict.lalKitabRemedyHi,
      color: '#B45309',
      bg: '#FFFDF9',
      border: '#DFCFAF',
    },
  ];

  pillars.forEach((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const px = MARGIN_X + col * (pCardW + 18);
    const py = y + row * (pCardH + 12);

    drawRoundedRect(ctx, px, py, pCardW, pCardH, 8);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = p.color;
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.fillText(p.title, px + 14, py + 26);

    ctx.fillStyle = '#2C241D';
    ctx.font = `500 14.5px ${FONT_SANS}`;
    drawWrappedText(ctx, p.body, px + 14, py + 50, pCardW - 28, 20, 4);
  });

  // Running Age Varshaphal Rotation Table
  y += 2 * (pCardH + 12) + 34;
  y = shell.drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? `Annual Lal Kitab Varshaphal (Running Age ${lk.runningAge} · 35-Year Cycle: ${lk.activeCycle35.planetEn})`
      : `वार्षिक लाल किताब वर्षफल (चलित आयु ${lk.runningAge} · ३५-वर्ष चक्र: ${lk.activeCycle35.planetHi})`,
    isEn ? 'Annual House Shift & Daytime Upaay' : 'वार्षिक भाव-परिवर्तन व उपाय'
  );

  const vCols = [0, 185, 345, 505];
  const vHeaders = isEn
    ? ['Planet', 'House Shift', 'Annual Status', 'Recommended Annual Lal Kitab Upaay']
    : ['ग्रह', 'भाव परिवर्तन', 'वार्षिक स्थिति', 'प्रमुख वार्षिक लाल किताब उपाय'];

  ctx.fillStyle = '#EFE5D5';
  ctx.fillRect(MARGIN_X, y, CONTENT_W, 38);
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(MARGIN_X, y, CONTENT_W, 38);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4A4035';
  ctx.font = `700 15px ${FONT_SANS}`;
  vHeaders.forEach((h, i) => ctx.fillText(h, MARGIN_X + vCols[i] + 10, y + 19));

  y += 38;
  const vrRowH = 54;
  lk.varshaphalShifts.forEach((s, idx) => {
    const ry = y + idx * vrRowH;
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#FAF6EE';
    ctx.fillRect(MARGIN_X, ry, CONTENT_W, vrRowH);
    ctx.strokeStyle = '#E5DAC8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, ry + vrRowH);
    ctx.lineTo(MARGIN_X + CONTENT_W, ry + vrRowH);
    ctx.stroke();

    const mid = ry + vrRowH / 2;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(
      `${s.planet.symbol} ${isEn ? PLANET_NAMES_EN[s.planet.key] : s.planet.nameHi}`,
      MARGIN_X + vCols[0] + 10,
      mid
    );

    ctx.font = `600 15.5px ${FONT_MONO}`;
    ctx.fillStyle = '#4A4035';
    ctx.fillText(`H${s.natalHouse} → H${s.annualHouse}`, MARGIN_X + vCols[1] + 10, mid);

    ctx.fillStyle =
      s.annualVerdict === 'good' ? '#1B6B46' : s.annualVerdict === 'challenging' ? '#9F2B2B' : '#B45309';
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.fillText(
      s.annualVerdict === 'good'
        ? isEn ? '● Nek' : '● नेक'
        : s.annualVerdict === 'challenging'
          ? isEn ? '▲ Upaay' : '▲ उपाय'
          : isEn ? '◆ Mixed' : '◆ मिश्रित',
      MARGIN_X + vCols[2] + 10,
      mid
    );

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#2C241D';
    ctx.font = `500 14.5px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      isEn ? s.remedyEn : s.remedyHi,
      MARGIN_X + vCols[3] + 10,
      ry + 22,
      CONTENT_W - vCols[3] - 20,
      19,
      2
    );
  });
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(MARGIN_X, y - 38, CONTENT_W, 38 + lk.varshaphalShifts.length * vrRowH);

  // Bottom Row: Active Karmic Rins + Teva/Sleeping Planets (Left) | Do-Not-Donate Caution + Golden Rules (Right)
  y += lk.varshaphalShifts.length * vrRowH + 34;
  const bottomH = PAGE_H - y - 104;
  const colW = (CONTENT_W - 20) / 2;

  // Left: Active Karmic Rins + Teva & Sleeping Planets
  drawRoundedRect(ctx, MARGIN_X, y, colW, bottomH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E091C';
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(
    isEn
      ? `ACTIVE KARMIC RINS (${lk.activeExtendedRinCount}/9) & TEVA / SLEEPING PLANETS`
      : `सक्रिय कर्मिक ऋण (${lk.activeExtendedRinCount}/९), टेवा प्रकार एवं सोये ग्रह`,
    MARGIN_X + 16,
    y + 30
  );

  let ly = y + 58;
  const activeTevas = lk.tevaTypes.filter((t) => t.active);
  const sleeping = lk.sleepingPlanets.filter((s) => s.isSleeping);
  ctx.fillStyle = '#4A4035';
  ctx.font = `600 14px ${FONT_SANS}`;
  ctx.fillText(
    `${isEn ? 'Teva Type' : 'टेवा प्रकार'}: ${
      activeTevas.length > 0
        ? activeTevas.map((t) => (isEn ? t.nameEn : t.nameHi)).join(', ')
        : isEn ? 'Balanced Standard Teva' : 'संतुलित सामान्य टेवा'
    }  ·  ${isEn ? 'Sleeping' : 'सोये ग्रह'}: ${
      sleeping.length > 0
        ? sleeping.map((s) => (isEn ? PLANET_NAMES_EN[s.planet.key] : s.planet.nameHi)).join(', ')
        : isEn ? 'None' : 'कोई नहीं'
    }`,
    MARGIN_X + 16,
    ly
  );
  ly += 28;

  const activeRins = lk.extendedRins.filter((r) => r.present).slice(0, 4);
  if (activeRins.length === 0) {
    ctx.fillStyle = '#1B6B46';
    ctx.font = `600 15px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      isEn
        ? '● Clear — No heavy Lal Kitab Karmic Rin pressure detected. Maintain gratitude toward ancestors, elders, and family.'
        : '● शुभ — कोई प्रमुख लाल किताब कर्मिक ऋण सक्रिय नहीं है। पूर्वजों, गुरुजनों व परिवार के प्रति कृतज्ञता बनाए रखें।',
      MARGIN_X + 16,
      ly,
      colW - 32,
      21,
      3
    );
  } else {
    activeRins.forEach((r) => {
      if (ly > y + bottomH - 42) return;
      ctx.fillStyle = '#9F2B2B';
      ctx.font = `700 14.5px ${FONT_SANS}`;
      ctx.fillText(`▲ ${isEn ? r.nameEn : r.nameHi}`, MARGIN_X + 16, ly);
      ctx.fillStyle = '#2C241D';
      ctx.font = `500 14px ${FONT_SANS}`;
      ly = drawWrappedText(ctx, isEn ? r.remedyEn : r.remedyHi, MARGIN_X + 24, ly + 19, colW - 40, 18, 2) + 12;
    });
  }

  // Right: Do-Not-Donate Caution Table & Golden Rules
  const rx = MARGIN_X + colW + 20;
  drawRoundedRect(ctx, rx, y, colW, bottomH, 8);
  ctx.fillStyle = '#FAF6EE';
  ctx.fill();
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#6E091C';
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(
    isEn ? 'DO-NOT-DONATE SAFETY TABLE & GOLDEN RULES' : 'दान सावधानी सारणी (Daan Savdhani) एवं स्वर्ण नियम',
    rx + 16,
    y + 30
  );

  let ry = y + 58;
  lk.donationCautions
    .filter((c) => c.status !== 'safe-to-donate')
    .slice(0, 4)
    .forEach((c) => {
      if (ry > y + bottomH - 72) return;
      ctx.fillStyle = '#9F2B2B';
      ctx.font = `700 14.5px ${FONT_SANS}`;
      ctx.fillText(
        `▲ ${isEn ? `${c.planetEn} (H${c.house}) — ${c.ruleTitleEn}` : `${c.planetHi} (भाव ${c.house}) — ${c.ruleTitleHi}`}`,
        rx + 16,
        ry
      );
      ctx.fillStyle = '#2C241D';
      ctx.font = `500 14px ${FONT_SANS}`;
      ry = drawWrappedText(ctx, isEn ? c.itemsEn : c.itemsHi, rx + 24, ry + 19, colW - 40, 18, 2) + 10;
    });

  ctx.fillStyle = '#1B6B46';
  ctx.font = `600 14px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    isEn
      ? '★ Golden Rule: Perform Lal Kitab Upaay only between Sunrise & Sunset, one primary remedy at a time, continuously for 43 days.'
      : '★ स्वर्ण नियम: सभी लाल किताब उपाय सूर्योदय से सूर्यास्त के बीच, एक समय में एक ही प्रमुख उपाय निरंतर ४३ दिनों तक करें।',
    rx + 16,
    y + bottomH - 48,
    colW - 32,
    19,
    2
  );

  return canvas;
}
