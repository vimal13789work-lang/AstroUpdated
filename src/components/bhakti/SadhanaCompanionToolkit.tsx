import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PanchangData } from '../../lib/vedicPanchang';
import type { PlanetKey } from '../../lib/vedicKundali';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { useToast } from '../../context/ToastContext';
import { getPlanetNameEn } from '../../lib/dashaTransitionEngine';
import { formatDigits } from '../../lib/numeralUtils';
import { getSharedAudioContext } from '../../lib/uxEnhancements';

interface SadhanaCompanionToolkitProps {
  panchang: PanchangData;
}

type ToolkitTab = 'upaay' | 'mala' | 'pranayama' | 'journal' | 'heatmap';

interface CustomUpaayItem {
  id: string;
  title: string;
  frequency: 'daily' | 'weekly';
  createdAt: string;
}

interface MalaDailyRecord {
  dateKey: string;
  beads: number;
  malas: number;
}

interface MicroJournalEntry {
  id: string;
  dateKey: string;
  text: string;
  mood: 'peaceful' | 'focused' | 'grateful' | 'reflective';
  tithi: string;
  nakshatra: string;
  dashaTag: string;
}

const CUSTOM_UPAAY_KEY = 'astropi_custom_upaay_v1';
const MALA_HISTORY_KEY = 'astropi_mala_history_v1';
const MICRO_JOURNAL_KEY = 'astropi_micro_journal_v1';
const UPAAY_ACTIVITY_KEY = 'astropi_upaay_activity_v1';

const PLANET_BEEJ_MANTRAS: Record<
  PlanetKey,
  {
    nameHi: string;
    nameEn: string;
    devanagari: string;
    roman: string;
    benefitEn: string;
    benefitHi: string;
  }
> = {
  sun: {
    nameHi: 'सूर्य',
    nameEn: 'Sun',
    devanagari: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
    roman: 'Om Hraam Hreem Hraum Sah Suryaya Namah',
    benefitEn: 'Vitality, self-respect, and clear morning leadership.',
    benefitHi: 'आत्मबल, स्वास्थ्य और स्पष्ट नेतृत्व शक्ति।',
  },
  moon: {
    nameHi: 'चन्द्र',
    nameEn: 'Moon',
    devanagari: 'ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः',
    roman: 'Om Shraam Shreem Shraum Sah Chandramase Namah',
    benefitEn: 'Emotional serenity, peaceful sleep, and intuitive calm.',
    benefitHi: 'मनःशांति, स्थिर भावनाएँ और शांत निद्रा।',
  },
  mars: {
    nameHi: 'मंगल',
    nameEn: 'Mars',
    devanagari: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
    roman: 'Om Kraam Kreem Kraum Sah Bhaumaya Namah',
    benefitEn: 'Measured courage, patience, and disciplined action.',
    benefitHi: 'संयमित साहस, धैर्य और सकारात्मक पराक्रम।',
  },
  mercury: {
    nameHi: 'बुध',
    nameEn: 'Mercury',
    devanagari: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
    roman: 'Om Braam Breem Braum Sah Budhaya Namah',
    benefitEn: 'Sharp intellect, diplomacy, and calm speech.',
    benefitHi: 'विवेक, मधुर वाणी और निर्णय-क्षमता में स्पष्टता।',
  },
  jupiter: {
    nameHi: 'बृहस्पति',
    nameEn: 'Jupiter',
    devanagari: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
    roman: 'Om Graam Greem Graum Sah Gurave Namah',
    benefitEn: 'Wisdom, dharma alignment, and expansive grace.',
    benefitHi: 'ज्ञान, गुरु-कृपा और धर्ममय उन्नति।',
  },
  venus: {
    nameHi: 'शुक्र',
    nameEn: 'Venus',
    devanagari: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
    roman: 'Om Draam Dreem Draum Sah Shukraya Namah',
    benefitEn: 'Relationship harmony, grace, and refined contentment.',
    benefitHi: 'संबंधों में मधुरता, सौंदर्य और संतोष।',
  },
  saturn: {
    nameHi: 'शनि',
    nameEn: 'Saturn',
    devanagari: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
    roman: 'Om Praam Preem Praum Sah Shanaishcharaya Namah',
    benefitEn: 'Steadfast perseverance, karma clearing, and groundedness.',
    benefitHi: 'धैर्य, कर्म-स्थिरता और बाधा निवारण।',
  },
  rahu: {
    nameHi: 'राहु',
    nameEn: 'Rahu',
    devanagari: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः',
    roman: 'Om Bhraam Bhreem Bhraum Sah Rahave Namah',
    benefitEn: 'Mental clarity amid illusion and steady discernment.',
    benefitHi: 'भ्रम निवारण, स्पष्ट दृष्टि और एकाग्रता।',
  },
  ketu: {
    nameHi: 'केतु',
    nameEn: 'Ketu',
    devanagari: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः',
    roman: 'Om Sraam Sreem Sraum Sah Ketave Namah',
    benefitEn: 'Detached insight, inner stillness, and spiritual protection.',
    benefitHi: 'अंतर्दृष्टि, सहज वैराग्य और आत्मिक शांति।',
  },
};

