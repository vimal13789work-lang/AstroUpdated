import React, { useEffect, useMemo, useRef, useState } from 'react';
import { INDIAN_CITIES } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { calculateAshtakootaMilan } from '../../lib/ashtakootaMilan';
import { pickLang } from '../../lib/i18n';
import {
  DAILY_MOOD_CONFIGS,
  DailyCheckinMoodId,
  ObservatoryAspectKind,
  ObservatoryChartMode,
  ObservatoryDashaHighlight,
  ObservatoryPerspectiveFrame,
  ObservatorySavHouseItem,
  ObservatoryVargaChart,
  RASHI_NAMES_EN,
  buildObservatorySceneData,
  computeObservatoryExtras,
  getMoodLabel,
  loadTodayMoodEntry,
  saveTodayMoodEntry,
} from '../../lib/observatory3d';
import {
  PlanetKey,
  RASHI_NAMES_HI,
  calculateVedicKundali,
} from '../../lib/vedicKundali';
import { PanchangData, calculateVedicPanchang } from '../../lib/vedicPanchang';
import { CelestialSphere3DCanvas } from './CelestialSphere3DCanvas';
import { PLANET_NAME_EN } from './KundaliChartVisuals';
import {
  PlanetaryIngressEvent,
  TransitHorizonDays,
  TransitPlanetFilterGroup,
  computeUpcomingPlanetaryIngresses,
  planetMatchesFilter,
} from '../../lib/planetaryIngress';
import {
  HoveredIngressInfo,
  TransitIngress3DHandle,
  TransitIngress3DWebGL,
  TransitViewPreset,
} from './TransitIngress3DWebGL';
import type { KhagolStageTab } from '../../types/navigation';


interface LiveOrreryTransitViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  onSelectDate?: (date: Date) => void;
  initialMode?: ObservatoryChartMode;
  initialStage?: KhagolStageTab;
  launchNonce?: number;
  initialIngressId?: string;
  initialFilterGroup?: TransitPlanetFilterGroup;
  initialHorizonDays?: TransitHorizonDays;
  showProfileSelector?: boolean;
}

