import { isHidden } from '../data/unverifiedFeatures';
import { daySkyKundali } from './daySky';
/**
 * PDF, प्रिंट और शेयर कार्ड के लिए आसान भाषा के बॉक्स।
 * यहाँ कोई मतलब नहीं लिखा जाता; सब इंजन के `plain` से आता है।
 */
import { calculateVedicKundali, type KundaliData, type KundaliDoshReport } from './vedicKundali';
import type { KundaliYogasReport } from './kundaliYogas';
import type { VimshottariResult } from './vimshottariDasha';
import type { PlainReading, PlainTone } from './plainReading';
import { calculateKundaliGrahaPowerReport } from './grahaPowerAndDominance';
import { generateLifeEventsPrediction } from './lifeEventsPrediction';
import { calculateAshtakavarga } from './ashtakavarga';
import { loadBodyScans, type BodyScans } from './bodyScans';
import { buildCombinedVerdict } from './combinedVerdict';
import { calculateVarshaphal } from './varshaphalAndPrashna';
import { computeNatalBehaviourProfile } from './vedicBehaviour';
import { buildComprehensiveDashaAnalysis } from './vedicDashaPsychology';

export interface PlainReportItem {
  id: string;
  titleHi: string;
  titleEn: string;
  reading: PlainReading;
}

export function collectKundaliPlainItems(params: {
  kundali: KundaliData;
  dasha: VimshottariResult;
  doshReport: KundaliDoshReport;
  yogasReport: KundaliYogasReport;
  date: Date;
  bodyScans?: BodyScans;
}): PlainReportItem[] {
  const { kundali, dasha, doshReport, yogasReport, date } = params;
  const items: PlainReportItem[] = [];
  const push = (id: string, titleHi: string, titleEn: string, reading?: PlainReading) => {
    if (reading) items.push({ id, titleHi, titleEn, reading });
  };

  const now = daySkyKundali(date, kundali.city, '');
  const all = buildCombinedVerdict({
    kundali,
    transitKundali: now,
    ashtakavargaReport: calculateAshtakavarga(kundali),
    doshReport,
    yogasReport,
    dasha,
    date,
    bodyScans: params.bodyScans ?? loadBodyScans(),
  });
  const turning = isHidden('life-events') ? [] : generateLifeEventsPrediction(kundali, dasha, date).turningPoints;
  if (!isHidden('all-shastra')) push('combined', 'सब मिलाकर नतीजा', 'All results combined', all.plain);
  if (!isHidden('all-shastra')) all.areas.forEach((a) => push(`area-${a.id}`, a.titleHi, a.titleEn, a.plain));
  if (!isHidden('body-chart')) push('body', 'शरीर और कुंडली का मेल', 'Body and chart', all.body.plain);
  if (!isHidden('behaviour-hub')) push('nature', 'आपका स्वभाव', 'Your nature', computeNatalBehaviourProfile(kundali).plain);
  if (!isHidden('graha-power')) push('power', 'आपकी ताकत और कमज़ोरी', 'Strength and weakness', calculateKundaliGrahaPowerReport(kundali).plain);
  push('dasha', 'अभी का दौर', 'Your current phase', buildComprehensiveDashaAnalysis(dasha, kundali).plain);
  push('year', `साल ${date.getFullYear()}`, `Year ${date.getFullYear()}`, calculateVarshaphal(kundali, date.getFullYear(), kundali.city, date).plain);
  turning
    .filter((t) => t.status !== 'past')
    .slice(0, 1)
    .forEach((t) => push(`event-${t.id}`, `${t.status === 'active' ? 'अभी का' : 'आगे का'} बदलाव (${t.startAge} से ${t.endAge} साल)`, `${t.status === 'active' ? 'Current' : 'Coming'} change (age ${t.startAge}–${t.endAge})`, t.plain));
  yogasReport.activeAuspicious.slice(0, 2).forEach((y) => push(`yoga-${y.id}`, `अच्छी बात: ${y.nameHi}`, `Good point: ${y.nameHi}`, y.plain));
  doshReport.items
    .filter((d) => d.present)
    .sort((a, b) => b.severityScore - a.severityScore)
    .slice(0, 3)
    .forEach((d) => push(`dosh-${d.id}`, `ध्यान रखें: ${d.nameHi}`, `Take care: ${d.nameHi}`, d.plain));
  return items;
}

export const PLAIN_TONE_HEX: Record<PlainTone, string> = { good: '#1B6B46', mixed: '#B45309', care: '#9F2B2B' };

