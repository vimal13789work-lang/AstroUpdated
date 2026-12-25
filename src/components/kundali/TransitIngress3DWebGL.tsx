import React, { useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RASHI_SHORT_EN_SYMBOLS } from '../../lib/observatory3d';
import {
  PlanetTransitTrack,
  PlanetaryIngressEvent,
  TransitHorizonDays,
} from '../../lib/planetaryIngress';
import { PlanetKey, RASHI_NAMES_HI } from '../../lib/vedicKundali';

export type TransitViewPreset = 'helix' | 'zodiac-top' | 'timeline-side';

export interface HoveredIngressInfo {
  event: PlanetaryIngressEvent;
  x: number;
  y: number;
}

export interface TransitIngress3DHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetOrbit: () => void;
  setViewPreset: (preset: TransitViewPreset) => void;
  focusIngress: (eventId: string) => void;
}

interface TransitIngress3DWebGLProps {
  tracks: PlanetTransitTrack[];
  ingresses: PlanetaryIngressEvent[];
  horizonDays: TransitHorizonDays;
  anchorDate: Date;
  selectedIngressId: string | null;
  focusedPlanetKey: PlanetKey | null;
  onSelectIngress: (event: PlanetaryIngressEvent) => void;
  onHoverIngress: (info: HoveredIngressInfo | null) => void;
  autoRotate: boolean;
  isDark: boolean;
  isEn: boolean;
  onWebGLUnavailable: () => void;
  focusRequest?: { eventId: string; nonce: number } | null;
}

const BASE_Y = -1.2;
const TIMELINE_SPAN = 2.4;
const DIAL_RADIUS = 1.68;

// Reusable module-scope math helpers (zero per-frame GC allocations)
const _mouse = new THREE.Vector2();
const _vGoalPos = new THREE.Vector3();
const _vGoalTarget = new THREE.Vector3();
const _vOffset = new THREE.Vector3();
const _vProj = new THREE.Vector3();
const _vNodeWorld = new THREE.Vector3();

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

function lonToXZ(lonDeg: number, radius: number): [number, number] {
  const rad = (lonDeg * Math.PI) / 180;
  return [radius * Math.cos(rad), radius * Math.sin(rad)];
}

function daysToY(daysFromAnchor: number, horizonDays: number): number {
  const ratio = Math.max(0, Math.min(1, daysFromAnchor / Math.max(1, horizonDays)));
  return BASE_Y + ratio * TIMELINE_SPAN;
}

