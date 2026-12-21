import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Edit3,
  MapPin,
  RefreshCw,
  Sparkles,
  Sun,
  XCircle,
  AlertCircle,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';
import { CityLocation, DEFAULT_CITY, INDIAN_CITIES } from '../../data/indianCities';
import { calculateVedicPanchang, formatTimeShortHi, PanchangData } from '../../lib/vedicPanchang';
import { computeDailyRashifal } from '../../lib/dailyRashifal';
import { buildMasterAstrologerConsultation } from '../../lib/masterAstrologerReading';
import {
  buildDailyMorningBriefAndWeekdayPlan,
  buildLifeTopicExplorer,
} from '../../lib/engagementInsightsEngine';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { RASHI_NAMES_HI } from '../../lib/vedicKundali';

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

function sanitizeAstrologicalJargon(text: string): string {
  if (!text) return '';
  return text
    .replace(/SAV\s*\d+\s*(बिंदु)?/gi, '')
    .replace(/\d+वाँ\s*भाव|\d+वें\s*भाव/g, 'जीवन के इस क्षेत्र')
    .replace(/षड्बल\s*\(\d+%\)/gi, '')
    .replace(/महादशा|अन्तर्दशा|दशा/g, 'समय-चक्र')
    .replace(/लग्नेश|कर्मेश|भाग्येश/g, 'मार्गदर्शक ग्रह')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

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
}

