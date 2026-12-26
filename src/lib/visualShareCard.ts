import { isHidden } from '../data/unverifiedFeatures';
import { plainFestival, plainPanchangDay, type PlainReading } from './plainReading';
import { drawPlainStrip } from './plainReport';
import { computeNatalBehaviourProfile } from './vedicBehaviour';
import { buildComprehensiveDashaAnalysis } from './vedicDashaPsychology';
import { PanchangData, formatTimeShortHi } from './vedicPanchang';
import { ComputedDailyRashifal } from './dailyRashifal';
import { UpcomingVedicEvent } from './vedicFestivals';
import { AshtakootaMilanReport, KootaStatus } from './ashtakootaMilan';
import { KundaliData } from './vedicKundali';
import {
  VimshottariResult,
  buildDashaBhuktiGuidance,
  formatShortHindiDate,
} from './vimshottariDasha';
import {
  BEHAVIOUR_MOOD_META,
  BehaviourCheckInEntry,
  DailyBehaviourPulse,
} from './vedicBehaviour';
import { AppLanguageMode } from './i18n';
import { MonthlyCosmicTrendSummary } from './monthlyCosmicTrend';
import { CosmicTransitMapData } from './cosmicTransitMap';

export type ShareCardMode =
  | 'panchang'
  | 'rashifal'
  | 'kundali'
  | 'behaviour'
  | 'festival'
  | 'guna-milan'
  | 'dasha'
  | 'monthly-trend'
  | 'transit-map';
export type ShareCardTheme = 'parchment' | 'sandhya';
export type ShareCardAspectRatio = '4:5' | '9:16' | '1:1';

export const SHARE_CARD_DIMENSIONS: Record<
  ShareCardAspectRatio,
  { width: number; height: number; labelHi: string; labelEn: string }
> = {
  '4:5': {
    width: 1080,
    height: 1350,
    labelHi: '४:५ फ़ीड (1080×1350)',
    labelEn: '4:5 Feed (1080×1350)',
  },
  '9:16': {
    width: 1080,
    height: 1920,
    labelHi: '९:१६ स्टोरी / स्टेटस (1080×1920)',
    labelEn: '9:16 Story (1080×1920)',
  },
  '1:1': {
    width: 1080,
    height: 1080,
    labelHi: '१:१ स्क्वायर पोस्ट (1080×1080)',
    labelEn: '1:1 Square (1080×1080)',
  },
};

const FONT_DISPLAY = '"Anek Devanagari Variable", "Instrument Serif", Georgia, serif';
const FONT_SANS = '"Plus Jakarta Sans", "Anek Devanagari Variable", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Space Mono", monospace';

interface ThemePalette {
  bg: string;
  surface: string;
  linen: string;
  surfaceContainer: string;
  border: string;
  ink: string;
  muted: string;
  primary: string;
  accent: string;
  shubh: string;
  ashubh: string;
  gold: string;
  indigo: string;
}

const PALETTES: Record<ShareCardTheme, ThemePalette> = {
  parchment: {
    bg: '#FEF9F1',
    surface: '#FFFFFF',
    linen: '#FAF3E7',
    surfaceContainer: '#F5ECDC',
    border: '#D4C5B3',
    ink: '#1C1814',
    muted: '#645B50',
    primary: '#6E091C',
    accent: '#B83B1D',
    shubh: '#1B6B46',
    ashubh: '#9F2B2B',
    gold: '#9A6314',
    indigo: '#4F46E5',
  },
  sandhya: {
    bg: '#161210',
    surface: '#201A16',
    linen: '#261F1A',
    surfaceContainer: '#302721',
    border: '#44372C',
    ink: '#F6F0E6',
    muted: '#BDB0A0',
    primary: '#E5AA4E',
    accent: '#E2623D',
    shubh: '#48C789',
    ashubh: '#F07575',
    gold: '#E5AA4E',
    indigo: '#818CF8',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text.trim();
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1).trimEnd();
  }
  return `${trimmed}…`;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else if (lines.length === maxLines - 1) {
      lines.push(truncateLine(ctx, current ? `${current} ${word}` : word, maxWidth));
      return lines;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(truncateLine(ctx, word, maxWidth));
        current = '';
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(truncateLine(ctx, current, maxWidth));
  }
  return lines;
}

function drawSolarEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI * 2) / 12;
    const x1 = cx + Math.cos(angle) * (r * 0.64);
    const y1 = cy + Math.sin(angle) * (r * 0.64);
    const x2 = cx + Math.cos(angle) * r;
    const y2 = cy + Math.sin(angle) * r;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLunarPhaseDisc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  illuminationPct: number,
  phaseAngleDeg: number,
  p: ThemePalette
) {
  ctx.save();
  // Dark lunar sphere backdrop
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = p.surfaceContainer;
  ctx.fill();
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const ratio = Math.max(0.02, Math.min(1, illuminationPct / 100));
  const waxing = phaseAngleDeg <= 180;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = p.gold;
  if (ratio > 0.96) {
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, r, waxing ? -Math.PI / 2 : Math.PI / 2, waxing ? Math.PI / 2 : (Math.PI * 3) / 2);
    const rx = Math.abs(Math.cos(ratio * Math.PI)) * r;
    ctx.ellipse(
      cx,
      cy,
      Math.max(1, rx),
      r,
      0,
      waxing ? Math.PI / 2 : -Math.PI / 2,
      waxing ? -Math.PI / 2 : Math.PI / 2,
      ratio > 0.5 ? !waxing : waxing
    );
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawDesignSystemBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: ShareCardTheme,
  p: ThemePalette
) {
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle .vedic-cosmic-bg radial mesh corners
  const glows: { x: number; y: number; r: number; color: string }[] =
    theme === 'sandhya'
      ? [
          { x: width * 0.12, y: height * 0.08, r: width * 0.55, color: 'rgba(245, 158, 11, 0.10)' },
          { x: width * 0.9, y: height * 0.14, r: width * 0.5, color: 'rgba(99, 102, 241, 0.09)' },
          { x: width * 0.5, y: height * 0.92, r: width * 0.6, color: 'rgba(225, 29, 72, 0.06)' },
        ]
      : [
          { x: 0, y: 0, r: width * 0.58, color: 'rgba(251, 191, 36, 0.12)' },
          { x: width, y: 0, r: width * 0.52, color: 'rgba(244, 63, 94, 0.08)' },
          { x: width * 0.5, y: height, r: width * 0.6, color: 'rgba(99, 102, 241, 0.07)' },
        ];

  glows.forEach((g) => {
    const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r);
    grad.addColorStop(0, g.color);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  });

  // Top Vedic rainbow accent ribbon matching AppShellHeader
  const ribbon = ctx.createLinearGradient(0, 0, width, 0);
  ribbon.addColorStop(0, '#F59E0B');
  ribbon.addColorStop(0.28, '#F43F5E');
  ribbon.addColorStop(0.55, '#8B5CF6');
  ribbon.addColorStop(0.78, '#4F46E5');
  ribbon.addColorStop(1, '#10B981');
  ctx.fillStyle = ribbon;
  ctx.fillRect(0, 0, width, 6);

  // Archival double hairline frame
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(36, 36, width - 72, height - 72);
  ctx.strokeStyle = p.primary;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.globalAlpha = 1;
}

function drawSacredLampEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  accentColor: string,
  goldColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Subtle concentric halo rings
  ctx.strokeStyle = goldColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();

  // Diya flame
  ctx.globalAlpha = 1;
  ctx.fillStyle = goldColor;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(13, -10, 0, 2);
  ctx.quadraticCurveTo(-13, -10, 0, -28);
  ctx.fill();

  // Inner flame
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.quadraticCurveTo(6, -7, 0, 0);
  ctx.quadraticCurveTo(-6, -7, 0, -18);
  ctx.fill();

  // Diya bowl
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(-26, 6);
  ctx.quadraticCurveTo(0, 12, 26, 6);
  ctx.quadraticCurveTo(18, 26, 0, 26);
  ctx.quadraticCurveTo(-18, 26, -26, 6);
  ctx.closePath();
  ctx.fill();

  // Base pedestal
  ctx.fillStyle = goldColor;
  ctx.fillRect(-11, 26, 22, 4);

  ctx.restore();
}

function drawScoreRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  ratio: number,
  trackColor: string,
  fillColor: string
) {
  ctx.save();
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';

  // Track
  ctx.strokeStyle = trackColor;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Active arc starting from 12 o'clock
  const clamped = Math.max(0.02, Math.min(1, ratio));
  ctx.strokeStyle = fillColor;
  ctx.beginPath();
  ctx.arc(
    cx,
    cy,
    radius,
    -Math.PI / 2,
    -Math.PI / 2 + clamped * Math.PI * 2
  );
  ctx.stroke();
  ctx.restore();
}

