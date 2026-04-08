'use client';

import type { ReactNode } from 'react';
import { DoubleSide } from 'three';

/** Main structural “bones” of the atrium: columns, beams, mezzanine, circulation, wall articulation. */
export function LobbyArchitectureSkeleton() {
  return (
    <group>
      <FloorPlateAndSpine />
      <PerimeterWallsArticulated />
      <ColumnRing />
      <TreeSupportColumns />
      <SkylightRadialStructure />
      <MezzaninePostsAndRailing />
      <GrandstandStructuralRibs />
      <ExhibitPortalStructure />
    </group>
  );
}

/** Marble field + inset circulation spine + banding — planned flooring over reflector base. */
function FloorPlateAndSpine() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} receiveShadow>
        <ringGeometry args={[5.5, 31, 96]} />
        <meshStandardMaterial color="#d4cfc7" metalness={0.18} roughness={0.28} envMapIntensity={0.58} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} receiveShadow>
        <planeGeometry args={[3.2, 22]} />
        <meshStandardMaterial
          color="#cbc6be"
          metalness={0.2}
          roughness={0.24}
          envMapIntensity={0.68}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[12.74, 12.86, 96]} />
        <meshBasicMaterial color="#b8b3ab" transparent opacity={0.3} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Walls with base, crown, wood dado band, pilaster rhythm. */
