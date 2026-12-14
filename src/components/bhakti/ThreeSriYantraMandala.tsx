import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';

interface ThreeSriYantraMandalaProps {
  languageMode: AppLanguageMode;
}

export const ThreeSriYantraMandala: React.FC<ThreeSriYantraMandalaProps> = ({ languageMode }) => {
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
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 30);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.replaceChildren(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    const keyLight = new THREE.DirectionalLight(0xffd780, 1.4);
    keyLight.position.set(12, 16, 20);
    scene.add(ambientLight, keyLight);

    const group = new THREE.Group();

    const torusGeo = new THREE.TorusGeometry(10, 0.4, 16, 100);
    const torusMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.75 });
    const torusMesh = new THREE.Mesh(torusGeo, torusMat);
    group.add(torusMesh);

    const octaGeo = new THREE.OctahedronGeometry(6, 0);
    const octaMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, wireframe: true });
    const octaMesh = new THREE.Mesh(octaGeo, octaMat);
    group.add(octaMesh);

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
        group.rotation.x += 0.005;
        group.rotation.y += 0.008;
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
      torusGeo.dispose();
      torusMat.dispose();
      octaGeo.dispose();
      octaMat.dispose();
      renderer.dispose();
      container.replaceChildren();
    };
  }, []);

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 text-white p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-headline font-bold text-base text-amber-300">
            {pickLang(languageMode, '३D श्री यंत्र व पवित्र ज्यामिति (Three.js)', '3D Sri Yantra Sacred Geometry (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'ध्यान एवं साधना हेतु ड्रैग-सक्षम त्रिमितीय श्री यंत्र मण्डला', 'Interactive drag-to-rotate 3D sacred geometry for meditation')}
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
            ? '3D WebGL preview is unavailable on this browser.'
            : 'इस ब्राउज़र में ३D WebGL दृश्य उपलब्ध नहीं है।'}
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
