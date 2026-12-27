import { appNow } from './cityTime';
import { buildMultiPageA4Pdf } from './kundaliReportExporter';
import { plainPanchangDay } from './plainReading';
import { drawPlainItemGrid, type PlainReportItem } from './plainReport';
import {
  PanchangData,
  formatCoordsHi,
  formatTimeHi,
  formatTimeShortHi,
  resolveActiveHora,
  type TimeWindow,
} from './vedicPanchang';

export type PanchangExportFormat = 'pdf' | 'png';

export interface PanchangPersonalReportContext {
  userName?: string;
  lagnaRashiNameHi?: string;
  janmaRashiHi?: string;
  janmaNakshatraHi?: string;
  activeMahadashaHi?: string;
  activeAntardashaHi?: string;
}

// A4 Portrait at ~200 DPI for crisp print & shareable mobile viewing
const PAGE_W = 1654;
const PAGE_H = 2339;
const MARGIN_X = 76;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const FONT_DISPLAY = '"Tiro Devanagari Hindi", "Anek Devanagari Variable", serif';
const FONT_SANS = '"Anek Devanagari Variable", sans-serif';
const FONT_MONO = '"IBM Plex Mono", monospace';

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

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  let cursorY = y;
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (i === maxLines - 1 && lines.length === maxLines && words.length > 0) {
      while (ctx.measureText(`${line}…`).width > maxWidth && line.length > 4) {
        line = line.slice(0, -1);
      }
    }
    ctx.fillText(line, x, cursorY);
    cursorY += lineHeight;
  }
  return cursorY;
}

