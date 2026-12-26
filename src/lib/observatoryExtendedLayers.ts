import * as THREE from 'three';
import {
  ObservatoryBhavaCuspItem,
  ObservatoryChalitShiftItem,
  ObservatoryDigbalaPushkaraData,
  ObservatoryGrahanStatus,
  ObservatoryMoonTithiTrail,
} from './observatory3d';
import { PlanetKey } from './vedicKundali';

const DEG2RAD = Math.PI / 180;

function makeTagTexture(
  text: string,
  textColor: string,
  bgColor: string,
  borderColor: string,
  fontSize: number,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 68;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const font = `600 ${fontSize}px "Plus Jakarta Sans", "Anek Devanagari Variable", monospace`;
  ctx.font = font;
  const measured = ctx.measureText(text).width;
  const w = Math.min(304, Math.max(82, measured + 28));
  const x = (canvas.width - w) / 2;

  ctx.beginPath();
  ctx.roundRect(x, 12, w, 44, 10);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, 35);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function buildMoonTithiTrailGroup(options: {
  trail: ObservatoryMoonTithiTrail;
  rahuLon: number;
  isDark: boolean;
  isEn: boolean;
  maxAniso: number;
}): THREE.Group {
  const { trail, isDark, isEn, maxAniso } = options;
  const group = new THREE.Group();
  if (trail.points.length < 4) return group;

  const R = 1.67;
  const pts: THREE.Vector3[] = [];
  const colors: number[] = [];
  const cNorm = new THREE.Color(isDark ? 0x38bdf8 : 0x0284c7);
  const cGandanta = new THREE.Color(0xf43f5e);
  const cWaxing = new THREE.Color(isDark ? 0xfbbf24 : 0xd97706);

  trail.points.forEach((pt) => {
    const rad = pt.lonDeg * DEG2RAD;
    const lat = pt.latDeg * 1.45 * DEG2RAD;
    const v = new THREE.Vector3(
      R * Math.cos(lat) * Math.cos(rad),
      R * Math.sin(lat) + 0.035,
      R * Math.cos(lat) * Math.sin(rad)
    );
    pts.push(v);

    const c = pt.isGandanta ? cGandanta : pt.tithiNum <= 15 ? cWaxing : cNorm;
    colors.push(c.r, c.g, c.b);
  });

  const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
  lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const pathLine = new THREE.Line(
    lineGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  pathLine.renderOrder = 3;
  group.add(pathLine);

  // Subtle ribbon tube beneath for tactile clarity
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 120, 0.0055, 6, false);
  const tubeMesh = new THREE.Mesh(
    tubeGeo,
    new THREE.MeshBasicMaterial({
      color: isDark ? 0x7dd3fc : 0x0ea5e9,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  tubeMesh.renderOrder = 2;
  group.add(tubeMesh);

  // Key Tithi & Gandanta knot markers
  trail.markers.forEach((mk, idx) => {
    const rad = mk.lonDeg * DEG2RAD;
    const lat = mk.latDeg * 1.45 * DEG2RAD;
    const pos = new THREE.Vector3(
      R * Math.cos(lat) * Math.cos(rad),
      R * Math.sin(lat) + 0.035,
      R * Math.cos(lat) * Math.sin(rad)
    );

    const isGandanta = mk.kind === 'gandanta';
    const isPurnima = mk.kind === 'purnima';
    const isAmavasya = mk.kind === 'amavasya';

    const hex = isGandanta
      ? 0xf43f5e
      : isPurnima
        ? 0xfef08a
        : isAmavasya
          ? 0x818cf8
          : 0x10b981;

    const beacon = new THREE.Mesh(
      isGandanta
        ? new THREE.OctahedronGeometry(0.032, 0)
        : new THREE.SphereGeometry(isPurnima ? 0.032 : 0.024, 14, 14),
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.95,
      })
    );
    beacon.position.copy(pos);
    group.add(beacon);

    if (isGandanta) {
      const knotRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.056, 0.0045, 8, 28),
        new THREE.MeshBasicMaterial({
          color: 0xfb7185,
          transparent: true,
          opacity: 0.86,
          depthWrite: false,
        })
      );
      knotRing.position.copy(pos);
      knotRing.lookAt(0, pos.y, 0);
      group.add(knotRing);
    }

    // Show crisp label for Purnima, Amavasya, and up to 2 Gandantas to prevent clutter
    if (isPurnima || isAmavasya || (isGandanta && idx < 4)) {
      const text = isEn ? mk.labelEn : mk.labelHi;
      const tex = makeTagTexture(
        text,
        isGandanta ? '#FFE4E6' : isPurnima ? '#FEF08A' : isAmavasya ? '#E0E7FF' : '#D1FAE5',
        isGandanta
          ? 'rgba(136, 19, 55, 0.9)'
          : isPurnima
            ? 'rgba(120, 53, 15, 0.9)'
            : 'rgba(15, 23, 42, 0.88)',
        isGandanta ? '#FB7185' : isPurnima ? '#FBBF24' : '#818CF8',
        17,
        maxAniso
      );
      const spr = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
      );
      spr.position.set(pos.x, pos.y + 0.11 + (idx % 2) * 0.055, pos.z);
      spr.scale.set(0.58, 0.128, 1);
      spr.renderOrder = 5;
      group.add(spr);
    }
  });

  return group;
}

