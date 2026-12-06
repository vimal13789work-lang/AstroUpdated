import React, { useEffect, useMemo, useState } from 'react';
import {
  CityLocation,
  CityRegion,
  INDIAN_CITIES,
  matchesCityQuery,
} from '../data/indianCities';
import { formatTimeShortHi } from '../lib/vedicPanchang';
import { AppLanguageMode } from '../lib/i18n';
import { WorkspaceTabId } from '../types/navigation';

export const STORAGE_CUSTOM_GPS_CITY_KEY = 'astropi_custom_gps_city_v1';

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
}) => {
  const [cityQuery, setCityQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | CityRegion>('all');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<{
    tone: 'ok' | 'err';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setGpsFeedback(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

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

  const handleDetectGpsLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsFeedback({
        tone: 'err',
        message: 'इस ब्राउज़र में GPS लोकेशन सेवा उपलब्ध नहीं है। कृपया नीचे से शहर चुनें।',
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
          nameEn: 'My GPS Location',
          stateHi:
            minDist <= 120
              ? `निकटतम: ${nearest.nameHi} (${formatUtcOffsetLabel(tzOffset)})`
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
          message: `GPS स्थान लागू हुआ: ${gpsCity.nameHi} (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
        });
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsFeedback({
            tone: 'err',
            message: 'स्थान की अनुमति अस्वीकृत हुई। ब्राउज़र सेटिंग से अनुमति दें या नीचे शहर चुनें।',
          });
        } else if (err.code === err.TIMEOUT) {
          setGpsFeedback({
            tone: 'err',
            message: 'GPS सिग्नल मिलने में अधिक समय लगा। पुनः प्रयास करें या शहर चुनें।',
          });
        } else {
          setGpsFeedback({
            tone: 'err',
            message: 'वर्तमान GPS स्थान प्राप्त नहीं हो सका। कृपया सूची से शहर चुनें।',
          });
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const liveNow = new Date();
  const liveMinutes = liveNow.getHours() * 60 + liveNow.getMinutes();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="तिथि, समय व स्थान चयन"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-xl flex flex-col gap-4 max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3 shrink-0">
          <div>
            <h2 className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface">
              तिथि, समय व स्थान चयन
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              सूर्योदय, मुहूर्त, चौघड़िया, होरा और गोचर चयनित स्थान व समय के अनुसार तुरंत अद्यतन होंगे।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto pr-1 min-h-0">
          {/* Date Controls */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              दिनांक चुनें
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => shiftDays(-1)}
                className="px-3 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container whitespace-nowrap shrink-0"
              >
                ← पिछला दिन
              </button>
              <input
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
                आज
              </button>
              <button
                type="button"
                onClick={() => shiftDays(1)}
                className="px-3 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container whitespace-nowrap shrink-0"
              >
                अगला दिन →
              </button>
            </div>
          </div>

          {/* Custom Time Override */}
          <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                कस्टम समय जांच (मुहूर्त, चौघड़िया व होरा हेतु)
              </span>
              <span className="text-xs font-mono tabular-nums text-light-tertiary dark:text-dark-tertiary">
                {customTimeMinutes === null
                  ? `लाइव घड़ी सक्रिय (${formatTimeShortHi(liveMinutes)})`
                  : `कस्टम समय सक्रिय: ${formatTimeShortHi(customTimeMinutes)}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="time"
                aria-label="कस्टम समय चुनें"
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
                className="px-2.5 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0"
              >
                सूर्योदय
              </button>
              <button
                type="button"
                onClick={() => onChangeCustomTimeMinutes(Math.round(solarNoonMinutes))}
                className="px-2.5 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0"
              >
                मध्याह्न
              </button>
              <button
                type="button"
                onClick={() => onChangeCustomTimeMinutes(Math.round(sunsetMinutes))}
                className="px-2.5 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0"
              >
                सूर्यास्त
              </button>

              {customTimeMinutes !== null && (
                <button
                  type="button"
                  onClick={() => onChangeCustomTimeMinutes(null)}
                  className="px-3 min-h-[38px] rounded-lg border border-light-primary dark:border-dark-primary text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 whitespace-nowrap shrink-0"
                >
                  लाइव समय पर लौटें
                </button>
              )}
            </div>
          </div>

          {/* City Selection: Region Filter + GPS + Search */}
          <div className="flex flex-col gap-2.5 pt-3 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                नगर / स्थान चुनें ({selectedCity.nameHi})
              </label>

              <button
                type="button"
                onClick={handleDetectGpsLocation}
                disabled={gpsLoading}
                className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg border border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-primary/15 dark:hover:bg-dark-primary/25 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <span
                  className={`material-symbols-outlined text-[16px] ${
                    gpsLoading ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                >
                  {gpsLoading ? 'progress_activity' : 'my_location'}
                </span>
                <span>{gpsLoading ? 'स्थान खोजा जा रहा है...' : 'मेरा स्थान (GPS)'}</span>
              </button>
            </div>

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
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="क्षेत्र फ़िल्टर">
              {(
                [
                  { id: 'all', label: `सभी (${regionCounts.all})` },
                  { id: 'india', label: `भारत (${regionCounts.india})` },
                  { id: 'global', label: `विश्व / प्रवासी (${regionCounts.global})` },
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
                        : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="वाराणसी, दिल्ली, मुंबई, उज्जैन, लंदन, न्यूयॉर्क, दुबई खोजें..."
              className="w-full min-h-[42px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline"
            />

            {filteredCities.length === 0 ? (
              <div className="py-6 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                इस खोज से कोई शहर नहीं मिला। ऊपर “मेरा स्थान (GPS)” का उपयोग करें या फ़िल्टर बदलें।
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[250px] overflow-y-auto pr-1">
                {filteredCities.map((c) => {
                  const active = c.id === selectedCity.id;
                  const latDir = c.lat >= 0 ? 'उ.' : 'द.';
                  const lonDir = c.lon >= 0 ? 'पू.' : 'प.';
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onSelectCity(c);
                        onClose();
                      }}
                      className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                        active
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                      }`}
                    >
                      <div className="text-sm font-medium flex items-center justify-between gap-2">
                        <span className="truncate">{c.nameHi}</span>
                        <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                          {c.region === 'global' ? 'विश्व' : 'भारत'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {c.stateHi} · {Math.abs(c.lat).toFixed(2)}°{latDir},{' '}
                        {Math.abs(c.lon).toFixed(2)}°{lonDir}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface QuickJumpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJump: (tab: WorkspaceTabId) => void;
  onOpenDateCity: () => void;
  onToggleTheme: () => void;
  onOpenShareStudio: () => void;
  onOpenGlossary: () => void;
  languageMode: AppLanguageMode;
}

const QUICK_COMMANDS: {
  id: string;
  tab?: WorkspaceTabId;
  action?: 'date-city' | 'theme' | 'share-studio' | 'glossary' | 'copy-link';
  icon: string;
  titleHi: string;
  descHi: string;
  keywords: string;
}[] = [
  {
    id: 'home',
    tab: 'home',
    icon: 'home',
    titleHi: 'होम डैशबोर्ड',
    descHi: 'दैनिक पंचांग, सूर्य मुहूर्त चक्र, व्यवहार पल्स और राशिफल',
    keywords: 'home dashboard panchang rashifal mantra dial होम',
  },
  {
    id: 'panchang',
    tab: 'panchang',
    icon: 'calendar_month',
    titleHi: 'संपूर्ण पंचांग व चौघड़िया',
    descHi: 'तिथि, नक्षत्र, योग, करण, राहुकाल और मुहूर्त तालिका',
    keywords: 'panchang tithi nakshatra choghadiya hora muhurat rahu kaal पंचांग',
  },
  {
    id: 'kundali',
    tab: 'kundali',
    icon: 'auto_awesome',
    titleHi: 'जन्म कुंडली व विंशोत्तरी दशा',
    descHi: 'जन्म विवरण संपादन, लग्न, अवकहड़ा, ग्रह स्थिति और गुण मिलान',
    keywords: 'kundali birth chart lagna navamsha dasha planets milan कुंडली',
  },
  {
    id: 'observatory',
    tab: 'observatory',
    icon: 'public',
    titleHi: '३D खगोल वेधशाला (3D Celestial Model)',
    descHi: 'इंटरैक्टिव Three.js ३D ग्रह मॉडल, पराशरी दृष्टि, गोचर स्क्रबर व ३D मिलान',
    keywords: '3d observatory model orrery sphere celestial threejs खगोल वेधशाला गोचर',
  },
  {
    id: 'transits',
    tab: 'transits',
    icon: 'timeline',
    titleHi: 'आगामी ग्रह गोचर समयरेखा (3D Transits Timeline)',
    descHi: 'Three.js ३D राशि-परिवर्तन कुंडल, आगामी सूर्य-गुरु-शनि-राहु गोचर तिथियाँ',
    keywords: 'transits graha gochar ingress timeline zodiac change rashifal तीनडी गोचर समयरेखा',
  },
  {
    id: 'behaviour',
    tab: 'jyotish',
    icon: 'psychology',
    titleHi: 'व्यवहार हब व ज्योतिष ज्ञान',
    descHi: 'जन्म स्वभाव, दशा मनोविज्ञान, मूड लॉगर और साधना डायरी',
    keywords: 'behaviour psychology mood habit mind dasha journal jyotish व्यवहार',
  },
  {
    id: 'pooja',
    tab: 'pooja',
    icon: 'temple_hindu',
    titleHi: 'भक्ति व पूजा संग्रह',
    descHi: 'आरती, स्तोत्रम्, मंत्र, चालीसा और व्रत कथा',
    keywords: 'bhakti pooja aarti stotram mantra chalisa vrat katha भक्ति पूजा',
  },
  {
    id: 'settings',
    tab: 'settings',
    icon: 'tune',
    titleHi: 'सेटिंग्स व डेटा बैकअप',
    descHi: 'थीम, शहर, होमपेज, सूचनाएँ व क्लाउड सिंक प्रबंधन',
    keywords: 'settings language theme backup export offline pwa सेटिंग्स',
  },
  {
    id: 'glossary',
    action: 'glossary',
    icon: 'menu_book',
    titleHi: 'वैदिक ज्योतिष शब्दकोश खोलें',
    descHi: 'तिथि, नक्षत्र, अष्टकवर्ग, दशा व योगों का अर्थ और सीधा अनुभाग लिंक',
    keywords: 'glossary dictionary terms shabdkosh vedic शब्दकोश अर्थ',
  },
  {
    id: 'date-city',
    action: 'date-city',
    icon: 'location_on',
    titleHi: 'तिथि, समय या स्थान बदलें',
    descHi: 'भारत / विश्व शहर, GPS लोकेशन या कस्टम समय जांच चुनें',
    keywords: 'date city location gps time varanasi delhi mumbai समय शहर',
  },
  {
    id: 'share-studio',
    action: 'share-studio',
    icon: 'auto_awesome_mosaic',
    titleHi: 'विजुअल शेयर कार्ड स्टूडियो',
    descHi: 'पंचांग, त्योहार, गुण मिलान, राशिफल व कुंडली PNG कार्ड तैयार करें',
    keywords: 'share card studio png festival guna milan शेयर कार्ड',
  },
  {
    id: 'copy-link',
    action: 'copy-link',
    icon: 'link',
    titleHi: 'इस पेज का सीधा लिंक कॉपी करें',
    descHi: 'चयनित अनुभाग और तिथि (?date=) सहित URL क्लिपबोर्ड पर कॉपी करें',
    keywords: 'copy link url share deep link लिंक कॉपी',
  },
  {
    id: 'theme',
    action: 'theme',
    icon: 'contrast',
    titleHi: 'थीम बदलें (स्वर्ण पत्र / संध्या दीप)',
    descHi: 'स्वर्ण पत्र (Light) और संध्या दीप (Dark) के बीच स्विच करें',
    keywords: 'theme dark light mode swarna sandhya थीम',
  },
];

export const QuickJumpModal: React.FC<QuickJumpModalProps> = ({
  isOpen,
  onClose,
  onJump,
  onOpenDateCity,
  onToggleTheme,
  onOpenShareStudio,
  onOpenGlossary,
}) => {
  const [query, setQuery] = useState('');
  const [copyNote, setCopyNote] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setCopyNote(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_COMMANDS;
    return QUICK_COMMANDS.filter(
      (c) =>
        c.keywords.includes(q) ||
        c.titleHi.includes(q) ||
        c.descHi.includes(q)
    );
  }, [query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="त्वरित खोज"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary">
            search
          </span>
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="पंचांग, कुंडली, शब्दकोश, व्यवहार हब, भक्ति या सेटिंग्स खोजें..."
            className="flex-1 bg-transparent text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none"
          />
          <kbd className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
            ESC
          </kbd>
        </div>

        {copyNote && (
          <div className="px-4 py-2 text-xs text-light-tertiary dark:text-dark-tertiary bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
            {copyNote}
          </div>
        )}

        <div className="max-h-[360px] overflow-y-auto divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
          {results.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={async () => {
                if (item.action === 'copy-link') {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    setCopyNote('वर्तमान पेज का लिंक क्लिपबोर्ड पर कॉपी हो गया।');
                    window.setTimeout(() => onClose(), 700);
                  } catch {
                    setCopyNote('क्लिपबोर्ड अनुमति उपलब्ध नहीं है।');
                  }
                  return;
                }
                onClose();
                if (item.tab) onJump(item.tab);
                else if (item.action === 'date-city') onOpenDateCity();
                else if (item.action === 'theme') onToggleTheme();
                else if (item.action === 'share-studio') onOpenShareStudio();
                else if (item.action === 'glossary') onOpenGlossary();
              }}
              className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
            >
              <span className="w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                  {item.titleHi}
                </div>
                <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {item.descHi}
                </div>
              </div>
              <span className="material-symbols-outlined text-[16px] text-light-outline dark:text-dark-outline">
                arrow_forward
              </span>
            </button>
          ))}
          {results.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              कोई परिणाम नहीं मिला।
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
