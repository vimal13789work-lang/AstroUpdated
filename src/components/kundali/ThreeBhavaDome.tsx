import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface ThreeBhavaDomeProps {
  languageMode: AppLanguageMode;
}

export const ThreeBhavaDome: React.FC<ThreeBhavaDomeProps> = ({ languageMode }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isEn = languageMode === 'en';

  const toggleFullscreen = async () => {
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
  };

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
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isFullscreen]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = container.clientWidth || 320;
    let height = container.clientHeight || 260;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 15, 28);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nw = Math.max(100, Math.floor(entry.contentRect.width));
      const nh = Math.max(100, Math.floor(entry.contentRect.height));
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    // Celestial Sphere Dome
    const sphereGeometry = new THREE.SphereGeometry(12, 24, 24);
    const sphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x4f46e5,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    });
    const sphereMesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
    scene.add(sphereMesh);

    // 12 House Meridian Arcs
    const group = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const curve = new THREE.EllipseCurve(
        0, 0,
        12, 12,
        0, Math.PI * 2,
        false,
        0
      );
      const points = curve.getPoints(50);
      const geom = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(p.x, 0, p.y)));
      const mat = new THREE.LineBasicMaterial({ color: i === 0 ? 0xf59e0b : 0x38bdf8, transparent: true, opacity: i === 0 ? 0.9 : 0.4 });
      const line = new THREE.Line(geom, mat);
      line.rotation.y = (i * Math.PI) / 6;
      group.add(line);
    }
    scene.add(group);

    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      group.rotation.y += 0.003;
      sphereMesh.rotation.y -= 0.001;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameId);
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  return (
    <div
      ref={cardRef}
      className={`rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white shadow-sm flex flex-col justify-between gap-3 ${
        isFullscreen
          ? 'fixed inset-0 z-[100] w-screen h-screen p-6 shadow-2xl'
          : 'p-5'
      } transition-all duration-150`}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-headline font-bold text-base text-sky-300">
            {pickLang(languageMode, '३D भाव कस्प स्फीयर (Three.js Bhava Dome)', '3D Bhava Cusp Celestial Dome (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'द्वादश भावों के विभाजन का त्रिआयामी दृश्य', 'Spatial 3D meridian house cusp projection')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={
              isFullscreen
                ? isEn
                  ? 'Exit Fullscreen'
                  : 'फुलस्क्रीन बंद करें'
                : isEn
                  ? 'Fullscreen 3D'
                  : 'पूर्णस्क्रीन ३D'
            }
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              isFullscreen
                ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md'
                : 'bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 border border-sky-500/30'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
            </span>
            <span>{isFullscreen ? (isEn ? 'Exit' : 'बंद') : (isEn ? 'Fullscreen' : 'पूर्णस्क्रीन')}</span>
          </button>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-sky-500/25 text-sky-300 border border-sky-500/30 hidden sm:inline">
            3D Sphere
          </span>
        </div>
      </div>

      <div
        ref={containerRef}
        className={`w-full rounded-xl overflow-hidden cursor-grab active:cursor-grabbing ${
          isFullscreen ? 'flex-1 min-h-[380px]' : 'h-[260px]'
        }`}
      />
    </div>
  );
};