export function buildPrecessionSayanaGroup(options: {
  ayanamsaDeg: number;
  precessionYears: number;
  isDark: boolean;
  isEn: boolean;
  maxAniso: number;
}): THREE.Group {
  const { ayanamsaDeg, precessionYears, isDark, isEn, maxAniso } = options;
  const group = new THREE.Group();

  // ~50.29 arcseconds/year clockwise/retrograde equinoctial drift relative to fixed Nirayana zodiac
  const driftDeg = precessionYears * (50.29 / 3600);
  const totalShiftDeg = ayanamsaDeg - driftDeg;

  // 1. Secondary Sayana (Tropical) Translucent Ring offset around Nirayana Ecliptic
  const sayanaGroup = new THREE.Group();
  sayanaGroup.rotation.y = -totalShiftDeg * DEG2RAD;

  const outerTorus = new THREE.Mesh(
    new THREE.TorusGeometry(1.62, 0.008, 10, 96),
    new THREE.MeshBasicMaterial({
      color: isDark ? 0x34d399 : 0x059669,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  outerTorus.rotation.x = Math.PI / 2;
  outerTorus.position.y = 0.032;
  sayanaGroup.add(outerTorus);

  // 12 Sayana spoke ticks & Aries 0° Vernal Equinox Vernier Beacon
  const spokeVerts: number[] = [];
  for (let i = 0; i < 12; i++) {
    const rad = i * 30 * DEG2RAD;
    spokeVerts.push(
      Math.cos(rad) * 1.48,
      0.032,
      Math.sin(rad) * 1.48,
      Math.cos(rad) * 1.66,
      0.032,
      Math.sin(rad) * 1.66
    );
  }
  const spokeGeo = new THREE.BufferGeometry();
  spokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(spokeVerts, 3));
  sayanaGroup.add(
    new THREE.LineSegments(
      spokeGeo,
      new THREE.LineBasicMaterial({
        color: isDark ? 0x6ee7b7 : 0x047857,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      })
    )
  );

  // Sayana 0° Vernal Equinox Marker
  const eqMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.036, 0),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  eqMarker.position.set(1.62, 0.04, 0);
  sayanaGroup.add(eqMarker);

  const eqTex = makeTagTexture(
    isEn
      ? `♈ Sayana 0° (${totalShiftDeg.toFixed(1)}°)`
      : `♈ सायन संपात (${totalShiftDeg.toFixed(1)}°)`,
    '#ECFDF5',
    'rgba(6, 78, 59, 0.92)',
    '#34D399',
    17,
    maxAniso
  );
  const eqSpr = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: eqTex, transparent: true, depthWrite: false })
  );
  eqSpr.position.set(1.74, 0.14, 0);
  eqSpr.scale.set(0.62, 0.135, 1);
  eqSpr.renderOrder = 5;
  sayanaGroup.add(eqSpr);

  // Arc connecting Nirayana 0° (Ashwini) to Sayana 0° along the ecliptic
  const arcPts: THREE.Vector3[] = [];
  const absShift = Math.min(350, Math.abs(totalShiftDeg));
  const arcSign = totalShiftDeg >= 0 ? 1 : -1;
  const arcSteps = 24;
  for (let s = 0; s <= arcSteps; s++) {
    const a = (s / arcSteps) * absShift * arcSign * DEG2RAD;
    arcPts.push(new THREE.Vector3(Math.cos(a) * 1.58, 0.045, Math.sin(a) * 1.58));
  }
  const ayanArc = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(arcPts),
    new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  group.add(ayanArc);
  group.add(sayanaGroup);

  // 2. Deep-Time Precession Polar Circle (23.4° cone around Ecliptic North Pole)
  const poleY = 1.62;
  const poleConeR = 0.68;

  const poleRing = new THREE.Mesh(
    new THREE.TorusGeometry(poleConeR, 0.006, 8, 72),
    new THREE.MeshBasicMaterial({
      color: isDark ? 0x7dd3fc : 0x0284c7,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
  );
  poleRing.rotation.x = Math.PI / 2;
  poleRing.position.y = poleY;
  group.add(poleRing);

  // Precessing Earth Polar Axis Pointer (sweeps 360° per 25,772 years)
  const poleAngleRad = (precessionYears / 25772) * Math.PI * 2;
  const poleTip = new THREE.Vector3(
    Math.cos(poleAngleRad) * poleConeR,
    poleY,
    Math.sin(poleAngleRad) * poleConeR
  );
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    poleTip,
  ]);
  const axisLine = new THREE.Line(
    axisGeo,
    new THREE.LineBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    })
  );
  group.add(axisLine);

  const axisPtr = new THREE.Mesh(
    new THREE.ConeGeometry(0.032, 0.09, 14),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  axisPtr.position.copy(poleTip);
  axisPtr.lookAt(poleTip.clone().multiplyScalar(2));
  axisPtr.rotateX(Math.PI / 2);
  group.add(axisPtr);

  // Fixed North Star Landmarks along the Precession Circle: Dhruva (Polaris at 0yr) & Abhijit (Vega ~ -12,000yr)
  const northStars = [
    {
      angleRad: 0,
      label: isEn ? '✦ Dhruva (Polaris)' : '✦ ध्रुव तारा (वर्तमान)',
      hex: 0xfef08a,
    },
    {
      angleRad: (-12000 / 25772) * Math.PI * 2,
      label: isEn ? '✶ Abhijit (Vega · ~12k BCE)' : '✶ अभिजित (वेगा · १२००० ई.पू.)',
      hex: 0x38bdf8,
    },
  ];
  northStars.forEach((ns) => {
    const p = new THREE.Vector3(
      Math.cos(ns.angleRad) * poleConeR,
      poleY,
      Math.sin(ns.angleRad) * poleConeR
    );
    const bead = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.025, 0),
      new THREE.MeshBasicMaterial({ color: ns.hex })
    );
    bead.position.copy(p);
    group.add(bead);

    const tex = makeTagTexture(
      ns.label,
      isDark ? '#F8FAFC' : '#0F172A',
      isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)',
      '#38BDF8',
      16,
      maxAniso
    );
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    spr.position.set(p.x, p.y + 0.1, p.z);
    spr.scale.set(0.62, 0.135, 1);
    spr.renderOrder = 5;
    group.add(spr);
  });

  return group;
}

