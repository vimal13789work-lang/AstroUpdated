import { CombinedVerdictCard } from '../common/CombinedVerdictCard';
import React, { useEffect, useMemo, useState } from 'react';
import {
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
import { CityLocation, INDIAN_CITIES } from '../../data/indianCities';
import { calculateVedicPanchang, formatTimeShortHi, PanchangData } from '../../lib/vedicPanchang';
import { computeDailyRashifal } from '../../lib/dailyRashifal';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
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
    updateProfile,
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
  const [timeUnknown, setTimeUnknown] = useState(false);
  const isRealStoredProfile = Boolean(profile && !profile.isDefault);
  const [birthFormName, setBirthFormName] = useState(isRealStoredProfile ? profile.name || '' : '');
  const [birthFormDate, setBirthFormDate] = useState(isRealStoredProfile ? profile.birthDateStr : '');
  const [birthFormTime, setBirthFormTime] = useState(isRealStoredProfile ? profile.birthTimeStr : '');
  const [birthFormCityId, setBirthFormCityId] = useState(
    isRealStoredProfile && profile.cityId ? profile.cityId : currentCity.id
  );
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const openBirthForm = () => {
    const hasReal = Boolean(profile && !profile.isDefault);
    setBirthFormName(hasReal ? profile.name || '' : '');
    setBirthFormDate(hasReal ? profile.birthDateStr : '');
    setBirthFormTime(hasReal ? profile.birthTimeStr : '');
    setBirthFormCityId(hasReal && profile.cityId ? profile.cityId : currentCity.id);
    setTimeUnknown(false);
    setBirthFormOpen(true);
  };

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

  // Handle saving birth details
  const handleSaveBirthDetails = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (timeUnknown) {
      // Unknown birth time: do not invent a time. Explain that kundali needs time, prompt to pick rashi.
      setBirthFormOpen(false);
      setRashiPickerOpen(true);
      return;
    }
    updateProfile({
      name: birthFormName.trim(),
      birthDateStr: birthFormDate,
      birthTimeStr: birthFormTime,
      cityId: birthFormCityId,
      isDefault: false,
    });
    setBirthFormOpen(false);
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
        setBirthFormCityId(closestCity.id);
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

  // Rahu Kaal and Abhijit Muhurat
  const rahuKaal = useMemo(() => {
    return panchang.ashubhKaals.find((k) => k.id === 'rahu-kaal');
  }, [panchang]);

  const abhijitMuhurat = useMemo(() => {
    return panchang.shubhMuhurats.find((m) => m.id === 'abhijit');
  }, [panchang]);

  // Live status line
  const liveStatusText = useMemo(() => {
    if (rahuKaal && nowMinutes >= rahuKaal.startMinutes && nowMinutes <= rahuKaal.endMinutes) {
      const left = rahuKaal.endMinutes - nowMinutes;
      return `राहु काल चल रहा है, ${left} मिनट बाकी (सावधानी रखें)`;
    }
    if (
      abhijitMuhurat &&
      nowMinutes >= abhijitMuhurat.startMinutes &&
      nowMinutes <= abhijitMuhurat.endMinutes
    ) {
      const left = abhijitMuhurat.endMinutes - nowMinutes;
      return `अभिजीत मुहूर्त चल रहा है, ${left} मिनट बाकी (शुभ व श्रेष्ठ समय)`;
    }
    return 'अभी समय सामान्य है';
  }, [rahuKaal, abhijitMuhurat, nowMinutes]);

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

  const [timeTableView, setTimeTableView] = useState<'major' | 'choghadiya'>('major');

  // Major daytime auspicious & inauspicious Kaals (सूर्योदय से सूर्यास्त तक)
  const daytimeKaalList = useMemo(() => {
    const list: Array<{
      id: string;
      nameHi: string;
      type: 'shubh' | 'ashubh' | 'samanya';
      typeLabel: string;
      startMinutes: number;
      endMinutes: number;
      guidanceHi: string;
      iconType: 'shubh' | 'ashubh' | 'samanya';
    }> = [];

    // Ashubh kaals falling in daytime
    panchang.ashubhKaals.forEach((k) => {
      if (k.startMinutes < sunsetMin && k.endMinutes > sunriseMin) {
        const isSamanya = k.quality === 'samanya' || k.id === 'gulika';
        list.push({
          id: k.id,
          nameHi: k.nameHi,
          type: isSamanya ? 'samanya' : 'ashubh',
          typeLabel: isSamanya ? 'सावधानी' : 'अशुभ (वर्ज्य)',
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
          iconType: isSamanya ? 'samanya' : 'ashubh',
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
          type: 'shubh',
          typeLabel: m.quality === 'ati-shubh' ? 'अति शुभ' : 'शुभ',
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
          iconType: 'shubh',
        });
      }
    });

    list.sort((a, b) => a.startMinutes - b.startMinutes);
    return list;
  }, [panchang.ashubhKaals, panchang.shubhMuhurats, sunriseMin, sunsetMin]);

  // Daytime Choghadiya table (8 periods from sunrise to sunset)
  const daytimeChoghadiyaList = useMemo(() => {
    return panchang.dayChoghadiya.map((chog) => {
      const isShubh = chog.quality === 'ati-shubh' || chog.quality === 'shubh';
      const isAshubh = chog.quality === 'ashubh';
      return {
        id: chog.id,
        nameHi: `${chog.nameHi} चौघड़िया`,
        startMinutes: chog.startMinutes,
        endMinutes: chog.endMinutes,
        type: (isShubh ? 'shubh' : isAshubh ? 'ashubh' : 'samanya') as
          | 'shubh'
          | 'ashubh'
          | 'samanya',
        typeLabel: chog.qualityLabelHi,
        guidanceHi:
          chog.descriptionHi ||
          (isShubh ? 'शुभ व फलदायी समय' : isAshubh ? 'अशुभ समय, टालें' : 'सामान्य गति'),
        iconType: (isShubh ? 'shubh' : isAshubh ? 'ashubh' : 'samanya') as
          | 'shubh'
          | 'ashubh'
          | 'samanya',
      };
    });
  }, [panchang.dayChoghadiya]);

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
        </header>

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
                onClick={openBirthForm}
                className="w-full py-3 px-4 rounded-xl border border-border bg-muted/60 hover:bg-muted text-foreground text-base font-semibold flex items-center justify-center gap-2 min-h-[48px] transition-colors"
              >
                <Compass className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>राशि नहीं पता? जन्म विवरण डालें</span>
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

        {/* Section 1: आज का राशिफल (Compact Table Form) */}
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
                आम बोलचाल में अर्थ · आज दैनिक जीवन में कैसे अपनाएँ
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

        {/* Section 2: आज का सही समय (Compact Colored Table Form) */}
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

          {/* Compact Key Times & Live Status Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="px-2.5 py-1.5 rounded-lg border border-rose-300/70 dark:border-rose-500/30 bg-rose-50/75 dark:bg-rose-950/25 flex items-center justify-between gap-2">
              <span className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                राहु काल
              </span>
              <span className="font-mono font-bold text-foreground whitespace-nowrap">
                {rahuKaal
                  ? `${formatTimeShortHi(rahuKaal.startMinutes)}–${formatTimeShortHi(rahuKaal.endMinutes)}`
                  : '—'}
              </span>
            </div>

            <div className="px-2.5 py-1.5 rounded-lg border border-emerald-300/70 dark:border-emerald-500/30 bg-emerald-50/75 dark:bg-emerald-950/25 flex items-center justify-between gap-2">
              <span className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                अभिजीत
              </span>
              <span className="font-mono font-bold text-foreground whitespace-nowrap">
                {abhijitMuhurat
                  ? `${formatTimeShortHi(abhijitMuhurat.startMinutes)}–${formatTimeShortHi(abhijitMuhurat.endMinutes)}`
                  : 'आज नहीं'}
              </span>
            </div>

            <div className="px-2.5 py-1.5 rounded-lg bg-muted/60 border border-border flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
              <span className="font-semibold text-foreground truncate" title={liveStatusText}>
                {liveStatusText}
              </span>
            </div>
          </div>

          {/* Compact Switcher: प्रमुख काल vs चौघड़िया */}
          <div className="flex items-center rounded-lg p-0.5 bg-muted/80 border border-border">
            <button
              type="button"
              onClick={() => setTimeTableView('major')}
              className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-bold transition-all min-h-[36px] ${
                timeTableView === 'major'
                  ? 'bg-card text-foreground shadow-xs border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              प्रमुख शुभ-अशुभ काल
            </button>
            <button
              type="button"
              onClick={() => setTimeTableView('choghadiya')}
              className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-bold transition-all min-h-[36px] ${
                timeTableView === 'choghadiya'
                  ? 'bg-card text-foreground shadow-xs border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              दिन का चौघड़िया (८ पहर)
            </button>
          </div>

          {/* Compact Colored Table for Daytime Shubh & Ashubh Kaals */}
          <div className="border border-border/80 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-muted/75 text-[11px] font-bold text-muted-foreground border-b border-border">
                    <th scope="col" className="py-1.5 px-2">समय</th>
                    <th scope="col" className="py-1.5 px-2">काल / मुहूर्त</th>
                    <th scope="col" className="py-1.5 px-2">प्रकार</th>
                    <th scope="col" className="py-1.5 px-2">फल / मार्गदर्शन</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {(timeTableView === 'major' ? daytimeKaalList : daytimeChoghadiyaList).map((row) => {
                    const isActive = nowMinutes >= row.startMinutes && nowMinutes <= row.endMinutes;
                    const isPassed = nowMinutes > row.endMinutes;

                    const rowBgClass =
                      row.type === 'shubh'
                        ? 'bg-emerald-50/75 dark:bg-emerald-950/25 border-l-4 border-l-emerald-500'
                        : row.type === 'ashubh'
                          ? 'bg-rose-50/80 dark:bg-rose-950/25 border-l-4 border-l-rose-500'
                          : 'bg-amber-50/70 dark:bg-amber-950/20 border-l-4 border-l-amber-500';

                    const activeRingClass = isActive
                      ? 'ring-2 ring-inset ring-amber-500/80 font-semibold'
                      : isPassed
                        ? 'opacity-80'
                        : '';

                    const badgeClass =
                      row.type === 'shubh'
                        ? 'bg-emerald-600/15 text-emerald-900 dark:text-emerald-200 border border-emerald-500/40'
                        : row.type === 'ashubh'
                          ? 'bg-rose-600/15 text-rose-900 dark:text-rose-200 border border-rose-500/40'
                          : 'bg-amber-600/15 text-amber-900 dark:text-amber-200 border border-amber-500/40';

                    const dotColor =
                      row.type === 'shubh'
                        ? 'bg-emerald-500'
                        : row.type === 'ashubh'
                          ? 'bg-rose-500'
                          : 'bg-amber-500';

                    return (
                      <tr
                        key={row.id}
                        className={`transition-colors ${rowBgClass} ${activeRingClass}`}
                      >
                        <td className="py-1.5 px-2 whitespace-nowrap font-mono font-bold text-foreground">
                          <div className="flex items-center gap-1">
                            <span className={`w-1.5 h-1.5 rounded-full ${dotColor} shrink-0`} />
                            <span>
                              {formatTimeShortHi(row.startMinutes)}–{formatTimeShortHi(row.endMinutes)}
                            </span>
                            {isActive && (
                              <span className="ml-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                (अभी)
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-1.5 px-2 font-bold text-foreground whitespace-nowrap">
                          {row.nameHi}
                        </td>

                        <td className="py-1.5 px-2 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${badgeClass}`}
                          >
                            {row.type === 'shubh' ? (
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                            ) : row.type === 'ashubh' ? (
                              <XCircle className="w-3 h-3 shrink-0" />
                            ) : (
                              <AlertCircle className="w-3 h-3 shrink-0" />
                            )}
                            <span>{row.typeLabel}</span>
                          </span>
                        </td>

                        <td className="py-1.5 px-2 text-muted-foreground leading-snug">
                          {row.guidanceHi}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* सब इंजनों का मिला-जुला नतीजा (जन्म विवरण होने पर) */}
        {hasRealBirthDetails && <CombinedVerdictCard date={todayDate} />}

        {/* Section 3: सर्व-शास्त्र कालखंड निर्णय (All-14-Shastra Time-Span Analyzer) */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                {isEn
                  ? 'All-Shastra Time-Span Verdict'
                  : 'सर्व-शास्त्र कालखंड निर्णय'}
              </h2>
              <p className="text-xs text-muted-foreground">
                {hasRealBirthDetails
                  ? `${profile.name ? `${profile.name} · ` : ''}${isEn ? 'Synced with your birth chart & active Dasha' : 'आपकी जन्म कुंडली व सक्रिय दशा के अनुसार संयुक्त विश्लेषण'}`
                  : isEn
                    ? 'Add your birth details for fully personalized Dasha, Gochar & Shastra timing.'
                    : 'सटीक व्यक्तिगत कुंडली, दशा व गोचर निर्णय के लिए अपना जन्म विवरण जोड़ें।'}
              </p>
            </div>
            <button
              type="button"
              onClick={openBirthForm}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 min-h-[36px] px-1 shrink-0 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{hasRealBirthDetails ? 'विवरण बदलें' : 'जन्म विवरण जोड़ें'}</span>
            </button>
          </div>

          <AllShastraTimeSpanView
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

        {/* Small Bottom Disclaimer */}
        <footer className="text-center pt-2 pb-6">
          <p className="text-xs text-muted-foreground/80">
            यह पारंपरिक ज्योतिष पर आधारित मार्गदर्शन है
          </p>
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
                    setBirthFormCityId(city.id);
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

      {/* Modal: Birth Details Entry Form */}
      {birthFormOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card text-card-foreground border border-border rounded-2xl w-full max-w-md p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-bold text-foreground">जन्म विवरण</h3>
              <button
                type="button"
                onClick={() => setBirthFormOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBirthDetails} className="space-y-4">
              {/* Name (Optional) */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">
                  नाम <span className="text-muted-foreground font-normal">(वैकल्पिक)</span>
                </label>
                <input
                  type="text"
                  value={birthFormName}
                  onChange={(e) => setBirthFormName(e.target.value)}
                  placeholder="अपना नाम लिखें"
                  className="w-full px-3 py-2.5 rounded-xl border border-input bg-background text-foreground text-sm min-h-[44px]"
                />
              </div>

              {/* Birth Date */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">जन्म तिथि *</label>
                <input
                  type="date"
                  required
                  value={birthFormDate}
                  onChange={(e) => setBirthFormDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-input bg-background text-foreground text-sm min-h-[44px]"
                />
              </div>

              {/* Birth Time */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground">जन्म समय</label>
                  <label className="text-xs text-muted-foreground flex items-center gap-1.5 cursor-pointer min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={timeUnknown}
                      onChange={(e) => setTimeUnknown(e.target.checked)}
                      className="rounded border-input text-amber-500 focus:ring-amber-500 w-4 h-4"
                    />
                    <span>जन्म समय नहीं पता</span>
                  </label>
                </div>

                {!timeUnknown ? (
                  <input
                    type="time"
                    required={!timeUnknown}
                    value={birthFormTime}
                    onChange={(e) => setBirthFormTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-input bg-background text-foreground text-sm min-h-[44px]"
                  />
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-500/30 text-xs text-amber-900 dark:text-amber-200">
                    कुंडली की सटीक गणना के लिए जन्म समय आवश्यक होता है। यदि समय नहीं पता, तो आप सीधे
                    अपनी राशि चुनकर राशिफल व मुहूर्त देख सकते हैं।
                  </div>
                )}
              </div>

              {/* Birth City */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">जन्म शहर *</label>
                <select
                  value={birthFormCityId}
                  onChange={(e) => setBirthFormCityId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-input bg-background text-foreground text-sm min-h-[44px]"
                >
                  {INDIAN_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameHi} ({c.stateHi})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-amber-500 text-white font-bold text-sm shadow-sm hover:bg-amber-600 transition-colors min-h-[44px]"
                >
                  {timeUnknown ? 'राशि चुनकर आगे बढ़ें' : 'विवरण सहेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default SimpleHome;
