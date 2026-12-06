import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface ThreePlanetaryAspectWebProps {
  languageMode: AppLanguageMode;
}

export const ThreePlanetaryAspectWeb: React.FC<ThreePlanetaryAspectWebProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = 260;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 0, 28);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const group = new THREE.Group();
    const planetCount = 9;
    const sphereGeo = new THREE.SphereGeometry(0.8, 16, 16);
    const sphereMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 });

    const positions: THREE.Vector3[] = [];

    for (let i = 0; i < planetCount; i++) {
      const phi = Math.acos(-1 + (2 * i) / planetCount);
      const theta = Math.sqrt(planetCount * Math.PI) * phi;
      const x = 9 * Math.cos(theta) * Math.sin(phi);
      const y = 9 * Math.sin(theta) * Math.sin(phi);
      const z = 9 * Math.cos(phi);

      const pos = new THREE.Vector3(x, y, z);
      positions.push(pos);

      const mesh = new THREE.Mesh(sphereGeo, sphereMat);
      mesh.position.copy(pos);
      group.add(mesh);
    }

    // Translucent laser aspect lines
    const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4 });
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j += 2) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([positions[i], positions[j]]);
        const line = new THREE.Line(lineGeo, lineMat);
        group.add(line);
      }
    }

    scene.add(group);

    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      group.rotation.x += 0.003;
      group.rotation.y += 0.005;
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
            {pickLang(languageMode, '३D ग्रह दृष्टि पिरामिड वेब (Three.js)', '3D Planetary Aspect Pyramidal Web (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'पारस्परिक दृष्टियों को जोड़ने वाला त्रिआयामी लेज़र जाल', '3D spatial network connecting 9 planets with laser aspect beams')}
          </p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
          3D Pyramidal Web
        </span>
      </div>

      <div ref={containerRef} className="w-full h-[260px] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing" />
    </div>
  );
};
