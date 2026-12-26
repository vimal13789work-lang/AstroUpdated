import React, { useEffect, useImperativeHandle, useRef } from 'react';
import type { ModelView } from '../../lib/phoneToEcliptic';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  NakshatraConstellationPattern,
  ObservatoryAspectChord,
  ObservatoryAspectKind,
  ObservatoryBhavaCuspItem,
  ObservatoryChalitShiftItem,
  ObservatoryChartMode,
  ObservatoryCompareTarget,
  ObservatoryDashaHighlight,
  ObservatoryDigbalaPushkaraData,
  ObservatoryGrahanStatus,
  ObservatoryMoonNakshatraPlacement,
  ObservatoryMoonTithiTrail,
  ObservatoryNakshatraProfile,
  ObservatoryOrbitalArc,
  ObservatoryPerspectiveFrame,
  ObservatoryPlanetNode,
  ObservatoryPlanetTelemetry,
  ObservatorySadeSatiZones,
  ObservatorySavHouseItem,
  ObservatorySolarSkyData,
  ObservatoryViewSpace,
  ObservatoryYogaConstellation,
  RASHI_SHORT_EN_SYMBOLS,
  SolarTwilightPhase,
  YogataraStarPoint,
} from '../../lib/observatory3d';
import {
  NAKSHATRA_SPHERE_RADIUS,
  SnapshotCaptionData,
  buildHeliocentricFrameGroup,
  buildHorizonDomeGroup,
  buildLagnaMarkerGroup,
  buildNakshatraBeltGroup,
  buildNakshatraCelestialSphereGroup,
  buildNodalAxisPlaneGroup,
  buildSadeSatiRingGroup,
  buildSavElevationGroup,
  buildSolarMuhuratArcGroup,
  buildYogaConstellationGroup,
  buildYogatarasGroup,
  composeObservatorySnapshotPNG,
  getHeliocentricNodeVec3,
  horizonAltAzToVec3,
  sphLonLatToVec3,
} from '../../lib/observatoryAstrophysicsLayers';
import {
  buildBhavaChalitDomeGroup,
  buildDigbalaPushkaraGroup,
  buildEclipseShadowConesGroup,
  buildMoonTithiTrailGroup,
  buildPrecessionSayanaGroup,
} from '../../lib/observatoryExtendedLayers';
import {
  buildObservatoryPedestalAndSky,
  createObservatorySharedTextures,
  decorateCompositeGrahaAssembly,
} from '../../lib/observatoryProceduralBuilders';
import {
  HeliocentricBodySnapshot,
  PlanetKey,
  RASHI_NAMES_HI,
} from '../../lib/vedicKundali';

export type ArmillaryViewPreset = 'oblique' | 'ecliptic-top' | 'horizon' | 'yantra' | 'terrace';

export interface HoveredPlanetInfo {
  node: ObservatoryPlanetNode;
  x: number;
  y: number;
}

export type Hovered3DTarget =
  | { kind: 'planet'; node: ObservatoryPlanetNode }
  | { kind: 'aspect'; aspect: ObservatoryAspectChord }
  | { kind: 'orbital-arc'; arc: ObservatoryOrbitalArc }
  | { kind: 'nakshatra'; nakIndex: number; profile?: ObservatoryNakshatraProfile };

export interface Hovered3DInfo {
  target: Hovered3DTarget;
  x: number;
  y: number;
}

export interface CelestialArmillaryHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetOrbit: () => void;
  focusPlanet: (key?: PlanetKey) => void;
  focusAspect: (aspectId: string) => void;
  focusLongitude: (deg: number, distance?: number) => void;
  focusMoonNakshatra: () => void;
  focusNakshatra: (nakIndex: number) => void;
  setViewPreset: (preset: ArmillaryViewPreset) => void;
  replayDrishtiArcs: (focusKey?: PlanetKey) => void;
  captureSnapshot: (caption: SnapshotCaptionData) => string | null;
  /** फ़ोन जिधर देखे, मॉडल का वही हिस्सा सामने; null से वापस उँगली वाला दृश्य */
  setPhoneView: (view: ModelView | null, near?: boolean) => void;
}

/** चुने ग्रह की पाराशरी दृष्टि: ग्रह से पूरी राशि तक किरण */
export interface DrishtiRays { nodeId: string; color: string; signs: { rashi: number; label: string }[] }

interface CelestialArmillaryWebGLProps {
  drishti?: DrishtiRays | null;
  /** फ़ोन पर: कम और बड़े नाम, वक्री के बिल्ले नहीं (वह नीचे लिखा है) */
  calm?: boolean;
  primaryNodes: ObservatoryPlanetNode[];
  overlayNodes: ObservatoryPlanetNode[];
  aspects: ObservatoryAspectChord[];
  orbitalArcs?: ObservatoryOrbitalArc[];
  showOrbitalArcs?: boolean;
  mode: ObservatoryChartMode;
  selectedPlanetKey: PlanetKey;
  selectedAspectId?: string | null;
  onSelectPlanet: (key: PlanetKey) => void;
  onSelectAspect?: (aspect: ObservatoryAspectChord) => void;
  onSelectNakshatra?: (nakIndex: number) => void;
  onHoverPlanet?: (info: HoveredPlanetInfo | null) => void;
  onHoverTarget?: (info: Hovered3DInfo | null) => void;
  pinnedCompareTarget?: ObservatoryCompareTarget | null;
  onPinCompareTarget?: (target: ObservatoryCompareTarget) => void;
  natalLagnaRashiIndex?: number;
  activeAspects: Set<ObservatoryAspectKind>;
  autoRotate: boolean;
  isDark: boolean;
  isEn: boolean;
  onWebGLUnavailable: () => void;
  focusRequest?: { key: PlanetKey; nonce: number } | null;
  moonPhaseAngle?: number;
  explodedFactor?: number;
  viewSpace?: ObservatoryViewSpace;
  perspectiveFrame?: ObservatoryPerspectiveFrame;
  showNakshatraBelt?: boolean;
  showNakshatraSphere?: boolean;
  selectedExploreNakIndex?: number | null;
  showSavOverlay?: boolean;
  showNodalPlane?: boolean;
  showYogas?: boolean;
  selectedYogaId?: string | null;
  showYogataras?: boolean;
  showMuhuratArc?: boolean;
  showSadeSatiZones?: boolean;
  showMoonTithiTrail?: boolean;
  showPrecessionSayana?: boolean;
  precessionYears?: number;
  showEclipseCones?: boolean;
  showBhavaChalit?: boolean;
  showDigbalaPushkara?: boolean;
  ecoMode?: boolean;
  telemetryByPlanet?: Record<PlanetKey, ObservatoryPlanetTelemetry>;
  savHouses?: ObservatorySavHouseItem[];
  dashaHighlight?: ObservatoryDashaHighlight;
  grahanStatus?: ObservatoryGrahanStatus;
  twilightPhase?: SolarTwilightPhase;
  lagnaLon?: number;
  lagnaLabel?: string;
  sunSiderealLon?: number;
  ayanamsaDeg?: number;
  heliocentricSnapshot?: HeliocentricBodySnapshot;
  yogaConstellations?: ObservatoryYogaConstellation[];
  solarSkyData?: ObservatorySolarSkyData | null;
  yogataras?: YogataraStarPoint[];
  sadeSatiZones?: ObservatorySadeSatiZones;
  moonNakshatraPlacement?: ObservatoryMoonNakshatraPlacement;
  nakshatraAsterisms?: NakshatraConstellationPattern[];
  nakshatraProfiles?: ObservatoryNakshatraProfile[];
  moonTithiTrail?: ObservatoryMoonTithiTrail;
  bhavaCusps?: ObservatoryBhavaCuspItem[];
  chalitShiftedPlanets?: ObservatoryChalitShiftItem[];
  digbalaPushkara?: ObservatoryDigbalaPushkaraData;
}

// Module-scope reusable math helpers (zero per-frame GC allocations)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vCenter = new THREE.Vector3(0, 0, 0);
const _vDir = new THREE.Vector3();
const _goalCamPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();
const _vOffset = new THREE.Vector3();
const _vCamLift = new THREE.Vector3(0.28, 0.68, 0.28);
const _projVec = new THREE.Vector3();
const _mouse = new THREE.Vector2();
const _vCamDir = new THREE.Vector3();
const _vChord = new THREE.Vector3();
const _vChordHat = new THREE.Vector3();
const _vViewPerp = new THREE.Vector3();
const _vDynMid = new THREE.Vector3();
const _vOut = new THREE.Vector3();
const _vMarkerPos = new THREE.Vector3();
const _vMarkerTan = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _tmpQuat = new THREE.Quaternion();
const _vArcPt = new THREE.Vector3();

const ASPECT_SEGMENTS = 28;

function sphToVec3(deg: number, latDeg: number, radius: number, out: THREE.Vector3) {
  const rad = (deg * Math.PI) / 180;
  const lat = (latDeg * Math.PI) / 180;
  out.set(
    radius * Math.cos(lat) * Math.cos(rad),
    radius * Math.sin(lat),
    radius * Math.cos(lat) * Math.sin(rad)
  );
  return out;
}

function detectSoftwareWebGL(): { supported: boolean; isSoftware: boolean } {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return { supported: false, isSoftware: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftware };
  } catch {
    return { supported: false, isSoftware: true };
  }
}

function createEclipticDialTexture(isDark: boolean, maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle translucent ring band
  ctx.beginPath();
  ctx.arc(cx, cy, 468, 0, Math.PI * 2);
  ctx.arc(cx, cy, 422, 0, Math.PI * 2, true);
  ctx.fillStyle = isDark ? 'rgba(143, 211, 204, 0.08)' : 'rgba(0, 69, 65, 0.06)';
  ctx.fill();

  // 72 degree tick marks (every 5°)
  for (let i = 0; i < 72; i++) {
    const angle = (i * 5 * Math.PI) / 180;
    const isSign = i % 6 === 0;
    const rIn = isSign ? 420 : i % 2 === 0 ? 436 : 448;
    const rOut = 468;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * rIn, cy + Math.sin(angle) * rIn);
    ctx.lineTo(cx + Math.cos(angle) * rOut, cy + Math.sin(angle) * rOut);
    ctx.strokeStyle = isSign
      ? isDark
        ? 'rgba(143, 211, 204, 0.72)'
        : 'rgba(0, 69, 65, 0.65)'
      : isDark
        ? 'rgba(190, 201, 199, 0.28)'
        : 'rgba(63, 73, 71, 0.25)';
    ctx.lineWidth = isSign ? 2.6 : 1.2;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createTextSpriteTexture(
  text: string,
  options: {
    textColor: string;
    bgColor?: string;
    borderColor?: string;
    fontSize?: number;
    fontFamily?: string;
    fontWeight?: string;
  },
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  const font = `${options.fontWeight ?? '600'} ${options.fontSize ?? 24}px ${
    options.fontFamily ?? '"Space Mono", monospace'
  }`;
  ctx.font = font;
  const measured = Math.min(232, Math.max(64, ctx.measureText(text).width + 26));

  if (options.bgColor) {
    const x = (256 - measured) / 2;
    const y = 12;
    const h = 40;
    const r = 10;
    ctx.beginPath();
    ctx.roundRect(x, y, measured, h, r);
    ctx.fillStyle = options.bgColor;
    ctx.fill();
    if (options.borderColor) {
      ctx.strokeStyle = options.borderColor;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  ctx.font = font;
  ctx.fillStyle = options.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createRetrogradeBadgeTexture(
  en: boolean,
  dark: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 56;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 192, 56);

  const label = en ? '℞ RETROGRADE' : '℞ वक्री';
  ctx.font = '700 18px "Plus Jakarta Sans", "Anek Devanagari Variable", sans-serif';
  const pillW = Math.min(180, Math.max(96, ctx.measureText(label).width + 26));
  const pillH = 34;
  const x = (192 - pillW) / 2;
  const y = (56 - pillH) / 2;

  ctx.beginPath();
  ctx.roundRect(x, y, pillW, pillH, 10);
  ctx.fillStyle = dark ? 'rgba(159, 18, 57, 0.94)' : 'rgba(190, 18, 60, 0.94)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = dark ? '#FDA4AF' : '#FFE4E6';
  ctx.stroke();

  ctx.fillStyle = '#FFF1F2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 96, 29);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  return tex;
}

function createAspectBeamTexture(
  dashed: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const width = 128;
  const height = 32;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, width, height);

  // Vertical soft filament core profile (bright center, smooth falloff at edges)
  const vGrad = ctx.createLinearGradient(0, 0, 0, height);
  vGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  vGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.45)');
  vGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1.0)');
  vGrad.addColorStop(0.72, 'rgba(255, 255, 255, 0.45)');
  vGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  if (!dashed) {
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, width, height);
  } else {
    // 4 directional rounded dashes per UV repeat
    ctx.fillStyle = vGrad;
    const dashCount = 4;
    const cell = width / dashCount;
    for (let i = 0; i < dashCount; i++) {
      const x = i * cell + 3;
      const w = cell * 0.62;
      ctx.beginPath();
      ctx.roundRect(x, 2, w, height - 4, 6);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  tex.userData.shared = true;
  if (dashed) {
    tex.repeat.set(3.5, 1);
  }
  tex.needsUpdate = true;
  return tex;
}

function createRadialGlowTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.22)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  return tex;
}

function createLunarSurfaceTexture(maxAniso: number): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Base bright highland lunar regolith
  ctx.fillStyle = '#D8DDE2';
  ctx.fillRect(0, 0, width, height);

  // Subtle multi-harmonic lunar Maria (dark basalt plains)
  const mariaPatches: [number, number, number, number, string][] = [
    [168, 96, 68, 44, 'rgba(92, 102, 114, 0.48)'],
    [224, 112, 54, 38, 'rgba(84, 94, 106, 0.52)'],
    [276, 86, 48, 32, 'rgba(96, 106, 118, 0.44)'],
    [138, 134, 46, 32, 'rgba(104, 114, 126, 0.40)'],
    [320, 124, 44, 30, 'rgba(90, 100, 112, 0.42)'],
    [390, 102, 58, 36, 'rgba(98, 108, 120, 0.36)'],
    [76, 114, 52, 34, 'rgba(95, 105, 117, 0.38)'],
  ];
  for (const [cx, cy, rx, ry, fill] of mariaPatches) {
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(rx, ry));
    grad.addColorStop(0, fill);
    grad.addColorStop(0.65, fill.replace(/0\.\d+\)$/, '0.24)'));
    grad.addColorStop(1, 'rgba(120, 130, 140, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  // Deterministic seeded craters & bright ray highlights
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 140; i++) {
    const x = rand() * width;
    const y = 20 + rand() * (height - 40);
    const r = 2 + rand() * 11;
    // Crater depression
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(110, 120, 132, ${0.14 + rand() * 0.16})`;
    ctx.fill();
    // Bright sunlit rim
    ctx.beginPath();
    ctx.arc(x - r * 0.14, y - r * 0.14, r * 0.92, Math.PI * 0.95, Math.PI * 1.95);
    ctx.strokeStyle = `rgba(248, 250, 252, ${0.22 + rand() * 0.2})`;
    ctx.lineWidth = Math.max(0.8, r * 0.16);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  return tex;
}

function createMoonPhaseShaderMaterial(options: {
  surfaceTex: THREE.CanvasTexture;
  phaseAngleDeg: number;
  isDark: boolean;
  isTransitRing: boolean;
  isSynastryRing: boolean;
  isPrimarySelected: boolean;
}): THREE.ShaderMaterial {
  const elongationRad = (options.phaseAngleDeg * Math.PI) / 180;
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: options.surfaceTex },
      uPhaseAngleRad: { value: elongationRad },
      uLitColor: { value: new THREE.Color('#FFF7E2') },
      uDarkColor: { value: new THREE.Color(options.isDark ? '#1A2634' : '#2E3D4F') },
      uRimColor: {
        value: new THREE.Color(options.isSynastryRing ? '#FFB59D' : '#BDE9E2'),
      },
      uHoverBoost: { value: 0.0 },
      uSelectedBoost: { value: options.isPrimarySelected ? 1.0 : 0.0 },
      uOpacity: { value: options.isTransitRing ? 0.84 : 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vViewNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uPhaseAngleRad;
      uniform vec3 uLitColor;
      uniform vec3 uDarkColor;
      uniform vec3 uRimColor;
      uniform float uHoverBoost;
      uniform float uSelectedBoost;
      uniform float uOpacity;

      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewPos;

      void main() {
        vec3 N = normalize(vViewNormal);
        vec3 V = normalize(vViewPos);

        // Solar-lunar elongation in view space (0=Amavasya backlit, PI/2=Shukla half, PI=Purnima full, 3PI/2=Krishna half)
        vec3 sunDir = normalize(vec3(sin(uPhaseAngleRad), 0.12, -cos(uPhaseAngleRad)));

        vec3 albedo = texture2D(uMap, vUv).rgb;

        // Finite-difference crater/maria micro-relief along surface normal
        float hC = dot(albedo, vec3(0.333));
        float hR = dot(texture2D(uMap, vUv + vec2(0.004, 0.0)).rgb, vec3(0.333));
        float hU = dot(texture2D(uMap, vUv + vec2(0.0, 0.008)).rgb, vec3(0.333));
        vec3 bumpedN = normalize(N + vec3((hC - hR) * 1.45, (hC - hU) * 1.45, 0.0));

        float ndl = dot(bumpedN, sunDir);
        float ndv = max(dot(bumpedN, V), 0.06);

        // Soft terminator + Lommel-Seeliger-inspired lunar regolith brightness curve
        float rawLit = smoothstep(-0.07, 0.11, ndl);
        float lommel = max(ndl, 0.0) / (max(ndl, 0.0) + ndv * 0.55 + 0.08);
        float diffuseLit = clamp(mix(rawLit, lommel * 1.38, 0.45) * rawLit, 0.0, 1.0);

        // Subtle warm solar scattering along the terminator edge
        float terminatorBand = exp(-pow(ndl * 7.2, 2.0)) * 0.20;

        vec3 nightSide = uDarkColor * (0.48 + 0.52 * albedo);
        vec3 daySide = albedo * uLitColor * (0.45 + 0.84 * diffuseLit);

        vec3 color = mix(nightSide, daySide, diffuseLit);
        color += vec3(0.96, 0.74, 0.46) * terminatorBand;

        // Delicate Fresnel limb glow (highlights Amavasya backlit crescent & hover/selection focus)
        float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.7);
        float rimIntensity = 0.18 + 0.28 * uSelectedBoost + 0.52 * uHoverBoost;
        color += uRimColor * fresnel * rimIntensity;
        color += uLitColor * (0.14 * uHoverBoost + 0.05 * uSelectedBoost);

        gl_FragColor = vec4(color, uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: options.isTransitRing,
    toneMapped: true,
  });
}

function createFadedOrbitalArcMaterial(
  colorHex: string,
  baseOpacity: number,
  isDark: boolean,
  isFocused: boolean
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: baseOpacity },
      uFocusBoost: { value: isFocused ? 1.0 : 0.0 },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    },
    vertexShader: `
      attribute float aProgress;
      varying float vProgress;
      void main() {
        vProgress = aProgress;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uFocusBoost;
      uniform float uIsDark;
      varying float vProgress;
      void main() {
        float head = smoothstep(0.0, 0.03, vProgress);
        float fade = pow(clamp(1.0 - vProgress, 0.0, 1.0), mix(1.25, 0.72, uFocusBoost));
        vec3 tint = mix(uColor, vec3(1.0, 0.99, 0.96), uIsDark > 0.5 ? 0.55 : 0.25);
        gl_FragColor = vec4(tint, head * fade * uOpacity);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    toneMapped: false,
  });
}