const WEEKDAY_LORD_KEYS: PlanetKey[] = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
];

const DEFAULT_UPAAY_SANKALPS: {
  id: string;
  titleEn: string;
  titleHi: string;
  frequency: 'daily' | 'weekly';
}[] = [
  {
    id: 'sadhana_surya_arghya',
    titleEn: 'Morning Surya Arghya (water offering at sunrise)',
    titleHi: 'प्रातःकाल सूर्य को जल (अर्घ्य) अर्पित करना',
    frequency: 'daily',
  },
  {
    id: 'sadhana_deep_dan',
    titleEn: 'Light a ghee or sesame lamp at Sandhya (dusk)',
    titleHi: 'सायंकाल संध्या समय घी या तिल का दीपक प्रज्वलित करना',
    frequency: 'daily',
  },
  {
    id: 'sadhana_silent_japa',
    titleEn: '27 or 108 beads of Active Dasha Lord Beej Mantra',
    titleHi: 'वर्तमान दशा स्वामी के बीज मंत्र की २७ या १०८ माला जप',
    frequency: 'daily',
  },
  {
    id: 'sadhana_weekly_daan',
    titleEn: 'Weekly Satvik Seva / Anna-Daan on Dasha weekday',
    titleHi: 'दशा स्वामी के वार पर सात्विक अन्नदान या सेवा',
    frequency: 'weekly',
  },
];

interface PranayamaPattern {
  id: 'anulom' | 'sama' | 'calm478';
  titleEn: string;
  titleHi: string;
  planetEn: string;
  planetHi: string;
  phases: { labelEn: string; labelHi: string; seconds: number; scale: number }[];
}

const PRANAYAMA_PATTERNS: PranayamaPattern[] = [
  {
    id: 'anulom',
    titleEn: 'Anulom Vilom (4-4-4)',
    titleHi: 'अनुलोम-विलोम (४-४-४)',
    planetEn: 'Balances Sun & Moon (Ida–Pingala)',
    planetHi: 'सूर्य-चन्द्र (इड़ा-पिंगला) संतुलन',
    phases: [
      { labelEn: 'Inhale Left', labelHi: 'बाएँ से श्वास लें', seconds: 4, scale: 1.0 },
      { labelEn: 'Gentle Hold', labelHi: 'सहज कुम्भक', seconds: 4, scale: 1.0 },
      { labelEn: 'Exhale Right', labelHi: 'दाएँ से छोड़ें', seconds: 4, scale: 0.62 },
    ],
  },
  {
    id: 'sama',
    titleEn: 'Sama Vritti Box (4-4-4-4)',
    titleHi: 'समवृत्ति प्राणायाम (४-४-४-४)',
    planetEn: 'Steadies Mercury & Saturn Focus',
    planetHi: 'बुध व शनि की एकाग्रता व स्थिरता',
    phases: [
      { labelEn: 'Inhale', labelHi: 'पूरक (श्वास लें)', seconds: 4, scale: 1.0 },
      { labelEn: 'Hold Full', labelHi: 'आन्तर कुम्भक', seconds: 4, scale: 1.0 },
      { labelEn: 'Exhale', labelHi: 'रेचक (छोड़ें)', seconds: 4, scale: 0.62 },
      { labelEn: 'Hold Empty', labelHi: 'बाह्य कुम्भक', seconds: 4, scale: 0.62 },
    ],
  },
  {
    id: 'calm478',
    titleEn: 'Chandra Calm (4-7-8)',
    titleHi: 'चन्द्र शीतल श्वास (४-७-८)',
    planetEn: 'Soothes Mars/Rahu Restlessness',
    planetHi: 'मंगल-राहु का तनाव व अनिद्रा शांत करे',
    phases: [
      { labelEn: 'Inhale Softly', labelHi: 'धीमे श्वास लें', seconds: 4, scale: 1.0 },
      { labelEn: 'Hold Gently', labelHi: 'शांत रोकें', seconds: 7, scale: 1.0 },
      { labelEn: 'Long Exhale', labelHi: 'दीर्घ रेचक', seconds: 8, scale: 0.6 },
    ],
  },
];

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function playSingingBowlChime(isComplete: boolean): void {
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = isComplete ? 528 : 432;
    const freqs = isComplete ? [baseFreq, baseFreq * 1.5, baseFreq * 2] : [baseFreq, baseFreq * 2];

    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(i === 0 ? 0.14 : 0.05, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (isComplete ? 2.4 : 1.1));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // already disconnected
        }
      };
      osc.start(now);
      osc.stop(now + (isComplete ? 2.5 : 1.2));
    });
  } catch {
    // Web Audio unavailable
  }
}

