import { attachRankedMuhuratPlain, type PlainReading, withPlain } from './plainReading';
import type { CityLocation } from '../data/indianCities';
import {
  TarabalaResult,
  computeTarabala,
} from './dailyRashifal';
import {
  MuhuratDateEntry,
  MuhuratEventCategoryId,
  buildTwelveMonthMuhuratCalendar,
} from './vedicMuhuratCalendar';
import { type BalaQuality, type MuhuratSky, balaOrder, compareInOrder, moonStrength, skyAt, taraStrength } from './muhuratRules';
import { calculateVedicPanchang } from './vedicPanchang';

export interface MuhuratParticipant {
  id: string;
  name: string;
  janmaNakshatraIndex: number; // 0..26
  janmaRashiIndex: number; // 0..11
}

export interface ParticipantAlignmentDetail {
  participantId: string;
  participantName: string;
  tarabala: TarabalaResult;
  chandrabalaHouse: number; // 1..12
  chandrabalaQuality: 'shubh' | 'madhyam' | 'sanyam';
  chandrabalaLabelHi: string;
  chandrabalaLabelEn: string;
  combinedShubh: boolean;
}

export interface RankedPersonalMuhurat {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  entry: MuhuratDateEntry;
  allAligned: boolean;
  hasAnySanyam: boolean;
  participantDetails: ParticipantAlignmentDetail[];
}

/** `sky`: उस पल का आकाश; शुक्ल पक्ष में 2, 5, 9 का चन्द्र भी शुभ हो सकता है (muhuratRules.ts) */
export function evaluateChandrabala(
  janmaRashiIdx: number,
  sky: Pick<MuhuratSky, 'shukla' | 'rashi'>
): {
  house: number;
  quality: BalaQuality;
  labelHi: string;
  labelEn: string;
} {
  const { house, quality, byPaksha } = moonStrength(janmaRashiIdx, sky);
  const [hi, en] =
    quality === 'shubh'
      ? byPaksha
        ? ['शुक्ल पक्ष में शुभ', 'good in the waxing half']
        : ['शुभ', 'good']
      : quality === 'madhyam'
        ? ['मध्यम', 'moderate']
        : ['सावधानी', 'caution'];
  return { house, quality, labelHi: `चन्द्र ${house}वाँ (${hi})`, labelEn: `Moon in house ${house} (${en})` };
}

/** मुहूर्त के लिए तारा: दूसरी और तीसरी आवृत्ति की छूट के साथ */
export function muhuratTara(janmaNakshatraIdx: number, moonLon: number): TarabalaResult {
  const base = computeTarabala(janmaNakshatraIdx, moonLon);
  const t = taraStrength(janmaNakshatraIdx, moonLon);
  return t.relieved
    ? { ...base, quality: t.quality, nameHi: `${base.nameHi} (${t.cycle === 3 ? 'तीसरी' : 'दूसरी'} आवृत्ति, दोष नहीं)` }
    : { ...base, quality: t.quality };
}

function findMultiPersonMuhuratsCore(params: {
  startDate: Date;
  city: CityLocation;
  category: MuhuratEventCategoryId;
  horizonDays: number;
  participants: MuhuratParticipant[];
}): RankedPersonalMuhurat[] {
  const { startDate, city, category, horizonDays, participants } = params;
  if (participants.length === 0) return [];

  const calendar = buildTwelveMonthMuhuratCalendar(startDate, city);
  const candidates = calendar.byCategory[category] ?? [];

  const startMs = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate()
  ).getTime();
  const maxMs = startMs + horizonDays * 86400000;

  const filtered = candidates.filter((entry) => {
    const t = entry.date.getTime();
    return t >= startMs && t <= maxMs;
  });

  const order = new Map<MuhuratDateEntry, number[]>();
  const ranked: RankedPersonalMuhurat[] = filtered.map((entry) => {
    // मुहूर्त जिस पल शुरू होता है उसी पल का चन्द्र, सूर्योदय का नहीं
    const sky = skyAt(calculateVedicPanchang(entry.date, city), entry.startMinutes);
    const details: ParticipantAlignmentDetail[] = participants.map((p) => {
      const tarabala = muhuratTara(p.janmaNakshatraIndex, sky.moonLon);
      const chandra = evaluateChandrabala(p.janmaRashiIndex, sky);

      const taraOk = tarabala.quality !== 'sanyam';
      const chandraOk = chandra.quality !== 'sanyam';
      return {
        participantId: p.id,
        participantName: p.name,
        tarabala,
        chandrabalaHouse: chandra.house,
        chandrabalaQuality: chandra.quality,
        chandrabalaLabelHi: chandra.labelHi,
        chandrabalaLabelEn: chandra.labelEn,
        combinedShubh: taraOk && chandraOk,
      };
    });

    const levels = details.map((d) => balaOrder(sky.shukla, d.chandrabalaQuality, d.tarabala.quality));
    const sum = (i: 0 | 1) => levels.reduce((n, l) => n + l[i], 0);
    const [lagna, yoga, tithi] = entry.rank;
    // पहले जितने लोगों के लिए चन्द्र-तारा वर्जित नहीं; फिर नारद का क्रम: लग्न, चन्द्र और तारा, योग, तिथि
    order.set(entry, [details.filter((d) => d.combinedShubh).length, lagna, sum(0), sum(1), yoga, tithi]);

    return {
      entry,
      allAligned: details.every((d) => d.combinedShubh),
      hasAnySanyam: details.some(
        (d) => d.tarabala.quality === 'sanyam' || d.chandrabalaQuality === 'sanyam'
      ),
      participantDetails: details,
    };
  });

  ranked.sort(
    (a, b) => compareInOrder(order.get(a.entry)!, order.get(b.entry)!) || a.entry.date.getTime() - b.entry.date.getTime()
  );

  return ranked;
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function findMultiPersonMuhurats(
  ...args: Parameters<typeof findMultiPersonMuhuratsCore>
): ReturnType<typeof findMultiPersonMuhuratsCore> {
  return withPlain(attachRankedMuhuratPlain, findMultiPersonMuhuratsCore(...args));
}
