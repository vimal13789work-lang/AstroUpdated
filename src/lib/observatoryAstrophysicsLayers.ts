import * as THREE from 'three';
import {
  NAKSHATRA_NAMES_EN,
  NakshatraConstellationPattern,
  ObservatoryGrahanStatus,
  ObservatoryMoonNakshatraPlacement,
  ObservatoryNakshatraProfile,
  ObservatoryPlanetNode,
  ObservatorySadeSatiZones,
  ObservatorySavHouseItem,
  ObservatorySolarSkyData,
  ObservatoryYogaConstellation,
  SolarTwilightPhase,
  YogataraStarPoint,
} from './observatory3d';
import {
  HeliocentricBodySnapshot,
  NAKSHATRA_NAMES_HI,
  PlanetKey,
} from './vedicKundali';

const DEG2RAD = Math.PI / 180;

export function horizonAltAzToVec3(
  altDeg: number,
  azDeg: number,
  radius: number,
  out: THREE.Vector3
): THREE.Vector3 {
  const alt = altDeg * DEG2RAD;
  const az = azDeg * DEG2RAD;
  const horiz = radius * Math.cos(alt);
  out.set(horiz * Math.sin(az), radius * Math.sin(alt), -horiz * Math.cos(az));
  return out;
}

export function createNakshatraBeltTexture(
  isDark: boolean,
  activeNakshatraIndex: number,
  maxAniso: number
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle annular belt background (r = 398..486 in 1024px canvas)
  ctx.beginPath();
  ctx.arc(cx, cy, 488, 0, Math.PI * 2);
  ctx.arc(cx, cy, 398, 0, Math.PI * 2, true);
  ctx.fillStyle = isDark ? 'rgba(22, 26, 26, 0.36)' : 'rgba(244, 234, 216, 0.42)';
  ctx.fill();

  const sectorDeg = 360 / 27;

  // Highlight active Nakshatra sector (13°20')
  if (activeNakshatraIndex >= 0 && activeNakshatraIndex < 27) {
    const startRad = activeNakshatraIndex * sectorDeg * DEG2RAD;
    const endRad = (activeNakshatraIndex + 1) * sectorDeg * DEG2RAD;
    ctx.beginPath();
    ctx.arc(cx, cy, 488, startRad, endRad);
    ctx.arc(cx, cy, 398, endRad, startRad, true);
    ctx.closePath();
    ctx.fillStyle = isDark
      ? 'rgba(251, 191, 36, 0.24)'
      : 'rgba(180, 83, 9, 0.18)';
    ctx.fill();
  }

  // Subtle Abhijit Nakshatra sacred sliver (276.67° .. 280.89°)
  ctx.beginPath();
  ctx.arc(cx, cy, 488, 276.67 * DEG2RAD, 280.89 * DEG2RAD);
  ctx.arc(cx, cy, 458, 280.89 * DEG2RAD, 276.67 * DEG2RAD, true);
  ctx.closePath();
  ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.28)' : 'rgba(14, 116, 144, 0.22)';
  ctx.fill();

  // 108 Pada ticks & 27 Nakshatra divider spokes
  for (let i = 0; i < 108; i++) {
    const rad = ((i * 360) / 108) * DEG2RAD;
    const isNakStart = i % 4 === 0;
    const nakIdx = Math.floor(i / 4);
    const isActiveBoundary =
      isNakStart &&
      (nakIdx === activeNakshatraIndex ||
        nakIdx === (activeNakshatraIndex + 1) % 27);
    const rIn = isNakStart ? 398 : 464;
    const rOut = 488;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * rIn, cy + Math.sin(rad) * rIn);
    ctx.lineTo(cx + Math.cos(rad) * rOut, cy + Math.sin(rad) * rOut);
    ctx.strokeStyle = isActiveBoundary
      ? isDark
        ? 'rgba(253, 224, 71, 0.95)'
        : 'rgba(180, 83, 9, 0.92)'
      : isNakStart
        ? isDark
          ? 'rgba(251, 191, 36, 0.42)'
          : 'rgba(146, 64, 14, 0.36)'
        : isDark
          ? 'rgba(143, 211, 204, 0.2)'
          : 'rgba(0, 69, 65, 0.18)';
    ctx.lineWidth = isActiveBoundary ? 3.0 : isNakStart ? 1.8 : 0.9;
    ctx.stroke();
  }

  // Outer perimeter ring
  ctx.beginPath();
  ctx.arc(cx, cy, 488, 0, Math.PI * 2);
  ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.36)' : 'rgba(146, 64, 14, 0.32)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

const MAX_LABEL_TEXTURE_CACHE = 160;
const labelTextureCache = new Map<string, THREE.CanvasTexture>();

export function getObservatoryLabelCacheSize(): number {
  return labelTextureCache.size;
}

export function clearObservatoryLabelTextureCache(): void {
  labelTextureCache.forEach((tex) => tex.dispose());
  labelTextureCache.clear();
}

function makeSmallLabelTexture(
  text: string,
  textColor: string,
  bgColor: string | null,
  borderColor: string | null,
  fontSize: number,
  maxAniso: number
): THREE.CanvasTexture {
  const key = `${text}|${textColor}|${bgColor ?? ''}|${borderColor ?? ''}|${fontSize}|${maxAniso}`;
  const hit = labelTextureCache.get(key);
  if (hit) {
    // Refresh LRU recency
    labelTextureCache.delete(key);
    labelTextureCache.set(key, hit);
    return hit;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  const font = `600 ${fontSize}px "Plus Jakarta Sans", "Anek Devanagari Variable", monospace`;
  ctx.font = font;
  if (bgColor) {
    const w = Math.min(238, Math.max(64, ctx.measureText(text).width + 24));
    const x = (256 - w) / 2;
    ctx.beginPath();
    ctx.roundRect(x, 12, w, 40, 8);
    ctx.fillStyle = bgColor;
    ctx.fill();
    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  ctx.font = font;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;

  if (labelTextureCache.size >= MAX_LABEL_TEXTURE_CACHE) {
    const oldestKey = labelTextureCache.keys().next().value;
    if (oldestKey) {
      const evicted = labelTextureCache.get(oldestKey);
      labelTextureCache.delete(oldestKey);
      evicted?.dispose();
    }
  }
  labelTextureCache.set(key, tex);
  return tex;
}

export function buildNakshatraBeltGroup(options: {
  isDark: boolean;
  isEn: boolean;
  activeNakshatraIndex: number;
  maxAniso: number;
}): THREE.Group {
  const { isDark, isEn, activeNakshatraIndex, maxAniso } = options;
  const group = new THREE.Group();

  const dialTex = createNakshatraBeltTexture(isDark, activeNakshatraIndex, maxAniso);
  const dialMat = new THREE.MeshBasicMaterial({
    map: dialTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const beltMesh = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.9, 108), dialMat);
  beltMesh.rotation.x = -Math.PI / 2;
  beltMesh.position.y = -0.012;
  group.add(beltMesh);

  // Selected Nakshatra glowing golden rim arc
  if (activeNakshatraIndex >= 0 && activeNakshatraIndex < 27) {
    const sectorRad = (Math.PI * 2) / 27;
    const startRad = activeNakshatraIndex * sectorRad;
    const arcPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const a = startRad + (s / 12) * sectorRad;
      arcPts.push(new THREE.Vector3(Math.cos(a) * 1.905, 0.004, Math.sin(a) * 1.905));
    }
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts);
    const arcLine = new THREE.Line(
      arcGeo,
      new THREE.LineBasicMaterial({
        color: isDark ? 0xfbbf24 : 0xb45309,
        transparent: true,
        opacity: 0.95,
      })
    );
    group.add(arcLine);

    const midRad = startRad + sectorRad * 0.5;
    const name = isEn
      ? NAKSHATRA_NAMES_EN[activeNakshatraIndex]
      : NAKSHATRA_NAMES_HI[activeNakshatraIndex];
    const tex = makeSmallLabelTexture(
      `✦ ${name}`,
      isDark ? '#FDE68A' : '#78350F',
      isDark ? 'rgba(30, 24, 16, 0.88)' : 'rgba(255, 251, 235, 0.92)',
      isDark ? 'rgba(251, 191, 36, 0.7)' : 'rgba(180, 83, 9, 0.65)',
      20,
      maxAniso
    );
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    spr.position.set(Math.cos(midRad) * 2.02, 0.05, Math.sin(midRad) * 2.02);
    spr.scale.set(0.56, 0.14, 1);
    group.add(spr);
  }

  return group;
}

