import { appNow } from './cityTime';
import { dashaLine } from './bookReport';
import { isHidden } from '../data/unverifiedFeatures';
import { collectKundaliPlainItems, drawPlainItemGrid } from './plainReport';
import {
  AshtakavargaReport,
  calculateAshtakavarga,
} from './ashtakavarga';
import {
  EvaluatedGrahaRemedy,
  GrahaNakshatraRemedyReport,
  buildGrahaNakshatraRemedyReport,
} from './grahaNakshatraRemedies';
import {
  AnalyzedKundaliYoga,
  KundaliYogasReport,
  analyzeKundaliYogas,
} from './kundaliYogas';
import {
  CONTENT_W,
  FONT_DISPLAY,
  FONT_MONO,
  FONT_SANS,
  KundaliExportChartStyle,
  MARGIN_X,
  PAGE_H,
  PAGE_W,
  PdfExportQuality,
  base64ToBytes,
  buildMultiPageA4Pdf,
  drawNorthIndianChart,
  drawRoundedRect,
  drawSouthIndianChart,
  drawWrappedText,
  getDignityColorHex,
  getSeverityColorHex,
  resolvePdfJpegQuality,
  triggerFileDownload,
} from './kundaliReportExporter';
import { assembleMultiPagePdfAsync } from './pdfWorkerClient';
import {
  KundaliData,
  KundaliDoshReport,
  calculateKundaliDoshas,
} from './vedicKundali';
import {
  VimshottariResult,
  calculateVimshottariDasha,
} from './vimshottariDasha';
import { buildComprehensiveDashaAnalysis } from './vedicDashaPsychology';
import { buildLalKitabDeepSuite } from './lalKitabDeepEngine';

export type JanamPatrikaSectionKey =
  | 'cover'
  | 'chartsAndPlanets'
  | 'dasha120'
  | 'yogas'
  | 'doshas'
  | 'remedies'
  | 'lalKitab'
  | 'plainSummary';

export type JanamPatrikaSectionsConfig = Record<JanamPatrikaSectionKey, boolean>;

export const DEFAULT_JANAM_PATRIKA_SECTIONS: JanamPatrikaSectionsConfig = {
  cover: true,
  chartsAndPlanets: true,
  dasha120: true,
  yogas: true,
  doshas: true,
  remedies: true,
  lalKitab: true,
  plainSummary: true,
};

export interface JanamPatrikaSectionMeta {
  key: JanamPatrikaSectionKey;
  chapterNumHi: string;
  titleHi: string;
  subtitleHi: string;
}

export const JANAM_PATRIKA_SECTION_META: JanamPatrikaSectionMeta[] = [
  {
    key: 'cover',
    chapterNumHi: '०१',
    titleHi: 'आवरण पृष्ठ एवं जन्म विवरण',
    subtitleHi: 'पारंपरिक मंगलाचरण, संपूर्ण जन्म विवरण, अवकाहड़ा सार एवं पत्रिका अनुक्रमणिका',
  },
  {
    key: 'chartsAndPlanets',
    chapterNumHi: '०२',
    titleHi: 'लग्न (D1), नवांश (D9), अवकाहड़ा व नवग्रह तालिका',
    subtitleHi: 'जन्म व नवांश चक्र, १२ अवकाहड़ा तत्व, नवग्रह स्पष्ट अंश एवं सर्वाष्टकवर्ग बल',
  },
  {
    key: 'dasha120',
    chapterNumHi: '०३',
    titleHi: '१२० वर्षीय विंशोत्तरी महादशा व अन्तर्दशा सारणी',
    subtitleHi: 'जन्म दशा शेष, वर्तमान सक्रिय दशा, ९ महादशाएँ एवं संपूर्ण ८१ अन्तर्दशा तिथियाँ',
  },
  {
    key: 'yogas',
    chapterNumHi: '०४',
    titleHi: 'संपूर्ण वैदिक योग विश्लेषण (१२ प्रमुख योग)',
    subtitleHi: 'गजकेसरी, बुधादित्य, पंच महापुरुष, धनयोग, राजयोग व संयम योगों का विस्तृत फल',
  },
  {
    key: 'doshas',
    chapterNumHi: '०५',
    titleHi: isHidden('other-doshas') ? 'मंगल दोष व साढ़ेसाती परीक्षण' : 'संपूर्ण कुंडली दोष परीक्षण (६ प्रमुख दोष)',
    subtitleHi: isHidden('other-doshas') ? 'मंगल दोष और शनि साढ़ेसाती की स्थिति' : 'मंगल, कालसर्प, पितृ, ग्रहण, गुरु-चांडाल व शनि साढ़ेसाती की तीव्रता एवं शांति',
  },
  {
    key: 'remedies',
    chapterNumHi: '०६',
    titleHi: 'व्यक्तिगत वैदिक उपाय, ग्रह शांति व नक्षत्र साधना',
    subtitleHi: 'नवग्रह बल स्कोर, प्राथमिकता उपाय, जन्म नक्षत्र साधना, मंत्र व वर्तमान दशा उपाय',
  },
  {
    key: 'lalKitab',
    chapterNumHi: '०७',
    titleHi: 'लाल किताब विश्लेषण, वर्षफल, कर्मिक ऋण व सरल जीवन उपाय',
    subtitleHi: 'नेक/बद ग्रह संतुलन, चलित आयु वर्षफल भाव-परिवर्तन, सक्रिय ऋण, दान सावधानी व घरेलू उपाय',
  },
  {
    key: 'plainSummary',
    chapterNumHi: '०८',
    titleHi: 'पूरी पत्रिका आसान भाषा में',
    subtitleHi: 'ताकत, चालू साल, योग और दोष: मतलब, असर और क्या करें',
  },
];

export interface JanamPatrikaExportOptions {
  kundali: KundaliData;
  chartStyle: KundaliExportChartStyle;
  gotra?: string;
  sections?: Partial<JanamPatrikaSectionsConfig>;
  doshReport?: KundaliDoshReport;
  yogasReport?: KundaliYogasReport;
  dasha?: VimshottariResult;
  ashtakavarga?: AshtakavargaReport;
  /** ऐप में चुनी तारीख; दशा, गोचर और मिला-जुला नतीजा इसी दिन के लिए */
  selectedDate?: Date;
  onProgress?: (current: number, total: number, labelHi: string) => void;
}

export interface RenderedPatrikaPage {
  key: JanamPatrikaSectionKey;
  titleHi: string;
  pageNumber: number;
  totalPages: number;
  canvas: HTMLCanvasElement;
}

interface ResolvedPatrikaBundle {
  selectedDate: Date;
  kundali: KundaliData;
  chartStyle: KundaliExportChartStyle;
  gotra: string;
  doshReport: KundaliDoshReport;
  yogasReport: KundaliYogasReport;
  dasha: VimshottariResult;
  ashtakavarga: AshtakavargaReport;
  remedyReport: GrahaNakshatraRemedyReport;
}

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

function toDevanagariNum(n: number): string {
  return String(n)
    .split('')
    .map((ch) => {
      const idx = Number(ch);
      return Number.isNaN(idx) ? ch : DEVANAGARI_DIGITS[idx];
    })
    .join('');
}

function formatCompactDate(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function drawEllipsizedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  let clipped = text;
  while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  ctx.fillText(`${clipped.trim()}…`, x, y);
}

