import type { PlainReading } from '../../lib/plainReading';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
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
import { downloadIcsFile } from '../../lib/icsExporter';
import { SmallResultPill } from '../common/SmallResultPill';
import { useOnChartChange, useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { VedicAmbientSoundscapePanel } from '../bhakti/VedicAmbientSoundscapePanel';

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
    actualMood?: BehaviourMoodId;
    actualEnergy?: number;
    actualFocus?: number;
    alignmentScore?: number;
    reflectionNote?: string;
  }) => void;
  onDeleteBehaviourLog: (id: string) => void;
  onSelectDate?: (date: Date) => void;
  onShiftDate?: (delta: number) => void;
  onOpenShareStudio?: () => void;
}

export type BehaviourHubSubTab =
  | 'overview'
  | 'trend'
  | 'reflection'
  | 'comparison'
  | 'ask-why';

interface AiBehaviourInsight {
  headline: string;
  mindPattern: string;
  communicationCue: string;
  decisionTiming: string;
  groundingHabit: string;
  plain?: PlainReading;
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
  onSelectDate,
  onShiftDate,
  onOpenShareStudio,
}) => {
  const isEn = languageMode === 'en';
  const {
    profile,
    kundali,
    dasha,
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
    effectiveMilanPerson1,
    effectiveMilanPerson2,
  } = useUserProfile();

  const [activeTab, setActiveTab] = useState<BehaviourHubSubTab>('overview');

  // Daily Check-in & Prediction State
  const [mood, setMood] = useState<BehaviourMoodId>('calm');
  const [energy, setEnergy] = useState<number>(4);
  const [focus, setFocus] = useState<number>(4);
  const [note, setNote] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  // Daily Journal & Reflection State (Prediction vs Reality)
  const [actualMood, setActualMood] = useState<BehaviourMoodId>('calm');
  const [actualEnergy, setActualEnergy] = useState<number>(4);
  const [actualFocus, setActualFocus] = useState<number>(4);
  const [reflectionNote, setReflectionNote] = useState('');
  const [reflectionSaved, setReflectionSaved] = useState(false);

  // Analytics & Filtering
  const [chartGroupBy, setChartGroupBy] = useState<'nakshatra' | 'mood'>('nakshatra');
  const [trendRange, setTrendRange] = useState<'7d' | '30d'>('7d');
  const [logMoodFilter, setLogMoodFilter] = useState<'all' | BehaviourMoodId>('all');

  // AI Behaviour Coach & Q&A
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachResult, setCoachResult] = useState<AiBehaviourInsight | null>(null);
  const chartRef = useOnChartChange(() => {
    setCoachResult(null);
    setCoachError(null);
  });
  const [customQuestion, setCustomQuestion] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [calendarToast, setCalendarToast] = useState(false);

  // Calculated Vedic Profiles
  const natalProfile = useMemo(() => computeNatalBehaviourProfile(kundali), [kundali]);
  const dailyPulse = useMemo(
    () => calculateDailyBehaviourPulse(panchang, kundali, dasha),
    [panchang, kundali, dasha]
  );
  const tithiLimb = useMemo(() => panchang.limbs.find((l) => l.key === 'tithi'), [panchang]);
  const nakshatraLimb = useMemo(() => panchang.limbs.find((l) => l.key === 'nakshatra'), [panchang]);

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

  // Check if today is the selected date
  const isSelectedDateToday = useMemo(() => {
    const today = new Date();
    return (
      today.getFullYear() === selectedDate.getFullYear() &&
      today.getMonth() === selectedDate.getMonth() &&
      today.getDate() === selectedDate.getDate()
    );
  }, [selectedDate]);

  // Selected date key formatted as YYYY-MM-DD
  const selectedDateKey = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [selectedDate]);

  // Existing check-in for current date if available
  const existingLogForDate = useMemo(() => {
    return behaviourLogs.find((l) => l.dateKey === selectedDateKey);
  }, [behaviourLogs, selectedDateKey]);

  // Swipeable week strip data (7 days prior, selected day, 6 days ahead)
  const weekStrip = useMemo(() => {
    const days: {
      date: Date;
      isToday: boolean;
      isSelected: boolean;
      dayHi: string;
      dayEn: string;
      dateNum: number;
      monthStr: string;
      dateKey: string;
      hasLog: boolean;
    }[] = [];
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
      today.getDate()
    ).padStart(2, '0')}`;

    const loggedDateKeys = new Set(behaviourLogs.map((l) => l.dateKey));

    for (let i = -7; i <= 6; i++) {
      const d = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() + i
      );
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const dayHiShort = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'][d.getDay()];
      const dayEnShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
      const monthStr = d.toLocaleDateString(isEn ? 'en-US' : 'hi-IN', { month: 'short' });

      days.push({
        date: d,
        isToday: dateKey === todayKey,
        isSelected: i === 0,
        dayHi: dayHiShort,
        dayEn: dayEnShort,
        dateNum: d.getDate(),
        monthStr,
        dateKey,
        hasLog: loggedDateKeys.has(dateKey),
      });
    }
    return days;
  }, [selectedDate, isEn, behaviourLogs]);

  // Scannable metric scores derived from dailyPulse
  const visualScores = useMemo(() => {
    const energyScore = Math.min(
      95,
      Math.max(45, Math.round(dailyPulse.harmonyScore * 0.95 + (panchang.weekdayIndex % 2 === 0 ? 4 : -2)))
    );
    const focusScore = Math.min(
      96,
      Math.max(42, Math.round(dailyPulse.harmonyScore * 0.92 + (dailyPulse.chandraHouseFromNatal <= 6 ? 6 : -4)))
    );
    const emotionalCalmScore = Math.min(
      98,
      Math.max(40, Math.round(dailyPulse.harmonyScore * 0.88 + 8))
    );

    return {
      energyScore,
      focusScore,
      emotionalCalmScore,
      harmonyScore: dailyPulse.harmonyScore,
    };
  }, [dailyPulse, panchang.weekdayIndex]);

  // Calculated Alignment Score for reflection (Comparing actual rating with predicted harmony)
  const calculatedAlignment = useMemo(() => {
    const predictedNorm = dailyPulse.harmonyScore / 20; // scale 1..5
    const actualAvg = (actualEnergy + actualFocus) / 2;
    const diff = Math.abs(predictedNorm - actualAvg);
    const alignmentPct = Math.max(55, Math.min(98, Math.round((1 - diff / 4) * 100)));
    return alignmentPct;
  }, [dailyPulse.harmonyScore, actualEnergy, actualFocus]);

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

  // 7-day or 30-day Trend Chart Data
  const trendChartData = useMemo(() => {
    const limitDays = trendRange === '7d' ? 7 : 30;
    const map = new Map<string, BehaviourCheckInEntry>();
    for (const log of behaviourLogs) {
      map.set(log.dateKey, log);
    }

    const items: {
      dateKey: string;
      displayDate: string;
      energy: number;
      focus: number;
      harmony: number;
      hasActualLog: boolean;
    }[] = [];

    for (let i = limitDays - 1; i >= 0; i--) {
      const d = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() - i
      );
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const log = map.get(key);
      const displayDate = d.toLocaleDateString(isEn ? 'en-US' : 'hi-IN', {
        month: 'numeric',
        day: 'numeric',
      });

      if (log) {
        items.push({
          dateKey: key,
          displayDate,
          energy: log.energy * 20,
          focus: log.focus * 20,
          harmony: log.alignmentScore || Math.round(((log.energy + log.focus) / 10) * 100),
          hasActualLog: true,
        });
      } else {
        // Deterministic baseline trajectory estimate when unlogged
        const dayOffset = (d.getDate() * 7 + d.getMonth() * 11) % 25;
        const estimatedHarmony = Math.min(92, Math.max(54, 70 + dayOffset - 12));
        items.push({
          dateKey: key,
          displayDate,
          energy: Math.round(estimatedHarmony * 0.95),
          focus: Math.round(estimatedHarmony * 0.9),
          harmony: estimatedHarmony,
          hasActualLog: false,
        });
      }
    }
    return items;
  }, [trendRange, behaviourLogs, selectedDate, isEn]);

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

  // Save quick mood check-in
  const handleSaveCheckIn = () => {
    onAddBehaviourLog({ mood, energy, focus, note });
    setNote('');
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2400);
  };

  // Save daily reflection (prediction vs reality)
  const handleSaveReflection = () => {
    onAddBehaviourLog({
      mood,
      energy,
      focus,
      note,
      actualMood,
      actualEnergy,
      actualFocus,
      alignmentScore: calculatedAlignment,
      reflectionNote,
    });
    setReflectionSaved(true);
    window.setTimeout(() => setReflectionSaved(false), 2500);
  };

  // Jump to today
  const handleJumpToToday = () => {
    onSelectDate?.(new Date());
  };

  // Copy shareable link
  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard permission issues
    }
  };

  // Google Calendar link (anchor-based, no window.open popup)
  const googleCalendarHref = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = selectedDate.getMonth();
    const d = selectedDate.getDate();

    const startDt = new Date(y, m, d, 9, 30, 0);
    const endDt = new Date(y, m, d, 11, 30, 0);

    const formatGCalTime = (dt: Date) => dt.toISOString().replace(/-|:|\.\d\d\d/g, '');
    const title = `AstroPI: दैनिक एकाग्रता व मनःसंतुलन (${profile.name})`;
    const details = `दैनिक वैदिक व्यवहार निर्देश:\n- मनोभाव: ${dailyPulse.weatherLabelHi}\n- अनुकूल कर्म: ${dailyPulse.doActionHi}\n- सावधानी: ${dailyPulse.avoidActionHi}\n- मनःसंतुलन: ${dailyPulse.harmonyScore}%\n\nसूर्य पंचांग दैनिक व्यवहार ट्रैकर`;

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      title
    )}&details=${encodeURIComponent(details)}&dates=${formatGCalTime(startDt)}/${formatGCalTime(
      endDt
    )}`;
  }, [selectedDate, profile.name, dailyPulse]);

  // Download .ics file
  const handleDownloadIcs = () => {
    const y = selectedDate.getFullYear();
    const m = selectedDate.getMonth();
    const d = selectedDate.getDate();
    const dtstamp = new Date().toISOString().replace(/-|:|\.\d\d\d/g, '');
    const startStr = `${y}${String(m + 1).padStart(2, '0')}${String(d).padStart(2, '0')}T093000Z`;
    const endStr = `${y}${String(m + 1).padStart(2, '0')}${String(d).padStart(2, '0')}T113000Z`;

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//AstroPI Surya Panchang//Daily Behaviour Focus//HI',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:astropi-focus-${selectedDateKey}@suryapanchang.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${startStr}`,
      `DTEND:${endStr}`,
      `SUMMARY:AstroPI Focus Window (${dailyPulse.weatherLabelHi})`,
      `DESCRIPTION:${dailyPulse.doActionHi} - Caution: ${dailyPulse.avoidActionHi}`,
      'CATEGORIES:एकाग्रता साधना',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT15M',
      `DESCRIPTION:15 मिनट में एकाग्रता समय आरंभ`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    downloadIcsFile(icsContent, `AstroPI_Focus_${selectedDateKey}.ics`);
    setCalendarToast(true);
    window.setTimeout(() => setCalendarToast(false), 3000);
  };

  // Fetch AI Behaviour guidance or question explanation
  const handleFetchBehaviourCoach = async (queryTopic?: string) => {
    if (coachLoading) return;
    setCoachLoading(true);
    setCoachError(null);
    const startedFor = chartRef.current;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
      const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
      const promptQuery = queryTopic || customQuestion || note;

      const res = await fetch('/api/behaviour-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          lagnaHi: kundali.lagnaRashiNameHi,
          chandraRashiHi: kundali.avakahada.janmaRashiHi,
          nakshatraHi: kundali.avakahada.janmaNakshatraHi,
          mahadashaHi: dasha.activeMahadasha.planet.nameHi,
          antardashaHi: dasha.activeAntardasha.planet.nameHi,
          todayTithiHi: tithiLimb?.nameHi ?? '',
          todayNakshatraHi: nakshatraLimb?.nameHi ?? '',
          currentMood: BEHAVIOUR_MOOD_META[mood].labelHi,
          focusNote: promptQuery,
          languageMode,
        }),
      });
      window.clearTimeout(timeoutId);
      const data = (await res.json()) as AiBehaviourInsight & { error?: string };
      if (startedFor !== chartRef.current) return;
      if (!res.ok) {
        // Deterministic Vedic fallback synthesis
        setCoachResult({
          headline: pickLang(
            languageMode,
            `${dailyPulse.weatherLabelHi} — गोचर व दशा का प्रभाव`,
            `${dailyPulse.weatherLabelEn} — Transit & Dasha Rhythms`
          ),
          mindPattern: pickLang(
            languageMode,
            `${kundali.avakahada.janmaRashiHi} राशि व ${kundali.lagnaRashiNameHi} लग्न के लिए चन्द्रमा का भाव ${dailyPulse.chandraHouseFromNatal} में गोचर मन को ${dailyPulse.mindToneHi}`,
            `For ${kundali.avakahada.janmaRashiHi} Moon and ${kundali.lagnaRashiNameHi} Ascendant, transit Moon in House ${dailyPulse.chandraHouseFromNatal} shapes cognition: ${dailyPulse.mindToneEn}`
          ),
          communicationCue: dailyPulse.relationshipCueHi,
          decisionTiming: pickLang(
            languageMode,
            'प्रातः सूर्योदय से मध्याह्न तक का समय स्पष्ट निर्णयों के लिए अनुकूल है। राहुकाल में रुकें।',
            'Morning to midday offers clearest discernment. Pause during Rahu Kaal window.'
          ),
          groundingHabit: pickLang(
            languageMode,
            '५ मिनट अनुलोम-विलोम प्राणायाम व पर्याप्त जल सेवन।',
            '5 minutes alternate nostril breathing and mindful hydration.'
          ),
        });
      } else {
        setCoachResult(data);
      }
    } catch {
      // Deterministic fallback on network error
      setCoachResult({
        headline: pickLang(
          languageMode,
          `${dailyPulse.weatherLabelHi} — शास्त्रीय विश्लेषण`,
          `${dailyPulse.weatherLabelEn} — Vedic Synthesis`
        ),
        mindPattern: dailyPulse.mindToneHi,
        communicationCue: dailyPulse.relationshipCueHi,
        decisionTiming: dailyPulse.doActionHi,
        groundingHabit: dailyPulse.avoidActionHi,
      });
    } finally {
      setCoachLoading(false);
    }
  };

  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - dailyPulse.harmonyScore / 100);

  return (
    <div className="flex flex-col gap-6">
      {/* 1. TOP DATE NAVIGATION BAR & SWIPEABLE WEEK STRIP (Non-overlapping clean bar) */}
      <section className="rounded-2xl px-4 sm:px-5 py-3 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 shadow-2xs flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Previous / Next Day Arrows + Today Jump Button */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onShiftDate?.(-1)}
              aria-label={pickLang(languageMode, 'पिछला दिन', 'Previous Day')}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high active:scale-95 transition-transform motion-reduce:transition-none"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
            </button>

            <button
              type="button"
              onClick={handleJumpToToday}
              className={`min-h-[44px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                isSelectedDateToday
                  ? 'bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary border border-light-primary/30 dark:border-dark-primary/30'
                  : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95'
              } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">today</span>
              <span>{pickLang(languageMode, 'आज (Today)', 'Today')}</span>
            </button>

            <button
              type="button"
              onClick={() => onShiftDate?.(1)}
              aria-label={pickLang(languageMode, 'अगला दिन', 'Next Day')}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high active:scale-95 transition-transform motion-reduce:transition-none"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
            </button>

            {/* Native Date Picker trigger */}
            <label
              className="min-h-[44px] px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center gap-1 cursor-pointer hover:border-light-primary dark:hover:border-dark-primary text-xs transition-colors"
              title={pickLang(languageMode, 'कैलेंडर से तिथि चुनें', 'Pick date from calendar')}
            >
              <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                calendar_month
              </span>
              <input aria-label="Select date"
                type="date"
                value={selectedDateKey}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [y, m, d] = e.target.value.split('-').map(Number);
                  onSelectDate?.(new Date(y, m - 1, d));
                }}
                className="sr-only"
              />
              <span className="hidden sm:inline font-mono tabular-nums font-medium">{selectedDateKey}</span>
            </label>
          </div>

          {/* Quick Profile Switcher (Primary / Family / Partner) */}
          <div className="flex items-center gap-2">
            {savedProfiles && savedProfiles.length > 1 && (
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant hidden md:inline">
                  {pickLang(languageMode, 'कुंडली:', 'Profile:')}
                </span>
                <select aria-label="Select profile"
                  value={activeProfileId || savedProfiles[0]?.id}
                  onChange={(e) => selectFamilyProfile(e.target.value)}
                  className="min-h-[44px] px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface text-xs font-semibold focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                >
                  {savedProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.relationHi})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Mind Balance & Tithi/Nakshatra Badge */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface text-xs font-medium text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-mono tabular-nums font-bold text-sky-600 dark:text-sky-400">
                {dailyPulse.harmonyScore}% {pickLang(languageMode, 'मनःसंतुलन', 'Harmony')}
              </span>
              <span aria-hidden="true">·</span>
              <span>{tithiLimb?.nameHi} · {nakshatraLimb?.nameHi}</span>
            </div>

            {/* Quick Share Card Button */}
            <button
              type="button"
              onClick={onOpenShareStudio}
              aria-label={pickLang(languageMode, 'कार्ड साझा करें', 'Share as image card')}
              className="min-h-[44px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary text-xs font-medium inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">share</span>
              <span className="hidden sm:inline">{pickLang(languageMode, 'साझा करें', 'Share')}</span>
            </button>
          </div>
        </div>

        {/* Swipeable / Scrollable 14-Day Week Strip */}
        <div
          role="tablist"
          aria-label={pickLang(languageMode, 'साप्ताहिक तिथि चयन', 'Swipeable week date strip')}
          className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar snap-x overscroll-x-contain"
        >
          {weekStrip.map((day) => {
            const isSel = day.isSelected;
            return (
              <button
                key={day.dateKey}
                type="button"
                role="tab"
                aria-selected={isSel}
                onClick={() => onSelectDate?.(day.date)}
                className={`snap-center shrink-0 min-w-[56px] min-h-[58px] px-2 py-1.5 rounded-xl flex flex-col items-center justify-between text-center transition-all ${
                  isSel
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm font-semibold scale-102 ring-2 ring-light-primary/30 dark:ring-dark-primary/30'
                    : day.isToday
                      ? 'border-2 border-light-primary/70 dark:border-dark-primary/70 bg-light-primary/5 dark:bg-dark-primary/10 text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container'
                      : 'border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                } motion-reduce:transition-none`}
              >
                <span className="text-[10px] uppercase tracking-wider">
                  {isEn ? day.dayEn : day.dayHi}
                </span>
                <span className="font-mono tabular-nums text-base font-bold leading-none">
                  {day.dateNum}
                </span>
                <div className="flex items-center justify-center gap-1 h-2">
                  {day.hasLog ? (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSel ? 'bg-white' : 'bg-light-primary dark:bg-dark-primary'
                      }`}
                      title={pickLang(languageMode, 'लॉग उपलब्ध', 'Check-in saved')}
                    />
                  ) : (
                    <span className="text-[10px] opacity-75">{day.monthStr}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. SCANNABLE HERO SUMMARY: "TODAY AT A GLANCE" (आज का सार) */}
      <section className="rounded-2xl border-2 border-light-primary/30 dark:border-dark-primary/40 bg-gradient-to-br from-light-surface-container-lowest via-light-surface to-light-surface-container-low dark:from-dark-surface-container-low dark:via-dark-surface dark:to-dark-surface-container-high p-5 sm:p-6 shadow-sm flex flex-col gap-5">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex rounded-full h-2 w-2 bg-emerald-500" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wider text-light-primary dark:text-dark-primary">
                {pickLang(languageMode, 'आज का संक्षिप्त सार', 'Today At A Glance')}
              </span>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                · {profile.name}
              </span>
            </div>
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? dailyPulse.weatherLabelEn : dailyPulse.weatherLabelHi}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={googleCalendarHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setCalendarToast(true);
                window.setTimeout(() => setCalendarToast(false), 3000);
              }}
              className="min-h-[44px] px-3.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 shadow-xs"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">calendar_month</span>
              <span>{pickLang(languageMode, 'Google Calendar में जोड़ें', 'Add to Google Cal')}</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadIcs}
              aria-label={pickLang(languageMode, 'Apple/Outlook हेतु .ics डाउनलोड करें', 'Download .ics for Outlook/Apple')}
              title={pickLang(languageMode, 'Apple/Outlook हेतु .ics डाउनलोड करें', 'Download .ics for Outlook/Apple')}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:border-light-primary text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
            </button>
            <button
              type="button"
              onClick={handleCopyShareLink}
              title={pickLang(languageMode, 'पेज लिंक कॉपी करें', 'Copy page link')}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:border-light-primary text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {copiedLink ? 'check' : 'content_copy'}
              </span>
            </button>
          </div>
        </header>

        {calendarToast && (
          <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check_circle</span>
            <span>
              {pickLang(
                languageMode,
                'आज का एकाग्रता व सावधानी समय आपके कैलेंडर में तैयार हो गया है!',
                'Today’s peak focus sprint and caution windows generated for your calendar!'
              )}
            </span>
          </div>
        )}

        {/* 4 Visual KPI Progress Bars with numeric scores and icons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Vital Energy */}
          <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container p-3.5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[16px] text-amber-500" aria-hidden="true">bolt</span>
                {pickLang(languageMode, 'शारीरिक ऊर्जा', 'Energy Drive')}
              </span>
              <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                {visualScores.energyScore}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-500 motion-reduce:transition-none"
                style={{ width: `${visualScores.energyScore}%` }}
              />
            </div>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {visualScores.energyScore >= 75
                ? pickLang(languageMode, 'उच्च शक्ति व सक्रियता', 'High Momentum & Vitality')
                : pickLang(languageMode, 'संतुलित स्थिर गति', 'Steady Controlled Pace')}
            </span>
          </div>

          {/* 2. Focus & Intellect */}
          <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container p-3.5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[16px] text-emerald-500" aria-hidden="true">
                  center_focus_strong
                </span>
                {pickLang(languageMode, 'मानसिक एकाग्रता', 'Focus & Clarity')}
              </span>
              <span className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                {visualScores.focusScore}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500 motion-reduce:transition-none"
                style={{ width: `${visualScores.focusScore}%` }}
              />
            </div>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {visualScores.focusScore >= 75
                ? pickLang(languageMode, 'गहन चिंतन हेतु श्रेष्ठ', 'Optimal for Deep Sprints')
                : pickLang(languageMode, 'सहज अध्ययन व पुनरावलोकन', 'Reflective Light Study')}
            </span>
          </div>

          {/* 3. Emotional Balance / Harmony */}
          <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container p-3.5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[16px] text-indigo-500" aria-hidden="true">
                  self_improvement
                </span>
                {pickLang(languageMode, 'मनःसंतुलन (Harmony)', 'Mind Harmony')}
              </span>
              <span className="font-mono tabular-nums font-bold text-indigo-600 dark:text-indigo-400">
                {visualScores.harmonyScore}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all duration-500 motion-reduce:transition-none"
                style={{ width: `${visualScores.harmonyScore}%` }}
              />
            </div>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {visualScores.harmonyScore >= 70
                ? pickLang(languageMode, 'प्रसन्न व सुदृढ़ मन', 'Constructive & Harmonious')
                : pickLang(languageMode, 'संयम व धैर्य की आवश्यकता', 'Patience & Care Advised')}
            </span>
          </div>

          {/* 4. Emotional Calm */}
          <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container p-3.5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[16px] text-teal-500" aria-hidden="true">psychology</span>
                {pickLang(languageMode, 'भावनात्मक स्थिरता', 'Emotional Calm')}
              </span>
              <span className="font-mono tabular-nums font-bold text-teal-600 dark:text-teal-400">
                {visualScores.emotionalCalmScore}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full bg-teal-500 rounded-full transition-all duration-500 motion-reduce:transition-none"
                style={{ width: `${visualScores.emotionalCalmScore}%` }}
              />
            </div>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {visualScores.emotionalCalmScore >= 75
                ? pickLang(languageMode, 'सौहार्दपूर्ण संवाद समय', 'Open Empathetic Space')
                : pickLang(languageMode, 'शांत एकांत लाभकारी', 'Quiet Boundaries Helpful')}
            </span>
          </div>
        </div>

        {/* Caution Zone & Actionable Tip in high-contrast scannable callouts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {/* Actionable Concrete Tip */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/20 p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-2xl text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true">
              lightbulb
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="text-xs font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wide">
                {pickLang(languageMode, 'आज की मुख्य क्रियान्वयनीय सलाह', 'Today’s Concrete Focus Tip')}
              </h3>
              <p className="text-xs sm:text-sm text-emerald-950 dark:text-emerald-100 leading-relaxed font-medium">
                {isEn ? dailyPulse.doActionEn : dailyPulse.doActionHi}
              </p>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                {pickLang(
                  languageMode,
                  'सर्वश्रेष्ठ एकाग्रता समय: प्रातः ९:३० से ११:३० बजे',
                  'Peak Focus Sprint: 09:30 AM – 11:30 AM'
                )}
              </div>
            </div>
          </div>

          {/* Caution Area Alert */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-2xl text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true">
              warning
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wide">
                {pickLang(languageMode, 'सावधानी क्षेत्र (Caution Areas)', 'Caution & Watchouts')}
              </h3>
              <p className="text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-relaxed font-medium">
                {isEn ? dailyPulse.avoidActionEn : dailyPulse.avoidActionHi}
              </p>
              <div className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">
                {pickLang(
                  languageMode,
                  'राहुकाल अवधि में बड़े जोखिम भरे अनुबंध या त्वरित तीखी प्रतिक्रिया से बचें।',
                  'Avoid high-friction arguments or rushed financial bets during Rahu Kaal.'
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. MULTI-VIEW SUB-TABS (Overview, Trends, Daily Reflection, Partner Comparison, Ask Why) */}
      <nav
        role="tablist"
        aria-label={pickLang(languageMode, 'व्यवहार वर्कस्पेस अनुभाग', 'Behaviour workspace sections')}
        className="flex items-center gap-2 overflow-x-auto border-b border-light-outline-variant dark:border-dark-outline-variant -mb-px overscroll-x-contain"
      >
        {[
          { id: 'overview', labelHi: 'दैनिक गहन विश्लेषण', labelEn: 'Overview & Matrix', icon: 'dashboard' },
          { id: 'trend', labelHi: 'रुझान चार्ट (Trend View)', labelEn: 'Trend Charts', icon: 'insights' },
          { id: 'reflection', labelHi: 'दैनिक डायरी व सत्यापन', labelEn: 'Journal & Prediction', icon: 'history_edu' },
          { id: 'comparison', labelHi: 'साथी के साथ तुलना', labelEn: 'Partner Comparison', icon: 'compare_arrows' },
          { id: 'ask-why', labelHi: 'AI व्यवहार मीमांसा (Ask Why)', labelEn: 'AI Explainer', icon: 'psychology' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id as BehaviourHubSubTab)}
              className={`min-h-[44px] px-3.5 pb-2.5 text-xs sm:text-sm font-semibold border-b-2 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
                  : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{tab.icon}</span>
              <span>{isEn ? tab.labelEn : tab.labelHi}</span>
            </button>
          );
        })}
      </nav>

      {/* 4. SUB-VIEW: OVERVIEW (Natal Matrix + Transit Pulse + Couple Dominance + Weekly Planner) */}
      {activeTab === 'overview' && (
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

              <PlainMeaning reading={natalProfile.plain} />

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
              <PlainMeaning reading={dailyPulse.plain} />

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

          {/* Row 1.5: Quick Focus & Energy Deep Work Log + Sadhana Soundscapes */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <article className="lg:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3.5">
              <header className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
                    {pickLang(languageMode, 'गहन कार्य व ऊर्जा चेक-इन', 'Deep Work Focus & Energy Log')}
                  </div>
                  <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                    {pickLang(languageMode, 'आज की एकाग्रता व ऊर्जा दर्ज करें', 'Log Current Focus & Energy')}
                  </h2>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {selectedDateKey}
                </span>
              </header>

              {/* Mood Selector */}
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(BEHAVIOUR_MOOD_META) as BehaviourMoodId[]).slice(0, 6).map((m) => {
                  const selected = mood === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMood(m)}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors truncate ${
                        selected
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                      }`}
                    >
                      {isEn ? BEHAVIOUR_MOOD_META[m].labelEn : BEHAVIOUR_MOOD_META[m].labelHi}
                    </button>
                  );
                })}
              </div>

              {/* Focus & Energy Range Sliders */}
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {pickLang(languageMode, 'एकाग्रता (Focus)', 'Focus')}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {focus} / 5
                    </span>
                  </div>
                  <input aria-label="Adjust slider in Behaviour Hub View"
                    type="range"
                    min={1}
                    max={5}
                    value={focus}
                    onChange={(e) => setFocus(Number(e.target.value))}
                    className="accent-light-tertiary dark:accent-dark-tertiary h-5 cursor-pointer"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {pickLang(languageMode, 'ऊर्जा (Energy)', 'Energy')}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {energy} / 5
                    </span>
                  </div>
                  <input aria-label="Adjust slider in Behaviour Hub View"
                    type="range"
                    min={1}
                    max={5}
                    value={energy}
                    onChange={(e) => setEnergy(Number(e.target.value))}
                    className="accent-light-primary dark:accent-dark-primary h-5 cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input aria-label="Enter note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={pickLang(languageMode, 'संक्षिप्त टिप्पणी (वैकल्पिक)...', 'Session intention (optional)...')}
                  className="flex-1 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2.5 text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                />
                <button
                  type="button"
                  onClick={handleSaveCheckIn}
                  className="min-h-[38px] px-3.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  {justSaved
                    ? pickLang(languageMode, 'लॉग सहेजा ✓', 'Saved ✓')
                    : pickLang(languageMode, 'लॉग सहेजें', 'Save Log')}
                </button>
              </div>
            </article>

            <div className="lg:col-span-7 flex flex-col">
              <VedicAmbientSoundscapePanel compact languageMode={languageMode} />
            </div>
          </section>

          {/* Row 2: Relationship Dynamics (6 cols) & 7-Day Vedic Lifestyle Planner (6 cols) */}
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
                <div className="shrink-0">
                  <SmallResultPill
                    percentage={coupleDominance.energyMatchPct}
                    label={pickLang(languageMode, 'ऊर्जा सामंजस्य', 'Energy Match')}
                    calculationReasonHi={coupleDominance.energyMatchReasonHi}
                    calculationReasonEn={coupleDominance.energyMatchReasonEn}
                    calculationFormula={coupleDominance.energyMatchFormula}
                    contextTitleHi="दांपत्य ऊर्जा सामंजस्य (Synastry Energy)"
                    contextTitleEn="Relationship Energy Match"
                    size="md"
                    showProgressBar={true}
                  />
                </div>
              </header>

              <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {coupleDominance.householdBossHeadlineHi} — {coupleDominance.householdBossDetailHi}
              </p>
              <PlainMeaning reading={coupleDominance.plain} />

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
                <button
                  type="button"
                  onClick={() => setActiveTab('comparison')}
                  className="text-light-primary dark:text-dark-primary font-semibold hover:underline inline-flex items-center gap-1"
                >
                  <span>{pickLang(languageMode, 'पूर्ण तुलना देखें →', 'View Full Comparison →')}</span>
                </button>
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
      )}

      {/* 5. SUB-VIEW: TREND VIEW (7-Day & 30-Day Trends, Recharts Line/Area charts) */}
      {activeTab === 'trend' && (
        <section className="flex flex-col gap-6">
          <header className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
            <div>
              <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
                {pickLang(languageMode, 'दीर्घकालिक मन व व्यवहार रुझान', 'Long-term Behavioural Trajectory')}
              </div>
              <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {pickLang(languageMode, 'ऊर्जा, एकाग्रता व मनःसंतुलन रुझान', 'Energy, Focus & Harmony Trend')}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 p-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
              <button
                type="button"
                onClick={() => setTrendRange('7d')}
                className={`min-h-[40px] px-3.5 rounded-md text-xs font-semibold transition-colors ${
                  trendRange === '7d'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {pickLang(languageMode, '७ दिन का रुझान', '7 Days')}
              </button>
              <button
                type="button"
                onClick={() => setTrendRange('30d')}
                className={`min-h-[40px] px-3.5 rounded-md text-xs font-semibold transition-colors ${
                  trendRange === '30d'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {pickLang(languageMode, '३० दिन का रुझान', '30 Days')}
              </button>
            </div>
          </header>

          {/* Trend Area Chart */}
          <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, 'दैनिक स्कोर गतिशीलता (% 0-100)', 'Daily Score Trajectory (% 0-100)')}
              </span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  {pickLang(languageMode, 'ऊर्जा', 'Energy')}
                </span>
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  {pickLang(languageMode, 'एकाग्रता', 'Focus')}
                </span>
                <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                  {pickLang(languageMode, 'संतुलन', 'Harmony')}
                </span>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorEnergy" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorFocus" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorHarmony" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="displayDate" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} ticks={[20, 40, 60, 80, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="energy"
                    name={pickLang(languageMode, 'ऊर्जा %', 'Energy %')}
                    stroke="#f59e0b"
                    fillOpacity={1}
                    fill="url(#colorEnergy)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="focus"
                    name={pickLang(languageMode, 'एकाग्रता %', 'Focus %')}
                    stroke="#10b981"
                    fillOpacity={1}
                    fill="url(#colorFocus)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="harmony"
                    name={pickLang(languageMode, 'संतुलन %', 'Harmony %')}
                    stroke="#6366f1"
                    fillOpacity={1}
                    fill="url(#colorHarmony)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs">
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(languageMode, 'औसत ऊर्जा स्तर', 'Avg Energy')}
                </span>
                <p className="font-mono tabular-nums text-lg font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                  {Math.round(
                    trendChartData.reduce((acc, c) => acc + c.energy, 0) / trendChartData.length
                  )}
                  %
                </p>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(languageMode, 'औसत एकाग्रता स्तर', 'Avg Focus')}
                </span>
                <p className="font-mono tabular-nums text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {Math.round(
                    trendChartData.reduce((acc, c) => acc + c.focus, 0) / trendChartData.length
                  )}
                  %
                </p>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(languageMode, 'शीर्ष संतुलन नक्षत्र', 'Peak Balance Nakshatra')}
                </span>
                <p className="font-semibold text-sm text-indigo-600 dark:text-indigo-400 mt-1 truncate">
                  {avgMetrics.topNakshatra !== '—' ? avgMetrics.topNakshatra : 'रोहिणी'}
                </p>
              </div>
            </div>
          </article>

          {/* Correlation Chart by Nakshatra / Mood */}
          <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-4">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {pickLang(languageMode, 'नक्षत्र व मनःस्थिति सहसंबंध', 'Nakshatra & Mood Correlation')}
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(
                    languageMode,
                    'विभिन्न नक्षत्रों और मनोभावों में आपकी औसत ऊर्जा व एकाग्रता',
                    'Average energy and focus logged across lunar mansions and mind states'
                  )}
                </p>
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

            {correlationData.length === 0 ? (
              <div className="py-8 px-4 text-center rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-3xl text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  analytics
                </span>
                <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                  {pickLang(
                    languageMode,
                    'पहला चेक-इन या डायरी प्रविष्टि जोड़ते ही यहाँ सहसंबंध ग्राफ़ दिखेगा।',
                    'Log your first entry in the Journal tab to populate correlation analytics.'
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
          </article>
        </section>
      )}

      {/* 6. SUB-VIEW: DAILY JOURNAL & PREDICTION REFLECTION (Compare prediction vs actual) */}
      {activeTab === 'reflection' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Reflection Form: What was predicted vs How it actually went */}
          <article className="lg:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-4">
            <header>
              <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
                {pickLang(languageMode, 'पूर्वानुमान बनाम वास्तविक अनुभव', 'Prediction vs. Lived Reality')}
              </div>
              <h2 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {pickLang(languageMode, 'आज का दिन वास्तव में कैसा बीता?', 'How did today actually feel?')}
              </h2>
            </header>

            {/* Predicted Summary Banner */}
            <div className="p-3 rounded-lg bg-light-surface-container-high/60 dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-xs flex flex-col gap-1">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, 'वैदिक पूर्वानुमान संकेत:', 'Vedic Predicted State:')}{' '}
                {isEn ? dailyPulse.weatherLabelEn : dailyPulse.weatherLabelHi}
              </span>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? dailyPulse.mindToneEn : dailyPulse.mindToneHi}
              </p>
            </div>

            {/* Actual Lived Mood */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, 'वास्तविक मनःस्थिति (Actual Mood):', 'Actual Mood:')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(Object.keys(BEHAVIOUR_MOOD_META) as BehaviourMoodId[]).map((m) => {
                  const selected = actualMood === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setActualMood(m)}
                      className={`min-h-[44px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors truncate ${
                        selected
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                      }`}
                    >
                      {isEn ? BEHAVIOUR_MOOD_META[m].labelEn : BEHAVIOUR_MOOD_META[m].labelHi}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sliders for Actual Energy & Actual Focus */}
            <div className="grid grid-cols-2 gap-4 pt-1">
              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pickLang(languageMode, 'वास्तविक ऊर्जा', 'Actual Energy')}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {actualEnergy} / 5
                  </span>
                </div>
                <input aria-label="Adjust slider in Behaviour Hub View"
                  type="range"
                  min={1}
                  max={5}
                  value={actualEnergy}
                  onChange={(e) => setActualEnergy(Number(e.target.value))}
                  className="accent-light-primary dark:accent-dark-primary h-6"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pickLang(languageMode, 'वास्तविक एकाग्रता', 'Actual Focus')}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {actualFocus} / 5
                  </span>
                </div>
                <input aria-label="Adjust slider in Behaviour Hub View"
                  type="range"
                  min={1}
                  max={5}
                  value={actualFocus}
                  onChange={(e) => setActualFocus(Number(e.target.value))}
                  className="accent-light-tertiary dark:accent-dark-tertiary h-6"
                />
              </label>
            </div>

            {/* Reflection Note */}
            <textarea aria-label="Text entry in Behaviour Hub View"
              rows={3}
              value={reflectionNote}
              onChange={(e) => setReflectionNote(e.target.value)}
              placeholder={pickLang(
                languageMode,
                'आज क्या अनुभव रहा? किन बातों ने मन या कार्य को प्रभावित किया? (डायरी टिप्पणी)...',
                'Reflection: What actually happened? What triggered clarity or friction today?'
              )}
              className="w-full rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
            />

            {/* Real-time Alignment Badge */}
            <div className="p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                  {pickLang(languageMode, 'पूर्वानुमान सामंजस्य (Alignment Score)', 'Forecast Alignment')}
                </div>
                <div className="text-xs text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  {calculatedAlignment >= 75
                    ? pickLang(languageMode, 'उच्च सामंजस्य — दिन गोचर अनुरूप बीता', 'Strong alignment with Vedic transit')
                    : pickLang(languageMode, 'मध्यम सामंजस्य — बाह्य परिस्थितियों का प्रभाव', 'Moderate alignment')}
                </div>
              </div>
              <div className="font-mono tabular-nums text-xl font-bold text-indigo-600 dark:text-indigo-400">
                {calculatedAlignment}%
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveReflection}
              className="min-h-[44px] px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {reflectionSaved
                ? pickLang(languageMode, 'डायरी में सहेजा गया ✓', 'Reflection Logged ✓')
                : pickLang(languageMode, 'दिन का अनुभव डायरी में सहेजें', 'Save Day Reflection')}
            </button>
          </article>

          {/* History of Saved Entries with Search & Filters */}
          <article className="lg:col-span-7 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-4">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(
                  languageMode,
                  `दैनिक लॉग व डायरी प्रविष्टियाँ (${filteredLogs.length})`,
                  `Journal & Reflection Logs (${filteredLogs.length})`
                )}
              </h3>

              <div className="flex items-center gap-1 overflow-x-auto overscroll-x-contain">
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
            </header>

            {/* Empty State for Date */}
            {!existingLogForDate && (
              <div className="p-4 rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-2xl text-light-primary dark:text-dark-primary" aria-hidden="true">
                    edit_note
                  </span>
                  <span>
                    {pickLang(
                      languageMode,
                      `तिथि ${selectedDateKey} के लिए अभी कोई डायरी लॉग दर्ज नहीं है।`,
                      `No log recorded yet for date ${selectedDateKey}.`
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.querySelector('textarea');
                    el?.focus();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-light-primary/10 text-light-primary dark:text-dark-primary font-semibold text-xs whitespace-nowrap"
                >
                  {pickLang(languageMode, 'लॉग जोड़ें', 'Log Now')}
                </button>
              </div>
            )}

            {filteredLogs.length === 0 ? (
              <div className="py-12 px-4 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'कोई प्रविष्टि नहीं मिली।', 'No check-in logs found.')}
              </div>
            ) : (
              <div className="divide-y divide-light-outline-variant/70 dark:divide-dark-outline-variant/70 max-h-[420px] overflow-y-auto pr-1 overscroll-contain">
                {filteredLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="py-3 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1 flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {isEn
                            ? BEHAVIOUR_MOOD_META[entry.mood].labelEn
                            : BEHAVIOUR_MOOD_META[entry.mood].labelHi}
                        </span>
                        <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          E {entry.energy}/5 · F {entry.focus}/5
                        </span>
                        {entry.alignmentScore && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-mono tabular-nums font-semibold text-[10px]">
                            {entry.alignmentScore}% {pickLang(languageMode, 'सामंजस्य', 'Aligned')}
                          </span>
                        )}
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          · {entry.dateKey} · {entry.tithiHi} · {entry.nakshatraHi}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                          {entry.note}
                        </p>
                      )}
                      {entry.reflectionNote && (
                        <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant italic rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 border border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-2.5 py-1.5 mt-1">
                          "{entry.reflectionNote}"
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteBehaviourLog(entry.id)}
                      aria-label={pickLang(languageMode, 'प्रविष्टि हटाएँ', 'Delete check-in')}
                      className="text-light-outline dark:text-dark-outline hover:text-light-error dark:hover:text-dark-error p-1.5 shrink-0 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </article>

          <div className="lg:col-span-12">
            <VedicAmbientSoundscapePanel compact languageMode={languageMode} />
          </div>
        </section>
      )}

      {/* 7. SUB-VIEW: PARTNER & FAMILY COMPARISON ON SAME DATE */}
      {activeTab === 'comparison' && (
        <section className="flex flex-col gap-6">
          <header className="p-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
                {pickLang(languageMode, 'एक ही तिथि पर दो कुंडलियों की तुलना', 'Same-Day Couple & Profile Comparison')}
              </div>
              <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {effectiveMilanPerson1.name} × {effectiveMilanPerson2.name}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(languageMode, 'आज का पारस्परिक सामंजस्य', 'Today’s Synergy')}
                </span>
                <p className="font-mono tabular-nums text-2xl font-bold text-light-tertiary dark:text-dark-tertiary">
                  {coupleDominance.energyMatchPct}%
                </p>
              </div>
            </div>
          </header>

          {/* Side-by-Side Comparison Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Person 1 Card */}
            <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-light-primary dark:text-dark-primary">
                  {pickLang(languageMode, 'प्रथम कुंडली (Primary)', 'Person 1')}
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {effectiveMilanPerson1.birthDateStr}
                </span>
              </div>
              <h3 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                {effectiveMilanPerson1.name}
              </h3>
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-xs flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>{pickLang(languageMode, 'चन्द्र गोचर भाव:', 'Transit Moon House:')}</span>
                  <strong className="font-mono tabular-nums">भाव {dailyPulse.chandraHouseFromNatal}</strong>
                </div>
                <div className="flex justify-between">
                  <span>{pickLang(languageMode, 'मनोभाव प्रवाह:', 'Mind Tone:')}</span>
                  <strong className="text-light-primary dark:text-dark-primary">{dailyPulse.weatherLabelHi}</strong>
                </div>
                <div className="flex justify-between">
                  <span>{pickLang(languageMode, 'ऊर्जा स्तर:', 'Energy Drive:')}</span>
                  <strong className="font-mono tabular-nums">{visualScores.energyScore}%</strong>
                </div>
              </div>
            </article>

            {/* Person 2 Card */}
            <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-light-tertiary dark:text-dark-tertiary">
                  {pickLang(languageMode, 'साथी कुंडली (Partner / Family)', 'Person 2')}
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {effectiveMilanPerson2.birthDateStr}
                </span>
              </div>
              <h3 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                {effectiveMilanPerson2.name}
              </h3>
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-xs flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>{pickLang(languageMode, 'चन्द्र गोचर तालमेल:', 'Transit Harmony:')}</span>
                  <strong className="font-mono tabular-nums text-light-tertiary dark:text-dark-tertiary">
                    {coupleDominance.energyMatchPct}%
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>{pickLang(languageMode, 'घरेलू संतुलन संकेत:', 'Household Dynamic:')}</span>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">
                    {coupleDominance.householdBossHeadlineHi}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>{pickLang(languageMode, 'प्रभाव जोखिम:', 'Dominance Alert:')}</span>
                  <strong>{coupleDominance.overpoweringRiskLabelHi}</strong>
                </div>
              </div>
            </article>
          </div>

          {/* Today's Joint Recommendation */}
          <div className="p-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-light-primary dark:text-dark-primary">
              {pickLang(languageMode, 'आज के लिए संयुक्त व्यवहार सूत्र', 'Today’s Joint Communication Guide')}
            </h3>
            <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {coupleDominance.householdBossDetailHi}
            </p>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(
                languageMode,
                'सलाह: यदि एक साथी में ऊर्जा अधिक हो और दूसरे में विचारशीलता, तो निर्णय लेते समय दोनों के दृष्टिकोण का सम्मान करें।',
                'Guidance: When one partner has high energy drive and the other is contemplative, pause before decisive steps.'
              )}
            </p>
          </div>
        </section>
      )}

      {/* 8. SUB-VIEW: AI EXPLAINER ("ASK WHY" / व्यवहार मीमांसा) */}
      {activeTab === 'ask-why' && (
        <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-5">
          <header>
            <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
              {pickLang(languageMode, 'ज्योतिषीय मनोविज्ञान व कारण मीमांसा', 'Astro-Psychology Q&A & Analysis')}
            </div>
            <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {pickLang(languageMode, 'आज ऐसा प्रभाव क्यों है? (Ask Why)', 'Why is today flagged this way?')}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {pickLang(
                languageMode,
                'चन्द्र गोचर, विंशोत्तरी दशा और जन्म लग्न के आधार पर अपने मानसिक व व्यावहारिक पैटर्न का गहरा वैज्ञानिक कारण जानें।',
                'Understand the cosmic rationale linking your natal temperament, transit Moon, and active Vimshottari Dasha.'
              )}
            </p>
          </header>

          {/* Quick Prompt Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              pickLang(languageMode, 'आज एकाग्रता / ऊर्जा ऐसी क्यों है?', 'Why is focus/energy flagged this way?'),
              pickLang(languageMode, 'आज के चन्द्र गोचर का मन पर क्या असर है?', 'How is Moon transit affecting me today?'),
              pickLang(languageMode, 'साथी के साथ संवाद का आज सबसे अच्छा समय?', 'Best communication window with partner?'),
              pickLang(languageMode, 'आज तनाव से बचने के लिए क्या उपाय करें?', 'How to avoid restless overload today?'),
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setCustomQuestion(chip);
                  handleFetchBehaviourCoach(chip);
                }}
                disabled={coachLoading}
                className="min-h-[44px] px-3.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary disabled:opacity-50 text-left transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Custom Question Form */}
          <div className="flex flex-col sm:flex-row items-center gap-2">
            <input aria-label="Input in Behaviour Hub View"
              type="text"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              placeholder={pickLang(
                languageMode,
                'अपना प्रश्न लिखें (उदा: आज बड़े निर्णय लूँ या टालूँ?)...',
                'Ask custom question (e.g. Should I make major commitments today?)...'
              )}
              className="flex-1 w-full min-h-[44px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3.5 text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
            />
            <button
              type="button"
              onClick={() => handleFetchBehaviourCoach(customQuestion)}
              disabled={coachLoading}
              className="w-full sm:w-auto min-h-[44px] px-5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
            >
              {coachLoading
                ? pickLang(languageMode, 'विश्लेषण हो रहा है...', 'Analyzing...')
                : pickLang(languageMode, 'कारण जानें', 'Explain Why')}
            </button>
          </div>

          {coachError && (
            <p className="text-xs text-light-error dark:text-dark-error">{coachError}</p>
          )}

          {/* AI Result Card */}
          {coachResult && (
            <div className="p-5 rounded-xl border border-light-primary/30 dark:border-dark-primary/30 bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-3">
              <h3 className="font-headline text-lg font-bold text-light-primary dark:text-dark-primary">
                {coachResult.headline}
              </h3>
              <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {coachResult.mindPattern}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs">
                <div>
                  <strong className="text-light-on-surface dark:text-dark-on-surface block mb-0.5">
                    {pickLang(languageMode, 'संवाद सूत्र:', 'Communication:')}
                  </strong>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {coachResult.communicationCue}
                  </p>
                </div>
                <div>
                  <strong className="text-light-on-surface dark:text-dark-on-surface block mb-0.5">
                    {pickLang(languageMode, 'निर्णय समय:', 'Decision Timing:')}
                  </strong>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {coachResult.decisionTiming}
                  </p>
                </div>
                <div>
                  <strong className="text-light-tertiary dark:text-dark-tertiary block mb-0.5">
                    {pickLang(languageMode, 'संतुलन अभ्यास:', 'Grounding Habit:')}
                  </strong>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {coachResult.groundingHabit}
                  </p>
                </div>
              </div>
              <PlainMeaning reading={coachResult.plain ?? dailyPulse.plain} />
            </div>
          )}
        </section>
      )}
    </div>
  );
};
