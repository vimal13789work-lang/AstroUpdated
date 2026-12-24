/**
 * गोचर, सही अंश पर: ग्रह जन्म के ग्रह या लग्न के कितने पास है।
 * सिर्फ़ राशि देखने पर 1° और 29° की दूरी एक जैसी लगती है; असर अंश के पास आने पर बढ़ता है।
 */
import type { KundaliData, PlanetKey } from './vedicKundali';

export interface DegreeHit {
  mover: PlanetKey;
  target: PlanetKey | 'lagna';
  /** 1 = साथ, बाकी = कितनेवीं दृष्टि */
  aspect: number;
  orb: number;
  /** +अच्छा, -सावधानी */
  effect: number;
  noteHi: string;
  noteEn: string;
}

const HI: Record<PlanetKey | 'lagna', string> = {
  sun: 'सूर्य', moon: 'चन्द्र', mars: 'मंगल', mercury: 'बुध', jupiter: 'गुरु', venus: 'शुक्र', saturn: 'शनि', rahu: 'राहु', ketu: 'केतु', lagna: 'लग्न',
};
const EN: Record<PlanetKey | 'lagna', string> = {
  sun: 'Sun', moon: 'Moon', mars: 'Mars', mercury: 'Mercury', jupiter: 'Jupiter', venus: 'Venus', saturn: 'Saturn', rahu: 'Rahu', ketu: 'Ketu', lagna: 'Lagna',
};

/** स्वभाव (+शुभ, -पाप) और कितने अंश के भीतर असर गिना जाए; धीमे ग्रह का दायरा छोटा पर असर लंबा */
const MOVER: Record<PlanetKey, { nature: number; reach: number }> = {
  jupiter: { nature: 5, reach: 4 },
  venus: { nature: 3, reach: 4 },
  mercury: { nature: 2, reach: 4 },
  moon: { nature: 1.5, reach: 6 },
  sun: { nature: -1.5, reach: 4 },
  mars: { nature: -3.5, reach: 4 },
  saturn: { nature: -5, reach: 4 },
  rahu: { nature: -3.5, reach: 3 },
  ketu: { nature: -3, reach: 3 },
};
const TARGET: Record<PlanetKey | 'lagna', number> = {
  moon: 1, lagna: 1, sun: 0.8, jupiter: 0.6, venus: 0.6, mercury: 0.6, mars: 0.5, saturn: 0.5, rahu: 0.3, ketu: 0.3,
};
/** पराशरी दृष्टि: साथ, सप्तम, और मंगल/गुरु/शनि की विशेष दृष्टियाँ */
const SPECIAL: Partial<Record<PlanetKey, number[]>> = { mars: [4, 8], jupiter: [5, 9], saturn: [3, 10] };

export function degreeTransits(natal: KundaliData, sky: KundaliData): { shift: number; hits: DegreeHit[] } {
  const targets: { key: PlanetKey | 'lagna'; lon: number }[] = [
    { key: 'lagna', lon: natal.lagnaLon },
    ...natal.planets.map((p) => ({ key: p.key, lon: p.siderealLon })),
  ];
  const hits: DegreeHit[] = [];
  for (const m of sky.planets) {
    const { nature, reach } = MOVER[m.key];
    for (const t of targets) {
      const apart = (t.lon - m.siderealLon + 360) % 360;
      for (const aspect of [1, 7, ...(SPECIAL[m.key] ?? [])]) {
        const orb = Math.abs(((apart - (aspect - 1) * 30 + 540) % 360) - 180);
        if (orb > reach) continue;
        const near = 1 - orb / reach;
        const effect = nature * TARGET[t.key] * near * (aspect === 1 ? 1 : 0.7);
        const how = aspect === 1 ? ['के साथ', 'with'] : [`पर ${aspect}वीं दृष्टि`, `aspecting (${aspect}th)`];
        hits.push({
          mover: m.key,
          target: t.key,
          aspect,
          orb: Number(orb.toFixed(1)),
          effect: Number(effect.toFixed(2)),
          noteHi: `${HI[m.key]} आपके जन्म ${HI[t.key]} ${how[0]}, ${orb < 1 ? 'लगभग ठीक उसी अंश पर' : `${orb.toFixed(1)}° दूर`}`,
          noteEn: `${EN[m.key]} ${how[1]} your natal ${EN[t.key]}, ${orb < 1 ? 'almost exact' : `${orb.toFixed(1)}° away`}`,
        });
      }
    }
  }
  hits.sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  const sum = hits.reduce((s, x) => s + x.effect, 0);
  // बहुत सारे छोटे असर मिलकर भी ±12 से आगे न जाएँ
  return { shift: Number((12 * Math.tanh(sum / 10)).toFixed(1)), hits };
}
