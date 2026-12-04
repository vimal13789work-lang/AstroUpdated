import { PanchangData, formatTimeShortHi } from './vedicPanchang';
import { ComputedDailyRashifal } from './dailyRashifal';
import { UpcomingVedicEvent } from './vedicFestivals';
import { AshtakootaMilanReport, KootaStatus } from './ashtakootaMilan';
import { KundaliData } from './vedicKundali';
import { VimshottariResult } from './vimshottariDasha';
import { DailyBehaviourPulse } from './vedicBehaviour';
import { AppLanguageMode } from './i18n';

export type ShareCardMode =
  | 'panchang'
  | 'rashifal'
  | 'kundali'
  | 'behaviour'
  | 'festival'
  | 'guna-milan';
export type ShareCardTheme = 'parchment' | 'sandhya';

interface ThemePalette {
  bg: string;
  surface: string;
  linen: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
  shubh: string;
  ashubh: string;
  gold: string;
}

const PALETTES: Record<ShareCardTheme, ThemePalette> = {
  parchment: {
    bg: '#FAF8F4',
    surface: '#FFFFFF',
    linen: '#F3EFE7',
    border: '#DDD4C5',
    ink: '#1C1814',
    muted: '#645B50',
    accent: '#B83B1D',
    shubh: '#1B6B46',
    ashubh: '#9F2B2B',
    gold: '#9A6314',
  },
  sandhya: {
    bg: '#161210',
    surface: '#201A16',
    linen: '#2A221C',
    border: '#44372C',
    ink: '#F6F0E6',
    muted: '#BDB0A0',
    accent: '#E2623D',
    shubh: '#48C789',
    ashubh: '#F07575',
    gold: '#E5AA4E',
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
    `आराध्य: ${event.deityHi} · नगर: ${cityNameHi}`,
    `सूर्योदय: ${event.sunriseHi}${event.tithiEndHi ? ` · तिथि अंत: ${event.tithiEndHi}` : ''}`,
    '',
    event.descriptionHi,
    `व्रत व पूजन संकेत: ${event.observanceNoteHi}`,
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

export interface RenderVisualShareCardOptions {
  mode: ShareCardMode;
  theme: ShareCardTheme;
  panchang: PanchangData;
  rashifal?: ComputedDailyRashifal;
  kundali?: KundaliData;
  dasha?: VimshottariResult;
  behaviourPulse?: DailyBehaviourPulse;
  festival?: UpcomingVedicEvent | null;
  festivalSenderName?: string;
  gunaMilan?: AshtakootaMilanReport | null;
  profileName?: string;
  showMuhurat?: boolean;
  showCoordinates?: boolean;
  customBlessing?: string;
  languageMode?: AppLanguageMode;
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

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const p = PALETTES[options.theme];
  const { panchang } = options;

  // Background
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle archival double border
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, width - 72, height - 72);
  ctx.strokeStyle = p.accent;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.globalAlpha = 1;

  // Top Header Band
  drawSolarEmblem(ctx, 114, 118, 28, p.accent);

  ctx.fillStyle = p.accent;
  ctx.font = '600 24px "Noto Sans Devanagari", sans-serif';
  ctx.fillText('सूर्य पंचांग · वैदिक दर्शिका', 164, 108);

  ctx.fillStyle = p.muted;
  ctx.font = '500 22px "Noto Sans Devanagari", sans-serif';
  ctx.fillText(
    truncateLine(
      ctx,
      `विक्रम संवत् ${panchang.vikramSamvat} · ${panchang.purnimantaMonthHi} मास (${panchang.pakshaHi}) · ${panchang.city.nameHi}`,
      width - 244
    ),
    164,
    144
  );

  // Hairline divider
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(80, 180);
  ctx.lineTo(width - 80, 180);
  ctx.stroke();

  if (options.mode === 'panchang') {
    const tithi = panchang.limbs[0];
    const nakshatra = panchang.limbs[2];
    const yoga = panchang.limbs[3];
    const karana = panchang.limbs[4];
    const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
    const brahma = panchang.shubhMuhurats.find((w) => w.id === 'brahma');
    const amrit = panchang.shubhMuhurats.find((w) => w.id === 'amrit-kaal');
    const rahu = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');

    // Date Headline
    ctx.fillStyle = p.ink;
    ctx.font = '600 54px "Tiro Devanagari Hindi", Georgia, serif';
    ctx.fillText(`${panchang.dateStrHi}, ${panchang.weekdayHi}`, 80, 260);

    ctx.fillStyle = p.muted;
    ctx.font = '500 24px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(
      `${panchang.rituHi} · ${panchang.ayanaHi} · सूर्य ${panchang.suryaRashiHi} · चन्द्र ${panchang.chandraRashiHi}`,
      80,
      306
    );

    if (panchang.specialNoteHi) {
      drawRoundedRect(ctx, 80, 332, width - 160, 56, 10);
      ctx.fillStyle = p.linen;
      ctx.fill();
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = p.accent;
      ctx.font = '600 24px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(
        truncateLine(ctx, `विशेष पर्व: ${panchang.specialNoteHi}`, width - 212),
        106,
        368
      );
    }

    const startY = panchang.specialNoteHi ? 420 : 356;

    // 4-Cell Panchang Grid
    const cells = [
      {
        label: 'तिथि (Tithi)',
        value: tithi.nameHi,
        sub:
          tithi.endTimeMinutes !== null
            ? `${formatTimeShortHi(tithi.endTimeMinutes)} तक`
            : 'संपूर्ण दिवस',
      },
      {
        label: 'नक्षत्र (Nakshatra)',
        value: nakshatra.nameHi,
        sub:
          nakshatra.endTimeMinutes !== null
            ? `${formatTimeShortHi(nakshatra.endTimeMinutes)} तक`
            : 'संपूर्ण दिवस',
      },
      {
        label: 'योग (Yoga)',
        value: yoga.nameHi,
        sub: yoga.qualityLabelHi,
      },
      {
        label: 'करण (Karana)',
        value: karana.nameHi,
        sub: `दिशा शूल: ${panchang.dishaShoolHi}`,
      },
    ];

    const colW = (width - 184) / 2;
    const cellH = 158;
    cells.forEach((cell, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 80 + col * (colW + 24);
      const cy = startY + row * (cellH + 20);

      drawRoundedRect(ctx, cx, cy, colW, cellH, 14);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = p.muted;
      ctx.font = '500 20px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(cell.label, cx + 26, cy + 44);

      ctx.fillStyle = p.ink;
      ctx.font = '600 34px "Tiro Devanagari Hindi", Georgia, serif';
      ctx.fillText(truncateLine(ctx, cell.value, colW - 52), cx + 26, cy + 94);

      ctx.fillStyle = p.accent;
      ctx.font = '500 20px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(truncateLine(ctx, cell.sub, colW - 52), cx + 26, cy + 132);
    });

    // Sun & Moon strip
    const sunY = startY + cellH * 2 + 48;
    drawRoundedRect(ctx, 80, sunY, width - 160, 96, 14);
    ctx.fillStyle = p.linen;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.stroke();

    ctx.fillStyle = p.muted;
    ctx.font = '500 20px "Noto Sans Devanagari", sans-serif';
    ctx.fillText('सूर्योदय', 114, sunY + 38);
    ctx.fillText('सूर्यास्त', 420, sunY + 38);
    ctx.fillText('चन्द्र प्रकाश', 720, sunY + 38);

    ctx.fillStyle = p.ink;
    ctx.font = '600 28px "IBM Plex Mono", monospace';
    ctx.fillText(formatTimeShortHi(panchang.sunriseMinutes), 114, sunY + 76);
    ctx.fillText(formatTimeShortHi(panchang.sunsetMinutes), 420, sunY + 76);
    ctx.fillText(`${Math.round(panchang.moonIllumination)}%`, 720, sunY + 76);

    // Key Muhurats Box (respects showMuhurat layer toggle)
    const showMuhurat = options.showMuhurat !== false;
    if (showMuhurat) {
      const muhY = sunY + 124;
      drawRoundedRect(ctx, 80, muhY, width - 160, 310, 14);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.stroke();

      ctx.fillStyle = p.ink;
      ctx.font = '600 26px "Tiro Devanagari Hindi", Georgia, serif';
      ctx.fillText(
        options.languageMode === 'en'
          ? "Today's Key Auspicious & Caution Windows"
          : 'आज के प्रमुख शुभ एवं वर्ज्य काल',
        112,
        muhY + 48
      );

      const rows = [
        {
          label: options.languageMode === 'en' ? 'Brahma Muhurat' : 'ब्रह्म मुहूर्त',
          val: brahma
            ? `${formatTimeShortHi(brahma.startMinutes)} — ${formatTimeShortHi(brahma.endMinutes)}`
            : '—',
          color: p.shubh,
        },
        {
          label:
            options.languageMode === 'en'
              ? 'Abhijit Muhurat (Peak)'
              : 'अभिजित मुहूर्त (सर्वोत्तम)',
          val: abhijit
            ? `${formatTimeShortHi(abhijit.startMinutes)} — ${formatTimeShortHi(abhijit.endMinutes)}`
            : '—',
          color: p.shubh,
        },
        {
          label: options.languageMode === 'en' ? 'Amrit Kaal' : 'अमृत काल',
          val: amrit
            ? `${formatTimeShortHi(amrit.startMinutes)} — ${formatTimeShortHi(amrit.endMinutes)}`
            : '—',
          color: p.gold,
        },
        {
          label: options.languageMode === 'en' ? 'Rahu Kaal (Caution)' : 'राहुकाल (वर्ज्य समय)',
          val: rahu
            ? `${formatTimeShortHi(rahu.startMinutes)} — ${formatTimeShortHi(rahu.endMinutes)}`
            : '—',
          color: p.ashubh,
        },
      ];

      rows.forEach((row, i) => {
        const ry = muhY + 102 + i * 54;
        if (i > 0) {
          ctx.strokeStyle = p.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(112, ry - 32);
          ctx.lineTo(width - 112, ry - 32);
          ctx.stroke();
        }
        ctx.fillStyle = row.color;
        ctx.font = '600 23px "Noto Sans Devanagari", sans-serif';
        ctx.fillText(row.label, 112, ry);

        ctx.fillStyle = p.ink;
        ctx.font = '600 23px "IBM Plex Mono", monospace';
        const valWidth = ctx.measureText(row.val).width;
        ctx.fillText(row.val, width - 112 - valWidth, ry);
      });
    } else if (options.customBlessing?.trim()) {
      const blessY = sunY + 148;
      drawRoundedRect(ctx, 80, blessY, width - 160, 148, 14);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.gold;
      ctx.stroke();
      ctx.fillStyle = p.gold;
      ctx.font = '600 26px "Tiro Devanagari Hindi", Georgia, serif';
      const lines = wrapTextLines(ctx, options.customBlessing.trim(), width - 224, 3);
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, 112, blessY + 56 + idx * 38);
      });
    }
  } else if (options.mode === 'rashifal' && options.rashifal) {
    const { rashiMeta, todayMoonRashiHi, gocharHouse, forecast, tarabala } =
      options.rashifal;

    ctx.fillStyle = p.muted;
    ctx.font = '500 22px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '600 24px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '500 26px "Noto Sans Devanagari", sans-serif';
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
      ctx.font = '600 23px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(dom.title, cx + 26, cy + 44);

      ctx.fillStyle = p.muted;
      ctx.font = '400 21px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '600 22px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(
      `शुभ रंग: ${rashiMeta.luckyColorHi}   ·   शुभ अंक: ${rashiMeta.luckyNumber}   ·   स्वामी ग्रह: ${rashiMeta.lordHi}`,
      112,
      upayaY + 44
    );

    ctx.fillStyle = p.muted;
    ctx.font = '500 21px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '500 22px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(
      truncateLine(
        ctx,
        `${ev.categoryLabelHi}  ·  ${ev.dateStrHi}, ${ev.weekdayHi} (${ev.relativeLabelHi})  ·  ${panchang.city.nameHi}`,
        width - 160
      ),
      80,
      224
    );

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
    ctx.font = '600 23px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '600 24px "Noto Sans Devanagari", sans-serif';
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
        label: 'प्रमुख आराध्य',
        value: ev.deityHi,
        sub: isEk ? 'वैष्णव पावन व्रत' : ev.categoryLabelHi,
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
      ctx.font = '500 18px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(cell.label, cx + 20, metaY + 34);

      ctx.fillStyle = p.ink;
      ctx.font = '600 24px "Tiro Devanagari Hindi", Georgia, serif';
      ctx.fillText(truncateLine(ctx, cell.value, metaColW - 40), cx + 20, metaY + 74);

      ctx.fillStyle = cell.subColor;
      ctx.font = '500 18px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(truncateLine(ctx, cell.sub, metaColW - 40), cx + 20, metaY + 106);
    });

    // Spiritual Significance Box
    const descY = 720;
    const descH = 198;
    drawRoundedRect(ctx, 80, descY, width - 160, descH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left vertical accent stripe
    drawRoundedRect(ctx, 96, descY + 24, 5, descH - 48, 3);
    ctx.fillStyle = p.accent;
    ctx.fill();

    ctx.fillStyle = p.accent;
    ctx.font = '600 22px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(isEk ? 'एकादशी व्रत का पावन महत्व' : 'पर्व एवं तिथि का महत्व', 120, descY + 46);

    ctx.fillStyle = p.ink;
    ctx.font = '400 24px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '600 22px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(
      isEk ? 'व्रत विधि, तुलसी अर्चना एवं पारण संकेत' : 'पूजन विधि एवं शुभ संकल्प',
      112,
      obsY + 44
    );

    ctx.fillStyle = p.ink;
    ctx.font = '400 23px "Noto Sans Devanagari", sans-serif';
    const obsLines = wrapTextLines(ctx, ev.observanceNoteHi, width - 224, 3);
    obsLines.forEach((ln, idx) => {
      ctx.fillText(ln, 112, obsY + 86 + idx * 36);
    });

    // Blessing / Sender Signature Strip
    const sigY = 1144;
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
    ctx.font = '600 22px "Noto Sans Devanagari", sans-serif';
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
      ctx.font = '500 17px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(person.role, cx + 22, pairY + 30);

      ctx.fillStyle = p.ink;
      ctx.font = '600 24px "Tiro Devanagari Hindi", Georgia, serif';
      ctx.fillText(truncateLine(ctx, person.rashi, pairColW - 44), cx + 22, pairY + 66);

      ctx.fillStyle = p.accent;
      ctx.font = '500 18px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '400 22px "Noto Sans Devanagari", sans-serif';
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
      ctx.font = '600 22px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(koota.nameHi, cx + 20, cy + 34);

      // Score right-aligned
      const ptText = `${formatGunaScore(koota.obtained)} / ${koota.maxPoints}`;
      ctx.fillStyle = statusColor;
      ctx.font = '700 22px "IBM Plex Mono", monospace';
      const ptW = ctx.measureText(ptText).width;
      ctx.fillText(ptText, cx + kootaColW - 20 - ptW, cy + 34);

      // Person1 ↔ Person2 values + status label
      ctx.fillStyle = p.muted;
      ctx.font = '500 18px "Noto Sans Devanagari", sans-serif';
      const pairVal = truncateLine(
        ctx,
        `${koota.person1ValueHi} ↔ ${koota.person2ValueHi}`,
        kootaColW - 150
      );
      ctx.fillText(pairVal, cx + 20, cy + 62);

      ctx.fillStyle = statusColor;
      ctx.font = '600 17px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '600 22px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '400 20px "Noto Sans Devanagari", sans-serif';
    const guideLines = wrapTextLines(ctx, report.guidanceHi, width - 224, 2);
    guideLines.forEach((ln, idx) => {
      ctx.fillText(ln, 112, mangY + 96 + idx * 32);
    });
  } else if (options.mode === 'kundali' && options.kundali) {
    const k = options.kundali;
    const isEn = options.languageMode === 'en';
    const holderName = (options.profileName || k.name || (isEn ? 'Birth Profile' : 'जातक विवरण')).trim();

    ctx.fillStyle = p.accent;
    ctx.font = '600 22px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(
      isEn ? 'VEDIC JANAM KUNDALI SUMMARY' : 'वैदिक जन्म कुंडली सारांश',
      80,
      226
    );

    ctx.fillStyle = p.ink;
    ctx.font = '600 50px "Tiro Devanagari Hindi", Georgia, serif';
    ctx.fillText(truncateLine(ctx, holderName, width - 160), 80, 290);

    ctx.fillStyle = p.muted;
    ctx.font = '500 22px "Noto Sans Devanagari", sans-serif';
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
      ctx.font = '500 19px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(cell.label, cx + 24, cy + 40);

      ctx.fillStyle = p.ink;
      ctx.font = '600 30px "Tiro Devanagari Hindi", Georgia, serif';
      ctx.fillText(truncateLine(ctx, cell.value, pColW - 48), cx + 24, cy + 86);

      ctx.fillStyle = p.accent;
      ctx.font = '500 19px "Noto Sans Devanagari", sans-serif';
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
      ctx.font = '600 21px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(
        `${pl.nameHi}${pl.isRetrograde ? ' (व)' : ''}`,
        112,
        ry
      );

      ctx.fillStyle = p.accent;
      ctx.font = '500 20px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(`${pl.rashiNameHi} · ${isEn ? 'H' : 'भाव '}${pl.house}`, 360, ry);

      ctx.fillStyle = p.muted;
      ctx.font = '500 19px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '600 22px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '500 22px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '500 16px "Noto Sans Devanagari", sans-serif';
    const hl = isEn ? 'Harmony' : 'संतुलन';
    const hlw = ctx.measureText(hl).width;
    ctx.fillText(hl, rcx - hlw / 2, rcy + 32);

    ctx.fillStyle = p.ink;
    ctx.font = '500 24px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '600 24px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(isEn ? 'Aligned Action Today' : 'आज का सार्थक अभ्यास', 106, cardY + 46);

    ctx.fillStyle = p.ink;
    ctx.font = '400 23px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '600 24px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(isEn ? 'Watch Out For' : 'मानसिक सावधानी', avoidX + 26, cardY + 46);

    ctx.fillStyle = p.ink;
    ctx.font = '400 23px "Noto Sans Devanagari", sans-serif';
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
    ctx.font = '600 23px "Noto Sans Devanagari", sans-serif';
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
      ctx.font = '500 20px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(r.k, 112, ry);
      ctx.fillStyle = p.ink;
      ctx.font = '600 21px "Noto Sans Devanagari", sans-serif';
      const fitted = truncateLine(ctx, r.v, width - 420);
      const vw = ctx.measureText(fitted).width;
      ctx.fillText(fitted, width - 112 - vw, ry);
    });
  }

  // Footer (respects customBlessing & showCoordinates)
  const blessing = options.customBlessing?.trim();
  const showCoords = options.showCoordinates !== false;
  if (blessing) {
    ctx.fillStyle = p.gold;
    ctx.font = 'italic 500 20px "Noto Sans Devanagari", sans-serif';
    ctx.fillText(truncateLine(ctx, blessing, width - 160), 80, height - 102);
  }
  ctx.fillStyle = p.muted;
  ctx.font = '500 19px "Noto Sans Devanagari", sans-serif';
  const footerLeft =
    options.languageMode === 'en'
      ? 'AstroPI · Surya Panchang · Lahiri Chitrapaksha'
      : 'AstroPI · सूर्य पंचांग · लाहिड़ी चित्रपक्ष अयनांश';
  ctx.fillText(footerLeft, 80, height - 64);

  if (showCoords) {
    const coordStr = `${panchang.city.nameHi} · ${panchang.city.lat.toFixed(2)}°N, ${panchang.city.lon.toFixed(2)}°E`;
    ctx.font = '500 19px "IBM Plex Mono", monospace';
    const cw = ctx.measureText(coordStr).width;
    ctx.fillText(coordStr, width - 80 - cw, height - 64);
  }

  return canvas.toDataURL('image/png');
}


