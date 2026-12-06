import * as THREE from 'three';
import { PlanetKey } from './vedicKundali';

// Module-scope scratch objects for zero-GC procedural placement
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export interface ObservatorySharedTextures {
  terraceAlbedoLight: THREE.CanvasTexture;
  terraceAlbedoDark: THREE.CanvasTexture;
  terraceRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  brushedBrassRoughness: THREE.CanvasTexture;
  saturnRing: THREE.CanvasTexture;
  planetMaps: Record<PlanetKey, THREE.CanvasTexture>;
  dispose: () => void;
}

export interface ObservatoryPedestalRig {
  root: THREE.Group;
  terraceMesh: THREE.Mesh;
  terraceMat: THREE.MeshStandardMaterial;
  stoneMat: THREE.MeshStandardMaterial;
  bronzeMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshPhysicalMaterial;
  compassPlateMat: THREE.MeshStandardMaterial;
  starfield: THREE.InstancedMesh;
  starfieldMat: THREE.MeshBasicMaterial;
  vernierTicks: THREE.InstancedMesh;
  vernierMat: THREE.MeshStandardMaterial;
  applyTheme: (isDark: boolean) => void;
}

function makeSeededRand(seedInit: number): () => number {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function createTerraceAlbedoTexture(
  isDark: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const baseGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.52);
  if (isDark) {
    baseGrad.addColorStop(0, '#221C19');
    baseGrad.addColorStop(0.55, '#191412');
    baseGrad.addColorStop(1, '#120E0C');
  } else {
    baseGrad.addColorStop(0, '#EFE2CD');
    baseGrad.addColorStop(0.55, '#E4D2B5');
    baseGrad.addColorStop(1, '#D7C1A1');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle mineral sandstone / basalt speckle
  const rand = makeSeededRand(isDark ? 9042 : 4209);
  for (let i = 0; i < 3600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.8;
    ctx.fillStyle = isDark
      ? `rgba(255, 224, 180, ${0.015 + rand() * 0.03})`
      : `rgba(92, 64, 40, ${0.02 + rand() * 0.04})`;
    ctx.fillRect(x, y, r, r);
  }

  // Concentric Yantra floor masonry rings
  const rings = [120, 210, 310, 410, 480];
  ctx.strokeStyle = isDark
    ? 'rgba(229, 170, 78, 0.16)'
    : 'rgba(110, 9, 28, 0.14)';
  for (let idx = 0; idx < rings.length; idx++) {
    ctx.lineWidth = idx === 2 ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, rings[idx], 0, Math.PI * 2);
    ctx.stroke();
  }

  // 12 radial astronomical floor masonry joints
  ctx.strokeStyle = isDark
    ? 'rgba(143, 211, 204, 0.11)'
    : 'rgba(63, 73, 71, 0.12)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 120);
    ctx.lineTo(cx + Math.cos(a) * 485, cy + Math.sin(a) * 485);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createLinearStoneRoughnessMap(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#C8C8C8';
  ctx.fillRect(0, 0, size, size);

  const rand = makeSeededRand(7781);
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(155 + rand() * 85);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2 + rand() * 4, 2 + rand() * 4);
  }

  // Polished inlaid brass circles (darker in roughness map = glossier)
  ctx.strokeStyle = '#484848';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 155, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  // Linear data texture (NoColorSpace)
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createBrushedBrassRoughnessMap(maxAniso: number): THREE.CanvasTexture {
  const width = 256;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, width, height);

  const rand = makeSeededRand(5512);
  for (let y = 0; y < height; y++) {
    const shade = Math.floor(42 + rand() * 46);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, width, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 12, half, half, half);
  grad.addColorStop(0.0, 'rgba(10, 8, 6, 0.72)');
  grad.addColorStop(0.42, 'rgba(14, 11, 9, 0.38)');
  grad.addColorStop(0.76, 'rgba(18, 14, 11, 0.12)');
  grad.addColorStop(1.0, 'rgba(18, 14, 11, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createSaturnRingTexture(maxAniso: number): THREE.CanvasTexture {
  const width = 512;
  const height = 32;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, width, 0);
  grad.addColorStop(0.0, 'rgba(214, 199, 169, 0.0)');
  grad.addColorStop(0.12, 'rgba(196, 178, 144, 0.55)');
  grad.addColorStop(0.32, 'rgba(232, 218, 188, 0.92)');
  grad.addColorStop(0.48, 'rgba(205, 188, 154, 0.85)');
  // Cassini Division gap
  grad.addColorStop(0.55, 'rgba(55, 48, 40, 0.12)');
  grad.addColorStop(0.61, 'rgba(55, 48, 40, 0.12)');
  grad.addColorStop(0.66, 'rgba(222, 206, 174, 0.86)');
  grad.addColorStop(0.86, 'rgba(198, 182, 152, 0.65)');
  grad.addColorStop(1.0, 'rgba(198, 182, 152, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createPlanetSurfaceTexture(
  key: PlanetKey,
  maxAniso: number
): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(key.charCodeAt(0) * 997 + key.length * 131);

  if (key === 'sun') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#FFF1B8');
    grad.addColorStop(0.5, '#F59E0B');
    grad.addColorStop(1, '#EA580C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 180; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 4 + rand() * 22;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, rand() > 0.45 ? 'rgba(255, 250, 210, 0.55)' : 'rgba(194, 65, 12, 0.45)');
      g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'jupiter') {
    const bands = ['#F3DEC0', '#C98F5B', '#EAD2AF', '#A9633B', '#F0DFC4', '#B97848', '#E7CFAF'];
    bands.forEach((col, i) => {
      const y = (i / bands.length) * height;
      ctx.fillStyle = col;
      ctx.fillRect(0, y, width, height / bands.length + 2);
    });
    // Great Red Spot
    ctx.fillStyle = 'rgba(180, 62, 34, 0.72)';
    ctx.beginPath();
    ctx.ellipse(width * 0.62, height * 0.64, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'saturn') {
    const bands = ['#EAE0C8', '#CDB98F', '#DFD2B4', '#BCA57A', '#E7DCC2'];
    bands.forEach((col, i) => {
      const y = (i / bands.length) * height;
      ctx.fillStyle = col;
      ctx.fillRect(0, y, width, height / bands.length + 2);
    });
  } else if (key === 'mars') {
    ctx.fillStyle = '#C24D2C';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 95; i++) {
      const x = rand() * width;
      const y = 16 + rand() * (height - 32);
      const r = 6 + rand() * 28;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(124, 38, 18, 0.36)' : 'rgba(235, 122, 74, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.4, r * 0.7, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Polar frost caps
    ctx.fillStyle = 'rgba(248, 244, 240, 0.55)';
    ctx.fillRect(0, 0, width, 12);
    ctx.fillRect(0, height - 10, width, 10);
  } else if (key === 'venus') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#F5E7CE');
    grad.addColorStop(0.5, '#DEC08F');
    grad.addColorStop(1, '#EBD6B2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.42)';
    ctx.lineWidth = 8;
    for (let i = 0; i < 9; i++) {
      const y = 24 + i * 24;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(width * 0.3, y - 14, width * 0.7, y + 14, width, y);
      ctx.stroke();
    }
  } else if (key === 'mercury') {
    ctx.fillStyle = '#8F9B97';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 130; i++) {
      const x = rand() * width;
      const y = 12 + rand() * (height - 24);
      const r = 2 + rand() * 10;
      ctx.fillStyle = `rgba(60, 68, 66, ${0.18 + rand() * 0.22})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'rahu' || key === 'ketu') {
    const isRahu = key === 'rahu';
    ctx.fillStyle = isRahu ? '#3B2854' : '#5C2C1D';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 80; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 8 + rand() * 30;
      ctx.fillStyle = isRahu
        ? `rgba(167, 139, 250, ${0.14 + rand() * 0.2})`
        : `rgba(251, 146, 60, ${0.16 + rand() * 0.22})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, width, height);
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

export function createObservatorySharedTextures(
  maxAniso: number
): ObservatorySharedTextures {
  const terraceAlbedoLight = createTerraceAlbedoTexture(false, maxAniso);
  const terraceAlbedoDark = createTerraceAlbedoTexture(true, maxAniso);
  const terraceRoughness = createLinearStoneRoughnessMap(maxAniso);
  const contactShadow = createContactShadowTexture(maxAniso);
  const brushedBrassRoughness = createBrushedBrassRoughnessMap(maxAniso);
  const saturnRing = createSaturnRingTexture(maxAniso);

  const keys: PlanetKey[] = [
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
  const planetMaps = {} as Record<PlanetKey, THREE.CanvasTexture>;
  keys.forEach((k) => {
    planetMaps[k] = createPlanetSurfaceTexture(k, maxAniso);
  });

  return {
    terraceAlbedoLight,
    terraceAlbedoDark,
    terraceRoughness,
    contactShadow,
    brushedBrassRoughness,
    saturnRing,
    planetMaps,
    dispose: () => {
      terraceAlbedoLight.dispose();
      terraceAlbedoDark.dispose();
      terraceRoughness.dispose();
      contactShadow.dispose();
      brushedBrassRoughness.dispose();
      saturnRing.dispose();
      keys.forEach((k) => planetMaps[k].dispose());
    },
  };
}

/**
 * Builds the grounded Jantar Mantar / Samrat Yantra architectural plinth,
 * radial contact shadow, stone courtyard terrace, instanced celestial starfield,
 * and 108 instanced Nakshatra & degree vernier ticks on the ecliptic bezel.
 */
export function buildObservatoryPedestalAndSky(options: {
  textures: ObservatorySharedTextures;
  isDark: boolean;
  isSoftwareGl: boolean;
}): ObservatoryPedestalRig {
  const { textures, isDark, isSoftwareGl } = options;
  const root = new THREE.Group();

  // Materials with explicit >= 0.25 roughness/metalness differentiation
  const stoneMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x2b231e : 0xdccbb2,
    roughness: 0.86,
    metalness: 0.04,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x5c4738 : 0x614634,
    roughness: 0.48,
    metalness: 0.45,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: isDark ? 0xd9ad66 : 0xb5853d,
    metalness: 0.92,
    roughness: 0.22,
    roughnessMap: textures.brushedBrassRoughness,
    anisotropy: 0.8,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  });

  const compassPlateMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x164e49 : 0x004541,
    metalness: 0.55,
    roughness: 0.34,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const terraceMat = new THREE.MeshStandardMaterial({
    map: isDark ? textures.terraceAlbedoDark : textures.terraceAlbedoLight,
    roughnessMap: textures.terraceRoughness,
    roughness: 0.88,
    metalness: 0.04,
  });

  // 1. Stone / Obsidian Observatory Courtyard Terrace at y = -1.78
  const TERRACE_Y = -1.78;
  const terraceGeo = new THREE.CircleGeometry(14.5, 72);
  const terraceMesh = new THREE.Mesh(terraceGeo, terraceMat);
  terraceMesh.rotation.x = -Math.PI / 2;
  terraceMesh.position.y = TERRACE_Y;
  terraceMesh.receiveShadow = !isSoftwareGl;
  root.add(terraceMesh);

  // Outer carved stone parapet rim (subtle architectural perimeter)
  const parapetRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.85, 0.055, 10, 96),
    stoneMat
  );
  parapetRing.rotation.x = Math.PI / 2;
  parapetRing.position.y = TERRACE_Y + 0.03;
  parapetRing.receiveShadow = !isSoftwareGl;
  root.add(parapetRing);

  // 2. Soft Radial Contact Shadow Plane directly above terrace
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const contactShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    contactShadowMat
  );
  contactShadowMesh.rotation.x = -Math.PI / 2;
  contactShadowMesh.position.y = TERRACE_Y + 0.02;
  root.add(contactShadowMesh);

  // 3. Composite 6-Part Samrat Yantra Armillary Pedestal (grounded at TERRACE_Y)
  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(0, TERRACE_Y, 0);

  // Part A: Beveled Octagonal Extruded Sandstone Plinth Base
  const octShape = new THREE.Shape();
  const octR = 0.88;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = Math.cos(a) * octR;
    const y = Math.sin(a) * octR;
    if (i === 0) octShape.moveTo(x, y);
    else octShape.lineTo(x, y);
  }
  octShape.closePath();

  const plinthGeo = new THREE.ExtrudeGeometry(octShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  plinthGeo.rotateX(Math.PI / 2);
  const plinthMesh = new THREE.Mesh(plinthGeo, stoneMat);
  plinthMesh.position.y = 0.145;
  plinthMesh.castShadow = !isSoftwareGl;
  plinthMesh.receiveShadow = !isSoftwareGl;
  plinthGroup.add(plinthMesh);

  // Part B: Lathe-Turned Bronze & Brass Pedestal Column Collar (rises from 0.145 to 0.42)
  const lathePoints = [
    new THREE.Vector2(0.01, 0.145),
    new THREE.Vector2(0.62, 0.145),
    new THREE.Vector2(0.56, 0.21),
    new THREE.Vector2(0.32, 0.27),
    new THREE.Vector2(0.24, 0.36),
    new THREE.Vector2(0.29, 0.41),
    new THREE.Vector2(0.01, 0.41),
  ];
  const collarGeo = new THREE.LatheGeometry(lathePoints, 32);
  const collarMesh = new THREE.Mesh(collarGeo, bronzeMat);
  collarMesh.castShadow = !isSoftwareGl;
  collarMesh.receiveShadow = !isSoftwareGl;
  plinthGroup.add(collarMesh);

  // Part C: Engraved Azimuth Compass Plate inlaid at y = 0.172 (offset >= 0.02 to prevent Z-fighting)
  const compassPlate = new THREE.Mesh(
    new THREE.RingGeometry(0.63, 0.81, 48),
    compassPlateMat
  );
  compassPlate.rotation.x = -Math.PI / 2;
  compassPlate.position.y = 0.172;
  plinthGroup.add(compassPlate);

  // Part D: Four Curved Brushed Brass Meridian Cradle Arms (TubeGeometry) supporting meridian ring
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 6;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cos * 0.52, 0.21, sin * 0.52),
      new THREE.Vector3(cos * 1.18, 0.32, sin * 1.18),
      new THREE.Vector3(cos * 1.56, 0.72, sin * 1.56),
    ]);
    const armGeo = new THREE.TubeGeometry(curve, 18, 0.022, 10, false);
    const armMesh = new THREE.Mesh(armGeo, brassMat);
    armMesh.castShadow = !isSoftwareGl;
    plinthGroup.add(armMesh);
  }

  // Part E: Central Samrat Yantra Gnomon Column & Sundial Triangle rising to center sphere (0,0,0 -> y=1.78 in plinth local)
  const gnomonStalk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.048, 1.46, 16),
    brassMat
  );
  gnomonStalk.position.y = 1.08;
  gnomonStalk.castShadow = !isSoftwareGl;
  plinthGroup.add(gnomonStalk);

  const gnomonFinShape = new THREE.Shape();
  gnomonFinShape.moveTo(0, 0.38);
  gnomonFinShape.lineTo(0.28, 0.38);
  gnomonFinShape.lineTo(0, 0.88);
  gnomonFinShape.closePath();
  const gnomonFinGeo = new THREE.ExtrudeGeometry(gnomonFinShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  gnomonFinGeo.translate(0, 0, -0.009);
  const gnomonFin = new THREE.Mesh(gnomonFinGeo, bronzeMat);
  gnomonFin.castShadow = !isSoftwareGl;
  plinthGroup.add(gnomonFin);

  // Part F: 4 Cardinal Brass Finials on the Terrace Perimeter
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const x = Math.cos(a) * 2.55;
    const z = Math.sin(a) * 2.55;

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.042, 0.18, 12),
      stoneMat
    );
    post.position.set(x, 0.09, z);
    post.castShadow = !isSoftwareGl;
    plinthGroup.add(post);

    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.075, 10),
      brassMat
    );
    tip.position.set(x, 0.215, z);
    plinthGroup.add(tip);
  }

  root.add(plinthGroup);

  // 4. InstancedMesh: 108 Ecliptic Nakshatra (27 gold) & Degree (81 bronze) Vernier Ticks
  const tickCount = 108;
  const tickGeo = new THREE.BoxGeometry(0.032, 0.012, 0.012);
  const vernierMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.82,
    roughness: 0.25,
  });
  const vernierTicks = new THREE.InstancedMesh(tickGeo, vernierMat, tickCount);
  for (let i = 0; i < tickCount; i++) {
    const isNakshatra = i % 4 === 0;
    const deg = (i / tickCount) * 360;
    const rad = (deg * Math.PI) / 180;
    const r = 1.52;
    _dummy.position.set(Math.cos(rad) * r, 0.022, Math.sin(rad) * r);
    _dummy.rotation.set(0, -rad, 0);
    _dummy.scale.set(
      isNakshatra ? 1.55 : 0.72,
      isNakshatra ? 1.4 : 0.8,
      isNakshatra ? 1.3 : 0.85
    );
    _dummy.updateMatrix();
    vernierTicks.setMatrixAt(i, _dummy.matrix);
    _color.setHex(
      isNakshatra
        ? isDark
          ? 0xfcd34d
          : 0xb45309
        : isDark
          ? 0x8fd3cc
          : 0x0f766e
    );
    vernierTicks.setColorAt(i, _color);
  }
  vernierTicks.instanceMatrix.needsUpdate = true;
  if (vernierTicks.instanceColor) vernierTicks.instanceColor.needsUpdate = true;
  vernierTicks.computeBoundingSphere();
  root.add(vernierTicks);

  // 5. InstancedMesh: Celestial Starfield Dome (260 spectral stars)
  const starCount = 260;
  const starGeo = new THREE.OctahedronGeometry(0.036, 0);
  const starfieldMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: isDark ? 0.88 : 0.22,
  });
  const starfield = new THREE.InstancedMesh(starGeo, starfieldMat, starCount);
  const starRand = makeSeededRand(20261205);
  const starPalette = [0xfff6e0, 0xdbeafe, 0xfde68a, 0xa7f3d0, 0xfecdd3];

  for (let i = 0; i < starCount; i++) {
    const theta = starRand() * Math.PI * 2;
    // Keep stars mostly above terrace horizon
    const phi = 0.08 + starRand() * (Math.PI * 0.44);
    const radius = 12.5 + starRand() * 8.5;
    _dummy.position.set(
      radius * Math.cos(phi) * Math.cos(theta),
      radius * Math.sin(phi) - 1.1,
      radius * Math.cos(phi) * Math.sin(theta)
    );
    _dummy.rotation.set(starRand() * Math.PI, starRand() * Math.PI, 0);
    const s = 0.55 + starRand() * 1.15;
    _dummy.scale.setScalar(s);
    _dummy.updateMatrix();
    starfield.setMatrixAt(i, _dummy.matrix);
    _color.setHex(starPalette[i % starPalette.length]);
    starfield.setColorAt(i, _color);
  }
  starfield.instanceMatrix.needsUpdate = true;
  if (starfield.instanceColor) starfield.instanceColor.needsUpdate = true;
  starfield.computeBoundingSphere();
  root.add(starfield);

  const applyTheme = (dark: boolean) => {
    stoneMat.color.setHex(dark ? 0x2b231e : 0xdccbb2);
    bronzeMat.color.setHex(dark ? 0x5c4738 : 0x614634);
    brassMat.color.setHex(dark ? 0xd9ad66 : 0xb5853d);
    compassPlateMat.color.setHex(dark ? 0x164e49 : 0x004541);
    terraceMat.map = dark ? textures.terraceAlbedoDark : textures.terraceAlbedoLight;
    terraceMat.needsUpdate = true;
    starfieldMat.opacity = dark ? 0.88 : 0.22;

    for (let i = 0; i < tickCount; i++) {
      const isNakshatra = i % 4 === 0;
      _color.setHex(
        isNakshatra
          ? dark
            ? 0xfcd34d
            : 0xb45309
          : dark
            ? 0x8fd3cc
            : 0x0f766e
      );
      vernierTicks.setColorAt(i, _color);
    }
    if (vernierTicks.instanceColor) vernierTicks.instanceColor.needsUpdate = true;
  };

  return {
    root,
    terraceMesh,
    terraceMat,
    stoneMat,
    bronzeMat,
    brassMat,
    compassPlateMat,
    starfield,
    starfieldMat,
    vernierTicks,
    vernierMat,
    applyTheme,
  };
}

