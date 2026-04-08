'use client';

import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import type { VisitorSilhouette } from '@/lib/spatial-visitor-prefs';

const SUITS = {
  slate: { body: '#475569', head: '#94a3b8', accent: '#334155' },
  navy: { body: '#334155', head: '#cbd5e1', accent: '#1e293b' },
  frost: { body: '#94a3b8', head: '#e2e8f0', accent: '#64748b' },
  charcoal: { body: '#3f3f46', head: '#a1a1aa', accent: '#27272a' },
  wine: { body: '#57534e', head: '#d6d3d1', accent: '#44403c' },
} as const;

/**
 * Standing figure with limbs and subtle idle motion — reads more “person-like” when no GLB loads.
 */
export function AbstractFigure(props: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  suit?: keyof typeof SUITS;
  silhouette?: VisitorSilhouette;
}) {
  const sc = props.scale ?? 1;
  const suitKey = props.suit ?? 'slate';
  const sil = props.silhouette ?? 'neutral';
  const pal = SUITS[suitKey];

  const shoulderX = sil === 'masculine' ? 1.08 : sil === 'feminine' ? 0.92 : 1;
  const torsoY = sil === 'feminine' ? 0.5 : 0.52;
  const hipX = sil === 'feminine' ? 1.08 : sil === 'masculine' ? 0.98 : 1;
  const legLen = sil === 'feminine' ? 0.44 : 0.48;

  const root = useRef<THREE.Group>(null);
  const upper = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (root.current) {
      root.current.position.y = props.position[1] + Math.sin(t * 1.1) * 0.006;
    }
    if (upper.current) {
      upper.current.rotation.z = Math.sin(t * 0.85) * 0.035;
      upper.current.rotation.x = Math.sin(t * 0.55) * 0.018;
    }
  });

  const mat = (color: string, m = 0.12, r = 0.52) => ({
    color,
    metalness: m,
    roughness: r,
    envMapIntensity: 0.45,
  });

  return (
    <group ref={root} position={props.position} rotation={[0, props.rotationY ?? 0, 0]} scale={sc}>
      <group ref={upper}>
        <group scale={[shoulderX, 1, 1]}>
          <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.19, torsoY, 6, 12]} />
            <meshStandardMaterial {...mat(pal.body)} />
          </mesh>
        </group>
        <mesh position={[-0.34, 0.52, 0]} rotation={[0, 0, 0.35]} castShadow>
          <capsuleGeometry args={[0.07, 0.28, 4, 8]} />
          <meshStandardMaterial {...mat(pal.body)} />
        </mesh>
        <mesh position={[0.34, 0.52, 0]} rotation={[0, 0, -0.35]} castShadow>
          <capsuleGeometry args={[0.07, 0.28, 4, 8]} />
          <meshStandardMaterial {...mat(pal.body)} />
        </mesh>
        <mesh position={[0, 0.92 + (sil === 'feminine' ? 0.02 : 0), 0]} scale={sil === 'masculine' ? 1.06 : 1} castShadow>
          <sphereGeometry args={[0.15, 16, 16]} />
          <meshStandardMaterial {...mat(pal.head, 0.08, 0.42)} />
        </mesh>
      </group>

      <group scale={[hipX, 1, 1]}>
        <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.27, 0.31, 0.07, 16]} />
          <meshStandardMaterial {...mat(pal.accent, 0.22, 0.42)} />
        </mesh>
      </group>

      <mesh position={[-0.12, -0.08, 0]} rotation={[0.08, 0, 0.04]} castShadow>
        <capsuleGeometry args={[0.09, legLen, 4, 8]} />
        <meshStandardMaterial {...mat('#1e293b', 0.2, 0.55)} />
      </mesh>
      <mesh position={[0.12, -0.08, 0]} rotation={[0.08, 0, -0.04]} castShadow>
        <capsuleGeometry args={[0.09, legLen, 4, 8]} />
        <meshStandardMaterial {...mat('#1e293b', 0.2, 0.55)} />
      </mesh>
      <mesh position={[-0.12, -0.32 - legLen * 0.45, 0.04]} castShadow>
        <boxGeometry args={[0.11, 0.05, 0.2]} />
        <meshStandardMaterial color="#0f172a" metalness={0.15} roughness={0.5} envMapIntensity={0.3} />
      </mesh>
      <mesh position={[0.12, -0.32 - legLen * 0.45, 0.04]} castShadow>
        <boxGeometry args={[0.11, 0.05, 0.2]} />
        <meshStandardMaterial color="#0f172a" metalness={0.15} roughness={0.5} envMapIntensity={0.3} />
      </mesh>
    </group>
  );
}
