import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface ThreeRudrakshaMalaProps {
  languageMode: AppLanguageMode;
}

export const ThreeRudrakshaMala: React.FC<ThreeRudrakshaMalaProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [beadCount, setBeadCount] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = 240;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 25);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const group = new THREE.Group();
    const beadCountTotal = 24;
    const radius = 8;

    for (let i = 0; i < beadCountTotal; i++) {
      const angle = (i / beadCountTotal) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;

      const sphereGeo = new THREE.SphereGeometry(0.7, 16, 16);
      const sphereMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
      const bead = new THREE.Mesh(sphereGeo, sphereMat);
      bead.position.set(x, y, 0);
      group.add(bead);
    }

    scene.add(group);

    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      group.rotation.z += 0.005;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 text-white p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-headline font-bold text-base text-amber-300">
            {pickLang(languageMode, '३D रुद्राक्ष माला जप काउंटर (Three.js)', '3D Rudraksha Mala Japa Counter (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'इंटरैक्टिव ३D माला गोलाई जिसपर क्लिक कर जाप गिनें', 'Interactive 3D prayer bead sphere for mantra Japa')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBeadCount((c) => (c + 1) % 108)}
          className="px-3 py-1 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition-colors"
        >
          {beadCount} Japa
        </button>
      </div>

      <div ref={containerRef} className="w-full h-[240px] rounded-xl overflow-hidden cursor-pointer" onClick={() => setBeadCount((c) => (c + 1) % 108)} />
    </div>
  );
};
