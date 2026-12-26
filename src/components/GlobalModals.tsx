import { isJyotishViewHidden, isKundaliViewHidden } from '../data/unverifiedFeatures';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CityLocation,
  CityRegion,
  INDIAN_CITIES,
  matchesCityQuery,
} from '../data/indianCities';
import {
  calculateVedicPanchang,
  formatTimeShortHi,
  type PanchangData,
} from '../lib/vedicPanchang';
import { AppLanguageMode } from '../lib/i18n';
import { WorkspaceTabId } from '../types/navigation';
import { BHAKTI_ENTRIES, BhaktiCategoryId } from '../data/bhaktiLibrary';
import { loadRecentCityIds, triggerHaptic } from '../lib/uxEnhancements';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui';
import { Search, Star, X } from 'lucide-react';

export const STORAGE_CUSTOM_GPS_CITY_KEY = 'astropi_custom_gps_city_v1';
const STORAGE_FAV_CITIES_KEY = 'astropi_fav_cities_v1';
const STORAGE_QJ_RECENT_KEY = 'astropi_quickjump_recent_v1';
const STORAGE_QJ_PINNED_KEY = 'astropi_quickjump_pinned_v1';

function loadStringList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveStringList(key: string, items: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore
  }
}

function findNextVedicTithiDate(
  start: Date,
  city: CityLocation,
  target: 'ekadashi' | 'purnima' | 'amavasya' | 'somwar'
): Date {
  const base = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12, 0, 0);
  if (target === 'somwar') {
    const delta = (1 - base.getDay() + 7) % 7 || 7;
    base.setDate(base.getDate() + delta);
    return base;
  }
  for (let offset = 1; offset <= 32; offset += 1) {
    const candidate = new Date(base);
    candidate.setDate(base.getDate() + offset);
    const p = calculateVedicPanchang(candidate, city);
    const tithiName = (p.limbs.find((l) => l.key === 'tithi')?.nameHi ?? '').toLowerCase();
    if (target === 'ekadashi' && tithiName.includes('एकादशी')) return candidate;
    if (target === 'purnima' && tithiName.includes('पूर्णिमा')) return candidate;
    if (target === 'amavasya' && tithiName.includes('अमावस्या')) return candidate;
  }
  base.setDate(base.getDate() + 1);
  return base;
}

interface DateCityModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  selectedCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  customTimeMinutes: number | null;
  onChangeCustomTimeMinutes: (minutes: number | null) => void;
  sunriseMinutes?: number;
  solarNoonMinutes?: number;
  sunsetMinutes?: number;
  languageMode: AppLanguageMode;
}

function toInputDateValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function minutesToTimeInputValue(minutes: number): string {
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function timeInputValueToMinutes(raw: string): number | null {
  const parts = raw.split(':');
  if (parts.length < 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatUtcOffsetLabel(offsetHours: number): string {
  const sign = offsetHours >= 0 ? '+' : '-';
  const abs = Math.abs(offsetHours);
  const hrs = Math.floor(abs);
  const mins = Math.round((abs - hrs) * 60);
  return mins > 0
    ? `UTC${sign}${hrs}:${String(mins).padStart(2, '0')}`
    : `UTC${sign}${hrs}`;
}

export const DateCityModal: React.FC<DateCityModalProps> = ({
  isOpen,
  onClose,
  selectedDate,
  onSelectDate,
  selectedCity,
  onSelectCity,
  customTimeMinutes,
  onChangeCustomTimeMinutes,
  sunriseMinutes = 360,
  solarNoonMinutes = 735,
  sunsetMinutes = 1110,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [cityQuery, setCityQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | CityRegion>('all');
  const [favCityIds, setFavCityIds] = useState<string[]>(() =>
    loadStringList(STORAGE_FAV_CITIES_KEY)
  );
  const [recentCityIds, setRecentCityIds] = useState<string[]>(() => loadRecentCityIds());
  const [showCustomCoords, setShowCustomCoords] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customLat, setCustomLat] = useState(String(selectedCity.lat));
  const [customLon, setCustomLon] = useState(String(selectedCity.lon));
  const [customTz, setCustomTz] = useState(String(selectedCity.tzOffset));
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<{
    tone: 'ok' | 'err';
    message: string;
  } | null>(null);

  const toggleFavCity = (cityId: string) => {
    setFavCityIds((prev) => {
      const next = prev.includes(cityId)
        ? prev.filter((id) => id !== cityId)
        : [cityId, ...prev].slice(0, 6);
      saveStringList(STORAGE_FAV_CITIES_KEY, next);
      return next;
    });
  };

  const pinnedCities = useMemo(
    () =>
      favCityIds
        .map((id) => INDIAN_CITIES.find((c) => c.id === id))
        .filter((c): c is CityLocation => Boolean(c)),
    [favCityIds]
  );

  const recentCities = useMemo(
    () =>
      recentCityIds
        .map((id) => INDIAN_CITIES.find((c) => c.id === id))
        .filter((c): c is CityLocation => Boolean(c))
        .filter((c) => !favCityIds.includes(c.id)),
    [recentCityIds, favCityIds]
  );

  const [clockTick, setClockTick] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    setGpsFeedback(null);
    setRecentCityIds(loadRecentCityIds());
    setCustomLat(String(selectedCity.lat));
    setCustomLon(String(selectedCity.lon));
    setCustomTz(String(selectedCity.tzOffset));
    setClockTick(Date.now());
    const interval = window.setInterval(() => setClockTick(Date.now()), 30000);
    return () => window.clearInterval(interval);
  }, [isOpen, selectedCity.lat, selectedCity.lon, selectedCity.tzOffset]);

  const regionCounts = useMemo(() => {
    let india = 0;
    let global = 0;
    for (const c of INDIAN_CITIES) {
      if (c.region === 'global') global += 1;
      else india += 1;
    }
    return { all: INDIAN_CITIES.length, india, global };
  }, []);

  const filteredCities = useMemo(() => {
    return INDIAN_CITIES.filter((c) => {
      const cityRegion: CityRegion = c.region ?? 'india';
      if (regionFilter !== 'all' && cityRegion !== regionFilter) return false;
      return matchesCityQuery(c, cityQuery);
    });
  }, [cityQuery, regionFilter]);

  if (!isOpen) return null;

  const shiftDays = (delta: number) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + delta);
    onSelectDate(next);
  };

  const shiftFromToday = (delta: number) => {
    const next = new Date();
    next.setHours(12, 0, 0, 0);
    next.setDate(next.getDate() + delta);
    onSelectDate(next);
  };

  const handleDetectGpsLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsFeedback({
        tone: 'err',
        message: isEn
          ? 'GPS location is not available in this browser. Please select a city below.'
          : 'इस ब्राउज़र में GPS लोकेशन सेवा उपलब्ध नहीं है। कृपया नीचे से शहर चुनें।',
      });
      return;
    }

    setGpsLoading(true);
    setGpsFeedback(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const tzOffset = -new Date().getTimezoneOffset() / 60;

        let nearest = INDIAN_CITIES[0];
        let minDist = Number.POSITIVE_INFINITY;
        for (const c of INDIAN_CITIES) {
          const dist = haversineKm(lat, lon, c.lat, c.lon);
          if (dist < minDist) {
            minDist = dist;
            nearest = c;
          }
        }

        const isIndia = lat >= 6 && lat <= 37.5 && lon >= 68 && lon <= 98;
        const gpsCity: CityLocation = {
          id: 'gps-custom',
          nameHi: minDist <= 35 ? `${nearest.nameHi} (GPS)` : 'मेरा स्थान (GPS)',
          nameEn: minDist <= 35 ? `${nearest.nameEn} (GPS)` : 'My GPS Location',
          stateHi:
            minDist <= 120
              ? `${isEn ? 'Near' : 'निकटतम'}: ${isEn ? nearest.nameEn : nearest.nameHi} (${formatUtcOffsetLabel(tzOffset)})`
              : `${lat.toFixed(2)}°, ${lon.toFixed(2)}° (${formatUtcOffsetLabel(tzOffset)})`,
          lat,
          lon,
          tzOffset,
          region: isIndia ? 'india' : 'global',
        };

        try {
          localStorage.setItem(STORAGE_CUSTOM_GPS_CITY_KEY, JSON.stringify(gpsCity));
        } catch {
          // ignore storage quota errors
        }

        onSelectCity(gpsCity);
        setGpsLoading(false);
        setGpsFeedback({
          tone: 'ok',
          message: isEn
            ? `GPS location applied: ${gpsCity.nameEn} (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`
            : `GPS स्थान लागू हुआ: ${gpsCity.nameHi} (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
        });
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsFeedback({
            tone: 'err',
            message: isEn
              ? 'Location permission denied. Allow access in browser settings or select a city below.'
              : 'स्थान की अनुमति अस्वीकृत हुई। ब्राउज़र सेटिंग से अनुमति दें या नीचे शहर चुनें।',
          });
        } else if (err.code === err.TIMEOUT) {
          setGpsFeedback({
            tone: 'err',
            message: isEn
              ? 'GPS timed out. Retry or pick a city below.'
              : 'GPS सिग्नल मिलने में अधिक समय लगा। पुनः प्रयास करें या शहर चुनें।',
          });
        } else {
          setGpsFeedback({
            tone: 'err',
            message: isEn
              ? 'Could not detect GPS location. Please choose a city from the list.'
              : 'वर्तमान GPS स्थान प्राप्त नहीं हो सका। कृपया सूची से शहर चुनें।',
          });
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const liveNow = new Date(clockTick);
  const liveMinutes = liveNow.getHours() * 60 + liveNow.getMinutes();
  const effectiveMinutes = customTimeMinutes ?? liveMinutes;
  const daylightMins = Math.max(0, Math.round(sunsetMinutes - sunriseMinutes));
  const daylightHrs = Math.floor(daylightMins / 60);
  const daylightRemMins = daylightMins % 60;
  const sunArcPct = Math.min(
    100,
    Math.max(0, ((effectiveMinutes - sunriseMinutes) / Math.max(1, sunsetMinutes - sunriseMinutes)) * 100)
  );
  const deviceTzOffset = -new Date().getTimezoneOffset() / 60;
  const tzDeltaHours = Number((selectedCity.tzOffset - deviceTzOffset).toFixed(2));

  const shiftMonths = (deltaMonths: number) => {
    const next = new Date(selectedDate);
    next.setMonth(next.getMonth() + deltaMonths);
    onSelectDate(next);
  };

  const handleApplyCustomCoords = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(customLat);
    const lon = Number(customLon);
    const tz = Number(customTz);
    if (
      !Number.isFinite(lat) ||
      lat < -85 ||
      lat > 85 ||
      !Number.isFinite(lon) ||
      lon < -180 ||
      lon > 180 ||
      !Number.isFinite(tz) ||
      tz < -12 ||
      tz > 14
    ) {
      setGpsFeedback({
        tone: 'err',
        message: isEn
          ? 'Please enter valid coordinates (Lat -85..85, Lon -180..180, TZ -12..14).'
          : 'कृपया सही अक्षांश (-85..85), देशांतर (-180..180) व टाइमज़ोन (-12..14) दर्ज करें।',
      });
      return;
    }
    const label = customName.trim() || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
    const isIndia = lat >= 6 && lat <= 37.5 && lon >= 68 && lon <= 98;
    const customCity: CityLocation = {
      id: 'gps-custom',
      nameHi: label,
      nameEn: label,
      stateHi: `${lat.toFixed(2)}°, ${lon.toFixed(2)}° (${formatUtcOffsetLabel(tz)})`,
      lat: Number(lat.toFixed(4)),
      lon: Number(lon.toFixed(4)),
      tzOffset: tz,
      region: isIndia ? 'india' : 'global',
    };
    try {
      localStorage.setItem(STORAGE_CUSTOM_GPS_CITY_KEY, JSON.stringify(customCity));
    } catch {
      // ignore
    }
    triggerHaptic('success');
    onSelectCity(customCity);
    setShowCustomCoords(false);
    setGpsFeedback({
      tone: 'ok',
      message: isEn
        ? `Custom coordinates applied: ${label}`
        : `कस्टम स्थान लागू हुआ: ${label}`,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl p-4 sm:p-6 flex flex-col gap-4 max-h-[90dvh] border-orange-200/80 dark:border-indigo-500/35 print:hidden">
        <DialogHeader className="border-b border-border/70 pb-3">
          <DialogTitle className="text-transparent bg-clip-text bg-gradient-to-r from-rose-600 via-orange-600 to-amber-600 dark:from-amber-300 dark:via-orange-300 dark:to-rose-300">
            {isEn ? 'Date, Time & Location' : 'तिथि, समय व स्थान चयन'}
          </DialogTitle>
          <DialogDescription>
            {isEn
              ? 'Sunrise, Muhurat, Choghadiya, Hora & Gochar recalculate instantly for your selection.'
              : 'सूर्योदय, मुहूर्त, चौघड़िया, होरा और गोचर चयनित स्थान व समय के अनुसार तुरंत अद्यतन होंगे।'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 overflow-y-auto overscroll-contain pr-1 min-h-0">
          {/* Date Controls */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Select Date' : 'दिनांक चुनें'}
              </label>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {[
                  { delta: -1, hi: 'कल (बीता)', en: 'Yesterday' },
                  { delta: 0, hi: 'आज', en: 'Today' },
                  { delta: 1, hi: 'कल (आगामी)', en: 'Tomorrow' },
                  { delta: 7, hi: '+७ दिन', en: '+7 Days' },
                ].map((preset) => (
                  <button
                    key={preset.delta}
                    type="button"
                    onClick={() => shiftFromToday(preset.delta)}
                    className="px-2 py-1 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-primary whitespace-nowrap transition-colors"
                  >
                    {isEn ? preset.en : preset.hi}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => shiftMonths(-1)}
                  className="px-2 py-1 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-primary whitespace-nowrap transition-colors"
                >
                  {isEn ? '-1 Mo' : '-१ माह'}
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonths(1)}
                  className="px-2 py-1 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-primary whitespace-nowrap transition-colors"
                >
                  {isEn ? '+1 Mo' : '+१ माह'}
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonths(12)}
                  className="px-2 py-1 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-primary whitespace-nowrap transition-colors"
                >
                  {isEn ? '+1 Yr' : '+१ वर्ष'}
                </button>
              </div>
            </div>
            {/* Vedic Tithi & Vara Quick Jump Presets */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant mr-0.5">
                {isEn ? 'Next Vedic Date:' : 'आगामी शुभ तिथि:'}
              </span>
              {(
                [
                  { id: 'ekadashi', en: 'Next Ekadashi', hi: 'अगली एकादशी' },
                  { id: 'purnima', en: 'Next Purnima', hi: 'अगली पूर्णिमा' },
                  { id: 'amavasya', en: 'Next Amavasya', hi: 'अगली अमावस्या' },
                  { id: 'somwar', en: 'Next Monday', hi: 'अगला सोमवार' },
                ] as const
              ).map((vp) => (
                <button
                  key={vp.id}
                  type="button"
                  onClick={() =>
                    onSelectDate(findNextVedicTithiDate(selectedDate, selectedCity, vp.id))
                  }
                  className="px-2 py-0.5 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 transition-colors whitespace-nowrap shrink-0"
                >
                  {isEn ? vp.en : vp.hi}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => shiftDays(-1)}
                className="px-3 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? '← Prev Day' : '← पिछला दिन'}
              </button>
              <input aria-label="Select date"
                type="date"
                value={toInputDateValue(selectedDate)}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [y, m, d] = e.target.value.split('-').map(Number);
                  if (y && m && d) onSelectDate(new Date(y, m - 1, d, 12, 0, 0));
                }}
                className="flex-1 min-w-[150px] min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
              />
              <button
                type="button"
                onClick={() => onSelectDate(new Date())}
                className="px-3 min-h-[40px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-medium whitespace-nowrap shrink-0"
              >
                {isEn ? 'Today' : 'आज'}
              </button>
              <button
                type="button"
                onClick={() => shiftDays(1)}
                className="px-3 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? 'Next Day →' : 'अगला दिन →'}
              </button>
            </div>
          </div>

          {/* Custom Time Override */}
          <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Simulate Time (Muhurat, Choghadiya & Hora)'
                  : 'कस्टम समय जांच (मुहूर्त, चौघड़िया व होरा हेतु)'}
              </span>
              <span className="text-xs font-mono tabular-nums text-light-tertiary dark:text-dark-tertiary">
                {customTimeMinutes === null
                  ? isEn
                    ? `Live clock active (${formatTimeShortHi(liveMinutes)})`
                    : `लाइव घड़ी सक्रिय (${formatTimeShortHi(liveMinutes)})`
                  : isEn
                    ? `Simulated time: ${formatTimeShortHi(customTimeMinutes)}`
                    : `कस्टम समय सक्रिय: ${formatTimeShortHi(customTimeMinutes)}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="time"
                aria-label={isEn ? 'Pick simulated time' : 'कस्टम समय चुनें'}
                value={minutesToTimeInputValue(customTimeMinutes ?? liveMinutes)}
                onChange={(e) => {
                  const parsed = timeInputValueToMinutes(e.target.value);
                  if (parsed !== null) onChangeCustomTimeMinutes(parsed);
                }}
                className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
              />

              <button
                type="button"
                onClick={() => onChangeCustomTimeMinutes(Math.round(sunriseMinutes))}
                className="px-2.5 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? 'Sunrise' : 'सूर्योदय'}
              </button>
              <button
                type="button"
                onClick={() => onChangeCustomTimeMinutes(Math.round(solarNoonMinutes))}
                className="px-2.5 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? 'Solar Noon' : 'मध्याह्न'}
              </button>
              <button
                type="button"
                onClick={() => onChangeCustomTimeMinutes(Math.round(sunsetMinutes))}
                className="px-2.5 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? 'Sunset' : 'सूर्यास्त'}
              </button>

              {customTimeMinutes !== null && (
                <button
                  type="button"
                  onClick={() => onChangeCustomTimeMinutes(null)}
                  className="px-3 min-h-[38px] rounded-lg border border-light-primary dark:border-dark-primary text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 whitespace-nowrap shrink-0 transition-colors"
                >
                  {isEn ? 'Return to Live Time' : 'लाइव समय पर लौटें'}
                </button>
              )}
            </div>

            {/* Solar Daylight & Timezone Delta Preview */}
            <div className="rounded-lg bg-light-surface-container-low/80 dark:bg-dark-surface-container/70 px-3 py-2 flex flex-col gap-1.5 text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="font-mono tabular-nums">
                  {isEn
                    ? `Daylight: ${daylightHrs}h ${daylightRemMins}m (${formatTimeShortHi(sunriseMinutes)} → ${formatTimeShortHi(sunsetMinutes)})`
                    : `दिनमान: ${daylightHrs} घं ${daylightRemMins} मि (${formatTimeShortHi(sunriseMinutes)} → ${formatTimeShortHi(sunsetMinutes)})`}
                </span>
                <span className="font-mono tabular-nums">
                  {formatUtcOffsetLabel(selectedCity.tzOffset)}
                  {tzDeltaHours !== 0 &&
                    ` (${tzDeltaHours > 0 ? '+' : ''}${tzDeltaHours}h ${isEn ? 'vs device' : 'डिवाइस से'})`}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                <div
                  className="h-full bg-amber-500 dark:bg-amber-400 transition-all duration-300 motion-reduce:transition-none"
                  style={{ width: `${sunArcPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* City Selection: Region Filter + GPS + Search */}
          <div className="flex flex-col gap-2.5 pt-3 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Choose City / Location (${selectedCity.nameEn})`
                  : `नगर / स्थान चुनें (${selectedCity.nameHi})`}
              </label>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCustomCoords((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    showCustomCoords
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 text-light-primary dark:text-dark-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    pin_drop
                  </span>
                  <span>{isEn ? 'Custom Lat/Lon' : 'कस्टम अक्षांश'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDetectGpsLocation}
                  disabled={gpsLoading}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg border border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-primary/15 dark:hover:bg-dark-primary/25 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  <span
                    className={`material-symbols-outlined text-[16px] ${
                      gpsLoading ? 'animate-spin motion-reduce:animate-none' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {gpsLoading ? 'progress_activity' : 'my_location'}
                  </span>
                  <span>
                    {gpsLoading
                      ? isEn
                        ? 'Detecting...'
                        : 'खोज जारी...'
                      : isEn
                        ? 'Use My GPS'
                        : 'मेरा स्थान (GPS)'}
                  </span>
                </button>
              </div>
            </div>

            {showCustomCoords && (
              <form
                onSubmit={handleApplyCustomCoords}
                className="p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs"
              >
                <input aria-label="Enter name"
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={isEn ? 'Place name (optional)' : 'स्थान का नाम'}
                  className="min-h-[34px] px-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface"
                />
                <input
                  type="number"
                  step="0.0001"
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  placeholder={isEn ? 'Latitude' : 'अक्षांश (Lat)'}
                  aria-label="Latitude"
                  className="min-h-[34px] px-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
                />
                <input
                  type="number"
                  step="0.0001"
                  value={customLon}
                  onChange={(e) => setCustomLon(e.target.value)}
                  placeholder={isEn ? 'Longitude' : 'देशांतर (Lon)'}
                  aria-label="Longitude"
                  className="min-h-[34px] px-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
                />
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.5"
                    value={customTz}
                    onChange={(e) => setCustomTz(e.target.value)}
                    placeholder="UTC +5.5"
                    aria-label="UTC offset hours"
                    className="w-20 min-h-[34px] px-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
                  />
                  <button
                    type="submit"
                    className="flex-1 min-h-[34px] px-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                  >
                    {isEn ? 'Apply' : 'लागू'}
                  </button>
                </div>
              </form>
            )}

            {gpsFeedback && (
              <p
                className={`text-xs px-3 py-2 rounded-lg border ${
                  gpsFeedback.tone === 'ok'
                    ? 'border-light-tertiary/40 dark:border-dark-tertiary/40 bg-light-surface-container-low dark:bg-dark-surface-container text-light-tertiary dark:text-dark-tertiary'
                    : 'border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-low dark:bg-dark-surface-container text-light-primary dark:text-dark-primary'
                }`}
              >
                {gpsFeedback.message}
              </p>
            )}

            {/* India vs Global/NRI Region Filter Tabs */}
            <div className="flex items-center gap-1.5 max-w-full flex-wrap" role="tablist" aria-label={isEn ? 'Region filter' : 'क्षेत्र फ़िल्टर'}>
              {(
                [
                  { id: 'all', label: isEn ? `All (${regionCounts.all})` : `सभी (${regionCounts.all})` },
                  { id: 'india', label: isEn ? `India (${regionCounts.india})` : `भारत (${regionCounts.india})` },
                  { id: 'global', label: isEn ? `Global / NRI (${regionCounts.global})` : `विश्व / प्रवासी (${regionCounts.global})` },
                ] as const
              ).map((tab) => {
                const active = regionFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRegionFilter(tab.id)}
                    className={`px-3 min-h-[34px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative flex items-center">
              <span
                className="material-symbols-outlined text-[18px] text-light-outline dark:text-dark-outline absolute left-3 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input aria-label="Search"
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search Varanasi, Delhi, Mumbai, Ujjain, London, New York, Dubai...'
                    : 'वाराणसी, दिल्ली, मुंबई, उज्जैन, लंदन, न्यूयॉर्क, दुबई खोजें...'
                }
                className="w-full min-h-[42px] pl-9 pr-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline"
              />
              {cityQuery && (
                <button
                  type="button"
                  onClick={() => setCityQuery('')}
                  aria-label={isEn ? 'Clear search' : 'खोज हटाएँ'}
                  className="absolute right-1.5 w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
                </button>
              )}
            </div>

            {/* Pinned & Recent Cities Strip */}
            {(pinnedCities.length > 0 || recentCities.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {pinnedCities.length > 0 && (
                  <>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Pinned:' : 'पसंदीदा:'}
                    </span>
                    {pinnedCities.map((pc) => (
                      <button
                        key={pc.id}
                        type="button"
                        onClick={() => {
                          onSelectCity(pc);
                          onClose();
                        }}
                        className={`px-2 py-1 rounded border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                          pc.id === selectedCity.id
                            ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 text-light-primary dark:text-dark-primary'
                            : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                        }`}
                      >
                        ★ {isEn ? pc.nameEn : pc.nameHi}
                      </button>
                    ))}
                  </>
                )}
                {recentCities.length > 0 && (
                  <>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant ml-1">
                      {isEn ? 'Recent:' : 'हाल ही में:'}
                    </span>
                    {recentCities.slice(0, 4).map((rc) => (
                      <button
                        key={rc.id}
                        type="button"
                        onClick={() => {
                          onSelectCity(rc);
                          onClose();
                        }}
                        className="px-2 py-1 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container text-[11px] text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
                      >
                        {isEn ? rc.nameEn : rc.nameHi}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}

            {filteredCities.length === 0 ? (
              <div className="py-6 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'No matching city found. Try "Use My GPS" above or switch region filter.'
                  : 'इस खोज से कोई शहर नहीं मिला। ऊपर “मेरा स्थान (GPS)” का उपयोग करें या फ़िल्टर बदलें।'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[250px] overflow-y-auto overscroll-contain pr-1">
                {filteredCities.map((c) => {
                  const active = c.id === selectedCity.id;
                  const isFav = favCityIds.includes(c.id);
                  const latDir = isEn ? (c.lat >= 0 ? 'N' : 'S') : (c.lat >= 0 ? 'उ.' : 'द.');
                  const lonDir = isEn ? (c.lon >= 0 ? 'E' : 'W') : (c.lon >= 0 ? 'पू.' : 'प.');
                  return (
                    <div
                      key={c.id}
                      className={`flex items-stretch rounded-lg border transition-colors ${
                        active
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCity(c);
                          onClose();
                        }}
                        className="flex-1 min-w-0 text-left px-3 py-2.5"
                      >
                        <div className="text-sm font-medium flex items-center justify-between gap-2">
                          <span className="truncate">{isEn ? c.nameEn : c.nameHi}</span>
                          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                            {c.region === 'global' ? (isEn ? 'Global' : 'विश्व') : (isEn ? 'India' : 'भारत')}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {c.stateHi} · {Math.abs(c.lat).toFixed(2)}°{latDir},{' '}
                          {Math.abs(c.lon).toFixed(2)}°{lonDir}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavCity(c.id)}
                        aria-label={isFav ? 'Unpin city' : 'Pin city as favorite'}
                        title={isFav ? (isEn ? 'Unpin' : 'हटाएँ') : isEn ? 'Pin city' : 'पसंदीदा बनाएँ'}
                        className={`px-2.5 flex items-center justify-center border-l border-light-outline-variant/50 dark:border-dark-outline-variant/50 transition-colors shrink-0 ${
                          isFav
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-light-on-surface-variant/60 dark:text-dark-on-surface-variant/60 hover:text-amber-600'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          {isFav ? 'star' : 'star_outline'}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface QuickJumpSubRoute {
  panchangSubView?: string;
  kundaliSubView?: string;
  jyotishSubView?: string;
  bhavishyaSubView?: string;
  bhaktiCategory?: BhaktiCategoryId;
  bhaktiEntryId?: string;
}

interface QuickJumpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJump: (tab: WorkspaceTabId, subRoute?: QuickJumpSubRoute) => void;
  onSelectCity?: (city: CityLocation) => void;
  onSelectDate?: (date: Date) => void;
  onJumpToday?: () => void;
  onShiftDate?: (deltaDays: number) => void;
  onCycleLanguage?: () => void;
  onOpenAcharyaChat?: () => void;
  selectedCity?: CityLocation;
  selectedDate?: Date;
  onOpenDateCity: () => void;
  onToggleTheme: () => void;
  onOpenShareStudio: () => void;
  onOpenGlossary: () => void;
  onOpenWhatsAppBulletin?: () => void;
  onTogglePageFullscreen?: () => void;
  onOpenShortcuts?: () => void;
  onOpenUpgrades?: () => void;
  onToggleHighContrast?: () => void;
  onToggleZenReading?: () => void;
  onToggleNumeralStyle?: () => void;
  isPageFullscreen?: boolean;
  panchang?: PanchangData | null;
  activeDashaLabel?: string;
  languageMode: AppLanguageMode;
}

type QuickCommandGroup = 'workspace' | 'tool' | 'oracle' | 'action' | 'scripture' | 'city' | 'date';

interface QuickCommandItem {
  id: string;
  group?: QuickCommandGroup;
  tab?: WorkspaceTabId;
  subRoute?: QuickJumpSubRoute;
  cityMatch?: CityLocation;
  dateMatch?: Date;
  shortcut?: string;
  action?:
    | 'date-city'
    | 'theme'
    | 'share-studio'
    | 'glossary'
    | 'copy-link'
    | 'copy-panchang'
    | 'jump-today'
    | 'prev-day'
    | 'next-day'
    | 'cycle-language'
    | 'open-chat'
    | 'whatsapp'
    | 'toggle-fullscreen'
    | 'shortcuts'
    | 'upgrades'
    | 'toggle-contrast'
    | 'toggle-zen'
    | 'toggle-numerals';
  icon: string;
  titleHi: string;
  titleEn: string;
  descHi: string;
  descEn: string;
  keywords: string;
}

const ALL_QUICK_COMMANDS: QuickCommandItem[] = [
  {
    id: 'home',
    tab: 'home',
    icon: 'home',
    titleHi: 'होम डैशबोर्ड',
    titleEn: 'Home Dashboard',
    descHi: 'दैनिक पंचांग, सूर्य मुहूर्त चक्र, व्यवहार पल्स और राशिफल',
    descEn: 'Daily Panchang, Muhurat dial, Behaviour pulse & Rashifal',
    keywords: 'home dashboard panchang rashifal mantra dial होम',
  },
  {
    id: 'panchang',
    tab: 'panchang',
    subRoute: { panchangSubView: 'summary' },
    icon: 'calendar_month',
    titleHi: 'संपूर्ण पंचांग व राशिफल',
    titleEn: 'Panchang & Rashifal',
    descHi: 'तिथि, नक्षत्र, योग, करण, राहुकाल और मुहूर्त तालिका',
    descEn: 'Tithi, Nakshatra, Yoga, Karana, Rahu Kaal & Sunrise/Sunset',
    keywords: 'panchang tithi nakshatra rashifal rahu kaal पंचांग',
  },
  {
    id: 'muhurat-choghadiya',
    tab: 'panchang',
    subRoute: { panchangSubView: 'muhurat' },
    icon: 'schedule',
    titleHi: 'चौघड़िया, होरा व शुभ मुहूर्त',
    titleEn: 'Choghadiya, Hora & Muhurat',
    descHi: '२४-घंटे शुभ/अशुभ चौघड़िया, अभिजित मुहूर्त और होरा सारणी',
    descEn: '24h Choghadiya blocks, Abhijit Muhurat & Planetary Hora',
    keywords: 'choghadiya hora muhurat abhijit rahu kaal चौघड़िया होरा मुहूर्त',
  },
  {
    id: 'kundali',
    tab: 'kundali',
    subRoute: { kundaliSubView: 'overview' },
    icon: 'auto_awesome',
    titleHi: 'जन्म कुंडली अवलोकन व D1/D9',
    titleEn: 'Janam Kundali Overview',
    descHi: 'जन्म विवरण संपादन, लग्न, अवकहड़ा, ग्रह स्थिति और अष्टकवर्ग',
    descEn: 'Birth profile, Lagna, Navamsha, Navagraha & Ashtakavarga',
    keywords: 'kundali birth chart lagna navamsha planets ashtakavarga कुंडली',
  },
  {
    id: 'lal-kitab-studio',
    tab: 'kundali',
    subRoute: { kundaliSubView: 'lal-kitab' },
    icon: 'menu_book',
    titleHi: 'लाल किताब मास्टर स्टूडियो व सरल जीवन फल',
    titleEn: 'Lal Kitab Master Studio & Layman Remedies',
    descHi: 'वर्षफल आयु-चक्र, ९ कर्मिक ऋण, ४३-दिन उपाय ट्रैकर, गृह-जाँच व शुभ/अशुभ विवरण',
    descEn: 'Varshaphal age rotation, 9 Karmic Rins, 43-day Upaay tracker & Home Audit',
    keywords: 'lal kitab lalkitab upay upaay rin varshaphal layman remedy 43 day लाल किताब उपाय ऋण',
  },
  {
    id: 'guna-milan',
    tab: 'kundali',
    subRoute: { kundaliSubView: 'compatibility' },
    icon: 'favorite',
    titleHi: 'कुंडली मिलान (३६-गुण अष्टकूट)',
    titleEn: 'Kundali Milan (36-Point Match)',
    descHi: 'वर-वधू अष्टकूट गुण मिलान, भकूट/नाड़ी परीक्षण और ३D सिनैस्ट्री',
    descEn: 'Ashtakoota compatibility, Manglik, Nadi check & 3D synastry',
    keywords: 'milan guna matchmaking compatibility marriage partner गुण मिलान विवाह',
  },
  {
    id: 'acharya-chat',
    tab: 'kundali',
    subRoute: { kundaliSubView: 'acharya-qa' },
    icon: 'forum',
    titleHi: 'आचार्य AI ज्योतिष चैट सहायक',
    titleEn: 'AI Astrologer Chat Assistant',
    descHi: 'आपकी कुंडली, दशा और उपायों पर हिन्दी/अंग्रेज़ी में लाइव परामर्श',
    descEn: 'Live conversational Hindi/English consultation on your Kundali & Upaay',
    keywords: 'ai astrologer chat acharya qa assistant remedy upaay mantra आचार्य चैट',
  },
  {
    id: 'gochar-dasha-sandhi',
    tab: 'kundali',
    subRoute: { kundaliSubView: 'gochar-dasha' },
    icon: 'timeline',
    titleHi: 'अन्तर्दशा / प्रत्यन्तर्दशा संधि व उपाय',
    titleEn: 'Antardasha & Pratyantardasha Sandhi',
    descHi: 'ग्रह दशा संक्रमण तिथियाँ, प्रभाव और आध्यात्मिक उपाय समयरेखा',
    descEn: 'Planetary transition windows, impact analysis & spiritual Sandhi remedies',
    keywords: 'antardasha pratyantardasha sandhi transition dasha remedies अन्तर्दशा संधि',
  },
  {
    id: 'kundali-charts-print',
    tab: 'kundali',
    subRoute: { kundaliSubView: 'charts' },
    icon: 'print',
    titleHi: 'D1/D9 चक्र व ६-पृष्ठ PDF प्रिंट शीट',
    titleEn: 'D1/D9 Charts & 6-Page PDF Dossier',
    descHi: 'लग्न/नवांश चक्र, षड्बल विश्लेषण, मैत्री चक्र व प्रिंट लेआउट',
    descEn: 'North/South charts, Shadbala breakdown, Jaimini Karakas & 6-page PDF',
    keywords: 'print pdf charts d1 d9 shadbala jaimini patrika प्रिंट पीडीएफ',
  },
  {
    id: 'dasha-calendar',
    tab: 'kundali',
    subRoute: { kundaliSubView: 'dasha-calendar' },
    icon: 'calendar_month',
    titleHi: 'विंशोत्तरी दशा व कैलेंडर',
    titleEn: 'Vimshottari Dasha Calendar',
    descHi: 'महादशा, अन्तर्दशा व प्रत्यन्तर्दशा समयरेखा एवं जीवन चक्र',
    descEn: 'Mahadasha, Antardasha & Pratyantardasha timeline',
    keywords: 'dasha mahadasha antardasha calendar timeline दशा महादशा',
  },
  {
    id: 'observatory',
    tab: 'observatory',
    icon: 'public',
    titleHi: '३D वेधशाला (3D Celestial Observatory)',
    descHi: 'इंटरैक्टिव Three.js ३D सौरमंडल मॉडल, नक्षत्र मंडल, पराशरी दृष्टि व गोचर स्क्रबर',
    titleEn: '3D Vedshala (Celestial Observatory)',
    descEn: 'Interactive Three.js 3D planetary longitudes, celestial sphere, aspects & synastry',
    keywords: '3d vedshala observatory model orrery sphere celestial threejs खगोल वेधशाला सौरमंडल गोचर',
  },
  {
    id: 'transits',
    tab: 'transits',
    icon: 'explore',
    titleHi: 'आगामी ग्रह गोचर समयरेखा (Transits)',
    titleEn: 'Planetary Transits (Gochar)',
    descHi: 'राशि-परिवर्तन कुंडल, आगामी सूर्य-गुरु-शनि-राहु गोचर तिथियाँ',
    descEn: 'Upcoming Sun, Jupiter, Saturn & Rahu zodiac ingress dates',
    keywords: 'transits graha gochar ingress timeline zodiac change गोचर समयरेखा',
  },
  {
    id: 'behaviour',
    tab: 'mann',
    subRoute: { jyotishSubView: 'behaviour-hub' },
    icon: 'psychology',
    titleHi: 'मन व व्यवहार हब',
    titleEn: 'Mann & Behaviour Hub',
    descHi: 'जन्म स्वभाव, दशा मनोविज्ञान, मूड लॉगर और दैनिक सामंजस्य',
    descEn: 'Mood tracker, energy/focus harmony & transit reflection',
    keywords: 'behaviour psychology mood habit mind dasha mann व्यवहार मन',
  },
  {
    id: 'sadhana-journal',
    tab: 'mann',
    subRoute: { jyotishSubView: 'sadhana-journal' },
    icon: 'task_alt',
    titleHi: 'साधना प्रगति व दैनंदिनी',
    titleEn: 'Sadhana Tracker & Journal',
    descHi: 'दैनिक संकल्प नियम, १४-दिन स्ट्रीक और वैदिक जर्नल',
    descEn: 'Daily habit checklist, 14-day rhythm & spiritual journal',
    keywords: 'sadhana journal diary habit streak tracker साधना डायरी',
  },
  {
    id: 'pooja',
    tab: 'sadhana',
    icon: 'temple_hindu',
    titleHi: 'भक्ति व साधना संग्रह',
    titleEn: 'Bhakti & Pooja Library',
    descHi: 'आरती, स्तोत्रम्, मंत्र, चालीसा, १०८ जप माला और वैदिक नाद',
    descEn: 'Aarti, Stotram, Mantra, Chalisa, Digital Mala & Soundscapes',
    keywords: 'bhakti pooja sadhana aarti stotram mantra chalisa mala जप माला भक्ति पूजा',
  },
  {
    id: 'bhavishya-hub',
    tab: 'bhavishya',
    subRoute: { bhavishyaSubView: 'kundali-jyotish' },
    icon: 'stars',
    titleHi: 'भविष्य विद्याएँ (सभी १४ पूर्वानुमान शाखाएँ)',
    titleEn: 'Future Oracles & 14 Classical Vidyas',
    descHi: 'अंक विद्या, नंदी नाड़ी, पंच पक्षी, हस्तरेखा, KP नक्षत्र, अंगूठा, सामुद्रिक, चीनी, टैरो, गुह्य, प्राण व रमल',
    descEn: 'Numerology, Nandi Nadi, Panch Pakshi, Palmistry, KP, Thumb, Samudrika, Chinese, Tarot, Guhya, Prana & Ramal',
    keywords: 'bhavishya oracle future prediction nandi nadi hastarekha palmistry tarot chinese ramal shalaka prana guhya भविष्य विद्या',
  },
  {
    id: 'bhavishya-ramal',
    tab: 'bhavishya',
    subRoute: { bhavishyaSubView: 'ramal-shalaka' },
    icon: 'casino',
    titleHi: 'रमल प्रश्नावली (१६-घर जायचा) व श्री राम शलाका',
    titleEn: 'Ramal 16-House Zaycha & Shri Ram Shalaka',
    descHi: 'आठ पाँसे, सोलह घर और राम शलाका',
    descEn: 'Eight dice, sixteen houses, and Ram Shalaka',
    keywords: 'ramal prashnavali zaycha ram shalaka chaupai dice रमल राम शलाका प्रश्नावली',
  },
  {
    id: 'bhavishya-tarot',
    tab: 'bhavishya',
    subRoute: { bhavishyaSubView: 'tarot' },
    icon: 'style',
    titleHi: 'टैरो कार्ड भविष्यवाणी (११-पत्ता व तोता-चयन)',
    titleEn: 'Tarot 11-Card Spread & Parrot Pick',
    descHi: 'भूत, वर्तमान व भविष्य के ३ कार्ड चुनें सरल उपाय व लाल किताब सुझाव सहित',
    descEn: 'Draw 3 cards for Past, Present & Future manually or via Tota Pick',
    keywords: 'tarot card spread parrot tota prediction टैरो कार्ड तोता',
  },
  {
    id: 'bhavishya-numerology',
    tab: 'bhavishya',
    subRoute: { bhavishyaSubView: 'ganitiya-ank' },
    icon: 'calculate',
    titleHi: 'गणितीय ज्योतिष / अंक विद्या कैलकुलेटर',
    titleEn: 'Ganitiya Jyotish / Vedic Numerology',
    descHi: 'मूलांक, भाग्यांक, नामांक, व्यक्तिगत वर्ष और ग्रह-अंक तालिका',
    descEn: 'Mulank, Bhagyank, Name Number, Personal Year & Planet-Number matrix',
    keywords: 'numerology ank vidya mulank bhagyank ganitiya अंक विद्या मूलांक भाग्यांक',
  },
  {
    id: 'bhavishya-palmistry',
    tab: 'bhavishya',
    subRoute: { bhavishyaSubView: 'hastarekha' },
    icon: 'back_hand',
    titleHi: 'हस्तरेखा, अंगूठा व सामुद्रिक शास्त्र',
    titleEn: 'Palmistry, Thumb Print & Samudrika',
    descHi: 'इंटरैक्टिव हथेली मानचित्र, अंगूठा चक्र/शंख/यव और मुख-लक्षण फलित',
    descEn: 'Interactive palm lines SVG, thumb impression patterns & face/mole analysis',
    keywords: 'hastarekha palmistry angootha thumb samudrika face mole हस्तरेखा अंगूठा सामुद्रिक',
  },
  {
    id: 'whatsapp',
    action: 'whatsapp',
    icon: 'chat',
    titleHi: 'व्हाट्सऐप प्रातःकालीन बुलेटिन',
    titleEn: 'WhatsApp Morning Bulletin',
    descHi: 'आज के पंचांग, मुहूर्त व राहुकाल का त्वरित संदेश तैयार करें',
    descEn: 'Generate ready-to-share daily Panchang & Muhurat summary',
    keywords: 'whatsapp bulletin morning message share digest व्हाट्सऐप बुलेटिन',
  },
  {
    id: 'share-studio',
    action: 'share-studio',
    shortcut: 'Alt+S',
    icon: 'auto_awesome_mosaic',
    titleHi: 'विजुअल शेयर कार्ड स्टूडियो',
    titleEn: 'Visual Share Card Studio',
    descHi: 'पंचांग, त्योहार, गुण मिलान, राशिफल व कुंडली PNG कार्ड तैयार करें',
    descEn: 'Create high-resolution Panchang, festival & Kundali PNG cards',
    keywords: 'share card studio png festival guna milan शेयर कार्ड',
  },
  {
    id: 'glossary',
    action: 'glossary',
    shortcut: 'Alt+G',
    icon: 'menu_book',
    titleHi: 'वैदिक ज्योतिष शब्दकोश खोलें',
    titleEn: 'Vedic Jyotish Glossary',
    descHi: 'तिथि, नक्षत्र, अष्टकवर्ग, दशा व योगों का अर्थ और सीधा अनुभाग लिंक',
    descEn: 'Meanings of Tithi, Nakshatra, Ashtakavarga, Dasha & Yogas',
    keywords: 'glossary dictionary terms shabdkosh vedic शब्दकोश अर्थ',
  },
  {
    id: 'date-city',
    action: 'date-city',
    icon: 'location_on',
    titleHi: 'तिथि, समय या स्थान बदलें',
    titleEn: 'Change Date, Time or City',
    descHi: 'भारत / विश्व शहर, GPS लोकेशन या कस्टम समय जांच चुनें',
    descEn: 'Switch city, GPS location, date or simulated clock time',
    keywords: 'date city location gps time varanasi delhi mumbai समय शहर',
  },
  {
    id: 'jump-today',
    group: 'action',
    action: 'jump-today',
    shortcut: 'Alt+T',
    icon: 'today',
    titleHi: 'आज की तिथि व लाइव समय पर लौटें',
    titleEn: 'Jump to Today & Live Clock',
    descHi: 'चयनित तिथि और समय को तुरंत वर्तमान क्षण पर रीसेट करें',
    descEn: 'Reset date and simulated clock immediately to now',
    keywords: 'today now live reset date clock आज वर्तमान अभी',
  },
  {
    id: 'prev-day',
    group: 'action',
    action: 'prev-day',
    shortcut: 'Alt+←',
    icon: 'chevron_left',
    titleHi: 'पिछले दिन का पंचांग देखें (-१ दिन)',
    titleEn: 'Previous Day Panchang (-1 Day)',
    descHi: 'तिथि, चौघड़िया व मुहूर्त को १ दिन पीछे ले जाएँ',
    descEn: 'Step Panchang date back by 1 day',
    keywords: 'previous yesterday back day -1 पिछला बीता कल',
  },
  {
    id: 'next-day',
    group: 'action',
    action: 'next-day',
    shortcut: 'Alt+→',
    icon: 'chevron_right',
    titleHi: 'अगले दिन का पंचांग देखें (+१ दिन)',
    titleEn: 'Next Day Panchang (+1 Day)',
    descHi: 'तिथि, चौघड़िया व मुहूर्त को १ दिन आगे बढ़ाएँ',
    descEn: 'Step Panchang date forward by 1 day',
    keywords: 'next tomorrow forward day +1 अगला आने वाला कल',
  },
  {
    id: 'copy-panchang',
    group: 'action',
    action: 'copy-panchang',
    icon: 'content_copy',
    titleHi: 'आज के पंचांग का संक्षिप्त सार कॉपी करें',
    titleEn: "Copy Today's Panchang Summary",
    descHi: 'तिथि, नक्षत्र, योग, सूर्योदय, अभिजित मुहूर्त व राहुकाल एक क्लिक में कॉपी करें',
    descEn: 'One-click copy Tithi, Nakshatra, Sunrise, Abhijit & Rahu Kaal',
    keywords: 'copy panchang brief summary digest clipboard text पंचांग कॉपी सार',
  },
  {
    id: 'cycle-language',
    group: 'action',
    action: 'cycle-language',
    shortcut: 'Alt+L',
    icon: 'translate',
    titleHi: 'भाषा बदलें (हिन्दी / हिंग्लिश / English)',
    titleEn: 'Cycle Language (Hindi / Hinglish / English)',
    descHi: 'संपूर्ण ऐप की भाषा शैली तुरंत बदलें',
    descEn: 'Switch interface language mode immediately',
    keywords: 'language hindi hinglish english translate bhasha भाषा हिन्दी अंग्रेजी',
  },
  {
    id: 'open-chat-drawer',
    group: 'action',
    action: 'open-chat',
    shortcut: 'Alt+C',
    icon: 'chat_bubble',
    titleHi: 'आचार्य AI त्वरित चैट ड्रॉअर खोलें',
    titleEn: 'Toggle Acharya AI Chat Drawer',
    descHi: 'किसी भी पेज पर रहते हुए तुरंत ज्योतिष प्रश्न पूछें',
    descEn: 'Ask Vedic astrology questions from any page',
    keywords: 'acharya ai chat drawer ask astrologer question आचार्य चैट पूछें',
  },
  {
    id: 'theme',
    action: 'theme',
    shortcut: 'Alt+D',
    icon: 'contrast',
    titleHi: 'थीम बदलें (सूर्य उत्सव / नक्षत्र दीप)',
    titleEn: 'Toggle Theme (Surya Utsav / Nakshatra Deep)',
    descHi: 'सूर्य उत्सव (Light) और नक्षत्र दीप (Dark) के बीच स्विच करें',
    descEn: 'Switch between Surya Utsav Light and Nakshatra Deep Dark',
    keywords: 'theme dark light mode surya utsav nakshatra deep swarna sandhya थीम',
  },
  {
    id: 'copy-link',
    action: 'copy-link',
    icon: 'link',
    titleHi: 'इस पेज का सीधा लिंक कॉपी करें',
    titleEn: 'Copy Direct Page Link',
    descHi: 'चयनित अनुभाग और तिथि (?date=) सहित URL क्लिपबोर्ड पर कॉपी करें',
    descEn: 'Copy URL with active workspace and date query param',
    keywords: 'copy link url share deep link लिंक कॉपी',
  },
  {
    id: 'toggle-fullscreen',
    action: 'toggle-fullscreen',
    shortcut: 'Alt+F',
    icon: 'fullscreen',
    titleHi: 'पेज को पूर्ण स्क्रीन (Fullscreen) में देखें',
    titleEn: 'Toggle Full Screen Page Mode',
    descHi: 'कंप्यूटर या मोबाइल की पूरी स्क्रीन पर बिना किसी अवरोध के देखें (Alt+F)',
    descEn: 'Expand AstroPI to fill your entire computer or mobile screen (Alt+F)',
    keywords: 'fullscreen full screen maximize zen mobile desktop पूर्ण स्क्रीन बड़ा',
  },
  {
    id: 'shortcuts',
    action: 'shortcuts',
    shortcut: '?',
    icon: 'keyboard',
    titleHi: 'कीबोर्ड शॉर्टकट मार्गदर्शिका (?)',
    titleEn: 'Keyboard Shortcuts Guide (?)',
    descHi: 'सभी त्वरित कुंजियों (⌘K, Alt+C, Alt+T, Alt+1–7) की सूची देखें',
    descEn: 'View all keyboard shortcuts (⌘K, Alt+C, Alt+T, Alt+1–7)',
    keywords: 'keyboard shortcuts hotkeys help keys शॉर्टकट कुंजी',
  },
  {
    id: 'panchang-panchapakshi',
    group: 'tool',
    tab: 'panchang',
    subRoute: { panchangSubView: 'panchapakshi' },
    icon: 'flutter_dash',
    titleHi: 'पंचपक्षी कार्य-समय व शुभ प्रहर',
    titleEn: 'Panchapakshi Activity Timing',
    descHi: 'जन्म नक्षत्र के अनुसार पाँच पक्षियों की शुभ/अशुभ अवस्था',
    descEn: 'Siddha Panchapakshi ruling/eating/dying activity windows',
    keywords: 'panchapakshi pakshi bird timing panchang पंचपक्षी',
  },
  {
    id: 'panchang-vrat-parana',
    group: 'tool',
    tab: 'panchang',
    subRoute: { panchangSubView: 'vrat-parana' },
    icon: 'spa',
    titleHi: 'व्रत व पारण समय कैलकुलेटर',
    titleEn: 'Vrat & Parana Time Calculator',
    descHi: 'एकादशी, प्रदोष, चतुर्थी व हरिवासर पारण सटीक समय',
    descEn: 'Exact Ekadashi, Pradosh & Hari Vasara Parana windows',
    keywords: 'vrat parana ekadashi pradosh fasting व्रत पारण एकादशी',
  },
  {
    id: 'panchang-grahan',
    group: 'tool',
    tab: 'panchang',
    subRoute: { panchangSubView: 'grahan-vakri' },
    icon: 'brightness_3',
    titleHi: 'ग्रहण, सूतक व वक्री ग्रह दर्शक',
    titleEn: 'Eclipses, Sutak & Retrogrades',
    descHi: 'आगामी सूर्य/चंद्र ग्रहण, सूतक काल और वक्री ग्रह तिथियाँ',
    descEn: 'Upcoming solar/lunar eclipses, Sutak timings & retrogrades',
    keywords: 'grahan eclipse sutak vakri retrograde ग्रहण सूतक वक्री',
  },
  {
    id: 'kundali-family-pulse',
    group: 'tool',
    tab: 'kundali',
    subRoute: { kundaliSubView: 'family-pulse' },
    icon: 'groups',
    titleHi: 'पारिवारिक कुंडली समूह व तुलना',
    titleEn: 'Family Kundali Pulse',
    descHi: 'सभी परिवार सदस्यों का दैनिक ताराबल व दशा तुलना एक साथ',
    descEn: 'Compare daily Tarabala and active Dashas across family profiles',
    keywords: 'family pulse group compare members पारिवारिक कुंडली',
  },
  {
    id: 'kundali-learn-chart',
    group: 'tool',
    tab: 'kundali',
    subRoute: { kundaliSubView: 'learn-chart' },
    icon: 'school',
    titleHi: 'स्व-कुंडली पाठशाला (Interactive Learn)',
    titleEn: 'Interactive Chart School',
    descHi: 'अपनी जन्म कुंडली के भाव, ग्रह व दृष्टियाँ सरल भाषा में सीखें',
    descEn: 'Learn houses, planets & aspects using your own birth chart',
    keywords: 'learn chart school tutorial houses planets पाठशाला सीखें',
  },
  {
    id: 'mann-vastu',
    group: 'tool',
    tab: 'mann',
    subRoute: { jyotishSubView: 'vastu-shastra' },
    icon: 'explore',
    titleHi: 'वैदिक वास्तु व दिशा दर्शक',
    titleEn: 'Vedic Vastu Shastra Compass',
    descHi: '८ दिशाएँ, कक्ष व्यवस्था व घर की ऊर्जा संतुलन मार्गदर्शिका',
    descEn: '8 directional zones, room alignment & Vastu remedies',
    keywords: 'vastu compass direction home energy वास्तु दिशा',
  },
  {
    id: 'mann-swapna',
    group: 'tool',
    tab: 'mann',
    subRoute: { jyotishSubView: 'swapna-shastra' },
    icon: 'bedtime',
    titleHi: 'स्वप्न शास्त्र दैनंदिनी व संकेत',
    titleEn: 'Swapna Shastra Dream Journal',
    descHi: 'सपनों के वैदिक संकेत खोजें और अपनी स्वप्न डायरी सहेजें',
    descEn: 'Interpret dream symbols and record dream reflections',
    keywords: 'swapna dream journal meaning स्वप्न शास्त्र सपना',
  },
  {
    id: 'mann-dinacharya',
    group: 'tool',
    tab: 'mann',
    subRoute: { jyotishSubView: 'dinacharya' },
    icon: 'wb_twilight',
    titleHi: 'आयुर्वेदिक दिनचर्या व ऋतुचर्या',
    titleEn: 'Dinacharya & Ritucharya',
    descHi: 'सूर्योदय आधारित दैनिक जीवनशैली व ऋतु-आहार मार्गदर्शन',
    descEn: 'Sunrise-anchored Ayurvedic daily routine & seasonal wellness',
    keywords: 'dinacharya ritucharya ayurveda routine health दिनचर्या ऋतुचर्या',
  },
  {
    id: 'bhavishya-nadi',
    group: 'oracle',
    tab: 'bhavishya',
    subRoute: { bhavishyaSubView: 'nandi-nadi' },
    icon: 'auto_stories',
    titleHi: 'नंदी नाड़ी व भृगु नाड़ी फलित',
    titleEn: 'Nandi Nadi & Bhrigu Combinations',
    descHi: 'ग्रह-युति और त्रिकोण संयोग से जीवन फलित',
    descEn: 'Trinal planetary combinations & classical Nadi readings',
    keywords: 'nandi nadi bhrigu oracle नाड़ी ज्योतिष',
  },
  {
    id: 'bhavishya-kp',
    group: 'oracle',
    tab: 'bhavishya',
    subRoute: { bhavishyaSubView: 'nakshatra-kp' },
    icon: 'hub',
    titleHi: 'कृष्णमूर्ति पद्धति (KP) व नक्षत्र स्वामी',
    titleEn: 'Krishnamurti Paddhati (KP) Sub-Lord',
    descHi: 'भाव कार्येश, उप-स्वामी और सटीक घटना समय',
    descEn: 'Cusp sub-lords and stellar significators',
    keywords: 'kp krishnamurti sublord nakshatra कृष्णमूर्ति',
  },
  {
    id: 'upgrades-1000',
    group: 'action',
    action: 'upgrades',
    shortcut: 'Alt+U',
    icon: 'auto_awesome',
    titleHi: '१,००० लागू UX/UI व फ़ीचर अपग्रेड्स एक्सप्लोरर',
    titleEn: '1,000 Implemented Upgrades Explorer',
    descHi: 'सभी १००० नए फ़ीचर, UX सुधार व डिज़ाइन अपग्रेड्स खोजें और सीधे आज़माएँ',
    descEn: 'Browse, search & launch all 1,000 implemented UX/UI and feature upgrades',
    keywords: 'upgrades 1000 changelog new features explorer whats new सुधार अपग्रेड',
  },
  {
    id: 'toggle-contrast',
    group: 'action',
    action: 'toggle-contrast',
    icon: 'tonality',
    titleHi: 'उच्च-कॉन्ट्रास्ट पठन मोड बदलें',
    titleEn: 'Toggle High-Contrast Reading Mode',
    descHi: 'आँखों की स्पष्टता हेतु उच्च-कॉन्ट्रास्ट रंग चालू या बंद करें',
    descEn: 'Increase foreground and border contrast immediately',
    keywords: 'high contrast accessibility visibility कॉन्ट्रास्ट',
  },
  {
    id: 'toggle-zen',
    group: 'action',
    action: 'toggle-zen',
    icon: 'center_focus_strong',
    titleHi: 'ज़ेन एकाग्र पठन चौड़ाई बदलें',
    titleEn: 'Toggle Zen Focus Reading Width',
    descHi: 'शांत व केंद्रित अध्ययन के लिए सामग्री को मध्य में सीमित करें',
    descEn: 'Narrow workspace column for calm focused reading',
    keywords: 'zen focus width reading calm एकाग्र',
  },
  {
    id: 'toggle-numerals',
    group: 'action',
    action: 'toggle-numerals',
    icon: 'pin',
    titleHi: 'देवनागरी (१२३) / अंतर्राष्ट्रीय (123) अंक बदलें',
    titleEn: 'Toggle Devanagari (१२३) / Western Numerals',
    descHi: 'अंकों की प्रदर्शन शैली तुरंत बदलें',
    descEn: 'Switch between Devanagari and Western numeral styles',
    keywords: 'devanagari numerals digits 123 १२३ अंक',
  },
  {
    id: 'settings',
    group: 'workspace',
    tab: 'settings',
    icon: 'tune',
    titleHi: 'सेटिंग्स, थीम पैलेट, होमपेज व बैकअप',
    titleEn: 'Settings, Palettes, Layout & Backup',
    descHi: '४ रंग पैलेट, घनत्व, शहर, होमपेज बिल्डर, स्टोरेज व क्लाउड सिंक',
    descEn: 'Customize accent palettes, density, homepage blocks, storage & Cloud Sync',
    keywords: 'settings language theme palette density backup export offline pwa homepage सेटिंग्स',
  },
];

const QUICK_COMMANDS = ALL_QUICK_COMMANDS.filter(
  (c) =>
    !(c.subRoute?.kundaliSubView && isKundaliViewHidden(c.subRoute.kundaliSubView)) &&
    !(c.subRoute?.jyotishSubView && isJyotishViewHidden(c.subRoute.jyotishSubView))
);

export const QuickJumpModal: React.FC<QuickJumpModalProps> = ({
  isOpen,
  onClose,
  onJump,
  onSelectCity,
  onSelectDate,
  onJumpToday,
  onShiftDate,
  onCycleLanguage,
  onOpenAcharyaChat,
  selectedCity,
  selectedDate,
  onOpenDateCity,
  onToggleTheme,
  onOpenShareStudio,
  onOpenGlossary,
  onOpenWhatsAppBulletin,
  onTogglePageFullscreen,
  onOpenShortcuts,
  onOpenUpgrades,
  onToggleHighContrast,
  onToggleZenReading,
  onToggleNumeralStyle,
  isPageFullscreen = false,
  panchang,
  activeDashaLabel,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | 'workspace' | 'tool' | 'oracle' | 'action'>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    loadStringList(STORAGE_QJ_RECENT_KEY)
  );
  const [pinnedIds, setPinnedIds] = useState<string[]>(() =>
    loadStringList(STORAGE_QJ_PINNED_KEY)
  );

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const togglePinCommand = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev].slice(0, 6);
      saveStringList(STORAGE_QJ_PINNED_KEY, next);
      return next;
    });
  };

  const inferGroup = (c: QuickCommandItem): QuickCommandGroup => {
    if (c.group) return c.group;
    if (c.action) return 'action';
    if (c.tab === 'bhavishya') return 'oracle';
    if (c.subRoute) return 'tool';
    return 'workspace';
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filterByGroup = (c: QuickCommandItem) =>
      groupFilter === 'all' || inferGroup(c) === groupFilter;

    if (!q) {
      const scoped = QUICK_COMMANDS.filter(filterByGroup);
      const pinnedSet = new Set(pinnedIds);
      const pinned = scoped.filter((c) => pinnedSet.has(c.id));
      const rest = scoped.filter((c) => !pinnedSet.has(c.id));
      return [...pinned, ...rest];
    }

    const tokens = q.split(/\s+/).filter(Boolean);
    const matchesTokens = (haystack: string) => {
      const lower = haystack.toLowerCase();
      return tokens.every((tok) => lower.includes(tok));
    };

    const dateMatches: QuickCommandItem[] = [];
    if (onSelectDate && (groupFilter === 'all' || groupFilter === 'action')) {
      const baseDate = selectedDate ?? new Date();
      const refCity = selectedCity ?? INDIAN_CITIES[0];
      const isoMatch = q.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (isoMatch) {
        const y = Number(isoMatch[1]);
        const m = Number(isoMatch[2]);
        const d = Number(isoMatch[3]);
        if (y >= 1900 && y <= 2150 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
          const parsed = new Date(y, m - 1, d, 12, 0, 0);
          dateMatches.push({
            id: `date-iso-${q}`,
            group: 'date',
            dateMatch: parsed,
            icon: 'event',
            titleHi: `तिथि पर जाएँ: ${q}`,
            titleEn: `Jump to Date: ${q}`,
            descHi: 'पंचांग, मुहूर्त व ग्रह स्थिति इस दिनांक हेतु तुरंत गणना करें',
            descEn: 'Recalculate Panchang, Muhurat & transits for this date',
            keywords: q,
          });
        }
      } else if (q === 'tomorrow' || q === 'kal' || q === 'कल') {
        const tmr = new Date();
        tmr.setHours(12, 0, 0, 0);
        tmr.setDate(tmr.getDate() + 1);
        dateMatches.push({
          id: 'date-tomorrow',
          group: 'date',
          dateMatch: tmr,
          icon: 'event',
          titleHi: `कल का पंचांग देखें (${toInputDateValue(tmr)})`,
          titleEn: `Jump to Tomorrow (${toInputDateValue(tmr)})`,
          descHi: 'आने वाले कल की तिथि, नक्षत्र व मुहूर्त खोलें',
          descEn: 'Switch active Panchang date to tomorrow',
          keywords: 'tomorrow kal कल',
        });
      } else if (q === 'yesterday' || q === 'बीता कल') {
        const yest = new Date();
        yest.setHours(12, 0, 0, 0);
        yest.setDate(yest.getDate() - 1);
        dateMatches.push({
          id: 'date-yesterday',
          group: 'date',
          dateMatch: yest,
          icon: 'history',
          titleHi: `बीते कल का पंचांग देखें (${toInputDateValue(yest)})`,
          titleEn: `Jump to Yesterday (${toInputDateValue(yest)})`,
          descHi: 'पिछले दिन का पंचांग व मुहूर्त खोलें',
          descEn: 'Switch active Panchang date to yesterday',
          keywords: 'yesterday बीता कल',
        });
      } else if (
        q.includes('ekadashi') ||
        q.includes('एकादशी') ||
        q.includes('purnima') ||
        q.includes('पूर्णिमा') ||
        q.includes('amavasya') ||
        q.includes('अमावस्या')
      ) {
        const target =
          q.includes('ekadashi') || q.includes('एकादशी')
            ? 'ekadashi'
            : q.includes('purnima') || q.includes('पूर्णिमा')
              ? 'purnima'
              : 'amavasya';
        const nextDt = findNextVedicTithiDate(baseDate, refCity, target);
        const labelEn =
          target === 'ekadashi'
            ? 'Next Ekadashi'
            : target === 'purnima'
              ? 'Next Purnima'
              : 'Next Amavasya';
        const labelHi =
          target === 'ekadashi'
            ? 'अगली एकादशी'
            : target === 'purnima'
              ? 'अगली पूर्णिमा'
              : 'अगली अमावस्या';
        dateMatches.push({
          id: `date-vedic-${target}`,
          group: 'date',
          dateMatch: nextDt,
          icon: 'brightness_3',
          titleHi: `${labelHi} पर जाएँ (${toInputDateValue(nextDt)})`,
          titleEn: `Jump to ${labelEn} (${toInputDateValue(nextDt)})`,
          descHi: 'आगामी शुभ वैदिक तिथि का संपूर्ण पंचांग व पारण समय खोलें',
          descEn: 'Switch Panchang directly to the next matching Vedic Tithi',
          keywords: q,
        });
      }
    }

    const commandMatches = QUICK_COMMANDS.filter(
      (c) =>
        filterByGroup(c) &&
        matchesTokens(`${c.keywords} ${c.titleHi} ${c.titleEn} ${c.descHi} ${c.descEn}`)
    );

    const bhaktiMatches: QuickCommandItem[] =
      groupFilter === 'all' || groupFilter === 'tool'
        ? BHAKTI_ENTRIES.filter((entry) =>
            matchesTokens(
              `${entry.titleHi} ${entry.subtitleHi} ${entry.deityNameHi} ${entry.keywords}`
            )
          )
            .slice(0, 6)
            .map((entry) => ({
              id: `bhakti-${entry.id}`,
              group: 'scripture',
              tab: 'sadhana',
              subRoute: {
                bhaktiCategory: entry.category,
                bhaktiEntryId: entry.id,
              },
              icon: entry.category === 'aarti' ? 'music_note' : 'temple_hindu',
              titleHi: entry.titleHi,
              titleEn: `${entry.titleHi} (${entry.deityNameHi})`,
              descHi: `${entry.deityNameHi} · ${entry.subtitleHi}`,
              descEn: `${entry.deityNameHi} · ${entry.subtitleHi}`,
              keywords: entry.keywords,
            }))
        : [];

    const cityMatches: QuickCommandItem[] =
      onSelectCity && (groupFilter === 'all' || groupFilter === 'action') && q.length >= 2
        ? INDIAN_CITIES.filter((city) => matchesCityQuery(city, q))
            .slice(0, 4)
            .map((city) => ({
              id: `city-${city.id}`,
              group: 'city',
              cityMatch: city,
              icon: 'location_on',
              titleHi: `स्थान बदलें: ${city.nameHi}`,
              titleEn: `Switch City: ${city.nameEn}`,
              descHi: `${city.stateHi} · पंचांग व सूर्योदय तुरंत अद्यतन`,
              descEn: `${city.stateHi} · Recalculate Panchang immediately`,
              keywords: `${city.nameEn} ${city.nameHi}`,
            }))
        : [];

    return [...dateMatches, ...commandMatches, ...cityMatches, ...bhaktiMatches];
  }, [query, pinnedIds, groupFilter, onSelectCity, onSelectDate, selectedCity, selectedDate]);

  const recentCommands = useMemo(
    () =>
      recentIds
        .map((id) => QUICK_COMMANDS.find((c) => c.id === id))
        .filter((c): c is QuickCommandItem => Boolean(c))
        .slice(0, 5),
    [recentIds]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isOpen]);

  const scheduleDelayedClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, 750);
  };

  const executeItem = async (item: QuickCommandItem) => {
    triggerHaptic('light');
    if (item.dateMatch && onSelectDate) {
      onSelectDate(item.dateMatch);
      onClose();
      return;
    }
    if (item.cityMatch && onSelectCity) {
      onSelectCity(item.cityMatch);
      onClose();
      return;
    }
    if (
      !item.id.startsWith('bhakti-') &&
      !item.id.startsWith('city-') &&
      !item.id.startsWith('date-')
    ) {
      setRecentIds((prev) => {
        const next = [item.id, ...prev.filter((x) => x !== item.id)].slice(0, 5);
        saveStringList(STORAGE_QJ_RECENT_KEY, next);
        return next;
      });
    }

    if (item.action === 'copy-link') {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setCopyNote(
          isEn
            ? 'Direct page link copied to clipboard.'
            : 'वर्तमान पेज का लिंक क्लिपबोर्ड पर कॉपी हो गया।'
        );
        scheduleDelayedClose();
      } catch {
        setCopyNote(
          isEn ? 'Clipboard permission unavailable.' : 'क्लिपबोर्ड अनुमति उपलब्ध नहीं है।'
        );
      }
      return;
    }
    if (item.action === 'copy-panchang') {
      const tithi = panchang?.limbs.find((l) => l.key === 'tithi')?.nameHi ?? '—';
      const nakshatra = panchang?.limbs.find((l) => l.key === 'nakshatra')?.nameHi ?? '—';
      const yoga = panchang?.limbs.find((l) => l.key === 'yoga')?.nameHi ?? '—';
      const sunrise = panchang ? formatTimeShortHi(panchang.sunriseMinutes) : '—';
      const sunset = panchang ? formatTimeShortHi(panchang.sunsetMinutes) : '—';
      const rahuWin = panchang?.ashubhKaals.find((w) => w.id === 'rahu-kaal');
      const abhijitWin = panchang?.shubhMuhurats.find((w) => w.id === 'abhijit');
      const rahu = rahuWin
        ? `${formatTimeShortHi(rahuWin.startMinutes)}–${formatTimeShortHi(rahuWin.endMinutes)}`
        : '—';
      const abhijit = abhijitWin
        ? `${formatTimeShortHi(abhijitWin.startMinutes)}–${formatTimeShortHi(abhijitWin.endMinutes)}`
        : '—';
      const cityLabel = selectedCity ? (isEn ? selectedCity.nameEn : selectedCity.nameHi) : '';
      const dateStr = selectedDate ? toInputDateValue(selectedDate) : toInputDateValue(new Date());
      const digest = isEn
        ? `AstroPI Panchang (${dateStr}${cityLabel ? ` · ${cityLabel}` : ''})\nTithi: ${tithi} | Nakshatra: ${nakshatra} | Yoga: ${yoga}\nSunrise: ${sunrise} | Sunset: ${sunset}\nAbhijit: ${abhijit} | Rahu Kaal: ${rahu}`
        : `AstroPI सूर्य पंचांग (${dateStr}${cityLabel ? ` · ${cityLabel}` : ''})\nतिथि: ${tithi} | नक्षत्र: ${nakshatra} | योग: ${yoga}\nसूर्योदय: ${sunrise} | सूर्यास्त: ${sunset}\nअभिजित मुहूर्त: ${abhijit} | राहुकाल: ${rahu}`;
      try {
        await navigator.clipboard.writeText(digest);
        setCopyNote(
          isEn
            ? "Today's Panchang summary copied to clipboard."
            : 'आज के पंचांग का संक्षिप्त सार क्लिपबोर्ड पर कॉपी हो गया।'
        );
        scheduleDelayedClose();
      } catch {
        setCopyNote(
          isEn ? 'Clipboard permission unavailable.' : 'क्लिपबोर्ड अनुमति उपलब्ध नहीं है।'
        );
      }
      return;
    }
    onClose();
    if (item.tab) onJump(item.tab, item.subRoute);
    else if (item.action === 'date-city') onOpenDateCity();
    else if (item.action === 'jump-today') onJumpToday?.();
    else if (item.action === 'prev-day') onShiftDate?.(-1);
    else if (item.action === 'next-day') onShiftDate?.(1);
    else if (item.action === 'cycle-language') onCycleLanguage?.();
    else if (item.action === 'open-chat') onOpenAcharyaChat?.();
    else if (item.action === 'theme') onToggleTheme();
    else if (item.action === 'share-studio') onOpenShareStudio();
    else if (item.action === 'glossary') onOpenGlossary();
    else if (item.action === 'whatsapp') onOpenWhatsAppBulletin?.();
    else if (item.action === 'toggle-fullscreen') onTogglePageFullscreen?.();
    else if (item.action === 'shortcuts') onOpenShortcuts?.();
    else if (item.action === 'upgrades') onOpenUpgrades?.();
    else if (item.action === 'toggle-contrast') onToggleHighContrast?.();
    else if (item.action === 'toggle-zen') onToggleZenReading?.();
    else if (item.action === 'toggle-numerals') onToggleNumeralStyle?.();
  };

  useEffect(() => {
    if (!isOpen) {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      return;
    }
    setQuery('');
    setGroupFilter('all');
    setCopyNote(null);
    setActiveIndex(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length === 0 ? 0 : (prev + 1) % results.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length === 0 ? 0 : (prev - 1 + results.length) % results.length
        );
      } else if (e.key === 'Enter' && results[activeIndex]) {
        const target = e.target as HTMLElement | null;
        if (target && target.tagName === 'BUTTON') return;
        e.preventDefault();
        void executeItem(results[activeIndex]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, results, activeIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const activeEl = document.querySelector<HTMLElement>(`[data-qj-idx="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, activeIndex]);

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        hideCloseButton
        className="max-w-xl p-0 gap-0 overflow-hidden border-orange-300/70 dark:border-indigo-500/40 top-[14%] sm:top-[20%] translate-y-0 print:hidden"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{isEn ? 'Quick Jump Search' : 'त्वरित खोज'}</DialogTitle>
          <DialogDescription>
            {isEn ? 'Search AstroPI workspaces, tools, cities, dates, and commands' : 'सभी अनुभाग, शहर, तिथि व कमांड खोजें'}
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-border bg-gradient-to-r from-amber-50/80 via-white to-rose-50/70 dark:from-[#161B38] dark:via-[#141831] dark:to-[#1E1636]">
          <Search className="h-5 w-5 text-orange-500 dark:text-amber-400 shrink-0" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={
              isEn
                ? 'Search tools, cities, "tomorrow", "ekadashi", or "2026-08-15"...'
                : 'पंचांग, शहर, "कल", "एकादशी", लाल किताब, दशा या सेटिंग्स खोजें...'
            }
            aria-label={isEn ? 'Search commands, tools, cities, or dates' : 'कमांड, उपकरण, शहर या तिथि खोजें'}
            className="flex-1 min-w-0 bg-transparent text-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
              }}
              aria-label={isEn ? 'Clear query' : 'खोज हटाएँ'}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted shrink-0 transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <kbd className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-lg border border-border bg-card text-muted-foreground hidden sm:inline">
            ESC
          </kbd>
        </div>

        {copyNote && (
          <div
            role="status"
            aria-live="polite"
            className="px-4 py-2 text-xs text-light-tertiary dark:text-dark-tertiary bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant"
          >
            {copyNote}
          </div>
        )}

        {/* Live Panchang & Category Filter Strip */}
        <div className="px-4 py-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                { id: 'all', en: 'All', hi: 'सभी' },
                { id: 'workspace', en: 'Tabs', hi: 'टैब' },
                { id: 'tool', en: 'Tools', hi: 'टूल्स' },
                { id: 'oracle', en: 'Oracles', hi: 'विद्या' },
                { id: 'action', en: 'Actions', hi: 'कमांड' },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={groupFilter === g.id}
                onClick={() => {
                  setGroupFilter(g.id);
                  setActiveIndex(0);
                }}
                className={`px-2 py-0.5 rounded font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  groupFilter === g.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {isEn ? g.en : g.hi}
              </button>
            ))}
          </div>
          {(panchang || activeDashaLabel) && (
            <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-x-1.5 truncate">
              {panchang && (
                <span className="truncate">
                  {panchang.limbs.find((l) => l.key === 'tithi')?.nameHi}
                </span>
              )}
              {activeDashaLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary whitespace-nowrap">
                    {activeDashaLabel}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Recent Quick Jumps */}
        {!query && recentCommands.length > 0 && (
          <div className="px-4 py-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Recent:' : 'हाल ही में:'}
            </span>
            {recentCommands.map((rc) => (
              <button
                key={rc.id}
                type="button"
                onClick={() => void executeItem(rc)}
                className="px-2 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? rc.titleEn : rc.titleHi}
              </button>
            ))}
          </div>
        )}

        <div
          role="listbox"
          aria-label={isEn ? 'Search results' : 'खोज परिणाम'}
          className="max-h-[54dvh] sm:max-h-[360px] overflow-y-auto overscroll-contain divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50"
        >
          {results.map((item, idx) => {
            const isHighlighted = idx === activeIndex;
            const isPinned = pinnedIds.includes(item.id);
            const canPin =
              !item.id.startsWith('bhakti-') &&
              !item.id.startsWith('city-') &&
              !item.id.startsWith('date-');
            return (
              <div
                key={item.id}
                role="option"
                aria-selected={isHighlighted}
                data-qj-idx={idx}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`flex items-center transition-colors ${
                  isHighlighted
                    ? 'bg-light-surface-container dark:bg-dark-surface-container'
                    : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                }`}
              >
                <button
                  type="button"
                  onClick={() => void executeItem(item)}
                  className="flex-1 min-w-0 px-4 py-2.5 flex items-center gap-3 text-left"
                >
                  <span className="w-8 h-8 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0 border border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                      {item.action === 'toggle-fullscreen' && isPageFullscreen
                        ? 'fullscreen_exit'
                        : item.icon}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.action === 'toggle-fullscreen' && isPageFullscreen
                        ? isEn
                          ? 'Exit Full Screen Page Mode'
                          : 'पूर्ण स्क्रीन से बाहर निकलें'
                        : isEn
                          ? item.titleEn
                          : item.titleHi}
                    </div>
                    <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {isEn ? item.descEn : item.descHi}
                    </div>
                  </div>
                  {item.shortcut && (
                    <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-high font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      {item.shortcut}
                    </kbd>
                  )}
                </button>
                {canPin && (
                  <button
                    type="button"
                    onClick={() => togglePinCommand(item.id)}
                    aria-label={isPinned ? 'Unpin command' : 'Pin command'}
                    className={`px-3 py-2 shrink-0 transition-colors ${
                      isPinned
                        ? 'text-amber-500'
                        : 'text-muted-foreground hover:text-amber-500'
                    }`}
                  >
                    <Star className={`h-4 w-4 ${isPinned ? 'fill-amber-400' : ''}`} aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
          {results.length === 0 && (
            <div className="px-4 py-8 text-center flex flex-col items-center gap-3">
              <p className="text-sm text-muted-foreground">
                {isEn ? 'No matching commands found.' : 'कोई परिणाम नहीं मिला।'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
                {[
                  { q: 'panchang', label: isEn ? 'Panchang' : 'पंचांग' },
                  { q: 'lal kitab', label: isEn ? 'Lal Kitab' : 'लाल किताब' },
                  { q: 'milan', label: isEn ? 'Guna Milan' : 'गुण मिलान' },
                  { q: 'ekadashi', label: isEn ? 'Next Ekadashi' : 'एकादशी' },
                  { q: 'tomorrow', label: isEn ? 'Tomorrow' : 'कल' },
                ].map((sug) => (
                  <button
                    key={sug.q}
                    type="button"
                    onClick={() => {
                      setGroupFilter('all');
                      setQuery(sug.q);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors"
                  >
                    {sug.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-border bg-muted/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>
            {isEn
              ? '↑↓ Select · Enter Open · Type city, date, or "ekadashi"'
              : '↑↓ चुनें · Enter खोलें · शहर, तिथि या "एकादशी" टाइप करें'}
          </span>
          <span className="font-mono font-bold tabular-nums">{results.length}</span>
        </div>
      </DialogContent>
    </Dialog>
  );
};

