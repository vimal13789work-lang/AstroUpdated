import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PanchangData } from '../../lib/vedicPanchang';
import {
  BEHAVIOUR_MOOD_META,
  BehaviourCheckInEntry,
  BehaviourMoodId,
  calculateDailyBehaviourPulse,
  computeNatalBehaviourProfile,
} from '../../lib/vedicBehaviour';
import { calculateAshtakootaMilan } from '../../lib/ashtakootaMilan';
import { calculateCouplePowerDominanceReport } from '../../lib/grahaPowerAndDominance';
import { INDIAN_CITIES } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface BehaviourHubViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  behaviourLogs: BehaviourCheckInEntry[];
  onAddBehaviourLog: (entry: {
    mood: BehaviourMoodId;
    energy: number;
    focus: number;
    note: string;
  }) => void;
  onDeleteBehaviourLog: (id: string) => void;
}

interface AiBehaviourInsight {
  headline: string;
  mindPattern: string;
  communicationCue: string;
  decisionTiming: string;
  groundingHabit: string;
}

interface VaraLifestyleItem {
  weekdayIndex: number;
  dayHi: string;
  dayEn: string;
  grahaHi: string;
  grahaEn: string;
  focusHi: string;
  focusEn: string;
  idealForHi: string;
  idealForEn: string;
  groundingHi: string;
  groundingEn: string;
}

const WEEKLY_VEDIC_PLANNER: VaraLifestyleItem[] = [
  {
    weekdayIndex: 0,
    dayHi: 'रविवार',
    dayEn: 'Sunday',
    grahaHi: 'सूर्य',
    grahaEn: 'Sun',
    focusHi: 'दृष्टि, आत्मबल व साप्ताहिक संकल्प',
    focusEn: 'Vision, Vitality & Weekly Planning',
    idealForHi: 'लक्ष्य समीक्षा, नेतृत्व निर्णय, पिता/वरिष्ठ संवाद',
    idealForEn: 'Goal reviews, leadership clarity, family elders',
    groundingHi: 'सूर्य अर्घ्य व १० मिनट प्रातः धूप',
    groundingEn: 'Surya Arghya & 10m morning sunlight',
  },
  {
    weekdayIndex: 1,
    dayHi: 'सोमवार',
    dayEn: 'Monday',
    grahaHi: 'चन्द्र',
    grahaEn: 'Moon',
    focusHi: 'मनःशांति, गृह-संतुलन व संवेदनशील संवाद',
    focusEn: 'Emotional Calm, Home & Empathic Listening',
    idealForHi: 'रचनात्मक विचार, परिवार समय, शांत कार्य-योजना',
    idealForEn: 'Creative ideation, home rhythm, calm alignment',
    groundingHi: 'गुनगुना जल व संध्या अनुलोम-विलोम',
    groundingEn: 'Hydration & evening alternate-nostril breathing',
  },
  {
    weekdayIndex: 2,
    dayHi: 'मंगलवार',
    dayEn: 'Tuesday',
    grahaHi: 'मंगल',
    grahaEn: 'Mars',
    focusHi: 'साहस, अवरोध-निराकरण व शारीरिक ऊर्जा',
    focusEn: 'Execution, Problem-Solving & Physical Drive',
    idealForHi: 'लंबित कठिन कार्य, तकनीकी समस्या, व्यायाम',
    idealForEn: 'Hard overdue tasks, technical fixes, exercise',
    groundingHi: 'तीव्र प्रतिक्रिया से पूर्व ३ धीमी श्वास',
    groundingEn: '3 slow breaths before sharp responses',
  },
  {
    weekdayIndex: 3,
    dayHi: 'बुधवार',
    dayEn: 'Wednesday',
    grahaHi: 'बुध',
    grahaEn: 'Mercury',
    focusHi: 'विवेक, लेखन, वित्त व स्पष्ट संवाद',
    focusEn: 'Analysis, Writing, Finance & Clear Dialogue',
    idealForHi: 'बजट, अनुबंध, अध्ययन, बातचीत व प्रस्तुति',
    idealForEn: 'Budgets, contracts, study, key negotiations',
    groundingHi: 'डिजिटल शोर कम कर लिखित सूची बनाएँ',
    groundingEn: 'Reduce screen noise; write 3 clear priorities',
  },
  {
    weekdayIndex: 4,
    dayHi: 'गुरुवार',
    dayEn: 'Thursday',
    grahaHi: 'बृहस्पति',
    grahaEn: 'Jupiter',
    focusHi: 'ज्ञान, दीर्घकालिक निवेश व परामर्श',
    focusEn: 'Wisdom, Mentorship & Long-Term Growth',
    idealForHi: 'सीखना, सिखाना, रणनीतिक विस्तार, दान-धर्म',
    idealForEn: 'Learning, mentoring, long-term strategy, giving',
    groundingHi: 'कृतज्ञता के ३ बिंदु लिखें',
    groundingEn: 'Journal 3 grounded points of gratitude',
  },
  {
    weekdayIndex: 5,
    dayHi: 'शुक्रवार',
    dayEn: 'Friday',
    grahaHi: 'शुक्र',
    grahaEn: 'Venus',
    focusHi: 'संबंध-मधुरता, कला व सौंदर्य-संतुलन',
    focusEn: 'Relationships, Craft, Harmony & Aesthetics',
    idealForHi: 'दांपत्य संवाद, टीम सामंजस्य, कलात्मक कार्य',
    idealForEn: 'Partner time, design craft, social harmony',
    groundingHi: 'संयमित भोग व सचेत विश्राम',
    groundingEn: 'Mindful rest without sensory overload',
  },
  {
    weekdayIndex: 6,
    dayHi: 'शनिवार',
    dayEn: 'Saturday',
    grahaHi: 'शनि',
    grahaEn: 'Saturn',
    focusHi: 'अनुशासन, व्यवस्था व अधूरे कार्यों की पूर्ति',
    focusEn: 'Discipline, Decluttering & Steady Closure',
    idealForHi: 'सफ़ाई, बकाया निपटान, दीर्घकालिक नियम',
    idealForEn: 'Organizing, closing backlogs, durable habits',
    groundingHi: 'धीमी सैर व संध्या दीपदान',
    groundingEn: 'Unrushed walk & quiet evening lamp',
  },
];