export const SimpleHome: React.FC<SimpleHomeProps> = ({
  currentCity,
  onSelectCity,
  onSwitchToAdvanced,
}) => {
  const { isDarkMode, reducedMotion: reducedMotionPref } = useAppSettings();
  const systemReducedMotion = useReducedMotion();
  const isReducedMotion = reducedMotionPref || Boolean(systemReducedMotion);

  const {
    profile,
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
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
  const [birthFormName, setBirthFormName] = useState(profile.name || '');
  const [birthFormDate, setBirthFormDate] = useState(profile.birthDateStr || '1998-05-15');
  const [birthFormTime, setBirthFormTime] = useState(profile.birthTimeStr || '10:30');
  const [birthFormCityId, setBirthFormCityId] = useState(profile.cityId || currentCity.id);
  const [gpsLoading, setGpsLoading] = useState(false);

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
  const todayDate = useMemo(() => new Date(), []);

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

  // GPS detection handler
  const handleUseGps = () => {
    if (!navigator.geolocation) {
      alert('आपके ब्राउज़र में GPS उपलब्ध नहीं है।');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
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
        alert('GPS स्थान प्राप्त नहीं हो सका। कृपया सूची से अपना शहर चुनें।');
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

  // Kundali analysis data (only computed when real birth details exist)
  const masterConsultation = useMemo(() => {
    if (!hasRealBirthDetails) return null;
    return buildMasterAstrologerConsultation({
      kundali,
      transitKundali,
      doshReport,
      yogasReport,
      ashtakavargaReport,
      dasha,
    });
  }, [
    hasRealBirthDetails,
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  ]);

  const lifeTopics = useMemo(() => {
    if (!hasRealBirthDetails) return [];
    return buildLifeTopicExplorer({
      kundali,
      doshReport,
      yogasReport,
      ashtakavargaReport,
      dasha,
    });
  }, [
    hasRealBirthDetails,
    kundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  ]);

  const dailyBrief = useMemo(() => {
    if (!hasRealBirthDetails) return null;
    return buildDailyMorningBriefAndWeekdayPlan({
      kundali,
      transitKundali,
      dasha,
      selectedDate: todayDate,
    });
  }, [hasRealBirthDetails, kundali, transitKundali, dasha, todayDate]);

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

  // Sun Arc Coordinates calculations
  const sunriseMin = panchang.sunriseMinutes || 360;
  const sunsetMin = panchang.sunsetMinutes || 1080;
  const dayDuration = Math.max(1, sunsetMin - sunriseMin);

  const getArcPoint = (minute: number) => {
    const clamped = Math.max(sunriseMin, Math.min(sunsetMin, minute));
    const u = (clamped - sunriseMin) / dayDuration;
    const cx = 180;
    const cy = 115;
    const rx = 140;
    const ry = 85;
    const angle = Math.PI - u * Math.PI;
    const x = cx + rx * Math.cos(angle);
    const y = cy - ry * Math.sin(angle);
    return { x, y, u };
  };

  const nowPoint = getArcPoint(nowMinutes);
  const isDaytime = nowMinutes >= sunriseMin && nowMinutes <= sunsetMin;

  const rahuStartPoint = rahuKaal ? getArcPoint(rahuKaal.startMinutes) : null;
  const rahuEndPoint = rahuKaal ? getArcPoint(rahuKaal.endMinutes) : null;
  const abhijitStartPoint = abhijitMuhurat ? getArcPoint(abhijitMuhurat.startMinutes) : null;
  const abhijitEndPoint = abhijitMuhurat ? getArcPoint(abhijitMuhurat.endMinutes) : null;

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-amber-500/20">
      {/* Centered Mobile-First Container (max 720px on desktop) */}
      <div className="w-full max-w-[720px] mx-auto px-4 py-4 sm:py-6 flex flex-col gap-6">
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
              className="px-3 py-1.5 rounded-full text-xs font-bold bg-amber-500 text-white shadow-xs"
              aria-current="page"
            >
              सरल
            </span>
            <button
              type="button"
              onClick={onSwitchToAdvanced}
              className="px-3 py-1.5 rounded-full text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-background/60 transition-colors min-h-[36px]"
              title="एडवांस मोड में संपूर्ण पंचांग, ३D वेधशाला, विस्तृत कुंडली व साधना खोलें"
            >
              एडवांस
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

            <div className="pt-2 border-t border-border/80 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setBirthFormOpen(true)}
                className="w-full py-3 px-4 rounded-xl border border-border bg-muted/60 hover:bg-muted text-foreground text-sm font-semibold flex items-center justify-center gap-2 min-h-[44px] transition-colors"
              >
                <Compass className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>राशि नहीं पता? जन्म विवरण डालें</span>
              </button>
            </div>
          </section>
        )}

        {/* Section 1: आज का राशिफल */}
        {!isFirstVisit && activeRashiIdx !== null && (
          <section className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center text-2xl font-bold shrink-0">
                  {RASHI_DATA[activeRashiIdx]?.symbol}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-foreground">
                      {RASHI_DATA[activeRashiIdx]?.nameHi} राशिफल
                    </h2>
                    <button
                      type="button"
                      onClick={() => setRashiPickerOpen(true)}
                      className="text-xs text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-0.5 p-1 min-h-[36px]"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>बदलें</span>
                    </button>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    आज का ग्रह गोचर व चंद्र प्रभाव
                  </span>
                </div>
              </div>

              {/* One-Word Rating */}
              <div
                className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 flex items-center gap-1 ${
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

            {/* Difference note: picked rashi differs from kundali moon sign */}
            {hasRealBirthDetails &&
              kundaliMoonRashiIdx !== null &&
              kundaliMoonRashiIdx !== activeRashiIdx && (
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-500/30 rounded-xl p-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
                  <span>
                    कुंडली के अनुसार आपकी राशि{' '}
                    <strong>{RASHI_DATA[kundaliMoonRashiIdx]?.nameHi}</strong> है
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectRashi(kundaliMoonRashiIdx)}
                    className="font-bold underline text-amber-700 dark:text-amber-300 min-h-[36px] flex items-center"
                  >
                    बदलें
                  </button>
                </div>
              )}

            {/* 2-Line Summary */}
            <p className="text-base leading-relaxed text-foreground/90 font-medium">
              {dailyRashifal.forecast.summaryHi}
            </p>

            {/* 4 Pillars: काम, पैसा, परिवार, सेहत */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-muted/50 rounded-xl p-3 border border-border/70 space-y-1">
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wide">
                  काम
                </span>
                <p className="text-sm text-foreground leading-normal">
                  {dailyRashifal.forecast.careerHi}
                </p>
              </div>

              <div className="bg-muted/50 rounded-xl p-3 border border-border/70 space-y-1">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wide">
                  पैसा
                </span>
                <p className="text-sm text-foreground leading-normal">
                  {dailyRashifal.forecast.financeHi}
                </p>
              </div>

              <div className="bg-muted/50 rounded-xl p-3 border border-border/70 space-y-1">
                <span className="text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wide">
                  परिवार
                </span>
                <p className="text-sm text-foreground leading-normal">
                  {dailyRashifal.forecast.familyHi}
                </p>
              </div>

              <div className="bg-muted/50 rounded-xl p-3 border border-border/70 space-y-1">
                <span className="text-xs font-bold text-rose-700 dark:text-rose-300 uppercase tracking-wide">
                  सेहत
                </span>
                <p className="text-sm text-foreground leading-normal">
                  {dailyRashifal.forecast.healthHi}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Section 2: आज का सही समय */}
        <section className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="text-xl font-bold text-foreground">आज का सही समय</h2>
              <p className="text-xs text-muted-foreground">
                सूर्योदय से सूर्यास्त तक शुभ व अशुभ काल
              </p>
            </div>
            <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          </div>

          {/* SVG Sun Arc Looping Animation (6-8s) */}
          <div className="w-full relative flex flex-col items-center bg-gradient-to-b from-amber-500/5 via-transparent to-transparent rounded-2xl p-2 border border-border/60 overflow-hidden">
            <svg
              viewBox="0 0 360 145"
              className="w-full max-w-[420px] overflow-visible"
              aria-label="दैनिक सूर्य मार्ग व काल"
            >
              <defs>
                <linearGradient id="skyArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
                  <stop offset="50%" stopColor="#fbbf24" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#ea580c" stopOpacity="0.4" />
                </linearGradient>
                <filter id="glowGreen" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="glowRed" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Base Horizon Line */}
              <line
                x1="20"
                y1="120"
                x2="340"
                y2="120"
                stroke="currentColor"
                strokeOpacity="0.2"
                strokeWidth="2"
                strokeDasharray="4 4"
              />

              {/* Celestial Arc Path: M 40,115 A 140,85 0 0,1 320,115 */}
              <path
                d="M 40,115 A 140,85 0 0,1 320,115"
                fill="none"
                stroke="url(#skyArcGrad)"
                strokeWidth="4"
                strokeLinecap="round"
              />

              {/* Abhijit Muhurat Arc Segment (Green Glow) */}
              {abhijitStartPoint && abhijitEndPoint && (
                <g filter="url(#glowGreen)">
                  <path
                    d={`M ${abhijitStartPoint.x},${abhijitStartPoint.y} A 140,85 0 0,1 ${abhijitEndPoint.x},${abhijitEndPoint.y}`}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={(abhijitStartPoint.x + abhijitEndPoint.x) / 2}
                    cy={(abhijitStartPoint.y + abhijitEndPoint.y) / 2}
                    r="4"
                    fill="#10b981"
                  />
                </g>
              )}

              {/* Rahu Kaal Arc Segment (Red Glow) */}
              {rahuStartPoint && rahuEndPoint && (
                <g filter="url(#glowRed)">
                  <path
                    d={`M ${rahuStartPoint.x},${rahuStartPoint.y} A 140,85 0 0,1 ${rahuEndPoint.x},${rahuEndPoint.y}`}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={(rahuStartPoint.x + rahuEndPoint.x) / 2}
                    cy={(rahuStartPoint.y + rahuEndPoint.y) / 2}
                    r="4"
                    fill="#ef4444"
                  />
                </g>
              )}

              {/* Animated Sun along the Arc (or static if reduced motion) */}
              {isReducedMotion ? (
                // Still picture of the Sun at current position
                <g transform={`translate(${nowPoint.x}, ${nowPoint.y})`}>
                  <circle r="9" fill="#f59e0b" />
                  <circle r="5" fill="#fef08a" />
                </g>
              ) : (
                // 7-second looping animation moving along the arc from sunrise to sunset
                <motion.g
                  animate={{
                    offsetDistance: ['0%', '100%'],
                  }}
                  transition={{
                    duration: 7,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={{
                    offsetPath: 'path("M 40,115 A 140,85 0 0,1 320,115")',
                  }}
                >
                  <circle r="8" fill="#f59e0b" opacity="0.9" />
                  <circle r="4" fill="#ffffff" />
                </motion.g>
              )}

              {/* Current Time Indicator Marker */}
              {isDaytime && (
                <g transform={`translate(${nowPoint.x}, ${nowPoint.y})`}>
                  <circle r="12" fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="3 3" />
                  <rect
                    x="-18"
                    y="12"
                    width="36"
                    height="16"
                    rx="4"
                    fill={isDarkMode ? '#1e293b' : '#ffffff'}
                    stroke="#f59e0b"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="24"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="bold"
                    fill="currentColor"
                  >
                    अभी
                  </text>
                </g>
              )}

              {/* Sunrise / Sunset Labels */}
              <text x="36" y="136" textAnchor="start" fontSize="11" fill="currentColor" opacity="0.75">
                सूर्योदय {formatTimeShortHi(sunriseMin)}
              </text>
              <text x="324" y="136" textAnchor="end" fontSize="11" fill="currentColor" opacity="0.75">
                सूर्यास्त {formatTimeShortHi(sunsetMin)}
              </text>
            </svg>
          </div>

          {/* Times Text Details: राहु काल & अभिजीत मुहूर्त */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl border border-rose-300/70 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-950/20 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>राहु काल (वर्ज्य)</span>
              </div>
              <div className="text-base font-bold text-foreground font-mono">
                {rahuKaal
                  ? `${formatTimeShortHi(rahuKaal.startMinutes)} – ${formatTimeShortHi(rahuKaal.endMinutes)}`
                  : 'उपलब्ध नहीं'}
              </div>
              <span className="text-[11px] text-muted-foreground block">
                नया कार्य व शुभ यात्रा टालें
              </span>
            </div>

            <div className="p-3 rounded-xl border border-emerald-300/70 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/20 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>अभिजीत (शुभ काल)</span>
              </div>
              <div className="text-base font-bold text-foreground font-mono">
                {abhijitMuhurat
                  ? `${formatTimeShortHi(abhijitMuhurat.startMinutes)} – ${formatTimeShortHi(abhijitMuhurat.endMinutes)}`
                  : 'आज नहीं है'}
              </div>
              <span className="text-[11px] text-muted-foreground block">
                महत्वपूर्ण कार्य हेतु सर्वोत्तम
              </span>
            </div>
          </div>

          {/* Live Status Sentence */}
          <div className="rounded-xl p-3 bg-muted/60 border border-border flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
            <span className="text-sm font-semibold text-foreground">{liveStatusText}</span>
          </div>
        </section>

        {/* Section 3: मेरी कुंडली का सार */}
        <section className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="text-xl font-bold text-foreground">मेरी कुंडली का सार</h2>
              <p className="text-xs text-muted-foreground">
                आपके जन्म चक्र का सरल व व्यावहारिक विश्लेषण
              </p>
            </div>
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          </div>

          {!hasRealBirthDetails ? (
            // Prompt Card when no real birth details exist
            <div className="p-5 rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-500/40 bg-indigo-50/50 dark:bg-indigo-950/20 text-center space-y-3">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">
                  जन्म विवरण डालें और अपनी रिपोर्ट देखें
                </h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  सटीक कुंडली विश्लेषण के लिए जन्म तिथि, समय और जन्म शहर आवश्यक है।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBirthFormOpen(true)}
                className="py-2.5 px-5 rounded-xl bg-indigo-600 text-white font-bold text-sm shadow-sm hover:bg-indigo-700 transition-colors min-h-[44px] inline-flex items-center gap-2"
              >
                <span>जन्म विवरण जोड़ें</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            // Real Birth Details Analysis: 3-4 Plain Points + Do's & Don'ts
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="text-sm font-bold text-foreground">
                  {profile.name ? `${profile.name} की कुंडली` : 'आपकी कुंडली'}
                </span>
                <button
                  type="button"
                  onClick={() => setBirthFormOpen(true)}
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 p-1 min-h-[36px]"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>विवरण बदलें</span>
                </button>
              </div>

              {/* 3 to 4 Short Points in Plain Hindi (स्वभाव, करियर, रिश्ते, अभी का समय) */}
              <div className="space-y-3">
                {/* 1. स्वभाव */}
                <div className="bg-muted/40 rounded-xl p-3.5 border border-border/80 space-y-1">
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>स्वभाव व व्यक्तित्व</span>
                  </span>
                  <p className="text-base text-foreground leading-relaxed">
                    {masterConsultation?.nakshatra
                      ? `आप ${masterConsultation.nakshatra.nameHi} नक्षत्र के प्रभाव से स्वाभिमानी, विचारशील और अपने काम के प्रति गंभीर निष्ठा रखते हैं।`
                      : 'आप स्वाभिमानी, विचारशील और अपने काम के प्रति निष्ठावान हैं।'}
                  </p>
                </div>

                {/* 2. करियर */}
                <div className="bg-muted/40 rounded-xl p-3.5 border border-border/80 space-y-1">
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <Compass className="w-4 h-4" />
                    <span>करियर व आजीविका</span>
                  </span>
                  <p className="text-base text-foreground leading-relaxed">
                    {sanitizeAstrologicalJargon(
                      lifeTopics.find((t) => t.id === 'career')?.actionStepHi ||
                        'कार्यक्षेत्र में आपकी उन्नति ठोस कौशल और निरंतरता से होगी; जल्दबाज़ी के बजाय गहराई से काम करने पर बड़ा सम्मान मिलेगा।'
                    )}
                  </p>
                </div>

                {/* 3. रिश्ते */}
                <div className="bg-muted/40 rounded-xl p-3.5 border border-border/80 space-y-1">
                  <span className="text-xs font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>पारिवारिक व सामाजिक रिश्ते</span>
                  </span>
                  <p className="text-base text-foreground leading-relaxed">
                    {sanitizeAstrologicalJargon(
                      lifeTopics.find((t) => t.id === 'marriage')?.actionStepHi ||
                        'पारिवारिक जीवन में शांत संवाद और परस्पर सम्मान बनाए रखना आपको दीर्घकालिक सुख व मानसिक शांति प्रदान करेगा।'
                    )}
                  </p>
                </div>

                {/* 4. अभी का समय */}
                <div className="bg-muted/40 rounded-xl p-3.5 border border-border/80 space-y-1">
                  <span className="text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>अभी का समय</span>
                  </span>
                  <p className="text-base text-foreground leading-relaxed">
                    {sanitizeAstrologicalJargon(
                      masterConsultation?.executiveBrief.goldenRuleNowHi
                        ? masterConsultation.executiveBrief.goldenRuleNowHi
                            .replace(/^इस समय आपकी.*?चल रही है।/g, '')
                            .replace(/सरल शब्दों में:/g, '')
                            .trim()
                        : 'वर्तमान समय धैर्यपूर्वक योजना बनाकर अपने लंबित दायित्वों को पूरा करने का है।'
                    )}
                  </p>
                </div>
              </div>

              {/* Today by Kundali: Two Columns ("आज क्या करें" and "आज क्या न करें") */}
              {dailyBrief && (
                <div className="pt-2">
                  <h3 className="text-sm font-bold text-foreground mb-2.5">
                    कुंडली अनुसार आज का मार्गदर्शन
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* आज क्या करें (at most 3 short points) */}
                    <div className="p-3.5 rounded-xl border border-emerald-300/80 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>आज क्या करें</span>
                      </div>
                      <ul className="text-sm text-foreground space-y-1.5 list-disc list-inside">
                        <li>
                          {sanitizeAstrologicalJargon(
                            dailyBrief.brief.bestFocusHi || 'नियमित व सुरक्षित कार्यों को प्राथमिकता दें।'
                          )}
                        </li>
                        <li>
                          {sanitizeAstrologicalJargon(
                            dailyBrief.brief.microRemedyHi || 'माता-पिता या बड़ों का आशीर्वाद लेकर दिन प्रारंभ करें।'
                          )}
                        </li>
                        <li>
                          शांत चित्त होकर महत्वपूर्ण बातचीत समय पर पूरी करें।
                        </li>
                      </ul>
                    </div>

                    {/* आज क्या न करें (at most 3 short points) */}
                    <div className="p-3.5 rounded-xl border border-rose-300/80 dark:border-rose-500/30 bg-rose-50/50 dark:bg-rose-950/20 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-300">
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>आज क्या न करें</span>
                      </div>
                      <ul className="text-sm text-foreground space-y-1.5 list-disc list-inside">
                        <li>
                          {sanitizeAstrologicalJargon(
                            dailyBrief.brief.avoidTodayHi || 'जल्दबाज़ी में कोई बड़ा आर्थिक निर्णय न लें।'
                          )}
                        </li>
                        <li>व्यर्थ के वाद-विवाद या तीखी प्रतिक्रिया से बचें।</li>
                        <li>अनावश्यक रूप से रात में देर तक जागने से बचें।</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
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
