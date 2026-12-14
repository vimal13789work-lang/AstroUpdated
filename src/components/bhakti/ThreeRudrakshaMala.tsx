import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';

interface ThreeRudrakshaMalaProps {
  languageMode: AppLanguageMode;
}

export const ThreeRudrakshaMala: React.FC<ThreeRudrakshaMalaProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const { reducedMotion } = useAppSettings();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [beadCount, setBeadCount] = useState(0);
  const [isPaused, setIsPaused] = useState(reducedMotion);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const isPausedRef = useRef(isPaused);
  const targetKickRef = useRef(0);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    setIsPaused(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = 240;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 25);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xfff3d6, 0.75);
    scene.add(ambientLight);
    const keyLight = new THREE.DirectionalLight(0xffd28a, 1.35);
    keyLight.position.set(12, 16, 20);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xf97316, 0.5);
    rimLight.position.set(-14, -10, 10);
    scene.add(rimLight);

    const group = new THREE.Group();
    const beadCountTotal = 24;
    const radius = 8;

    const sharedSphereGeo = new THREE.SphereGeometry(0.72, 18, 18);
    const sharedSphereMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.45,
      metalness: 0.15,
    });
    const meruBeadMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.55,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
    });
    const threadGeo = new THREE.TorusGeometry(radius, 0.08, 8, 64);
    const threadMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.45,
    });
    group.add(new THREE.Mesh(threadGeo, threadMat));

    for (let i = 0; i < beadCountTotal; i++) {
      const angle = (i / beadCountTotal) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;

      const bead = new THREE.Mesh(sharedSphereGeo, i === 0 ? meruBeadMat : sharedSphereMat);
      bead.position.set(x, y, 0);
      if (i === 0) bead.scale.setScalar(1.25);
      group.add(bead);
    }

    scene.add(group);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const entry = entries[0];
            if (!entry) return;
            const nextWidth = Math.max(160, Math.floor(entry.contentRect.width));
            camera.aspect = nextWidth / height;
            camera.updateProjectionMatrix();
            renderer.setSize(nextWidth, height);
          })
        : null;
    resizeObserver?.observe(container);

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (!isPausedRef.current) {
        group.rotation.z += 0.005;
      }
      if (targetKickRef.current > 0.001) {
        const step = targetKickRef.current * 0.18;
        group.rotation.z += step;
        targetKickRef.current -= step;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      sharedSphereGeo.dispose();
      sharedSphereMat.dispose();
      meruBeadMat.dispose();
      threadGeo.dispose();
      threadMat.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  const incrementBead = () => {
    setBeadCount((c) => (c + 1) % 108);
    targetKickRef.current += (Math.PI * 2) / 24;
  };

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 text-white p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h3 className="font-headline font-bold text-base text-amber-300">
            {pickLang(languageMode, '३D रुद्राक्ष माला जप काउंटर (Three.js)', '3D Rudraksha Mala Japa Counter')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'इंटरैक्टिव ३D माला गोलाई जिसपर क्लिक कर जाप गिनें', 'Click the sacred 3D prayer mala to advance each Japa bead')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 border border-amber-400/30 text-[11px] font-semibold transition-colors"
          >
            {isPaused ? (isEn ? 'Resume' : 'चलाएँ') : (isEn ? 'Pause' : 'रोकें')}
          </button>
          <button
            type="button"
            onClick={incrementBead}
            className="px-3 py-1 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            {beadCount} / 108 {isEn ? 'Japa' : 'जप'}
          </button>
        </div>
      </div>

      {webglUnavailable ? (
        <button
          type="button"
          onClick={incrementBead}
          className="w-full h-[240px] rounded-xl bg-slate-950/80 border border-amber-500/20 flex flex-col items-center justify-center gap-2 text-center p-4 hover:border-amber-400/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        >
          <span className="text-3xl font-bold text-amber-300 tabular-nums">{beadCount} / 108</span>
          <span className="text-xs text-slate-300">
            {isEn ? 'Tap to count next Japa bead (2D fallback)' : 'अगला मनका गिनने के लिए टैप करें'}
          </span>
        </button>
      ) : (
        <div
          ref={containerRef}
          role="button"
          tabIndex={0}
          aria-label={
            isEn
              ? `Count Japa bead (${beadCount} of 108)`
              : `जप मनका गिनें (${beadCount} / 108)`
          }
          className="w-full h-[240px] rounded-xl overflow-hidden cursor-pointer touch-none focus:outline-none focus:ring-2 focus:ring-amber-400"
          onClick={incrementBead}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              incrementBead();
            }
          }}
        />
      )}
    </div>
  );
};
