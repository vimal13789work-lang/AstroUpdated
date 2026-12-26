import {
  DoshSeverity,
  KundaliData,
  KundaliPlanetPosition,
  RASHI_NAMES_HI,
  calculateKundaliDoshas,
} from './vedicKundali';

export type KundaliExportFormat = 'pdf' | 'png';
export type KundaliExportChartStyle = 'north' | 'south';

// A4 Portrait at ~200 DPI for crisp print & screen viewing
export const PAGE_W = 1654;
export const PAGE_H = 2339;
export const MARGIN_X = 76;
export const CONTENT_W = PAGE_W - MARGIN_X * 2;

export const FONT_DISPLAY = '"Tiro Devanagari Hindi", "Anek Devanagari Variable", serif';
export const FONT_SANS = '"Anek Devanagari Variable", sans-serif';
export const FONT_MONO = '"IBM Plex Mono", monospace';

// Authentic North Indian diamond geometry scaled to unit 0..400 box
const NORTH_HOUSES: {
  house: number;
  points: [number, number][];
  rashiPos: [number, number];
  planetCenter: [number, number];
}[] = [
  { house: 1, points: [[200, 0], [300, 100], [200, 200], [100, 100]], rashiPos: [200, 176], planetCenter: [200, 96] },
  { house: 2, points: [[0, 0], [200, 0], [100, 100]], rashiPos: [100, 82], planetCenter: [100, 38] },
  { house: 3, points: [[0, 0], [100, 100], [0, 200]], rashiPos: [78, 104], planetCenter: [36, 102] },
  { house: 4, points: [[100, 100], [200, 200], [100, 300], [0, 200]], rashiPos: [176, 204], planetCenter: [96, 200] },
  { house: 5, points: [[0, 200], [100, 300], [0, 400]], rashiPos: [78, 304], planetCenter: [36, 302] },
  { house: 6, points: [[0, 400], [100, 300], [200, 400]], rashiPos: [100, 326], planetCenter: [100, 366] },
  { house: 7, points: [[200, 200], [300, 300], [200, 400], [100, 300]], rashiPos: [200, 228], planetCenter: [200, 304] },
  { house: 8, points: [[200, 400], [300, 300], [400, 400]], rashiPos: [300, 326], planetCenter: [300, 366] },
  { house: 9, points: [[400, 200], [400, 400], [300, 300]], rashiPos: [322, 304], planetCenter: [364, 302] },
  { house: 10, points: [[300, 100], [400, 200], [300, 300], [200, 200]], rashiPos: [224, 204], planetCenter: [304, 200] },
  { house: 11, points: [[400, 0], [400, 200], [300, 100]], rashiPos: [322, 104], planetCenter: [364, 102] },
  { house: 12, points: [[200, 0], [400, 0], [300, 100]], rashiPos: [300, 82], planetCenter: [300, 38] },
];

const SOUTH_CELLS: { rashiIndex: number; col: number; row: number }[] = [
  { rashiIndex: 11, col: 0, row: 0 },
  { rashiIndex: 0, col: 1, row: 0 },
  { rashiIndex: 1, col: 2, row: 0 },
  { rashiIndex: 2, col: 3, row: 0 },
  { rashiIndex: 3, col: 3, row: 1 },
  { rashiIndex: 4, col: 3, row: 2 },
  { rashiIndex: 5, col: 3, row: 3 },
  { rashiIndex: 6, col: 2, row: 3 },
  { rashiIndex: 7, col: 1, row: 3 },
  { rashiIndex: 8, col: 0, row: 3 },
  { rashiIndex: 9, col: 0, row: 2 },
  { rashiIndex: 10, col: 0, row: 1 },
];

function formatTag(p: KundaliPlanetPosition): string {
  const retro = p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' ? '(व)' : '';
  const mark = p.dignity === 'exalted' ? '↑' : p.dignity === 'debilitated' ? '↓' : '';
  return `${p.shortHi}${retro}${mark}`;
}

function splitTags(planets: KundaliPlanetPosition[], perRow = 2): string[] {
  const tags = planets.map(formatTag);
  const out: string[] = [];
  for (let i = 0; i < tags.length; i += perRow) {
    out.push(tags.slice(i, i + perRow).join(' '));
  }
  return out;
}