function createA4Canvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('कैनवास संदर्भ उपलब्ध नहीं है।');
  }
  return { canvas, ctx };
}

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number
) {
  ctx.save();
  ctx.strokeStyle = '#B83B1D';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x, y + dy * 44);
  ctx.lineTo(x, y);
  ctx.lineTo(x + dx * 44, y);
  ctx.stroke();

  ctx.strokeStyle = '#C8A252';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + dx * 12, y + dy * 32);
  ctx.lineTo(x + dx * 12, y + dy * 12);
  ctx.lineTo(x + dx * 32, y + dy * 12);
  ctx.stroke();

  ctx.fillStyle = '#B83B1D';
  ctx.beginPath();
  ctx.arc(x + dx * 12, y + dy * 12, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPageChromeBase(ctx: CanvasRenderingContext2D, isCover: boolean) {
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  if (isCover) {
    // Rich ceremonial border for cover page
    ctx.strokeStyle = '#B83B1D';
    ctx.lineWidth = 3.2;
    ctx.strokeRect(32, 32, PAGE_W - 64, PAGE_H - 64);

    ctx.strokeStyle = '#C8A252';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(46, 46, PAGE_W - 92, PAGE_H - 92);

    ctx.strokeStyle = '#E4DDD1';
    ctx.lineWidth = 1;
    ctx.strokeRect(56, 56, PAGE_W - 112, PAGE_H - 112);

    drawCornerOrnament(ctx, 64, 64, 1, 1);
    drawCornerOrnament(ctx, PAGE_W - 64, 64, -1, 1);
    drawCornerOrnament(ctx, 64, PAGE_H - 64, 1, -1);
    drawCornerOrnament(ctx, PAGE_W - 64, PAGE_H - 64, -1, -1);
  } else {
    ctx.strokeStyle = '#C8BCA8';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(32, 32, PAGE_W - 64, PAGE_H - 64);

    ctx.strokeStyle = '#E4DDD1';
    ctx.lineWidth = 1;
    ctx.strokeRect(42, 42, PAGE_W - 84, PAGE_H - 84);
  }
}

function drawRunningHeader(
  ctx: CanvasRenderingContext2D,
  kundali: KundaliData,
  eyebrowHi: string,
  titleHi: string,
  pageNumber: number,
  totalPages: number
) {
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 16px ${FONT_SANS}`;
  const nativeTag = kundali.name.trim() ? ` · ${kundali.name.trim()}` : '';
  ctx.fillText(`${eyebrowHi}${nativeTag}`, MARGIN_X, 64);

  ctx.fillStyle = '#1C1814';
  ctx.font = `400 34px ${FONT_DISPLAY}`;
  ctx.fillText(titleHi, MARGIN_X, 94);

  // Right metadata
  ctx.textAlign = 'right';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText(
    `पृष्ठ ${toDevanagariNum(pageNumber)} / ${toDevanagariNum(totalPages)}`,
    PAGE_W - MARGIN_X,
    66
  );

  ctx.fillStyle = '#645B50';
  ctx.font = `500 15px ${FONT_MONO}`;
  ctx.fillText(
    `${kundali.birthDateStr}  |  ${kundali.birthTimeStr}`,
    PAGE_W - MARGIN_X,
    94
  );

  ctx.font = `500 14.5px ${FONT_SANS}`;
  ctx.fillText(
    `${kundali.city.nameHi} · ${kundali.lagnaRashiNameHi} लग्न · ${kundali.avakahada.janmaRashiHi} राशि`,
    PAGE_W - MARGIN_X,
    120
  );

  // Divider
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, 158);
  ctx.lineTo(PAGE_W - MARGIN_X, 158);
  ctx.strokeStyle = '#D8CFC0';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawRunningFooter(
  ctx: CanvasRenderingContext2D,
  pageNumber: number,
  totalPages: number
) {
  ctx.save();
  const footerY = PAGE_H - 76;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, footerY - 14);
  ctx.lineTo(PAGE_W - MARGIN_X, footerY - 14);
  ctx.strokeStyle = '#D8CFC0';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#645B50';
  ctx.font = `500 13.5px ${FONT_SANS}`;
  ctx.fillText(
    'सूर्य पंचांग — लाहिड़ी चित्रपक्ष अयनांश आधारित संपूर्ण वैदिक जन्म पत्रिका',
    MARGIN_X,
    footerY
  );

  ctx.textAlign = 'right';
  const todayStr = appNow().toLocaleDateString('hi-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  ctx.fillText(
    `निर्मित तिथि: ${todayStr}  ·  पृष्ठ ${toDevanagariNum(pageNumber)} / ${toDevanagariNum(totalPages)}`,
    PAGE_W - MARGIN_X,
    footerY
  );
  ctx.restore();
}

function drawSuryaMandalaEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number
) {
  ctx.save();
  // Outer dotted/ringed mandala
  ctx.strokeStyle = '#C8A252';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#DFD2B8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, outerRadius - 10, 0, Math.PI * 2);
  ctx.stroke();

  // 16 Surya rays / lotus petals
  const rays = 16;
  for (let i = 0; i < rays; i++) {
    const angle = (i * Math.PI * 2) / rays;
    const isMajor = i % 2 === 0;
    const rStart = outerRadius * 0.56;
    const rEnd = isMajor ? outerRadius - 12 : outerRadius - 22;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * rStart, cy + Math.sin(angle) * rStart);
    ctx.lineTo(cx + Math.cos(angle) * rEnd, cy + Math.sin(angle) * rEnd);
    ctx.strokeStyle = isMajor ? '#B83B1D' : '#C8A252';
    ctx.lineWidth = isMajor ? 2.4 : 1.5;
    ctx.stroke();
  }

  // Inner sacred medallion
  ctx.fillStyle = '#FBF5F0';
  ctx.beginPath();
  ctx.arc(cx, cy, outerRadius * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#B83B1D';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Sacred Om symbol centered
  ctx.fillStyle = '#B83B1D';
  ctx.font = `400 ${Math.round(outerRadius * 0.62)}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ॐ', cx, cy + 4);
  ctx.restore();
}

// ============================================================================
// PAGE 1: DEDICATED CEREMONIAL COVER PAGE
// ============================================================================

function renderCoverPage(
  bundle: ResolvedPatrikaBundle,
  tocEntries: { pageNumber: number; meta: JanamPatrikaSectionMeta }[],
  totalPages: number
): HTMLCanvasElement {
  const { canvas, ctx } = createA4Canvas();
  const { kundali, gotra, dasha, doshReport, yogasReport } = bundle;

  drawPageChromeBase(ctx, true);

  // Sacred Invocation
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 24px ${FONT_SANS}`;
  ctx.fillText('॥ श्री गणेशाय नमः ॥', PAGE_W / 2, 92);

  ctx.fillStyle = '#645B50';
  ctx.font = `500 17px ${FONT_SANS}`;
  ctx.fillText(
    'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ। निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥',
    PAGE_W / 2,
    132
  );

  // Surya-Mandala Emblem
  drawSuryaMandalaEmblem(ctx, PAGE_W / 2, 266, 86);

  // Grand Display Title
  ctx.fillStyle = '#1C1814';
  ctx.font = `400 58px ${FONT_DISPLAY}`;
  ctx.fillText('संपूर्ण वैदिक जन्म पत्रिका', PAGE_W / 2, 384);

  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 17px ${FONT_SANS}`;
  ctx.fillText(
    'सूर्य पंचांग  ·  लाहिड़ी चित्रपक्ष अयनांश आधारित कुंडली एवं १२० वर्षीय दशा ग्रंथ',
    PAGE_W / 2,
    460
  );

  // Ornamental divider
  ctx.beginPath();
  ctx.moveTo(PAGE_W / 2 - 260, 504);
  ctx.lineTo(PAGE_W / 2 + 260, 504);
  ctx.strokeStyle = '#C8A252';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#B83B1D';
  ctx.beginPath();
  ctx.arc(PAGE_W / 2, 504, 5, 0, Math.PI * 2);
  ctx.fill();

  // Native Name Medallion Card
  const nameCardX = MARGIN_X + 70;
  const nameCardW = CONTENT_W - 140;
  const nameCardY = 536;
  const nameCardH = gotra ? 176 : 152;

  drawRoundedRect(ctx, nameCardX, nameCardY, nameCardW, nameCardH, 12);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#C8A252';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#645B50';
  ctx.font = `600 16px ${FONT_SANS}`;
  ctx.fillText('जातक का शुभ नाम', PAGE_W / 2, nameCardY + 20);

  ctx.fillStyle = '#1C1814';
  ctx.font = `400 46px ${FONT_DISPLAY}`;
  const displayName = kundali.name.trim() || 'वैदिक जन्म कुंडली धारक';
  ctx.fillText(displayName, PAGE_W / 2, nameCardY + 50);

  if (gotra) {
    ctx.fillStyle = '#645B50';
    ctx.font = `500 17px ${FONT_SANS}`;
    ctx.fillText(`गोत्र: ${gotra}`, PAGE_W / 2, nameCardY + 112);
  }

  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 17px ${FONT_SANS}`;
  ctx.fillText(
    `${kundali.lagnaRashiNameHi} लग्न   ·   ${kundali.avakahada.janmaRashiHi} राशि   ·   ${kundali.avakahada.janmaNakshatraHi} नक्षत्र (चरण ${kundali.avakahada.janmaPada})`,
    PAGE_W / 2,
    nameCardY + (gotra ? 142 : 114)
  );

  // Birth Particulars & Core Astrological Summary Table
  const detailsY = nameCardY + nameCardH + 38;
  const detailsX = MARGIN_X + 36;
  const detailsW = CONTENT_W - 72;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 16px ${FONT_SANS}`;
  ctx.fillText('जन्म विवरण एवं प्रमुख ज्योतिषीय आधार', detailsX, detailsY);

  const boxY = detailsY + 30;
  const rows: [string, string, string, string][] = [
    [
      'जन्म तिथि',
      kundali.birthDateStr,
      'जन्म समय',
      `${kundali.birthTimeStr} (IST)`,
    ],
    [
      'जन्म स्थान',
      `${kundali.city.nameHi}, ${kundali.city.stateHi}`,
      'भौगोलिक निर्देशांक',
      `${kundali.city.lat.toFixed(2)}° N, ${kundali.city.lon.toFixed(2)}° E`,
    ],
    [
      'लाहिड़ी अयनांश',
      kundali.ayanamsaFormatted,
      'कुंडली शैली',
      bundle.chartStyle === 'north' ? 'उत्तर भारतीय (लग्न चक्र)' : 'दक्षिण भारतीय (राशि चक्र)',
    ],
    [
      'लग्न एवं लग्नेश',
      `${kundali.lagnaRashiNameHi} (${kundali.avakahada.lagnaDegreeFormatted}) · ${kundali.avakahada.lagnaLordHi}`,
      'नवांश लग्न (D9)',
      `${kundali.navamshaLagnaRashiNameHi} नवांश`,
    ],
    [
      'जन्म राशि (चन्द्र)',
      `${kundali.avakahada.janmaRashiHi} · स्वामी ${kundali.avakahada.janmaRashiLordHi}`,
      'जन्म नक्षत्र व नामाक्षर',
      `${kundali.avakahada.janmaNakshatraHi} (पा.${kundali.avakahada.janmaPada}) · “${kundali.avakahada.nameSyllableHi}”`,
    ],
    [
      'गण / नाड़ी / वर्ण',
      `${kundali.avakahada.ganaHi} · ${kundali.avakahada.nadiHi} · ${kundali.avakahada.varnaHi}`,
      'योनि / तत्व / पाया',
      `${kundali.avakahada.yoniHi} · ${kundali.avakahada.tattvaHi} · ${kundali.avakahada.payaHi}`,
    ],
    [
      'वर्तमान महादशा',
      `${dasha.activeMahadasha.planet.nameHi} (${dasha.activeMahadasha.startStrHi} – ${dasha.activeMahadasha.endStrHi})`,
      'वर्तमान अन्तर्दशा',
      `${dasha.activeAntardasha.planet.nameHi} (${dasha.activeAntardasha.startStrHi} – ${dasha.activeAntardasha.endStrHi})`,
    ],
    [
      'सक्रिय शुभ योग',
      `${yogasReport.activeAuspicious.length} प्रमुख शुभ योग`,
      'दोष परीक्षण सार',
      doshReport.presentCount === 0
        ? 'दोष मुक्त · संतुलित कुंडली'
        : `${doshReport.presentCount} / ${doshReport.items.length} सक्रिय प्रभाव`,
    ],
  ];

  const rowH = 54;
  const tableH = rows.length * rowH;

  drawRoundedRect(ctx, detailsX, boxY, detailsW, tableH, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const halfW = detailsW / 2;
  rows.forEach(([l1, v1, l2, v2], idx) => {
    const ry = boxY + idx * rowH;
    if (idx % 2 === 1) {
      ctx.fillStyle = '#FAF8F4';
      ctx.fillRect(detailsX + 1, ry, detailsW - 2, rowH);
    }
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(detailsX, ry);
      ctx.lineTo(detailsX + detailsW, ry);
      ctx.strokeStyle = '#ECE5D8';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const midY = ry + rowH / 2;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    // Left pair
    ctx.fillStyle = '#645B50';
    ctx.font = `600 14.5px ${FONT_SANS}`;
    ctx.fillText(l1, detailsX + 20, midY);

    ctx.fillStyle = '#1C1814';
    ctx.font = `600 14.5px ${FONT_SANS}`;
    drawEllipsizedLine(ctx, v1, detailsX + 195, midY, halfW - 210);

    // Center divider
    ctx.beginPath();
    ctx.moveTo(detailsX + halfW, ry + 8);
    ctx.lineTo(detailsX + halfW, ry + rowH - 8);
    ctx.strokeStyle = '#E4DDD1';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Right pair
    ctx.fillStyle = '#645B50';
    ctx.font = `600 14.5px ${FONT_SANS}`;
    ctx.fillText(l2, detailsX + halfW + 22, midY);

    ctx.fillStyle = '#1C1814';
    ctx.font = `600 14.5px ${FONT_SANS}`;
    drawEllipsizedLine(ctx, v2, detailsX + halfW + 205, midY, halfW - 220);
  });

  // Dynamic Table of Contents Box
  const tocTopY = boxY + tableH + 40;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 16px ${FONT_SANS}`;
  ctx.fillText(`पत्रिका अनुक्रमणिका (कुल ${toDevanagariNum(totalPages)} पृष्ठ)`, detailsX, tocTopY);

  const tocBoxY = tocTopY + 30;
  const tocRowH = 74;
  const tocBoxH = tocEntries.length * tocRowH + 24;

  drawRoundedRect(ctx, detailsX, tocBoxY, detailsW, tocBoxH, 10);
  ctx.fillStyle = '#F3EFE7';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  tocEntries.forEach((entry, idx) => {
    const ey = tocBoxY + 12 + idx * tocRowH;
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(detailsX + 22, ey);
      ctx.lineTo(detailsX + detailsW - 22, ey);
      ctx.strokeStyle = '#E2DACB';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#B83B1D';
    ctx.font = `700 18px ${FONT_SANS}`;
    ctx.fillText(`${toDevanagariNum(idx + 1)}.`, detailsX + 24, ey + 14);

    ctx.fillStyle = '#1C1814';
    ctx.font = `600 18px ${FONT_SANS}`;
    ctx.fillText(entry.meta.titleHi, detailsX + 66, ey + 13);

    ctx.fillStyle = '#645B50';
    ctx.font = `400 14.5px ${FONT_SANS}`;
    ctx.fillText(entry.meta.subtitleHi, detailsX + 66, ey + 41);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 16px ${FONT_SANS}`;
    ctx.fillText(
      `पृष्ठ ${toDevanagariNum(entry.pageNumber)}`,
      detailsX + detailsW - 24,
      ey + 22
    );
  });

  // Closing Vedic Blessing & Archival Seal
  const sealY = PAGE_H - 186;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `500 18px ${FONT_SANS}`;
  ctx.fillText(
    '॥ सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः। सर्वे भद्राणि पश्यन्तु मा कश्चिद्दुःखभाग्भवेत् ॥',
    PAGE_W / 2,
    sealY
  );

  const todayStr = appNow().toLocaleDateString('hi-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  ctx.fillStyle = '#645B50';
  ctx.font = `500 15px ${FONT_SANS}`;
  ctx.fillText(
    `सूर्य पंचांग — वैदिक ज्योतिष एवं खगोल गणना प्रणाली  ·  निर्मित तिथि: ${todayStr}`,
    PAGE_W / 2,
    sealY + 42
  );

  return canvas;
}

// ============================================================================
// PAGE 2: BIRTH CHARTS (D1 & D9), AVAKAHADA CHAKRA, NAVAGRAHA & ASHTAKAVARGA
// ============================================================================

function renderChartsAndPlanetsPage(
  bundle: ResolvedPatrikaBundle,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { canvas, ctx } = createA4Canvas();
  const { kundali, chartStyle, ashtakavarga } = bundle;

  drawPageChromeBase(ctx, false);
  drawRunningHeader(
    ctx,
    kundali,
    `अध्याय ${toDevanagariNum(pageNumber - 1)} · लग्न, नवांश, अवकाहड़ा एवं नवग्रह स्पष्ट`,
    'जन्म चक्र, अवकाहड़ा व नवग्रह स्थिति',
    pageNumber,
    totalPages
  );

  // 1. Dual Birth Charts (D1 & D9)
  const chartsTopY = 180;
  const chartBoxSize = 440;
  const leftChartX = MARGIN_X + 124;
  const rightChartX = PAGE_W - MARGIN_X - 124 - chartBoxSize;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1C1814';
  ctx.font = `600 20px ${FONT_SANS}`;
  ctx.fillText(
    `लग्न कुंडली (D1) — ${kundali.lagnaRashiNameHi} लग्न`,
    leftChartX + chartBoxSize / 2,
    chartsTopY
  );
  ctx.fillText(
    `नवांश कुंडली (D9) — ${kundali.navamshaLagnaRashiNameHi} नवांश`,
    rightChartX + chartBoxSize / 2,
    chartsTopY
  );

  const chartSvgY = chartsTopY + 34;
  if (chartStyle === 'north') {
    drawNorthIndianChart(ctx, leftChartX, chartSvgY, chartBoxSize, kundali.houses, 'लग्न', kundali.lagnaDegreeInRashi);
    drawNorthIndianChart(ctx, rightChartX, chartSvgY, chartBoxSize, kundali.navamshaHouses, 'नवांश');
  } else {
    drawSouthIndianChart(
      ctx,
      leftChartX,
      chartSvgY,
      chartBoxSize,
      kundali.houses,
      'लग्न कुंडली (D1)',
      `${kundali.lagnaRashiNameHi} लग्न`
    );
    drawSouthIndianChart(
      ctx,
      rightChartX,
      chartSvgY,
      chartBoxSize,
      kundali.navamshaHouses,
      'नवांश कुंडली (D9)',
      `${kundali.navamshaLagnaRashiNameHi} नवांश`
    );
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#645B50';
  ctx.font = `500 13.5px ${FONT_SANS}`;
  ctx.fillText(
    'संकेत: सू=सूर्य, चं=चन्द्र, मं=मंगल, बु=बुध, गु=बृहस्पति, शु=शुक्र, श=शनि, रा=राहु, के=केतु  ·  (व) वक्री  ·  ↑ उच्च  ·  ↓ नीच  ·  अंश जन्म कुंडली के',
    PAGE_W / 2,
    chartSvgY + chartBoxSize + 14
  );

  // 2. Complete 12-Cell Avakahada Chakra
  const avkTitleY = chartSvgY + chartBoxSize + 46;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText('अवकाहड़ा चक्र (संपूर्ण १२ वैदिक जन्म तत्व)', MARGIN_X, avkTitleY);

  const avkGridY = avkTitleY + 28;
  const avkCols = 4;
  const avkRows = 3;
  const avkCellW = CONTENT_W / avkCols;
  const avkCellH = 66;

  drawRoundedRect(ctx, MARGIN_X, avkGridY, CONTENT_W, avkRows * avkCellH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const avkItems: [string, string][] = [
    ['लग्न राशि', `${kundali.avakahada.lagnaRashiHi} (${kundali.avakahada.lagnaDegreeFormatted})`],
    ['लग्नेश (लग्न स्वामी)', kundali.avakahada.lagnaLordHi],
    ['जन्म राशि (चन्द्र)', kundali.avakahada.janmaRashiHi],
    ['राशि स्वामी', kundali.avakahada.janmaRashiLordHi],
    ['जन्म नक्षत्र', kundali.avakahada.janmaNakshatraHi],
    ['नक्षत्र चरण व नामाक्षर', `चरण ${kundali.avakahada.janmaPada} · “${kundali.avakahada.nameSyllableHi}”`],
    ['गण', kundali.avakahada.ganaHi],
    ['नाड़ी', kundali.avakahada.nadiHi],
    ['वर्ण', kundali.avakahada.varnaHi],
    ['योनि', kundali.avakahada.yoniHi],
    ['तत्व', kundali.avakahada.tattvaHi],
    ['जन्म पाया', kundali.avakahada.payaHi],
  ];

  avkItems.forEach(([label, val], i) => {
    const col = i % avkCols;
    const row = Math.floor(i / avkCols);
    const cx = MARGIN_X + col * avkCellW;
    const cy = avkGridY + row * avkCellH;

    if (row > 0) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + avkCellW, cy);
      ctx.strokeStyle = '#ECE5D8';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (col > 0) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 8);
      ctx.lineTo(cx, cy + avkCellH - 8);
      ctx.strokeStyle = '#ECE5D8';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#645B50';
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(label, cx + 18, cy + 12);

    ctx.fillStyle = '#1C1814';
    ctx.font = `600 16.5px ${FONT_SANS}`;
    ctx.fillText(val, cx + 18, cy + 34);
  });

  // 3. Navagraha Planetary Positions Table
  const navTitleY = avkGridY + avkRows * avkCellH + 34;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText('नवग्रह स्पष्ट एवं नक्षत्र स्थिति तालिका', MARGIN_X, navTitleY);

  const tableY = navTitleY + 28;
  const headerH = 42;
  const rowH = 44;
  const totalTableH = headerH + rowH * 10;

  drawRoundedRect(ctx, MARGIN_X, tableY, CONTENT_W, totalTableH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#F3EFE7';
  ctx.fillRect(MARGIN_X + 1, tableY + 1, CONTENT_W - 2, headerH - 1);

  const colOffsets = [20, 235, 415, 620, 755, 1060, 1245];
  const headers = ['ग्रह', 'राशि', 'अंश (निरयण)', 'भाव', 'नक्षत्र (चरण)', 'नवांश (D9)', 'बल / स्थिति'];

  ctx.fillStyle = '#645B50';
  ctx.font = `600 14.5px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  headers.forEach((h, i) => {
    ctx.fillText(h, MARGIN_X + colOffsets[i], tableY + headerH / 2);
  });

  const tableRows = [
    {
      planet: 'लग्न (Asc)',
      rashi: kundali.lagnaRashiNameHi,
      deg: kundali.avakahada.lagnaDegreeFormatted,
      house: 'भाव 1',
      nak: `${kundali.lagnaNakshatraHi} (पा.${kundali.lagnaPada})`,
      d9: kundali.navamshaLagnaRashiNameHi,
      status: `स्वामी: ${kundali.avakahada.lagnaLordHi}`,
      statusColor: '#B83B1D',
      isHighlight: true,
    },
    ...kundali.planets.map((p) => ({
      planet: `${p.symbol} ${p.nameHi}${p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' ? ' (व)' : ''}${p.isCombust ? ' · अस्त' : ''}`,
      rashi: p.rashiNameHi,
      deg: p.degreeFormatted,
      house: `भाव ${p.house}`,
      nak: `${p.nakshatraNameHi} (पा.${p.nakshatraPada})`,
      d9: p.navamshaRashiNameHi,
      status: p.dignityLabelHi,
      statusColor: getDignityColorHex(p.dignity),
      isHighlight: false,
    })),
  ];

  tableRows.forEach((row, idx) => {
    const ry = tableY + headerH + idx * rowH;
    if (row.isHighlight) {
      ctx.fillStyle = '#FAF8F4';
      ctx.fillRect(MARGIN_X + 1, ry, CONTENT_W - 2, rowH);
    } else if (idx % 2 === 0) {
      ctx.fillStyle = '#FCFBF8';
      ctx.fillRect(MARGIN_X + 1, ry, CONTENT_W - 2, rowH);
    }

    ctx.beginPath();
    ctx.moveTo(MARGIN_X, ry);
    ctx.lineTo(MARGIN_X + CONTENT_W, ry);
    ctx.strokeStyle = '#ECE5D8';
    ctx.lineWidth = 1;
    ctx.stroke();

    const midY = ry + rowH / 2;
    ctx.textAlign = 'left';

    ctx.fillStyle = row.isHighlight ? '#B83B1D' : '#1C1814';
    ctx.font = `600 15.5px ${FONT_SANS}`;
    ctx.fillText(row.planet, MARGIN_X + colOffsets[0], midY);

    ctx.fillStyle = '#1C1814';
    ctx.font = `500 15px ${FONT_SANS}`;
    ctx.fillText(row.rashi, MARGIN_X + colOffsets[1], midY);

    ctx.font = `500 14.5px ${FONT_MONO}`;
    ctx.fillText(row.deg, MARGIN_X + colOffsets[2], midY);

    ctx.font = `500 15px ${FONT_SANS}`;
    ctx.fillText(row.house, MARGIN_X + colOffsets[3], midY);

    ctx.fillStyle = '#645B50';
    ctx.fillText(row.nak, MARGIN_X + colOffsets[4], midY);
    ctx.fillText(row.d9, MARGIN_X + colOffsets[5], midY);

    ctx.fillStyle = row.statusColor;
    ctx.font = `600 14px ${FONT_SANS}`;
    ctx.fillText(row.status, MARGIN_X + colOffsets[6], midY);
  });

  // 4. Sarvashtakavarga (SAV) 12-House Strength Visual Strip
  const savTitleY = tableY + totalTableH + 34;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText(
    `सर्वाष्टकवर्ग (SAV) १२ भाव बल सारांश · कुल बिंदु ${ashtakavarga.totalSavBindus}`,
    MARGIN_X,
    savTitleY
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#645B50';
  ctx.font = `500 13.5px ${FONT_SANS}`;
  ctx.fillText(
    'प्रबल (30 से ज़्यादा: हरा)  ·  मध्यम (25–30: स्वर्ण)  ·  परिश्रम योग्य (<25: लाल)',
    PAGE_W - MARGIN_X,
    savTitleY + 1
  );

  const savBoxY = savTitleY + 28;
  const savBoxH = 264;
  drawRoundedRect(ctx, MARGIN_X, savBoxY, CONTENT_W, savBoxH, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const barAreaX = MARGIN_X + 36;
  const barAreaW = CONTENT_W - 72;
  const barSlotW = barAreaW / 12;
  const maxBarH = 132;
  const baselineY = savBoxY + 188;

  // Reference 28-bindu average line
  const avgY = baselineY - (28 / 45) * maxBarH;
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(barAreaX, avgY);
  ctx.lineTo(barAreaX + barAreaW, avgY);
  ctx.stroke();
  ctx.restore();

  ashtakavarga.houses.forEach((h, idx) => {
    const cx = barAreaX + idx * barSlotW + barSlotW / 2;
    const barW = 46;
    const clampedBindu = Math.min(45, Math.max(8, h.savBindus));
    const bh = (clampedBindu / 45) * maxBarH;
    const barColor =
      h.savBindus > 30 ? '#1B6B46' : h.savBindus >= 25 ? '#C48A2A' : '#B83B1D';

    drawRoundedRect(ctx, cx - barW / 2, baselineY - bh, barW, bh, 5);
    ctx.fillStyle = barColor;
    ctx.fill();

    // Bindu number above bar
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText(String(h.savBindus), cx, baselineY - bh - 6);

    // House & Rashi below baseline
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 13.5px ${FONT_SANS}`;
    ctx.fillText(`भाव ${h.houseNumber}`, cx, baselineY + 10);

    ctx.fillStyle = '#645B50';
    ctx.font = `500 12.5px ${FONT_SANS}`;
    ctx.fillText(h.rashiNameHi, cx, baselineY + 32);
  });

  // Strongest & Effort houses summary line inside SAV box bottom
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#645B50';
  ctx.font = `500 13.5px ${FONT_SANS}`;
  const strongestStr = ashtakavarga.topThreeHouses
    .slice(0, 3)
    .map((h) => `भाव ${h.houseNumber} (${h.savBindus})`)
    .join(', ');
  const effortStr =
    ashtakavarga.effortHouses.length > 0
      ? ashtakavarga.effortHouses
          .slice(0, 3)
          .map((h) => `भाव ${h.houseNumber} (${h.savBindus})`)
          .join(', ')
      : 'सभी भाव संतुलित (≥25 बिंदु)';
  ctx.fillText(
    `सर्वाधिक बलशाली भाव: ${strongestStr}   ·   विशेष प्रयास योग्य भाव: ${effortStr}`,
    MARGIN_X + 24,
    savBoxY + savBoxH - 26
  );

  // 5. Compact Lagna-Moon Synthesis Note
  const noteY = savBoxY + savBoxH + 22;
  drawRoundedRect(ctx, MARGIN_X, noteY, CONTENT_W, 92, 8);
  ctx.fillStyle = '#F3EFE7';
  ctx.fill();
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 14.5px ${FONT_SANS}`;
  ctx.fillText('लग्न एवं चन्द्र राशि सार', MARGIN_X + 20, noteY + 14);

  ctx.fillStyle = '#1C1814';
  ctx.font = `400 14.5px ${FONT_SANS}`;
  const exaltedNames = kundali.planets
    .filter((p) => p.dignity === 'exalted' || p.dignity === 'own')
    .map((p) => p.nameHi);
  const synthesisText = `लग्न ${kundali.lagnaRashiNameHi} (स्वामी ${kundali.avakahada.lagnaLordHi}), चन्द्र राशि ${kundali.avakahada.janmaRashiHi}, नक्षत्र ${kundali.avakahada.janmaNakshatraHi}।${exaltedNames.length ? ` उच्च या अपनी राशि में: ${exaltedNames.join(', ')}।` : ''}`;
  drawWrappedText(ctx, synthesisText, MARGIN_X + 20, noteY + 40, CONTENT_W - 40, 22, 2);

  drawRunningFooter(ctx, pageNumber, totalPages);
  return canvas;
}

// ============================================================================
// PAGE 3: COMPLETE 120-YEAR VIMSHOTTARI DASHA & ALL 81 ANTARDASHAS
// ============================================================================

function renderDasha120Page(
  bundle: ResolvedPatrikaBundle,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { canvas, ctx } = createA4Canvas();
  const { kundali, dasha } = bundle;

  drawPageChromeBase(ctx, false);
  drawRunningHeader(
    ctx,
    kundali,
    `अध्याय ${toDevanagariNum(pageNumber - 1)} · संपूर्ण १२० वर्षीय विंशोत्तरी दशा चक्र`,
    '१२० वर्षीय विंशोत्तरी महादशा एवं अन्तर्दशा सारणी',
    pageNumber,
    totalPages
  );

  // 1. Current Active Dasha Spotlight Banner
  const spotY = 178;
  const spotH = 164;
  drawRoundedRect(ctx, MARGIN_X, spotY, CONTENT_W, spotH, 10);
  ctx.fillStyle = '#FBF5F0';
  ctx.fill();
  ctx.strokeStyle = '#DFC4B4';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText(
    `वर्तमान सक्रिय दशा चक्र (संदर्भ तिथि: ${dasha.referenceDateStrHi})`,
    MARGIN_X + 22,
    spotY + 16
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#645B50';
  ctx.font = `600 14.5px ${FONT_SANS}`;
  ctx.fillText(
    `जन्म दशा शेष: ${dasha.birthBalanceLabelHi}`,
    PAGE_W - MARGIN_X - 22,
    spotY + 16
  );

  // Active Maha / Antar / Pratyantar 3 columns
  const colW = (CONTENT_W - 44) / 3;
  const dashaCards = [
    {
      label: 'वर्तमान महादशा',
      value: `${dasha.activeMahadasha.planet.symbol} ${dasha.activeMahadasha.planet.nameHi}`,
      span: `${dasha.activeMahadasha.startStrHi} – ${dasha.activeMahadasha.endStrHi}`,
      sub: `शेष: ${dasha.remainingMahaHi} (${dasha.mahaElapsed.elapsedPctExact.toFixed(1)}% पूर्ण)`,
    },
    {
      label: 'वर्तमान अन्तर्दशा (भुक्ति)',
      value: `${dasha.activeAntardasha.planet.symbol} ${dasha.activeAntardasha.planet.nameHi}`,
      span: `${dasha.activeAntardasha.startStrHi} – ${dasha.activeAntardasha.endStrHi}`,
      sub: `शेष: ${dasha.remainingAntarHi} (${dasha.antarElapsed.elapsedPctExact.toFixed(1)}% पूर्ण)`,
    },
    {
      label: 'वर्तमान प्रत्यन्तर्दशा',
      value: `${dasha.activePratyantardasha.planet.symbol} ${dasha.activePratyantardasha.planet.nameHi}`,
      span: `${dasha.activePratyantardasha.startStrHi} – ${dasha.activePratyantardasha.endStrHi}`,
      sub: `प्रभाव तत्व: ${dasha.activeAntardasha.planet.elementHi}`,
    },
  ];

  dashaCards.forEach((dc, idx) => {
    const cx = MARGIN_X + 22 + idx * colW;
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(cx - 12, spotY + 46);
      ctx.lineTo(cx - 12, spotY + 118);
      ctx.strokeStyle = '#E5D3C7';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#645B50';
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(dc.label, cx, spotY + 46);

    ctx.fillStyle = '#1C1814';
    ctx.font = `400 22px ${FONT_DISPLAY}`;
    ctx.fillText(dc.value, cx, spotY + 66);

    ctx.fillStyle = '#645B50';
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(`${dc.span}  ·  ${dc.sub}`, cx, spotY + 98);
  });

  // Current phase synthesis strip
  ctx.fillStyle = '#1C1814';
  ctx.font = `400 13.5px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    (buildComprehensiveDashaAnalysis(dasha, kundali).plain?.effectHi ?? ''),
    MARGIN_X + 22,
    spotY + 126,
    CONTENT_W - 44,
    18,
    2
  );

  // 2. Complete 9-Planet 120-Year Mahadasha Master Table
  const mahaTitleY = spotY + spotH + 24;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText('१२० वर्षीय विंशोत्तरी महादशा क्रम तालिका (जन्म से संपूर्ण जीवन चक्र)', MARGIN_X, mahaTitleY);

  const mahaTableY = mahaTitleY + 26;
  const mHeaderH = 38;
  const mRowH = 40;
  const mTableH = mHeaderH + mRowH * dasha.mahadashas.length;

  drawRoundedRect(ctx, MARGIN_X, mahaTableY, CONTENT_W, mTableH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#F3EFE7';
  ctx.fillRect(MARGIN_X + 1, mahaTableY + 1, CONTENT_W - 2, mHeaderH - 1);

  const mCols = [20, 200, 325, 515, 705, 895];
  const mHeaders = ['महादशा ग्रह', 'अवधि', 'प्रारंभ तिथि', 'समाप्ति तिथि', 'स्थिति', 'प्रमुख आध्यात्मिक व जीवन विषय'];

  ctx.fillStyle = '#645B50';
  ctx.font = `600 14px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  mHeaders.forEach((h, i) => {
    ctx.fillText(h, MARGIN_X + mCols[i], mahaTableY + mHeaderH / 2);
  });

  dasha.mahadashas.forEach((m, idx) => {
    const ry = mahaTableY + mHeaderH + idx * mRowH;
    if (m.isActive) {
      ctx.fillStyle = '#FBF2EC';
      ctx.fillRect(MARGIN_X + 1, ry, CONTENT_W - 2, mRowH);
    } else if (idx % 2 === 1) {
      ctx.fillStyle = '#FCFBF8';
      ctx.fillRect(MARGIN_X + 1, ry, CONTENT_W - 2, mRowH);
    }

    ctx.beginPath();
    ctx.moveTo(MARGIN_X, ry);
    ctx.lineTo(MARGIN_X + CONTENT_W, ry);
    ctx.strokeStyle = '#ECE5D8';
    ctx.lineWidth = 1;
    ctx.stroke();

    const midY = ry + mRowH / 2;
    ctx.textAlign = 'left';

    ctx.fillStyle = m.isActive ? '#B83B1D' : '#1C1814';
    ctx.font = `600 15px ${FONT_SANS}`;
    ctx.fillText(
      `${m.planet.symbol} ${m.planet.nameHi}${m.isBirthBalance ? ' (शेष)' : ''}`,
      MARGIN_X + mCols[0],
      midY
    );

    ctx.fillStyle = '#1C1814';
    ctx.font = `500 14px ${FONT_MONO}`;
    ctx.fillText(`${m.durationYears.toFixed(1)} वर्ष`, MARGIN_X + mCols[1], midY);

    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillText(m.startStrHi, MARGIN_X + mCols[2], midY);
    ctx.fillText(m.endStrHi, MARGIN_X + mCols[3], midY);

    const statusStr = m.isActive
      ? '● वर्तमान सक्रिय'
      : m.progressPct >= 100
      ? 'पूर्ण'
      : 'आगामी';
    ctx.fillStyle = m.isActive ? '#B83B1D' : m.progressPct >= 100 ? '#1B6B46' : '#645B50';
    ctx.font = `600 13.5px ${FONT_SANS}`;
    ctx.fillText(statusStr, MARGIN_X + mCols[4], midY);

    ctx.fillStyle = '#645B50';
    ctx.font = `400 13.5px ${FONT_SANS}`;
    const maxThemeW = CONTENT_W - mCols[5] - 18;
    let theme = dashaLine(kundali, m.planet.key as Parameters<typeof dashaLine>[1], false);
    while (theme.length > 8 && ctx.measureText(theme).width > maxThemeW) {
      theme = `${theme.slice(0, -2)}…`;
    }
    ctx.fillText(theme, MARGIN_X + mCols[5], midY);
  });

  // 3. Complete 9-Mahadasha × 9-Antardasha (81 Bhukti) 3×3 Grid
  const gridTitleY = mahaTableY + mTableH + 26;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText(
    'संपूर्ण १२० वर्षीय अन्तर्दशा (भुक्ति) तालिका — सभी ९ महादशाओं की ८१ अन्तर्दशाएँ',
    MARGIN_X,
    gridTitleY
  );

  const gridTopY = gridTitleY + 28;
  const gGapX = 18;
  const gGapY = 16;
  const gCardW = (CONTENT_W - gGapX * 2) / 3;
  const gCardH = 442;

  dasha.mahadashas.forEach((maha, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const cx = MARGIN_X + col * (gCardW + gGapX);
    const cy = gridTopY + row * (gCardH + gGapY);

    drawRoundedRect(ctx, cx, cy, gCardW, gCardH, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = maha.isActive ? '#B83B1D' : '#DFD7C8';
    ctx.lineWidth = maha.isActive ? 1.8 : 1.2;
    ctx.stroke();

    // Card header bar
    const cHeadH = 44;
    ctx.fillStyle = maha.isActive ? '#B83B1D' : '#F3EFE7';
    ctx.fillRect(cx + 1, cy + 1, gCardW - 2, cHeadH);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = maha.isActive ? '#FAF8F4' : '#1C1814';
    ctx.font = `600 15px ${FONT_SANS}`;
    ctx.fillText(
      `${maha.planet.symbol} ${maha.planet.nameHi} महादशा`,
      cx + 14,
      cy + cHeadH / 2 + 1
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = maha.isActive ? '#FBEAE2' : '#645B50';
    ctx.font = `500 12.5px ${FONT_MONO}`;
    ctx.fillText(
      `${maha.startDate.getFullYear()}–${maha.endDate.getFullYear()}`,
      cx + gCardW - 14,
      cy + cHeadH / 2 + 1
    );

    // 9 Antardasha rows
    const aRowH = (gCardH - cHeadH - 8) / 9;
    maha.antardashas.forEach((antar, aIdx) => {
      const ay = cy + cHeadH + 4 + aIdx * aRowH;
      const isActivePair = maha.isActive && antar.isActive;

      if (isActivePair) {
        ctx.fillStyle = '#FBF2EC';
        ctx.fillRect(cx + 2, ay, gCardW - 4, aRowH);
      } else if (aIdx % 2 === 1) {
        ctx.fillStyle = '#FAF8F4';
        ctx.fillRect(cx + 2, ay, gCardW - 4, aRowH);
      }

      if (aIdx > 0) {
        ctx.beginPath();
        ctx.moveTo(cx + 10, ay);
        ctx.lineTo(cx + gCardW - 10, ay);
        ctx.strokeStyle = '#EFE9DD';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      const midY = ay + aRowH / 2;
      ctx.textAlign = 'left';
      ctx.fillStyle = isActivePair ? '#B83B1D' : '#1C1814';
      ctx.font = `${isActivePair ? '700' : '600'} 13.5px ${FONT_SANS}`;
      ctx.fillText(
        `${isActivePair ? '● ' : ''}${antar.planet.nameHi}`,
        cx + 14,
        midY
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = isActivePair ? '#B83B1D' : '#645B50';
      ctx.font = `${isActivePair ? '600' : '500'} 12.5px ${FONT_MONO}`;
      ctx.fillText(
        `${formatCompactDate(antar.startDate)} – ${formatCompactDate(antar.endDate)}`,
        cx + gCardW - 14,
        midY
      );
    });
  });

  drawRunningFooter(ctx, pageNumber, totalPages);
  return canvas;
}

// ============================================================================
// PAGE 4: FULL YOGAS ANALYSIS REPORT (ALL 12 CLASSICAL YOGAS)
// ============================================================================

function getYogaStatusColor(yoga: AnalyzedKundaliYoga): {
  accent: string;
  bg: string;
  border: string;
} {
  if (!yoga.present) {
    return { accent: '#7A6F62', bg: '#F7F4EE', border: '#E4DDD1' };
  }
  if (yoga.nature === 'auspicious') {
    return { accent: '#1B6B46', bg: '#FFFFFF', border: '#BDD7C9' };
  }
  if (yoga.nature === 'neutralized') {
    return { accent: '#8A5A12', bg: '#FFFFFF', border: '#DFCFAF' };
  }
  return { accent: '#9F2B2B', bg: '#FFFFFF', border: '#DFC1C1' };
}

function renderYogasPage(
  bundle: ResolvedPatrikaBundle,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { canvas, ctx } = createA4Canvas();
  const { kundali, yogasReport } = bundle;

  drawPageChromeBase(ctx, false);
  drawRunningHeader(
    ctx,
    kundali,
    `अध्याय ${toDevanagariNum(pageNumber - 1)} · राजयोग, धनयोग, महापुरुष योग एवं संयम योग`,
    'संपूर्ण वैदिक योग विश्लेषण (१२ प्रमुख योग)',
    pageNumber,
    totalPages
  );

  // 1. Summary Strip
  const sumY = 178;
  const sumH = 114;
  drawRoundedRect(ctx, MARGIN_X, sumY, CONTENT_W, sumH, 10);
  ctx.fillStyle = '#F3EFE7';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const stats = [
    { label: 'सक्रिय शुभ योग', val: String(yogasReport.activeAuspicious.length), color: '#1B6B46' },
    { label: 'संयम / सावधानी', val: String(yogasReport.activeChallenging.length), color: '#9F2B2B' },
    { label: 'आंशिक, भंग या अनुपस्थित', val: String(yogasReport.neutralizedYogas.length + yogasReport.absentYogas.length), color: '#645B50' },
  ];

  stats.forEach((st, idx) => {
    const sx = MARGIN_X + 24 + idx * 170;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#645B50';
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(st.label, sx, sumY + 20);

    ctx.fillStyle = st.color;
    ctx.font = `700 32px ${FONT_MONO}`;
    ctx.fillText(st.val, sx, sumY + 46);
  });

  // Divider between stats and summary
  const textStartX = MARGIN_X + 550;
  ctx.beginPath();
  ctx.moveTo(textStartX - 24, sumY + 18);
  ctx.lineTo(textStartX - 24, sumY + sumH - 18);
  ctx.strokeStyle = '#DCD3C3';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 14px ${FONT_SANS}`;
  ctx.fillText('समग्र योग निष्कर्ष', textStartX, sumY + 16);

  ctx.fillStyle = '#1C1814';
  ctx.font = `400 14.5px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    yogasReport.overallSummaryHi,
    textStartX,
    sumY + 40,
    CONTENT_W - (textStartX - MARGIN_X) - 22,
    21,
    3
  );

  // 2. Sort Yogas: Active Auspicious -> Active Challenging -> Neutralized -> Absent
  const orderedYogas: AnalyzedKundaliYoga[] = [
    ...yogasReport.activeAuspicious,
    ...yogasReport.activeChallenging,
    ...yogasReport.neutralizedYogas,
    ...yogasReport.absentYogas,
  ].slice(0, 12);

  const gridY = sumY + sumH + 24;
  const gapX = 24;
  const gapY = 16;
  const cardW = (CONTENT_W - gapX) / 2;
  const cardH = 300;

  orderedYogas.forEach((yoga, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = MARGIN_X + col * (cardW + gapX);
    const cy = gridY + row * (cardH + gapY);
    const style = getYogaStatusColor(yoga);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 8);
    ctx.fillStyle = style.bg;
    ctx.fill();
    ctx.strokeStyle = style.border;
    ctx.lineWidth = yoga.present ? 1.6 : 1.1;
    ctx.stroke();

    // Left accent stripe on active yogas
    if (yoga.present) {
      ctx.fillStyle = style.accent;
      ctx.fillRect(cx + 1, cy + 12, 5, cardH - 24);
    }

    // Header
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 18px ${FONT_SANS}`;
    ctx.fillText(yoga.nameHi, cx + 20, cy + 16);

    ctx.fillStyle = '#645B50';
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(
      `${yoga.categoryHi}  ·  ग्रह: ${yoga.planetsInvolvedHi.join(', ')}`,
      cx + 20,
      cy + 43
    );

    // Status label right
    ctx.textAlign = 'right';
    ctx.fillStyle = style.accent;
    ctx.font = `700 13.5px ${FONT_SANS}`;
    ctx.fillText(yoga.statusLabelHi, cx + cardW - 18, cy + 18);

    // Divider
    ctx.beginPath();
    ctx.moveTo(cx + 20, cy + 68);
    ctx.lineTo(cx + cardW - 18, cy + 68);
    ctx.strokeStyle = '#ECE5D8';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Formation detail
    ctx.textAlign = 'left';
    ctx.fillStyle = yoga.present ? style.accent : '#645B50';
    ctx.font = `600 13.5px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `स्थिति: ${yoga.formationDetailHi}`,
      cx + 20,
      cy + 78,
      cardW - 38,
      19,
      2
    );

    // Significance
    ctx.fillStyle = '#1C1814';
    ctx.font = `400 14px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      yoga.significanceHi,
      cx + 20,
      cy + 126,
      cardW - 38,
      21,
      4
    );

    // Guidance footer inside card
    ctx.beginPath();
    ctx.moveTo(cx + 20, cy + 224);
    ctx.lineTo(cx + cardW - 18, cy + 224);
    ctx.strokeStyle = '#ECE5D8';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#645B50';
    ctx.font = `500 13.5px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `मार्गदर्शन: ${yoga.guidanceHi}`,
      cx + 20,
      cy + 234,
      cardW - 38,
      19,
      2
    );
  });

  drawRunningFooter(ctx, pageNumber, totalPages);
  return canvas;
}

// ============================================================================
// PAGE 5: COMPLETE 6-DOSHA CLASSICAL ANALYSIS & SHANTI REPORT
// ============================================================================

function renderDoshasPage(
  bundle: ResolvedPatrikaBundle,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { canvas, ctx } = createA4Canvas();
  const { kundali, doshReport, remedyReport } = bundle;

  drawPageChromeBase(ctx, false);
  drawRunningHeader(
    ctx,
    kundali,
    isHidden('other-doshas') ? `अध्याय ${toDevanagariNum(pageNumber - 1)} · मंगल दोष व शनि साढ़ेसाती` : `अध्याय ${toDevanagariNum(pageNumber - 1)} · मंगल, कालसर्प, पितृ, ग्रहण, गुरु-चांडाल एवं साढ़ेसाती`,
    isHidden('other-doshas') ? 'दोष परीक्षण' : 'संपूर्ण कुंडली दोष परीक्षण एवं शांति विश्लेषण',
    pageNumber,
    totalPages
  );

  // 1. Overall Dosha Assessment Banner
  const sumY = 178;
  const sumH = 104;
  drawRoundedRect(ctx, MARGIN_X, sumY, CONTENT_W, sumH, 10);
  ctx.fillStyle = doshReport.presentCount === 0 ? '#EFF7F2' : '#FBF5F0';
  ctx.fill();
  ctx.strokeStyle = doshReport.presentCount === 0 ? '#BDD7C9' : '#DFC4B4';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const overallColor = getSeverityColorHex(doshReport.highestSeverity);
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = overallColor;
  ctx.font = `700 19px ${FONT_SANS}`;
  ctx.fillText(
    `${doshReport.overallStatusHi}  ·  सक्रिय दोष: ${doshReport.presentCount} / ${doshReport.items.length}`,
    MARGIN_X + 22,
    sumY + 16
  );

  ctx.fillStyle = '#1C1814';
  ctx.font = `400 14.5px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    doshReport.overallSummaryHi,
    MARGIN_X + 22,
    sumY + 48,
    CONTENT_W - 44,
    21,
    2
  );

  // 2. Six Full-Width Detailed Dosha Analytical Cards
  const cardsTopY = sumY + sumH + 22;
  const cardGapY = 16;
  const cardH = 304;

  remedyReport.doshaGuides.slice(0, 6).forEach((entry, idx) => {
    const { dosh, guide, envAndPrecautions } = entry;
    const cy = cardsTopY + idx * (cardH + cardGapY);
    const sevColor = getSeverityColorHex(dosh.severity);

    drawRoundedRect(ctx, MARGIN_X, cy, CONTENT_W, cardH, 8);
    ctx.fillStyle = dosh.present ? '#FFFFFF' : '#F7F4EE';
    ctx.fill();
    ctx.strokeStyle = dosh.present ? '#D9C5B2' : '#E4DDD1';
    ctx.lineWidth = dosh.present ? 1.6 : 1.1;
    ctx.stroke();

    // Header band inside card
    const bandH = 48;
    ctx.fillStyle = dosh.present ? '#FAF4EE' : '#EFECE5';
    ctx.fillRect(MARGIN_X + 1, cy + 1, CONTENT_W - 2, bandH);

    // Left title
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 18px ${FONT_SANS}`;
    const headingText = dosh.subtypeHi ? `${dosh.nameHi} (${dosh.subtypeHi})` : dosh.nameHi;
    ctx.fillText(headingText, MARGIN_X + 22, cy + bandH / 2 + 1);

    // Right severity bars + label + weekday
    ctx.textAlign = 'right';
    ctx.fillStyle = sevColor;
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.fillText(dosh.severityLabelHi, PAGE_W - MARGIN_X - 22, cy + bandH / 2 + 1);

    const labelW = ctx.measureText(dosh.severityLabelHi).width;
    if (dosh.present) {
      const barX = PAGE_W - MARGIN_X - 22 - labelW - 64;
      for (let b = 0; b < 3; b++) {
        ctx.fillStyle = b < dosh.severityScore ? sevColor : '#E2DACB';
        ctx.fillRect(barX + b * 18, cy + bandH / 2 - 5, 14, 10);
      }
    }

    // Weekday & Mantra clipped cleanly so it never collides with title or severity gauge
    ctx.textAlign = 'left';
    ctx.fillStyle = '#645B50';
    ctx.font = `500 13.5px ${FONT_SANS}`;
    if (!isHidden('home-remedies')) {
    drawEllipsizedLine(
      ctx,
      `वार: ${guide.weekdayHi}  ·  मंत्र: ${guide.mantraHi}`,
      MARGIN_X + 540,
      cy + bandH / 2 + 1,
      620
    );
    }

    // Split body into Left (Analysis) & Right (Remedies & Precautions)
    const bodyY = cy + bandH + 14;
    const splitX = MARGIN_X + 780;

    ctx.beginPath();
    ctx.moveTo(splitX, bodyY);
    ctx.lineTo(splitX, cy + cardH - 16);
    ctx.strokeStyle = '#ECE5D8';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Left Column: Trigger, Explanation, Behavioural Insight
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    ctx.fillStyle = dosh.present ? sevColor : '#645B50';
    ctx.font = `600 14px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `कुंडली आधार: ${dosh.triggerDetailHi}`,
      MARGIN_X + 22,
      bodyY,
      736,
      20,
      2
    );

    ctx.fillStyle = '#1C1814';
    ctx.font = `400 14.5px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      dosh.explanationHi,
      MARGIN_X + 22,
      bodyY + 48,
      736,
      21,
      4
    );

    ctx.fillStyle = '#645B50';
    ctx.font = `500 13.5px ${FONT_SANS}`;
    if (!isHidden('home-remedies')) {
    drawWrappedText(
      ctx,
      `प्रभाव व संतुलन: ${dosh.present ? guide.behaviourDifferenceHi : guide.balancedShiftHi}`,
      MARGIN_X + 22,
      bodyY + 144,
      736,
      20,
      3
    );
    }

    // Right Column: Shanti Remedy, Practical Home Remedies, Precaution
    const rightX = splitX + 22;
    const rightW = CONTENT_W - (rightX - MARGIN_X) - 22;

    ctx.fillStyle = '#B83B1D';
    ctx.font = `600 14px ${FONT_SANS}`;
    ctx.fillText(dosh.present ? 'क्या करें' : 'उपाय', rightX, bodyY);

    ctx.fillStyle = '#1C1814';
    ctx.font = `500 14px ${FONT_SANS}`;
    let curRY = drawWrappedText(
      ctx,
      `• ${dosh.remedyHi}`,
      rightX,
      bodyY + 24,
      rightW,
      20,
      2
    );

    ctx.font = `400 13.5px ${FONT_SANS}`;
    const homeItems = isHidden('home-remedies') ? [] : guide.homeRemediesHi.slice(0, 2);
    for (const hItem of homeItems) {
      curRY = drawWrappedText(
        ctx,
        `• ${hItem}`,
        rightX,
        curRY + 6,
        rightW,
        19.5,
        2
      );
    }

    const precaution = isHidden('home-remedies') ? undefined : envAndPrecautions.precautionsHi[0];
    if (precaution) {
      ctx.fillStyle = '#645B50';
      ctx.font = `500 13px ${FONT_SANS}`;
      drawWrappedText(
        ctx,
        `सावधानी: ${precaution}`,
        rightX,
        Math.min(curRY + 8, cy + cardH - 42),
        rightW,
        18,
        2
      );
    }
  });

  drawRunningFooter(ctx, pageNumber, totalPages);
  return canvas;
}

// ============================================================================
// PAGE 6: PERSONALIZED REMEDIES, GRAHA SHANTI, NAKSHATRA & DASHA SADHANA
// ============================================================================

function getPowerTierColor(tier: EvaluatedGrahaRemedy['tier']): string {
  if (tier === 'low') return '#9F2B2B';
  if (tier === 'moderate') return '#B57B1B';
  return '#1B6B46';
}

function renderRemediesPage(
  bundle: ResolvedPatrikaBundle,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { canvas, ctx } = createA4Canvas();
  const { kundali, dasha, remedyReport } = bundle;

  drawPageChromeBase(ctx, false);
  drawRunningHeader(
    ctx,
    kundali,
    `अध्याय ${toDevanagariNum(pageNumber - 1)} · ग्रह बल, सात्त्विक गृह उपाय, मंत्र एवं नक्षत्र साधना`,
    'व्यक्तिगत वैदिक उपाय एवं साधना संदर्शिका',
    pageNumber,
    totalPages
  );

  // 1. Navagraha Power & Beej Mantra Matrix (9 rows)
  const matTitleY = 176;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText('नवग्रह बल स्कोर, प्राथमिकता स्तर एवं वैदिक बीज मंत्र तालिका', MARGIN_X, matTitleY);

  const matY = matTitleY + 26;
  const mHeadH = 38;
  const mRowH = 42;
  const matH = mHeadH + mRowH * remedyReport.allPlanets.length;

  drawRoundedRect(ctx, MARGIN_X, matY, CONTENT_W, matH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#F3EFE7';
  ctx.fillRect(MARGIN_X + 1, matY + 1, CONTENT_W - 2, mHeadH - 1);

  const rCols = [20, 175, 360, 560, 680, 1020];
  const rHeaders = ['ग्रह', 'बल स्कोर (0–100)', 'स्थिति / स्तर', 'BAV बिंदु', 'वार व इष्ट देव', 'वैदिक बीज मंत्र'];
  ctx.fillStyle = '#645B50';
  ctx.font = `600 14px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  rHeaders.forEach((h, i) => {
    ctx.fillText(h, MARGIN_X + rCols[i], matY + mHeadH / 2);
  });

  remedyReport.allPlanets.forEach((gp, idx) => {
    const ry = matY + mHeadH + idx * mRowH;
    if (gp.tier === 'low') {
      ctx.fillStyle = '#FDF6F4';
      ctx.fillRect(MARGIN_X + 1, ry, CONTENT_W - 2, mRowH);
    } else if (idx % 2 === 1) {
      ctx.fillStyle = '#FCFBF8';
      ctx.fillRect(MARGIN_X + 1, ry, CONTENT_W - 2, mRowH);
    }

    ctx.beginPath();
    ctx.moveTo(MARGIN_X, ry);
    ctx.lineTo(MARGIN_X + CONTENT_W, ry);
    ctx.strokeStyle = '#ECE5D8';
    ctx.lineWidth = 1;
    ctx.stroke();

    const midY = ry + mRowH / 2;
    const tColor = getPowerTierColor(gp.tier);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#1C1814';
    ctx.font = `600 15px ${FONT_SANS}`;
    ctx.fillText(`${gp.planet.symbol} ${gp.planet.nameHi}`, MARGIN_X + rCols[0], midY);

    // Visual mini bar + score
    const barX = MARGIN_X + rCols[1];
    const barW = 104;
    ctx.fillStyle = '#ECE5D8';
    drawRoundedRect(ctx, barX, midY - 5, barW, 10, 4);
    ctx.fill();
    ctx.fillStyle = tColor;
    drawRoundedRect(ctx, barX, midY - 5, Math.max(8, (gp.powerScore / 100) * barW), 10, 4);
    ctx.fill();

    ctx.fillStyle = '#1C1814';
    ctx.font = `600 13.5px ${FONT_MONO}`;
    ctx.fillText(`${gp.powerScore}`, barX + barW + 10, midY);

    ctx.fillStyle = tColor;
    ctx.font = `600 13.5px ${FONT_SANS}`;
    ctx.fillText(gp.tierLabelHi, MARGIN_X + rCols[2], midY);

    ctx.fillStyle = '#645B50';
    ctx.font = `500 14px ${FONT_MONO}`;
    ctx.fillText(gp.bavBindus !== null ? `${gp.bavBindus} / 8` : '—', MARGIN_X + rCols[3], midY);

    ctx.font = `500 13.5px ${FONT_SANS}`;
    drawEllipsizedLine(
      ctx,
      `${gp.guide.weekdayHi} · ${gp.guide.deityHi}`,
      MARGIN_X + rCols[4],
      midY,
      325
    );

    ctx.fillStyle = '#1C1814';
    ctx.font = `500 13.5px ${FONT_SANS}`;
    drawEllipsizedLine(
      ctx,
      gp.guide.mantraHi,
      MARGIN_X + rCols[5],
      midY,
      CONTENT_W - rCols[5] - 18
    );
  });

  // 2. Priority Planets Home Remedies (Top 4 lowest-scoring planets in 2×2 grid)
  const prioTitleY = matY + matH + 28;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText('प्रमुख ध्यान योग्य ४ ग्रहों के सरल सात्त्विक एवं गृह उपाय', MARGIN_X, prioTitleY);

  const priorityPlanets = [...remedyReport.allPlanets]
    .sort((a, b) => a.powerScore - b.powerScore)
    .slice(0, 4);

  const pGridY = prioTitleY + 26;
  const pGapX = 22;
  const pGapY = 16;
  const pCardW = (CONTENT_W - pGapX) / 2;
  const pCardH = 310;

  priorityPlanets.forEach((gp, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = MARGIN_X + col * (pCardW + pGapX);
    const cy = pGridY + row * (pCardH + pGapY);
    const tColor = getPowerTierColor(gp.tier);

    drawRoundedRect(ctx, cx, cy, pCardW, pCardH, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = gp.tier === 'low' ? '#DFC1C1' : '#DFD7C8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Header
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 17.5px ${FONT_SANS}`;
    ctx.fillText(
      `${gp.planet.symbol} ${gp.planet.nameHi} — भाव ${gp.planet.house} (${gp.planet.rashiNameHi})`,
      cx + 18,
      cy + 14
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = tColor;
    ctx.font = `700 13.5px ${FONT_SANS}`;
    ctx.fillText(`बल ${gp.powerScore}/100 · ${gp.tierLabelHi}`, cx + pCardW - 18, cy + 16);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#645B50';
    ctx.font = `500 13px ${FONT_SANS}`;
    const focusNote =
      gp.weaknessReasonsHi[0] ?? gp.strengthNotesHi[0] ?? gp.guide.domainHi;
    drawWrappedText(ctx, `मुख्य संकेत: ${focusNote}`, cx + 18, cy + 42, pCardW - 36, 18, 1);

    ctx.beginPath();
    ctx.moveTo(cx + 18, cy + 68);
    ctx.lineTo(cx + pCardW - 18, cy + 68);
    ctx.strokeStyle = '#ECE5D8';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 3 Home Remedies
    ctx.fillStyle = '#1C1814';
    ctx.font = `400 13.5px ${FONT_SANS}`;
    let ry = cy + 78;
    gp.guide.homeRemediesHi.slice(0, 3).forEach((rem) => {
      ry = drawWrappedText(ctx, `• ${rem}`, cx + 18, ry, pCardW - 36, 19, 2) + 5;
    });

    // Bottom Habit & Mantra strip
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy + 236);
    ctx.lineTo(cx + pCardW - 18, cy + 236);
    ctx.strokeStyle = '#ECE5D8';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#1B6B46';
    ctx.font = `600 13px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `दैनिक अभ्यास: ${gp.guide.dailyHabitsHi}`,
      cx + 18,
      cy + 244,
      pCardW - 36,
      18,
      1
    );

    ctx.fillStyle = '#B83B1D';
    ctx.font = `600 13px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `मंत्र (${gp.guide.weekdayHi}): ${gp.guide.mantraHi}  ·  त्याज्य: ${gp.guide.avoidHi}`,
      cx + 18,
      cy + 268,
      pCardW - 36,
      18,
      2
    );
  });

  // 3. Janma Nakshatra Sadhana Full-Width Card
  const nakY = pGridY + 2 * pCardH + pGapY + 24;
  const nakH = 340;
  const nak = remedyReport.janmaNakshatra;
  const nakEnv = remedyReport.janmaNakshatraEnv;

  drawRoundedRect(ctx, MARGIN_X, nakY, CONTENT_W, nakH, 10);
  ctx.fillStyle = '#FBF8F2';
  ctx.fill();
  ctx.strokeStyle = '#DFD2BC';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(
    `जन्म नक्षत्र साधना — ${nak.nameHi} नक्षत्र (चरण ${remedyReport.janmaNakshatraPada})${nak.isGandmool ? ' · गंडमूल नक्षत्र' : ''}`,
    MARGIN_X + 22,
    nakY + 18
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#645B50';
  ctx.font = `600 14px ${FONT_SANS}`;
  ctx.fillText(
    `स्वामी: ${nak.lordHi}  ·  देवता: ${nak.deityHi}  ·  आराध्य वृक्ष: ${nak.treeHi}`,
    PAGE_W - MARGIN_X - 22,
    nakY + 20
  );

  ctx.beginPath();
  ctx.moveTo(MARGIN_X + 22, nakY + 52);
  ctx.lineTo(PAGE_W - MARGIN_X - 22, nakY + 52);
  ctx.strokeStyle = '#E4DAC8';
  ctx.lineWidth = 1;
  ctx.stroke();

  const nSplitX = MARGIN_X + 740;
  ctx.beginPath();
  ctx.moveTo(nSplitX, nakY + 64);
  ctx.lineTo(nSplitX, nakY + nakH - 18);
  ctx.strokeStyle = '#E4DAC8';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Left Nakshatra behaviour & mantra
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1B6B46';
  ctx.font = `600 14px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    `संतुलित स्वभाव: ${nak.balancedBehaviourHi}`,
    MARGIN_X + 22,
    nakY + 66,
    696,
    20,
    3
  );

  ctx.fillStyle = '#9F2B2B';
  ctx.font = `500 13.5px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    `असंतुलन संकेत: ${nak.imbalancedBehaviourHi}`,
    MARGIN_X + 22,
    nakY + 136,
    696,
    20,
    3
  );

  ctx.fillStyle = '#1C1814';
  ctx.font = `600 14px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    `दैनिक ध्यान बिंदु: ${nak.dailyFocusHi}`,
    MARGIN_X + 22,
    nakY + 210,
    696,
    20,
    2
  );

  ctx.fillStyle = '#B83B1D';
  ctx.font = `700 14.5px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    `नक्षत्र मंत्र: ${nak.mantraHi}`,
    MARGIN_X + 22,
    nakY + 266,
    696,
    20,
    2
  );

  // Right Nakshatra home remedies & precautions
  const nrX = nSplitX + 22;
  const nrW = CONTENT_W - (nrX - MARGIN_X) - 22;

  ctx.fillStyle = '#1C1814';
  ctx.font = `600 14.5px ${FONT_SANS}`;
  ctx.fillText('जन्म नक्षत्र के विशेष उपाय एवं सावधानियाँ', nrX, nakY + 66);

  ctx.font = `400 13.5px ${FONT_SANS}`;
  let nry = nakY + 94;
  nak.homeRemediesHi.slice(0, 3).forEach((item) => {
    nry = drawWrappedText(ctx, `• ${item}`, nrX, nry, nrW, 19.5, 2) + 6;
  });

  if (nakEnv.precautionsHi[0]) {
    ctx.fillStyle = '#645B50';
    ctx.font = `500 13.5px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `सावधानी: ${nakEnv.precautionsHi[0]}`,
      nrX,
      Math.min(nry + 8, nakY + nakH - 50),
      nrW,
      19,
      2
    );
  }

  // 4. Active Mahadasha & Antardasha Sadhana (2-column bottom cards)
  const dSadY = nakY + nakH + 22;
  const dSadH = 264;
  const dCardW = (CONTENT_W - 22) / 2;

  const dashaGuides = [
    {
      badge: 'वर्तमान महादशा साधना',
      planet: dasha.activeMahadasha.planet,
      span: `${dasha.activeMahadasha.startStrHi} – ${dasha.activeMahadasha.endStrHi}`,
      summary: dasha.activeMahadasha.planet.mahadashaImpactHi,
    },
    {
      badge: 'वर्तमान अन्तर्दशा साधना',
      planet: dasha.activeAntardasha.planet,
      span: `${dasha.activeAntardasha.startStrHi} – ${dasha.activeAntardasha.endStrHi}`,
      summary: dasha.activeAntardasha.planet.antardashaNuanceHi,
    },
  ];

  dashaGuides.forEach((dg, idx) => {
    const cx = MARGIN_X + idx * (dCardW + 22);
    drawRoundedRect(ctx, cx, dSadY, dCardW, dSadH, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#DFD7C8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#B83B1D';
    ctx.font = `600 13.5px ${FONT_SANS}`;
    ctx.fillText(dg.badge, cx + 18, dSadY + 14);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#645B50';
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(dg.span, cx + dCardW - 18, dSadY + 14);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 18px ${FONT_SANS}`;
    ctx.fillText(
      `${dg.planet.symbol} ${dg.planet.nameHi} · इष्ट: ${dg.planet.deityHi}`,
      cx + 18,
      dSadY + 38
    );

    ctx.fillStyle = '#645B50';
    ctx.font = `400 13.5px ${FONT_SANS}`;
    drawWrappedText(ctx, dg.summary, cx + 18, dSadY + 70, dCardW - 36, 19.5, 3);

    ctx.fillStyle = '#1C1814';
    ctx.font = `500 14px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `साधना उपाय: ${dg.planet.sadhanaUpayaHi}`,
      cx + 18,
      dSadY + 138,
      dCardW - 36,
      20,
      3
    );

    ctx.fillStyle = '#B83B1D';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(`मंत्र: ${dg.planet.mantraHi}`, cx + 18, dSadY + 226);
  });

  drawRunningFooter(ctx, pageNumber, totalPages);
  return canvas;
}

// ============================================================================
// PAGE 7: LAL KITAB ANALYSIS, VARSHAPHAL, KARMIC RINS & LAYMAN GUIDE
// ============================================================================

function renderLalKitabPage(
  bundle: ResolvedPatrikaBundle,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { canvas, ctx } = createA4Canvas();
  const { kundali, ashtakavarga } = bundle;
  const deep = buildLalKitabDeepSuite(kundali, ashtakavarga, bundle.selectedDate);

  drawPageChromeBase(ctx, false);
  drawRunningHeader(
    ctx,
    kundali,
    `अध्याय ${toDevanagariNum(pageNumber - 1)} · लाल किताब विश्लेषण व सरल आम-जीवन मार्गदर्शन`,
    'लाल किताब वर्षफल, शुभ-अशुभ, कर्मिक ऋण एवं व्यावहारिक उपाय',
    pageNumber,
    totalPages
  );

  // 1. Layman General-Life Verdict Box
  const topY = 188;
  const boxH = 310;
  drawRoundedRect(ctx, MARGIN_X, topY, CONTENT_W, boxH, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(
    `लाल किताब सार · ${isHidden('own-scores') ? '' : `नेक संतुलन ${toDevanagariNum(deep.nekScorePct)}% `}(नेक ${toDevanagariNum(deep.nekCount)} · मिश्रित ${toDevanagariNum(deep.mixedCount)} · उपाय योग्य ${toDevanagariNum(deep.badCount)})`,
    MARGIN_X + 22,
    topY + 18
  );

  ctx.fillStyle = '#1C1814';
  ctx.font = `400 15px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    deep.overallLaymanVerdict.lifeStoryHi,
    MARGIN_X + 22,
    topY + 50,
    CONTENT_W - 44,
    22,
    2
  );

  // 4-Pillar Sub-Grid inside top box
  const colW = (CONTENT_W - 64) / 2;
  const pillars = [
    {
      x: MARGIN_X + 22,
      y: topY + 108,
      title: '● शुभ / नेक पक्ष (Good)',
      color: '#1B6B46',
      text: deep.overallLaymanVerdict.goodHi,
    },
    {
      x: MARGIN_X + 42 + colW,
      y: topY + 108,
      title: '▲ सावधानी / अशुभ (Watch-Out)',
      color: '#9F2B2B',
      text: deep.overallLaymanVerdict.badHi,
    },
    {
      x: MARGIN_X + 22,
      y: topY + 206,
      title: '◆ क्या दान न करें',
      color: '#1D4ED8',
      text: deep.overallLaymanVerdict.laymanRemedyHi,
    },
    {
      x: MARGIN_X + 42 + colW,
      y: topY + 206,
      title: '★ लाल किताब घरेलू उपाय (Upaay)',
      color: '#B45309',
      text: deep.overallLaymanVerdict.lalKitabRemedyHi,
    },
  ];

  for (const p of pillars) {
    drawRoundedRect(ctx, p.x, p.y, colW, 86, 6);
    ctx.fillStyle = '#FAF8F4';
    ctx.fill();
    ctx.strokeStyle = '#E6DEC8';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = p.color;
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(p.title, p.x + 12, p.y + 10);

    ctx.fillStyle = '#1C1814';
    ctx.font = `400 13.5px ${FONT_SANS}`;
    drawWrappedText(ctx, p.text, p.x + 12, p.y + 32, colW - 24, 19, 2);
  }

  // 2. Running Age Varshaphal Annual Rotation Table
  const vTitleY = topY + boxH + 26;
  ctx.fillStyle = '#B83B1D';
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(
    `लाल किताब वार्षिक वर्षफल (चलित आयु वर्ष ${toDevanagariNum(deep.runningAge)} · ३५-वर्ष चक्र स्वामी: ${deep.activeCycle35.planetHi})`,
    MARGIN_X,
    vTitleY
  );

  const tableY = vTitleY + 28;
  const headerH = 38;
  const rowH = 44;
  const totalH = headerH + deep.varshaphalShifts.length * rowH;

  drawRoundedRect(ctx, MARGIN_X, tableY, CONTENT_W, totalH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#F3EFE7';
  ctx.fillRect(MARGIN_X + 1, tableY + 1, CONTENT_W - 2, headerH);

  const cols = [18, 130, 270, 415, 760];
  const headers = ['ग्रह', 'जन्म → वार्षिक भाव', 'वार्षिक स्थिति', 'प्रमुख वार्षिक फल', 'लाल किताब वार्षिक उपाय'];
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4A4035';
  ctx.font = `700 13.5px ${FONT_SANS}`;
  headers.forEach((h, i) => ctx.fillText(h, MARGIN_X + cols[i], tableY + headerH / 2));

  deep.varshaphalShifts.forEach((shift, idx) => {
    const ry = tableY + headerH + idx * rowH;
    if (idx % 2 === 1) {
      ctx.fillStyle = '#FCFBF8';
      ctx.fillRect(MARGIN_X + 1, ry, CONTENT_W - 2, rowH);
    }
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, ry);
    ctx.lineTo(MARGIN_X + CONTENT_W, ry);
    ctx.strokeStyle = '#ECE5D8';
    ctx.lineWidth = 1;
    ctx.stroke();

    const midY = ry + rowH / 2;
    ctx.fillStyle = '#1C1814';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(shift.planet.nameHi, MARGIN_X + cols[0], midY);

    ctx.font = `600 13.5px ${FONT_MONO}`;
    ctx.fillText(`H${shift.natalHouse} -> H${shift.annualHouse}`, MARGIN_X + cols[1], midY);

    ctx.fillStyle =
      shift.annualVerdict === 'good'
        ? '#1B6B46'
        : shift.annualVerdict === 'challenging'
          ? '#9F2B2B'
          : '#B45309';
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.fillText(
      shift.annualVerdict === 'good'
        ? '● नेक (शुभ)'
        : shift.annualVerdict === 'challenging'
          ? '▲ उपाय आवश्यक'
          : '◆ संतुलित',
      MARGIN_X + cols[2],
      midY
    );

    ctx.fillStyle = '#3B342D';
    ctx.font = `400 13px ${FONT_SANS}`;
    drawEllipsizedLine(ctx, shift.annualThemeHi, MARGIN_X + cols[3], midY, 330);
    drawEllipsizedLine(ctx, shift.remedyHi, MARGIN_X + cols[4], midY, CONTENT_W - cols[4] - 18);
  });

  // 3. Bottom Two-Column: Active Karmic Rins & Do-Not-Donate Caution
  const bottomY = tableY + totalH + 26;
  const bColW = (CONTENT_W - 24) / 2;
  const bottomH = Math.max(250, PAGE_H - bottomY - 96);

  // Left: Active Rins
  drawRoundedRect(ctx, MARGIN_X, bottomY, bColW, bottomH, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textBaseline = 'top';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText(
    `सक्रिय कर्मिक ऋण (${toDevanagariNum(deep.activeExtendedRinCount)} / ९) व निवारण`,
    MARGIN_X + 18,
    bottomY + 16
  );

  const activeRins = deep.extendedRins.filter((r) => r.present);
  if (activeRins.length === 0) {
    ctx.fillStyle = '#1B6B46';
    ctx.font = `600 14px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      'शुभ संकेत — आपकी कुंडली में कोई भारी लाल किताब कर्मिक ऋण सक्रिय नहीं है। नियमित पितृ व जीव-सेवा से भाग्य स्थिर रहेगा।',
      MARGIN_X + 18,
      bottomY + 52,
      bColW - 36,
      22,
      4
    );
  } else {
    let ryCursor = bottomY + 48;
    for (const r of activeRins) {
      ctx.fillStyle = '#9F2B2B';
      ctx.font = `700 13.5px ${FONT_SANS}`;
      ctx.fillText(`▲ ${r.nameHi}`, MARGIN_X + 18, ryCursor);
      ctx.fillStyle = '#1C1814';
      ctx.font = `400 12.5px ${FONT_SANS}`;
      drawWrappedText(ctx, `उपाय: ${r.remedyHi}`, MARGIN_X + 18, ryCursor + 20, bColW - 36, 17, 2);
      ryCursor += 62;
    }
  }

  // Right: Do-Not-Donate Caution + Golden Rules
  const rx = MARGIN_X + bColW + 24;
  drawRoundedRect(ctx, rx, bottomY, bColW, bottomH, 10);
  ctx.fillStyle = '#FAF8F4';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#B83B1D';
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText('दान सावधानी (क्या दान न करें) एवं स्वर्ण नियम', rx + 18, bottomY + 16);

  const cautions = deep.donationCautions.filter((c) => c.status !== 'safe-to-donate').slice(0, 4);
  let cyCursor = bottomY + 48;
  for (const c of cautions) {
    ctx.fillStyle = c.status === 'do-not-donate' ? '#9F2B2B' : '#B45309';
    ctx.font = `700 13.5px ${FONT_SANS}`;
    ctx.fillText(`${c.planetHi} (भाव ${c.house}) — ${c.ruleTitleHi}`, rx + 18, cyCursor);
    ctx.fillStyle = '#3B342D';
    ctx.font = `400 12.5px ${FONT_SANS}`;
    drawEllipsizedLine(ctx, `वस्तुएँ: ${c.itemsHi}`, rx + 18, cyCursor + 20, bColW - 36);
    cyCursor += 44;
  }

  ctx.fillStyle = '#1B6B46';
  ctx.font = `600 12.5px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    'स्वर्ण नियम: सभी लाल किताब उपाय सूर्योदय से सूर्यास्त के बीच करें · एक समय में एक ही प्रमुख उपाय ४३ दिन निरंतर करें।',
    rx + 18,
    bottomY + bottomH - 54,
    bColW - 36,
    18,
    2
  );

  drawRunningFooter(ctx, pageNumber, totalPages);
  return canvas;
}