export function buildEclipseShadowConesGroup(options: {
  sunLon: number;
  moonPos: THREE.Vector3 | undefined;
  grahanStatus: ObservatoryGrahanStatus;
  isDark: boolean;
  isEn: boolean;
  maxAniso: number;
}): THREE.Group {
  const { sunLon, moonPos, grahanStatus, isDark, isEn, maxAniso } = options;
  const group = new THREE.Group();

  const sunRad = sunLon * DEG2RAD;
  // Anti-solar direction vector from Earth origin
  const antiSunDir = new THREE.Vector3(-Math.cos(sunRad), 0, -Math.sin(sunRad)).normalize();
  const solarDir = new THREE.Vector3(Math.cos(sunRad), 0, Math.sin(sunRad)).normalize();
  const activeWin = grahanStatus.hasEclipseWindow;

  // 1. Earth's Umbra Core Cone (tapers away from Sun toward Moon ring)
  const umbraLen = 1.68;
  const umbraGeo = new THREE.ConeGeometry(0.085, umbraLen, 28, 1, true);
  // Orient cone base near Earth and tip at umbraLen along +antiSunDir
  const umbraMat = new THREE.MeshBasicMaterial({
    color: activeWin ? 0x9f1239 : isDark ? 0x312e81 : 0x4338ca,
    transparent: true,
    opacity: activeWin ? 0.34 : 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const umbraMesh = new THREE.Mesh(umbraGeo, umbraMat);
  umbraMesh.position.copy(antiSunDir).multiplyScalar(umbraLen * 0.5);
  umbraMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), antiSunDir);
  umbraMesh.renderOrder = 2;
  group.add(umbraMesh);

  // 2. Outer Penumbra Cone flaring softly
  const penLen = 1.72;
  const penGeo = new THREE.ConeGeometry(0.24, penLen, 28, 1, true);
  const penMat = new THREE.MeshBasicMaterial({
    color: activeWin ? 0xe11d48 : isDark ? 0x6366f1 : 0x6d28d9,
    transparent: true,
    opacity: activeWin ? 0.16 : 0.09,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const penMesh = new THREE.Mesh(penGeo, penMat);
  penMesh.position.copy(antiSunDir).multiplyScalar(penLen * 0.5);
  penMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), antiSunDir);
  penMesh.renderOrder = 1;
  group.add(penMesh);

  // 3. Lunar Solar-Eclipse Shadow Cone projecting from Moon toward Earth/Anti-Sun
  if (moonPos && moonPos.lengthSq() > 0.01) {
    const mShadowLen = Math.min(0.75, moonPos.length());
    const mUmbraGeo = new THREE.ConeGeometry(0.068, mShadowLen, 24, 1, true);
    const mUmbraMat = new THREE.MeshBasicMaterial({
      color: grahanStatus.kind === 'solar' ? 0xf59e0b : 0x38bdf8,
      transparent: true,
      opacity: grahanStatus.kind === 'solar' ? 0.38 : 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mShadowMesh = new THREE.Mesh(mUmbraGeo, mUmbraMat);
    mShadowMesh.position.copy(moonPos).addScaledVector(antiSunDir, mShadowLen * 0.5);
    mShadowMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), antiSunDir);
    mShadowMesh.renderOrder = 2;
    group.add(mShadowMesh);
  }

  // Sightline showing Sun -> Earth -> Umbra Axis
  const rayPts = [
    solarDir.clone().multiplyScalar(0.92),
    new THREE.Vector3(0, 0, 0),
    antiSunDir.clone().multiplyScalar(1.75),
  ];
  const rayLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(rayPts),
    new THREE.LineDashedMaterial({
      color: activeWin ? 0xfb7185 : isDark ? 0x818cf8 : 0x4f46e5,
      dashSize: 0.06,
      gapSize: 0.04,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  rayLine.computeLineDistances();
  group.add(rayLine);

  const lblPos = antiSunDir.clone().multiplyScalar(1.36);
  const labelTex = makeTagTexture(
    isEn
      ? activeWin
        ? '🌑 Grahan Shadow Alignment'
        : '◑ Earth Umbra / Penumbra Cone'
      : activeWin
        ? '🌑 ग्रहण छाया संयोग'
        : '◑ भू-प्रच्छाया व उपच्छाया शंकु',
    activeWin ? '#FFE4E6' : isDark ? '#E0E7FF' : '#1E1B4B',
    activeWin
      ? 'rgba(136, 19, 55, 0.92)'
      : isDark
        ? 'rgba(30, 27, 75, 0.88)'
        : 'rgba(238, 242, 255, 0.94)',
    activeWin ? '#FB7185' : '#818CF8',
    16,
    maxAniso
  );
  const spr = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthWrite: false })
  );
  spr.position.set(lblPos.x, 0.22, lblPos.z);
  spr.scale.set(0.64, 0.135, 1);
  spr.renderOrder = 5;
  group.add(spr);

  return group;
}