function formatDurationHi(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h} घं. ${String(m).padStart(2, '0')} मि.`;
}

async function renderPanchangReportCanvas(
  panchang: PanchangData,
  personal?: PanchangPersonalReportContext
): Promise<HTMLCanvasElement> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('कैनवास संदर्भ उपलब्ध नहीं है।');
  }

  // 1. Warm Archival Paper Backdrop & Double Museum Border
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  ctx.strokeStyle = '#D5CBB8';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(32, 32, PAGE_W - 64, PAGE_H - 64);
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 42, PAGE_W - 84, PAGE_H - 84);

  // Top Sindoor Accent Rule
  ctx.fillStyle = '#B83B1D';
  ctx.fillRect(MARGIN_X, 66, CONTENT_W, 5);

  // 2. Editorial Masthead
  let y = 114;
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 22px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('सूर्य पंचांग · व्यक्तिगत दैनिक वैदिक रिपोर्ट', MARGIN_X, y);

  ctx.fillStyle = '#645B50';
  ctx.font = `500 21px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(
    `विक्रम संवत् ${panchang.vikramSamvat} · शक ${panchang.shakaSamvat}`,
    PAGE_W - MARGIN_X,
    y
  );

  y += 58;
  ctx.fillStyle = '#1C1814';
  ctx.font = `700 54px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${panchang.dateStrHi}, ${panchang.weekdayHi}`, MARGIN_X, y);

  y += 40;
  ctx.fillStyle = '#645B50';
  ctx.font = `400 24px ${FONT_SANS}`;
  ctx.fillText(
    `${panchang.purnimantaMonthHi} मास · ${panchang.pakshaHi} · ${panchang.ayanaHi} · ${panchang.rituHi} · स्थान: ${panchang.city.nameHi} (${formatCoordsHi(panchang.city.lat, panchang.city.lon)})`,
    MARGIN_X,
    y
  );

  if (panchang.specialNoteHi) {
    y += 42;
    drawRoundedRect(ctx, MARGIN_X, y - 28, CONTENT_W, 44, 8);
    ctx.fillStyle = '#FCEEE9';
    ctx.fill();
    ctx.strokeStyle = '#B83B1D';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#B83B1D';
    ctx.font = `600 22px ${FONT_SANS}`;
    ctx.fillText(`विशेष पर्व / व्रत: ${panchang.specialNoteHi}`, MARGIN_X + 18, y + 2);
    y += 28;
  } else {
    y += 24;
  }

  // 3. Personalized Birth Profile Context Strip (if available)
  if (personal && (personal.lagnaRashiNameHi || personal.activeMahadashaHi)) {
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 82, 10);
    ctx.fillStyle = '#F3EFE7';
    ctx.fill();
    ctx.strokeStyle = '#E4DDD1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const whoLabel = personal.userName?.trim()
      ? `${personal.userName.trim()} हेतु व्यक्तिगत संदर्भ`
      : 'व्यक्तिगत कुंडली एवं दशा संदर्भ';

    ctx.fillStyle = '#B83B1D';
    ctx.font = `600 19px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(whoLabel, MARGIN_X + 24, y + 32);

    const detailsParts: string[] = [];
    if (personal.lagnaRashiNameHi) detailsParts.push(`लग्न: ${personal.lagnaRashiNameHi}`);
    if (personal.janmaRashiHi) detailsParts.push(`जन्म राशि: ${personal.janmaRashiHi}`);
    if (personal.janmaNakshatraHi) detailsParts.push(`नक्षत्र: ${personal.janmaNakshatraHi}`);
    if (personal.activeMahadashaHi && personal.activeAntardashaHi) {
      detailsParts.push(
        `सक्रिय दशा: ${personal.activeMahadashaHi} महादशा – ${personal.activeAntardashaHi} अन्तर्दशा`
      );
    }

    ctx.fillStyle = '#1C1814';
    ctx.font = `500 22px ${FONT_SANS}`;
    ctx.fillText(detailsParts.join('  ·  '), MARGIN_X + 24, y + 65);
    y += 108;
  } else {
    y += 16;
  }

  // 4. Solar & Lunar Astronomy 4-Box Strip
  const astroCards = [
    {
      label: 'सूर्योदय एवं सूर्यास्त',
      value: `${formatTimeShortHi(panchang.sunriseMinutes)} — ${formatTimeShortHi(panchang.sunsetMinutes)}`,
      sub: `दिनमान: ${formatDurationHi(panchang.dayDurationMinutes)}`,
    },
    {
      label: 'चन्द्रोदय व प्रकाश',
      value:
        panchang.moonriseMinutes !== null
          ? formatTimeShortHi(panchang.moonriseMinutes)
          : 'अस्त / दृश्य नहीं',
      sub: `चन्द्र प्रकाश: ${Math.round(panchang.moonIllumination)}%`,
    },
    {
      label: 'सूर्य व चन्द्र राशि',
      value: `${panchang.suryaRashiHi} · ${panchang.chandraRashiHi}`,
      sub: `लाहिड़ी अयनांश: ${panchang.ayanamsa.toFixed(2)}°`,
    },
    {
      label: 'दिशा शूल व वास',
      value: panchang.dishaShoolHi,
      sub: `चन्द्र निवास: ${panchang.chandraNivasHi}`,
    },
  ];

  const cardGap = 20;
  const astroW = (CONTENT_W - cardGap * 3) / 4;
  for (let i = 0; i < astroCards.length; i++) {
    const cx = MARGIN_X + i * (astroW + cardGap);
    drawRoundedRect(ctx, cx, y, astroW, 122, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E4DDD1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#645B50';
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(astroCards[i].label, cx + 18, y + 34);

    ctx.fillStyle = '#1C1814';
    ctx.font = `600 24px ${FONT_SANS}`;
    ctx.fillText(astroCards[i].value, cx + 18, y + 72);

    ctx.fillStyle = '#645B50';
    ctx.font = `400 18px ${FONT_SANS}`;
    ctx.fillText(astroCards[i].sub, cx + 18, y + 104);
  }
  y += 152;

  // 5. Panchang Five Limbs (पञ्चाङ्ग तालिका)
  ctx.fillStyle = '#1C1814';
  ctx.font = `700 30px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText('१. आज का शुद्ध पञ्चाङ्ग (तिथि · वार · नक्षत्र · योग · करण)', MARGIN_X, y);
  y += 22;

  const limbRowH = 74;
  const limbBoxH = panchang.limbs.length * limbRowH + 14;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, limbBoxH, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  panchang.limbs.forEach((limb, idx) => {
    const rowTop = y + 7 + idx * limbRowH;
    if (idx > 0) {
      ctx.strokeStyle = '#E4DDD1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X + 20, rowTop);
      ctx.lineTo(MARGIN_X + CONTENT_W - 20, rowTop);
      ctx.stroke();
    }

    // Limb Label
    ctx.fillStyle = '#B83B1D';
    ctx.font = `600 20px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(limb.labelHi, MARGIN_X + 24, rowTop + 32);

    ctx.fillStyle = '#645B50';
    ctx.font = `400 17px ${FONT_SANS}`;
    ctx.fillText(`देवता: ${limb.deityHi}`, MARGIN_X + 24, rowTop + 58);

    // Limb Main Name + Subinfo
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 25px ${FONT_DISPLAY}`;
    ctx.fillText(limb.nameHi, MARGIN_X + 260, rowTop + 34);

    ctx.fillStyle = '#645B50';
    ctx.font = `400 18px ${FONT_SANS}`;
    const timeText =
      limb.endTimeMinutes !== null
        ? `${formatTimeHi(limb.endTimeMinutes)} तक${limb.nextNameHi ? ` · तत्पश्चात् ${limb.nextNameHi}` : ''}`
        : limb.subInfoHi;
    ctx.fillText(timeText, MARGIN_X + 260, rowTop + 60);

    // Quality Right Column
    ctx.textAlign = 'right';
    ctx.fillStyle =
      limb.quality === 'ati-shubh' || limb.quality === 'shubh'
        ? '#1B6B46'
        : limb.quality === 'ashubh'
        ? '#9F2B2B'
        : '#8A5A12';
    ctx.font = `600 20px ${FONT_SANS}`;
    ctx.fillText(limb.qualityLabelHi, PAGE_W - MARGIN_X - 24, rowTop + 38);
    ctx.textAlign = 'left';
  });

  y += limbBoxH + 46;

  // 6. Two-Column Shubh Muhurats (Left) & Ashubh Kaals + Active Hora (Right)
  const colGap = 28;
  const colW = (CONTENT_W - colGap) / 2;
  const rightX = MARGIN_X + colW + colGap;

  ctx.fillStyle = '#1B6B46';
  ctx.font = `700 28px ${FONT_DISPLAY}`;
  ctx.fillText('२. प्रमुख शुभ मुहूर्त (कार्य सिद्धि काल)', MARGIN_X, y);

  ctx.fillStyle = '#9F2B2B';
  ctx.font = `700 28px ${FONT_DISPLAY}`;
  ctx.fillText('३. वर्ज्य / सावधानी काल व ग्रह होरा', rightX, y);
  y += 22;

  const shubhList = panchang.shubhMuhurats.slice(0, 6);
  const ashubhList = barredForReport(panchang.ashubhKaals);
  const activeHoraState = resolveActiveHora(panchang, panchang.sunriseMinutes + 60);

  const panelH = 445;

  // Left Card: Shubh Muhurats
  drawRoundedRect(ctx, MARGIN_X, y, colW, panelH, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  shubhList.forEach((w, idx) => {
    const ry = y + 22 + idx * 69;
    if (idx > 0) {
      ctx.strokeStyle = '#EFE9DD';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X + 20, ry - 14);
      ctx.lineTo(MARGIN_X + colW - 20, ry - 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 22px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(w.nameHi, MARGIN_X + 22, ry + 14);

    ctx.fillStyle = '#645B50';
    ctx.font = `400 17px ${FONT_SANS}`;
    ctx.fillText(w.subtitleHi.slice(0, 44), MARGIN_X + 22, ry + 40);

    ctx.fillStyle = '#1B6B46';
    ctx.font = `600 20px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(
      `${formatTimeShortHi(w.startMinutes)} — ${formatTimeShortHi(w.endMinutes)}`,
      MARGIN_X + colW - 22,
      ry + 24
    );
    ctx.textAlign = 'left';
  });

  // Right Card: Ashubh Kaals + Sunrise Hora
  drawRoundedRect(ctx, rightX, y, colW, panelH, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const barH = 292 / Math.max(6, ashubhList.length);
  ashubhList.forEach((w, idx) => {
    const ry = y + 18 + idx * barH + barH / 2 + 6;
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 18px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(w.nameHi, rightX + 22, ry);
    ctx.fillStyle = '#9F2B2B';
    ctx.font = `600 18px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${formatTimeShortHi(w.startMinutes)} — ${formatTimeShortHi(w.endMinutes)}`, rightX + colW - 22, ry);
    ctx.textAlign = 'left';
  });

  // Disha Shool & First Hora Box inside bottom of right card
  const extraY = y + 318;
  drawRoundedRect(ctx, rightX + 18, extraY, colW - 36, 108, 8);
  ctx.fillStyle = '#FAF8F4';
  ctx.fill();
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 18px ${FONT_SANS}`;
  ctx.fillText(
    `प्रातःकालीन ग्रह होरा: ${activeHoraState.activeHora.nameHi}`,
    rightX + 34,
    extraY + 32
  );
  ctx.fillStyle = '#352F29';
  ctx.font = `400 18px ${FONT_SANS}`;
  drawWrappedText(
    ctx,
    `दिशा शूल (${panchang.dishaShoolHi}): ${panchang.dishaShoolRemedyHi}`,
    rightX + 34,
    extraY + 62,
    colW - 68,
    25,
    2
  );

  y += panelH + 46;

  // 7. चौघड़िया छिपा हो तो उसी जगह दिन की 12 होरा
  ctx.fillStyle = '#1C1814';
  ctx.font = `700 28px ${FONT_DISPLAY}`;
  const showChog = panchang.dayChoghadiya.length > 0;
  ctx.fillText(showChog ? '४. दिन का चौघड़िया चक्र (सूर्योदय से सूर्यास्त)' : '४. दिन की बारह होरा (सूर्योदय से सूर्यास्त)', MARGIN_X, y);
  y += 22;

  const chogList = showChog ? panchang.dayChoghadiya.slice(0, 8) : panchang.dayHoras.slice(0, 12);
  const chogCols = 4;
  const chogGap = 16;
  const chogW = (CONTENT_W - chogGap * 3) / chogCols;
  const chogH = showChog ? 92 : 58;

  chogList.forEach((chog, idx) => {
    const col = idx % chogCols;
    const row = Math.floor(idx / chogCols);
    const cx = MARGIN_X + col * (chogW + chogGap);
    const cy = y + row * (chogH + (showChog ? 16 : 10));

    drawRoundedRect(ctx, cx, cy, chogW, chogH, 8);
    ctx.fillStyle =
      chog.quality === 'ati-shubh' || chog.quality === 'shubh'
        ? '#F3F8F5'
        : chog.quality === 'ashubh'
        ? '#FDF4F2'
        : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E4DDD1';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle =
      chog.quality === 'ati-shubh' || chog.quality === 'shubh'
        ? '#1B6B46'
        : chog.quality === 'ashubh'
        ? '#9F2B2B'
        : '#8A5A12';
    ctx.font = `600 21px ${FONT_SANS}`;
    ctx.fillText(chog.nameHi, cx + 16, cy + (showChog ? 34 : 25));

    ctx.fillStyle = '#1C1814';
    ctx.font = `500 18px ${FONT_MONO}`;
    ctx.fillText(
      `${formatTimeShortHi(chog.startMinutes)} — ${formatTimeShortHi(chog.endMinutes)}`,
      cx + 16,
      cy + (showChog ? 68 : 48)
    );
  });

  y += 92 * 2 + 56;

  // 8. Daily Guidance Footer Card
  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 134, 10);
  ctx.fillStyle = '#F3EFE7';
  ctx.fill();
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 20px ${FONT_SANS}`;
  ctx.fillText('आज की तिथि और नक्षत्र में कौन से काम', MARGIN_X + 24, y + 36);

  ctx.fillStyle = '#352F29';
  ctx.font = `400 21px ${FONT_SANS}`;
  const summarySentence = `${tithiLimb.nameHi}: ${tithiLimb.guidanceHi} ${nakshatraLimb.nameHi}: ${nakshatraLimb.guidanceHi}`;
  drawWrappedText(ctx, summarySentence, MARGIN_X + 24, y + 72, CONTENT_W - 48, 30, 2);

  // 9. Bottom Archival Signature Rule
  const footerY = PAGE_H - 68;
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, footerY - 34);
  ctx.lineTo(PAGE_W - MARGIN_X, footerY - 34);
  ctx.stroke();

  ctx.fillStyle = '#645B50';
  ctx.font = `500 18px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    'सूर्य पंचांग — दृश्य-सिद्धांत व लाहिड़ी चित्रपक्ष अयनांश आधारित दैनिक रिपोर्ट',
    MARGIN_X,
    footerY
  );

  ctx.textAlign = 'right';
  ctx.font = `500 17px ${FONT_MONO}`;
  const todayStr = appNow().toLocaleDateString('hi-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  ctx.fillText(`निर्मित: ${todayStr}`, PAGE_W - MARGIN_X, footerY);

  return canvas;
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function buildSafeFilename(panchang: PanchangData, ext: PanchangExportFormat): string {
  const y = panchang.date.getFullYear();
  const m = String(panchang.date.getMonth() + 1).padStart(2, '0');
  const d = String(panchang.date.getDate()).padStart(2, '0');
  const citySlug = panchang.city.id.replace(/[^a-z0-9-]+/gi, '-');
  return `surya-panchang-${citySlug}-${y}-${m}-${d}.${ext}`;
}

/** कार्ड में दस पंक्तियों की जगह है: ज़्यादा हों तो ज़रूरी पहले, फिर समय के क्रम में */
const BARRED_ORDER = ['rahu-kaal', 'bhadra', 'yamaganda', 'ardhayama', 'durmuhurta', 'visha-ghati', 'kulika', 'kalavela', 'kantaka'];
export function barredForReport(list: readonly TimeWindow[]): TimeWindow[] {
  const rank = (w: TimeWindow) => {
    const i = BARRED_ORDER.findIndex((id) => w.id.startsWith(id));
    return i < 0 ? BARRED_ORDER.length : i;
  };
  return list
    .filter((w) => w.quality === 'ashubh')
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 10)
    .sort((a, b) => a.startMinutes - b.startMinutes);
}

export async function downloadDailyPanchangReport(
  panchang: PanchangData,
  format: PanchangExportFormat,
  personal?: PanchangPersonalReportContext
): Promise<void> {
  const canvas = await renderPanchangReportCanvas(panchang, personal);
  const plain = renderPanchangPlainCanvas(panchang);
  const filename = buildSafeFilename(panchang, format);

  if (format === 'png') {
    // छवि में दोनों पन्ने एक के नीचे एक
    const tall = document.createElement('canvas');
    tall.width = PAGE_W;
    tall.height = PAGE_H + plain.usedHeight;
    const tctx = tall.getContext('2d')!;
    tctx.drawImage(canvas, 0, 0);
    tctx.drawImage(plain.canvas, 0, PAGE_H);
    const blob = await new Promise<Blob>((resolve, reject) => {
      tall.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('PNG छवि बनाने में त्रुटि आई।'))),
        'image/png'
      );
    });
    triggerFileDownload(blob, filename);
    return;
  }

  const pages = [canvas, plain.canvas].map((c) => {
    const base64 = c.toDataURL('image/jpeg', 0.94).split(',')[1];
    if (!base64) {
      throw new Error('PDF डेटा तैयार करने में त्रुटि आई।');
    }
    return { jpegBytes: base64ToBytes(base64), width: c.width, height: c.height };
  });
  triggerFileDownload(buildMultiPageA4Pdf(pages), filename);
}

