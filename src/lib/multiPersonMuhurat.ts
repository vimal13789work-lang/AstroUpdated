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
  collectiveScore: number; // 0..100
  allAligned: boolean;
  hasAnySanyam: boolean;
  participantDetails: ParticipantAlignmentDetail[];
}

export function evaluateChandrabala(
  janmaRashiIdx: number,
  todayMoonLongitude: number
): {
  house: number;
  quality: 'shubh' | 'madhyam' | 'sanyam';
  labelHi: string;
  labelEn: string;
} {
  const normLon = ((todayMoonLongitude % 360) + 360) % 360;
  const todayRashiIdx = Math.floor(normLon / 30) % 12;
  const house = ((todayRashiIdx - janmaRashiIdx + 12) % 12) + 1;

  if ([1, 3, 6, 7, 10, 11].includes(house)) {
    return {
      house,
      quality: 'shubh',
      labelHi: `${house}वाँ चन्द्र (शुभ बल)`,
      labelEn: `${house}th Moon (Shubh)`,
    };
  }
  if ([2, 5, 9].includes(house)) {
    return {
      house,
      quality: 'madhyam',
      labelHi: `${house}वाँ चन्द्र (मध्यम)`,
      labelEn: `${house}th Moon (Moderate)`,
    };
  }
  return {
    house,
    quality: 'sanyam',
    labelHi: `${house}वाँ चन्द्र (घातक / संयम)`,
    labelEn: `${house}th Moon (Caution)`,
  };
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

  const ranked: RankedPersonalMuhurat[] = filtered.map((entry) => {
    const panchang = calculateVedicPanchang(entry.date, city);
    const details: ParticipantAlignmentDetail[] = participants.map((p) => {
      const tarabala = computeTarabala(p.janmaNakshatraIndex, panchang.moonLongitude);
      const chandra = evaluateChandrabala(p.janmaRashiIndex, panchang.moonLongitude);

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

    const participantPoints = details.reduce((acc, d) => {
      let pts = 0;
      if (d.tarabala.quality === 'shubh') pts += 55;
      else if (d.tarabala.quality === 'madhyam') pts += 38;
      else pts += 10;

      if (d.chandrabalaQuality === 'shubh') pts += 45;
      else if (d.chandrabalaQuality === 'madhyam') pts += 30;
      else pts += 8;

      return acc + pts;
    }, 0);

    const avgPersonalScore = participantPoints / details.length;
    const collectiveScore = Math.max(
      0,
      Math.min(100, Math.round(entry.score * 0.35 + avgPersonalScore * 0.65))
    );

    return {
      entry,
      collectiveScore,
      allAligned: details.every((d) => d.combinedShubh),
      hasAnySanyam: details.some(
        (d) => d.tarabala.quality === 'sanyam' || d.chandrabalaQuality === 'sanyam'
      ),
      participantDetails: details,
    };
  });

  ranked.sort((a, b) => {
    if (a.allAligned !== b.allAligned) return a.allAligned ? -1 : 1;
    if (b.collectiveScore !== a.collectiveScore) return b.collectiveScore - a.collectiveScore;
    return a.entry.date.getTime() - b.entry.date.getTime();
  });

  return ranked;
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function findMultiPersonMuhurats(
  ...args: Parameters<typeof findMultiPersonMuhuratsCore>
): ReturnType<typeof findMultiPersonMuhuratsCore> {
  return withPlain(attachRankedMuhuratPlain, findMultiPersonMuhuratsCore(...args));
}