export function buildSavElevationGroup(options: {
  savHouses: ObservatorySavHouseItem[];
  isDark: boolean;
  maxAniso: number;
}): THREE.Group {
  const { savHouses, isDark, maxAniso } = options;
  const group = new THREE.Group();

  savHouses.forEach((h) => {
    const startDeg = h.rashiIndex * 30 + 2;
    const endDeg = h.rashiIndex * 30 + 28;
    const midDeg = h.rashiIndex * 30 + 15;
    const normStrength = Math.max(0.15, Math.min(1, (h.savBindus - 16) / 26));
    const pillarH = 0.03 + normStrength * 0.19;

    const hexColor =
      h.tier === 'strong'
        ? isDark
          ? 0x10b981
          : 0x059669
        : h.tier === 'effort'
          ? isDark
            ? 0xf59e0b
            : 0xd97706
          : isDark
            ? 0x5eead4
            : 0x0f766e;

    // Extrude a curved 26-degree house pillar bar around r = 1.56..1.65
    const shape = new THREE.Shape();
    const steps = 10;
    const rIn = 1.55;
    const rOut = 1.63;
    for (let i = 0; i <= steps; i++) {
      const a = (startDeg + (i / steps) * (endDeg - startDeg)) * DEG2RAD;
      const x = Math.cos(a) * rOut;
      const y = -Math.sin(a) * rOut;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    for (let i = steps; i >= 0; i--) {
      const a = (startDeg + (i / steps) * (endDeg - startDeg)) * DEG2RAD;
      shape.lineTo(Math.cos(a) * rIn, -Math.sin(a) * rIn);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: pillarH,
      bevelEnabled: false,
    });
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshStandardMaterial({
      color: hexColor,
      emissive: hexColor,
      emissiveIntensity: h.tier === 'strong' ? 0.25 : 0.1,
      roughness: 0.35,
      metalness: 0.25,
      transparent: true,
      opacity: h.tier === 'strong' ? 0.78 : h.tier === 'effort' ? 0.62 : 0.44,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.005;
    group.add(mesh);

    // Compact numeric SAV bindu label perched above the elevated bar
    const midRad = midDeg * DEG2RAD;
    const tex = makeSmallLabelTexture(
      `${h.savBindus}`,
      isDark ? '#F8FAFC' : '#1E293B',
      isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.85)',
      h.tier === 'strong'
        ? '#10B981'
        : h.tier === 'effort'
          ? '#F59E0B'
          : '#0D9488',
      22,
      maxAniso
    );
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    spr.position.set(Math.cos(midRad) * 1.6, pillarH + 0.065, Math.sin(midRad) * 1.6);
    spr.scale.set(0.28, 0.075, 1);
    group.add(spr);
  });

  return group;
}

export function buildNodalAxisPlaneGroup(options: {
  grahanStatus: ObservatoryGrahanStatus;
  isDark: boolean;
}): THREE.Group {
  const { grahanStatus, isDark } = options;
  const group = new THREE.Group();

  const rahuRad = grahanStatus.rahuLon * DEG2RAD;
  const ketuRad = grahanStatus.ketuLon * DEG2RAD;

  // 5.14° Inclined Lunar Orbital Plane aligned to Rahu–Ketu nodal line
  const nodalOrbitGroup = new THREE.Group();
  nodalOrbitGroup.rotation.y = -rahuRad;

  const tiltPlane = new THREE.Mesh(
    new THREE.TorusGeometry(1.32, 0.007, 10, 96),
    new THREE.MeshBasicMaterial({
      color: grahanStatus.hasEclipseWindow
        ? 0xf43f5e
        : isDark
          ? 0xc084fc
          : 0x7e22ce,
      transparent: true,
      opacity: grahanStatus.hasEclipseWindow ? 0.88 : 0.56,
    })
  );
  // 5.14° lunar orbital inclination around the Rahu–Ketu X axis
  tiltPlane.rotation.x = Math.PI / 2 + 5.14 * DEG2RAD;
  nodalOrbitGroup.add(tiltPlane);
  group.add(nodalOrbitGroup);

  // Direct Nodal Axis Cord linking Rahu <-> Ketu across origin
  const pRahu = new THREE.Vector3(Math.cos(rahuRad) * 1.32, 0, Math.sin(rahuRad) * 1.32);
  const pKetu = new THREE.Vector3(Math.cos(ketuRad) * 1.32, 0, Math.sin(ketuRad) * 1.32);
  const axisGeo = new THREE.BufferGeometry().setFromPoints([pRahu, pKetu]);
  const axisLine = new THREE.Line(
    axisGeo,
    new THREE.LineDashedMaterial({
      color: isDark ? 0xe879f9 : 0x9333ea,
      dashSize: 0.06,
      gapSize: 0.04,
      transparent: true,
      opacity: 0.65,
    })
  );
  axisLine.computeLineDistances();
  group.add(axisLine);

  // Subtle Umbra Shadow Cone during active Grahan proximity window
  if (grahanStatus.hasEclipseWindow || grahanStatus.kind === 'nodal-close') {
    const targetRad =
      grahanStatus.sunNodeDistDeg <= grahanStatus.moonNodeDistDeg ? rahuRad : ketuRad;
    const coneMat = new THREE.MeshBasicMaterial({
      color: grahanStatus.hasEclipseWindow ? 0xe11d48 : 0xa855f7,
      transparent: true,
      opacity: grahanStatus.hasEclipseWindow ? 0.18 : 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.35, 24, 1, true), coneMat);
    cone.position.set(Math.cos(targetRad) * 0.68, 0, Math.sin(targetRad) * 0.68);
    cone.rotation.z = Math.PI / 2;
    cone.rotation.y = -targetRad;
    group.add(cone);
  }

  return group;
}

const TWILIGHT_DOME_PALETTE: Record<
  SolarTwilightPhase,
  { zenithHex: number; horizonHex: number; opacity: number }
> = {
  brahma: { zenithHex: 0x0f172a, horizonHex: 0x4c1d95, opacity: 0.34 },
  sunrise: { zenithHex: 0x1e3a8a, horizonHex: 0xf59e0b, opacity: 0.28 },
  day: { zenithHex: 0x0284c7, horizonHex: 0xbae6fd, opacity: 0.14 },
  sandhya: { zenithHex: 0x312e81, horizonHex: 0xea580c, opacity: 0.3 },
  night: { zenithHex: 0x020617, horizonHex: 0x1e293b, opacity: 0.36 },
};

export function buildHorizonDomeGroup(options: {
  isDark: boolean;
  isEn: boolean;
  twilightPhase: SolarTwilightPhase;
  maxAniso: number;
}): THREE.Group {
  const { isDark, isEn, twilightPhase, maxAniso } = options;
  const group = new THREE.Group();

  // Horizon Ring & 30° / 60° Altitude Dome Circles
  const horizonRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.015, 10, 96),
    new THREE.MeshBasicMaterial({
      color: isDark ? 0x38bdf8 : 0x0284c7,
      transparent: true,
      opacity: 0.85,
    })
  );
  horizonRing.rotation.x = Math.PI / 2;
  group.add(horizonRing);

  const altAngles = [30, 60];
  altAngles.forEach((alt) => {
    const r = 1.52 * Math.cos(alt * DEG2RAD);
    const y = 1.52 * Math.sin(alt * DEG2RAD);
    const altRing = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.004, 8, 72),
      new THREE.MeshBasicMaterial({
        color: isDark ? 0x7dd3fc : 0x0369a1,
        transparent: true,
        opacity: 0.32,
      })
    );
    altRing.rotation.x = Math.PI / 2;
    altRing.position.y = y;
    group.add(altRing);
  });

  // Overhead Meridian & Prime Vertical Arches passing through Zenith
  const archMat = new THREE.MeshBasicMaterial({
    color: isDark ? 0x94a3b8 : 0x475569,
    transparent: true,
    opacity: 0.36,
  });
  const nsArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.54, 0.0045, 8, 64, Math.PI),
    archMat
  );
  nsArch.rotation.y = Math.PI / 2;
  group.add(nsArch);

  const ewArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.54, 0.0045, 8, 64, Math.PI),
    archMat
  );
  group.add(ewArch);

  // Subtle Twilight Hemisphere Sky Gradient Backdrop
  const pal = TWILIGHT_DOME_PALETTE[twilightPhase];
  const skyDomeMat = new THREE.ShaderMaterial({
    uniforms: {
      uZenith: { value: new THREE.Color(pal.zenithHex) },
      uHorizon: { value: new THREE.Color(pal.horizonHex) },
      uOpacity: { value: pal.opacity },
    },
    vertexShader: `
      varying float vElev;
      void main() {
        vElev = clamp(position.y / 3.8, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform float uOpacity;
      varying float vElev;
      void main() {
        vec3 col = mix(uHorizon, uZenith, pow(vElev, 0.7));
        gl_FragColor = vec4(col, uOpacity * (1.0 - vElev * 0.25));
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.8, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    skyDomeMat
  );
  group.add(skyDome);

  // Cardinal Compass Sprites: N (-Z), E (+X), S (+Z), W (-X), Zenith (+Y)
  const cardinals: { label: string; pos: [number, number, number]; accent?: boolean }[] = [
    { label: isEn ? 'N · उत्तर' : 'उत्तर N', pos: [0, 0.06, -1.72] },
    { label: isEn ? 'E · पूर्व (Lagna)' : 'पूर्व E (लग्न)', pos: [1.74, 0.06, 0], accent: true },
    { label: isEn ? 'S · दक्षिण' : 'दक्षिण S', pos: [0, 0.06, 1.72] },
    { label: isEn ? 'W · पश्चिम' : 'पश्चिम W', pos: [-1.74, 0.06, 0] },
    { label: isEn ? '✦ ZENITH' : '✦ खमध्य', pos: [0, 1.66, 0] },
  ];

  cardinals.forEach((c) => {
    const tex = makeSmallLabelTexture(
      c.label,
      c.accent ? '#FDE68A' : isDark ? '#BAE6FD' : '#0F172A',
      isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.88)',
      c.accent ? '#F59E0B' : isDark ? '#38BDF8' : '#0284C7',
      20,
      maxAniso
    );
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    spr.position.set(c.pos[0], c.pos[1], c.pos[2]);
    spr.scale.set(0.56, 0.14, 1);
    group.add(spr);
  });

  return group;
}

export function buildLagnaMarkerGroup(options: {
  lagnaLon: number;
  isHorizonMode: boolean;
  label: string;
  isDark: boolean;
  maxAniso: number;
}): THREE.Group {
  const { lagnaLon, isHorizonMode, label, isDark, maxAniso } = options;
  const group = new THREE.Group();

  const rad = lagnaLon * DEG2RAD;
  const pos = isHorizonMode
    ? new THREE.Vector3(1.56, 0.02, 0) // Eastern Horizon point (+X)
    : new THREE.Vector3(Math.cos(rad) * 1.52, 0.02, Math.sin(rad) * 1.52);

  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.042, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      metalness: 0.8,
      roughness: 0.2,
    })
  );
  diamond.position.copy(pos);
  group.add(diamond);

  const tex = makeSmallLabelTexture(
    label,
    isDark ? '#FEF3C7' : '#78350F',
    isDark ? 'rgba(120, 53, 15, 0.92)' : 'rgba(254, 243, 199, 0.95)',
    '#F59E0B',
    20,
    maxAniso
  );
  const spr = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  spr.position.set(pos.x, pos.y + 0.125, pos.z);
  spr.scale.set(0.58, 0.145, 1);
  group.add(spr);

  return group;
}

export interface SnapshotCaptionData {
  title: string;
  subtitle: string;
  telemetryLine: string;
  footer: string;
  isDark: boolean;
}

export function composeObservatorySnapshotPNG(
  webglCanvas: HTMLCanvasElement,
  caption: SnapshotCaptionData
): string | null {
  try {
    const srcW = webglCanvas.width;
    const srcH = webglCanvas.height;
    if (srcW <= 0 || srcH <= 0) return null;

    const bannerH = Math.max(96, Math.round(srcH * 0.14));
    const outCanvas = document.createElement('canvas');
    outCanvas.width = srcW;
    outCanvas.height = srcH + bannerH;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = caption.isDark ? '#100D0B' : '#F4EAD8';
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

    // Draw captured WebGL frame cleanly at top
    ctx.drawImage(webglCanvas, 0, 0);

    // Archival observatory footer strip
    const y0 = srcH;
    ctx.fillStyle = caption.isDark ? '#1A1512' : '#FAF3E7';
    ctx.fillRect(0, y0, outCanvas.width, bannerH);
    ctx.strokeStyle = caption.isDark
      ? 'rgba(210, 169, 106, 0.45)'
      : 'rgba(0, 69, 65, 0.25)';
    ctx.lineWidth = Math.max(2, Math.round(outCanvas.width / 640));
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(outCanvas.width, y0);
    ctx.stroke();

    const padX = Math.round(outCanvas.width * 0.032);
    const scale = Math.max(0.85, outCanvas.width / 1280);

    ctx.fillStyle = caption.isDark ? '#F3ECE2' : '#191C1C';
    ctx.font = `700 ${Math.round(22 * scale)}px "Plus Jakarta Sans", "Anek Devanagari Variable", sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(caption.title, padX, y0 + Math.round(16 * scale));

    ctx.fillStyle = caption.isDark ? '#8FD3CC' : '#004541';
    ctx.font = `600 ${Math.round(15 * scale)}px "Space Mono", monospace`;
    ctx.fillText(caption.telemetryLine, padX, y0 + Math.round(48 * scale));

    ctx.fillStyle = caption.isDark ? '#BEC9C7' : '#3F4947';
    ctx.textAlign = 'right';
    ctx.font = `500 ${Math.round(14 * scale)}px "Plus Jakarta Sans", "Anek Devanagari Variable", sans-serif`;
    ctx.fillText(caption.subtitle, outCanvas.width - padX, y0 + Math.round(18 * scale));
    ctx.fillText(caption.footer, outCanvas.width - padX, y0 + Math.round(48 * scale));

    return outCanvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export const HELIO_ORBIT_RADII: Record<
  'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn',
  number
> = {
  mercury: 0.32,
  venus: 0.48,
  earth: 0.66,
  mars: 0.86,
  jupiter: 1.12,
  saturn: 1.36,
};

export function getHeliocentricNodeVec3(
  key: PlanetKey,
  snapshot: HeliocentricBodySnapshot,
  out: THREE.Vector3
): THREE.Vector3 {
  if (key === 'sun') {
    return out.set(0, 0, 0);
  }
  const earthRad = snapshot.earth.siderealLon * DEG2RAD;
  const ex = Math.cos(earthRad) * HELIO_ORBIT_RADII.earth;
  const ez = Math.sin(earthRad) * HELIO_ORBIT_RADII.earth;
  if (key === 'moon') {
    const mRad = snapshot.moonGeoSiderealLon * DEG2RAD;
    return out.set(ex + Math.cos(mRad) * 0.088, 0.012, ez + Math.sin(mRad) * 0.088);
  }
  if (key === 'rahu' || key === 'ketu') {
    return out.set(0, -0.35, 0);
  }
  const body = snapshot[key];
  const r = HELIO_ORBIT_RADII[key];
  const rad = body.siderealLon * DEG2RAD;
  return out.set(Math.cos(rad) * r, 0, Math.sin(rad) * r);
}

export function buildHeliocentricFrameGroup(options: {
  snapshot: HeliocentricBodySnapshot;
  transitNodes: ObservatoryPlanetNode[];
  selectedPlanetKey: PlanetKey;
  isDark: boolean;
  isEn: boolean;
  maxAniso: number;
}): THREE.Group {
  const { snapshot, transitNodes, selectedPlanetKey, isDark, isEn, maxAniso } = options;
  const group = new THREE.Group();

  const orbitSpecs: { key: keyof typeof HELIO_ORBIT_RADII; color: number; isEarth?: boolean }[] = [
    { key: 'mercury', color: isDark ? 0x34d399 : 0x059669 },
    { key: 'venus', color: isDark ? 0xf9a8d4 : 0xdb2777 },
    { key: 'earth', color: isDark ? 0x38bdf8 : 0x0284c7, isEarth: true },
    { key: 'mars', color: isDark ? 0xf87171 : 0xdc2626 },
    { key: 'jupiter', color: isDark ? 0xfbbf24 : 0xd97706 },
    { key: 'saturn', color: isDark ? 0x818cf8 : 0x4f46e5 },
  ];

  orbitSpecs.forEach((o) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(HELIO_ORBIT_RADII[o.key], o.isEarth ? 0.0065 : 0.0038, 8, 96),
      new THREE.MeshBasicMaterial({
        color: o.color,
        transparent: true,
        opacity: o.isEarth ? 0.72 : isDark ? 0.34 : 0.28,
      })
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
  });

  // Earth Sphere & Lunar Sub-orbit on Earth's 1 AU track
  const earthPos = new THREE.Vector3();
  const earthRad = snapshot.earth.siderealLon * DEG2RAD;
  earthPos.set(
    Math.cos(earthRad) * HELIO_ORBIT_RADII.earth,
    0,
    Math.sin(earthRad) * HELIO_ORBIT_RADII.earth
  );

  const earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 20, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.1,
      clearcoat: 0.8,
    })
  );
  earthMesh.position.copy(earthPos);
  group.add(earthMesh);

  const lunarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.0026, 8, 40),
    new THREE.MeshBasicMaterial({
      color: isDark ? 0xe2e8f0 : 0x475569,
      transparent: true,
      opacity: 0.52,
    })
  );
  lunarRing.rotation.x = Math.PI / 2;
  lunarRing.position.copy(earthPos);
  group.add(lunarRing);

  const earthLabelTex = makeSmallLabelTexture(
    isEn ? '⊕ Earth (Observer)' : '⊕ पृथ्वी (दर्शक)',
    isDark ? '#BAE6FD' : '#0C4A6E',
    isDark ? 'rgba(12, 74, 110, 0.85)' : 'rgba(224, 242, 254, 0.92)',
    '#38BDF8',
    18,
    maxAniso
  );
  const earthSpr = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: earthLabelTex, transparent: true, depthWrite: false })
  );
  earthSpr.position.set(earthPos.x, 0.095, earthPos.z);
  earthSpr.scale.set(0.54, 0.135, 1);
  group.add(earthSpr);

  // Geocentric Sightlines: Earth -> Planet -> Ecliptic Rashi Projection Point
  const rayKeys: PlanetKey[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
  const pPos = new THREE.Vector3();
  const zPos = new THREE.Vector3();

  rayKeys.forEach((k) => {
    const tNode = transitNodes.find((n) => n.key === k);
    if (!tNode) return;
    getHeliocentricNodeVec3(k, snapshot, pPos);
    const geoRad = tNode.siderealLon * DEG2RAD;
    zPos.set(Math.cos(geoRad) * 1.52, 0, Math.sin(geoRad) * 1.52);
    const isSel = k === selectedPlanetKey;

    const linePts = k === 'sun' ? [earthPos, zPos] : [earthPos, pPos, zPos];
    const sightGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    const sightLine = new THREE.Line(
      sightGeo,
      new THREE.LineDashedMaterial({
        color: isSel ? (isDark ? 0xfbbf24 : 0xb45309) : new THREE.Color(tNode.color),
        dashSize: isSel ? 0.065 : 0.045,
        gapSize: isSel ? 0.03 : 0.045,
        transparent: true,
        opacity: isSel ? 0.95 : isDark ? 0.34 : 0.28,
      })
    );
    sightLine.computeLineDistances();
    group.add(sightLine);

    if (isSel || k === 'sun') {
      const targetGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(isSel ? 0.024 : 0.016, 0),
        new THREE.MeshBasicMaterial({
          color: isSel ? 0xfbbf24 : new THREE.Color(tNode.color),
          transparent: true,
          opacity: isSel ? 0.95 : 0.68,
        })
      );
      targetGem.position.copy(zPos);
      group.add(targetGem);
    }
  });

  return group;
}

