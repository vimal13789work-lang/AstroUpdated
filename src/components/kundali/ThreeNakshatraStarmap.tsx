import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface ThreeNakshatraStarmapProps {
  languageMode: AppLanguageMode;
}

export const ThreeNakshatraStarmap: React.FC<ThreeNakshatraStarmapProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = 260;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 0, 30);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    // Starmap celestial sphere wireframe
    const sphereGeo = new THREE.SphereGeometry(12, 16, 16);
    const sphereMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.15 });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    scene.add(sphereMesh);

    // Nakshatra particle stars & connecting constellation lines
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

    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      starsGroup.rotation.y += 0.002;
      sphereMesh.rotation.y -= 0.001;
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
    <div className="rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-950/40 via-slate-900 to-slate-950 text-white p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-headline font-bold text-base text-sky-300">
            {pickLang(languageMode, '३D नक्षत्र तारामंडल आकाश मानचित्र (Three.js)', '3D Nakshatra Constellation Starmap (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, '२७ नक्षत्रों की आकाशीय स्थिति व नक्षत्र मंडल', '3D starry celestial sphere rendering 27 Nakshatras')}
          </p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
          3D Starmap
        </span>
      </div>

      <div ref={containerRef} className="w-full h-[260px] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing" />
    </div>
  );
};