export function drawRoundedRect(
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

export function drawWrappedText(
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

  // Ellipsize last line if text was truncated
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    let last = lines[maxLines - 1];
    while (last.length > 4 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = `${last.trim()}…`;
  }

  lines.forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight);
  });

  return y + lines.length * lineHeight;
}

export function drawNorthIndianChart(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  size: number,
  houses: {
    houseNumber: number;
    rashiNumber: number;
    planets: KundaliPlanetPosition[];
  }[],
  topLabel: string
) {
  const scale = size / 400;

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#B8A992';
  ctx.lineWidth = 2.2;
  ctx.fillRect(originX, originY, size, size);
  ctx.strokeRect(originX, originY, size, size);

  for (const poly of NORTH_HOUSES) {
    const hObj = houses[poly.house - 1];
    ctx.beginPath();
    poly.points.forEach(([px, py], i) => {
      const sx = originX + px * scale;
      const sy = originY + py * scale;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.closePath();
    ctx.fillStyle = poly.house === 1 ? '#FBF5F0' : '#FAF8F4';
    ctx.fill();
    ctx.strokeStyle = '#C8BCA8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (poly.house === 1) {
      ctx.fillStyle = '#B83B1D';
      ctx.font = `600 ${Math.round(13 * scale)}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(topLabel, originX + 200 * scale, originY + 30 * scale);
    }

    // Rashi number
    ctx.fillStyle = poly.house === 1 ? '#B83B1D' : '#7A6F62';
    ctx.font = `600 ${Math.round(13 * scale)}px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      String(hObj.rashiNumber),
      originX + poly.rashiPos[0] * scale,
      originY + poly.rashiPos[1] * scale
    );

    // Planets
    const isDiamond = poly.house === 1 || poly.house === 4 || poly.house === 7 || poly.house === 10;
    const rows = splitTags(hObj.planets, isDiamond ? 3 : 2);
    const rowGap = 18 * scale;
    const startY = originY + poly.planetCenter[1] * scale - ((rows.length - 1) * rowGap) / 2;
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 ${Math.round(13.5 * scale)}px ${FONT_SANS}`;
    rows.forEach((rStr, idx) => {
      ctx.fillText(rStr, originX + poly.planetCenter[0] * scale, startY + idx * rowGap);
    });
  }

  ctx.restore();
}

export function drawSouthIndianChart(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  size: number,
  houses: {
    houseNumber: number;
    rashiIndex: number;
    planets: KundaliPlanetPosition[];
  }[],
  centerTitle: string,
  centerSub: string
) {
  const cell = size / 4;

  ctx.save();
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(originX, originY, size, size);

  // Center 2x2 box
  ctx.fillStyle = '#F3EFE7';
  ctx.fillRect(originX + cell, originY + cell, cell * 2, cell * 2);
  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(originX + cell, originY + cell, cell * 2, cell * 2);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 18px ${FONT_SANS}`;
  ctx.fillText(centerTitle, originX + size / 2, originY + size / 2 - 14);
  ctx.fillStyle = '#1C1814';
  ctx.font = `600 16px ${FONT_SANS}`;
  ctx.fillText(centerSub, originX + size / 2, originY + size / 2 + 16);

  for (const sc of SOUTH_CELLS) {
    const matched = houses.find((h) => h.rashiIndex === sc.rashiIndex);
    if (!matched) continue;
    const x = originX + sc.col * cell;
    const y = originY + sc.row * cell;
    const isLagna = matched.houseNumber === 1;

    ctx.fillStyle = isLagna ? '#FBF5F0' : '#FAF8F4';
    ctx.fillRect(x, y, cell, cell);
    ctx.strokeStyle = '#C8BCA8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, cell, cell);

    if (isLagna) {
      ctx.beginPath();
      ctx.moveTo(x, y + 22);
      ctx.lineTo(x + 22, y);
      ctx.strokeStyle = '#B83B1D';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isLagna ? '#B83B1D' : '#7A6F62';
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.fillText(RASHI_NAMES_HI[sc.rashiIndex], x + 8, y + 8);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#7A6F62';
    ctx.font = `500 11px ${FONT_MONO}`;
    ctx.fillText(`भा.${matched.houseNumber}`, x + cell - 8, y + 8);

    const rows = splitTags(matched.planets, 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 14.5px ${FONT_SANS}`;
    rows.forEach((rStr, i) => {
      ctx.fillText(rStr, x + cell / 2, y + cell * 0.5 + i * 20);
    });
  }

  ctx.strokeStyle = '#B8A992';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(originX, originY, size, size);
  ctx.restore();
}

export function getSeverityColorHex(severity: DoshSeverity): string {
  if (severity === 'none') return '#1B6B46';
  if (severity === 'mild') return '#B57B1B';
  if (severity === 'moderate') return '#C96A22';
  return '#9F2B2B';
}

export function getDignityColorHex(dignity: KundaliPlanetPosition['dignity']): string {
  if (dignity === 'exalted' || dignity === 'own') return '#1B6B46';
  if (dignity === 'debilitated' || dignity === 'enemy') return '#9F2B2B';
  return '#645B50';
}

async function renderKundaliReportCanvas(
  kundali: KundaliData,
  chartStyle: KundaliExportChartStyle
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

  const doshReport = calculateKundaliDoshas(kundali);

  // 1. Archival Ivory Background & Double Page Border
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  ctx.strokeStyle = '#C8BCA8';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(32, 32, PAGE_W - 64, PAGE_H - 64);
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 42, PAGE_W - 84, PAGE_H - 84);

  // 2. Editorial Masthead Header
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 18px ${FONT_SANS}`;
  ctx.fillText('सूर्य पंचांग · वैदिक जन्म पत्रिका एवं ग्रह विश्लेषण', MARGIN_X, 68);

  ctx.fillStyle = '#1C1814';
  ctx.font = `400 42px ${FONT_DISPLAY}`;
  const headerTitle = kundali.name
    ? `${kundali.name} — जन्म कुंडली रिपोर्ट`
    : 'जन्म कुंडली विश्लेषण रिपोर्ट';
  ctx.fillText(headerTitle, MARGIN_X, 102);

  // Right-aligned Birth Details
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1C1814';
  ctx.font = `600 19px ${FONT_MONO}`;
  ctx.fillText(
    `${kundali.birthDateStr}  |  ${kundali.birthTimeStr}`,
    PAGE_W - MARGIN_X,
    76
  );
  ctx.fillStyle = '#645B50';
  ctx.font = `500 18px ${FONT_SANS}`;
  ctx.fillText(
    `स्थान: ${kundali.city.nameHi} (${kundali.city.stateHi})`,
    PAGE_W - MARGIN_X,
    108
  );
  ctx.font = `500 16px ${FONT_SANS}`;
  ctx.fillText(
    `लाहिड़ी अयनांश: ${kundali.ayanamsaFormatted}`,
    PAGE_W - MARGIN_X,
    138
  );

  // Header divider
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, 178);
  ctx.lineTo(PAGE_W - MARGIN_X, 178);
  ctx.strokeStyle = '#D8CFC0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 3. 4-Column Avakahada Summary Strip
  const stripY = 198;
  const stripH = 114;
  drawRoundedRect(ctx, MARGIN_X, stripY, CONTENT_W, stripH, 10);
  ctx.fillStyle = '#F3EFE7';
  ctx.fill();
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const summaryCols = [
    {
      label: `लग्न राशि · लग्नेश ${kundali.avakahada.lagnaLordHi}`,
      value: `${kundali.lagnaRashiNameHi} लग्न`,
      sub: `अंश ${kundali.avakahada.lagnaDegreeFormatted} · ${kundali.lagnaNakshatraHi}`,
    },
    {
      label: `जन्म राशि (चन्द्र) · स्वामी ${kundali.avakahada.janmaRashiLordHi}`,
      value: `${kundali.avakahada.janmaRashiHi} राशि`,
      sub: `${kundali.avakahada.tattvaHi} · ${kundali.avakahada.payaHi}`,
    },
    {
      label: `जन्म नक्षत्र · चरण ${kundali.avakahada.janmaPada}`,
      value: kundali.avakahada.janmaNakshatraHi,
      sub: `नामाक्षर: “${kundali.avakahada.nameSyllableHi}” · ${kundali.avakahada.ganaHi}`,
    },
    {
      label: 'अवकाहड़ा व दोष सार',
      value: `${kundali.avakahada.nadiHi} · ${kundali.avakahada.varnaHi}`,
      sub: `सक्रिय दोष: ${doshReport.presentCount} / ${doshReport.items.length}`,
    },
  ];

  const colW = CONTENT_W / 4;
  summaryCols.forEach((col, i) => {
    const cx = MARGIN_X + i * colW + 22;
    if (i > 0) {
      ctx.beginPath();
      ctx.moveTo(MARGIN_X + i * colW, stripY + 18);
      ctx.lineTo(MARGIN_X + i * colW, stripY + stripH - 18);
      ctx.strokeStyle = '#DFD7C8';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#645B50';
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillText(col.label, cx, stripY + 18);

    ctx.fillStyle = '#1C1814';
    ctx.font = `400 25px ${FONT_DISPLAY}`;
    ctx.fillText(col.value, cx, stripY + 44);

    ctx.fillStyle = '#645B50';
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillText(col.sub, cx, stripY + 80);
  });

  // 4. Dual Birth Charts Section (Lagna D1 & Navamsha D9)
  const chartsTopY = 342;
  const chartBoxSize = 448;
  const leftChartX = MARGIN_X + 122;
  const rightChartX = PAGE_W - MARGIN_X - 122 - chartBoxSize;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1C1814';
  ctx.font = `600 21px ${FONT_SANS}`;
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

  const svgY = chartsTopY + 34;
  if (chartStyle === 'north') {
    drawNorthIndianChart(ctx, leftChartX, svgY, chartBoxSize, kundali.houses, 'लग्न');
    drawNorthIndianChart(ctx, rightChartX, svgY, chartBoxSize, kundali.navamshaHouses, 'नवांश');
  } else {
    drawSouthIndianChart(
      ctx,
      leftChartX,
      svgY,
      chartBoxSize,
      kundali.houses,
      'लग्न कुंडली (D1)',
      `${kundali.lagnaRashiNameHi} लग्न`
    );
    drawSouthIndianChart(
      ctx,
      rightChartX,
      svgY,
      chartBoxSize,
      kundali.navamshaHouses,
      'नवांश कुंडली (D9)',
      `${kundali.navamshaLagnaRashiNameHi} नवांश`
    );
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#645B50';
  ctx.font = `500 14px ${FONT_SANS}`;
  ctx.fillText(
    'संकेत: सू=सूर्य, चं=चन्द्र, मं=मंगल, बु=बुध, गु=बृहस्पति, शु=शुक्र, श=शनि, रा=राहु, के=केतु  ·  (व) वक्री  ·  ↑ उच्च  ·  ↓ नीच',
    PAGE_W / 2,
    svgY + chartBoxSize + 18
  );

  // 5. Navagraha Planetary Positions Table
  const tableTitleY = svgY + chartBoxSize + 58;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText('01. ग्रह स्पष्ट एवं नक्षत्र विवरण', MARGIN_X, tableTitleY);

  ctx.fillStyle = '#1C1814';
  ctx.font = `400 28px ${FONT_DISPLAY}`;
  ctx.fillText('नवग्रह स्थिति तालिका', MARGIN_X, tableTitleY + 24);

  const tableY = tableTitleY + 66;
  const rowH = 42;
  const headerH = 44;
  const totalTableH = headerH + rowH * 10;

  drawRoundedRect(ctx, MARGIN_X, tableY, CONTENT_W, totalTableH, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Header band
  ctx.fillStyle = '#F3EFE7';
  ctx.fillRect(MARGIN_X + 1, tableY + 1, CONTENT_W - 2, headerH - 1);

  const colOffsets = [20, 230, 415, 625, 760, 1060, 1250];
  const headers = ['ग्रह', 'राशि', 'अंश (निरयण)', 'भाव', 'नक्षत्र (चरण)', 'नवांश (D9)', 'बल / स्थिति'];

  ctx.fillStyle = '#645B50';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  headers.forEach((h, i) => {
    ctx.fillText(h, MARGIN_X + colOffsets[i], tableY + headerH / 2);
  });

  // Table rows: Lagna + 9 planets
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
    ctx.font = `500 15.5px ${FONT_SANS}`;
    ctx.fillText(row.rashi, MARGIN_X + colOffsets[1], midY);

    ctx.font = `500 15px ${FONT_MONO}`;
    ctx.fillText(row.deg, MARGIN_X + colOffsets[2], midY);

    ctx.font = `500 15px ${FONT_SANS}`;
    ctx.fillText(row.house, MARGIN_X + colOffsets[3], midY);

    ctx.fillStyle = '#645B50';
    ctx.fillText(row.nak, MARGIN_X + colOffsets[4], midY);
    ctx.fillText(row.d9, MARGIN_X + colOffsets[5], midY);

    ctx.fillStyle = row.statusColor;
    ctx.font = `600 14.5px ${FONT_SANS}`;
    ctx.fillText(row.status, MARGIN_X + colOffsets[6], midY);
  });

  // 6. Kundali Dosh Analysis Section (6 Classical Checks in 2×3 Grid)
  const doshTitleY = tableY + totalTableH + 40;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B83B1D';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText('02. मंगल, कालसर्प, पितृ व ग्रह दोष परीक्षण', MARGIN_X, doshTitleY);

  ctx.fillStyle = '#1C1814';
  ctx.font = `400 28px ${FONT_DISPLAY}`;
  ctx.fillText('कुंडली दोष विश्लेषण', MARGIN_X, doshTitleY + 24);

  ctx.textAlign = 'right';
  ctx.fillStyle = getSeverityColorHex(doshReport.highestSeverity);
  ctx.font = `600 16px ${FONT_SANS}`;
  ctx.fillText(
    `${doshReport.overallStatusHi}  ·  पाए गए: ${doshReport.presentCount} / ${doshReport.items.length}`,
    PAGE_W - MARGIN_X,
    doshTitleY + 32
  );

  const cardsTopY = doshTitleY + 68;
  const cardGapX = 24;
  const cardGapY = 18;
  const cardW = (CONTENT_W - cardGapX) / 2;
  const cardH = 166;

  doshReport.items.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = MARGIN_X + col * (cardW + cardGapX);
    const cy = cardsTopY + row * (cardH + cardGapY);
    const sevColor = getSeverityColorHex(item.severity);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 8);
    ctx.fillStyle = item.present ? '#FFFFFF' : '#F6F3EC';
    ctx.fill();
    ctx.strokeStyle = item.present ? '#D9C5B2' : '#E4DDD1';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Card Title
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#1C1814';
    ctx.font = `600 18px ${FONT_SANS}`;
    ctx.fillText(item.nameHi, cx + 18, cy + 16);

    // Visual Severity Indicator (3 Bars + Explicit Text Label)
    ctx.textAlign = 'right';
    ctx.fillStyle = sevColor;
    ctx.font = `600 14px ${FONT_SANS}`;
    ctx.fillText(item.severityLabelHi, cx + cardW - 18, cy + 18);

    if (item.present) {
      const labelW = ctx.measureText(item.severityLabelHi).width;
      const barStartX = cx + cardW - 18 - labelW - 58;
      for (let b = 0; b < 3; b++) {
        ctx.fillStyle = b < item.severityScore ? sevColor : '#E4DDD1';
        ctx.fillRect(barStartX + b * 17, cy + 21, 13, 8);
      }
    }

    // Trigger Detail
    ctx.textAlign = 'left';
    ctx.fillStyle = item.present ? sevColor : '#645B50';
    ctx.font = `500 13.5px ${FONT_SANS}`;
    const subLine = item.subtypeHi ? `${item.subtypeHi} · ${item.triggerDetailHi}` : item.triggerDetailHi;
    drawWrappedText(ctx, subLine, cx + 18, cy + 44, cardW - 36, 18, 1);

    // Brief Hindi Explanation
    ctx.fillStyle = '#1C1814';
    ctx.font = `400 14.5px ${FONT_SANS}`;
    drawWrappedText(ctx, item.explanationHi, cx + 18, cy + 70, cardW - 36, 21, 2);

    // Remedy line
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy + 122);
    ctx.lineTo(cx + cardW - 18, cy + 122);
    ctx.strokeStyle = '#ECE5D8';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#645B50';
    ctx.font = `500 13.5px ${FONT_SANS}`;
    drawWrappedText(
      ctx,
      `${item.present ? 'उपाय: ' : 'सुझाव: '}${item.remedyHi}`,
      cx + 18,
      cy + 130,
      cardW - 36,
      18,
      1
    );
  });

  // 7. Active Shubh Yogas Ribbon
  const activeYogas = kundali.yogasAndChecks.filter((y) => y.present);
  const yogaY = cardsTopY + 3 * cardH + 2 * cardGapY + 20;
  drawRoundedRect(ctx, MARGIN_X, yogaY, CONTENT_W, 56, 8);
  ctx.fillStyle = '#F3EFE7';
  ctx.fill();
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1B6B46';
  ctx.font = `600 15.5px ${FONT_SANS}`;
  const yogaPrefix = 'प्रमुख सक्रिय शुभ योग: ';
  ctx.fillText(yogaPrefix, MARGIN_X + 20, yogaY + 28);
  const prefixW = ctx.measureText(yogaPrefix).width;

  ctx.fillStyle = '#1C1814';
  ctx.font = `500 15px ${FONT_SANS}`;
  const yogaText =
    activeYogas.length > 0
      ? activeYogas.map((y) => y.nameHi).join('  ·  ')
      : 'सामान्य संतुलित ग्रह योग (परिश्रम एवं विवेक से निरंतर प्रगति)';
  ctx.fillText(yogaText, MARGIN_X + 20 + prefixW, yogaY + 28);

  // 8. Quiet Archival Footer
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
  ctx.font = `500 14px ${FONT_SANS}`;
  ctx.fillText(
    'सूर्य पंचांग — शुद्ध खगोलीय सूर्य-चन्द्र स्थिति एवं लाहिड़ी चित्रपक्ष अयनांश आधारित जन्म पत्रिका',
    MARGIN_X,
    footerY
  );

  ctx.textAlign = 'right';
  const todayStr = new Date().toLocaleDateString('hi-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  ctx.fillText(`निर्मित तिथि: ${todayStr}`, PAGE_W - MARGIN_X, footerY);

  return canvas;
}

// ============================================================================
// PURE ISO 32000-1 MULTI-PAGE A4 PDF ENCODER (EMBEDDED HIGH-DPI JPEG PAGES)
// Preserves 100% crisp Devanagari shaping with zero external dependencies
// ============================================================================

export function base64ToBytes(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export type PdfExportQuality = 'print' | 'compact';

export interface PdfJpegPageInput {
  jpegBytes: Uint8Array;
  width: number;
  height: number;
}

export interface PdfBuildOptions {
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
  producer?: string;
}

function toPdfAsciiLiteral(value: string): string {
  // Encode ASCII-safe literal string with proper escaping for parentheses and backslashes
  const ascii = value
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();
  return `(${ascii || 'Surya Panchang Vedic Report'})`;
}

function formatPdfCreationDate(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const yr = d.getUTCFullYear();
  const mo = pad(d.getUTCMonth() + 1);
  const dy = pad(d.getUTCDate());
  const hh = pad(d.getUTCHours());
  const mm = pad(d.getUTCMinutes());
  const ss = pad(d.getUTCSeconds());
  return `(D:${yr}${mo}${dy}${hh}${mm}${ss}Z)`;
}

export function resolvePdfJpegQuality(quality: PdfExportQuality = 'print'): number {
  return quality === 'compact' ? 0.78 : 0.94;
}

export function buildMultiPageA4PdfBytes(
  pages: PdfJpegPageInput[],
  options: PdfBuildOptions = {},
  onProgress?: (pct: number, label: string) => void
): Uint8Array {
  if (pages.length === 0) {
    throw new Error('PDF निर्माण हेतु कम से कम एक पृष्ठ आवश्यक है।');
  }

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let byteOffset = 0;

  const pushStr = (s: string) => {
    const encoded = encoder.encode(s);
    chunks.push(encoded);
    byteOffset += encoded.length;
  };

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  // A4 dimensions in PDF points (72 pt/in)
  const ptW = '595.28';
  const ptH = '841.89';

  pushStr('%PDF-1.4\n');

  const offsets: number[] = [0]; // index 0 unused

  // Obj 1: Catalog
  offsets.push(byteOffset);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages dictionary referencing every page object (3, 6, 9, ...)
  const kidRefs = pages.map((_, idx) => `${3 + idx * 3} 0 R`).join(' ');
  offsets.push(byteOffset);
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${kidRefs}] /Count ${pages.length} >>\nendobj\n`);

  // For each page: Page obj, Content Stream obj, Image XObject obj
  pages.forEach((page, idx) => {
    const pageObjId = 3 + idx * 3;
    const contentObjId = 4 + idx * 3;
    const imageObjId = 5 + idx * 3;
    const imgName = `Im${idx}`;

    // Page object
    offsets.push(byteOffset);
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /${imgName} ${imageObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    // Content stream placing full-bleed A4 image
    const contentStream = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/${imgName} Do\nQ\n`;
    offsets.push(byteOffset);
    pushStr(
      `${contentObjId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
    );

    // Embedded JPEG Image XObject
    offsets.push(byteOffset);
    pushStr(
      `${imageObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(page.jpegBytes);
    pushStr('\nendstream\nendobj\n');

    if (onProgress) {
      const pct = Math.min(92, Math.round(((idx + 1) / pages.length) * 90));
      onProgress(pct, `Packing page ${idx + 1}/${pages.length}`);
    }
  });

  // Final Object: ISO 32000-1 Document Information Dictionary (/Info)
  const infoObjId = 3 + pages.length * 3;
  offsets.push(byteOffset);
  const titleLiteral = toPdfAsciiLiteral(options.title ?? 'Vedic Janam Kundali & Panchang Report');
  const authorLiteral = toPdfAsciiLiteral(options.author ?? 'Surya Panchang Jyotish Engine');
  const subjectLiteral = toPdfAsciiLiteral(
    options.subject ?? 'Lahiri Chitrapaksha Sidereal Ephemeris & Astrological Dossier'
  );
  const creatorLiteral = toPdfAsciiLiteral(options.creator ?? 'Surya Panchang High-Precision Ephemeris');
  const producerLiteral = toPdfAsciiLiteral(options.producer ?? 'Surya Panchang ISO-32000 PDF Writer v2');
  const creationDateLiteral = formatPdfCreationDate();
  pushStr(
    `${infoObjId} 0 obj\n<< /Title ${titleLiteral} /Author ${authorLiteral} /Subject ${subjectLiteral} /Creator ${creatorLiteral} /Producer ${producerLiteral} /CreationDate ${creationDateLiteral} >>\nendobj\n`
  );

  // Cross-reference table
  const xrefOffset = byteOffset;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info ${infoObjId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const out = new Uint8Array(byteOffset);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  onProgress?.(100, 'PDF ready');
  return out;
}

export function buildMultiPageA4Pdf(
  pages: PdfJpegPageInput[],
  options: PdfBuildOptions = {}
): Blob {
  const bytes = buildMultiPageA4PdfBytes(pages, options);
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return new Blob([buffer], { type: 'application/pdf' });
}

function buildSinglePageA4Pdf(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number,
  options?: PdfBuildOptions
): Blob {
  return buildMultiPageA4Pdf([{ jpegBytes, width: imgWidth, height: imgHeight }], options);
}

export function triggerFileDownload(blob: Blob, filename: string) {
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

function buildSafeFilename(kundali: KundaliData, ext: KundaliExportFormat): string {
  const cleanName = kundali.name
    .trim()
    .replace(/[^\w\u0900-\u097F-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const prefix = cleanName ? `kundali-${cleanName}` : 'surya-panchang-kundali';
  return `${prefix}-${kundali.birthDateStr}.${ext}`;
}

export async function downloadKundaliReport(
  kundali: KundaliData,
  format: KundaliExportFormat,
  chartStyle: KundaliExportChartStyle,
  quality: PdfExportQuality = 'print'
): Promise<void> {
  const canvas = await renderKundaliReportCanvas(kundali, chartStyle);
  const filename = buildSafeFilename(kundali, format);

  if (format === 'png') {
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('PNG छवि बनाने में त्रुटि आई।'))),
        'image/png'
      );
    });
    triggerFileDownload(blob, filename);
    return;
  }

  // Quality-controlled JPEG embedded into ISO-32000 A4 PDF with metadata catalog
  const dataUrl = canvas.toDataURL('image/jpeg', resolvePdfJpegQuality(quality));
  const base64 = dataUrl.split(',')[1];
  if (!base64) {
    throw new Error('PDF डेटा तैयार करने में त्रुटि आई।');
  }
  const jpegBytes = base64ToBytes(base64);
  const pdfBlob = buildSinglePageA4Pdf(jpegBytes, canvas.width, canvas.height, {
    title: `Janam Kundali - ${kundali.birthDateStr}`,
    subject: `Sidereal Natal Chart (${kundali.city.nameEn || kundali.city.id})`,
  });
  triggerFileDownload(pdfBlob, filename);
}
