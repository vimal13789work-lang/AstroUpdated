import { PlainMeaning } from '../common/PlainMeaning';
import { buildComprehensiveDashaAnalysis } from '../../lib/vedicDashaPsychology';
import React, { useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  VIMSHOTTARI_PLANETS,
  type AntardashaPeriod,
  type DashaPlanetKey,
  type DashaPlanetMeta,
  type MahadashaPeriod,
} from '../../lib/vimshottariDasha';
import { buildDashaTransitionsIcsContent, downloadIcsFile } from '../../lib/icsExporter';
import { PLANET_NAME_EN } from './KundaliChartVisuals';
import { HINDI_MONTHS_GREGORIAN } from '../../lib/vedicPanchang';
import { DashaPlanetModal } from './DashaPlanetModal';

type CalendarMode = 'month' | 'year' | 'lifetime';

interface DashaCalendarViewProps {
  selectedDate: Date;
}

interface PlanetPaletteStyle {
  hex: string;
  hexDark: string;
  softBg: string;
  strongBg: string;
  text: string;
  border: string;
  ring: string;
}

const PLANET_PALETTE: Record<DashaPlanetKey, PlanetPaletteStyle> = {
  sun: {
    hex: '#D97706',
    hexDark: '#F59E0B',
    softBg: 'bg-amber-500/12 dark:bg-amber-400/15',
    strongBg: 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950',
    text: 'text-amber-800 dark:text-amber-300',
    border: 'border-amber-500/35 dark:border-amber-400/35',
    ring: 'ring-amber-500 dark:ring-amber-400',
  },
  moon: {
    hex: '#0284C7',
    hexDark: '#38BDF8',
    softBg: 'bg-sky-500/12 dark:bg-sky-400/15',
    strongBg: 'bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950',
    text: 'text-sky-800 dark:text-sky-300',
    border: 'border-sky-500/35 dark:border-sky-400/35',
    ring: 'ring-sky-500 dark:ring-sky-400',
  },
  mars: {
    hex: '#DC2626',
    hexDark: '#F87171',
    softBg: 'bg-red-500/12 dark:bg-red-400/15',
    strongBg: 'bg-red-600 dark:bg-red-500 text-white dark:text-slate-950',
    text: 'text-red-800 dark:text-red-300',
    border: 'border-red-500/35 dark:border-red-400/35',
    ring: 'ring-red-500 dark:ring-red-400',
  },
  mercury: {
    hex: '#059669',
    hexDark: '#34D399',
    softBg: 'bg-emerald-500/12 dark:bg-emerald-400/15',
    strongBg: 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950',
    text: 'text-emerald-800 dark:text-emerald-300',
    border: 'border-emerald-500/35 dark:border-emerald-400/35',
    ring: 'ring-emerald-500 dark:ring-emerald-400',
  },
  jupiter: {
    hex: '#CA8A04',
    hexDark: '#EAB308',
    softBg: 'bg-yellow-500/14 dark:bg-yellow-400/15',
    strongBg: 'bg-yellow-600 dark:bg-yellow-400 text-white dark:text-slate-950',
    text: 'text-yellow-900 dark:text-yellow-300',
    border: 'border-yellow-600/35 dark:border-yellow-400/35',
    ring: 'ring-yellow-600 dark:ring-yellow-400',
  },
  venus: {
    hex: '#DB2777',
    hexDark: '#F472B6',
    softBg: 'bg-pink-500/12 dark:bg-pink-400/15',
    strongBg: 'bg-pink-600 dark:bg-pink-400 text-white dark:text-slate-950',
    text: 'text-pink-800 dark:text-pink-300',
    border: 'border-pink-500/35 dark:border-pink-400/35',
    ring: 'ring-pink-500 dark:ring-pink-400',
  },
  saturn: {
    hex: '#4338CA',
    hexDark: '#818CF8',
    softBg: 'bg-indigo-500/12 dark:bg-indigo-400/16',
    strongBg: 'bg-indigo-700 dark:bg-indigo-400 text-white dark:text-slate-950',
    text: 'text-indigo-800 dark:text-indigo-300',
    border: 'border-indigo-500/35 dark:border-indigo-400/35',
    ring: 'ring-indigo-600 dark:ring-indigo-400',
  },
  rahu: {
    hex: '#7C3AED',
    hexDark: '#A78BFA',
    softBg: 'bg-violet-500/12 dark:bg-violet-400/16',
    strongBg: 'bg-violet-700 dark:bg-violet-400 text-white dark:text-slate-950',
    text: 'text-violet-800 dark:text-violet-300',
    border: 'border-violet-500/35 dark:border-violet-400/35',
    ring: 'ring-violet-600 dark:ring-violet-400',
  },
  ketu: {
    hex: '#0D9488',
    hexDark: '#2DD4BF',
    softBg: 'bg-teal-500/12 dark:bg-teal-400/15',
    strongBg: 'bg-teal-600 dark:bg-teal-400 text-white dark:text-slate-950',
    text: 'text-teal-800 dark:text-teal-300',
    border: 'border-teal-500/35 dark:border-teal-400/35',
    ring: 'ring-teal-600 dark:ring-teal-400',
  },
};

const MS_PER_YEAR = 365.2425 * 24 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const EN_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const EN_MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const WEEKDAYS_SHORT_EN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAYS_SHORT_HI = ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'];

interface FlatAntardashaEntry {
  id: string;
  maha: MahadashaPeriod;
  antar: AntardashaPeriod;
  mahaIndex: number;
  antarIndex: number;
  startMs: number;
  endMs: number;
}

interface PratyantarSlot {
  planet: DashaPlanetMeta;
  startDate: Date;
  endDate: Date;
  startMs: number;
  endMs: number;
}

