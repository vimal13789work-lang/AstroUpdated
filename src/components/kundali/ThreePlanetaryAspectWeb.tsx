import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import { calculatePlanetaryAspects, PlanetaryAspectLink } from '../../lib/vedicKundali';

interface ThreePlanetaryAspectWebProps {
  languageMode: AppLanguageMode;
}

export const ThreePlanetaryAspectWeb: React.FC<ThreePlanetaryAspectWebProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { kundali, transitKundali } = useUserProfile();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = 260;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 14, 22);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const group = new THREE.Group();
    const sphereGeo = new THREE.SphereGeometry(0.8, 16, 16);
    const sphereMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 });

    const sourcePlanets = transitKundali?.planets?.length ? transitKundali.planets : kundali.planets;
    const posMap = new Map<string, THREE.Vector3>();

    sourcePlanets.forEach((p) => {
      const rad = (p.siderealLon * Math.PI) / 180;
      const r = 9;
      const x = r * Math.cos(rad);
      const z = r * Math.sin(rad);
      const y = Math.sin(rad * 2) * 1.5; // subtle celestial latitude wave

      const pos = new THREE.Vector3(x, y, z);
      posMap.set(p.key, pos);

      const mesh = new THREE.Mesh(sphereGeo, sphereMat);
      mesh.position.copy(pos);
      group.add(mesh);
    });

    // Real Vedic Aspect laser lines
    const aspectReport = calculatePlanetaryAspects(kundali);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6 });

    aspectReport.aspects.forEach((link: PlanetaryAspectLink) => {
      const pos1 = posMap.get(link.from.key);
      const pos2 = posMap.get(link.to.key);
      if (pos1 && pos2) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([pos1, pos2]);
        const line = new THREE.Line(lineGeo, lineMat);
        group.add(line);
      }
    });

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
  }, [kundali, transitKundali]);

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