export function buildYogaConstellationGroup(options: {
  yogas: ObservatoryYogaConstellation[];
  selectedYogaId: string | null;
  nodePositions: Map<string, THREE.Vector3>;
  preferLayer: 'natal' | 'transit';
  isDark: boolean;
  isEn: boolean;
  maxAniso: number;
}): THREE.Group {
  const { yogas, selectedYogaId, nodePositions, preferLayer, isDark, isEn, maxAniso } = options;
  const group = new THREE.Group();

  const resolvePos = (k: PlanetKey) =>
    nodePositions.get(`${preferLayer}-${k}`) ??
    nodePositions.get(`natal-${k}`) ??
    nodePositions.get(`transit-${k}`);

  const list = selectedYogaId ? yogas.filter((y) => y.id === selectedYogaId) : yogas;

  list.forEach((yoga, idx) => {
    const pts: THREE.Vector3[] = [];
    yoga.planetKeys.forEach((pk) => {
      const p = resolvePos(pk);
      if (p) {
        pts.push(new THREE.Vector3(p.x, p.y + 0.015 + idx * 0.006, p.z));
      }
    });
    if (pts.length < 2) return;

    const col = new THREE.Color(yoga.color);
    const isSel = selectedYogaId === yoga.id;
    const loopPts = pts.length >= 3 ? [...pts, pts[0]] : pts;

    // Luminous polygon outline
    const lineGeo = new THREE.BufferGeometry().setFromPoints(loopPts);
    const line = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({
        color: col,
        transparent: true,
        opacity: isSel ? 0.96 : isDark ? 0.72 : 0.65,
        depthWrite: false,
      })
    );
    group.add(line);

    // Translucent sacred geometry triangle/fan fill when >= 3 vertices
    if (pts.length >= 3) {
      const triPositions: number[] = [];
      for (let i = 1; i < pts.length - 1; i++) {
        triPositions.push(
          pts[0].x,
          pts[0].y,
          pts[0].z,
          pts[i].x,
          pts[i].y,
          pts[i].z,
          pts[i + 1].x,
          pts[i + 1].y,
          pts[i + 1].z
        );
      }
      const triGeo = new THREE.BufferGeometry();
      triGeo.setAttribute('position', new THREE.Float32BufferAttribute(triPositions, 3));
      const triMesh = new THREE.Mesh(
        triGeo,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: isSel ? (isDark ? 0.22 : 0.16) : isDark ? 0.11 : 0.08,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      group.add(triMesh);
    }

    // Centroid label sprite
    const centroid = new THREE.Vector3();
    pts.forEach((p) => centroid.add(p));
    centroid.divideScalar(pts.length);
    centroid.y += 0.09 + idx * 0.035;

    const tex = makeSmallLabelTexture(
      `❖ ${isEn ? yoga.nameEn : yoga.nameHi}`,
      isDark ? '#FEF3C7' : '#1E293B',
      isDark ? 'rgba(20, 22, 24, 0.86)' : 'rgba(255, 255, 255, 0.9)',
      yoga.color,
      17,
      maxAniso
    );
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    spr.position.copy(centroid);
    spr.scale.set(0.6, 0.14, 1);
    group.add(spr);
  });

  return group;
}

