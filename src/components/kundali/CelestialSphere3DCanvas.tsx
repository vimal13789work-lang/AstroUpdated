import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ModelView } from '../../lib/phoneToEcliptic';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import {
  NakshatraConstellationPattern,
  ObservatoryAspectChord,
  ObservatoryAspectKind,
  ObservatoryBhavaCuspItem,
  ObservatoryCelestialEvent,
  ObservatoryChalitShiftItem,
  ObservatoryChartMode,
  ObservatoryCompareTarget,
  ObservatoryDashaHighlight,
  ObservatoryDigbalaPushkaraData,
  ObservatoryGrahanStatus,
  ObservatoryIngressMilestone,
  ObservatoryMoonNakshatraPlacement,
  ObservatoryMoonTithiTrail,
  ObservatoryNakshatraProfile,
  ObservatoryOrbitalArc,
  ObservatoryPairSynthesis,
  ObservatoryPerspectiveFrame,
  ObservatoryPlanetNode,
  ObservatoryPlanetTelemetry,
  ObservatorySadeSatiZones,
  ObservatorySavHouseItem,
  ObservatorySolarSkyData,
  ObservatoryTourStep,
  ObservatoryVargaChart,
  ObservatoryViewSpace,
  ObservatoryYogaConstellation,
  RASHI_SHORT_EN_SYMBOLS,
  SolarTwilightPhase,
  YogataraStarPoint,
  analyzeObservatoryPair,
} from '../../lib/observatory3d';
import {
  HeliocentricBodySnapshot,
  KundaliData,
  PlanetKey,
  RASHI_NAMES_HI,
} from '../../lib/vedicKundali';
import {
  buildAspectPracticalGuidance,
  buildPlanetQuickGuidance,
  classifyAspectPolarity,
} from '../../lib/aspectPracticalGuidance';
import { getPlanetPlainGuide } from '../../lib/plainLanguageGuidance';
import {
  ArmillaryViewPreset,
  CelestialArmillaryHandle,
  CelestialArmillaryWebGL,
  type DrishtiRays,
  Hovered3DInfo,
} from './CelestialArmillaryWebGL';

export type CelestialSphereVariant = 'observatory' | 'compact' | 'chart';

export interface ObservatoryDockControls {
  onChangeMode: (mode: ObservatoryChartMode) => void;
  dayOffset: number;
  onChangeDayOffset: (offset: number) => void;
  isTimePlaying: boolean;
  onToggleTimePlaying: () => void;
  formattedDateStr: string;
  onApplyDate?: () => void;
  coordinatesLabel?: string;
  pakshaLabel?: string;
  onJumpToDetails?: () => void;
  timeMinutes?: number;
  onChangeTimeMinutes?: (minutes: number) => void;
  formattedTimeStr?: string;
  onResetToNow?: () => void;
  savHouses?: ObservatorySavHouseItem[];
  dashaHighlight?: ObservatoryDashaHighlight;
  telemetryByPlanet?: Record<PlanetKey, ObservatoryPlanetTelemetry>;
  grahanStatus?: ObservatoryGrahanStatus;
  twilightPhase?: SolarTwilightPhase;
  lagnaLon?: number;
  lagnaRashiLabel?: string;
  tourSteps?: ObservatoryTourStep[];
  nativeSummaryLabel?: string;
  vargaChart?: ObservatoryVargaChart;
  onChangeVargaChart?: (varga: ObservatoryVargaChart) => void;
  perspectiveFrame?: ObservatoryPerspectiveFrame;
  onChangePerspectiveFrame?: (frame: ObservatoryPerspectiveFrame) => void;
  selectedCityId?: string;
  onChangeCityId?: (cityId: string) => void;
  cityOptions?: { id: string; labelHi: string; labelEn: string }[];
  heliocentricSnapshot?: HeliocentricBodySnapshot;
  yogaConstellations?: ObservatoryYogaConstellation[];
  solarSkyData?: ObservatorySolarSkyData | null;
  yogataras?: YogataraStarPoint[];
  sadeSatiZones?: ObservatorySadeSatiZones;
  ingressMilestones?: ObservatoryIngressMilestone[];
  moonNakshatraPlacement?: ObservatoryMoonNakshatraPlacement;
  nakshatraAsterisms?: NakshatraConstellationPattern[];
  sunSiderealLon?: number;
  ayanamsaDeg?: number;
  nakshatraProfiles?: ObservatoryNakshatraProfile[];
  moonTithiTrail?: ObservatoryMoonTithiTrail;
  bhavaCusps?: ObservatoryBhavaCuspItem[];
  chalitShiftedPlanets?: ObservatoryChalitShiftItem[];
  digbalaPushkara?: ObservatoryDigbalaPushkaraData;
  celestialEvents?: ObservatoryCelestialEvent[];
  natalKundali?: KundaliData;
  transitKundali?: KundaliData;
  natalLagnaRashiIndex?: number;
  onJumpToPracticalEffects?: () => void;
  aspectSummaryCounts?: { benefic: number; malefic: number };
}

interface CelestialSphere3DCanvasProps {
  showAdvice?: boolean;
  primaryNodes: ObservatoryPlanetNode[];
  overlayNodes: ObservatoryPlanetNode[];
  aspects: ObservatoryAspectChord[];
  orbitalArcs?: ObservatoryOrbitalArc[];
  mode: ObservatoryChartMode;
  selectedPlanetKey: PlanetKey;
  onSelectPlanet: (key: PlanetKey) => void;
  selectedAspectId?: string | null;
  onSelectAspect?: (aspect: ObservatoryAspectChord | null) => void;
  aspectFocusRequest?: { aspectId: string; nonce: number } | null;
  activeAspects: Set<ObservatoryAspectKind>;
  onToggleAspect: (kind: ObservatoryAspectKind) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  partnerName?: string;
  languageMode: AppLanguageMode;
  variant?: CelestialSphereVariant;
  onExpandObservatory?: () => void;
  focusRequest?: { key: PlanetKey; nonce: number } | null;
  moonPhaseAngle?: number;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  fullBleed?: boolean;
  observatoryControls?: ObservatoryDockControls;
  /** फ़ोन का साफ़ रूप: 3D पर कोई पट्टी नहीं; सारे पुराने औज़ार इस डिब्बे (पर्ची) में */
  phone?: { toolsHost: HTMLElement | null; height: string; /** चुना ग्रह सामने घूमे */ face: number | null; reset: number };
  drishti?: DrishtiRays | null;
  /** फ़ोन की दिशा यहाँ से 3D कैमरे तक जाती है */
  phoneViewSink?: React.MutableRefObject<((view: ModelView | null, near?: boolean) => void) | null>;
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  z: number;
  scale: number;
}

interface HitTarget {
  key: PlanetKey;
  node: ObservatoryPlanetNode;
  x: number;
  y: number;
  r: number;
}

function sphToCart(deg: number, latDeg: number, radius: number) {
  const rad = (deg * Math.PI) / 180;
  const lat = (latDeg * Math.PI) / 180;
  return {
    x: radius * Math.cos(lat) * Math.cos(rad),
    y: radius * Math.sin(lat),
    z: radius * Math.cos(lat) * Math.sin(rad),
  };
}

