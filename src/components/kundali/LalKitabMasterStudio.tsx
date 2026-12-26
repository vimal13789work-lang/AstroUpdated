import { LK_OWN } from '../../lib/lalKitabAnalysis';
import { isHidden } from '../../data/unverifiedFeatures';
import { getPreferredScrollBehavior } from '../../lib/uxEnhancements';
import { PhoneFold, unfold } from '../common/PhoneFold';
import React, { useEffect, useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useToast } from '../../context/ToastContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  buildLalKitabDeepSuite,
  buildLifeProblemMatches,
  buildPlanetLaymanVerdict,
  LAL_KITAB_GLOSSARY_ITEMS,
  LAL_KITAB_GOLDEN_RULES,
  LAL_KITAB_PLANET_SHORT,
  PLANET_NAMES_EN,
  PLANET_NAMES_HI,
  type LalKitabProblemMatch,
} from '../../lib/lalKitabDeepEngine';
import { formatDateParam } from '../../lib/appRouter';
import { formatDigits } from '../../lib/numeralUtils';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';

const STORAGE_43DAY_KEY = 'astropi_lk_43day_v1';
const STORAGE_HOME_AUDIT_KEY = 'astropi_lk_home_audit_v1';

interface Tracker43State {
  activeUpaay: string;
  completedDays: number[]; // 1..43
  startDateIso: string;
}

function getDefaultTrackerState(): Tracker43State {
  return {
    activeUpaay: '',
    completedDays: [],
    startDateIso: formatDateParam(new Date()),
  };
}

function loadTrackerState(profileId: string): Tracker43State {
  try {
    const raw = localStorage.getItem(`${STORAGE_43DAY_KEY}_${profileId}`);
    if (!raw) return getDefaultTrackerState();
    const parsed = JSON.parse(raw) as Partial<Tracker43State>;
    return {
      activeUpaay: typeof parsed.activeUpaay === 'string' ? parsed.activeUpaay : '',
      completedDays: Array.isArray(parsed.completedDays)
        ? parsed.completedDays.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 43)
        : [],
      startDateIso:
        typeof parsed.startDateIso === 'string'
          ? parsed.startDateIso
          : formatDateParam(new Date()),
    };
  } catch {
    return getDefaultTrackerState();
  }
}