export function buildSolarMuhuratArcGroup(options: {
  solarSkyData: ObservatorySolarSkyData;
  isDark: boolean;
  isEn: boolean;
  maxAniso: number;
}): THREE.Group {
  const { solarSkyData, isDark, isEn, maxAniso } = options;
  const group = new THREE.Group();
  const domeR = 1.46;

  solarSkyData.segments.forEach((seg) => {
    if (seg.points.length < 2) return;
    const vecs = seg.points.map((pt) =>
      horizonAltAzToVec3(
        Math.max(0.5, pt.altDeg),
        pt.azDeg,
        seg.isRahuKaal || seg.isAbhijit ? domeR + 0.025 : domeR,
        new THREE.Vector3()
      )
    );
    const colorHex = seg.isRahuKaal
      ? 0xe11d48
      : seg.isAbhijit
        ? 0xf59e0b
        : seg.quality === 'shubh'
          ? 0x10b981
          : seg.quality === 'madhyam'
            ? 0x38bdf8
            : 0xf97316;

    const curve = new THREE.CatmullRomCurve3(vecs);
    const tubeGeo = new THREE.TubeGeometry(
      curve,
      Math.max(6, vecs.length * 3),
      seg.isRahuKaal || seg.isAbhijit ? 0.012 : 0.0075,
      8,
      false
    );
    const tubeMesh = new THREE.Mesh(
      tubeGeo,
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: seg.isRahuKaal || seg.isAbhijit ? 0.94 : 0.78,
        depthWrite: false,
      })
    );
    group.add(tubeMesh);

    if (seg.isRahuKaal || seg.isAbhijit) {
      const midPt = vecs[Math.floor(vecs.length / 2)];
      const tex = makeSmallLabelTexture(
        isEn ? seg.nameEn : seg.nameHi,
        seg.isRahuKaal ? '#FFE4E6' : '#FEF3C7',
        seg.isRahuKaal ? 'rgba(136, 19, 55, 0.9)' : 'rgba(120, 53, 15, 0.9)',
        seg.isRahuKaal ? '#FB7185' : '#FBBF24',
        18,
        maxAniso
      );
      const spr = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
      );
      spr.position.set(midPt.x, midPt.y + 0.09, midPt.z);
      spr.scale.set(0.52, 0.13, 1);
      group.add(spr);
    }
  });

  // Live Solar Beacon along the arc (when Sun is above horizon)
  if (solarSkyData.currentSunAltAz.altDeg >= -1) {
    const sunPt = horizonAltAzToVec3(
      Math.max(0.5, solarSkyData.currentSunAltAz.altDeg),
      solarSkyData.currentSunAltAz.azDeg,
      domeR + 0.03,
      new THREE.Vector3()
    );
    const sunBead = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 16, 16),
      new THREE.MeshBasicMaterial({
        color: solarSkyData.inRahuKaal ? 0xfb7185 : 0xfde047,
      })
    );
    sunBead.position.copy(sunPt);
    group.add(sunBead);
  }

  // Sunrise & Sunset Horizon Markers
  const firstSeg = solarSkyData.segments.find((s) => !s.isRahuKaal && !s.isAbhijit);
  const lastSeg = [...solarSkyData.segments]
    .reverse()
    .find((s) => !s.isRahuKaal && !s.isAbhijit);
  if (firstSeg && firstSeg.points.length > 0) {
    const riseVec = horizonAltAzToVec3(1, firstSeg.points[0].azDeg, domeR, new THREE.Vector3());
    const riseTex = makeSmallLabelTexture(
      isEn ? '☀ Sunrise' : '☀ सूर्योदय',
      isDark ? '#FDE68A' : '#78350F',
      isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 251, 235, 0.92)',
      '#F59E0B',
      18,
      maxAniso
    );
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: riseTex, transparent: true, depthWrite: false })
    );
    spr.position.set(riseVec.x, 0.08, riseVec.z);
    spr.scale.set(0.46, 0.12, 1);
    group.add(spr);
  }
  if (lastSeg && lastSeg.points.length > 0) {
    const lastPt = lastSeg.points[lastSeg.points.length - 1];
    const setVec = horizonAltAzToVec3(1, lastPt.azDeg, domeR, new THREE.Vector3());
    const setTex = makeSmallLabelTexture(
      isEn ? '🌇 Sunset' : '🌇 सूर्यास्त',
      isDark ? '#FDBA74' : '#7C2D12',
      isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 247, 237, 0.92)',
      '#EA580C',
      18,
      maxAniso
    );
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: setTex, transparent: true, depthWrite: false })
    );
    spr.position.set(setVec.x, 0.08, setVec.z);
    spr.scale.set(0.46, 0.12, 1);
    group.add(spr);
  }

  return group;
}

