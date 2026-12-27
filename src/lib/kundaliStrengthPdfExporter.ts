import { appNow } from './cityTime';
import { BOOK_REPORT, HIDE_LIFE_TOPICS, houseCells, nakshatraCell, planetCells, TONE_LABEL, yutiCells, type BookCell } from './bookReport';
import { isReportPageHidden } from '../data/unverifiedFeatures';
import { collectKundaliPlainItems, drawPlainItemGrid } from './plainReport';
/**
 * Formatted 6-Page A4 Archival PDF Exporter for Kundali Birth Chart, Planetary Strength &
 * Detailed Real-Life Pros, Cons, Benefits & Practical Solutions (Upaay)
 *
 * Page 1: Birth Dossier Masthead, Side-by-Side D1 Lagna & D9 Navamsha Charts (North or South Indian),
 *         Avakahada Chakra, and Navagraha Sidereal Longitudes, Baladi Avastha & Dignity Table.
 * Page 2: 6-Fold Parashari Shadbala Table, Visual 100% Benchmark Bar Chart, 12-House SAV (337 Bindus),
 *         Functional Roles (Yogakaraka / Badhakesh), and Birth Nakshatra & Pada Deep Profile.
 * Page 3: Detailed Navagraha Analysis (All 9 Planets) — Everyday Meaning, Real-Life Benefits (Pros),
 *         Implementation, and Cons / Precautions & Upaay.
 * Page 4: All 12 Houses (Bhaav & Bhavesh) Real-Life Blueprint — Lord Placement, SAV, Benefits,
 *         Practical Action, and Cons / Precaution for H1 through H12.
 * Page 5: 6 Real-Life Questions (Career, Money, Marriage, Health, Property, Foreign) with Scores,
 *         Pros/Benefits, Action Steps & Cons + Active Auspicious Yogas & Key Parashari Drishti.
 * Page 6: Malefic Precautions & Dosha Radar (Cons, What to Avoid, Solutions/Upaay), Active Dasha
 *         Golden Rule, Next 12-Month Green vs. Caution Windows, and 7-Day Weekday Upaay Schedule.
 *
 * 100% Offline, Zero External Dependencies, Bilingual (English & Hindi).
 */

import { AshtakavargaReport } from './ashtakavarga';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  SevenGrahaKey,
} from './advancedParashariEngine';
import {
  build12MonthOpportunityRoadmap,
  buildDailyMorningBriefAndWeekdayPlan,
  buildLifeTopicExplorer,
} from './engagementInsightsEngine';
import {
  base64ToBytes,
  buildMultiPageA4Pdf,
  CONTENT_W,
  drawNorthIndianChart,
  drawRoundedRect,
  drawSouthIndianChart,
  drawWrappedText,
  FONT_DISPLAY,
  FONT_MONO,
  FONT_SANS,
  getDignityColorHex,
  KundaliExportChartStyle,
  MARGIN_X,
  PAGE_H,
  PAGE_W,
  triggerFileDownload,
} from './kundaliReportExporter';
import { assembleMultiPagePdfAsync } from './pdfWorkerClient';
import { KundaliYogasReport } from './kundaliYogas';
import {
  buildMasterAstrologerConsultation,
  MasterAstrologerConsultation,
} from './masterAstrologerReading';
import { KundaliData, KundaliDoshReport, PlanetKey } from './vedicKundali';
import { VimshottariResult } from './vimshottariDasha';
import { isPushkaraNavamsha } from './kundaliDeepSuiteEngine';
import {
  ALL_KUNDALI_REPORT_PAGE_IDS,
  buildLagnaGemstoneAndRudrakshaSummary,
  KundaliReportPageId,
  renderDashaTransitionsPage,
  renderDivisionalJaiminiPage,
  renderLalKitabFullPage,
  renderLifeEventsSpousePage,
} from './kundaliFullPdfExtraPages';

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

const SEVEN_ORDER: SevenGrahaKey[] = [
  'sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn',
];

export interface KundaliStrengthPdfOptions {
  kundali: KundaliData;
  transitKundali: KundaliData;
  doshReport: KundaliDoshReport;
  yogasReport: KundaliYogasReport;
  ashtakavargaReport: AshtakavargaReport;
  dasha: VimshottariResult;
  chartStyle: KundaliExportChartStyle;
  isEn: boolean;
  selectedDate?: Date;
  selectedPages?: KundaliReportPageId[];
  onProgress?: (page: number, total: number, label: string) => void;
}