function loadHomeAuditChecked(profileId: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(`${STORAGE_HOME_AUDIT_KEY}_${profileId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

const LIFE_CHAPTER_TOPICS = [
  {
    id: 'money',
    icon: 'account_balance_wallet',
    labelEn: 'Money & Savings',
    labelHi: 'धन व बचत',
    houses: [2, 11],
  },
  {
    id: 'career',
    icon: 'work',
    labelEn: 'Career & Fame',
    labelHi: 'करियर व सम्मान',
    houses: [10, 6],
  },
  {
    id: 'love',
    icon: 'favorite',
    labelEn: 'Marriage & Love',
    labelHi: 'विवाह व दांपत्य',
    houses: [7, 5],
  },
  {
    id: 'health',
    icon: 'health_and_safety',
    labelEn: 'Health & Vitality',
    labelHi: 'स्वास्थ्य व ऊर्जा',
    houses: [1, 6, 8],
  },
  {
    id: 'family',
    icon: 'home',
    labelEn: 'Home & Family',
    labelHi: 'परिवार व गृह-सुख',
    houses: [4, 2],
  },
  {
    id: 'peace',
    icon: 'self_improvement',
    labelEn: 'Peace & Luck',
    labelHi: 'शांति व भाग्य',
    houses: [9, 12],
  },
] as const;

type TopicId = (typeof LIFE_CHAPTER_TOPICS)[number]['id'];

const VEDIC_VS_LALKITAB_ROWS = [
  {
    aspectEn: 'House vs. Sign Focus',
    aspectHi: 'भाव बनाम राशि आधार',
    vedicEn: 'Uses rising Lagna sign and dynamic sign lords for every house.',
    vedicHi: 'प्रत्येक भाव में बदलती राशि व उसके स्वामी के आधार पर फल।',
    lkEn: 'Treats Kalapurusha fixed houses (House 1 = Aries/Sun Pakka Ghar, House 4 = Moon) as the primary lens.',
    lkHi: 'कालपुरुष के स्थायी पक्के घर (भाव १ = सूर्य/मंगल, भाव ४ = चन्द्र) को मुख्य आधार मानता है।',
  },
  {
    aspectEn: 'Remedies Style',
    aspectHi: 'उपाय की शैली',
    vedicEn: 'Mantras, Puja, Yagya, fasting, charity, and certified gemstones.',
    vedicHi: 'मंत्र जप, पूजा-पाठ, व्रत, दान और शुभ रत्न धारण।',
    lkEn: 'Simple everyday household/symbolic actions done in daylight (43 days, kitchen/home fixes, animal feeding).',
    lkHi: 'दिन के उजाले में सरल घरेलू व व्यावहारिक उपाय (४३-दिन क्रम, रसोई/घर सुधार, जीव-सेवा)।',
  },
  {
    aspectEn: 'Annual Timing',
    aspectHi: 'वार्षिक समय-चक्र',
    vedicEn: 'Vimshottari Mahadasha/Antardasha + Tajika Solar Return.',
    vedicHi: 'विंशोत्तरी महादशा/अन्तर्दशा व ताजिक वर्षफल।',
    lkEn: 'Lal Kitab Varshaphal (annual house rotation table by age) + 35-Year Planetary Chakra.',
    lkHi: 'आयु अनुसार वार्षिक भाव-परिवर्तन चक्र (वर्षफल) व ३५-वर्षीय ग्रह चक्र।',
  },
  {
    aspectEn: 'Donation Safety',
    aspectHi: 'दान का नियम',
    vedicEn: 'Charity is broadly encouraged on weekdays for weak/afflicted planets.',
    vedicHi: 'निर्बल या पीड़ित ग्रहों के वार पर दान को श्रेष्ठ माना जाता है।',
    lkEn: 'Strictly warns: NEVER donate items of an already Nek (benefic) planet; never accept free items of a Bad planet.',
    lkHi: 'कठोर नियम: नेक ग्रह की वस्तु दान न करें और बद ग्रह की वस्तु मुफ़्त में न लें।',
  },
];

/** own: ऐप की अपनी लिखी सलाह के साथ (सिर्फ़ "अनवेरिफ़ाइड" पॉपअप में) */
export const LalKitabMasterStudio: React.FC<{ own?: boolean }> = ({ own = LK_OWN }) => {
  const { kundali, ashtakavargaReport, activeProfileId, profile, selectedDate } = useUserProfile();
  const { languageMode, numeralStyle } = useAppSettings();
  const { showToast } = useToast();
  const isEn = languageMode === 'en';
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const [overrideAge, setOverrideAge] = useState<number | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [planetFilter, setPlanetFilter] = useState<'all' | 'good' | 'mixed' | 'challenging'>('all');
  const [activeTopic, setActiveTopic] = useState<TopicId>('money');
  const [selectedProblemId, setSelectedProblemId] =
    useState<LalKitabProblemMatch['id']>('career-delay');
  const [showGlossaryDrawer, setShowGlossaryDrawer] = useState(false);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);
  const [expandedHouse, setExpandedHouse] = useState<number>(1);

  const deepSuite = useMemo(
    () => buildLalKitabDeepSuite(kundali, ashtakavargaReport, selectedDate, overrideAge, own),
    [kundali, ashtakavargaReport, selectedDate, overrideAge, own]
  );

  const naturalAge = useMemo(
    () => buildLalKitabDeepSuite(kundali, ashtakavargaReport, selectedDate).runningAge,
    [kundali, ashtakavargaReport, selectedDate]
  );

  const problemMatches = useMemo(
    () => buildLifeProblemMatches(kundali, deepSuite),
    [kundali, deepSuite]
  );

  const activeProblem = useMemo(
    () => problemMatches.find((p) => p.id === selectedProblemId) ?? problemMatches[0],
    [problemMatches, selectedProblemId]
  );

  // 43-Day Persistent Tracker State
  const [tracker, setTracker] = useState<Tracker43State>(() => loadTrackerState(activeProfileId));
  const [homeAuditChecked, setHomeAuditChecked] = useState<Record<string, boolean>>(() =>
    loadHomeAuditChecked(activeProfileId)
  );

  useEffect(() => {
    setTracker(loadTrackerState(activeProfileId));
    setHomeAuditChecked(loadHomeAuditChecked(activeProfileId));
    setOverrideAge(undefined);
  }, [activeProfileId]);

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_43DAY_KEY}_${activeProfileId}`, JSON.stringify(tracker));
    } catch {
      // ignore quota error
    }
  }, [tracker, activeProfileId]);

  useEffect(() => {
    try {
      localStorage.setItem(
        `${STORAGE_HOME_AUDIT_KEY}_${activeProfileId}`,
        JSON.stringify(homeAuditChecked)
      );
    } catch {
      // ignore quota error
    }
  }, [homeAuditChecked, activeProfileId]);

  const suggestedUpaayOptions = useMemo(() => {
    const list: { label: string; planet: string }[] = [];
    for (const p of deepSuite.baseReport.planets) {
      if (p.verdict === 'challenging' || p.verdict === 'mixed') {
        const spec = LAL_KITAB_PLANET_SHORT[p.planet.key];
        list.push({
          planet: isEn ? PLANET_NAMES_EN[p.planet.key] : p.planet.nameHi,
          label: isEn ? spec.lkRemedyEn : p.lalKitabHomeRemediesHi[0] ?? spec.lkRemedyHi,
        });
      }
    }
    if (list.length === 0) {
      list.push({
        planet: isEn ? 'Sun' : 'सूर्य',
        label: isEn
          ? LAL_KITAB_PLANET_SHORT.sun.lkRemedyEn
          : LAL_KITAB_PLANET_SHORT.sun.lkRemedyHi,
      });
    }
    return list;
  }, [deepSuite.baseReport.planets, isEn]);

  const currentUpaayText = tracker.activeUpaay || suggestedUpaayOptions[0]?.label || '';

  const toggleDay43 = (day: number) => {
    setTracker((prev) => {
      const exists = prev.completedDays.includes(day);
      const nextDays = exists
        ? prev.completedDays.filter((d) => d !== day)
        : [...prev.completedDays, day].sort((a, b) => a - b);
      return {
        ...prev,
        activeUpaay: prev.activeUpaay || suggestedUpaayOptions[0]?.label || '',
        completedDays: nextDays,
      };
    });
  };

  const toggleHomeAudit = (id: string) => {
    setHomeAuditChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredPlanets = useMemo(() => {
    return deepSuite.baseReport.planets.filter((p) => {
      if (planetFilter !== 'all' && p.verdict !== planetFilter) return false;
      if (!q) return true;
      const spec = LAL_KITAB_PLANET_SHORT[p.planet.key];
      const hay = [
        PLANET_NAMES_EN[p.planet.key],
        p.planet.nameHi,
        p.pakkaGharHi,
        p.houseStatusHi,
        spec.goodEn,
        spec.badEn,
        spec.lkRemedyEn,
        spec.lkRemedyHi,
        `house ${p.planet.house}`,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [deepSuite.baseReport.planets, planetFilter, q]);

  const filteredHouses = useMemo(() => {
    return deepSuite.baseReport.birthChartHouses.filter((h) => {
      if (!q) return true;
      const hay = [
        `house ${h.houseNumber}`,
        h.titleHi,
        h.domainHi,
        h.rashiNameHi,
        h.goodSummaryHi,
        h.badSummaryHi,
        h.homeRemedyHi,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [deepSuite.baseReport.birthChartHouses, q]);

  const activeTopicDef = LIFE_CHAPTER_TOPICS.find((t) => t.id === activeTopic) ?? LIFE_CHAPTER_TOPICS[0];
  const activeTopicHouses = useMemo(
    () =>
      deepSuite.baseReport.birthChartHouses.filter((h) =>
        (activeTopicDef.houses as readonly number[]).includes(h.houseNumber)
      ),
    [deepSuite.baseReport.birthChartHouses, activeTopicDef]
  );

  const buildPlainTextSummary = () => {
    const lines: string[] = [
      `=== ${isEn ? 'LAL KITAB & LAYMAN LIFE REPORT' : 'लाल किताब एवं सरल जीवन विश्लेषण'} ===`,
      `${isEn ? 'Profile' : 'जातक'}: ${profile.name} · ${isEn ? 'Running Age' : 'वर्तमान आयु'}: ${deepSuite.runningAge}`,
      `${isEn ? 'Balance' : 'ग्रह संतुलन'}: ${deepSuite.nekCount} Nek · ${deepSuite.mixedCount} Mixed · ${deepSuite.badCount} Needs Remedy (${deepSuite.nekScorePct}%)`,
      '',
      `1. ${isEn ? 'GENERAL LIFE STORY' : 'सामान्य जीवन-सार'}:`,
      isEn ? deepSuite.overallLaymanVerdict.lifeStoryEn : deepSuite.overallLaymanVerdict.lifeStoryHi,
      `   + ${isEn ? 'Good' : 'शुभ'}: ${isEn ? deepSuite.overallLaymanVerdict.goodEn : deepSuite.overallLaymanVerdict.goodHi}`,
      `   - ${isEn ? 'Watch-Out' : 'सावधानी'}: ${isEn ? deepSuite.overallLaymanVerdict.badEn : deepSuite.overallLaymanVerdict.badHi}`,
      `   * ${isEn ? 'Layman Remedy' : 'सरल उपाय'}: ${isEn ? deepSuite.overallLaymanVerdict.laymanRemedyEn : deepSuite.overallLaymanVerdict.laymanRemedyHi}`,
      `   * ${isEn ? 'Lal Kitab Upaay' : 'लाल किताब उपाय'}: ${isEn ? deepSuite.overallLaymanVerdict.lalKitabRemedyEn : deepSuite.overallLaymanVerdict.lalKitabRemedyHi}`,
      '',
      `2. ${isEn ? 'VARSHAPHAL ANNUAL ROTATION (AGE ' + deepSuite.runningAge + ')' : 'वार्षिक वर्षफल भाव-परिवर्तन (आयु ' + deepSuite.runningAge + ')'}:`,
      ...deepSuite.varshaphalShifts.map(
        (s) =>
          `   - ${isEn ? PLANET_NAMES_EN[s.planet.key] : s.planet.nameHi}: H${s.natalHouse} -> Annual H${s.annualHouse} (${s.annualVerdict}) | ${isEn ? s.remedyEn : s.remedyHi}`
      ),
      '',
      `3. ${isEn ? 'ACTIVE KARMIC RINS' : 'सक्रिय कर्मिक ऋण'}:`,
      ...deepSuite.extendedRins
        .filter((r) => r.present)
        .map((r) => `   - ${isEn ? r.nameEn : r.nameHi}: ${isEn ? r.remedyEn : r.remedyHi}`),
      '',
      `4. ${isEn ? 'DO NOT DONATE / SAFETY CAUTION' : 'दान निषेध सावधानी'}:`,
      ...deepSuite.donationCautions
        .filter((d) => d.status !== 'safe-to-donate')
        .map((d) => `   - ${isEn ? d.planetEn : d.planetHi} (H${d.house}): ${isEn ? d.ruleTitleEn : d.ruleTitleHi} (${isEn ? d.itemsEn : d.itemsHi})`),
    ];
    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextSummary());
      showToast(
        isEn ? 'Lal Kitab & Layman report copied!' : 'लाल किताब एवं सरल जीवन रिपोर्ट कॉपी हुई।',
        { tone: 'success' }
      );
    } catch {
      showToast(isEn ? 'Clipboard unavailable.' : 'क्लिपबोर्ड उपलब्ध नहीं है।', { tone: 'warning' });
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([buildPlainTextSummary()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lal-kitab-layman-report-${profile.name.toLowerCase().replace(/\s+/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(isEn ? 'Downloaded Lal Kitab text report' : 'लाल किताब रिपोर्ट डाउनलोड हुई', {
      tone: 'success',
    });
  };

  const scrollToSection = (id: string) => {
    unfold(id);
    // हिस्सा खुलने के बाद उसकी जगह पक्की होती है
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: getPreferredScrollBehavior(), block: 'start' })));
  };

  const homeAuditDoneCount = deepSuite.homeAuditItems.filter((item) => homeAuditChecked[item.id]).length;

  const anchorNav = [
    { id: 'lk-chapters', labelEn: 'Life Topics', labelHi: 'जीवन विषय' },
    { id: 'lk-varshaphal', labelEn: 'Varshaphal', labelHi: 'वर्षफल' },
    { id: 'lk-35yr', labelEn: '35-Yr Cycle', labelHi: '३५-वर्ष चक्र' },
    { id: 'lk-planets', labelEn: '9 Planets', labelHi: '९ ग्रह फल' },
    { id: 'lk-houses', labelEn: '12 Houses', labelHi: '१२ भाव' },
    { id: 'lk-teva-rins', labelEn: 'Teva & 9 Rins', labelHi: 'टेवा व ९ ऋण' },
    { id: 'lk-drishti-masnui', labelEn: 'Drishti & Masnui', labelHi: 'दृष्टि व मसनूई' },
    { id: 'lk-problem-finder', labelEn: 'Problem Finder', labelHi: 'समस्या समाधान' },
    { id: 'lk-donation', labelEn: 'Do Not Donate', labelHi: 'दान सावधानी' },
    { id: 'lk-43day', labelEn: '43-Day Tracker', labelHi: '४३-दिन साधना' },
    { id: 'lk-home-audit', labelEn: 'Home Audit', labelHi: 'गृह-वस्तु जाँच' },
  ].filter((n) => own || !['lk-chapters', 'lk-problem-finder', 'lk-home-audit'].includes(n.id));

  return (
    <div className="flex flex-col gap-5">
      {/* Studio Header & Nek/Bad Planetary Balance Gauge (#12, #23, #49, #50) */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-rose-800 dark:text-rose-300">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                menu_book
              </span>
              <span>
                {isEn
                  ? 'Lal Kitab Master Studio · Plain-Spoken Layman Guide'
                  : 'लाल किताब मास्टर स्टूडियो · सरल आम-जीवन मार्गदर्शन'}
              </span>
            </div>
            <h2 className="mt-1 font-display text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `${profile.name} — Complete Good, Watch-Out & Lal Kitab Upaay Map`
                : `${profile.name} — संपूर्ण शुभ, अशुभ, सरल उपाय व लाल किताब विवेचन`}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn
                ? 'Every planet, house, annual Varshaphal shift, and karmic Rin explained in everyday human language with practical Lal Kitab household remedies.'
                : 'हर ग्रह, १२ भाव, वार्षिक वर्षफल परिवर्तन और ९ कर्मिक ऋण को सहज व्यावहारिक भाषा व लाल किताब घरेलू उपायों के साथ समझें।'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 md:shrink-0">
            <button
              type="button"
              onClick={() => setShowCompareDrawer((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                showCompareDrawer
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 text-light-primary dark:text-dark-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                compare_arrows
              </span>
              <span>{isEn ? 'Vedic vs Lal Kitab' : 'वैदिक बनाम लाल किताब'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowGlossaryDrawer((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                showGlossaryDrawer
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 text-light-primary dark:text-dark-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                gavel
              </span>
              <span>{isEn ? 'Rules & Glossary' : 'नियम व शब्दकोश'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                content_copy
              </span>
              <span>{isEn ? 'Copy Report' : 'कॉपी करें'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-700/60 dark:border-rose-400/60 bg-rose-700/10 text-xs font-semibold text-rose-900 dark:text-rose-200 hover:bg-rose-700/15 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                download
              </span>
              <span>{isEn ? 'Download .txt' : 'डाउनलोड'}</span>
            </button>
          </div>
        </div>

        {/* Nek vs Bad KPI Strip (#12) */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2.5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-3.5">
          {!isHidden('own-scores') && (
          <div className="rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/70 dark:bg-dark-surface-container-low/70 px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Nek Balance' : 'नेक संतुलन'}
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-bold text-emerald-800 dark:text-emerald-300">
              {fmt(deepSuite.nekScorePct)}%
            </div>
            <div className="mt-1 h-1.5 w-full rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full bg-emerald-700 dark:bg-emerald-400"
                style={{ width: `${deepSuite.nekScorePct}%` }}
              />
            </div>
          </div>
          )}
          <div className="rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/70 dark:bg-dark-surface-container-low/70 px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              {isEn ? 'Nek (Supportive)' : 'नेक (शुभ ग्रह)'}
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {fmt(deepSuite.nekCount)} / {fmt(9)}
            </div>
          </div>
          <div className="rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/70 dark:bg-dark-surface-container-low/70 px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-800 dark:text-rose-300">
              {isEn ? 'Needs Upaay' : 'उपाय योग्य ग्रह'}
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {fmt(deepSuite.badCount)} · {isEn ? 'Mixed' : 'मिश्रित'} {fmt(deepSuite.mixedCount)}
            </div>
          </div>
          <div className="rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/70 dark:bg-dark-surface-container-low/70 px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-900 dark:text-amber-300">
              {isEn ? 'Running Age / 35-Yr' : 'आयु / ३५-वर्ष चक्र'}
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              {isEn ? `Age ${fmt(deepSuite.runningAge)}` : `आयु ${fmt(deepSuite.runningAge)}`} ·{' '}
              {isEn ? deepSuite.activeCycle35.planetEn : deepSuite.activeCycle35.planetHi}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/70 dark:bg-dark-surface-container-low/70 px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Active Rins / 43d' : 'सक्रिय ऋण / ४३-दिन'}
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {fmt(deepSuite.activeExtendedRinCount)}/9 · {fmt(tracker.completedDays.length)}/43
            </div>
          </div>
        </div>

        {/* Expandable Vedic vs Lal Kitab Comparison (#50) */}
        {showCompareDrawer && (
          <div className="mt-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? 'How Vedic Jyotish & Lal Kitab Work Together for You'
                  : 'वैदिक ज्योतिष और लाल किताब मिलकर कैसे मार्गदर्शन देते हैं'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCompareDrawer(false)}
                className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
              >
                {isEn ? 'Close' : 'बंद करें'}
              </button>
            </div>
            <div className="overflow-x-auto overscroll-x-contain">
              <table aria-label="Lal Kitab Master Studio data table" className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[11px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th scope="col" className="py-1.5 pr-3">{isEn ? 'Aspect' : 'पहलू'}</th>
                    <th scope="col" className="py-1.5 pr-3">{isEn ? 'Vedic Parashari' : 'वैदिक पराशरी'}</th>
                    <th scope="col" className="py-1.5">{isEn ? 'Lal Kitab System' : 'लाल किताब प्रणाली'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
                  {VEDIC_VS_LALKITAB_ROWS.map((row) => (
                    <tr key={row.aspectEn}>
                      <td className="py-2 pr-3 font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                        {isEn ? row.aspectEn : row.aspectHi}
                      </td>
                      <td className="py-2 pr-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? row.vedicEn : row.vedicHi}
                      </td>
                      <td className="py-2 text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? row.lkEn : row.lkHi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Expandable Golden Rules & Glossary (#10, #49) */}
        {showGlossaryDrawer && (
          <div className="mt-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-3.5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                {isEn
                  ? '4 Golden Lal Kitab Safety Rules & Layman Terms'
                  : 'लाल किताब के ४ स्वर्ण नियम एवं सरल शब्दकोश'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGlossaryDrawer(false)}
                className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
              >
                {isEn ? 'Close' : 'बंद करें'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {LAL_KITAB_GOLDEN_RULES.map((rule) => (
                <div
                  key={rule.titleEn}
                  className="rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container p-2.5"
                >
                  <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? rule.titleEn : rule.titleHi}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? rule.detailEn : rule.detailHi}
                  </p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              {LAL_KITAB_GLOSSARY_ITEMS.map((item) => (
                <div
                  key={item.termEn}
                  className="rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container p-2.5"
                >
                  <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
                    {isEn ? item.termEn : item.termHi}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? item.explainEn : item.explainHi}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Sticky Section Anchor Bar + In-Studio Search Filter (#47, #48) */}
      <div className="sticky top-[56px] z-20 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 backdrop-blur-md px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-wrap max-w-full flex-1">
          {anchorNav.map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => scrollToSection(nav.id)}
              className="px-2.5 py-1 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0 transition-colors"
            >
              {isEn ? nav.labelEn : nav.labelHi}
            </button>
          ))}
        </div>
        <div className="relative flex items-center w-full sm:w-52 shrink-0">
          <span
            className="material-symbols-outlined text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="text"
            inputMode="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchQuery('');
            }}
            placeholder={isEn ? 'Filter planets, houses, upaay…' : 'ग्रह, भाव या उपाय खोजें…'}
            aria-label={isEn ? 'Filter Lal Kitab studio' : 'लाल किताब खोजें'}
            className="w-full pl-8 pr-7 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={isEn ? 'Clear filter' : 'खोज साफ़ करें'}
              className="absolute right-2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface text-xs transition-colors"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Overall Plain-Spoken Layman Verdict Strip */}
      <LaymanAnalysisVerdictStrip bundle={deepSuite.overallLaymanVerdict} />

      {/* 6-Topic Layman Life Chapters Quick Switcher (#31) */}
      {own && (
      <PhoneFold foldId="lk-chapters" title={isEn ? 'Life topics' : 'जीवन के विषय'} force={searchQuery.trim() !== ''}>
      <section
        id="lk-chapters"
        className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 scroll-mt-28"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Everyday Life Chapters — Good, Watch-Out & Remedies by Topic'
                : 'दैनिक जीवन के ६ प्रमुख विषय — शुभ, सावधानी व उपाय'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Tap a real-life topic to see your chart’s houses in plain language.'
                : 'अपने जीवन का कोई भी क्षेत्र चुनें और सीधे सरल शब्दों में उसका फल व उपाय देखें।'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LIFE_CHAPTER_TOPICS.map((topic) => {
              const active = topic.id === activeTopic;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setActiveTopic(topic.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {topic.icon}
                  </span>
                  <span>{isEn ? topic.labelEn : topic.labelHi}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {activeTopicHouses.map((h) => (
            <div
              key={h.houseNumber}
              className="rounded-lg border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                  <span className="font-mono tabular-nums mr-1.5">H{fmt(h.houseNumber)}</span>
                  {h.titleHi} · {h.rashiNameHi}
                </div>
                <span
                  className={`font-mono tabular-nums text-[11px] font-semibold ${
                    h.verdict === 'good'
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : h.verdict === 'challenging'
                        ? 'text-rose-800 dark:text-rose-300'
                        : 'text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {h.verdictLabelHi} · SAV {fmt(h.savBindus)}
                </span>
              </div>
              <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                <strong className="font-semibold">{isEn ? 'Good: ' : 'शुभ: '}</strong>
                {h.goodSummaryHi}
              </p>
              <p className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                <strong className="font-semibold">{isEn ? 'Watch-Out: ' : 'सावधानी: '}</strong>
                {h.badSummaryHi}
              </p>
              <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                <strong className="font-semibold">{isEn ? 'Layman Habit: ' : 'व्यावहारिक सुधार: '}</strong>
                {h.behaviourImprovementHi}
              </p>
              <p className="text-xs text-amber-950 dark:text-amber-200 leading-relaxed border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 pt-1.5">
                <strong className="font-semibold">{isEn ? 'Lal Kitab Upaay: ' : 'लाल किताब उपाय: '}</strong>
                {h.homeRemedyHi}
              </p>
            </div>
          ))}
        </div>
      </section>
      </PhoneFold>
      )}

      {/* Interactive Lal Kitab Varshaphal Annual House Rotation Chart (#3, #14) */}
      <PhoneFold foldId="lk-varshaphal" title={isEn ? 'Varshaphal' : 'वर्षफल'} force={searchQuery.trim() !== ''} open>
      <section
        id="lk-varshaphal"
        className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 scroll-mt-28"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          <div>
            <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Lal Kitab Varshaphal (Annual House Rotation) — Running Year ${fmt(deepSuite.runningAge)}`
                : `लाल किताब वर्षफल (वार्षिक भाव-परिवर्तन) — चलित आयु वर्ष ${fmt(deepSuite.runningAge)}`}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'In Lal Kitab, planets rotate houses on every birthday. Scrub any age to inspect that year’s Good, Watch-Out & Annual Upaay.'
                : 'लाल किताब में प्रत्येक जन्मदिन पर ग्रह नए वार्षिक भाव में जाते हैं। किसी भी आयु वर्ष का शुभ-अशुभ व उपाय जाँचें।'}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setOverrideAge(Math.max(1, deepSuite.runningAge - 1))}
              className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-mono tabular-nums font-bold hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
            >
              −1 {isEn ? 'Yr' : 'वर्ष'}
            </button>
            <span className="px-3 py-1.5 rounded-lg border border-light-primary/60 dark:border-dark-primary/60 bg-light-primary/10 font-mono tabular-nums text-xs font-bold text-light-primary dark:text-dark-primary whitespace-nowrap shrink-0">
              {isEn ? `Age ${fmt(deepSuite.runningAge)}` : `आयु ${fmt(deepSuite.runningAge)}`}
            </span>
            <button
              type="button"
              onClick={() => setOverrideAge(Math.min(120, deepSuite.runningAge + 1))}
              className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-mono tabular-nums font-bold hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
            >
              +1 {isEn ? 'Yr' : 'वर्ष'}
            </button>
            {overrideAge !== undefined && overrideAge !== naturalAge && (
              <button
                type="button"
                onClick={() => setOverrideAge(undefined)}
                className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
              >
                {isEn ? `Current (${fmt(naturalAge)})` : `वर्तमान (${fmt(naturalAge)})`}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {deepSuite.varshaphalShifts.map((shift) => (
            <div
              key={shift.planet.key}
              className="rounded-lg border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 p-3 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? PLANET_NAMES_EN[shift.planet.key] : shift.planet.nameHi}
                </div>
                <div className="font-mono tabular-nums text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  H{fmt(shift.natalHouse)} →{' '}
                  <span
                    className={
                      shift.annualVerdict === 'good'
                        ? 'text-emerald-800 dark:text-emerald-300 font-bold'
                        : shift.annualVerdict === 'challenging'
                          ? 'text-rose-800 dark:text-rose-300 font-bold'
                          : 'text-amber-800 dark:text-amber-300 font-bold'
                    }
                  >
                    H{fmt(shift.annualHouse)}
                  </span>
                </div>
              </div>
              <p className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? shift.annualThemeEn : shift.annualThemeHi}
              </p>
              {(isEn ? shift.goodEn : shift.goodHi) && (
              <p className="text-[11px] text-emerald-900 dark:text-emerald-200 leading-snug">
                <strong>+ </strong>
                {isEn ? shift.goodEn : shift.goodHi}
              </p>
              )}
              {(isEn ? shift.badEn : shift.badHi) && (
              <p className="text-[11px] text-rose-900 dark:text-rose-200 leading-snug">
                <strong>− </strong>
                {isEn ? shift.badEn : shift.badHi}
              </p>
              )}
              <p className="mt-auto pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-[11px] text-amber-950 dark:text-amber-200 leading-snug">
                <strong>{isEn ? 'Annual Upaay: ' : 'वार्षिक उपाय: '}</strong>
                {isEn ? shift.remedyEn : shift.remedyHi}
              </p>
            </div>
          ))}
        </div>
      </section>
      </PhoneFold>

      {/* 35-Year Lal Kitab Planetary Chakra Timeline (#6, #21) */}
      <PhoneFold foldId="lk-35yr" title={isEn ? '35-year cycle' : '35 साल का चक्र'} force={searchQuery.trim() !== ''}>
      <section
        id="lk-35yr"
        className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 scroll-mt-28"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? '35-Year Lal Kitab Planetary Cycle (Shani → Budh)'
                : 'लाल किताब ३५-वर्षीय ग्रह चक्र (शनि से बुध)'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Every 35 years repeats a 9-planet life rhythm. At running age ${fmt(deepSuite.runningAge)}, your active ruler is ${deepSuite.activeCycle35.planetEn}.`
                : `प्रत्येक ३५ वर्षों में ९ ग्रहों का जीवन-चक्र दोहराता है। आयु ${fmt(deepSuite.runningAge)} में आपका सक्रिय स्वामी ${deepSuite.activeCycle35.planetHi} है।`}
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-bold text-amber-900 dark:text-amber-300">
            {isEn
              ? `Active: ${deepSuite.activeCycle35.planetEn} (Yr ${fmt(deepSuite.activeCycle35.startYearInCycle)}–${fmt(deepSuite.activeCycle35.endYearInCycle)})`
              : `सक्रिय: ${deepSuite.activeCycle35.planetHi} (वर्ष ${fmt(deepSuite.activeCycle35.startYearInCycle)}–${fmt(deepSuite.activeCycle35.endYearInCycle)})`}
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5 mb-3">
          {deepSuite.cycle35Years.map((seg) => (
            <div
              key={seg.planetKey}
              className={`rounded-lg border p-2 text-center ${
                seg.isCurrent
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 text-light-primary dark:text-dark-primary'
                  : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              <div className="text-xs font-bold truncate">
                {isEn ? seg.planetEn : seg.planetHi}
              </div>
              <div className="font-mono tabular-nums text-[10px] opacity-80">
                {fmt(seg.durationYears)} {isEn ? 'yrs' : 'वर्ष'}
              </div>
              <div className="font-mono tabular-nums text-[10px] opacity-70">
                {fmt(seg.startYearInCycle)}–{fmt(seg.endYearInCycle)}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 p-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {own && (<>
          <div>
            <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 mb-0.5">
              {isEn ? 'What Works Well Now' : 'इस चक्र का शुभ पक्ष'}
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? deepSuite.activeCycle35.goodEn : deepSuite.activeCycle35.goodHi}
            </p>
          </div>
          <div>
            <div className="text-[11px] font-bold text-rose-800 dark:text-rose-300 mb-0.5">
              {isEn ? 'Watch-Out During This Cycle' : 'इस चक्र की सावधानी'}
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? deepSuite.activeCycle35.badEn : deepSuite.activeCycle35.badHi}
            </p>
          </div>
          </>)}
          <div>
            <div className="text-[11px] font-bold text-amber-900 dark:text-amber-300 mb-0.5">
              {isEn ? 'Lal Kitab Cycle Remedy' : 'चक्र-संतुलन लाल किताब उपाय'}
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? deepSuite.activeCycle35.remedyEn : deepSuite.activeCycle35.remedyHi}
            </p>
          </div>
        </div>
      </section>
      </PhoneFold>

      {/* 9-Planet Layman & Lal Kitab Story Cards (#15) */}
      <PhoneFold foldId="lk-planets" title={isEn ? 'Nine planets' : 'नौ ग्रहों का फल'} force={searchQuery.trim() !== ''}>
      <section id="lk-planets" className="space-y-3 scroll-mt-28">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'All 9 Planets — Plain-Spoken Life Story, Good, Bad & Lal Kitab Upaay'
                : 'नवग्रह विवेचन — सरल जीवन कहानी, शुभ-अशुभ व लाल किताब उपाय'}
            </h3>
          </div>
          <div className="inline-flex items-center gap-1">
            {(
              [
                ['all', isEn ? 'All (9)' : 'सभी (९)'],
                ['good', isEn ? `Nek (${fmt(deepSuite.nekCount)})` : `नेक (${fmt(deepSuite.nekCount)})`],
                ['mixed', isEn ? `Mixed (${fmt(deepSuite.mixedCount)})` : `मिश्रित (${fmt(deepSuite.mixedCount)})`],
                ['challenging', isEn ? `Remedy (${fmt(deepSuite.badCount)})` : `उपाय (${fmt(deepSuite.badCount)})`],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPlanetFilter(val)}
                className={`px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  planetFilter === val
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filteredPlanets.map((ev) => (
            <LaymanAnalysisVerdictStrip
              key={ev.planet.key}
              bundle={buildPlanetLaymanVerdict(ev, own)}
              compact
            />
          ))}
        </div>
      </section>
      </PhoneFold>

      {/* 12-House Layman Life Chapters Explorer (#16) */}
      <PhoneFold foldId="lk-houses" title={isEn ? 'Twelve houses' : 'बारह भाव'} force={searchQuery.trim() !== ''}>
      <section
        id="lk-houses"
        className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 scroll-mt-28"
      >
        <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface mb-1">
          {isEn
            ? '12 Houses (Bhaav): results and remedies'
            : '१२ भाव (घर): फल और उपाय'}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
          {isEn
            ? 'Select any house below to inspect its everyday good effects, watch-outs, and practical remedy.'
            : 'किसी भी भाव पर क्लिक कर उसका शुभ-अशुभ फल व घरेलू उपाय विस्तार से पढ़ें।'}
        </p>

        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 mb-3.5">
          {filteredHouses.map((h) => {
            const active = expandedHouse === h.houseNumber;
            return (
              <button
                key={h.houseNumber}
                type="button"
                onClick={() => setExpandedHouse(h.houseNumber)}
                className={`rounded-lg border p-2 text-center transition-colors ${
                  active
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 text-light-primary dark:text-dark-primary font-bold'
                    : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                }`}
              >
                <div className="font-mono tabular-nums text-xs font-bold">H{fmt(h.houseNumber)}</div>
                <div
                  className={`font-mono tabular-nums text-[10px] ${
                    h.verdict === 'good'
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : h.verdict === 'challenging'
                        ? 'text-rose-800 dark:text-rose-300'
                        : 'text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {fmt(h.savBindus)} pt
                </div>
              </button>
            );
          })}
        </div>

        {(() => {
          const activeH =
            filteredHouses.find((h) => h.houseNumber === expandedHouse) ?? filteredHouses[0];
          if (!activeH) return null;
          return (
            <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container-low/70 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  <span className="font-mono tabular-nums mr-1.5">
                    {isEn ? `House ${fmt(activeH.houseNumber)}` : `भाव ${fmt(activeH.houseNumber)}`}
                  </span>
                  {activeH.titleHi} · {activeH.rashiNameHi}
                </div>
                <div className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {activeH.occupantsHi.length > 0
                    ? activeH.occupantsHi.join(', ')
                    : isEn
                      ? 'Unoccupied (Open)'
                      : 'रिक्त भाव'}{' '}
                  · SAV {fmt(activeH.savBindus)}
                </div>
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {activeH.domainHi}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container p-2.5">
                  <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                    {own ? (isEn ? 'Good / Strength' : 'शुभ प्रभाव') : isEn ? 'Result' : 'फल'}
                  </div>
                  <p className="leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                    {activeH.goodSummaryHi}
                  </p>
                </div>
                {activeH.badSummaryHi && (
                <div className="rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container p-2.5">
                  <div className="text-[11px] font-bold text-rose-800 dark:text-rose-300 mb-1">
                    {isEn ? 'Bad / Watch-Out' : 'सावधानी / अशुभ'}
                  </div>
                  <p className="leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                    {activeH.badSummaryHi}
                  </p>
                </div>
                )}
                {activeH.behaviourImprovementHi && (
                <div className="rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container p-2.5">
                  <div className="text-[11px] font-bold text-sky-900 dark:text-sky-300 mb-1">
                    {isEn ? 'Everyday Habit Fix' : 'सरल व्यावहारिक सुधार'}
                  </div>
                  <p className="leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                    {activeH.behaviourImprovementHi}
                  </p>
                </div>
                )}
                {activeH.homeRemedyHi && (
                <div className="rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container p-2.5">
                  <div className="text-[11px] font-bold text-amber-900 dark:text-amber-300 mb-1">
                    {isEn ? 'Lal Kitab Upaay' : 'लाल किताब घरेलू उपाय'}
                  </div>
                  <p className="leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                    {activeH.homeRemedyHi}
                  </p>
                </div>
                )}
              </div>
            </div>
          );
        })()}
      </section>
      </PhoneFold>

      {/* Teva Types (#4), 9 Extended Karmic Rins (#7) & Sleeping Planets (#5, #19) */}
      <PhoneFold foldId="lk-teva-rins" title={isEn ? 'Teva, debts and sleeping planets' : 'टेवा, ऋण और सोए ग्रह'} force={searchQuery.trim() !== ''}>
      <section id="lk-teva-rins" className="space-y-4 scroll-mt-28">
        {/* Teva Types */}
        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5">
          <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface mb-3">
            {isEn
              ? 'Lal Kitab chart type (Teva)'
              : 'लाल किताब टेवा (कुंडली का प्रकार)'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {deepSuite.tevaTypes.map((t) => (
              <div
                key={t.id}
                className="rounded-lg border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 p-3 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? t.nameEn : t.nameHi}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[11px] font-bold ${
                      t.active
                        ? t.severity === 'supportive'
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-rose-800 dark:text-rose-300'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {t.active ? (isEn ? 'ACTIVE' : 'सक्रिय') : isEn ? 'Clear' : 'सामान्य'}
                  </span>
                </div>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? t.meaningEn : t.meaningHi}
                </p>
                {(isEn ? t.goodEn : t.goodHi) && (
                <p className="text-emerald-900 dark:text-emerald-200">
                  <strong>{isEn ? 'Good: ' : 'शुभ: '}</strong>
                  {isEn ? t.goodEn : t.goodHi}
                </p>
                )}
                {(isEn ? t.badEn : t.badHi) && (
                <p className="text-rose-900 dark:text-rose-200">
                  <strong>{isEn ? 'Watch-Out: ' : 'सावधानी: '}</strong>
                  {isEn ? t.badEn : t.badHi}
                </p>
                )}
                {(isEn ? t.remedyEn : t.remedyHi) && (
                <p className="text-amber-950 dark:text-amber-200 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 pt-1">
                  <strong>{isEn ? 'Upaay: ' : 'उपाय: '}</strong>
                  {isEn ? t.remedyEn : t.remedyHi}
                </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 9 Extended Karmic Rins (#7) */}
        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `9 Extended Lal Kitab Karmic Rins (Debts) — ${fmt(deepSuite.activeExtendedRinCount)} Active`
                : `लाल किताब के ९ कर्मिक ऋण — ${fmt(deepSuite.activeExtendedRinCount)} सक्रिय`}
            </h3>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Active Rins clear gently through collective family charity.'
                : 'सक्रिय ऋण परिवार के सामूहिक सात्त्विक दान से शांत होते हैं।'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {deepSuite.extendedRins.map((rin) => (
              <div
                key={rin.id}
                className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                  rin.present
                    ? 'border-rose-700/50 dark:border-rose-400/50 bg-rose-50/40 dark:bg-rose-950/20'
                    : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container-low/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? rin.nameEn : rin.nameHi}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[10px] font-bold shrink-0 ${
                      rin.present
                        ? 'text-rose-800 dark:text-rose-300'
                        : 'text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    {rin.present ? (isEn ? 'PRESENT' : 'सक्रिय') : isEn ? 'CLEAR' : 'मुक्त'}
                  </span>
                </div>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? rin.triggerEn : rin.triggerHi}
                </p>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-snug">
                  {rin.present
                    ? isEn
                      ? rin.badIfPresentEn
                      : rin.badIfPresentHi
                    : isEn
                      ? rin.goodIfClearEn
                      : rin.goodIfClearHi}
                </p>
                {rin.present && (
                <p className="text-amber-950 dark:text-amber-200 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 pt-1">
                  <strong>{isEn ? 'Upaay: ' : 'उपाय: '}</strong>
                  {isEn ? rin.remedyEn : rin.remedyHi}
                </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Sleeping Planets Awakening Guide (#5, #19) */}
        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5">
          <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface mb-2.5">
            {isEn
              ? 'Sleeping Planets (Soya Hua Grah) & Awakening Remedies'
              : 'सोए हुए ग्रह (Soya Hua Grah) एवं जगाने के उपाय'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {deepSuite.sleepingPlanets.map((sp) => (
              <div
                key={sp.planet.key}
                className="rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? PLANET_NAMES_EN[sp.planet.key] : sp.planet.nameHi} (H{fmt(sp.planet.house)})
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[10px] font-bold ${
                      sp.isSleeping
                        ? 'text-amber-900 dark:text-amber-300'
                        : 'text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    {sp.isSleeping ? (isEn ? 'SLEEPING' : 'सुप्त') : isEn ? 'AWAKE' : 'जाग्रत'}
                  </span>
                </div>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? sp.reasonEn : sp.reasonHi}
                </p>
                {(isEn ? sp.awakeningUpaayEn : sp.awakeningUpaayHi) && (
                <p className="text-[11px] text-amber-950 dark:text-amber-200">
                  <strong>{isEn ? 'Activator: ' : 'जागृति उपाय: '}</strong>
                  {isEn ? sp.awakeningUpaayEn : sp.awakeningUpaayHi}
                </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
      </PhoneFold>

      {/* Special Lal Kitab Drishti (#8) & Masnui Conjunctions (#9, #20) */}
      <PhoneFold foldId="lk-drishti-masnui" title={isEn ? 'Aspects and artificial planets' : 'दृष्टि और बनावटी ग्रह'} force={searchQuery.trim() !== ''}>
      <section id="lk-drishti-masnui" className="grid grid-cols-1 lg:grid-cols-2 gap-4 scroll-mt-28">
        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5">
          <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface mb-2.5">
            {isEn
              ? 'Lal Kitab Special House-to-House Drishti'
              : 'लाल किताब विशेष भाव-से-भाव दृष्टि'}
          </h3>
          <div className="space-y-2.5">
            {deepSuite.specialDrishtis.map((d) => (
              <div
                key={`${d.fromHouse}-${d.toHouse}`}
                className="rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono tabular-nums font-bold text-light-on-surface dark:text-dark-on-surface">
                    H{fmt(d.fromHouse)} ({isEn ? d.fromPlanetsEn : d.fromPlanetsHi}) → H{fmt(d.toHouse)}
                  </span>
                  {own && (
                  <span
                    className={`font-mono tabular-nums text-[10px] font-bold uppercase ${
                      d.relation === 'supportive'
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : d.relation === 'friction'
                          ? 'text-rose-800 dark:text-rose-300'
                          : 'text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {d.relation}
                  </span>
                  )}
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? d.laymanEffectEn : d.laymanEffectHi}
                </p>
                {(isEn ? d.remedyEn : d.remedyHi) && (
                <p className="text-[11px] text-amber-950 dark:text-amber-200">
                  <strong>{isEn ? 'Balance Upaay: ' : 'संतुलन उपाय: '}</strong>
                  {isEn ? d.remedyEn : d.remedyHi}
                </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5">
          <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface mb-2.5">
            {isEn
              ? 'Masnui Grah (Planetary Conjunctions in Your Chart)'
              : 'मसनूई ग्रह (आपकी कुंडली के संयुक्त ग्रह योग)'}
          </h3>
          {deepSuite.masnuiConjunctions.length === 0 ? (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'No such pair sits together in your chart.'
                : 'आपकी कुंडली में ऐसी कोई जोड़ी साथ नहीं बैठी।'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {deepSuite.masnuiConjunctions.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                      H{fmt(m.house)}: {isEn ? m.planetsEn : m.planetsHi}
                    </span>
                    <span className="font-mono tabular-nums text-[10px] font-bold text-amber-900 dark:text-amber-300">
                      {isEn ? m.createsEn : m.createsHi}
                    </span>
                  </div>
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {isEn ? m.lifeStoryEn : m.lifeStoryHi}
                  </p>
                  <p className="text-[11px] text-emerald-900 dark:text-emerald-200">
                    <strong>+ </strong>
                    {isEn ? m.goodEn : m.goodHi}
                  </p>
                  <p className="text-[11px] text-rose-900 dark:text-rose-200">
                    <strong>− </strong>
                    {isEn ? m.badEn : m.badHi}
                  </p>
                  <p className="text-[11px] text-amber-950 dark:text-amber-200">
                    <strong>{isEn ? 'Upaay: ' : 'उपाय: '}</strong>
                    {isEn ? m.remedyEn : m.remedyHi}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      </PhoneFold>

      {/* Interactive Life Problem -> Instant Chart-Matched Remedy Finder (#37) */}
      {own && (
      <PhoneFold foldId="lk-problem-finder" title={isEn ? 'Problem finder' : 'समस्या और समाधान'} force={searchQuery.trim() !== ''}>
      <section
        id="lk-problem-finder"
        className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 scroll-mt-28"
      >
        <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface mb-1">
          {isEn
            ? 'Life Problem → Instant Vedic + Lal Kitab Remedy Finder'
            : 'समस्या चुनें → तुरंत वैदिक व लाल किताब समाधान पाएँ'}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
          {isEn
            ? 'Pick what feels stuck right now — matched directly to the ruling planet in your personal chart.'
            : 'अभी जीवन में जो परेशानी महसूस हो रही है उसे चुनें — आपकी कुंडली के संबंधित ग्रह अनुसार सटीक उपाय देखें।'}
        </p>

        <div className="flex flex-wrap gap-1.5 mb-3.5">
          {problemMatches.map((pm) => {
            const active = pm.id === activeProblem?.id;
            return (
              <button
                key={pm.id}
                type="button"
                onClick={() => setSelectedProblemId(pm.id)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                }`}
              >
                {isEn ? pm.labelEn : pm.labelHi}
              </button>
            );
          })}
        </div>

        {activeProblem && (
          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container-low/70 p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? activeProblem.labelEn : activeProblem.labelHi}
              </div>
              <span className="font-mono tabular-nums text-xs font-semibold text-amber-900 dark:text-amber-300">
                {isEn ? `Key Planet: ${activeProblem.involvedPlanetsEn}` : `मुख्य ग्रह: ${activeProblem.involvedPlanetsHi}`}
              </span>
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? activeProblem.laymanDiagnosisEn : activeProblem.laymanDiagnosisHi}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
              <div className="rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container p-2.5">
                <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                  {isEn ? 'Your Built-In Strength' : 'आपकी आंतरिक शक्ति'}
                </div>
                <p className="leading-relaxed">{isEn ? activeProblem.goodStrengthEn : activeProblem.goodStrengthHi}</p>
              </div>
              <div className="rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container p-2.5">
                <div className="text-[11px] font-bold text-rose-800 dark:text-rose-300 mb-1">
                  {isEn ? 'Habit to Stop Immediately' : 'तुरंत छोड़ने योग्य आदत'}
                </div>
                <p className="leading-relaxed">{isEn ? activeProblem.avoidHabitEn : activeProblem.avoidHabitHi}</p>
              </div>
              <div className="rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container p-2.5">
                <div className="text-[11px] font-bold text-sky-900 dark:text-sky-300 mb-1">
                  {isEn ? 'Vedic Spiritual Remedy' : 'वैदिक आध्यात्मिक उपाय'}
                </div>
                <p className="leading-relaxed">{isEn ? activeProblem.vedicRemedyEn : activeProblem.vedicRemedyHi}</p>
              </div>
              <div className="rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container p-2.5">
                <div className="text-[11px] font-bold text-amber-900 dark:text-amber-300 mb-1">
                  {isEn ? 'Lal Kitab Practical Upaay' : 'लाल किताब घरेलू उपाय'}
                </div>
                <p className="leading-relaxed">
                  {isEn ? activeProblem.lalKitabRemedyEn : activeProblem.lalKitabRemedyHi}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>
      </PhoneFold>
      )}

      {/* Personalized "Do NOT Donate / Do NOT Accept Free" Caution Table (#18) */}
      <PhoneFold foldId="lk-donation" title={isEn ? 'What not to donate' : 'क्या दान न करें'} force={searchQuery.trim() !== ''}>
      <section
        id="lk-donation"
        className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 scroll-mt-28"
      >
        <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface mb-1">
          {isEn
            ? 'Personalized Donation Safety Table (What to Donate vs. Never Donate)'
            : 'व्यक्तिगत दान सावधानी सारणी (क्या दान करें और क्या कदापि न करें)'}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
          {isEn
            ? 'One of Lal Kitab’s most important rules: donating items of your already strong (Nek) planets weakens your luck.'
            : 'लाल किताब का महत्वपूर्ण सिद्धांत: जो ग्रह पहले से नेक है उसकी वस्तु दान करने से भाग्य घटता है।'}
        </p>

        <div className="overflow-x-auto overscroll-x-contain">
          <table aria-label="Lal Kitab Master Studio data table" className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[11px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th scope="col" className="py-2 pr-3">{isEn ? 'Planet' : 'ग्रह'}</th>
                <th scope="col" className="py-2 pr-3">{isEn ? 'Safety Rule' : 'नियम'}</th>
                <th scope="col" className="py-2 pr-3">{isEn ? 'Planetary Items' : 'संबंधित वस्तुएँ'}</th>
                <th scope="col" className="py-2">{isEn ? 'Layman Explanation' : 'सरल कारण'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
              {deepSuite.donationCautions.map((d) => (
                <tr key={d.planetKey}>
                  <td className="py-2 pr-3 font-semibold whitespace-nowrap text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? d.planetEn : d.planetHi}{' '}
                    <span className="font-mono tabular-nums text-[10px] opacity-75">H{fmt(d.house)}</span>
                  </td>
                  <td
                    className={`py-2 pr-3 font-bold whitespace-nowrap ${
                      d.status === 'do-not-donate'
                        ? 'text-rose-800 dark:text-rose-300'
                        : d.status === 'do-not-accept-free'
                          ? 'text-amber-900 dark:text-amber-300'
                          : 'text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    {isEn ? d.ruleTitleEn : d.ruleTitleHi}
                  </td>
                  <td className="py-2 pr-3 text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? d.itemsEn : d.itemsHi}
                  </td>
                  <td className="py-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? d.whyEn : d.whyHi}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      </PhoneFold>

      {/* Persistent 43-Day Lal Kitab Upaay Sankalp Tracker (#17) */}
      <PhoneFold foldId="lk-43day" title={isEn ? '43-day remedy' : '43 दिन का उपाय'} force={searchQuery.trim() !== ''}>
      <section
        id="lk-43day"
        className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 scroll-mt-28"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? '43-Day Lal Kitab Upaay Sankalp Tracker'
                : '४३-दिवसीय लाल किताब उपाय संकल्प ट्रैकर'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Pick one daytime remedy and check off each completed day. Progress saves automatically for this chart.'
                : 'एक प्रमुख दिन-कालीन उपाय चुनें और प्रतिदिन पूर्ण होने पर चिह्नित करें। आपकी प्रगति स्वतः सुरक्षित रहती है।'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono tabular-nums text-xs font-bold text-emerald-800 dark:text-emerald-300">
              {fmt(tracker.completedDays.length)} / {fmt(43)} {isEn ? 'days' : 'दिन'}
            </span>
            {tracker.completedDays.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setTracker({
                    activeUpaay: currentUpaayText,
                    completedDays: [],
                    startDateIso: formatDateParam(new Date()),
                  })
                }
                className="px-2 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-semibold hover:border-rose-600 text-rose-800 dark:text-rose-300 whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? 'Reset Cycle' : 'रीसेट'}
              </button>
            )}
          </div>
        </div>

        <div className="mb-3 flex flex-col sm:flex-row gap-2">
          <select
            value={currentUpaayText}
            onChange={(e) => setTracker((prev) => ({ ...prev, activeUpaay: e.target.value }))}
            aria-label={isEn ? 'Choose 43-day remedy' : '४३-दिन उपाय चुनें'}
            className="flex-1 px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs text-light-on-surface dark:text-dark-on-surface"
          >
            {suggestedUpaayOptions.map((opt, idx) => (
              <option key={idx} value={opt.label}>
                [{opt.planet}] {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-11 md:grid-cols-15 gap-1.5">
          {Array.from({ length: 43 }, (_, idx) => idx + 1).map((day) => {
            const done = tracker.completedDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay43(day)}
                aria-pressed={done}
                className={`h-8 rounded-md border font-mono tabular-nums text-[11px] font-bold transition-colors ${
                  done
                    ? 'border-emerald-700 dark:border-emerald-400 bg-emerald-700 dark:bg-emerald-500 text-white dark:text-emerald-950'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                }`}
              >
                {fmt(day)}
              </button>
            );
          })}
        </div>
      </section>
      </PhoneFold>

      {/* 6-Room Household Object & Vastu-Grah Audit Checklist (#11, #22) */}
      {own && (
      <PhoneFold foldId="lk-home-audit" title={isEn ? 'Home check' : 'घर की चीज़ों की जाँच'} force={searchQuery.trim() !== ''}>
      <section
        id="lk-home-audit"
        className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 scroll-mt-28"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Household Object & Room Audit (Ghar ka Samiksha Map)'
                : 'गृह-वस्तु व कक्ष जाँच सूची (लाल किताब घर-समीक्षा)'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Lal Kitab links every room of your home to a planet. Check off each practical home improvement as you verify it.'
                : 'लाल किताब में घर का हर कमरा एक ग्रह से जुड़ा होता है। प्रत्येक व्यावहारिक सुधार पूर्ण कर टिक करें।'}
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-bold text-emerald-800 dark:text-emerald-300">
            {fmt(homeAuditDoneCount)} / {fmt(deepSuite.homeAuditItems.length)}{' '}
            {isEn ? 'checked' : 'पूर्ण'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {deepSuite.homeAuditItems.map((item) => {
            const checked = Boolean(homeAuditChecked[item.id]);
            return (
              <div
                key={item.id}
                className={`rounded-lg border p-3 text-xs space-y-1.5 transition-colors ${
                  checked
                    ? 'border-emerald-700/60 dark:border-emerald-400/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60'
                }`}
              >
                <label className="flex items-start gap-2 cursor-pointer">
                  <input aria-label="Toggle option in Lal Kitab Master Studio"
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleHomeAudit(item.id)}
                    className="mt-0.5 accent-emerald-700"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? item.roomEn : item.roomHi}
                      </span>
                      <span className="font-mono tabular-nums text-[10px] text-amber-900 dark:text-amber-300 shrink-0">
                        {isEn ? item.planetEn : item.planetHi}
                      </span>
                    </div>
                  </div>
                </label>
                <p className="text-emerald-900 dark:text-emerald-200 leading-snug">
                  <strong>{isEn ? 'Keep: ' : 'रखें: '}</strong>
                  {isEn ? item.keepEn : item.keepHi}
                </p>
                <p className="text-rose-900 dark:text-rose-200 leading-snug">
                  <strong>{isEn ? 'Avoid: ' : 'हटाएँ: '}</strong>
                  {isEn ? item.avoidEn : item.avoidHi}
                </p>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? item.whyEn : item.whyHi}
                </p>
              </div>
            );
          })}
        </div>
      </section>
      </PhoneFold>
      )}
    </div>
  );
};