export function buildYogatarasGroup(options: {
  yogataras: YogataraStarPoint[];
  isHorizonMode: boolean;
  selectedNakIndex: number;
  isDark: boolean;
  isEn: boolean;
  ecoMode: boolean;
  maxAniso: number;
}): THREE.Group {
  const { yogataras, isHorizonMode, selectedNakIndex, isDark, isEn, ecoMode, maxAniso } =
    options;
  const group = new THREE.Group();

  const visibleStars = isHorizonMode
    ? yogataras.filter((s) => s.isAboveHorizon && s.altDeg >= 2)
    : yogataras;
  if (visibleStars.length === 0) return group;

  const starRadius = isHorizonMode ? 1.54 : 1.96;
  const starGeo = new THREE.OctahedronGeometry(0.019, 0);
  const starMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
  });
  const inst = new THREE.InstancedMesh(starGeo, starMat, visibleStars.length);
  inst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  const posByStarId = new Map<string, THREE.Vector3>();

  visibleStars.forEach((st, i) => {
    const pos = new THREE.Vector3();
    if (isHorizonMode) {
      horizonAltAzToVec3(st.altDeg, st.azDeg, starRadius, pos);
    } else {
      const rad = st.siderealLon * DEG2RAD;
      const latRad = THREE.MathUtils.clamp(st.eclipticLatDeg, -38, 38) * 0.45 * DEG2RAD;
      pos.set(
        starRadius * Math.cos(latRad) * Math.cos(rad),
        starRadius * Math.sin(latRad) + 0.04,
        starRadius * Math.cos(latRad) * Math.sin(rad)
      );
    }
    posByStarId.set(st.id, pos);

    const isFocused = st.nakIndex === selectedNakIndex;
    const magScale = THREE.MathUtils.clamp(1.45 - st.mag * 0.16, 0.72, 1.6);
    dummy.position.copy(pos);
    dummy.scale.setScalar(magScale * (isFocused ? 1.55 : 1.0));
    dummy.rotation.y = st.nakIndex * 0.4;
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);

    if (isFocused) {
      colorTmp.setHex(0xfde047);
    } else if (st.mag <= 1.2) {
      colorTmp.setHex(isDark ? 0xbae6fd : 0x0284c7);
    } else {
      colorTmp.setHex(isDark ? 0xe2e8f0 : 0x334155);
    }
    inst.setColorAt(i, colorTmp);

    // Render concise crisp sprite labels for 1st-magnitude Yogataras & active Nakshatra star
    if (!ecoMode && (isFocused || st.mag <= 1.25)) {
      const tex = makeSmallLabelTexture(
        `✶ ${isEn ? `${st.starNameEn} (${st.nakNameEn})` : `${st.starNameHi} · ${st.nakNameHi}`}`,
        isFocused ? (isDark ? '#FEF08A' : '#78350F') : isDark ? '#BAE6FD' : '#0F172A',
        isFocused
          ? isDark
            ? 'rgba(120, 53, 15, 0.88)'
            : 'rgba(254, 243, 199, 0.92)'
          : isDark
            ? 'rgba(15, 23, 42, 0.74)'
            : 'rgba(248, 250, 252, 0.84)',
        isFocused ? '#FBBF24' : null,
        16,
        maxAniso
      );
      const spr = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
      );
      spr.position.set(pos.x, pos.y + 0.068, pos.z);
      spr.scale.set(0.56, 0.125, 1);
      group.add(spr);
    }
  });

  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  group.add(inst);

  // Subtle constellation tie lines linking Yogataras sharing the same asterism
  const byGroup = new Map<string, THREE.Vector3[]>();
  visibleStars.forEach((st) => {
    const p = posByStarId.get(st.id);
    if (!p) return;
    const arr = byGroup.get(st.constellationGroup) ?? [];
    arr.push(p);
    byGroup.set(st.constellationGroup, arr);
  });

  const lineVerts: number[] = [];
  byGroup.forEach((pts) => {
    if (pts.length < 2) return;
    for (let i = 0; i < pts.length - 1; i++) {
      if (pts[i].distanceTo(pts[i + 1]) < 1.45) {
        lineVerts.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
      }
    }
  });

  if (lineVerts.length >= 6) {
    const segGeo = new THREE.BufferGeometry();
    segGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
    const lines = new THREE.LineSegments(
      segGeo,
      new THREE.LineBasicMaterial({
        color: isDark ? 0x7dd3fc : 0x0369a1,
        transparent: true,
        opacity: isDark ? 0.28 : 0.24,
        depthWrite: false,
      })
    );
    group.add(lines);
  }

  return group;
}