export const BehaviourHubView: React.FC<BehaviourHubViewProps> = ({
  panchang,
  selectedDate,
  languageMode,
  behaviourLogs,
  onAddBehaviourLog,
  onDeleteBehaviourLog,
}) => {
  const isEn = languageMode === 'en';
  const {
    profile,
    kundali,
    dasha,
    effectiveMilanPerson1,
    effectiveMilanPerson2,
  } = useUserProfile();

  const [mood, setMood] = useState<BehaviourMoodId>('calm');
  const [energy, setEnergy] = useState<number>(4);
  const [focus, setFocus] = useState<number>(4);
  const [note, setNote] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const [chartGroupBy, setChartGroupBy] = useState<'nakshatra' | 'mood'>('nakshatra');
  const [logMoodFilter, setLogMoodFilter] = useState<'all' | BehaviourMoodId>('all');

  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachResult, setCoachResult] = useState<AiBehaviourInsight | null>(null);

  const natalProfile = useMemo(() => computeNatalBehaviourProfile(kundali), [kundali]);
  const dailyPulse = useMemo(
    () => calculateDailyBehaviourPulse(panchang, kundali, dasha),
    [panchang, kundali, dasha]
  );

  // Partner relationship energy balance via deterministic Graha Power & Dominance engine
  const coupleDominance = useMemo(() => {
    const city1 =
      INDIAN_CITIES.find((c) => c.id === effectiveMilanPerson1.cityId) ?? INDIAN_CITIES[0];
    const city2 =
      INDIAN_CITIES.find((c) => c.id === effectiveMilanPerson2.cityId) ?? INDIAN_CITIES[0];
    const milan = calculateAshtakootaMilan(
      {
        name: effectiveMilanPerson1.name,
        birthDateStr: effectiveMilanPerson1.birthDateStr,
        birthTimeStr: effectiveMilanPerson1.birthTimeStr,
        city: city1,
      },
      {
        name: effectiveMilanPerson2.name,
        birthDateStr: effectiveMilanPerson2.birthDateStr,
        birthTimeStr: effectiveMilanPerson2.birthTimeStr,
        city: city2,
      },
      selectedDate
    );
    return calculateCouplePowerDominanceReport(milan.person1, milan.person2);
  }, [effectiveMilanPerson1, effectiveMilanPerson2, selectedDate]);

  // Correlation data aggregated from saved check-in logs
  const correlationData = useMemo(() => {
    const bucketMap = new Map<
      string,
      { label: string; energySum: number; focusSum: number; count: number }
    >();
    for (const entry of behaviourLogs) {
      const key =
        chartGroupBy === 'nakshatra'
          ? entry.nakshatraHi || (isEn ? 'Unknown' : 'अज्ञात')
          : isEn
            ? BEHAVIOUR_MOOD_META[entry.mood].labelEn
            : BEHAVIOUR_MOOD_META[entry.mood].labelHi;
      const existing = bucketMap.get(key) ?? {
        label: key,
        energySum: 0,
        focusSum: 0,
        count: 0,
      };
      existing.energySum += entry.energy;
      existing.focusSum += entry.focus;
      existing.count += 1;
      bucketMap.set(key, existing);
    }
    return Array.from(bucketMap.values())
      .map((b) => ({
        name: b.label.length > 12 ? `${b.label.slice(0, 11)}…` : b.label,
        fullName: b.label,
        energy: Number((b.energySum / b.count).toFixed(1)),
        focus: Number((b.focusSum / b.count).toFixed(1)),
        count: b.count,
      }))
      .slice(0, 8);
  }, [behaviourLogs, chartGroupBy, isEn]);

  const filteredLogs = useMemo(() => {
    if (logMoodFilter === 'all') return behaviourLogs;
    return behaviourLogs.filter((l) => l.mood === logMoodFilter);
  }, [behaviourLogs, logMoodFilter]);

  const avgMetrics = useMemo(() => {
    if (behaviourLogs.length === 0) return { avgEnergy: 0, avgFocus: 0, topNakshatra: '—' };
    const energySum = behaviourLogs.reduce((s, e) => s + e.energy, 0);
    const focusSum = behaviourLogs.reduce((s, e) => s + e.focus, 0);
    const bestByNakshatra = new Map<string, { score: number; count: number }>();
    for (const e of behaviourLogs) {
      if (!e.nakshatraHi) continue;
      const prev = bestByNakshatra.get(e.nakshatraHi) ?? { score: 0, count: 0 };
      prev.score += e.energy + e.focus;
      prev.count += 1;
      bestByNakshatra.set(e.nakshatraHi, prev);
    }
    let topNakshatra = '—';
    let topAvg = -1;
    bestByNakshatra.forEach((v, k) => {
      const avg = v.score / v.count;
      if (avg > topAvg) {
        topAvg = avg;
        topNakshatra = k;
      }
    });
    return {
      avgEnergy: Number((energySum / behaviourLogs.length).toFixed(1)),
      avgFocus: Number((focusSum / behaviourLogs.length).toFixed(1)),
      topNakshatra,
    };
  }, [behaviourLogs]);

  const handleSaveCheckIn = () => {
    onAddBehaviourLog({ mood, energy, focus, note });
    setNote('');
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2400);
  };

  const handleFetchBehaviourCoach = async () => {
    if (coachLoading) return;
    setCoachLoading(true);
    setCoachError(null);
    try {
      const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
      const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
      const res = await fetch('/api/behaviour-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lagnaHi: kundali.lagnaRashiNameHi,
          chandraRashiHi: kundali.avakahada.janmaRashiHi,
          nakshatraHi: kundali.avakahada.janmaNakshatraHi,
          mahadashaHi: dasha.activeMahadasha.planet.nameHi,
          antardashaHi: dasha.activeAntardasha.planet.nameHi,
          todayTithiHi: tithiLimb?.nameHi ?? '',
          todayNakshatraHi: nakshatraLimb?.nameHi ?? '',
          currentMood: BEHAVIOUR_MOOD_META[mood].labelHi,
          focusNote: note,
          languageMode,
        }),
      });
      const data = (await res.json()) as AiBehaviourInsight & { error?: string };
      if (!res.ok) {
        setCoachError(
          data.error ||
            pickLang(
              languageMode,
              'AI व्यवहार कोच अभी अनुपलब्ध है — नीचे दिया स्थानीय वैदिक विश्लेषण पूर्णतः सक्रिय है।',
              'AI Behaviour Coach temporarily unavailable — deterministic Vedic guidance remains active.'
            )
        );
      } else {
        setCoachResult(data);
      }
    } catch {
      setCoachError(
        pickLang(
          languageMode,
          'नेटवर्क ऑफ़लाइन है — स्थानीय वैदिक व्यवहार विश्लेषण सक्रिय है।',
          'Network offline — deterministic Vedic Behaviour analysis remains active.'
        )
      );
    } finally {
      setCoachLoading(false);
    }
  };

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - dailyPulse.harmonyScore / 100);

  return (
    <div className="flex flex-col gap-6">
      {/* Row 1: Natal Mind & Temperament Matrix (7 cols) + Today's Mind-State Pulse (5 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <article className="lg:col-span-7 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col justify-between gap-5">
          <header className="flex flex-col gap-1">
            <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
              {pickLang(languageMode, 'जन्म स्वभाव मैट्रिक्स', 'Natal Mind & Temperament Matrix')}
              {' · '}
              {profile.name}
              {' · '}
              {natalProfile.ganaHi}
              {' · '}
              {natalProfile.tattvaHi}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {isEn ? natalProfile.archetypeEn : natalProfile.archetypeHi}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(
                languageMode,
                `लग्न: ${kundali.lagnaRashiNameHi} · जन्म राशि: ${kundali.avakahada.janmaRashiHi} · जन्म नक्षत्र: ${kundali.avakahada.janmaNakshatraHi}`,
                `Lagna: ${kundali.lagnaRashiNameHi} · Moon Sign: ${kundali.avakahada.janmaRashiHi} · Janma Nakshatra: ${kundali.avakahada.janmaNakshatraHi}`
              )}
            </p>
          </header>

          <div className="divide-y divide-light-outline-variant/80 dark:divide-dark-outline-variant/80">
            {[
              [
                pickLang(languageMode, 'चिंतन व विश्लेषण शैली', 'Cognitive Style'),
                isEn ? natalProfile.cognitiveStyleEn : natalProfile.cognitiveStyleHi,
              ],
              [
                pickLang(languageMode, 'भावनात्मक शक्ति', 'Emotional Strength'),
                isEn ? natalProfile.emotionalStrengthEn : natalProfile.emotionalStrengthHi,
              ],
              [
                pickLang(languageMode, 'तनाव व अवरोध संकेत', 'Stress Trigger'),
                isEn ? natalProfile.stressTriggerEn : natalProfile.stressTriggerHi,
              ],
              [
                pickLang(languageMode, 'संवाद व संबंध सूत्र', 'Communication Cue'),
                isEn ? natalProfile.communicationCueEn : natalProfile.communicationCueHi,
              ],
              [
                pickLang(languageMode, 'निर्णय गति व ताल', 'Decision Cadence'),
                isEn ? natalProfile.decisionCadenceEn : natalProfile.decisionCadenceHi,
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline"
              >
                <span className="sm:col-span-4 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {label}
                </span>
                <span className="sm:col-span-8 text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {value}
                </span>
              </div>
            ))}
          </div>

          <footer className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
            <span className="text-xs font-semibold text-light-primary dark:text-dark-primary">
              {isEn ? dailyPulse.activeDashaThemeEn : dailyPulse.activeDashaThemeHi}
            </span>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? dailyPulse.relationshipCueEn : dailyPulse.relationshipCueHi}
            </p>
          </footer>
        </article>

        {/* Active Dasha & Chandra Transit Mind-State */}
        <article className="lg:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-6 flex flex-col justify-between gap-5">
          <header className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
                {pickLang(languageMode, 'चन्द्र गोचर व दशा मनोभाव', 'Transit Chandra & Dasha Mind-State')}
              </div>
              <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {isEn ? dailyPulse.weatherLabelEn : dailyPulse.weatherLabelHi}
              </h2>
            </div>
            <div className="shrink-0 relative w-24 h-24 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-24 h-24 -rotate-90" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  className="text-light-surface-container-high dark:text-dark-surface-container-high"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className={
                    dailyPulse.harmonyScore >= 72
                      ? 'text-light-tertiary dark:text-dark-tertiary'
                      : dailyPulse.harmonyScore >= 55
                        ? 'text-light-secondary dark:text-dark-secondary'
                        : 'text-light-error dark:text-dark-error'
                  }
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono tabular-nums text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                  {dailyPulse.harmonyScore}%
                </span>
                <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(languageMode, 'संतुलन', 'Harmony')}
                </span>
              </div>
            </div>
          </header>

          <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {pickLang(
                languageMode,
                `चन्द्र गोचर भाव ${dailyPulse.chandraHouseFromNatal}`,
                `Transit Moon in House ${dailyPulse.chandraHouseFromNatal}`
              )}
              {' · '}
            </span>
            {isEn ? dailyPulse.mindToneEn : dailyPulse.mindToneHi}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex flex-col gap-1.5">
              <h3 className="text-xs font-semibold text-light-tertiary dark:text-dark-tertiary">
                {pickLang(languageMode, 'आज क्या करें', 'Align With Today')}
              </h3>
              <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? dailyPulse.doActionEn : dailyPulse.doActionHi}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <h3 className="text-xs font-semibold text-light-error dark:text-dark-error">
                {pickLang(languageMode, 'आज किससे बचें', 'Watch Out For')}
              </h3>
              <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? dailyPulse.avoidActionEn : dailyPulse.avoidActionHi}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>
              {pickLang(languageMode, 'सक्रिय दशा', 'Active Dasha')}:{' '}
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {dasha.activeMahadasha.planet.nameHi}–{dasha.activeAntardasha.planet.nameHi}
              </strong>
            </span>
            <span className="font-mono tabular-nums">
              {panchang.chandraRashiHi} · {panchang.pakshaHi}
            </span>
          </div>
        </article>
      </section>

      {/* Row 2: Daily Mood/Energy/Focus Check-In + AI Coach (5 cols) & Correlation Chart + Reflection Log (7 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <article className="lg:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-4">
          <header>
            <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
              {pickLang(languageMode, 'स्वतः पंचांग व दशा टैगिंग', 'Auto-Tagged with Live Panchang & Dasha')}
            </div>
            <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {pickLang(languageMode, 'दैनिक मनःस्थिति, ऊर्जा व एकाग्रता लॉग', 'Daily Mood, Energy & Focus Check-In')}
            </h2>
          </header>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {(Object.keys(BEHAVIOUR_MOOD_META) as BehaviourMoodId[]).map((m) => {
              const selected = mood === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap truncate ${
                    selected
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                  }`}
                >
                  {isEn ? BEHAVIOUR_MOOD_META[m].labelEn : BEHAVIOUR_MOOD_META[m].labelHi}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(languageMode, 'ऊर्जा स्तर', 'Energy')}
                </span>
                <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {energy} / 5
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={energy}
                onChange={(e) => setEnergy(Number(e.target.value))}
                className="accent-light-primary dark:accent-dark-primary"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(languageMode, 'एकाग्रता', 'Focus')}
                </span>
                <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {focus} / 5
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={focus}
                onChange={(e) => setFocus(Number(e.target.value))}
                className="accent-light-tertiary dark:accent-dark-tertiary"
              />
            </label>
          </div>

          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={pickLang(
              languageMode,
              'आज मन की स्पष्टता, संवाद या तनाव का प्रमुख अनुभव लिखें (वैकल्पिक)...',
              'Optional reflection: What shaped your clarity, focus, or emotional state today?'
            )}
            className="w-full rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveCheckIn}
              className="px-4 min-h-[40px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap"
            >
              {justSaved
                ? pickLang(languageMode, 'लॉग सहेजा गया ✓', 'Check-In Saved ✓')
                : pickLang(languageMode, 'चेक-इन सहेजें', 'Save Check-In')}
            </button>
            <button
              type="button"
              onClick={handleFetchBehaviourCoach}
              disabled={coachLoading}
              className="px-4 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary disabled:opacity-50 whitespace-nowrap"
            >
              {coachLoading
                ? pickLang(languageMode, 'मार्गदर्शन तैयार हो रहा है...', 'Synthesizing Guidance...')
                : pickLang(languageMode, 'व्यक्तिगत व्यवहार मार्गदर्शन', 'Get AI Behaviour Guidance')}
            </button>
          </div>

          {coachError && (
            <p className="text-xs text-light-error dark:text-dark-error pt-1">{coachError}</p>
          )}

          {coachResult && (
            <div className="pt-4 mt-1 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2 text-xs">
              <h3 className="font-headline text-base font-semibold text-light-primary dark:text-dark-primary">
                {coachResult.headline}
              </h3>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {coachResult.mindPattern}
              </p>
              <div className="grid grid-cols-1 gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <p>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">
                    {pickLang(languageMode, 'संवाद सूत्र:', 'Communication:')}
                  </strong>{' '}
                  {coachResult.communicationCue}
                </p>
                <p>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">
                    {pickLang(languageMode, 'निर्णय समय:', 'Decision Timing:')}
                  </strong>{' '}
                  {coachResult.decisionTiming}
                </p>
                <p className="text-light-tertiary dark:text-dark-tertiary">
                  <strong>{pickLang(languageMode, 'संतुलन अभ्यास:', 'Grounding Habit:')}</strong>{' '}
                  {coachResult.groundingHabit}
                </p>
              </div>
            </div>
          )}
        </article>

        {/* Correlation Analytics & Filterable History */}
        <article className="lg:col-span-7 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-5">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
                {pickLang(languageMode, 'नक्षत्र व मनःस्थिति सहसंबंध विश्लेषण', 'Nakshatra & Mood Correlation Analytics')}
              </div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {pickLang(languageMode, 'ऊर्जा व एकाग्रता पैटर्न', 'Energy & Focus Pattern Chart')}
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => setChartGroupBy('nakshatra')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  chartGroupBy === 'nakshatra'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {pickLang(languageMode, 'नक्षत्र अनुसार', 'By Nakshatra')}
              </button>
              <button
                type="button"
                onClick={() => setChartGroupBy('mood')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  chartGroupBy === 'mood'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {pickLang(languageMode, 'मनःस्थिति अनुसार', 'By Mood')}
              </button>
            </div>
          </header>

          {/* Compact Tabular KPI Row */}
          <div className="grid grid-cols-3 gap-4 py-3 border-y border-light-outline-variant dark:border-dark-outline-variant">
            <div>
              <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'कुल प्रविष्टियाँ', 'Total Check-Ins')}
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {behaviourLogs.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'औसत ऊर्जा / एकाग्रता', 'Avg Energy / Focus')}
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-light-primary dark:text-dark-primary mt-0.5">
                {behaviourLogs.length > 0 ? `${avgMetrics.avgEnergy} / ${avgMetrics.avgFocus}` : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'सर्वोच्च संतुलन नक्षत्र', 'Peak Balance Nakshatra')}
              </div>
              <div className="text-sm font-semibold text-light-tertiary dark:text-dark-tertiary mt-1 truncate">
                {avgMetrics.topNakshatra}
              </div>
            </div>
          </div>

          {correlationData.length === 0 ? (
            <div className="py-8 px-4 text-center rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-2xl text-light-secondary dark:text-dark-secondary">
                analytics
              </span>
              <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                {pickLang(
                  languageMode,
                  'आपका पहला व्यवहार लॉग दर्ज होते ही यहाँ नक्षत्र–ऊर्जा ग्राफ़ बन जाएगा।',
                  'Log your first check-in on the left to unlock live Nakshatra & Mood correlation charts.'
                )}
              </p>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
                {pickLang(
                  languageMode,
                  'हर प्रविष्टि स्वतः आज की तिथि, नक्षत्र और विंशोत्तरी दशा से जुड़ती है ताकि आप अपने मानसिक पैटर्न पहचान सकें।',
                  'Every check-in is automatically stamped with Tithi, Nakshatra, and Vimshottari Dasha so recurring cognitive rhythms become clear.'
                )}
              </p>
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={correlationData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="energy"
                    name={pickLang(languageMode, 'ऊर्जा (Energy)', 'Energy')}
                    fill="#855400"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                  <Bar
                    dataKey="focus"
                    name={pickLang(languageMode, 'एकाग्रता (Focus)', 'Focus')}
                    fill="#003E32"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Filterable Dasha Reflection Check-In Log */}
          <div className="flex flex-col gap-3 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(
                  languageMode,
                  `दशा व पंचांग प्रविष्टियाँ (${filteredLogs.length})`,
                  `Dasha & Panchang Check-In Log (${filteredLogs.length})`
                )}
              </h3>
              <div className="flex items-center gap-1 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setLogMoodFilter('all')}
                  className={`px-2.5 py-1 rounded text-xs transition-colors whitespace-nowrap ${
                    logMoodFilter === 'all'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {pickLang(languageMode, 'सभी', 'All')}
                </button>
                {(Object.keys(BEHAVIOUR_MOOD_META) as BehaviourMoodId[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLogMoodFilter(m)}
                    className={`px-2.5 py-1 rounded text-xs transition-colors whitespace-nowrap ${
                      logMoodFilter === m
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {isEn ? BEHAVIOUR_MOOD_META[m].labelEn : BEHAVIOUR_MOOD_META[m].labelHi}
                  </button>
                ))}
              </div>
            </div>

            {filteredLogs.length > 0 && (
              <div className="divide-y divide-light-outline-variant/70 dark:divide-dark-outline-variant/70 max-h-[220px] overflow-y-auto pr-1">
                {filteredLogs.slice(0, 15).map((entry) => (
                  <div
                    key={entry.id}
                    className="py-2.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {isEn
                            ? BEHAVIOUR_MOOD_META[entry.mood].labelEn
                            : BEHAVIOUR_MOOD_META[entry.mood].labelHi}
                        </span>
                        <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          E {entry.energy}/5 · F {entry.focus}/5
                        </span>
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          · {entry.dateKey} · {entry.tithiHi} · {entry.nakshatraHi} · {entry.mahadashaHi}–{entry.antardashaHi}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="mt-1 text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                          {entry.note}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteBehaviourLog(entry.id)}
                      aria-label={pickLang(languageMode, 'प्रविष्टि हटाएँ', 'Delete check-in')}
                      className="text-light-outline dark:text-dark-outline hover:text-light-error dark:hover:text-dark-error p-1 shrink-0"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </article>
      </section>

      {/* Row 3: Relationship Dynamics (6 cols) & 7-Day Vedic Lifestyle Planner (6 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <article className="lg:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col justify-between gap-4">
          <header className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
                {pickLang(languageMode, 'पारस्परिक व्यवहार व ऊर्जा संतुलन', 'Relationship Energy & Behavioural Dynamics')}
              </div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {coupleDominance.person1Name} × {coupleDominance.person2Name}
              </h2>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono tabular-nums text-xl font-bold text-light-tertiary dark:text-dark-tertiary">
                {coupleDominance.energyMatchPct}%
              </div>
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'ऊर्जा सामंजस्य', 'Energy Match')}
              </div>
            </div>
          </header>

          <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {coupleDominance.householdBossHeadlineHi} — {coupleDominance.householdBossDetailHi}
          </p>

          <div className="flex flex-col gap-3">
            {coupleDominance.lifeFields.slice(0, 4).map((field) => {
              const total = Math.max(1, field.person1Score + field.person2Score);
              const p1Pct = Math.round((field.person1Score / total) * 100);
              return (
                <div key={field.id} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                      {field.titleHi}
                    </span>
                    <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      {field.person1Score} : {field.person2Score}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden flex">
                    <div
                      className="h-full bg-light-primary dark:bg-dark-primary"
                      style={{ width: `${p1Pct}%` }}
                    />
                    <div
                      className="h-full bg-light-tertiary dark:bg-dark-tertiary"
                      style={{ width: `${100 - p1Pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {field.precautionHi}
                  </p>
                </div>
              );
            })}
          </div>

          <footer className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-wrap items-center justify-between gap-2">
            <span>
              {pickLang(languageMode, 'प्रभाव जोखिम:', 'Dominance Risk:')}{' '}
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {coupleDominance.overpoweringRiskLabelHi}
              </strong>
            </span>
            <span>
              {pickLang(
                languageMode,
                'कुंडली → मिलान टैब से साथी विवरण बदलें',
                'Switch partner profiles in Kundali → Guna Milan'
              )}
            </span>
          </footer>
        </article>

        {/* 7-Day Weekday (Vara) Vedic Lifestyle Planner */}
        <article className="lg:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-6 flex flex-col gap-4">
          <header>
            <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
              {pickLang(languageMode, 'सप्तवार ग्रह-अनुरूप जीवनचर्या', '7-Day Planetary Behavioural Rhythm')}
            </div>
            <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {pickLang(languageMode, 'साप्ताहिक वैदिक व्यवहार नियोजक', 'Weekly Vedic Lifestyle Planner')}
            </h2>
          </header>

          <div className="divide-y divide-light-outline-variant/80 dark:divide-dark-outline-variant/80">
            {WEEKLY_VEDIC_PLANNER.map((day) => {
              const isToday = day.weekdayIndex === panchang.weekdayIndex;
              return (
                <div
                  key={day.weekdayIndex}
                  className={`py-2.5 px-2.5 -mx-2.5 rounded-lg flex flex-col gap-0.5 ${
                    isToday
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-primary/40 dark:border-dark-primary/40'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? day.dayEn : day.dayHi} · {isEn ? day.grahaEn : day.grahaHi}
                      {isToday && (
                        <span className="ml-2 text-light-primary dark:text-dark-primary font-semibold">
                          ({pickLang(languageMode, 'आज', 'Today')})
                        </span>
                      )}
                    </span>
                    <span className="text-light-secondary dark:text-dark-secondary font-medium truncate">
                      {isEn ? day.focusEn : day.focusHi}
                    </span>
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-wrap justify-between gap-x-3">
                    <span>{isEn ? day.idealForEn : day.idealForHi}</span>
                    <span className="text-light-tertiary dark:text-dark-tertiary">
                      {isEn ? day.groundingEn : day.groundingHi}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </section>
    </div>
  );
};
