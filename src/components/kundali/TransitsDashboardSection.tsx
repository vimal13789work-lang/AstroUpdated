import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  PlanetaryIngressEvent,
  TransitHorizonDays,
  TransitPlanetFilterGroup,
  computeUpcomingPlanetaryIngresses,
  planetMatchesFilter,
} from '../../lib/planetaryIngress';
import { PlanetKey } from '../../lib/vedicKundali';
import type { PanchangData } from '../../lib/vedicPanchang';
import type { HoveredIngressInfo, TransitIngress3DHandle, TransitViewPreset } from './TransitIngress3DWebGL';

// 3D का बड़ा हिस्सा तभी आए जब यह पन्ना खुले
const TransitIngress3DWebGL = React.lazy(() => import('./TransitIngress3DWebGL').then((m) => ({ default: m.TransitIngress3DWebGL })));


interface TransitsDashboardSectionProps {
  panchang: PanchangData;
  selectedDate: Date;
  onShiftDate?: (deltaDays: number) => void;
}

const PLANET_FILTER_CHIPS: {
  id: TransitPlanetFilterGroup;
  hi: string;
  en: string;
}[] = [
  { id: 'all-major', hi: 'प्रमुख ग्रह (८)', en: 'All Major (8)' },
  { id: 'slow', hi: 'दीर्घकालिक (गुरु/शनि/राहु-केतु)', en: 'Slow Giants' },
  { id: 'fast', hi: 'शीघ्रगामी (सूर्य-बुध-शुक्र-चन्द्र)', en: 'Fast Movers' },
  { id: 'sun', hi: '☉ सूर्य', en: '☉ Sun' },
  { id: 'moon', hi: '☽ चन्द्र', en: '☽ Moon' },
  { id: 'mars', hi: '♂ मंगल', en: '♂ Mars' },
  { id: 'mercury', hi: '☿ बुध', en: '☿ Mercury' },
  { id: 'jupiter', hi: '♃ गुरु', en: '♃ Jupiter' },
  { id: 'venus', hi: '♀ शुक्र', en: '♀ Venus' },
  { id: 'saturn', hi: '♄ शनि', en: '♄ Saturn' },
  { id: 'rahu', hi: '☊ राहु', en: '☊ Rahu' },
  { id: 'ketu', hi: '☋ केतु', en: '☋ Ketu' },
];

const HORIZON_OPTIONS: { days: TransitHorizonDays; hi: string; en: string }[] = [
  { days: 30, hi: '३० दिन', en: '30 Days' },
  { days: 180, hi: '६ माह', en: '6 Months' },
  { days: 365, hi: '१२ माह', en: '12 Months' },
  { days: 730, hi: '२४ माह', en: '24 Months' },
];

const ALL_PLANET_ORDER: PlanetKey[] = [
  'jupiter',
  'saturn',
  'rahu',
  'ketu',
  'sun',
  'mars',
  'mercury',
  'venus',
  'moon',
];