export function buildSadeSatiRingGroup(options: {
  sadeSatiZones: ObservatorySadeSatiZones;
  isDark: boolean;
  isEn: boolean;
  maxAniso: number;
}): THREE.Group {
  const { sadeSatiZones, isDark, isEn, maxAniso } = options;
  const group = new THREE.Group();

  const drawSignBand = (
    rashiIdx: number,
    rIn: number,
    rOut: number,
    hex: number,
    opacity: number,
    y: number
  ) => {
    const startRad = (rashiIdx * 30 + 1) * DEG2RAD;
    const endRad = (rashiIdx * 30 + 29) * DEG2RAD;
    const shape = new THREE.Shape();
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const a = startRad + (i / steps) * (endRad - startRad);
      const x = Math.cos(a) * rOut;
      const sy = -Math.sin(a) * rOut;
      if (i === 0) shape.moveTo(x, sy);
      else shape.lineTo(x, sy);
    }
    for (let i = steps; i >= 0; i--) {
      const a = startRad + (i / steps) * (endRad - startRad);
      shape.lineTo(Math.cos(a) * rIn, -Math.sin(a) * rIn);
    }
    shape.closePath();

    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    mesh.position.y = y;
    group.add(mesh);
  };

  sadeSatiZones.sadeSatiRashis.forEach((r) =>
    drawSignBand(r, 1.48, 1.56, isDark ? 0xc084fc : 0x9333ea, isDark ? 0.34 : 0.28, 0.008)
  );
  sadeSatiZones.dhaiyaRashis.forEach((r) =>
    drawSignBand(r, 1.49, 1.54, isDark ? 0xfb923c : 0xea580c, isDark ? 0.28 : 0.22, 0.007)
  );
  sadeSatiZones.guruBalaRashis.forEach((r) =>
    drawSignBand(r, 1.565, 1.605, isDark ? 0x10b981 : 0x059669, isDark ? 0.36 : 0.28, 0.009)
  );

  // Label at Natal Moon Sade-Sati center
  const midRad = (sadeSatiZones.natalMoonRashiIndex * 30 + 15) * DEG2RAD;
  const labelTex = makeSmallLabelTexture(
    isEn ? '♄ Sade-Sati 3-Sign Zone' : '♄ साढ़ेसाती क्षेत्र',
    isDark ? '#F3E8FF' : '#581C87',
    isDark ? 'rgba(88, 28, 135, 0.85)' : 'rgba(243, 232, 255, 0.92)',
    '#A855F7',
    17,
    maxAniso
  );
  const spr = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthWrite: false })
  );
  spr.position.set(Math.cos(midRad) * 1.62, 0.08, Math.sin(midRad) * 1.62);
  spr.scale.set(0.56, 0.13, 1);
  group.add(spr);

  return group;
}

export const NAKSHATRA_SPHERE_RADIUS = 2.18;

export function sphLonLatToVec3(
  lonDeg: number,
  latDeg: number,
  radius: number,
  out: THREE.Vector3
): THREE.Vector3 {
  const rad = lonDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;
  out.set(
    radius * Math.cos(lat) * Math.cos(rad),
    radius * Math.sin(lat),
    radius * Math.cos(lat) * Math.sin(rad)
  );
  return out;
}

