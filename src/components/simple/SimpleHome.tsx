import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Edit3,
  MapPin,
  Sparkles,
  Sun,
  XCircle,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import { RefreshAppButton } from '../common/RefreshAppButton';
import { ReverseChartCard } from '../common/ReverseChartCard';
import { SimpleNumberCard } from './SimpleNumberCard';
import { SimplePrashnaCard } from './SimplePrashnaCard';
import { SimpleTarotCard } from './SimpleTarotCard';
import { KundaliAddModal } from '../kundali/KundaliAddModal';
import { CityLocation, INDIAN_CITIES } from '../../data/indianCities';
import { calculateVedicPanchang, formatTimeShortHi, PanchangData } from '../../lib/vedicPanchang';
import { computeDailyRashifal } from '../../lib/dailyRashifal';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useOnChartChange, useUserProfile } from '../../context/UserProfileContext';
import { AllShastraTimeSpanView } from '../bhavishya/AllShastraTimeSpanView';
import { loadDecisionJournal, saveDecisionJournal } from '../../lib/bhavishyaAdvancedSuiteEngine';
import type { JournalSavePayload } from '../bhavishya/BhavishyaAdvancedPanels';
import type { BhavishyaSubViewId } from '../../types/navigation';

export const STORAGE_SIMPLE_RASHI_KEY = 'astropi_simple_rashi_v1';

const RASHI_DATA = [
  { index: 0, nameHi: 'मेष', symbol: '♈', nameEn: 'Aries' },
  { index: 1, nameHi: 'वृषभ', symbol: '♉', nameEn: 'Taurus' },
  { index: 2, nameHi: 'मिथुन', symbol: '♊', nameEn: 'Gemini' },
  { index: 3, nameHi: 'कर्क', symbol: '♋', nameEn: 'Cancer' },
  { index: 4, nameHi: 'सिंह', symbol: '♌', nameEn: 'Leo' },
  { index: 5, nameHi: 'कन्या', symbol: '♍', nameEn: 'Virgo' },
  { index: 6, nameHi: 'तुला', symbol: '♎', nameEn: 'Libra' },
  { index: 7, nameHi: 'वृश्चिक', symbol: '♏', nameEn: 'Scorpio' },
  { index: 8, nameHi: 'धनु', symbol: '♐', nameEn: 'Sagittarius' },
  { index: 9, nameHi: 'मकर', symbol: '♑', nameEn: 'Capricorn' },
  { index: 10, nameHi: 'कुंभ', symbol: '♒', nameEn: 'Aquarius' },
  { index: 11, nameHi: 'मीन', symbol: '♓', nameEn: 'Pisces' },
];

const SHASTRA_NAMES_HI = [
  'कुंडली व दशा', 'ग्रह गोचर', 'पंचांग व मुहूर्त', 'KP पद्धति', 'लाल किताब', 'जैमिनी', 'नंदी नाड़ी',
  'अंकशास्त्र', 'पंच पक्षी व स्वर', 'हस्तरेखा', 'अंगूठा शास्त्र', 'सामुद्रिक', 'आयुर्ज्योतिष', 'वास्तु',
];
const SHASTRA_NAMES_EN = [
  'Kundali and Dasha', 'Gochar', 'Panchang and Muhurat', 'KP', 'Lal Kitab', 'Jaimini', 'Nandi Nadi',
  'Numerology', 'Panch Pakshi and Swara', 'Palmistry', 'Thumb Shastra', 'Samudrika', 'Ayur-Jyotish', 'Vastu',
];

type TimePillLevel = 'ati-shubh' | 'shubh' | 'samanya' | 'ashubh';

const TIME_PILL_STYLES: Record<
  TimePillLevel | 'rahu',
  { labelHi: string; icon: typeof Clock; className: string }
> = {
  rahu: {
    labelHi: 'राहु काल, अशुभ',
    icon: Ban,
    className: 'bg-rose-700 border-rose-700 text-white',
  },
  ashubh: {
    labelHi: 'अशुभ',
    icon: XCircle,
    className:
      'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200',
  },
  samanya: {
    labelHi: 'सावधानी',
    icon: AlertCircle,
    className:
      'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200',
  },
  shubh: {
    labelHi: 'शुभ',
    icon: CheckCircle2,
    className:
      'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200',
  },
  'ati-shubh': {
    labelHi: 'अति शुभ',
    icon: Sparkles,
    className: 'bg-emerald-800 border-emerald-800 text-white',
  },
};

