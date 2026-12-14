import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';

interface ThreeCelestialOrreryProps {
  languageMode: AppLanguageMode;
}

export const ThreeCelestialOrrery: React.FC<ThreeCelestialOrreryProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const { reducedMotion } = useAppSettings();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { kundali, transitKundali } = useUserProfile();
  const [isPaused, setIsPaused] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = isPaused || reducedMotion;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = 260;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 28, 35);
    camera.lookAt(0, 0, 0);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.replaceChildren(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const sunLight = new THREE.PointLight(0xffd700, 2, 100);
    scene.add(sunLight);

    const systemGroup = new THREE.Group();
    scene.add(systemGroup);

    const sunGeometry = new THREE.SphereGeometry(3.5, 32, 32);
    const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const sunMesh = new THREE.Mesh(sunGeometry, sunMaterial);
    systemGroup.add(sunMesh);

    const orbitGeometry = new THREE.RingGeometry(12, 12.2, 64);
    orbitGeometry.rotateX(Math.PI / 2);
    const orbitMaterial = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.3,
    });
    const orbitMesh = new THREE.Mesh(orbitGeometry, orbitMaterial);
    systemGroup.add(orbitMesh);

    const sourcePlanets = transitKundali?.planets?.length ? transitKundali.planets : kundali.planets;
    const getPlanetLon = (key: string) => {
      const p = sourcePlanets.find((item) => item.key === key);
      return p ? (p.siderealLon * Math.PI) / 180 : 0;
    };

    const planetsData = [
      { name: 'Chandra', key: 'moon', color: 0xe2e8f0, distance: 7, size: 0.8, speed: 0.02, baseAngle: getPlanetLon('moon') },
      { name: 'Mangal', key: 'mars', color: 0xf43f5e, distance: 12, size: 1.0, speed: 0.012, baseAngle: getPlanetLon('mars') },
      { name: 'Guru', key: 'jupiter', color: 0xfbbf24, distance: 18, size: 1.8, speed: 0.006, baseAngle: getPlanetLon('jupiter') },
      { name: 'Shani', key: 'saturn', color: 0x60a5fa, distance: 23, size: 1.5, speed: 0.004, baseAngle: getPlanetLon('saturn') },
    ];

    const disposables: Array<{ dispose: () => void }> = [
      sunGeometry,
      sunMaterial,
      orbitGeometry,
      orbitMaterial,
    ];
    const planetMeshes: { mesh: THREE.Mesh; distance: number; angle: number; speed: number }[] = [];

    planetsData.forEach((p) => {
      const geo = new THREE.SphereGeometry(p.size, 16, 16);
      const mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.4 });
      disposables.push(geo, mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(Math.cos(p.baseAngle) * p.distance, 0, Math.sin(p.baseAngle) * p.distance);
      systemGroup.add(mesh);
      planetMeshes.push({ mesh, distance: p.distance, angle: p.baseAngle, speed: p.speed });
    });

    let dragging = false;
    let prevX = 0;
    let prevY = 0;
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      systemGroup.rotation.y += (e.clientX - prevX) * 0.01;
      systemGroup.rotation.x = Math.max(-0.8, Math.min(0.8, systemGroup.rotation.x + (e.clientY - prevY) * 0.006));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const entry = entries[0];
            if (!entry) return;
            const nw = Math.max(160, Math.floor(entry.contentRect.width));
            camera.aspect = nw / height;
            camera.updateProjectionMatrix();
            renderer.setSize(nw, height);
          })
        : null;
    ro?.observe(container);

    let animationFrameId = 0;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (!pausedRef.current) {
        sunMesh.rotation.y += 0.005;
        planetMeshes.forEach((item) => {
          item.angle += item.speed;
          item.mesh.position.x = Math.cos(item.angle) * item.distance;
          item.mesh.position.z = Math.sin(item.angle) * item.distance;
          item.mesh.rotation.y += 0.02;
        });
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      ro?.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      container.replaceChildren();
    };
  }, [kundali, transitKundali]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-headline font-bold text-base text-amber-300">
            {pickLang(languageMode, '३D नवग्रह गोचर खगोल मॉडल (Three.js)', '3D Navagraha Orrery Simulator (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'सौर मण्डल में ग्रहों की वास्तविक गति व स्थिति (ड्रैग कर घुमाएँ)', 'Live planetary orbits mapped to sidereal longitudes (drag to tilt)')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          aria-pressed={isPaused}
          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/30 shrink-0 transition-colors"
        >
          {isPaused ? (isEn ? 'Resume' : 'चलाएँ') : isEn ? 'Pause' : 'रोकें'}
        </button>
      </div>

      {webglError ? (
        <div className="w-full h-[260px] rounded-xl bg-slate-900/70 border border-amber-500/20 flex items-center justify-center text-xs text-slate-300 text-center px-4">
          {isEn
            ? '3D WebGL Orrery is unavailable on this browser.'
            : 'इस ब्राउज़र में ३D WebGL मॉडल उपलब्ध नहीं है।'}
        </div>
      ) : (
        <div
          ref={containerRef}
          className="w-full h-[260px] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing touch-none"
        />
      )}
    </div>
  );
};
