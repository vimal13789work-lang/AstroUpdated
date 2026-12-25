import type { PanchangData } from './vedicPanchang';

/**
 * शिव स्वरोदय (पंडित श्रीधर शिवलाल की भाषा टीका), श्लोक 62-69 और 98-120।
 * किताब बताती है कि इस समय कौन सा स्वर चलना *चाहिए*; असल में कौन सा चल रहा है, यह नाक से देखना पड़ता है।
 */
export interface ExpectedSwara {
  side: 'left' | 'right';
  /** तीन-तीन तिथि के क्रम से सूर्योदय का स्वर (श्लोक 62) */
  sunriseSide: 'left' | 'right';
  /** ढाई घटी (60 मिनट) का कौन सा हिस्सा, 0 से (श्लोक 63) */
  part: number;
  startMinutes: number;
  endMinutes: number;
  /** इस वार में यह स्वर खास शुभ है (श्लोक 68-69) */
  weekdaySupports: boolean;
}

/** 1-15 शुक्ल, 16-30 कृष्ण। शुक्ल 1-3 चन्द्र, 4-6 सूर्य ...; कृष्ण 1-3 सूर्य, 4-6 चन्द्र ... */
export function sunriseSwara(tithiNumber: number): 'left' | 'right' {
  const shukla = tithiNumber <= 15;
  const block = Math.floor(((tithiNumber - 1) % 15) / 3) % 2;
  return (block === 0) === shukla ? 'left' : 'right';
}

const LEFT_DAYS = [1, 3, 4, 5]; // सोम, बुध, गुरु, शुक्र

export function expectedSwara(
  nowMinutes: number,
  p: Pick<PanchangData, 'tithiNumber' | 'sunriseMinutes' | 'weekdayIndex'>
): ExpectedSwara {
  const before = nowMinutes < p.sunriseMinutes;
  // सूर्योदय से पहले पिछला दिन चल रहा है
  const tithi = before ? ((p.tithiNumber + 28) % 30) + 1 : p.tithiNumber;
  const weekday = (p.weekdayIndex + (before ? 6 : 7)) % 7;
  const since = nowMinutes - p.sunriseMinutes + (before ? 1440 : 0);
  const part = Math.min(23, Math.floor(since / 60));
  const sunriseSide = sunriseSwara(tithi);
  const side = part % 2 === 0 ? sunriseSide : sunriseSide === 'left' ? 'right' : 'left';
  const startMinutes = (p.sunriseMinutes + part * 60) % 1440;
  return {
    side,
    sunriseSide,
    part,
    startMinutes,
    endMinutes: (startMinutes + 60) % 1440,
    weekdaySupports: LEFT_DAYS.includes(weekday) === (side === 'left'),
  };
}
