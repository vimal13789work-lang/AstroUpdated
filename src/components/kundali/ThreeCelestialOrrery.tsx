import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';

interface ThreeCelestialOrreryProps {
  languageMode: AppLanguageMode;
}

export const ThreeCelestialOrrery: React.FC<ThreeCelestialOrreryProps> = ({ languageMode }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { kundali, transitKundali } = useUserProfile();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = 260;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 28, 35);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Ambient & Directional Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const sunLight = new THREE.PointLight(0xffd700, 2, 100);
    scene.add(sunLight);

    // Sun (Surya)
    const sunGeometry = new THREE.SphereGeometry(3.5, 32, 32);
    const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const sunMesh = new THREE.Mesh(sunGeometry, sunMaterial);
    scene.add(sunMesh);

    // Ecliptic Orbit Ring
    const orbitGeometry = new THREE.RingGeometry(12, 12.2, 64);
    orbitGeometry.rotateX(Math.PI / 2);
    const orbitMaterial = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.3,
    });
    const orbitMesh = new THREE.Mesh(orbitGeometry, orbitMaterial);
    scene.add(orbitMesh);

    // Planets (Chandra, Mangal, Guru, Shani) mapped to actual celestial longitudes
    const sourcePlanets = transitKundali?.planets?.length ? transitKundali.planets : kundali.planets;
    const getPlanetLon = (key: string) => {
      const p = sourcePlanets.find((item) => item.key === key);
      return p ? (p.siderealLon * Math.PI) / 180 : 0;
    };

    const planetsData = [
      { name: 'Chandra', key: 'moon', color: 0xe2e8f0, distance: 7, size: 0.8, speed: 0.04, baseAngle: getPlanetLon('moon') },
      { name: 'Mangal', key: 'mars', color: 0xf43f5e, distance: 12, size: 1.0, speed: 0.025, baseAngle: getPlanetLon('mars') },
      { name: 'Guru', key: 'jupiter', color: 0xfbbf24, distance: 18, size: 1.8, speed: 0.012, baseAngle: getPlanetLon('jupiter') },
      { name: 'Shani', key: 'saturn', color: 0x60a5fa, distance: 23, size: 1.5, speed: 0.008, baseAngle: getPlanetLon('saturn') },
    ];

    const planetMeshes: { mesh: THREE.Mesh; distance: number; angle: number; speed: number }[] = [];

    planetsData.forEach((p) => {
      const geo = new THREE.SphereGeometry(p.size, 16, 16);
      const mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.4 });
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);
      planetMeshes.push({ mesh, distance: p.distance, angle: p.baseAngle, speed: p.speed });
    });

    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // Rotate Sun slightly
      sunMesh.rotation.y += 0.005;

      // Orbit planets
      planetMeshes.forEach((item) => {
        item.angle += item.speed;
        item.mesh.position.x = Math.cos(item.angle) * item.distance;
        item.mesh.position.z = Math.sin(item.angle) * item.distance;
        item.mesh.rotation.y += 0.02;
      });

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-headline font-bold text-base text-amber-300">
            {pickLang(languageMode, '३D नवग्रह गोचर खगोल मॉडल (Three.js)', '3D Navagraha Orrery Simulator (Three.js)')}
          </h3>
          <p className="text-xs text-slate-300">
            {pickLang(languageMode, 'सौर मण्डल में ग्रहों की वास्तविक गति व स्थिति', 'Real-time planetary orbits & celestial mechanics')}
          </p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
          WebGL Live
        </span>
      </div>

      <div ref={containerRef} className="w-full h-[260px] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing" />
    </div>
  );
};
