import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';

interface ThreeUttarayanGlobeProps {
  languageMode: AppLanguageMode;
}

export const ThreeUttarayanGlobe: React.FC<ThreeUttarayanGlobeProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const { reducedMotion } = useAppSettings();
  const containerRef = useRef<HTMLDivElement | null>(null);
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
    camera.position.set(0, 0, 26);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.replaceChildren(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    const sunLight = new THREE.DirectionalLight(0xfff3c4, 1.35);
    sunLight.position.set(15, 10, 18);
    scene.add(ambientLight, sunLight);

    const group = new THREE.Group();

    const earthGeo = new THREE.SphereGeometry(7, 32, 32);
    const earthMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45, metalness: 0.15 });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.rotation.z = 23.5 * (Math.PI / 180);
    group.add(earthMesh);

    const ringGeo = new THREE.RingGeometry(11, 11.2, 64);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    group.add(ringMesh);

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
      group.rotation.x += (e.clientY - prevY) * 0.008;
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
        earthMesh.rotation.y += 0.005;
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
      earthGeo.dispose();
      earthMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      container.replaceChildren();
    };
  }, []);

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 text-white p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-headline font-bold text-base text-amber-300">
            {pickLang(languageMode, '३D उत्तरायण-दक्षिणायन ग्लोब (Three.js)', '3D Sun-Earth Axial Tilt & Uttarayan Globe (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'सूर्य की उत्तर व दक्षिण गति तथा पृथ्वी का २३.५° अक्षीय झुकाव', 'Interactive 23.5° axial tilt globe visualizing Uttarayan & Dakshinayan')}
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
            ? '3D WebGL globe is unavailable on this browser.'
            : 'इस ब्राउज़र में ३D WebGL ग्लोब उपलब्ध नहीं है।'}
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