// ============================================================================
// PUBLIC ORCHESTRATION API
// ============================================================================

function renderPlainSummaryPage(
  bundle: ResolvedPatrikaBundle,
  pageNumber: number,
  totalPages: number
): HTMLCanvasElement {
  const { canvas, ctx } = createA4Canvas();
  drawPageChromeBase(ctx, false);
  drawRunningHeader(
    ctx,
    bundle.kundali,
    `अध्याय ${toDevanagariNum(pageNumber - 1)} · आसान भाषा में`,
    'आपकी पत्रिका का सीधा मतलब',
    pageNumber,
    totalPages
  );
  const items = collectKundaliPlainItems({ ...bundle, date: bundle.selectedDate });
  drawPlainItemGrid(ctx, items, { x: MARGIN_X, y: 190, w: CONTENT_W, bottom: PAGE_H - 130 });
  drawRunningFooter(ctx, pageNumber, totalPages);
  return canvas;
}

function resolvePatrikaBundle(options: JanamPatrikaExportOptions): ResolvedPatrikaBundle {
  const { kundali, chartStyle } = options;
  const selectedDate = options.selectedDate ?? appNow();
  const doshReport = options.doshReport ?? calculateKundaliDoshas(kundali);
  const yogasReport = options.yogasReport ?? analyzeKundaliYogas(kundali);
  const ashtakavarga = options.ashtakavarga ?? calculateAshtakavarga(kundali);
  const dasha =
    options.dasha ??
    calculateVimshottariDasha(
      {
        birthDateStr: kundali.birthDateStr,
        birthTimeStr: kundali.birthTimeStr,
        cityId: kundali.city.id,
        cityNameHi: kundali.city.nameHi,
        tzOffset: kundali.city.tzOffset,
        isDefault: false,
      },
      selectedDate
    );
  const remedyReport = buildGrahaNakshatraRemedyReport(kundali, ashtakavarga, doshReport);

  return {
    kundali,
    chartStyle,
    selectedDate,
    gotra: options.gotra?.trim() ?? '',
    doshReport,
    yogasReport,
    dasha,
    ashtakavarga,
    remedyReport,
  };
}