const SANS = '"Anek Devanagari Variable", sans-serif';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const word of text.split(/\s+/)) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && ctx.measureText(next).width > maxW) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function layoutBox(ctx: CanvasRenderingContext2D, item: PlainReportItem, w: number, size: number, isEn: boolean) {
  const r = item.reading;
  const inner = w - 48;
  ctx.font = `400 ${size}px ${SANS}`;
  const meaning = wrap(ctx, isEn ? r.meaningEn : r.meaningHi, inner);
  const row = (label: string, text: string) => (text ? wrap(ctx, label + text, inner) : []);
  const effect = row(isEn ? 'Result: ' : 'फल: ', isEn ? r.effectEn : r.effectHi);
  const action = row(isEn ? 'What to do: ' : 'क्या करें: ', isEn ? r.actionEn : r.actionHi);
  const lh = Math.round(size * 1.5);
  const gap = Math.round(size * 0.35);
  const h = 22 + Math.round(size * 1.75) + (meaning.length + effect.length + action.length) * lh + gap * 2 + 12;
  return { meaning, effect, action, lh, gap, h };
}

/** Two-column grid; the text shrinks only as far as needed to fit. Returns the bottom edge. */
export function drawPlainItemGrid(
  ctx: CanvasRenderingContext2D,
  items: readonly PlainReportItem[],
  box: { x: number; y: number; w: number; bottom: number },
  isEn = false
): number {
  const colGap = 24;
  const rowGap = 20;
  const colW = (box.w - colGap) / 2;
  let size = 26;
  let boxes = items.map((it) => layoutBox(ctx, it, colW, size, isEn));
  const total = () => {
    let sum = 0;
    for (let i = 0; i < boxes.length; i += 2) sum += Math.max(boxes[i].h, boxes[i + 1]?.h ?? 0) + rowGap;
    return sum;
  };
  while (size > 15 && box.y + total() > box.bottom) {
    size -= 1;
    boxes = items.map((it) => layoutBox(ctx, it, colW, size, isEn));
  }

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  let y = box.y;
  for (let i = 0; i < items.length; i += 2) {
    const rowH = Math.max(boxes[i].h, boxes[i + 1]?.h ?? 0);
    for (let c = 0; c < 2 && i + c < items.length; c++) {
      const it = items[i + c];
      const b = boxes[i + c];
      const x = box.x + c * (colW + colGap);
      const tone = PLAIN_TONE_HEX[it.reading.tone];
      roundRect(ctx, x, y, colW, rowH, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#D4C5B3';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = tone;
      ctx.fillRect(x, y + 10, 6, rowH - 20);
      let ty = y + 20;
      ctx.font = `700 ${size + 2}px ${SANS}`;
      ctx.fillText(isEn ? it.titleEn : it.titleHi, x + 26, ty);
      ty += Math.round(size * 1.75);
      ctx.font = `400 ${size}px ${SANS}`;
      for (const [lines, color] of [[b.meaning, '#1C1814'], [b.effect, '#352F29'], [b.action, tone]] as const) {
        ctx.fillStyle = color;
        for (const line of lines) {
          ctx.fillText(line, x + 26, ty);
          ty += b.lh;
        }
        if (lines.length) ty += b.gap;
      }
    }
    y += rowH + rowGap;
  }
  ctx.restore();
  return y - rowGap;
}

/** शेयर कार्ड के नीचे की पट्टी: मतलब और क्या करें। Returns the strip height. */
export function drawPlainStrip(
  ctx: CanvasRenderingContext2D,
  reading: PlainReading,
  box: { x: number; w: number; bottom: number },
  isEn = false,
  draw = true
): number {
  const size = 27;
  const lh = 41;
  const inner = box.w - 64;
  ctx.save();
  ctx.font = `400 ${size}px ${SANS}`;
  const meaning = wrap(ctx, isEn ? reading.meaningEn : reading.meaningHi, inner);
  // दो ही हिस्से की जगह है: सलाह न हो तो फल
  const second = reading.actionHi ? [isEn ? 'What to do: ' : 'क्या करें: ', isEn ? reading.actionEn : reading.actionHi] : [isEn ? 'Result: ' : 'फल: ', isEn ? reading.effectEn : reading.effectHi];
  const action = second[1] ? wrap(ctx, second.join(''), inner) : [];
  const h = 24 + 42 + (meaning.length + action.length) * lh + 18;
  if (draw) {
    const y = box.bottom - h;
    const tone = PLAIN_TONE_HEX[reading.tone];
    roundRect(ctx, box.x, y, box.w, h, 16);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.strokeStyle = tone;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = tone;
    ctx.font = `700 25px ${SANS}`;
    ctx.fillText(isEn ? 'In simple words' : 'आसान भाषा में', box.x + 32, y + 22);
    ctx.font = `400 ${size}px ${SANS}`;
    ctx.fillStyle = '#1C1814';
    let ty = y + 64;
    for (const line of meaning) {
      ctx.fillText(line, box.x + 32, ty);
      ty += lh;
    }
    ctx.fillStyle = tone;
    for (const line of action) {
      ctx.fillText(line, box.x + 32, ty);
      ty += lh;
    }
  }
  ctx.restore();
  return h;
}
