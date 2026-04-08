'use client';

import { Html } from '@react-three/drei';
import { useState } from 'react';
import { DoubleSide } from 'three';
import { LobbyVrFloatingLabel, LobbyVrPortalChip } from './lobby-vr-chrome';

function setCursor(pointer: boolean) {
  if (typeof document === 'undefined') return;
  document.body.style.cursor = pointer ? 'pointer' : 'auto';
}

export type NavigationHotspot3DProps = {
  position: [number, number, number];
  rotationY?: number;
  /** Overhead sign */
  overheadLabel: string;
  /** Floor / portal label */
  portalLabel: string;
  variant?: 'arch' | 'wide';
  onActivate: () => void;
};

/** Hall portal: stone jambs, wood inlay, dark glass plane, threshold — GLB-ready group. */
export function NavigationHotspot3D(props: NavigationHotspot3DProps) {
  const { position, rotationY = 0, overheadLabel, portalLabel, variant = 'arch', onActivate } = props;
  const [hover, setHover] = useState(false);
  const w = variant === 'wide' ? 5.2 : 2.85;
  const h = 3.45;
  const d = 0.16;
  const emissive = hover ? 0.52 : 0.12;
  const rim = hover ? 0.28 : 0.05;

  const bind = {
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHover(true);
      setCursor(true);
    },
    onPointerOut: () => {
      setHover(false);
      setCursor(false);
    },
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onActivate();
    },
  };

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Overhead soffit + integrated light strip */}
      <mesh position={[0, h + 0.55, 0]} castShadow receiveShadow {...bind}>
        <boxGeometry args={[w + 1.25, 0.4, 0.3]} />
        <meshStandardMaterial color="#f4f4f5" metalness={0.16} roughness={0.22} envMapIntensity={0.7} />
      </mesh>
      <mesh position={[0, h + 0.52, 0.14]} castShadow receiveShadow {...bind}>
        <boxGeometry args={[w + 0.95, 0.05, 0.12]} />
        <meshStandardMaterial
          color="#fefce8"
          emissive="#fef08a"
          emissiveIntensity={hover ? 0.35 : 0.14}
          metalness={0.2}
          roughness={0.28}
          envMapIntensity={0.45}
        />
      </mesh>
      <mesh position={[0, h + 0.55, 0.17]} castShadow receiveShadow {...bind}>
        <boxGeometry args={[w + 1.05, 0.06, 0.2]} />
        <meshStandardMaterial color="#44403c" metalness={0.38} roughness={0.4} envMapIntensity={0.38} />
      </mesh>
      <Html position={[0, h + 0.55, 0.24]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
        <LobbyVrFloatingLabel emphasis>{overheadLabel}</LobbyVrFloatingLabel>
      </Html>

      {/* Jambs */}
      <mesh position={[-(w / 2 + 0.12), h / 2, 0]} castShadow receiveShadow {...bind}>
        <boxGeometry args={[0.24, h + 0.38, d + 0.1]} />
        <meshStandardMaterial color="#e7e5e4" metalness={0.11} roughness={0.34} envMapIntensity={0.54} />
      </mesh>
      <mesh position={[-(w / 2 + 0.11), h / 2, 0.03]} castShadow receiveShadow {...bind}>
        <boxGeometry args={[0.045, h * 0.74, d + 0.12]} />
        <meshStandardMaterial color="#5c4f46" metalness={0.08} roughness={0.52} envMapIntensity={0.3} />
      </mesh>
      <mesh position={[w / 2 + 0.12, h / 2, 0]} castShadow receiveShadow {...bind}>
        <boxGeometry args={[0.24, h + 0.38, d + 0.1]} />
        <meshStandardMaterial color="#e7e5e4" metalness={0.11} roughness={0.34} envMapIntensity={0.54} />
      </mesh>
      <mesh position={[w / 2 + 0.11, h / 2, 0.03]} castShadow receiveShadow {...bind}>
        <boxGeometry args={[0.045, h * 0.74, d + 0.12]} />
        <meshStandardMaterial color="#5c4f46" metalness={0.08} roughness={0.52} envMapIntensity={0.3} />
      </mesh>

      {/* Portal surface */}
      <mesh position={[0, h / 2, -0.055]} receiveShadow {...bind}>
        <planeGeometry args={[w * 0.86, h * 0.8]} />
        <meshStandardMaterial
          color="#09090b"
          emissive="#fde047"
          emissiveIntensity={emissive}
          metalness={0.14}
          roughness={0.22}
          side={DoubleSide}
          envMapIntensity={0.45}
        />
      </mesh>
      <mesh position={[0, h / 2, -0.045]} receiveShadow {...bind}>
        <planeGeometry args={[w * 0.8, h * 0.74]} />
        <meshStandardMaterial
          color="#000000"
          emissive="#22d3ee"
          emissiveIntensity={rim}
          metalness={0}
          roughness={1}
          transparent
          opacity={0.38}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Floor threshold + shallow entry pad */}
      <mesh position={[0, 0.1, 0.14]} castShadow receiveShadow {...bind}>
        <boxGeometry args={[w + 0.62, 0.2, 2.25]} />
        <meshStandardMaterial
          color={hover ? '#fafaf9' : '#e7e5e4'}
          metalness={0.14}
          roughness={0.32}
          emissive="#fffbeb"
          emissiveIntensity={hover ? 0.12 : 0.045}
          envMapIntensity={0.5}
        />
      </mesh>
      <mesh position={[0, 0.02, 0.22]} receiveShadow {...bind}>
        <boxGeometry args={[w * 0.92, 0.04, 1.85]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.22} roughness={0.35} envMapIntensity={0.42} />
      </mesh>

      <Html center distanceFactor={7.5} position={[0, -0.42, 0.52]} style={{ pointerEvents: 'none' }}>
        <LobbyVrPortalChip active={hover}>{portalLabel}</LobbyVrPortalChip>
      </Html>
    </group>
  );
}
