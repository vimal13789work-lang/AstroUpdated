/**
 * एक ही जन्म, एक ही शहर, एक ही तारीख: सब इंजनों के नतीजे JSON में।
 * timeZone.test.ts इसे अलग-अलग समय-क्षेत्र के "फ़ोन" पर चलाकर मिलाता है।
 */
import { INDIAN_CITIES } from '../../src/data/indianCities';
import { evaluateAllShastrasForTimeSpan, formatEasyMoment, todaySpan } from '../../src/lib/allShastraTimeSpanEngine';
import { appWall } from '../../src/lib/cityTime';
import { calculateAshtakavarga } from '../../src/lib/ashtakavarga';
import { evaluateAntardashaTransitionAlert } from '../../src/lib/antardashaTransitionAlert';
import { calculateLiveKPRulingPlanets, calculateKPAstrology } from '../../src/lib/kpAstrologyEngine';
import { computeTarabalaAndChandrabala } from '../../src/lib/dailyTimingIntelligence';
import { evaluateGrahanCatalog, scanVakriRetrogradeWindows } from '../../src/lib/grahanAndVakri';
import { calculateJaiminiProfile } from '../../src/lib/jaiminiSutramEngine';
import { evaluateKundaliGocharTiming } from '../../src/lib/kundaliTimingEngine';
import { buildLalKitabDeepSuite } from '../../src/lib/lalKitabDeepEngine';
import { generateLifeEventsPrediction } from '../../src/lib/lifeEventsPrediction';
import { buildMonthlyCosmicTrend } from '../../src/lib/monthlyCosmicTrend';
import { computeUpcomingPlanetaryIngresses } from '../../src/lib/planetaryIngress';
import { shastraReports } from '../../src/lib/shastraHub';
import { calculateVarshaMonths, calculateVarshaphal } from '../../src/lib/varshaphalAndPrashna';
import { getUpcomingVedicFestivals } from '../../src/lib/vedicFestivals';
import { calculateVedicKundali } from '../../src/lib/vedicKundali';
import { calculateVedicPanchang } from '../../src/lib/vedicPanchang';
import { calculateVimshottariDasha } from '../../src/lib/vimshottariDasha';
import { computeUpcomingVratParanaList } from '../../src/lib/vratParanaCalculator';

const city = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const now = new Date(2026, 11, 27, 13, 40);
const birth = { birthDateStr: '1995-08-15', birthTimeStr: '07:30' };
const k = calculateVedicKundali({ name: 'T', ...birth, city, referenceDate: now });
const sky = calculateVedicKundali({ name: 'G', birthDateStr: '2026-12-27', birthTimeStr: '13:40', city, referenceDate: now });
const av = calculateAshtakavarga(k);
const dasha = calculateVimshottariDasha({ ...birth, cityId: city.id, cityNameHi: city.nameHi, tzOffset: city.tzOffset, isDefault: false }, now);
const panchang = calculateVedicPanchang(now, city);
const span = (startDateTime: Date, endDateTime: Date) =>
  evaluateAllShastrasForTimeSpan({ startDateTime, endDateTime, kundali: k, ashtakavargaReport: av, profile: { name: 'T', ...birth }, birthCity: city, currentCity: city, languageMode: 'hi' } as unknown as Parameters<typeof evaluateAllShastrasForTimeSpan>[0]);
const today = todaySpan(now);

const jobs: Record<string, () => unknown> = {
  kundali: () => k,
  sky: () => sky,
  panchang: () => panchang,
  dasha: () => dasha,
  bala: () => computeTarabalaAndChandrabala(k, panchang),
  spanDay: () => span(today.start, today.end),
  spanYear: () => span(now, new Date(2027, 11, 27, 13, 40)),
  moment: () => formatEasyMoment(now.toISOString(), true, false),
  varshaphal: () => calculateVarshaphal(k, 2026, city, now),
  months: () => calculateVarshaMonths(k, calculateVarshaphal(k, 2026, city, now), city, now),
  kp: () => calculateKPAstrology(k, now),
  kpNow: () => calculateLiveKPRulingPlanets(new Date(Date.UTC(2026, 11, 27, 8, 10)), city),
  jaimini: () => calculateJaiminiProfile(k),
  timing: () => evaluateKundaliGocharTiming({ nativeChart: k, panchang, selectedDate: now, city, activityId: 'career_growth', horizon: 'week' } as unknown as Parameters<typeof evaluateKundaliGocharTiming>[0]),
  // 'आज' असली घड़ी से आता है, इसलिए उसे अलग रखते हैं
  month: () => buildMonthlyCosmicTrend(now, city, k).days.map((d) => ({ ...d, isToday: undefined })),
  clock: () => [appWall(Date.UTC(2026, 11, 27, 19, 0), city), appWall(Date.UTC(2026, 5, 1, 0, 0), city)],
  ingress: () => computeUpcomingPlanetaryIngresses({ anchorDate: now, horizonDays: 180, natalMoonRashiIndex: 0, natalLagnaRashiIndex: 4 } as unknown as Parameters<typeof computeUpcomingPlanetaryIngresses>[0]),
  grahan: () => evaluateGrahanCatalog(now, city, k),
  vakri: () => scanVakriRetrogradeWindows(now, city, k),
  festivals: () => getUpcomingVedicFestivals(now, city, 45),
  parana: () => computeUpcomingVratParanaList(now, city, 30),
  lalKitab: () => buildLalKitabDeepSuite(k, av, now),
  lifeEvents: () => generateLifeEventsPrediction(k, dasha, now),
  antarAlert: () => evaluateAntardashaTransitionAlert(dasha, now),
  nadi: () => shastraReports(k, av, now).nadi(),
};

const two = (n: number) => String(n).padStart(2, '0');
/** Date को उसके अपने (शहर वाले) अंकों से लिखो, फ़ोन के समय-क्षेत्र से नहीं */
const plain = (v: unknown, raw = false): unknown => {
  if (v instanceof Date) return `${v.getFullYear()}-${two(v.getMonth() + 1)}-${two(v.getDate())} ${two(v.getHours())}:${two(v.getMinutes())}`;
  if (Array.isArray(v)) return v.map((x) => plain(x, raw));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([key, x]) => !/iso|Ms$/i.test(key) && !(raw && x instanceof Date)).map(([key, x]) => [key, plain(x, raw)]));
  return v;
};
/** इनमें Date असली पल है (दिखने वाली तारीख शब्दों में अलग है), इसलिए सिर्फ़ शब्द मिलाते हैं */
const RAW = new Set(['varshaphal', 'months']);
const out: Record<string, unknown> = {};
for (const [name, job] of Object.entries(jobs)) out[name] = plain(job(), RAW.has(name));
process.stdout.write(JSON.stringify(out));