function createGlowingOrbitalRibbonMaterial(
  colorHex: string,
  baseOpacity: number,
  isDark: boolean,
  isFocused: boolean
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: baseOpacity },
      uTime: { value: 0.0 },
      uFocusBoost: { value: isFocused ? 1.0 : 0.0 },
      uHalfWidth: { value: isDark ? 0.024 : 0.02 },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    },
    vertexShader: `
      attribute vec3 aTangent;
      attribute float aSide;
      attribute float aProgress;

      uniform float uHalfWidth;
      uniform float uFocusBoost;

      varying float vProgress;
      varying float vSide;

      void main() {
        vProgress = aProgress;
        vSide = aSide;

        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vec3 mvTan = (modelViewMatrix * vec4(aTangent, 0.0)).xyz;
        float tanLen = length(mvTan);
        mvTan = tanLen > 0.0001 ? mvTan / tanLen : vec3(1.0, 0.0, 0.0);

        vec3 viewDir = normalize(-mvPos.xyz);
        vec3 perp = cross(mvTan, viewDir);
        float perpLen = length(perp);
        perp = perpLen > 0.0001 ? perp / perpLen : vec3(0.0, 1.0, 0.0);

        float widthScale = mix(1.0, 0.48, pow(aProgress, 1.2)) * (1.0 + 0.52 * uFocusBoost);
        float distScale = clamp(length(mvPos.xyz) * 0.28, 0.58, 1.85);
        mvPos.xyz += perp * (aSide * uHalfWidth * widthScale * distScale);

        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      uniform float uFocusBoost;
      uniform float uIsDark;

      varying float vProgress;
      varying float vSide;

      void main() {
        float dist = abs(vSide);
        float core = exp(-dist * dist * 18.0);
        float halo = exp(-dist * dist * 2.8) * (0.58 + 0.28 * uFocusBoost);

        float headSmooth = smoothstep(0.0, 0.035, vProgress);
        float tailFade = pow(clamp(1.0 - vProgress, 0.0, 1.0), mix(1.15, 0.68, uFocusBoost));
        float wave = 0.84 + 0.16 * sin(vProgress * 18.0 - uTime * 2.6);
        float endGlint = smoothstep(0.90, 1.0, vProgress) * 0.32;

        vec3 coreTint = mix(uColor, vec3(1.0, 0.99, 0.95), uIsDark > 0.5 ? 0.68 : 0.36);
        vec3 baseTint = uIsDark > 0.5 ? uColor * 1.18 : uColor * 0.92;
        vec3 rgb = mix(baseTint, coreTint, core);

        float energy = (core * 1.15 + halo) * headSmooth * (tailFade * wave + endGlint * 0.35);
        float alpha = clamp(energy * uOpacity, 0.0, 1.0);
        if (alpha < 0.004) discard;

        gl_FragColor = vec4(rgb, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    toneMapped: false,
  });
}

function createDrishtiBeamShaderMaterial(options: {
  color: THREE.Color;
  balaScore: number;
  dashed: boolean;
  baseOpacity: number;
  isDark: boolean;
  initDrawProgress?: number;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: options.color.clone() },
      uBala: { value: options.balaScore },
      uOpacity: { value: options.baseOpacity },
      uDrawProgress: { value: options.initDrawProgress ?? 1.0 },
      uTime: { value: 0.0 },
      uDashed: { value: options.dashed ? 1.0 : 0.0 },
      uIsDark: { value: options.isDark ? 1.0 : 0.0 },
      uFocusBoost: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uBala;
      uniform float uOpacity;
      uniform float uDrawProgress;
      uniform float uTime;
      uniform float uDashed;
      uniform float uIsDark;
      uniform float uFocusBoost;
      varying vec2 vUv;

      void main() {
        if (vUv.x > uDrawProgress) discard;

        float crossDist = abs(vUv.y * 2.0 - 1.0);
        float core = exp(-crossDist * crossDist * 9.5);
        float halo = exp(-crossDist * crossDist * 2.2) * (0.28 + 0.62 * uBala);

        float endTaper = smoothstep(0.0, 0.045, vUv.x) * smoothstep(1.0, 0.955, vUv.x);

        float dashFactor = 1.0;
        if (uDashed > 0.5) {
          float phase = fract(vUv.x * 16.0 - uTime * 2.2);
          dashFactor = smoothstep(0.14, 0.24, phase) * (1.0 - smoothstep(0.68, 0.78, phase));
          dashFactor = mix(0.22, 1.0, dashFactor);
        }

        float pulseWave = 0.86 + 0.14 * sin(vUv.x * 14.0 - uTime * (2.6 + 1.4 * uBala));

        float frontDist = max(0.0, uDrawProgress - vUv.x);
        float isDrawing = step(uDrawProgress, 0.996);
        float sparkTip = isDrawing * exp(-frontDist * 30.0) * (1.0 + 0.35 * core);

        float lum = dot(uColor, vec3(0.299, 0.587, 0.114));
        vec3 mutedCol = mix(vec3(lum), uColor, 0.32 + 0.68 * uBala);
        vec3 vividCol = uIsDark > 0.5
          ? mutedCol * (0.76 + 0.58 * uBala)
          : mutedCol * (0.72 + 0.42 * uBala);
        vec3 hotCoreTint = mix(
          vividCol,
          vec3(1.0, 0.97, 0.89),
          uIsDark > 0.5 ? (0.34 + 0.52 * uBala) : (0.18 + 0.36 * uBala)
        );
        vec3 rgb = mix(vividCol, hotCoreTint, core);
        rgb = mix(rgb, vec3(1.0, 0.96, 0.86), clamp(sparkTip * 0.72, 0.0, 0.85));

        float intensityScale = mix(0.45, 1.18, uBala) * (1.0 + 0.24 * uFocusBoost);
        float energy = (core * 1.15 + halo) * endTaper * dashFactor * pulseWave + sparkTip * 0.95;
        float alpha = clamp(energy * uOpacity * intensityScale, 0.0, 1.0);
        if (alpha < 0.005) discard;

        gl_FragColor = vec4(rgb, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    toneMapped: false,
  });
}

function disposeObject3DTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (
      (obj as THREE.Mesh).isMesh ||
      (obj as THREE.Line).isLine ||
      (obj as THREE.InstancedMesh).isInstancedMesh
    ) {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose();
      const disposeMat = (mat: THREE.Material) => {
        const std = mat as THREE.MeshStandardMaterial;
        const maps = [std.map, std.roughnessMap, std.bumpMap, std.normalMap, std.alphaMap];
        maps.forEach((t) => {
          if (t && !t.userData?.shared) {
            t.dispose();
          }
        });
        mat.dispose();
      };
      if (Array.isArray(m.material)) {
        m.material.forEach(disposeMat);
      } else if (m.material) {
        disposeMat(m.material);
      }
    } else if ((obj as THREE.Sprite).isSprite) {
      const s = obj as THREE.Sprite;
      if (s.material.map && !s.material.map.userData?.shared) {
        s.material.map.dispose();
      }
      s.material.dispose();
    }
  });
}

export const CelestialArmillaryWebGL = React.forwardRef<
  CelestialArmillaryHandle,
  CelestialArmillaryWebGLProps
>(
  (
    {
      primaryNodes,
      overlayNodes,
      aspects,
      orbitalArcs,
      showOrbitalArcs = true,
      mode,
      selectedPlanetKey,
      selectedAspectId = null,
      onSelectPlanet,
      onSelectAspect,
      onSelectNakshatra,
      onHoverPlanet,
      onHoverTarget,
      pinnedCompareTarget = null,
      onPinCompareTarget,
      natalLagnaRashiIndex,
      activeAspects,
      autoRotate,
      isDark,
      isEn,
      onWebGLUnavailable,
      focusRequest,
      moonPhaseAngle,
      explodedFactor = 0,
      drishti = null,
      calm = false,
      viewSpace = 'ecliptic',
      perspectiveFrame = 'geocentric',
      showNakshatraBelt = true,
      showNakshatraSphere = true,
      selectedExploreNakIndex = null,
      showSavOverlay = false,
      showNodalPlane = true,
      showYogas = false,
      selectedYogaId = null,
      showYogataras = false,
      showMuhuratArc = true,
      showSadeSatiZones = false,
      showMoonTithiTrail = false,
      showPrecessionSayana = false,
      precessionYears = 0,
      showEclipseCones = false,
      showBhavaChalit = false,
      showDigbalaPushkara = false,
      ecoMode = false,
      telemetryByPlanet,
      savHouses,
      dashaHighlight,
      grahanStatus,
      twilightPhase = 'day',
      lagnaLon,
      lagnaLabel,
      sunSiderealLon = 0,
      ayanamsaDeg = 24.1,
      heliocentricSnapshot,
      yogaConstellations,
      solarSkyData,
      yogataras,
      sadeSatiZones,
      moonNakshatraPlacement,
      nakshatraAsterisms,
      nakshatraProfiles,
      moonTithiTrail,
      bhavaCusps,
      chalitShiftedPlanets,
      digbalaPushkara,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement | null>(null);

    const stateRef = useRef({
      primaryNodes,
      overlayNodes,
      aspects,
      orbitalArcs,
      showOrbitalArcs,
      mode,
      selectedPlanetKey,
      selectedAspectId,
      pinnedCompareTarget,
      natalLagnaRashiIndex,
      activeAspects,
      autoRotate,
      isDark,
      isEn,
      moonPhaseAngle,
      explodedFactor,
      drishti,
      calm,
      viewSpace,
      perspectiveFrame,
      showNakshatraBelt,
      showNakshatraSphere,
      selectedExploreNakIndex,
      showSavOverlay,
      showNodalPlane,
      showYogas,
      selectedYogaId,
      showYogataras,
      showMuhuratArc,
      showSadeSatiZones,
      showMoonTithiTrail,
      showPrecessionSayana,
      precessionYears,
      showEclipseCones,
      showBhavaChalit,
      showDigbalaPushkara,
      ecoMode,
      telemetryByPlanet,
      savHouses,
      dashaHighlight,
      grahanStatus,
      twilightPhase,
      lagnaLon,
      lagnaLabel,
      sunSiderealLon,
      ayanamsaDeg,
      heliocentricSnapshot,
      yogaConstellations,
      solarSkyData,
      yogataras,
      sadeSatiZones,
      moonNakshatraPlacement,
      nakshatraAsterisms,
      nakshatraProfiles,
      moonTithiTrail,
      bhavaCusps,
      chalitShiftedPlanets,
      digbalaPushkara,
    });
    stateRef.current = {
      primaryNodes,
      overlayNodes,
      aspects,
      orbitalArcs,
      showOrbitalArcs,
      mode,
      selectedPlanetKey,
      selectedAspectId,
      pinnedCompareTarget,
      natalLagnaRashiIndex,
      activeAspects,
      autoRotate,
      isDark,
      isEn,
      moonPhaseAngle,
      explodedFactor,
      drishti,
      calm,
      viewSpace,
      perspectiveFrame,
      showNakshatraBelt,
      showNakshatraSphere,
      selectedExploreNakIndex,
      showSavOverlay,
      showNodalPlane,
      showYogas,
      selectedYogaId,
      showYogataras,
      showMuhuratArc,
      showSadeSatiZones,
      showMoonTithiTrail,
      showPrecessionSayana,
      precessionYears,
      showEclipseCones,
      showBhavaChalit,
      showDigbalaPushkara,
      ecoMode,
      telemetryByPlanet,
      savHouses,
      dashaHighlight,
      grahanStatus,
      twilightPhase,
      lagnaLon,
      lagnaLabel,
      sunSiderealLon,
      ayanamsaDeg,
      heliocentricSnapshot,
      yogaConstellations,
      solarSkyData,
      yogataras,
      sadeSatiZones,
      moonNakshatraPlacement,
      nakshatraAsterisms,
      nakshatraProfiles,
      moonTithiTrail,
      bhavaCusps,
      chalitShiftedPlanets,
      digbalaPushkara,
    };

    const onSelectRef = useRef(onSelectPlanet);
    onSelectRef.current = onSelectPlanet;

    const onSelectAspectRef = useRef(onSelectAspect);
    onSelectAspectRef.current = onSelectAspect;

    const onSelectNakRef = useRef(onSelectNakshatra);
    onSelectNakRef.current = onSelectNakshatra;

    const onPinCompareRef = useRef(onPinCompareTarget);
    onPinCompareRef.current = onPinCompareTarget;

    const onHoverRef = useRef(onHoverPlanet);
    onHoverRef.current = onHoverPlanet;

    const onHoverTargetRef = useRef(onHoverTarget);
    onHoverTargetRef.current = onHoverTarget;

    const onFallbackRef = useRef(onWebGLUnavailable);
    onFallbackRef.current = onWebGLUnavailable;

    const actionsRef = useRef<CelestialArmillaryHandle>({
      zoomIn: () => {},
      zoomOut: () => {},
      resetOrbit: () => {},
      focusPlanet: () => {},
      focusAspect: () => {},
      focusLongitude: () => {},
      focusMoonNakshatra: () => {},
      focusNakshatra: () => {},
      setViewPreset: () => {},
      replayDrishtiArcs: () => {},
      captureSnapshot: () => null,
      setPhoneView: () => {},
    });

    useImperativeHandle(ref, () => ({
      zoomIn: () => actionsRef.current.zoomIn(),
      zoomOut: () => actionsRef.current.zoomOut(),
      resetOrbit: () => actionsRef.current.resetOrbit(),
      focusPlanet: (key?: PlanetKey) => actionsRef.current.focusPlanet(key),
      focusAspect: (aspectId: string) => actionsRef.current.focusAspect(aspectId),
      focusLongitude: (deg: number, distance?: number) =>
        actionsRef.current.focusLongitude(deg, distance),
      focusMoonNakshatra: () => actionsRef.current.focusMoonNakshatra(),
      focusNakshatra: (nakIndex: number) =>
        actionsRef.current.focusNakshatra(nakIndex),
      setViewPreset: (preset: ArmillaryViewPreset) =>
        actionsRef.current.setViewPreset(preset),
      replayDrishtiArcs: (focusKey?: PlanetKey) =>
        actionsRef.current.replayDrishtiArcs(focusKey),
      captureSnapshot: (caption: SnapshotCaptionData) =>
        actionsRef.current.captureSnapshot(caption),
      setPhoneView: (view: ModelView | null, near?: boolean) =>
        actionsRef.current.setPhoneView(view, near),
    }));

    const rebuildDynamicRef = useRef<() => void>(() => {});
    const updateThemeRef = useRef<(dark: boolean) => void>(() => {});
    const updateAutoRotateRef = useRef<(rotate: boolean) => void>(() => {});
    const updateMoonPhaseRef = useRef<(phaseDeg?: number) => void>(() => {});
    const updateExplodeRef = useRef<() => void>(() => {});
    const updateEcoModeRef = useRef<(eco: boolean) => void>(() => {});
    const updateSelectedAspectRef = useRef<() => void>(() => {});

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const probe = detectSoftwareWebGL();
      if (!probe.supported) {
        onFallbackRef.current();
        return;
      }

      const isSoftwareGl = probe.isSoftware;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        onFallbackRef.current();
        return;
      }

      const rect0 = container.getBoundingClientRect();
      const w0 = Math.max(300, rect0.width);
      const h0 = Math.max(300, rect0.height);
      const isNarrowInit = w0 < 640;
      let activeDpr = isSoftwareGl || stateRef.current.ecoMode
        ? 1
        : Math.min(window.devicePixelRatio || 1, isNarrowInit ? 1.5 : 2);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(activeDpr);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.touchAction = 'none';
      renderer.domElement.setAttribute(
        'aria-label',
        stateRef.current.isEn
          ? 'Interactive 3D Celestial Armillary Sphere'
          : 'इंटरैक्टिव ३D वैदिक खगोल गोला'
      );

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const scene = new THREE.Scene();

      // Mandatory Studio Environment Map (RoomEnvironment) for metallic rings & clearcoat orbs
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      pmremGenerator.dispose();

      // Perspective Camera sized to container (far = 65 for starfield dome)
      const camera = new THREE.PerspectiveCamera(isNarrowInit ? 46 : 42, w0 / h0, 0.1, 65);
      const DEFAULT_CAM_POS = new THREE.Vector3(
        isNarrowInit ? 3.55 : 3.05,
        isNarrowInit ? 2.42 : 2.15,
        isNarrowInit ? 4.1 : 3.55
      );
      camera.position.copy(DEFAULT_CAM_POS);
      camera.lookAt(0, -0.1, 0);
      renderer.setSize(w0, h0, false);

      // Warm Key Light (with tight shadow frustum) + Cool Hemisphere Fill + Rim + Studio Softboxes
      const hemiLight = new THREE.HemisphereLight(0xdcf2ee, 0x3a2e28, 0.92);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.9);
      keyLight.position.set(4.5, 6.8, 4.5);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -2.8;
      keyLight.shadow.camera.right = 2.8;
      keyLight.shadow.camera.top = 2.8;
      keyLight.shadow.camera.bottom = -2.8;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x8fd3cc, 0.85);
      rimLight.position.set(-5, -1.8, -5);
      scene.add(rimLight);

      // Studio Softboxes (RectAreaLight) for metallic gimbal & brass bezel highlights (skipped on software WebGL)
      if (!isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        const softboxWarm = new THREE.RectAreaLight(0xffe6c7, 2.4, 3.2, 1.6);
        softboxWarm.position.set(3.2, 3.5, -2.6);
        softboxWarm.lookAt(0, 0, 0);
        scene.add(softboxWarm);

        const softboxCool = new THREE.RectAreaLight(0x9be7dc, 1.8, 2.8, 1.6);
        softboxCool.position.set(-3.4, 2.2, 3.1);
        softboxCool.lookAt(0, 0, 0);
        scene.add(softboxCool);
      }

      // OrbitControls with smooth damping, pan, deep zoom & mobile touch gestures
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.065;
      controls.enableRotate = true;
      controls.rotateSpeed = isNarrowInit ? 0.95 : 0.85;
      controls.enableZoom = true;
      controls.zoomSpeed = 0.95;
      controls.enablePan = true;
      controls.screenSpacePanning = true;
      controls.panSpeed = 0.65;
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
      controls.minDistance = 0.65;
      controls.maxDistance = 9.8;
      controls.minPolarAngle = 0.06;
      controls.maxPolarAngle = Math.PI * 0.56; // keeps camera above the terrace floor
      controls.target.set(0, -0.1, 0);
      controls.autoRotate = !isSoftwareGl && stateRef.current.autoRotate;
      controls.autoRotateSpeed = 0.5;

      // Smooth damped camera distance & alignment target transitions
      let desiredDistance: number | null = null;
      let hasCameraGoal = false;
      // फ़ोन की दिशा वाला दृश्य: OrbitControls रुक जाता है, कैमरा सीधे सेंसर के पीछे धीरे चलता है
      let phoneOn = false;
      const phoneDir = new THREE.Vector3(1, 0, 0);
      const phoneUp = new THREE.Vector3(0, 1, 0);
      const phoneDirGoal = new THREE.Vector3(1, 0, 0);
      const phoneUpGoal = new THREE.Vector3(0, 1, 0);
      const phoneTarget = new THREE.Vector3();
      const phoneNorth = new THREE.Vector3();
      let phoneDist = 3.6;
      let phoneDistGoal = 2.9;

      controls.addEventListener('start', () => {
        desiredDistance = null;
        hasCameraGoal = false;
      });

      // === PROCEDURAL SHARED TEXTURES & SAMRAT YANTRA PEDESTAL ===
      const sharedTextures = createObservatorySharedTextures(maxAniso);
      const pedestalRig = buildObservatoryPedestalAndSky({
        textures: sharedTextures,
        isDark: stateRef.current.isDark,
        isSoftwareGl,
      });
      scene.add(pedestalRig.root);

      // === STATIC COMPOSITE ARMILLARY STRUCTURE ===
      const armillaryGroup = new THREE.Group();
      scene.add(armillaryGroup);

      // Materials whose tint adapts to light/dark theme
      const brassRimMat = new THREE.MeshStandardMaterial({
        color: 0xb68a4d,
        metalness: 0.85,
        roughness: 0.24,
      });
      const tealRingMat = new THREE.MeshStandardMaterial({
        color: 0x004541,
        metalness: 0.55,
        roughness: 0.36,
      });
      const subtleTrackMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.25,
        roughness: 0.62,
        transparent: true,
        opacity: 0.42,
      });
      const equatorMat = new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        metalness: 0.45,
        roughness: 0.45,
        transparent: true,
        opacity: 0.65,
      });
      const synastryOuterMat = new THREE.MeshStandardMaterial({
        color: 0xac3400,
        metalness: 0.6,
        roughness: 0.3,
        transparent: true,
        opacity: 0.55,
      });

      // 1. Primary Ecliptic Bezel Ring
      const outerEclipticRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.52, 0.02, 16, 120),
        brassRimMat
      );
      outerEclipticRing.rotation.x = Math.PI / 2;
      armillaryGroup.add(outerEclipticRing);

      // 2. Graduated Zodiac Chapter Dial
      const dialMat = new THREE.MeshBasicMaterial({
        map: createEclipticDialTexture(stateRef.current.isDark, maxAniso),
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const dialMesh = new THREE.Mesh(
        new THREE.RingGeometry(1.25, 1.54, 96),
        dialMat
      );
      dialMesh.rotation.x = -Math.PI / 2;
      armillaryGroup.add(dialMesh);

      // 3. Inner Planetary Tracks (r=1.24, r=0.88)
      const trackOuter = new THREE.Mesh(
        new THREE.TorusGeometry(1.24, 0.008, 10, 108),
        subtleTrackMat
      );
      trackOuter.rotation.x = Math.PI / 2;
      armillaryGroup.add(trackOuter);

      const trackInner = new THREE.Mesh(
        new THREE.TorusGeometry(0.88, 0.007, 10, 96),
        subtleTrackMat
      );
      trackInner.rotation.x = Math.PI / 2;
      armillaryGroup.add(trackInner);

      // 4. Synastry Outer Orbital Track (shown when mode === 'synastry')
      const synastryTrack = new THREE.Mesh(
        new THREE.TorusGeometry(1.44, 0.01, 10, 108),
        synastryOuterMat
      );
      synastryTrack.rotation.x = Math.PI / 2;
      synastryTrack.visible = false;
      armillaryGroup.add(synastryTrack);

      // 5. Tilted 23.4° Celestial Equator & Meridian Gimbal Arch
      const equatorRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.52, 0.011, 12, 112),
        equatorMat
      );
      equatorRing.rotation.x = Math.PI / 2 + 0.408;
      armillaryGroup.add(equatorRing);

      const meridianRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.61, 0.013, 12, 112),
        tealRingMat
      );
      meridianRing.rotation.y = Math.PI / 6;
      armillaryGroup.add(meridianRing);

      // 6. 12 Rashi Radial Spokes
      const spokeGeom = new THREE.CylinderGeometry(0.004, 0.004, 0.28, 6);
      for (let i = 0; i < 12; i++) {
        const rad = (i * 30 * Math.PI) / 180;
        const spoke = new THREE.Mesh(spokeGeom, subtleTrackMat);
        const midR = 1.38;
        spoke.position.set(Math.cos(rad) * midR, 0, Math.sin(rad) * midR);
        spoke.rotation.z = Math.PI / 2;
        spoke.rotation.y = -rad;
        armillaryGroup.add(spoke);
      }

      // 7. Composite 4-Part Earth / Observer Core at Origin
      const earthGroup = new THREE.Group();
      const earthSphereMat = new THREE.MeshPhysicalMaterial({
        color: 0x004541,
        metalness: 0.15,
        roughness: 0.28,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      });
      const earthSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 24, 24),
        earthSphereMat
      );
      earthGroup.add(earthSphere);

      const earthCollar = new THREE.Mesh(
        new THREE.TorusGeometry(0.155, 0.008, 10, 48),
        brassRimMat
      );
      earthCollar.rotation.x = Math.PI / 2 + 0.408;
      earthGroup.add(earthCollar);

      const spindle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 0.36, 10),
        brassRimMat
      );
      spindle.rotation.z = 0.408;
      earthGroup.add(spindle);

      const northFinial = new THREE.Mesh(
        new THREE.ConeGeometry(0.016, 0.04, 10),
        brassRimMat
      );
      northFinial.position.set(-Math.sin(0.408) * 0.19, Math.cos(0.408) * 0.19, 0);
      northFinial.rotation.z = 0.408;
      earthGroup.add(northFinial);
      armillaryGroup.add(earthGroup);

      // 8. 12 Rashi Sign Sprite Labels around Outer Dial
      const rashiLabelGroup = new THREE.Group();
      armillaryGroup.add(rashiLabelGroup);

      const buildRashiLabels = (dark: boolean, en: boolean) => {
        while (rashiLabelGroup.children.length > 0) {
          const child = rashiLabelGroup.children[0];
          rashiLabelGroup.remove(child);
          disposeObject3DTree(child);
        }
        const labelColor = dark ? '#BEC9C7' : '#3F4947';
        for (let i = 0; i < 12; i++) {
          const text = en
            ? `${RASHI_SHORT_EN_SYMBOLS[i].sym} ${RASHI_SHORT_EN_SYMBOLS[i].code}`
            : `${RASHI_SHORT_EN_SYMBOLS[i].sym} ${RASHI_NAMES_HI[i]}`;
          const tex = createTextSpriteTexture(
            text,
            {
              textColor: labelColor,
              fontSize: 22,
              fontFamily: en
                ? '"Space Mono", monospace'
                : '"Plus Jakarta Sans", "Anek Devanagari Variable", sans-serif',
              fontWeight: '600',
            },
            maxAniso
          );
          const spr = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: tex,
              transparent: true,
              depthWrite: false,
            })
          );
          sphToVec3(i * 30 + 15, 0, 1.72, _vA);
          spr.position.copy(_vA);
          spr.scale.set(0.56, 0.14, 1);
          rashiLabelGroup.add(spr);
        }
      };

      // === DYNAMIC PLANETS, BEAMS & SYNASTRY LAYER ===
      const dynamicGroup = new THREE.Group();
      armillaryGroup.add(dynamicGroup);
      let pickables: THREE.Object3D[] = [];
      const currentNodePositions = new Map<string, THREE.Vector3>();
      const solidBeamTex = createAspectBeamTexture(false, maxAniso);
      const dashedBeamTex = createAspectBeamTexture(true, maxAniso);
      const radialGlowTex = createRadialGlowTexture(maxAniso);
      const moonSurfaceTex = createLunarSurfaceTexture(maxAniso);
      const retroBadgeLightTex = createRetrogradeBadgeTexture(false, false, maxAniso);
      const retroBadgeDarkTex = createRetrogradeBadgeTexture(false, true, maxAniso);
      const retroBadgeEnLightTex = createRetrogradeBadgeTexture(true, false, maxAniso);
      const retroBadgeEnDarkTex = createRetrogradeBadgeTexture(true, true, maxAniso);
      let moonShaderMaterials: THREE.ShaderMaterial[] = [];

      interface PlanetRecord {
        group: THREE.Group;
        key: PlanetKey;
        geoPos: THREE.Vector3;
        helioPos: THREE.Vector3;
        baseY: number;
        layer: ObservatoryPlanetNode['layer'];
      }
      let planetRecords: PlanetRecord[] = [];
      let currentExplode = stateRef.current.explodedFactor ?? 0;
      let currentHelioMix =
        stateRef.current.perspectiveFrame === 'heliocentric' &&
        stateRef.current.viewSpace !== 'horizon'
          ? 1
          : 0;

      interface AspectBeamRecord {
        asp: ObservatoryAspectChord;
        baseAY: number;
        baseBY: number;
        fromLayer: ObservatoryPlanetNode['layer'];
        toLayer: ObservatoryPlanetNode['layer'];
        pA: THREE.Vector3;
        pB: THREE.Vector3;
        baseColor: THREE.Color;
        balaScore: number;
        drawProgress: number;
        drawDelay: number;
        currentOpacity: number;
        lineGeo: THREE.BufferGeometry;
        linePosAttr: THREE.BufferAttribute;
        lineColorAttr: THREE.BufferAttribute;
        lineMat: THREE.LineBasicMaterial;
        ribbonGeo: THREE.BufferGeometry;
        ribbonPosAttr: THREE.BufferAttribute;
        ribbonMat: THREE.ShaderMaterial;
        dirMarker: THREE.Mesh | null;
        dirMarkerMat: THREE.MeshBasicMaterial | null;
        hitProxies: THREE.Mesh[];
      }
      let aspectRecords: AspectBeamRecord[] = [];
      let hasCompletedInitialBuild = false;
      let lastDrawnSig = '';
      let lastDrawnSelKey: PlanetKey | null = null;
      let orbitalArcRecords: {
        planetKey: PlanetKey;
        ribbonMat: THREE.ShaderMaterial;
        spineMat: THREE.ShaderMaterial;
        endMarker: THREE.Mesh;
        endMarkerMat: THREE.MeshBasicMaterial;
        endHalo: THREE.Sprite;
        endHaloMat: THREE.SpriteMaterial;
        currentOpacity: number;
        currentFocus: number;
      }[] = [];
      // Interactive Natal House-Sector Pulse Wedges (2 reusable translucent 30° wedges on XZ ecliptic dial)
      const houseWedgeGeo = new THREE.RingGeometry(0.46, 1.54, 18, 1, 0, Math.PI / 6);
      houseWedgeGeo.rotateX(Math.PI / 2);
      const houseWedgePrimaryMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const houseWedgePrimary = new THREE.Mesh(houseWedgeGeo, houseWedgePrimaryMat);
      houseWedgePrimary.position.y = 0.004;
      houseWedgePrimary.renderOrder = 1;
      houseWedgePrimary.visible = false;
      armillaryGroup.add(houseWedgePrimary);

      const houseWedgeSecondaryMat = new THREE.MeshBasicMaterial({
        color: 0x14b8a6,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const houseWedgeSecondary = new THREE.Mesh(houseWedgeGeo, houseWedgeSecondaryMat);
      houseWedgeSecondary.position.y = 0.003;
      houseWedgeSecondary.renderOrder = 1;
      houseWedgeSecondary.visible = false;
      armillaryGroup.add(houseWedgeSecondary);

      let hoveredPlanetKey: PlanetKey | null = null;
      let hoveredAspectId: string | null = null;
      let hoveredTargetState: Hovered3DTarget | null = null;
      let currentWedgePrimaryOpacity = 0;
      let currentWedgeSecondaryOpacity = 0;
      const lastCamPos = new THREE.Vector3(NaN, NaN, NaN);
      let aspectMotionClock = 0;
      let arcPulseClock = 0;

      const getLayerExplodeOffset = (
        layer: ObservatoryPlanetNode['layer'],
        explodeVal: number
      ) => {
        if (layer === 'transit') return 0.34 * explodeVal;
        if (layer === 'synastry') return -0.28 * explodeVal;
        return 0;
      };

      const applyThemePalette = (dark: boolean) => {
        const bgHex = dark ? 0x100d0b : 0xf4ead8;
        scene.background = new THREE.Color(bgHex);
        scene.fog = new THREE.FogExp2(bgHex, 0.055);
        tealRingMat.color.setHex(dark ? 0x8fd3cc : 0x004541);
        earthSphereMat.color.setHex(dark ? 0x115e59 : 0x004541);
        brassRimMat.color.setHex(dark ? 0xd2a96a : 0xa87c3e);
        equatorMat.color.setHex(dark ? 0x8fd3cc : 0x0f766e);
        synastryOuterMat.color.setHex(dark ? 0xffb59d : 0xac3400);

        dialMat.map?.dispose();
        dialMat.map = createEclipticDialTexture(dark, maxAniso);
        dialMat.needsUpdate = true;

        pedestalRig.applyTheme(dark);
        buildRashiLabels(dark, stateRef.current.isEn);
      };

      const buildDynamicEntities = () => {
        while (dynamicGroup.children.length > 0) {
          const child = dynamicGroup.children[0];
          dynamicGroup.remove(child);
          disposeObject3DTree(child);
        }
        pickables = [];
        moonShaderMaterials = [];
        orbitalArcRecords = [];
        planetRecords = [];
        currentNodePositions.clear();

        const {
          primaryNodes: pNodes,
          overlayNodes: oNodes,
          aspects: aspList,
          orbitalArcs: arcsList,
          showOrbitalArcs: arcsEnabled,
          mode: curMode,
          selectedPlanetKey: selKey,
          pinnedCompareTarget: curPinnedCompare,
          activeAspects: aspSet,
          isDark: dark,
          isEn: en,
          moonPhaseAngle: propPhaseAngle,
          viewSpace: curViewSpace,
          perspectiveFrame: curPerspective,
          showNakshatraBelt: nakBeltOn,
          showNakshatraSphere: nakSphereOn,
          selectedExploreNakIndex: selExploreNakIdx,
          showSavOverlay: savOn,
          showNodalPlane: nodalOn,
          showYogas: yogasOn,
          selectedYogaId: selYogaId,
          showYogataras: yogatarasOn,
          showMuhuratArc: muhuratOn,
          showSadeSatiZones: sadeSatiOn,
          showMoonTithiTrail: tithiTrailOn,
          showPrecessionSayana: precessionOn,
          precessionYears: curPrecessionYears,
          showEclipseCones: eclipseConesOn,
          showBhavaChalit: bhavaChalitOn,
          showDigbalaPushkara: digbalaOn,
          ecoMode: curEcoMode,
          telemetryByPlanet: curTelemetry,
          savHouses: curSavHouses,
          dashaHighlight: curDasha,
          grahanStatus: curGrahan,
          twilightPhase: curTwilight,
          lagnaLon: curLagnaLon,
          lagnaLabel: curLagnaLabel,
          sunSiderealLon: curSunLon,
          ayanamsaDeg: curAyanamsaDeg,
          heliocentricSnapshot: curHelioSnapshot,
          yogaConstellations: curYogas,
          solarSkyData: curSolarSkyData,
          yogataras: curYogataras,
          sadeSatiZones: curSadeSatiZones,
          moonNakshatraPlacement: curMoonNakPlacement,
          nakshatraAsterisms: curNakAsterisms,
          nakshatraProfiles: curNakProfiles,
          moonTithiTrail: curMoonTithiTrail,
          bhavaCusps: curBhavaCusps,
          chalitShiftedPlanets: curChalitShifted,
          digbalaPushkara: curDigbalaPushkara,
        } = stateRef.current;

        const isHorizonMode = curViewSpace === 'horizon';
        const isHelioMode = !isHorizonMode && curPerspective === 'heliocentric';

        // Toggle Ecliptic vs Horizon vs Heliocentric static ring visibility
        outerEclipticRing.visible = !isHorizonMode;
        dialMesh.visible = !isHorizonMode;
        rashiLabelGroup.visible = !isHorizonMode;
        equatorRing.visible = !isHorizonMode && !isHelioMode;
        trackOuter.visible = !isHorizonMode && !isHelioMode;
        trackInner.visible = !isHorizonMode && !isHelioMode;
        pedestalRig.vernierTicks.visible = !isHorizonMode;

        // 0A. 27-Nakshatra + 108-Pada Belt (in Geocentric Ecliptic Space)
        const selectedPrimary = pNodes.find((n) => n.key === selKey) ?? pNodes[0];
        const selectedNakIndex = selectedPrimary
          ? Math.floor(((((selectedPrimary.siderealLon % 360) + 360) % 360) / (360 / 27))) % 27
          : -1;

        if (!isHorizonMode && !isHelioMode && nakBeltOn) {
          dynamicGroup.add(
            buildNakshatraBeltGroup({
              isDark: dark,
              isEn: en,
              activeNakshatraIndex: selectedNakIndex,
              maxAniso,
            })
          );
        }

        // 0A2. Sade-Sati, Dhaiya & Guru-Bala Transit Band Overlay
        if (!isHorizonMode && !isHelioMode && sadeSatiOn && curSadeSatiZones) {
          dynamicGroup.add(
            buildSadeSatiRingGroup({
              sadeSatiZones: curSadeSatiZones,
              isDark: dark,
              isEn: en,
              maxAniso,
            })
          );
        }

        // 0B. 3D Ashtakavarga SAV House Strength Pillars
        if (!isHorizonMode && !isHelioMode && savOn && curSavHouses && curSavHouses.length > 0) {
          dynamicGroup.add(
            buildSavElevationGroup({
              savHouses: curSavHouses,
              isDark: dark,
              maxAniso,
            })
          );
        }

        // 0C. 5.14° Lunar Nodal Plane & Grahan Shadow Axis
        if (!isHorizonMode && !isHelioMode && nodalOn && curGrahan) {
          dynamicGroup.add(
            buildNodalAxisPlaneGroup({
              grahanStatus: curGrahan,
              isDark: dark,
            })
          );
        }

        // 0C2. Heliocentric Keplerian Frame & Geocentric Sightlines
        if (isHelioMode && curHelioSnapshot) {
          const helioTransitList =
            curMode === 'sky'
              ? pNodes
              : oNodes.length > 0 && oNodes[0].layer === 'transit'
                ? oNodes
                : pNodes;
          dynamicGroup.add(
            buildHeliocentricFrameGroup({
              snapshot: curHelioSnapshot,
              transitNodes: helioTransitList,
              selectedPlanetKey: selKey,
              isDark: dark,
              isEn: en,
              maxAniso,
            })
          );
        }

        // 0D. Real-Time Horizon Sky Dome & Cardinal Compass + Choghadiya Solar Muhurat Arc
        if (isHorizonMode) {
          dynamicGroup.add(
            buildHorizonDomeGroup({
              isDark: dark,
              isEn: en,
              twilightPhase: curTwilight ?? 'day',
              maxAniso,
            })
          );
          if (muhuratOn && curSolarSkyData) {
            dynamicGroup.add(
              buildSolarMuhuratArcGroup({
                solarSkyData: curSolarSkyData,
                isDark: dark,
                isEn: en,
                maxAniso,
              })
            );
          }
        }

        // 0D2. 27-Nakshatra Yogataras Star Atlas (both Ecliptic & Horizon modes)
        if (!isHelioMode && yogatarasOn && curYogataras && curYogataras.length > 0) {
          dynamicGroup.add(
            buildYogatarasGroup({
              yogataras: curYogataras,
              isHorizonMode,
              selectedNakIndex,
              isDark: dark,
              isEn: en,
              ecoMode: stateRef.current.ecoMode,
              maxAniso,
            })
          );
        }

        // 0E. Live Rising Lagna Beacon
        if (!isHelioMode && typeof curLagnaLon === 'number' && Number.isFinite(curLagnaLon)) {
          dynamicGroup.add(
            buildLagnaMarkerGroup({
              lagnaLon: curLagnaLon,
              isHorizonMode,
              label: curLagnaLabel || (en ? 'ASC Lagna' : 'लग्न उदय'),
              isDark: dark,
              maxAniso,
            })
          );
        }

        // 0. 30-Day Glowing Planetary Transit Orbital Arcs (ribbon + spine + +30d destination beacon)
        if (!isHorizonMode && !isHelioMode && arcsEnabled && arcsList && arcsList.length > 0) {
          arcsList.forEach((arc) => {
            if (arc.points.length < 2) return;
            const ptCount = arc.points.length;
            const spinePosArr = new Float32Array(ptCount * 3);
            const spineProgArr = new Float32Array(ptCount);

            const ribbonPosArr = new Float32Array(ptCount * 2 * 3);
            const ribbonTanArr = new Float32Array(ptCount * 2 * 3);
            const ribbonSideArr = new Float32Array(ptCount * 2);
            const ribbonProgArr = new Float32Array(ptCount * 2);
            const ribbonIndices = new Uint16Array((ptCount - 1) * 6);

            const isSlowOuter = arc.spanDeg < 14;
            const arcColorHex = arc.glowColor || arc.color;

            for (let i = 0; i < ptCount; i++) {
              const pt = arc.points[i];
              const progress = Math.max(0, Math.min(1, pt.dayOffset / 30));
              const retroBoost = arc.hasRetrogradeLoop
                ? progress * 0.056 + Math.sin(progress * Math.PI * 2) * 0.016
                : 0;
              const radialSpiral =
                arc.planetKey === 'moon'
                  ? progress * 0.065
                  : arc.hasRetrogradeLoop
                    ? retroBoost
                    : isSlowOuter
                      ? progress * 0.038
                      : 0;
              const latLift = arc.hasRetrogradeLoop
                ? Math.sin(progress * Math.PI * 1.5) * 0.022
                : isSlowOuter
                  ? Math.sin(progress * Math.PI) * 0.014
                  : 0;
              sphToVec3(
                pt.siderealLon,
                arc.latDeg * 2.2,
                arc.orbitRadius + radialSpiral,
                _vArcPt
              );
              _vArcPt.y += latLift;

              const sOff = i * 3;
              spinePosArr[sOff] = _vArcPt.x;
              spinePosArr[sOff + 1] = _vArcPt.y;
              spinePosArr[sOff + 2] = _vArcPt.z;
              spineProgArr[i] = progress;

              const rOff = i * 6;
              ribbonPosArr[rOff] = _vArcPt.x;
              ribbonPosArr[rOff + 1] = _vArcPt.y;
              ribbonPosArr[rOff + 2] = _vArcPt.z;
              ribbonPosArr[rOff + 3] = _vArcPt.x;
              ribbonPosArr[rOff + 4] = _vArcPt.y;
              ribbonPosArr[rOff + 5] = _vArcPt.z;

              const p2Off = i * 2;
              ribbonSideArr[p2Off] = -1.0;
              ribbonSideArr[p2Off + 1] = 1.0;
              ribbonProgArr[p2Off] = progress;
              ribbonProgArr[p2Off + 1] = progress;
            }

            // Compute smooth central-difference tangents along the 3D arc
            for (let i = 0; i < ptCount; i++) {
              const iPrev = Math.max(0, i - 1);
              const iNext = Math.min(ptCount - 1, i + 1);
              let tx = spinePosArr[iNext * 3] - spinePosArr[iPrev * 3];
              let ty = spinePosArr[iNext * 3 + 1] - spinePosArr[iPrev * 3 + 1];
              let tz = spinePosArr[iNext * 3 + 2] - spinePosArr[iPrev * 3 + 2];
              let tLen = Math.hypot(tx, ty, tz);
              if (tLen < 1e-5) {
                const rad = (arc.points[i].siderealLon * Math.PI) / 180;
                tx = -Math.sin(rad);
                ty = 0;
                tz = Math.cos(rad);
                tLen = 1;
              }
              tx /= tLen;
              ty /= tLen;
              tz /= tLen;

              const tOff = i * 6;
              ribbonTanArr[tOff] = tx;
              ribbonTanArr[tOff + 1] = ty;
              ribbonTanArr[tOff + 2] = tz;
              ribbonTanArr[tOff + 3] = tx;
              ribbonTanArr[tOff + 4] = ty;
              ribbonTanArr[tOff + 5] = tz;
            }

            for (let i = 0; i < ptCount - 1; i++) {
              const base = i * 2;
              const idxOff = i * 6;
              ribbonIndices[idxOff] = base;
              ribbonIndices[idxOff + 1] = base + 1;
              ribbonIndices[idxOff + 2] = base + 2;
              ribbonIndices[idxOff + 3] = base + 1;
              ribbonIndices[idxOff + 4] = base + 3;
              ribbonIndices[idxOff + 5] = base + 2;
            }

            const isFocused = arc.planetKey === selKey;
            const initRibbonOpacity = isFocused
              ? dark
                ? 0.94
                : 0.88
              : dark
                ? 0.44
                : 0.36;
            const initSpineOpacity = isFocused
              ? dark
                ? 0.98
                : 0.92
              : dark
                ? 0.56
                : 0.46;

            const ribbonGeo = new THREE.BufferGeometry();
            ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPosArr, 3));
            ribbonGeo.setAttribute('aTangent', new THREE.BufferAttribute(ribbonTanArr, 3));
            ribbonGeo.setAttribute('aSide', new THREE.BufferAttribute(ribbonSideArr, 1));
            ribbonGeo.setAttribute('aProgress', new THREE.BufferAttribute(ribbonProgArr, 1));
            ribbonGeo.setIndex(new THREE.BufferAttribute(ribbonIndices, 1));

            const ribbonMat = createGlowingOrbitalRibbonMaterial(
              arcColorHex,
              initRibbonOpacity,
              dark,
              isFocused
            );
            const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
            ribbonMesh.frustumCulled = false;
            ribbonMesh.renderOrder = 1;
            dynamicGroup.add(ribbonMesh);

            const spineGeo = new THREE.BufferGeometry();
            spineGeo.setAttribute('position', new THREE.BufferAttribute(spinePosArr, 3));
            spineGeo.setAttribute('aProgress', new THREE.BufferAttribute(spineProgArr, 1));
            const spineMat = createFadedOrbitalArcMaterial(
              arcColorHex,
              initSpineOpacity,
              dark,
              isFocused
            );
            const spineLine = new THREE.Line(spineGeo, spineMat);
            spineLine.renderOrder = 2;
            dynamicGroup.add(spineLine);

            // +30d Destination Beacon Diamond & Halo Sprite
            const endOff = (ptCount - 1) * 3;
            const endMarkerMat = new THREE.MeshBasicMaterial({
              color: new THREE.Color(arcColorHex),
              transparent: true,
              opacity: isFocused ? 0.95 : 0.62,
              depthWrite: false,
            });
            const endMarker = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.013, 0),
              endMarkerMat
            );
            endMarker.position.set(
              spinePosArr[endOff],
              spinePosArr[endOff + 1],
              spinePosArr[endOff + 2]
            );
            endMarker.scale.setScalar(isFocused ? 1.35 : 0.95);
            endMarker.renderOrder = 3;
            dynamicGroup.add(endMarker);

            const endHaloMat = new THREE.SpriteMaterial({
              map: radialGlowTex,
              color: new THREE.Color(arcColorHex),
              transparent: true,
              opacity: isFocused ? (dark ? 0.85 : 0.65) : dark ? 0.42 : 0.32,
              blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
              depthWrite: false,
            });
            const endHalo = new THREE.Sprite(endHaloMat);
            endHalo.position.copy(endMarker.position);
            const haloSize = isFocused ? 0.088 : 0.056;
            endHalo.scale.set(haloSize, haloSize, 1);
            endHalo.renderOrder = 2;
            dynamicGroup.add(endHalo);

            // Continuous invisible layer-1 hit tube + end-beacon sphere along the 30-day orbital path for reliable touch/mouse selection
            const arcCurvePts: THREE.Vector3[] = [];
            for (let i = 0; i < ptCount; i++) {
              const sOff = i * 3;
              arcCurvePts.push(
                new THREE.Vector3(
                  spinePosArr[sOff],
                  spinePosArr[sOff + 1],
                  spinePosArr[sOff + 2]
                )
              );
            }
            const midIdx = Math.floor((ptCount - 1) * 0.5);
            const midWorldPos = arcCurvePts[midIdx]?.clone() ?? endMarker.position.clone();
            const arcHitTube = new THREE.Mesh(
              new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3(arcCurvePts),
                Math.max(18, ptCount),
                0.095,
                6,
                false
              ),
              new THREE.MeshBasicMaterial({ visible: false })
            );
            arcHitTube.layers.set(1);
            arcHitTube.userData.planetKey = arc.planetKey;
            arcHitTube.userData.worldPos = midWorldPos;
            arcHitTube.userData.hoverTarget = {
              kind: 'orbital-arc',
              arc,
            };
            dynamicGroup.add(arcHitTube);
            pickables.push(arcHitTube);

            const arcEndProxy = new THREE.Mesh(
              new THREE.SphereGeometry(0.135, 8, 8),
              new THREE.MeshBasicMaterial({ visible: false })
            );
            arcEndProxy.position.copy(endMarker.position);
            arcEndProxy.layers.set(1);
            arcEndProxy.userData.planetKey = arc.planetKey;
            arcEndProxy.userData.worldPos = endMarker.position.clone();
            arcEndProxy.userData.hoverTarget = {
              kind: 'orbital-arc',
              arc,
            };
            dynamicGroup.add(arcEndProxy);
            pickables.push(arcEndProxy);

            orbitalArcRecords.push({
              planetKey: arc.planetKey,
              ribbonMat,
              spineMat,
              endMarker,
              endMarkerMat,
              endHalo,
              endHaloMat,
              currentOpacity: initRibbonOpacity,
              currentFocus: isFocused ? 1.0 : 0.0,
            });
          });
        }

        const resolveEffectiveMoonPhaseDeg = (overrideDeg?: number): number => {
          if (typeof overrideDeg === 'number' && Number.isFinite(overrideDeg)) {
            return overrideDeg;
          }
          const sunN =
            pNodes.find((x) => x.key === 'sun') ?? oNodes.find((x) => x.key === 'sun');
          const moonN =
            pNodes.find((x) => x.key === 'moon') ?? oNodes.find((x) => x.key === 'moon');
          if (sunN && moonN) {
            return ((moonN.siderealLon - sunN.siderealLon) % 360 + 360) % 360;
          }
          return 180;
        };
        const effectiveMoonPhaseDeg = resolveEffectiveMoonPhaseDeg(propPhaseAngle);

        synastryTrack.visible = !isHorizonMode && !isHelioMode && curMode === 'synastry';

        const nodePositions = currentNodePositions;
        const allNodes = isHelioMode
          ? pNodes.filter((n) => curMode === 'sky' || n.layer === 'natal')
          : [...pNodes, ...oNodes];

        allNodes.forEach((n) => {
          const isPrimarySelected =
            n.key === selKey &&
            (n.layer === 'natal' || (curMode === 'sky' && n.layer === 'transit'));
          const isTransitRing = curMode === 'natal' && n.layer === 'transit';
          const isSynastryRing = n.layer === 'synastry';

          const tel = curTelemetry?.[n.key];
          const geoPos =
            isHorizonMode && tel
              ? horizonAltAzToVec3(
                  tel.horizonAltDeg,
                  tel.horizonAzDeg,
                  isTransitRing ? n.orbitRadius : Math.min(1.42, n.orbitRadius + 0.16),
                  new THREE.Vector3()
                )
              : sphToVec3(n.siderealLon, n.latDeg * 2.2, n.orbitRadius, new THREE.Vector3());

          const helioPos = curHelioSnapshot
            ? getHeliocentricNodeVec3(n.key, curHelioSnapshot, new THREE.Vector3())
            : geoPos.clone();

          const pos = geoPos.clone().lerp(helioPos, currentHelioMix);
          nodePositions.set(n.id, pos);

          const planetGroup = new THREE.Group();
          const baseY = pos.y;
          planetGroup.position.set(
            pos.x,
            baseY + getLayerExplodeOffset(n.layer, currentExplode),
            pos.z
          );
          if (currentHelioMix > 0.72 && (n.key === 'rahu' || n.key === 'ketu')) {
            planetGroup.visible = false;
          }
          planetRecords.push({
            group: planetGroup,
            key: n.key,
            geoPos,
            helioPos,
            baseY,
            layer: n.layer,
          });

          const orbBase = Math.max(0.036, n.nodeRadius * 0.0052);
          const moonScaleBoost = n.key === 'moon' ? 1.18 : 1.0;
          const orbRadius =
            orbBase *
            moonScaleBoost *
            (isPrimarySelected ? 1.28 : isTransitRing ? 0.8 : 1.0);
          const nodeColorHex = isSynastryRing ? '#AC3400' : n.color;

          // 1. Primary Planetary Sphere (Moon uses custom Tithi phase GLSL ShaderMaterial; others use procedural CanvasTexture PBR maps)
          let orbMat: THREE.Material;
          let baseEmissiveIntensity = isPrimarySelected ? 0.36 : isTransitRing ? 0.1 : 0.16;

          if (n.key === 'moon') {
            const moonShaderMat = createMoonPhaseShaderMaterial({
              surfaceTex: moonSurfaceTex,
              phaseAngleDeg: effectiveMoonPhaseDeg,
              isDark: dark,
              isTransitRing,
              isSynastryRing,
              isPrimarySelected,
            });
            moonShaderMaterials.push(moonShaderMat);
            orbMat = moonShaderMat;
            baseEmissiveIntensity = 0;
          } else {
            orbMat = new THREE.MeshPhysicalMaterial({
              map: sharedTextures.planetMaps[n.key],
              color: isSynastryRing ? new THREE.Color('#FFDBD0') : new THREE.Color(0xffffff),
              emissive: new THREE.Color(nodeColorHex),
              emissiveIntensity: baseEmissiveIntensity,
              metalness: n.key === 'sun' ? 0.08 : 0.05,
              roughness: n.key === 'sun' ? 0.25 : 0.52,
              clearcoat: n.key === 'venus' || n.key === 'sun' ? 0.7 : 0.35,
              clearcoatRoughness: 0.2,
              transparent: isTransitRing,
              opacity: isTransitRing ? 0.84 : 1.0,
            });
          }
          const orbMesh = new THREE.Mesh(
            new THREE.SphereGeometry(orbRadius, n.key === 'moon' ? 28 : 24, n.key === 'moon' ? 28 : 24),
            orbMat
          );
          orbMesh.castShadow = !isSoftwareGl && !isTransitRing;
          if (n.key === 'moon') {
            orbMesh.rotation.y = -0.35;
          }
          planetGroup.add(orbMesh);

          // 2. Composite Secondary & Accent Astronomical Instrument Parts (3–7 part Group per Navagraha)
          decorateCompositeGrahaAssembly({
            planetGroup,
            key: n.key,
            orbRadius,
            nodeColorHex,
            isDark: dark,
            isTransitRing,
            isSynastryRing,
            isSoftwareGl,
            textures: sharedTextures,
          });

          if (isPrimarySelected) {
            const selHalo = new THREE.Mesh(
              new THREE.TorusGeometry(orbRadius * 1.8, 0.007, 10, 40),
              new THREE.MeshBasicMaterial({
                color: dark ? 0x8fd3cc : 0x004541,
              })
            );
            selHalo.rotation.x = Math.PI / 2;
            planetGroup.add(selHalo);

            const selHaloTilt = new THREE.Mesh(
              new THREE.TorusGeometry(orbRadius * 1.95, 0.005, 8, 40),
              new THREE.MeshBasicMaterial({
                color: new THREE.Color(nodeColorHex),
                transparent: true,
                opacity: 0.75,
              })
            );
            selHaloTilt.rotation.y = Math.PI / 3;
            planetGroup.add(selHaloTilt);
          }

          // 2B. Active Mahadasha / Antardasha Crown Rings
          const isDashaHost =
            n.layer === 'natal' || (curMode === 'sky' && n.layer === 'transit');
          if (isDashaHost && curDasha?.mahadashaKey === n.key) {
            const mahaRing = new THREE.Mesh(
              new THREE.TorusGeometry(orbRadius * 2.15, 0.0055, 8, 44),
              new THREE.MeshBasicMaterial({
                color: 0xf59e0b,
                transparent: true,
                opacity: 0.9,
              })
            );
            mahaRing.rotation.x = Math.PI / 2;
            planetGroup.add(mahaRing);
          } else if (isDashaHost && curDasha?.antardashaKey === n.key) {
            const antarRing = new THREE.Mesh(
              new THREE.TorusGeometry(orbRadius * 2.02, 0.0042, 8, 40),
              new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.85,
              })
            );
            antarRing.rotation.x = Math.PI / 2;
            planetGroup.add(antarRing);
          }

          // 2C. Nakshatra-Yuti Companion Beacon + Planetary War / Combustion Indicator
          const nodeNakIdx =
            Math.floor(((((n.siderealLon % 360) + 360) % 360) / (360 / 27))) % 27;
          if (
            !isHorizonMode &&
            nakBeltOn &&
            selectedNakIndex >= 0 &&
            n.key !== selKey &&
            !isTransitRing &&
            !isSynastryRing &&
            nodeNakIdx === selectedNakIndex
          ) {
            const yutiRing = new THREE.Mesh(
              new THREE.TorusGeometry(orbRadius * 1.68, 0.004, 8, 32),
              new THREE.MeshBasicMaterial({
                color: dark ? 0xfde047 : 0xb45309,
                transparent: true,
                opacity: 0.78,
              })
            );
            yutiRing.rotation.x = Math.PI / 2;
            planetGroup.add(yutiRing);
          }

          if (tel?.inPlanetaryWarWith && (isTransitRing || curMode === 'sky')) {
            const warHalo = new THREE.Mesh(
              new THREE.TorusGeometry(orbRadius * 1.72, 0.0045, 8, 32),
              new THREE.MeshBasicMaterial({
                color: 0xef4444,
                transparent: true,
                opacity: 0.86,
              })
            );
            warHalo.rotation.x = Math.PI / 3;
            planetGroup.add(warHalo);
          }

          if (n.isVargottama && !isTransitRing && !isSynastryRing) {
            const vargHalo = new THREE.Mesh(
              new THREE.TorusGeometry(orbRadius * 2.28, 0.0048, 8, 4),
              new THREE.MeshBasicMaterial({
                color: dark ? 0x34d399 : 0x059669,
                transparent: true,
                opacity: 0.9,
              })
            );
            vargHalo.rotation.x = Math.PI / 2;
            vargHalo.rotation.z = Math.PI / 4;
            planetGroup.add(vargHalo);
          }

          if (
            curPinnedCompare?.kind === 'planet' &&
            n.key === curPinnedCompare.planetKey &&
            (curPinnedCompare.layer
              ? n.layer === curPinnedCompare.layer
              : n.layer === 'natal' || (curMode === 'sky' && n.layer === 'transit'))
          ) {
            const pinHalo = new THREE.Mesh(
              new THREE.TorusGeometry(orbRadius * 2.52, 0.0065, 8, 44),
              new THREE.MeshBasicMaterial({
                color: dark ? 0xfbbf24 : 0xd97706,
                transparent: true,
                opacity: 0.96,
              })
            );
            pinHalo.rotation.y = Math.PI / 4;
            planetGroup.add(pinHalo);
          }

          // 3. Synastry Radial Tether
          if (isSynastryRing) {
            const tetherGeo = new THREE.BufferGeometry().setFromPoints([
              _vCenter,
              pos,
            ]);
            const tetherLine = new THREE.Line(
              tetherGeo,
              new THREE.LineBasicMaterial({
                color: dark ? 0xffb59d : 0xac3400,
                transparent: true,
                opacity: 0.35,
              })
            );
            dynamicGroup.add(tetherLine);
          }

          // 4. Invisible Simplified Hit Proxy on Layer 1 for fast raycasting & generous mobile touch target
          const hitProxy = new THREE.Mesh(
            new THREE.SphereGeometry(Math.max(0.22, orbRadius * 3.6), 12, 12),
            new THREE.MeshBasicMaterial({ visible: false })
          );
          hitProxy.layers.set(1);
          hitProxy.userData.planetKey = n.key;
          hitProxy.userData.planetNode = n;
          hitProxy.userData.orbMesh = orbMesh;
          hitProxy.userData.baseEmissive = baseEmissiveIntensity;
          hitProxy.userData.worldPos = pos;
          planetGroup.add(hitProxy);
          pickables.push(hitProxy);

          // 5. Crisp Sprite Label for primary & key transit planets
          const showLabel =
            !isTransitRing ||
            isPrimarySelected ||
            n.key === 'jupiter' ||
            n.key === 'saturn' ||
            n.key === 'moon';

          if (showLabel) {
            const shortName = en ? n.nameEn.split(' ')[0] : n.nameHi;
            const prefix = isSynastryRing ? 'P·' : isTransitRing ? 'G·' : '';
            const tex = createTextSpriteTexture(
              `${n.symbol} ${prefix}${shortName}`,
              {
                textColor: dark ? '#E1E3E2' : '#191C1C',
                bgColor: isPrimarySelected
                  ? dark
                    ? 'rgba(0, 69, 65, 0.92)'
                    : 'rgba(255, 255, 255, 0.94)'
                  : dark
                    ? 'rgba(25, 28, 28, 0.78)'
                    : 'rgba(248, 250, 248, 0.86)',
                borderColor: isPrimarySelected
                  ? dark
                    ? '#8FD3CC'
                    : '#004541'
                  : undefined,
                fontSize: isTransitRing ? 20 : 22,
                fontFamily: en
                  ? '"Plus Jakarta Sans", sans-serif'
                  : '"Plus Jakarta Sans", "Anek Devanagari Variable", sans-serif',
                fontWeight: isPrimarySelected ? '700' : '600',
              },
              maxAniso
            );
            const labelSpr = new THREE.Sprite(
              new THREE.SpriteMaterial({
                map: tex,
                transparent: true,
                depthWrite: false,
              })
            );
            labelSpr.position.set(0, orbRadius + 0.085, 0);
            const big = !stateRef.current.calm ? 1 : isPrimarySelected ? 1.6 : 1.2;
            labelSpr.position.y += (big - 1) * 0.07;
            labelSpr.scale.set(0.58 * big, 0.145 * big, 1);
            if (stateRef.current.calm && isPrimarySelected) {
              labelSpr.renderOrder = 7;
              (labelSpr.material as THREE.SpriteMaterial).depthTest = false;
            }
            planetGroup.add(labelSpr);
          }

          // 6. Visual Retrograde Badge (crimson orbital ring + ℞ RETRO / ℞ वक्री sprite)
          if (n.isRetrograde && !stateRef.current.calm) {
            const retroHalo = new THREE.Mesh(
              new THREE.TorusGeometry(orbRadius * 1.48, 0.0055, 8, 36),
              new THREE.MeshBasicMaterial({
                color: dark ? 0xfb7185 : 0xe11d48,
                transparent: true,
                opacity: isTransitRing ? 0.62 : 0.88,
              })
            );
            retroHalo.rotation.x = Math.PI / 2.6;
            retroHalo.rotation.z = -0.35;
            planetGroup.add(retroHalo);

            const retroTex = en
              ? dark
                ? retroBadgeEnDarkTex
                : retroBadgeEnLightTex
              : dark
                ? retroBadgeDarkTex
                : retroBadgeLightTex;
            const retroSpr = new THREE.Sprite(
              new THREE.SpriteMaterial({
                map: retroTex,
                transparent: true,
                opacity: isTransitRing && !isPrimarySelected ? 0.78 : 1.0,
                depthWrite: false,
              })
            );
            retroSpr.position.set(
              0,
              orbRadius + (showLabel ? 0.178 : 0.088),
              0
            );
            retroSpr.scale.set(
              isTransitRing ? 0.34 : 0.42,
              isTransitRing ? 0.1 : 0.122,
              1
            );
            planetGroup.add(retroSpr);
          }

          dynamicGroup.add(planetGroup);
        });

        // 2C2. चुने ग्रह की दृष्टि किरणें राशियों तक
        const rays = stateRef.current.drishti;
        const rayFrom = rays && !isHorizonMode && !isHelioMode ? currentNodePositions.get(rays.nodeId) : undefined;
        if (rays && rayFrom) {
          const rayColor = new THREE.Color(rays.color);
          rays.signs.forEach(({ rashi, label }) => {
            const mid = rashi * 30 + 15;
            const end = sphToVec3(mid, 0, 1.56, new THREE.Vector3());
            const bend = rayFrom.clone().add(end).multiplyScalar(0.5);
            bend.y += 0.22;
            const curve = new THREE.QuadraticBezierCurve3(rayFrom.clone(), bend, end);
            for (const [r, opacity] of [[0.011, 0.95], [0.034, 0.22]] as const) {
              dynamicGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, r, 8, false), new THREE.MeshBasicMaterial({ color: rayColor, transparent: true, opacity, depthWrite: false })));
            }
            const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 14), new THREE.MeshBasicMaterial({ color: rayColor }));
            tip.position.copy(end);
            tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(1).normalize());
            dynamicGroup.add(tip);
            // जिस राशि पर दृष्टि है उसका पूरा हिस्सा चमके
            const arc = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, q) => sphToVec3(rashi * 30 + 1 + (q / 12) * 28, 0, 1.63, new THREE.Vector3())));
            dynamicGroup.add(new THREE.Mesh(new THREE.TubeGeometry(arc, 24, 0.022, 8, false), new THREE.MeshBasicMaterial({ color: rayColor, transparent: true, opacity: 0.9 })));
            const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: createTextSpriteTexture(label, { textColor: '#FFFFFF', bgColor: '#B45309', fontSize: 22, fontFamily: '"Anek Devanagari Variable", "Plus Jakarta Sans", sans-serif', fontWeight: '700' }, maxAniso), transparent: true, depthWrite: false, depthTest: false }));
            sphToVec3(mid, 0, 1.78, tag.position);
            tag.position.y = 0.16;
            tag.scale.set(0.96, 0.24, 1);
            tag.renderOrder = 6;
            dynamicGroup.add(tag);
          });
        }

        // 2D. Outer 27-Nakshatra Celestial Sphere Vault + Asterisms + Moon Sightline
        if (
          !isHorizonMode &&
          !isHelioMode &&
          nakSphereOn &&
          curMoonNakPlacement &&
          curNakAsterisms &&
          curNakAsterisms.length > 0
        ) {
          const liveMoonPos =
            nodePositions.get('transit-moon') ?? nodePositions.get('natal-moon');
          const sphereGroup = buildNakshatraCelestialSphereGroup({
            asterisms: curNakAsterisms,
            moonPlacement: curMoonNakPlacement,
            moonPos: liveMoonPos,
            selectedExploreNakIndex: selExploreNakIdx ?? null,
            nakshatraProfiles: curNakProfiles,
            isDark: dark,
            isEn: en,
            ecoMode: curEcoMode,
            maxAniso,
          });
          dynamicGroup.add(sphereGroup);
          sphereGroup.traverse((obj) => {
            if (obj.userData?.hoverTarget) {
              pickables.push(obj);
            }
          });
          if (curPinnedCompare?.kind === 'nakshatra') {
            const pIdx = ((curPinnedCompare.nakIndex % 27) + 27) % 27;
            const pAst = curNakAsterisms[pIdx];
            const pLon = (pIdx + 0.5) * (360 / 27);
            const pLat = pAst ? THREE.MathUtils.clamp(pAst.baseLat * 0.5, -24, 24) : 0;
            const pinPos = sphLonLatToVec3(pLon, pLat, NAKSHATRA_SPHERE_RADIUS, new THREE.Vector3());
            const pinRing = new THREE.Mesh(
              new THREE.TorusGeometry(0.145, 0.0085, 8, 36),
              new THREE.MeshBasicMaterial({
                color: dark ? 0xfbbf24 : 0xd97706,
                transparent: true,
                opacity: 0.95,
              })
            );
            pinRing.position.copy(pinPos);
            pinRing.lookAt(_vCenter);
            dynamicGroup.add(pinRing);
          }
        }

        // 2E. Extended 3D Astronomy & Vedic Observatory Layers
        if (!isHorizonMode && !isHelioMode && tithiTrailOn && curMoonTithiTrail && curGrahan) {
          dynamicGroup.add(
            buildMoonTithiTrailGroup({
              trail: curMoonTithiTrail,
              rahuLon: curGrahan.rahuLon,
              isDark: dark,
              isEn: en,
              maxAniso,
            })
          );
        }

        if (!isHorizonMode && !isHelioMode && precessionOn) {
          dynamicGroup.add(
            buildPrecessionSayanaGroup({
              ayanamsaDeg: curAyanamsaDeg ?? 24.1,
              precessionYears: curPrecessionYears ?? 0,
              isDark: dark,
              isEn: en,
              maxAniso,
            })
          );
        }

        if (!isHorizonMode && !isHelioMode && eclipseConesOn && curGrahan) {
          const liveMoonPos =
            nodePositions.get('transit-moon') ?? nodePositions.get('natal-moon');
          dynamicGroup.add(
            buildEclipseShadowConesGroup({
              sunLon: curSunLon ?? 0,
              moonPos: liveMoonPos,
              grahanStatus: curGrahan,
              isDark: dark,
              isEn: en,
              maxAniso,
            })
          );
        }

        if (!isHorizonMode && !isHelioMode && bhavaChalitOn && curBhavaCusps && curBhavaCusps.length === 12) {
          dynamicGroup.add(
            buildBhavaChalitDomeGroup({
              cusps: curBhavaCusps,
              shiftedPlanets: curChalitShifted ?? [],
              nodePositions,
              isDark: dark,
              isEn: en,
              maxAniso,
            })
          );
        }

        if (!isHorizonMode && !isHelioMode && digbalaOn && curDigbalaPushkara) {
          dynamicGroup.add(
            buildDigbalaPushkaraGroup({
              data: curDigbalaPushkara,
              nodePositions,
              isDark: dark,
              isEn: en,
              maxAniso,
            })
          );
        }

        // 3D Yoga Constellation Sacred Geometry Polygons
        if (!isHorizonMode && !isHelioMode && yogasOn && curYogas && curYogas.length > 0) {
          dynamicGroup.add(
            buildYogaConstellationGroup({
              yogas: curYogas,
              selectedYogaId: selYogaId ?? null,
              nodePositions,
              preferLayer: curMode === 'sky' ? 'transit' : 'natal',
              isDark: dark,
              isEn: en,
              maxAniso,
            })
          );
        }

        // Dynamic Camera-Reactive Vedic Aspect Beams (Yuti, Parashari Drishti, Trikona, Kendra)
        aspectRecords = [];
        const ribbonVertCount = (ASPECT_SEGMENTS + 1) * 2;
        const sharedIndexArray = new Uint16Array(ASPECT_SEGMENTS * 6);
        for (let i = 0; i < ASPECT_SEGMENTS; i++) {
          const base = i * 2;
          const off = i * 6;
          sharedIndexArray[off] = base;
          sharedIndexArray[off + 1] = base + 1;
          sharedIndexArray[off + 2] = base + 2;
          sharedIndexArray[off + 3] = base + 1;
          sharedIndexArray[off + 4] = base + 3;
          sharedIndexArray[off + 5] = base + 2;
        }
        const sharedRibbonIndices = new THREE.BufferAttribute(sharedIndexArray, 1);

        const uvArray = new Float32Array(ribbonVertCount * 2);
        for (let i = 0; i <= ASPECT_SEGMENTS; i++) {
          const u = i / ASPECT_SEGMENTS;
          const vOff = i * 4;
          uvArray[vOff] = u;
          uvArray[vOff + 1] = 0;
          uvArray[vOff + 2] = u;
          uvArray[vOff + 3] = 1;
        }
        const sharedRibbonUVs = new THREE.BufferAttribute(uvArray, 2);

        const currentAspectIds: string[] = [];
        if (!isHelioMode) {
          aspList.forEach((asp) => {
            if (!aspSet.has(asp.kind)) return;
            if (!nodePositions.has(asp.fromId) || !nodePositions.has(asp.toId)) return;
            currentAspectIds.push(asp.id);
          });
        }
        const nextDrawnSig = `${curMode}|${currentAspectIds.join(',')}`;
        const sigChanged = hasCompletedInitialBuild && nextDrawnSig !== lastDrawnSig;
        const selChanged = hasCompletedInitialBuild && selKey !== lastDrawnSelKey;
        const shouldAnimateNewDraw = sigChanged || selChanged;

        // Sort higher-Bala beams to lead the staggered arc-drawing cascade
        const orderedAspectIndices = new Map<string, number>();
        if (shouldAnimateNewDraw) {
          const prioritized = aspList
            .filter((a) => aspSet.has(a.kind) && nodePositions.has(a.fromId) && nodePositions.has(a.toId))
            .map((a) => ({
              id: a.id,
              connected: a.fromKey === selKey || a.toKey === selKey ? 1 : 0,
              bala: a.balaScore ?? 0.55,
            }))
            .sort((a, b) => b.connected - a.connected || b.bala - a.bala);
          prioritized.forEach((item, idx) => orderedAspectIndices.set(item.id, idx));
        }

        if (!isHelioMode) aspList.forEach((asp) => {
          if (!aspSet.has(asp.kind)) return;
          const pA = nodePositions.get(asp.fromId);
          const pB = nodePositions.get(asp.toId);
          if (!pA || !pB) return;

          const isFocused = asp.fromKey === selKey || asp.toKey === selKey;
          const balaScore = THREE.MathUtils.clamp(asp.balaScore ?? 0.58, 0.25, 1.0);
          const baseColor = new THREE.Color(asp.color);
          const initOpacity = isFocused
            ? 0.72 + 0.26 * balaScore
            : 0.28 + 0.16 * balaScore;

          const shouldDrawThis =
            shouldAnimateNewDraw && (sigChanged || (selChanged && isFocused));
          const cascadeIdx = orderedAspectIndices.get(asp.id) ?? 0;
          const initDrawProgress = shouldDrawThis ? 0.0 : 1.0;
          const initDrawDelay = shouldDrawThis ? Math.min(0.42, cascadeIdx * 0.055) : 0.0;

          const linePosAttr = new THREE.BufferAttribute(
            new Float32Array((ASPECT_SEGMENTS + 1) * 3),
            3
          );
          linePosAttr.setUsage(THREE.DynamicDrawUsage);

          const lineColorAttr = new THREE.BufferAttribute(
            new Float32Array((ASPECT_SEGMENTS + 1) * 3),
            3
          );
          lineColorAttr.setUsage(THREE.DynamicDrawUsage);

          const lineGeo = new THREE.BufferGeometry();
          lineGeo.setAttribute('position', linePosAttr);
          lineGeo.setAttribute('color', lineColorAttr);

          const lineMat = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: Math.min(1, initOpacity + 0.12),
            depthWrite: false,
          });
          const line = new THREE.Line(lineGeo, lineMat);
          line.frustumCulled = false;
          line.renderOrder = 3;
          dynamicGroup.add(line);

          const ribbonPosAttr = new THREE.BufferAttribute(
            new Float32Array(ribbonVertCount * 3),
            3
          );
          ribbonPosAttr.setUsage(THREE.DynamicDrawUsage);

          const ribbonGeo = new THREE.BufferGeometry();
          ribbonGeo.setAttribute('position', ribbonPosAttr);
          ribbonGeo.setAttribute('uv', sharedRibbonUVs);
          ribbonGeo.setIndex(sharedRibbonIndices);

          const ribbonMat = createDrishtiBeamShaderMaterial({
            color: baseColor,
            balaScore,
            dashed: Boolean(asp.dashed),
            baseOpacity: initOpacity,
            isDark: dark,
            initDrawProgress,
          });
          const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
          ribbonMesh.frustumCulled = false;
          ribbonMesh.renderOrder = 2;
          dynamicGroup.add(ribbonMesh);

          let dirMarker: THREE.Mesh | null = null;
          let dirMarkerMat: THREE.MeshBasicMaterial | null = null;
          if (asp.kind === 'parashari' || asp.kind === 'conjunction') {
            dirMarkerMat = new THREE.MeshBasicMaterial({
              color: baseColor,
              transparent: true,
              opacity: initDrawProgress < 0.65 ? 0 : initOpacity,
              depthWrite: false,
            });
            const markerGeo =
              asp.kind === 'parashari'
                ? new THREE.ConeGeometry(0.017, 0.052, 8)
                : new THREE.OctahedronGeometry(0.022, 0);
            dirMarker = new THREE.Mesh(markerGeo, dirMarkerMat);
            dirMarker.renderOrder = 4;
            dirMarker.visible = initDrawProgress >= 0.65;
            dynamicGroup.add(dirMarker);
          }

          const fromNode = allNodes.find((x) => x.id === asp.fromId);
          const toNode = allNodes.find((x) => x.id === asp.toId);
          const fromLayer = fromNode?.layer ?? 'natal';
          const toLayer = toNode?.layer ?? 'natal';

          const pACloned = pA.clone();
          pACloned.y += getLayerExplodeOffset(fromLayer, currentExplode);
          const pBCloned = pB.clone();
          pBCloned.y += getLayerExplodeOffset(toLayer, currentExplode);

          // 9 invisible layer-1 hit proxies along the dynamic Drishti beam for reliable mobile finger taps & hover tooltips
          const aspectHitSteps = [0.14, 0.23, 0.32, 0.41, 0.5, 0.59, 0.68, 0.77, 0.86];
          const aspectHitProxies: THREE.Mesh[] = aspectHitSteps.map(() => {
            const hp = new THREE.Mesh(
              new THREE.SphereGeometry(0.135, 8, 8),
              new THREE.MeshBasicMaterial({ visible: false })
            );
            hp.layers.set(1);
            hp.userData.hoverTarget = {
              kind: 'aspect',
              aspect: asp,
            };
            hp.userData.worldPos = new THREE.Vector3();
            dynamicGroup.add(hp);
            pickables.push(hp);
            return hp;
          });

          aspectRecords.push({
            asp,
            baseAY: pA.y,
            baseBY: pB.y,
            fromLayer,
            toLayer,
            pA: pACloned,
            pB: pBCloned,
            baseColor,
            balaScore,
            drawProgress: initDrawProgress,
            drawDelay: initDrawDelay,
            currentOpacity: initOpacity,
            lineGeo,
            linePosAttr,
            lineColorAttr,
            lineMat,
            ribbonGeo,
            ribbonPosAttr,
            ribbonMat,
            dirMarker,
            dirMarkerMat,
            hitProxies: aspectHitProxies,
          });
        });

        hasCompletedInitialBuild = true;
        lastDrawnSig = nextDrawnSig;
        lastDrawnSelKey = selKey;
        updateDynamicAspectBeams(0, !shouldAnimateNewDraw);
      };

      const updateDynamicAspectBeams = (dt: number, forceSnap = false): boolean => {
        let anySettling = false;
        const selectedAspectIdVal = stateRef.current.selectedAspectId ?? null;
        const hasHoverFocus =
          hoveredAspectId !== null || hoveredPlanetKey !== null || selectedAspectIdVal !== null;
        const inspectKey = hoveredPlanetKey ?? stateRef.current.selectedPlanetKey;
        const dark = stateRef.current.isDark;
        const curViewSpace = stateRef.current.viewSpace ?? 'ecliptic';
        const curPerspective = stateRef.current.perspectiveFrame ?? 'geocentric';
        const isHorizonMode = curViewSpace === 'horizon';
        const isHelioMode = !isHorizonMode && curPerspective === 'heliocentric';

        const baseArcDimOpacity = hasHoverFocus
          ? dark
            ? 0.16
            : 0.13
          : dark
            ? 0.44
            : 0.36;
        if (!forceSnap && dt > 0) {
          arcPulseClock += dt;
        }

        // Resolve natal house wedge(s) to pulse on ecliptic dial during hover / compare pin / selected aspect
        const lagnaRashiIdx =
          typeof stateRef.current.natalLagnaRashiIndex === 'number'
            ? ((stateRef.current.natalLagnaRashiIndex % 12) + 12) % 12
            : Math.floor((((stateRef.current.lagnaLon ?? 0) % 360) + 360) % 360 / 30);

        let wedgeHouseA: number | null = null;
        let wedgeHouseB: number | null = null;
        let wedgeColorA = dark ? 0xfbbf24 : 0xd97706;
        let wedgeColorB = dark ? 0x2dd4bf : 0x0d9488;

        const selectedAspectChord = selectedAspectIdVal
          ? stateRef.current.aspects.find((a) => a.id === selectedAspectIdVal) ?? null
          : null;

        if (!isHorizonMode && !isHelioMode) {
          if (hoveredTargetState?.kind === 'aspect') {
            const asp = hoveredTargetState.aspect;
            wedgeHouseA = asp.toHouse ?? null;
            if (asp.fromHouse && asp.fromHouse !== asp.toHouse) {
              wedgeHouseB = asp.fromHouse;
            }
            wedgeColorA = new THREE.Color(asp.color).getHex();
          } else if (hoveredTargetState?.kind === 'orbital-arc') {
            const arc = hoveredTargetState.arc;
            wedgeHouseA = arc.endHouse ?? null;
            if (arc.startHouse && arc.startHouse !== arc.endHouse) {
              wedgeHouseB = arc.startHouse;
            }
            wedgeColorA = new THREE.Color(arc.glowColor || arc.color).getHex();
          } else if (hoveredTargetState?.kind === 'planet') {
            wedgeHouseA = hoveredTargetState.node.house;
            wedgeColorA = new THREE.Color(hoveredTargetState.node.color).getHex();
          } else if (hoveredTargetState?.kind === 'nakshatra') {
            const nakIdx = ((hoveredTargetState.nakIndex % 27) + 27) % 27;
            const resHouse = hoveredTargetState.profile?.natalResidents?.[0]?.house;
            const midLon = (nakIdx + 0.5) * (360 / 27);
            wedgeHouseA =
              resHouse ?? (((Math.floor(midLon / 30) - lagnaRashiIdx + 12) % 12) + 1);
            wedgeColorA = dark ? 0x38bdf8 : 0x0284c7;
          } else if (selectedAspectChord) {
            wedgeHouseA = selectedAspectChord.toHouse ?? null;
            if (
              selectedAspectChord.fromHouse &&
              selectedAspectChord.fromHouse !== selectedAspectChord.toHouse
            ) {
              wedgeHouseB = selectedAspectChord.fromHouse;
            }
            wedgeColorA = new THREE.Color(selectedAspectChord.color).getHex();
          }

          const pinned = stateRef.current.pinnedCompareTarget;
          if (pinned) {
            let pinnedHouse: number | null = null;
            if (pinned.kind === 'planet') {
              const pNode =
                stateRef.current.primaryNodes.find((n) => n.key === pinned.planetKey) ??
                stateRef.current.overlayNodes.find((n) => n.key === pinned.planetKey);
              pinnedHouse = pNode?.house ?? null;
            } else {
              const nIdx = ((pinned.nakIndex % 27) + 27) % 27;
              const midLon = (nIdx + 0.5) * (360 / 27);
              pinnedHouse = (((Math.floor(midLon / 30) - lagnaRashiIdx + 12) % 12) + 1);
            }
            if (pinnedHouse !== null) {
              if (wedgeHouseA === null) {
                wedgeHouseA = pinnedHouse;
                wedgeColorA = dark ? 0xfbbf24 : 0xd97706;
              } else if (wedgeHouseB === null && pinnedHouse !== wedgeHouseA) {
                wedgeHouseB = pinnedHouse;
              }
            }
          }
        }

        const pulseMod =
          hoveredTargetState !== null && !isSoftwareGl
            ? 0.8 + 0.2 * Math.sin(arcPulseClock * 3.8)
            : 1.0;
        const targetWedgeAOp =
          wedgeHouseA !== null ? (dark ? 0.28 : 0.22) * pulseMod : 0;
        const targetWedgeBOp =
          wedgeHouseB !== null ? (dark ? 0.19 : 0.15) * pulseMod : 0;

        if (wedgeHouseA !== null) {
          const signIdxA = (lagnaRashiIdx + wedgeHouseA - 1 + 12) % 12;
          houseWedgePrimary.rotation.y = -(signIdxA * Math.PI) / 6;
          houseWedgePrimaryMat.color.setHex(wedgeColorA);
        }
        if (wedgeHouseB !== null) {
          const signIdxB = (lagnaRashiIdx + wedgeHouseB - 1 + 12) % 12;
          houseWedgeSecondary.rotation.y = -(signIdxB * Math.PI) / 6;
          houseWedgeSecondaryMat.color.setHex(wedgeColorB);
        }

        if (forceSnap) {
          currentWedgePrimaryOpacity = targetWedgeAOp;
          currentWedgeSecondaryOpacity = targetWedgeBOp;
        } else {
          const nextA = THREE.MathUtils.damp(currentWedgePrimaryOpacity, targetWedgeAOp, 11, dt);
          const nextB = THREE.MathUtils.damp(currentWedgeSecondaryOpacity, targetWedgeBOp, 11, dt);
          if (
            Math.abs(nextA - targetWedgeAOp) > 0.006 ||
            Math.abs(nextB - targetWedgeBOp) > 0.006 ||
            (hoveredTargetState !== null && !isHorizonMode && !isHelioMode && !isSoftwareGl)
          ) {
            anySettling = true;
          }
          currentWedgePrimaryOpacity = nextA;
          currentWedgeSecondaryOpacity = nextB;
        }
        houseWedgePrimaryMat.opacity = currentWedgePrimaryOpacity;
        houseWedgePrimary.visible = currentWedgePrimaryOpacity > 0.008;
        houseWedgeSecondaryMat.opacity = currentWedgeSecondaryOpacity;
        houseWedgeSecondary.visible = currentWedgeSecondaryOpacity > 0.008;

        for (let a = 0; a < orbitalArcRecords.length; a++) {
          const arcRec = orbitalArcRecords[a];
          const focusedArc =
            hoveredAspectId === null && arcRec.planetKey === inspectKey;
          const targetOp = focusedArc
            ? dark
              ? 0.96
              : 0.9
            : baseArcDimOpacity;
          const targetFocus = focusedArc ? 1.0 : 0.0;

          if (forceSnap) {
            arcRec.currentOpacity = targetOp;
            arcRec.currentFocus = targetFocus;
          } else {
            const nextOp = THREE.MathUtils.damp(
              arcRec.currentOpacity,
              targetOp,
              10,
              dt
            );
            const nextFocus = THREE.MathUtils.damp(
              arcRec.currentFocus,
              targetFocus,
              10,
              dt
            );
            if (
              Math.abs(nextOp - targetOp) > 0.008 ||
              Math.abs(nextFocus - targetFocus) > 0.008
            ) {
              anySettling = true;
            }
            arcRec.currentOpacity = nextOp;
            arcRec.currentFocus = nextFocus;
          }

          arcRec.ribbonMat.uniforms.uOpacity.value = arcRec.currentOpacity;
          arcRec.ribbonMat.uniforms.uFocusBoost.value = arcRec.currentFocus;
          arcRec.ribbonMat.uniforms.uTime.value = arcPulseClock;

          arcRec.spineMat.uniforms.uOpacity.value = Math.min(
            1,
            arcRec.currentOpacity * 1.15
          );
          arcRec.spineMat.uniforms.uFocusBoost.value = arcRec.currentFocus;

          const markerScale = 0.92 + arcRec.currentFocus * 0.45;
          arcRec.endMarker.scale.setScalar(markerScale);
          arcRec.endMarker.rotation.y = arcPulseClock * 0.9;
          arcRec.endMarkerMat.opacity =
            (hasHoverFocus && !focusedArc ? 0.22 : 0.56) + arcRec.currentFocus * 0.42;

          const haloScale = 0.052 + arcRec.currentFocus * 0.042;
          arcRec.endHalo.scale.set(haloScale, haloScale, 1);
          arcRec.endHaloMat.opacity =
            (hasHoverFocus && !focusedArc ? 0.14 : dark ? 0.38 : 0.28) +
            arcRec.currentFocus * (dark ? 0.5 : 0.4);
        }

        if (aspectRecords.length === 0) return anySettling;

        const camMoved = lastCamPos.distanceToSquared(camera.position) > 1e-6;
        if (camMoved || forceSnap) {
          lastCamPos.copy(camera.position);
        }
        if (!forceSnap && dt > 0) {
          aspectMotionClock += dt * (camMoved ? 1.4 : 0.85);
        }

        _vCamDir.copy(camera.position).normalize();
        const camDist = camera.position.distanceTo(controls.target);

        for (let r = 0; r < aspectRecords.length; r++) {
          const rec = aspectRecords[r];
          const pA = rec.pA;
          const pB = rec.pB;
          const focused =
            hoveredAspectId !== null
              ? rec.asp.id === hoveredAspectId
              : selectedAspectIdVal !== null
                ? rec.asp.id === selectedAspectIdVal
                : rec.asp.fromKey === inspectKey || rec.asp.toKey === inspectKey;

          // Advance progressive arc-drawing animation (pA -> pB)
          if (!forceSnap && rec.drawProgress < 1) {
            if (isSoftwareGl) {
              if (rec.drawDelay > 0) {
                rec.drawDelay = Math.max(0, rec.drawDelay - dt * 2.5);
              }
              if (rec.drawDelay <= 0) {
                rec.drawProgress = Math.min(1, rec.drawProgress + Math.max(0.28, dt * 2.2));
              }
            } else {
              if (rec.drawDelay > 0) {
                rec.drawDelay = Math.max(0, rec.drawDelay - dt);
              } else {
                const drawSpeed = focused ? 1.55 : 1.85;
                rec.drawProgress = Math.min(1, rec.drawProgress + dt * drawSpeed);
              }
            }
            anySettling = true;
          } else if (forceSnap) {
            rec.drawProgress = 1;
            rec.drawDelay = 0;
          }

          // Chord & smooth camera-perpendicular vector (C-infinity continuous; zero flips)
          _vChord.subVectors(pB, pA);
          const chordLen = _vChord.length();
          _vMid.addVectors(pA, pB).multiplyScalar(0.5);

          if (chordLen > 0.001) {
            _vChordHat.copy(_vChord).divideScalar(chordLen);
          } else {
            _vChordHat.set(1, 0, 0);
          }
          const camChordDot = _vCamDir.dot(_vChordHat);
          _vViewPerp.copy(_vCamDir).addScaledVector(_vChordHat, -camChordDot);

          if (rec.asp.kind === 'conjunction') {
            // Yuti (0°): bridge cleanly above/outward toward camera so adjacent orbs don't pinch inward
            if (_vMid.lengthSq() > 0.001) {
              _vOut.copy(_vMid).normalize();
            } else {
              _vOut.set(0, 1, 0);
            }
            const yutiLift = Math.max(0.18, 0.25 - chordLen * 0.2) + (focused ? 0.07 : 0);
            _vDynMid
              .copy(_vMid)
              .addScaledVector(_vOut, yutiLift * 0.65)
              .addScaledVector(_vViewPerp, yutiLift * 0.72);
            _vDynMid.y += yutiLift * 0.38;
          } else {
            // Drishti / Trikona / Kendra: arch smoothly around central Earth gimbal toward camera vantage
            const archHeight = (0.16 + chordLen * 0.14) * (focused ? 1.2 : 1.0);
            _vDynMid
              .copy(_vMid)
              .multiplyScalar(0.68)
              .addScaledVector(_vViewPerp, archHeight * 0.72);
            _vDynMid.y += archHeight * 0.56;
          }

          // Camera-facing visibility & Bala-driven beam intensity weighting
          const facing = THREE.MathUtils.clamp(
            (_vDynMid.dot(_vCamDir) + 1.1) / 2.2,
            0.28,
            1.0
          );
          const balaOpScale = 0.58 + 0.44 * rec.balaScore;
          const targetOpacity =
            rec.asp.id === hoveredAspectId || rec.asp.id === selectedAspectIdVal
              ? 1.0
              : focused
                ? (0.68 + 0.30 * rec.balaScore) * (0.86 + 0.14 * facing)
                : hasHoverFocus
                  ? (0.08 + 0.07 * facing) * balaOpScale
                  : (0.22 + 0.34 * facing) * balaOpScale;

          if (forceSnap) {
            rec.currentOpacity = targetOpacity;
          } else {
            const nextOp = THREE.MathUtils.damp(
              rec.currentOpacity,
              targetOpacity,
              10,
              dt
            );
            if (Math.abs(nextOp - targetOpacity) > 0.008) {
              anySettling = true;
            }
            rec.currentOpacity = nextOp;
          }

          rec.ribbonMat.uniforms.uOpacity.value = rec.currentOpacity;
          rec.ribbonMat.uniforms.uBala.value = rec.balaScore;
          rec.ribbonMat.uniforms.uDrawProgress.value = rec.drawProgress;
          rec.ribbonMat.uniforms.uTime.value = aspectMotionClock;
          rec.ribbonMat.uniforms.uFocusBoost.value = focused ? 1.0 : 0.0;
          rec.ribbonMat.uniforms.uIsDark.value = dark ? 1.0 : 0.0;

          const drawVisibleFactor = rec.drawProgress > 0.01 ? 1 : 0;
          rec.lineMat.opacity =
            drawVisibleFactor *
            Math.min(1, rec.currentOpacity + (hasHoverFocus && !focused ? 0.03 : 0.14)) *
            (0.45 + 0.55 * rec.balaScore);

          const balaWidthBoost = 0.64 + 0.72 * rec.balaScore;
          const halfW = THREE.MathUtils.clamp(
            camDist * (focused ? 0.0052 : hasHoverFocus ? 0.0018 : 0.0026) * balaWidthBoost,
            0.0035,
            focused ? 0.032 : 0.016
          );

          const linePos = rec.linePosAttr.array as Float32Array;
          const lineCol = rec.lineColorAttr.array as Float32Array;
          const ribPos = rec.ribbonPosAttr.array as Float32Array;

          const baseR = rec.baseColor.r;
          const baseG = rec.baseColor.g;
          const baseB = rec.baseColor.b;
          const curDraw = rec.drawProgress;

          for (let i = 0; i <= ASPECT_SEGMENTS; i++) {
            const t = i / ASPECT_SEGMENTS;

            // Core glowing line reveals smoothly up to curDraw without allocating geometry
            const tLine = Math.min(t, Math.max(0.008, curDraw));
            const omtLine = 1 - tLine;
            const lw0 = omtLine * omtLine;
            const lw1 = 2 * omtLine * tLine;
            const lw2 = tLine * tLine;

            const lOff = i * 3;
            linePos[lOff] = lw0 * pA.x + lw1 * _vDynMid.x + lw2 * pB.x;
            linePos[lOff + 1] = lw0 * pA.y + lw1 * _vDynMid.y + lw2 * pB.y;
            linePos[lOff + 2] = lw0 * pA.z + lw1 * _vDynMid.z + lw2 * pB.z;

            // Shimmer + luminous leading comet tip along core spine
            const wave =
              0.5 +
              0.5 * Math.sin(tLine * Math.PI * 2 - aspectMotionClock * 2.2);
            const tipHot =
              curDraw < 0.996
                ? Math.exp(-Math.max(0, curDraw - tLine) * 24) * 0.85
                : 0;
            const boost = Math.min(
              1,
              (focused ? 0.25 + 0.55 * wave : 0.08 + 0.22 * wave) * (0.45 + 0.65 * rec.balaScore) +
                tipHot
            );
            lineCol[lOff] = Math.min(1, baseR + (1 - baseR) * boost);
            lineCol[lOff + 1] = Math.min(1, baseG + (1 - baseG) * boost);
            lineCol[lOff + 2] = Math.min(1, baseB + (1 - baseB) * boost);

            // Full Bezier ribbon position & camera-facing normal (clipped smoothly by GLSL uDrawProgress)
            const omt = 1 - t;
            const w0 = omt * omt;
            const w1 = 2 * omt * t;
            const w2 = t * t;

            const bx = w0 * pA.x + w1 * _vDynMid.x + w2 * pB.x;
            const by = w0 * pA.y + w1 * _vDynMid.y + w2 * pB.y;
            const bz = w0 * pA.z + w1 * _vDynMid.z + w2 * pB.z;

            const tx = 2 * omt * (_vDynMid.x - pA.x) + 2 * t * (pB.x - _vDynMid.x);
            const ty = 2 * omt * (_vDynMid.y - pA.y) + 2 * t * (pB.y - _vDynMid.y);
            const tz = 2 * omt * (_vDynMid.z - pA.z) + 2 * t * (pB.z - _vDynMid.z);

            const vx = camera.position.x - bx;
            const vy = camera.position.y - by;
            const vz = camera.position.z - bz;

            let sx = ty * vz - tz * vy;
            let sy = tz * vx - tx * vz;
            let sz = tx * vy - ty * vx;
            const sLen = Math.hypot(sx, sy, sz);
            if (sLen > 1e-5) {
              const scale = halfW / sLen;
              sx *= scale;
              sy *= scale;
              sz *= scale;
            } else {
              sx = 0;
              sy = halfW;
              sz = 0;
            }

            const rOff = i * 6;
            ribPos[rOff] = bx + sx;
            ribPos[rOff + 1] = by + sy;
            ribPos[rOff + 2] = bz + sz;
            ribPos[rOff + 3] = bx - sx;
            ribPos[rOff + 4] = by - sy;
            ribPos[rOff + 5] = bz - sz;
          }

          rec.linePosAttr.needsUpdate = true;
          rec.lineColorAttr.needsUpdate = true;
          rec.ribbonPosAttr.needsUpdate = true;

          if (rec.dirMarker && rec.dirMarkerMat) {
            const mt = rec.asp.kind === 'parashari' ? 0.72 : 0.5;
            const momt = 1 - mt;
            const mw0 = momt * momt;
            const mw1 = 2 * momt * mt;
            const mw2 = mt * mt;

            _vMarkerPos.set(
              mw0 * pA.x + mw1 * _vDynMid.x + mw2 * pB.x,
              mw0 * pA.y + mw1 * _vDynMid.y + mw2 * pB.y,
              mw0 * pA.z + mw1 * _vDynMid.z + mw2 * pB.z
            );
            rec.dirMarker.position.copy(_vMarkerPos);

            if (rec.asp.kind === 'parashari') {
              _vMarkerTan
                .set(
                  2 * momt * (_vDynMid.x - pA.x) + 2 * mt * (pB.x - _vDynMid.x),
                  2 * momt * (_vDynMid.y - pA.y) + 2 * mt * (pB.y - _vDynMid.y),
                  2 * momt * (_vDynMid.z - pA.z) + 2 * mt * (pB.z - _vDynMid.z)
                )
                .normalize();
              _tmpQuat.setFromUnitVectors(_vUp, _vMarkerTan);
              rec.dirMarker.quaternion.copy(_tmpQuat);
            } else {
              rec.dirMarker.rotation.y = aspectMotionClock * 0.8;
            }

            const dirReveal = THREE.MathUtils.clamp((curDraw - 0.62) / 0.28, 0, 1);
            const markerScale = (focused ? 1.15 : 0.74) * (0.78 + 0.36 * rec.balaScore) * dirReveal;
            rec.dirMarker.visible = dirReveal > 0.02;
            rec.dirMarker.scale.setScalar(Math.max(0.001, markerScale));
            rec.dirMarkerMat.opacity = Math.min(1, rec.currentOpacity + 0.08) * dirReveal;
          }

          // Sync raycast hit proxies along the active Drishti arc (zero allocations)
          const aspectSteps = [0.16, 0.27, 0.38, 0.5, 0.62, 0.73, 0.84];
          for (let hpIdx = 0; hpIdx < rec.hitProxies.length; hpIdx++) {
            const hp = rec.hitProxies[hpIdx];
            const ht = aspectSteps[hpIdx] ?? 0.5;
            const omt = 1 - ht;
            const w0 = omt * omt;
            const w1 = 2 * omt * ht;
            const w2 = ht * ht;
            hp.position.set(
              w0 * pA.x + w1 * _vDynMid.x + w2 * pB.x,
              w0 * pA.y + w1 * _vDynMid.y + w2 * pB.y,
              w0 * pA.z + w1 * _vDynMid.z + w2 * pB.z
            );
            const wp = hp.userData.worldPos as THREE.Vector3 | undefined;
            if (wp) wp.copy(hp.position);
          }
        }

        return anySettling;
      };

      applyThemePalette(stateRef.current.isDark);
      buildDynamicEntities();

      // Pre-warm shaders on GPU devices
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // === RENDER / DAMPING / SOFTWARE-WEBGL PACED LOOP ===
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);

      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let isAnimatingLoop = false;
      let disposed = false;
      let lastTime = performance.now();
      let avgFrameMs = 16.6;
      let slowFrameStreak = 0;

      function afterDraw(cb: () => void) {
        if (disposed) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      }

      const stepFrame = (now: number) => {
        if (disposed) return;
        const rawDeltaMs = now - lastTime;
        const dt = Math.min(0.05, Math.max(0.001, rawDeltaMs / 1000));
        lastTime = now;

        // Adaptive frame-budget DPR downscaling on thermal/mobile pressure
        if (!isSoftwareGl && !stateRef.current.ecoMode && rawDeltaMs > 4 && rawDeltaMs < 120) {
          avgFrameMs = avgFrameMs * 0.85 + rawDeltaMs * 0.15;
          if (avgFrameMs > 28 && activeDpr > 1) {
            slowFrameStreak += 1;
            if (slowFrameStreak >= 10) {
              slowFrameStreak = 0;
              activeDpr = Math.max(1, Number((activeDpr - 0.25).toFixed(2)));
              renderer.setPixelRatio(activeDpr);
              const rCur = container.getBoundingClientRect();
              renderer.setSize(
                Math.max(260, Math.floor(rCur.width)),
                Math.max(260, Math.floor(rCur.height)),
                false
              );
            }
          } else {
            slowFrameStreak = 0;
          }
        }

        let keepGoing = false;

        // Smoothly damp Geocentric <-> Heliocentric morph & exploded ecliptic layer separation
        const targetHelioMix =
          stateRef.current.perspectiveFrame === 'heliocentric' &&
          stateRef.current.viewSpace !== 'horizon'
            ? 1
            : 0;
        if (Math.abs(currentHelioMix - targetHelioMix) > 0.002) {
          currentHelioMix = THREE.MathUtils.damp(currentHelioMix, targetHelioMix, 5.5, dt);
          keepGoing = true;
        } else if (currentHelioMix !== targetHelioMix) {
          currentHelioMix = targetHelioMix;
        }
        const earthScale = Math.max(0.001, 1 - currentHelioMix);
        earthGroup.scale.setScalar(earthScale);
        earthGroup.visible = currentHelioMix < 0.96;

        const targetExplode = stateRef.current.explodedFactor ?? 0;
        if (Math.abs(currentExplode - targetExplode) > 0.002) {
          currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7.5, dt);
          keepGoing = true;
        } else if (currentExplode !== targetExplode) {
          currentExplode = targetExplode;
        }
        synastryTrack.position.y = getLayerExplodeOffset('synastry', currentExplode);
        equatorRing.position.y = -0.18 * currentExplode;
        for (let p = 0; p < planetRecords.length; p++) {
          const pRec = planetRecords[p];
          const mx = THREE.MathUtils.lerp(pRec.geoPos.x, pRec.helioPos.x, currentHelioMix);
          const my = THREE.MathUtils.lerp(pRec.geoPos.y, pRec.helioPos.y, currentHelioMix);
          const mz = THREE.MathUtils.lerp(pRec.geoPos.z, pRec.helioPos.z, currentHelioMix);
          pRec.group.position.set(
            mx,
            my + getLayerExplodeOffset(pRec.layer, currentExplode) * (1 - currentHelioMix),
            mz
          );
          pRec.group.visible = !(
            currentHelioMix > 0.72 && (pRec.key === 'rahu' || pRec.key === 'ketu')
          );
        }
        for (let r = 0; r < aspectRecords.length; r++) {
          const rec = aspectRecords[r];
          rec.pA.y = rec.baseAY + getLayerExplodeOffset(rec.fromLayer, currentExplode);
          rec.pB.y = rec.baseBY + getLayerExplodeOffset(rec.toLayer, currentExplode);
        }

        if (phoneOn) {
          const k = 1 - Math.exp(-9 * dt);
          phoneDir.lerp(phoneDirGoal, k).normalize();
          phoneUp.lerp(phoneUpGoal, k).normalize();
          phoneDist = THREE.MathUtils.damp(phoneDist, phoneDistGoal, 4, dt);
          // निशाना ग्रह की कक्षा पर; कैमरा थोड़ा ऊपर से, ताकि चक्र और किरणें फैली दिखें
          const orbit = currentNodePositions.get(`transit-${stateRef.current.selectedPlanetKey}`)?.length() ?? 1;
          phoneTarget.copy(phoneDir).multiplyScalar(orbit);
          phoneNorth.set(0, 1, 0).addScaledVector(phoneDir, -phoneDir.y);
          camera.position.copy(phoneTarget).addScaledVector(phoneDir, phoneDist * 0.87).addScaledVector(phoneNorth, phoneDist * 0.5);
          camera.up.copy(phoneUp);
          camera.lookAt(phoneTarget);
          if (phoneDir.distanceToSquared(phoneDirGoal) + phoneUp.distanceToSquared(phoneUpGoal) > 1e-6 || Math.abs(phoneDist - phoneDistGoal) > 0.004) keepGoing = true;
        } else if (hasCameraGoal) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _goalCamPos.x,
            6.5,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _goalCamPos.y,
            6.5,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _goalCamPos.z,
            6.5,
            dt
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            _goalTarget.x,
            6.5,
            dt
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            _goalTarget.y,
            6.5,
            dt
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            _goalTarget.z,
            6.5,
            dt
          );
          if (
            camera.position.distanceTo(_goalCamPos) < 0.018 &&
            controls.target.distanceTo(_goalTarget) < 0.012
          ) {
            camera.position.copy(_goalCamPos);
            controls.target.copy(_goalTarget);
            hasCameraGoal = false;
          } else {
            keepGoing = true;
          }
        } else if (desiredDistance !== null) {
          _vDir.copy(camera.position).sub(controls.target);
          const curDist = _vDir.length();
          const nextDist = THREE.MathUtils.damp(curDist, desiredDistance, 8, dt);
          if (curDist > 0.001) {
            _vDir.normalize().multiplyScalar(nextDist);
            camera.position.copy(controls.target).add(_vDir);
          }
          if (Math.abs(nextDist - desiredDistance) < 0.01) {
            desiredDistance = null;
          } else {
            keepGoing = true;
          }
        }

        const didControlMove = phoneOn ? false : controls.update();
        if (controls.target.lengthSq() > 1.75 * 1.75) {
          controls.target.setLength(1.75);
        }
        if (didControlMove || (controls.autoRotate && !phoneOn)) {
          keepGoing = true;
        }

        if (updateDynamicAspectBeams(dt, false)) {
          keepGoing = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (keepGoing || renderDirty) {
            renderDirty = false;
            scheduleFrame();
          } else {
            isAnimatingLoop = false;
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      };

      const scheduleFrame = () => {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        isAnimatingLoop = true;
        frameId = window.requestAnimationFrame(stepFrame);
      };

      const requestRender = () => {
        if (disposed) return;
        if (!isAnimatingLoop) {
          lastTime = performance.now();
          scheduleFrame();
        } else {
          renderDirty = true;
        }
      };

      controls.addEventListener('change', requestRender);

      const triggerFocusPlanet = (targetKey?: PlanetKey) => {
        const key = targetKey ?? stateRef.current.selectedPlanetKey;
        const primaryId =
          stateRef.current.mode === 'sky' ? `transit-${key}` : `natal-${key}`;
        const nodePos =
          currentNodePositions.get(primaryId) ??
          currentNodePositions.get(`natal-${key}`) ??
          currentNodePositions.get(`transit-${key}`);
        if (!nodePos) return;

        // Frame planet orb + nearby aligned companion if an active aspect connects them
        _goalTarget.copy(nodePos);
        const targetLayer =
          stateRef.current.mode === 'sky' ? 'transit' : 'natal';
        _goalTarget.y += getLayerExplodeOffset(targetLayer, currentExplode);

        const linkedAspect = stateRef.current.aspects.find(
          (a) =>
            stateRef.current.activeAspects.has(a.kind) &&
            (a.fromKey === key || a.toKey === key) &&
            a.orbDeg <= 12
        );
        if (linkedAspect) {
          const otherId =
            linkedAspect.fromKey === key ? linkedAspect.toId : linkedAspect.fromId;
          const otherPos = currentNodePositions.get(otherId);
          if (otherPos) {
            _goalTarget.lerp(otherPos, 0.25);
          }
        }

        // Compute outward & slightly elevated camera vantage so planetary alignment & ring depth read clearly
        _vOffset.copy(_goalTarget);
        if (_vOffset.lengthSq() < 0.01) {
          _vOffset.set(1, 0, 1);
        }
        _vOffset.y = 0;
        _vOffset.normalize();
        _goalCamPos
          .copy(_goalTarget)
          .addScaledVector(_vOffset, 1.18)
          .add(_vCamLift);

        desiredDistance = null;
        hasCameraGoal = true;
        requestRender();
      };

      // Click, Hover & Double-Click Raycasting on Layer 1
      let downX = 0;
      let downY = 0;
      let isPointerDown = false;
      let lastHoverCheck = 0;
      let hoveredProxy: THREE.Object3D | null = null;
      const domEl = renderer.domElement;

      const clearHoveredProxy = () => {
        if (hoveredProxy) {
          const prevMesh = hoveredProxy.userData.orbMesh as THREE.Mesh | undefined;
          const prevBase = hoveredProxy.userData.baseEmissive as number | undefined;
          if (prevMesh) {
            const prevMat = prevMesh.material;
            if (prevMat instanceof THREE.ShaderMaterial && prevMat.uniforms.uHoverBoost) {
              prevMat.uniforms.uHoverBoost.value = 0.0;
            } else if (prevBase !== undefined) {
              (prevMat as THREE.MeshPhysicalMaterial).emissiveIntensity = prevBase;
            }
          }
          hoveredProxy = null;
          hoveredPlanetKey = null;
          hoveredAspectId = null;
          hoveredTargetState = null;
          requestRender();
        } else if (
          hoveredPlanetKey !== null ||
          hoveredAspectId !== null ||
          hoveredTargetState !== null
        ) {
          hoveredPlanetKey = null;
          hoveredAspectId = null;
          hoveredTargetState = null;
          requestRender();
        }
        domEl.style.cursor = isPointerDown ? 'grabbing' : 'grab';
        onHoverRef.current?.(null);
        onHoverTargetRef.current?.(null);
      };

      const activePointerIds = new Set<number>();
      let wasMultiTouch = false;

      // Prioritize planet orbs when larger invisible line/arc proxies overlap nearby
      const pickBestHit = (hits: THREE.Intersection[]) => {
        if (hits.length === 0) return null;
        const first = hits[0];
        if (!first.object.userData.planetNode) {
          const nearPlanet = hits.find(
            (h) => Boolean(h.object.userData.planetNode) && h.distance <= first.distance + 0.42
          );
          if (nearPlanet) return nearPlanet;
        }
        return first;
      };

      const onPointerDown = (e: PointerEvent) => {
        activePointerIds.add(e.pointerId);
        if (activePointerIds.size > 1) {
          wasMultiTouch = true;
        } else {
          downX = e.clientX;
          downY = e.clientY;
        }
        isPointerDown = true;
        clearHoveredProxy();
        domEl.style.cursor = 'grabbing';
      };

      const onPointerMove = (e: PointerEvent) => {
        if (isPointerDown || e.pointerType === 'touch' || activePointerIds.size > 1) return;
        const now = performance.now();
        if (now - lastHoverCheck < 45) return;
        lastHoverCheck = now;
        const rect = domEl.getBoundingClientRect();
        _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_mouse, camera);
        const hits = raycaster.intersectObjects(pickables, false);
        const bestHit = pickBestHit(hits);
        if (bestHit) {
          const hitObj = bestHit.object;
          const pNode = hitObj.userData.planetNode as ObservatoryPlanetNode | undefined;
          const hTarget = hitObj.userData.hoverTarget as Hovered3DTarget | undefined;
          const worldPos = hitObj.userData.worldPos as THREE.Vector3 | undefined;

          if (hoveredProxy !== hitObj) {
            if (hoveredProxy) {
              const prevMesh = hoveredProxy.userData.orbMesh as THREE.Mesh | undefined;
              const prevBase = hoveredProxy.userData.baseEmissive as number | undefined;
              if (prevMesh) {
                const prevMat = prevMesh.material;
                if (prevMat instanceof THREE.ShaderMaterial && prevMat.uniforms.uHoverBoost) {
                  prevMat.uniforms.uHoverBoost.value = 0.0;
                } else if (prevBase !== undefined) {
                  (prevMat as THREE.MeshPhysicalMaterial).emissiveIntensity = prevBase;
                }
              }
            }
            hoveredProxy = hitObj;
            hoveredPlanetKey =
              pNode?.key ?? (hTarget?.kind === 'orbital-arc' ? hTarget.arc.planetKey : null);
            hoveredAspectId = hTarget?.kind === 'aspect' ? hTarget.aspect.id : null;
            hoveredTargetState = pNode ? { kind: 'planet', node: pNode } : (hTarget ?? null);

            const nextMesh = hitObj.userData.orbMesh as THREE.Mesh | undefined;
            if (nextMesh) {
              const nextMat = nextMesh.material;
              if (nextMat instanceof THREE.ShaderMaterial && nextMat.uniforms.uHoverBoost) {
                nextMat.uniforms.uHoverBoost.value = 1.0;
              } else {
                (nextMat as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.72;
              }
            }
            requestRender();
          }

          domEl.style.cursor = 'pointer';
          let sx = e.clientX - rect.left;
          let sy = e.clientY - rect.top;
          if (worldPos && (!hTarget || hTarget.kind === 'planet')) {
            _projVec.copy(worldPos).project(camera);
            if (_projVec.z < 1) {
              sx = ((_projVec.x + 1) / 2) * rect.width;
              sy = ((-_projVec.y + 1) / 2) * rect.height;
            }
          }

          if (pNode) {
            onHoverRef.current?.({ node: pNode, x: sx, y: sy });
            onHoverTargetRef.current?.({ target: { kind: 'planet', node: pNode }, x: sx, y: sy });
          } else if (hTarget) {
            onHoverRef.current?.(null);
            onHoverTargetRef.current?.({ target: hTarget, x: sx, y: sy });
          }
        } else if (hoveredProxy !== null) {
          clearHoveredProxy();
        }
      };

      const onPointerLeave = () => {
        if (activePointerIds.size === 0) {
          isPointerDown = false;
        }
        clearHoveredProxy();
      };

      const onPointerCancel = (e: PointerEvent) => {
        activePointerIds.delete(e.pointerId);
        if (activePointerIds.size === 0) {
          isPointerDown = false;
          wasMultiTouch = false;
        }
        clearHoveredProxy();
      };

      const onPointerUp = (e: PointerEvent) => {
        activePointerIds.delete(e.pointerId);
        const hadMultiTouch = wasMultiTouch;
        if (activePointerIds.size === 0) {
          isPointerDown = false;
          wasMultiTouch = false;
        }
        domEl.style.cursor = 'grab';
        if (hadMultiTouch) return;
        const maxTapMove = e.pointerType === 'touch' ? 18 : 7;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > maxTapMove) return;
        const rect = domEl.getBoundingClientRect();
        _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_mouse, camera);
        const hits = raycaster.intersectObjects(pickables, false);
        const bestHit = pickBestHit(hits);
        if (bestHit) {
          const hitObj = bestHit.object;
          const hTarget = hitObj.userData.hoverTarget as Hovered3DTarget | undefined;
          const pNode = hitObj.userData.planetNode as ObservatoryPlanetNode | undefined;

          if (e.shiftKey && onPinCompareRef.current) {
            if (hTarget?.kind === 'nakshatra') {
              onPinCompareRef.current({ kind: 'nakshatra', nakIndex: hTarget.nakIndex });
              return;
            }
            if (pNode) {
              onPinCompareRef.current({
                kind: 'planet',
                planetKey: pNode.key,
                layer: pNode.layer,
              });
              return;
            }
            if (hTarget?.kind === 'orbital-arc') {
              onPinCompareRef.current({ kind: 'planet', planetKey: hTarget.arc.planetKey });
              return;
            }
          }

          if (hTarget?.kind === 'aspect') {
            onSelectAspectRef.current?.(hTarget.aspect);
            actionsRef.current.focusAspect(hTarget.aspect.id);
            return;
          }
          if (hTarget?.kind === 'nakshatra') {
            onSelectNakRef.current?.(hTarget.nakIndex);
            actionsRef.current.focusNakshatra(hTarget.nakIndex);
            return;
          }
          if (hTarget?.kind === 'orbital-arc') {
            onSelectRef.current(hTarget.arc.planetKey);
            return;
          }
          const pKey = hitObj.userData.planetKey as PlanetKey | undefined;
          if (pKey) {
            onSelectRef.current(pKey);
          }
        }
      };

      const onDoubleClick = (e: MouseEvent) => {
        const rect = domEl.getBoundingClientRect();
        _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_mouse, camera);
        const hits = raycaster.intersectObjects(pickables, false);
        const bestHit = pickBestHit(hits);
        if (bestHit) {
          const hitObj = bestHit.object;
          const hTarget = hitObj.userData.hoverTarget as Hovered3DTarget | undefined;
          if (hTarget?.kind === 'nakshatra') {
            onSelectNakRef.current?.(hTarget.nakIndex);
            actionsRef.current.focusNakshatra(hTarget.nakIndex);
            return;
          }
          if (hTarget?.kind === 'aspect') {
            onSelectAspectRef.current?.(hTarget.aspect);
            actionsRef.current.focusAspect(hTarget.aspect.id);
            return;
          }
          const pKey = hitObj.userData.planetKey as PlanetKey | undefined;
          if (pKey) {
            onSelectRef.current(pKey);
            triggerFocusPlanet(pKey);
            return;
          }
        }
        controls.minDistance = 0.65;
        controls.maxPolarAngle = Math.PI * 0.56;
        _goalTarget.set(0, 0, 0);
        _goalCamPos.copy(DEFAULT_CAM_POS);
        desiredDistance = null;
        hasCameraGoal = true;
        requestRender();
      };

      domEl.addEventListener('pointerdown', onPointerDown);
      domEl.addEventListener('pointermove', onPointerMove);
      domEl.addEventListener('pointerup', onPointerUp);
      domEl.addEventListener('pointercancel', onPointerCancel);
      domEl.addEventListener('pointerleave', onPointerLeave);
      domEl.addEventListener('dblclick', onDoubleClick);

      // Wire external imperative camera controls & reactive updates
      actionsRef.current = {
        setPhoneView: (view: ModelView | null, near = false) => {
          if (!view) {
            if (!phoneOn) return;
            phoneOn = false;
            controls.enabled = true;
            pedestalRig.root.visible = true;
            camera.up.set(0, 1, 0);
            // ध्रुव के पास उलझे नहीं: वापस तय कोण पर
            camera.position.copy(DEFAULT_CAM_POS);
            controls.target.set(0, -0.1, 0);
            desiredDistance = null;
            hasCameraGoal = false;
            requestRender();
            return;
          }
          phoneDirGoal.set(view.dir[0], view.dir[1], view.dir[2]).normalize();
          phoneUpGoal.set(view.up[0], view.up[1], view.up[2]).normalize();
          phoneDistGoal = near ? 2.15 : 2.9;
          if (!phoneOn) {
            phoneOn = true;
            controls.enabled = false;
            // नीचे का पीतल का स्टैंड नज़र न रोके
            pedestalRig.root.visible = false;
            hasCameraGoal = false;
            desiredDistance = null;
            phoneDir.copy(camera.position).normalize();
            phoneUp.set(0, 1, 0);
            phoneDist = 3.6;
          }
          requestRender();
        },
        zoomIn: () => {
          hasCameraGoal = false;
          const cur = camera.position.distanceTo(controls.target);
          desiredDistance = Math.max(controls.minDistance, cur * 0.78);
          requestRender();
        },
        zoomOut: () => {
          hasCameraGoal = false;
          const cur = camera.position.distanceTo(controls.target);
          desiredDistance = Math.min(controls.maxDistance, cur * 1.28);
          requestRender();
        },
        resetOrbit: () => {
          desiredDistance = null;
          controls.minDistance = 0.65;
          controls.maxPolarAngle = Math.PI * 0.56;
          _goalTarget.set(0, -0.1, 0);
          _goalCamPos.copy(DEFAULT_CAM_POS);
          hasCameraGoal = true;
          requestRender();
        },
        focusPlanet: (key?: PlanetKey) => {
          controls.minDistance = 0.65;
          controls.maxPolarAngle = Math.PI * 0.56;
          triggerFocusPlanet(key);
        },
        focusAspect: (aspectId: string) => {
          const rec = aspectRecords.find((r) => r.asp.id === aspectId);
          if (!rec) return;
          desiredDistance = null;
          controls.minDistance = 0.65;
          controls.maxPolarAngle = Math.PI * 0.58;
          _goalTarget.addVectors(rec.pA, rec.pB).multiplyScalar(0.5);
          _vOffset.copy(_goalTarget);
          _vOffset.y = 0;
          if (_vOffset.lengthSq() < 0.01) {
            _vOffset.set(0.75, 0, 0.75);
          }
          _vOffset.normalize();
          const dist = THREE.MathUtils.clamp(1.65 + rec.pA.distanceTo(rec.pB) * 0.55, 1.9, 3.6);
          _goalCamPos
            .copy(_goalTarget)
            .addScaledVector(_vOffset, dist);
          _goalCamPos.y += dist * 0.42;
          hasCameraGoal = true;
          requestRender();
        },
        focusLongitude: (deg: number, distance = 2.45) => {
          desiredDistance = null;
          controls.minDistance = 0.65;
          controls.maxPolarAngle = Math.PI * 0.56;
          const rad = (deg * Math.PI) / 180;
          _goalTarget.set(Math.cos(rad) * 1.15, 0, Math.sin(rad) * 1.15);
          _goalCamPos.set(
            Math.cos(rad) * (1.15 + distance * 0.85),
            0.92,
            Math.sin(rad) * (1.15 + distance * 0.85)
          );
          hasCameraGoal = true;
          requestRender();
        },
        focusMoonNakshatra: () => {
          desiredDistance = null;
          controls.minDistance = 0.45;
          controls.maxPolarAngle = Math.PI * 0.65;
          const liveMoonPos =
            currentNodePositions.get('transit-moon') ??
            currentNodePositions.get('natal-moon');
          const curPlacement = stateRef.current.moonNakshatraPlacement;
          if (liveMoonPos && liveMoonPos.lengthSq() > 0.001) {
            _vDir.copy(liveMoonPos).normalize();
          } else if (curPlacement) {
            sphLonLatToVec3(
              curPlacement.moonSiderealLon,
              curPlacement.moonLatDeg * 2.2,
              1.0,
              _vDir
            ).normalize();
          } else {
            _vDir.set(1, 0, 0);
          }
          _goalTarget.copy(_vDir).multiplyScalar(1.52);
          _vOffset.set(-_vDir.z, 0, _vDir.x);
          if (_vOffset.lengthSq() < 0.001) _vOffset.set(0, 0, 1);
          _vOffset.normalize();
          _goalCamPos
            .copy(_vDir)
            .multiplyScalar(0.14)
            .addScaledVector(_vOffset, 0.48);
          _goalCamPos.y = Math.max(0.28, _vDir.y * 0.25 + 0.44);
          hasCameraGoal = true;
          requestRender();
        },
        focusNakshatra: (nakIndex: number) => {
          desiredDistance = null;
          controls.minDistance = 0.4;
          controls.maxPolarAngle = Math.PI * 0.68;
          const midLon = (nakIndex + 0.5) * (360 / 27);
          const ast = stateRef.current.nakshatraAsterisms?.[nakIndex];
          const baseLat = ast ? THREE.MathUtils.clamp(ast.baseLat * 0.5, -24, 24) : 0;
          sphLonLatToVec3(midLon, baseLat, 1.0, _vDir).normalize();
          _goalTarget.copy(_vDir).multiplyScalar(1.68);
          _vOffset.set(-_vDir.z, 0, _vDir.x);
          if (_vOffset.lengthSq() < 0.001) _vOffset.set(0, 0, 1);
          _vOffset.normalize();
          _goalCamPos
            .copy(_vDir)
            .multiplyScalar(-0.14)
            .addScaledVector(_vOffset, 0.44);
          _goalCamPos.y = Math.max(0.22, _vDir.y * 0.25 + 0.36);
          hasCameraGoal = true;
          requestRender();
        },
        setViewPreset: (preset: ArmillaryViewPreset) => {
          desiredDistance = null;
          if (preset === 'terrace') {
            controls.minDistance = 0.25;
            controls.maxPolarAngle = Math.PI * 0.72;
            const aimDeg = stateRef.current.lagnaLon ?? 45;
            const rad = (aimDeg * Math.PI) / 180;
            _goalCamPos.set(0, -0.32, 0.06);
            _goalTarget.set(Math.cos(rad) * 1.55, 0.44, Math.sin(rad) * 1.55);
          } else {
            controls.minDistance = 0.65;
            controls.maxPolarAngle = Math.PI * 0.56;
            if (preset === 'ecliptic-top') {
              _goalTarget.set(0, 0, 0);
              _goalCamPos.set(0.01, 4.95, 0.36);
            } else if (preset === 'horizon') {
              _goalTarget.set(0, -0.1, 0);
              _goalCamPos.set(3.95, 0.42, 2.25);
            } else if (preset === 'yantra') {
              _goalTarget.set(0, -1.05, 0);
              _goalCamPos.set(1.85, -0.35, 2.15);
            } else {
              _goalTarget.set(0, -0.1, 0);
              _goalCamPos.copy(DEFAULT_CAM_POS);
            }
          }
          hasCameraGoal = true;
          requestRender();
        },
        replayDrishtiArcs: (focusKey?: PlanetKey) => {
          if (aspectRecords.length === 0) return;
          const matching = aspectRecords
            .filter((rec) => !focusKey || rec.asp.fromKey === focusKey || rec.asp.toKey === focusKey)
            .sort((a, b) => b.balaScore - a.balaScore);
          const targetList = matching.length > 0 ? matching : [...aspectRecords].sort((a, b) => b.balaScore - a.balaScore);
          const targetIds = new Set(targetList.map((r) => r.asp.id));
          aspectRecords.forEach((rec) => {
            if (targetIds.has(rec.asp.id)) {
              const orderIdx = targetList.findIndex((r) => r.asp.id === rec.asp.id);
              rec.drawProgress = 0.0;
              rec.drawDelay = Math.min(0.45, Math.max(0, orderIdx) * 0.06);
              rec.ribbonMat.uniforms.uDrawProgress.value = 0.0;
              if (rec.dirMarker) {
                rec.dirMarker.visible = false;
              }
            }
          });
          updateDynamicAspectBeams(0, false);
          requestRender();
        },
        captureSnapshot: (caption: SnapshotCaptionData) => {
          // Render immediately right before capture so WebGL drawing buffer is populated cleanly
          renderer.render(scene, camera);
          return composeObservatorySnapshotPNG(renderer.domElement, caption);
        },
      };

      rebuildDynamicRef.current = () => {
        hoveredProxy = null;
        hoveredPlanetKey = null;
        hoveredAspectId = null;
        hoveredTargetState = null;
        onHoverRef.current?.(null);
        onHoverTargetRef.current?.(null);
        buildDynamicEntities();
        requestRender();
      };

      updateThemeRef.current = (dark: boolean) => {
        hoveredProxy = null;
        hoveredPlanetKey = null;
        hoveredAspectId = null;
        hoveredTargetState = null;
        onHoverRef.current?.(null);
        onHoverTargetRef.current?.(null);
        applyThemePalette(dark);
        buildDynamicEntities();
        requestRender();
      };

      updateAutoRotateRef.current = (rotate: boolean) => {
        controls.autoRotate = !isSoftwareGl && !stateRef.current.ecoMode && rotate;
        requestRender();
      };

      updateExplodeRef.current = () => {
        requestRender();
      };

      updateEcoModeRef.current = (eco: boolean) => {
        const rect = container.getBoundingClientRect();
        const isNarrow = rect.width < 640;
        activeDpr =
          eco || isSoftwareGl
            ? 1
            : Math.min(window.devicePixelRatio || 1, isNarrow ? 1.5 : 2);
        slowFrameStreak = 0;
        renderer.setPixelRatio(activeDpr);
        renderer.setSize(
          Math.max(260, Math.floor(rect.width)),
          Math.max(260, Math.floor(rect.height)),
          false
        );
        pedestalRig.starfield.visible = !eco;
        controls.autoRotate = !isSoftwareGl && !eco && stateRef.current.autoRotate;
        requestRender();
      };

      updateMoonPhaseRef.current = (phaseDeg?: number) => {
        let deg = phaseDeg;
        if (typeof deg !== 'number' || !Number.isFinite(deg)) {
          const pNodes = stateRef.current.primaryNodes;
          const oNodes = stateRef.current.overlayNodes;
          const sunN =
            pNodes.find((x) => x.key === 'sun') ?? oNodes.find((x) => x.key === 'sun');
          const moonN =
            pNodes.find((x) => x.key === 'moon') ?? oNodes.find((x) => x.key === 'moon');
          deg =
            sunN && moonN
              ? (((moonN.siderealLon - sunN.siderealLon) % 360) + 360) % 360
              : 180;
        }
        const rad = (deg * Math.PI) / 180;
        for (let i = 0; i < moonShaderMaterials.length; i++) {
          const u = moonShaderMaterials[i].uniforms.uPhaseAngleRad;
          if (u) u.value = rad;
        }
        requestRender();
      };

      updateSelectedAspectRef.current = () => {
        updateDynamicAspectBeams(0, false);
        requestRender();
      };

      // Responsive ResizeObserver
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || disposed) return;
        const rw = Math.max(260, Math.floor(entry.contentRect.width));
        const rh = Math.max(260, Math.floor(entry.contentRect.height));
        camera.fov = rw < 640 ? 46 : 42;
        camera.aspect = rw / rh;
        camera.updateProjectionMatrix();
        renderer.setSize(rw, rh, false);
        requestRender();
      });
      ro.observe(container);

      requestRender();

      return () => {
        disposed = true;
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        ro.disconnect();
        domEl.removeEventListener('pointerdown', onPointerDown);
        domEl.removeEventListener('pointermove', onPointerMove);
        domEl.removeEventListener('pointerup', onPointerUp);
        domEl.removeEventListener('pointercancel', onPointerCancel);
        domEl.removeEventListener('pointerleave', onPointerLeave);
        domEl.removeEventListener('dblclick', onDoubleClick);
        controls.dispose();
        disposeObject3DTree(scene);
        sharedTextures.dispose();
        solidBeamTex.dispose();
        dashedBeamTex.dispose();
        radialGlowTex.dispose();
        moonSurfaceTex.dispose();
        retroBadgeLightTex.dispose();
        retroBadgeDarkTex.dispose();
        retroBadgeEnLightTex.dispose();
        retroBadgeEnDarkTex.dispose();
        envTexture.dispose();
        renderer.dispose();
        if (domEl.parentNode === container) {
          container.removeChild(domEl);
        }
      };
    }, []);

    useEffect(() => {
      updateThemeRef.current(isDark);
    }, [isDark, isEn]);

    useEffect(() => {
      rebuildDynamicRef.current();
    }, [
      primaryNodes,
      overlayNodes,
      aspects,
      orbitalArcs,
      showOrbitalArcs,
      mode,
      selectedPlanetKey,
      pinnedCompareTarget,
      natalLagnaRashiIndex,
      activeAspects,
      drishti,
      calm,
      viewSpace,
      perspectiveFrame,
      showNakshatraBelt,
      showNakshatraSphere,
      selectedExploreNakIndex,
      showSavOverlay,
      showNodalPlane,
      showYogas,
      selectedYogaId,
      showYogataras,
      showMuhuratArc,
      showSadeSatiZones,
      showMoonTithiTrail,
      showPrecessionSayana,
      precessionYears,
      showEclipseCones,
      showBhavaChalit,
      showDigbalaPushkara,
      ecoMode,
      telemetryByPlanet,
      savHouses,
      dashaHighlight,
      grahanStatus,
      twilightPhase,
      lagnaLon,
      lagnaLabel,
      sunSiderealLon,
      ayanamsaDeg,
      heliocentricSnapshot,
      yogaConstellations,
      solarSkyData,
      yogataras,
      sadeSatiZones,
      moonNakshatraPlacement,
      nakshatraAsterisms,
      nakshatraProfiles,
      moonTithiTrail,
      bhavaCusps,
      chalitShiftedPlanets,
      digbalaPushkara,
    ]);

    useEffect(() => {
      updateAutoRotateRef.current(autoRotate);
    }, [autoRotate]);

    useEffect(() => {
      updateEcoModeRef.current(ecoMode);
    }, [ecoMode]);

    useEffect(() => {
      updateMoonPhaseRef.current(moonPhaseAngle);
    }, [moonPhaseAngle]);

    useEffect(() => {
      updateExplodeRef.current();
    }, [explodedFactor]);

    useEffect(() => {
      updateSelectedAspectRef.current();
    }, [selectedAspectId]);

    useEffect(() => {
      if (focusRequest) {
        actionsRef.current.focusPlanet(focusRequest.key);
      }
    }, [focusRequest]);

    return <div ref={mountRef} className="absolute inset-0 w-full h-full touch-none select-none cursor-grab active:cursor-grabbing" />;
  }
);

CelestialArmillaryWebGL.displayName = 'CelestialArmillaryWebGL';