function PerimeterWallsArticulated() {
  const pilasterX = [-16, -8, 0, 8, 16];
  return (
    <group>
      <mesh position={[0, 0.18, -18.76]} receiveShadow>
        <boxGeometry args={[44, 0.36, 0.35]} />
        <meshStandardMaterial color="#c9c3ba" metalness={0.07} roughness={0.56} envMapIntensity={0.3} />
      </mesh>
      <mesh position={[0, 1.05, -18.7]} receiveShadow>
        <boxGeometry args={[42, 0.22, 0.12]} />
        <meshStandardMaterial color="#7c6f64" metalness={0.06} roughness={0.55} envMapIntensity={0.32} />
      </mesh>
      <mesh position={[0, 7.85, -18.72]} receiveShadow>
        <boxGeometry args={[44, 0.42, 0.32]} />
        <meshStandardMaterial color="#e8e4de" metalness={0.05} roughness={0.48} envMapIntensity={0.32} />
      </mesh>
      {pilasterX.map((x) => (
        <mesh key={x} position={[x, 4.1, -18.65]} receiveShadow>
          <boxGeometry args={[0.55, 7.6, 0.28]} />
          <meshStandardMaterial color="#e8e4df" metalness={0.05} roughness={0.6} envMapIntensity={0.34} />
        </mesh>
      ))}
      <mesh position={[0, 5.5, -18.78]} receiveShadow>
        <planeGeometry args={[44, 16]} />
        <meshStandardMaterial color="#ebe8e4" metalness={0.04} roughness={0.7} side={DoubleSide} envMapIntensity={0.36} />
      </mesh>

      {[-19.15, 19.15].map((xSign) => (
        <group key={xSign}>
          <mesh position={[xSign, 0.18, -2]} receiveShadow>
            <boxGeometry args={[0.35, 0.36, 36]} />
            <meshStandardMaterial color="#c4beb5" metalness={0.05} roughness={0.58} envMapIntensity={0.28} />
          </mesh>
          <mesh position={[xSign, 7.85, -2]} receiveShadow>
            <boxGeometry args={[0.32, 0.42, 36]} />
            <meshStandardMaterial color="#e5e2de" metalness={0.05} roughness={0.5} envMapIntensity={0.3} />
          </mesh>
          <mesh position={[xSign, 5.5, -2]} rotation={[0, xSign < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} receiveShadow>
            <planeGeometry args={[36, 14]} />
            <meshStandardMaterial color="#e8e4df" metalness={0.03} roughness={0.72} side={DoubleSide} envMapIntensity={0.32} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Perimeter colonnade — tapered shafts + bronze capital ring. */
function ColumnRing() {
  const n = 14;
  const radius = 17.2;
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.12;
    const x = Math.sin(a) * radius;
    const z = Math.cos(a) * radius;
    out.push(
      <group key={i} position={[x, 0, z]}>
        <mesh position={[0, 3.35, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.45, 6.7, 20]} />
          <meshStandardMaterial color="#f4f4f5" metalness={0.14} roughness={0.34} envMapIntensity={0.52} />
        </mesh>
        <mesh position={[0, 6.52, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <torusGeometry args={[0.46, 0.035, 8, 28]} />
          <meshStandardMaterial color="#78716c" metalness={0.32} roughness={0.38} envMapIntensity={0.42} />
        </mesh>
        <mesh position={[0, 6.75, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.52, 0.42, 0.35, 18]} />
          <meshStandardMaterial color="#e7e5e4" metalness={0.2} roughness={0.32} envMapIntensity={0.48} />
        </mesh>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.55, 0.5, 0.4, 14]} />
          <meshStandardMaterial color="#d6d3d1" metalness={0.11} roughness={0.42} envMapIntensity={0.38} />
        </mesh>
      </group>
    );
  }
  return <group>{out}</group>;
}

/** Branching supports — three focal trees inside the colonnade. */
function TreeSupportColumns() {
  const spots: [number, number, number][] = [
    [-6.8, 0, -1.2],
    [6.8, 0, -1.2],
    [0, 0, -6.8],
  ];
  const branchAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
  return (
    <group>
      {spots.map((p, idx) => (
        <group key={idx} position={p}>
          <mesh position={[0, 3.6, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.52, 7.2, 14]} />
            <meshStandardMaterial color="#fafaf9" metalness={0.09} roughness={0.4} envMapIntensity={0.5} />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.62, 0.55, 0.44, 12]} />
            <meshStandardMaterial color="#d4d1cd" metalness={0.11} roughness={0.46} envMapIntensity={0.34} />
          </mesh>
          {branchAngles.map((ang, j) => {
            const lx = Math.cos(ang) * 0.35;
            const lz = Math.sin(ang) * 0.35;
            return (
              <mesh
                key={j}
                position={[lx * 0.5, 6.85, lz * 0.5]}
                rotation={[0.52, ang, 0]}
                castShadow
                receiveShadow
              >
                <cylinderGeometry args={[0.1, 0.06, 3.8, 8]} />
                <meshStandardMaterial color="#e7e5e4" metalness={0.16} roughness={0.34} envMapIntensity={0.44} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

/** Radial rafters + oculus + glass ring + soft skylight dome. */
function SkylightRadialStructure() {
  const n = 16;
  const beams = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    beams.push(
      <mesh
        key={i}
        position={[Math.sin(a) * 5.5, 9.85, Math.cos(a) * 5.5 - 2]}
        rotation={[0, a, 0.08]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.22, 0.38, 11]} />
        <meshStandardMaterial color="#f1f5f9" metalness={0.24} roughness={0.26} envMapIntensity={0.58} />
      </mesh>
    );
  }
  return (
    <group>
      {beams}
      <mesh position={[0, 9.9, -2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[5.2, 0.14, 8, 48]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.22} roughness={0.28} envMapIntensity={0.52} />
      </mesh>
      <mesh scale={[-1, 1, 1]} position={[0, 11.4, -2]}>
        <sphereGeometry args={[25, 32, 22, 0, Math.PI * 0.52, 0, Math.PI * 2]} />
        <meshBasicMaterial color="#e8f0fc" transparent opacity={0.86} depthWrite={false} />
      </mesh>
      <mesh position={[0, 10.15, -2]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.8, 14.2, 64]} />
        <meshPhysicalMaterial
          color="#f0f9ff"
          metalness={0.02}
          roughness={0.06}
          transmission={0.78}
          thickness={0.12}
          transparent
          opacity={0.62}
          depthWrite={false}
          side={DoubleSide}
          envMapIntensity={1.05}
        />
      </mesh>
    </group>
  );
}

/** Mezzanine posts, glass rail panel, metal cap. */
function MezzaninePostsAndRailing() {
  const postXs = [-11, 0, 11];
  const zUnderSlab = -9.88;
  const zRailFront = -9.66;
  return (
    <group>
      {postXs.map((x) => (
        <mesh key={x} position={[x, 2.11, zUnderSlab]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 4.22, 0.36]} />
          <meshStandardMaterial color="#b8a99a" metalness={0.12} roughness={0.44} envMapIntensity={0.4} />
        </mesh>
      ))}
      {[-12.4, 12.4].map((x) => (
        <mesh key={x} position={[x, 2.05, -4]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 4.1, 0.32]} />
          <meshStandardMaterial color="#c9bfb4" metalness={0.1} roughness={0.42} envMapIntensity={0.36} />
        </mesh>
      ))}
      <mesh position={[0, 4.38, zRailFront + 0.06]} castShadow receiveShadow>
        <boxGeometry args={[25.5, 0.1, 0.22]} />
        <meshStandardMaterial color="#64748b" metalness={0.38} roughness={0.22} envMapIntensity={0.62} />
      </mesh>
      {Array.from({ length: 52 }, (_, i) => {
        const x = -12.6 + i * 0.5;
        return (
          <mesh key={i} position={[x, 4.12, zRailFront]} castShadow>
            <boxGeometry args={[0.035, 0.48, 0.035]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.42} roughness={0.2} envMapIntensity={0.58} transparent opacity={0.88} />
          </mesh>
        );
      })}
      <mesh position={[0, 4.12, zRailFront]}>
        <boxGeometry args={[25.6, 0.42, 0.02]} />
        <meshPhysicalMaterial
          color="#f8fafc"
          metalness={0.08}
          roughness={0.1}
          transmission={0.58}
          thickness={0.08}
          transparent
          opacity={0.38}
          side={DoubleSide}
          envMapIntensity={0.78}
        />
      </mesh>
    </group>
  );
}

/** Deep jambs + lintel frame the main exhibit opening. */
function ExhibitPortalStructure() {
  return (
    <group position={[0, 0, -11.32]}>
      <mesh position={[-3.45, 1.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 3.85, 0.52]} />
        <meshStandardMaterial color="#d6d3d1" metalness={0.09} roughness={0.5} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[3.45, 1.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 3.85, 0.52]} />
        <meshStandardMaterial color="#d6d3d1" metalness={0.09} roughness={0.5} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[0, 4.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 0.48, 0.55]} />
        <meshStandardMaterial color="#c4bbb0" metalness={0.11} roughness={0.46} envMapIntensity={0.38} />
      </mesh>
      <mesh position={[0, 0.22, 0.12]} receiveShadow>
        <boxGeometry args={[7.4, 0.44, 0.65]} />
        <meshStandardMaterial color="#a8a29e" metalness={0.07} roughness={0.54} envMapIntensity={0.3} />
      </mesh>
    </group>
  );
}

function GrandstandStructuralRibs() {
  const zStart = -6.8;
  const zEnd = 5.8;
  const steps = 9;
  const out = [];
  for (let s = 0; s < steps; s++) {
    const z = zStart + (s / (steps - 1)) * (zEnd - zStart);
    out.push(
      <mesh key={`r-${s}`} position={[-13.35, 0.08 + s * 0.12, z]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 0.55, 0.14]} />
        <meshStandardMaterial color="#57534e" metalness={0.22} roughness={0.42} envMapIntensity={0.38} />
      </mesh>
    );
  }
  return (
    <group>
      {out}
      <mesh position={[-13.85, 1.28, -0.5]} rotation={[0, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.12, 13.2]} />
        <meshStandardMaterial color="#92400e" metalness={0.12} roughness={0.48} envMapIntensity={0.36} />
      </mesh>
    </group>
  );
}
