import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { calculatePlanetaryAspects, PlanetaryAspectLink } from '../../lib/vedicKundali';

interface ThreePlanetaryAspectWebProps {
  languageMode: AppLanguageMode;
}

export const ThreePlanetaryAspectWeb: React.FC<ThreePlanetaryAspectWebProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const { reducedMotion } = useAppSettings();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { kundali } = useUserProfile();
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
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 14, 22);
    camera.lookAt(0, 0, 0);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.replaceChildren(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    const keyLight = new THREE.DirectionalLight(0xffd780, 1.2);
    keyLight.position.set(10, 18, 14);
    scene.add(ambientLight, keyLight);

    const group = new THREE.Group();
    const sphereGeo = new THREE.SphereGeometry(0.8, 16, 16);
    const sphereMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 });

    // Use consistent natal kundali planets so aspect beams align accurately with natal longitudes
    const sourcePlanets = kundali.planets;
    const posMap = new Map<string, THREE.Vector3>();

    sourcePlanets.forEach((p) => {
      const rad = (p.siderealLon * Math.PI) / 180;
      const r = 9;
      const x = r * Math.cos(rad);
      const z = r * Math.sin(rad);
      const y = Math.sin(rad * 2) * 1.5;

      const pos = new THREE.Vector3(x, y, z);
      posMap.set(p.key, pos);

      const mesh = new THREE.Mesh(sphereGeo, sphereMat);
      mesh.position.copy(pos);
      group.add(mesh);
    });

    const aspectReport = calculatePlanetaryAspects(kundali);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6 });
    const lineGeos: THREE.BufferGeometry[] = [];

    aspectReport.aspects.forEach((link: PlanetaryAspectLink) => {
      const pos1 = posMap.get(link.from.key);
      const pos2 = posMap.get(link.to.key);
      if (pos1 && pos2) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([pos1, pos2]);
        lineGeos.push(lineGeo);
        const line = new THREE.Line(lineGeo, lineMat);
        group.add(line);
      }
    });

    scene.add(group);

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
      group.rotation.y += (e.clientX - prevX) * 0.01;
      group.rotation.x += (e.clientY - prevY) * 0.01;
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

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (!pausedRef.current && !dragging) {
        group.rotation.x += 0.003;
        group.rotation.y += 0.005;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      ro?.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      sphereGeo.dispose();
      sphereMat.dispose();
      lineMat.dispose();
      lineGeos.forEach((g) => g.dispose());
      renderer.dispose();
      container.replaceChildren();
    };
  }, [kundali]);

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 text-white p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-headline font-bold text-base text-amber-300">
            {pickLang(languageMode, '३D ग्रह दृष्टि पिरामिड वेब (Three.js)', '3D Planetary Aspect Pyramidal Web (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'जन्म कुंडली की पारस्परिक दृष्टियों का ड्रैग-सक्षम त्रिआयामी जाल', 'Interactive 3D natal planetary network with Vedic Drishti beams')}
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
            ? '3D WebGL aspect network is unavailable on this browser.'
            : 'इस ब्राउज़र में ३D WebGL दृष्टि जाल उपलब्ध नहीं है।'}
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
