import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';

interface ThreeNakshatraStarmapProps {
  languageMode: AppLanguageMode;
}

export const ThreeNakshatraStarmap: React.FC<ThreeNakshatraStarmapProps> = ({ languageMode }) => {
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
    camera.position.set(0, 0, 30);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.replaceChildren(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const sphereGeo = new THREE.SphereGeometry(12, 16, 16);
    const sphereMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.15 });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    scene.add(sphereMesh);

    const starsGroup = new THREE.Group();
    const starGeo = new THREE.SphereGeometry(0.3, 8, 8);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    for (let i = 0; i < 27; i++) {
      const phi = Math.acos(-1 + (2 * i) / 27);
      const theta = Math.sqrt(27 * Math.PI) * phi;

      const x = 11 * Math.cos(theta) * Math.sin(phi);
      const y = 11 * Math.sin(theta) * Math.sin(phi);
      const z = 11 * Math.cos(phi);

      const star = new THREE.Mesh(starGeo, starMat);
      star.position.set(x, y, z);
      starsGroup.add(star);
    }
    scene.add(starsGroup);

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
      const dx = (e.clientX - prevX) * 0.01;
      const dy = (e.clientY - prevY) * 0.01;
      starsGroup.rotation.y += dx;
      starsGroup.rotation.x += dy;
      sphereMesh.rotation.y += dx * 0.5;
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
        starsGroup.rotation.y += 0.002;
        sphereMesh.rotation.y -= 0.001;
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
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      container.replaceChildren();
    };
  }, []);

  return (
    <div className="rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-950/40 via-slate-900 to-slate-950 text-white p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-headline font-bold text-base text-sky-300">
            {pickLang(languageMode, '३D नक्षत्र तारामंडल आकाश मानचित्र (Three.js)', '3D Nakshatra Constellation Starmap (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, '२७ नक्षत्रों की आकाशीय स्थिति व नक्षत्र मंडल (ड्रैग कर घुमाएँ)', 'Interactive 3D celestial sphere rendering 27 Nakshatras')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          aria-pressed={isPaused}
          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/30 shrink-0 transition-colors"
        >
          {isPaused ? (isEn ? 'Resume' : 'चलाएँ') : isEn ? 'Pause' : 'रोकें'}
        </button>
      </div>

      {webglError ? (
        <div className="w-full h-[260px] rounded-xl bg-slate-900/70 border border-sky-500/20 flex items-center justify-center text-xs text-slate-300 text-center px-4">
          {isEn
            ? '3D WebGL starmap is unavailable on this browser.'
            : 'इस ब्राउज़र में ३D WebGL तारामंडल उपलब्ध नहीं है।'}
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