function paintPageShell(
  ctx: CanvasRenderingContext2D,
  pageNumber: number,
  totalPages: number,
  subtitle: string,
  userName: string,
  isEn: boolean
) {
  ctx.fillStyle = '#FDFBF7';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  ctx.strokeStyle = '#D4C5B3';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, PAGE_W - 72, PAGE_H - 72);

  ctx.fillStyle = '#6E091C';
  ctx.fillRect(36, 36, PAGE_W - 72, 8);

  const footerY = PAGE_H - 64;
  ctx.strokeStyle = '#DDD1C0';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, footerY - 18);
  ctx.lineTo(PAGE_W - MARGIN_X, footerY - 18);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#645B50';
  ctx.font = `500 18px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    `${userName || (isEn ? 'Birth Horoscope' : 'जन्म कुंडली')}  ·  ${subtitle}`,
    MARGIN_X,
    footerY + 4
  );

  ctx.textAlign = 'right';
  ctx.font = `600 18px ${FONT_MONO}`;
  ctx.fillText(
    `${isEn ? 'Page' : 'पृष्ठ'} ${pageNumber} / ${totalPages}`,
    PAGE_W - MARGIN_X,
    footerY + 4
  );
}

function drawSectionHeading(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  title: string,
  rightNote?: string
): number {
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E091C';
  ctx.font = `700 27px ${FONT_DISPLAY}`;
  ctx.fillText(title, x, y);

  if (rightNote) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#645B50';
    ctx.font = `500 17px ${FONT_MONO}`;
    ctx.fillText(rightNote, MARGIN_X + CONTENT_W, y - 2);
  }

  ctx.strokeStyle = '#D4C5B3';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y + 11);
  ctx.lineTo(MARGIN_X + CONTENT_W, y + 11);
  ctx.stroke();

  return y + 34;
}

function toneHex(tone: 'benefic' | 'balanced' | 'malefic'): string {
  if (tone === 'benefic') return '#1B6B46';
  if (tone === 'malefic') return '#9F2B2B';
  return '#B45309';
}

function toneGlyph(tone: 'benefic' | 'balanced' | 'malefic'): string {
  if (tone === 'benefic') return '●';
  if (tone === 'malefic') return '▲';
  return '◆';
}

// ============================================================================
// PAGE 1: BIRTH DOSSIER, D1 / D9 CHARTS & NAVAGRAHA TABLE
// ============================================================================

function renderPage1BirthChart(
  opts: KundaliStrengthPdfOptions,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { kundali, dasha, chartStyle, isEn } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;

  paintPageShell(
    ctx,
    pageNumber,
    totalPages,
    isEn ? 'Birth Chart (D1 / D9) & Sidereal Navagraha' : 'जन्म कुंडली (D1 / D9) एवं नवग्रह स्पष्ट अंश',
    kundali.name,
    isEn
  );

  let y = 104;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 18px ${FONT_SANS}`;
  ctx.fillText(
    isEn
      ? `COMPLETE ${totalPages}-PAGE VEDIC KUNDALI, PLANETARY STRENGTH, DASHA & LAL KITAB DOSSIER`
      : `संपूर्ण ${totalPages}-पृष्ठ वैदिक जन्म कुंडली, ग्रह-बल, दशा, लाल किताब एवं उपाय विवरणिका`,
    MARGIN_X,
    y
  );

  y += 44;
  ctx.fillStyle = '#1C1814';
  ctx.font = `700 44px ${FONT_DISPLAY}`;
  ctx.fillText(
    kundali.name.trim() || (isEn ? 'Personal Janam Kundali' : 'व्यक्तिगत जन्म कुंडली'),
    MARGIN_X,
    y
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#645B50';
  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillText(
    `${isEn ? 'Lahiri Ayanamsa' : 'लाहिड़ी अयनांश'}: ${kundali.ayanamsaFormatted}`,
    MARGIN_X + CONTENT_W,
    y - 22
  );
  ctx.fillStyle = '#6E091C';
  ctx.font = `600 20px ${FONT_SANS}`;
  ctx.fillText(
    isEn
      ? `Active Dasha: ${PLANET_EN[dasha.activeMahadasha.planet.key as PlanetKey]} / ${PLANET_EN[dasha.activeAntardasha.planet.key as PlanetKey]}`
      : `वर्तमान दशा: ${dasha.activeMahadasha.planet.nameHi} / ${dasha.activeAntardasha.planet.nameHi}`,
    MARGIN_X + CONTENT_W,
    y + 8
  );

  y += 26;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 88, 10);
  ctx.fillStyle = '#F7F1E5';
  ctx.fill();
  ctx.strokeStyle = '#DDD1C0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const metaCols = [
    {
      label: isEn ? 'BIRTH DATE & TIME' : 'जन्म तिथि व समय',
      value: `${kundali.birthDateStr}  ·  ${kundali.birthTimeStr}`,
    },
    {
      label: isEn ? 'BIRTH PLACE' : 'जन्म स्थान',
      value: isEn
        ? `${kundali.city.nameEn ?? kundali.city.nameHi} (${kundali.city.lat.toFixed(2)}°N, ${kundali.city.lon.toFixed(2)}°E)`
        : `${kundali.city.nameHi} (${kundali.city.lat.toFixed(2)}°उ, ${kundali.city.lon.toFixed(2)}°पू)`,
    },
    {
      label: isEn ? 'LAGNA (ASCENDANT)' : 'लग्न एवं अंश',
      value: isEn
        ? `${RASHI_EN[kundali.lagnaRashiIndex]} · ${kundali.avakahada.lagnaDegreeFormatted}`
        : `${kundali.lagnaRashiNameHi} · ${kundali.avakahada.lagnaDegreeFormatted}`,
    },
    {
      label: isEn ? 'MOON RASHI & NAKSHATRA' : 'जन्म राशि व नक्षत्र',
      value: isEn
        ? `${RASHI_EN[kundali.planets.find((p) => p.key === 'moon')!.rashiIndex]} · ${kundali.avakahada.janmaNakshatraHi} P${kundali.avakahada.janmaPada}`
        : `${kundali.avakahada.janmaRashiHi} · ${kundali.avakahada.janmaNakshatraHi} (चरण ${kundali.avakahada.janmaPada})`,
    },
  ];

  const colW = CONTENT_W / 4;
  metaCols.forEach((mc, idx) => {
    const cx = MARGIN_X + idx * colW + 18;
    if (idx > 0) {
      ctx.strokeStyle = '#DFD4C2';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X + idx * colW, y + 14);
      ctx.lineTo(MARGIN_X + idx * colW, y + 74);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#7A6F62';
    ctx.font = `600 14px ${FONT_SANS}`;
    ctx.fillText(mc.label, cx, y + 32);

    ctx.fillStyle = '#1C1814';
    ctx.font = `700 20px ${FONT_SANS}`;
    ctx.fillText(mc.value, cx, y + 66);
  });

  y += 136;
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Birth Charts — Lagna (D1) & Navamsha (D9)'
      : 'जन्म चक्र — लग्न कुंडली (D1) एवं नवांश कुंडली (D9)',
    chartStyle === 'north'
      ? isEn ? 'North Indian Diamond' : 'उत्तर भारतीय शैली'
      : isEn ? 'South Indian Rashi Grid' : 'दक्षिण भारतीय शैली'
  );

  const chartBoxSize = 620;
  const chartGap = CONTENT_W - chartBoxSize * 2;
  const leftChartX = MARGIN_X;
  const rightChartX = MARGIN_X + chartBoxSize + chartGap;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1C1814';
  ctx.font = `700 23px ${FONT_DISPLAY}`;
  ctx.fillText(
    isEn
      ? `Lagna Chart (D1) — ${RASHI_EN[kundali.lagnaRashiIndex]} Ascendant`
      : `लग्न कुंडली (D1) — ${kundali.lagnaRashiNameHi} लग्न`,
    leftChartX + chartBoxSize / 2,
    y + 4
  );
  ctx.fillText(
    isEn
      ? `Navamsha Chart (D9) — ${RASHI_EN[kundali.navamshaLagnaRashiIndex]} Ascendant`
      : `नवांश कुंडली (D9) — ${kundali.navamshaLagnaRashiNameHi} लग्न`,
    rightChartX + chartBoxSize / 2,
    y + 4
  );

  const chartsTopY = y + 20;
  if (chartStyle === 'north') {
    drawNorthIndianChart(
      ctx,
      leftChartX,
      chartsTopY,
      chartBoxSize,
      kundali.houses.map((h) => ({
        houseNumber: h.houseNumber,
        rashiNumber: h.rashiNumber,
        planets: h.planets,
      })),
      'D1 लग्न',
      kundali.lagnaDegreeInRashi
    );
    drawNorthIndianChart(
      ctx,
      rightChartX,
      chartsTopY,
      chartBoxSize,
      kundali.navamshaHouses.map((h) => ({
        houseNumber: h.houseNumber,
        rashiNumber: h.rashiNumber,
        planets: h.planets,
      })),
      'D9 नवांश'
    );
  } else {
    drawSouthIndianChart(
      ctx,
      leftChartX,
      chartsTopY,
      chartBoxSize,
      kundali.houses.map((h) => ({
        houseNumber: h.houseNumber,
        rashiIndex: h.rashiIndex,
        planets: h.planets,
      })),
      'D1 लग्न',
      kundali.lagnaRashiNameHi
    );
    drawSouthIndianChart(
      ctx,
      rightChartX,
      chartsTopY,
      chartBoxSize,
      kundali.navamshaHouses.map((h) => ({
        houseNumber: h.houseNumber,
        rashiIndex: h.rashiIndex,
        planets: h.planets,
      })),
      'D9 नवांश',
      kundali.navamshaLagnaRashiNameHi
    );
  }

  y = chartsTopY + chartBoxSize + 32;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 64, 8);
  ctx.fillStyle = '#F7F1E5';
  ctx.fill();
  ctx.strokeStyle = '#DDD1C0';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const avItems = [
    `${isEn ? 'Syllable' : 'नामाक्षर'}: ${kundali.avakahada.nameSyllableHi}`,
    `${isEn ? 'Gana' : 'गण'}: ${kundali.avakahada.ganaHi}`,
    `${isEn ? 'Nadi' : 'नाड़ी'}: ${kundali.avakahada.nadiHi}`,
    `${isEn ? 'Yoni' : 'योनि'}: ${kundali.avakahada.yoniHi}`,
    `${isEn ? 'Paya' : 'पाया'}: ${kundali.avakahada.payaHi}`,
    `${isEn ? 'Element' : 'तत्व'}: ${kundali.avakahada.tattvaHi}`,
  ];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2A221C';
  ctx.font = `600 18px ${FONT_SANS}`;
  const avStep = CONTENT_W / avItems.length;
  avItems.forEach((txt, i) => {
    ctx.fillText(txt, MARGIN_X + avStep * i + avStep / 2, y + 32);
  });

  y += 116;
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Navagraha Sidereal Longitudes, Baladi Avastha & Dignity'
      : 'नवग्रह स्पष्ट अंश, नक्षत्र, बलादि अवस्था एवं बल तालिका',
    isEn ? '(R) Retrograde · (C) Combust · ★ Vargottama · ✦ Pushkara' : '(व) वक्री · (अ) अस्त · ★ वर्गोत्तम · ✦ पुष्कर'
  );

  const headers = isEn
    ? ['Planet', 'Sign (D1)', 'Degree', 'House', 'Nakshatra / Pada', 'D9 Sign', 'Baladi Avastha', 'Dignity & State']
    : ['ग्रह', 'राशि (D1)', 'अंश', 'भाव', 'नक्षत्र / चरण', 'नवांश (D9)', 'बलादि अवस्था', 'अवस्था व बल'];
  const colXs = [0, 190, 355, 495, 585, 845, 1020, 1215];

  ctx.fillStyle = '#EFE5D5';
  ctx.fillRect(MARGIN_X, y, CONTENT_W, 44);
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(MARGIN_X, y, CONTENT_W, 44);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4A4035';
  ctx.font = `700 17px ${FONT_SANS}`;
  headers.forEach((h, i) => {
    ctx.fillText(h, MARGIN_X + colXs[i] + 12, y + 22);
  });

  y += 44;
  const rowH = 56;
  kundali.planets.forEach((p, idx) => {
    const ry = y + idx * rowH;
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#FAF6EE';
    ctx.fillRect(MARGIN_X, ry, CONTENT_W, rowH);
    ctx.strokeStyle = '#E5DAC8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, ry + rowH);
    ctx.lineTo(MARGIN_X + CONTENT_W, ry + rowH);
    ctx.stroke();

    const flags: string[] = [];
    if (p.isRetrograde) flags.push(isEn ? '(R)' : '(व)');
    if (p.isCombust) flags.push(isEn ? '(C)' : '(अ)');
    if (p.inGrahaYuddha) flags.push(isEn ? 'War' : 'युद्ध');

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    ctx.fillStyle = '#1C1814';
    ctx.font = `700 19px ${FONT_SANS}`;
    ctx.fillText(
      `${p.symbol} ${isEn ? PLANET_EN[p.key] : p.nameHi} ${flags.join(' ')}`.trim(),
      MARGIN_X + colXs[0] + 12,
      ry + rowH / 2
    );

    ctx.fillStyle = '#2C241D';
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillText(
      isEn ? RASHI_EN[p.rashiIndex] : p.rashiNameHi,
      MARGIN_X + colXs[1] + 12,
      ry + rowH / 2
    );

    ctx.font = `600 18px ${FONT_MONO}`;
    ctx.fillText(p.degreeFormatted, MARGIN_X + colXs[2] + 12, ry + rowH / 2);
    ctx.fillText(`H${p.house}`, MARGIN_X + colXs[3] + 12, ry + rowH / 2);

    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillText(
      `${p.nakshatraNameHi} · P${p.nakshatraPada}`,
      MARGIN_X + colXs[4] + 12,
      ry + rowH / 2
    );

    const isVarg = p.rashiIndex === p.navamshaRashiIndex;
    const isPushkara = isPushkaraNavamsha(p.siderealLon);
    ctx.fillStyle = isVarg || isPushkara ? '#1B6B46' : '#2C241D';
    ctx.font = isVarg || isPushkara ? `700 18px ${FONT_SANS}` : `500 18px ${FONT_SANS}`;
    ctx.fillText(
      `${isEn ? RASHI_EN[p.navamshaRashiIndex] : p.navamshaRashiNameHi}${isVarg ? ' ★' : ''}${isPushkara ? ' ✦' : ''}`,
      MARGIN_X + colXs[5] + 12,
      ry + rowH / 2
    );

    ctx.fillStyle = '#52473C';
    ctx.font = `500 17px ${FONT_SANS}`;
    ctx.fillText(
      (isEn ? p.baladiAvasthaLabelEn : p.baladiAvasthaLabelHi) ?? '—',
      MARGIN_X + colXs[6] + 12,
      ry + rowH / 2
    );

    ctx.fillStyle = p.hasNeechaBhanga ? '#B83B1D' : getDignityColorHex(p.dignity);
    ctx.font = `700 17px ${FONT_SANS}`;
    ctx.fillText(
      p.hasNeechaBhanga
        ? isEn ? 'Neecha Bhanga' : 'नीच भंग राजयोग'
        : p.dignityLabelHi,
      MARGIN_X + colXs[7] + 12,
      ry + rowH / 2
    );
  });

  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(MARGIN_X, y - 44, CONTENT_W, 44 + kundali.planets.length * rowH);

  return canvas;
}