export function buildJanamPatrikaFilename(kundali: KundaliData): string {
  const cleanName = kundali.name
    .trim()
    .replace(/[^\w\u0900-\u097F-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const prefix = cleanName ? `janam-patrika-${cleanName}` : 'surya-panchang-janam-patrika';
  return `${prefix}-${kundali.birthDateStr}.pdf`;
}

export async function renderJanamPatrikaPages(
  options: JanamPatrikaExportOptions
): Promise<RenderedPatrikaPage[]> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const sections: JanamPatrikaSectionsConfig = {
    ...DEFAULT_JANAM_PATRIKA_SECTIONS,
    ...(options.sections ?? {}),
  };

  const activeMetas = JANAM_PATRIKA_SECTION_META.filter((m) => sections[m.key] && !(isHidden('home-remedies') && m.key === 'remedies'));
  if (activeMetas.length === 0) {
    throw new Error('कृपया जन्म पत्रिका के लिए कम से कम एक अध्याय चुनें।');
  }

  const bundle = resolvePatrikaBundle(options);
  const totalPages = activeMetas.length;

  const tocEntries = activeMetas.map((meta, idx) => ({
    pageNumber: idx + 1,
    meta,
  }));

  const rendered: RenderedPatrikaPage[] = [];

  for (let i = 0; i < activeMetas.length; i++) {
    const meta = activeMetas[i];
    const pageNumber = i + 1;
    options.onProgress?.(pageNumber, totalPages, meta.titleHi);
    await yieldFrame();

    let canvas: HTMLCanvasElement;
    switch (meta.key) {
      case 'cover':
        canvas = renderCoverPage(bundle, tocEntries, totalPages);
        break;
      case 'chartsAndPlanets':
        canvas = renderChartsAndPlanetsPage(bundle, pageNumber, totalPages);
        break;
      case 'dasha120':
        canvas = renderDasha120Page(bundle, pageNumber, totalPages);
        break;
      case 'yogas':
        canvas = renderYogasPage(bundle, pageNumber, totalPages);
        break;
      case 'doshas':
        canvas = renderDoshasPage(bundle, pageNumber, totalPages);
        break;
      case 'remedies':
        canvas = renderRemediesPage(bundle, pageNumber, totalPages);
        break;
      case 'lalKitab':
        canvas = renderLalKitabPage(bundle, pageNumber, totalPages);
        break;
      case 'plainSummary':
        canvas = renderPlainSummaryPage(bundle, pageNumber, totalPages);
        break;
    }

    rendered.push({
      key: meta.key,
      titleHi: meta.titleHi,
      pageNumber,
      totalPages,
      canvas,
    });
  }

  return rendered;
}

export function buildJanamPatrikaPdfBlob(
  pages: RenderedPatrikaPage[],
  quality: PdfExportQuality = 'print',
  title?: string
): Blob {
  const jpegQuality = resolvePdfJpegQuality(quality);
  const jpegPages = pages.map((page) => {
    const dataUrl = page.canvas.toDataURL('image/jpeg', jpegQuality);
    const base64 = dataUrl.split(',')[1];
    if (!base64) {
      throw new Error(`पृष्ठ ${page.pageNumber} का PDF डेटा तैयार करने में त्रुटि आई।`);
    }
    return {
      jpegBytes: base64ToBytes(base64),
      width: page.canvas.width,
      height: page.canvas.height,
    };
  });

  return buildMultiPageA4Pdf(jpegPages, {
    title: title ?? 'Complete Janam Patrika Dossier',
    subject: 'Multi-Page Vedic Horoscope, Divisional Charts & Dashas',
  });
}

export async function buildJanamPatrikaPdfBlobAsync(
  pages: RenderedPatrikaPage[],
  quality: PdfExportQuality = 'print',
  title?: string,
  onPackProgress?: (pct: number, label: string) => void
): Promise<Blob> {
  const jpegQuality = resolvePdfJpegQuality(quality);
  const jpegPages = pages.map((page) => {
    const dataUrl = page.canvas.toDataURL('image/jpeg', jpegQuality);
    const base64 = dataUrl.split(',')[1];
    if (!base64) {
      throw new Error(`पृष्ठ ${page.pageNumber} का PDF डेटा तैयार करने में त्रुटि आई।`);
    }
    return {
      jpegBytes: base64ToBytes(base64),
      width: page.canvas.width,
      height: page.canvas.height,
    };
  });

  return assembleMultiPagePdfAsync(
    jpegPages,
    {
      title: title ?? 'Complete Janam Patrika Dossier',
      subject: 'Multi-Page Vedic Horoscope, Divisional Charts & Dashas',
    },
    onPackProgress
  );
}

export async function downloadCompleteJanamPatrikaPdf(
  options: JanamPatrikaExportOptions & { quality?: PdfExportQuality }
): Promise<{ pageCount: number; filename: string }> {
  const pages = await renderJanamPatrikaPages(options);
  const blob = await buildJanamPatrikaPdfBlobAsync(
    pages,
    options.quality ?? 'print',
    `Janam Patrika - ${options.kundali.birthDateStr}`,
    (pct, label) => {
      options.onProgress?.(pages.length, pages.length, `${label} (${pct}%)`);
    }
  );
  const filename = buildJanamPatrikaFilename(options.kundali);
  triggerFileDownload(blob, filename);
  return { pageCount: pages.length, filename };
}
