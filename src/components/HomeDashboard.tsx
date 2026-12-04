import React, { useEffect, useMemo, useState } from 'react';
import {
  PanchangData,
  calculateChandraGochar,
  formatTimeShortHi,
  resolveActiveHora,
} from '../lib/vedicPanchang';
import {
  RASHI_META_TABLE,
  computeDailyRashifal,
} from '../lib/dailyRashifal';
import { getUpcomingVedicFestivals } from '../lib/vedicFestivals';
import {
  BEHAVIOUR_MOOD_META,
  BehaviourCheckInEntry,
  BehaviourMoodId,
  calculateDailyBehaviourPulse,
} from '../lib/vedicBehaviour';
import { useUserProfile } from '../context/UserProfileContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { AppLanguageMode } from '../lib/i18n';
import { WorkspaceTabId } from '../types/navigation';
import {
  HOMEPAGE_ROLE_PRESETS,
  HomepageBlockId,
} from '../types/homepageConfig';
import { SolarMuhuratDialCard } from './SolarMuhuratDialCard';

interface HomeDashboardProps {
  panchang: PanchangData;
  selectedDate: Date;
  onShiftDate: (deltaDays: number) => void;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  onNavigate: (tab: WorkspaceTabId) => void;
  behaviourLogs: BehaviourCheckInEntry[];
  onQuickMoodLog: (mood: BehaviourMoodId) => void;
  onOpenShareStudio: () => void;
}

const WEEKDAY_MANTRAS: {
  planetHi: string;
  planetEn: string;
  mantra: string;
  meaningHi: string;
  meaningEn: string;
}[] = [
  {
    planetHi: 'सूर्य बीज',
    planetEn: 'Surya Beej',
    mantra: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
    meaningHi: 'आत्मबल, स्पष्टता और प्रातःकालीन प्राण-ऊर्जा का जागरण।',
    meaningEn: 'Awakens clarity, vitality, and steady leadership energy.',
  },
  {
    planetHi: 'चन्द्र बीज',
    planetEn: 'Chandra Beej',
    mantra: 'ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः',
    meaningHi: 'मानसिक चंचलता को शांत कर भावनात्मक संतुलन देता है।',
    meaningEn: 'Calms mental restlessness and steadies emotional rhythm.',
  },
  {
    planetHi: 'मंगल बीज',
    planetEn: 'Mangal Beej',
    mantra: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
    meaningHi: 'साहस, संकल्प और ऊर्जा को रचनात्मक दिशा देता है।',
    meaningEn: 'Channels courage and high drive into constructive action.',
  },
  {
    planetHi: 'बुध बीज',
    planetEn: 'Budha Beej',
    mantra: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
    meaningHi: 'विवेक, एकाग्रता और मधुर संवाद क्षमता बढ़ाता है।',
    meaningEn: 'Sharpens intellect, focus, and articulate communication.',
  },
  {
    planetHi: 'गुरु बीज',
    planetEn: 'Guru Beej',
    mantra: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
    meaningHi: 'ज्ञान, धैर्य और शुभ निर्णयों के लिए मार्गदर्शन देता है।',
    meaningEn: 'Cultivates wisdom, patience, and ethical perspective.',
  },
  {
    planetHi: 'शुक्र बीज',
    planetEn: 'Shukra Beej',
    mantra: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
    meaningHi: 'सौंदर्य, सौहार्द और पारिवारिक सामंजस्य का पोषण करता है।',
    meaningEn: 'Nurtures harmony, gratitude, and creative refinement.',
  },
  {
    planetHi: 'शनि बीज',
    planetEn: 'Shani Beej',
    mantra: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
    meaningHi: 'अनुशासन, कर्मनिष्ठा और दीर्घकालिक स्थिरता प्रदान करता है।',
    meaningEn: 'Builds discipline, resilience, and grounded perseverance.',
  },
];

const WEEKDAY_EN = [
  'Ravivara · Sunday',
  'Somavara · Monday',
  'Mangalavara · Tuesday',
  'Budhavara · Wednesday',
  'Guruvara · Thursday',
  'Shukravara · Friday',
  'Shanivara · Saturday',
];

const PRESET_EN_LABELS: Record<string, string> = {
  'daily-panchang': 'Daily Panchang',
  'jyotish-analyst': 'Jyotish & Behaviour',
  'bhakti-sadhana': 'Bhakti & Sadhana',
};

const STORAGE_JAPA_KEY = 'astropi_daily_japa_v1';
const STORAGE_SADHANA_DAYS_KEY = 'astropi_sadhana_days_v1';

function getDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function loadJapaCount(dateKey: string): number {
  try {
    const raw = localStorage.getItem(STORAGE_JAPA_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { dateKey?: string; count?: number };
    return parsed.dateKey === dateKey && typeof parsed.count === 'number'
      ? parsed.count
      : 0;
  } catch {
    return 0;
  }
}

function loadSadhanaDays(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_SADHANA_DAYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  panchang,
  selectedDate,
  onShiftDate,
  nowMinutes,
  languageMode,
  onNavigate,
  behaviourLogs,
  onQuickMoodLog,
  onOpenShareStudio,
}) => {
  const isEn = languageMode === 'en';
  const { profile, kundali, dasha } = useUserProfile();
  const { homepageConfig, applyHomepagePreset } = useAppSettings();
  const dateKey = getDateKey(selectedDate);

  const [japaCount, setJapaCount] = useState<number>(() => loadJapaCount(dateKey));
  const [sadhanaDays, setSadhanaDays] = useState<string[]>(() => loadSadhanaDays());
  const [moreOpen, setMoreOpen] = useState(false);

  const natalMoonPlanet = useMemo(
    () => kundali.planets.find((p) => p.key === 'moon'),
    [kundali.planets]
  );
  const [selectedRashiIdx, setSelectedRashiIdx] = useState<number>(
    () => natalMoonPlanet?.rashiIndex ?? 1
  );

  // Acharya Q&A interactive state
  const [qaInput, setQaInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaAnswer, setQaAnswer] = useState<string | null>(null);
  const [qaError, setQaError] = useState<string | null>(null);

  useEffect(() => {
    setJapaCount(loadJapaCount(dateKey));
  }, [dateKey]);

  useEffect(() => {
    const handleHydrated = () => {
      setJapaCount(loadJapaCount(dateKey));
      setSadhanaDays(loadSadhanaDays());
    };
    window.addEventListener('astropi-cloud-hydrated', handleHydrated);
    return () => window.removeEventListener('astropi-cloud-hydrated', handleHydrated);
  }, [dateKey]);

  const handleIncrementJapa = () => {
    setJapaCount((prev) => {
      const next = prev >= 108 ? 1 : prev + 1;
      try {
        localStorage.setItem(STORAGE_JAPA_KEY, JSON.stringify({ dateKey, count: next }));
        window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleResetJapa = () => {
    setJapaCount(0);
    try {
      localStorage.setItem(STORAGE_JAPA_KEY, JSON.stringify({ dateKey, count: 0 }));
      window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    } catch {
      // ignore
    }
  };

  const toggleTodaySadhana = () => {
    setSadhanaDays((prev) => {
      const exists = prev.includes(dateKey);
      const next = exists
        ? prev.filter((d) => d !== dateKey)
        : [dateKey, ...prev].slice(0, 60);
      try {
        localStorage.setItem(STORAGE_SADHANA_DAYS_KEY, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeHoraState = useMemo(
    () => resolveActiveHora(panchang, nowMinutes),
    [panchang, nowMinutes]
  );

  const chandraGochar = useMemo(
    () => calculateChandraGochar(selectedDate, panchang.city, nowMinutes),
    [selectedDate, panchang.city, nowMinutes]
  );

  const dailyRashifal = useMemo(
    () => computeDailyRashifal(panchang, selectedRashiIdx),
    [panchang, selectedRashiIdx]
  );

  const behaviourPulse = useMemo(
    () => calculateDailyBehaviourPulse(panchang, kundali, dasha),
    [panchang, kundali, dasha]
  );

  const upcomingFestivals = useMemo(
    () => getUpcomingVedicFestivals(selectedDate, panchang.city, 30).slice(0, 3),
    [selectedDate, panchang.city]
  );

  const activeChoghadiya = useMemo(() => {
    const all = [...panchang.dayChoghadiya, ...panchang.nightChoghadiya];
    return (
      all.find((w) => nowMinutes >= w.startMinutes && nowMinutes < w.endMinutes) ??
      panchang.dayChoghadiya[0]
    );
  }, [panchang.dayChoghadiya, panchang.nightChoghadiya, nowMinutes]);

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
  const yogaLimb = panchang.limbs.find((l) => l.key === 'yoga');
  const karanaLimb = panchang.limbs.find((l) => l.key === 'karana');

  const todayMantra = WEEKDAY_MANTRAS[panchang.weekdayIndex] ?? WEEKDAY_MANTRAS[1];
  const todayMoodLogged = behaviourLogs.find((entry) => entry.dateKey === dateKey);

  const recent14Days = useMemo(() => {
    const list: { key: string; isToday: boolean; done: boolean }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() - i);
      const k = getDateKey(d);
      list.push({
        key: k,
        isToday: i === 0,
        done: sadhanaDays.includes(k),
      });
    }
    return list;
  }, [selectedDate, sadhanaDays]);

  const completedCount14 = recent14Days.filter((d) => d.done).length;

  const enabledBlockIds = useMemo(
    () => homepageConfig.filter((b) => b.enabled).map((b) => b.id),
    [homepageConfig]
  );

  const activePresetId = useMemo(() => {
    const enabledSet = new Set(enabledBlockIds);
    for (const preset of HOMEPAGE_ROLE_PRESETS) {
      if (
        preset.blockIds.length === enabledBlockIds.length &&
        preset.blockIds.every((id) => enabledSet.has(id))
      ) {
        return preset.id;
      }
    }
    return null;
  }, [enabledBlockIds]);

  const greetingText = useMemo(() => {
    const hour = Math.floor(nowMinutes / 60);
    const nameSuffix = profile.name.trim()
      ? `, ${profile.name.trim()}`
      : isEn
        ? ', Seeker'
        : ', साधक';
    if (hour < 12) return isEn ? `Good Morning${nameSuffix}` : `शुभ प्रभात${nameSuffix}`;
    if (hour < 17) return isEn ? `Good Afternoon${nameSuffix}` : `शुभ मध्याह्न${nameSuffix}`;
    return isEn ? `Good Evening${nameSuffix}` : `शुभ संध्या${nameSuffix}`;
  }, [nowMinutes, profile.name, isEn]);

  const handleAskAcharya = async (questionOverride?: string) => {
    const q = (questionOverride ?? qaInput).trim();
    if (!q || qaLoading) return;
    if (questionOverride) setQaInput(questionOverride);
    setQaLoading(true);
    setQaError(null);
    try {
      const res = await fetch('/api/jyotish-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          languageMode,
          kundaliContext: {
            lagnaHi: kundali.lagnaRashiNameHi,
            janmaRashiHi: kundali.avakahada.janmaRashiHi,
            janmaNakshatraHi: kundali.avakahada.janmaNakshatraHi,
            mahadashaHi: dasha.activeMahadasha.planet.nameHi,
            antardashaHi: dasha.activeAntardasha.planet.nameHi,
            todayTithiHi: tithiLimb?.nameHi ?? '',
            todayNakshatraHi: nakshatraLimb?.nameHi ?? '',
            todayMoonRashiHi: panchang.chandraRashiHi,
          },
        }),
      });
      const data = (await res.json()) as {
        answerHi?: string;
        answer?: string;
        summaryHi?: string;
        error?: string;
      };
      if (!res.ok) {
        setQaError(
          data.error ||
            (isEn ? 'Unable to reach Acharya service.' : 'आचार्य सेवा से संपर्क नहीं हो सका।')
        );
      } else {
        setQaAnswer(
          data.answerHi ||
            data.answer ||
            data.summaryHi ||
            (isEn ? 'Insight generated.' : 'मार्गदर्शन प्राप्त हुआ।')
        );
      }
    } catch {
      setQaError(
        isEn
          ? 'Network unavailable. All Panchang and Behaviour calculations remain fully available offline.'
          : 'नेटवर्क अनुपलब्ध है। सभी पंचांग व व्यवहार गणनाएँ ऑफ़लाइन पूर्णतः उपलब्ध हैं।'
      );
    } finally {
      setQaLoading(false);
    }
  };

  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');

  const renderBehaviourPulseCard = () => (
    <article
      key="astropi-behaviour-pulse"
      className="md:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
            {isEn ? 'AstroPI Behaviour Pulse' : 'AstroPI व्यवहार पल्स'} ·{' '}
            {behaviourPulse.mahadashaNameHi} / {behaviourPulse.antardashaNameHi}{' '}
            {isEn ? 'Dasha' : 'दशा'}
          </div>
          <h2 className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
            {isEn ? behaviourPulse.weatherLabelEn : behaviourPulse.weatherLabelHi}
          </h2>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono text-xl font-semibold tabular-nums text-light-tertiary dark:text-dark-tertiary">
            {behaviourPulse.harmonyScore}%
          </div>
          <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `Moon H${behaviourPulse.chandraHouseFromNatal}`
              : `चन्द्र भाव ${behaviourPulse.chandraHouseFromNatal}`}
          </div>
        </div>
      </header>

      <p className="text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
        {isEn ? behaviourPulse.mindToneEn : behaviourPulse.mindToneHi}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
          <div className="font-medium text-light-tertiary dark:text-dark-tertiary mb-1">
            {isEn ? 'Aligned Action' : 'आज का सार्थक अभ्यास'}
          </div>
          <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {isEn ? behaviourPulse.doActionEn : behaviourPulse.doActionHi}
          </p>
        </div>
        <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
          <div className="font-medium text-light-error dark:text-dark-error mb-1">
            {isEn ? 'Watch Out For' : 'मानसिक सावधानी'}
          </div>
          <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {isEn ? behaviourPulse.avoidActionEn : behaviourPulse.avoidActionHi}
          </p>
        </div>
      </div>

      {/* 1-Tap Mood Check-in */}
      <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {todayMoodLogged
              ? isEn
                ? `Logged today: ${BEHAVIOUR_MOOD_META[todayMoodLogged.mood].labelEn}`
                : `आज दर्ज मनःस्थिति: ${BEHAVIOUR_MOOD_META[todayMoodLogged.mood].labelHi}`
              : isEn
                ? 'Quick Mood Check-in (auto-tagged with Tithi & Dasha):'
                : 'त्वरित मनःस्थिति दर्ज करें (तिथि व दशा के साथ स्वतः टैग):'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('jyotish')}
            className="font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
          >
            {isEn ? 'Behaviour Hub →' : 'व्यवहार हब →'}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(BEHAVIOUR_MOOD_META) as BehaviourMoodId[]).map((moodKey) => {
            const meta = BEHAVIOUR_MOOD_META[moodKey];
            const isSelected = todayMoodLogged?.mood === moodKey;
            return (
              <button
                key={moodKey}
                type="button"
                onClick={() => onQuickMoodLog(moodKey)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                }`}
              >
                {isEn ? meta.labelEn.split(' ')[0] : meta.labelHi.split(' ')[0]}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );

  const renderBlock = (id: HomepageBlockId): React.ReactNode => {
    switch (id) {
      case 'daily-summary':
        return (
          <article
            key={id}
            className="md:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
                  {isEn ? "Today's Panchang" : 'आज का पंचांग'} · {panchang.dateStrHi}
                </div>
                <h2 className="font-headline text-2xl font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  {isEn
                    ? WEEKDAY_EN[panchang.weekdayIndex]
                    : `${panchang.weekdayHi} · ${WEEKDAY_EN[panchang.weekdayIndex].split(' · ')[0]}`}
                </h2>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onShiftDate(-1)}
                  aria-label={isEn ? 'Previous day' : 'पिछला दिन'}
                  className="w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary"
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShiftDate(1)}
                  aria-label={isEn ? 'Next day' : 'अगला दिन'}
                  className="w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary"
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>
              </div>
            </header>

            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border-y border-light-outline-variant dark:border-dark-outline-variant">
              <div className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Tithi' : 'तिथि (Tithi)'}
                </span>
                <div className="text-right">
                  <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                    {tithiLimb?.nameHi}
                  </span>
                  {tithiLimb?.endTimeMinutes !== null &&
                    tithiLimb?.endTimeMinutes !== undefined && (
                      <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant ml-2">
                        {isEn ? 'till' : 'तक'} {formatTimeShortHi(tithiLimb.endTimeMinutes)}
                      </span>
                    )}
                </div>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Nakshatra' : 'नक्षत्र (Nakshatra)'}
                </span>
                <div className="text-right">
                  <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                    {nakshatraLimb?.nameHi}
                  </span>
                  {nakshatraLimb?.endTimeMinutes !== null &&
                    nakshatraLimb?.endTimeMinutes !== undefined && (
                      <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant ml-2">
                        {isEn ? 'till' : 'तक'} {formatTimeShortHi(nakshatraLimb.endTimeMinutes)}
                      </span>
                    )}
                </div>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Yoga / Karana' : 'योग / करण'}
                </span>
                <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                  {yogaLimb?.nameHi} · {karanaLimb?.nameHi}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Sunrise / Sunset' : 'सूर्योदय / सूर्यास्त'}
                </span>
                <span className="font-mono text-sm font-medium tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {formatTimeShortHi(panchang.sunriseMinutes)} /{' '}
                  {formatTimeShortHi(panchang.sunsetMinutes)}
                </span>
              </div>
            </div>

            <footer className="flex items-center justify-between gap-2">
              <span className="text-xs text-light-secondary dark:text-dark-secondary font-medium">
                {activeHoraState.activeHora.nameHi}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('panchang')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
              >
                <span>{isEn ? 'Full Panchang' : 'संपूर्ण पंचांग'}</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </footer>
          </article>
        );

      case 'solar-dial':
        return (
          <SolarMuhuratDialCard
            key={id}
            panchang={panchang}
            nowMinutes={nowMinutes}
            languageMode={languageMode}
          />
        );

      case 'daily-mantra':
        return (
          <article
            key={id}
            className="md:col-span-3 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Daily Mantra Japa' : 'दैनिक मंत्र जप'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? `${todayMantra.planetEn} · 108 Mala`
                    : `${todayMantra.planetHi} · १०८ माला`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetJapa}
                aria-label={isEn ? 'Reset Japa count' : 'जप रीसेट करें'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
              </button>
            </header>

            <div className="flex flex-col gap-2">
              <p className="font-headline text-xl leading-snug font-semibold text-light-primary dark:text-dark-primary">
                {todayMantra.mantra}
              </p>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? todayMantra.meaningEn : todayMantra.meaningHi}
              </p>
            </div>

            <footer className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-1 font-mono tabular-nums">
                <span className="text-xl font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {japaCount}
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  / 108
                </span>
              </div>
              <button
                type="button"
                onClick={handleIncrementJapa}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-transform active:scale-95 text-xs font-medium whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  touch_app
                </span>
                <span>{isEn ? '+1 Bead' : '+१ मनका'}</span>
              </button>
            </footer>
          </article>
        );

      case 'daily-rashifal':
        return (
          <article
            key={id}
            className="md:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {dailyRashifal.rashiMeta.nameHi} {isEn ? 'Rashifal' : 'राशिफल'} ·{' '}
                  {dailyRashifal.rashiMeta.nameEn.split(' · ')[0]}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {dailyRashifal.forecast.chandrabalaLabelHi} · {dailyRashifal.forecast.toneHi}
                </p>
              </div>
              <select
                aria-label={isEn ? 'Select Moon Sign' : 'राशि चुनें'}
                value={selectedRashiIdx}
                onChange={(e) => setSelectedRashiIdx(Number(e.target.value))}
                className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2.5 py-1.5 text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
              >
                {RASHI_META_TABLE.map((r) => (
                  <option key={r.rashiIndex} value={r.rashiIndex}>
                    {isEn ? r.nameEn : `${r.nameHi} (${r.nameEn.split(' · ')[0]})`}
                  </option>
                ))}
              </select>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <div className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Career & Work' : 'कार्य व कर्मक्षेत्र'}
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface mt-1 leading-relaxed">
                  {dailyRashifal.forecast.careerHi}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <div className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Finance' : 'अर्थ व निर्णय'}
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface mt-1 leading-relaxed">
                  {dailyRashifal.forecast.financeHi}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <div className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Family & Bonds' : 'परिवार व संबंध'}
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface mt-1 leading-relaxed">
                  {dailyRashifal.forecast.familyHi}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <div className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Health & Mind' : 'स्वास्थ्य व मन'}
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface mt-1 leading-relaxed">
                  {dailyRashifal.forecast.healthHi}
                </p>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span>
                {isEn ? 'Lucky' : 'शुभ रंग/अंक'}:{' '}
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {dailyRashifal.rashiMeta.luckyColorHi} · {dailyRashifal.rashiMeta.luckyNumber}
                </strong>
              </span>
              <span className="truncate max-w-full">
                {isEn ? 'Upaya' : 'उपाय'}: {dailyRashifal.rashiMeta.dailyUpayaHi}
              </span>
            </footer>
          </article>
        );

      case 'graha-hora':
      case 'chandra-gochar':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {id === 'chandra-gochar'
                    ? isEn
                      ? 'Chandra Gochar'
                      : 'चन्द्र गोचर स्थिति'
                    : isEn
                      ? 'Graha Hora & Moon'
                      : 'ग्रह होरा व चन्द्र गोचर'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {id === 'chandra-gochar'
                    ? isEn
                      ? 'Sidereal Lunar Transit & Nakshatra Pada'
                      : 'वर्तमान चन्द्र राशि, नक्षत्र व पद'
                    : isEn
                      ? 'Live Planetary Hour & Transit'
                      : 'सक्रिय होरा व चन्द्र राशि स्थिति'}
                </p>
              </div>
              <span
                className="material-symbols-outlined text-light-secondary dark:text-dark-secondary"
                aria-hidden="true"
              >
                bedtime
              </span>
            </header>

            <div className="flex flex-col gap-2.5">
              <div className="p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {activeHoraState.activeHora.nameHi}
                  </div>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-1">
                    {activeHoraState.activeHora.descriptionHi}
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums font-medium text-light-primary dark:text-dark-primary shrink-0">
                  {formatTimeShortHi(activeHoraState.activeHora.startMinutes)}–
                  {formatTimeShortHi(activeHoraState.activeHora.endMinutes)}
                </span>
              </div>

              <div className="p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {chandraGochar.currentRashi.nameHi} {isEn ? 'Moon' : 'राशि में चन्द्र'}
                  </div>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {chandraGochar.currentNakshatraNameHi} · {isEn ? 'Pada' : 'पद'}{' '}
                    {chandraGochar.currentNakshatraPada}
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                  {Math.round(panchang.moonIllumination)}%
                </span>
              </div>
            </div>

            <footer className="flex items-center justify-between pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {activeHoraState.nextHora
                  ? `${isEn ? 'Next' : 'अगली'}: ${activeHoraState.nextHora.nameHi}`
                  : isEn
                    ? '24h Schedule'
                    : '२४-घंटे होरा'}
              </span>
              <button
                type="button"
                onClick={() => onNavigate(id === 'chandra-gochar' ? 'jyotish' : 'panchang')}
                className="font-semibold text-light-primary dark:text-dark-primary hover:underline shrink-0"
              >
                {id === 'chandra-gochar'
                  ? isEn
                    ? 'Chandra Science'
                    : 'चन्द्र विज्ञान'
                  : isEn
                    ? 'Hora Table'
                    : 'होरा सारिणी'}
              </button>
            </footer>
          </article>
        );

      case 'daily-quick-guide':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Daily Guide' : 'दैनिक मार्गदर्शिका'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Do, Avoid & Disha Shool' : 'शुभ कार्य, सावधानी व दिशाशूल'}
                </p>
              </div>
              <span
                className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary"
                aria-hidden="true"
              >
                explore
              </span>
            </header>

            <ul className="flex flex-col gap-2.5 text-xs">
              <li className="flex items-start gap-2">
                <span
                  className="material-symbols-outlined text-[16px] text-light-tertiary dark:text-dark-tertiary mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {tithiLimb?.guidanceHi ||
                    (isEn
                      ? 'Plan high-focus tasks around Abhijit Muhurat.'
                      : 'महत्वपूर्ण कार्य अभिजित मुहूर्त में प्रारंभ करें।')}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span
                  className="material-symbols-outlined text-[16px] text-light-tertiary dark:text-dark-tertiary mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {chandraGochar.currentRashi.sadhanaTipHi}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span
                  className="material-symbols-outlined text-[16px] text-light-error dark:text-dark-error mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  cancel
                </span>
                <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? 'Disha Shool' : 'दिशाशूल'}: {panchang.dishaShoolHi} (
                  {panchang.dishaShoolRemedyHi})
                </span>
              </li>
            </ul>

            <footer className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-between">
              <span>
                {isEn ? 'Choghadiya' : 'चौघड़िया'}:{' '}
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {activeChoghadiya?.nameHi ?? '—'}
                </strong>
              </span>
              {activeChoghadiya && (
                <span className="font-mono tabular-nums">
                  {formatTimeShortHi(activeChoghadiya.endMinutes)}
                </span>
              )}
            </footer>
          </article>
        );

      case 'sadhana-tracker':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Sadhana & Festivals' : 'साधना व आगामी व्रत'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? `${completedCount14}/14 Days Logged`
                    : `गत १४ दिनों में ${completedCount14} दिन पूर्ण`}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleTodaySadhana}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  sadhanaDays.includes(dateKey)
                    ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                }`}
              >
                {sadhanaDays.includes(dateKey)
                  ? isEn
                    ? 'Done Today ✓'
                    : 'आज पूर्ण ✓'
                  : isEn
                    ? 'Mark Today'
                    : 'आज दर्ज करें'}
              </button>
            </header>

            <div className="flex items-center gap-1.5 flex-wrap" aria-label="14 day Sadhana streak">
              {recent14Days.map((d) => (
                <span
                  key={d.key}
                  title={d.key}
                  className={`w-5 h-5 rounded-xs ${
                    d.done
                      ? 'bg-light-tertiary dark:bg-dark-tertiary'
                      : d.isToday
                        ? 'bg-light-secondary dark:bg-dark-secondary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
                  }`}
                />
              ))}
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
              {upcomingFestivals.slice(0, 2).map((fest) => (
                <div
                  key={fest.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-xs"
                >
                  <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                    {fest.titleHi}
                  </span>
                  <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary shrink-0">
                    {fest.dayNum} {fest.monthShortHi}
                  </span>
                </div>
              ))}
            </div>
          </article>
        );

      case 'shubh-muhurat':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <header className="flex items-start justify-between">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Muhurat & Rahu Kaal' : 'शुभ मुहूर्त व राहुकाल'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Key Auspicious & Caution Windows' : 'प्रमुख शुभ व वर्ज्य समय'}
                </p>
              </div>
              <span className="material-symbols-outlined text-light-primary dark:text-dark-primary">
                schedule
              </span>
            </header>
            <div className="flex flex-col gap-2 text-xs">
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between">
                <span className="font-semibold text-light-tertiary dark:text-dark-tertiary">
                  {isEn ? 'Abhijit Muhurat' : 'अभिजित मुहूर्त'}
                </span>
                <span className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {abhijit
                    ? `${formatTimeShortHi(abhijit.startMinutes)} – ${formatTimeShortHi(abhijit.endMinutes)}`
                    : isEn
                      ? 'None today'
                      : 'आज नहीं'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between">
                <span className="font-semibold text-light-error dark:text-dark-error">
                  {isEn ? 'Rahu Kaal' : 'राहुकाल'}
                </span>
                <span className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {rahuKaal
                    ? `${formatTimeShortHi(rahuKaal.startMinutes)} – ${formatTimeShortHi(rahuKaal.endMinutes)}`
                    : '—'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="self-end text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
            >
              {isEn ? 'All Choghadiya →' : 'संपूर्ण चौघड़िया →'}
            </button>
          </article>
        );

      case 'vedic-festivals':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <header className="flex items-start justify-between">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Upcoming Festivals & Vrats' : 'आगामी पर्व व व्रत'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Next 30 days' : 'आगामी ३० दिवस'}
                </p>
              </div>
              <span className="material-symbols-outlined text-light-secondary dark:text-dark-secondary">
                celebration
              </span>
            </header>
            <div className="flex flex-col gap-2">
              {upcomingFestivals.map((fest) => (
                <div
                  key={fest.id}
                  className="px-3 py-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                    {fest.titleHi}
                  </span>
                  <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary shrink-0">
                    {fest.dayNum} {fest.monthShortHi}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="self-end text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
            >
              {isEn ? 'Festival Calendar →' : 'पर्व कैलेंडर →'}
            </button>
          </article>
        );

      case 'daily-rituals':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <header className="flex items-start justify-between">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Daily Rituals & Sandhya' : 'दैनिक साधना व अनुष्ठान'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {panchang.weekdayHi} · {tithiLimb?.deityHi}
                </p>
              </div>
              <span className="material-symbols-outlined text-light-primary dark:text-dark-primary">
                temple_hindu
              </span>
            </header>
            <p className="text-xs leading-relaxed text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Light a lamp at sunset (${formatTimeShortHi(panchang.sunsetMinutes)}) and recite ${todayMantra.planetEn} or pause for 5 minutes of silent breathwork.`
                : `सूर्यास्त (${formatTimeShortHi(panchang.sunsetMinutes)}) पर दीप प्रज्वलन कर ${todayMantra.planetHi} मंत्र अथवा ५ मिनट शांत प्राणायाम करें।`}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('pooja')}
              className="self-end text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
            >
              {isEn ? 'Open Bhakti Library →' : 'भक्ति व पूजा संग्रह →'}
            </button>
          </article>
        );

      case 'lunar-phase-calendar':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <header className="flex items-start justify-between">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Lunar Phase & Paksha' : 'चन्द्र कला व पक्ष स्थिति'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {panchang.purnimantaMonthHi} · {panchang.pakshaHi}
                </p>
              </div>
              <span className="font-mono text-lg font-bold tabular-nums text-light-secondary dark:text-dark-secondary">
                {Math.round(panchang.moonIllumination)}%
              </span>
            </header>
            <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {tithiLimb?.nameHi} · {panchang.chandraRashiHi} {isEn ? 'Moon' : 'राशि'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="self-end text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
            >
              {isEn ? 'Monthly Calendar →' : 'मासिक कैलेंडर →'}
            </button>
          </article>
        );

      case 'vedic-insights':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <span className="text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
              {isEn ? 'Daily Vedic Principle' : 'दैनिक वैदिक अंतर्दृष्टि'}
            </span>
            <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              {tithiLimb?.nameHi} ({tithiLimb?.deityHi})
            </h2>
            <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {tithiLimb?.guidanceHi}
            </p>
          </article>
        );

      case 'astronomy-fact':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <span className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
              {isEn ? 'Surya Siddhanta Astronomy' : 'सूर्य सिद्धांत · खगोल तथ्य'}
            </span>
            <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Lahiri Sidereal Ayanamsha' : 'लाहिड़ी चित्रपक्ष अयनांश'}
            </h2>
            <p className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {panchang.ayanamsa.toFixed(3)}° · {panchang.ayanaHi} · {panchang.rituHi}
            </p>
          </article>
        );

      case 'jyotish-qa':
        return (
          <article
            key={id}
            className="md:col-span-12 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-4"
          >
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Jyotish Acharya & Behaviour Q&A' : 'ज्योतिष आचार्य एवं व्यवहार प्रश्नोत्तरी'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? `Grounded in ${kundali.lagnaRashiNameHi} Lagna · ${dasha.activeMahadasha.planet.nameHi} Mahadasha · Today's ${nakshatraLimb?.nameHi ?? ''} Transit`
                    : `${kundali.lagnaRashiNameHi} लग्न · ${dasha.activeMahadasha.planet.nameHi} महादशा · आज का ${nakshatraLimb?.nameHi ?? ''} गोचर आधारित`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('kundali')}
                className="text-xs font-medium text-light-primary dark:text-dark-primary hover:underline self-start sm:self-auto"
              >
                {isEn ? 'Edit Birth Profile →' : 'जन्म विवरण संपादित करें →'}
              </button>
            </header>

            <div className="flex flex-wrap gap-2">
              {(isEn
                ? [
                    `How does today's ${nakshatraLimb?.nameHi ?? ''} Moon affect my focus and communication?`,
                    `What behavioural habits work best during ${dasha.activeMahadasha.planet.nameHi} Mahadasha?`,
                    'When is the best Muhurat window today for an important decision?',
                  ]
                : [
                    `आज का ${nakshatraLimb?.nameHi ?? ''} चन्द्र गोचर मेरे मन और संवाद को कैसे प्रभावित करेगा?`,
                    `${dasha.activeMahadasha.planet.nameHi} महादशा में कौन-सी दैनिक आदतें सर्वश्रेष्ठ हैं?`,
                    'आज महत्वपूर्ण निर्णय लेने के लिए सर्वश्रेष्ठ शुभ मुहूर्त कौन-सा है?',
                  ]
              ).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleAskAcharya(prompt)}
                  className="px-3 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                handleAskAcharya();
              }}
            >
              <input
                type="text"
                value={qaInput}
                onChange={(e) => setQaInput(e.target.value)}
                placeholder={
                  isEn
                    ? 'Ask Acharya about your Kundali, active Dasha, emotions, or today’s Muhurat...'
                    : 'अपनी कुंडली, दशा, मानसिक प्रवृत्ति या आज के मुहूर्त के बारे में प्रश्न पूछें...'
                }
                className="flex-1 min-h-[42px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline px-3.5 focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              />
              <button
                type="submit"
                disabled={qaLoading || !qaInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[42px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container disabled:opacity-50 text-xs font-semibold whitespace-nowrap"
              >
                <span>
                  {qaLoading
                    ? isEn
                      ? 'Consulting...'
                      : 'विश्लेषण जारी...'
                    : isEn
                      ? 'Ask Acharya'
                      : 'प्रश्न पूछें'}
                </span>
              </button>
            </form>

            {qaError && (
              <div className="p-3 rounded-lg border border-light-error/30 bg-light-error-container/50 dark:bg-dark-error-container/30 text-xs text-light-on-error-container dark:text-dark-on-error-container">
                {qaError}
              </div>
            )}

            {qaAnswer && (
              <div className="p-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface whitespace-pre-line">
                {qaAnswer}
              </div>
            )}
          </article>
        );
    }
  };

  // Build final ordered Bento elements, inserting AstroPI Behaviour Pulse right after the top trio (or at start if fewer blocks)
  const orderedBentoElements = useMemo(() => {
    const elements: React.ReactNode[] = [];
    const pulseInsertIdx = Math.min(3, enabledBlockIds.length);
    enabledBlockIds.forEach((id, idx) => {
      if (idx === pulseInsertIdx) {
        elements.push(renderBehaviourPulseCard());
      }
      elements.push(renderBlock(id));
    });
    if (enabledBlockIds.length <= pulseInsertIdx) {
      elements.push(renderBehaviourPulseCard());
    }
    return elements;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    enabledBlockIds,
    panchang,
    nowMinutes,
    languageMode,
    japaCount,
    sadhanaDays,
    selectedRashiIdx,
    behaviourPulse,
    todayMoodLogged,
    qaInput,
    qaLoading,
    qaAnswer,
    qaError,
  ]);

  return (
    <div className="flex flex-col gap-6">
      {/* Editorial Greeting + Samvat + Role Preset & Share Strip */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-5">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs font-medium text-light-secondary dark:text-dark-secondary">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              wb_twilight
            </span>
            <span>
              {isEn
                ? `Vikram Samvat ${panchang.vikramSamvat} · ${panchang.purnimantaMonthHi} ${panchang.pakshaHi} · ${tithiLimb?.nameHi ?? ''}`
                : `विक्रम संवत् ${panchang.vikramSamvat} · ${panchang.purnimantaMonthHi} ${panchang.pakshaHi} · ${tithiLimb?.nameHi ?? ''}`}
            </span>
          </div>
          <h1 className="font-headline text-3xl md:text-4xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            {greetingText}
          </h1>
        </div>

        {/* Role Presets + Share Card + Customize */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Dashboard Focus">
          {HOMEPAGE_ROLE_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => applyHomepagePreset(preset.blockIds)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                {active && (
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    check
                  </span>
                )}
                <span>{isEn ? PRESET_EN_LABELS[preset.id] ?? preset.labelHi : preset.labelHi}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenShareStudio}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-light-primary/40 dark:border-dark-primary/40 text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 text-xs font-semibold whitespace-nowrap transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              auto_awesome_mosaic
            </span>
            <span>{isEn ? 'Share Card' : 'शेयर कार्ड'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary text-xs font-medium whitespace-nowrap transition-colors"
            title={isEn ? 'Customize Homepage Widgets' : 'होमपेज विजेट कस्टमाइज़ करें'}
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              dashboard_customize
            </span>
            <span className="hidden sm:inline">{isEn ? 'Customize' : 'सजाएँ'}</span>
          </button>
        </div>
      </section>

      {/* Intent-Driven Action Gateway (Behavioral Choice Hub to Eliminate Confusion) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('panchang')}
          className="text-left rounded-2xl border border-amber-500/30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 hover:border-light-primary dark:hover:border-light-primary transition-all group flex flex-col justify-between gap-3 shadow-sm hover:shadow"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-lg group-hover:scale-105 transition-transform">
              🧭
            </div>
            <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:translate-x-1 transition-transform">
              arrow_forward
            </span>
          </div>
          <div>
            <h2 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Plan Time & Muhurats' : 'समय व मुहूर्त योजना'}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-relaxed">
              {isEn ? 'Live Choghadiya, Rahu Kaal, Abhijit & travel Disha Shool.' : 'लाइव चौघड़िया, राहुकाल, अभिजित व दिशाशूल जाँचें।'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('jyotish')}
          className="text-left rounded-2xl border border-emerald-500/30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 hover:border-light-primary dark:hover:border-light-primary transition-all group flex flex-col justify-between gap-3 shadow-sm hover:shadow"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-lg group-hover:scale-105 transition-transform">
              🧠
            </div>
            <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:translate-x-1 transition-transform">
              arrow_forward
            </span>
          </div>
          <div>
            <h2 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Mind & Dasha Psychology' : 'मनोविज्ञान व दशा पल्स'}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-relaxed">
              {isEn ? 'Daily mental energy pulse, behavioral check-ins & Dasha rhythms.' : 'दैनिक मानसिक ऊर्जा पल्स, व्यवहार लॉग व दशा स्वभाव।'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pooja')}
          className="text-left rounded-2xl border border-purple-500/30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 hover:border-light-primary dark:hover:border-light-primary transition-all group flex flex-col justify-between gap-3 shadow-sm hover:shadow"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-lg group-hover:scale-105 transition-transform">
              🪔
            </div>
            <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:translate-x-1 transition-transform">
              arrow_forward
            </span>
          </div>
          <div>
            <h2 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Soul & Daily Rituals' : 'साधना व भक्ति संग्रह'}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-relaxed">
              {isEn ? 'Mantra Japa counter, Chalisa, Stotras & Aarti sanctuary.' : 'मंत्र जप काउंटर, चालीसा, स्तोत्र व आरती संग्रह।'}
            </p>
          </div>
        </button>
      </section>

      {/* Broadsheet 12-Column Customizable Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        {orderedBentoElements}
      </section>

      {/* Progressive Disclosure: More Daily Insights & Astronomy Drawer */}
      <section className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4">
        <button
          type="button"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((v) => !v)}
          className="w-full flex items-center justify-between py-2 text-left text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors"
        >
          <span className="font-title text-sm font-semibold">
            {isEn
              ? 'More Daily Blocks: Surya Siddhanta Ayanamsha, Tithi Insight & Sandhya Vandan'
              : 'अतिरिक्त दैनिक खंड: सूर्य सिद्धांत अयनांश, तिथि ज्ञान व संध्या वंदन'}
          </span>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {moreOpen ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {moreOpen && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3">
            <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
                {isEn ? 'Surya Siddhanta · Astronomy' : 'सूर्य सिद्धांत · खगोल'}
              </span>
              <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Lahiri Sidereal Offset' : 'लाहिड़ी अयनांश व ऋतु'}
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                {panchang.ayanamsa.toFixed(3)}° · {panchang.ayanaHi} · {panchang.rituHi}
              </p>
            </article>

            <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
                {isEn ? 'Daily Vedic Principle' : 'दैनिक तिथि तत्व'}
              </span>
              <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {tithiLimb?.nameHi} ({tithiLimb?.deityHi})
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {tithiLimb?.guidanceHi}
              </p>
            </article>

            <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-primary dark:text-dark-primary">
                {isEn ? 'Evening Ritual' : 'संध्या वंदन'}
              </span>
              <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Lamp Lighting & Breathwork' : 'दीप प्रज्वलन व गायत्री ध्यान'}
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Sunset at ${formatTimeShortHi(panchang.sunsetMinutes)} — pause for 3 calm rounds of Gayatri Mantra or mindful breathing.`
                  : `सूर्यास्त ${formatTimeShortHi(panchang.sunsetMinutes)} पर दीप प्रज्वलन कर ३ बार शांत गायत्री मंत्र या प्राणायाम करें।`}
              </p>
            </article>
          </div>
        )}
      </section>
    </div>
  );
};
