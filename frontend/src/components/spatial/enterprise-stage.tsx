'use client';

import { Grid } from '@react-three/drei';

/** Soft sky hemisphere — reads as venue volume, not flat void. */
export function SkyDome() {
  return (
    <mesh scale={[-1, 1, 1]}>
      <sphereGeometry args={[120, 32, 24]} />
      <meshBasicMaterial color="#b9c9da" transparent opacity={0.92} depthWrite={false} />
    </mesh>
  );
}

export function EnterpriseStage() {
  return (
    <group>
      <SkyDome />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[56, 56]} />
        <meshStandardMaterial color="#c8d4e2" metalness={0.04} roughness={0.88} />
      </mesh>
      <Grid
        renderOrder={-1}
        position={[0, 0.008, 0]}
        infiniteGrid
        cellSize={0.65}
        cellThickness={0.65}
        cellColor="#8fa3b8"
        sectionSize={3.25}
        sectionThickness={1.1}
        sectionColor="#5c6f84"
        fadeDistance={38}
        fadeStrength={1}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[5.5, 8.2, 64]} />
        <meshStandardMaterial
          color="#e2ebf4"
          metalness={0.06}
          roughness={0.55}
          transparent
          opacity={0.85}
        />
      </mesh>
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[2.8, 3.2, 0.36, 48]} />
        <meshStandardMaterial color="#f1f5f9" metalness={0.12} roughness={0.38} />
      </mesh>
    </group>
  );
}

/** Atrium perimeter — taller slabs + subtle vertical fins (architectural, not cartoon). */
export function PerimeterWalls() {
  const h = 5.2;
  const t = 0.22;
  const w = 21;
  return (
    <group>
      {[
        [0, h / 2, -w, w * 2, h, t] as const,
        [0, h / 2, w, w * 2, h, t] as const,
        [-w, h / 2, 0, t, h, w * 2] as const,
        [w, h / 2, 0, t, h, w * 2] as const,
      ].map((p, i) => (
        <mesh key={i} position={[p[0], p[1], p[2]]}>
          <boxGeometry args={[p[3], p[4], p[5]]} />
          <meshStandardMaterial color="#e8edf4" metalness={0.06} roughness={0.52} />
        </mesh>
      ))}
      {[-w + 2, -w + 6, w - 6, w - 2].map((x, i) => (
        <mesh key={`f-${i}`} position={[x, h * 0.35, -w + t / 2 + 0.01]}>
          <boxGeometry args={[0.14, h * 0.55, 0.08]} />
          <meshStandardMaterial
            color="#dbeafe"
            metalness={0.14}
            roughness={0.35}
            emissive="#1d4ed8"
            emissiveIntensity={0.06}
          />
        </mesh>
      ))}
    </group>
  );
}
