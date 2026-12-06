import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface ThreeDivisionalHypercubeProps {
  languageMode: AppLanguageMode;
}

export const ThreeDivisionalHypercube: React.FC<ThreeDivisionalHypercubeProps> = ({ languageMode }) => {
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

    // D1 Cube (Outer)
    const boxGeo1 = new THREE.BoxGeometry(10, 10, 10);
    const boxMat1 = new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true, transparent: true, opacity: 0.6 });
    const d1Mesh = new THREE.Mesh(boxGeo1, boxMat1);
    group.add(d1Mesh);

    // D9 Navamsha Cube (Inner)
    const boxGeo9 = new THREE.BoxGeometry(6, 6, 6);
    const boxMat9 = new THREE.MeshBasicMaterial({ color: 0x10b981, wireframe: true, transparent: true, opacity: 0.8 });
    const d9Mesh = new THREE.Mesh(boxGeo9, boxMat9);
    group.add(d9Mesh);

    scene.add(group);

    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      group.rotation.x += 0.004;
      group.rotation.y += 0.007;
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
    <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 text-white p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-headline font-bold text-base text-emerald-300">
            {pickLang(languageMode, '३D D1/D9 वर्ग चक्र हाइपरक्यूब (Three.js)', '3D D1/D9 Divisional Hypercube (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'लग्न (D1) व नवांश (D9) का त्रिआयामी संरेखण हाइपरक्यूब', '3D layered wireframe cube stacking D1 and D9 charts')}
          </p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          3D Hypercube
        </span>
      </div>

      <div ref={containerRef} className="w-full h-[260px] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing" />
    </div>
  );
};