function formatIngressDate(date: Date, isEn: boolean): string {
  return date.toLocaleDateString(isEn ? 'en-US' : 'hi-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatIngressTime(date: Date, isEn: boolean): string {
  return date.toLocaleTimeString(isEn ? 'en-US' : 'hi-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCountdown(days: number, isEn: boolean): string {
  if (days < 1) {
    const hrs = Math.max(1, Math.round(days * 24));
    return isEn ? `in ${hrs}h` : `${hrs} घंटे में`;
  }
  const rounded = Math.round(days);
  return isEn ? `in ${rounded}d` : `${rounded} दिन में`;
}

function getMonthGroupKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthGroupHeading(date: Date, isEn: boolean): string {
  return date.toLocaleDateString(isEn ? 'en-US' : 'hi-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export const TransitsDashboardSection: React.FC<TransitsDashboardSectionProps> = ({
  panchang,
  selectedDate,
}) => {
  const { languageMode } = useAppSettings();
  const { kundali } = useUserProfile();
  const isEn = languageMode === 'en';

  const [horizonDays, setHorizonDays] = useState<TransitHorizonDays>(365);
  const [filterGroup, setFilterGroup] = useState<TransitPlanetFilterGroup>('all-major');
  const [selectedIngressId, setSelectedIngressId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{
    eventId: string;
    nonce: number;
  } | null>(null);
  const [viewPreset, setViewPreset] = useState<TransitViewPreset>('helix');
  const [autoRotate, setAutoRotate] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [hoveredInfo, setHoveredInfo] = useState<HoveredIngressInfo | null>(null);
  const [useFallback2D, setUseFallback2D] = useState(false);

  const webglRef = useRef<TransitIngress3DHandle | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 640, height: 460 });

  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    if (next) {
      try {
        if (stageRef.current && document.fullscreenEnabled && !document.fullscreenElement) {
          await stageRef.current.requestFullscreen?.();
        }
      } catch {
        // Fallback to CSS fixed overlay
      }
    } else {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen?.();
        }
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isFullscreen]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const obs = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r && r.width > 0 && r.height > 0) {
        setStageSize({ width: r.width, height: r.height });
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const natalMoonRashiIndex = useMemo(
    () => kundali.planets.find((p) => p.key === 'moon')?.rashiIndex,
    [kundali.planets]
  );

  // Anchor at start of selected date's local noon or current timestamp if today
  const anchorDate = useMemo(() => {
    const d = new Date(selectedDate);
    d.setHours(12, 0, 0, 0);
    return d;
  }, [selectedDate]);

  const timelineData = useMemo(
    () =>
      computeUpcomingPlanetaryIngresses({
        anchorDate,
        horizonDays,
        natalMoonRashiIndex,
        natalLagnaRashiIndex: kundali.lagnaRashiIndex,
      }),
    [anchorDate, horizonDays, natalMoonRashiIndex, kundali.lagnaRashiIndex]
  );

  const focusedPlanetKey: PlanetKey | null = useMemo(() => {
    if (
      filterGroup !== 'all-major' &&
      filterGroup !== 'slow' &&
      filterGroup !== 'fast'
    ) {
      return filterGroup;
    }
    return null;
  }, [filterGroup]);

  const visibleTracks = useMemo(() => {
    return timelineData.tracks.filter((t) => {
      if (horizonDays === 30 && filterGroup === 'all-major') return true;
      return planetMatchesFilter(t.planetKey, filterGroup);
    });
  }, [timelineData.tracks, filterGroup, horizonDays]);

  const visibleIngresses = useMemo(() => {
    return timelineData.ingresses.filter((ev) => {
      if (horizonDays === 30 && filterGroup === 'all-major') return true;
      return planetMatchesFilter(ev.planetKey, filterGroup);
    });
  }, [timelineData.ingresses, filterGroup, horizonDays]);

  useEffect(() => {
    setHoveredInfo(null);
    if (visibleIngresses.length === 0) {
      setSelectedIngressId(null);
      return;
    }
    if (!selectedIngressId || !visibleIngresses.some((e) => e.id === selectedIngressId)) {
      setSelectedIngressId(visibleIngresses[0].id);
    }
  }, [visibleIngresses, selectedIngressId]);

  const selectedIngress = useMemo(
    () => visibleIngresses.find((e) => e.id === selectedIngressId) ?? visibleIngresses[0] ?? null,
    [visibleIngresses, selectedIngressId]
  );

  const groupedIngresses = useMemo(() => {
    const groups: { key: string; heading: string; items: PlanetaryIngressEvent[] }[] = [];
    const byKey = new Map<string, { key: string; heading: string; items: PlanetaryIngressEvent[] }>();

    for (const ev of visibleIngresses) {
      const k = getMonthGroupKey(ev.ingressDate);
      let g = byKey.get(k);
      if (!g) {
        g = {
          key: k,
          heading: formatMonthGroupHeading(ev.ingressDate, isEn),
          items: [],
        };
        byKey.set(k, g);
        groups.push(g);
      }
      g.items.push(ev);
    }
    return groups;
  }, [visibleIngresses, isEn]);

  const handleSelectAndFocus = (ev: PlanetaryIngressEvent) => {
    setSelectedIngressId(ev.id);
    setFocusRequest((prev) => ({
      eventId: ev.id,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  };

  // Edge-clamped hover tooltip coordinates
  const clampedTooltip = useMemo(() => {
    if (!hoveredInfo) return null;
    const tipW = 248;
    const tipH = 112;
    const pad = 12;
    const left = Math.max(pad, Math.min(stageSize.width - tipW - pad, hoveredInfo.x + 14));
    const top = Math.max(pad, Math.min(stageSize.height - tipH - pad, hoveredInfo.y - 36));
    return { ...hoveredInfo, left, top };
  }, [hoveredInfo, stageSize]);

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-600 via-orange-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">timeline</span>
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline text-xl md:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? 'Planetary Transits (Graha Gochar Timeline)'
                    : 'आगामी ग्रह गोचर समयरेखा (राशि परिवर्तन)'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                  {isEn ? 'Lahiri Sidereal · 3D Helix' : 'लाहिड़ी अयनांश · ३D मॉडल'}
                </span>
              </div>
              <p className="text-xs md:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {isEn
                  ? `Real astronomical zodiac ingress calendar from ${anchorDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })} for ${panchang.city.nameEn} · Personalized to your Janma Rashi (${kundali.avakahada.janmaRashiHi}).`
                  : `${anchorDate.toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })} से आगामी राशि-प्रवेश तिथियाँ (${panchang.city.nameHi}) · आपकी जन्म राशि (${kundali.avakahada.janmaRashiHi}) के अनुसार भाव फल सहित।`}
              </p>
            </div>
          </div>

          {/* Time Horizon Selector + Fullscreen Button */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5 bg-light-surface-container dark:bg-dark-surface-container p-1 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              {HORIZON_OPTIONS.map((opt) => {
                const active = horizonDays === opt.days;
                return (
                  <button
                    key={opt.days}
                    type="button"
                    onClick={() => setHorizonDays(opt.days)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-white'
                    } motion-reduce:transition-none`}
                  >
                    {isEn ? opt.en : opt.hi}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={
                isFullscreen
                  ? isEn
                    ? 'Exit Fullscreen'
                    : 'फुलस्क्रीन बंद करें'
                  : isEn
                    ? 'Fullscreen 3D Timeline'
                    : 'पूर्णस्क्रीन ३D समयरेखा'
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shadow-xs ${
                isFullscreen
                  ? 'bg-rose-600 text-white'
                  : 'bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary border border-light-primary/30 dark:border-dark-primary/40 hover:bg-light-primary/20'
              } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
              </span>
              <span>{isFullscreen ? (isEn ? 'Exit Fullscreen' : 'फुलस्क्रीन बंद') : (isEn ? 'Fullscreen 3D' : 'पूर्णस्क्रीन ३D')}</span>
            </button>
          </div>
        </div>

        {/* Planet Filter Strip */}
        <div className="mt-4 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-wrap items-center gap-1.5">
          {PLANET_FILTER_CHIPS.map((chip) => {
            const active = filterGroup === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  setFilterGroup(chip.id);
                  if (chip.id === 'moon' && horizonDays > 180) {
                    setHorizonDays(30);
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                  active
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-semibold'
                    : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary/50'
                }`}
              >
                {isEn ? chip.en : chip.hi}
              </button>
            );
          })}
        </div>
      </section>



      {/* Main 3D Three.js Ingress Timeline Visualizer */}
      <section className="rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden shadow-sm">
        <div
          ref={stageRef}
          className={`relative ${
            isFullscreen
              ? 'fixed inset-0 z-[100] w-screen h-[100dvh] bg-[#081115] p-4 sm:p-6 overflow-hidden flex flex-col justify-between shadow-2xl'
              : 'w-full h-[430px] sm:h-[490px] lg:h-[520px] bg-[#f7f2e8] dark:bg-[#081115]'
          } transition-all duration-150 motion-reduce:transition-none`}
        >
          {!useFallback2D ? (
            <React.Suspense fallback={null}>
            <TransitIngress3DWebGL
              ref={webglRef}
              tracks={visibleTracks}
              ingresses={visibleIngresses}
              horizonDays={horizonDays}
              anchorDate={anchorDate}
              selectedIngressId={selectedIngress?.id ?? null}
              focusedPlanetKey={focusedPlanetKey}
              onSelectIngress={handleSelectAndFocus}
              onHoverIngress={setHoveredInfo}
              autoRotate={autoRotate}
              isDark={isDark}
              isEn={isEn}
              onWebGLUnavailable={() => setUseFallback2D(true)}
              focusRequest={focusRequest}
            />
            </React.Suspense>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3">
              <span className="material-symbols-outlined text-[40px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                timeline
              </span>
              <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface max-w-md">
                {isEn
                  ? 'WebGL 3D rendering is unavailable in this browser context. All exact Graha Gochar ingress dates remain visible in the interactive timeline below.'
                  : 'इस ब्राउज़र में ३D WebGL उपलब्ध नहीं है। सभी सटीक ग्रह गोचर तिथियाँ नीचे समयरेखा में उपलब्ध हैं।'}
              </p>
            </div>
          )}

          {/* Top-Left Camera Preset Bar (Solid surface, no backdrop-blur over WebGL) */}
          {!useFallback2D && (
            <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1 p-1 rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-light-outline-variant dark:border-dark-outline-variant shadow-sm">
              {(
                [
                  { id: 'helix', hi: '३D कुंडल', en: '3D Helix', icon: '3d_rotation' },
                  { id: 'zodiac-top', hi: 'राशि चक्र', en: 'Zodiac Top', icon: 'adjust' },
                  { id: 'timeline-side', hi: 'समय अक्ष', en: 'Timeline Side', icon: 'view_timeline' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setViewPreset(preset.id);
                    webglRef.current?.setViewPreset(preset.id);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    viewPreset === preset.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">{preset.icon}</span>
                  <span>{isEn ? preset.en : preset.hi}</span>
                </button>
              ))}
            </div>
          )}

          {/* Top-Right Orbit & Zoom Controls (Solid surface, no backdrop-blur over WebGL) */}
          {!useFallback2D && (
            <div className="absolute top-3 right-3 z-10 flex items-center gap-1 p-1 rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-light-outline-variant dark:border-dark-outline-variant shadow-sm">
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                aria-pressed={autoRotate}
                title={isEn ? 'Toggle Auto-Rotate' : 'स्वतः घूर्णन'}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                  autoRotate
                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {autoRotate ? 'pause_circle' : 'rotate_right'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => webglRef.current?.zoomIn()}
                title={isEn ? 'Zoom In' : 'ज़ूम इन'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              </button>
              <button
                type="button"
                onClick={() => webglRef.current?.zoomOut()}
                title={isEn ? 'Zoom Out' : 'ज़ूम आउट'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">remove</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewPreset('helix');
                  webglRef.current?.resetOrbit();
                }}
                title={isEn ? 'Reset View' : 'रीसेट दृश्य'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">restart_alt</span>
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={
                  isFullscreen
                    ? isEn
                      ? 'Exit Fullscreen'
                      : 'फुलस्क्रीन बंद करें'
                    : isEn
                      ? 'Fullscreen 3D Timeline'
                      : 'पूर्णस्क्रीन ३D समयरेखा'
                }
                title={
                  isFullscreen
                    ? isEn
                      ? 'Exit Fullscreen (Esc)'
                      : 'फुलस्क्रीन बंद करें (Esc)'
                    : isEn
                      ? 'Fullscreen 3D'
                      : 'पूर्णस्क्रीन ३D'
                }
                className={`h-8 px-2.5 rounded-lg flex items-center gap-1 font-semibold text-xs transition-colors ${
                  isFullscreen
                    ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md'
                    : 'text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                </span>
                <span className="hidden sm:inline">
                  {isFullscreen ? (isEn ? 'Exit' : 'बंद') : (isEn ? 'Fullscreen' : 'पूर्णस्क्रीन')}
                </span>
              </button>
            </div>
          )}

          {/* Bottom-Left Key Legend */}
          <div className="absolute bottom-3 left-3 z-10 hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface shadow-xs pointer-events-none">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
              {isEn ? 'Direct Ingress' : 'मार्गी प्रवेश'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              {isEn ? 'Exalted / Own Sign' : 'उच्च / स्वराशि'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              {isEn ? 'Retrograde Ingress' : 'वक्री प्रवेश'}
            </span>
          </div>

          {/* Raycast Hover Tooltip (No backdrop-blur, pointer-events-none) */}
          {clampedTooltip && (
            <div
              style={{ left: clampedTooltip.left, top: clampedTooltip.top }}
              className="absolute z-20 w-[248px] pointer-events-none rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high p-3 shadow-lg text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {clampedTooltip.event.symbol}{' '}
                  {isEn
                    ? clampedTooltip.event.planetNameEn
                    : `${clampedTooltip.event.planetNameHi} (${clampedTooltip.event.planetNameEn.split(' ')[0]})`}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 font-mono tabular-nums text-[10px] font-semibold">
                  {formatCountdown(clampedTooltip.event.daysFromAnchor, isEn)}
                </span>
              </div>
              <div className="mt-1 font-semibold text-light-primary dark:text-dark-primary">
                {isEn
                  ? `${clampedTooltip.event.fromRashiEn} ${clampedTooltip.event.fromSymbol} → ${clampedTooltip.event.toRashiEn} ${clampedTooltip.event.toSymbol}`
                  : `${clampedTooltip.event.fromRashiHi} ${clampedTooltip.event.fromSymbol} → ${clampedTooltip.event.toRashiHi} ${clampedTooltip.event.toSymbol}`}
              </div>
              <div className="mt-1 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-between">
                <span>
                  {formatIngressDate(clampedTooltip.event.ingressDate, isEn)} ·{' '}
                  {formatIngressTime(clampedTooltip.event.ingressDate, isEn)}
                </span>
                {clampedTooltip.event.isRetrograde && (
                  <span className="text-rose-600 dark:text-rose-400 font-semibold">
                    {isEn ? 'Retro' : 'वक्री'}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Selected Ingress Spotlight Footer */}
        {selectedIngress && (
          <div className="border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/70 dark:bg-dark-surface-container/60 px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold text-white shrink-0 shadow-xs"
                style={{ backgroundColor: selectedIngress.color }}
              >
                {selectedIngress.symbol}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-headline text-sm md:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn
                      ? `${selectedIngress.planetNameEn}: ${selectedIngress.fromRashiEn} → ${selectedIngress.toRashiEn}`
                      : `${selectedIngress.planetNameHi} गोचर: ${selectedIngress.fromRashiHi} → ${selectedIngress.toRashiHi}`}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    {formatIngressDate(selectedIngress.ingressDate, isEn)} ·{' '}
                    {formatIngressTime(selectedIngress.ingressDate, isEn)}
                  </span>
                  {selectedIngress.isRetrograde && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                      {isEn ? 'Retrograde Ingress' : 'वक्री प्रवेश'}
                    </span>
                  )}
                  {(selectedIngress.dignity === 'exalted' ||
                    selectedIngress.dignity === 'own' ||
                    selectedIngress.dignity === 'debilitated') && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                      {isEn ? selectedIngress.dignityLabelEn : selectedIngress.dignityLabelHi}
                    </span>
                  )}
                </div>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  {isEn ? selectedIngress.summaryEn : selectedIngress.summaryHi}
                </p>
                <PlainMeaning reading={selectedIngress.plain} />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedIngress.natalMoonHouse !== undefined && (
                <div className="px-3 py-1.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-xs font-semibold text-light-primary dark:text-dark-primary whitespace-nowrap">
                  {isEn
                    ? `Natal Moon House ${selectedIngress.natalMoonHouse}`
                    : `चन्द्र से ${selectedIngress.natalMoonHouse}वाँ भाव`}
                </div>
              )}
              <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-bold font-mono tabular-nums whitespace-nowrap">
                {formatCountdown(selectedIngress.daysFromAnchor, isEn)}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Bottom Split: Chronological Timeline List + Next Major Ingress per Planet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Chronological Graha Gochar Timeline */}
        <section className="lg:col-span-7 rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <div>
              <h2 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Chronological Ingress Timeline' : 'तिथि-क्रमानुसार गोचर समयरेखा'}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Click any transition card to highlight and focus its exact sign-crossing milestone in 3D.'
                  : '३D मॉडल में सटीक राशि-परिवर्तन बिंदु देखने के लिए किसी भी गोचर कार्ड पर क्लिक करें।'}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-xs font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
              {visibleIngresses.length} {isEn ? 'events' : 'गोचर'}
            </span>
          </div>

          {groupedIngresses.length === 0 ? (
            <div className="py-10 text-center flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-[32px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                event_busy
              </span>
              <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? 'No planetary sign ingresses occur within the selected timeframe for this filter.'
                  : 'चयनित समयावधि में इस ग्रह का कोई राशि परिवर्तन नहीं हो रहा है।'}
              </p>
              {horizonDays < 730 && (
                <button
                  type="button"
                  onClick={() => setHorizonDays(730)}
                  className="mt-1 px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold"
                >
                  {isEn ? 'Expand to 24 Months' : '२४ माह तक विस्तार करें'}
                </button>
              )}
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-5 max-h-[600px] overflow-y-auto pr-1 overscroll-contain">
              {groupedIngresses.map((group) => (
                <div key={group.key} className="flex flex-col gap-2">
                  <div className="sticky top-0 z-10 py-1 px-2.5 rounded-lg bg-light-surface-container/95 dark:bg-dark-surface-container/95 text-xs font-bold text-light-primary dark:text-dark-primary border border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                    {group.heading}
                  </div>
                  <div className="relative pl-4 border-l border-light-outline-variant/80 dark:border-dark-outline-variant/80 flex flex-col gap-2.5 ml-2">
                    {group.items.map((ev) => {
                      const active = ev.id === selectedIngress?.id;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => handleSelectAndFocus(ev)}
                          className={`relative text-left rounded-xl p-3.5 border transition-all ${
                            active
                              ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 shadow-xs'
                              : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container/50 hover:border-light-primary/50'
                          } motion-reduce:transition-none`}
                        >
                          <span
                            className="absolute -left-[23px] top-4 w-3 h-3 rounded-full border-2 border-light-surface-container-lowest dark:border-dark-surface-container-low"
                            style={{ backgroundColor: ev.color }}
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0"
                                style={{ backgroundColor: ev.color }}
                              >
                                {ev.symbol}
                              </span>
                              <div>
                                <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                                  {isEn
                                    ? ev.planetNameEn
                                    : `${ev.planetNameHi} · ${ev.planetNameEn.split(' ')[0]}`}
                                </div>
                                <div className="text-xs font-semibold text-light-primary dark:text-dark-primary">
                                  {isEn
                                    ? `${ev.fromRashiEn} ${ev.fromSymbol} → ${ev.toRashiEn} ${ev.toSymbol}`
                                    : `${ev.fromRashiHi} ${ev.fromSymbol} → ${ev.toRashiHi} ${ev.toSymbol}`}
                                </div>
                              </div>
                            </div>

                            <div className="text-right">
                              <div className="text-xs font-mono tabular-nums font-bold text-light-on-surface dark:text-dark-on-surface">
                                {formatIngressDate(ev.ingressDate, isEn)}
                              </div>
                              <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {formatIngressTime(ev.ingressDate, isEn)} ·{' '}
                                <span className="text-amber-700 dark:text-amber-300 font-semibold">
                                  {formatCountdown(ev.daysFromAnchor, isEn)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                            {ev.isRetrograde ? (
                              <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 font-semibold">
                                {isEn ? 'Retrograde Entry' : 'वक्री प्रवेश'}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-teal-500/15 text-teal-800 dark:text-teal-300 font-semibold">
                                {isEn ? 'Direct Entry' : 'मार्गी प्रवेश'}
                              </span>
                            )}
                            {ev.dignity !== 'neutral' && (
                              <span className="px-2 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                                {isEn ? ev.dignityLabelEn : ev.dignityLabelHi}
                              </span>
                            )}
                            {ev.natalMoonHouse !== undefined && (
                              <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-medium">
                                {isEn
                                  ? `House ${ev.natalMoonHouse} from Moon`
                                  : `चन्द्र से ${ev.natalMoonHouse}वाँ भाव`}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Panel: Next Ingress per Graha */}
        <section className="lg:col-span-5 rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-xs">
          <div className="pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <h2 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Next Sign Change by Planet' : 'प्रत्येक ग्रह का अगला राशि परिवर्तन'}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Current position and nearest upcoming Graha Gochar date for all 9 Vedic bodies.'
                : 'नवग्रहों की वर्तमान राशि और आगामी सबसे निकटवर्ती गोचर तिथि।'}
            </p>
          </div>

          <div className="mt-3 flex flex-col gap-2.5">
            {ALL_PLANET_ORDER.map((pKey) => {
              const track = timelineData.tracks.find((t) => t.planetKey === pKey);
              const nextEv = timelineData.nextIngressByPlanet[pKey];
              if (!track) return null;

              return (
                <button
                  key={pKey}
                  type="button"
                  onClick={() => {
                    setFilterGroup(pKey);
                    if (pKey === 'moon' && horizonDays > 180) {
                      setHorizonDays(30);
                    }
                    if (nextEv && nextEv.daysFromAnchor <= horizonDays) {
                      handleSelectAndFocus(nextEv);
                    }
                  }}
                  className={`w-full text-left rounded-xl p-3 border transition-colors flex items-center justify-between gap-3 ${
                    filterGroup === pKey
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                      : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 hover:border-light-primary/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0"
                      style={{ backgroundColor: track.color }}
                    >
                      {track.symbol}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                          {isEn ? track.planetNameEn : track.planetNameHi}
                        </span>
                        {track.isCurrentlyRetrograde && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-500/15 text-rose-700 dark:text-rose-300">
                            {isEn ? 'R' : 'वक्री'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {isEn ? `Now in ${track.currentRashiEn}` : `वर्तमान: ${track.currentRashiHi}`}
                        {nextEv && (
                          <span className="text-light-primary dark:text-dark-primary font-semibold">
                            {' '}
                            → {isEn ? nextEv.toRashiEn : nextEv.toRashiHi}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {nextEv ? (
                      <>
                        <div className="text-xs font-mono tabular-nums font-bold text-light-on-surface dark:text-dark-on-surface">
                          {formatIngressDate(nextEv.ingressDate, isEn)}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-300">
                          {formatCountdown(nextEv.daysFromAnchor, isEn)}
                        </div>
                      </>
                    ) : (
                      <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? '> 2.5 yrs' : '> २.५ वर्ष'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
