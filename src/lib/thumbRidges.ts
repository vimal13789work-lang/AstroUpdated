/**
 * अंगूठे की छाप का पैटर्न, सीधे रिज की दिशा से (DOM की ज़रूरत नहीं)।
 *
 * नियम वही हैं जो फ़िंगरप्रिंट विज्ञान में चलते हैं: दो कोर = चक्र, एक कोर + एक डेल्टा = शंख (या खड़ा तंबू),
 * कोई कोर नहीं = सीप/चाप। रिज साफ़ न दिखें तो `visible` false आता है और पैटर्न का दावा नहीं किया जाता।
 */
export type RidgePattern = 'chakra' | 'shankh' | 'seep' | 'dhwaj';

export interface RidgePoint {
  type: 'core' | 'delta';
  x: number;
  y: number;
}

export interface ThumbRidgeReading {
  visible: boolean;
  /** कितने हिस्से में लगातार रिज दिखीं, 0..1 */
  visibleRatio: number;
  pattern: RidgePattern;
  confidence: number; // 0..100
  opens: 'left' | 'right' | 'none';
  doubleCore: boolean;
  points: RidgePoint[];
}

const BLOCK = 8;

/** gray: उजाले का मान, mask: 1 = अंगूठा/छाप */
export function readThumbRidges(gray: Float32Array, mask: Uint8Array, w: number, h: number): ThumbRidgeReading {
  const cols = Math.floor(w / BLOCK);
  const rows = Math.floor(h / BLOCK);
  const none: ThumbRidgeReading = { visible: false, visibleRatio: 0, pattern: 'seep', confidence: 0, opens: 'none', doubleCore: false, points: [] };
  if (cols < 12 || rows < 12) return none;

  // बड़े उजाले-अँधेरे को हटाकर सिर्फ़ बारीक बनावट
  const flat = new Float32Array(w * h);
  const R = 6;
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += gray[y * w + x];
      integral[(y + 1) * (w + 1) + x + 1] = integral[y * (w + 1) + x + 1] + row;
    }
  }
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - R);
    const y1 = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - R);
      const x1 = Math.min(w, x + R + 1);
      const sum = integral[y1 * (w + 1) + x1] - integral[y0 * (w + 1) + x1] - integral[y1 * (w + 1) + x0] + integral[y0 * (w + 1) + x0];
      flat[y * w + x] = gray[y * w + x] - sum / ((y1 - y0) * (x1 - x0));
    }
  }

  // हर खाने की रिज-दिशा (दुगुने कोण में) और भरोसा
  const n = cols * rows;
  const inside = new Uint8Array(n);
  let c2 = new Float32Array(n);
  let s2 = new Float32Array(n);
  const theta = new Float32Array(n);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let vx = 0;
      let vy = 0;
      let e = 1e-3;
      let fg = 0;
      for (let y = r * BLOCK - 4; y < (r + 1) * BLOCK + 4; y++) {
        for (let x = c * BLOCK - 4; x < (c + 1) * BLOCK + 4; x++) {
          if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
          const i = y * w + x;
          if (!mask[i]) continue;
          fg++;
          const gx = flat[i + 1] - flat[i - 1];
          const gy = flat[i + w] - flat[i - w];
          vx += gx * gx - gy * gy;
          vy += 2 * gx * gy;
          e += gx * gx + gy * gy;
        }
      }
      const k = r * cols + c;
      inside[k] = fg >= 250 ? 1 : 0;
      // ढाल की दिशा से रिज 90° पर: दुगुना कोण उलट जाता है
      c2[k] = inside[k] ? -vx / e : 0;
      s2[k] = inside[k] ? -vy / e : 0;
      theta[k] = 0.5 * Math.atan2(s2[k], c2[k]);
    }
  }
  // किनारे का एक घेरा छोड़ें: वहाँ त्वचा का किनारा रिज जैसा दिखता है
  const core = inside.slice();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = r * cols + c;
      if (r === 0 || c === 0 || r === rows - 1 || c === cols - 1 || !inside[k - 1] || !inside[k + 1] || !inside[k - cols] || !inside[k + cols]) core[k] = 0;
    }
  }

  // रिज सच में बराबर दूरी पर दोहराती हैं? (सिर्फ़ झुर्री या छाया नहीं)
  let seen = 0;
  let total = 0;
  const sig = new Float32Array(33);
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      const k = r * cols + c;
      if (!core[k]) continue;
      total++;
      const nx = -Math.sin(theta[k]);
      const ny = Math.cos(theta[k]);
      const cx = (c + 0.5) * BLOCK;
      const cy = (r + 0.5) * BLOCK;
      let mean = 0;
      for (let t = -16; t <= 16; t++) {
        let v = 0;
        for (let q = -5; q <= 5; q++) {
          const x = Math.max(0, Math.min(w - 1, Math.round(cx + nx * t + ny * q)));
          const y = Math.max(0, Math.min(h - 1, Math.round(cy + ny * t - nx * q)));
          v += flat[y * w + x];
        }
        sig[t + 16] = v;
        mean += v / 33;
      }
      let v0 = 1e-3;
      for (let t = 0; t < 33; t++) {
        sig[t] -= mean;
        v0 += sig[t] * sig[t];
      }
      let peak = 0;
      let dip = 1;
      for (let lag = 2; lag <= 14; lag++) {
        let v = 0;
        for (let t = 0; t + lag < 33; t++) v += sig[t] * sig[t + lag];
        v = (v / v0) * (33 / (33 - lag));
        if (v < dip) dip = v;
        else if (dip < -0.25 && v > peak) peak = v;
      }
      if (peak > 0.42) seen++;
    }
  }
  const visibleRatio = total > 0 ? seen / total : 0;
  const visible = total >= 40 && visibleRatio >= 0.45;

  const smooth = () => {
    const nc = new Float32Array(n);
    const ns = new Float32Array(n);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let a = 0;
        let b = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr < 0 || cc < 0 || rr >= rows || cc >= cols) continue;
            const g = (dr === 0 ? 2 : 1) * (dc === 0 ? 2 : 1);
            a += c2[rr * cols + cc] * g;
            b += s2[rr * cols + cc] * g;
          }
        }
        nc[r * cols + c] = a / 16;
        ns[r * cols + c] = b / 16;
      }
    }
    c2 = nc;
    s2 = ns;
  };

  // 2x2 के घेरे पर दिशा कितनी घूमी: +आधा चक्कर = कोर, -आधा = डेल्टा
  const singular = (): { type: 'core' | 'delta'; r: number; c: number }[] => {
    const out: { type: 'core' | 'delta'; r: number; c: number }[] = [];
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const ring = [r * cols + c, r * cols + c + 1, (r + 1) * cols + c + 1, (r + 1) * cols + c];
        if (ring.some((k) => !core[k])) continue;
        let turn = 0;
        for (let i = 0; i < 4; i++) {
          const a = ring[i];
          const b = ring[(i + 1) % 4];
          turn += Math.atan2(c2[a] * s2[b] - s2[a] * c2[b], c2[a] * c2[b] + s2[a] * s2[b]);
        }
        if (turn > 3) out.push({ type: 'core', r: r + 1, c: c + 1 });
        else if (turn < -3) out.push({ type: 'delta', r: r + 1, c: c + 1 });
      }
    }
    // पास-पास के कोर-डेल्टा जोड़े शोर हैं, एक-दूसरे को काट देते हैं
    for (;;) {
      let bi = -1;
      let bj = -1;
      let bd = 3.2;
      out.forEach((p, i) =>
        out.forEach((q, j) => {
          if (p.type === 'core' && q.type === 'delta') {
            const d = Math.hypot(p.r - q.r, p.c - q.c);
            if (d < bd) {
              bd = d;
              bi = i;
              bj = j;
            }
          }
        })
      );
      if (bi < 0) break;
      out.splice(Math.max(bi, bj), 1);
      out.splice(Math.min(bi, bj), 1);
    }
    return out;
  };

  smooth();
  smooth();
  let pts = singular();
  let rounds = 2;
  while (rounds < 9 && (pts.filter((p) => p.type === 'core').length > 2 || pts.filter((p) => p.type === 'delta').length > 2)) {
    smooth();
    rounds++;
    pts = singular();
  }

  const cores = pts.filter((p) => p.type === 'core').slice(0, 2);
  const deltas = pts.filter((p) => p.type === 'delta').slice(0, 2);
  const span = Math.sqrt(core.reduce((a, b) => a + b, 0));

  // कोर के नीचे रिज किस ओर निकलती हैं
  const opening = (at: { r: number; c: number }) => {
    let lean = 0;
    let sum = 0;
    for (let dr = 2; dr <= Math.max(4, span * 0.32); dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const r = at.r + dr;
        const c = at.c + dc;
        if (r >= rows || c < 0 || c >= cols || !core[r * cols + c]) continue;
        const k = r * cols + c;
        const mag = Math.hypot(c2[k], s2[k]);
        const t = 0.5 * Math.atan2(s2[k], c2[k]); // चित्र में y नीचे: t>0 यानी दाएँ जाते हुए नीचे
        lean += Math.sin(2 * t) * mag;
        sum += mag;
      }
    }
    return sum > 0 ? lean / sum : 0;
  };

  let pattern: RidgePattern;
  let opens: ThumbRidgeReading['opens'] = 'none';
  let doubleCore = false;
  let confidence = 45 + Math.round(visibleRatio * 45);
  if (cores.length >= 2) {
    pattern = 'chakra';
    doubleCore = Math.hypot(cores[0].r - cores[1].r, cores[0].c - cores[1].c) > span * 0.3;
    if (deltas.length === 0) confidence -= 6;
  } else if (cores.length === 1) {
    const lean = opening(cores[0]);
    const d = deltas[0];
    const straight = d ? Math.abs(d.c - cores[0].c) < span * 0.13 && d.r > cores[0].r : false;
    if (straight && Math.abs(lean) < 0.45) pattern = 'dhwaj';
    else {
      pattern = 'shankh';
      // डेल्टा जिस ओर हो, शंख उसकी उल्टी ओर खुलता है
      const bySide = d && Math.abs(d.c - cores[0].c) >= span * 0.13 ? (d.c > cores[0].c ? 'left' : 'right') : null;
      opens = bySide ?? (lean > 0.12 ? 'right' : lean < -0.12 ? 'left' : 'none');
    }
    if (!d) confidence -= 8;
  } else {
    pattern = 'seep';
    if (deltas.length > 0) confidence -= 12;
  }

  return {
    visible,
    visibleRatio: Number(visibleRatio.toFixed(2)),
    pattern,
    confidence: visible ? Math.max(40, Math.min(94, confidence)) : 0,
    opens,
    doubleCore,
    points: [...cores, ...deltas].map((p) => ({ type: p.type, x: (p.c * BLOCK) / w, y: (p.r * BLOCK) / h })),
  };
}