export function buildNakshatraCelestialSphereGroup(options: {
  asterisms: NakshatraConstellationPattern[];
  moonPlacement: ObservatoryMoonNakshatraPlacement;
  moonPos?: THREE.Vector3;
  selectedExploreNakIndex?: number | null;
  hoveredNakIndex?: number | null;
  nakshatraProfiles?: ObservatoryNakshatraProfile[];
  isDark: boolean;
  isEn: boolean;
  ecoMode: boolean;
  maxAniso: number;
}): THREE.Group {
  const {
    asterisms,
    moonPlacement,
    moonPos,
    selectedExploreNakIndex = null,
    hoveredNakIndex = null,
    nakshatraProfiles,
    isDark,
    isEn,
    ecoMode,
    maxAniso,
  } = options;
  const group = new THREE.Group();
  const R = NAKSHATRA_SPHERE_RADIUS;
  const sectorSpanDeg = 360 / 27;
  const activeNakIdx = moonPlacement.nakIndex;
  const exploreIdx =
    selectedExploreNakIndex !== null && selectedExploreNakIndex >= 0 && selectedExploreNakIndex < 27
      ? selectedExploreNakIndex
      : null;

  // 1. Translucent outer celestial sky vault shell (±38° ecliptic band, clear of Samrat Yantra plinth)
  const vaultGeo = new THREE.SphereGeometry(
    R,
    81,
    16,
    0,
    Math.PI * 2,
    (90 - 38) * DEG2RAD,
    76 * DEG2RAD
  );
  const vaultMesh = new THREE.Mesh(
    vaultGeo,
    new THREE.MeshBasicMaterial({
      color: isDark ? 0x0b1628 : 0xe8dfd0,
      transparent: true,
      opacity: isDark ? 0.18 : 0.12,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  vaultMesh.renderOrder = 0;
  group.add(vaultMesh);

  // 2. Active Moon Nakshatra illuminated spherical sector patch (custom exact lon/lat surface)
  const patchStartDeg = activeNakIdx * sectorSpanDeg;
  const patchEndDeg = (activeNakIdx + 1) * sectorSpanDeg;
  const lonSegs = 6;
  const latSegs = 8;
  const patchR = R - 0.008;
  const patchVerts: number[] = [];
  const patchIdx: number[] = [];
  const tmpV = new THREE.Vector3();

  for (let iy = 0; iy <= latSegs; iy++) {
    const lat = -30 + (iy / latSegs) * 60;
    for (let ix = 0; ix <= lonSegs; ix++) {
      const lon = patchStartDeg + (ix / lonSegs) * (patchEndDeg - patchStartDeg);
      sphLonLatToVec3(lon, lat, patchR, tmpV);
      patchVerts.push(tmpV.x, tmpV.y, tmpV.z);
    }
  }
  for (let iy = 0; iy < latSegs; iy++) {
    for (let ix = 0; ix < lonSegs; ix++) {
      const a = iy * (lonSegs + 1) + ix;
      const b = a + 1;
      const c = a + (lonSegs + 1);
      const d = c + 1;
      patchIdx.push(a, c, b, b, c, d);
    }
  }
  const patchGeo = new THREE.BufferGeometry();
  patchGeo.setAttribute('position', new THREE.Float32BufferAttribute(patchVerts, 3));
  patchGeo.setIndex(patchIdx);
  const patchMesh = new THREE.Mesh(
    patchGeo,
    new THREE.MeshBasicMaterial({
      color: isDark ? 0xfbbf24 : 0xd97706,
      transparent: true,
      opacity: isDark ? 0.16 : 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  patchMesh.renderOrder = 1;
  group.add(patchMesh);

  // 2b. Optional Explored Nakshatra sector highlight patch
  if (exploreIdx !== null && exploreIdx !== activeNakIdx) {
    const eStartDeg = exploreIdx * sectorSpanDeg;
    const eEndDeg = (exploreIdx + 1) * sectorSpanDeg;
    const eVerts: number[] = [];
    const eIdx: number[] = [];
    for (let iy = 0; iy <= latSegs; iy++) {
      const lat = -30 + (iy / latSegs) * 60;
      for (let ix = 0; ix <= lonSegs; ix++) {
        const lon = eStartDeg + (ix / lonSegs) * (eEndDeg - eStartDeg);
        sphLonLatToVec3(lon, lat, patchR - 0.004, tmpV);
        eVerts.push(tmpV.x, tmpV.y, tmpV.z);
      }
    }
    for (let iy = 0; iy < latSegs; iy++) {
      for (let ix = 0; ix < lonSegs; ix++) {
        const a = iy * (lonSegs + 1) + ix;
        const b = a + 1;
        const c = a + (lonSegs + 1);
        const d = c + 1;
        eIdx.push(a, c, b, b, c, d);
      }
    }
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.Float32BufferAttribute(eVerts, 3));
    eGeo.setIndex(eIdx);
    const ePatch = new THREE.Mesh(
      eGeo,
      new THREE.MeshBasicMaterial({
        color: isDark ? 0x2dd4bf : 0x0d9488,
        transparent: true,
        opacity: isDark ? 0.2 : 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ePatch.renderOrder = 1;
    group.add(ePatch);
  }

  // 3. Spherical Grid: 0°, ±24°, ±38° latitude parallels + 27 Nakshatra curved meridians
  const gridVerts: number[] = [];
  const activeBoundaryVerts: number[] = [];
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();

  const latParallels = [0, 24, -24, 38, -38];
  const latCircleSegs = 108;
  latParallels.forEach((latDeg) => {
    for (let s = 0; s < latCircleSegs; s++) {
      const lon1 = (s / latCircleSegs) * 360;
      const lon2 = ((s + 1) / latCircleSegs) * 360;
      sphLonLatToVec3(lon1, latDeg, R - 0.004, pA);
      sphLonLatToVec3(lon2, latDeg, R - 0.004, pB);
      gridVerts.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
    }
  });

  const meridianLatSteps = 12;
  for (let n = 0; n < 27; n++) {
    const lon = n * sectorSpanDeg;
    const isActiveBound = n === activeNakIdx || n === (activeNakIdx + 1) % 27;
    const dest = isActiveBound ? activeBoundaryVerts : gridVerts;
    for (let s = 0; s < meridianLatSteps; s++) {
      const lat1 = -36 + (s / meridianLatSteps) * 72;
      const lat2 = -36 + ((s + 1) / meridianLatSteps) * 72;
      sphLonLatToVec3(lon, lat1, R - 0.003, pA);
      sphLonLatToVec3(lon, lat2, R - 0.003, pB);
      dest.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
    }
  }

  // Add 4 Pada subdivision arcs across [-8°, +8°] inside the active Moon Nakshatra
  for (let p = 1; p <= 3; p++) {
    const pLon = patchStartDeg + p * (sectorSpanDeg / 4);
    for (let s = 0; s < 4; s++) {
      const lat1 = -9 + (s / 4) * 18;
      const lat2 = -9 + ((s + 1) / 4) * 18;
      sphLonLatToVec3(pLon, lat1, R - 0.003, pA);
      sphLonLatToVec3(pLon, lat2, R - 0.003, pB);
      activeBoundaryVerts.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
    }
  }

  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridVerts, 3));
  const gridLines = new THREE.LineSegments(
    gridGeo,
    new THREE.LineBasicMaterial({
      color: isDark ? 0x38bdf8 : 0x0f766e,
      transparent: true,
      opacity: isDark ? 0.19 : 0.16,
      depthWrite: false,
    })
  );
  gridLines.renderOrder = 1;
  group.add(gridLines);

  if (activeBoundaryVerts.length >= 6) {
    const actGeo = new THREE.BufferGeometry();
    actGeo.setAttribute('position', new THREE.Float32BufferAttribute(activeBoundaryVerts, 3));
    const actLines = new THREE.LineSegments(
      actGeo,
      new THREE.LineBasicMaterial({
        color: isDark ? 0xfbbf24 : 0xb45309,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    actLines.renderOrder = 2;
    group.add(actLines);
  }

  // 4. Multi-Star 27 Nakshatra Asterisms (1 InstancedMesh + 2 LineSegments)
  const starR = R - 0.018;
  const totalStars = asterisms.reduce((sum, a) => sum + a.stars.length, 0);
  if (totalStars > 0) {
    const starGeo = new THREE.OctahedronGeometry(0.0165, 0);
    const starMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
    });
    const inst = new THREE.InstancedMesh(starGeo, starMat, totalStars);
    inst.frustumCulled = false;

    const dummy = new THREE.Object3D();
    const colorTmp = new THREE.Color();
    const activeStickVerts: number[] = [];
    const regularStickVerts: number[] = [];
    const prevNakIdx = (activeNakIdx + 26) % 27;
    const nextNakIdx = (activeNakIdx + 1) % 27;

    let starCursor = 0;
    asterisms.forEach((ast) => {
      const isMoonNak = ast.nakIndex === activeNakIdx;
      const isExplored = ast.nakIndex === exploreIdx;
      const isHovered = ast.nakIndex === hoveredNakIndex;
      const isNeighbor = ast.nakIndex === prevNakIdx || ast.nakIndex === nextNakIdx;
      const starPositions: THREE.Vector3[] = [];

      ast.stars.forEach((st, stIdx) => {
        const sLon = (((ast.centerLon + st.dLon) % 360) + 360) % 360;
        const sLat = THREE.MathUtils.clamp(ast.baseLat + st.lat, -35, 35);
        const vec = sphLonLatToVec3(sLon, sLat, starR, new THREE.Vector3());
        starPositions.push(vec);

        const magScale = THREE.MathUtils.clamp(1.42 - st.mag * 0.14, 0.72, 1.58);
        dummy.position.copy(vec);
        dummy.scale.setScalar(
          magScale *
            (isMoonNak || isExplored
              ? stIdx === 0
                ? 1.78
                : 1.42
              : isHovered
                ? 1.45
                : isNeighbor
                  ? 1.15
                  : 0.94)
        );
        dummy.rotation.y = (ast.nakIndex + stIdx) * 0.45;
        dummy.updateMatrix();
        inst.setMatrixAt(starCursor, dummy.matrix);

        if (isMoonNak) {
          colorTmp.setHex(stIdx === 0 ? 0xfde047 : 0xfef08a);
        } else if (isExplored || isHovered) {
          colorTmp.setHex(0x2dd4bf);
        } else if (isNeighbor) {
          colorTmp.setHex(isDark ? 0x7dd3fc : 0x0284c7);
        } else if (st.mag <= 1.5) {
          colorTmp.setHex(isDark ? 0xbae6fd : 0x0f766e);
        } else {
          colorTmp.setHex(isDark ? 0xe2e8f0 : 0x334155);
        }
        inst.setColorAt(starCursor, colorTmp);
        starCursor++;
      });

      const targetLineArr = isMoonNak || isExplored ? activeStickVerts : regularStickVerts;
      ast.edges.forEach(([iA, iB]) => {
        const vA = starPositions[iA];
        const vB = starPositions[iB];
        if (vA && vB) {
          targetLineArr.push(vA.x, vA.y, vA.z, vB.x, vB.y, vB.z);
        }
      });

      // Invisible layer-1 hit proxy spheres for clicking/hovering any of the 27 Nakshatras
      const midLon = ast.nakIndex * sectorSpanDeg + sectorSpanDeg * 0.5;
      const proxyWorldPos = sphLonLatToVec3(
        midLon,
        THREE.MathUtils.clamp(ast.baseLat * 0.55, -20, 20),
        R - 0.03,
        new THREE.Vector3()
      );
      const profile = nakshatraProfiles?.[ast.nakIndex];
      const proxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          colorWrite: false,
        })
      );
      proxy.position.copy(proxyWorldPos);
      proxy.layers.set(1);
      proxy.userData.hoverTarget = {
        kind: 'nakshatra',
        nakIndex: ast.nakIndex,
        profile,
        worldPos: proxyWorldPos.clone(),
      };
      group.add(proxy);

      // Staggered Celestial Sphere Nakshatra Label (3 latitude tiers prevent overlaps)
      const shouldLabel =
        isMoonNak || isExplored || isHovered || isNeighbor || !ecoMode || ast.nakIndex % 3 === 0;
      if (shouldLabel) {
        const tierLat =
          isMoonNak || isExplored
            ? THREE.MathUtils.clamp(ast.baseLat + 14, -26, 29)
            : ast.nakIndex % 3 === 0
              ? 12
              : ast.nakIndex % 3 === 1
                ? -12
                : 23;
        const labelPos = sphLonLatToVec3(midLon, tierLat, R + 0.08, new THREE.Vector3());
        const nakTitle = isEn ? ast.nameEn : ast.nameHi;
        const badgeText = isMoonNak
          ? `✦ ${ast.nakIndex + 1}. ${nakTitle} · P${moonPlacement.pada}`
          : isExplored
            ? `◈ ${ast.nakIndex + 1}. ${nakTitle}`
            : `${ast.nakIndex + 1}. ${nakTitle}`;
        const tex = makeSmallLabelTexture(
          badgeText,
          isMoonNak
            ? isDark
              ? '#FEF08A'
              : '#78350F'
            : isExplored || isHovered
              ? isDark
                ? '#99F6E4'
                : '#115E59'
              : isDark
                ? '#CBD5E1'
                : '#1E293B',
          isMoonNak
            ? isDark
              ? 'rgba(120, 53, 15, 0.90)'
              : 'rgba(254, 243, 199, 0.94)'
            : isExplored || isHovered
              ? isDark
                ? 'rgba(13, 148, 136, 0.88)'
                : 'rgba(204, 251, 241, 0.94)'
              : isDark
                ? 'rgba(15, 23, 42, 0.72)'
                : 'rgba(248, 250, 252, 0.82)',
          isMoonNak ? '#FBBF24' : isExplored || isHovered ? '#2DD4BF' : isNeighbor ? '#38BDF8' : null,
          isMoonNak || isExplored ? 18 : 15,
          maxAniso
        );
        const spr = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: tex,
            transparent: true,
            opacity: isMoonNak || isExplored || isHovered ? 1.0 : isNeighbor ? 0.9 : 0.74,
            depthWrite: false,
          })
        );
        spr.position.copy(labelPos);
        spr.scale.set(
          isMoonNak || isExplored ? 0.68 : 0.44,
          isMoonNak || isExplored ? 0.16 : 0.108,
          1
        );
        spr.renderOrder = 4;
        group.add(spr);
      }
    });

    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);

    if (regularStickVerts.length >= 6) {
      const regGeo = new THREE.BufferGeometry();
      regGeo.setAttribute('position', new THREE.Float32BufferAttribute(regularStickVerts, 3));
      const regLines = new THREE.LineSegments(
        regGeo,
        new THREE.LineBasicMaterial({
          color: isDark ? 0x7dd3fc : 0x0369a1,
          transparent: true,
          opacity: isDark ? 0.4 : 0.34,
          depthWrite: false,
        })
      );
      regLines.renderOrder = 2;
      group.add(regLines);
    }

    if (activeStickVerts.length >= 6) {
      const actStickGeo = new THREE.BufferGeometry();
      actStickGeo.setAttribute('position', new THREE.Float32BufferAttribute(activeStickVerts, 3));
      const actStickLines = new THREE.LineSegments(
        actStickGeo,
        new THREE.LineBasicMaterial({
          color: isDark ? 0xfde047 : 0xd97706,
          transparent: true,
          opacity: 0.96,
          depthWrite: false,
        })
      );
      actStickLines.renderOrder = 3;
      group.add(actStickLines);
    }
  }

  // 5. Live Moon → Celestial Sphere Sightline & Target Reticle
  const moonSkyVec =
    moonPos && moonPos.lengthSq() > 0.001
      ? moonPos.clone().normalize().multiplyScalar(R - 0.014)
      : sphLonLatToVec3(
          moonPlacement.moonSiderealLon,
          moonPlacement.moonLatDeg * 2.2,
          R - 0.014,
          new THREE.Vector3()
        );

  const sightStart = moonPos ? moonPos.clone() : new THREE.Vector3(0, 0, 0);
  const sightGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    sightStart,
    moonSkyVec,
  ]);
  const sightLine = new THREE.Line(
    sightGeo,
    new THREE.LineDashedMaterial({
      color: isDark ? 0x7dd3fc : 0x0284c7,
      dashSize: 0.06,
      gapSize: 0.035,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  sightLine.computeLineDistances();
  sightLine.renderOrder = 3;
  group.add(sightLine);

  // Target reticle rings on the Celestial Sphere tangent at Moon projection point
  const reticleGroup = new THREE.Group();
  reticleGroup.position.copy(moonSkyVec);
  reticleGroup.lookAt(0, 0, 0);

  const outerReticle = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.0045, 8, 36),
    new THREE.MeshBasicMaterial({
      color: isDark ? 0xfde047 : 0xd97706,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  reticleGroup.add(outerReticle);

  const innerReticle = new THREE.Mesh(
    new THREE.TorusGeometry(0.044, 0.0035, 8, 28),
    new THREE.MeshBasicMaterial({
      color: isDark ? 0x7dd3fc : 0x0284c7,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  reticleGroup.add(innerReticle);

  const centerBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.018, 0),
    new THREE.MeshBasicMaterial({
      color: isDark ? 0xfffbeb : 0x004541,
    })
  );
  reticleGroup.add(centerBeacon);
  group.add(reticleGroup);

  // Compact Moon Sky Beacon sprite next to reticle
  const moonBeaconLabel = isEn
    ? `☽ Moon · ${moonPlacement.nakProgressPct.toFixed(0)}%`
    : `☽ चन्द्र · ${moonPlacement.nakProgressPct.toFixed(0)}%`;
  const moonTex = makeSmallLabelTexture(
    moonBeaconLabel,
    isDark ? '#E0F2FE' : '#0C4A6E',
    isDark ? 'rgba(7, 89, 133, 0.88)' : 'rgba(224, 242, 254, 0.94)',
    '#38BDF8',
    18,
    maxAniso
  );
  const moonSpr = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false })
  );
  const sprDir = moonSkyVec.clone().normalize();
  moonSpr.position.copy(moonSkyVec).addScaledVector(sprDir, 0.08);
  moonSpr.position.y -= 0.11;
  moonSpr.scale.set(0.48, 0.12, 1);
  moonSpr.renderOrder = 4;
  group.add(moonSpr);

  return group;
}