const INGRESS_PLANET_CHIPS: {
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

const INGRESS_HORIZON_OPTIONS: { days: TransitHorizonDays; hi: string; en: string }[] = [
  { days: 30, hi: '३० दिन', en: '30 Days' },
  { days: 180, hi: '६ माह', en: '6 Months' },
  { days: 365, hi: '१२ माह', en: '12 Months' },
  { days: 730, hi: '२४ माह', en: '24 Months' },
];

const PLANET_ICON_MAP: Record<PlanetKey, string> = {
  sun: 'wb_sunny',
  moon: 'nightlight',
  mars: 'local_fire_department',
  mercury: 'psychology',
  jupiter: 'auto_awesome',
  venus: 'diamond',
  saturn: 'hourglass_top',
  rahu: 'eclipse',
  ketu: 'blur_on',
};

const PLANET_COLOR_MAP: Record<PlanetKey, string> = {
  sun: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30',
  moon: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/30',
  mars: 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/30',
  mercury: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  jupiter: 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
  venus: 'text-pink-600 dark:text-pink-400 bg-pink-500/10 border-pink-500/30',
  saturn: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
  rahu: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/30',
  ketu: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/30',
};

export const LiveOrreryTransitView: React.FC<LiveOrreryTransitViewProps> = ({
  panchang,
  selectedDate,
  onSelectDate,
  initialMode,
  initialStage,
  launchNonce,
  initialIngressId,
  initialFilterGroup,
  initialHorizonDays,
  showProfileSelector = false,
}) => {
  const { languageMode, isDarkMode } = useAppSettings();
  const {
    kundali,
    ashtakavargaReport,
    dasha,
    activeProfileId,
    selectedPartnerId,
    selectedPartnerProfile,
    effectiveMilanPerson1,
    effectiveMilanPerson2,
    savedProfiles,
    selectFamilyProfile,
    selectPartnerProfile,
  } = useUserProfile();
  const isEn = languageMode === 'en';

  const [stageTab, setStageTab] = useState<KhagolStageTab>(initialStage ?? 'sphere');
  const [chartMode, setChartMode] = useState<ObservatoryChartMode>(
    initialMode ?? 'natal'
  );
  const [ingressHorizonDays, setIngressHorizonDays] = useState<TransitHorizonDays>(
    initialHorizonDays ?? 365
  );
  const [ingressFilterGroup, setIngressFilterGroup] = useState<TransitPlanetFilterGroup>(
    initialFilterGroup ?? 'all-major'
  );
  const [selectedIngressId, setSelectedIngressId] = useState<string | null>(
    initialIngressId ?? null
  );
  const [ingressFocusRequest, setIngressFocusRequest] = useState<{
    eventId: string;
    nonce: number;
  } | null>(null);
  const [ingressViewPreset, setIngressViewPreset] = useState<TransitViewPreset>('helix');
  const [ingressHoveredInfo, setIngressHoveredInfo] = useState<HoveredIngressInfo | null>(null);
  const [ingressFallback2D, setIngressFallback2D] = useState(false);
  const [isIngressFullscreen, setIsIngressFullscreen] = useState(false);
  const ingressWebglRef = useRef<TransitIngress3DHandle | null>(null);
  const ingressStageRef = useRef<HTMLDivElement | null>(null);
  const [ingressStageSize, setIngressStageSize] = useState({ width: 640, height: 480 });

  useEffect(() => {
    if (initialMode) {
      setChartMode(initialMode);
    }
    if (initialStage) {
      setStageTab(initialStage);
    }
    if (initialHorizonDays) {
      setIngressHorizonDays(initialHorizonDays);
    }
    if (initialFilterGroup) {
      setIngressFilterGroup(initialFilterGroup);
    }
    if (initialIngressId) {
      setSelectedIngressId(initialIngressId);
      setIngressFocusRequest({ eventId: initialIngressId, nonce: Date.now() });
    }
  }, [initialMode, initialStage, initialHorizonDays, initialFilterGroup, initialIngressId, launchNonce]);

  const [selectedPlanetKey, setSelectedPlanetKey] = useState<PlanetKey>('sun');
  const [focusRequest, setFocusRequest] = useState<{
    key: PlanetKey;
    nonce: number;
  } | null>(null);
  const [activeAspects, setActiveAspects] = useState<Set<ObservatoryAspectKind>>(
    () => new Set<ObservatoryAspectKind>(['parashari', 'trine', 'conjunction'])
  );
  const [autoRotate, setAutoRotate] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });

  const [dayOffset, setDayOffset] = useState<number>(0);
  const [timeMinutes, setTimeMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });
  const [isTimePlaying, setIsTimePlaying] = useState<boolean>(false);
  const [isObservatoryFullscreen, setIsObservatoryFullscreen] = useState<boolean>(false);
  const [observatoryCityId, setObservatoryCityId] = useState<string>(panchang.city.id);
  const [vargaChart, setVargaChart] = useState<ObservatoryVargaChart>('d1');
  const [perspectiveFrame, setPerspectiveFrame] =
    useState<ObservatoryPerspectiveFrame>('geocentric');

  useEffect(() => {
    setObservatoryCityId(panchang.city.id);
  }, [panchang.city.id]);

  // Mood-to-Graha Daily Check-in
  const [loggedMoodId, setLoggedMoodId] = useState<DailyCheckinMoodId | null>(
    () => loadTodayMoodEntry(selectedDate)?.moodId ?? null
  );
  const checkinSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const stored = loadTodayMoodEntry(selectedDate);
    setLoggedMoodId(stored?.moodId ?? null);
  }, [selectedDate]);

  // Smooth ephemeris playback when user clicks Play on the Time Scrubber
  useEffect(() => {
    if (!isTimePlaying) return;
    const id = window.setInterval(() => {
      setDayOffset((prev) => (prev >= 30 ? -30 : prev + 1));
    }, 650);
    return () => window.clearInterval(id);
  }, [isTimePlaying]);

  const activeObservatoryDate = useMemo(() => {
    const d = new Date(selectedDate.getTime());
    d.setDate(d.getDate() + dayOffset);
    d.setHours(Math.floor(timeMinutes / 60), timeMinutes % 60, 0, 0);
    return d;
  }, [selectedDate, dayOffset, timeMinutes]);

  const formattedTimeStr = useMemo(() => {
    const hh = String(Math.floor(timeMinutes / 60)).padStart(2, '0');
    const mm = String(timeMinutes % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }, [timeMinutes]);

  const handleResetToNow = () => {
    setIsTimePlaying(false);
    setDayOffset(0);
    const now = new Date();
    setTimeMinutes(now.getHours() * 60 + now.getMinutes());
  };

  const partnerCity = useMemo(
    () =>
      INDIAN_CITIES.find((c) => c.id === effectiveMilanPerson2.cityId) ??
      panchang.city,
    [effectiveMilanPerson2.cityId, panchang.city]
  );

  const primaryCity = useMemo(
    () =>
      INDIAN_CITIES.find((c) => c.id === effectiveMilanPerson1.cityId) ??
      panchang.city,
    [effectiveMilanPerson1.cityId, panchang.city]
  );

  const partnerKundali = useMemo(() => {
    return calculateVedicKundali({
      name: effectiveMilanPerson2.name,
      birthDateStr: effectiveMilanPerson2.birthDateStr,
      birthTimeStr: effectiveMilanPerson2.birthTimeStr,
      city: partnerCity,
      referenceDate: activeObservatoryDate,
    });
  }, [effectiveMilanPerson2, partnerCity, activeObservatoryDate]);

  const milanReport = useMemo(
    () =>
      calculateAshtakootaMilan(
        {
          name: effectiveMilanPerson1.name,
          birthDateStr: effectiveMilanPerson1.birthDateStr,
          birthTimeStr: effectiveMilanPerson1.birthTimeStr,
          city: primaryCity,
        },
        {
          name: effectiveMilanPerson2.name,
          birthDateStr: effectiveMilanPerson2.birthDateStr,
          birthTimeStr: effectiveMilanPerson2.birthTimeStr,
          city: partnerCity,
        },
        activeObservatoryDate
      ),
    [effectiveMilanPerson1, effectiveMilanPerson2, primaryCity, partnerCity, activeObservatoryDate]
  );

  const activeCity = useMemo(
    () =>
      INDIAN_CITIES.find((c) => c.id === observatoryCityId) ?? panchang.city,
    [observatoryCityId, panchang.city]
  );

  const cityOptions = useMemo(() => {
    const featuredIds = [
      'delhi',
      'varanasi',
      'ujjain',
      'mumbai',
      'jaipur',
      'bengaluru',
      'kolkata',
      'chennai',
      'hyderabad',
      'haridwar',
      'dwarka',
      'puri',
      'kathmandu',
      'dubai',
      'singapore',
      'tokyo',
      'sydney',
      'london',
      'newyork',
      'sanfrancisco',
    ];
    const idSet = new Set<string>([panchang.city.id, ...featuredIds]);
    return Array.from(idSet)
      .map((id) => INDIAN_CITIES.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => ({
        id: c.id,
        labelHi: c.nameHi,
        labelEn: c.nameEn ? c.nameEn.split(' ')[0] : c.nameHi,
      }));
  }, [panchang.city.id]);

  const activeCityPanchang = useMemo(
    () => calculateVedicPanchang(activeObservatoryDate, activeCity),
    [activeObservatoryDate, activeCity]
  );

  const savHouses = useMemo<ObservatorySavHouseItem[]>(
    () =>
      ashtakavargaReport.houses.map((h) => ({
        houseNumber: h.houseNumber,
        rashiIndex: h.rashiIndex,
        savBindus: h.savBindus,
        tier: h.tier,
      })),
    [ashtakavargaReport.houses]
  );

  const dashaHighlight = useMemo<ObservatoryDashaHighlight>(
    () => ({
      mahadashaKey: (dasha?.activeMahadasha?.planet?.key as PlanetKey | undefined) ?? null,
      antardashaKey: (dasha?.activeAntardasha?.planet?.key as PlanetKey | undefined) ?? null,
      mahadashaLabelHi: dasha?.activeMahadasha?.planet?.nameHi ?? '',
      antardashaLabelHi: dasha?.activeAntardasha?.planet?.nameHi ?? '',
    }),
    [dasha]
  );

  const sceneData = useMemo(
    () =>
      buildObservatorySceneData({
        natalKundali: kundali,
        transitDate: activeObservatoryDate,
        city: activeCity,
        mode: chartMode,
        partnerKundali,
        vargaChart,
        dashaHighlight,
        savHouses,
      }),
    [
      kundali,
      activeObservatoryDate,
      activeCity,
      chartMode,
      partnerKundali,
      vargaChart,
      dashaHighlight,
      savHouses,
    ]
  );

  const observatoryExtras = useMemo(
    () =>
      computeObservatoryExtras({
        natalKundali: kundali,
        transitKundali: sceneData.transitKundali,
        transitDate: activeObservatoryDate,
        city: activeCity,
        peakTransits: sceneData.peakTransits,
        dasha,
        ashtakavargaReport,
        panchang: activeCityPanchang,
        mode: chartMode,
      }),
    [
      kundali,
      sceneData.transitKundali,
      sceneData.peakTransits,
      activeObservatoryDate,
      activeCity,
      dasha,
      ashtakavargaReport,
      activeCityPanchang,
      chartMode,
    ]
  );

  const toggleAspect = (kind: ObservatoryAspectKind) => {
    setActiveAspects((prev) => {
      const next = new Set(prev);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
  };

  const handleSelectMood = (moodId: DailyCheckinMoodId, rulingPlanet: PlanetKey) => {
    setLoggedMoodId(moodId);
    setSelectedPlanetKey(rulingPlanet);
    saveTodayMoodEntry(selectedDate, moodId, rulingPlanet);
  };

  const focusPlanetIn3D = (key: PlanetKey) => {
    setSelectedPlanetKey(key);
    setFocusRequest({ key, nonce: Date.now() });
  };

  const activeMoodConfig = DAILY_MOOD_CONFIGS.find((m) => m.id === loggedMoodId) ?? null;
  const topPeakTransit = sceneData.peakTransits[0] ?? null;

  const formattedDateStr = activeObservatoryDate.toLocaleDateString(
    isEn ? 'en-US' : 'hi-IN',
    {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }
  );

  const selectedPlanetAspects = useMemo(
    () =>
      sceneData.aspects.filter(
        (a) =>
          activeAspects.has(a.kind) &&
          (a.fromKey === selectedPlanetKey || a.toKey === selectedPlanetKey)
      ),
    [sceneData.aspects, activeAspects, selectedPlanetKey]
  );

  const topNavagrahaHeaderSummary = useMemo(() => {
    const sun = kundali.planets.find((p) => p.key === 'sun');
    const moon = kundali.planets.find((p) => p.key === 'moon');
    if (isEn) {
      return `${kundali.name || 'Native'} · Sun ${sun ? `${RASHI_NAMES_EN[sun.rashiIndex]} ${sun.degreeFormatted}` : ''} · Moon ${moon ? `${RASHI_NAMES_EN[moon.rashiIndex]} ${moon.degreeFormatted}` : ''} · Rising ${RASHI_NAMES_EN[kundali.lagnaRashiIndex]}`;
    }
    return `${kundali.name || 'जातक'} · सूर्य ${sun ? `${sun.rashiNameHi} ${sun.degreeFormatted}` : ''} · चन्द्र ${moon ? `${moon.rashiNameHi} ${moon.degreeFormatted}` : ''} · लग्न ${kundali.lagnaRashiNameHi}`;
  }, [kundali, isEn]);

  const detailsSectionRef = useRef<HTMLDivElement | null>(null);

  const pakshaSummary = `${
    panchang.isShuklaPaksha
      ? isEn
        ? 'Shukla Paksha'
        : 'शुक्ल पक्ष'
      : isEn
        ? 'Krishna Paksha'
        : 'कृष्ण पक्ष'
  } · ${Math.round(panchang.moonIllumination)}%`;

  const moonPhaseAngleValue = useMemo(() => {
    const s = sceneData.transitKundali.planets.find((p) => p.key === 'sun');
    const m = sceneData.transitKundali.planets.find((p) => p.key === 'moon');
    return s && m
      ? (((m.siderealLon - s.siderealLon) % 360) + 360) % 360
      : panchang.moonPhaseAngle;
  }, [panchang.moonPhaseAngle, sceneData.transitKundali.planets]);

  const lagnaRashiLabel = isEn
    ? `ASC ${observatoryExtras.lagnaRashiNameEn} ${observatoryExtras.lagnaDegreeFormatted}`
    : `लग्न ${observatoryExtras.lagnaRashiNameHi} ${observatoryExtras.lagnaDegreeFormatted}`;

  const toggleIngressFullscreen = async () => {
    const next = !isIngressFullscreen;
    setIsIngressFullscreen(next);
    if (next) {
      try {
        if (
          ingressStageRef.current &&
          document.fullscreenEnabled &&
          !document.fullscreenElement
        ) {
          await ingressStageRef.current.requestFullscreen?.();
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
        setIsIngressFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    if (!isIngressFullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        toggleIngressFullscreen();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isIngressFullscreen]);

  useEffect(() => {
    if (stageTab !== 'ingress') {
      setIngressHoveredInfo(null);
      setIsIngressFullscreen(false);
      return;
    }
    const el = ingressStageRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r && r.width > 0 && r.height > 0) {
        setIngressStageSize({ width: r.width, height: r.height });
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [stageTab]);

  const natalMoonRashiIndex = useMemo(
    () => kundali.planets.find((p) => p.key === 'moon')?.rashiIndex,
    [kundali.planets]
  );

  const ingressAnchorDate = useMemo(() => {
    const d = new Date(selectedDate);
    d.setHours(12, 0, 0, 0);
    return d;
  }, [selectedDate]);

  const ingressTimelineData = useMemo(() => {
    if (stageTab !== 'ingress') return null;
    return computeUpcomingPlanetaryIngresses({
      anchorDate: ingressAnchorDate,
      horizonDays: ingressHorizonDays,
      natalMoonRashiIndex,
      natalLagnaRashiIndex: kundali.lagnaRashiIndex,
    });
  }, [
    stageTab,
    ingressAnchorDate,
    ingressHorizonDays,
    natalMoonRashiIndex,
    kundali.lagnaRashiIndex,
  ]);

  const focusedIngressPlanetKey: PlanetKey | null = useMemo(() => {
    if (
      ingressFilterGroup !== 'all-major' &&
      ingressFilterGroup !== 'slow' &&
      ingressFilterGroup !== 'fast'
    ) {
      return ingressFilterGroup;
    }
    return null;
  }, [ingressFilterGroup]);

  const visibleIngressTracks = useMemo(() => {
    if (!ingressTimelineData) return [];
    return ingressTimelineData.tracks.filter((t) => {
      if (ingressHorizonDays === 30 && ingressFilterGroup === 'all-major') return true;
      return planetMatchesFilter(t.planetKey, ingressFilterGroup);
    });
  }, [ingressTimelineData, ingressFilterGroup, ingressHorizonDays]);

  const visibleIngresses = useMemo(() => {
    if (!ingressTimelineData) return [];
    return ingressTimelineData.ingresses.filter((ev) => {
      if (ingressHorizonDays === 30 && ingressFilterGroup === 'all-major') return true;
      return planetMatchesFilter(ev.planetKey, ingressFilterGroup);
    });
  }, [ingressTimelineData, ingressFilterGroup, ingressHorizonDays]);

  useEffect(() => {
    setIngressHoveredInfo(null);
    if (visibleIngresses.length === 0) {
      setSelectedIngressId(null);
      return;
    }
    if (!selectedIngressId || !visibleIngresses.some((e) => e.id === selectedIngressId)) {
      setSelectedIngressId(visibleIngresses[0].id);
    }
  }, [visibleIngresses, selectedIngressId]);

  const selectedIngressEvent = useMemo(
    () =>
      visibleIngresses.find((e) => e.id === selectedIngressId) ??
      visibleIngresses[0] ??
      null,
    [visibleIngresses, selectedIngressId]
  );

  const handleSelectIngressEvent = (ev: PlanetaryIngressEvent) => {
    setSelectedIngressId(ev.id);
    setIngressFocusRequest((prev) => ({
      eventId: ev.id,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  };

  const clampedIngressTooltip = useMemo(() => {
    if (!ingressHoveredInfo) return null;
    const tipW = 248;
    const tipH = 112;
    const pad = 12;
    const left = Math.max(
      pad,
      Math.min(ingressStageSize.width - tipW - pad, ingressHoveredInfo.x + 14)
    );
    const top = Math.max(
      pad,
      Math.min(ingressStageSize.height - tipH - pad, ingressHoveredInfo.y - 36)
    );
    return { ...ingressHoveredInfo, left, top };
  }, [ingressHoveredInfo, ingressStageSize]);

  return (
    <div className="flex flex-col">
      {/* Unified 3D Khagol Stage Switcher Bar (Single Entry Point for all Three.js 3D Visualizations) */}
      <div className="w-full border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-4 lg:px-6 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
            <span
              className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              3d_rotation
            </span>
            <span>
              {isEn ? '3D Khagol Interactive Engine' : '३D खगोल एकीकृत दर्शक'}
            </span>
            <span className="hidden sm:inline text-light-on-surface-variant dark:text-dark-on-surface-variant font-normal">
              · {isEn ? activeCity.nameEn?.split(' ')[0] || activeCity.nameHi : activeCity.nameHi}
            </span>
          </div>

          <div
            role="tablist"
            aria-label={isEn ? '3D Khagol Visualization Mode' : '३D खगोल दृश्य प्रकार'}
            className="inline-flex p-0.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={stageTab === 'sphere'}
              onClick={() => setStageTab('sphere')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                stageTab === 'sphere'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-2xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                public
              </span>
              <span>{isEn ? '3D Khagol Sphere' : '३D खगोल गोलक'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={stageTab === 'ingress'}
              onClick={() => setStageTab('ingress')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                stageTab === 'ingress'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-2xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                timeline
              </span>
              <span>{isEn ? '3D Ingress Helix' : '३D गोचर कुंडल'}</span>
            </button>
          </div>
        </div>
      </div>



      {/* Primary Unobstructed 3D Observatory Hero Viewport (Single WebGL Mount) */}
      <section
        aria-label={isEn ? '3D Vedic Celestial Observatory' : '३D वैदिक खगोल वेधशाला'}
        className={showProfileSelector ? 'w-full' : 'w-full rounded-2xl overflow-hidden'}
      >
        {stageTab === 'sphere' ? (
          <CelestialSphere3DCanvas
            primaryNodes={sceneData.primaryNodes}
            overlayNodes={sceneData.overlayNodes}
            aspects={sceneData.aspects}
            orbitalArcs={sceneData.orbitalArcs}
            mode={chartMode}
            selectedPlanetKey={selectedPlanetKey}
            onSelectPlanet={setSelectedPlanetKey}
            activeAspects={activeAspects}
            onToggleAspect={toggleAspect}
            autoRotate={autoRotate}
            onToggleAutoRotate={() => setAutoRotate((v) => !v)}
            partnerName={effectiveMilanPerson2.name}
            languageMode={languageMode}
            variant="observatory"
            fullBleed={showProfileSelector}
            focusRequest={focusRequest}
            moonPhaseAngle={moonPhaseAngleValue}
            isFullscreen={isObservatoryFullscreen}
            onToggleFullscreen={() => setIsObservatoryFullscreen((v) => !v)}
            observatoryControls={{
              onChangeMode: setChartMode,
              dayOffset,
              onChangeDayOffset: (offset: number) => {
                setIsTimePlaying(false);
                setDayOffset(offset);
              },
              isTimePlaying,
              onToggleTimePlaying: () => setIsTimePlaying((v) => !v),
              formattedDateStr,
              onApplyDate: onSelectDate
                ? () => {
                    onSelectDate(activeObservatoryDate);
                    setDayOffset(0);
                  }
                : undefined,
              coordinatesLabel: `${activeCity.lat.toFixed(1)}°N ${activeCity.lon.toFixed(1)}°E`,
              pakshaLabel: pakshaSummary,
              onJumpToDetails: () =>
                detailsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
              timeMinutes,
              onChangeTimeMinutes: setTimeMinutes,
              formattedTimeStr,
              onResetToNow: handleResetToNow,
              savHouses,
              dashaHighlight,
              telemetryByPlanet: observatoryExtras.telemetryByPlanet,
              grahanStatus: observatoryExtras.grahanStatus,
              twilightPhase: observatoryExtras.twilightPhase,
              lagnaLon: observatoryExtras.lagnaLon,
              lagnaRashiLabel,
              tourSteps: observatoryExtras.tourSteps,
              nativeSummaryLabel: topNavagrahaHeaderSummary,
              vargaChart,
              onChangeVargaChart: setVargaChart,
              perspectiveFrame,
              onChangePerspectiveFrame: setPerspectiveFrame,
              selectedCityId: activeCity.id,
              onChangeCityId: setObservatoryCityId,
              cityOptions,
              heliocentricSnapshot: observatoryExtras.heliocentricSnapshot,
              yogaConstellations: observatoryExtras.yogaConstellations,
              solarSkyData: observatoryExtras.solarSkyData,
              yogataras: observatoryExtras.yogataras,
              sadeSatiZones: observatoryExtras.sadeSatiZones,
              ingressMilestones: observatoryExtras.ingressMilestones,
              moonNakshatraPlacement: observatoryExtras.moonNakshatraPlacement,
              nakshatraAsterisms: observatoryExtras.nakshatraAsterisms,
              sunSiderealLon: observatoryExtras.sunSiderealLon,
              ayanamsaDeg: observatoryExtras.ayanamsaDeg,
              nakshatraProfiles: observatoryExtras.nakshatraProfiles,
              moonTithiTrail: observatoryExtras.moonTithiTrail,
              bhavaCusps: observatoryExtras.bhavaCusps,
              chalitShiftedPlanets: observatoryExtras.chalitShiftedPlanets,
              digbalaPushkara: observatoryExtras.digbalaPushkara,
              celestialEvents: observatoryExtras.celestialEvents,
              natalKundali: kundali,
              transitKundali: sceneData.transitKundali,
              natalLagnaRashiIndex: kundali.lagnaRashiIndex,
            }}
          />
        ) : (
          <div className="max-w-7xl w-full mx-auto px-4 lg:px-6 pt-4 flex flex-col gap-3">
            {/* Horizon + Planet Filter Bar for 3D Ingress Helix */}
            <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `3D Graha Gochar Ingress Helix · ${visibleIngresses.length} sign transitions`
                    : `३D ग्रह गोचर कुंडल · ${visibleIngresses.length} राशि परिवर्तन`}
                </div>
                <div className="flex flex-wrap items-center gap-1 bg-light-surface-container dark:bg-dark-surface-container p-1 rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  {INGRESS_HORIZON_OPTIONS.map((opt) => (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => setIngressHorizonDays(opt.days)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        ingressHorizonDays === opt.days
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      {isEn ? opt.en : opt.hi}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {INGRESS_PLANET_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      setIngressFilterGroup(chip.id);
                      if (chip.id === 'moon' && ingressHorizonDays > 180) {
                        setIngressHorizonDays(30);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      ingressFilterGroup === chip.id
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-semibold'
                        : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary/50'
                    }`}
                  >
                    {isEn ? chip.en : chip.hi}
                  </button>
                ))}
              </div>
            </div>

            {/* Integrated 3D Gochar Ingress Helix Canvas */}
            <div className="rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden shadow-sm">
              <div
                ref={ingressStageRef}
                className={`relative ${
                  isIngressFullscreen
                    ? 'fixed inset-0 z-[100] w-screen h-screen bg-[#081115] p-4 sm:p-6 overflow-hidden flex flex-col justify-between shadow-2xl'
                    : 'w-full h-[460px] sm:h-[540px] lg:h-[580px] bg-[#f7f2e8] dark:bg-[#081115]'
                } transition-all duration-150`}
              >
                {!ingressFallback2D ? (
                  <TransitIngress3DWebGL
                    ref={ingressWebglRef}
                    tracks={visibleIngressTracks}
                    ingresses={visibleIngresses}
                    horizonDays={ingressHorizonDays}
                    anchorDate={ingressAnchorDate}
                    selectedIngressId={selectedIngressEvent?.id ?? null}
                    focusedPlanetKey={focusedIngressPlanetKey}
                    onSelectIngress={handleSelectIngressEvent}
                    onHoverIngress={setIngressHoveredInfo}
                    autoRotate={autoRotate}
                    isDark={isDarkMode}
                    isEn={isEn}
                    onWebGLUnavailable={() => setIngressFallback2D(true)}
                    focusRequest={ingressFocusRequest}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3">
                    <span className="material-symbols-outlined text-[40px] text-amber-600 dark:text-amber-400">
                      timeline
                    </span>
                    <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface max-w-md">
                      {isEn
                        ? 'WebGL 3D rendering is unavailable in this browser context.'
                        : 'इस ब्राउज़र में ३D WebGL उपलब्ध नहीं है।'}
                    </p>
                  </div>
                )}

                {!ingressFallback2D && (
                  <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1 p-1 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm">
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
                          setIngressViewPreset(preset.id);
                          ingressWebglRef.current?.setViewPreset(preset.id);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                          ingressViewPreset === preset.id
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">{preset.icon}</span>
                        <span>{isEn ? preset.en : preset.hi}</span>
                      </button>
                    ))}
                  </div>
                )}

                {!ingressFallback2D && (
                  <div className="absolute top-3 right-3 z-10 flex items-center gap-1 p-1 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm">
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
                      <span className="material-symbols-outlined text-[18px]">
                        {autoRotate ? 'pause_circle' : 'rotate_right'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => ingressWebglRef.current?.zoomIn()}
                      title={isEn ? 'Zoom In' : 'ज़ूम इन'}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                    >
                      <span className="material-symbols-outlined text-[18px]">add</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => ingressWebglRef.current?.zoomOut()}
                      title={isEn ? 'Zoom Out' : 'ज़ूम आउट'}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                    >
                      <span className="material-symbols-outlined text-[18px]">remove</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIngressViewPreset('helix');
                        ingressWebglRef.current?.resetOrbit();
                      }}
                      title={isEn ? 'Reset View' : 'रीसेट दृश्य'}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                    >
                      <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleIngressFullscreen}
                      aria-label={isIngressFullscreen ? 'Exit Fullscreen' : 'Fullscreen 3D Timeline'}
                      className={`h-8 px-2.5 rounded-lg flex items-center gap-1 font-semibold text-xs transition-colors ${
                        isIngressFullscreen
                          ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md'
                          : 'text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {isIngressFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                      </span>
                      <span className="hidden sm:inline">
                        {isIngressFullscreen
                          ? isEn
                            ? 'Exit'
                            : 'बंद'
                          : isEn
                            ? 'Fullscreen'
                            : 'पूर्णस्क्रीन'}
                      </span>
                    </button>
                  </div>
                )}

                {clampedIngressTooltip && (
                  <div
                    style={{ left: clampedIngressTooltip.left, top: clampedIngressTooltip.top }}
                    className="absolute z-20 w-[248px] pointer-events-none rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high p-3 shadow-lg text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                        {clampedIngressTooltip.event.symbol}{' '}
                        {isEn
                          ? clampedIngressTooltip.event.planetNameEn
                          : clampedIngressTooltip.event.planetNameHi}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 font-mono text-[10px] font-semibold">
                        {Math.round(clampedIngressTooltip.event.daysFromAnchor)}
                        {isEn ? 'd' : ' दिन'}
                      </span>
                    </div>
                    <div className="mt-1 font-semibold text-light-primary dark:text-dark-primary">
                      {isEn
                        ? `${clampedIngressTooltip.event.fromRashiEn} → ${clampedIngressTooltip.event.toRashiEn}`
                        : `${clampedIngressTooltip.event.fromRashiHi} → ${clampedIngressTooltip.event.toRashiHi}`}
                    </div>
                  </div>
                )}
              </div>

              {selectedIngressEvent && (
                <div className="border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/70 dark:bg-dark-surface-container/60 px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-base font-bold text-white shrink-0"
                      style={{ backgroundColor: selectedIngressEvent.color }}
                    >
                      {selectedIngressEvent.symbol}
                    </div>
                    <div>
                      <div className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                        {isEn
                          ? `${selectedIngressEvent.planetNameEn}: ${selectedIngressEvent.fromRashiEn} → ${selectedIngressEvent.toRashiEn}`
                          : `${selectedIngressEvent.planetNameHi} गोचर: ${selectedIngressEvent.fromRashiHi} → ${selectedIngressEvent.toRashiHi}`}
                      </div>
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? selectedIngressEvent.summaryEn : selectedIngressEvent.summaryHi}
                      </p>
                    </div>
                  </div>
                  <div className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                    {selectedIngressEvent.ingressDate.toLocaleDateString(
                      isEn ? 'en-US' : 'hi-IN',
                      { day: 'numeric', month: 'short', year: 'numeric' }
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Analytical Telemetry, Profile Selector & Cosmic Weather Below the 3D Viewport */}
      <div
        ref={detailsSectionRef}
        className={`${showProfileSelector ? 'max-w-7xl w-full mx-auto px-4 lg:px-6' : 'w-full'} py-6 flex flex-col gap-6`}
      >
        <header className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-headline text-2xl lg:text-3xl font-normal tracking-tight text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'AstroPI 3D Observatory' : 'AstroPI ३D खगोल वेधशाला'}
              </h1>
              <span className="font-mono text-xs text-light-primary dark:text-dark-primary tabular-nums">
                {isEn ? activeCity.nameEn?.split(' ')[0] || activeCity.nameHi : activeCity.nameHi} · {activeCity.lat.toFixed(2)}°N · {activeCity.lon.toFixed(2)}°E
              </span>
            </div>
            <p className="font-body text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {topNavagrahaHeaderSummary}
              {' · '}
              <span className="text-purple-700 dark:text-purple-300 font-medium">
                {isEn
                  ? observatoryExtras.sadeSatiZones.activeStatusEn
                  : observatoryExtras.sadeSatiZones.activeStatusHi}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {showProfileSelector && savedProfiles.length > 0 && (
              <>
                <select
                  value={activeProfileId}
                  onChange={(e) => selectFamilyProfile(e.target.value)}
                  aria-label={isEn ? 'Primary Kundali Profile' : 'प्राथमिक कुंडली'}
                  className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
                >
                  {savedProfiles.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.relationHi ? `${member.name} · ${member.relationHi}` : member.name}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedPartnerId}
                  onChange={(e) => selectPartnerProfile(e.target.value)}
                  aria-label={isEn ? 'Synastry Partner Profile' : '३D मिलान साथी'}
                  className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface"
                >
                  <option value="">
                    {isEn ? 'Synastry Partner...' : '३D मिलान साथी...'}
                  </option>
                  {savedProfiles.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.relationHi ? `${member.name} · ${member.relationHi}` : member.name}
                    </option>
                  ))}
                </select>
              </>
            )}

            <button
              type="button"
              onClick={() =>
                checkinSectionRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center',
                })
              }
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:opacity-90 text-xs font-medium whitespace-nowrap shrink-0 transition-opacity"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>{isEn ? 'Log daily check-in' : 'आज का मनोभाव दर्ज करें'}</span>
            </button>
          </div>
        </header>

        {/* Cosmic Weather 3-Column Strip (Below the 3D Stage) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {/* Card 1: Peak Daily Transit */}
          <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-2.5">
            <header className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-[11px] font-medium">
                {isEn ? 'Peak Transit' : 'उच्चतम गोचर'}
              </span>
              {topPeakTransit && (
                <span className="font-mono text-[11px] tabular-nums text-light-primary dark:text-dark-primary">
                  {topPeakTransit.orbFormatted} {isEn ? 'orb' : 'अंतर'}
                </span>
              )}
            </header>

            {topPeakTransit ? (
              <>
                <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `${topPeakTransit.transitNameEn} ${topPeakTransit.aspectLabelEn} ${topPeakTransit.natalNameEn}`
                    : `गोचर ${topPeakTransit.transitNameHi} · जन्म ${topPeakTransit.natalNameHi} (${topPeakTransit.aspectLabelHi})`}
                </h3>
                <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? topPeakTransit.summaryEn : topPeakTransit.summaryHi}
                </p>
                <div className="mt-auto flex items-center justify-between pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>
                    {isEn ? topPeakTransit.peakWindowEn : topPeakTransit.peakWindowHi}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                      focusPlanetIn3D(topPeakTransit.natalKey);
                    }}
                    className="font-body font-semibold text-light-primary dark:text-dark-primary hover:underline"
                  >
                    {isEn ? 'Focus 3D' : '३D में देखें'}
                  </button>
                </div>
              </>
            ) : (
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'No tight (<6°) Gochar orb on this date. Scrub the ephemeris bar to inspect upcoming peaks.'
                  : 'इस तिथि पर ६° से कम का सघन गोचर योग नहीं है। आगामी शिखर देखने हेतु समय स्क्रबर खिसकाएँ।'}
              </p>
            )}
          </article>

          {/* Card 2: Synastry Pulse & 1-Click 3D Dual-Ring Overlay */}
          <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-4 flex flex-col gap-3">
            <header className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Synastry Pulse' : 'कुंडली मिलान ३D युति'}
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {effectiveMilanPerson1.name} &amp; {effectiveMilanPerson2.name}
                </p>
              </div>
              <span className="font-mono text-sm font-semibold tabular-nums text-light-primary dark:text-dark-primary shrink-0">
                {milanReport.percentage}%
              </span>
            </header>

            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn
                ? `${milanReport.totalObtained}/36 Ashtakoota Gunas · ${milanReport.verdictTitleHi}. Overlay partner planets in the outer 3D ring.`
                : `${milanReport.totalObtained}/३६ अष्टकूट गुण (${milanReport.verdictTitleHi})। बाह्य ३D रिंग पर दोनों कुंडलियों के ग्रह-संयोग देखें।`}
            </p>

            {!selectedPartnerProfile && savedProfiles.length > 1 && (
              <select
                aria-label={isEn ? 'Choose family member for 3D Synastry' : '३D मिलान हेतु सदस्य चुनें'}
                value=""
                onChange={(e) => {
                  if (e.target.value) selectPartnerProfile(e.target.value);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="">
                  {isEn ? 'Pick member from Vault...' : 'कोष से साथी चुनें...'}
                </option>
                {savedProfiles.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.relationHi})
                  </option>
                ))}
              </select>
            )}

            <footer className="mt-auto flex items-center justify-end pt-1">
              <button
                type="button"
                onClick={() => {
                  setChartMode((prev) =>
                    prev === 'synastry' ? 'natal' : 'synastry'
                  );
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  chartMode === 'synastry'
                    ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                    : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  layers
                </span>
                <span>
                  {chartMode === 'synastry'
                    ? isEn
                      ? 'Exit 3D Synastry'
                      : 'सामान्य ३D दृश्य'
                    : isEn
                      ? 'Overlay in 3D'
                      : '३D में ओवरले करें'}
                </span>
              </button>
            </footer>
          </article>

          {/* Card 3: Guided Daily Check-in */}
          <article
            ref={checkinSectionRef}
            className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3"
          >
            <header className="flex flex-col gap-0.5">
              <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Guided Daily Check-in' : 'मनोभाव व ग्रह सक्रियता'}
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {activeMoodConfig
                  ? isEn
                    ? `Logged "${activeMoodConfig.labelEn}" — highlighting ${activeMoodConfig.planetLabelEn}`
                    : `"${activeMoodConfig.labelHi}" दर्ज · ${activeMoodConfig.planetLabelHi} सक्रिय`
                  : isEn
                    ? "How does today's sky feel? Tap to highlight its ruling planet."
                    : 'आज मन की स्थिति कैसी है? चुनकर संबंधित ग्रह देखें।'}
              </p>
            </header>

            <div className="flex flex-wrap items-center gap-1.5">
              {DAILY_MOOD_CONFIGS.map((m) => {
                const active = loggedMoodId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectMood(m.id, m.rulingPlanet)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high'
                    }`}
                  >
                    {getMoodLabel(m, languageMode)}
                  </button>
                );
              })}
            </div>

            {activeMoodConfig && (
              <div className="pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1 text-xs">
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? activeMoodConfig.guidanceEn : activeMoodConfig.guidanceHi}
                </p>
                <p className="font-medium text-light-primary dark:text-dark-primary">
                  {isEn ? 'Micro-Remedy: ' : 'सरल उपाय: '}
                  {isEn ? activeMoodConfig.remedyEn : activeMoodConfig.remedyHi}
                </p>
              </div>
            )}
          </article>
        </section>

        {/* Active Drishti Connections & Top Tightest Orbs Summary Strip */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Selected Planet Drishti Connections */}
        <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Active 3D Beams for ${PLANET_NAME_EN[selectedPlanetKey]}`
                : `${kundali.planets.find((p) => p.key === selectedPlanetKey)?.nameHi || ''} की सक्रिय दृष्टि व किरणें`}
            </h3>
            <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {selectedPlanetAspects.length} {isEn ? 'chords' : 'संयोग'}
            </span>
          </div>
          {selectedPlanetAspects.length > 0 ? (
            <div className="flex flex-col gap-2">
              {selectedPlanetAspects.slice(0, 6).map((asp) => {
                const balaVal = asp.balaScore ?? 0.58;
                const balaPct = Math.round(balaVal * 100);
                const virupas = asp.balaVirupas ?? Math.round(balaVal * 60);
                return (
                  <div
                    key={asp.id}
                    className="flex flex-col gap-1 text-xs py-1.5 border-b last:border-b-0 border-light-outline-variant/50 dark:border-dark-outline-variant/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: asp.color,
                            opacity: 0.45 + 0.55 * balaVal,
                          }}
                          aria-hidden="true"
                        />
                        <span className="text-light-on-surface dark:text-dark-on-surface truncate">
                          {isEn
                            ? `${asp.fromNameEn.split(' ')[0]} → ${asp.toNameEn.split(' ')[0]}`
                            : `${asp.fromNameHi} → ${asp.toNameHi}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface">
                          {isEn ? `${virupas}/60 Bala` : `${virupas}/60 बल`}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                          {isEn ? asp.labelEn : asp.labelHi}
                        </span>
                      </div>
                    </div>
                    <div className="h-1 w-full rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${balaPct}%`,
                          backgroundColor: asp.color,
                          opacity: 0.45 + 0.55 * balaVal,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Enable aspect filters on the 3D sphere or pick another planet to view beams.'
                : 'दृष्टि किरणें देखने के लिए ३D गोले के नीचे फ़िल्टर चालू करें या अन्य ग्रह चुनें।'}
            </p>
          )}
        </article>

        {/* Top 3 Tightest Active Gochar Orbs */}
        <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Tightest Active Gochar Orbs' : 'सर्वाधिक सघन गोचर योग (Orb Radar)'}
            </h3>
            <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {formattedDateStr}
            </span>
          </div>
          {sceneData.peakTransits.length > 0 ? (
            <div className="flex flex-col gap-2">
              {sceneData.peakTransits.slice(0, 4).map((pt) => (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => focusPlanetIn3D(pt.natalKey)}
                  className="text-left flex items-center justify-between gap-2 text-xs py-1.5 border-b last:border-b-0 border-light-outline-variant/50 dark:border-dark-outline-variant/50 hover:text-light-primary dark:hover:text-dark-primary transition-colors"
                >
                  <span className="truncate font-medium">
                    {isEn
                      ? `${pt.transitNameEn} ${pt.aspectLabelEn} ${pt.natalNameEn}`
                      : `गोचर ${pt.transitNameHi} · जन्म ${pt.natalNameHi}`}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums font-semibold text-light-primary dark:text-dark-primary shrink-0">
                    {pt.orbFormatted} · {isEn ? pt.peakWindowEn : pt.peakWindowHi}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'No tight orbs under 6° for the selected date.'
                : 'चयनित तिथि पर ६° के भीतर कोई सघन गोचर योग नहीं है।'}
            </p>
          )}
        </article>
      </section>

      {/* Complete 9-Planet Live Gochar Telemetry Grid */}
      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
          {isEn ? 'All 9 Planets Live Gochar Table' : 'सभी ९ ग्रहों की लाइव गोचर तालिका'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sceneData.transitKundali.planets.map((planet) => {
            const rashiHi = RASHI_NAMES_HI[planet.rashiIndex];
            const rashiEn = RASHI_NAMES_EN[planet.rashiIndex];
            const colorClass =
              PLANET_COLOR_MAP[planet.key] ??
              'text-primary bg-primary/10 border-primary/30';
            const iconName = PLANET_ICON_MAP[planet.key] ?? 'star';
            const tel = observatoryExtras.telemetryByPlanet[planet.key];
            const primaryMatchingNode = sceneData.primaryNodes.find((n) => n.key === planet.key);

            return (
              <article
                key={planet.key}
                onClick={() => setSelectedPlanetKey(planet.key)}
                className={`cursor-pointer rounded-lg border p-4 flex flex-col gap-3 transition-colors ${
                  selectedPlanetKey === planet.key
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/5 dark:bg-dark-primary/10'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center border shrink-0 ${colorClass}`}
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        {iconName}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                        {isEn ? PLANET_NAME_EN[planet.key] : planet.nameHi}
                      </h3>
                      <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? planet.nameHi : PLANET_NAME_EN[planet.key]}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-0.5 shrink-0 font-mono text-[10px] tabular-nums">
                    {planet.isRetrograde && (
                      <span className="font-bold text-red-600 dark:text-red-400">
                        {isEn ? 'Vakri (R)' : 'वक्री (R)'}
                      </span>
                    )}
                    {primaryMatchingNode?.isVargottama && (
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        {isEn ? 'Vargottama' : 'वर्गोत्तम'}
                      </span>
                    )}
                    {tel?.isCombust && (
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        {isEn ? 'Combust' : 'अस्त'}
                      </span>
                    )}
                    {tel?.inPlanetaryWarWith && (
                      <span className="font-bold text-orange-600 dark:text-orange-400">
                        {isEn ? 'Yuddha' : 'ग्रह युद्ध'}
                      </span>
                    )}
                    {tel?.isNakedEyeVisible && (
                      <span className="font-semibold text-sky-700 dark:text-sky-300">
                        {isEn ? 'Eye-Visible' : 'नेत्र-गोचर'}
                      </span>
                    )}
                    {tel && (
                      <span
                        className={
                          tel.isAboveHorizon
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-80'
                        }
                      >
                        {tel.isAboveHorizon ? '↑' : '↓'} {Math.round(tel.horizonAltDeg)}° ·{' '}
                        {tel.speedDegPerDay >= 0 ? '+' : ''}
                        {tel.speedDegPerDay.toFixed(2)}°/d
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-xs">
                  <div>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                      {isEn ? 'Rashi (Sign)' : 'राशि'}
                    </span>
                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? rashiEn : rashiHi}
                    </strong>
                  </div>
                  <div>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                      {isEn ? 'Sidereal Degree' : 'निरयण अंश'}
                    </span>
                    <strong className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                      {planet.degreeInRashi.toFixed(2)}°
                    </strong>
                  </div>
                  <div>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                      {isEn ? 'Nakshatra' : 'नक्षत्र'}
                    </span>
                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                      {planet.nakshatraNameHi} ({isEn ? 'P' : 'च'}.{planet.nakshatraPada})
                    </strong>
                  </div>
                  <div>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                      {isEn ? 'Nakshatra Lord' : 'नक्षत्र स्वामी'}
                    </span>
                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                      {planet.nakshatraLordHi}
                    </strong>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      </div>
    </div>
  );
};