const TONE_HEX = { good: '#1B6B46', mixed: '#B45309', care: '#9F2B2B' } as const;

/** किताब वाले फल के डिब्बे। नीचे का किनारा लौटाता है */
function drawBookCells(ctx: CanvasRenderingContext2D, cells: BookCell[], y: number, cols: 1 | 2, cardH: number, isEn: boolean): number {
  const gap = 14;
  const w = (CONTENT_W - gap * (cols - 1)) / cols;
  cells.forEach((c, i) => {
    const x = MARGIN_X + (i % cols) * (w + gap);
    const cy = y + Math.floor(i / cols) * (cardH + gap);
    drawRoundedRect(ctx, x, cy, w, cardH, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#D4C5B3';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6E091C';
    ctx.font = `700 21px ${FONT_SANS}`;
    ctx.fillText(c.title, x + 18, cy + 34);
    if (c.tone) {
      ctx.textAlign = 'right';
      ctx.fillStyle = TONE_HEX[c.tone];
      ctx.font = `700 18px ${FONT_SANS}`;
      ctx.fillText(TONE_LABEL[c.tone][isEn ? 1 : 0], x + w - 18, cy + 34);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#1C1814';
    ctx.font = `500 20px ${FONT_SANS}`;
    drawWrappedText(ctx, c.text, x + 18, cy + 66, w - 36, 28, Math.floor((cardH - 84) / 28));
    ctx.fillStyle = '#645B50';
    ctx.font = `500 15px ${FONT_SANS}`;
    ctx.fillText(c.source, x + 18, cy + cardH - 14);
  });
  return y + Math.ceil(cells.length / cols) * (cardH + gap);
}

// ============================================================================
// PAGE 2: SHADBALA MATRIX, BENCHMARK CHART, SAV 337 & NAKSHATRA PROFILE
// ============================================================================

function renderPage2PlanetaryStrength(
  opts: KundaliStrengthPdfOptions,
  consultation: MasterAstrologerConsultation,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { kundali, ashtakavargaReport, isEn } = opts;
  const shadbala = calculateFullShadbala(kundali);
  const functional = analyzeLagnaFunctionalNature(kundali);
  const { nakshatra } = consultation;

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;

  paintPageShell(
    ctx,
    pageNumber,
    totalPages,
    isEn ? 'Planetary Strength (Shadbala & SAV) + Birth Nakshatra' : 'षड्बल, सर्वाष्टकवर्ग एवं जन्म नक्षत्र विश्लेषण',
    kundali.name,
    isEn
  );

  let y = 110;

  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn ? '6-Fold Parashari Shadbala (Planetary Strength Matrix)' : 'षड्बल (६-स्तरीय शास्त्रीय ग्रह बल तालिका)',
    isEn ? 'Values in Virupas (60 Virupas = 1 Rupa)' : 'मान विरूपों में (६० विरूप = १ रूप)'
  );

  const sbHeaders = isEn
    ? ['Planet', 'Sthana', 'Dig', 'Kala', 'Cheshta', 'Naisarg.', 'Drik', 'Rupas', 'Req.', 'Ratio', 'Ishta / Kashta']
    : ['ग्रह', 'स्थान', 'दिग', 'काल', 'चेष्टा', 'नैसर्गिक', 'दृष्टि', 'कुल रूप', 'न्यून.', 'अनुपात', 'इष्ट / कष्ट'];
  const sbCols = [0, 185, 305, 415, 535, 655, 785, 905, 1055, 1165, 1300];

  ctx.fillStyle = '#EFE5D5';
  ctx.fillRect(MARGIN_X, y, CONTENT_W, 42);
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(MARGIN_X, y, CONTENT_W, 42);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4A4035';
  ctx.font = `700 16px ${FONT_SANS}`;
  sbHeaders.forEach((h, i) => {
    ctx.fillText(h, MARGIN_X + sbCols[i] + 10, y + 21);
  });

  y += 42;
  const sbRowH = 52;
  SEVEN_ORDER.forEach((key, idx) => {
    const sb = shadbala.planets[key];
    const ry = y + idx * sbRowH;
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#FAF6EE';
    ctx.fillRect(MARGIN_X, ry, CONTENT_W, sbRowH);
    ctx.strokeStyle = '#E5DAC8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, ry + sbRowH);
    ctx.lineTo(MARGIN_X + CONTENT_W, ry + sbRowH);
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    ctx.fillStyle = '#1C1814';
    ctx.font = `700 18px ${FONT_SANS}`;
    ctx.fillText(
      `${sb.symbol} ${isEn ? sb.nameEn : sb.nameHi} (#${sb.rank})`,
      MARGIN_X + sbCols[0] + 10,
      ry + sbRowH / 2
    );

    ctx.fillStyle = '#3B322A';
    ctx.font = `500 17px ${FONT_MONO}`;
    ctx.fillText(sb.sthanaBala.toFixed(1), MARGIN_X + sbCols[1] + 10, ry + sbRowH / 2);
    ctx.fillText(sb.digBala.toFixed(1), MARGIN_X + sbCols[2] + 10, ry + sbRowH / 2);
    ctx.fillText(sb.kalaBala.toFixed(1), MARGIN_X + sbCols[3] + 10, ry + sbRowH / 2);
    ctx.fillText(sb.cheshtaBala.toFixed(1), MARGIN_X + sbCols[4] + 10, ry + sbRowH / 2);
    ctx.fillText(sb.naisargikaBala.toFixed(1), MARGIN_X + sbCols[5] + 10, ry + sbRowH / 2);
    ctx.fillText(
      `${sb.drikBala >= 0 ? '+' : ''}${sb.drikBala.toFixed(1)}`,
      MARGIN_X + sbCols[6] + 10,
      ry + sbRowH / 2
    );

    ctx.fillStyle = '#1C1814';
    ctx.font = `700 18px ${FONT_MONO}`;
    ctx.fillText(`${sb.totalRupas.toFixed(2)}`, MARGIN_X + sbCols[7] + 10, ry + sbRowH / 2);

    ctx.fillStyle = '#645B50';
    ctx.font = `500 16px ${FONT_MONO}`;
    ctx.fillText(`${sb.requiredRupas.toFixed(1)}`, MARGIN_X + sbCols[8] + 10, ry + sbRowH / 2);

    const pct = Math.round(sb.strengthRatio * 100);
    ctx.fillStyle = sb.strengthRatio >= 1.1 ? '#1B6B46' : sb.strengthRatio >= 0.95 ? '#B45309' : '#9F2B2B';
    ctx.font = `700 18px ${FONT_MONO}`;
    ctx.fillText(`${pct}%`, MARGIN_X + sbCols[9] + 10, ry + sbRowH / 2);

    ctx.fillStyle = '#4A4035';
    ctx.font = `500 16px ${FONT_MONO}`;
    ctx.fillText(
      `${sb.ishtaPhala.toFixed(0)} / ${sb.kashtaPhala.toFixed(0)}`,
      MARGIN_X + sbCols[10] + 10,
      ry + sbRowH / 2
    );
  });

  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(MARGIN_X, y - 42, CONTENT_W, 42 + SEVEN_ORDER.length * sbRowH);

  // Visual Benchmark Bars
  y += SEVEN_ORDER.length * sbRowH + 46;
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn ? 'Visual Shadbala Benchmark Comparison (% of Classical Minimum)' : 'षड्बल तुलनात्मक शक्ति ग्राफ़ (न्यूनतम मानक का %)',
    isEn
      ? `Strongest: ${shadbala.strongestPlanet.nameEn} · Weakest: ${shadbala.weakestPlanet.nameEn}`
      : `सर्वाधिक बली: ${shadbala.strongestPlanet.nameHi} · न्यून बल: ${shadbala.weakestPlanet.nameHi}`
  );

  const chartBoxH = 290;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, chartBoxH, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DDD1C0';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const barLabelW = 190;
  const barAreaX = MARGIN_X + barLabelW;
  const barAreaW = CONTENT_W - barLabelW - 150;
  const maxPctScale = 160;
  const benchmarkX = barAreaX + (100 / maxPctScale) * barAreaW;

  ctx.save();
  ctx.strokeStyle = '#6E091C';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(benchmarkX, y + 16);
  ctx.lineTo(benchmarkX, y + chartBoxH - 32);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#6E091C';
  ctx.font = `600 14px ${FONT_MONO}`;
  ctx.fillText(isEn ? '100% Classical Benchmark' : '१००% शास्त्रीय मानक', benchmarkX, y + chartBoxH - 12);

  shadbala.rankedList.forEach((sb, idx) => {
    const rowY = y + 22 + idx * 34;
    const pct = Math.round(sb.strengthRatio * 100);
    const barW = Math.min(barAreaW, (Math.min(maxPctScale, pct) / maxPctScale) * barAreaW);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillText(`${sb.symbol} ${isEn ? sb.nameEn : sb.nameHi}`, MARGIN_X + 20, rowY + 10);

    ctx.fillStyle = '#F2EBE0';
    drawRoundedRect(ctx, barAreaX, rowY, barAreaW, 20, 5);
    ctx.fill();

    ctx.fillStyle =
      sb.strengthRatio >= 1.1 ? '#1B6B46' : sb.strengthRatio >= 0.95 ? '#C26D1F' : '#9F2B2B';
    drawRoundedRect(ctx, barAreaX, rowY, Math.max(12, barW), 20, 5);
    ctx.fill();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 16px ${FONT_MONO}`;
    ctx.fillText(`${pct}% (${sb.totalRupas.toFixed(1)}R)`, MARGIN_X + CONTENT_W - 18, rowY + 10);
  });

  // 12-House SAV Strip + Functional Nature
  y += chartBoxH + 46;
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn ? '12-House Sarvashtakavarga (337 Bindus) & Lagna Roles' : '१२-भाव सर्वाष्टकवर्ग (३३७ बिंदु) एवं लग्न भूमिका',
    isEn ? 'Over 30 strong · 25–30 medium · under 25 weak' : '30 से ज़्यादा प्रबल · 25–30 मध्यम · 25 से कम कमज़ोर'
  );

  const savCellW = CONTENT_W / 12;
  const savBoxH = 98;
  ashtakavargaReport.houses.forEach((h, idx) => {
    const cx = MARGIN_X + idx * savCellW;
    ctx.fillStyle = h.savBindus > 30 ? '#EDF7F1' : h.savBindus <= 24 ? '#FCEEEE' : '#FAF6EE';
    ctx.fillRect(cx, y, savCellW, savBoxH);
    ctx.strokeStyle = '#D4C5B3';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx, y, savCellW, savBoxH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#645B50';
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText(`H${h.houseNumber}`, cx + savCellW / 2, y + 20);

    ctx.fillStyle = h.savBindus > 30 ? '#1B6B46' : h.savBindus <= 24 ? '#9F2B2B' : '#9A6314';
    ctx.font = `700 28px ${FONT_MONO}`;
    ctx.fillText(String(h.savBindus), cx + savCellW / 2, y + 52);

    ctx.fillStyle = '#4A4035';
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(
      isEn ? RASHI_EN[h.rashiIndex].slice(0, 3) : h.rashiNameHi.slice(0, 5),
      cx + savCellW / 2,
      y + 82
    );
  });

  y += savBoxH + 14;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 48, 8);
  ctx.fillStyle = '#F7F1E5';
  ctx.fill();
  ctx.strokeStyle = '#DDD1C0';
  ctx.lineWidth = 1;
  ctx.stroke();

  const yogakarakaStr =
    functional.yogakarakaKeys.length > 0
      ? functional.yogakarakaKeys
          .map((k) => (isEn ? PLANET_EN[k] : shadbala.planets[k]?.nameHi || k))
          .join(', ')
      : isEn ? 'Combined Benefics' : 'संयुक्त शुभ ग्रह';

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1B6B46';
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(
    `● ${isEn ? 'Yogakaraka (Key Fortune Planet)' : 'योगकारक (राजयोग कारक)'}: ${yogakarakaStr}`,
    MARGIN_X + 18,
    y + 24
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9F2B2B';
  ctx.fillText(
    `▲ ${isEn ? 'Badhakesh (Watch Point)' : 'बाधकेश (सावधानी)'}: ${
      isEn ? `${PLANET_EN[functional.badhakeshKey]} (H${functional.badhakaHouse})` : `${functional.badhakeshNameHi} (${functional.badhakaHouse}वाँ भाव)`
    }`,
    MARGIN_X + CONTENT_W - 18,
    y + 24
  );

  // Birth Nakshatra Deep Profile (Pros, Cons & Upaay)
  y += 96;
  if (BOOK_REPORT) {
    drawBookCells(ctx, [nakshatraCell(kundali, isEn)], y, 1, 140, isEn);
    return canvas;
  }
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? `Birth Nakshatra Deep Analysis: ${nakshatra.nameEn} (Pada ${nakshatra.pada})`
      : `जन्म नक्षत्र गहन विश्लेषण: ${nakshatra.nameHi} (चरण ${nakshatra.pada})`,
    isEn ? `Archetype: ${nakshatra.archetypeEn}` : `स्वभाव: ${nakshatra.archetypeHi}`
  );

  const nakBoxH = 440;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, nakBoxH, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const halfW = (CONTENT_W - 44) / 2;
  const col1X = MARGIN_X + 22;
  const col2X = MARGIN_X + 22 + halfW + 22;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Left: Personality & Pros/Benefits
  ctx.fillStyle = '#1B6B46';
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(isEn ? '● CORE PERSONALITY & REAL-LIFE BENEFITS (PROS)' : '● मूल व्यक्तित्व एवं व्यावहारिक लाभ (सकारात्मक पक्ष)', col1X, y + 34);
  ctx.fillStyle = '#1C1814';
  ctx.font = `500 17px ${FONT_SANS}`;
  const afterNak1 = drawWrappedText(
    ctx,
    isEn ? nakshatra.everydayPersonalityEn : nakshatra.everydayPersonalityHi,
    col1X,
    y + 66,
    halfW - 12,
    25,
    4
  );

  ctx.fillStyle = '#6E091C';
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(isEn ? 'Career, Money & Relationship Edge:' : 'करियर, धन व रिश्तों में स्वाभाविक बढ़त:', col1X, afterNak1 + 18);
  ctx.fillStyle = '#3B322A';
  ctx.font = `500 16px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    isEn
      ? `${nakshatra.careerAndMoneyEdgeEn} ${nakshatra.relationshipStyleEn}`
      : `${nakshatra.careerAndMoneyEdgeHi} ${nakshatra.relationshipStyleHi}`,
    col1X,
    afterNak1 + 46,
    halfW - 12,
    24,
    6
  );

  // Vertical divider
  ctx.strokeStyle = '#E5DAC8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X + CONTENT_W / 2, y + 18);
  ctx.lineTo(MARGIN_X + CONTENT_W / 2, y + nakBoxH - 18);
  ctx.stroke();

  // Right: Cons / Blind-Spot + Practical Solution / Upaay
  ctx.fillStyle = '#9F2B2B';
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(isEn ? '▲ BLIND-SPOTS & CONS TO WATCH' : '▲ नक्षत्र की कमज़ोरियाँ व सावधानी बिंदु (नकारात्मक पक्ष)', col2X, y + 34);
  ctx.fillStyle = '#1C1814';
  ctx.font = `500 17px ${FONT_SANS}`;
  const afterNak2 = drawWrappedText(
    ctx,
    isEn ? nakshatra.blindSpotPrecautionEn : nakshatra.blindSpotPrecautionHi,
    col2X,
    y + 66,
    halfW - 12,
    25,
    4
  );

  ctx.fillStyle = '#1B6B46';
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(isEn ? '● PRACTICAL SOLUTION & REAL-LIFE UPAAY:' : '● व्यावहारिक समाधान एवं दैनिक उपाय:', col2X, afterNak2 + 18);
  ctx.fillStyle = '#2C241D';
  ctx.font = `500 16px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    isEn
      ? `${nakshatra.realLifeImplementationEn} ${nakshatra.padaNuanceEn}`
      : `${nakshatra.realLifeImplementationHi} ${nakshatra.padaNuanceHi}`,
    col2X,
    afterNak2 + 46,
    halfW - 12,
    24,
    6
  );

  return canvas;
}

// ============================================================================
// PAGE 3: ALL 9 PLANETS (NAVAGRAHA) — REAL-LIFE PROS, CONS & SOLUTIONS
// ============================================================================

function renderPage3AllNinePlanets(
  opts: KundaliStrengthPdfOptions,
  consultation: MasterAstrologerConsultation,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { kundali, isEn } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;

  paintPageShell(
    ctx,
    pageNumber,
    totalPages,
    BOOK_REPORT ? (isEn ? 'What Each Planet Gives in Its House' : 'नौ ग्रह अपने भाव में क्या देते हैं') : isEn ? 'Navagraha Detailed Analysis (Pros, Cons & Upaay)' : 'नवग्रह विस्तृत फलादेश (लाभ, सावधानी एवं उपाय)',
    kundali.name,
    isEn
  );

  let y = 108;
  if (BOOK_REPORT) {
    y = drawSectionHeading(ctx, MARGIN_X, y, isEn ? 'Shown only when two old texts agree' : 'वही फल जो कम से कम दो पुराने ग्रंथों में मिला', '');
    drawBookCells(ctx, planetCells(kundali, isEn), y, 1, 196, isEn);
    return canvas;
  }
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'All 9 Planets — Everyday Effects, Benefits (Pros), Challenges (Cons) & Upaay'
      : 'संपूर्ण नवग्रह विश्लेषण — जीवन प्रभाव, लाभ (Pros), सावधानी (Cons) एवं उपाय',
    isEn ? '30-Year Astrologer Plain-Language Breakdown' : '३०-वर्षीय अनुभवी आचार्य सरल फलादेश'
  );

  const cardH = 216;
  const gapY = 12;

  consultation.planets.forEach((p, idx) => {
    const cy = y + idx * (cardH + gapY);
    drawRoundedRect(ctx, MARGIN_X, cy, CONTENT_W, cardH, 8);
    ctx.fillStyle = p.isMaleficAlert ? '#FFFDFB' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = p.isMaleficAlert ? '#D9B6B6' : '#D4C5B3';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Header band inside planet card
    ctx.fillStyle = p.isMaleficAlert ? '#FCEEEE' : '#F7F1E5';
    ctx.fillRect(MARGIN_X + 1, cy + 1, CONTENT_W - 2, 40);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 19px ${FONT_SANS}`;
    ctx.fillText(
      `${p.symbol} ${isEn ? p.nameEn : p.nameHi}  ·  ${
        isEn ? `House ${p.house} (${p.rashiEn} ${p.degreeFormatted})` : `${p.house}वाँ भाव (${p.rashiHi} ${p.degreeFormatted})`
      }`,
      MARGIN_X + 16,
      cy + 21
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = toneHex(p.tone);
    ctx.font = `700 17px ${FONT_SANS}`;
    ctx.fillText(
      `${toneGlyph(p.tone)} ${isEn ? p.verdictLabelEn : p.verdictLabelHi}  ·  ${isEn ? p.functionalRoleEn : p.functionalRoleHi}`,
      MARGIN_X + CONTENT_W - 16,
      cy + 21
    );

    // 3 structured columns inside card: Meaning/Pros | Action/Benefits | Cons & Upaay
    const innerY = cy + 62;
    const colW = (CONTENT_W - 48) / 3;
    const x1 = MARGIN_X + 16;
    const x2 = x1 + colW + 8;
    const x3 = x2 + colW + 8;

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    ctx.fillStyle = '#6E091C';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(isEn ? 'EVERYDAY EFFECT & MEANING' : 'सामान्य जीवन में प्रभाव', x1, innerY);
    ctx.fillStyle = '#2C241D';
    ctx.font = `500 15px ${FONT_SANS}`;
    drawWrappedText(ctx, isEn ? p.plainMeaningEn : p.plainMeaningHi, x1, innerY + 22, colW - 8, 21, 5);

    ctx.fillStyle = '#1B6B46';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(isEn ? '● BENEFITS (PROS) & ACTION' : '● लाभ (Pros) व व्यावहारिक उपयोग', x2, innerY);
    ctx.fillStyle = '#2C241D';
    ctx.font = `500 15px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      isEn ? p.realLifeImplementationEn : p.realLifeImplementationHi,
      x2,
      innerY + 22,
      colW - 8,
      21,
      5
    );

    ctx.fillStyle = p.isMaleficAlert ? '#9F2B2B' : '#B45309';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(
      isEn ? '▲ CONS / PRECAUTION & UPAAY' : '▲ सावधानी (Cons) एवं उपाय',
      x3,
      innerY
    );
    ctx.fillStyle = '#2C241D';
    ctx.font = `500 15px ${FONT_SANS}`;
    drawWrappedText(ctx, isEn ? p.precautionEn : p.precautionHi, x3, innerY + 22, colW - 8, 21, 5);
  });

  return canvas;
}

// ============================================================================
// PAGE 4: ALL 12 HOUSES (BHAAV & BHAVESH) — PROS, CONS & UPAAY
// ============================================================================

function renderPage4AllTwelveHouses(
  opts: KundaliStrengthPdfOptions,
  consultation: MasterAstrologerConsultation,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { kundali, isEn } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;

  paintPageShell(
    ctx,
    pageNumber,
    totalPages,
    BOOK_REPORT ? (isEn ? 'Where Each House’s Lord Sits' : 'हर भाव का स्वामी कहाँ बैठा है') : isEn ? 'All 12 Houses (Bhaav & Bhavesh) Real-Life Blueprint' : 'संपूर्ण १२ भाव एवं भावेश व्यावहारिक फल व उपाय',
    kundali.name,
    isEn
  );

  let y = 108;
  if (BOOK_REPORT) {
    y = drawSectionHeading(ctx, MARGIN_X, y, isEn ? 'Brihat Parashara, chapter 24' : 'बृहत् पाराशर होरा शास्त्र, अध्याय 24', '');
    drawBookCells(ctx, houseCells(kundali, isEn), y, 2, 320, isEn);
    return canvas;
  }
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'All 12 Houses (Bhaav) — Bhavesh Results, Benefits, Actions & Precautions'
      : 'संपूर्ण १२ भाव (Bhaav) — भावेश स्थिति, लाभ, व्यावहारिक उपयोग व सावधानियाँ',
    isEn ? 'H1 to H12 Complete Life-Domain Guide' : 'प्रथम से द्वादश भाव संपूर्ण जीवन मानचित्र'
  );

  const cardW = (CONTENT_W - 20) / 2;
  const cardH = 330;
  const gapY = 14;

  consultation.houses.forEach((h, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = MARGIN_X + col * (cardW + 20);
    const cy = y + row * (cardH + gapY);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = h.tone === 'malefic' ? '#D9B6B6' : '#D4C5B3';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Header band
    ctx.fillStyle = '#F7F1E5';
    ctx.fillRect(cx + 1, cy + 1, cardW - 2, 42);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6E091C';
    ctx.font = `700 18px ${FONT_SANS}`;
    ctx.fillText(
      isEn ? `H${h.houseNumber}: ${h.titleEn}` : `${h.houseNumber}वाँ भाव: ${h.titleHi}`,
      cx + 14,
      cy + 22
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = toneHex(h.tone);
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText(
      `${toneGlyph(h.tone)} SAV ${h.savBindus} · ${
        isEn ? `${h.lordNameEn}→H${h.lordPlacedHouse}` : `${h.lordNameHi}→${h.lordPlacedHouse}`
      }`,
      cx + cardW - 14,
      cy + 22
    );

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    // Bhavesh Insight / Pros
    ctx.fillStyle = '#1C1814';
    ctx.font = `500 15px ${FONT_SANS}`;
    const afterInsight = drawWrappedText(
      ctx,
      isEn ? h.bhaveshInsightEn : h.bhaveshInsightHi,
      cx + 14,
      cy + 66,
      cardW - 28,
      21,
      4
    );

    // Real-life implementation (Pros/Benefit)
    ctx.fillStyle = '#1B6B46';
    ctx.font = `600 15px ${FONT_SANS}`;
    const afterAction = drawWrappedText(
      ctx,
      `${isEn ? '● Benefit / Do: ' : '● लाभ / करें: '}${isEn ? h.realLifeImplementationEn : h.realLifeImplementationHi}`,
      cx + 14,
      afterInsight + 10,
      cardW - 28,
      20,
      3
    );

    // Cons / Precaution & Upaay
    ctx.fillStyle = '#9F2B2B';
    ctx.font = `600 15px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `${isEn ? '▲ Caution / Upaay: ' : '▲ सावधानी / उपाय: '}${isEn ? h.precautionEn : h.precautionHi}`,
      cx + 14,
      afterAction + 8,
      cardW - 28,
      20,
      3
    );
  });

  return canvas;
}

