'use client';

import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';

/** Friendly greeter on a modern exhibition plinth — procedural mesh, no GLB. */
export function WelcomingLobbyRobot(props: {
  position?: [number, number, number];
  rotationY?: number;
}) {
  const body = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const pos = props.position ?? [-2.35, 0, 5.85];
  const ry = props.rotationY ?? 0.32;

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (body.current) {
      body.current.position.y = Math.sin(t * 1.15) * 0.018;
    }
    if (armR.current) {
      armR.current.rotation.z = 0.55 + Math.sin(t * 2.5) * 0.38;
      armR.current.rotation.x = Math.sin(t * 2.2) * 0.06;
    }
  });

  return (
    <group position={pos} rotation={[0, ry, 0]}>
      <mesh position={[0, 0.07, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.68, 0.76, 0.12, 40]} />
        <meshStandardMaterial color="#64748b" metalness={0.55} roughness={0.28} envMapIntensity={0.55} />
      </mesh>
      <mesh position={[0, 0.18, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.52, 0.56, 0.14, 40]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.32} roughness={0.22} envMapIntensity={0.62} />
      </mesh>
      <mesh position={[0, 0.28, 0]} receiveShadow>
        <ringGeometry args={[0.58, 0.62, 48]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0ea5e9"
          emissiveIntensity={0.25}
          metalness={0.4}
          roughness={0.35}
          transparent
          opacity={0.85}
        />
      </mesh>

      <group ref={body} position={[0, 0.32, 0]}>
        <RoundedBox args={[0.58, 0.32, 0.42]} radius={0.05} smoothness={3} position={[0, 0.52, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} envMapIntensity={0.48} />
        </RoundedBox>

        <RoundedBox args={[0.78, 0.92, 0.4]} radius={0.07} smoothness={3} position={[0, 1.05, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#f8fafc" metalness={0.38} roughness={0.24} envMapIntensity={0.72} />
        </RoundedBox>

        <mesh position={[0, 1.05, 0.21]} castShadow>
          <planeGeometry args={[0.5, 0.38]} />
          <meshStandardMaterial
            color="#0369a1"
            emissive="#38bdf8"
            emissiveIntensity={0.42}
            metalness={0.18}
            roughness={0.32}
          />
        </mesh>

        <RoundedBox args={[0.5, 0.4, 0.46]} radius={0.1} smoothness={4} position={[0, 1.82, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#e2e8f0" metalness={0.42} roughness={0.22} envMapIntensity={0.68} />
        </RoundedBox>

        <mesh position={[0, 1.82, 0.24]}>
          <planeGeometry args={[0.36, 0.16]} />
          <meshPhysicalMaterial
            color="#020617"
            emissive="#22d3ee"
            emissiveIntensity={0.75}
            metalness={0.15}
            roughness={0.12}
            transmission={0.15}
            thickness={0.04}
            transparent
            opacity={0.96}
          />
        </mesh>

        <mesh position={[0, 2.12, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.028, 0.2, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.22} />
        </mesh>
        <mesh position={[0, 2.24, 0]} castShadow>
          <sphereGeometry args={[0.045, 14, 14]} />
          <meshStandardMaterial color="#f59e0b" emissive="#fbbf24" emissiveIntensity={0.55} metalness={0.25} roughness={0.28} />
        </mesh>

        <RoundedBox args={[0.13, 0.5, 0.13]} radius={0.03} position={[-0.5, 1.02, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#cbd5e1" metalness={0.45} roughness={0.32} envMapIntensity={0.5} />
        </RoundedBox>

        <group ref={armR} position={[0.44, 1.38, 0]}>
          <RoundedBox args={[0.13, 0.46, 0.13]} radius={0.03} position={[0.14, -0.2, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#cbd5e1" metalness={0.45} roughness={0.32} envMapIntensity={0.5} />
          </RoundedBox>
          <RoundedBox args={[0.11, 0.11, 0.11]} radius={0.02} position={[0.22, -0.48, 0]} castShadow>
            <meshStandardMaterial color="#38bdf8" emissive="#7dd3fc" emissiveIntensity={0.35} metalness={0.3} roughness={0.28} />
          </RoundedBox>
        </group>
      </group>
    </group>
  );
}