/** दूसरा पन्ना: आज के पंचांग का आसान मतलब, इंजन के `plain` से। */
function renderPanchangPlainCanvas(panchang: PanchangData): {
  canvas: HTMLCanvasElement;
  usedHeight: number;
} {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FDFBF7';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  ctx.fillStyle = '#B83B1D';
  ctx.fillRect(MARGIN_X, 64, CONTENT_W, 4);
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1C1814';
  ctx.font = `700 40px ${FONT_DISPLAY}`;
  ctx.fillText('आज का पंचांग आसान भाषा में', MARGIN_X, 92);
  ctx.fillStyle = '#645B50';
  ctx.font = `500 22px ${FONT_SANS}`;
  ctx.fillText(`${panchang.dateStrHi}, ${panchang.weekdayHi} · ${panchang.city.nameHi}`, MARGIN_X, 152);

  const items: PlainReportItem[] = [
    { id: 'day', titleHi: 'पूरा दिन', titleEn: 'The whole day', reading: plainPanchangDay(panchang) },
  ];
  for (const limb of panchang.limbs) {
    if (limb.plain) {
      items.push({ id: limb.key, titleHi: `${limb.labelHi}: ${limb.nameHi}`, titleEn: limb.nameHi, reading: limb.plain });
    }
  }
  const bottom = drawPlainItemGrid(ctx, items, { x: MARGIN_X, y: 210, w: CONTENT_W, bottom: PAGE_H - 90 });
  return { canvas, usedHeight: Math.min(PAGE_H, Math.ceil(bottom) + 60) };
}
