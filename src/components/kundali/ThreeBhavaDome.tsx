import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';

interface ThreeBhavaDomeProps {
  languageMode: AppLanguageMode;
}

export const ThreeBhavaDome: React.FC<ThreeBhavaDomeProps> = ({ languageMode }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const { reducedMotion } = useAppSettings();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = isPaused || reducedMotion;
  const isEn = languageMode === 'en';

  const toggleFullscreen = useCallback(async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    if (next) {
      try {
        if (cardRef.current && document.fullscreenEnabled && !document.fullscreenElement) {
          await cardRef.current.requestFullscreen?.();
        }
      } catch {
        // Fallback to fixed overlay
      }
    } else {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen?.();
        }
      } catch {
        // ignore
      }
    }
  }, [isFullscreen]);

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isFullscreen, toggleFullscreen]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 260;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 15, 28);
    camera.lookAt(0, 0, 0);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.replaceChildren(renderer.domElement);

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const entry = entries[0];
            if (!entry) return;
            const nw = Math.max(100, Math.floor(entry.contentRect.width));
            const nh = Math.max(100, Math.floor(entry.contentRect.height));
            camera.aspect = nw / nh;
            camera.updateProjectionMatrix();
            renderer.setSize(nw, nh);
          })
        : null;
    ro?.observe(container);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const sphereGeometry = new THREE.SphereGeometry(12, 24, 24);
    const sphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x4f46e5,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    });
    const sphereMesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
    scene.add(sphereMesh);

    const group = new THREE.Group();
    const curve = new THREE.EllipseCurve(0, 0, 12, 12, 0, Math.PI * 2, false, 0);
    const points = curve.getPoints(50);
    const sharedArcGeom = new THREE.BufferGeometry().setFromPoints(
      points.map((p) => new THREE.Vector3(p.x, 0, p.y))
    );
    const ascMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.9 });
    const otherMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4 });

    for (let i = 0; i < 12; i++) {
      const line = new THREE.Line(sharedArcGeom, i === 0 ? ascMat : otherMat);
      line.rotation.y = (i * Math.PI) / 6;
      group.add(line);
    }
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
      const dx = (e.clientX - prevX) * 0.01;
      const dy = (e.clientY - prevY) * 0.008;
      group.rotation.y += dx;
      group.rotation.x = Math.max(-0.8, Math.min(0.8, group.rotation.x + dy));
      sphereMesh.rotation.y += dx;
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

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (!pausedRef.current && !dragging) {
        group.rotation.y += 0.003;
        sphereMesh.rotation.y -= 0.001;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      ro?.disconnect();
      cancelAnimationFrame(frameId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      sphereGeometry.dispose();
      sphereMaterial.dispose();
      sharedArcGeom.dispose();
      ascMat.dispose();
      otherMat.dispose();
      renderer.dispose();
      container.replaceChildren();
    };
  }, []);

  return (
    <div
      ref={cardRef}
      className={`rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white shadow-sm flex flex-col justify-between gap-3 ${
        isFullscreen
          ? 'fixed inset-0 z-[100] w-screen h-[100dvh] p-4 sm:p-6 shadow-2xl'
          : 'p-5'
      } transition-all duration-150 motion-reduce:transition-none`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline font-bold text-base text-sky-300">
            {pickLang(languageMode, '३D भाव कस्प स्फीयर (Three.js Bhava Dome)', '3D Bhava Cusp Celestial Dome (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'द्वादश भावों के विभाजन का ड्रैग-सक्षम त्रिआयामी दृश्य', 'Interactive spatial 3D meridian house cusp projection')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-pressed={isPaused}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/30 whitespace-nowrap transition-colors"
          >
            {isPaused ? (isEn ? 'Resume' : 'चलाएँ') : isEn ? 'Pause' : 'रोकें'}
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={
              isFullscreen
                ? isEn
                  ? 'Exit Fullscreen'
                  : 'फुलस्क्रीन बंद करें'
                : isEn
                  ? 'Fullscreen 3D'
                  : 'पूर्णस्क्रीन ३D'
            }
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              isFullscreen
                ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md'
                : 'bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 border border-sky-500/30'
            } motion-reduce:transition-none`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
            </span>
            <span>{isFullscreen ? (isEn ? 'Exit' : 'बंद') : (isEn ? 'Fullscreen' : 'पूर्णस्क्रीन')}</span>
          </button>
        </div>
      </div>

      {webglError ? (
        <div className="w-full h-[260px] rounded-xl bg-slate-900/70 border border-sky-500/20 flex items-center justify-center text-xs text-slate-300 text-center px-4">
          {isEn
            ? '3D WebGL Bhava Dome is unavailable on this browser.'
            : 'इस ब्राउज़र में ३D WebGL भाव डोम उपलब्ध नहीं है।'}
        </div>
      ) : (
        <div
          ref={containerRef}
          className={`w-full rounded-xl overflow-hidden cursor-grab active:cursor-grabbing touch-none ${
            isFullscreen ? 'flex-1 min-h-[320px]' : 'h-[260px]'
          }`}
        />
      )}
    </div>
  );
};
