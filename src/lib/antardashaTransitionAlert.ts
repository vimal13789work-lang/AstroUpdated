import { attachDashaAlertPlain, type PlainReading, withPlain } from './plainReading';
import { KundaliData } from './vedicKundali';
import {
  DashaPlanetKey,
  DashaPlanetMeta,
  MahadashaPeriod,
  AntardashaPeriod,
  VimshottariResult,
  formatShortHindiDate,
} from './vimshottariDasha';
import {
  DEEP_DASHA_PLANET_PROFILES,
  HOUSE_THEMES,
} from './vedicDashaPsychology';

export const ANTARDASHA_ALERT_LEAD_DAYS = 7;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const PLANET_NAME_EN: Record<DashaPlanetKey, string> = {
  sun: 'Sun (Surya)',
  moon: 'Moon (Chandra)',
  mars: 'Mars (Mangal)',
  mercury: 'Mercury (Budha)',
  jupiter: 'Jupiter (Guru)',
  venus: 'Venus (Shukra)',
  saturn: 'Saturn (Shani)',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

const PLANET_SHORT_EN: Record<DashaPlanetKey, string> = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

export interface AntardashaTransitionAlertInfo {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  isWithinWindow: boolean;
  daysUntil: number;
  windowProgressPct: number;
  isMahadashaShiftAlso: boolean;
  eventDate: Date;
  eventDateKey: string;
  eventDateStrHi: string;
  eventDateStrEn: string;
  countdownLabelHi: string;
  countdownLabelEn: string;
  currentMaha: DashaPlanetMeta;
  currentAntar: DashaPlanetMeta;
  incomingMaha: DashaPlanetMeta;
  incomingAntar: DashaPlanetMeta;
  currentAntarNameEn: string;
  incomingAntarNameEn: string;
  incomingShortEn: string;
  incomingArchetypeHi: string;
  incomingArchetypeEn: string;
  psychologicalShiftSummaryHi: string;
  psychologicalShiftSummaryEn: string;
  manasShiftHi: string;
  manasShiftEn: string;
  buddhiShiftHi: string;
  buddhiShiftEn: string;
  watchoutSignalHi: string;
  watchoutSignalEn: string;
  groundingHabitHi: string;
  groundingHabitEn: string;
  pranayamaLabelHi: string;
  pranayamaLabelEn: string;
  tattvaLabelHi: string;
  tattvaLabelEn: string;
  gunaSummaryHi: string;
  gunaSummaryEn: string;
  natalHouseContextHi: string | null;
  natalHouseContextEn: string | null;
  peaceMantraHi: string;
  peaceMantraTranslit: string;
  urgencyLevel: 'imminent' | 'approaching';
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function formatCountdown(daysUntil: number): { hi: string; en: string } {
  if (daysUntil <= 0) {
    return { hi: 'आज संधि काल (० दिन)', en: 'Transition Today (0d)' };
  }
  if (daysUntil === 1) {
    return { hi: 'कल संधि काल (१ दिन शेष)', en: 'Tomorrow (1 day left)' };
  }
  if (daysUntil <= 7) {
    return { hi: `${daysUntil} दिन शेष`, en: `${daysUntil} days remaining` };
  }
  const months = Math.floor(daysUntil / 30.437);
  if (months >= 1) {
    return {
      hi: `${months} माह (${daysUntil} दिन) शेष`,
      en: `In ~${months} mo (${daysUntil}d)`,
    };
  }
  return { hi: `${daysUntil} दिन शेष`, en: `In ${daysUntil} days` };
}

function getNatalDignityNote(
  dignity: string,
  planetNameHi: string,
  planetNameEn: string
): { hi: string; en: string } {
  switch (dignity) {
    case 'exalted':
      return {
        hi: `उच्च राशि में होने से ${planetNameHi} का प्रभाव उच्च स्पष्टता व आत्मबल देगा`,
        en: `exalted placement amplifies ${planetNameEn}'s clarity and composure`,
      };
    case 'own':
      return {
        hi: `स्वराशि में होने से ${planetNameHi} स्वाभाविक संतुलन प्रदान करेंगे`,
        en: `own-sign strength stabilizes ${planetNameEn}'s expression`,
      };
    case 'friend':
      return {
        hi: `मित्र राशि में होने से सहयोगात्मक व सौम्य परिवर्तन मिलेगा`,
        en: `friendly sign placement supports smooth adaptation`,
      };
    case 'debilitated':
      return {
        hi: `नीच स्थिति के कारण संवेदनशीलता बढ़ सकती है — अतिरिक्त सजगता सहायक रहेगी`,
        en: `debilitated placement calls for gentle emotional pacing and grounding`,
      };
    case 'enemy':
      return {
        hi: `शत्रु राशि में होने से प्रारंभिक सप्ताह में आंतरिक घर्षण संभव है`,
        en: `inimical sign suggests mindful discipline during initial adjustment`,
      };
    default:
      return {
        hi: `सम स्थिति में संतुलित और क्रमिक रूपांतरण होगा`,
        en: `neutral placement yields steady, balanced adaptation`,
      };
  }
}

function evaluateAntardashaTransitionAlertCore(
  dasha: VimshottariResult,
  referenceDate: Date,
  kundali?: KundaliData,
  leadDays: number = ANTARDASHA_ALERT_LEAD_DAYS
): AntardashaTransitionAlertInfo | null {
  const refDay = startOfLocalDay(referenceDate);
  const refNoonMs = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    12,
    0,
    0,
    0
  ).getTime();

  // Flatten chronological Maha + Antar sequence across the full 120-year Vimshottari tree
  const sequence: { maha: MahadashaPeriod; antar: AntardashaPeriod }[] = [];
  for (const maha of dasha.mahadashas) {
    for (const antar of maha.antardashas) {
      sequence.push({ maha, antar });
    }
  }

  if (sequence.length < 2) return null;

  let currentIdx = sequence.findIndex(
    ({ antar }) =>
      refNoonMs >= antar.startDate.getTime() && refNoonMs < antar.endDate.getTime()
  );

  if (currentIdx < 0) {
    currentIdx = sequence.findIndex(
      ({ maha, antar }) =>
        maha.planet.key === dasha.activeMahadasha.planet.key &&
        antar.planet.key === dasha.activeAntardasha.planet.key &&
        antar.startDate.getTime() === dasha.activeAntardasha.startDate.getTime()
    );
  }

  if (currentIdx < 0 || currentIdx + 1 >= sequence.length) return null;

  const current = sequence[currentIdx];
  const incoming = sequence[currentIdx + 1];

  const eventDate = startOfLocalDay(incoming.antar.startDate);
  const daysUntil = Math.max(
    0,
    Math.round((eventDate.getTime() - refDay.getTime()) / MS_PER_DAY)
  );
  const isWithinWindow = daysUntil >= 0 && daysUntil <= leadDays;
  const isMahadashaShiftAlso =
    current.maha.planet.key !== incoming.maha.planet.key;

  const clampedWindowDays = Math.min(leadDays, Math.max(0, daysUntil));
  const windowProgressPct = isWithinWindow
    ? Math.round(((leadDays - clampedWindowDays) / leadDays) * 100)
    : 0;

  const currentProfile = DEEP_DASHA_PLANET_PROFILES[current.antar.planet.key];
  const incomingProfile = DEEP_DASHA_PLANET_PROFILES[incoming.antar.planet.key];

  const currentAntarNameEn = PLANET_NAME_EN[current.antar.planet.key];
  const incomingAntarNameEn = PLANET_NAME_EN[incoming.antar.planet.key];
  const incomingShortEn = PLANET_SHORT_EN[incoming.antar.planet.key];
  const currentShortEn = PLANET_SHORT_EN[current.antar.planet.key];

  const eventDateKey = toDateKey(eventDate);
  const eventDateStrHi = formatShortHindiDate(eventDate);
  const eventDateStrEn = eventDate.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const countdown = formatCountdown(daysUntil);

  const psychologicalShiftSummaryHi = isMahadashaShiftAlso
    ? `${current.maha.planet.nameHi} महादशा के समापन के साथ ${incoming.maha.planet.nameHi} महादशा व अन्तर्दशा प्रारंभ होने जा रही है। चेतना “${currentProfile.archetypeHi}” से निकलकर “${incomingProfile.archetypeHi}” की ओर गहराई से मुड़ेगी।`
    : `${current.maha.planet.nameHi} महादशा में सक्रिय भाव ${current.antar.planet.nameHi} (“${currentProfile.archetypeHi}”) से बदलकर ${incoming.antar.planet.nameHi} (“${incomingProfile.archetypeHi}”) में प्रवेश कर रहा है। ${incoming.antar.planet.antardashaNuanceHi}`;

  const psychologicalShiftSummaryEn = isMahadashaShiftAlso
    ? `Your ${current.maha.planet.nameHi} Mahadasha concludes as a new ${incomingShortEn} Mahadasha & Antardasha begins. Expect a deep baseline pivot from ${currentProfile.archetypeEn.toLowerCase()} toward ${incomingProfile.archetypeEn.toLowerCase()}.`
    : `Within ${PLANET_SHORT_EN[current.maha.planet.key]} Mahadasha, your daily cognitive filter transitions from ${currentShortEn}'s ${currentProfile.archetypeEn.toLowerCase()} into ${incomingShortEn}'s ${incomingProfile.archetypeEn.toLowerCase()}.`;

  const incomingNatal = kundali?.planets.find(
    (p) => p.key === incoming.antar.planet.key
  );
  let natalHouseContextHi: string | null = null;
  let natalHouseContextEn: string | null = null;

  if (incomingNatal) {
    const houseTheme = HOUSE_THEMES[incomingNatal.house];
    const dig = getNatalDignityNote(
      incomingNatal.dignity,
      incoming.antar.planet.nameHi,
      incomingShortEn
    );
    if (houseTheme) {
      natalHouseContextHi = `कुंडली के ${houseTheme.nameHi} (${houseTheme.domainHi}) से जुड़कर ${dig.hi}।`;
      natalHouseContextEn = `Activates your natal ${houseTheme.nameEn} (${houseTheme.domainEn}); ${dig.en}.`;
    }
  }

  return {
    id: `antar-transition-${current.maha.planet.key}-${current.antar.planet.key}-to-${incoming.maha.planet.key}-${incoming.antar.planet.key}-${eventDateKey}`,
    isWithinWindow,
    daysUntil,
    windowProgressPct,
    isMahadashaShiftAlso,
    eventDate,
    eventDateKey,
    eventDateStrHi,
    eventDateStrEn,
    countdownLabelHi: countdown.hi,
    countdownLabelEn: countdown.en,
    currentMaha: current.maha.planet,
    currentAntar: current.antar.planet,
    incomingMaha: incoming.maha.planet,
    incomingAntar: incoming.antar.planet,
    currentAntarNameEn,
    incomingAntarNameEn,
    incomingShortEn,
    incomingArchetypeHi: incomingProfile.archetypeHi,
    incomingArchetypeEn: incomingProfile.archetypeEn,
    psychologicalShiftSummaryHi,
    psychologicalShiftSummaryEn,
    manasShiftHi:
      incomingProfile.antahkarana.manas.impulsePatternHi ??
      incomingProfile.antahkarana.manas.descHi,
    manasShiftEn:
      incomingProfile.antahkarana.manas.impulsePatternEn ??
      incomingProfile.antahkarana.manas.descEn,
    buddhiShiftHi:
      incomingProfile.antahkarana.buddhi.decisionStyleHi ??
      incomingProfile.antahkarana.buddhi.descHi,
    buddhiShiftEn:
      incomingProfile.antahkarana.buddhi.decisionStyleEn ??
      incomingProfile.antahkarana.buddhi.descEn,
    watchoutSignalHi:
      incomingProfile.shadow.warningSignalsHi[0] ??
      incomingProfile.shadow.coreDistortionHi,
    watchoutSignalEn:
      incomingProfile.shadow.warningSignalsEn[0] ??
      incomingProfile.shadow.coreDistortionEn,
    groundingHabitHi:
      incomingProfile.sattvavajaya.dailyGroundingHabitsHi[0] ??
      incoming.antar.planet.sadhanaUpayaHi,
    groundingHabitEn:
      incomingProfile.sattvavajaya.dailyGroundingHabitsEn[0] ??
      incomingProfile.sattvavajaya.psychologicalTherapyEn,
    pranayamaLabelHi: `${incomingProfile.sattvavajaya.pranayamaNameHi} (${incomingProfile.sattvavajaya.pranayamaRatio})`,
    pranayamaLabelEn: `${incomingProfile.sattvavajaya.pranayamaNameEn}`,
    tattvaLabelHi: incomingProfile.tattva.nameHi,
    tattvaLabelEn: incomingProfile.tattva.nameEn,
    gunaSummaryHi: `${incomingProfile.guna.dominantHi} · सत्त्व ${incomingProfile.guna.sattvaPct}% / रजस ${incomingProfile.guna.rajasPct}% / तमस ${incomingProfile.guna.tamasPct}%`,
    gunaSummaryEn: `${incomingProfile.guna.dominantEn} · Sattva ${incomingProfile.guna.sattvaPct}% / Rajas ${incomingProfile.guna.rajasPct}% / Tamas ${incomingProfile.guna.tamasPct}%`,
    natalHouseContextHi,
    natalHouseContextEn,
    peaceMantraHi: incomingProfile.sattvavajaya.peaceMantraHi,
    peaceMantraTranslit: incomingProfile.sattvavajaya.peaceMantraTranslit,
    urgencyLevel: daysUntil <= 2 || isMahadashaShiftAlso ? 'imminent' : 'approaching',
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function evaluateAntardashaTransitionAlert(
  ...args: Parameters<typeof evaluateAntardashaTransitionAlertCore>
): ReturnType<typeof evaluateAntardashaTransitionAlertCore> {
  return withPlain(attachDashaAlertPlain, evaluateAntardashaTransitionAlertCore(...args));
}