function formatGunaScore(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

function getKootaPaletteColor(status: KootaStatus, p: ThemePalette): string {
  if (status === 'uttam') return p.shubh;
  if (status === 'madhyam' || status === 'parihar') return p.gold;
  return p.ashubh;
}

export function isEkadashiEvent(event: UpcomingVedicEvent): boolean {
  return event.titleHi.includes('एकादशी') || event.id.includes('ekadashi');
}

export function getFestivalGreetingEyebrow(event: UpcomingVedicEvent): string {
  if (isEkadashiEvent(event)) return 'पावन एकादशी व्रत की हार्दिक शुभकामनाएँ';
  if (event.category === 'sankranti') return 'सूर्य संक्रांति पुण्यकाल की हार्दिक शुभकामनाएँ';
  if (event.category === 'festival') return 'पावन महापर्व की हार्दिक शुभकामनाएँ';
  return 'पावन वैदिक व्रत एवं साधना की शुभकामनाएँ';
}

export function buildFestivalGreetingText(
  event: UpcomingVedicEvent,
  cityNameHi: string,
  senderName?: string
): string {
  const eyebrow = getFestivalGreetingEyebrow(event);
  const lines = [
    `॥ ${event.titleHi} ॥`,
    `${eyebrow}`,
    '',
    `तिथि: ${event.dateStrHi} (${event.weekdayHi}) · ${event.tithiFullHi}`,
    `${event.deityHi ? `आराध्य: ${event.deityHi} · ` : ''}नगर: ${cityNameHi}`,
    `सूर्योदय: ${event.sunriseHi}${event.tithiEndHi ? ` · तिथि अंत: ${event.tithiEndHi}` : ''}`,
    ...(event.descriptionHi ? ['', event.descriptionHi, `व्रत व पूजन संकेत: ${event.observanceNoteHi}`] : []),
  ];
  if (senderName && senderName.trim()) {
    lines.push('', `सस्नेह शुभकामनाएँ — ${senderName.trim()}`);
  } else {
    lines.push('', 'शुभं भवतु · सर्वे भवन्तु सुखिनः');
  }
  lines.push('— सूर्य पंचांग');
  return lines.join('\n');
}

export function buildGunaMilanCardText(report: AshtakootaMilanReport): string {
  const lines = [
    'सूर्य पंचांग — अष्टकूट कुंडली गुण मिलान सारांश',
    `${report.person1.name} (${report.person1.avakahada.janmaRashiHi} · ${report.person1.avakahada.janmaNakshatraHi})  ×  ${report.person2.name} (${report.person2.avakahada.janmaRashiHi} · ${report.person2.avakahada.janmaNakshatraHi})`,
    '',
    `कुल अष्टकूट गुण: ${formatGunaScore(report.totalObtained)} / 36 (${report.percentage}%)`,
    `निष्कर्ष: ${report.verdictTitleHi}`,
    `मंगल परीक्षण: ${report.manglikComparison.verdictTitleHi}`,
    '',
    'अष्टकूट विवरण:',
    ...report.kootas.map(
      (k) =>
        `• ${k.nameHi}: ${formatGunaScore(k.obtained)}/${k.maxPoints} (${k.statusLabelHi}) — ${k.person1ValueHi} ↔ ${k.person2ValueHi}`
    ),
  ];
  return lines.join('\n');
}

export function buildDashaShareCardText(
  dasha: VimshottariResult,
  kundali?: KundaliData,
  profileName?: string,
  isEn?: boolean
): string {
  const maha = dasha.activeMahadasha.planet;
  const antar = dasha.activeAntardasha.planet;
  const guidance = buildDashaBhuktiGuidance(maha, antar);
  const name = profileName?.trim() || (isEn ? 'Birth Profile' : 'जातक विवरण');

  if (isEn) {
    return [
      `AstroPI · Vimshottari Dasha Insight — ${name}`,
      `Active Cycle: ${maha.nameHi} Mahadasha (${maha.years} yrs) / ${antar.nameHi} Antardasha`,
      `Progress: ${Math.round(dasha.activeAntardasha.progressPct)}% elapsed (until ${dasha.activeAntardasha.endStrHi})`,
      `Cognitive Flow: ${guidance.harmonyLabelHi}`,
      `• Superpower: ${guidance.positiveBehaviourHi[0] ?? ''}`,
      `• Mindful Watchout: ${guidance.behaviourWatchoutsHi[0] ?? ''}`,
      `• Grounding Anchor: ${guidance.emotionalGroundingHi}`,
      `• Peace Mantra: ${antar.mantraHi} (${antar.deityHi})`,
      '',
      '— AstroPI Surya Panchang',
    ].filter(Boolean).join('\n');
  }

  return [
    `सूर्य पंचांग · विंशोत्तरी दशा मनोविज्ञान — ${name}`,
    `सक्रिय दशा: ${maha.nameHi} महादशा (${maha.years} वर्ष) · ${antar.nameHi} अन्तर्दशा`,
    `अवधि: ${dasha.activeAntardasha.startStrHi} से ${dasha.activeAntardasha.endStrHi} (${Math.round(dasha.activeAntardasha.progressPct)}% पूर्ण)`,
    `मानसिक तालमेल: ${guidance.harmonyLabelHi}`,
    `• संज्ञानात्मक बल: ${guidance.positiveBehaviourHi.join(' ')}`,
    `• मानसिक सावधानी: ${guidance.behaviourWatchoutsHi.join(' ')}`,
    `• दैनिक मानसिक लंगर: ${guidance.emotionalGroundingHi}`,
    `• शांति बीज मंत्र: ${antar.mantraHi} (${antar.deityHi})`,
    '',
    '— सूर्य पंचांग',
  ].filter(Boolean).join('\n');
}

export function buildMonthlyTrendShareText(
  trend: MonthlyCosmicTrendSummary,
  cityNameHi: string,
  isEn?: boolean
): string {
  const purnima = trend.purnimaDays[0];
  const amavasya = trend.amavasyaDays[0];
  const ekadashi = trend.ekadashiDays[0];
  if (isEn) {
    return [
      `AstroPI · 30-Day Cosmic Horizon (${trend.rangeLabelEn}) · ${cityNameHi}`,
      `• Moon Sign Shifts: ${trend.rashiChangeCount} · Nakshatra Transitions: ${trend.nakshatraChangeCount}`,
      purnima ? `• Purnima: ${purnima.dateLabelEn} (${purnima.chandraRashiEn} Moon)` : '',
      amavasya ? `• Amavasya: ${amavasya.dateLabelEn} (${amavasya.chandraRashiEn} Moon)` : '',
      ekadashi ? `• Ekadashi: ${ekadashi.dateLabelEn} (${trend.ekadashiDays.length} in window)` : '',
      trend.hasNatalMoon
        ? `• Favorable Chandrabala: ${trend.favorableChandrabalaCount} / 30 days`
        : `• Shubh Panchang Days: ${trend.auspiciousDaysCount} / 30 days`,
    ]
      .filter(Boolean)
      .join('\n');
  }
  return [
    `सूर्य पंचांग · ३०-दिवसीय मासिक ब्रह्मांडीय प्रवृत्ति (${trend.rangeLabelHi}) · ${cityNameHi}`,
    `• चन्द्र राशि परिवर्तन: ${trend.rashiChangeCount} · नक्षत्र परिवर्तन: ${trend.nakshatraChangeCount}`,
    purnima ? `• पूर्णिमा: ${purnima.dateLabelHi} (${purnima.chandraRashiHi} चन्द्र)` : '',
    amavasya ? `• अमावस्या: ${amavasya.dateLabelHi} (${amavasya.chandraRashiHi} चन्द्र)` : '',
    ekadashi ? `• एकादशी: ${ekadashi.dateLabelHi} (${trend.ekadashiDays.length} बार)` : '',
    trend.hasNatalMoon
      ? `• शुभ चन्द्रबल दिवस: ${trend.favorableChandrabalaCount} / 30 दिन`
      : `• शुभ पंचांग दिवस: ${trend.auspiciousDaysCount} / 30 दिन`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildCosmicTransitShareText(
  transitMap: CosmicTransitMapData,
  profileName?: string,
  isEn?: boolean
): string {
  const holder = profileName?.trim() || (isEn ? 'Birth Chart' : 'जातक कुंडली');
  const topIngresses = transitMap.ingresses
    .slice(0, 4)
    .map((ing) =>
      isEn
        ? `• ${ing.shortLabelEn}: ${ing.planetNameEn} → H${ing.toHouse} (${ing.rashiNameEn}, SAV ${ing.savBindus})`
        : `• ${ing.shortLabelHi}: ${ing.planetNameHi} → भाव ${ing.toHouse} (${ing.rashiNameHi}, SAV ${ing.savBindus})`
    );
  const topTriggers = transitMap.natalTriggers
    .slice(0, 2)
    .map((tr) =>
      isEn
        ? `★ ${tr.shortLabelEn}: Transit ${tr.planetNameEn} Yuti Natal ${tr.targetNameEn} (${tr.orbDeg.toFixed(1)}°)`
        : `★ ${tr.shortLabelHi}: गोचर ${tr.planetNameHi} × जन्म ${tr.targetNameHi} (${tr.orbDeg.toFixed(1)}°)`
    );
  return [
    isEn
      ? `AstroPI · 30-Day Cosmic Transit Map — ${holder} (${transitMap.rangeLabelEn})`
      : `सूर्य पंचांग · ३०-दिवसीय ग्रह गोचर मानचित्र — ${holder} (${transitMap.rangeLabelHi})`,
    isEn
      ? `House Anchor: ${transitMap.anchorLabelEn} · ${transitMap.ingresses.length} House Crossings · ${transitMap.natalTriggers.length} Natal Triggers`
      : `आधार: ${transitMap.anchorLabelHi} · ${transitMap.ingresses.length} भाव प्रवेश · ${transitMap.natalTriggers.length} जन्म योग`,
    ...topIngresses,
    ...topTriggers,
  ]
    .filter(Boolean)
    .join('\n');
}

export interface RenderVisualShareCardOptions {
  mode: ShareCardMode;
  theme: ShareCardTheme;
  aspectRatio?: ShareCardAspectRatio;
  panchang: PanchangData;
  rashifal?: ComputedDailyRashifal;
  kundali?: KundaliData;
  dasha?: VimshottariResult;
  behaviourPulse?: DailyBehaviourPulse;
  todayCheckIn?: BehaviourCheckInEntry | null;
  festival?: UpcomingVedicEvent | null;
  festivalSenderName?: string;
  gunaMilan?: AshtakootaMilanReport | null;
  monthlyTrend?: MonthlyCosmicTrendSummary | null;
  cosmicTransitMap?: CosmicTransitMapData | null;
  profileName?: string;
  showMuhurat?: boolean;
  showAlignment?: boolean;
  showCoordinates?: boolean;
  customBlessing?: string;
  languageMode?: AppLanguageMode;
  /** कार्ड के नीचे आसान भाषा की पट्टी (डिफ़ॉल्ट: चालू) */
  showPlain?: boolean;
}

/** इस कार्ड के लिए इंजन का आसान मतलब। */
export function getShareCardPlain(o: Omit<RenderVisualShareCardOptions, 'theme'>): PlainReading | undefined {
  switch (o.mode) {
    case 'rashifal':
      return o.rashifal?.plain;
    case 'festival':
      return o.festival ? plainFestival(o.festival) : undefined;
    case 'guna-milan':
      return o.gunaMilan?.plain;
    case 'kundali':
      return o.kundali && !isHidden('behaviour-hub') ? computeNatalBehaviourProfile(o.kundali).plain : undefined;
    case 'behaviour':
      return o.behaviourPulse?.plain;
    case 'dasha':
      return o.dasha && !isHidden('dasha-psychology') ? buildComprehensiveDashaAnalysis(o.dasha, o.kundali).plain : undefined;
    case 'monthly-trend':
      return o.monthlyTrend?.plain;
    case 'transit-map':
      return (
        // चाँद हर ढाई दिन में बदलता है; पूरे महीने के लिए धीमे ग्रह का मतलब ज़्यादा काम का है
        o.cosmicTransitMap?.ingresses.find((e) => e.planetKey !== 'moon') ?? o.cosmicTransitMap?.ingresses[0]
      )?.plain;
    default:
      return plainPanchangDay(o.panchang);
  }
}

export async function renderVisualShareCardDataUrl(
  options: RenderVisualShareCardOptions
): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const aspectRatio: ShareCardAspectRatio = options.aspectRatio ?? '4:5';
  const targetDims = SHARE_CARD_DIMENSIONS[aspectRatio];
  const isNativeAdaptivePanchang = options.mode === 'panchang';

  const width = isNativeAdaptivePanchang ? targetDims.width : 1080;
  const height = isNativeAdaptivePanchang ? targetDims.height : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const p = PALETTES[options.theme];
  const { panchang } = options;
  const isEn = options.languageMode === 'en';

  drawDesignSystemBackdrop(ctx, width, height, options.theme, p);

  // Top Header Band
  drawSolarEmblem(ctx, 114, 114, 27, p.primary);

  ctx.fillStyle = p.primary;
  ctx.font = `600 23px ${FONT_SANS}`;
  ctx.fillText(
    isEn ? 'AstroPI · Surya Panchang' : 'AstroPI · सूर्य पंचांग दर्शिका',
    162,
    104
  );

  ctx.fillStyle = p.muted;
  ctx.font = `500 20px ${FONT_SANS}`;
  const headerSub = isEn
    ? `Vikram Samvat ${panchang.vikramSamvat} · ${panchang.purnimantaMonthHi} (${panchang.pakshaHi}) · ${panchang.city.nameEn}`
    : `विक्रम संवत् ${panchang.vikramSamvat} · ${panchang.purnimantaMonthHi} (${panchang.pakshaHi}) · ${panchang.city.nameHi}`;
  ctx.fillText(truncateLine(ctx, headerSub, width - 242), 162, 138);

  // Hairline divider
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(80, 172);
  ctx.lineTo(width - 80, 172);
  ctx.stroke();

  if (options.mode === 'panchang') {
    const tithi = panchang.limbs[0];
    const nakshatra = panchang.limbs[2];
    const yoga = panchang.limbs[3];
    const karana = panchang.limbs[4];
    const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
    const brahma = panchang.shubhMuhurats.find((w) => w.id === 'brahma');
    const amrit = panchang.shubhMuhurats.find((w) => w.id === 'amrit-kaal');
    const vijay = panchang.shubhMuhurats.find((w) => w.id === 'vijay');
    const extra = amrit ?? vijay;
    const rahu = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');

    const isSquare = aspectRatio === '1:1';
    const isStory = aspectRatio === '9:16';

    const showMuhurat = options.showMuhurat !== false;
    const showAlignment = options.showAlignment !== false && Boolean(options.behaviourPulse);

    // Date Headline
    ctx.fillStyle = p.ink;
    ctx.font = `700 ${isSquare ? 46 : 52}px ${FONT_DISPLAY}`;
    const dateHeadline = `${panchang.dateStrHi}, ${panchang.weekdayHi}`;
    ctx.fillText(truncateLine(ctx, dateHeadline, width - 160), 80, isSquare ? 236 : 246);

    ctx.fillStyle = p.muted;
    ctx.font = `500 ${isSquare ? 20 : 22}px ${FONT_SANS}`;
    const cosmicMeta = isEn
      ? `${panchang.rituHi} · ${panchang.ayanaHi} · Sun ${panchang.suryaRashiHi} · Moon ${panchang.chandraRashiHi}`
      : `${panchang.rituHi} · ${panchang.ayanaHi} · सूर्य ${panchang.suryaRashiHi} · चन्द्र ${panchang.chandraRashiHi}`;
    ctx.fillText(truncateLine(ctx, cosmicMeta, width - 160), 80, isSquare ? 276 : 288);

    let cursorY = isSquare ? 302 : 316;

    if (panchang.specialNoteHi) {
      const noteH = isSquare ? 44 : 50;
      drawRoundedRect(ctx, 80, cursorY, width - 160, noteH, 10);
      ctx.fillStyle = p.linen;
      ctx.fill();
      ctx.strokeStyle = p.primary;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = p.primary;
      ctx.font = `600 ${isSquare ? 19 : 21}px ${FONT_SANS}`;
      ctx.fillText(
        truncateLine(
          ctx,
          isEn ? `Observance: ${panchang.specialNoteHi}` : `विशेष पर्व: ${panchang.specialNoteHi}`,
          width - 208
        ),
        104,
        cursorY + (isSquare ? 29 : 33)
      );
      cursorY += noteH + (isSquare ? 14 : 20);
    }

    // 4-Cell Panchang Grid (Tithi, Nakshatra, Yoga, Karana)
    const cells = [
      {
        label: isEn ? 'Tithi' : 'तिथि (Tithi)',
        value: tithi.nameHi,
        sub:
          tithi.endTimeMinutes !== null
            ? isEn
              ? `Until ${formatTimeShortHi(tithi.endTimeMinutes)}`
              : `${formatTimeShortHi(tithi.endTimeMinutes)} तक`
            : isEn
              ? 'Full Day'
              : 'संपूर्ण दिवस',
      },
      {
        label: isEn ? 'Nakshatra' : 'नक्षत्र (Nakshatra)',
        value: nakshatra.nameHi,
        sub:
          nakshatra.endTimeMinutes !== null
            ? isEn
              ? `Until ${formatTimeShortHi(nakshatra.endTimeMinutes)}`
              : `${formatTimeShortHi(nakshatra.endTimeMinutes)} तक`
            : isEn
              ? 'Full Day'
              : 'संपूर्ण दिवस',
      },
      {
        label: isEn ? 'Yoga' : 'योग (Yoga)',
        value: yoga.nameHi,
        sub: yoga.qualityLabelHi,
      },
      {
        label: isEn ? 'Karana & Disha Shool' : 'करण व दिशाशूल',
        value: karana.nameHi,
        sub: isEn ? `Shool: ${panchang.dishaShoolHi}` : `दिशाशूल: ${panchang.dishaShoolHi}`,
      },
    ];

    const colW = (width - 184) / 2;
    const cellH = isSquare ? 108 : isStory ? 162 : 138;
    const cellGapY = isSquare ? 12 : isStory ? 22 : 16;

    cells.forEach((cell, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 80 + col * (colW + 24);
      const cy = cursorY + row * (cellH + cellGapY);

      drawRoundedRect(ctx, cx, cy, colW, cellH, 12);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = p.muted;
      ctx.font = `500 ${isSquare ? 17 : 19}px ${FONT_SANS}`;
      ctx.fillText(cell.label, cx + 22, cy + (isSquare ? 30 : 38));

      ctx.fillStyle = p.ink;
      ctx.font = `700 ${isSquare ? 26 : 31}px ${FONT_DISPLAY}`;
      ctx.fillText(truncateLine(ctx, cell.value, colW - 44), cx + 22, cy + (isSquare ? 65 : 82));

      ctx.fillStyle = p.accent;
      ctx.font = `500 ${isSquare ? 17 : 19}px ${FONT_SANS}`;
      ctx.fillText(truncateLine(ctx, cell.sub, colW - 44), cx + 22, cy + (isSquare ? 94 : 116));
    });

    cursorY += cellH * 2 + cellGapY + (isSquare ? 14 : isStory ? 24 : 18);

    // Sun & Moon Telemetry Strip (with live lunar illumination disc)
    const sunH = isSquare ? 72 : isStory ? 104 : 84;
    drawRoundedRect(ctx, 80, cursorY, width - 160, sunH, 12);
    ctx.fillStyle = p.linen;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const lblY = cursorY + (isSquare ? 26 : isStory ? 38 : 32);
    const valY = cursorY + (isSquare ? 56 : isStory ? 78 : 66);

    ctx.fillStyle = p.muted;
    ctx.font = `500 ${isSquare ? 17 : 19}px ${FONT_SANS}`;
    ctx.fillText(isEn ? 'Sunrise' : 'सूर्योदय', 110, lblY);
    ctx.fillText(isEn ? 'Sunset' : 'सूर्यास्त', 380, lblY);
    ctx.fillText(isEn ? 'Moon Phase' : 'चन्द्र कला', 650, lblY);

    ctx.fillStyle = p.ink;
    ctx.font = `600 ${isSquare ? 22 : 25}px ${FONT_MONO}`;
    ctx.fillText(formatTimeShortHi(panchang.sunriseMinutes), 110, valY);
    ctx.fillText(formatTimeShortHi(panchang.sunsetMinutes), 380, valY);
    ctx.fillText(`${Math.round(panchang.moonIllumination)}%`, 650, valY);

    drawLunarPhaseDisc(
      ctx,
      width - 134,
      cursorY + sunH / 2,
      isSquare ? 21 : 26,
      panchang.moonIllumination,
      panchang.moonPhaseAngle,
      p
    );

    cursorY += sunH + (isSquare ? 14 : isStory ? 24 : 18);

    // Daily Alignment & Dasha Block
    if (showAlignment && options.behaviourPulse) {
      const bp = options.behaviourPulse;
      const checkIn = options.todayCheckIn;
      const alignH = isSquare ? (showMuhurat ? 124 : 210) : isStory ? 280 : showMuhurat ? 196 : 290;

      drawRoundedRect(ctx, 80, cursorY, width - 160, alignH, 14);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.indigo;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Harmony Ring on Left
      const ringR = isSquare && showMuhurat ? 36 : isStory ? 58 : 48;
      const ringCx = 148 + (isSquare && showMuhurat ? 0 : 12);
      const ringCy = cursorY + alignH / 2;
      drawScoreRing(ctx, ringCx, ringCy, ringR, bp.harmonyScore / 100, p.border, p.shubh);

      ctx.fillStyle = p.ink;
      ctx.font = `700 ${isSquare && showMuhurat ? 22 : 28}px ${FONT_MONO}`;
      const scoreTxt = `${bp.harmonyScore}%`;
      const sw = ctx.measureText(scoreTxt).width;
      ctx.fillText(scoreTxt, ringCx - sw / 2, ringCy + (isSquare && showMuhurat ? 4 : 6));

      ctx.fillStyle = p.muted;
      ctx.font = `500 ${isSquare && showMuhurat ? 12 : 14}px ${FONT_SANS}`;
      const alignSub = isEn ? 'Aligned' : 'संतुलन';
      const asw = ctx.measureText(alignSub).width;
      ctx.fillText(alignSub, ringCx - asw / 2, ringCy + (isSquare && showMuhurat ? 20 : 27));

      const tx = ringCx + ringR + 28;
      const tmaxW = width - tx - 104;

      // Alignment Kicker (Profile + Dasha + Focus/Energy if logged)
      const checkInSuffix = checkIn
        ? ` · ${isEn ? 'Focus' : 'एकाग्रता'} ${checkIn.actualFocus ?? checkIn.focus}/5 · ${
            isEn ? 'Energy' : 'ऊर्जा'
          } ${checkIn.actualEnergy ?? checkIn.energy}/5`
        : '';
      const moodSuffix = checkIn
        ? ` · ${isEn ? BEHAVIOUR_MOOD_META[checkIn.mood].labelEn : BEHAVIOUR_MOOD_META[checkIn.mood].labelHi}`
        : '';
      const alignEyebrow = `${isEn ? 'Daily Alignment' : 'दैनिक संतुलन'}${
        options.profileName ? ` (${options.profileName})` : ''
      } · ${bp.mahadashaNameHi}/${bp.antardashaNameHi} ${isEn ? 'Dasha' : 'दशा'}${checkInSuffix}`;

      ctx.fillStyle = p.indigo;
      ctx.font = `600 ${isSquare && showMuhurat ? 16 : 18}px ${FONT_SANS}`;
      ctx.fillText(
        truncateLine(ctx, alignEyebrow, tmaxW),
        tx,
        cursorY + (isSquare && showMuhurat ? 32 : 40)
      );

      // Weather Label Headline
      ctx.fillStyle = p.ink;
      ctx.font = `700 ${isSquare && showMuhurat ? 23 : 28}px ${FONT_DISPLAY}`;
      ctx.fillText(
        truncateLine(
          ctx,
          `${isEn ? bp.weatherLabelEn : bp.weatherLabelHi}${moodSuffix}`,
          tmaxW
        ),
        tx,
        cursorY + (isSquare && showMuhurat ? 64 : 78)
      );

      // Actionable Cue / Mind Tone
      ctx.fillStyle = p.muted;
      ctx.font = `500 ${isSquare && showMuhurat ? 17 : 19}px ${FONT_SANS}`;
      const cueText = isEn ? bp.doActionEn : bp.doActionHi;
      const cueLines = wrapTextLines(
        ctx,
        cueText,
        tmaxW,
        isSquare && showMuhurat ? 1 : isStory ? 3 : 2
      );
      cueLines.forEach((ln, li) => {
        ctx.fillText(ln, tx, cursorY + (isSquare && showMuhurat ? 96 : 118) + li * 28);
      });

      if (isStory) {
        ctx.fillStyle = p.shubh;
        ctx.font = `600 18px ${FONT_SANS}`;
        ctx.fillText(
          truncateLine(
            ctx,
            isEn
              ? `Moon Transit: House ${bp.chandraHouseFromNatal} from Natal Moon · ${bp.mindToneEn}`
              : `चन्द्र गोचर: जन्म राशि से भाव ${bp.chandraHouseFromNatal} · ${bp.mindToneHi}`,
            tmaxW
          ),
          tx,
          cursorY + alignH - 30
        );
      }

      cursorY += alignH + (isSquare ? 14 : isStory ? 24 : 18);
    }

    // Key Auspicious & Caution Windows
    if (showMuhurat) {
      const muhRows = [
        {
          label: isEn ? 'Brahma Muhurat' : 'ब्रह्म मुहूर्त',
          val: brahma
            ? `${formatTimeShortHi(brahma.startMinutes)} — ${formatTimeShortHi(brahma.endMinutes)}`
            : '—',
          color: p.shubh,
        },
        {
          label: isEn ? 'Abhijit Muhurat (Peak)' : 'अभिजित मुहूर्त (सर्वोत्तम)',
          val: abhijit
            ? `${formatTimeShortHi(abhijit.startMinutes)} — ${formatTimeShortHi(abhijit.endMinutes)}`
            : '—',
          color: p.shubh,
        },
        ...(isSquare && showAlignment
          ? []
          : [
              {
                label: amrit ? (isEn ? 'Amrit Kaal' : 'अमृत काल') : isEn ? 'Vijaya Muhurta' : 'विजय मुहूर्त',
                val: extra
                  ? `${formatTimeShortHi(extra.startMinutes)} — ${formatTimeShortHi(extra.endMinutes)}`
                  : '—',
                color: p.gold,
              },
            ]),
        {
          label: isEn ? 'Rahu Kaal (Caution)' : 'राहुकाल (वर्ज्य समय)',
          val: rahu
            ? `${formatTimeShortHi(rahu.startMinutes)} — ${formatTimeShortHi(rahu.endMinutes)}`
            : '—',
          color: p.ashubh,
        },
      ];

      const compactMuh = isSquare && showAlignment;
      const rowStep = compactMuh ? 36 : isStory ? 54 : showAlignment ? 44 : 54;
      const headerOff = compactMuh ? 34 : 44;
      const muhH = headerOff + muhRows.length * rowStep + 14;

      drawRoundedRect(ctx, 80, cursorY, width - 160, muhH, 12);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = p.ink;
      ctx.font = `700 ${compactMuh ? 20 : 23}px ${FONT_DISPLAY}`;
      ctx.fillText(
        isEn ? "Today's Key Auspicious & Caution Windows" : 'आज के प्रमुख शुभ एवं वर्ज्य काल',
        110,
        cursorY + (compactMuh ? 30 : 38)
      );

      muhRows.forEach((row, i) => {
        const ry = cursorY + headerOff + 32 + i * rowStep;
        if (i > 0) {
          ctx.strokeStyle = p.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(110, ry - rowStep * 0.62);
          ctx.lineTo(width - 110, ry - rowStep * 0.62);
          ctx.stroke();
        }
        ctx.fillStyle = row.color;
        ctx.font = `600 ${compactMuh ? 18 : 21}px ${FONT_SANS}`;
        ctx.fillText(row.label, 110, ry);

        ctx.fillStyle = p.ink;
        ctx.font = `600 ${compactMuh ? 18 : 21}px ${FONT_MONO}`;
        const valWidth = ctx.measureText(row.val).width;
        ctx.fillText(row.val, width - 110 - valWidth, ry);
      });

      cursorY += muhH + (isStory ? 24 : 18);
    }

    // Extra Story-Format (9:16) Spiritual & Remedy Card
    if (isStory && cursorY + 210 <= height - 130) {
      const extraH = Math.min(240, height - 135 - cursorY);
      drawRoundedRect(ctx, 80, cursorY, width - 160, extraH, 14);
      ctx.fillStyle = p.linen;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = p.primary;
      ctx.font = `600 21px ${FONT_SANS}`;
      ctx.fillText(
        isEn ? 'Works for today’s tithi, and Disha Shool' : 'आज की तिथि के काम और दिशाशूल',
        110,
        cursorY + 42
      );

      ctx.fillStyle = p.ink;
      ctx.font = `500 21px ${FONT_SANS}`;
      const wisdomText =
        tithi.guidanceHi || `${panchang.chandraNivasHi} · ${panchang.agniVaasHi}`;
      const wLines = wrapTextLines(ctx, wisdomText, width - 220, 3);
      wLines.forEach((ln, idx) => {
        ctx.fillText(ln, 110, cursorY + 86 + idx * 34);
      });

      ctx.fillStyle = p.gold;
      ctx.font = `600 19px ${FONT_SANS}`;
      ctx.fillText(
        truncateLine(
          ctx,
          `${isEn ? 'Disha Shool Remedy' : 'दिशाशूल उपाय'}: ${panchang.dishaShoolHi} — ${panchang.dishaShoolRemedyHi} · ${panchang.chandraNivasHi}`,
          width - 220
        ),
        110,
        cursorY + extraH - 30
      );
    } else if (!showMuhurat && !showAlignment && options.customBlessing?.trim()) {
      drawRoundedRect(ctx, 80, cursorY, width - 160, 148, 14);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.gold;
      ctx.stroke();
      ctx.fillStyle = p.gold;
      ctx.font = `600 26px ${FONT_DISPLAY}`;
      const lines = wrapTextLines(ctx, options.customBlessing.trim(), width - 224, 3);
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, 112, cursorY + 56 + idx * 38);
      });
    }
  } else if (options.mode === 'rashifal' && options.rashifal) {
    const { rashiMeta, todayMoonRashiHi, gocharHouse, forecast, tarabala } =
      options.rashifal;

    ctx.fillStyle = p.muted;
    ctx.font = '500 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(
      `${panchang.dateStrHi}, ${panchang.weekdayHi}${
        options.profileName ? ` · ${options.profileName}` : ''
      }`,
      80,
      230
    );

    ctx.fillStyle = p.ink;
    ctx.font = '600 58px "Tiro Devanagari Hindi", Georgia, serif';
    ctx.fillText(`${rashiMeta.nameHi} राशि — दैनिक राशिफल`, 80, 302);

    ctx.fillStyle = p.accent;
    ctx.font = '600 24px "Anek Devanagari Variable", sans-serif';
    const metaLine = `${forecast.toneHi}  ·  चन्द्र गोचर (${todayMoonRashiHi}): भाव ${gocharHouse} (${forecast.chandrabalaLabelHi})${
      tarabala ? `  ·  ताराबल: ${tarabala.nameHi}` : ''
    }`;
    ctx.fillText(truncateLine(ctx, metaLine, width - 160), 80, 350);

    // Summary Box
    drawRoundedRect(ctx, 80, 384, width - 160, 186, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.stroke();

    ctx.fillStyle = p.ink;
    ctx.font = '500 26px "Anek Devanagari Variable", sans-serif';
    const summaryLines = wrapTextLines(ctx, forecast.summaryHi, width - 224, 4);
    summaryLines.forEach((line, idx) => {
      ctx.fillText(line, 112, 434 + idx * 38);
    });

    // 4 Domain Cards
    const domains = [
      { title: 'करियर व कार्य', body: forecast.careerHi, color: p.accent },
      { title: 'आर्थिक स्थिति', body: forecast.financeHi, color: p.gold },
      { title: 'परिवार व संबंध', body: forecast.familyHi, color: p.accent },
      { title: 'स्वास्थ्य व ऊर्जा', body: forecast.healthHi, color: p.shubh },
    ];

    const colW = (width - 184) / 2;
    const cardH = 225;
    domains.forEach((dom, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 80 + col * (colW + 24);
      const cy = 598 + row * (cardH + 22);

      drawRoundedRect(ctx, cx, cy, colW, cardH, 14);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.stroke();

      ctx.fillStyle = dom.color;
      ctx.font = '600 23px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(dom.title, cx + 26, cy + 44);

      ctx.fillStyle = p.muted;
      ctx.font = '400 21px "Anek Devanagari Variable", sans-serif';
      const lines = wrapTextLines(ctx, dom.body, colW - 52, 4);
      lines.forEach((ln, li) => {
        ctx.fillText(ln, cx + 26, cy + 84 + li * 33);
      });
    });

    // Upaya & Lucky Strip
    const upayaY = 1094;
    drawRoundedRect(ctx, 80, upayaY, width - 160, 142, 14);
    ctx.fillStyle = p.linen;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.stroke();

    ctx.fillStyle = p.ink;
    ctx.font = '600 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(
      isHidden('day-number-color')
        ? `स्वामी ग्रह: ${rashiMeta.lordHi}`
        : `शुभ रंग: ${rashiMeta.luckyColorHi}   ·   शुभ अंक: ${rashiMeta.luckyNumber}   ·   स्वामी ग्रह: ${rashiMeta.lordHi}`,
      112,
      upayaY + 44
    );

    ctx.fillStyle = p.muted;
    ctx.font = '500 21px "Anek Devanagari Variable", sans-serif';
    const upayaLines = wrapTextLines(
      ctx,
      `दैनिक उपाय: ${rashiMeta.dailyUpayaHi}`,
      width - 224,
      2
    );
    upayaLines.forEach((ln, idx) => {
      ctx.fillText(ln, 112, upayaY + 86 + idx * 32);
    });
  } else if (options.mode === 'festival' && options.festival) {
    const ev = options.festival;
    const isEk = isEkadashiEvent(ev);
    const eyebrow = getFestivalGreetingEyebrow(ev);
    const senderName = (options.festivalSenderName ?? options.profileName ?? '').trim();

    // Top event date / category bar
    ctx.fillStyle = p.muted;
    ctx.font = '500 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(
      truncateLine(
        ctx,
        `${ev.categoryLabelHi}  ·  ${ev.dateStrHi}, ${ev.weekdayHi} (${ev.relativeLabelHi})  ·  ${panchang.city.nameHi}`,
        width - 160
      ),
      80,
      224
    );

    // महत्व और विधि के डिब्बे न हों तो बाकी कार्ड बीच में
    const short = !ev.descriptionHi;
    ctx.save();
    if (short) ctx.translate(0, 180);

    // Hero Greeting Card
    const heroY = 248;
    const heroH = 296;
    drawRoundedRect(ctx, 80, heroY, width - 160, heroH, 16);
    ctx.fillStyle = p.linen;
    ctx.fill();
    ctx.strokeStyle = p.gold;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner hairline accent frame
    drawRoundedRect(ctx, 92, heroY + 12, width - 184, heroH - 24, 12);
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Sacred Diya emblem on right side of hero
    drawSacredLampEmblem(ctx, width - 170, heroY + 110, 1.15, p.accent, p.gold);

    // Eyebrow
    ctx.fillStyle = isEk ? p.shubh : p.accent;
    ctx.font = '600 23px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(`॥ ${eyebrow} ॥`, 122, heroY + 62);

    // Festival / Ekadashi Title (wrapped up to 2 lines cleanly)
    const titleMaxW = width - 350;
    ctx.fillStyle = p.ink;
    ctx.font = '600 50px "Tiro Devanagari Hindi", Georgia, serif';
    const titleLines = wrapTextLines(ctx, ev.titleHi, titleMaxW, 2);
    if (titleLines.length === 1) {
      ctx.fillText(titleLines[0], 122, heroY + 142);
    } else {
      ctx.font = '600 44px "Tiro Devanagari Hindi", Georgia, serif';
      const fittedLines = wrapTextLines(ctx, ev.titleHi, titleMaxW, 2);
      fittedLines.forEach((ln, idx) => {
        ctx.fillText(ln, 122, heroY + 124 + idx * 54);
      });
    }

    // Warm wish divider + wish text
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(122, heroY + 212);
    ctx.lineTo(width - 122, heroY + 212);
    ctx.stroke();

    ctx.fillStyle = p.gold;
    ctx.font = '600 24px "Anek Devanagari Variable", sans-serif';
    const wishLine = isEk
      ? 'भगवान श्रीहरि विष्णु की कृपा से आपके जीवन में सुख, शांति व समृद्धि का वास हो।'
      : 'आपको एवं आपके समस्त परिवार को इस पावन अवसर की मंगलमय शुभकामनाएँ।';
    ctx.fillText(truncateLine(ctx, wishLine, width - 244), 122, heroY + 258);

    // 3-Column Archival Metadata Strip (Tithi, Deity, Sunrise/End)
    const metaY = 568;
    const metaH = 128;
    const gap = 18;
    const metaColW = (width - 160 - gap * 2) / 3;
    const metaCells = [
      {
        label: 'तिथि व पक्ष',
        value: ev.tithiFullHi,
        sub: ev.tithiEndHi ? `तिथि अंत: ${ev.tithiEndHi}` : 'उदया तिथि मान्य',
        subColor: p.accent,
      },
      {
        label: ev.deityHi ? 'प्रमुख आराध्य' : 'दिन',
        value: ev.deityHi || ev.weekdayHi,
        sub: ev.categoryLabelHi,
        subColor: p.gold,
      },
      {
        label: 'सूर्योदय एवं तिथि',
        value: ev.sunriseHi,
        sub: `${ev.dateStrHi} (${ev.weekdayHi})`,
        subColor: p.shubh,
      },
    ];

    metaCells.forEach((cell, idx) => {
      const cx = 80 + idx * (metaColW + gap);
      drawRoundedRect(ctx, cx, metaY, metaColW, metaH, 12);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = p.muted;
      ctx.font = '500 18px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(cell.label, cx + 20, metaY + 34);

      ctx.fillStyle = p.ink;
      ctx.font = '600 24px "Tiro Devanagari Hindi", Georgia, serif';
      ctx.fillText(truncateLine(ctx, cell.value, metaColW - 40), cx + 20, metaY + 74);

      ctx.fillStyle = cell.subColor;
      ctx.font = '500 18px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(truncateLine(ctx, cell.sub, metaColW - 40), cx + 20, metaY + 106);
    });

    if (ev.descriptionHi) {
      // Spiritual Significance Box
      const descY = 720;
      const descH = 198;
      drawRoundedRect(ctx, 80, descY, width - 160, descH, 14);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = p.accent;
      ctx.font = `600 22px ${FONT_SANS}`;
      ctx.fillText(isEk ? 'एकादशी व्रत का पावन महत्व' : 'पर्व एवं तिथि का महत्व', 112, descY + 46);

      ctx.fillStyle = p.ink;
      ctx.font = '400 24px "Anek Devanagari Variable", sans-serif';
      const descLines = wrapTextLines(ctx, ev.descriptionHi, width - 240, 3);
      descLines.forEach((ln, idx) => {
        ctx.fillText(ln, 120, descY + 90 + idx * 38);
      });

      // Observance & Parana Guidance Box
      const obsY = 942;
      const obsH = 178;
      drawRoundedRect(ctx, 80, obsY, width - 160, obsH, 14);
      ctx.fillStyle = p.linen;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = p.gold;
      ctx.font = '600 22px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(
        isEk ? 'व्रत विधि, तुलसी अर्चना एवं पारण संकेत' : 'पूजन विधि एवं शुभ संकल्प',
        112,
        obsY + 44
      );

      ctx.fillStyle = p.ink;
      ctx.font = '400 23px "Anek Devanagari Variable", sans-serif';
      const obsLines = wrapTextLines(ctx, ev.observanceNoteHi, width - 224, 3);
      obsLines.forEach((ln, idx) => {
        ctx.fillText(ln, 112, obsY + 86 + idx * 36);
      });
    }

    // Blessing / Sender Signature Strip
    const sigY = short ? 730 : 1144;
    const sigH = 84;
    drawRoundedRect(ctx, 80, sigY, width - 160, sigH, 12);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const sigText = senderName
      ? `सस्नेह शुभकामनाएँ — ${senderName}`
      : '॥ शुभं भवतु · सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः ॥';
    ctx.fillStyle = senderName ? p.accent : p.gold;
    ctx.font = '600 25px "Tiro Devanagari Hindi", Georgia, serif';
    const fittedSig = truncateLine(ctx, sigText, width - 224);
    const sigW = ctx.measureText(fittedSig).width;
    ctx.fillText(fittedSig, (width - sigW) / 2, sigY + 52);
    ctx.restore();
  } else if (options.mode === 'guna-milan' && options.gunaMilan) {
    const report = options.gunaMilan;
    const p1 = report.person1;
    const p2 = report.person2;

    const verdictColor =
      report.verdictLevel === 'ati-uttam' || report.verdictLevel === 'uttam'
        ? p.shubh
        : report.verdictLevel === 'madhyam'
        ? p.gold
        : p.ashubh;

    // Eyebrow & Couple Headline
    ctx.fillStyle = p.accent;
    ctx.font = '600 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText('वैदिक अष्टकूट कुंडली गुण मिलान सारांश', 80, 220);

    ctx.fillStyle = p.ink;
    ctx.font = '600 44px "Tiro Devanagari Hindi", Georgia, serif';
    const coupleHeadline = truncateLine(
      ctx,
      `${p1.name}  ×  ${p2.name}`,
      width - 160
    );
    ctx.fillText(coupleHeadline, 80, 274);

    // Couple Dual Summary Cards
    const pairY = 298;
    const pairH = 116;
    const pairColW = (width - 184) / 2;
    const persons = [
      {
        role: 'पक्ष १ (वर / जातक १)',
        name: p1.name,
        rashi: `${p1.avakahada.janmaRashiHi} राशि · ${p1.avakahada.janmaNakshatraHi} (च.${p1.avakahada.janmaPada})`,
        meta: `गण: ${report.person1Meta.ganaHi} · नाड़ी: ${report.person1Meta.nadiHi}`,
      },
      {
        role: 'पक्ष २ (वधू / जातक २)',
        name: p2.name,
        rashi: `${p2.avakahada.janmaRashiHi} राशि · ${p2.avakahada.janmaNakshatraHi} (च.${p2.avakahada.janmaPada})`,
        meta: `गण: ${report.person2Meta.ganaHi} · नाड़ी: ${report.person2Meta.nadiHi}`,
      },
    ];

    persons.forEach((person, idx) => {
      const cx = 80 + idx * (pairColW + 24);
      drawRoundedRect(ctx, cx, pairY, pairColW, pairH, 12);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = p.muted;
      ctx.font = '500 17px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(person.role, cx + 22, pairY + 30);

      ctx.fillStyle = p.ink;
      ctx.font = '600 24px "Tiro Devanagari Hindi", Georgia, serif';
      ctx.fillText(truncateLine(ctx, person.rashi, pairColW - 44), cx + 22, pairY + 66);

      ctx.fillStyle = p.accent;
      ctx.font = '500 18px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(truncateLine(ctx, person.meta, pairColW - 44), cx + 22, pairY + 98);
    });

    // Score & Verdict Hero Card
    const heroY = 434;
    const heroH = 172;
    drawRoundedRect(ctx, 80, heroY, width - 160, heroH, 14);
    ctx.fillStyle = p.linen;
    ctx.fill();
    ctx.strokeStyle = verdictColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left Gauge Ring
    const ringCx = 186;
    const ringCy = heroY + heroH / 2;
    drawScoreRing(
      ctx,
      ringCx,
      ringCy,
      58,
      report.totalObtained / 36,
      p.border,
      verdictColor
    );

    ctx.fillStyle = p.ink;
    ctx.font = '700 34px "IBM Plex Mono", monospace';
    const scoreStr = formatGunaScore(report.totalObtained);
    const scoreW = ctx.measureText(scoreStr).width;
    ctx.fillText(scoreStr, ringCx - scoreW / 2, ringCy + 6);

    ctx.fillStyle = p.muted;
    ctx.font = '600 17px "IBM Plex Mono", monospace';
    const outOfStr = '/ 36 गुण';
    const outOfW = ctx.measureText(outOfStr).width;
    ctx.fillText(outOfStr, ringCx - outOfW / 2, ringCy + 30);

    // Right Verdict Text
    const textStartX = 282;
    const textMaxW = width - textStartX - 106;

    ctx.fillStyle = verdictColor;
    ctx.font = '600 32px "Tiro Devanagari Hindi", Georgia, serif';
    ctx.fillText(
      truncateLine(ctx, `${report.verdictTitleHi} (${report.percentage}%)`, textMaxW),
      textStartX,
      heroY + 54
    );

    ctx.fillStyle = p.ink;
    ctx.font = '400 22px "Anek Devanagari Variable", sans-serif';
    const verdictLines = wrapTextLines(ctx, report.verdictSummaryHi, textMaxW, 3);
    verdictLines.forEach((ln, idx) => {
      ctx.fillText(ln, textStartX, heroY + 94 + idx * 31);
    });

    // 8-Koota Breakdown Grid (2 cols x 4 rows)
    const gridY = 628;
    const kootaColW = (width - 184) / 2;
    const kootaH = 94;
    const kootaGapY = 14;

    report.kootas.forEach((koota, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 80 + col * (kootaColW + 24);
      const cy = gridY + row * (kootaH + kootaGapY);
      const statusColor = getKootaPaletteColor(koota.status, p);

      drawRoundedRect(ctx, cx, cy, kootaColW, kootaH, 12);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Koota name
      ctx.fillStyle = p.ink;
      ctx.font = '600 22px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(koota.nameHi, cx + 20, cy + 34);

      // Score right-aligned
      const ptText = `${formatGunaScore(koota.obtained)} / ${koota.maxPoints}`;
      ctx.fillStyle = statusColor;
      ctx.font = '700 22px "IBM Plex Mono", monospace';
      const ptW = ctx.measureText(ptText).width;
      ctx.fillText(ptText, cx + kootaColW - 20 - ptW, cy + 34);

      // Person1 ↔ Person2 values + status label
      ctx.fillStyle = p.muted;
      ctx.font = '500 18px "Anek Devanagari Variable", sans-serif';
      const pairVal = truncateLine(
        ctx,
        `${koota.person1ValueHi} ↔ ${koota.person2ValueHi}`,
        kootaColW - 150
      );
      ctx.fillText(pairVal, cx + 20, cy + 62);

      ctx.fillStyle = statusColor;
      ctx.font = '600 17px "Anek Devanagari Variable", sans-serif';
      const statusW = ctx.measureText(koota.statusLabelHi).width;
      ctx.fillText(koota.statusLabelHi, cx + kootaColW - 20 - statusW, cy + 62);

      // Progress bar track & fill
      const barX = cx + 20;
      const barY = cy + 75;
      const barW = kootaColW - 40;
      const barH = 7;
      drawRoundedRect(ctx, barX, barY, barW, barH, 4);
      ctx.fillStyle = p.linen;
      ctx.fill();

      const fillRatio = koota.maxPoints > 0 ? koota.obtained / koota.maxPoints : 0;
      if (fillRatio > 0) {
        drawRoundedRect(ctx, barX, barY, Math.max(10, barW * fillRatio), barH, 4);
        ctx.fillStyle = statusColor;
        ctx.fill();
      }
    });

    // Manglik & Guidance Strip
    const mangY = 1070;
    const mangH = 156;
    drawRoundedRect(ctx, 80, mangY, width - 160, mangH, 14);
    ctx.fillStyle = p.linen;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const mangColor = report.manglikComparison.compatible ? p.shubh : p.ashubh;
    ctx.fillStyle = mangColor;
    ctx.font = '600 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(
      truncateLine(
        ctx,
        `मंगल परीक्षण: ${report.manglikComparison.verdictTitleHi}`,
        width - 224
      ),
      112,
      mangY + 42
    );

    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(112, mangY + 62);
    ctx.lineTo(width - 112, mangY + 62);
    ctx.stroke();

    ctx.fillStyle = p.ink;
    ctx.font = '400 20px "Anek Devanagari Variable", sans-serif';
    const guideLines = wrapTextLines(ctx, report.guidanceHi, width - 224, 2);
    guideLines.forEach((ln, idx) => {
      ctx.fillText(ln, 112, mangY + 96 + idx * 32);
    });
  } else if (options.mode === 'kundali' && options.kundali) {
    const k = options.kundali;
    const isEn = options.languageMode === 'en';
    const holderName = (options.profileName || k.name || (isEn ? 'Birth Profile' : 'जातक विवरण')).trim();

    ctx.fillStyle = p.accent;
    ctx.font = '600 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(
      isEn ? 'VEDIC JANAM KUNDALI SUMMARY' : 'वैदिक जन्म कुंडली सारांश',
      80,
      226
    );

    ctx.fillStyle = p.ink;
    ctx.font = '600 50px "Tiro Devanagari Hindi", Georgia, serif';
    ctx.fillText(truncateLine(ctx, holderName, width - 160), 80, 290);

    ctx.fillStyle = p.muted;
    ctx.font = '500 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(
      truncateLine(
        ctx,
        `${k.birthDateStr} · ${k.birthTimeStr} · ${k.city.nameHi}`,
        width - 160
      ),
      80,
      334
    );

    // 4 Core Natal Pillars (2x2)
    const pillars = [
      {
        label: isEn ? 'Lagna (Ascendant)' : 'जन्म लग्न',
        value: `${k.lagnaRashiNameHi} (${k.lagnaDegreeInRashi.toFixed(1)}°)`,
        sub: `${isEn ? 'Lord' : 'लग्नेश'}: ${k.avakahada.lagnaLordHi}`,
      },
      {
        label: isEn ? 'Janma Rashi (Moon)' : 'जन्म राशि',
        value: k.avakahada.janmaRashiHi,
        sub: `${k.avakahada.janmaNakshatraHi} · ${isEn ? 'Pada' : 'पद'} ${k.avakahada.janmaPada}`,
      },
      {
        label: isEn ? 'Avakahada Gana & Nadi' : 'गण, नाड़ी व योनि',
        value: `${k.avakahada.ganaHi} · ${k.avakahada.nadiHi}`,
        sub: `${isEn ? 'Yoni' : 'योनि'}: ${k.avakahada.yoniHi} · ${isEn ? 'Varna' : 'वर्ण'}: ${k.avakahada.varnaHi}`,
      },
      {
        label: isEn ? 'Active Vimshottari Dasha' : 'वर्तमान विंशोत्तरी दशा',
        value: options.dasha
          ? `${options.dasha.activeMahadasha.planet.nameHi} / ${options.dasha.activeAntardasha.planet.nameHi}`
          : k.avakahada.janmaRashiLordHi,
        sub: options.dasha
          ? `${isEn ? 'Active Mahadasha' : 'महादशा अवधि'}: ${options.dasha.activeMahadasha.planet.years} ${isEn ? 'yrs' : 'वर्ष'}`
          : `${isEn ? 'Paya' : 'पाया'}: ${k.avakahada.payaHi}`,
      },
    ];

    const pColW = (width - 184) / 2;
    const pCellH = 148;
    pillars.forEach((cell, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 80 + col * (pColW + 24);
      const cy = 368 + row * (pCellH + 20);
      drawRoundedRect(ctx, cx, cy, pColW, pCellH, 14);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = p.muted;
      ctx.font = '500 19px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(cell.label, cx + 24, cy + 40);

      ctx.fillStyle = p.ink;
      ctx.font = '600 30px "Tiro Devanagari Hindi", Georgia, serif';
      ctx.fillText(truncateLine(ctx, cell.value, pColW - 48), cx + 24, cy + 86);

      ctx.fillStyle = p.accent;
      ctx.font = '500 19px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(truncateLine(ctx, cell.sub, pColW - 48), cx + 24, cy + 122);
    });

    // Graha Sthiti (9 Planets Table)
    const tableY = 716;
    const tableH = 494;
    drawRoundedRect(ctx, 80, tableY, width - 160, tableH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = p.ink;
    ctx.font = '600 24px "Tiro Devanagari Hindi", Georgia, serif';
    ctx.fillText(
      isEn ? 'Navagraha Planetary Positions (D1 Lagna)' : 'नवग्रह स्थिति (जन्म लग्न कुंडली)',
      112,
      tableY + 44
    );

    const planetsToShow = k.planets.slice(0, 9);
    planetsToShow.forEach((pl, idx) => {
      const ry = tableY + 90 + idx * 44;
      if (idx > 0) {
        ctx.strokeStyle = p.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(112, ry - 28);
        ctx.lineTo(width - 112, ry - 28);
        ctx.stroke();
      }
      ctx.fillStyle = p.ink;
      ctx.font = '600 21px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(
        `${pl.nameHi}${pl.isRetrograde ? ' (व)' : ''}`,
        112,
        ry
      );

      ctx.fillStyle = p.accent;
      ctx.font = '500 20px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(`${pl.rashiNameHi} · ${isEn ? 'H' : 'भाव '}${pl.house}`, 360, ry);

      ctx.fillStyle = p.muted;
      ctx.font = '500 19px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(
        truncateLine(ctx, `${pl.nakshatraNameHi} (${pl.nakshatraPada})`, 240),
        600,
        ry
      );

      const degStr = `${pl.degreeInRashi.toFixed(1)}°`;
      ctx.fillStyle = p.ink;
      ctx.font = '600 20px "IBM Plex Mono", monospace';
      const dw = ctx.measureText(degStr).width;
      ctx.fillText(degStr, width - 112 - dw, ry);
    });
  } else if (options.mode === 'behaviour' && options.behaviourPulse) {
    const bp = options.behaviourPulse;
    const isEn = options.languageMode === 'en';
    const holderName = (options.profileName || (isEn ? 'Seeker' : 'साधक')).trim();

    ctx.fillStyle = p.shubh;
    ctx.font = '600 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(
      isEn
        ? `ASTROPI HUMAN BEHAVIOUR PULSE · ${panchang.dateStrHi}`
        : `AstroPI मानव व्यवहार पल्स · ${panchang.dateStrHi}`,
      80,
      226
    );

    ctx.fillStyle = p.ink;
    ctx.font = '600 46px "Tiro Devanagari Hindi", Georgia, serif';
    ctx.fillText(
      truncateLine(ctx, isEn ? bp.weatherLabelEn : bp.weatherLabelHi, width - 160),
      80,
      288
    );

    ctx.fillStyle = p.muted;
    ctx.font = '500 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(
      truncateLine(
        ctx,
        `${holderName} · ${bp.mahadashaNameHi} / ${bp.antardashaNameHi} ${isEn ? 'Dasha' : 'दशा'} · ${
          isEn ? `Moon Transit H${bp.chandraHouseFromNatal}` : `चन्द्र गोचर भाव ${bp.chandraHouseFromNatal}`
        }`,
        width - 160
      ),
      80,
      332
    );

    // Harmony Score Ring Hero Box
    const ringBoxY = 364;
    const ringBoxH = 200;
    drawRoundedRect(ctx, 80, ringBoxY, width - 160, ringBoxH, 16);
    ctx.fillStyle = p.linen;
    ctx.fill();
    ctx.strokeStyle = p.shubh;
    ctx.lineWidth = 2;
    ctx.stroke();

    const rcx = 190;
    const rcy = ringBoxY + ringBoxH / 2;
    drawScoreRing(ctx, rcx, rcy, 62, bp.harmonyScore / 100, p.border, p.shubh);

    ctx.fillStyle = p.ink;
    ctx.font = '700 34px "IBM Plex Mono", monospace';
    const hs = `${bp.harmonyScore}%`;
    const hsw = ctx.measureText(hs).width;
    ctx.fillText(hs, rcx - hsw / 2, rcy + 8);

    ctx.fillStyle = p.muted;
    ctx.font = '500 16px "Anek Devanagari Variable", sans-serif';
    const hl = isEn ? 'Harmony' : 'संतुलन';
    const hlw = ctx.measureText(hl).width;
    ctx.fillText(hl, rcx - hlw / 2, rcy + 32);

    ctx.fillStyle = p.ink;
    ctx.font = '500 24px "Anek Devanagari Variable", sans-serif';
    const toneLines = wrapTextLines(
      ctx,
      isEn ? bp.mindToneEn : bp.mindToneHi,
      width - 390,
      4
    );
    toneLines.forEach((ln, idx) => {
      ctx.fillText(ln, 290, ringBoxY + 56 + idx * 36);
    });

    // Two-column Do / Avoid Behaviour Cards
    const colW = (width - 184) / 2;
    const cardH = 270;
    const cardY = 596;

    // Aligned Action
    drawRoundedRect(ctx, 80, cardY, colW, cardH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = p.shubh;
    ctx.font = '600 24px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(isEn ? 'Aligned Action Today' : 'आज का सार्थक अभ्यास', 106, cardY + 46);

    ctx.fillStyle = p.ink;
    ctx.font = '400 23px "Anek Devanagari Variable", sans-serif';
    const doLines = wrapTextLines(
      ctx,
      isEn ? bp.doActionEn : bp.doActionHi,
      colW - 52,
      5
    );
    doLines.forEach((ln, idx) => {
      ctx.fillText(ln, 106, cardY + 92 + idx * 34);
    });

    // Caution
    const avoidX = 80 + colW + 24;
    drawRoundedRect(ctx, avoidX, cardY, colW, cardH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = p.ashubh;
    ctx.font = '600 24px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(isEn ? 'Watch Out For' : 'मानसिक सावधानी', avoidX + 26, cardY + 46);

    ctx.fillStyle = p.ink;
    ctx.font = '400 23px "Anek Devanagari Variable", sans-serif';
    const avoidLines = wrapTextLines(
      ctx,
      isEn ? bp.avoidActionEn : bp.avoidActionHi,
      colW - 52,
      5
    );
    avoidLines.forEach((ln, idx) => {
      ctx.fillText(ln, avoidX + 26, cardY + 92 + idx * 34);
    });

    // Dasha Psychology + Breathing / Sadhana Anchor
    const anchorY = 898;
    const anchorH = 310;
    drawRoundedRect(ctx, 80, anchorY, width - 160, anchorH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = p.gold;
    ctx.font = '600 23px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(
      isEn ? 'Daily Cosmic Rhythm & Grounding Cue' : 'दैनिक खगोलीय लय व साधना संकेत',
      112,
      anchorY + 48
    );

    const cueRows = [
      {
        k: isEn ? 'Active Transit' : 'वर्तमान गोचर',
        v: `${panchang.chandraRashiHi} ${isEn ? 'Moon' : 'चन्द्र'} · ${panchang.limbs[2]?.nameHi ?? ''}`,
      },
      {
        k: isEn ? 'Tithi & Paksha' : 'तिथि व पक्ष',
        v: `${panchang.limbs[0]?.nameHi ?? ''} · ${panchang.pakshaHi}`,
      },
      {
        k: isEn ? 'Disha Shool' : 'दिशाशूल',
        v: `${panchang.dishaShoolHi} (${panchang.dishaShoolRemedyHi})`,
      },
    ];
    cueRows.forEach((r, idx) => {
      const ry = anchorY + 100 + idx * 60;
      if (idx > 0) {
        ctx.strokeStyle = p.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(112, ry - 34);
        ctx.lineTo(width - 112, ry - 34);
        ctx.stroke();
      }
      ctx.fillStyle = p.muted;
      ctx.font = '500 20px "Anek Devanagari Variable", sans-serif';
      ctx.fillText(r.k, 112, ry);
      ctx.fillStyle = p.ink;
      ctx.font = '600 21px "Anek Devanagari Variable", sans-serif';
      const fitted = truncateLine(ctx, r.v, width - 420);
      const vw = ctx.measureText(fitted).width;
      ctx.fillText(fitted, width - 112 - vw, ry);
    });
  } else if (options.mode === 'dasha' && options.dasha) {
    const d = options.dasha;
    const k = options.kundali;
    const isEn = options.languageMode === 'en';
    const maha = d.activeMahadasha.planet;
    const antar = d.activeAntardasha.planet;
    const guidance = buildDashaBhuktiGuidance(maha, antar);
    const holderName = (options.profileName || k?.name || (isEn ? 'Personal Birth Chart' : 'जातक विवरण')).trim();

    // Natal house lookups
    const mahaNatal = k?.planets.find((pl) => pl.key === maha.key);
    const antarNatal = k?.planets.find((pl) => pl.key === antar.key);
    const mahaHouseStr = mahaNatal ? (isEn ? `House ${mahaNatal.house} (${mahaNatal.rashiNameHi})` : `भाव ${mahaNatal.house} (${mahaNatal.rashiNameHi})`) : '';
    const antarHouseStr = antarNatal ? (isEn ? `House ${antarNatal.house} (${antarNatal.rashiNameHi})` : `भाव ${antarNatal.house} (${antarNatal.rashiNameHi})`) : '';

    // Kicker & Title
    ctx.fillStyle = p.accent;
    ctx.font = '600 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(
      isEn ? 'VIMSHOTTARI DASHA & PSYCHOLOGICAL INSIGHT' : 'वैदिक विंशोत्तरी दशा एवं चेतना अंतर्दृष्टि',
      80,
      226
    );

    ctx.fillStyle = p.ink;
    ctx.font = '600 48px "Tiro Devanagari Hindi", Georgia, serif';
    const mainTitle = isEn
      ? `${maha.nameHi} / ${antar.nameHi} Dasha Cycle`
      : `${maha.nameHi} महादशा · ${antar.nameHi} अन्तर्दशा`;
    ctx.fillText(truncateLine(ctx, mainTitle, width - 160), 80, 288);

    ctx.fillStyle = p.muted;
    ctx.font = '500 21px "Anek Devanagari Variable", sans-serif';
    const progressPct = Math.round(d.activeAntardasha.progressPct);
    const dashaSub = `${holderName} · ${isEn ? 'Active until' : 'अवधि:'} ${d.activeAntardasha.endStrHi} · ${progressPct}% ${isEn ? 'elapsed' : 'पूर्ण'}`;
    ctx.fillText(truncateLine(ctx, dashaSub, width - 160), 80, 330);

    // 1. Dual Planetary Pillar Badges
    const pColW = (width - 184) / 2;
    const badgeH = 140;

    // Left: Mahadasha Lord
    drawRoundedRect(ctx, 80, 356, pColW, badgeH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = p.accent;
    ctx.font = '600 18px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(isEn ? `MAHADASHA LORD (${maha.years} YRS)` : `महादशा स्वामी (${maha.years} वर्ष)`, 104, 390);

    ctx.fillStyle = p.ink;
    ctx.font = '600 28px "Tiro Devanagari Hindi", Georgia, serif';
    ctx.fillText(`${maha.symbol}  ${maha.nameHi}`, 104, 432);

    ctx.fillStyle = p.muted;
    ctx.font = '500 18px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(truncateLine(ctx, mahaHouseStr ? `${mahaHouseStr} · ${maha.elementHi}` : maha.mahadashaThemeHi, pColW - 48), 104, 470);

    // Right: Antardasha Lord
    drawRoundedRect(ctx, 80 + pColW + 24, 356, pColW, badgeH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = p.accent;
    ctx.font = '600 18px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(isEn ? 'ACTIVE ANTARDASHA (SUB-CYCLE)' : 'सक्रिय अन्तर्दशा (उप-दशा)', 80 + pColW + 48, 390);

    ctx.fillStyle = p.ink;
    ctx.font = '600 28px "Tiro Devanagari Hindi", Georgia, serif';
    ctx.fillText(`${antar.symbol}  ${antar.nameHi}`, 80 + pColW + 48, 432);

    ctx.fillStyle = p.muted;
    ctx.font = '500 18px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(truncateLine(ctx, antarHouseStr ? `${antarHouseStr} · ${antar.elementHi}` : antar.antardashaNuanceHi, pColW - 48), 80 + pColW + 48, 470);

    // 2. Antardasha Progress Bar
    const trackY = 512;
    const trackW = width - 160;
    drawRoundedRect(ctx, 80, trackY, trackW, 8, 4);
    ctx.fillStyle = p.surfaceContainer;
    ctx.fill();

    const fillW = Math.max(8, Math.min(trackW, (trackW * progressPct) / 100));
    drawRoundedRect(ctx, 80, trackY, fillW, 8, 4);
    ctx.fillStyle = p.primary;
    ctx.fill();

    // 3. Core Psychological Architecture Narrative Box
    const synthY = 536;
    const synthH = 200;
    drawRoundedRect(ctx, 80, synthY, trackW, synthH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = p.primary;
    ctx.font = '600 22px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(isEn ? 'Active Psychological Current & Cognitive Tone' : 'वर्तमान मानसिक प्रवाह एवं संज्ञानात्मक स्वर', 108, synthY + 40);

    ctx.fillStyle = p.accent;
    ctx.font = '600 19px "Anek Devanagari Variable", sans-serif';
    const hw = ctx.measureText(guidance.harmonyLabelHi).width;
    ctx.fillText(guidance.harmonyLabelHi, width - 108 - hw, synthY + 40);

    ctx.fillStyle = p.ink;
    ctx.font = '500 20px "Anek Devanagari Variable", sans-serif';
    const synthLines = wrapTextLines(ctx, guidance.behaviourSummaryHi, trackW - 56, 3);
    synthLines.forEach((ln, idx) => {
      ctx.fillText(ln, 108, synthY + 84 + idx * 36);
    });

    // 4. Cognitive Superpower vs Stress Blindspot (2 Columns)
    const splitY = 752;
    const splitH = 216;

    // Left Column: Superpower
    drawRoundedRect(ctx, 80, splitY, pColW, splitH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.shubh;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = p.shubh;
    ctx.font = '600 21px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(`✓  ${isEn ? 'Cognitive Asset (Superpower)' : 'सक्रिय मानसिक शक्ति व सामर्थ्य'}`, 104, splitY + 40);

    ctx.fillStyle = p.ink;
    ctx.font = '500 19px "Anek Devanagari Variable", sans-serif';
    const powerText = guidance.positiveBehaviourHi.join(' ');
    const powerLines = wrapTextLines(ctx, powerText, pColW - 48, 4);
    powerLines.forEach((ln, idx) => {
      ctx.fillText(ln, 104, splitY + 80 + idx * 32);
    });

    // Right Column: Stress Watchout
    drawRoundedRect(ctx, 80 + pColW + 24, splitY, pColW, splitH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.ashubh;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = p.ashubh;
    ctx.font = '600 21px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(`⚠  ${isEn ? 'Stress Blindspot (Watch Out)' : 'मानसिक छाया व सावधानी'}`, 80 + pColW + 48, splitY + 40);

    ctx.fillStyle = p.ink;
    ctx.font = '500 19px "Anek Devanagari Variable", sans-serif';
    const watchText = guidance.behaviourWatchoutsHi.join(' ');
    const watchLines = wrapTextLines(ctx, watchText, pColW - 48, 4);
    watchLines.forEach((ln, idx) => {
      ctx.fillText(ln, 80 + pColW + 48, splitY + 80 + idx * 32);
    });

    // 5. Daily Grounding Anchor & Peace Mantra (Bottom Container)
    const groundY = 984;
    const groundH = 220;
    drawRoundedRect(ctx, 80, groundY, trackW, groundH, 14);
    ctx.fillStyle = p.surfaceContainer;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left sub-half: Grounding Anchor
    ctx.fillStyle = p.gold;
    ctx.font = '600 21px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(`⚓  ${isEn ? 'Daily Mindset Grounding' : 'दैनिक मानसिक संतुलन अभ्यास'}`, 108, groundY + 40);

    ctx.fillStyle = p.ink;
    ctx.font = '500 19px "Anek Devanagari Variable", sans-serif';
    const groundLines = wrapTextLines(ctx, guidance.emotionalGroundingHi, 420, 4);
    groundLines.forEach((ln, idx) => {
      ctx.fillText(ln, 108, groundY + 80 + idx * 32);
    });

    // Vertical divider line in the box
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(560, groundY + 24);
    ctx.lineTo(560, groundY + groundH - 24);
    ctx.stroke();

    // Right sub-half: Vedic Peace Mantra
    ctx.fillStyle = p.primary;
    ctx.font = '600 21px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(`ॐ  ${isEn ? `${antar.nameHi} Peace Mantra` : `${antar.nameHi} शांति बीज मंत्र`}`, 588, groundY + 40);

    ctx.fillStyle = p.ink;
    ctx.font = '600 23px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(truncateLine(ctx, antar.mantraHi, 384), 588, groundY + 84);

    ctx.fillStyle = p.muted;
    ctx.font = '500 18px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(`${isEn ? 'Deity' : 'आराध्य'}: ${antar.deityHi} · ${isEn ? 'Element' : 'तत्व'}: ${antar.elementHi}`, 588, groundY + 124);

    ctx.fillStyle = p.accent;
    ctx.font = '500 18px "Anek Devanagari Variable", sans-serif';
    ctx.fillText(truncateLine(ctx, antar.sadhanaUpayaHi, 384), 588, groundY + 164);
  } else if (options.mode === 'monthly-trend' && options.monthlyTrend) {
    const tr = options.monthlyTrend;
    const isEn = options.languageMode === 'en';
    const cardW = width - 160;

    ctx.fillStyle = p.accent;
    ctx.font = `600 22px ${FONT_SANS}`;
    ctx.fillText(
      isEn ? '30-DAY LUNAR & PANCHANG HORIZON' : '३०-दिवसीय मासिक ब्रह्मांडीय प्रवृत्ति क्षितिज',
      80,
      226
    );

    ctx.fillStyle = p.ink;
    ctx.font = `600 46px ${FONT_DISPLAY}`;
    ctx.fillText(
      truncateLine(ctx, isEn ? tr.rangeLabelEn : tr.rangeLabelHi, cardW),
      80,
      284
    );

    ctx.fillStyle = p.muted;
    ctx.font = `500 21px ${FONT_SANS}`;
    const subMeta = isEn
      ? `${tr.rashiChangeCount} Moon Sign Shifts · ${tr.nakshatraChangeCount} Nakshatra Changes · ${
          tr.hasNatalMoon
            ? `${tr.favorableChandrabalaCount}/30 Favorable Chandrabala`
            : `${tr.auspiciousDaysCount}/30 Auspicious Days`
        }`
      : `${tr.rashiChangeCount} चन्द्र राशि परिवर्तन · ${tr.nakshatraChangeCount} नक्षत्र परिवर्तन · ${
          tr.hasNatalMoon
            ? `${tr.favorableChandrabalaCount}/30 शुभ चन्द्रबल दिवस`
            : `${tr.auspiciousDaysCount}/30 शुभ पंचांग दिवस`
        }`;
    ctx.fillText(truncateLine(ctx, subMeta, cardW), 80, 326);

    // 1. 30-day Lunar Illumination Curve Box
    const chartY = 356;
    const chartH = 310;
    drawRoundedRect(ctx, 80, chartY, cardW, chartH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = p.primary;
    ctx.font = `600 20px ${FONT_SANS}`;
    ctx.fillText(
      isEn ? '30-Day Lunar Illumination & Tithi Rhythm' : '३०-दिवसीय चन्द्र कला व तिथि वक्र',
      110,
      chartY + 40
    );

    const plotLeft = 114;
    const plotRight = width - 114;
    const plotTop = chartY + 72;
    const plotBottom = chartY + chartH - 54;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    // Grid lines
    [0, 0.5, 1].forEach((frac) => {
      const gy = plotBottom - frac * plotH;
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotLeft, gy);
      ctx.lineTo(plotRight, gy);
      ctx.stroke();
    });

    const pts = tr.days.map((d, i) => ({
      x: plotLeft + ((i + 0.5) / Math.max(1, tr.days.length)) * plotW,
      y: plotBottom - (d.moonIllumination / 100) * plotH,
      day: d,
    }));

    if (pts.length > 0) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, plotBottom);
      pts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
      ctx.lineTo(pts[pts.length - 1].x, plotBottom);
      ctx.closePath();
      ctx.fillStyle = options.theme === 'sandhya' ? 'rgba(229, 170, 78, 0.18)' : 'rgba(184, 59, 29, 0.12)';
      ctx.fill();

      ctx.beginPath();
      pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.strokeStyle = p.gold;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      pts.forEach((pt) => {
        const isMile = pt.day.isPurnima || pt.day.isAmavasya || pt.day.isEkadashi;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isMile ? 6.5 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = pt.day.isPurnima
          ? p.gold
          : pt.day.isAmavasya
            ? p.indigo
            : pt.day.isEkadashi
              ? p.shubh
              : p.primary;
        ctx.fill();

        if (pt.day.dayIndex % 5 === 0 || pt.day.dayIndex === tr.days.length - 1) {
          ctx.fillStyle = p.muted;
          ctx.font = `500 15px ${FONT_MONO}`;
          const lbl = String(pt.day.dayNum);
          const lw = ctx.measureText(lbl).width;
          ctx.fillText(lbl, pt.x - lw / 2, plotBottom + 24);
        }
      });
    }

    // 2. Four Anchor Milestones Grid
    const gridY = 690;
    const colW = (cardW - 24) / 2;
    const tileH = 120;
    const nextPurnima = tr.purnimaDays[0];
    const nextAmavasya = tr.amavasyaDays[0];
    const nextEkadashi = tr.ekadashiDays[0];
    const nextSankranti = tr.sankrantiDays[0];

    const tiles = [
      {
        title: isEn ? 'FULL MOON (PURNIMA)' : 'पूर्णिमा (पूर्ण चन्द्र)',
        val: nextPurnima
          ? isEn
            ? `${nextPurnima.dateLabelEn} · ${nextPurnima.chandraRashiEn}`
            : `${nextPurnima.dateLabelHi} · ${nextPurnima.chandraRashiHi}`
          : isEn
            ? 'Beyond 30d window'
            : '३०-दिवस अवधि से परे',
        accent: p.gold,
      },
      {
        title: isEn ? 'NEW MOON (AMAVASYA)' : 'अमावस्या (नव चन्द्र)',
        val: nextAmavasya
          ? isEn
            ? `${nextAmavasya.dateLabelEn} · ${nextAmavasya.chandraRashiEn}`
            : `${nextAmavasya.dateLabelHi} · ${nextAmavasya.chandraRashiHi}`
          : isEn
            ? 'Beyond 30d window'
            : '३०-दिवस अवधि से परे',
        accent: p.indigo,
      },
      {
        title: isEn ? 'EKADASHI VRAT' : 'आगामी एकादशी व्रत',
        val: nextEkadashi
          ? isEn
            ? `${nextEkadashi.dateLabelEn} (${tr.ekadashiDays.length} in month)`
            : `${nextEkadashi.dateLabelHi} (${tr.ekadashiDays.length} बार)`
          : '—',
        accent: p.shubh,
      },
      {
        title: isEn ? 'SURYA SANKRANTI' : 'सूर्य संक्रांति',
        val: nextSankranti
          ? isEn
            ? `${nextSankranti.dateLabelEn} · ${nextSankranti.suryaRashiEn}`
            : `${nextSankranti.dateLabelHi} · ${nextSankranti.suryaRashiHi}`
          : isEn
            ? 'Steady Solar Sign'
            : 'सूर्य स्थिर राशि संचरण',
        accent: p.accent,
      },
    ];

    tiles.forEach((t, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = 80 + col * (colW + 24);
      const ty = gridY + row * (tileH + 18);
      drawRoundedRect(ctx, tx, ty, colW, tileH, 12);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = t.accent;
      ctx.font = `600 18px ${FONT_SANS}`;
      ctx.fillText(t.title, tx + 22, ty + 42);

      ctx.fillStyle = p.ink;
      ctx.font = `600 24px ${FONT_SANS}`;
      ctx.fillText(truncateLine(ctx, t.val, colW - 44), tx + 22, ty + 84);
    });

    // 3. Moon Rashi Sequence Strip at Bottom
    const seqY = 974;
    const seqH = 228;
    drawRoundedRect(ctx, 80, seqY, cardW, seqH, 14);
    ctx.fillStyle = p.surfaceContainer;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = p.primary;
    ctx.font = `600 21px ${FONT_SANS}`;
    ctx.fillText(
      isEn ? 'Moon Transit Sequence Through Rashis' : '३० दिनों में चन्द्र राशि संचरण क्रम',
      110,
      seqY + 42
    );

    const spanSummary = tr.rashiSpans
      .slice(0, 12)
      .map((s) => `${s.symbol} ${isEn ? s.rashiShortEn : s.rashiHi} (${s.spanDays}d)`)
      .join('  →  ');
    ctx.fillStyle = p.ink;
    ctx.font = `500 21px ${FONT_SANS}`;
    const spanLines = wrapTextLines(ctx, spanSummary, cardW - 60, 4);
    spanLines.forEach((ln, idx) => {
      ctx.fillText(ln, 110, seqY + 86 + idx * 34);
    });
  } else if (options.mode === 'transit-map' && options.cosmicTransitMap) {
    const tm = options.cosmicTransitMap;
    const isEn = options.languageMode === 'en';
    const cardW = width - 160;
    const holderName = (options.profileName || options.kundali?.name || (isEn ? 'Personal Chart' : 'जातक कुंडली')).trim();

    ctx.fillStyle = p.accent;
    ctx.font = `600 22px ${FONT_SANS}`;
    ctx.fillText(
      isEn ? '30-DAY NAVAGRAHA HOUSE TRANSIT MAP' : '३०-दिवसीय नवग्रह भाव गोचर मानचित्र',
      80,
      226
    );

    ctx.fillStyle = p.ink;
    ctx.font = `600 46px ${FONT_DISPLAY}`;
    ctx.fillText(
      truncateLine(ctx, isEn ? `${holderName} · ${tm.rangeLabelEn}` : `${holderName} · ${tm.rangeLabelHi}`, cardW),
      80,
      284
    );

    ctx.fillStyle = p.muted;
    ctx.font = `500 21px ${FONT_SANS}`;
    ctx.fillText(
      truncateLine(
        ctx,
        isEn
          ? `${tm.anchorLabelEn} · ${tm.ingresses.length} House Crossings · ${tm.natalTriggers.length} Exact Natal Yutis`
          : `${tm.anchorLabelHi} · ${tm.ingresses.length} भाव प्रवेश · ${tm.natalTriggers.length} सघन जन्म युतियाँ`,
        cardW
      ),
      80,
      326
    );

    // 1. 12-House Occupancy & Planet Trajectory Chart Box
    const mapY = 354;
    const mapH = 440;
    drawRoundedRect(ctx, 80, mapY, cardW, mapH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const gLeft = 175;
    const gRight = width - 110;
    const gTop = mapY + 34;
    const gBottom = mapY + mapH - 36;
    const gW = gRight - gLeft;
    const gH = gBottom - gTop;
    const rowH = gH / 12;

    tm.houses.forEach((h, idx) => {
      const hy = gTop + idx * rowH;
      if (h.savTier === 'strong') {
        ctx.fillStyle = options.theme === 'sandhya' ? 'rgba(72, 199, 137, 0.09)' : 'rgba(27, 107, 70, 0.06)';
        ctx.fillRect(gLeft, hy, gW, rowH);
      }
      ctx.strokeStyle = p.border;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gLeft, hy + rowH);
      ctx.lineTo(gRight, hy + rowH);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.fillStyle = p.muted;
      ctx.font = `600 15px ${FONT_MONO}`;
      ctx.fillText(`H${h.houseNumber} ${isEn ? h.rashiShortEn : h.rashiNameHi}`, 98, hy + rowH * 0.68);
    });

    // Draw planet lines across 30 days
    tm.tracks.forEach((track) => {
      ctx.save();
      ctx.strokeStyle = track.color;
      ctx.lineWidth = track.speedTier === 'fast' ? 3 : 2.2;
      let prevH: number | null = null;
      ctx.beginPath();
      track.points.forEach((pt, idx) => {
        const px = gLeft + ((idx + 0.5) / Math.max(1, track.points.length)) * gW;
        const py = gTop + (pt.house - 0.5) * rowH;
        if (idx === 0 || (prevH !== null && Math.abs(pt.house - prevH) > 6)) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
        prevH = pt.house;
      });
      ctx.stroke();

      const lastPt = track.points[track.points.length - 1];
      if (lastPt) {
        const lx = gLeft + ((lastPt.dayIndex + 0.5) / Math.max(1, track.points.length)) * gW;
        const ly = gTop + (lastPt.house - 0.5) * rowH;
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = track.color;
        ctx.fill();
      }
      ctx.restore();
    });

    // 2. Bottom Split: Upcoming House Crossings & Natal Yuti Triggers
    const botY = 816;
    const botH = 388;
    const colW = (cardW - 24) / 2;

    // Left: Key House Crossings
    drawRoundedRect(ctx, 80, botY, colW, botH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = p.primary;
    ctx.font = `600 21px ${FONT_SANS}`;
    ctx.fillText(
      isEn ? 'Major House Crossings' : 'प्रमुख भाव परिवर्तन (गोचर)',
      106,
      botY + 42
    );

    const ingList = tm.ingresses.slice(0, 6);
    if (ingList.length === 0) {
      ctx.fillStyle = p.muted;
      ctx.font = `500 18px ${FONT_SANS}`;
      ctx.fillText(
        isEn ? 'Steady planetary house positions.' : 'इस अवधि में ग्रह भाव स्थिर हैं।',
        106,
        botY + 96
      );
    } else {
      ingList.forEach((ing, i) => {
        const iy = botY + 86 + i * 48;
        ctx.fillStyle = ing.color;
        ctx.font = `600 19px ${FONT_SANS}`;
        const line = isEn
          ? `${ing.shortLabelEn}: ${ing.planetNameEn} → H${ing.toHouse} (${ing.rashiNameEn})`
          : `${ing.shortLabelHi}: ${ing.planetNameHi} → भाव ${ing.toHouse} (${ing.rashiNameHi})`;
        ctx.fillText(truncateLine(ctx, line, colW - 48), 106, iy);
      });
    }

    // Right: Natal Triggers & SAV Bindu Highlights
    drawRoundedRect(ctx, 80 + colW + 24, botY, colW, botH, 14);
    ctx.fillStyle = p.surfaceContainer;
    ctx.fill();
    ctx.strokeStyle = p.gold;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = p.gold;
    ctx.font = `600 21px ${FONT_SANS}`;
    ctx.fillText(
      isEn ? 'Personal Yuti Triggers & Bindus' : 'व्यक्तिगत जन्म युति व अष्टकवर्ग',
      80 + colW + 50,
      botY + 42
    );

    const trigList = tm.natalTriggers.slice(0, 5);
    if (trigList.length === 0) {
      const strongHouses = [...tm.houses]
        .sort((a, b) => b.savBindus - a.savBindus)
        .slice(0, 4);
      strongHouses.forEach((sh, i) => {
        const sy = botY + 90 + i * 54;
        ctx.fillStyle = p.ink;
        ctx.font = `500 19px ${FONT_SANS}`;
        ctx.fillText(
          truncateLine(
            ctx,
            isEn
              ? `House ${sh.houseNumber} (${sh.rashiNameEn}) · SAV ${sh.savBindus} Bindus`
              : `भाव ${sh.houseNumber} (${sh.rashiNameHi}) · SAV ${sh.savBindus} बिंदु`,
            colW - 52
          ),
          80 + colW + 50,
          sy
        );
      });
    } else {
      trigList.forEach((tr, i) => {
        const ty = botY + 90 + i * 54;
        ctx.fillStyle = p.ink;
        ctx.font = `500 19px ${FONT_SANS}`;
        const tStr = isEn
          ? `★ ${tr.shortLabelEn}: ${tr.planetNameEn} × Natal ${tr.targetNameEn} (${tr.orbDeg.toFixed(1)}°)`
          : `★ ${tr.shortLabelHi}: ${tr.planetNameHi} × जन्म ${tr.targetNameHi} (${tr.orbDeg.toFixed(1)}°)`;
        ctx.fillText(truncateLine(ctx, tStr, colW - 52), 80 + colW + 50, ty);
      });
    }
  }

  // Footer (respects customBlessing & showCoordinates)
  const blessing = options.customBlessing?.trim();
  const showCoords = options.showCoordinates !== false;
  if (blessing) {
    ctx.fillStyle = p.gold;
    ctx.font = `italic 500 19px ${FONT_SANS}`;
    ctx.fillText(truncateLine(ctx, blessing, width - 160), 80, height - 96);
  }
  ctx.fillStyle = p.muted;
  ctx.font = `500 18px ${FONT_SANS}`;
  const footerLeft = isEn
    ? 'AstroPI · Surya Panchang · Lahiri Chitrapaksha'
    : 'AstroPI · सूर्य पंचांग · लाहिड़ी चित्रपक्ष अयनांश';
  ctx.fillText(footerLeft, 80, height - 60);

  if (showCoords) {
    const coordStr = `${isEn ? panchang.city.nameEn : panchang.city.nameHi} · ${panchang.city.lat.toFixed(2)}°N, ${panchang.city.lon.toFixed(2)}°E`;
    ctx.font = `500 18px ${FONT_MONO}`;
    const cw = ctx.measureText(coordStr).width;
    ctx.fillText(coordStr, width - 80 - cw, height - 60);
  }

  const plain = options.showPlain === false ? undefined : getShareCardPlain(options);
  const needsFrame = !isNativeAdaptivePanchang && aspectRatio !== '4:5';

  // Keep the chosen social size: the card is scaled to leave room for the plain-language strip below it
  if (plain || needsFrame) {
    const outCanvas = document.createElement('canvas');
    outCanvas.width = targetDims.width;
    outCanvas.height = targetDims.height;
    const outCtx = outCanvas.getContext('2d');
    if (outCtx) {
      drawDesignSystemBackdrop(outCtx, targetDims.width, targetDims.height, options.theme, p);
      const pad = plain ? 36 : 48;
      const strip = { x: 60, w: targetDims.width - 120, bottom: targetDims.height - 40 };
      const stripH = plain ? drawPlainStrip(outCtx, plain, strip, isEn) + 24 : 0;
      const availW = targetDims.width - pad * 2;
      const availH = targetDims.height - pad * 2 - stripH;
      const scale = Math.min(availW / width, availH / height);
      const drawW = width * scale;
      const drawH = height * scale;
      const dx = (targetDims.width - drawW) / 2;
      const dy = pad + (availH - drawH) / 2;
      outCtx.imageSmoothingQuality = 'high';
      outCtx.drawImage(canvas, dx, dy, drawW, drawH);
      return outCanvas.toDataURL('image/png');
    }
  }

  return canvas.toDataURL('image/png');
}