export function buildBhavaChalitDomeGroup(options: {
  cusps: ObservatoryBhavaCuspItem[];
  shiftedPlanets: ObservatoryChalitShiftItem[];
  nodePositions: Map<string, THREE.Vector3>;
  isDark: boolean;
  isEn: boolean;
  maxAniso: number;
}): THREE.Group {
  const { cusps, shiftedPlanets, nodePositions, isDark, isEn, maxAniso } = options;
  const group = new THREE.Group();
  if (cusps.length !== 12) return group;

  const madhyaVerts: number[] = [];
  const sandhiVerts: number[] = [];

  cusps.forEach((c) => {
    const mRad = c.madhyaLon * DEG2RAD;
    const sRad = c.sandhiLon * DEG2RAD;
    madhyaVerts.push(
      Math.cos(mRad) * 0.42,
      0.014,
      Math.sin(mRad) * 0.42,
      Math.cos(mRad) * 1.54,
      0.014,
      Math.sin(mRad) * 1.54
    );
    sandhiVerts.push(
      Math.cos(sRad) * 0.42,
      0.01,
      Math.sin(sRad) * 0.42,
      Math.cos(sRad) * 1.56,
      0.01,
      Math.sin(sRad) * 1.56
    );

    const tex = makeTagTexture(
      `H${c.houseNumber}`,
      isDark ? '#A7F3D0' : '#065F46',
      isDark ? 'rgba(6, 78, 59, 0.86)' : 'rgba(209, 250, 229, 0.92)',
      '#10B981',
      17,
      maxAniso
    );
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    spr.position.set(Math.cos(mRad) * 1.44, 0.085, Math.sin(mRad) * 1.44);
    spr.scale.set(0.28, 0.08, 1);
    spr.renderOrder = 4;
    group.add(spr);
  });

  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute('position', new THREE.Float32BufferAttribute(madhyaVerts, 3));
  group.add(
    new THREE.LineSegments(
      mGeo,
      new THREE.LineBasicMaterial({
        color: isDark ? 0x34d399 : 0x059669,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    )
  );

  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sandhiVerts, 3));
  const sandhiLines = new THREE.LineSegments(
    sGeo,
    new THREE.LineDashedMaterial({
      color: isDark ? 0xc084fc : 0x9333ea,
      dashSize: 0.04,
      gapSize: 0.03,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
  );
  sandhiLines.computeLineDistances();
  group.add(sandhiLines);

  // Highlight Chalit-shifted natal planets with a golden bridge pointer to their Chalit House Madhya
  shiftedPlanets.forEach((sh) => {
    const pos = nodePositions.get(`natal-${sh.key}`);
    const targetCusp = cusps[sh.chalitHouse - 1];
    if (!pos || !targetCusp) return;
    const mRad = targetCusp.madhyaLon * DEG2RAD;
    const dest = new THREE.Vector3(Math.cos(mRad) * 1.4, 0.14, Math.sin(mRad) * 1.4);
    const mid = pos.clone().add(dest).multiplyScalar(0.5);
    mid.y += 0.18;

    const curve = new THREE.QuadraticBezierCurve3(pos.clone(), mid, dest);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.0055, 6, false),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    group.add(tube);

    const shiftTex = makeTagTexture(
      isEn
        ? `${sh.nameEn}: H${sh.rashiHouse} → H${sh.chalitHouse}`
        : `${sh.nameHi}: भा.${sh.rashiHouse} → ${sh.chalitHouse}`,
      '#FEF3C7',
      'rgba(120, 53, 15, 0.92)',
      '#F59E0B',
      16,
      maxAniso
    );
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: shiftTex, transparent: true, depthWrite: false })
    );
    spr.position.copy(mid);
    spr.scale.set(0.56, 0.125, 1);
    spr.renderOrder = 5;
    group.add(spr);
  });

  return group;
}

