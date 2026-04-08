'use client';

import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Float, OrbitControls } from '@react-three/drei';
import { Color } from 'three';

/** Resolve CSS --primary / --accent to hex for WebGL materials (matches tenant-themed pages). */
function useThemeHex() {
  const [primary, setPrimary] = useState('#0d3839');
  const [accent, setAccent] = useState('#0d3839');

  useEffect(() => {
    const read = (name: string, fallback: string) => {
      const probe = document.createElement('span');
      probe.style.color = `var(${name})`;
      document.body.appendChild(probe);
      const rgb = getComputedStyle(probe).color.match(/\d+/g);
      document.body.removeChild(probe);
      if (!rgb || rgb.length < 3) return fallback;
      return `#${rgb
        .slice(0, 3)
        .map((x) => Number(x).toString(16).padStart(2, '0'))
        .join('')}`;
    };
    setPrimary(read('--primary', '#0d3839'));
    setAccent(read('--accent', '#0d3839'));
  }, []);

  return { primaryHex: primary, accentHex: accent };
}

function HeroScene({ primaryHex, accentHex }: { primaryHex: string; accentHex: string }) {
  const floor = new Color(primaryHex).lerp(new Color('#f1f5f9'), 0.78).getStyle();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[5.5, 64]} />
        <meshStandardMaterial color={floor} metalness={0.06} roughness={0.82} />
      </mesh>

      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.1, 1.25, 0.45, 40]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.2} roughness={0.35} />
      </mesh>

      {[
        [-2.4, 0.55, -1.2],
        [0, 0.55, -2.1],
        [2.4, 0.55, -1.2],
      ].map((pos, i) => (
        <Float key={i} speed={1.2 + i * 0.2} rotationIntensity={0.15} floatIntensity={0.35}>
          <mesh position={pos as [number, number, number]} castShadow>
            <boxGeometry args={[0.85, 1.1, 0.65]} />
            <meshStandardMaterial
              color={i === 1 ? accentHex : '#e2e8f0'}
              metalness={0.12}
              roughness={0.45}
              emissive={i === 1 ? accentHex : '#000000'}
              emissiveIntensity={i === 1 ? 0.14 : 0}
            />
          </mesh>
        </Float>
      ))}

      <mesh position={[0, 1.25, -3.2]} castShadow>
        <torusGeometry args={[2.15, 0.06, 12, 48, Math.PI * 1.08]} />
        <meshStandardMaterial
          color={accentHex}
          metalness={0.25}
          roughness={0.35}
          emissive={accentHex}
          emissiveIntensity={0.1}
        />
      </mesh>

      <mesh position={[-2.8, 0.4, 0.5]} rotation={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.5, 0.8, 0.5]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.08} roughness={0.55} />
      </mesh>
      <mesh position={[2.8, 0.4, 0.5]} rotation={[0, -0.35, 0]} castShadow>
        <boxGeometry args={[0.5, 0.8, 0.5]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.08} roughness={0.55} />
      </mesh>
    </group>
  );
}

export function LandingHero3D() {
  const { primaryHex, accentHex } = useThemeHex();
  const bg = new Color(primaryHex).lerp(new Color('#f1f5f9'), 0.88).getStyle();
  const fogC = new Color(primaryHex).lerp(new Color('#e2e8f0'), 0.85);

  return (
    <div className="relative h-[min(440px,58vw)] w-full min-h-[280px] overflow-hidden rounded-2xl border border-vr bg-gradient-to-b from-[color-mix(in_srgb,var(--accent)_6%,#f8fafc)] via-white to-white shadow-lg shadow-zinc-950/[0.06]">
      <Canvas
        shadows="percentage"
        camera={{ position: [0, 2.4, 7.2], fov: 40 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        className="!absolute inset-0"
      >
        <color attach="background" args={[bg]} />
        <fog attach="fog" args={[fogC.getHex(), 8, 22]} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 12, 6]} intensity={1.05} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
        <spotLight position={[-4, 8, 2]} intensity={0.42} angle={0.4} penumbra={1} color={accentHex} />
        <HeroScene primaryHex={primaryHex} accentHex={accentHex} />
        <ContactShadows position={[0, -0.01, 0]} opacity={0.45} scale={14} blur={2.8} far={9} />
        <OrbitControls
          enablePan={false}
          minPolarAngle={0.75}
          maxPolarAngle={Math.PI / 2.05}
          minDistance={5.2}
          maxDistance={10.5}
          enableDamping
          dampingFactor={0.07}
        />
      </Canvas>
      <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-[11px] font-medium uppercase tracking-wider text-vr-label-muted">
        Brand-tinted 3D · drag to orbit
      </p>
    </div>
  );
}
