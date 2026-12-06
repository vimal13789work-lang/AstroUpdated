import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface ThreeUttarayanGlobeProps {
  languageMode: AppLanguageMode;
}

export const ThreeUttarayanGlobe: React.FC<ThreeUttarayanGlobeProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = 260;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 0, 26);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const group = new THREE.Group();

    // Earth Sphere with tilt
    const earthGeo = new THREE.SphereGeometry(7, 32, 32);
    const earthMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.rotation.z = 23.5 * (Math.PI / 180); // Axial tilt
    group.add(earthMesh);

    // Orbit ring for Sun's northward/southward path
    const ringGeo = new THREE.RingGeometry(11, 11.2, 64);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    group.add(ringMesh);

    scene.add(group);

    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      earthMesh.rotation.y += 0.005;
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
            {pickLang(languageMode, '३D उत्तरायण-दक्षिणायन ग्लोब (Three.js)', '3D Sun-Earth Axial Tilt & Uttarayan Globe (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'सूर्य की उत्तर व दक्षिण गति तथा पृथ्वी का अक्षीय झुकाव', 'Axial tilt globe visualizing Uttarayan & Dakshinayan')}
          </p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
          3D Globe
        </span>
      </div>

      <div ref={containerRef} className="w-full h-[260px] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing" />
    </div>
  );
};