// सारे समय दिन के ही हैं, इसलिए पिल में "प्रातः/अपराह्न" की ज़रूरत नहीं
const pillTime = (min: number): string => {
  const m = Math.round(min);
  return `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
};

const pillName = (nameHi: string): string =>
  nameHi === 'राहुकाल' ? 'राहु काल' : nameHi.replace(/ (काल|मुहूर्त)$/, '');

function formatHindiDate(d: Date): string {
  const weekdays = [
    'रविवार',
    'सोमवार',
    'मंगलवार',
    'बुधवार',
    'गुरुवार',
    'शुक्रवार',
    'शनिवार',
  ];
  const months = [
    'जनवरी',
    'फ़रवरी',
    'मार्च',
    'अप्रैल',
    'मई',
    'जून',
    'जुलाई',
    'अगस्त',
    'सितम्बर',
    'अक्टूबर',
    'नवम्बर',
    'दिसम्बर',
  ];
  return `${weekdays[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
}

export interface SimpleHomeProps {
  currentCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  onSwitchToAdvanced: () => void;
  onOpenBhavishyaSubView?: (subView: BhavishyaSubViewId) => void;
}

export const SimpleHome: React.FC<SimpleHomeProps> = ({
  currentCity,
  onSelectCity,
  onSwitchToAdvanced,
  onOpenBhavishyaSubView,
}) => {
  const { languageMode } = useAppSettings();
  const isEn = languageMode === 'en';

  const {
    profile,
    kundali,
    ashtakavargaReport,
    birthCity,
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
  } = useUserProfile();

  const [pickedRashiIdx, setPickedRashiIdx] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SIMPLE_RASHI_KEY);
      if (saved !== null && !isNaN(Number(saved))) {
        const val = Number(saved);
        if (val >= 0 && val < 12) return val;
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [citySearchQuery, setCitySearchQuery] = useState('');
  const [rashiPickerOpen, setRashiPickerOpen] = useState(false);
  const [birthFormOpen, setBirthFormOpen] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [birthFormMode, setBirthFormMode] = useState<'single' | 'edit'>('single');

  const openBirthForm = (mode: 'single' | 'edit') => {
    setBirthFormMode(mode);
    setBirthFormOpen(true);
  };

  // कुंडली बदली तो राशिफल भी उसी की चन्द्र राशि से; पहले चुनी राशि आड़े न आए
  useOnChartChange(() => {
    setPickedRashiIdx(null);
    try {
      localStorage.removeItem(STORAGE_SIMPLE_RASHI_KEY);
    } catch {
      // ignore
    }
  });

  // Live minute of the day updater (every 30s)
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const n = new Date();
      setNowMinutes(n.getHours() * 60 + n.getMinutes());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Today's date object
  // आधी रात के बाद भी सही दिन दिखे: तारीख़ बदलते ही (या ऐप दोबारा खुलते ही) नई तारीख़
  const [todayDate, setTodayDate] = useState(() => new Date());
  useEffect(() => {
    const roll = () =>
      setTodayDate((prev) => {
        const now = new Date();
        return now.toDateString() === prev.toDateString() ? prev : now;
      });
    const timer = window.setInterval(roll, 30000);
    document.addEventListener('visibilitychange', roll);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', roll);
    };
  }, []);

  // Check if real birth details exist
  const hasRealBirthDetails = Boolean(profile && !profile.isDefault);

  // Kundali moon sign index
  const kundaliMoonRashiIdx = useMemo(() => {
    if (!hasRealBirthDetails) return null;
    const moon = kundali.planets.find((p) => p.key === 'moon');
    return moon ? moon.rashiIndex : null;
  }, [hasRealBirthDetails, kundali]);

  // Determine active rashi: picked rashi takes priority, fallback to kundali moon rashi
  const activeRashiIdx = useMemo(() => {
    if (pickedRashiIdx !== null) return pickedRashiIdx;
    if (kundaliMoonRashiIdx !== null) return kundaliMoonRashiIdx;
    return null;
  }, [pickedRashiIdx, kundaliMoonRashiIdx]);

  // First-visit check: user has neither picked a rashi nor provided real birth details
  const isFirstVisit = activeRashiIdx === null && !hasRealBirthDetails;

  // Handle saving chosen rashi
  const handleSelectRashi = (idx: number) => {
    setPickedRashiIdx(idx);
    try {
      localStorage.setItem(STORAGE_SIMPLE_RASHI_KEY, String(idx));
    } catch {
      // ignore
    }
    setRashiPickerOpen(false);
  };

  // GPS detection handler (inline feedback, no window.alert)
  const handleUseGps = () => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('आपके ब्राउज़र में GPS उपलब्ध नहीं है। कृपया नीचे से अपना शहर चुनें।');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        setGpsError(null);
        const { latitude, longitude } = pos.coords;
        let closestCity = INDIAN_CITIES[0];
        let minDistance = Infinity;
        for (const city of INDIAN_CITIES) {
          const d =
            Math.pow(city.lat - latitude, 2) + Math.pow(city.lon - longitude, 2);
          if (d < minDistance) {
            minDistance = d;
            closestCity = city;
          }
        }
        onSelectCity(closestCity);
        setCityPickerOpen(false);
      },
      () => {
        setGpsLoading(false);
        setGpsError('GPS स्थान प्राप्त नहीं हो सका। कृपया सूची से अपना शहर चुनें।');
      },
      { timeout: 10000 }
    );
  };

  // Calculate Vedic Panchang for today and current city
  const panchang: PanchangData = useMemo(() => {
    return calculateVedicPanchang(todayDate, currentCity);
  }, [todayDate, currentCity]);

  // Calculate Daily Rashifal for active rashi
  const dailyRashifal = useMemo(() => {
    const targetIdx = activeRashiIdx !== null ? activeRashiIdx : 0;
    const natalMoon = kundali.planets.find((p) => p.key === 'moon');
    const matchesMoon =
      hasRealBirthDetails && natalMoon && natalMoon.rashiIndex === targetIdx;
    const nakIdx = matchesMoon ? natalMoon.nakshatraIndex : null;
    return computeDailyRashifal(panchang, targetIdx, nakIdx);
  }, [panchang, activeRashiIdx, hasRealBirthDetails, kundali]);

  const abhijitMuhurat = useMemo(() => {
    return panchang.shubhMuhurats.find((m) => m.id === 'abhijit');
  }, [panchang]);

  const handleSaveToJournalFromHome = (payload: JournalSavePayload) => {
    const existing = loadDecisionJournal();
    const d = todayDate;
    const createdAtIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const created = {
      id: `journal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAtIso,
      targetDateIso: payload.targetDateIso || createdAtIso,
      sourceLabelHi: payload.sourceLabelHi,
      sourceLabelEn: payload.sourceLabelEn,
      title: payload.title,
      score: payload.score,
      verdictLabel: payload.verdictLabel,
      formulaStr: payload.formulaStr,
      generalLifeImpact: payload.generalLifeImpact,
      outcome: 'pending' as const,
      notes: '',
    };
    saveDecisionJournal([created, ...existing].slice(0, 50));
  };

  // Filter cities for search
  const filteredCities = useMemo(() => {
    if (!citySearchQuery.trim()) return INDIAN_CITIES.slice(0, 15);
    const q = citySearchQuery.toLowerCase().trim();
    return INDIAN_CITIES.filter(
      (c) =>
        c.nameHi.includes(q) ||
        (c.nameEn && c.nameEn.toLowerCase().includes(q)) ||
        (c.stateHi && c.stateHi.includes(q))
    ).slice(0, 20);
  }, [citySearchQuery]);

  // Daytime boundaries
  const sunriseMin = panchang.sunriseMinutes || 360;
  const sunsetMin = panchang.sunsetMinutes || 1080;

  // Major daytime auspicious & inauspicious Kaals (सूर्योदय से सूर्यास्त तक)
  const daytimeKaalList = useMemo(() => {
    const list: Array<{
      id: string;
      nameHi: string;
      level: TimePillLevel;
      startMinutes: number;
      endMinutes: number;
      guidanceHi: string;
    }> = [];

    // Ashubh kaals falling in daytime
    panchang.ashubhKaals.forEach((k) => {
      if (k.startMinutes < sunsetMin && k.endMinutes > sunriseMin) {
        const isSamanya = k.quality === 'samanya' || k.id === 'gulika';
        list.push({
          id: k.id,
          nameHi: k.nameHi,
          level: isSamanya ? 'samanya' : 'ashubh',
          startMinutes: Math.max(sunriseMin, k.startMinutes),
          endMinutes: Math.min(sunsetMin, k.endMinutes),
          guidanceHi:
            k.id === 'rahu-kaal'
              ? 'नया कार्य, अनुबंध व यात्रा प्रस्थान टालें'
              : k.id === 'yamaganda'
                ? 'महत्वपूर्ण आर्थिक व नवीन निर्णय टालें'
                : k.id === 'gulika'
                  ? 'केवल नियमित कार्य करें, नए जोखिम से बचें'
                  : 'मांगलिक कार्य व यात्रा से परहेज रखें',
        });
      }
    });

    // Shubh muhurats falling in daytime
    panchang.shubhMuhurats.forEach((m) => {
      if (m.id === 'brahma' || m.id === 'pratah-sandhya' || m.id === 'nishita') return;
      if (m.startMinutes < sunsetMin && m.endMinutes > sunriseMin) {
        list.push({
          id: m.id,
          nameHi: m.nameHi,
          level: m.quality === 'ati-shubh' ? 'ati-shubh' : 'shubh',
          startMinutes: Math.max(sunriseMin, m.startMinutes),
          endMinutes: Math.min(sunsetMin, m.endMinutes),
          guidanceHi:
            m.id === 'abhijit'
              ? 'सभी मांगलिक व नवीन कार्य आरंभ हेतु सर्वश्रेष्ठ'
              : m.id === 'vijay'
                ? 'कार्यसिद्धि, व्यापार व विजय योग'
                : m.id === 'amrit-kaal'
                  ? 'स्थायी उन्नति, निवेश व शुभ संस्कार'
                  : m.id === 'godhuli'
                    ? 'संध्या दीपदान, आरती व सत्संग'
                    : 'उपासना व शांत कार्य',
        });
      }
    });

    list.sort((a, b) => a.startMinutes - b.startMinutes);
    return list;
  }, [panchang.ashubhKaals, panchang.shubhMuhurats, sunriseMin, sunsetMin]);

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-amber-500/20">
      {/* Centered Mobile-First Container (max 720px on desktop) */}
      <div className="w-full max-w-[820px] mx-auto px-3 sm:px-4 py-3 sm:py-5 flex flex-col gap-4">
        {/* Top Bar: Date, City (tap to change), Mode Toggle */}
        <header className="flex items-center justify-between gap-2 border-b border-border/80 pb-3 pt-1">
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-medium text-muted-foreground">
              {formatHindiDate(todayDate)}
            </span>
            <button
              type="button"
              onClick={() => setCityPickerOpen(true)}
              className="flex items-center gap-1.5 text-base font-bold text-foreground hover:text-amber-600 dark:hover:text-amber-400 text-left transition-colors min-h-[44px] -my-1"
              aria-label={`शहर बदलें, वर्तमान शहर ${currentCity.nameHi}`}
            >
              <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="truncate">{currentCity.nameHi}</span>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <RefreshAppButton />
          {/* Mode Switch Toggle: "सरल | एडवांस" */}
          <div className="flex items-center rounded-full p-1 bg-muted/80 border border-border shadow-2xs shrink-0">
            <span
              className="px-3 py-1.5 rounded-full text-xs font-bold bg-amber-500 text-white shadow-xs min-h-[36px] inline-flex items-center"
              aria-current="page"
            >
              {isEn ? 'Simple' : 'सरल'}
            </span>
            <button
              type="button"
              onClick={onSwitchToAdvanced}
              className="px-3 py-1.5 rounded-full text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-background/60 transition-colors min-h-[36px]"
              title="एडवांस मोड में संपूर्ण पंचांग, ३D वेधशाला, विस्तृत कुंडली व साधना खोलें"
            >
              {isEn ? 'Advanced' : 'एडवांस'}
            </button>
          </div>
          </div>
        </header>

        {/* Section 1: आज का सही समय (पतली पिल्स) */}
        <section className="bg-card border border-border rounded-xl p-3 sm:p-4 shadow-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-foreground">आज का सही समय</h2>
              <span className="hidden sm:inline text-xs text-muted-foreground">
                · सूर्योदय से सूर्यास्त
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-semibold text-amber-900 dark:text-amber-200 bg-amber-500/10 border border-amber-300/60 dark:border-amber-500/30 rounded-lg px-2 py-1">
              <span className="inline-flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                {formatTimeShortHi(sunriseMin)}
              </span>
              <span className="text-muted-foreground">–</span>
              <span>{formatTimeShortHi(sunsetMin)}</span>
            </div>
          </div>

          {/* पतली पिल्स: निशान + नाम + समय। लाल = अशुभ, पीला = सावधानी, हरा = शुभ, गहरा हरा = अति शुभ */}
          <ul className="flex flex-wrap gap-1.5" aria-label="आज के शुभ-अशुभ समय">
            {daytimeKaalList.map((row) => {
              const isActive = nowMinutes >= row.startMinutes && nowMinutes < row.endMinutes;
              const isPassed = nowMinutes >= row.endMinutes;
              const style = TIME_PILL_STYLES[row.id === 'rahu-kaal' ? 'rahu' : row.level];
              const Icon = style.icon;
              return (
                <li
                  key={row.id}
                  title={`${style.labelHi}: ${row.guidanceHi}`}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs leading-tight whitespace-nowrap ${style.className} ${
                    isActive
                      ? 'mx-1 my-0.5 shadow-[0_0_0_4px_#facc15,0_0_0_5px_#854d0e,0_0_12px_4px_rgba(250,204,21,0.6)]'
                      : ''
                  } ${isPassed ? 'opacity-60' : ''}`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only">{style.labelHi}:</span>
                  <span className="font-bold">{pillName(row.nameHi)}</span>
                  <span className="font-semibold tabular-nums">
                    {pillTime(row.startMinutes)}–{pillTime(row.endMinutes)}
                  </span>
                  {isActive && (
                    <span className="rounded-full bg-yellow-400 px-1.5 font-extrabold text-black">
                      अभी
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* एक ही लाइन: किसकी कुंडली चल रही है (ड्रॉपडाउन) और आगे पेंसिल; नया व्यक्ति उसी पॉपअप में जुड़ता है */}
        {!isFirstVisit && (
          <section
            aria-label={isEn ? 'Birth details' : 'जन्म विवरण'}
            data-birth-bar
            className="flex items-center gap-2"
          >
            {hasRealBirthDetails || savedProfiles.length > 1 ? (
              <>
                <select
                  aria-label={isEn ? 'Choose person' : 'व्यक्ति चुनें'}
                  value={activeProfileId}
                  onChange={(e) => selectFamilyProfile(e.target.value)}
                  className="flex-1 min-w-0 min-h-[48px] px-3 rounded-xl border border-border bg-card text-base font-bold text-foreground truncate cursor-pointer"
                >
                  {savedProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || p.relationHi}
                      {p.isDefault ? '' : ` (${p.birthDateStr.split('-').reverse().join('-')})`}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => openBirthForm(hasRealBirthDetails ? 'edit' : 'single')}
                  aria-label={isEn ? 'Change birth details or add a person' : 'जन्म विवरण बदलें या नया व्यक्ति जोड़ें'}
                  title={isEn ? 'Change birth details or add a person' : 'जन्म विवरण बदलें या नया व्यक्ति जोड़ें'}
                  className="w-12 h-12 shrink-0 rounded-xl bg-amber-700 hover:bg-amber-800 text-white inline-flex items-center justify-center transition-colors"
                >
                  <Edit3 className="w-5 h-5" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => openBirthForm('single')}
                className="w-full min-h-[48px] px-3 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Edit3 className="w-5 h-5" />
                <span>{isEn ? 'Add birth details' : 'जन्म विवरण जोड़ें'}</span>
              </button>
            )}
          </section>
        )}

        {/* जन्म विवरण न हो, सिर्फ़ फ़ोटो हो: ग्रहों का अंदाज़ा */}
        {!hasRealBirthDetails && <ReverseChartCard />}

        {/* First Visit / Onboarding Flow */}
        {isFirstVisit && (
          <section className="bg-card border-2 border-amber-500/30 dark:border-amber-400/20 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="space-y-1 text-center">
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 mb-1">
                <Sparkles className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold text-foreground">आपकी राशि क्या है?</h2>
              <p className="text-sm text-muted-foreground">अपनी जन्म (चंद्र) राशि चुनें</p>
            </div>

            {/* 12 Large Rashi Cards */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-2">
              {RASHI_DATA.map((r) => (
                <button
                  key={r.index}
                  type="button"
                  onClick={() => handleSelectRashi(r.index)}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-border bg-background hover:border-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-all min-h-[68px] active:scale-95"
                >
                  <span className="text-2xl" aria-hidden="true">
                    {r.symbol}
                  </span>
                  <span className="text-base font-bold text-foreground mt-1">{r.nameHi}</span>
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-border/80 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => openBirthForm(hasRealBirthDetails ? 'edit' : 'single')}
                className="w-full py-3 px-4 rounded-xl border border-border bg-muted/60 hover:bg-muted text-foreground text-base font-semibold flex items-center justify-center gap-2 min-h-[48px] transition-colors"
              >
                <Compass className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>राशि नहीं पता? जन्म विवरण या फ़ोटो डालें</span>
              </button>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-sm">
                <div className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="truncate text-foreground font-medium">
                    वर्तमान शहर: <strong>{currentCity.nameHi}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGpsError(null);
                    setCityPickerOpen(true);
                  }}
                  className="text-xs font-bold text-amber-700 dark:text-amber-300 underline shrink-0 min-h-[44px] px-2 flex items-center"
                >
                  शहर / GPS
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Section 2: आज का राशिफल (Compact Table Form) */}
        {!isFirstVisit && activeRashiIdx !== null && (
          <section className="bg-card border border-border rounded-xl p-3 sm:p-4 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center text-lg font-bold shrink-0">
                  {RASHI_DATA[activeRashiIdx]?.symbol}
                </span>
                <h2 className="text-base sm:text-lg font-bold text-foreground truncate">
                  {RASHI_DATA[activeRashiIdx]?.nameHi} राशिफल
                </h2>
                <button
                  type="button"
                  onClick={() => setRashiPickerOpen(true)}
                  className="text-xs text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-0.5 px-1.5 min-h-[36px] shrink-0"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>बदलें</span>
                </button>
              </div>

              <div
                className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 flex items-center gap-1 ${
                  dailyRashifal.forecast.toneLevel === 'uttam' ||
                  dailyRashifal.forecast.toneLevel === 'shubh'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                }`}
              >
                {dailyRashifal.forecast.toneLevel === 'uttam' ||
                dailyRashifal.forecast.toneLevel === 'shubh' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5" />
                )}
                <span>
                  {dailyRashifal.forecast.toneLevel === 'uttam'
                    ? 'उत्तम'
                    : dailyRashifal.forecast.toneLevel === 'shubh'
                      ? 'शुभ'
                      : 'संयम'}
                </span>
              </div>
            </div>

            {hasRealBirthDetails &&
              kundaliMoonRashiIdx !== null &&
              kundaliMoonRashiIdx !== activeRashiIdx && (
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-500/30 rounded-lg px-2.5 py-1.5 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
                  <span>
                    कुंडली के अनुसार आपकी राशि{' '}
                    <strong>{RASHI_DATA[kundaliMoonRashiIdx]?.nameHi}</strong> है
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectRashi(kundaliMoonRashiIdx)}
                    className="font-bold underline text-amber-700 dark:text-amber-300 shrink-0 px-1"
                  >
                    बदलें
                  </button>
                </div>
              )}

            <div className="border border-border/80 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <tbody className="divide-y divide-border/60">
                  <tr className="bg-muted/35">
                    <th scope="row" className="py-1.5 px-2.5 font-bold text-foreground whitespace-nowrap align-top w-20">
                      सारांश
                    </th>
                    <td className="py-1.5 px-2.5 text-foreground/95 leading-snug">
                      {dailyRashifal.forecast.summaryHi}
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-1.5 px-2.5 font-bold text-amber-700 dark:text-amber-300 whitespace-nowrap align-top bg-amber-500/5">
                      काम
                    </th>
                    <td className="py-1.5 px-2.5 text-foreground leading-snug">
                      {dailyRashifal.forecast.careerHi}
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-1.5 px-2.5 font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap align-top bg-emerald-500/5">
                      पैसा
                    </th>
                    <td className="py-1.5 px-2.5 text-foreground leading-snug">
                      {dailyRashifal.forecast.financeHi}
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-1.5 px-2.5 font-bold text-blue-700 dark:text-blue-300 whitespace-nowrap align-top bg-blue-500/5">
                      परिवार
                    </th>
                    <td className="py-1.5 px-2.5 text-foreground leading-snug">
                      {dailyRashifal.forecast.familyHi}
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-1.5 px-2.5 font-bold text-rose-700 dark:text-rose-300 whitespace-nowrap align-top bg-rose-500/5">
                      सेहत
                    </th>
                    <td className="py-1.5 px-2.5 text-foreground leading-snug">
                      {dailyRashifal.forecast.healthHi}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-lg border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/25 px-3 py-2 text-xs leading-snug text-foreground space-y-1">
              <div className="font-bold text-emerald-800 dark:text-emerald-300">
                आज दैनिक जीवन में कैसे अपनाएँ
              </div>
              <p>
                {dailyRashifal.forecast.toneLevel === 'sanyam'
                  ? 'सरल बात: आज धीमे व सोच-समझकर चलना लाभ देगा—बड़े फैसले या बहस टालें और नियमित कार्य निपटाएँ।'
                  : 'सरल बात: आज परिस्थितियाँ सहयोगी हैं—सुबह अपना सबसे ज़रूरी काम और ज़रूरी बातचीत आगे बढ़ाएँ।'}
                {' '}
                {abhijitMuhurat
                  ? `मुख्य काम ${formatTimeShortHi(abhijitMuhurat.startMinutes)}–${formatTimeShortHi(abhijitMuhurat.endMinutes)} (अभिजीत) में करें; ${dailyRashifal.rashiMeta.dailyUpayaHi}`
                  : dailyRashifal.rashiMeta.dailyUpayaHi}
              </p>
            </div>
          </section>
        )}

        {/* Section 3: सर्व-शास्त्र कालखंड निर्णय (All-14-Shastra Time-Span Analyzer) */}
        <section className="space-y-2">
          {!hasRealBirthDetails && (
            <button
              type="button"
              onClick={() => openBirthForm('single')}
              className="w-full min-h-[44px] px-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-left text-xs font-semibold text-foreground inline-flex items-center gap-2"
            >
              <Edit3 className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-300" />
              <span>
                {isEn
                  ? 'Add birth details to make the result below personal to you.'
                  : 'नीचे का नतीजा आपके लिए सटीक हो, इसके लिए जन्म विवरण जोड़ें।'}
              </span>
            </button>
          )}
          <AllShastraTimeSpanView
            compact
            kundali={kundali}
            ashtakavargaReport={ashtakavargaReport}
            profile={profile}
            birthCity={birthCity}
            currentCity={currentCity}
            selectedDate={todayDate}
            languageMode={languageMode}
            onSaveToJournal={handleSaveToJournalFromHome}
            onChangeSubView={(sub) =>
              onOpenBhavishyaSubView ? onOpenBhavishyaSubView(sub) : onSwitchToAdvanced()
            }
          />
        </section>

        {/* Section 4: रोज़ बदलने वाले दो नतीजे: आज का अंक और आज का टैरो */}
        <SimpleNumberCard today={todayDate} />
        <SimpleTarotCard />
        <SimplePrashnaCard city={currentCity} />

        {/* Small Bottom Disclaimer */}
        <footer className="text-center pt-2 pb-6 flex flex-col items-center gap-2.5">
          <p className="text-xs text-foreground/75">
            {isEn ? 'This is guidance based on traditional astrology' : 'यह पारंपरिक ज्योतिष पर आधारित मार्गदर्शन है'}
          </p>
          <p className="text-xs leading-relaxed text-foreground/75 max-w-xl">
            {(isEn ? SHASTRA_NAMES_EN : SHASTRA_NAMES_HI).join(' · ')}
          </p>
          <button
            type="button"
            onClick={onSwitchToAdvanced}
            className="min-h-[44px] px-4 py-2 rounded-full border border-amber-600/50 bg-amber-500/10 text-[13px] font-bold leading-snug text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5"
          >
            <span>
              {isEn ? 'For a detailed reading from these 14 shastras, open Advanced mode' : 'इन 14 शास्त्रों से विस्तार में जानने के लिए एडवांस मोड में जाएँ'}
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </footer>
      </div>

      {/* Modal: City Selector */}
      {cityPickerOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card text-card-foreground border border-border rounded-2xl w-full max-w-md p-5 shadow-xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-bold text-foreground">अपना शहर चुनें</h3>
              <button
                type="button"
                onClick={() => setCityPickerOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            {/* GPS Button */}
            <button
              type="button"
              disabled={gpsLoading}
              onClick={handleUseGps}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500 text-white font-bold text-sm shadow-sm hover:bg-amber-600 transition-colors flex items-center justify-center gap-2 min-h-[44px]"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>{gpsLoading ? 'स्थान खोजा जा रहा है...' : 'वर्तमान GPS से स्थान लें'}</span>
            </button>
            {gpsError && (
              <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border border-rose-300/70 dark:border-rose-500/30 rounded-xl px-3 py-2">
                {gpsError}
              </p>
            )}

            {/* City Search Input */}
            <input
              type="text"
              value={citySearchQuery}
              onChange={(e) => setCitySearchQuery(e.target.value)}
              placeholder="शहर का नाम लिखें (उदा. दिल्ली, वाराणसी, जयपुर)..."
              className="w-full px-3 py-2.5 rounded-xl border border-input bg-background text-foreground text-sm focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            />

            {/* Cities List */}
            <div className="overflow-y-auto space-y-1 flex-1 pr-1">
              {filteredCities.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    onSelectCity(city);
                    setCityPickerOpen(false);
                  }}
                  className={`w-full p-3 rounded-xl text-left text-sm flex items-center justify-between transition-colors min-h-[44px] ${
                    city.id === currentCity.id
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold'
                      : 'hover:bg-muted text-foreground'
                  }`}
                >
                  <span>{city.nameHi}</span>
                  <span className="text-xs text-muted-foreground">{city.stateHi}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Rashi Picker */}
      {rashiPickerOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card text-card-foreground border border-border rounded-2xl w-full max-w-md p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-bold text-foreground">अपनी राशि चुनें</h3>
              <button
                type="button"
                onClick={() => setRashiPickerOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 max-h-[60vh] overflow-y-auto p-1">
              {RASHI_DATA.map((r) => (
                <button
                  key={r.index}
                  type="button"
                  onClick={() => handleSelectRashi(r.index)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all min-h-[64px] ${
                    activeRashiIdx === r.index
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 font-bold text-amber-800 dark:text-amber-200'
                      : 'border-border bg-background hover:bg-muted text-foreground'
                  }`}
                >
                  <span className="text-2xl">{r.symbol}</span>
                  <span className="text-sm font-bold mt-1">{r.nameHi}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* वही पॉपअप जो एडवांस मोड में है, बस मिलान के बिना */}
      <KundaliAddModal
        isOpen={birthFormOpen}
        initialMode={birthFormMode}
        languageMode={languageMode}
        onClose={() => setBirthFormOpen(false)}
        onTimeUnknown={() => setRashiPickerOpen(true)}
        hideMatchmaking
      />
    </div>
  );
};
export default SimpleHome;