export const CelestialSphere3DCanvas: React.FC<CelestialSphere3DCanvasProps> = ({
  primaryNodes,
  overlayNodes,
  aspects,
  mode,
  selectedPlanetKey,
  onSelectPlanet,
  selectedAspectId: controlledAspectId,
  onSelectAspect: controlledOnSelectAspect,
  aspectFocusRequest,
  activeAspects,
  onToggleAspect,
  autoRotate,
  onToggleAutoRotate,
  partnerName,
  languageMode,
  variant = 'observatory',
  onExpandObservatory,
  focusRequest,
  moonPhaseAngle,
  orbitalArcs = [],
  isFullscreen: controlledFullscreen,
  onToggleFullscreen: controlledToggleFullscreen,
  fullBleed = false,
  observatoryControls,
  showAdvice = false,
  phone,
  phoneViewSink,
  drishti,
}) => {
  const isEn = languageMode === 'en';
  const isHinglish = languageMode === 'hinglish';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const webglRef = useRef<CelestialArmillaryHandle | null>(null);
  useEffect(() => {
    if (!phoneViewSink) return;
    phoneViewSink.current = (view, near) => webglRef.current?.setPhoneView(view, near);
    return () => { phoneViewSink.current = null; };
  }, [phoneViewSink]);
  const [useFallback2D, setUseFallback2D] = useState(false);
  const [viewPreset, setViewPreset] = useState<ArmillaryViewPreset>('oblique');
  const [hoveredTarget, setHoveredTarget] = useState<Hovered3DInfo | null>(null);
  const [internalSelectedAspectId, setInternalSelectedAspectId] = useState<string | null>(null);
  const [showShortcutsPopover, setShowShortcutsPopover] = useState(false);
  const [exploredNakIndex, setExploredNakIndex] = useState<number | null>(null);
  const [pinnedCompare, setPinnedCompare] = useState<ObservatoryCompareTarget | null>(null);
  const [pairTargetB, setPairTargetB] = useState<ObservatoryCompareTarget | null>(null);
  const [showOrbitalArcs, setShowOrbitalArcs] = useState(!phone);
  const [viewSpace, setViewSpace] = useState<ObservatoryViewSpace>('ecliptic');
  const [internalPerspectiveFrame, setInternalPerspectiveFrame] =
    useState<ObservatoryPerspectiveFrame>('geocentric');
  const isMobileScreen = typeof window !== 'undefined' && window.innerWidth < 768;
  /** फ़ोन पर पहले सिर्फ़ ग्रह का नाम और अंश, ताकि मॉडल दिखे; बाकी "जानकारी" छूने पर */
  const [detailsOpen, setDetailsOpen] = useState(!isMobileScreen);
  const [fastLoadMode, setFastLoadMode] = useState<boolean>(isMobileScreen);
  const [showNakshatraBelt, setShowNakshatraBelt] = useState(!phone);
  const [showNakshatraSphere, setShowNakshatraSphere] = useState<boolean>(false);
  const [showSavOverlay, setShowSavOverlay] = useState(false);
  const [showNodalPlane, setShowNodalPlane] = useState(!isMobileScreen);
  const [showYogas, setShowYogas] = useState(false);
  const [selectedYogaId, setSelectedYogaId] = useState<string | null>(null);
  const [showYogataras, setShowYogataras] = useState(false);
  const [showMuhuratArc, setShowMuhuratArc] = useState(!isMobileScreen);

  // Progressive Layer Deferral: Load core planets instantly, phase in outer sphere without blocking UI
  useEffect(() => {
    if (fastLoadMode) return;
    const timer = setTimeout(() => {
      setShowNodalPlane(true);
      setShowMuhuratArc(true);
      if (!isMobileScreen && variant !== 'compact') {
        setShowNakshatraSphere(true);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [fastLoadMode, isMobileScreen, variant]);
  const [showSadeSatiZones, setShowSadeSatiZones] = useState(false);
  const [showMoonTithiTrail, setShowMoonTithiTrail] = useState(false);
  const [showPrecessionSayana, setShowPrecessionSayana] = useState(false);
  const [precessionYears, setPrecessionYears] = useState(0);
  const [showEclipseCones, setShowEclipseCones] = useState(false);
  const [showBhavaChalit, setShowBhavaChalit] = useState(false);
  const [showDigbalaPushkara, setShowDigbalaPushkara] = useState(false);
  const [ecoMode, setEcoMode] = useState(false);
  const [showTelemetryDrawer, setShowTelemetryDrawer] = useState(false);
  const [tourStepIdx, setTourStepIdx] = useState<number | null>(null);
  const [snapshotStatus, setSnapshotStatus] = useState<'idle' | 'saved'>('idle');
  const [explodedFactor, setExplodedFactor] = useState(0);
  const [isDockCollapsed, setIsDockCollapsed] = useState(true);
  const [showTopTools, setShowTopTools] = useState(false);
  const [dockTab, setDockTab] = useState<'camera' | 'aspects' | 'ephemeris'>('camera');
  const [aspectPolarityFilter, setAspectPolarityFilter] = useState<'all' | 'benefic' | 'malefic'>('all');
  const [showCosmicSearch, setShowCosmicSearch] = useState(false);
  const [cosmicSearchQuery, setCosmicSearchQuery] = useState('');
  const [activeSceneLens, setActiveSceneLens] = useState<
    'essential' | 'nakshatra' | 'shakti' | 'karmic' | 'eclipse' | null
  >('essential');
  const cosmicSearchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedAspectId =
    controlledAspectId !== undefined ? controlledAspectId : internalSelectedAspectId;
  const handleSelectAspect = (asp: ObservatoryAspectChord | null) => {
    if (controlledOnSelectAspect) {
      controlledOnSelectAspect(asp);
    } else {
      setInternalSelectedAspectId(asp?.id ?? null);
    }
    if (asp) {
      setExploredNakIndex(null);
      setTourStepIdx(null);
    }
  };

  useEffect(() => {
    if (aspectFocusRequest?.aspectId) {
      window.setTimeout(() => {
        webglRef.current?.focusAspect(aspectFocusRequest.aspectId);
      }, 60);
    }
  }, [aspectFocusRequest]);

  const perspectiveFrame =
    observatoryControls?.perspectiveFrame ?? internalPerspectiveFrame;
  const handleSetPerspectiveFrame = (next: ObservatoryPerspectiveFrame) => {
    if (observatoryControls?.onChangePerspectiveFrame) {
      observatoryControls.onChangePerspectiveFrame(next);
    } else {
      setInternalPerspectiveFrame(next);
    }
    if (next === 'heliocentric' && viewSpace === 'horizon') {
      setViewSpace('ecliptic');
      handleSelectPreset('oblique');
    }
  };

  const [internalFullscreen, setInternalFullscreen] = useState(false);
  const isFullscreen =
    controlledFullscreen !== undefined ? controlledFullscreen : internalFullscreen;

  const nativeContainerFsRef = useRef(false);

  const toggleFullscreen = async () => {
    const next = !isFullscreen;
    if (controlledToggleFullscreen) {
      controlledToggleFullscreen();
    } else {
      setInternalFullscreen(next);
    }

    if (next) {
      try {
        const el = containerRef.current as
          | (HTMLDivElement & {
              webkitRequestFullscreen?: (opts?: FullscreenOptions) => Promise<void> | void;
            })
          | null;
        if (el && !document.fullscreenElement) {
          if (el.requestFullscreen) {
            nativeContainerFsRef.current = true;
            await el.requestFullscreen({ navigationUI: 'hide' }).catch(() => el.requestFullscreen());
          } else if (el.webkitRequestFullscreen) {
            nativeContainerFsRef.current = true;
            await el.webkitRequestFullscreen();
          }
        }
      } catch {
        nativeContainerFsRef.current = false;
      }
    } else {
      nativeContainerFsRef.current = false;
      try {
        if (document.fullscreenElement && document.fullscreenElement === containerRef.current) {
          await document.exitFullscreen?.();
        }
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && nativeContainerFsRef.current) {
        nativeContainerFsRef.current = false;
        if (controlledToggleFullscreen && isFullscreen) {
          controlledToggleFullscreen();
        } else {
          setInternalFullscreen(false);
        }
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, [isFullscreen, controlledToggleFullscreen]);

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
    setHoveredTarget(null);
  }, [primaryNodes, overlayNodes, mode, useFallback2D]);

  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  // Sync dark mode class observer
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

  // Fallback Canvas2D simulation state (only active if WebGL is unavailable)
  const simRef = useRef({
    yaw: -0.58,
    pitch: 0.46,
    zoom: 1.0,
    dragging: false,
    movedSinceDown: false,
    lastX: 0,
    lastY: 0,
    hitTargets: [] as HitTarget[],
  });

  const latestPropsRef = useRef({
    primaryNodes,
    overlayNodes,
    aspects,
    orbitalArcs,
    showOrbitalArcs,
    mode,
    selectedPlanetKey,
    activeAspects,
    autoRotate,
    isDark,
    isEn,
    moonPhaseAngle,
  });

  latestPropsRef.current = {
    primaryNodes,
    overlayNodes,
    aspects: aspects,
    orbitalArcs,
    showOrbitalArcs,
    mode,
    selectedPlanetKey,
    activeAspects,
    autoRotate,
    isDark,
    isEn,
    moonPhaseAngle,
  };

  const onSelectPlanetRef = useRef(onSelectPlanet);
  onSelectPlanetRef.current = onSelectPlanet;

  useEffect(() => {
    if (!useFallback2D) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(280, Math.floor(rect.width));
      const height = Math.max(300, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;

    const project = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number
    ): ProjectedPoint => {
      const { yaw, pitch, zoom } = simRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;

      const baseScale = Math.min(w, h) * 1.05;
      const fov = baseScale * zoom;
      const dist = 4.35;
      const scale = fov / (dist + z2);

      return {
        sx: w / 2 + x1 * scale,
        sy: h / 2 + y2 * scale,
        z: z2,
        scale,
      };
    };

    const drawRing = (
      radius: number,
      latDeg: number,
      color: string,
      lineWidth: number,
      w: number,
      h: number,
      dashed: boolean
    ) => {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      if (dashed) ctx.setLineDash([4, 5]);
      const steps = 90;
      for (let i = 0; i <= steps; i++) {
        const deg = (i / steps) * 360;
        const p3 = sphToCart(deg, latDeg, radius);
        const p2 = project(p3.x, p3.y, p3.z, w, h);
        if (i === 0) ctx.moveTo(p2.sx, p2.sy);
        else ctx.lineTo(p2.sx, p2.sy);
      }
      ctx.stroke();
      ctx.restore();
    };

    const renderFrame = () => {
      const props = latestPropsRef.current;
      const w = canvas.clientWidth || 600;
      const h = canvas.clientHeight || 480;

      ctx.clearRect(0, 0, w, h);

      if (props.autoRotate && !simRef.current.dragging) {
        simRef.current.yaw += 0.0022;
      }

      const ringOuterColor = props.isDark
        ? 'rgba(143, 211, 204, 0.34)'
        : 'rgba(0, 69, 65, 0.28)';
      const ringInnerColor = props.isDark
        ? 'rgba(190, 201, 199, 0.2)'
        : 'rgba(111, 121, 119, 0.26)';
      const equatorColor = props.isDark
        ? 'rgba(143, 211, 204, 0.26)'
        : 'rgba(15, 118, 110, 0.24)';
      const spokeColor = props.isDark
        ? 'rgba(190, 201, 199, 0.22)'
        : 'rgba(190, 201, 199, 0.65)';
      const labelFrontColor = props.isDark ? '#E1E3E2' : '#3F4947';
      const labelBackColor = props.isDark
        ? 'rgba(190, 201, 199, 0.42)'
        : 'rgba(111, 121, 119, 0.45)';
      const textMainColor = props.isDark ? '#E1E3E2' : '#191C1C';
      const nodeRingStroke = props.isDark ? '#111414' : '#FFFFFF';

      drawRing(1.52, 0, ringOuterColor, 1.5, w, h, false);
      drawRing(1.24, 0, ringInnerColor, 1, w, h, true);
      drawRing(0.88, 0, ringInnerColor, 1, w, h, true);

      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = equatorColor;
      ctx.lineWidth = 1.1;
      for (let i = 0; i <= 90; i++) {
        const a = (i / 90) * Math.PI * 2;
        const x = 1.52 * Math.cos(a);
        const y = 1.52 * Math.sin(a) * Math.sin(0.408);
        const z = 1.52 * Math.sin(a) * Math.cos(0.408);
        const p2 = project(x, y, z, w, h);
        if (i === 0) ctx.moveTo(p2.sx, p2.sy);
        else ctx.lineTo(p2.sx, p2.sy);
      }
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < 12; i++) {
        const deg = i * 30;
        const inner = sphToCart(deg, 0, 1.24);
        const outer = sphToCart(deg, 0, 1.52);
        const pIn = project(inner.x, inner.y, inner.z, w, h);
        const pOut = project(outer.x, outer.y, outer.z, w, h);

        ctx.beginPath();
        ctx.strokeStyle = spokeColor;
        ctx.lineWidth = 1;
        ctx.moveTo(pIn.sx, pIn.sy);
        ctx.lineTo(pOut.sx, pOut.sy);
        ctx.stroke();

        const labelPos = sphToCart(deg + 15, 0, 1.65);
        const pl = project(labelPos.x, labelPos.y, labelPos.z, w, h);
        ctx.fillStyle = pl.z < 0.2 ? labelFrontColor : labelBackColor;
        ctx.font = '500 11px "Space Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const rashiLabel = props.isEn
          ? `${RASHI_SHORT_EN_SYMBOLS[i].sym} ${RASHI_SHORT_EN_SYMBOLS[i].code}`
          : `${RASHI_SHORT_EN_SYMBOLS[i].sym} ${RASHI_NAMES_HI[i]}`;
        ctx.fillText(rashiLabel, pl.sx, pl.sy);
      }

      type ProjectedNode = ObservatoryPlanetNode & { p2: ProjectedPoint };
      const allProjected: ProjectedNode[] = [];
      const nodeMap = new Map<string, ProjectedNode>();

      props.primaryNodes.forEach((n) => {
        const pos3 = sphToCart(n.siderealLon, n.latDeg * 2.2, n.orbitRadius);
        const p2 = project(pos3.x, pos3.y, pos3.z, w, h);
        const item: ProjectedNode = { ...n, p2 };
        allProjected.push(item);
        nodeMap.set(n.id, item);
      });

      props.overlayNodes.forEach((n) => {
        const pos3 = sphToCart(n.siderealLon, n.latDeg * 2.2, n.orbitRadius);
        const p2 = project(pos3.x, pos3.y, pos3.z, w, h);
        const item: ProjectedNode = { ...n, p2 };
        allProjected.push(item);
        nodeMap.set(n.id, item);
      });

      if (props.showOrbitalArcs && props.orbitalArcs.length > 0) {
        props.orbitalArcs.forEach((arc) => {
          if (arc.points.length < 2) return;
          const isFocused = arc.planetKey === props.selectedPlanetKey;
          const baseAlpha = isFocused ? 0.9 : 0.36;
          const isSlowOuter = arc.spanDeg < 14;
          const strokeHex = arc.glowColor || arc.color;
          let last2: ProjectedPoint | null = null;

          for (let i = 1; i < arc.points.length; i++) {
            const pPrev = arc.points[i - 1];
            const pCurr = arc.points[i];
            const tPrev = pPrev.dayOffset / 30;
            const t = pCurr.dayOffset / 30;
            const fade = Math.pow(1 - t, isFocused ? 0.9 : 1.25);
            const rPrev =
              arc.orbitRadius +
              (arc.planetKey === 'moon'
                ? tPrev * 0.065
                : isSlowOuter
                  ? tPrev * 0.038
                  : 0);
            const rCurr =
              arc.orbitRadius +
              (arc.planetKey === 'moon'
                ? t * 0.065
                : isSlowOuter
                  ? t * 0.038
                  : 0);
            const a3 = sphToCart(pPrev.siderealLon, arc.latDeg * 2.2, rPrev);
            const b3 = sphToCart(pCurr.siderealLon, arc.latDeg * 2.2, rCurr);
            const a2 = project(a3.x, a3.y, a3.z, w, h);
            const b2 = project(b3.x, b3.y, b3.z, w, h);
            last2 = b2;

            ctx.save();
            ctx.lineCap = 'round';
            ctx.strokeStyle = strokeHex;
            // Outer glow aura pass
            ctx.beginPath();
            ctx.globalAlpha = baseAlpha * fade * 0.34;
            ctx.lineWidth = isFocused ? 6.5 : 4.2;
            ctx.moveTo(a2.sx, a2.sy);
            ctx.lineTo(b2.sx, b2.sy);
            ctx.stroke();

            // Crisp luminous core pass
            ctx.beginPath();
            ctx.globalAlpha = baseAlpha * fade;
            ctx.lineWidth = isFocused ? 2.1 : 1.25;
            ctx.moveTo(a2.sx, a2.sy);
            ctx.lineTo(b2.sx, b2.sy);
            ctx.stroke();
            ctx.restore();
          }

          if (last2) {
            ctx.save();
            ctx.globalAlpha = isFocused ? 0.92 : 0.52;
            ctx.fillStyle = strokeHex;
            ctx.beginPath();
            ctx.arc(last2.sx, last2.sy, isFocused ? 3.2 : 2.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        });
      }

      props.aspects.forEach((asp) => {
        if (!props.activeAspects.has(asp.kind)) return;
        const pa = nodeMap.get(asp.fromId);
        const pb = nodeMap.get(asp.toId);
        if (!pa || !pb) return;

        const isFocused =
          asp.fromKey === props.selectedPlanetKey ||
          asp.toKey === props.selectedPlanetKey;
        const bala = asp.balaScore ?? 0.58;

        const midX = (pa.p2.sx + pb.p2.sx) * 0.5;
        const midY = (pa.p2.sy + pb.p2.sy) * 0.5;
        const archLift = asp.kind === 'conjunction' ? 28 : 22 * Math.cos(simRef.current.pitch);
        const ctrlX = midX + (asp.kind === 'conjunction' ? (midX - w * 0.5) * 0.25 : 0);
        const ctrlY = midY - archLift;

        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = asp.color;
        ctx.globalAlpha = isFocused ? 0.52 + 0.46 * bala : 0.18 + 0.28 * bala;
        ctx.lineWidth = (isFocused ? 1.8 : 0.9) * (0.65 + 0.75 * bala);
        if (asp.dashed) {
          ctx.setLineDash([5, 4]);
        }
        ctx.moveTo(pa.p2.sx, pa.p2.sy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, pb.p2.sx, pb.p2.sy);
        ctx.stroke();
        ctx.restore();
      });

      const center2 = project(0, 0, 0, w, h);
      ctx.beginPath();
      ctx.arc(center2.sx, center2.sy, 7, 0, Math.PI * 2);
      ctx.fillStyle = props.isDark ? '#8FD3CC' : '#004541';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(center2.sx, center2.sy, 14, 0, Math.PI * 2);
      ctx.strokeStyle = props.isDark
        ? 'rgba(143, 211, 204, 0.35)'
        : 'rgba(0, 69, 65, 0.3)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      allProjected.sort((a, b) => b.p2.z - a.p2.z);
      const nextTargets: HitTarget[] = [];

      allProjected.forEach((n) => {
        const isPrimarySelected =
          n.key === props.selectedPlanetKey &&
          (n.layer === 'natal' || (props.mode === 'sky' && n.layer === 'transit'));
        const isTransitRing = props.mode === 'natal' && n.layer === 'transit';
        const isSynastryRing = n.layer === 'synastry';

        const radius =
          n.nodeRadius *
          (isPrimarySelected ? 1.28 : isTransitRing ? 0.85 : 1.0);

        if (isSynastryRing) {
          ctx.save();
          ctx.beginPath();
          ctx.strokeStyle = props.isDark
            ? 'rgba(255, 181, 157, 0.3)'
            : 'rgba(172, 52, 0, 0.26)';
          ctx.setLineDash([2, 3]);
          ctx.moveTo(center2.sx, center2.sy);
          ctx.lineTo(n.p2.sx, n.p2.sy);
          ctx.stroke();
          ctx.restore();
        }

        if (isPrimarySelected) {
          ctx.beginPath();
          ctx.arc(n.p2.sx, n.p2.sy, radius + 6, 0, Math.PI * 2);
          ctx.strokeStyle = n.color;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }

        ctx.save();
        ctx.globalAlpha = isTransitRing ? 0.68 : n.p2.z > 0.35 ? 0.72 : 1.0;

        if (n.key === 'moon' && !isSynastryRing) {
          const deg =
            typeof props.moonPhaseAngle === 'number'
              ? props.moonPhaseAngle
              : 180;
          const phaseNorm = ((deg % 360) + 360) % 360;
          const illum = (1 - Math.cos((phaseNorm * Math.PI) / 180)) / 2;
          ctx.beginPath();
          ctx.arc(n.p2.sx, n.p2.sy, radius, 0, Math.PI * 2);
          ctx.fillStyle = props.isDark ? '#1A2634' : '#2E3D4F';
          ctx.fill();

          if (illum > 0.03) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(n.p2.sx, n.p2.sy, radius, 0, Math.PI * 2);
            ctx.clip();
            const waxing = phaseNorm <= 180;
            const offset = (1 - illum) * radius * 2 * (waxing ? 1 : -1);
            ctx.beginPath();
            ctx.arc(n.p2.sx + offset * 0.5, n.p2.sy, radius * (0.55 + illum * 0.65), 0, Math.PI * 2);
            ctx.fillStyle = '#FFF7E2';
            ctx.fill();
            ctx.restore();
          }
          ctx.beginPath();
          ctx.arc(n.p2.sx, n.p2.sy, radius, 0, Math.PI * 2);
          ctx.strokeStyle = nodeRingStroke;
          ctx.lineWidth = isTransitRing ? 1.2 : 1.8;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(n.p2.sx, n.p2.sy, radius, 0, Math.PI * 2);
          ctx.fillStyle = isSynastryRing ? '#AC3400' : n.color;
          ctx.fill();
          ctx.strokeStyle = isSynastryRing ? '#FFDBD0' : nodeRingStroke;
          ctx.lineWidth = isTransitRing ? 1.2 : 1.8;
          ctx.stroke();
        }

        if (n.isRetrograde) {
          ctx.beginPath();
          ctx.setLineDash([3, 3]);
          ctx.arc(n.p2.sx, n.p2.sy, radius + 4, 0, Math.PI * 2);
          ctx.strokeStyle = props.isDark ? '#FB7185' : '#E11D48';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        const showLabel =
          !isTransitRing ||
          isPrimarySelected ||
          n.key === 'jupiter' ||
          n.key === 'saturn' ||
          n.key === 'moon';
        if (showLabel) {
          ctx.fillStyle = textMainColor;
          ctx.font = `${isPrimarySelected ? '700' : '500'} ${isTransitRing ? '10px' : '11px'} "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const shortName = props.isEn
            ? n.nameEn.split(' ')[0]
            : n.nameHi;
          const prefix = isSynastryRing ? 'P·' : isTransitRing ? 'G·' : '';
          ctx.fillText(
            `${n.symbol} ${prefix}${shortName}`,
            n.p2.sx + radius + 5,
            n.p2.sy
          );
          if (n.isRetrograde) {
            const retroText = props.isEn ? '℞ RETRO' : '℞ वक्री';
            ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
            const badgeW = ctx.measureText(retroText).width + 10;
            const bx = n.p2.sx + radius + 5;
            const by = n.p2.sy - 20;
            ctx.fillStyle = '#BE123C';
            ctx.beginPath();
            ctx.roundRect(bx, by, badgeW, 14, 4);
            ctx.fill();
            ctx.fillStyle = '#FFF1F2';
            ctx.fillText(retroText, bx + 5, by + 7.5);
          }
        }
        ctx.restore();

        nextTargets.push({
          key: n.key,
          node: n,
          x: n.p2.sx,
          y: n.p2.sy,
          r: Math.max(26, radius + 18),
        });
      });

      simRef.current.hitTargets = nextTargets;
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [useFallback2D]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    simRef.current.dragging = true;
    simRef.current.movedSinceDown = false;
    simRef.current.lastX = e.clientX;
    simRef.current.lastY = e.clientY;
    setHoveredTarget(null);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!simRef.current.dragging) {
      if (e.pointerType === 'touch') return;
      if (canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        const targets = simRef.current.hitTargets;
        let hit: HitTarget | null = null;
        for (let i = targets.length - 1; i >= 0; i--) {
          const t = targets[i];
          if (Math.hypot(cx - t.x, cy - t.y) <= t.r) {
            hit = t;
            break;
          }
        }
        canvasRef.current.style.cursor = hit ? 'pointer' : 'grab';
        setHoveredTarget(
          hit ? { target: { kind: 'planet', node: hit.node }, x: hit.x, y: hit.y } : null
        );
      }
      return;
    }
    const dx = e.clientX - simRef.current.lastX;
    const dy = e.clientY - simRef.current.lastY;
    const moveThreshold = e.pointerType === 'touch' ? 14 : 5;
    if (Math.hypot(dx, dy) > moveThreshold) {
      simRef.current.movedSinceDown = true;
    }
    simRef.current.yaw += dx * 0.008;
    simRef.current.pitch = Math.max(
      -1.2,
      Math.min(1.2, simRef.current.pitch + dy * 0.008)
    );
    simRef.current.lastX = e.clientX;
    simRef.current.lastY = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!simRef.current.dragging) return;
    simRef.current.dragging = false;
    if (!simRef.current.movedSinceDown && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const targets = simRef.current.hitTargets;
      for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        if (Math.hypot(cx - t.x, cy - t.y) <= t.r) {
          onSelectPlanetRef.current(t.key);
          break;
        }
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    simRef.current.zoom = Math.max(
      0.65,
      Math.min(2.6, simRef.current.zoom - e.deltaY * 0.0008)
    );
  };

  const handleZoomIn = () => {
    if (!useFallback2D) webglRef.current?.zoomIn();
    else simRef.current.zoom = Math.min(2.6, simRef.current.zoom + 0.2);
  };

  const handleZoomOut = () => {
    if (!useFallback2D) webglRef.current?.zoomOut();
    else simRef.current.zoom = Math.max(0.65, simRef.current.zoom - 0.2);
  };

  const handleResetOrbit = () => {
    setViewPreset('oblique');
    if (!useFallback2D) {
      webglRef.current?.resetOrbit();
    } else {
      simRef.current.yaw = -0.58;
      simRef.current.pitch = 0.46;
      simRef.current.zoom = 1.0;
    }
  };

  const handleFocusSelected = () => {
    if (!useFallback2D) {
      webglRef.current?.focusPlanet(selectedPlanetKey);
    } else {
      const node =
        primaryNodes.find((n) => n.key === selectedPlanetKey) ?? primaryNodes[0];
      if (node) {
        simRef.current.yaw = -(node.siderealLon * Math.PI) / 180 + Math.PI / 2;
        simRef.current.pitch = 0.35;
        simRef.current.zoom = 1.65;
      }
    }
  };

  const handleFocusMoonSky = () => {
    setShowNakshatraSphere(true);
    if (viewSpace === 'horizon') {
      setViewSpace('ecliptic');
    }
    if (perspectiveFrame === 'heliocentric') {
      handleSetPerspectiveFrame('geocentric');
    }
    onSelectPlanet('moon');
    window.setTimeout(() => {
      webglRef.current?.focusMoonNakshatra();
    }, 70);
  };

  const phoneFace = phone?.face ?? null;
  useEffect(() => {
    if (phoneFace === null) return;
    const t = window.setTimeout(() => webglRef.current?.focusLongitude(phoneFace, 2.5), 90);
    return () => window.clearTimeout(t);
  }, [phoneFace, phone?.reset]);

  const isSameCompareTarget = (
    a: ObservatoryCompareTarget | null,
    b: ObservatoryCompareTarget | null
  ): boolean => {
    if (!a || !b || a.kind !== b.kind) return false;
    if (a.kind === 'nakshatra' && b.kind === 'nakshatra') {
      return a.nakIndex === b.nakIndex;
    }
    if (a.kind === 'planet' && b.kind === 'planet') {
      return a.planetKey === b.planetKey && (a.layer ?? 'natal') === (b.layer ?? 'natal');
    }
    return false;
  };

  const handlePinOrCompare = (target: ObservatoryCompareTarget) => {
    setTourStepIdx(null);
    if (!pinnedCompare) {
      setPinnedCompare(target);
      setPairTargetB(null);
      return;
    }
    if (isSameCompareTarget(pinnedCompare, target)) {
      if (pairTargetB) {
        setPairTargetB(null);
      } else {
        setPinnedCompare(null);
      }
      return;
    }
    setExploredNakIndex(null);
    setPairTargetB(target);
  };

  const handleClearCompare = () => {
    setPinnedCompare(null);
    setPairTargetB(null);
  };

  const formatCompareShortLabel = (t: ObservatoryCompareTarget): string => {
    if (t.kind === 'nakshatra') {
      const prof = observatoryControls?.nakshatraProfiles?.[((t.nakIndex % 27) + 27) % 27];
      return prof ? (isEn ? `✦ ${prof.nameEn}` : `✦ ${prof.nameHi}`) : `#${t.nakIndex + 1}`;
    }
    const node =
      (t.layer
        ? [...primaryNodes, ...overlayNodes].find((n) => n.key === t.planetKey && n.layer === t.layer)
        : undefined) ??
      primaryNodes.find((n) => n.key === t.planetKey) ??
      overlayNodes.find((n) => n.key === t.planetKey);
    return node ? `${node.symbol} ${isEn ? node.nameEn.split(' ')[0] : node.nameHi}` : t.planetKey;
  };

  const handleInspectNakshatra = (nakIndex: number) => {
    const normalized = ((nakIndex % 27) + 27) % 27;
    setShowNakshatraSphere(true);
    setExploredNakIndex(normalized);
    setTourStepIdx(null);
    if (viewSpace === 'horizon') {
      setViewSpace('ecliptic');
    }
    window.setTimeout(() => {
      webglRef.current?.focusNakshatra(normalized);
    }, 60);
  };

  const handleSelectPreset = (preset: ArmillaryViewPreset) => {
    setViewPreset(preset);
    if (!useFallback2D) {
      webglRef.current?.setViewPreset(preset);
    } else if (preset === 'ecliptic-top') {
      simRef.current.pitch = 1.45;
      simRef.current.zoom = 1.0;
    } else if (preset === 'horizon') {
      simRef.current.pitch = 0.08;
      simRef.current.zoom = 1.05;
    } else if (preset === 'yantra' || preset === 'terrace') {
      simRef.current.yaw = -0.78;
      simRef.current.pitch = preset === 'terrace' ? 0.14 : 0.22;
      simRef.current.zoom = preset === 'terrace' ? 1.8 : 1.45;
    } else {
      simRef.current.yaw = -0.58;
      simRef.current.pitch = 0.46;
      simRef.current.zoom = 1.0;
    }
  };

  const handleCyclePreset = () => {
    const order: ArmillaryViewPreset[] = ['oblique', 'ecliptic-top', 'horizon', 'yantra', 'terrace'];
    const idx = order.indexOf(viewPreset);
    handleSelectPreset(order[(idx + 1) % order.length]);
  };

  const applyTourStep = (idx: number) => {
    const steps = observatoryControls?.tourSteps;
    if (!steps || idx < 0 || idx >= steps.length) {
      setTourStepIdx(null);
      return;
    }
    setExploredNakIndex(null);
    setTourStepIdx(idx);
    const step = steps[idx];
    if (step.recommendedViewSpace) {
      setViewSpace(step.recommendedViewSpace);
    }
    if (step.recommendedPreset) {
      setViewPreset(step.recommendedPreset);
      webglRef.current?.setViewPreset(step.recommendedPreset);
    }
    if (step.focusPlanetKey) {
      onSelectPlanet(step.focusPlanetKey);
      window.setTimeout(() => {
        webglRef.current?.focusPlanet(step.focusPlanetKey);
      }, 90);
    } else if (typeof step.focusLonDeg === 'number') {
      window.setTimeout(() => {
        webglRef.current?.focusLongitude(step.focusLonDeg!, 2.35);
      }, 90);
    }
  };

  const handleCaptureSnapshot = () => {
    if (useFallback2D || !webglRef.current) return;
    const nodeSummary = selectedNode
      ? `${selectedNode.nameEn.split(' ')[0]} ${selectedNode.rashiNameEn} ${selectedNode.degreeFormatted}`
      : '';
    const dataUrl = webglRef.current.captureSnapshot({
      title: isEn
        ? 'AstroPI Vedic 3D Celestial Observatory'
        : 'AstroPI ३D वैदिक खगोल वेधशाला',
      subtitle:
        observatoryControls?.nativeSummaryLabel ||
        `${observatoryControls?.formattedDateStr ?? ''} ${observatoryControls?.formattedTimeStr ?? ''}`,
      telemetryLine: `${nodeSummary}${observatoryControls?.lagnaRashiLabel ? ` · Rising: ${observatoryControls.lagnaRashiLabel}` : ''}`,
      footer: observatoryControls?.coordinatesLabel
        ? `${observatoryControls.coordinatesLabel} · Lahiri Chitra Paksha`
        : 'Lahiri Chitra Paksha Sidereal',
      isDark,
    });
    if (dataUrl) {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `astropi-3d-observatory-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setSnapshotStatus('saved');
      window.setTimeout(() => setSnapshotStatus('idle'), 2200);
    }
  };

  const PLANET_SHORTCUT_ORDER: PlanetKey[] = [
    'sun',
    'moon',
    'mars',
    'mercury',
    'jupiter',
    'venus',
    'saturn',
    'rahu',
    'ketu',
  ];

  const handleViewportKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      handleZoomIn();
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      handleZoomOut();
    } else if (e.key === '[' && observatoryControls) {
      e.preventDefault();
      observatoryControls.onChangeDayOffset(Math.max(-30, observatoryControls.dayOffset - 1));
    } else if (e.key === ']' && observatoryControls) {
      e.preventDefault();
      observatoryControls.onChangeDayOffset(Math.min(30, observatoryControls.dayOffset + 1));
    } else if (/^[1-9]$/.test(e.key)) {
      const pKey = PLANET_SHORTCUT_ORDER[Number(e.key) - 1];
      if (pKey) {
        e.preventDefault();
        onSelectPlanet(pKey);
        webglRef.current?.focusPlanet(pKey);
      }
    } else if (e.key.toLowerCase() === 'h') {
      e.preventDefault();
      setIsDockCollapsed((v) => !v);
    } else if (e.key.toLowerCase() === 'i') {
      e.preventDefault();
      setShowTelemetryDrawer((v) => !v);
    } else if (e.key.toLowerCase() === 'f' && !e.shiftKey) {
      e.preventDefault();
      handleFocusSelected();
    } else if (e.key.toLowerCase() === 't') {
      e.preventDefault();
      handleCyclePreset();
    } else if (e.key.toLowerCase() === 'r') {
      e.preventDefault();
      handleResetOrbit();
    } else if (e.key === ' ') {
      e.preventDefault();
      onToggleAutoRotate();
    } else if ((e.key.toLowerCase() === 'f' && e.shiftKey) || e.key === 'F11') {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key === '/') {
      e.preventDefault();
      setShowCosmicSearch(true);
      setShowShortcutsPopover(false);
      window.setTimeout(() => cosmicSearchInputRef.current?.focus(), 40);
    } else if (e.key === '?') {
      e.preventDefault();
      setShowShortcutsPopover((v) => !v);
    } else if (e.key === 'Escape') {
      if (showCosmicSearch) {
        setShowCosmicSearch(false);
      } else if (showShortcutsPopover) {
        setShowShortcutsPopover(false);
      } else if (selectedAspectId) {
        handleSelectAspect(null);
      } else if (exploredNakIndex !== null) {
        setExploredNakIndex(null);
      }
    }
  };

  const selectedNode =
    primaryNodes.find((n) => n.key === selectedPlanetKey) ?? primaryNodes[0];

  const cycleSelectedPlanet = (delta: number) => {
    if (primaryNodes.length === 0) return;
    const curIdx = primaryNodes.findIndex((n) => n.key === (selectedNode?.key ?? selectedPlanetKey));
    const safeIdx = curIdx >= 0 ? curIdx : 0;
    const nextNode = primaryNodes[(safeIdx + delta + primaryNodes.length) % primaryNodes.length];
    if (!nextNode) return;
    handleSelectAspect(null);
    setExploredNakIndex(null);
    onSelectPlanet(nextNode.key);
    webglRef.current?.focusPlanet(nextNode.key);
  };

  const selectedArc =
    showOrbitalArcs && selectedNode
      ? orbitalArcs.find((a) => a.planetKey === selectedNode.key)
      : undefined;

  const hoveredPlanetNode =
    hoveredTarget?.target.kind === 'planet' ? hoveredTarget.target.node : null;

  const hoveredArc =
    showOrbitalArcs && hoveredPlanetNode
      ? orbitalArcs.find((a) => a.planetKey === hoveredPlanetNode.key)
      : undefined;

  const hoverCompareCandidate: ObservatoryCompareTarget | null = hoveredTarget
    ? hoveredTarget.target.kind === 'planet'
      ? {
          kind: 'planet',
          planetKey: hoveredTarget.target.node.key,
          layer: hoveredTarget.target.node.layer,
        }
      : hoveredTarget.target.kind === 'nakshatra'
        ? { kind: 'nakshatra', nakIndex: hoveredTarget.target.nakIndex }
        : hoveredTarget.target.kind === 'orbital-arc'
          ? { kind: 'planet', planetKey: hoveredTarget.target.arc.planetKey }
          : null
    : null;

  const hoverPairSynthesis: ObservatoryPairSynthesis | null =
    pinnedCompare &&
    hoverCompareCandidate &&
    observatoryControls?.natalKundali &&
    !isSameCompareTarget(pinnedCompare, hoverCompareCandidate)
      ? analyzeObservatoryPair({
          targetA: pinnedCompare,
          targetB: hoverCompareCandidate,
          primaryNodes,
          overlayNodes,
          natalKundali: observatoryControls.natalKundali,
          transitKundali: observatoryControls.transitKundali,
          nakshatraProfiles: observatoryControls.nakshatraProfiles,
          dashaHighlight: observatoryControls.dashaHighlight,
          savHouses: observatoryControls.savHouses,
        })
      : null;

  const lockedPairSynthesis: ObservatoryPairSynthesis | null =
    pinnedCompare && pairTargetB && observatoryControls?.natalKundali
      ? analyzeObservatoryPair({
          targetA: pinnedCompare,
          targetB: pairTargetB,
          primaryNodes,
          overlayNodes,
          natalKundali: observatoryControls.natalKundali,
          transitKundali: observatoryControls.transitKundali,
          nakshatraProfiles: observatoryControls.nakshatraProfiles,
          dashaHighlight: observatoryControls.dashaHighlight,
          savHouses: observatoryControls.savHouses,
        })
      : null;

  const rawDisplayAspects: ObservatoryAspectChord[] = React.useMemo(() => {
    if (
      !pinnedCompare ||
      pinnedCompare.kind !== 'planet' ||
      !pairTargetB ||
      pairTargetB.kind !== 'planet' ||
      !lockedPairSynthesis
    ) {
      return aspects;
    }
    const allNodesPool = [...primaryNodes, ...overlayNodes];
    const nodeA =
      (pinnedCompare.layer
        ? allNodesPool.find((n) => n.key === pinnedCompare.planetKey && n.layer === pinnedCompare.layer)
        : undefined) ?? allNodesPool.find((n) => n.key === pinnedCompare.planetKey);
    const nodeB =
      (pairTargetB.layer
        ? allNodesPool.find((n) => n.key === pairTargetB.planetKey && n.layer === pairTargetB.layer)
        : undefined) ?? allNodesPool.find((n) => n.key === pairTargetB.planetKey);
    if (!nodeA || !nodeB || nodeA.id === nodeB.id) return aspects;

    const exists = aspects.some(
      (a) =>
        (a.fromId === nodeA.id && a.toId === nodeB.id) ||
        (a.fromId === nodeB.id && a.toId === nodeA.id)
    );
    if (exists) return aspects;

    const rawDiff = Math.abs(nodeA.siderealLon - nodeB.siderealLon);
    const sepDeg = Math.min(rawDiff, 360 - rawDiff);
    const toneBala =
      lockedPairSynthesis.tone === 'shubh'
        ? 0.88
        : lockedPairSynthesis.tone === 'madhyam'
          ? 0.62
          : 0.42;
    const balaScore = Math.min(
      1,
      Math.max(0.32, Number((toneBala * 0.72 + (1 - sepDeg / 180) * 0.28).toFixed(3)))
    );
    const balaVirupas = Math.round(balaScore * 60);
    const balaTier: 'strong' | 'moderate' | 'mild' =
      balaScore >= 0.76 ? 'strong' : balaScore >= 0.5 ? 'moderate' : 'mild';
    const beamColor =
      lockedPairSynthesis.tone === 'shubh'
        ? '#10B981'
        : lockedPairSynthesis.tone === 'sanyam'
          ? '#E11D48'
          : '#F59E0B';

    const compareChord: ObservatoryAspectChord = {
      id: `compare-beam-${nodeA.id}-${nodeB.id}`,
      fromId: nodeA.id,
      toId: nodeB.id,
      fromKey: nodeA.key,
      toKey: nodeB.key,
      fromNameHi: nodeA.nameHi,
      fromNameEn: nodeA.nameEn,
      toNameHi: nodeB.nameHi,
      toNameEn: nodeB.nameEn,
      kind: 'parashari',
      labelHi: lockedPairSynthesis.maitriOrTaraBadgeHi,
      labelEn: lockedPairSynthesis.maitriOrTaraBadgeEn,
      orbDeg: Number(sepDeg.toFixed(1)),
      color: beamColor,
      dashed: false,
      fromHouse: nodeA.house,
      toHouse: nodeB.house,
      personalTone: lockedPairSynthesis.tone,
      personalEffectTitleHi: lockedPairSynthesis.headlineHi,
      personalEffectTitleEn: lockedPairSynthesis.headlineEn,
      personalEffectHi: lockedPairSynthesis.personalSummaryHi,
      personalEffectEn: lockedPairSynthesis.personalSummaryEn,
      balaScore,
      balaVirupas,
      balaTier,
      balaLabelHi: `${balaVirupas}/60 विरूप बल`,
      balaLabelEn: `${balaVirupas}/60 Virupas`,
    };
    return [compareChord, ...aspects];
  }, [aspects, pinnedCompare, pairTargetB, lockedPairSynthesis, primaryNodes, overlayNodes]);

  const displayAspects: ObservatoryAspectChord[] = React.useMemo(() => {
    if (aspectPolarityFilter === 'all') return rawDisplayAspects;
    return rawDisplayAspects.filter((asp) => classifyAspectPolarity(asp) === aspectPolarityFilter);
  }, [rawDisplayAspects, aspectPolarityFilter]);

  const applyObservatorySceneLens = (
    lens: 'essential' | 'nakshatra' | 'shakti' | 'karmic' | 'eclipse'
  ) => {
    setActiveSceneLens(lens);
    if (lens === 'essential') {
      setShowNakshatraBelt(true);
      setShowNakshatraSphere(variant !== 'compact');
      setShowNodalPlane(true);
      setShowOrbitalArcs(true);
      setShowSavOverlay(false);
      setShowYogas(false);
      setShowYogataras(false);
      setShowSadeSatiZones(false);
      setShowMoonTithiTrail(false);
      setShowPrecessionSayana(false);
      setShowEclipseCones(false);
      setShowBhavaChalit(false);
      setShowDigbalaPushkara(false);
      setAspectPolarityFilter('all');
    } else if (lens === 'nakshatra') {
      setShowNakshatraBelt(true);
      setShowNakshatraSphere(true);
      setShowYogataras(true);
      setShowMoonTithiTrail(true);
      setShowOrbitalArcs(true);
      setShowNodalPlane(false);
      setShowSavOverlay(false);
      setShowYogas(false);
      setShowSadeSatiZones(false);
      setShowPrecessionSayana(false);
      setShowEclipseCones(false);
      setShowBhavaChalit(false);
      setShowDigbalaPushkara(false);
    } else if (lens === 'shakti') {
      setShowNakshatraBelt(true);
      setShowSavOverlay(true);
      setShowYogas(true);
      setShowDigbalaPushkara(true);
      setShowBhavaChalit(true);
      setShowNakshatraSphere(false);
      setShowNodalPlane(false);
      setShowSadeSatiZones(false);
      setShowMoonTithiTrail(false);
      setShowPrecessionSayana(false);
      setShowEclipseCones(false);
      setAspectPolarityFilter('benefic');
    } else if (lens === 'karmic') {
      setShowNakshatraBelt(true);
      setShowSadeSatiZones(true);
      setShowNodalPlane(true);
      setShowMoonTithiTrail(true);
      setShowOrbitalArcs(true);
      setShowSavOverlay(false);
      setShowYogas(false);
      setShowDigbalaPushkara(false);
      setShowPrecessionSayana(false);
      setShowEclipseCones(false);
      setAspectPolarityFilter('malefic');
    } else if (lens === 'eclipse') {
      setShowNakshatraBelt(true);
      setShowNodalPlane(true);
      setShowEclipseCones(true);
      setShowPrecessionSayana(true);
      setShowNakshatraSphere(true);
      setShowSavOverlay(false);
      setShowYogas(false);
      setShowSadeSatiZones(false);
      setShowDigbalaPushkara(false);
      setShowBhavaChalit(false);
    }
  };

  latestPropsRef.current.aspects = displayAspects;

  const aspectFilters: {
    kind: ObservatoryAspectKind;
    hi: string;
    en: string;
    dotColor: string;
  }[] = [
    { kind: 'parashari', hi: 'पराशरी दृष्टि', en: 'Parashari Drishti', dotColor: '#115E59' },
    { kind: 'trine', hi: 'त्रिकोण (120°)', en: 'Trines (120°)', dotColor: '#0F766E' },
    { kind: 'square', hi: 'केंद्र (90°)', en: 'Squares (90°)', dotColor: '#C2410C' },
    { kind: 'conjunction', hi: 'युति (0°)', en: 'Conjunctions (0°)', dotColor: '#B45309' },
  ];

  const activeVarga = observatoryControls?.vargaChart ?? 'd1';
  const vargaSuffix =
    activeVarga === 'd9'
      ? isEn
        ? ' · D-9 Navamsha'
        : ' · D-9 नवमांश'
      : activeVarga === 'd10'
        ? isEn
          ? ' · D-10 Dashamsha'
          : ' · D-10 दशमांश'
        : '';

  const modeBadgeLabel =
    perspectiveFrame === 'heliocentric' && viewSpace !== 'horizon'
      ? pickLang(
          languageMode,
          '३D सूर्य-केंद्रित · केप्लर कक्षाएँ व दृष्टि रेखा',
          '3D Heliocentric · Keplerian Orbits & Sightlines'
        )
      : mode === 'natal'
        ? pickLang(
            languageMode,
            `३D क्रांतिवृत्त · जन्म + गोचर चक्र${vargaSuffix}`,
            `3D Ecliptic · Natal + Live Transits${vargaSuffix}`
          )
        : mode === 'sky'
          ? pickLang(
              languageMode,
              `३D क्रांतिवृत्त · लाइव आकाश संचरण${vargaSuffix}`,
              `3D Ecliptic · Live Sky Progression${vargaSuffix}`
            )
          : pickLang(
              languageMode,
              `३D युति · ${partnerName || (isEn ? 'Partner' : 'साथी')} मिलान रिंग${vargaSuffix}`,
              `3D Ecliptic · ${partnerName || 'Partner'} Synastry${vargaSuffix}`
            );

  const heightClass =
    variant === 'compact'
      ? 'min-h-[340px]'
      : variant === 'chart'
        ? 'min-h-[440px] sm:min-h-[500px]'
        : fullBleed
          ? 'h-[calc(100dvh-185px)] sm:h-[calc(100dvh-130px)] lg:h-[calc(100dvh-74px)] min-h-[480px] sm:min-h-[540px]'
          : 'min-h-[480px] sm:min-h-[600px]';

  const tooltipPosition = hoveredTarget
    ? (() => {
        const containerW = containerRef.current?.clientWidth ?? 640;
        const containerH = containerRef.current?.clientHeight ?? 480;
        const showBelow = hoveredTarget.y < 148;
        const clampedX = Math.min(
          Math.max(hoveredTarget.x, 165),
          Math.max(165, containerW - 165)
        );
        const clampedY = showBelow
          ? Math.min(hoveredTarget.y + 22, Math.max(22, containerH - 140))
          : Math.max(hoveredTarget.y - 18, 128);
        return { clampedX, clampedY, showBelow };
      })()
    : null;

  const cameraPresetItems: { id: ArmillaryViewPreset; en: string; hi: string }[] = [
    { id: 'oblique', en: '3D Tilt', hi: '३D कोण' },
    { id: 'ecliptic-top', en: 'Top Dial', hi: 'शीर्ष' },
    { id: 'horizon', en: 'Horizon', hi: 'क्षितिज' },
    { id: 'yantra', en: 'Yantra', hi: 'यंत्र' },
    { id: 'terrace', en: 'Terrace', hi: 'प्रत्यक्ष' },
  ];

  const surfacePanelClass =
    'border border-light-outline-variant dark:border-dark-outline-variant bg-[#FAF3E7]/95 dark:bg-[#1B1714]/95 shadow-lg';

  const toneChipMeta = (tone?: 'shubh' | 'madhyam' | 'sanyam') => {
    if (tone === 'shubh') {
      return {
        label: isEn ? 'Auspicious' : 'शुभ प्रभाव',
        cls: 'bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
      };
    }
    if (tone === 'sanyam') {
      return {
        label: isEn ? 'Mindful' : 'संयम योग्य',
        cls: 'bg-rose-600/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/35',
      };
    }
    return {
      label: isEn ? 'Balanced' : 'संतुलित',
      cls: 'bg-amber-600/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/35',
    };
  };

  const topToolRow = (
            <div className="flex flex-wrap items-center justify-end gap-1.5 max-w-[min(420px,calc(100vw-1.25rem))]">
              {!useFallback2D &&
                observatoryControls?.moonNakshatraPlacement && (
                  <button
                    type="button"
                    onClick={handleFocusMoonSky}
                    title={
                      isEn
                        ? 'Aim camera from Moon toward its active Nakshatra star constellation on the 3D Celestial Sphere'
                        : '३D खगोल गोलक पर चन्द्रमा के वर्तमान नक्षत्र तारा-मंडल पर कैमरा केंद्रित करें'
                    }
                    className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      showNakshatraSphere && selectedPlanetKey === 'moon'
                        ? 'bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 border border-transparent'
                        : `text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high ${surfacePanelClass}`
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      nights_stay
                    </span>
                    <span>{isEn ? 'Moon Sky' : 'चन्द्र-नक्षत्र'}</span>
                  </button>
                )}

              {!useFallback2D && displayAspects.length > 0 && (
                <button
                  type="button"
                  onClick={() => webglRef.current?.replayDrishtiArcs()}
                  title={
                    isEn
                      ? 'Animate colored Drishti aspect arcs between planets scaled by Bala strength'
                      : 'ग्रहों के मध्य बल-तीव्रता के अनुसार रंगीन दृष्टि किरणों का गतिशील आरेखण चलाएँ'
                  }
                  className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high transition-colors ${surfacePanelClass}`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    timeline
                  </span>
                  <span>{isEn ? 'Draw Drishti' : 'दृष्टि आरेखण'}</span>
                </button>
              )}

              {observatoryControls?.telemetryByPlanet && (
                <button
                  type="button"
                  aria-pressed={showTelemetryDrawer}
                  onClick={() => setShowTelemetryDrawer((v) => !v)}
                  title={isEn ? 'Planet Telemetry Inspector (I)' : 'ग्रह सूक्ष्म विवरण (I)'}
                  className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    showTelemetryDrawer
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-transparent'
                      : `text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high ${surfacePanelClass}`
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    analytics
                  </span>
                  <span>{isEn ? 'Inspector' : 'सूक्ष्म विवरण'}</span>
                </button>
              )}

              {selectedNode && (
                <button
                  type="button"
                  onClick={() =>
                    handlePinOrCompare({
                      kind: 'planet',
                      planetKey: selectedNode.key,
                      layer: selectedNode.layer,
                    })
                  }
                  className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    pinnedCompare?.kind === 'planet' && pinnedCompare.planetKey === selectedNode.key
                      ? 'bg-amber-600 text-white border border-transparent'
                      : `text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant ${surfacePanelClass}`
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    compare_arrows
                  </span>
                  <span>
                    {pinnedCompare
                      ? isEn
                        ? 'Compare B'
                        : 'B तुलना'
                      : isEn
                        ? 'Pin Compare'
                        : 'तुलना पिन'}
                  </span>
                </button>
              )}

              {observatoryControls?.tourSteps && observatoryControls.tourSteps.length > 0 && (
                <button
                  type="button"
                  aria-pressed={tourStepIdx !== null}
                  onClick={() =>
                    tourStepIdx !== null ? setTourStepIdx(null) : applyTourStep(0)
                  }
                  title={isEn ? 'Guided Jyotish Tour' : 'निर्देशित खगोल भ्रमण'}
                  className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    tourStepIdx !== null
                      ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border border-transparent'
                      : `text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high ${surfacePanelClass}`
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    tour
                  </span>
                  <span>{isEn ? 'Tour' : 'भ्रमण'}</span>
                </button>
              )}

              {!useFallback2D && (
                <button
                  type="button"
                  onClick={handleCaptureSnapshot}
                  title={isEn ? 'Download 3D Observatory PNG Snapshot' : '३D वेधशाला चित्र सहेजें'}
                  className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high transition-colors ${surfacePanelClass}`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {snapshotStatus === 'saved' ? 'check' : 'photo_camera'}
                  </span>
                  <span>
                    {snapshotStatus === 'saved'
                      ? isEn
                        ? 'Saved PNG'
                        : 'सहेजा गया'
                      : isEn
                        ? 'Snapshot'
                        : 'चित्र'}
                  </span>
                </button>
              )}

              {observatoryControls?.onJumpToPracticalEffects && !isFullscreen && (
                <button
                  type="button"
                  onClick={observatoryControls.onJumpToPracticalEffects}
                  className={`inline-flex items-center gap-1.5 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high transition-colors ${surfacePanelClass}`}
                >
                  <span className="material-symbols-outlined text-[15px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                    shield
                  </span>
                  <span>
                    {isEn ? 'Effects' : isHinglish ? 'Shubh-Ashubh' : 'शुभ-अशुभ'}
                  </span>
                </button>
              )}

              {observatoryControls?.onJumpToDetails && !isFullscreen && (
                <button
                  type="button"
                  onClick={observatoryControls.onJumpToDetails}
                  className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high transition-colors ${surfacePanelClass}`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    south
                  </span>
                  <span>{isEn ? 'Details' : 'विवरण'}</span>
                </button>
              )}

              <button
                type="button"
                aria-expanded={showCosmicSearch}
                onClick={() => {
                  setShowCosmicSearch((v) => {
                    const next = !v;
                    if (next) {
                      setShowShortcutsPopover(false);
                      window.setTimeout(() => cosmicSearchInputRef.current?.focus(), 40);
                    }
                    return next;
                  });
                }}
                title={isEn ? 'Find Graha, Rashi or Nakshatra (/)' : 'ग्रह, राशि या नक्षत्र खोजें (/)'}
                className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  showCosmicSearch
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-transparent'
                    : `text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high ${surfacePanelClass}`
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  search
                </span>
                <span>{isEn ? 'Find' : 'खोजें'}</span>
              </button>

              <button
                type="button"
                aria-expanded={showShortcutsPopover}
                onClick={() => {
                  setShowShortcutsPopover((v) => !v);
                  setShowCosmicSearch(false);
                }}
                title={isEn ? '3D Controls & Shortcuts (?)' : '३D शॉर्टकट व सहायता (?)'}
                className={`inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-lg text-xs font-mono tabular-nums font-bold transition-colors ${
                  showShortcutsPopover
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : `text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high ${surfacePanelClass}`
                }`}
              >
                ?
              </button>
            </div>
  );
  const dockPanel = (
            <div
              className={`pointer-events-auto w-full ${phone ? '' : 'max-h-[46dvh] sm:max-h-none overflow-y-auto overscroll-contain'} rounded-2xl px-3 sm:px-3.5 py-2 sm:py-2.5 flex flex-col gap-2 ${surfacePanelClass}`}
            >
            {/* Dock Tab Strip + Quick Transport Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-lg bg-light-surface-container-high/80 dark:bg-dark-surface-container-high/80 p-0.5">
                {(
                  [
                    { id: 'camera', en: 'View & Grahas', hi: 'दृश्य व ग्रह' },
                    { id: 'aspects', en: 'Drishti & Modes', hi: 'दृष्टि व मोड' },
                    ...(observatoryControls
                      ? [{ id: 'ephemeris' as const, en: 'Ephemeris ±30d', hi: 'समय ±30 दिन' }]
                      : []),
                  ] as ReadonlyArray<{ id: 'camera' | 'aspects' | 'ephemeris'; en: string; hi: string }>
                ).map((t) => {
                  const active = dockTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDockTab(t.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      {isEn ? t.en : t.hi}
                    </button>
                  );
                })}
              </div>

              {/* Quick Camera / Orbit / Fullscreen Transport Actions */}
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={handleFocusSelected}
                  title={isEn ? 'Focus selected Graha (F)' : 'चयनित ग्रह पर ज़ूम (F)'}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-medium whitespace-nowrap hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    center_focus_strong
                  </span>
                  <span className="hidden sm:inline">{isEn ? 'Focus' : 'फ़ोकस'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleAutoRotate}
                  aria-label={autoRotate ? 'Pause 3D orbit' : 'Play 3D orbit'}
                  title={isEn ? 'Toggle auto-orbit (Space)' : 'स्वतः घूर्णन (Space)'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                    {autoRotate ? 'pause' : 'play_arrow'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  aria-label="Zoom in"
                  title={isEn ? 'Zoom in (+)' : 'ज़ूम इन (+)'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                    add
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleZoomOut}
                  aria-label="Zoom out"
                  title={isEn ? 'Zoom out (-)' : 'ज़ूम आउट (-)'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                    remove
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleResetOrbit}
                  title={isEn ? 'Reset orbit (R)' : 'रीसेट (R)'}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-medium hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    my_location
                  </span>
                  <span className="hidden md:inline">{isEn ? 'Reset' : 'रीसेट'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  title={isEn ? 'Fullscreen (Shift+F)' : 'पूर्णस्क्रीन (Shift+F)'}
                  className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                    isFullscreen
                      ? 'bg-rose-600 text-white'
                      : 'border border-light-primary/35 dark:border-dark-primary/40 bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary hover:bg-light-primary/20'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                  </span>
                  <span className="hidden sm:inline">
                    {isFullscreen
                      ? isEn
                        ? 'Exit'
                        : 'बंद'
                      : isEn
                        ? 'Fullscreen'
                        : 'पूर्णस्क्रीन'}
                  </span>
                </button>
              </div>
            </div>

            {/* Tab 1: Camera Presets, Space Mode (Ecliptic / Horizon), Explode, Eco & 9-Graha Selector */}
            {dockTab === 'camera' && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                <div className="flex items-center gap-1 flex-wrap">
                  {cameraPresetItems.map((preset) => {
                    const active = viewPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPreset(preset.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                          active
                            ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary border-transparent'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                        }`}
                      >
                        {isEn ? preset.en : preset.hi}
                      </button>
                    );
                  })}

                  {/* Real-Time Ecliptic vs Local Horizon Sky Dome Switch */}
                  {observatoryControls?.telemetryByPlanet && (
                    <button
                      type="button"
                      aria-pressed={viewSpace === 'horizon'}
                      onClick={() => {
                        const next = viewSpace === 'horizon' ? 'ecliptic' : 'horizon';
                        setViewSpace(next);
                        if (next === 'horizon') {
                          if (perspectiveFrame === 'heliocentric') {
                            handleSetPerspectiveFrame('geocentric');
                          }
                          handleSelectPreset('horizon');
                        } else {
                          handleSelectPreset('oblique');
                        }
                      }}
                      title={
                        isEn
                          ? 'Toggle Local Alt-Azimuth Horizon Sky Dome'
                          : 'स्थानीय क्षितिज आकाश दृश्य बदलें'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap border transition-colors ${
                        viewSpace === 'horizon'
                          ? 'bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                        public
                      </span>
                      <span>{isEn ? 'Horizon Sky' : 'क्षितिज आकाश'}</span>
                    </button>
                  )}

                  {/* Geocentric <-> Heliocentric Keplerian 3D Frame Morph */}
                  {observatoryControls?.heliocentricSnapshot && (
                    <button
                      type="button"
                      aria-pressed={perspectiveFrame === 'heliocentric' && viewSpace !== 'horizon'}
                      onClick={() =>
                        handleSetPerspectiveFrame(
                          perspectiveFrame === 'heliocentric' ? 'geocentric' : 'heliocentric'
                        )
                      }
                      title={
                        isEn
                          ? 'Morph between Earth-Centered Jyotish & Sun-Centered Heliocentric Orbits'
                          : 'भू-केंद्रित व सूर्य-केंद्रित केप्लर कक्षाओं में रूपांतरण करें'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap border transition-colors ${
                        perspectiveFrame === 'heliocentric' && viewSpace !== 'horizon'
                          ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                        wb_sunny
                      </span>
                      <span>{isEn ? 'Helio 3D' : 'सूर्य-केंद्रित'}</span>
                    </button>
                  )}

                  {/* Varga Divisional Ring Switcher (D-1 / D-9 / D-10) */}
                  {observatoryControls?.onChangeVargaChart && (
                    <div
                      role="group"
                      aria-label={isEn ? 'Varga Divisional Ring' : 'वर्ग कुंडली चक्र'}
                      className="inline-flex items-center rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-0.5"
                    >
                      {(['d1', 'd9', 'd10'] as const).map((v) => {
                        const on = (observatoryControls.vargaChart ?? 'd1') === v;
                        return (
                          <button
                            key={v}
                            type="button"
                            onClick={() => observatoryControls.onChangeVargaChart!(v)}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums font-semibold uppercase transition-colors ${
                              on
                                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                            }`}
                          >
                            {v.toUpperCase()}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Instant Desh-Kaal City Horizon Switcher */}
                  {observatoryControls?.cityOptions && observatoryControls.onChangeCityId && (
                    <select
                      value={observatoryControls.selectedCityId ?? ''}
                      onChange={(e) => observatoryControls.onChangeCityId!(e.target.value)}
                      aria-label={isEn ? 'Observatory Horizon City' : 'वेधशाला स्थान शहर'}
                      className="max-w-[132px] px-2 py-1 rounded-md text-[11px] font-medium border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                    >
                      {observatoryControls.cityOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {isEn ? c.labelEn : c.labelHi}
                        </option>
                      ))}
                    </select>
                  )}

                  {/* Low-GPU Eco Performance Mode */}
                  <button
                    type="button"
                    aria-pressed={ecoMode}
                    onClick={() => setEcoMode((v) => !v)}
                    title={isEn ? 'Eco GPU Mode (reduces starfield & pixel scale)' : 'इको मोड (कम GPU उपयोग)'}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                      ecoMode
                        ? 'bg-emerald-700 text-white border-transparent'
                        : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                      bolt
                    </span>
                    <span className="hidden md:inline">{isEn ? 'Eco' : 'इको'}</span>
                  </button>
                </div>

                {/* Smoothly Damped Layer Separation (Exploded Rings) Slider */}
                <label className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>{isEn ? 'Explode' : 'परत'}</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={explodedFactor}
                    onChange={(e) => setExplodedFactor(Number(e.target.value))}
                    aria-label={isEn ? 'Separate planetary rings vertically' : 'ग्रह परतों को अलग करें'}
                    className="w-16 sm:w-20 accent-light-primary dark:accent-dark-primary cursor-pointer"
                  />
                </label>

                {/* Quick 9-Graha Direct Selector (1–9 shortcuts) */}
                <div className="flex items-center gap-1 flex-wrap max-w-full py-0.5">
                  {primaryNodes.map((n, idx) => {
                    const active = n.key === selectedPlanetKey;
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={(e) => {
                          if (e.shiftKey) {
                            handlePinOrCompare({
                              kind: 'planet',
                              planetKey: n.key,
                              layer: n.layer,
                            });
                          } else {
                            onSelectPlanet(n.key);
                          }
                        }}
                        onDoubleClick={() => webglRef.current?.focusPlanet(n.key)}
                        title={
                          isEn
                            ? `${n.nameEn} (${idx + 1}) · Double-click to focus · Shift+Click to pin/compare`
                            : `${n.nameHi} (${idx + 1}) · फ़ोकस हेतु डबल-क्लिक · तुलना हेतु Shift+क्लिक`
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                          active
                            ? 'border-light-primary dark:border-dark-primary bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-semibold'
                            : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant'
                        }`}
                      >
                        <span>{n.symbol}</span>
                        <span className="hidden sm:inline">
                          {isEn ? n.nameEn.split(' ')[0] : n.nameHi}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tab 2: Curated 3D Scene Lenses + Mode Switcher + Drishti Polarity & Geometry Filters + Astronomy Overlays */}
            {dockTab === 'aspects' && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                {/* 1-Click Curated Observatory Scene Lenses */}
                <div className="w-full flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-mono tabular-nums text-[10px] font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
                      {isEn ? 'Scene Lenses:' : 'खगोल दृश्य:'}
                    </span>
                    {(
                      [
                        { id: 'essential', hi: 'मूल दृश्य', en: 'Essential' },
                        { id: 'nakshatra', hi: 'नक्षत्र आकाश', en: 'Nakshatra Sky' },
                        { id: 'shakti', hi: 'बल व योग', en: 'SAV & Shakti' },
                        { id: 'karmic', hi: 'साढ़ेसाती व सावधानी', en: 'Karmic & Saturn' },
                        { id: 'eclipse', hi: 'ग्रहण व अयन', en: 'Eclipse & Precession' },
                      ] as const
                    ).map((lens) => {
                      const active = activeSceneLens === lens.id;
                      return (
                        <button
                          key={lens.id}
                          type="button"
                          onClick={() => applyObservatorySceneLens(lens.id)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold whitespace-nowrap border transition-colors ${
                            active
                              ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border-transparent'
                              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                          }`}
                        >
                          {isEn ? lens.en : lens.hi}
                        </button>
                      );
                    })}
                  </div>

                  {/* Drishti Polarity Filter (All / Benefic / Caution) */}
                  <div
                    role="group"
                    aria-label={isEn ? 'Drishti Polarity Filter' : 'दृष्टि शुभ-अशुभ फ़िल्टर'}
                    className="inline-flex items-center rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-0.5 gap-0.5"
                  >
                    {(
                      [
                        { id: 'all', hi: 'सभी', en: 'All', cls: 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary' },
                        { id: 'benefic', hi: 'शुभ', en: 'Benefic', cls: 'bg-emerald-600 text-white' },
                        { id: 'malefic', hi: 'सावधानी', en: 'Caution', cls: 'bg-rose-600 text-white' },
                      ] as const
                    ).map((pol) => {
                      const on = aspectPolarityFilter === pol.id;
                      return (
                        <button
                          key={pol.id}
                          type="button"
                          onClick={() => setAspectPolarityFilter(pol.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap transition-colors ${
                            on
                              ? pol.cls
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                          }`}
                        >
                          {isEn ? pol.en : pol.hi}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {observatoryControls && (
                  <div
                    role="tablist"
                    aria-label="Observatory Mode"
                    className="inline-flex items-center gap-1"
                  >
                    {(
                      [
                        { id: 'natal', hi: 'जन्म + गोचर', en: 'Natal + Transits' },
                        { id: 'sky', hi: 'लाइव आकाश', en: 'Live Sky' },
                        { id: 'synastry', hi: '३D मिलान', en: 'Synastry' },
                      ] as const
                    ).map((mTab) => {
                      const active = mode === mTab.id;
                      return (
                        <button
                          key={mTab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => observatoryControls.onChangeMode(mTab.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                            active
                              ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary border-transparent'
                              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                          }`}
                        >
                          {isEn ? mTab.en : mTab.hi}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  {aspectFilters.map((f) => {
                    const on = activeAspects.has(f.kind);
                    return (
                      <button
                        key={f.kind}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onToggleAspect(f.kind)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                          on
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: on
                              ? isDark
                                ? '#003734'
                                : '#FFFFFF'
                              : f.dotColor,
                          }}
                          aria-hidden="true"
                        />
                        <span>{isEn ? f.en : f.hi}</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      const next = !fastLoadMode;
                      setFastLoadMode(next);
                      if (next) {
                        setShowNakshatraSphere(false);
                        setShowNodalPlane(false);
                        setShowMuhuratArc(false);
                      } else {
                        setShowNakshatraBelt(true);
                        setShowNakshatraSphere(true);
                        setShowNodalPlane(true);
                        setShowMuhuratArc(true);
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap border transition-all ${
                      fastLoadMode
                        ? 'bg-amber-600 text-white border-transparent shadow-2xs'
                        : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-amber-800 dark:text-amber-300 border-amber-300/80 dark:border-amber-700/80 hover:bg-amber-50'
                    } motion-reduce:transition-none`}
                    title={isEn ? 'Toggle progressive fast load mode' : 'त्वरित लोड / सम्पूर्ण खगोल टॉगल'}
                  >
                    <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                      {fastLoadMode ? 'bolt' : 'all_inclusive'}
                    </span>
                    <span>{fastLoadMode ? (isEn ? '⚡ Fast Mode' : '⚡ त्वरित लोड') : (isEn ? '🌌 All Layers' : '🌌 सम्पूर्ण खगोल')}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={showNakshatraBelt}
                    onClick={() => setShowNakshatraBelt((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                      showNakshatraBelt
                        ? 'bg-amber-700 text-white border-transparent'
                        : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                    }`}
                  >
                    <span>{isEn ? '27 Nakshatras' : '२७ नक्षत्र चक्र'}</span>
                  </button>

                  {observatoryControls?.moonNakshatraPlacement && (
                    <button
                      type="button"
                      aria-pressed={showNakshatraSphere}
                      onClick={() => setShowNakshatraSphere((v) => !v)}
                      title={
                        isEn
                          ? 'Project 27 Nakshatra star constellations onto the 3D celestial sphere around the Moon'
                          : '३D खगोल गोलक पर २७ नक्षत्र तारा-मंडल व चन्द्र दृष्टि प्रक्षेपण दिखाएँ'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showNakshatraSphere
                          ? 'bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>{isEn ? 'Nakshatra Sphere' : '२७ नक्षत्र खगोल'}</span>
                    </button>
                  )}

                  {observatoryControls?.savHouses && observatoryControls.savHouses.length > 0 && (
                    <button
                      type="button"
                      aria-pressed={showSavOverlay}
                      onClick={() => setShowSavOverlay((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showSavOverlay
                          ? 'bg-emerald-700 text-white border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>{isEn ? 'SAV Bindus' : 'अष्टकवर्ग SAV'}</span>
                    </button>
                  )}

                  {observatoryControls?.grahanStatus && (
                    <button
                      type="button"
                      aria-pressed={showNodalPlane}
                      onClick={() => setShowNodalPlane((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showNodalPlane
                          ? 'bg-purple-700 text-white border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>{isEn ? '5.1° Nodal' : 'राहु-केतु ५.१°'}</span>
                    </button>
                  )}

                  {orbitalArcs.length > 0 && (
                    <button
                      type="button"
                      aria-pressed={showOrbitalArcs}
                      onClick={() => setShowOrbitalArcs((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showOrbitalArcs
                          ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                        gesture
                      </span>
                      <span>{isEn ? '30d Arcs' : '३०-दिन पथ'}</span>
                    </button>
                  )}

                  {observatoryControls?.yogaConstellations &&
                    observatoryControls.yogaConstellations.length > 0 && (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          aria-pressed={showYogas}
                          onClick={() => setShowYogas((v) => !v)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                            showYogas
                              ? 'bg-teal-700 text-white border-transparent'
                              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                          }`}
                        >
                          <span>{isEn ? 'Yogas' : 'योग ज्यामिति'}</span>
                        </button>
                        {showYogas && (
                          <select
                            value={selectedYogaId ?? ''}
                            onChange={(e) => setSelectedYogaId(e.target.value || null)}
                            aria-label={isEn ? 'Isolate Yoga Geometry' : 'योग चुनें'}
                            className="max-w-[138px] px-1.5 py-1 rounded-md text-[11px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                          >
                            <option value="">
                              {isEn ? 'All Yogas' : 'सभी योग'}
                            </option>
                            {observatoryControls.yogaConstellations.map((y) => (
                              <option key={y.id} value={y.id}>
                                {isEn ? y.nameEn : y.nameHi}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}

                  {observatoryControls?.yogataras && observatoryControls.yogataras.length > 0 && (
                    <button
                      type="button"
                      aria-pressed={showYogataras}
                      onClick={() => setShowYogataras((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showYogataras
                          ? 'bg-sky-700 text-white border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>{isEn ? 'Yogataras' : 'योगतारा'}</span>
                    </button>
                  )}

                  {observatoryControls?.sadeSatiZones && (
                    <button
                      type="button"
                      aria-pressed={showSadeSatiZones}
                      onClick={() => setShowSadeSatiZones((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showSadeSatiZones
                          ? 'bg-violet-700 text-white border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>{isEn ? 'Sade-Sati' : 'साढ़ेसाती'}</span>
                    </button>
                  )}

                  {viewSpace === 'horizon' && observatoryControls?.solarSkyData && (
                    <button
                      type="button"
                      aria-pressed={showMuhuratArc}
                      onClick={() => setShowMuhuratArc((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showMuhuratArc
                          ? 'bg-emerald-700 text-white border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>{isEn ? 'Muhurat Arc' : 'मुहूर्त चाप'}</span>
                    </button>
                  )}

                  {observatoryControls?.moonTithiTrail && (
                    <button
                      type="button"
                      aria-pressed={showMoonTithiTrail}
                      onClick={() => setShowMoonTithiTrail((v) => !v)}
                      title={
                        isEn
                          ? '29.5-day Moon Tithi trail weaving ±5.1° with Purnima, Amavasya, Ekadashi & Gandanta knots'
                          : '२९.५-दिवसीय चन्द्र तिथि पथ (पूर्णिमा, अमावस्या, एकादशी व गंडांत ग्रंथि)'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showMoonTithiTrail
                          ? 'bg-sky-700 text-white border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>{isEn ? 'Tithi & Gandanta' : 'तिथि व गंडांत'}</span>
                    </button>
                  )}

                  {observatoryControls?.bhavaCusps && observatoryControls.bhavaCusps.length === 12 && (
                    <button
                      type="button"
                      aria-pressed={showBhavaChalit}
                      onClick={() => setShowBhavaChalit((v) => !v)}
                      title={
                        isEn
                          ? 'Overlay unequal Sripati Bhava Chalit cusps & shifted planets'
                          : 'श्रीपति भाव चलित कुंडली रेखाएँ व स्थानांतरित ग्रह'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showBhavaChalit
                          ? 'bg-amber-700 text-white border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>
                        {isEn ? 'Bhava Chalit' : 'भाव चलित'}
                        {observatoryControls.chalitShiftedPlanets &&
                        observatoryControls.chalitShiftedPlanets.length > 0
                          ? ` (${observatoryControls.chalitShiftedPlanets.length})`
                          : ''}
                      </span>
                    </button>
                  )}

                  {observatoryControls?.digbalaPushkara && (
                    <button
                      type="button"
                      aria-pressed={showDigbalaPushkara}
                      onClick={() => setShowDigbalaPushkara((v) => !v)}
                      title={
                        isEn
                          ? 'Directional Digbala Poles (E/S/W/N) & 24 Pushkara Navamsha Sparks'
                          : '४ दिग्बल स्तंभ व २४ पुष्कर नवमांश रत्न'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showDigbalaPushkara
                          ? 'bg-emerald-800 text-white border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>{isEn ? 'Digbala & Pushkara' : 'दिग्बल व पुष्कर'}</span>
                    </button>
                  )}

                  {typeof observatoryControls?.sunSiderealLon === 'number' && (
                    <button
                      type="button"
                      aria-pressed={showEclipseCones}
                      onClick={() => setShowEclipseCones((v) => !v)}
                      title={
                        isEn
                          ? '3D Earth Umbra/Penumbra & Moon Shadow Cones intersecting 5.14° nodal plane'
                          : '३D पृथ्वी व चन्द्र प्रच्छाया/उपच्छाया शंकु व ग्रहण क्षेत्र'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showEclipseCones
                          ? 'bg-rose-700 text-white border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>{isEn ? 'Eclipse Cones' : 'ग्रहण छाया'}</span>
                    </button>
                  )}

                  {typeof observatoryControls?.ayanamsaDeg === 'number' && (
                    <button
                      type="button"
                      aria-pressed={showPrecessionSayana}
                      onClick={() => setShowPrecessionSayana((v) => !v)}
                      title={
                        isEn
                          ? 'Sayana Tropical vs. Nirayana Sidereal Drift + 25,772-yr Polar Precession'
                          : 'सायन-निरयण अयन गति व २६,०००-वर्षीय ध्रुव चक्र'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors ${
                        showPrecessionSayana
                          ? 'bg-indigo-700 text-white border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                      }`}
                    >
                      <span>{isEn ? 'Precession' : 'अयनांश चक्र'}</span>
                    </button>
                  )}
                </div>

                {showPrecessionSayana && (
                  <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                    <span className="font-mono tabular-nums text-[10px] text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                      {isEn
                        ? `Axial Epoch: ${precessionYears === 0 ? 'Present (Dhruva · Polaris)' : `${precessionYears > 0 ? '+' : ''}${precessionYears} yrs`}`
                        : `अक्षीय युग: ${precessionYears === 0 ? 'वर्तमान (ध्रुव तारा)' : `${precessionYears > 0 ? '+' : ''}${precessionYears} वर्ष`}`}
                    </span>
                    <div className="flex-1 min-w-[120px] flex items-center gap-2">
                      <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        -13k
                      </span>
                      <input
                        type="range"
                        min={-13000}
                        max={13000}
                        step={500}
                        value={precessionYears}
                        onChange={(e) => setPrecessionYears(Number(e.target.value))}
                        aria-label={
                          isEn
                            ? 'Precession deep-time year offset (-13,000 to +13,000)'
                            : 'अयनांश वर्ष अंतर (-13,000 से +13,000)'
                        }
                        className="w-full accent-indigo-600 dark:accent-indigo-400 cursor-pointer"
                      />
                      <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        +13k
                      </span>
                    </div>
                    {precessionYears !== 0 && (
                      <button
                        type="button"
                        onClick={() => setPrecessionYears(0)}
                        className="px-2 py-0.5 rounded font-mono tabular-nums text-[10px] border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                      >
                        {isEn ? '0 yr' : 'वर्तमान'}
                      </button>
                    )}
                  </div>
                )}

                <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? 'Drishti Bala Color Intensity:' : 'दृष्टि बल रंग तीव्रता:'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span>{isEn ? 'Mild' : 'अल्प'}</span>
                      <span
                        className="inline-block w-20 h-2 rounded-full border border-light-outline-variant/50 dark:border-dark-outline-variant/50"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(148,163,184,0.45) 0%, rgba(17,94,89,0.78) 52%, rgba(245,158,11,1) 100%)',
                        }}
                        aria-hidden="true"
                      />
                      <span>{isEn ? 'Full (60 Virupa)' : 'पूर्ण (६० विरूप)'}</span>
                    </span>
                  </div>
                  {!useFallback2D && displayAspects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => webglRef.current?.replayDrishtiArcs()}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-semibold bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary border border-light-primary/35 dark:border-dark-primary/35 hover:bg-light-primary/25 dark:hover:bg-dark-primary/25 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                        timeline
                      </span>
                      <span>{isEn ? 'Draw Drishti Arcs' : 'दृष्टि किरणें चलाएँ'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: Ephemeris ±30d & Intraday Clock (00:00–23:59) Time Scrubber */}
            {dockTab === 'ephemeris' && observatoryControls && (
              <div className="flex flex-col gap-2 pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={observatoryControls.onToggleTimePlaying}
                      aria-label={
                        observatoryControls.isTimePlaying
                          ? 'Pause ephemeris playback'
                          : 'Play ephemeris playback'
                      }
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {observatoryControls.isTimePlaying ? 'pause' : 'play_arrow'}
                      </span>
                    </button>
                    <span className="font-mono text-xs tabular-nums text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                      {observatoryControls.formattedDateStr}
                      {observatoryControls.dayOffset !== 0 &&
                        ` (${observatoryControls.dayOffset > 0 ? `+${observatoryControls.dayOffset}d` : `${observatoryControls.dayOffset}d`})`}
                    </span>
                  </div>

                  <div className="flex-1 min-w-[120px] flex items-center gap-2">
                    <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      -30d
                    </span>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      step={1}
                      value={observatoryControls.dayOffset}
                      onChange={(e) => observatoryControls.onChangeDayOffset(Number(e.target.value))}
                      aria-label={isEn ? 'Scrub transits ±30 days' : '±३० दिन गोचर स्क्रबर'}
                      className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
                    />
                    <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      +30d
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {([-7, 0, 7, 30] as const).map((offset) => {
                      const active = observatoryControls.dayOffset === offset;
                      return (
                        <button
                          key={offset}
                          type="button"
                          onClick={() => observatoryControls.onChangeDayOffset(offset)}
                          className={`px-2 py-1 rounded-md font-mono text-[11px] tabular-nums border transition-colors ${
                            active
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant'
                          }`}
                        >
                          {offset === 0 ? (isEn ? 'Today' : 'आज') : offset > 0 ? `+${offset}d` : `${offset}d`}
                        </button>
                      );
                    })}
                    {observatoryControls.dayOffset !== 0 && observatoryControls.onApplyDate && (
                      <button
                        type="button"
                        onClick={observatoryControls.onApplyDate}
                        className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-light-primary/40 dark:border-dark-primary/40 text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                      >
                        {isEn ? 'Apply' : 'लागू'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Intraday Clock Scrubber (00:00–23:59) driving Live Rising Lagna & Horizon Sky */}
                {observatoryControls.onChangeTimeMinutes &&
                  typeof observatoryControls.timeMinutes === 'number' && (
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                          schedule
                        </span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                          {observatoryControls.formattedTimeStr}
                        </span>
                        {observatoryControls.lagnaRashiLabel && (
                          <span className="font-mono tabular-nums text-[11px] text-amber-700 dark:text-amber-300 whitespace-nowrap">
                            · {observatoryControls.lagnaRashiLabel}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-[120px] flex items-center gap-2">
                        <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          00:00
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={1425}
                          step={15}
                          value={observatoryControls.timeMinutes}
                          onChange={(e) =>
                            observatoryControls.onChangeTimeMinutes!(Number(e.target.value))
                          }
                          aria-label={isEn ? 'Scrub intraday clock (Lagna & Horizon)' : 'दैनिक घड़ी समय स्क्रबर'}
                          className="w-full accent-amber-600 dark:accent-amber-400 cursor-pointer"
                        />
                        <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          23:45
                        </span>
                      </div>

                      {observatoryControls.onResetToNow && (
                        <button
                          type="button"
                          onClick={observatoryControls.onResetToNow}
                          className="px-2 py-1 rounded-md text-[11px] font-medium border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                        >
                          {isEn ? 'Now' : 'अभी'}
                        </button>
                      )}
                    </div>
                  )}

                {/* Active Choghadiya / Rahu Kaal + ±30d Ingress/Retro Milestones + Celestial Event Finder */}
                {(observatoryControls.solarSkyData ||
                  (observatoryControls.ingressMilestones &&
                    observatoryControls.ingressMilestones.length > 0) ||
                  (observatoryControls.celestialEvents &&
                    observatoryControls.celestialEvents.length > 0)) && (
                  <div className="flex flex-col gap-1.5 pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {observatoryControls.solarSkyData && (
                        <span
                          className={`px-2 py-0.5 rounded font-mono tabular-nums text-[10px] font-semibold whitespace-nowrap border ${
                            observatoryControls.solarSkyData.inRahuKaal
                              ? 'bg-rose-600/15 text-rose-700 dark:text-rose-300 border-rose-500/40'
                              : observatoryControls.solarSkyData.inAbhijit
                                ? 'bg-amber-600/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
                                : observatoryControls.solarSkyData.activeQuality === 'shubh'
                                  ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40'
                                  : 'bg-light-surface-container-high dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant'
                          }`}
                        >
                          {isEn
                            ? observatoryControls.solarSkyData.activeChoghadiyaEn
                            : observatoryControls.solarSkyData.activeChoghadiyaHi}
                        </span>
                      )}
                      {observatoryControls.ingressMilestones?.map((m) => {
                        const active = observatoryControls.dayOffset === m.dayOffset;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              observatoryControls.onChangeDayOffset(m.dayOffset);
                              onSelectPlanet(m.planetKey);
                            }}
                            className={`px-2 py-0.5 rounded font-mono tabular-nums text-[10px] whitespace-nowrap border transition-colors ${
                              active
                                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant/80 dark:border-dark-outline-variant/80 hover:border-light-primary'
                            }`}
                          >
                            {isEn ? m.labelEn : m.labelHi}
                          </button>
                        );
                      })}
                    </div>

                    {observatoryControls.celestialEvents &&
                      observatoryControls.celestialEvents.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pb-0.5">
                          <span className="font-mono tabular-nums text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300 shrink-0 font-semibold">
                            {isEn ? 'Sky Events:' : 'खगोल संयोग:'}
                          </span>
                          {observatoryControls.celestialEvents.map((evt) => {
                            const active = observatoryControls.dayOffset === evt.dayOffset;
                            return (
                              <button
                                key={evt.id}
                                type="button"
                                title={isEn ? evt.summaryEn : evt.summaryHi}
                                onClick={() => {
                                  observatoryControls.onChangeDayOffset(evt.dayOffset);
                                  onSelectPlanet(evt.planetKey);
                                  if (evt.kind === 'moon-nakshatra') {
                                    setShowNakshatraSphere(true);
                                  }
                                  window.setTimeout(() => {
                                    webglRef.current?.focusLongitude(evt.targetLonDeg, 2.35);
                                  }, 80);
                                }}
                                className={`px-2 py-0.5 rounded font-mono tabular-nums text-[10px] whitespace-nowrap border transition-colors ${
                                  active
                                    ? 'bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 border-transparent'
                                    : 'bg-sky-600/10 dark:bg-sky-500/15 text-sky-800 dark:text-sky-200 border-sky-500/35 hover:border-sky-500'
                                }`}
                              >
                                {isEn ? evt.titleEn : evt.titleHi}
                              </button>
                            );
                          })}
                        </div>
                      )}
                  </div>
                )}
              </div>
            )}
          </div>
  );

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleViewportKeyDown}
      onPointerLeave={() => setHoveredTarget(null)}
      aria-label={
        isEn
          ? '3D Celestial Armillary viewport. Drag to rotate, scroll or pinch to zoom, double-click a planet to inspect alignment, press H to toggle controls.'
          : '३D खगोल वेधशाला गोला। घुमाने हेतु खींचें, ज़ूम हेतु स्क्रॉल करें, ग्रह पर डबल-टैप करें, नियंत्रण छिपाने हेतु H दबाएँ।'
      }
      style={phone ? (isFullscreen ? { position: 'fixed', inset: 0, height: '100dvh', zIndex: 100 } : { height: phone.height }) : undefined}
      className={`relative ${
        isFullscreen
          ? 'fixed inset-0 z-[100] w-screen h-[100dvh] bg-[#100D0B] overflow-hidden'
          : phone
            ? 'w-full overflow-hidden bg-[#F4EAD8] dark:bg-[#100D0B]'
          : fullBleed
            ? `w-full ${heightClass} border-b border-light-outline-variant dark:border-dark-outline-variant bg-[#F4EAD8] dark:bg-[#100D0B] overflow-hidden`
            : `flex-1 ${heightClass} rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-[#F4EAD8] dark:bg-[#100D0B] overflow-hidden`
      } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary transition-colors duration-150`}
    >
      {phone && isFullscreen && (
        <button type="button" onClick={toggleFullscreen} className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-30 min-h-[48px] rounded-full border border-line bg-sheet px-5 text-lg font-bold text-text shadow-md">
          {isEn ? 'Close' : 'बंद करें'}
        </button>
      )}
      {phone?.toolsHost && createPortal(<div data-sky-tools className="flex flex-col gap-4">{topToolRow}{dockPanel}</div>, phone.toolsHost)}
      {/* Primary Three.js WebGL 3D Armillary Model or Automatic Canvas2D Fallback */}
      {!useFallback2D ? (
        <CelestialArmillaryWebGL
          ref={webglRef}
          drishti={drishti}
          calm={Boolean(phone)}
          primaryNodes={primaryNodes}
          overlayNodes={overlayNodes}
          aspects={displayAspects}
          orbitalArcs={orbitalArcs}
          showOrbitalArcs={showOrbitalArcs}
          mode={mode}
          selectedPlanetKey={selectedPlanetKey}
          selectedAspectId={selectedAspectId}
          onSelectPlanet={onSelectPlanet}
          onSelectAspect={(asp) => handleSelectAspect(asp)}
          onSelectNakshatra={handleInspectNakshatra}
          onHoverTarget={setHoveredTarget}
          pinnedCompareTarget={pinnedCompare}
          onPinCompareTarget={handlePinOrCompare}
          natalLagnaRashiIndex={observatoryControls?.natalLagnaRashiIndex}
          activeAspects={activeAspects}
          autoRotate={autoRotate}
          isDark={isDark}
          isEn={isEn}
          onWebGLUnavailable={() => setUseFallback2D(true)}
          focusRequest={focusRequest}
          moonPhaseAngle={moonPhaseAngle}
          explodedFactor={explodedFactor}
          viewSpace={viewSpace}
          perspectiveFrame={perspectiveFrame}
          showNakshatraBelt={showNakshatraBelt}
          showNakshatraSphere={showNakshatraSphere}
          selectedExploreNakIndex={exploredNakIndex}
          showSavOverlay={showSavOverlay}
          showNodalPlane={showNodalPlane}
          showYogas={showYogas}
          selectedYogaId={selectedYogaId}
          showYogataras={showYogataras}
          showMuhuratArc={showMuhuratArc}
          showSadeSatiZones={showSadeSatiZones}
          showMoonTithiTrail={showMoonTithiTrail}
          showPrecessionSayana={showPrecessionSayana}
          precessionYears={precessionYears}
          showEclipseCones={showEclipseCones}
          showBhavaChalit={showBhavaChalit}
          showDigbalaPushkara={showDigbalaPushkara}
          ecoMode={ecoMode}
          telemetryByPlanet={observatoryControls?.telemetryByPlanet}
          savHouses={observatoryControls?.savHouses}
          dashaHighlight={observatoryControls?.dashaHighlight}
          grahanStatus={observatoryControls?.grahanStatus}
          twilightPhase={observatoryControls?.twilightPhase}
          lagnaLon={phone ? undefined : observatoryControls?.lagnaLon}
          lagnaLabel={observatoryControls?.lagnaRashiLabel}
          sunSiderealLon={observatoryControls?.sunSiderealLon}
          ayanamsaDeg={observatoryControls?.ayanamsaDeg}
          heliocentricSnapshot={observatoryControls?.heliocentricSnapshot}
          yogaConstellations={observatoryControls?.yogaConstellations}
          solarSkyData={observatoryControls?.solarSkyData}
          yogataras={observatoryControls?.yogataras}
          sadeSatiZones={observatoryControls?.sadeSatiZones}
          moonNakshatraPlacement={observatoryControls?.moonNakshatraPlacement}
          nakshatraAsterisms={observatoryControls?.nakshatraAsterisms}
          nakshatraProfiles={observatoryControls?.nakshatraProfiles}
          moonTithiTrail={observatoryControls?.moonTithiTrail}
          bhavaCusps={observatoryControls?.bhavaCusps}
          chalitShiftedPlanets={observatoryControls?.chalitShiftedPlanets}
          digbalaPushkara={observatoryControls?.digbalaPushkara}
        />
      ) : (
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            simRef.current.dragging = false;
            setHoveredTarget(null);
          }}
          onWheel={handleWheel}
          className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none"
          aria-label={
            isEn
              ? 'Interactive 3D Sidereal Celestial Armillary Sphere'
              : 'इंटरैक्टिव ३D वैदिक खगोल व कुंडली गोला'
          }
        />
      )}

      {/* Interactive Raycast Hover Tooltip for Planets, Drishti Beams, 30d Paths, and 27 Nakshatras */}
      {hoveredTarget && tooltipPosition && !phone && (
        <div
          role="tooltip"
          style={{
            left: `${tooltipPosition.clampedX}px`,
            top: `${tooltipPosition.clampedY}px`,
            transform: tooltipPosition.showBelow
              ? 'translate(-50%, 0)'
              : 'translate(-50%, -100%)',
          }}
          className={`pointer-events-none absolute z-30 w-max max-w-[min(330px,calc(100vw-2rem))] rounded-xl px-3 py-2.5 ${surfacePanelClass}`}
        >
          {hoveredTarget.target.kind === 'planet' &&
            (() => {
              const node = hoveredTarget.target.node;
              const impactText = !showAdvice ? '' : isEn ? node.personalImpactEn : node.personalImpactHi;
              const tone = toneChipMeta(node.personalTone);
              const houseSav = observatoryControls?.savHouses?.find(
                (h) => h.houseNumber === node.house
              );
              const isMahaLord =
                observatoryControls?.dashaHighlight?.mahadashaKey === node.key;
              const isAntarLord =
                observatoryControls?.dashaHighlight?.antardashaKey === node.key;
              return (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: node.color }}
                        aria-hidden="true"
                      />
                      <span className="font-title text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {node.symbol} {isEn ? node.nameEn : `${node.nameHi} · ${node.nameEn.split(' ')[0]}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {node.layer !== 'natal' && (
                        <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container text-light-primary dark:text-dark-primary whitespace-nowrap">
                          {node.layer === 'transit'
                            ? isEn
                              ? 'Transit'
                              : 'गोचर'
                            : isEn
                              ? 'Partner'
                              : 'साथी'}
                        </span>
                      )}
                      <span
                        className={`font-mono tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${tone.cls}`}
                      >
                        {tone.label}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-light-primary dark:text-dark-primary flex items-center justify-between gap-2">
                    <span>
                      {isEn ? node.rashiNameEn : node.rashiNameHi} · {node.degreeFormatted}
                    </span>
                    <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {node.isRetrograde ? (isEn ? '℞ Retro' : '℞ वक्री') : ''}
                      {node.isVargottama ? (isEn ? ' · VG' : ' · वर्गो.') : ''}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {node.nakshatraNameHi} · {isEn ? 'Pada' : 'चरण'} {node.nakshatraPada} ·{' '}
                    {isEn ? `House ${node.house}` : `भाव ${node.house}`}
                  </div>
                  {(isMahaLord || isAntarLord || houseSav || node.navamshaLinkEn) && (
                    <div className="mt-1 flex flex-wrap items-center gap-1 font-mono tabular-nums text-[10px]">
                      {(isMahaLord || isAntarLord) && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-600/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/35">
                          {isMahaLord
                            ? isEn
                              ? 'Mahadasha Lord'
                              : 'महादशानाथ'
                            : isEn
                              ? 'Antardasha Lord'
                              : 'अन्तर्दशानाथ'}
                        </span>
                      )}
                      {houseSav && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35">
                          {isEn
                            ? `SAV H${node.house}: ${houseSav.savBindus} pts`
                            : `अष्टकवर्ग ${houseSav.savBindus} बिंदु`}
                        </span>
                      )}
                      {(isEn ? node.navamshaLinkEn : node.navamshaLinkHi) && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-600/15 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-500/35">
                          {isEn ? node.navamshaLinkEn : node.navamshaLinkHi}
                        </span>
                      )}
                    </div>
                  )}
                  {impactText && (
                    <p className="mt-1.5 pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 font-body text-[11px] leading-snug text-light-on-surface dark:text-dark-on-surface">
                      <span className="font-semibold text-light-primary dark:text-dark-primary">
                        {isEn ? 'Kundali Effect: ' : 'व्यक्तिगत फल: '}
                      </span>
                      {impactText}
                    </p>
                  )}
                  {hoveredArc && (
                    <div className="mt-1 pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 font-mono text-[10px] tabular-nums text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: hoveredArc.glowColor }}
                        aria-hidden="true"
                      />
                      <span>
                        {isEn
                          ? `+30d → ${hoveredArc.endRashiNameEn} ${hoveredArc.endDegreeFormatted}${hoveredArc.crossesSign ? ' (Ingress)' : ''}`
                          : `+30 दिन → ${hoveredArc.endRashiNameHi} ${hoveredArc.endDegreeFormatted}${hoveredArc.crossesSign ? ' (राशि परिवर्तन)' : ''}`}
                      </span>
                    </div>
                  )}
                  {hoverPairSynthesis && (
                    <div className="mt-1.5 pt-1.5 border-t border-amber-500/40 bg-amber-500/10 rounded-lg px-2 py-1.5">
                      <div className="flex items-center justify-between gap-1 font-mono tabular-nums text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                        <span>
                          {isEn ? `vs Pinned: ${hoverPairSynthesis.labelAEn}` : `तुलना: ${hoverPairSynthesis.labelAHi}`}
                        </span>
                        <span>
                          {isEn
                            ? hoverPairSynthesis.maitriOrTaraBadgeEn
                            : hoverPairSynthesis.maitriOrTaraBadgeHi}
                        </span>
                      </div>
                      <p className="mt-0.5 font-body text-[10px] leading-snug text-light-on-surface dark:text-dark-on-surface">
                        {isEn
                          ? hoverPairSynthesis.relationshipDetailEn
                          : hoverPairSynthesis.relationshipDetailHi}
                      </p>
                    </div>
                  )}
                </>
              );
            })()}

          {hoveredTarget.target.kind === 'aspect' &&
            (() => {
              const asp = hoveredTarget.target.aspect;
              const tone = toneChipMeta(asp.personalTone);
              return (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn
                        ? `${asp.fromNameEn.split(' ')[0]} → ${asp.toNameEn.split(' ')[0]}`
                        : `${asp.fromNameHi} → ${asp.toNameHi}`}
                    </span>
                    <span
                      className={`font-mono tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${tone.cls}`}
                    >
                      {tone.label}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 font-mono tabular-nums text-[10px] text-light-primary dark:text-dark-primary">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: asp.color }}
                        aria-hidden="true"
                      />
                      {isEn ? asp.labelEn : asp.labelHi}
                    </span>
                    <span className="tabular-nums">
                      {asp.orbDeg.toFixed(1)}° {isEn ? 'orb' : 'अंतर'}
                    </span>
                  </div>
                  {(() => {
                    const balaVal = asp.balaScore ?? 0.58;
                    const balaPct = Math.round(balaVal * 100);
                    const virupas = asp.balaVirupas ?? Math.round(balaVal * 60);
                    return (
                      <div className="mt-1.5 flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <span>{isEn ? 'Drishti Bala' : 'दृष्टि बल तीव्रता'}</span>
                          <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {isEn ? `${virupas}/60 Virupas (${balaPct}%)` : `${virupas}/60 विरूप (${balaPct}%)`}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-200 motion-reduce:transition-none"
                            style={{
                              width: `${balaPct}%`,
                              backgroundColor: asp.color,
                              opacity: 0.45 + 0.55 * balaVal,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                  {((isEn ? asp.dashaBoostEn : asp.dashaBoostHi) ||
                    (isEn ? asp.savContextEn : asp.savContextHi) ||
                    (isEn ? asp.navamshaLinkEn : asp.navamshaLinkHi)) && (
                    <div className="mt-1 flex flex-wrap items-center gap-1 font-mono tabular-nums text-[10px]">
                      {(isEn ? asp.dashaBoostEn : asp.dashaBoostHi) && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-600/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/35">
                          {isEn ? asp.dashaBoostEn : asp.dashaBoostHi}
                        </span>
                      )}
                      {(isEn ? asp.savContextEn : asp.savContextHi) && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35">
                          {isEn ? asp.savContextEn : asp.savContextHi}
                        </span>
                      )}
                      {(isEn ? asp.navamshaLinkEn : asp.navamshaLinkHi) && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-600/15 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-500/35">
                          {isEn ? asp.navamshaLinkEn : asp.navamshaLinkHi}
                        </span>
                      )}
                    </div>
                  )}
                  {showAdvice && (asp.personalEffectTitleEn || asp.personalEffectTitleHi) && (
                    <div className="mt-1 font-title text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                      {isEn ? asp.personalEffectTitleEn : asp.personalEffectTitleHi}
                    </div>
                  )}
                  {showAdvice && (asp.personalEffectEn || asp.personalEffectHi) && (
                    <p className="mt-1 pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 font-body text-[11px] leading-snug text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? asp.personalEffectEn : asp.personalEffectHi}
                    </p>
                  )}
                  {showAdvice && (() => {
                    const g = buildAspectPracticalGuidance(asp, languageMode);
                    return (
                      <div className="mt-1.5 pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-1 text-[10px]">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`px-1.5 py-0.5 rounded font-mono tabular-nums font-semibold border ${
                              g.polarity === 'benefic'
                                ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                                : g.polarity === 'malefic'
                                  ? 'bg-rose-600/15 text-rose-700 dark:text-rose-300 border-rose-500/40'
                                  : 'bg-amber-600/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
                            }`}
                          >
                            {g.badgeLabel}
                          </span>
                          <span className="font-mono tabular-nums text-[10px] text-light-primary dark:text-dark-primary">
                            {isEn ? 'Click beam for precautions' : 'सावधानी हेतु क्लिक करें'}
                          </span>
                        </div>
                        <p className="leading-snug text-light-on-surface dark:text-dark-on-surface">
                          <strong className="text-rose-700 dark:text-rose-300">
                            {isEn ? 'Avoid: ' : 'सावधानी: '}
                          </strong>
                          {g.precautionAvoid}
                        </p>
                      </div>
                    );
                  })()}
                </>
              );
            })()}

          {hoveredTarget.target.kind === 'orbital-arc' &&
            (() => {
              const arc = hoveredTarget.target.arc;
              const tone = toneChipMeta(arc.personalTone);
              const metaNode =
                primaryNodes.find((n) => n.key === arc.planetKey) ??
                overlayNodes.find((n) => n.key === arc.planetKey);
              return (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {metaNode?.symbol ?? '✦'}{' '}
                      {isEn
                        ? `${metaNode?.nameEn.split(' ')[0] ?? arc.planetKey} 30-Day Path`
                        : `${metaNode?.nameHi ?? arc.planetKey} ३०-दिवसीय पथ`}
                    </span>
                    <span
                      className={`font-mono tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${tone.cls}`}
                    >
                      {tone.label}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] tabular-nums text-amber-700 dark:text-amber-300">
                    {isEn
                      ? `H${arc.startHouse ?? '?'} → H${arc.endHouse ?? '?'} · ${arc.endRashiNameEn} ${arc.endDegreeFormatted}${arc.hasRetrogradeLoop ? ' (℞ Loop)' : ''}`
                      : `भाव ${arc.startHouse ?? '?'} → ${arc.endHouse ?? '?'} · ${arc.endRashiNameHi} ${arc.endDegreeFormatted}${arc.hasRetrogradeLoop ? ' (वक्री वक्र)' : ''}`}
                  </div>
                  {((isEn ? arc.dashaBoostEn : arc.dashaBoostHi) ||
                    (isEn ? arc.savContextEn : arc.savContextHi) ||
                    (isEn ? arc.navamshaLinkEn : arc.navamshaLinkHi)) && (
                    <div className="mt-1 flex flex-wrap items-center gap-1 font-mono tabular-nums text-[10px]">
                      {(isEn ? arc.dashaBoostEn : arc.dashaBoostHi) && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-600/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/35">
                          {isEn ? arc.dashaBoostEn : arc.dashaBoostHi}
                        </span>
                      )}
                      {(isEn ? arc.savContextEn : arc.savContextHi) && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35">
                          {isEn ? arc.savContextEn : arc.savContextHi}
                        </span>
                      )}
                      {(isEn ? arc.navamshaLinkEn : arc.navamshaLinkHi) && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-600/15 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-500/35">
                          {isEn ? arc.navamshaLinkEn : arc.navamshaLinkHi}
                        </span>
                      )}
                    </div>
                  )}
                  {showAdvice && (arc.personalEffectEn || arc.personalEffectHi) && (
                    <p className="mt-1.5 pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 font-body text-[11px] leading-snug text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? arc.personalEffectEn : arc.personalEffectHi}
                    </p>
                  )}
                  {hoverPairSynthesis && (
                    <div className="mt-1.5 pt-1.5 border-t border-amber-500/40 bg-amber-500/10 rounded-lg px-2 py-1.5">
                      <div className="flex items-center justify-between gap-1 font-mono tabular-nums text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                        <span>
                          {isEn ? `vs Pinned: ${hoverPairSynthesis.labelAEn}` : `तुलना: ${hoverPairSynthesis.labelAHi}`}
                        </span>
                        <span>
                          {isEn
                            ? hoverPairSynthesis.maitriOrTaraBadgeEn
                            : hoverPairSynthesis.maitriOrTaraBadgeHi}
                        </span>
                      </div>
                      <p className="mt-0.5 font-body text-[10px] leading-snug text-light-on-surface dark:text-dark-on-surface">
                        {isEn
                          ? hoverPairSynthesis.relationshipDetailEn
                          : hoverPairSynthesis.relationshipDetailHi}
                      </p>
                    </div>
                  )}
                </>
              );
            })()}

          {hoveredTarget.target.kind === 'nakshatra' &&
            (() => {
              const idx = hoveredTarget.target.nakIndex;
              const profile =
                hoveredTarget.target.profile ?? observatoryControls?.nakshatraProfiles?.[idx];
              const tone = toneChipMeta(profile?.personalTone);
              return (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      ✦ #{idx + 1}{' '}
                      {profile
                        ? isEn
                          ? profile.nameEn
                          : profile.nameHi
                        : `Nakshatra ${idx + 1}`}
                    </span>
                    <span
                      className={`font-mono tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${tone.cls}`}
                    >
                      {tone.label}
                    </span>
                  </div>
                  {profile && (
                    <>
                      <div className="mt-0.5 font-mono tabular-nums text-[10px] text-sky-700 dark:text-sky-300 truncate">
                        {isEn
                          ? `${profile.asterismEn} · Lord: ${profile.rulerEn}`
                          : `${profile.asterismHi} · स्वामी: ${profile.rulerHi}`}
                      </div>
                      <div className="mt-0.5 font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {isEn
                          ? `Devata: ${profile.devataEn} · ${profile.qualityEn}`
                          : `देवता: ${profile.devataHi} · ${profile.qualityHi}`}
                      </div>
                      {profile.natalResidents.length > 0 && (
                        <div className="mt-1 font-mono tabular-nums text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                          {isEn ? 'Natal: ' : 'जन्म ग्रह: '}
                          {profile.natalResidents
                            .map((r) => `${isEn ? r.nameEn : r.nameHi} (H${r.house})`)
                            .join(', ')}
                        </div>
                      )}
                      {showAdvice && <p className="mt-1.5 pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 font-body text-[11px] leading-snug text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? profile.personalEffectEn : profile.personalEffectHi}
                      </p>}
                      {hoverPairSynthesis && (
                        <div className="mt-1.5 pt-1.5 border-t border-amber-500/40 bg-amber-500/10 rounded-lg px-2 py-1.5">
                          <div className="flex items-center justify-between gap-1 font-mono tabular-nums text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                            <span>
                              {isEn ? `vs Pinned: ${hoverPairSynthesis.labelAEn}` : `तुलना: ${hoverPairSynthesis.labelAHi}`}
                            </span>
                            <span>
                              {isEn
                                ? hoverPairSynthesis.maitriOrTaraBadgeEn
                                : hoverPairSynthesis.maitriOrTaraBadgeHi}
                            </span>
                          </div>
                          <p className="mt-0.5 font-body text-[10px] leading-snug text-light-on-surface dark:text-dark-on-surface">
                            {isEn
                              ? hoverPairSynthesis.relationshipDetailEn
                              : hoverPairSynthesis.relationshipDetailHi}
                          </p>
                        </div>
                      )}
                      <div className="mt-1 text-[10px] font-mono tabular-nums uppercase tracking-wider text-light-primary dark:text-dark-primary">
                        {pinnedCompare
                          ? isEn
                            ? 'Shift+Click star cluster to compare'
                            : 'तुलना हेतु Shift+क्लिक करें'
                          : isEn
                            ? 'Click star cluster to focus · Shift+Click to pin'
                            : 'ज़ूम हेतु क्लिक · तुलना हेतु Shift+क्लिक करें'}
                      </div>
                    </>
                  )}
                </>
              );
            })()}
        </div>
      )}

      {/* Always-Open Selected Details Card + Collapsed Tools Toggle */}
      {!phone && (
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 sm:top-3.5 sm:left-3.5 sm:right-3.5 z-10 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3">
        <div className={`pointer-events-auto rounded-xl px-3 py-2 sm:px-3.5 sm:py-2.5 w-full sm:w-auto sm:max-w-sm flex flex-col gap-1 ${surfacePanelClass}`}>
          {variant !== 'compact' && detailsOpen && (
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums uppercase tracking-wider text-light-primary dark:text-dark-primary">
              <span className="truncate">
                {isEn ? 'Selected Details' : 'चयनित विवरण'} · {modeBadgeLabel}
              </span>
              {observatoryControls?.coordinatesLabel && (
                <span className="shrink-0 opacity-80 hidden sm:inline">
                  {observatoryControls.coordinatesLabel}
                </span>
              )}
            </div>
          )}
          {selectedNode && (() => {
            const plainGuide = getPlanetPlainGuide(selectedNode.key);
            return (
              <>
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1 min-w-0">
                    {variant !== 'compact' && primaryNodes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => cycleSelectedPlanet(-1)}
                        aria-label={isEn ? 'Previous planet' : 'पिछला ग्रह'}
                        className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] sm:min-h-[30px] sm:min-w-[30px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          chevron_left
                        </span>
                      </button>
                    )}
                    <span className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {selectedNode.symbol}{' '}
                      {isEn
                        ? `${selectedNode.nameEn.split(' ')[0]} · ${selectedNode.rashiNameEn}`
                        : `${selectedNode.nameHi} · ${selectedNode.rashiNameHi}`}
                    </span>
                    {variant !== 'compact' && primaryNodes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => cycleSelectedPlanet(1)}
                        aria-label={isEn ? 'Next planet' : 'अगला ग्रह'}
                        className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] sm:min-h-[30px] sm:min-w-[30px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          chevron_right
                        </span>
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {selectedNode.isVargottama && (
                      <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-600/15 dark:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 whitespace-nowrap">
                        {isEn ? 'VG' : 'वर्गो.'}
                      </span>
                    )}
                    {selectedNode.isRetrograde && (
                      <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-600/15 dark:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/35 whitespace-nowrap">
                        {isEn ? '℞' : 'वक्री'}
                      </span>
                    )}
                    <span className="font-mono text-xs tabular-nums text-light-primary dark:text-dark-primary whitespace-nowrap">
                      {selectedNode.degreeFormatted} · {isEn ? `H${selectedNode.house}` : `भाव ${selectedNode.house}`}
                    </span>
                  </div>
                </div>
                {detailsOpen && <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {selectedNode.nakshatraNameHi} ({isEn ? 'P' : 'च'}.{selectedNode.nakshatraPada})
                  {observatoryControls?.pakshaLabel ? ` · ${observatoryControls.pakshaLabel}` : ''}
                </div>}
                {variant !== 'compact' && detailsOpen && (
                  <p className="text-[11px] leading-snug text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                    {isEn ? plainGuide.plainMeaningEn : plainGuide.plainMeaningHi}
                  </p>
                )}
                {selectedArc && variant !== 'compact' && detailsOpen && (
                  <div className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums text-amber-700 dark:text-amber-300 truncate">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: selectedArc.glowColor }}
                      aria-hidden="true"
                    />
                    <span>
                      {isEn
                        ? `+30d → ${selectedArc.endRashiNameEn} ${selectedArc.endDegreeFormatted}`
                        : `+30 दिन → ${selectedArc.endRashiNameHi} ${selectedArc.endDegreeFormatted}`}
                    </span>
                  </div>
                )}
                {variant !== 'compact' && detailsOpen && observatoryControls && (
                  <div className="mt-0.5 pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex items-center justify-between gap-1.5 text-[10px] font-mono tabular-nums">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          observatoryControls.onChangeDayOffset(Math.max(-30, observatoryControls.dayOffset - 1))
                        }
                        title={isEn ? 'Previous day ([)' : 'पिछला दिन ([)'}
                        className="min-h-[32px] px-2 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                      >
                        −1d
                      </button>
                      <span className="px-1 text-light-on-surface dark:text-dark-on-surface truncate max-w-[105px]">
                        {observatoryControls.formattedDateStr}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          observatoryControls.onChangeDayOffset(Math.min(30, observatoryControls.dayOffset + 1))
                        }
                        title={isEn ? 'Next day (])' : 'अगला दिन (])'}
                        className="min-h-[32px] px-2 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                      >
                        +1d
                      </button>
                    </div>
                    {showAdvice && observatoryControls.telemetryByPlanet?.[selectedNode.key] && (() => {
                      const quickG = buildPlanetQuickGuidance(
                        selectedNode,
                        observatoryControls.telemetryByPlanet?.[selectedNode.key],
                        languageMode
                      );
                      return (
                        <button
                          type="button"
                          onClick={() => setShowTelemetryDrawer((v) => !v)}
                          className={`min-h-[32px] px-2 py-0.5 rounded border font-semibold whitespace-nowrap ${
                            quickG.polarity === 'benefic'
                              ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                              : quickG.polarity === 'malefic'
                                ? 'bg-rose-600/15 text-rose-700 dark:text-rose-300 border-rose-500/40'
                                : 'bg-amber-600/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
                          }`}
                        >
                          {quickG.polarity === 'benefic'
                            ? isEn
                              ? 'Benefic'
                              : 'शुभ'
                            : quickG.polarity === 'malefic'
                              ? isEn
                                ? 'Caution'
                                : 'सावधानी'
                              : isEn
                                ? 'Mixed'
                                : 'मिश्रित'}
                        </button>
                      );
                    })()}
                  </div>
                )}
              </>
            );
          })()}
        </div>

        {/* Top-Right Observatory Tools (Collapsed by default behind single 44px Tools toggle) */}
        <div className="pointer-events-auto flex flex-col items-end gap-2 max-w-full">
          <div className="flex items-center justify-end gap-1.5 flex-wrap">
            {variant !== 'compact' && isMobileScreen && (
              <button
                type="button"
                data-sky-details
                aria-expanded={detailsOpen}
                onClick={() => setDetailsOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold text-light-on-surface dark:text-dark-on-surface ${surfacePanelClass}`}
              >
                <span>{isEn ? 'Details' : 'जानकारी'}</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{detailsOpen ? 'expand_less' : 'expand_more'}</span>
              </button>
            )}
            {variant !== 'compact' && (
              <button
                type="button"
                aria-expanded={showTopTools}
                onClick={() => setShowTopTools((v) => !v)}
                className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  showTopTools
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border border-transparent'
                    : `text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container-high ${surfacePanelClass}`
                }`}
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  tune
                </span>
                <span>{isEn ? 'Tools' : 'उपकरण'}</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {showTopTools ? 'expand_less' : 'expand_more'}
                </span>
              </button>
            )}

            {isFullscreen && (
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isEn ? 'Exit Fullscreen' : 'फुलस्क्रीन बंद करें'}
                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  fullscreen_exit
                </span>
                <span>{isEn ? 'Exit Fullscreen' : 'फुलस्क्रीन बंद'}</span>
              </button>
            )}
          </div>

          {showTopTools && variant !== 'compact' && topToolRow}

          {showCosmicSearch && (() => {
            const q = cosmicSearchQuery.trim().toLowerCase();
            type JumpCandidate =
              | { id: string; kindLabel: string; label: string; sub: string; onJump: () => void }
            ;
            const candidates: JumpCandidate[] = [
              ...primaryNodes.map((n) => ({
                id: `p-${n.key}`,
                kindLabel: isEn ? 'Graha' : 'ग्रह',
                label: `${n.symbol} ${n.nameHi} (${n.nameEn.split(' ')[0]})`,
                sub: `${n.rashiNameHi} · ${n.degreeFormatted}`,
                onJump: () => {
                  onSelectPlanet(n.key);
                  webglRef.current?.focusPlanet(n.key);
                  setShowCosmicSearch(false);
                },
              })),
              ...RASHI_NAMES_HI.map((rHi, idx) => {
                const rEn = RASHI_SHORT_EN_SYMBOLS[idx] ?? '';
                return {
                  id: `r-${idx}`,
                  kindLabel: isEn ? 'Rashi' : 'राशि',
                  label: `${rHi} (${rEn})`,
                  sub: `${idx * 30}°–${(idx + 1) * 30}°`,
                  onJump: () => {
                    webglRef.current?.focusLongitude(idx * 30 + 15, 2.55);
                    setShowCosmicSearch(false);
                  },
                };
              }),
              ...(observatoryControls?.nakshatraProfiles ?? []).map((nk) => ({
                id: `nk-${nk.nakIndex}`,
                kindLabel: isEn ? 'Nakshatra' : 'नक्षत्र',
                label: `${nk.nameHi} (${nk.nameEn})`,
                sub: nk.rulerHi,
                onJump: () => {
                  handleInspectNakshatra(nk.nakIndex);
                  webglRef.current?.focusNakshatra(nk.nakIndex);
                  setShowCosmicSearch(false);
                },
              })),
            ];
            const filtered = q
              ? candidates.filter(
                  (c) =>
                    c.label.toLowerCase().includes(q) ||
                    c.sub.toLowerCase().includes(q) ||
                    c.kindLabel.toLowerCase().includes(q)
                ).slice(0, 8)
              : candidates.slice(0, 9);

            return (
              <aside
                aria-label={isEn ? 'Cosmic 3D Quick-Jump Search' : '३D खगोल त्वरित खोज'}
                className={`w-[min(290px,calc(100vw-1.5rem))] rounded-xl p-2.5 flex flex-col gap-2 text-xs ${surfacePanelClass}`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true">
                    search
                  </span>
                  <input aria-label="Search"
                    ref={cosmicSearchInputRef}
                    type="text"
                    inputMode="search"
                    value={cosmicSearchQuery}
                    onChange={(e) => setCosmicSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && filtered[0]) {
                        e.preventDefault();
                        filtered[0].onJump();
                      } else if (e.key === 'Escape') {
                        e.stopPropagation();
                        setShowCosmicSearch(false);
                      }
                    }}
                    placeholder={isEn ? 'Fly to Graha, Rashi, Nakshatra...' : 'ग्रह, राशि या नक्षत्र पर जाएँ...'}
                    className="w-full bg-transparent text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:outline-none dark:placeholder:text-dark-outline"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCosmicSearch(false)}
                    aria-label={isEn ? 'Close search' : 'बंद करें'}
                    className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface text-xs px-1 transition-colors"
                  >
                    ✕
                  </button>
                </div>
                <div className="max-h-52 overflow-y-auto flex flex-col gap-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 pt-1.5 overscroll-contain">
                  {filtered.length === 0 ? (
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant px-1 py-2 text-center">
                      {isEn ? 'No celestial match found' : 'कोई खगोल पिंड नहीं मिला'}
                    </span>
                  ) : (
                    filtered.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.onJump}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-light-surface-variant/70 dark:hover:bg-dark-surface-container-high flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                      >
                        <span className="truncate font-medium text-light-on-surface dark:text-dark-on-surface">
                          {item.label}
                        </span>
                        <span className="font-mono tabular-nums text-[10px] text-light-primary dark:text-dark-primary shrink-0">
                          {item.kindLabel}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </aside>
            );
          })()}

          {showShortcutsPopover && (
            <aside
              aria-label={isEn ? '3D Observatory Controls Help' : '३D वेधशाला नियंत्रण सहायता'}
              className={`w-[min(272px,calc(100vw-1.5rem))] max-h-[45dvh] overflow-y-auto overscroll-contain rounded-xl p-3 flex flex-col gap-1.5 text-[11px] ${surfacePanelClass}`}
            >
              <div className="flex items-center justify-between border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-1">
                <span className="font-title font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? '3D Khagol Shortcuts' : '३D खगोल शॉर्टकट'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowShortcutsPopover(false)}
                  className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
                  aria-label={isEn ? 'Close help' : 'बंद करें'}
                >
                  ✕
                </button>
              </div>
              <div className="grid grid-cols-[64px_1fr] gap-y-1 font-mono tabular-nums text-[10px]">
                <span className="font-bold text-light-primary dark:text-dark-primary">/</span>
                <span className="font-body text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Find Graha, Rashi or Nakshatra' : 'ग्रह, राशि या नक्षत्र खोजें'}
                </span>
                <span className="font-bold text-light-primary dark:text-dark-primary">Click Beam</span>
                <span className="font-body text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Aspect effects & precautions' : 'दृष्टि प्रभाव व सावधानी देखें'}
                </span>
                <span className="font-bold text-light-primary dark:text-dark-primary">1 – 9</span>
                <span className="font-body text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Select & focus Graha' : 'सीधे ग्रह पर ज़ूम करें'}
                </span>
                <span className="font-bold text-light-primary dark:text-dark-primary">[ / ]</span>
                <span className="font-body text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Step Gochar ±1 day' : 'गोचर तिथि ±१ दिन बदलें'}
                </span>
                <span className="font-bold text-light-primary dark:text-dark-primary">Space</span>
                <span className="font-body text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Play / Pause auto-orbit' : 'स्वतः घूर्णन चालू/बंद'}
                </span>
                <span className="font-bold text-light-primary dark:text-dark-primary">T / F / R</span>
                <span className="font-body text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Camera angle / Focus / Reset' : 'कैमरा कोण / फ़ोकस / रीसेट'}
                </span>
                <span className="font-bold text-light-primary dark:text-dark-primary">H / I</span>
                <span className="font-body text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Zen hide dock / Inspector' : 'ज़ेन दृश्य / सूक्ष्म विवरण'}
                </span>
              </div>
            </aside>
          )}

          {/* Collapsible In-Stage Planet Precision Telemetry Drawer */}
          {showTelemetryDrawer &&
            selectedNode &&
            observatoryControls?.telemetryByPlanet?.[selectedNode.key] &&
            (() => {
              const tel = observatoryControls.telemetryByPlanet[selectedNode.key];
              const houseSav = observatoryControls.savHouses?.find(
                (h) => h.houseNumber === selectedNode.house
              );
              const isMahaLord =
                observatoryControls.dashaHighlight?.mahadashaKey === selectedNode.key;
              const isAntarLord =
                observatoryControls.dashaHighlight?.antardashaKey === selectedNode.key;
              const grahan = observatoryControls.grahanStatus;
              return (
                <aside
                  aria-label={isEn ? 'Planet Telemetry Inspector' : 'ग्रह सूक्ष्म विवरण'}
                  className={`w-[min(276px,calc(100vw-1.5rem))] max-h-[45dvh] sm:max-h-[62dvh] overflow-y-auto overscroll-contain rounded-xl p-3 flex flex-col gap-2 text-xs ${surfacePanelClass}`}
                >
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <span className="font-title font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {selectedNode.symbol}{' '}
                      {isEn ? selectedNode.nameEn : selectedNode.nameHi}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowTelemetryDrawer(false)}
                      aria-label={isEn ? 'Close inspector' : 'बंद करें'}
                      className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 font-mono tabular-nums text-[11px]">
                    <div>
                      <span className="block text-[10px] font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Speed (°/day)' : 'दैनिक गति'}
                      </span>
                      <span
                        className={
                          tel.speedDegPerDay < 0
                            ? 'text-rose-600 dark:text-rose-400 font-semibold'
                            : 'text-light-on-surface dark:text-dark-on-surface font-semibold'
                        }
                      >
                        {tel.speedDegPerDay >= 0 ? '+' : ''}
                        {tel.speedDegPerDay.toFixed(2)}°
                        {tel.isStationary
                          ? isEn
                            ? ' (Stn)'
                            : ' (स्तम्भी)'
                          : tel.speedDegPerDay < 0
                            ? ' ℞'
                            : ''}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Horizon Alt' : 'क्षितिज ऊँचाई'}
                      </span>
                      <span className="text-light-on-surface dark:text-dark-on-surface font-semibold">
                        {tel.horizonAltDeg.toFixed(1)}°{' '}
                        {tel.isAboveHorizon
                          ? isEn
                            ? '(Up)'
                            : '(उदित)'
                          : isEn
                            ? '(Set)'
                            : '(अस्तगत)'}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Combustion' : 'सूर्य अस्त विचार'}
                      </span>
                      <span
                        className={
                          tel.isCombust
                            ? 'text-amber-600 dark:text-amber-400 font-semibold'
                            : 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        }
                      >
                        {selectedNode.key === 'sun'
                          ? '—'
                          : tel.isCombust
                            ? `${isEn ? 'Astanga' : 'अस्त'} (${tel.sunSeparationDeg.toFixed(1)}°)`
                            : `${isEn ? 'Clear' : 'उदय'} (${tel.sunSeparationDeg.toFixed(0)}°)`}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'House SAV' : 'भाव अष्टकवर्ग'}
                      </span>
                      <span className="text-light-on-surface dark:text-dark-on-surface font-semibold">
                        {houseSav
                          ? `${houseSav.savBindus} ${isEn ? 'pts' : 'बिंदु'}`
                          : `H${selectedNode.house}`}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Sky Visibility' : 'नेत्र-गोचर'}
                      </span>
                      <span
                        className={
                          tel.isNakedEyeVisible
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant font-semibold'
                        }
                      >
                        {tel.isNakedEyeVisible
                          ? isEn
                            ? 'Visible'
                            : 'दृश्य'
                          : isEn
                            ? 'Hidden'
                            : 'अदृश्य'}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Yogatara' : 'योगतारा'}
                      </span>
                      <span className="text-light-on-surface dark:text-dark-on-surface font-semibold truncate block">
                        {isEn ? tel.nearestYogataraEn : tel.nearestYogataraHi}
                      </span>
                    </div>
                  </div>

                  {observatoryControls.moonNakshatraPlacement && (
                    <div className="pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-0.5 text-[11px]">
                      <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Live Moon Celestial Placement' : 'वर्तमान चन्द्र-नक्षत्र स्थिति'}
                      </span>
                      <span className="font-semibold text-sky-700 dark:text-sky-300">
                        ☽{' '}
                        {isEn
                          ? `${observatoryControls.moonNakshatraPlacement.nakNameEn} · Pada ${observatoryControls.moonNakshatraPlacement.pada} (${observatoryControls.moonNakshatraPlacement.nakProgressPct.toFixed(0)}%)`
                          : `${observatoryControls.moonNakshatraPlacement.nakNameHi} · चरण ${observatoryControls.moonNakshatraPlacement.pada} (${observatoryControls.moonNakshatraPlacement.nakProgressPct.toFixed(0)}%)`}
                      </span>
                      <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn
                          ? `${observatoryControls.moonNakshatraPlacement.asterismEn}${observatoryControls.moonNakshatraPlacement.hoursRemainingInNak !== null ? ` · ~${observatoryControls.moonNakshatraPlacement.hoursRemainingInNak.toFixed(1)}h left` : ''}`
                          : `${observatoryControls.moonNakshatraPlacement.asterismHi}${observatoryControls.moonNakshatraPlacement.hoursRemainingInNak !== null ? ` · शेष ~${observatoryControls.moonNakshatraPlacement.hoursRemainingInNak.toFixed(1)} घं` : ''}`}
                      </span>
                    </div>
                  )}

                  {(tel.inPlanetaryWarWith ||
                    isMahaLord ||
                    isAntarLord ||
                    selectedNode.isVargottama ||
                    grahan?.hasEclipseWindow ||
                    observatoryControls.sadeSatiZones) && (
                    <div className="pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-1 text-[11px]">
                      {selectedNode.isVargottama && (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          {isEn
                            ? 'Vargottama Dignity (D-1 = D-9 Sign)'
                            : 'वर्गोत्तम बल (लग्न व नवमांश समान)'}
                        </span>
                      )}
                      {tel.inPlanetaryWarWith && (
                        <span className="text-rose-600 dark:text-rose-400 font-medium">
                          {isEn
                            ? `Graha Yuddha (Planetary War) · ${tel.warOrbDeg?.toFixed(2)}° orb`
                            : `ग्रह युद्ध सक्रिय · ${tel.warOrbDeg?.toFixed(2)}° अंतर`}
                        </span>
                      )}
                      {isMahaLord && (
                        <span className="text-amber-700 dark:text-amber-300 font-medium">
                          {isEn ? 'Active Mahadasha Lord' : 'सक्रिय महादशानाथ'}
                        </span>
                      )}
                      {isAntarLord && !isMahaLord && (
                        <span className="text-sky-700 dark:text-sky-300 font-medium">
                          {isEn ? 'Active Antardasha Lord' : 'सक्रिय अन्तर्दशानाथ'}
                        </span>
                      )}
                      {observatoryControls.sadeSatiZones && (
                        <span className="text-purple-700 dark:text-purple-300 font-medium">
                          {isEn
                            ? observatoryControls.sadeSatiZones.activeStatusEn
                            : observatoryControls.sadeSatiZones.activeStatusHi}
                        </span>
                      )}
                      {grahan?.hasEclipseWindow && (
                        <span className="text-rose-600 dark:text-rose-400 font-medium">
                          {isEn ? grahan.labelEn : grahan.labelHi}
                        </span>
                      )}
                    </div>
                  )}

                  {(() => {
                    const pGuide = buildPlanetQuickGuidance(selectedNode, tel, languageMode);
                    const planetAspects = displayAspects
                      .filter(
                        (a) =>
                          activeAspects.has(a.kind) &&
                          (a.fromKey === selectedNode.key || a.toKey === selectedNode.key)
                      )
                      .slice(0, 4);
                    return (
                      <>
                        {showAdvice && (
                        <div className="pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-1 text-[11px]">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {isEn ? 'Life Impact & Precaution' : 'जीवन प्रभाव व सावधानी'}
                            </span>
                            <span
                              className={`font-mono tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                                pGuide.polarity === 'benefic'
                                  ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                                  : pGuide.polarity === 'malefic'
                                    ? 'bg-rose-600/15 text-rose-700 dark:text-rose-300 border-rose-500/40'
                                    : 'bg-amber-600/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
                              }`}
                            >
                              {pGuide.badgeLabel}
                            </span>
                          </div>
                          <p className="text-[10.5px] leading-snug text-light-on-surface dark:text-dark-on-surface">
                            {pGuide.realLifeEffect}
                          </p>
                          <p className="text-[10.5px] leading-snug text-rose-700 dark:text-rose-300">
                            <strong>{isEn ? 'Precaution: ' : 'सावधानी: '}</strong>
                            {pGuide.precautionAvoid}
                          </p>
                        </div>
                        )}

                        {planetAspects.length > 0 && (
                          <div className="pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-1">
                            <span className="text-[10px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {isEn ? 'Click Aspect to Inspect in 3D' : '३D में देखने हेतु दृष्टि चुनें'}
                            </span>
                            <div className="flex flex-col gap-1">
                              {planetAspects.map((asp) => {
                                const pol = classifyAspectPolarity(asp);
                                const isSel = selectedAspectId === asp.id;
                                return (
                                  <button
                                    key={asp.id}
                                    type="button"
                                    onClick={() => {
                                      handleSelectAspect(asp);
                                      webglRef.current?.focusAspect(asp.id);
                                    }}
                                    className={`text-left px-2 py-1 rounded-lg border text-[10px] flex items-center justify-between gap-1.5 transition-colors ${
                                      isSel
                                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/15 dark:bg-dark-primary/20 font-semibold'
                                        : 'border-light-outline-variant/60 dark:border-dark-outline-variant/60 hover:bg-light-surface-variant/60 dark:hover:bg-dark-surface-container-high'
                                    }`}
                                  >
                                    <span className="truncate text-light-on-surface dark:text-dark-on-surface">
                                      {isEn
                                        ? `${asp.fromNameEn.split(' ')[0]} → ${asp.toNameEn.split(' ')[0]}`
                                        : `${asp.fromNameHi} → ${asp.toNameHi}`}
                                    </span>
                                    {showAdvice && (
                                    <span
                                      className={`font-mono tabular-nums text-[10px] shrink-0 px-1 rounded ${
                                        pol === 'benefic'
                                          ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15'
                                          : pol === 'malefic'
                                            ? 'text-rose-700 dark:text-rose-300 bg-rose-500/15'
                                            : 'text-amber-700 dark:text-amber-300 bg-amber-500/15'
                                      }`}
                                    >
                                      {pol === 'benefic' ? 'शुभ' : pol === 'malefic' ? 'सावधानी' : 'संतुलित'}
                                    </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </aside>
              );
            })()}
        </div>
      </div>
      )}

      {/* Selected 3D Aspect Practical Effect & Precautions HUD Card */}
      {showAdvice && selectedAspectId &&
        exploredNakIndex === null &&
        !lockedPairSynthesis &&
        (() => {
          const asp = displayAspects.find((a) => a.id === selectedAspectId);
          if (!asp) return null;
          const guidance = buildAspectPracticalGuidance(asp, languageMode);
          const virupas = asp.balaVirupas ?? Math.round((asp.balaScore ?? 0.6) * 60);
          return (
            <aside
              aria-label={isEn ? 'Selected Aspect Practical Effects & Precautions' : 'चयनित दृष्टि का व्यावहारिक प्रभाव व सावधानी'}
              className={`pointer-events-auto absolute ${
                isDockCollapsed ? 'bottom-[68px] sm:bottom-16' : 'bottom-[140px] sm:bottom-[130px]'
              } left-1/2 -translate-x-1/2 z-20 w-[min(740px,95vw)] max-h-[46%] sm:max-h-[58%] overflow-y-auto overscroll-contain rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 flex flex-col gap-2 transition-all duration-200 ${surfacePanelClass} motion-reduce:transition-none`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className={`font-mono tabular-nums text-[10px] font-bold px-2 py-0.5 rounded border whitespace-nowrap ${
                      guidance.polarity === 'benefic'
                        ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                        : guidance.polarity === 'malefic'
                          ? 'bg-rose-600/15 text-rose-700 dark:text-rose-300 border-rose-500/40'
                          : 'bg-amber-600/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
                    }`}
                  >
                    {guidance.badgeLabel}
                  </span>
                  <span className="font-title text-xs sm:text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn
                      ? asp.personalEffectTitleEn || `${asp.fromNameEn.split(' ')[0]} → ${asp.toNameEn.split(' ')[0]} (${asp.labelEn})`
                      : asp.personalEffectTitleHi || `${asp.fromNameHi} → ${asp.toNameHi} (${asp.labelHi})`}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {asp.orbDeg.toFixed(1)}° · {virupas}/60 {isEn ? 'Virupa' : 'विरूप'}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => webglRef.current?.focusAspect(asp.id)}
                    className="px-2 py-1 rounded-md text-[11px] font-semibold bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90"
                  >
                    {isEn ? 'Frame Beam' : '३D फ़ोकस'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPlanet(asp.fromKey);
                      webglRef.current?.focusPlanet(asp.fromKey);
                    }}
                    className="px-2 py-1 rounded-md text-[11px] font-medium border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                  >
                    {isEn ? asp.fromNameEn.split(' ')[0] : asp.fromNameHi}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPlanet(asp.toKey);
                      webglRef.current?.focusPlanet(asp.toKey);
                    }}
                    className="px-2 py-1 rounded-md text-[11px] font-medium border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                  >
                    {isEn ? asp.toNameEn.split(' ')[0] : asp.toNameHi}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectAspect(null)}
                    aria-label={isEn ? 'Close aspect guidance' : 'बंद करें'}
                    className="ml-0.5 p-1 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono tabular-nums">
                {guidance.domains.map((dom) => (
                  <span
                    key={dom.id}
                    className="px-1.5 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                  >
                    {dom.label}
                  </span>
                ))}
                {asp.dashaBoostEn && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-600/15 text-amber-800 dark:text-amber-300 border border-amber-500/35">
                    {isEn ? asp.dashaBoostEn : asp.dashaBoostHi}
                  </span>
                )}
              </div>

              <p className="font-body text-xs text-light-on-surface dark:text-dark-on-surface leading-snug">
                {guidance.realLifeEffect}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5">
                  <span className="block font-mono tabular-nums text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                    {isEn ? 'What To Do' : isHinglish ? 'Kya Karein (Do)' : 'क्या करें'}
                  </span>
                  <span className="text-light-on-surface dark:text-dark-on-surface leading-snug">
                    {guidance.doAction}
                  </span>
                </div>
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5">
                  <span className="block font-mono tabular-nums text-[10px] font-bold text-rose-800 dark:text-rose-300">
                    {isEn ? 'Precaution / Avoid' : isHinglish ? 'Savdhani / Avoid' : 'सावधानी व क्या टालें'}
                  </span>
                  <span className="text-light-on-surface dark:text-dark-on-surface leading-snug">
                    {guidance.precautionAvoid}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-light-primary dark:text-dark-primary font-medium">
                <strong>{isEn ? 'Simple Remedy: ' : isHinglish ? 'Upay: ' : 'सरल उपाय: '}</strong>
                {guidance.remedy}
              </div>
            </aside>
          );
        })()}

      {/* Interactive 27-Nakshatra Celestial Explorer Inspector Card (Docked cleanly above bottom dock) */}
      {exploredNakIndex !== null &&
        observatoryControls?.nakshatraProfiles?.[exploredNakIndex] &&
        (() => {
          const profile = observatoryControls.nakshatraProfiles![exploredNakIndex];
          const tone = toneChipMeta(profile.personalTone);
          return (
            <div
              role="region"
              aria-label={isEn ? 'Nakshatra Sphere Inspector' : 'नक्षत्र खगोल विवरण'}
              className={`pointer-events-auto absolute ${
                isDockCollapsed ? 'bottom-[68px] sm:bottom-16' : 'bottom-[140px] sm:bottom-[130px]'
              } left-1/2 -translate-x-1/2 z-20 w-[min(660px,94vw)] max-h-[46%] sm:max-h-[58%] overflow-y-auto overscroll-contain rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 flex flex-col gap-1.5 transition-all duration-200 ${surfacePanelClass} motion-reduce:transition-none`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded bg-sky-600/15 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300">
                    #{profile.nakIndex + 1}/27
                  </span>
                  <span className="font-title text-xs sm:text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? profile.nameEn : profile.nameHi} ·{' '}
                    <span className="text-light-primary dark:text-dark-primary font-normal">
                      {isEn ? profile.asterismEn : profile.asterismHi}
                    </span>
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${tone.cls}`}
                  >
                    {tone.label}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleInspectNakshatra(profile.nakIndex - 1)}
                    aria-label={isEn ? 'Previous Nakshatra' : 'पिछला नक्षत्र'}
                    className="px-2 py-1 rounded-md text-[11px] font-medium border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                  >
                    {isEn ? 'Prev' : 'पिछला'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInspectNakshatra(profile.nakIndex + 1)}
                    aria-label={isEn ? 'Next Nakshatra' : 'अगला नक्षत्र'}
                    className="px-2 py-1 rounded-md text-[11px] font-medium border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                  >
                    {isEn ? 'Next' : 'अगला'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handlePinOrCompare({ kind: 'nakshatra', nakIndex: profile.nakIndex })
                    }
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                      pinnedCompare?.kind === 'nakshatra' &&
                      pinnedCompare.nakIndex === profile.nakIndex
                        ? 'bg-amber-600 text-white border-transparent'
                        : pinnedCompare
                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                          : 'border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant'
                    }`}
                  >
                    {pinnedCompare?.kind === 'nakshatra' &&
                    pinnedCompare.nakIndex === profile.nakIndex
                      ? isEn
                        ? 'Pinned A'
                        : 'पिन A'
                      : pinnedCompare
                        ? isEn
                          ? 'Compare B'
                          : 'तुलना B'
                        : isEn
                          ? 'Pin A'
                          : 'पिन करें'}
                  </button>
                  <button
                    type="button"
                    onClick={() => webglRef.current?.focusNakshatra(profile.nakIndex)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 hover:opacity-90"
                  >
                    {isEn ? 'Focus Sky' : 'आकाश ज़ूम'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExploredNakIndex(null)}
                    aria-label={isEn ? 'Close Nakshatra inspector' : 'बंद करें'}
                    className="ml-0.5 p-1 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>
                  {isEn ? `Devata: ${profile.devataEn}` : `देवता: ${profile.devataHi}`}
                </span>
                <span>
                  {isEn ? `Lord: ${profile.rulerEn}` : `स्वामी: ${profile.rulerHi}`}
                </span>
                <span>
                  {isEn
                    ? `${profile.ganaEn} · ${profile.nadiEn} Nadi · ${profile.qualityEn}`
                    : `${profile.ganaHi} गण · ${profile.nadiHi} नाड़ी · ${profile.qualityHi}`}
                </span>
                <span>
                  ★ {isEn ? profile.yogataraEn : profile.yogataraHi}
                </span>
              </div>

              {(profile.natalResidents.length > 0 || profile.transitResidents.length > 0) && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
                  {profile.natalResidents.length > 0 && (
                    <span className="px-2 py-0.5 rounded bg-amber-600/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/35">
                      {isEn ? 'Natal: ' : 'जन्म स्थित: '}
                      {profile.natalResidents
                        .map((r) => `${isEn ? r.nameEn : r.nameHi} (H${r.house})`)
                        .join(', ')}
                    </span>
                  )}
                  {profile.transitResidents.length > 0 && (
                    <span className="px-2 py-0.5 rounded bg-sky-600/15 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-500/35">
                      {isEn ? 'Transit Now: ' : 'वर्तमान गोचर: '}
                      {profile.transitResidents
                        .map((r) => (isEn ? r.nameEn : r.nameHi))
                        .join(', ')}
                    </span>
                  )}
                </div>
              )}

              {showAdvice && <p className="font-body text-[11px] sm:text-xs text-light-on-surface dark:text-dark-on-surface leading-snug">
                <span className="font-semibold text-light-primary dark:text-dark-primary">
                  {isEn ? 'Personalized Effect: ' : 'कुंडली पर प्रभाव: '}
                </span>
                {isEn ? profile.personalEffectEn : profile.personalEffectHi}
              </p>}
            </div>
          );
        })()}

      {/* Docked Two-Target Vedic Pair Synthesis HUD (Panchadha Maitri / Navatara Tara Bala / D-9 Cross-Link) */}
      {lockedPairSynthesis &&
        pinnedCompare &&
        pairTargetB &&
        exploredNakIndex === null &&
        (() => {
          const tone = toneChipMeta(lockedPairSynthesis.tone);
          return (
            <div
              role="region"
              aria-label={isEn ? 'Two-Target Vedic Synthesis' : 'द्वि-लक्ष्य ज्योतिष तुलना'}
              className={`pointer-events-auto absolute ${
                isDockCollapsed ? 'bottom-[68px] sm:bottom-16' : 'bottom-[140px] sm:bottom-[130px]'
              } left-1/2 -translate-x-1/2 z-20 w-[min(680px,94vw)] max-h-[46%] sm:max-h-[58%] overflow-y-auto overscroll-contain rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 flex flex-col gap-1.5 transition-all duration-200 ${surfacePanelClass} motion-reduce:transition-none`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-600/20 text-amber-800 dark:text-amber-300 border border-amber-500/40">
                    {isEn ? 'PAIR SYNTHESIS' : 'युग्म फल'}
                  </span>
                  <span className="font-title text-xs sm:text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? lockedPairSynthesis.headlineEn : lockedPairSynthesis.headlineHi}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${tone.cls}`}
                  >
                    {tone.label}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const prevA = pinnedCompare;
                      setPinnedCompare(pairTargetB);
                      setPairTargetB(prevA);
                    }}
                    className="px-2 py-1 rounded-md text-[11px] font-medium border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                  >
                    {isEn ? 'Swap A↔B' : 'अदल-बदल'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPairTargetB(null)}
                    className="px-2 py-1 rounded-md text-[11px] font-medium border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                  >
                    {isEn ? 'Pick New B' : 'नया B चुनें'}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearCompare}
                    aria-label={isEn ? 'Close comparison' : 'तुलना बंद करें'}
                    className="ml-0.5 p-1 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px]">
                <span className="px-2 py-0.5 rounded bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-semibold">
                  {isEn
                    ? lockedPairSynthesis.maitriOrTaraBadgeEn
                    : lockedPairSynthesis.maitriOrTaraBadgeHi}
                </span>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? lockedPairSynthesis.relationshipDetailEn
                    : lockedPairSynthesis.relationshipDetailHi}
                </span>
              </div>

              {showAdvice && <p className="font-body text-[11px] sm:text-xs text-light-on-surface dark:text-dark-on-surface leading-snug">
                {isEn
                  ? lockedPairSynthesis.personalSummaryEn
                  : lockedPairSynthesis.personalSummaryHi}
              </p>}
            </div>
          );
        })()}

      {/* Waiting for Compare B Guidance Pill (when A is pinned, no Inspector/Pair locked) */}
      {pinnedCompare &&
        !pairTargetB &&
        exploredNakIndex === null &&
        tourStepIdx === null &&
        variant !== 'compact' && (
          <div
            className={`pointer-events-auto absolute ${
              isDockCollapsed ? 'bottom-[68px] sm:bottom-16' : 'bottom-[140px] sm:bottom-[130px]'
            } left-1/2 -translate-x-1/2 z-20 max-w-[94vw] rounded-full px-3.5 py-1.5 flex items-center gap-2 text-[11px] font-mono tabular-nums ${surfacePanelClass}`}
          >
            <span className="text-amber-800 dark:text-amber-300 font-semibold">
              {isEn
                ? `Pinned A: ${formatCompareShortLabel(pinnedCompare)} · Hover or Shift+Click any Graha/Nakshatra to compare`
                : `पिन A: ${formatCompareShortLabel(pinnedCompare)} · तुलना हेतु किसी ग्रह/नक्षत्र पर होवर या Shift+क्लिक करें`}
            </span>
            <button
              type="button"
              onClick={handleClearCompare}
              className="px-1.5 py-0.5 rounded bg-rose-600/15 text-rose-700 dark:text-rose-300 text-[10px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {isEn ? 'Clear' : 'हटाएँ'}
            </button>
          </div>
        )}

      {/* Guided Jyotish Tour HUD Bar (Docked above bottom dock, unobstructed center) */}
      {tourStepIdx !== null &&
        exploredNakIndex === null &&
        !lockedPairSynthesis &&
        observatoryControls?.tourSteps &&
        observatoryControls.tourSteps[tourStepIdx] &&
        (() => {
          const steps = observatoryControls.tourSteps!;
          const activeStep = steps[tourStepIdx];
          return (
            <div
              role="region"
              aria-label={isEn ? 'Guided Jyotish Tour' : 'निर्देशित खगोल भ्रमण'}
              className={`pointer-events-auto absolute ${
                isDockCollapsed ? 'bottom-[68px] sm:bottom-16' : 'bottom-[140px] sm:bottom-[130px]'
              } left-1/2 -translate-x-1/2 z-20 w-[min(640px,94vw)] max-h-[45%] overflow-y-auto overscroll-contain rounded-xl px-3.5 sm:px-4 py-2.5 flex flex-col gap-1.5 transition-all duration-200 ${surfacePanelClass} motion-reduce:transition-none`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-xs sm:text-sm font-semibold text-light-primary dark:text-dark-primary">
                  {isEn ? activeStep.titleEn : activeStep.titleHi}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={tourStepIdx === 0}
                    onClick={() => applyTourStep(tourStepIdx - 1)}
                    aria-label={isEn ? 'Previous tour stop' : 'पिछला चरण'}
                    className="px-2 py-1 rounded-md text-[11px] font-medium border border-light-outline-variant dark:border-dark-outline-variant disabled:opacity-40 hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                  >
                    {isEn ? 'Prev' : 'पीछे'}
                  </button>
                  <span className="font-mono text-[11px] tabular-nums px-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {tourStepIdx + 1}/{steps.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      tourStepIdx + 1 < steps.length
                        ? applyTourStep(tourStepIdx + 1)
                        : setTourStepIdx(null)
                    }
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90"
                  >
                    {tourStepIdx + 1 < steps.length
                      ? isEn
                        ? 'Next'
                        : 'अगला'
                      : isEn
                        ? 'Finish'
                        : 'पूर्ण'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTourStepIdx(null)}
                    aria-label={isEn ? 'Exit tour' : 'भ्रमण बंद करें'}
                    className="ml-0.5 p-1 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              </div>
              <p className="font-body text-[11px] sm:text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                {isEn ? activeStep.descriptionEn : activeStep.descriptionHi}
              </p>
            </div>
          );
        })()}

      {/* Compact Variant Slim Footer OR Observatory Collapsible Bottom Control Dock */}
      {variant === 'compact' ? (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleFocusSelected}
              title={isEn ? 'Focus Graha (F)' : 'ग्रह ज़ूम (F)'}
              className={`inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant ${surfacePanelClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                center_focus_strong
              </span>
              <span>{isEn ? 'Focus' : 'ज़ूम'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-label={autoRotate ? 'Pause orbit' : 'Rotate sphere'}
              className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant ${surfacePanelClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {autoRotate ? 'pause' : 'play_arrow'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleResetOrbit}
              title={isEn ? 'Reset orbit (R)' : 'रीसेट (R)'}
              className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant ${surfacePanelClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                my_location
              </span>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isEn ? 'Fullscreen (Shift+F)' : 'पूर्णस्क्रीन (Shift+F)'}
              className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg text-light-primary dark:text-dark-primary hover:bg-light-surface-variant ${surfacePanelClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
              </span>
            </button>
          </div>
          {onExpandObservatory && (
            <button
              type="button"
              onClick={onExpandObservatory}
              className="pointer-events-auto inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                open_in_full
              </span>
              <span>{isEn ? 'Open 3D Observatory' : 'पूर्ण ३D वेधशाला'}</span>
            </button>
          )}
        </div>
      ) : phone ? null : (
        <div className="pointer-events-none absolute bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,95vw)] flex flex-col items-center gap-2">
          {/* Compact Mobile-First Touch Bar + Collapse / Expand Controls Toggle */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
            {isDockCollapsed && (
              <div className={`inline-flex items-center gap-1 p-1 rounded-xl ${surfacePanelClass}`}>
                <button
                  type="button"
                  onClick={handleFocusSelected}
                  aria-label={isEn ? 'Focus selected planet' : 'ग्रह फ़ोकस'}
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    center_focus_strong
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  aria-label={isEn ? 'Zoom in' : 'ज़ूम इन'}
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleZoomOut}
                  aria-label={isEn ? 'Zoom out' : 'ज़ूम आउट'}
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    remove
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleResetOrbit}
                  aria-label={isEn ? 'Reset 3D view' : 'रीसेट दृश्य'}
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    my_location
                  </span>
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg text-light-primary dark:text-dark-primary hover:bg-light-surface-variant"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                  </span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsDockCollapsed((v) => !v)}
              aria-expanded={!isDockCollapsed}
              title={isEn ? 'Toggle Controls (H)' : 'नियंत्रण दिखाएँ/छिपाएँ (H)'}
              className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary ${surfacePanelClass} transition-colors`}
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                {isDockCollapsed ? 'tune' : 'expand_more'}
              </span>
              <span>
                {isDockCollapsed
                  ? isEn
                    ? 'Controls'
                    : 'नियंत्रण'
                  : isEn
                    ? 'Hide Controls'
                    : 'नियंत्रण छिपाएँ'}
              </span>
            </button>
          </div>

          {/* Unified Compact Bottom Dock (Only rendered when expanded) */}
          {!isDockCollapsed && dockPanel}
        </div>
      )}
    </div>
  );
};
