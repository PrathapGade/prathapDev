'use client';

import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

/** Armchair: padded shell + cushion — reads as furniture, not a raw cube. */
export function LoungeArmchair(props: {
  position: [number, number, number];
  rotationY?: number;
  fabric?: string;
}) {
  const { position, rotationY = 0, fabric = '#e7e5e4' } = props;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <RoundedBox args={[0.72, 0.38, 0.7]} radius={0.06} smoothness={4} position={[0, 0.22, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={fabric} metalness={0.04} roughness={0.62} envMapIntensity={0.55} />
      </RoundedBox>
      <RoundedBox args={[0.68, 0.52, 0.12]} radius={0.05} smoothness={3} position={[0, 0.52, -0.32]} castShadow receiveShadow>
        <meshStandardMaterial color={fabric} metalness={0.05} roughness={0.58} envMapIntensity={0.5} />
      </RoundedBox>
      <RoundedBox args={[0.14, 0.36, 0.62]} radius={0.04} smoothness={3} position={[-0.36, 0.48, 0.02]} castShadow receiveShadow>
        <meshStandardMaterial color={fabric} metalness={0.04} roughness={0.6} envMapIntensity={0.5} />
      </RoundedBox>
      <RoundedBox args={[0.14, 0.36, 0.62]} radius={0.04} smoothness={3} position={[0.36, 0.48, 0.02]} castShadow receiveShadow>
        <meshStandardMaterial color={fabric} metalness={0.04} roughness={0.6} envMapIntensity={0.5} />
      </RoundedBox>
    </group>
  );
}

/** Ceramic-style pot + layered foliage mass. */
export function RealisticPlanter(props: { position: [number, number, number]; scale?: number }) {
  const s = props.scale ?? 1;
  const sway = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!sway.current) return;
    const t = clock.elapsedTime;
    sway.current.rotation.z = Math.sin(t * 0.9 + props.position[0]) * 0.04;
  });
  return (
    <group position={props.position} scale={[s, s, s]}>
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.42, 0.62, 24]} />
        <meshStandardMaterial color="#c2410c" metalness={0.12} roughness={0.48} envMapIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.06, 20]} />
        <meshStandardMaterial color="#9a3412" metalness={0.15} roughness={0.42} />
      </mesh>
      <group ref={sway} position={[0, 0.78, 0]}>
        <mesh position={[0, 0.35, 0]} castShadow>
          <icosahedronGeometry args={[0.42, 1]} />
          <meshStandardMaterial color="#166534" metalness={0.02} roughness={0.88} flatShading />
        </mesh>
        <mesh position={[0.22, 0.52, 0.1]} castShadow>
          <icosahedronGeometry args={[0.28, 1]} />
          <meshStandardMaterial color="#15803d" metalness={0.02} roughness={0.9} flatShading />
        </mesh>
        <mesh position={[-0.2, 0.48, -0.12]} castShadow>
          <icosahedronGeometry args={[0.32, 1]} />
          <meshStandardMaterial color="#14532d" metalness={0.02} roughness={0.88} flatShading />
        </mesh>
      </group>
    </group>
  );
}

/** Small café table + open laptop (screen glow). */
export function LaptopTable(props: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={props.position} rotation={[0, props.rotationY ?? 0, 0]}>
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.42, 0.04, 20]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.35} roughness={0.28} envMapIntensity={0.65} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.04, 0.045, 0.36, 8]} />
        <meshStandardMaterial color="#71717a" metalness={0.5} roughness={0.35} />
      </mesh>
      <group position={[0, 0.52, -0.05]} rotation={[-0.45, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.02, 0.34]} />
          <meshStandardMaterial color="#27272a" metalness={0.4} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.011, -0.14]} rotation={[-0.2, 0, 0]}>
          <boxGeometry args={[0.5, 0.008, 0.3]} />
          <meshStandardMaterial color="#0c4a6e" emissive="#38bdf8" emissiveIntensity={0.55} metalness={0.2} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}