export const SadhanaCompanionToolkit: React.FC<SadhanaCompanionToolkitProps> = ({ panchang }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { dasha, completedRemedyIds, toggleCompletedRemedyId } = useUserProfile();
  const { showToast } = useToast();
  const isEn = languageMode === 'en';
  const fmt = (val: string | number) => formatDigits(val, numeralStyle);

  const [activeTab, setActiveTab] = useState<ToolkitTab>('upaay');
  const todayKey = useMemo(() => getTodayDateKey(), []);

  // #41 Custom Upaay Tracker
  const [customUpaays, setCustomUpaays] = useState<CustomUpaayItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_UPAAY_KEY);
      return raw ? (JSON.parse(raw) as CustomUpaayItem[]) : [];
    } catch {
      return [];
    }
  });
  const [newUpaayText, setNewUpaayText] = useState('');
  const [newUpaayFreq, setNewUpaayFreq] = useState<'daily' | 'weekly'>('daily');
  const [upaayActivityDates, setUpaayActivityDates] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(UPAAY_ACTIVITY_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // #42 108-Bead Mala Counter
  const [malaTarget, setMalaTarget] = useState<11 | 27 | 54 | 108>(108);
  const [malaBeads, setMalaBeads] = useState(0);
  const [chimeEnabled, setChimeEnabled] = useState(true);
  const [malaHistory, setMalaHistory] = useState<Record<string, MalaDailyRecord>>(() => {
    try {
      const raw = localStorage.getItem(MALA_HISTORY_KEY);
      return raw ? (JSON.parse(raw) as Record<string, MalaDailyRecord>) : {};
    } catch {
      return {};
    }
  });

  // #43 Pranayama Pacer
  const [selectedPranayamaId, setSelectedPranayamaId] =
    useState<PranayamaPattern['id']>('anulom');
  const [pranayamaRunning, setPranayamaRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseSecLeft, setPhaseSecLeft] = useState(4);
  const [pranayamaCycles, setPranayamaCycles] = useState(0);

  // #44 Chart-Tagged Micro-Journal
  const [journalEntries, setJournalEntries] = useState<MicroJournalEntry[]>(() => {
    try {
      const raw = localStorage.getItem(MICRO_JOURNAL_KEY);
      return raw ? (JSON.parse(raw) as MicroJournalEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [journalDraft, setJournalDraft] = useState('');
  const [journalMood, setJournalMood] = useState<MicroJournalEntry['mood']>('peaceful');
  const [journalFilter, setJournalFilter] = useState<'all' | MicroJournalEntry['mood']>('all');

  const activePranayama = useMemo(
    () => PRANAYAMA_PATTERNS.find((p) => p.id === selectedPranayamaId) ?? PRANAYAMA_PATTERNS[0],
    [selectedPranayamaId]
  );

  // Pranayama timer effect
  useEffect(() => {
    if (!pranayamaRunning) return;
    const timer = window.setInterval(() => {
      setPhaseSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIdx((currIdx) => {
          const nextIdx = (currIdx + 1) % activePranayama.phases.length;
          if (nextIdx === 0) {
            setPranayamaCycles((c) => c + 1);
            if (chimeEnabled) playSingingBowlChime(false);
          }
          setPhaseSecLeft(activePranayama.phases[nextIdx].seconds);
          return nextIdx;
        });
        return 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pranayamaRunning, activePranayama, chimeEnabled]);

  const markUpaayActivityToday = useCallback(() => {
    setUpaayActivityDates((prev) => {
      if (prev.includes(todayKey)) return prev;
      const updated = [todayKey, ...prev].slice(0, 90);
      try {
        localStorage.setItem(UPAAY_ACTIVITY_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, [todayKey]);

  const handleToggleUpaay = (id: string) => {
    toggleCompletedRemedyId(id);
    markUpaayActivityToday();
  };

  const handleAddCustomUpaay = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newUpaayText.trim();
    if (clean.length < 3) return;
    const item: CustomUpaayItem = {
      id: `custom_upaay_${Date.now()}`,
      title: clean,
      frequency: newUpaayFreq,
      createdAt: todayKey,
    };
    const next = [item, ...customUpaays];
    setCustomUpaays(next);
    setNewUpaayText('');
    try {
      localStorage.setItem(CUSTOM_UPAAY_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast(isEn ? 'Personal Upaay Sankalp added' : 'व्यक्तिगत उपाय संकल्प जोड़ा गया', {
      tone: 'success',
    });
  };

  const handleRemoveCustomUpaay = (id: string) => {
    const next = customUpaays.filter((item) => item.id !== id);
    setCustomUpaays(next);
    try {
      localStorage.setItem(CUSTOM_UPAAY_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const incrementMalaBead = useCallback(() => {
    setMalaBeads((prev) => {
      const next = prev + 1;
      const completedCycle = next >= malaTarget;
      if (chimeEnabled) {
        if (completedCycle) {
          playSingingBowlChime(true);
        } else if (next % 27 === 0) {
          playSingingBowlChime(false);
        }
      }

      setMalaHistory((hist) => {
        const cur = hist[todayKey] ?? { dateKey: todayKey, beads: 0, malas: 0 };
        const updated: Record<string, MalaDailyRecord> = {
          ...hist,
          [todayKey]: {
            dateKey: todayKey,
            beads: cur.beads + 1,
            malas: cur.malas + (completedCycle ? 1 : 0),
          },
        };
        try {
          localStorage.setItem(MALA_HISTORY_KEY, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });

      if (completedCycle) {
        showToast(
          isEn
            ? `Mala cycle of ${malaTarget} beads completed!`
            : `${malaTarget} मनकों की माला पूर्ण हुई!`,
          { tone: 'success' }
        );
        return 0;
      }
      return next;
    });
  }, [malaTarget, chimeEnabled, todayKey, isEn, showToast]);

  // Spacebar shortcut when on Mala tab
  const malaContainerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (activeTab !== 'mala') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        incrementMalaBead();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, incrementMalaBead]);

  // Journal save & export
  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
  const activeDashaTag = `${getPlanetNameEn(dasha.activeMahadasha.planet.key)}–${getPlanetNameEn(
    dasha.activeAntardasha.planet.key
  )}`;

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = journalDraft.trim();
    if (clean.length < 3) return;
    const entry: MicroJournalEntry = {
      id: `mj_${Date.now()}`,
      dateKey: todayKey,
      text: clean,
      mood: journalMood,
      tithi: tithiLimb?.nameHi ?? '—',
      nakshatra: nakshatraLimb?.nameHi ?? '—',
      dashaTag: activeDashaTag,
    };
    const next = [entry, ...journalEntries].slice(0, 120);
    setJournalEntries(next);
    setJournalDraft('');
    try {
      localStorage.setItem(MICRO_JOURNAL_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast(isEn ? 'Sankalp entry stamped with Tithi & Dasha' : 'तिथि व दशा सहित संकल्प सहेजा गया', {
      tone: 'success',
    });
  };

  const handleExportJournal = () => {
    if (journalEntries.length === 0) return;
    const text = journalEntries
      .map(
        (e) =>
          `[${e.dateKey}] (${e.mood.toUpperCase()}) | ${e.tithi} · ${e.nakshatra} · ${e.dashaTag}\n${e.text}`
      )
      .join('\n\n---\n\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sadhana-sankalp-journal-${todayKey}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(isEn ? 'Sankalp journal exported (.txt)' : 'संकल्प डायरी डाउनलोड हुई', {
      tone: 'success',
    });
  };

  // #45 28-Day Spiritual Consistency Heatmap
  const heatmapDays = useMemo(() => {
    const journalDates = new Set(journalEntries.map((j) => j.dateKey));
    const upaayDates = new Set(upaayActivityDates);
    const list: { dateKey: string; label: string; score: number }[] = [];
    const base = new Date();
    for (let i = 27; i >= 0; i -= 1) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      let score = 0;
      if ((malaHistory[key]?.beads ?? 0) > 0) score += 1;
      if (journalDates.has(key)) score += 1;
      if (upaayDates.has(key)) score += 1;
      list.push({
        dateKey: key,
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        score,
      });
    }
    return list;
  }, [malaHistory, journalEntries, upaayActivityDates]);

  const activeDays28 = heatmapDays.filter((d) => d.score > 0).length;

  // #46 Weekday & Active Dasha Beej Mantra Quick-Copy Card
  const weekdayLordKey = WEEKDAY_LORD_KEYS[panchang.weekdayIndex % 7] ?? 'sun';
  const dashaLordKey = dasha.activeAntardasha.planet.key;
  const weekdayMantra = PLANET_BEEJ_MANTRAS[weekdayLordKey];
  const dashaMantra = PLANET_BEEJ_MANTRAS[dashaLordKey];

  const handleCopyMantra = async (mantraDeva: string, mantraRoman: string) => {
    try {
      await navigator.clipboard.writeText(`${mantraDeva}\n${mantraRoman}`);
      showToast(isEn ? 'Beej Mantra copied to clipboard' : 'बीज मंत्र कॉपी हो गया', {
        tone: 'success',
      });
    } catch {
      showToast(isEn ? 'Clipboard unavailable' : 'क्लिपबोर्ड उपलब्ध नहीं है', {
        tone: 'warning',
      });
    }
  };

  const allUpaays = [
    ...DEFAULT_UPAAY_SANKALPS.map((u) => ({
      id: u.id,
      title: isEn ? u.titleEn : u.titleHi,
      frequency: u.frequency,
      isCustom: false,
    })),
    ...customUpaays.map((u) => ({
      id: u.id,
      title: u.title,
      frequency: u.frequency,
      isCustom: true,
    })),
  ];

  const doneCount = allUpaays.filter((u) => completedRemedyIds.includes(u.id)).length;
  const upaayPct = allUpaays.length > 0 ? Math.round((doneCount / allUpaays.length) * 100) : 0;
  const todayMalaRecord = malaHistory[todayKey] ?? { dateKey: todayKey, beads: 0, malas: 0 };

  return (
    <section
      aria-label={isEn ? 'Sadhana & Upaay Companion Toolkit' : 'साधना व उपाय साथी'}
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Header + 5 Toolkit Tabs */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70">
        <div className="min-w-0">
          <h2 className="font-headline text-title-md font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Daily Sadhana & Upaay Companion' : 'दैनिक साधना, जप एवं उपाय साथी'}
          </h2>
          <p className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'Track planetary remedies, 108-bead Japa with temple chime, Pranayama breath pacer, and Tithi-tagged reflections.'
              : 'ग्रह उपाय संकल्प, १०८-मनका ध्वनि माला, वैदिक प्राणायाम और तिथि-आधारित साधना डायरी।'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={isEn ? 'Sadhana tools' : 'साधना उपकरण'}
          className="flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0 overscroll-x-contain"
        >
          {(
            [
              { id: 'upaay', en: 'Upaay Hub', hi: 'उपाय हब', icon: 'task_alt' },
              { id: 'mala', en: '108 Mala', hi: '१०८ माला', icon: 'radio_button_checked' },
              { id: 'pranayama', en: 'Pranayama', hi: 'प्राणायाम', icon: 'air' },
              { id: 'journal', en: 'Sankalp Log', hi: 'संकल्प डायरी', icon: 'edit_note' },
              { id: 'heatmap', en: '28-Day Grid', hi: '२८-दिवस चक्र', icon: 'calendar_view_month' },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.id)}
                className={`px-2.5 py-1.5 rounded border text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {t.icon}
                </span>
                <span>{isEn ? t.en : t.hi}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* #46 Weekday & Active Dasha Beej Mantra Quick-Copy Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[
          {
            tag: isEn
              ? `Weekday Beej · ${weekdayMantra.nameEn}`
              : `आज के वार का बीज · ${weekdayMantra.nameHi}`,
            data: weekdayMantra,
          },
          {
            tag: isEn
              ? `Active Antardasha Beej · ${dashaMantra.nameEn}`
              : `वर्तमान अन्तर्दशा बीज · ${dashaMantra.nameHi}`,
            data: dashaMantra,
          },
        ].map((card, i) => (
          <div
            key={i}
            className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3 flex items-start justify-between gap-2.5"
          >
            <div className="min-w-0 flex flex-col gap-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-light-primary dark:text-dark-primary">
                ॐ {card.tag}
              </span>
              <p className="font-headline text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {card.data.devanagari}
              </p>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {card.data.roman} — {isEn ? card.data.benefitEn : card.data.benefitHi}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyMantra(card.data.devanagari, card.data.roman)}
              title={isEn ? 'Copy Beej Mantra' : 'बीज मंत्र कॉपी करें'}
              className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                content_copy
              </span>
              <span>{isEn ? 'Copy' : 'कॉपी'}</span>
            </button>
          </div>
        ))}
      </div>

      {/* TAB 1 (#41): Personal Upaay Remedy Tracker Hub */}
      {activeTab === 'upaay' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Personal Upaay Completion' : 'व्यक्तिगत उपाय प्रगति'}
            </span>
            <span className="font-mono tabular-nums font-semibold text-light-primary dark:text-dark-primary">
              {fmt(doneCount)}/{fmt(allUpaays.length)} ({fmt(upaayPct)}%)
            </span>
          </div>
          <div className="h-1.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div
              className="h-full bg-light-primary dark:bg-dark-primary transition-all motion-reduce:transition-none"
              style={{ width: `${upaayPct}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {allUpaays.map((item) => {
              const checked = completedRemedyIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`rounded border p-2.5 flex items-start justify-between gap-2 transition-colors ${
                    checked
                      ? 'border-emerald-700/50 dark:border-emerald-400/50 bg-emerald-700/5 dark:bg-emerald-400/10'
                      : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleUpaay(item.id)}
                    className="flex items-start gap-2 text-left flex-1 min-w-0"
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] shrink-0 mt-0.5 ${
                        checked
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                      aria-hidden="true"
                    >
                      {checked ? 'check_box' : 'check_box_outline_blank'}
                    </span>
                    <span
                      className={`text-xs leading-snug ${
                        checked
                          ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          : 'text-light-on-surface dark:text-dark-on-surface font-medium'
                      }`}
                    >
                      {item.title}
                      <span className="block text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant no-underline mt-0.5">
                        {item.frequency === 'daily'
                          ? isEn
                            ? 'Daily Sankalp'
                            : 'दैनिक संकल्प'
                          : isEn
                            ? 'Weekly Seva'
                            : 'साप्ताहिक नियम'}
                      </span>
                    </span>
                  </button>
                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomUpaay(item.id)}
                      aria-label={isEn ? 'Delete custom Upaay' : 'उपाय हटाएँ'}
                      className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error p-0.5 shrink-0 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddCustomUpaay} className="flex flex-wrap items-center gap-2 pt-1">
            <input aria-label="Input in Sadhana Companion Toolkit"
              type="text"
              value={newUpaayText}
              onChange={(e) => setNewUpaayText(e.target.value)}
              placeholder={
                isEn
                  ? 'Add your own Astrologer Upaay or daily Sankalp…'
                  : 'अपना व्यक्तिगत ग्रह उपाय या दैनिक संकल्प जोड़ें…'
              }
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
            />
            <select
              value={newUpaayFreq}
              onChange={(e) => setNewUpaayFreq(e.target.value as 'daily' | 'weekly')}
              aria-label={isEn ? 'Remedy frequency' : 'उपाय आवृत्ति'}
              className="px-2 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="daily">{isEn ? 'Daily' : 'दैनिक'}</option>
              <option value="weekly">{isEn ? 'Weekly' : 'साप्ताहिक'}</option>
            </select>
            <button
              type="submit"
              disabled={newUpaayText.trim().length < 3}
              className="px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-medium disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {isEn ? '+ Add Upaay' : '+ उपाय जोड़ें'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2 (#42): Interactive 108-Bead Mala Counter with Singing-Bowl Chime */}
      {activeTab === 'mala' && (
        <div
          ref={malaContainerRef}
          className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
        >
          <div className="md:col-span-5 flex flex-col items-center gap-3 py-2">
            <button
              type="button"
              onClick={incrementMalaBead}
              className="w-36 h-36 rounded-full border-2 border-light-primary dark:border-dark-primary bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none"
            >
              <span className="font-mono tabular-nums text-3xl font-bold text-light-primary dark:text-dark-primary">
                {fmt(malaBeads)}
              </span>
              <span className="font-mono tabular-nums text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                / {fmt(malaTarget)}
              </span>
              <span className="text-[10px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {isEn ? 'Tap or Spacebar' : 'टैप / Space दबाएँ'}
              </span>
            </button>
          </div>

          <div className="md:col-span-7 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
                {isEn ? 'Target:' : 'लक्ष्य:'}
              </span>
              {([11, 27, 54, 108] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setMalaTarget(t);
                    setMalaBeads(0);
                  }}
                  className={`px-2.5 py-1 rounded border font-mono tabular-nums text-xs transition-colors ${
                    malaTarget === t
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {fmt(t)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setChimeEnabled((prev) => !prev)}
                className={`ml-auto px-2.5 py-1 rounded border text-xs inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  chimeEnabled
                    ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  {chimeEnabled ? 'notifications_active' : 'notifications_off'}
                </span>
                <span>{isEn ? 'Temple Chime' : 'घंटा ध्वनि'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-2.5">
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  {isEn ? "Today's Total Beads" : 'आज के कुल मनके'}
                </span>
                <span className="font-mono tabular-nums text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                  {fmt(todayMalaRecord.beads)}
                </span>
              </div>
              <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-2.5">
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  {isEn ? 'Completed Malas Today' : 'आज पूर्ण हुई मालाएँ'}
                </span>
                <span className="font-mono tabular-nums text-lg font-bold text-light-primary dark:text-dark-primary">
                  {fmt(todayMalaRecord.malas)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Soft singing-bowl harmonic chimes on every 27th bead & completion.'
                  : 'प्रत्येक २७वें मनके और माला पूर्ण होने पर मधुर नाद बजता है।'}
              </span>
              <button
                type="button"
                onClick={() => setMalaBeads(0)}
                className="text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0 ml-2"
              >
                {isEn ? 'Reset Cycle' : 'रीसेट'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3 (#43): Guided Vedic Pranayama Breath Pacer */}
      {activeTab === 'pranayama' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-5 flex flex-col items-center gap-2 py-2">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full"
                role="img"
                aria-label={isEn ? 'Guided Vedic Pranayama breath pacer ring' : 'वैदिक प्राणायाम श्वास चक्र'}
              >
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-light-outline-variant/50 dark:text-dark-outline-variant/50"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={
                    pranayamaRunning
                      ? Math.round(44 * (activePranayama.phases[phaseIdx]?.scale ?? 0.8))
                      : 34
                  }
                  fill="currentColor"
                  className="text-light-primary/15 dark:text-dark-primary/20 transition-all duration-1000 motion-reduce:transition-none"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={
                    pranayamaRunning
                      ? Math.round(44 * (activePranayama.phases[phaseIdx]?.scale ?? 0.8))
                      : 34
                  }
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  className="text-light-primary dark:text-dark-primary transition-all duration-1000 motion-reduce:transition-none"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {pranayamaRunning
                    ? isEn
                      ? activePranayama.phases[phaseIdx]?.labelEn
                      : activePranayama.phases[phaseIdx]?.labelHi
                    : isEn
                      ? 'Ready'
                      : 'तैयार'}
                </span>
                <span className="font-mono tabular-nums text-2xl font-bold text-light-primary dark:text-dark-primary">
                  {fmt(phaseSecLeft)}s
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PRANAYAMA_PATTERNS.map((pat) => {
                const selected = pat.id === selectedPranayamaId;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => {
                      setPranayamaRunning(false);
                      setSelectedPranayamaId(pat.id);
                      setPhaseIdx(0);
                      setPhaseSecLeft(pat.phases[0].seconds);
                    }}
                    className={`p-2.5 rounded border text-left transition-colors ${
                      selected
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                        : 'border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface block">
                      {isEn ? pat.titleEn : pat.titleHi}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? pat.planetEn : pat.planetHi}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!pranayamaRunning) {
                      setPhaseIdx(0);
                      setPhaseSecLeft(activePranayama.phases[0].seconds);
                    }
                    setPranayamaRunning((r) => !r);
                  }}
                  className="px-4 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {pranayamaRunning ? 'pause' : 'play_arrow'}
                  </span>
                  <span>
                    {pranayamaRunning
                      ? isEn
                        ? 'Pause Pacer'
                        : 'रोकें'
                      : isEn
                        ? 'Start Breath Pacer'
                        : 'प्राणायाम प्रारंभ करें'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPranayamaRunning(false);
                    setPhaseIdx(0);
                    setPhaseSecLeft(activePranayama.phases[0].seconds);
                    setPranayamaCycles(0);
                  }}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface dark:text-dark-on-surface"
                >
                  {isEn ? 'Reset' : 'रीसेट'}
                </button>
              </div>
              <span className="font-mono tabular-nums text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Completed Cycles:' : 'पूर्ण चक्र:'} {fmt(pranayamaCycles)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4 (#44): Chart-Tagged Sankalp & Gratitude Micro-Journal */}
      {activeTab === 'journal' && (
        <div className="flex flex-col gap-3">
          <form onSubmit={handleSaveJournal} className="flex flex-col gap-2">
            <textarea aria-label="Text entry in Sadhana Companion Toolkit"
              rows={2}
              value={journalDraft}
              onChange={(e) => setJournalDraft(e.target.value)}
              placeholder={
                isEn
                  ? 'Write today’s intention (Sankalp) or gratitude reflection — auto-stamped with Tithi, Nakshatra & Active Dasha…'
                  : 'आज का संकल्प या कृतज्ञता विचार लिखें — तिथि, नक्षत्र और वर्तमान दशा स्वतः अंकित हो जाएगी…'
              }
              className="w-full px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'peaceful', en: 'Peaceful', hi: 'शांत' },
                    { id: 'focused', en: 'Focused', hi: 'एकाग्र' },
                    { id: 'grateful', en: 'Grateful', hi: 'कृतज्ञ' },
                    { id: 'reflective', en: 'Reflective', hi: 'चिंतनशील' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setJournalMood(m.id)}
                    className={`px-2 py-1 rounded border text-[11px] transition-colors ${
                      journalMood === m.id
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-semibold'
                        : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {isEn ? m.en : m.hi}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {journalEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportJournal}
                    className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                  >
                    {isEn ? 'Export .txt' : 'डाउनलोड .txt'}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={journalDraft.trim().length < 3}
                  className="px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-medium disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  {isEn ? 'Save Sankalp' : 'संकल्प सहेजें'}
                </button>
              </div>
            </div>
          </form>

          {journalEntries.length > 0 && (
            <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Recent Entries' : 'हालिया संकल्प'} ({fmt(journalEntries.length)})
                </span>
                <select
                  value={journalFilter}
                  onChange={(e) =>
                    setJournalFilter(e.target.value as 'all' | MicroJournalEntry['mood'])
                  }
                  aria-label={isEn ? 'Filter journal mood' : 'मनःस्थिति फ़िल्टर'}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2 py-0.5 text-xs"
                >
                  <option value="all">{isEn ? 'All Moods' : 'सभी भाव'}</option>
                  <option value="peaceful">{isEn ? 'Peaceful' : 'शांत'}</option>
                  <option value="focused">{isEn ? 'Focused' : 'एकाग्र'}</option>
                  <option value="grateful">{isEn ? 'Grateful' : 'कृतज्ञ'}</option>
                  <option value="reflective">{isEn ? 'Reflective' : 'चिंतनशील'}</option>
                </select>
              </div>
              <div className="flex flex-col gap-2 max-h-56 overflow-y-auto overscroll-contain">
                {journalEntries
                  .filter((e) => journalFilter === 'all' || e.mood === journalFilter)
                  .slice(0, 12)
                  .map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 p-2.5 text-xs flex flex-col gap-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span>
                          {entry.dateKey} · {entry.tithi} · {entry.nakshatra}
                        </span>
                        <span className="text-light-primary dark:text-dark-primary font-semibold">
                          {entry.dashaTag}
                        </span>
                      </div>
                      <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                        {entry.text}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5 (#45): 28-Day Spiritual Consistency Heatmap */}
      {activeTab === 'heatmap' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? '28-Day Lunar Cycle Sadhana Consistency' : '२८-दिवसीय साधना निरंतरता चक्र'}
            </span>
            <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary font-semibold">
              {fmt(activeDays28)} / {fmt(28)} {isEn ? 'Active Days' : 'सक्रिय दिन'}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {heatmapDays.map((day) => {
              const tone =
                day.score >= 3
                  ? 'bg-emerald-700 dark:bg-emerald-400 text-white dark:text-emerald-950 border-emerald-700 dark:border-emerald-400'
                  : day.score === 2
                    ? 'bg-emerald-600/65 dark:bg-emerald-500/60 text-white border-emerald-600/65'
                    : day.score === 1
                      ? 'bg-amber-500/35 dark:bg-amber-400/30 text-light-on-surface dark:text-dark-on-surface border-amber-500/50'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant/60 dark:border-dark-outline-variant/60';
              return (
                <div
                  key={day.dateKey}
                  title={`${day.dateKey}: ${day.score}/3 ${isEn ? 'practices' : 'साधनाएँ'}`}
                  className={`rounded border py-2 px-1 flex flex-col items-center justify-center font-mono tabular-nums text-[10px] ${tone}`}
                >
                  <span>{day.label}</span>
                  <span className="font-bold">{fmt(day.score)}</span>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'Each day earns up to 3 points: Mala Japa (+1), Upaay Remedy (+1), and Sankalp Journal (+1).'
              : 'प्रतिदिन अधिकतम ३ अंक: माला जप (+१), उपाय अभ्यास (+१), तथा संकल्प डायरी (+१)।'}
          </p>
        </div>
      )}
    </section>
  );
};