export function buildDigbalaPushkaraGroup(options: {
  data: ObservatoryDigbalaPushkaraData;
  nodePositions: Map<string, THREE.Vector3>;
  isDark: boolean;
  isEn: boolean;
  maxAniso: number;
}): THREE.Group {
  const { data, nodePositions, isDark, isEn, maxAniso } = options;
  const group = new THREE.Group();

  // 1. 4 Digbala Directional Strength Poles aligned to Lagna
  data.axes.forEach((ax) => {
    const rad = ax.lonDeg * DEG2RAD;
    const pIn = new THREE.Vector3(Math.cos(rad) * 0.4, 0.015, Math.sin(rad) * 0.4);
    const pOut = new THREE.Vector3(Math.cos(rad) * 1.56, 0.015, Math.sin(rad) * 1.56);
    const ray = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([pIn, pOut]),
      new THREE.LineBasicMaterial({
        color: new THREE.Color(ax.color),
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      })
    );
    group.add(ray);

    const poleGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(ax.color) })
    );
    poleGem.position.copy(pOut);
    group.add(poleGem);

    const label = isEn
      ? `${ax.dir} · ${ax.planetsEn}`
      : `${ax.titleHi.split(' ')[0]} · ${ax.planetsHi}`;
    const tex = makeTagTexture(
      label,
      isDark ? '#F8FAFC' : '#0F172A',
      isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)',
      ax.color,
      16,
      maxAniso
    );
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    spr.position.set(pOut.x, 0.145, pOut.z);
    spr.scale.set(0.6, 0.13, 1);
    spr.renderOrder = 5;
    group.add(spr);
  });

  // 2. 24 Pushkara Navamsha Golden Degree Sparks (1 InstancedMesh)
  if (data.pushkaraLons.length > 0) {
    const sparkGeo = new THREE.OctahedronGeometry(0.022, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.92,
    });
    const inst = new THREE.InstancedMesh(sparkGeo, sparkMat, data.pushkaraLons.length);
    inst.frustumCulled = false;
    const dummy = new THREE.Object3D();
    const sparkR = 1.49;

    data.pushkaraLons.forEach((lon, i) => {
      const rad = lon * DEG2RAD;
      dummy.position.set(Math.cos(rad) * sparkR, 0.024, Math.sin(rad) * sparkR);
      dummy.rotation.y = rad;
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  // Halo ring around any natal planet seated in a nourishing Pushkara Navamsha
  data.natalPushkaraPlanets.forEach((pk: PlanetKey) => {
    const pos = nodePositions.get(`natal-${pk}`);
    if (!pos) return;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.005, 8, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    halo.position.copy(pos);
    halo.rotation.x = Math.PI / 2;
    group.add(halo);
  });

  return group;
}