/**
 * Adds composite secondary & accent astronomical instrument hardware
 * around any planetary orb so every Navagraha is a 3–7 part THREE.Group
 * with >= 0.25 roughness/metalness material contrast.
 */
export function decorateCompositeGrahaAssembly(options: {
  planetGroup: THREE.Group;
  key: PlanetKey;
  orbRadius: number;
  nodeColorHex: string;
  isDark: boolean;
  isTransitRing: boolean;
  isSynastryRing: boolean;
  isSoftwareGl: boolean;
  textures: ObservatorySharedTextures;
}) {
  const {
    planetGroup,
    key,
    orbRadius,
    nodeColorHex,
    isDark,
    isTransitRing,
    isSynastryRing,
    isSoftwareGl,
    textures,
  } = options;

  // High-contrast brushed metallic horological gimbal mount (metalness 0.9, roughness 0.18)
  const collarMat = new THREE.MeshPhysicalMaterial({
    color: isSynastryRing ? 0xe07a5f : isDark ? 0xd8b16a : 0x9b7032,
    metalness: 0.9,
    roughness: 0.18,
    roughnessMap: textures.brushedBrassRoughness,
    anisotropy: 0.75,
    transparent: isTransitRing,
    opacity: isTransitRing ? 0.78 : 1.0,
  });

  // Part 2: Precision Equatorial Declination Gimbal Ring around every Graha
  const gimbalRing = new THREE.Mesh(
    new THREE.TorusGeometry(orbRadius * 1.24, Math.max(0.0028, orbRadius * 0.065), 10, 36),
    collarMat
  );
  gimbalRing.rotation.x = Math.PI / 2.25;
  gimbalRing.rotation.y = 0.28;
  planetGroup.add(gimbalRing);

  // Part 3: Ecliptic Vernier Pivot Pin & North Finial Spire (bottom-to-top instrument axis)
  const axisPin = new THREE.Mesh(
    new THREE.CylinderGeometry(
      Math.max(0.0018, orbRadius * 0.036),
      Math.max(0.0018, orbRadius * 0.036),
      orbRadius * 2.75,
      8
    ),
    collarMat
  );
  axisPin.rotation.z = 0.18;
  planetGroup.add(axisPin);

  const finialCone = new THREE.Mesh(
    new THREE.ConeGeometry(orbRadius * 0.13, orbRadius * 0.34, 8),
    collarMat
  );
  finialCone.position.set(
    -Math.sin(0.18) * orbRadius * 1.45,
    Math.cos(0.18) * orbRadius * 1.45,
    0
  );
  finialCone.rotation.z = 0.18;
  planetGroup.add(finialCone);

  // Part 4+: Planet-Specific Signature Celestial Anatomy
  if (key === 'saturn') {
    const saturnRing = new THREE.Mesh(
      new THREE.RingGeometry(orbRadius * 1.42, orbRadius * 2.45, 48),
      new THREE.MeshStandardMaterial({
        map: textures.saturnRing,
        side: THREE.DoubleSide,
        roughness: 0.58,
        metalness: 0.12,
        transparent: true,
        opacity: isTransitRing ? 0.62 : 0.94,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    saturnRing.rotation.x = Math.PI / 2.45;
    saturnRing.rotation.y = 0.35;
    planetGroup.add(saturnRing);

    const shepherdRim = new THREE.Mesh(
      new THREE.TorusGeometry(orbRadius * 2.48, 0.0022, 8, 48),
      collarMat
    );
    shepherdRim.rotation.x = Math.PI / 2.45;
    shepherdRim.rotation.y = 0.35;
    planetGroup.add(shepherdRim);
  } else if (key === 'sun') {
    // Sculpted 8-point solar corona ring + optical amber atmosphere shell
    const coronaRing = new THREE.Mesh(
      new THREE.TorusGeometry(orbRadius * 1.48, 0.0042, 8, 40),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: isTransitRing ? 0.52 : 0.84,
      })
    );
    coronaRing.rotation.x = Math.PI / 2;
    planetGroup.add(coronaRing);

    const auraMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.32,
      roughness: 0.1,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.78,
      ior: 1.48,
      thickness: 0.6,
      transparent: true,
      opacity: isSoftwareGl ? 0.24 : 0.9,
      depthWrite: false,
    });
    const auraShell = new THREE.Mesh(
      new THREE.SphereGeometry(orbRadius * 1.19, 20, 20),
      auraMat
    );
    auraShell.renderOrder = 2;
    planetGroup.add(auraShell);
  } else if (key === 'jupiter' || key === 'venus') {
    // Orbiting miniature Chandra/Galilean moonlet jewel on fine brass stem
    const moonletMat = new THREE.MeshStandardMaterial({
      color: key === 'jupiter' ? 0xfef3c7 : 0xfbcfe8,
      roughness: 0.52,
      metalness: 0.08,
    });
    const moonlet = new THREE.Mesh(
      new THREE.SphereGeometry(orbRadius * 0.22, 12, 12),
      moonletMat
    );
    moonlet.position.set(orbRadius * 1.56, orbRadius * 0.16, 0);
    planetGroup.add(moonlet);

    const orbitWire = new THREE.Mesh(
      new THREE.TorusGeometry(orbRadius * 1.56, 0.0018, 6, 32),
      collarMat
    );
    orbitWire.rotation.x = Math.PI / 2 - 0.1;
    planetGroup.add(orbitWire);
  } else if (key === 'rahu' || key === 'ketu') {
    // Eclipse shadow crescent arc + faceted nodal crystal
    const crescent = new THREE.Mesh(
      new THREE.TorusGeometry(orbRadius * 1.52, 0.0042, 8, 32, Math.PI * 1.35),
      new THREE.MeshStandardMaterial({
        color: key === 'rahu' ? 0xc084fc : 0xfb923c,
        emissive: key === 'rahu' ? 0x7e22ce : 0xc2410c,
        emissiveIntensity: 0.45,
        roughness: 0.28,
        metalness: 0.65,
      })
    );
    crescent.rotation.x = Math.PI / 2.2;
    crescent.rotation.z = key === 'rahu' ? 0.35 : -2.2;
    planetGroup.add(crescent);

    const nodePrism = new THREE.Mesh(
      new THREE.OctahedronGeometry(orbRadius * 0.28, 0),
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(nodeColorHex),
        roughness: 0.14,
        metalness: 0.22,
        clearcoat: 1.0,
      })
    );
    nodePrism.position.set(0, -orbRadius * 1.48, 0);
    planetGroup.add(nodePrism);
  } else if (key === 'mars' || key === 'mercury') {
    // Equatorial brass meridian sighting band
    const sightingBand = new THREE.Mesh(
      new THREE.TorusGeometry(orbRadius * 1.42, 0.0022, 8, 32),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(nodeColorHex),
        roughness: 0.38,
        metalness: 0.6,
        transparent: true,
        opacity: 0.72,
      })
    );
    sightingBand.rotation.y = Math.PI / 4;
    planetGroup.add(sightingBand);
  }
}