// ============================================================================
// PAGE 5: 6 LIFE TOPICS (PROS, CONS, UPAAY) + ACTIVE YOGAS & DRISHTI
// ============================================================================

function renderPage5LifeTopicsAndYogas(
  opts: KundaliStrengthPdfOptions,
  consultation: MasterAstrologerConsultation,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { kundali, doshReport, yogasReport, ashtakavargaReport, dasha, isEn } = opts;
  const topics = buildLifeTopicExplorer({
    kundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  });

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;

  paintPageShell(
    ctx,
    pageNumber,
    totalPages,
    HIDE_LIFE_TOPICS ? (isEn ? 'Yogas, Doshas and Planets Together' : 'योग, दोष और साथ बैठे ग्रह') : isEn ? '6 Life Areas, Auspicious Yogas, 6-Dosha Audit & Drishti' : '६ जीवन क्षेत्र, शुभ योग, ६-दोष परीक्षण एवं ग्रह दृष्टि',
    kundali.name,
    isEn
  );

  let y = 108;
  const cardH = 310;
  const gapY = 14;
  if (!HIDE_LIFE_TOPICS) {
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? '6 Core Life Domains — Strengths, Real-Life Benefits, Actions & Precautions'
      : '६ प्रमुख जीवन प्रश्न — करियर, धन, विवाह, स्वास्थ्य, संपत्ति व विदेश फल',
    isEn ? 'D1 + Divisional Charts (D9/D10/D2) + SAV' : 'लग्न + वर्ग कुंडली (D9/D10/D2) + SAV'
  );

  const cardW = (CONTENT_W - 20) / 2;

  topics.forEach((t, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = MARGIN_X + col * (cardW + 20);
    const cy = y + row * (cardH + gapY);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#D4C5B3';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#F7F1E5';
    ctx.fillRect(cx + 1, cy + 1, cardW - 2, 46);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 19px ${FONT_SANS}`;
    ctx.fillText(isEn ? t.titleEn : t.titleHi, cx + 14, cy + 24);

    ctx.textAlign = 'right';
    ctx.fillStyle = toneHex(t.tone);
    ctx.font = `700 18px ${FONT_MONO}`;
    ctx.fillText(`${toneGlyph(t.tone)} ${t.score}/100`, cx + cardW - 14, cy + 24);

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#645B50';
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillText(isEn ? t.keyFactorsEn : t.keyFactorsHi, cx + 14, cy + 70);

    ctx.fillStyle = '#1C1814';
    ctx.font = `500 16px ${FONT_SANS}`;
    const afterAns = drawWrappedText(
      ctx,
      isEn ? t.plainAnswerEn : t.plainAnswerHi,
      cx + 14,
      cy + 98,
      cardW - 28,
      22,
      4
    );

    ctx.fillStyle = '#1B6B46';
    ctx.font = `600 15px ${FONT_SANS}`;
    const afterAct = drawWrappedText(
      ctx,
      `${isEn ? '● Benefit / Action: ' : '● लाभ / क्या करें: '}${isEn ? t.actionStepEn : t.actionStepHi}`,
      cx + 14,
      afterAns + 10,
      cardW - 28,
      21,
      3
    );

    ctx.fillStyle = '#9F2B2B';
    ctx.font = `600 15px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `${isEn ? '▲ Precaution / Avoid: ' : '▲ सावधानी / क्या टालें: '}${isEn ? t.precautionEn : t.precautionHi}`,
      cx + 14,
      afterAct + 8,
      cardW - 28,
      21,
      3
    );
  });
  y += 3 * (cardH + gapY) + 22;
  }

  // Complete 6-Dosha Audit Strip
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? `Dosha Check (${doshReport.presentCount} Active / ${doshReport.clearCount} Clear)`
      : `दोष परीक्षण (${doshReport.presentCount} सक्रिय / ${doshReport.clearCount} दोष-मुक्त)`,
    doshReport.overallStatusHi
  );

  const dCellW = CONTENT_W / Math.max(1, Math.min(6, doshReport.items.length));
  const dBoxH = 84;
  doshReport.items.slice(0, 6).forEach((d, idx) => {
    const dx = MARGIN_X + idx * dCellW;
    ctx.fillStyle = d.present ? '#FCEEEE' : '#EDF7F1';
    ctx.fillRect(dx, y, dCellW, dBoxH);
    ctx.strokeStyle = '#D4C5B3';
    ctx.lineWidth = 1;
    ctx.strokeRect(dx, y, dCellW, dBoxH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 14.5px ${FONT_SANS}`;
    ctx.fillText(d.nameHi, dx + dCellW / 2, y + 26);

    ctx.fillStyle = d.present ? '#9F2B2B' : '#1B6B46';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(
      d.present ? `▲ ${d.severityLabelHi}` : isEn ? '● Clear' : '● दोष-मुक्त',
      dx + dCellW / 2,
      y + 56
    );
  });

  // Bottom Section: Active Yogas + Key Drishti
  y += dBoxH + 34;
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? `Active Auspicious Yogas (${yogasReport.activeAuspicious.length}) ${HIDE_LIFE_TOPICS ? '' : ' & Major Planetary Aspects (Drishti)'}`
      : `सक्रिय शुभ योग (${yogasReport.activeAuspicious.length})`,
    isEn ? '' : ''
  );

  // जीवन के विषय छिपे हों तो जगह ज़्यादा है, इसलिए अक्षर बड़े
  const big = HIDE_LIFE_TOPICS ? 6 : 0;
  const bottomH = Math.min(PAGE_H - y - 108, HIDE_LIFE_TOPICS ? 1100 : Infinity);
  const colW = (CONTENT_W - 20) / 2;

  // Left box: Active Yogas
  drawRoundedRect(ctx, MARGIN_X, y, colW, bottomH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1B6B46';
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(
    isEn ? '● Yogas formed in full' : '● पूरे बने शुभ योग',
    MARGIN_X + 16,
    y + 32
  );

  let yy = y + 60;
  const yogasToShow = yogasReport.activeAuspicious.slice(0, HIDE_LIFE_TOPICS ? 9 : 5);
  if (yogasToShow.length === 0) {
    ctx.fillStyle = '#4A4035';
    ctx.font = `500 16px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      isEn
        ? 'No good yoga is formed in full.'
        : 'कोई शुभ योग पूरा नहीं बना।',
      MARGIN_X + 16,
      yy,
      colW - 32,
      23,
      4
    );
  } else {
    yogasToShow.forEach((yg) => {
      if (yy > y + bottomH - 40) return;
      ctx.fillStyle = '#1C1814';
      ctx.font = `700 ${16 + big}px ${FONT_SANS}`;
      ctx.fillText(`• ${yg.nameHi} (${yg.statusLabelHi})`, MARGIN_X + 16, yy);
      ctx.fillStyle = '#4A4035';
      ctx.font = `500 ${14.5 + big}px ${FONT_SANS}`;
      yy = drawWrappedText(ctx, big ? `${yg.significanceHi} (${isEn ? yg.source.en : yg.source.hi})` : yg.significanceHi, MARGIN_X + 26, yy + 20 + big, colW - 42, 19 + big * 1.5, big ? 5 : 3) + 10 + big;
    });
  }

  // Right box: Top Active Drishti
  const rx = MARGIN_X + colW + 20;
  drawRoundedRect(ctx, rx, y, colW, bottomH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#6E091C';
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(
    BOOK_REPORT ? (isEn ? '◆ Planets sitting together' : '◆ साथ बैठे ग्रह') : isEn ? '◆ MAJOR PLANETARY ASPECTS (DRISHTI) & PRECAUTIONS' : '◆ प्रमुख ग्रह दृष्टियाँ (Drishti) व व्यावहारिक प्रभाव',
    rx + 16,
    y + 32
  );

  let dy = y + 60;
  if (BOOK_REPORT) {
    const pairs = yutiCells(kundali, isEn);
    if (pairs.length === 0) {
      ctx.fillStyle = '#4A4035';
      ctx.font = `500 16px ${FONT_SANS}`;
      ctx.fillText(isEn ? 'No two planets share a sign.' : 'कोई दो ग्रह एक राशि में नहीं हैं।', rx + 16, dy);
    }
    pairs.forEach((c) => {
      if (dy > y + bottomH - 60) return;
      ctx.fillStyle = TONE_HEX[c.tone!];
      ctx.font = `700 22px ${FONT_SANS}`;
      ctx.fillText(`${c.title} (${TONE_LABEL[c.tone!][isEn ? 1 : 0]})`, rx + 16, dy);
      ctx.fillStyle = '#4A4035';
      ctx.font = `500 20px ${FONT_SANS}`;
      dy = drawWrappedText(ctx, `${c.text} (${c.source})`, rx + 24, dy + 28, colW - 40, 28, 5) + 16;
    });
    return canvas;
  }
  const drishtisToShow = consultation.drishtis.slice(0, 5);
  if (drishtisToShow.length === 0) {
    ctx.fillStyle = '#4A4035';
    ctx.font = `500 16px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      isEn
        ? 'Planets act cleanly in their respective houses without heavy cross-aspect friction.'
        : 'आपकी कुंडली में ग्रह बिना तीव्र दृष्टि-टकराव के स्वतंत्र और स्पष्ट परिणाम देते हैं।',
      rx + 16,
      dy,
      colW - 32,
      23,
      3
    );
  } else {
    drishtisToShow.forEach((d) => {
      if (dy > y + bottomH - 40) return;
      ctx.fillStyle = toneHex(d.tone);
      ctx.font = `700 15.5px ${FONT_SANS}`;
      ctx.fillText(
        `${toneGlyph(d.tone)} ${d.fromSymbol} ${isEn ? d.fromNameEn : d.fromNameHi} (H${d.fromHouse}) → ${d.toSymbol} ${isEn ? d.toNameEn : d.toNameHi} (H${d.toHouse})`,
        rx + 16,
        dy
      );
      ctx.fillStyle = '#4A4035';
      ctx.font = `500 14.5px ${FONT_SANS}`;
      dy =
        drawWrappedText(
          ctx,
          isEn ? `${d.plainLifeEffectEn} Caution: ${d.precautionEn}` : `${d.plainLifeEffectHi} सावधानी: ${d.precautionHi}`,
          rx + 24,
          dy + 20,
          colW - 40,
          19,
          3
        ) + 10;
    });
  }

  return canvas;
}

// ============================================================================
// PAGE 6: MALEFIC PRECAUTIONS RADAR, 12-MONTH ROADMAP & 7-DAY UPAAY SCHEDULE
// ============================================================================

function renderPage6PrecautionsAndUpaay(
  opts: KundaliStrengthPdfOptions,
  consultation: MasterAstrologerConsultation,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { kundali, transitKundali, ashtakavargaReport, dasha, isEn } = opts;
  const refDate = opts.selectedDate ?? appNow();
  const functional = analyzeLagnaFunctionalNature(kundali);
  const gemSlots = buildLagnaGemstoneAndRudrakshaSummary(kundali, functional);

  const roadmap = build12MonthOpportunityRoadmap({
    kundali,
    ashtakavargaReport,
    birthDateStr: kundali.birthDateStr,
    birthTimeStr: kundali.birthTimeStr,
    birthCity: kundali.city,
    startDate: refDate,
  });

  const { weekdayPlan } = buildDailyMorningBriefAndWeekdayPlan({
    kundali,
    transitKundali,
    dasha,
    selectedDate: refDate,
  });

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;

  paintPageShell(
    ctx,
    pageNumber,
    totalPages,
    isEn
      ? 'Malefic Precautions, 12-Month Windows, Gemstones & 7-Day Upaay Plan'
      : 'अशुभ सावधानियाँ, १२-माह अवसर, रत्न-रुद्राक्ष एवं ७-दिवसीय उपाय',
    kundali.name,
    isEn
  );

  let y = 108;

  // Section 1: Prioritized Malefic & Dosha Precautions Radar
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? `Malefic Precautions, Cons & Practical Remedies (Upaay) — ${consultation.precautions.length} Key Points`
      : `अशुभ प्रभाव, सावधानियाँ (Cons) एवं व्यावहारिक समाधान (Upaay) — ${consultation.precautions.length} मुख्य बिंदु`,
    isEn ? 'Calm, Actionable Safeguards — Zero Fear' : 'शांत व व्यावहारिक बचाव — बिना किसी भय के'
  );

  const precautionsToShow = consultation.precautions.slice(0, 4);
  const pCardW = (CONTENT_W - 20) / 2;
  const pCardH = 224;
  const pGapY = 12;

  if (precautionsToShow.length === 0) {
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 110, 8);
    ctx.fillStyle = '#EDF7F1';
    ctx.fill();
    ctx.strokeStyle = '#1B6B46';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#1B6B46';
    ctx.font = `700 20px ${FONT_SANS}`;
    ctx.fillText(
      isEn
        ? '● No Severe Malefic Red Flags Detected — Maintain Steady Daily Discipline & Gratitude'
        : '● कुंडली में कोई तीव्र अशुभ दोष नहीं मिला — नियमित अनुशासन और सात्त्विक जीवनशैली बनाए रखें',
      MARGIN_X + 24,
      y + 62
    );
    y += 140;
  } else {
    precautionsToShow.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = MARGIN_X + col * (pCardW + 20);
      const cy = y + row * (pCardH + pGapY);

      drawRoundedRect(ctx, cx, cy, pCardW, pCardH, 8);
      ctx.fillStyle = '#FFFDFB';
      ctx.fill();
      ctx.strokeStyle = item.severity === 'high' ? '#C98989' : '#D4C5B3';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = item.severity === 'high' ? '#FCEEEE' : '#F7F1E5';
      ctx.fillRect(cx + 1, cy + 1, pCardW - 2, 42);

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = item.severity === 'high' ? '#9F2B2B' : '#B45309';
      ctx.font = `700 16px ${FONT_SANS}`;
      ctx.fillText(
        `${item.severity === 'high' ? '▲' : '◆'} ${isEn ? item.titleEn : item.titleHi}`,
        cx + 14,
        cy + 22
      );

      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#2C241D';
      ctx.font = `500 15px ${FONT_SANS}`;
      const afterWhy = drawWrappedText(
        ctx,
        isEn ? item.whyItMattersInRealLifeEn : item.whyItMattersInRealLifeHi,
        cx + 14,
        cy + 66,
        pCardW - 28,
        20,
        3
      );

      ctx.fillStyle = '#9F2B2B';
      ctx.font = `600 14.5px ${FONT_SANS}`;
      const afterAvoid = drawWrappedText(
        ctx,
        `${isEn ? 'Avoid: ' : 'क्या टालें: '}${isEn ? item.whatToAvoidEn : item.whatToAvoidHi}`,
        cx + 14,
        afterWhy + 8,
        pCardW - 28,
        20,
        2
      );

      ctx.fillStyle = '#1B6B46';
      ctx.font = `600 14.5px ${FONT_SANS}`;
      drawWrappedText(
        ctx,
        `${isEn ? 'Upaay / Solution: ' : 'समाधान / उपाय: '}${isEn ? item.whatToDoInsteadEn : item.whatToDoInsteadHi}`,
        cx + 14,
        afterAvoid + 8,
        pCardW - 28,
        20,
        3
      );
    });
    const rowsUsed = Math.ceil(precautionsToShow.length / 2);
    y += rowsUsed * (pCardH + pGapY) + 28;
  }

  // Section 2: Active Dasha Golden Rule & Next 12-Month Windows
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Next 12-Month Opportunity Roadmap (Green vs. Caution Windows)'
      : 'आगामी १२ माह का अवसर मानचित्र (शुभ अवसर बनाम सावधानी माह)',
    isEn ? 'Based on Antardasha + Live Jupiter/Saturn/Sun Transits' : 'अन्तर्दशा + गुरु/शनि/सूर्य गोचर आधारित'
  );

  // Active Dasha brief strip
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 74, 8);
  ctx.fillStyle = '#F7F1E5';
  ctx.fill();
  ctx.strokeStyle = '#DDD1C0';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E091C';
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(
    isEn ? 'GOLDEN RULE FOR CURRENT DASHA CHAPTER:' : 'वर्तमान महादशा / अन्तर्दशा का स्वर्ण नियम:',
    MARGIN_X + 18,
    y + 26
  );
  ctx.fillStyle = '#1C1814';
  ctx.font = `500 15.5px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    isEn ? consultation.executiveBrief.goldenRuleNowEn : consultation.executiveBrief.goldenRuleNowHi,
    MARGIN_X + 18,
    y + 50,
    CONTENT_W - 36,
    20,
    2
  );

  y += 90;
  const mCellW = CONTENT_W / 12;
  const mBoxH = 128;
  roadmap.forEach((m, idx) => {
    const mx = MARGIN_X + idx * mCellW;
    ctx.fillStyle = m.tier === 'green' ? '#EDF7F1' : m.tier === 'caution' ? '#FCEEEE' : '#FAF6EE';
    ctx.fillRect(mx, y, mCellW, mBoxH);
    ctx.strokeStyle = '#D4C5B3';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx, y, mCellW, mBoxH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#4A4035';
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.fillText(isEn ? m.shortLabelEn : m.shortLabelHi, mx + mCellW / 2, y + 22);

    ctx.fillStyle = m.tier === 'green' ? '#1B6B46' : m.tier === 'caution' ? '#9F2B2B' : '#B45309';
    ctx.font = `700 26px ${FONT_MONO}`;
    ctx.fillText(String(m.score), mx + mCellW / 2, y + 58);

    ctx.font = `600 13px ${FONT_SANS}`;
    ctx.fillText(
      m.tier === 'green'
        ? isEn ? '● Green' : '● शुभ'
        : m.tier === 'caution'
          ? isEn ? '▲ Care' : '▲ सतर्क'
          : isEn ? '◆ Steady' : '◆ सम',
      mx + mCellW / 2,
      y + 92
    );

    ctx.fillStyle = '#645B50';
    ctx.font = `500 12px ${FONT_MONO}`;
    ctx.fillText(`J:H${m.jupiterHouseFromMoon}`, mx + mCellW / 2, y + 114);
  });

  // Section 3: Personalized Lagna-Safe Gemstone (Ratna) & Rudraksha Strip
  y += mBoxH + 34;
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Lagna-Based Gemstone (Ratna) & Rudraksha Guide (Benefics vs. Avoid)'
      : 'लग्न आधारित अनुकूल रत्न (Ratna) एवं रुद्राक्ष संदर्शिका',
    isEn ? 'Derived from Yogakaraka & Functional Lords' : 'लग्नेश, योगकारक व भाग्येश आधारित'
  );

  const gGap = 14;
  const gCardW = (CONTENT_W - gGap * (gemSlots.length - 1)) / Math.max(1, gemSlots.length);
  const gCardH = 124;
  gemSlots.forEach((g, idx) => {
    const gx = MARGIN_X + idx * (gCardW + gGap);
    drawRoundedRect(ctx, gx, y, gCardW, gCardH, 8);
    ctx.fillStyle = g.tone === 'avoid' ? '#FFFDFC' : '#FAFDFB';
    ctx.fill();
    ctx.strokeStyle = g.tone === 'avoid' ? '#DFB8B8' : '#BDD8C9';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = g.tone === 'avoid' ? '#9F2B2B' : '#1B6B46';
    ctx.font = `700 13.5px ${FONT_SANS}`;
    ctx.fillText(
      `${g.tone === 'avoid' ? '▲' : '●'} ${isEn ? g.roleEn : g.roleHi}`,
      gx + 12,
      y + 24
    );

    ctx.fillStyle = '#1C1814';
    ctx.font = `700 16.5px ${FONT_SANS}`;
    ctx.fillText(isEn ? g.gemEn : g.gemHi, gx + 12, y + 52);

    ctx.fillStyle = '#4A4035';
    ctx.font = `500 13.5px ${FONT_SANS}`;
    ctx.fillText(
      `${isEn ? g.metalEn : g.metalHi} · ${isEn ? g.fingerEn : g.fingerHi}`,
      gx + 12,
      y + 78
    );

    ctx.fillStyle = '#6E091C';
    ctx.font = `600 13.5px ${FONT_SANS}`;
    ctx.fillText(
      `${isEn ? g.dayEn : g.dayHi} · ${isEn ? 'Rudraksha' : 'रुद्राक्ष'}: ${isEn ? g.rudrakshaEn : g.rudrakshaHi}`,
      gx + 12,
      y + 104
    );
  });

  // Section 4: Complete 7-Day Weekday Personalized Upaay Schedule
  y += gCardH + 34;
  y = drawSectionHeading(
    ctx,
    MARGIN_X,
    y,
    isEn
      ? 'Personalized 7-Day Weekly Remedy & Habit Schedule (Upaay)'
      : 'व्यक्तिगत ७-दिवसीय साप्ताहिक उपाय एवं जीवनशैली सारणी',
    isEn ? '★ Marks Your High-Priority Planetary Days' : '★ आपकी कुंडली के प्रमुख प्राथमिकता वाले वार'
  );

  const wRowH = 68;
  weekdayPlan.forEach((d, idx) => {
    const wy = y + idx * wRowH;
    if (wy + wRowH > PAGE_H - 92) return;

    ctx.fillStyle = d.isPriorityPlanet ? '#F7F1E5' : idx % 2 === 0 ? '#FFFFFF' : '#FAF8F4';
    ctx.fillRect(MARGIN_X, wy, CONTENT_W, wRowH);
    ctx.strokeStyle = '#DFD4C2';
    ctx.lineWidth = 1;
    ctx.strokeRect(MARGIN_X, wy, CONTENT_W, wRowH);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    ctx.fillStyle = d.isPriorityPlanet ? '#6E091C' : '#1C1814';
    ctx.font = `700 17px ${FONT_SANS}`;
    ctx.fillText(
      `${d.planetSymbol} ${isEn ? d.dayFullEn : d.dayFullHi}${d.isPriorityPlanet ? ' ★' : ''}`,
      MARGIN_X + 16,
      wy + 22
    );

    ctx.fillStyle = '#645B50';
    ctx.font = `600 13.5px ${FONT_SANS}`;
    ctx.fillText(
      `${isEn ? d.planetNameEn : d.planetNameHi} · ${isEn ? d.priorityTagEn : d.priorityTagHi}`,
      MARGIN_X + 16,
      wy + 46
    );

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#1B6B46';
    ctx.font = `700 15.5px ${FONT_SANS}`;
    ctx.fillText(isEn ? d.habitTitleEn : d.habitTitleHi, MARGIN_X + 340, wy + 25);

    ctx.fillStyle = '#2C241D';
    ctx.font = `500 14.5px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      isEn ? d.habitDetailEn : d.habitDetailHi,
      MARGIN_X + 340,
      wy + 47,
      CONTENT_W - 360,
      18,
      2
    );
  });

  return canvas;
}

export async function downloadKundaliStrengthPdf(
  opts: KundaliStrengthPdfOptions
): Promise<{ filename: string; pageCount: number }> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const consultation = buildMasterAstrologerConsultation({
    kundali: opts.kundali,
    transitKundali: opts.transitKundali,
    doshReport: opts.doshReport,
    yogasReport: opts.yogasReport,
    ashtakavargaReport: opts.ashtakavargaReport,
    dasha: opts.dasha,
  });

  const refDate = opts.selectedDate ?? appNow();
  const requestedSet = new Set<KundaliReportPageId>(
    opts.selectedPages && opts.selectedPages.length > 0
      ? opts.selectedPages
      : ALL_KUNDALI_REPORT_PAGE_IDS
  );

  const shellFns = { paintPageShell, drawSectionHeading };

  const allRenderers: {
    id: KundaliReportPageId;
    label: string;
    run: (pageNumber: number, totalPages: number) => HTMLCanvasElement;
  }[] = [
    {
      id: 'charts',
      label: opts.isEn ? 'Birth Charts (D1 / D9) & Navagraha' : 'जन्म कुंडली एवं नवग्रह',
      run: (p, t) => renderPage1BirthChart(opts, p, t),
    },
    {
      id: 'vargaJaimini',
      label: opts.isEn ? 'Divisional Charts, Jaimini & Elements' : 'वर्ग कुंडली, जैमिनी व तत्व',
      run: (p, t) =>
        renderDivisionalJaiminiPage(
          {
            kundali: opts.kundali,
            chartStyle: opts.chartStyle,
            isEn: opts.isEn,
            pageNumber: p,
            totalPages: t,
          },
          shellFns
        ),
    },
    {
      id: 'shadbala',
      label: opts.isEn ? 'Shadbala Strength, SAV & Nakshatra' : 'षड्बल, SAV एवं जन्म नक्षत्र',
      run: (p, t) => renderPage2PlanetaryStrength(opts, consultation, p, t),
    },
    {
      id: 'planets',
      label: opts.isEn ? 'All 9 Planets' : 'नवग्रह फल',
      run: (p, t) => renderPage3AllNinePlanets(opts, consultation, p, t),
    },
    {
      id: 'houses',
      label: opts.isEn ? 'All 12 Houses (Bhaav) Blueprint' : '१२ भाव व भावेश फल',
      run: (p, t) => renderPage4AllTwelveHouses(opts, consultation, p, t),
    },
    {
      id: 'domainsYogasDoshas',
      label: opts.isEn ? 'Yogas and Doshas' : 'योग व दोष',
      run: (p, t) => renderPage5LifeTopicsAndYogas(opts, consultation, p, t),
    },
    {
      id: 'dashaTransitions',
      label: opts.isEn ? '120-Year Dasha' : '१२०-वर्ष दशा',
      run: (p, t) =>
        renderDashaTransitionsPage(
          {
            kundali: opts.kundali,
            dasha: opts.dasha,
            selectedDate: refDate,
            isEn: opts.isEn,
            pageNumber: p,
            totalPages: t,
          },
          shellFns
        ),
    },
    {
      id: 'lifeEventsSpouse',
      label: opts.isEn ? 'Life Events & Spouse Profile' : 'जीवन मोड़ व जीवनसाथी',
      run: (p, t) =>
        renderLifeEventsSpousePage(
          {
            kundali: opts.kundali,
            dasha: opts.dasha,
            selectedDate: refDate,
            isEn: opts.isEn,
            pageNumber: p,
            totalPages: t,
          },
          shellFns
        ),
    },
    {
      id: 'precautionsGemsUpaay',
      label: opts.isEn ? 'Precautions, 12-Month, Gems & Weekly Upaay' : 'सावधानियाँ, रत्न व उपाय सारणी',
      run: (p, t) => renderPage6PrecautionsAndUpaay(opts, consultation, p, t),
    },
    {
      id: 'lalKitab',
      label: opts.isEn ? 'Lal Kitab, Varshaphal, Rins & Layman Guide' : 'लाल किताब, वर्षफल, ऋण व सरल उपाय',
      run: (p, t) =>
        renderLalKitabFullPage(
          {
            kundali: opts.kundali,
            ashtakavargaReport: opts.ashtakavargaReport,
            selectedDate: refDate,
            isEn: opts.isEn,
            pageNumber: p,
            totalPages: t,
          },
          shellFns
        ),
    },
    {
      id: 'plainSummary',
      label: opts.isEn ? 'The Whole Report in Simple Words' : 'पूरी रिपोर्ट आसान भाषा में',
      run: (p, t) => {
        const canvas = document.createElement('canvas');
        canvas.width = PAGE_W;
        canvas.height = PAGE_H;
        const ctx = canvas.getContext('2d')!;
        const title = opts.isEn ? 'The Whole Report in Simple Words' : 'पूरी रिपोर्ट आसान भाषा में';
        paintPageShell(ctx, p, t, title, opts.kundali.name, opts.isEn);
        const top = drawSectionHeading(ctx, MARGIN_X, 104, title);
        drawPlainItemGrid(
          ctx,
          collectKundaliPlainItems({ ...opts, date: refDate }),
          { x: MARGIN_X, y: top, w: CONTENT_W, bottom: PAGE_H - 110 },
          opts.isEn
        );
        return canvas;
      },
    },
  ];

  const activeRenderers = allRenderers.filter((r) => requestedSet.has(r.id) && !isReportPageHidden(r.id));
  const totalPages = activeRenderers.length;
  const pages: { jpegBytes: Uint8Array; width: number; height: number }[] = [];

  for (let i = 0; i < totalPages; i++) {
    opts.onProgress?.(i + 1, totalPages, activeRenderers[i].label);
    // Allow browser UI paint between canvas pages
    await new Promise((r) => window.setTimeout(r, 12));
    const canvas = activeRenderers[i].run(i + 1, totalPages);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const base64 = dataUrl.split(',')[1];
    if (!base64) throw new Error('Failed to encode PDF page');
    pages.push({
      jpegBytes: base64ToBytes(base64),
      width: canvas.width,
      height: canvas.height,
    });
  }

  const pdfBlob = await assembleMultiPagePdfAsync(
    pages,
    {
      title: `Kundali Analysis Dossier - ${opts.kundali.birthDateStr}`,
      subject: `${totalPages}-Page Complete Vedic Kundali, Strength, Dasha & Lal Kitab Report`,
    },
    (pct, label) => {
      opts.onProgress?.(totalPages, totalPages, `${label} (${pct}%)`);
    }
  );
  const cleanName = opts.kundali.name
    .trim()
    .replace(/[^\w\u0900-\u097F-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const filename = `${cleanName || 'kundali'}-full-${totalPages}page-report-${opts.kundali.birthDateStr}.pdf`;
  triggerFileDownload(pdfBlob, filename);

  return { filename, pageCount: totalPages };
}