function createZodiacDialTexture(isDark: boolean, maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(cx, cy, 480, 0, Math.PI * 2);
  ctx.arc(cx, cy, 412, 0, Math.PI * 2, true);
  ctx.fillStyle = isDark ? 'rgba(20, 184, 166, 0.12)' : 'rgba(13, 148, 136, 0.08)';
  ctx.fill();

  for (let i = 0; i < 72; i++) {
    const ang = (i * 5 * Math.PI) / 180;
    const isBoundary = i % 6 === 0;
    const rIn = isBoundary ? 410 : i % 2 === 0 ? 436 : 452;
    const rOut = 480;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
    ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
    ctx.strokeStyle = isBoundary
      ? isDark
        ? 'rgba(245, 158, 11, 0.85)'
        : 'rgba(180, 83, 9, 0.78)'
      : isDark
        ? 'rgba(148, 163, 184, 0.3)'
        : 'rgba(71, 85, 105, 0.25)';
    ctx.lineWidth = isBoundary ? 3 : 1.3;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createBadgeSpriteTexture(
  label: string,
  options: {
    textColor: string;
    bgColor: string;
    borderColor: string;
    fontSize?: number;
  },
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  ctx.fillStyle = options.bgColor;
  ctx.beginPath();
  ctx.roundRect(8, 10, 240, 44, 14);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = options.borderColor;
  ctx.stroke();

  ctx.fillStyle = options.textColor;
  ctx.font = `600 ${options.fontSize ?? 22}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function formatMilestoneLabel(anchorDate: Date, daysOffset: number, isEn: boolean): string {
  const d = new Date(anchorDate.getTime() + daysOffset * 86400000);
  return d.toLocaleDateString(isEn ? 'en-US' : 'hi-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export const TransitIngress3DWebGL = React.forwardRef<
  TransitIngress3DHandle,
  TransitIngress3DWebGLProps
>(
  (
    {
      tracks,
      ingresses,
      horizonDays,
      anchorDate,
      selectedIngressId,
      focusedPlanetKey,
      onSelectIngress,
      onHoverIngress,
      autoRotate,
      isDark,
      isEn,
      onWebGLUnavailable,
      focusRequest,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const onSelectRef = useRef(onSelectIngress);
    onSelectRef.current = onSelectIngress;
    const onHoverRef = useRef(onHoverIngress);
    onHoverRef.current = onHoverIngress;
    const onUnavailRef = useRef(onWebGLUnavailable);
    onUnavailRef.current = onWebGLUnavailable;

    const autoRotateRef = useRef(autoRotate);
    autoRotateRef.current = autoRotate;
    const selectedIdRef = useRef(selectedIngressId);
    selectedIdRef.current = selectedIngressId;

    const runtimeRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      isSoftwareGl: boolean;
      goalActive: boolean;
      hoverEventId: string | null;
      nodeGroupMap: Map<
        string,
        {
          group: THREE.Group;
          halo: THREE.Mesh;
          coreMat: THREE.MeshStandardMaterial;
          haloMat: THREE.MeshBasicMaterial;
          worldPos: THREE.Vector3;
        }
      >;
      selectionPlaneRing: THREE.Mesh | null;
      requestRender: () => void;
      setPreset: (preset: TransitViewPreset) => void;
      focusEvent: (eventId: string) => void;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        const rt = runtimeRef.current;
        if (!rt) return;
        _vOffset.copy(rt.camera.position).sub(rt.controls.target);
        _vOffset.multiplyScalar(0.78);
        if (_vOffset.length() < rt.controls.minDistance) {
          _vOffset.setLength(rt.controls.minDistance);
        }
        _vGoalTarget.copy(rt.controls.target);
        _vGoalPos.copy(rt.controls.target).add(_vOffset);
        rt.goalActive = true;
        rt.requestRender();
      },
      zoomOut: () => {
        const rt = runtimeRef.current;
        if (!rt) return;
        _vOffset.copy(rt.camera.position).sub(rt.controls.target);
        _vOffset.multiplyScalar(1.26);
        if (_vOffset.length() > rt.controls.maxDistance) {
          _vOffset.setLength(rt.controls.maxDistance);
        }
        _vGoalTarget.copy(rt.controls.target);
        _vGoalPos.copy(rt.controls.target).add(_vOffset);
        rt.goalActive = true;
        rt.requestRender();
      },
      resetOrbit: () => {
        runtimeRef.current?.setPreset('helix');
      },
      setViewPreset: (preset) => {
        runtimeRef.current?.setPreset(preset);
      },
      focusIngress: (eventId) => {
        runtimeRef.current?.focusEvent(eventId);
      },
    }));

    // Build / rebuild Three.js scene when timeline geometry or theme changes
    useEffect(() => {
      const mount = mountRef.current;
      if (!mount) return;

      const glCheck = detectSoftwareWebGL();
      if (!glCheck.supported) {
        onUnavailRef.current();
        return;
      }

      const width = Math.max(mount.clientWidth, 320);
      const height = Math.max(mount.clientHeight, 320);

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !glCheck.isSoftware,
          alpha: false,
          powerPreference: 'high-performance',
        });
      } catch {
        onUnavailRef.current();
        return;
      }

      const isNarrowInit = width < 640;
      let activeDpr = glCheck.isSoftware
        ? 1
        : Math.min(window.devicePixelRatio || 1, isNarrowInit ? 1.5 : 2);
      renderer.setPixelRatio(activeDpr);
      renderer.setSize(width, height, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isDark ? 1.15 : 1.04;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';

      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const scene = new THREE.Scene();
      const bgHex = isDark ? 0x081115 : 0xf7f2e8;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, 0.042);

      // Mandatory PMREM RoomEnvironment for physical metallic sheen
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = isDark ? 0.85 : 0.72;

      const camera = new THREE.PerspectiveCamera(isNarrowInit ? 46 : 42, width / height, 0.1, 60);
      camera.position.set(
        isNarrowInit ? 4.1 : 3.55,
        isNarrowInit ? 2.48 : 2.15,
        isNarrowInit ? 4.2 : 3.65
      );

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 0, 0);
      controls.enableDamping = !glCheck.isSoftware;
      controls.dampingFactor = 0.06;
      controls.rotateSpeed = isNarrowInit ? 0.95 : 0.85;
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
      controls.minDistance = 2.0;
      controls.maxDistance = 10.5;
      controls.maxPolarAngle = Math.PI * 0.78;
      controls.autoRotate = autoRotateRef.current && !glCheck.isSoftware;
      controls.autoRotateSpeed = 0.55;
      controls.update();

      // Lighting: warm solar key + cool celestial hemisphere fill
      const hemiLight = new THREE.HemisphereLight(
        isDark ? 0x99f6e4 : 0xfff8eb,
        isDark ? 0x0f172a : 0xd6cbb8,
        isDark ? 0.85 : 0.95
      );
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffedd5, isDark ? 1.7 : 1.5);
      keyLight.position.set(5, 8, 4);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x5eead4, isDark ? 0.75 : 0.45);
      rimLight.position.set(-5, 3, -4);
      scene.add(rimLight);

      // Disposable asset registries
      const disposables: { dispose: () => void }[] = [envRT, pmrem];
      const trackDisposable = <T extends { dispose: () => void }>(item: T): T => {
        disposables.push(item);
        return item;
      };

      // 1. Base Ecliptic Zodiac Dial & Degree Ring
      const dialTex = trackDisposable(createZodiacDialTexture(isDark, maxAniso));
      const dialGeo = trackDisposable(new THREE.RingGeometry(1.48, DIAL_RADIUS + 0.14, 96));
      const dialMat = trackDisposable(
        new THREE.MeshBasicMaterial({
          map: dialTex,
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const dialMesh = new THREE.Mesh(dialGeo, dialMat);
      dialMesh.rotation.x = -Math.PI / 2;
      dialMesh.position.y = BASE_Y;
      scene.add(dialMesh);

      // Inner base disc & subtle central chronological pillar
      const corePillarGeo = trackDisposable(
        new THREE.CylinderGeometry(0.025, 0.04, TIMELINE_SPAN + 0.16, 20)
      );
      const corePillarMat = trackDisposable(
        new THREE.MeshStandardMaterial({
          color: isDark ? 0xf59e0b : 0xb45309,
          metalness: 0.75,
          roughness: 0.25,
          emissive: isDark ? 0x78350f : 0x92400e,
          emissiveIntensity: 0.25,
        })
      );
      const corePillar = new THREE.Mesh(corePillarGeo, corePillarMat);
      corePillar.position.y = BASE_Y + TIMELINE_SPAN * 0.5;
      scene.add(corePillar);

      // 2. 12 Vertical Rashi Boundary Gate Pillars + Base Zodiac Sprites
      const meridianPositions: number[] = [];
      for (let i = 0; i < 12; i++) {
        const deg = i * 30;
        const [bx, bz] = lonToXZ(deg, DIAL_RADIUS - 0.04);
        meridianPositions.push(bx, BASE_Y, bz, bx, BASE_Y + TIMELINE_SPAN, bz);

        // Radial tick on base plane from center to rim
        const [ix, iz] = lonToXZ(deg, 0.52);
        meridianPositions.push(ix, BASE_Y, iz, bx, BASE_Y, bz);

        // Bilingual Rashi badge placed at midpoint of each 30° sector
        const midDeg = deg + 15;
        const [sx, sz] = lonToXZ(midDeg, DIAL_RADIUS + 0.26);
        const sym = RASHI_SHORT_EN_SYMBOLS[i];
        const label = isEn
          ? `${sym?.sym ?? ''} ${sym?.code ?? ''}`
          : `${sym?.sym ?? ''} ${RASHI_NAMES_HI[i] ?? ''}`;
        const sprTex = trackDisposable(
          createBadgeSpriteTexture(
            label,
            {
              textColor: isDark ? '#f8fafc' : '#1e293b',
              bgColor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 251, 242, 0.9)',
              borderColor: isDark ? 'rgba(45, 212, 191, 0.4)' : 'rgba(180, 83, 9, 0.35)',
              fontSize: 22,
            },
            maxAniso
          )
        );
        const sprMat = trackDisposable(
          new THREE.SpriteMaterial({ map: sprTex, transparent: true, depthWrite: false })
        );
        const sprite = new THREE.Sprite(sprMat);
        sprite.position.set(sx, BASE_Y + 0.06, sz);
        sprite.scale.set(0.42, 0.11, 1);
        scene.add(sprite);
      }

      const meridianGeo = trackDisposable(new THREE.BufferGeometry());
      meridianGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(meridianPositions, 3)
      );
      const meridianMat = trackDisposable(
        new THREE.LineBasicMaterial({
          color: isDark ? 0x38bdf8 : 0x78716c,
          transparent: true,
          opacity: isDark ? 0.22 : 0.24,
        })
      );
      scene.add(new THREE.LineSegments(meridianGeo, meridianMat));

      // 3. Time Horizon Rings along vertical Y axis
      const timeFractions = [0, 0.25, 0.5, 0.75, 1];
      timeFractions.forEach((frac, idx) => {
        const y = BASE_Y + frac * TIMELINE_SPAN;
        const ringGeo = trackDisposable(
          new THREE.RingGeometry(DIAL_RADIUS - 0.05, DIAL_RADIUS - 0.032, 96)
        );
        const ringMat = trackDisposable(
          new THREE.MeshBasicMaterial({
            color:
              idx === 0
                ? isDark
                  ? 0x2dd4bf
                  : 0x0f766e
                : isDark
                  ? 0xf59e0b
                  : 0xb45309,
            transparent: true,
            opacity: idx === 0 ? 0.55 : 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = y;
        scene.add(ring);

        // Date milestone badge on the front-right side
        const dOffset = Math.round(frac * horizonDays);
        const text =
          idx === 0
            ? isEn
              ? 'Today (+0d)'
              : 'आज (+0 दिन)'
            : `${formatMilestoneLabel(anchorDate, dOffset, isEn)} (+${dOffset}d)`;
        const tex = trackDisposable(
          createBadgeSpriteTexture(
            text,
            {
              textColor: isDark ? '#fde68a' : '#78350f',
              bgColor: isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 247, 237, 0.94)',
              borderColor: isDark ? 'rgba(245, 158, 11, 0.5)' : 'rgba(217, 119, 6, 0.45)',
              fontSize: 19,
            },
            maxAniso
          )
        );
        const mat = trackDisposable(
          new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
        );
        const spr = new THREE.Sprite(mat);
        const [tx, tz] = lonToXZ(45, DIAL_RADIUS + 0.16);
        spr.position.set(tx, y, tz);
        spr.scale.set(0.56, 0.14, 1);
        scene.add(spr);
      });

      // 4. Planetary Trajectory Curves (Real Ephemeris Heliocentric/Geocentric Motion)
      tracks.forEach((track) => {
        if (track.samples.length < 2) return;
        const isDimmed =
          focusedPlanetKey !== null && focusedPlanetKey !== track.planetKey;

        const curvePoints = track.samples.map((s) => {
          const [x, z] = lonToXZ(s.siderealLon, track.orbitBand);
          const y = daysToY(s.daysFromAnchor, horizonDays);
          return new THREE.Vector3(x, y, z);
        });

        const curve = new THREE.CatmullRomCurve3(curvePoints);
        const tubeRadius = focusedPlanetKey === track.planetKey ? 0.019 : 0.012;
        const tubeGeo = trackDisposable(
          new THREE.TubeGeometry(curve, 110, tubeRadius, 6, false)
        );
        const tubeMat = trackDisposable(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(track.color),
            emissive: new THREE.Color(track.color),
            emissiveIntensity: isDimmed ? 0.08 : 0.35,
            metalness: 0.3,
            roughness: 0.38,
            transparent: true,
            opacity: isDimmed ? 0.22 : 0.88,
          })
        );
        scene.add(new THREE.Mesh(tubeGeo, tubeMat));

        // Anchor "Now" Orb on Base Plane
        const [ax, az] = lonToXZ(track.currentLon, track.orbitBand);
        const anchorGeo = trackDisposable(new THREE.SphereGeometry(0.036, 16, 16));
        const anchorMat = trackDisposable(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(track.color),
            emissive: new THREE.Color(track.color),
            emissiveIntensity: isDimmed ? 0.12 : 0.45,
            roughness: 0.28,
            metalness: 0.45,
            transparent: true,
            opacity: isDimmed ? 0.3 : 1,
          })
        );
        const anchorOrb = new THREE.Mesh(anchorGeo, anchorMat);
        anchorOrb.position.set(ax, BASE_Y + 0.02, az);
        scene.add(anchorOrb);
      });

      // 5. Graha Gochar Ingress Milestone Nodes + Raycast Hit Proxies
      const hitProxies: THREE.Mesh[] = [];
      const nodeGroupMap = new Map<
        string,
        {
          group: THREE.Group;
          halo: THREE.Mesh;
          coreMat: THREE.MeshStandardMaterial;
          haloMat: THREE.MeshBasicMaterial;
          worldPos: THREE.Vector3;
        }
      >();

      const trackBandLookup = new Map<PlanetKey, number>();
      tracks.forEach((t) => trackBandLookup.set(t.planetKey, t.orbitBand));

      // Make base "Now" planet orbs tappable on mobile by mapping them to the planet's nearest upcoming ingress
      tracks.forEach((track) => {
        const nextEv = ingresses.find((ev) => ev.planetKey === track.planetKey);
        if (!nextEv) return;
        const [ax, az] = lonToXZ(track.currentLon, track.orbitBand);
        const anchorHitGeo = trackDisposable(new THREE.SphereGeometry(0.21, 10, 10));
        const anchorHitMat = trackDisposable(new THREE.MeshBasicMaterial({ visible: false }));
        const anchorHitMesh = new THREE.Mesh(anchorHitGeo, anchorHitMat);
        anchorHitMesh.position.set(ax, BASE_Y + 0.02, az);
        anchorHitMesh.layers.set(1);
        anchorHitMesh.userData = { ingressEvent: nextEv };
        scene.add(anchorHitMesh);
        hitProxies.push(anchorHitMesh);
      });

      ingresses.forEach((ev) => {
        const band = trackBandLookup.get(ev.planetKey) ?? 1.0;
        const [nx, nz] = lonToXZ(ev.boundaryDeg, band);
        const ny = daysToY(ev.daysFromAnchor, horizonDays);

        const group = new THREE.Group();
        group.position.set(nx, ny, nz);

        const isSelected = ev.id === selectedIdRef.current;
        const isDimmed =
          focusedPlanetKey !== null && focusedPlanetKey !== ev.planetKey;

        const baseRadius =
          ev.speedCategory === 'slow' ? 0.068 : ev.speedCategory === 'medium' ? 0.056 : 0.046;
        const coreGeo = trackDisposable(new THREE.SphereGeometry(baseRadius, 22, 22));
        const coreMat = trackDisposable(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(ev.color),
            emissive: new THREE.Color(ev.color),
            emissiveIntensity: isSelected ? 0.85 : isDimmed ? 0.14 : 0.42,
            metalness: 0.35,
            roughness: 0.22,
            transparent: true,
            opacity: isDimmed ? 0.35 : 1,
          })
        );
        const coreMesh = new THREE.Mesh(coreGeo, coreMat);
        group.add(coreMesh);

        // Dignity / Retrograde Threshold Halo Ring
        const haloColor = ev.isRetrograde
          ? 0xf43f5e
          : ev.dignity === 'exalted' || ev.dignity === 'own'
            ? 0xf59e0b
            : 0x14b8a6;
        const haloGeo = trackDisposable(
          new THREE.TorusGeometry(baseRadius * 1.55, 0.0085, 10, 32)
        );
        const haloMat = trackDisposable(
          new THREE.MeshBasicMaterial({
            color: haloColor,
            transparent: true,
            opacity: isSelected ? 0.98 : isDimmed ? 0.2 : 0.72,
          })
        );
        const haloMesh = new THREE.Mesh(haloGeo, haloMat);
        haloMesh.rotation.x = Math.PI / 2;
        if (isSelected) {
          haloMesh.scale.setScalar(1.3);
        }
        group.add(haloMesh);

        // Invisible Layer-1 Raycast Hit Sphere (generous 0.26 radius for mobile finger taps)
        const hitGeo = trackDisposable(new THREE.SphereGeometry(0.26, 12, 12));
        const hitMat = trackDisposable(new THREE.MeshBasicMaterial({ visible: false }));
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.layers.set(1);
        hitMesh.userData = { ingressEvent: ev };
        group.add(hitMesh);
        hitProxies.push(hitMesh);

        scene.add(group);

        // Radial connector line from node outward to Rashi Boundary Gate Pillar
        const [gx, gz] = lonToXZ(ev.boundaryDeg, DIAL_RADIUS - 0.04);
        const bridgeGeo = trackDisposable(new THREE.BufferGeometry());
        bridgeGeo.setAttribute(
          'position',
          new THREE.Float32BufferAttribute([nx, ny, nz, gx, ny, gz], 3)
        );
        const bridgeMat = trackDisposable(
          new THREE.LineBasicMaterial({
            color: new THREE.Color(ev.color),
            transparent: true,
            opacity: isDimmed ? 0.14 : 0.45,
          })
        );
        scene.add(new THREE.Line(bridgeGeo, bridgeMat));

        nodeGroupMap.set(ev.id, {
          group,
          halo: haloMesh,
          coreMat,
          haloMat,
          worldPos: new THREE.Vector3(nx, ny, nz),
        });
      });

      // 6. Selected Event Horizontal Time-Plane Ring
      const selRingGeo = trackDisposable(
        new THREE.RingGeometry(0.55, DIAL_RADIUS - 0.02, 72)
      );
      const selRingMat = trackDisposable(
        new THREE.MeshBasicMaterial({
          color: isDark ? 0xfbbf24 : 0xd97706,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const selectionPlaneRing = new THREE.Mesh(selRingGeo, selRingMat);
      selectionPlaneRing.rotation.x = -Math.PI / 2;
      selectionPlaneRing.visible = false;
      scene.add(selectionPlaneRing);

      if (selectedIdRef.current) {
        const entry = nodeGroupMap.get(selectedIdRef.current);
        if (entry) {
          selectionPlaneRing.visible = true;
          selectionPlaneRing.position.y = entry.worldPos.y;
        }
      }

      // Raycaster (Layer 1 hit proxies only)
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);

      let needsRender = true;
      let rafId = 0;
      let lastTime = performance.now();
      let downPos = { x: 0, y: 0 };

      const requestRender = () => {
        needsRender = true;
      };

      const setPreset = (preset: TransitViewPreset) => {
        const isNarrowNow = renderer.domElement.clientWidth < 640;
        _vGoalTarget.set(0, 0, 0);
        if (preset === 'zodiac-top') {
          _vGoalPos.set(0.01, isNarrowNow ? 5.8 : 5.2, 0.65);
        } else if (preset === 'timeline-side') {
          _vGoalPos.set(isNarrowNow ? 5.15 : 4.55, 0.25, 0.15);
        } else {
          _vGoalPos.set(
            isNarrowNow ? 4.1 : 3.55,
            isNarrowNow ? 2.48 : 2.15,
            isNarrowNow ? 4.2 : 3.65
          );
        }
        if (runtimeRef.current) {
          runtimeRef.current.goalActive = true;
        }
        requestRender();
      };

      const focusEvent = (eventId: string) => {
        const rt = runtimeRef.current;
        const entry = nodeGroupMap.get(eventId);
        if (!rt || !entry) return;
        _vNodeWorld.copy(entry.worldPos);
        _vGoalTarget.set(_vNodeWorld.x * 0.35, _vNodeWorld.y * 0.6, _vNodeWorld.z * 0.35);
        const dir = _vNodeWorld.clone();
        dir.y = 0;
        if (dir.lengthSq() < 0.01) dir.set(1, 0, 1);
        dir.normalize();
        _vGoalPos
          .copy(_vNodeWorld)
          .addScaledVector(dir, 2.1)
          .add(new THREE.Vector3(0.45, 0.85, 0.45));
        rt.goalActive = true;
        requestRender();
      };

      runtimeRef.current = {
        renderer,
        scene,
        camera,
        controls,
        isSoftwareGl: glCheck.isSoftware,
        goalActive: false,
        hoverEventId: null,
        nodeGroupMap,
        selectionPlaneRing,
        requestRender,
        setPreset,
        focusEvent,
      };

      const onControlChange = () => {
        requestRender();
      };
      const onControlStart = () => {
        if (runtimeRef.current) runtimeRef.current.goalActive = false;
      };
      controls.addEventListener('change', onControlChange);
      controls.addEventListener('start', onControlStart);

      const updateHover = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(_mouse, camera);
        const hits = raycaster.intersectObjects(hitProxies, false);
        const rt = runtimeRef.current;
        if (!rt) return;

        if (hits.length > 0) {
          const ev = hits[0].object.userData.ingressEvent as PlanetaryIngressEvent;
          const entry = nodeGroupMap.get(ev.id);
          if (entry) {
            _vProj.copy(entry.worldPos).project(camera);
            const px = ((_vProj.x + 1) * 0.5) * rect.width;
            const py = ((-_vProj.y + 1) * 0.5) * rect.height;
            rt.hoverEventId = ev.id;
            renderer.domElement.style.cursor = 'pointer';
            onHoverRef.current({ event: ev, x: px, y: py });
            requestRender();
            return;
          }
        }

        if (rt.hoverEventId !== null) {
          rt.hoverEventId = null;
          renderer.domElement.style.cursor = 'grab';
          onHoverRef.current(null);
          requestRender();
        }
      };

      const activePointers = new Set<number>();
      let wasMultiTouch = false;

      const onPointerDown = (e: PointerEvent) => {
        activePointers.add(e.pointerId);
        if (activePointers.size > 1) {
          wasMultiTouch = true;
        } else {
          downPos = { x: e.clientX, y: e.clientY };
        }
      };
      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType === 'touch' || activePointers.size > 0) return;
        updateHover(e.clientX, e.clientY);
      };
      const onPointerLeave = () => {
        const rt = runtimeRef.current;
        if (rt && rt.hoverEventId !== null) {
          rt.hoverEventId = null;
          onHoverRef.current(null);
          requestRender();
        }
        renderer.domElement.style.cursor = 'grab';
      };
      const onPointerCancel = (e: PointerEvent) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) wasMultiTouch = false;
      };
      const onPointerUp = (e: PointerEvent) => {
        activePointers.delete(e.pointerId);
        const hadMultiTouch = wasMultiTouch;
        if (activePointers.size === 0) wasMultiTouch = false;
        if (hadMultiTouch) return;
        const dx = e.clientX - downPos.x;
        const dy = e.clientY - downPos.y;
        const maxDistSq = e.pointerType === 'touch' ? 18 * 18 : 8 * 8;
        if (dx * dx + dy * dy > maxDistSq) return;
        const rect = renderer.domElement.getBoundingClientRect();
        _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_mouse, camera);
        const hits = raycaster.intersectObjects(hitProxies, false);
        if (hits.length > 0) {
          const ev = hits[0].object.userData.ingressEvent as PlanetaryIngressEvent;
          onSelectRef.current(ev);
          focusEvent(ev.id);
        }
      };

      renderer.domElement.style.cursor = 'grab';
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerleave', onPointerLeave);
      renderer.domElement.addEventListener('pointercancel', onPointerCancel);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      const resizeObs = new ResizeObserver((entries) => {
        const ent = entries[0];
        if (!ent) return;
        const w = Math.max(ent.contentRect.width, 280);
        const h = Math.max(ent.contentRect.height, 280);
        camera.fov = w < 640 ? 46 : 42;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        requestRender();
      });
      resizeObs.observe(mount);

      let timerId: number | null = null;
      let avgFrameMs = 16.6;
      let slowFrameStreak = 0;
      const tick = (now: number) => {
        const rt = runtimeRef.current;
        if (!rt) return;
        const rawDeltaMs = now - lastTime;
        const dt = Math.min(0.05, Math.max(0.001, rawDeltaMs / 1000));
        lastTime = now;

        const rotating = autoRotateRef.current && !glCheck.isSoftware;
        controls.autoRotate = rotating;

        if (rt.goalActive) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _vGoalPos.x, 7, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _vGoalPos.y, 7, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _vGoalPos.z, 7, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _vGoalTarget.x, 7, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _vGoalTarget.y, 7, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _vGoalTarget.z, 7, dt);
          needsRender = true;
          if (
            camera.position.distanceToSquared(_vGoalPos) < 0.0005 &&
            controls.target.distanceToSquared(_vGoalTarget) < 0.0005
          ) {
            rt.goalActive = false;
          }
        }

        if (controls.update() || rotating) {
          needsRender = true;
        }

        if (needsRender) {
          needsRender = false;
          if (!glCheck.isSoftware && rawDeltaMs > 4 && rawDeltaMs < 120) {
            avgFrameMs = avgFrameMs * 0.85 + rawDeltaMs * 0.15;
            if (avgFrameMs > 28 && activeDpr > 1) {
              slowFrameStreak += 1;
              if (slowFrameStreak >= 10) {
                slowFrameStreak = 0;
                activeDpr = Math.max(1, Number((activeDpr - 0.25).toFixed(2)));
                renderer.setPixelRatio(activeDpr);
                const w = Math.max(mount.clientWidth, 280);
                const h = Math.max(mount.clientHeight, 280);
                renderer.setSize(w, h, false);
              }
            } else {
              slowFrameStreak = 0;
            }
          }
          renderer.render(scene, camera);
        }

        if (glCheck.isSoftware) {
          timerId = window.setTimeout(() => {
            rafId = requestAnimationFrame(tick);
          }, 90);
        } else {
          rafId = requestAnimationFrame(tick);
        }
      };

      rafId = requestAnimationFrame(tick);

      return () => {
        cancelAnimationFrame(rafId);
        if (timerId !== null) clearTimeout(timerId);
        resizeObs.disconnect();
        controls.removeEventListener('change', onControlChange);
        controls.removeEventListener('start', onControlStart);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
        renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        controls.dispose();
        disposables.forEach((d) => {
          try {
            d.dispose();
          } catch {
            // ignore
          }
        });
        renderer.dispose();
        runtimeRef.current = null;
      };
    }, [tracks, ingresses, horizonDays, anchorDate, focusedPlanetKey, isDark, isEn]);

    // Sync selection highlight without tearing down Three.js scene
    useEffect(() => {
      const rt = runtimeRef.current;
      if (!rt) return;

      rt.nodeGroupMap.forEach((entry, id) => {
        const isSel = id === selectedIngressId;
        entry.coreMat.emissiveIntensity = isSel ? 0.92 : 0.42;
        entry.haloMat.opacity = isSel ? 0.98 : 0.72;
        entry.halo.scale.setScalar(isSel ? 1.35 : 1.0);
      });

      if (rt.selectionPlaneRing) {
        const selEntry = selectedIngressId ? rt.nodeGroupMap.get(selectedIngressId) : null;
        if (selEntry) {
          rt.selectionPlaneRing.visible = true;
          rt.selectionPlaneRing.position.y = selEntry.worldPos.y;
        } else {
          rt.selectionPlaneRing.visible = false;
        }
      }

      rt.requestRender();
    }, [selectedIngressId]);

    // Sync focus requests
    useEffect(() => {
      if (!focusRequest) return;
      runtimeRef.current?.focusEvent(focusRequest.eventId);
    }, [focusRequest]);

    return (
      <div
        ref={mountRef}
        className="w-full h-full relative touch-none select-none"
        aria-label={
          isEn
            ? '3D Planetary Ingress (Graha Gochar) Timeline Model'
            : '३D ग्रह गोचर (राशि परिवर्तन) समयरेखा मॉडल'
        }
      />
    );
  }
);

TransitIngress3DWebGL.displayName = 'TransitIngress3DWebGL';