interface DashaBoundaryEvent {
  id: string;
  date: Date;
  dateKey: string;
  kind: 'maha-start' | 'maha-end' | 'antar-start' | 'antar-end' | 'prat-start';
  mahaPlanet: DashaPlanetMeta;
  antarPlanet: DashaPlanetMeta;
  pratPlanet?: DashaPlanetMeta;
  primaryPlanet: DashaPlanetMeta;
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateLocale(date: Date, isEn: boolean): string {
  if (isEn) {
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return `${date.getDate()} ${HINDI_MONTHS_GREGORIAN[date.getMonth()]} ${date.getFullYear()}`;
}

function formatShortDuration(ms: number, isEn: boolean): string {
  const days = Math.max(1, Math.round(ms / MS_PER_DAY));
  const years = Math.floor(days / 365.2425);
  const remAfterY = Math.max(0, Math.round(days - years * 365.2425));
  const months = Math.floor(remAfterY / 30.437);
  const remDays = Math.max(0, Math.round(remAfterY - months * 30.437));
  if (isEn) {
    const parts: string[] = [];
    if (years > 0) parts.push(`${years}y`);
    if (months > 0) parts.push(`${months}m`);
    if (years === 0 && remDays > 0) parts.push(`${remDays}d`);
    return parts.join(' ') || `${days}d`;
  }
  const partsHi: string[] = [];
  if (years > 0) partsHi.push(`${years} वर्ष`);
  if (months > 0) partsHi.push(`${months} माह`);
  if (years === 0 && remDays > 0) partsHi.push(`${remDays} दिन`);
  return partsHi.join(' ') || `${days} दिन`;
}

function computePratyantardashasForAntar(
  maha: MahadashaPeriod,
  antar: AntardashaPeriod
): PratyantarSlot[] {
  const antarPlanetIdx = VIMSHOTTARI_PLANETS.findIndex((p) => p.key === antar.planet.key);
  const baseIdx = antarPlanetIdx >= 0 ? antarPlanetIdx : 0;
  const fullAntarMs = ((maha.planet.years * antar.planet.years) / 120) * MS_PER_YEAR;
  const antarEndMs = antar.endDate.getTime();
  const antarStartMs = antar.startDate.getTime();
  const antarVirtualStartMs = antarEndMs - fullAntarMs;

  let cursor = antarVirtualStartMs;
  const slots: PratyantarSlot[] = [];

  for (let k = 0; k < 9; k++) {
    const pPlanet = VIMSHOTTARI_PLANETS[(baseIdx + k) % 9];
    const pMs = (fullAntarMs * pPlanet.years) / 120;
    const rawStart = cursor;
    const rawEnd = cursor + pMs;
    cursor = rawEnd;

    if (rawEnd <= antarStartMs) continue;
    const clampedStart = Math.max(rawStart, antarStartMs);
    slots.push({
      planet: pPlanet,
      startDate: new Date(clampedStart),
      endDate: new Date(rawEnd),
      startMs: clampedStart,
      endMs: rawEnd,
    });
  }
  return slots;
}

export const DashaCalendarView: React.FC<DashaCalendarViewProps> = ({ selectedDate }) => {
  const { languageMode } = useAppSettings();
  const { dasha, kundali } = useUserProfile();
  const isEn = languageMode === 'en';

  const getPlanetLabel = (planet: DashaPlanetMeta) =>
    isEn ? PLANET_NAME_EN[planet.key] : planet.nameHi;

  // Flatten all Antardashas + cycle boundary dates
  const {
    flatAntars,
    cycleStartDate,
    cycleEndDate,
    minYear,
    maxYear,
    boundaryMap,
  } = useMemo(() => {
    const list: FlatAntardashaEntry[] = [];
    const bMap = new Map<string, DashaBoundaryEvent[]>();

    const pushBoundary = (ev: DashaBoundaryEvent) => {
      const existing = bMap.get(ev.dateKey);
      if (existing) existing.push(ev);
      else bMap.set(ev.dateKey, [ev]);
    };

    dasha.mahadashas.forEach((maha, mIdx) => {
      const mStartKey = toDateKey(maha.startDate);
      const mEndKey = toDateKey(maha.endDate);
      pushBoundary({
        id: `m-start-${mIdx}-${mStartKey}`,
        date: maha.startDate,
        dateKey: mStartKey,
        kind: 'maha-start',
        mahaPlanet: maha.planet,
        antarPlanet: maha.antardashas[0]?.planet ?? maha.planet,
        primaryPlanet: maha.planet,
      });
      pushBoundary({
        id: `m-end-${mIdx}-${mEndKey}`,
        date: maha.endDate,
        dateKey: mEndKey,
        kind: 'maha-end',
        mahaPlanet: maha.planet,
        antarPlanet: maha.antardashas[maha.antardashas.length - 1]?.planet ?? maha.planet,
        primaryPlanet: maha.planet,
      });

      maha.antardashas.forEach((antar, aIdx) => {
        list.push({
          id: `${maha.planet.key}-${antar.planet.key}-${mIdx}-${aIdx}`,
          maha,
          antar,
          mahaIndex: mIdx,
          antarIndex: aIdx,
          startMs: antar.startDate.getTime(),
          endMs: antar.endDate.getTime(),
        });

        const aStartKey = toDateKey(antar.startDate);
        const aEndKey = toDateKey(antar.endDate);
        pushBoundary({
          id: `a-start-${mIdx}-${aIdx}-${aStartKey}`,
          date: antar.startDate,
          dateKey: aStartKey,
          kind: 'antar-start',
          mahaPlanet: maha.planet,
          antarPlanet: antar.planet,
          primaryPlanet: antar.planet,
        });
        pushBoundary({
          id: `a-end-${mIdx}-${aIdx}-${aEndKey}`,
          date: antar.endDate,
          dateKey: aEndKey,
          kind: 'antar-end',
          mahaPlanet: maha.planet,
          antarPlanet: antar.planet,
          primaryPlanet: antar.planet,
        });
      });
    });

    const firstStart = dasha.mahadashas[0]?.startDate ?? selectedDate;
    const lastEnd =
      dasha.mahadashas[dasha.mahadashas.length - 1]?.endDate ?? selectedDate;

    return {
      flatAntars: list,
      cycleStartDate: firstStart,
      cycleEndDate: lastEnd,
      minYear: firstStart.getFullYear(),
      maxYear: lastEnd.getFullYear(),
      boundaryMap: bMap,
    };
  }, [dasha.mahadashas, selectedDate]);

  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = minYear; y <= maxYear; y++) years.push(y);
    return years;
  }, [minYear, maxYear]);

  // Helper to resolve which Mahadasha & Antardasha rules at a given noon timestamp
  const findAntarForDate = useMemo(() => {
    return (target: Date): FlatAntardashaEntry | null => {
      const noonMs = new Date(
        target.getFullYear(),
        target.getMonth(),
        target.getDate(),
        12,
        0,
        0
      ).getTime();
      const found = flatAntars.find((entry) => noonMs >= entry.startMs && noonMs < entry.endMs);
      if (found) return found;
      if (flatAntars.length === 0) return null;
      return noonMs < flatAntars[0].startMs ? flatAntars[0] : flatAntars[flatAntars.length - 1];
    };
  }, [flatAntars]);

  // View State
  const [calendarMode, setCalendarMode] = useState<CalendarMode>('month');
  const [viewYear, setViewYear] = useState<number>(() =>
    Math.max(minYear, Math.min(maxYear, selectedDate.getFullYear()))
  );
  const [viewMonth, setViewMonth] = useState<number>(() => selectedDate.getMonth());
  const [inspectedDate, setInspectedDate] = useState<Date>(() => new Date(selectedDate));
  const [planetFilter, setPlanetFilter] = useState<DashaPlanetKey | 'all'>('all');
  const [modalTarget, setModalTarget] = useState<{
    planet: DashaPlanetMeta;
    contextMaha?: DashaPlanetMeta;
    contextAntar?: DashaPlanetMeta;
  } | null>(null);

  const openPlanetModal = (
    planet: DashaPlanetMeta,
    contextMaha?: DashaPlanetMeta,
    contextAntar?: DashaPlanetMeta
  ) => {
    setModalTarget({ planet, contextMaha, contextAntar });
  };

  const jumpToDate = (date: Date, switchToMonth = false) => {
    const clampedYear = Math.max(minYear, Math.min(maxYear, date.getFullYear()));
    const target =
      clampedYear === date.getFullYear()
        ? new Date(date.getFullYear(), date.getMonth(), date.getDate())
        : new Date(clampedYear, date.getMonth(), date.getDate());
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());
    setInspectedDate(target);
    if (switchToMonth) {
      setCalendarMode('month');
    }
  };

  const stepMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    const y = next.getFullYear();
    if (y < minYear || y > maxYear) return;
    setViewYear(y);
    setViewMonth(next.getMonth());
  };

  // Precompute Pratyantardasha slots overlapping the visible year (so start/end pins cover year + month accurately)
  const visibleYearPratyantars = useMemo(() => {
    const yearStartMs = new Date(viewYear, 0, 1, 0, 0, 0).getTime();
    const yearEndMs = new Date(viewYear, 11, 31, 23, 59, 59).getTime();
    const overlappingAntars = flatAntars.filter(
      (entry) => entry.endMs >= yearStartMs && entry.startMs <= yearEndMs
    );

    const pratList: (PratyantarSlot & { maha: MahadashaPeriod; antar: AntardashaPeriod })[] = [];
    const pratStartByDay = new Map<string, DashaBoundaryEvent[]>();

    for (const entry of overlappingAntars) {
      const slots = computePratyantardashasForAntar(entry.maha, entry.antar);
      for (const slot of slots) {
        if (slot.endMs < yearStartMs || slot.startMs > yearEndMs) continue;
        pratList.push({ ...slot, maha: entry.maha, antar: entry.antar });
        const dKey = toDateKey(slot.startDate);
        if (slot.startDate.getFullYear() === viewYear) {
          const ev: DashaBoundaryEvent = {
            id: `p-start-${entry.id}-${slot.planet.key}-${dKey}`,
            date: slot.startDate,
            dateKey: dKey,
            kind: 'prat-start',
            mahaPlanet: entry.maha.planet,
            antarPlanet: entry.antar.planet,
            pratPlanet: slot.planet,
            primaryPlanet: slot.planet,
          };
          const arr = pratStartByDay.get(dKey);
          if (arr) arr.push(ev);
          else pratStartByDay.set(dKey, [ev]);
        }
      }
    }
    return { pratList, pratStartByDay };
  }, [flatAntars, viewYear]);

  // Build 42-cell (or 35-cell) month grid for (viewYear, viewMonth)
  const monthGridCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

    const cells: {
      date: Date;
      dateKey: string;
      inCurrentMonth: boolean;
      entry: FlatAntardashaEntry | null;
      pratPlanet: DashaPlanetMeta | null;
      boundaries: DashaBoundaryEvent[];
    }[] = [];

    for (let i = 0; i < totalCells; i++) {
      const dayOffset = i - startWeekday + 1;
      const cellDate = new Date(viewYear, viewMonth, dayOffset);
      const cellNoonMs = new Date(
        cellDate.getFullYear(),
        cellDate.getMonth(),
        cellDate.getDate(),
        12,
        0,
        0
      ).getTime();
      const dateKey = toDateKey(cellDate);
      const entry = findAntarForDate(cellDate);
      const pratMatch = visibleYearPratyantars.pratList.find(
        (p) => cellNoonMs >= p.startMs && cellNoonMs < p.endMs
      );

      const mahaAntarEvents = boundaryMap.get(dateKey) ?? [];
      const pratEvents = visibleYearPratyantars.pratStartByDay.get(dateKey) ?? [];

      cells.push({
        date: cellDate,
        dateKey,
        inCurrentMonth: cellDate.getMonth() === viewMonth,
        entry,
        pratPlanet: pratMatch?.planet ?? null,
        boundaries: [...mahaAntarEvents, ...pratEvents],
      });
    }
    return cells;
  }, [viewYear, viewMonth, findAntarForDate, boundaryMap, visibleYearPratyantars]);

  // Chronological transitions occurring in the visible month
  const transitionsInVisibleMonth = useMemo(() => {
    const events: DashaBoundaryEvent[] = [];
    const seen = new Set<string>();
    for (const cell of monthGridCells) {
      if (!cell.inCurrentMonth) continue;
      for (const b of cell.boundaries) {
        if (!seen.has(b.id)) {
          seen.add(b.id);
          events.push(b);
        }
      }
    }
    return events.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [monthGridCells]);

  // Chronological transitions occurring in the visible year (Mahadasha & Antardasha + Pratyantardasha starts)
  const transitionsInVisibleYear = useMemo(() => {
    const list: DashaBoundaryEvent[] = [];
    for (const [, evs] of boundaryMap.entries()) {
      for (const ev of evs) {
        if (ev.date.getFullYear() === viewYear) {
          list.push(ev);
        }
      }
    }
    for (const [, evs] of visibleYearPratyantars.pratStartByDay.entries()) {
      for (const ev of evs) list.push(ev);
    }
    return list.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [boundaryMap, visibleYearPratyantars, viewYear]);

  // Inspector data for clicked date
  const inspectedDetails = useMemo(() => {
    const entry = findAntarForDate(inspectedDate);
    if (!entry) return null;
    const noonMs = new Date(
      inspectedDate.getFullYear(),
      inspectedDate.getMonth(),
      inspectedDate.getDate(),
      12,
      0,
      0
    ).getTime();
    const prats = computePratyantardashasForAntar(entry.maha, entry.antar);
    const activePrat =
      prats.find((p) => noonMs >= p.startMs && noonMs < p.endMs) ?? prats[0] ?? null;

    const mahaSpan = Math.max(1, entry.maha.endDate.getTime() - entry.maha.startDate.getTime());
    const mahaPct = Math.max(
      0,
      Math.min(100, Math.round(((noonMs - entry.maha.startDate.getTime()) / mahaSpan) * 100))
    );

    const antarSpan = Math.max(1, entry.endMs - entry.startMs);
    const antarPct = Math.max(
      0,
      Math.min(100, Math.round(((noonMs - entry.startMs) / antarSpan) * 100))
    );

    const pratPct = activePrat
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              ((noonMs - activePrat.startMs) / Math.max(1, activePrat.endMs - activePrat.startMs)) *
                100
            )
          )
        )
      : 0;

    return {
      entry,
      activePrat,
      prats,
      mahaPct,
      antarPct,
      pratPct,
      dayEvents: [
        ...(boundaryMap.get(toDateKey(inspectedDate)) ?? []),
        ...(visibleYearPratyantars.pratStartByDay.get(toDateKey(inspectedDate)) ?? []),
      ],
    };
  }, [inspectedDate, findAntarForDate, boundaryMap, visibleYearPratyantars]);

  // Visible month Antardasha breakdown strip
  const monthSpans = useMemo(() => {
    const mStart = new Date(viewYear, viewMonth, 1, 0, 0, 0).getTime();
    const mEnd = new Date(viewYear, viewMonth + 1, 0, 23, 59, 59).getTime();
    const totalMs = Math.max(1, mEnd - mStart);
    return flatAntars
      .filter((entry) => entry.endMs >= mStart && entry.startMs <= mEnd)
      .map((entry) => {
        const s = Math.max(mStart, entry.startMs);
        const e = Math.min(mEnd, entry.endMs);
        const widthPct = Math.max(2, ((e - s) / totalMs) * 100);
        return { entry, widthPct };
      });
  }, [flatAntars, viewYear, viewMonth]);

  const handleExportIcs = () => {
    const ics = buildDashaTransitionsIcsContent(dasha, kundali.name);
    downloadIcsFile(ics, `vimshottari-dasha-calendar-${kundali.birthDateStr}.ics`);
  };

  const todayKey = toDateKey(selectedDate);
  const inspectedKey = toDateKey(inspectedDate);

  const renderBoundaryLabel = (ev: DashaBoundaryEvent) => {
    if (ev.kind === 'maha-start') {
      return isEn
        ? `${getPlanetLabel(ev.mahaPlanet)} Mahadasha Starts`
        : `${ev.mahaPlanet.nameHi} महादशा आरंभ`;
    }
    if (ev.kind === 'maha-end') {
      return isEn
        ? `${getPlanetLabel(ev.mahaPlanet)} Mahadasha Ends`
        : `${ev.mahaPlanet.nameHi} महादशा समाप्त`;
    }
    if (ev.kind === 'antar-start') {
      return isEn
        ? `${getPlanetLabel(ev.mahaPlanet)}–${getPlanetLabel(ev.antarPlanet)} Antardasha Starts`
        : `${ev.mahaPlanet.nameHi}–${ev.antarPlanet.nameHi} अन्तर्दशा आरंभ`;
    }
    if (ev.kind === 'antar-end') {
      return isEn
        ? `${getPlanetLabel(ev.mahaPlanet)}–${getPlanetLabel(ev.antarPlanet)} Antardasha Ends`
        : `${ev.mahaPlanet.nameHi}–${ev.antarPlanet.nameHi} अन्तर्दशा समाप्त`;
    }
    return isEn
      ? `${ev.pratPlanet ? getPlanetLabel(ev.pratPlanet) : ''} Pratyantardasha Starts`
      : `${ev.pratPlanet?.nameHi ?? ''} प्रत्यन्तर्दशा आरंभ`;
  };

  const plainDasha = useMemo(() => buildComprehensiveDashaAnalysis(dasha, kundali).plain, [dasha, kundali]);
  const totalMahaYears = useMemo(
    () => dasha.mahadashas.reduce((sum, m) => sum + m.durationYears, 0),
    [dasha.mahadashas]
  );

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header & Top Toolbar */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {isEn
              ? 'Planet-Coded Vimshottari Timeline & Transition Dates'
              : 'ग्रह-रंग आधारित विंशोत्तरी दशा समय-सारणी व संक्रमण तिथियाँ'}
          </span>
          <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? 'Vimshottari Dasha Calendar' : 'विंशोत्तरी दशा दृश्य कैलेंडर'}
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
            {kundali.name || (isEn ? 'Native' : 'जातक')} ·{' '}
            {isEn
              ? `${dasha.birthMoon.nakshatraNameHi} Balance`
              : `जन्म शेष: ${dasha.birthBalanceLabelHi}`}{' '}
            · {minYear}–{maxYear} ({Math.round(totalMahaYears)} {isEn ? 'yrs' : 'वर्ष'})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Segmented View Mode */}
          <div
            className="inline-flex rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-0.5"
            role="tablist"
            aria-label={isEn ? 'Dasha calendar view mode' : 'दशा कैलेंडर दृश्य'}
          >
            {(
              [
                { id: 'month', en: 'Month Grid', hi: 'मासिक ग्रिड', icon: 'calendar_view_month' },
                { id: 'year', en: '12-Month Year', hi: 'वार्षिक १२-माह', icon: 'calendar_today' },
                { id: 'lifetime', en: '120y Atlas', hi: '१२०-वर्ष मानचित्र', icon: 'date_range' },
              ] as const
            ).map((mode) => {
              const active = calendarMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCalendarMode(mode.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {mode.icon}
                  </span>
                  <span>{isEn ? mode.en : mode.hi}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => jumpToDate(selectedDate)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              my_location
            </span>
            <span>{isEn ? 'Active Date' : 'वर्तमान तिथि'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportIcs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              event
            </span>
            <span>{isEn ? 'Export .ics' : 'कैलेंडर .ics'}</span>
          </button>
        </div>
      </section>

      <PlainMeaning reading={plainDasha} />

      {/* Ruling Planet Color Legend & Filter Bar */}
      <section
        aria-label={isEn ? 'Ruling planet color key and filter' : 'दशा स्वामी ग्रह रंग व फ़िल्टर'}
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3.5 flex flex-col gap-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
            {isEn
              ? 'Ruling Planet Key (Click any planet for live transit, mantras & dasha remedy)'
              : 'दशा स्वामी ग्रह सूचकांक (गोचर, मंत्र व दशा उपाय देखने हेतु ग्रह पर क्लिक करें)'}
          </span>
          {planetFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setPlanetFilter('all')}
              className="text-xs font-medium text-light-primary dark:text-dark-primary hover:underline"
            >
              {isEn ? 'Reset Filter (Show All 9)' : 'फ़िल्टर हटाएँ (सभी ९ ग्रह)'}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {VIMSHOTTARI_PLANETS.map((planet) => {
            const pal = PLANET_PALETTE[planet.key];
            const isSelected = planetFilter === planet.key;
            const isDimmed = planetFilter !== 'all' && !isSelected;
            return (
              <div
                key={planet.key}
                className={`inline-flex items-center rounded-md border overflow-hidden transition-all ${
                  isSelected
                    ? `${pal.strongBg} border-transparent font-semibold`
                    : `${pal.softBg} ${pal.border} ${pal.text}`
                } ${isDimmed ? 'opacity-45' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => openPlanetModal(planet)}
                  title={
                    isEn
                      ? `Open ${PLANET_NAME_EN[planet.key]} transit, mantras & remedy`
                      : `${planet.nameHi} गोचर, मंत्र व दशा उपाय खोलें`
                  }
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 text-xs hover:underline"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: isSelected ? 'currentColor' : pal.hex }}
                    aria-hidden="true"
                  />
                  <span>{planet.symbol}</span>
                  <span className="font-semibold">{getPlanetLabel(planet)}</span>
                  <span className="font-mono tabular-nums opacity-75 text-[11px]">
                    {planet.years}y
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlanetFilter(isSelected ? 'all' : planet.key)}
                  aria-pressed={isSelected}
                  aria-label={
                    isEn
                      ? `Filter calendar by ${PLANET_NAME_EN[planet.key]}`
                      : `${planet.nameHi} से कैलेंडर फ़िल्टर करें`
                  }
                  title={isEn ? 'Filter calendar by this planet' : 'इस ग्रह से कैलेंडर फ़िल्टर करें'}
                  className="px-1.5 py-1 border-l border-current/20 hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                    {isSelected ? 'filter_alt_off' : 'filter_alt'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================= */}
      {/* VIEW 1: MONTH CALENDAR GRID + PERIOD INSPECTOR                    */}
      {/* ================================================================= */}
      {calendarMode === 'month' && (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-gutter-lg items-start">
          {/* Monthly Grid Surface */}
          <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
            {/* Month / Year Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepMonth(-1)}
                  disabled={viewYear === minYear && viewMonth === 0}
                  aria-label={isEn ? 'Previous Month' : 'पिछला माह'}
                  className="w-8 h-8 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-40 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
                </button>

                <select
                  aria-label={isEn ? 'Select Month' : 'माह चुनें'}
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-sm font-semibold text-light-on-surface dark:text-dark-on-surface"
                >
                  {(isEn ? EN_MONTH_NAMES : HINDI_MONTHS_GREGORIAN).map((mName, idx) => (
                    <option key={idx} value={idx}>
                      {mName}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={isEn ? 'Select Year' : 'वर्ष चुनें'}
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-sm font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => stepMonth(1)}
                  disabled={viewYear === maxYear && viewMonth === 11}
                  aria-label={isEn ? 'Next Month' : 'अगला माह'}
                  className="w-8 h-8 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-40 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
                </button>
              </div>

              {/* Active Mahadasha / Antardasha summary for visible month */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {monthSpans.map(({ entry }, idx) => {
                  const mPal = PLANET_PALETTE[entry.maha.planet.key];
                  const aPal = PLANET_PALETTE[entry.antar.planet.key];
                  return (
                    <span key={entry.id} className="inline-flex items-center gap-1">
                      {idx > 0 && <span className="opacity-40">·</span>}
                      <button
                        type="button"
                        onClick={() =>
                          openPlanetModal(entry.maha.planet, entry.maha.planet, entry.antar.planet)
                        }
                        className="inline-flex items-center gap-1 font-semibold text-light-on-surface dark:text-dark-on-surface hover:underline"
                      >
                        <span
                          className="w-2 h-2 rounded-xs"
                          style={{ backgroundColor: mPal.hex }}
                          aria-hidden="true"
                        />
                        <span>
                          {entry.maha.planet.symbol} {getPlanetLabel(entry.maha.planet)}
                        </span>
                      </button>
                      <span>/</span>
                      <button
                        type="button"
                        onClick={() =>
                          openPlanetModal(entry.antar.planet, entry.maha.planet, entry.antar.planet)
                        }
                        className={`inline-flex items-center gap-1 font-semibold hover:underline ${aPal.text}`}
                      >
                        <span
                          className="w-2 h-2 rounded-xs"
                          style={{ backgroundColor: aPal.hex }}
                          aria-hidden="true"
                        />
                        <span>
                          {entry.antar.planet.symbol} {getPlanetLabel(entry.antar.planet)}
                        </span>
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Proportional Month Ruler Bar (MD top / AD bottom) */}
            <div className="flex flex-col gap-1">
              <div className="flex w-full h-2 rounded overflow-hidden border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                {monthSpans.map(({ entry, widthPct }) => (
                  <div
                    key={entry.id}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: PLANET_PALETTE[entry.antar.planet.key].hex,
                    }}
                    title={`${getPlanetLabel(entry.maha.planet)} MD / ${getPlanetLabel(entry.antar.planet)} AD`}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>
                  {isEn
                    ? 'Top stripe: Mahadasha · Cell tint: Antardasha · Bottom edge: Pratyantardasha'
                    : 'ऊपरी पट्टी: महादशा · कक्ष रंग: अन्तर्दशा · निचली पट्टी: प्रत्यन्तर्दशा'}
                </span>
                <span className="font-mono tabular-nums">
                  ▶ {isEn ? 'Start' : 'आरंभ'} · ■ {isEn ? 'End' : 'समाप्त'}
                </span>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {(isEn ? WEEKDAYS_EN : WEEKDAYS_HI).map((dayLabel) => (
                <div
                  key={dayLabel}
                  className="py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant truncate"
                >
                  {dayLabel}
                </div>
              ))}
            </div>

            {/* Day Grid */}
            <div className="grid grid-cols-7 gap-1">
              {monthGridCells.map((cell) => {
                const entry = cell.entry;
                const mahaKey = entry?.maha.planet.key ?? 'sun';
                const antarKey = entry?.antar.planet.key ?? 'moon';
                const pratKey = cell.pratPlanet?.key ?? antarKey;
                const mPal = PLANET_PALETTE[mahaKey];
                const aPal = PLANET_PALETTE[antarKey];
                const pPal = PLANET_PALETTE[pratKey];

                const matchesFilter =
                  planetFilter === 'all' ||
                  mahaKey === planetFilter ||
                  antarKey === planetFilter ||
                  pratKey === planetFilter;

                const isToday = cell.dateKey === todayKey;
                const isSelected = cell.dateKey === inspectedKey;
                const primaryShift = cell.boundaries[0] ?? null;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => {
                      setInspectedDate(cell.date);
                      if (!cell.inCurrentMonth && cell.date.getFullYear() >= minYear && cell.date.getFullYear() <= maxYear) {
                        setViewYear(cell.date.getFullYear());
                        setViewMonth(cell.date.getMonth());
                      }
                    }}
                    className={`relative min-w-0 min-h-[60px] sm:min-h-[84px] rounded-md border text-left flex flex-col justify-between overflow-hidden transition-all p-1 sm:p-1.5 ${
                      cell.inCurrentMonth ? aPal.softBg : 'bg-light-surface-container/30 dark:bg-dark-surface-container/25 opacity-45'
                    } ${
                      isSelected
                        ? `border-transparent ring-2 ${aPal.ring}`
                        : isToday
                          ? 'border-light-primary dark:border-dark-primary ring-1 ring-light-primary/60 dark:ring-dark-primary/60'
                          : `${aPal.border}`
                    } ${!matchesFilter ? 'opacity-20' : ''}`}
                  >
                    {/* Top Mahadasha bar */}
                    <span
                      className="absolute inset-x-0 top-0 h-[3px]"
                      style={{ backgroundColor: mPal.hex }}
                      aria-hidden="true"
                    />

                    {/* Day number + AD symbol */}
                    <div className="flex items-center justify-between gap-1 pt-0.5 w-full">
                      <span
                        className={`font-mono tabular-nums text-xs leading-none ${
                          isSelected || isToday
                            ? 'font-bold text-light-on-surface dark:text-dark-on-surface'
                            : 'font-medium text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>
                      {entry && (
                        <span
                          className={`text-[11px] leading-none font-semibold ${aPal.text}`}
                          title={`${getPlanetLabel(entry.maha.planet)} / ${getPlanetLabel(entry.antar.planet)}`}
                        >
                          {entry.antar.planet.symbol}
                        </span>
                      )}
                    </div>

                    {/* Transition Start/End Pin OR Pratyantardasha hint */}
                    <div className="flex flex-col gap-0.5 mt-1 min-w-0 w-full">
                      {primaryShift ? (
                        <span
                          className={`text-[10px] leading-tight font-semibold truncate px-1 py-0.5 rounded-xs ${
                            PLANET_PALETTE[primaryShift.primaryPlanet.key].strongBg
                          }`}
                        >
                          {primaryShift.kind.endsWith('end') ? '■ ' : '▶ '}
                          {primaryShift.primaryPlanet.symbol}{' '}
                          {primaryShift.kind.startsWith('maha')
                            ? 'MD'
                            : primaryShift.kind.startsWith('antar')
                              ? 'AD'
                              : 'PD'}
                        </span>
                      ) : (
                        cell.inCurrentMonth &&
                        entry && (
                          <span className="text-[10px] leading-tight text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {cell.pratPlanet
                              ? `${cell.pratPlanet.symbol} ${getPlanetLabel(cell.pratPlanet).slice(0, 4)}`
                              : getPlanetLabel(entry.antar.planet)}
                          </span>
                        )
                      )}
                      {cell.boundaries.length > 1 && (
                        <span className="text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          +{cell.boundaries.length - 1} {isEn ? 'more' : 'अन्य'}
                        </span>
                      )}
                    </div>

                    {/* Bottom Pratyantardasha accent */}
                    <span
                      className="absolute inset-x-0 bottom-0 h-[2px] opacity-80"
                      style={{ backgroundColor: pPal.hex }}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right Panel: Day Inspector + Month Transition Dates */}
          <aside className="flex flex-col gap-gutter-md">
            {/* Selected Date Active Periods & Exact Start/End Dates */}
            <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
              <header className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-2">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Selected Calendar Date' : 'चयनित कैलेंडर तिथि'}
                  </span>
                  <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums">
                    {formatDateLocale(inspectedDate, isEn)}
                  </h2>
                </div>
                {inspectedKey === todayKey && (
                  <span className="text-xs font-semibold text-light-primary dark:text-dark-primary">
                    {isEn ? 'Active' : 'सक्रिय'}
                  </span>
                )}
              </header>

              {inspectedDetails ? (
                <div className="flex flex-col gap-3">
                  {/* 3-Level Dasha Breakdown */}
                  {(
                    [
                      {
                        level: isEn ? 'Mahadasha' : 'महादशा',
                        planet: inspectedDetails.entry.maha.planet,
                        startDate: inspectedDetails.entry.maha.startDate,
                        endDate: inspectedDetails.entry.maha.endDate,
                        pct: inspectedDetails.mahaPct,
                      },
                      {
                        level: isEn ? 'Antardasha (Bhukti)' : 'अन्तर्दशा (भुक्ति)',
                        planet: inspectedDetails.entry.antar.planet,
                        startDate: inspectedDetails.entry.antar.startDate,
                        endDate: inspectedDetails.entry.antar.endDate,
                        pct: inspectedDetails.antarPct,
                      },
                      ...(inspectedDetails.activePrat
                        ? [
                            {
                              level: isEn ? 'Pratyantardasha' : 'प्रत्यन्तर्दशा',
                              planet: inspectedDetails.activePrat.planet,
                              startDate: inspectedDetails.activePrat.startDate,
                              endDate: inspectedDetails.activePrat.endDate,
                              pct: inspectedDetails.pratPct,
                            },
                          ]
                        : []),
                    ] as const
                  ).map((row) => {
                    const pal = PLANET_PALETTE[row.planet.key];
                    return (
                      <div
                        key={row.level}
                        className={`rounded-md border ${pal.border} ${pal.softBg} p-2.5 flex flex-col gap-1.5`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {row.level}
                          </span>
                          <span className="text-xs font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {row.pct}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              openPlanetModal(
                                row.planet,
                                inspectedDetails.entry.maha.planet,
                                inspectedDetails.entry.antar.planet
                              )
                            }
                            className={`inline-flex items-center gap-1.5 text-sm font-bold hover:underline ${pal.text}`}
                            title={
                              isEn
                                ? 'View live transit, mantras & dasha remedy'
                                : 'गोचर, मंत्र व दशा उपाय देखें'
                            }
                          >
                            <span>
                              {row.planet.symbol} {getPlanetLabel(row.planet)}
                            </span>
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                              open_in_new
                            </span>
                          </button>
                          <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {formatShortDuration(
                              row.endDate.getTime() - row.startDate.getTime(),
                              isEn
                            )}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-light-surface-container-high/70 dark:bg-dark-surface-container-high/70 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${row.pct}%`, backgroundColor: pal.hex }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] font-mono tabular-nums">
                          <button
                            type="button"
                            onClick={() => jumpToDate(row.startDate)}
                            className="hover:underline text-light-on-surface dark:text-dark-on-surface"
                            title={isEn ? 'Jump to Start Date' : 'आरंभ तिथि पर जाएँ'}
                          >
                            ▶ {formatDateLocale(row.startDate, isEn)}
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpToDate(row.endDate)}
                            className="hover:underline text-light-on-surface-variant dark:text-dark-on-surface-variant"
                            title={isEn ? 'Jump to End Date' : 'समाप्ति तिथि पर जाएँ'}
                          >
                            ■ {formatDateLocale(row.endDate, isEn)}
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Transitions happening on exact clicked date */}
                  {inspectedDetails.dayEvents.length > 0 && (
                    <div className="pt-1 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1.5">
                      <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? 'Transitions on This Date' : 'इस तिथि के दशा परिवर्तन'}
                      </span>
                      {inspectedDetails.dayEvents.map((ev) => {
                        const pal = PLANET_PALETTE[ev.primaryPlanet.key];
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() =>
                              openPlanetModal(ev.primaryPlanet, ev.mahaPlanet, ev.antarPlanet)
                            }
                            className={`text-left text-xs px-2 py-1 rounded border ${pal.border} ${pal.softBg} ${pal.text} font-medium hover:underline flex items-center justify-between gap-2`}
                          >
                            <span>
                              {ev.kind.endsWith('end') ? '■ ' : '▶ '}
                              {renderBoundaryLabel(ev)}
                            </span>
                            <span className="material-symbols-outlined text-[13px] shrink-0" aria-hidden="true">
                              open_in_new
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : null}
            </section>

            {/* Transitions Falling in This Month */}
            <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `Boundaries in ${EN_MONTH_SHORT[viewMonth]} ${viewYear}`
                    : `${HINDI_MONTHS_GREGORIAN[viewMonth]} ${viewYear} की संधियाँ`}
                </h3>
                <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {transitionsInVisibleMonth.length}
                </span>
              </div>

              {transitionsInVisibleMonth.length === 0 ? (
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Steady planetary period throughout this month — no Mahadasha, Antardasha, or Pratyantardasha boundary occurs.'
                    : 'इस पूरे माह में ग्रह-दशा स्थिर रहेगी — कोई महादशा, अन्तर्दशा या प्रत्यन्तर्दशा परिवर्तन नहीं है।'}
                </p>
              ) : (
                <div className="flex flex-col gap-1.5 max-h-[280px] overflow-y-auto pr-1 overscroll-contain">
                  {transitionsInVisibleMonth.map((ev) => {
                    const pal = PLANET_PALETTE[ev.primaryPlanet.key];
                    return (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            openPlanetModal(ev.primaryPlanet, ev.mahaPlanet, ev.antarPlanet)
                          }
                          className="flex items-center gap-2 min-w-0 text-left hover:underline"
                          title={
                            isEn
                              ? 'Open planet transit, mantras & dasha remedy'
                              : 'ग्रह गोचर, मंत्र व उपाय देखें'
                          }
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: pal.hex }}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                            {ev.kind.endsWith('end') ? '■ ' : '▶ '}
                            {renderBoundaryLabel(ev)}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectedDate(ev.date)}
                          className="text-[11px] font-mono tabular-nums text-light-primary dark:text-dark-primary hover:underline shrink-0"
                        >
                          {formatDateLocale(ev.date, isEn)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </aside>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: 12-MONTH ANNUAL CALENDAR MATRIX                           */}
      {/* ================================================================= */}
      {calendarMode === 'year' && (
        <div className="flex flex-col gap-gutter-lg">
          <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-4">
            {/* Year Selector Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewYear((y) => Math.max(minYear, y - 1))}
                  disabled={viewYear <= minYear}
                  aria-label={isEn ? 'Previous Year' : 'पिछला वर्ष'}
                  className="w-8 h-8 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-40 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
                </button>
                <select
                  aria-label={isEn ? 'Select Year' : 'वर्ष चुनें'}
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-sm font-mono tabular-nums font-bold text-light-on-surface dark:text-dark-on-surface"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setViewYear((y) => Math.min(maxYear, y + 1))}
                  disabled={viewYear >= maxYear}
                  aria-label={isEn ? 'Next Year' : 'अगला वर्ष'}
                  className="w-8 h-8 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-40 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
                </button>
              </div>

              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Click any month card to open its full day-by-day calendar & boundary inspector'
                  : 'पूर्ण दैनिक विवरण देखने हेतु किसी भी माह पर क्लिक करें'}
              </span>
            </div>

            {/* 12 Mini-Months Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {Array.from({ length: 12 }, (_, mIdx) => {
                const firstDay = new Date(viewYear, mIdx, 1).getDay();
                const daysInM = new Date(viewYear, mIdx + 1, 0).getDate();
                const midEntry = findAntarForDate(new Date(viewYear, mIdx, 15));
                const midPal = midEntry ? PLANET_PALETTE[midEntry.antar.planet.key] : PLANET_PALETTE.sun;

                return (
                  <div
                    key={mIdx}
                    className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 hover:border-light-primary dark:hover:border-dark-primary p-3 flex flex-col gap-2 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setViewMonth(mIdx);
                          setCalendarMode('month');
                        }}
                        className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface hover:underline"
                      >
                        {isEn ? EN_MONTH_NAMES[mIdx] : HINDI_MONTHS_GREGORIAN[mIdx]}
                      </button>
                      {midEntry && (
                        <button
                          type="button"
                          onClick={() =>
                            openPlanetModal(
                              midEntry.antar.planet,
                              midEntry.maha.planet,
                              midEntry.antar.planet
                            )
                          }
                          className={`text-[11px] font-medium hover:underline ${midPal.text}`}
                          title={
                            isEn
                              ? 'Open planet transit, mantras & remedy'
                              : 'ग्रह गोचर, मंत्र व उपाय देखें'
                          }
                        >
                          {midEntry.maha.planet.symbol}/{midEntry.antar.planet.symbol}{' '}
                          {getPlanetLabel(midEntry.antar.planet)}
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setViewMonth(mIdx);
                        setCalendarMode('month');
                      }}
                      className="grid grid-cols-7 gap-0.5 text-center w-full"
                    >
                      {(isEn ? WEEKDAYS_SHORT_EN : WEEKDAYS_SHORT_HI).map((wd, wIdx) => (
                        <span
                          key={wIdx}
                          className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium"
                        >
                          {wd}
                        </span>
                      ))}
                      {Array.from({ length: firstDay }, (_, pad) => (
                        <span key={`pad-${pad}`} className="h-5" />
                      ))}
                      {Array.from({ length: daysInM }, (_, dIdx) => {
                        const dayNum = dIdx + 1;
                        const dObj = new Date(viewYear, mIdx, dayNum);
                        const dKey = toDateKey(dObj);
                        const entry = findAntarForDate(dObj);
                        const aKey = entry?.antar.planet.key ?? 'sun';
                        const mKey = entry?.maha.planet.key ?? 'sun';
                        const pal = PLANET_PALETTE[aKey];
                        const hasBoundary =
                          (boundaryMap.get(dKey)?.length ?? 0) > 0 ||
                          (visibleYearPratyantars.pratStartByDay.get(dKey)?.length ?? 0) > 0;
                        const dimmed =
                          planetFilter !== 'all' && aKey !== planetFilter && mKey !== planetFilter;

                        return (
                          <span
                            key={dayNum}
                            className={`h-5 rounded-[3px] flex items-center justify-center font-mono tabular-nums text-[10px] ${
                              hasBoundary
                                ? `${pal.strongBg} font-bold`
                                : `${pal.softBg} text-light-on-surface dark:text-dark-on-surface`
                            } ${dKey === todayKey ? 'ring-1 ring-light-on-surface dark:ring-dark-on-surface' : ''} ${
                              dimmed ? 'opacity-20' : ''
                            }`}
                          >
                            {dayNum}
                          </span>
                        );
                      })}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* All Dasha Start & End Dates in Selected Year */}
          <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums">
                {isEn
                  ? `All Dasha Start & End Dates in ${viewYear}`
                  : `वर्ष ${viewYear} की समस्त दशा आरंभ व समाप्ति तिथियाँ`}
              </h2>
              <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {transitionsInVisibleYear.length} {isEn ? 'events' : 'संधियाँ'}
              </span>
            </div>

            {transitionsInVisibleYear.length === 0 ? (
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'No Dasha transitions recorded in this calendar year.'
                  : 'इस वर्ष में कोई दशा परिवर्तन नहीं है।'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {transitionsInVisibleYear.map((ev) => {
                  const pal = PLANET_PALETTE[ev.primaryPlanet.key];
                  return (
                    <div
                      key={ev.id}
                      className={`rounded-md border ${pal.border} ${pal.softBg} px-3 py-2 flex items-center justify-between gap-2`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openPlanetModal(ev.primaryPlanet, ev.mahaPlanet, ev.antarPlanet)
                        }
                        className="flex flex-col min-w-0 text-left hover:underline"
                        title={
                          isEn
                            ? 'Open planet transit, mantras & remedy'
                            : 'ग्रह गोचर, मंत्र व उपाय देखें'
                        }
                      >
                        <span className={`text-xs font-semibold truncate ${pal.text}`}>
                          {ev.kind.endsWith('end') ? '■ ' : '▶ '}
                          {ev.primaryPlanet.symbol} {renderBoundaryLabel(ev)}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {formatDateLocale(ev.date, isEn)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToDate(ev.date, true)}
                        aria-label={isEn ? 'Jump to month' : 'माह खोलें'}
                        title={isEn ? 'Jump to month' : 'माह खोलें'}
                        className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          calendar_month
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 3: 120-YEAR LIFETIME COLOR-CODED DASHA ATLAS                 */}
      {/* ================================================================= */}
      {calendarMode === 'lifetime' && (
        <div className="flex flex-col gap-gutter-lg">
          {/* Proportional 120-Year Planet Ribbon */}
          <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? '120-Year Vimshottari Mahadasha Map'
                  : '१२०-वर्षीय विंशोत्तरी महादशा मानचित्र'}
              </h2>
              <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {formatDateLocale(cycleStartDate, isEn)} — {formatDateLocale(cycleEndDate, isEn)}
              </span>
            </div>

            <div className="flex w-full h-10 rounded-md overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
              {dasha.mahadashas.map((maha) => {
                const widthPct = Math.max(4, (maha.durationYears / Math.max(1, totalMahaYears)) * 100);
                const pal = PLANET_PALETTE[maha.planet.key];
                const dimmed = planetFilter !== 'all' && maha.planet.key !== planetFilter;
                return (
                  <button
                    key={maha.planet.key}
                    type="button"
                    onClick={() => jumpToDate(maha.startDate, true)}
                    style={{ width: `${widthPct}%`, backgroundColor: pal.hex }}
                    title={`${getPlanetLabel(maha.planet)}: ${formatDateLocale(maha.startDate, isEn)} – ${formatDateLocale(maha.endDate, isEn)}`}
                    className={`h-full flex items-center justify-center border-r last:border-r-0 border-white/25 text-white text-xs font-semibold truncate px-1 hover:brightness-110 transition-all ${
                      dimmed ? 'opacity-25' : ''
                    } motion-reduce:transition-none`}
                  >
                    {maha.planet.symbol} {getPlanetLabel(maha.planet).slice(0, 4)}
                  </button>
                );
              })}
            </div>
          </section>

          {/* All 9 Mahadashas × 9 Antardashas Start/End Calendar Grid */}
          <div className="flex flex-col gap-gutter-md">
            {dasha.mahadashas.map((maha) => {
              const mPal = PLANET_PALETTE[maha.planet.key];
              const mahaMatchesFilter =
                planetFilter === 'all' ||
                maha.planet.key === planetFilter ||
                maha.antardashas.some((a) => a.planet.key === planetFilter);

              return (
                <section
                  key={`${maha.planet.key}-${maha.startStrHi}`}
                  className={`rounded-lg border ${mPal.border} bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3 transition-opacity ${
                    !mahaMatchesFilter ? 'opacity-35' : ''
                  }`}
                >
                  {/* Mahadasha Header Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <button
                      type="button"
                      onClick={() => openPlanetModal(maha.planet, maha.planet, maha.planet)}
                      className="flex items-center gap-2.5 min-w-0 text-left group"
                      title={
                        isEn
                          ? 'Open planet transit, mantras & dasha remedy'
                          : 'ग्रह गोचर, मंत्र व दशा उपाय खोलें'
                      }
                    >
                      <span
                        className={`w-8 h-8 rounded-md flex items-center justify-center text-base font-bold shrink-0 ${mPal.strongBg}`}
                      >
                        {maha.planet.symbol}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface group-hover:underline">
                            {isEn
                              ? `${getPlanetLabel(maha.planet)} Mahadasha`
                              : `${maha.planet.nameHi} महादशा`}
                          </h3>
                          <span className="material-symbols-outlined text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                            open_in_new
                          </span>
                          {maha.isActive && (
                            <span className={`text-xs font-bold ${mPal.text}`}>
                              {isEn ? 'Active Now' : 'वर्तमान सक्रिय'}
                            </span>
                          )}
                          {maha.isBirthBalance && (
                            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {isEn ? 'Birth Balance' : 'जन्म शेष'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          ▶ {formatDateLocale(maha.startDate, isEn)} — ■{' '}
                          {formatDateLocale(maha.endDate, isEn)} · {maha.durationYears}{' '}
                          {isEn ? 'yrs' : 'वर्ष'} ({maha.progressPct}%)
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => jumpToDate(maha.startDate, true)}
                        className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                      >
                        {isEn ? 'Open Start' : 'आरंभ माह'}
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToDate(maha.endDate, true)}
                        className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                      >
                        {isEn ? 'Open End' : 'समाप्ति माह'}
                      </button>
                    </div>
                  </div>

                  {/* Proportional Sub-periods Strip */}
                  <div className="flex w-full h-2.5 rounded overflow-hidden border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    {maha.antardashas.map((antar) => {
                      const span = Math.max(
                        1,
                        maha.endDate.getTime() - maha.startDate.getTime()
                      );
                      const aPct = Math.max(
                        3,
                        ((antar.endDate.getTime() - antar.startDate.getTime()) / span) * 100
                      );
                      return (
                        <div
                          key={`${maha.planet.key}-${antar.planet.key}-bar`}
                          style={{
                            width: `${aPct}%`,
                            backgroundColor: PLANET_PALETTE[antar.planet.key].hex,
                          }}
                          title={`${getPlanetLabel(antar.planet)}: ${formatDateLocale(antar.startDate, isEn)} – ${formatDateLocale(antar.endDate, isEn)}`}
                        />
                      );
                    })}
                  </div>

                  {/* Antardasha Calendar Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {maha.antardashas.map((antar) => {
                      const aPal = PLANET_PALETTE[antar.planet.key];
                      const matchesAntarFilter =
                        planetFilter === 'all' ||
                        antar.planet.key === planetFilter ||
                        maha.planet.key === planetFilter;

                      return (
                        <div
                          key={`${maha.planet.key}-${antar.planet.key}`}
                          className={`rounded-md border ${
                            antar.isActive ? `ring-2 ${aPal.ring} border-transparent` : aPal.border
                          } ${aPal.softBg} p-2.5 flex flex-col gap-1.5 transition-opacity ${
                            !matchesAntarFilter ? 'opacity-25' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                openPlanetModal(antar.planet, maha.planet, antar.planet)
                              }
                              className={`inline-flex items-center gap-1 text-xs font-bold hover:underline text-left ${aPal.text}`}
                              title={
                                isEn
                                  ? `Open ${PLANET_NAME_EN[antar.planet.key]} transit, mantras & remedy`
                                  : `${antar.planet.nameHi} गोचर, मंत्र व उपाय देखें`
                              }
                            >
                              <span>
                                {maha.planet.symbol} {getPlanetLabel(maha.planet)} –{' '}
                                {antar.planet.symbol} {getPlanetLabel(antar.planet)}
                              </span>
                              <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                                open_in_new
                              </span>
                            </button>
                            <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {formatShortDuration(
                                antar.endDate.getTime() - antar.startDate.getTime(),
                                isEn
                              )}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                            <button
                              type="button"
                              onClick={() => jumpToDate(antar.startDate, true)}
                              className="hover:underline text-light-on-surface dark:text-dark-on-surface"
                            >
                              ▶ {formatDateLocale(antar.startDate, isEn)}
                            </button>
                            <button
                              type="button"
                              onClick={() => jumpToDate(antar.endDate, true)}
                              className="hover:underline text-light-on-surface-variant dark:text-dark-on-surface-variant"
                            >
                              ■ {formatDateLocale(antar.endDate, isEn)}
                            </button>
                          </div>

                          {antar.isActive && (
                            <div className="w-full h-1.5 rounded-full bg-light-surface-container-high/70 dark:bg-dark-surface-container-high/70 overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${antar.progressPct}%`,
                                  backgroundColor: aPal.hex,
                                }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* Planet Transit, Active Mantras & Dasha Psychology Remedy Modal */}
      {modalTarget && (
        <DashaPlanetModal
          planet={modalTarget.planet}
          contextMaha={modalTarget.contextMaha}
          contextAntar={modalTarget.contextAntar}
          palette={PLANET_PALETTE[modalTarget.planet.key]}
          isEn={isEn}
          isFilteredToPlanet={planetFilter === modalTarget.planet.key}
          onTogglePlanetFilter={() =>
            setPlanetFilter((prev) =>
              prev === modalTarget.planet.key ? 'all' : modalTarget.planet.key
            )
          }
          onClose={() => setModalTarget(null)}
        />
      )}
    </div>
  );
};
