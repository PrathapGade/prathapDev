'use client';

import { Html } from '@react-three/drei';
import { DoubleSide } from 'three';
import { SpatialRasterImage } from '../spatial-raster-image';
import { LobbyVrFloatingLabel } from './lobby-vr-chrome';

export type InfoDesk3DProps = {
  position?: [number, number, number];
  rotationY?: number;
  /** Shown on vertical screen; falls back to lines if no image */
  eventScreenUrl?: string | null;
  eventTitle: string;
  deskLabel?: string;
};

/** Premium reception: illuminated plinth rings, brass trim, vertical pylon, event screen — GLB-ready. */
export function InfoDesk3D(props: InfoDesk3DProps) {
  const {
    position = [0, 0, 6.2],
    rotationY = 0,
    eventScreenUrl,
    eventTitle,
    deskLabel = 'INFO DESK',
  } = props;
  const screen = eventScreenUrl?.trim() || null;
  const slats = 16;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Ground wash — stronger concentric glow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]} receiveShadow>
        <ringGeometry args={[2.35, 3.55, 56]} />
        <meshStandardMaterial
          color="#fff7ed"
          emissive="#f97316"
          emissiveIntensity={0.72}
          metalness={0.28}
          roughness={0.22}
          transparent
          opacity={0.96}
          envMapIntensity={0.68}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
        <ringGeometry args={[3.25, 3.48, 48]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.062, 0]} receiveShadow>
        <ringGeometry args={[3.45, 3.62, 40]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.08} depthWrite={false} />
      </mesh>

      {/* Rear pylon — reads as signage anchor */}
      <mesh position={[0, 1.85, -1.85]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 3.2, 0.38]} />
        <meshStandardMaterial color="#e7e5e4" metalness={0.12} roughness={0.28} envMapIntensity={0.55} />
      </mesh>
      <mesh position={[0.01, 1.85, -1.64]} castShadow receiveShadow>
        <boxGeometry args={[0.06, 2.65, 0.12]} />
        <meshStandardMaterial
          color="#0c0a09"
          emissive="#fb923c"
          emissiveIntensity={0.55}
          metalness={0.2}
          roughness={0.26}
        />
      </mesh>
      <Html position={[0.45, 2.35, -1.62]} transform center distanceFactor={6} style={{ pointerEvents: 'none' }}>
        <LobbyVrFloatingLabel emphasis className="!px-2.5 !py-1">
          <span className="tracking-[0.35em]">INFO</span>
        </LobbyVrFloatingLabel>
      </Html>

      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.05, 2.22, 0.92, 44, 1, false, Math.PI * 0.06, Math.PI * 0.94]} />
        <meshStandardMaterial color="#fafaf9" metalness={0.14} roughness={0.14} envMapIntensity={0.78} />
      </mesh>
      <mesh position={[0, 0.93, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[2.14, 0.038, 10, 52]} />
        <meshStandardMaterial color="#b45309" metalness={0.58} roughness={0.28} envMapIntensity={0.48} />
      </mesh>
      <mesh position={[0, 0.93, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[2.22, 0.018, 8, 52]} />
        <meshStandardMaterial color="#fde68a" emissive="#fcd34d" emissiveIntensity={0.25} metalness={0.3} roughness={0.35} />
      </mesh>

      <group position={[0, 0.18, -0.04]}>
        {Array.from({ length: slats }, (_, i) => {
          const a = Math.PI * 0.06 + (i / Math.max(slats - 1, 1)) * Math.PI * 0.94;
          const x = Math.sin(a) * 1.92;
          const z = Math.cos(a) * 1.92;
          return (
            <mesh key={i} position={[x, 0.24, z]} rotation={[0, -a + Math.PI / 2, 0]} castShadow>
              <boxGeometry args={[0.11, 0.5, 0.05]} />
              <meshStandardMaterial color="#4a3f36" metalness={0.08} roughness={0.48} envMapIntensity={0.38} />
            </mesh>
          );
        })}
      </group>

      <mesh position={[0, 0.94, 0.35]} castShadow receiveShadow>
        <boxGeometry args={[1.58, 0.055, 0.88]} />
        <meshStandardMaterial color="#0c0a09" metalness={0.22} roughness={0.28} envMapIntensity={0.45} />
      </mesh>

      {/* Kiosk screen stack */}
      <group position={[1.38, 1.28, 0.2]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.9, -0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.22, 1.95, 0.14]} />
          <meshStandardMaterial color="#d4d4d8" metalness={0.25} roughness={0.26} envMapIntensity={0.52} />
        </mesh>
        <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 1.88, 0.12]} />
          <meshStandardMaterial color="#1c1917" metalness={0.12} roughness={0.32} envMapIntensity={0.4} />
        </mesh>
        <mesh position={[0.08, 0.9, 0.09]} receiveShadow>
          <planeGeometry args={[1.2, 1.68]} />
          <meshStandardMaterial
            color="#020617"
            emissive="#f1f5f9"
            emissiveIntensity={0.14}
            metalness={0.08}
            roughness={0.2}
            side={DoubleSide}
            envMapIntensity={0.5}
          />
        </mesh>
        {screen ? (
          <group position={[0.09, 0.9, 0.1]}>
            <SpatialRasterImage url={screen} position={[0, 0, 0]} size={[1.08, 1.52]} transparent />
          </group>
        ) : (
          <Html position={[0.44, 0.9, 0.13]} transform center distanceFactor={5} style={{ pointerEvents: 'none' }}>
            <div className="w-[min(210px,56vw)] rounded-lg border border-amber-500/20 bg-gradient-to-b from-stone-950 via-stone-900 to-stone-950 px-3 py-2.5 text-left shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
              <p className="font-ev-display text-[8px] font-bold uppercase tracking-[0.22em] text-amber-200/95">Welcome</p>
              <p className="mt-1.5 font-ev-sans text-[12px] font-semibold leading-snug text-white">{eventTitle}</p>
            </div>
          </Html>
        )}
      </group>

      <Html position={[0, 1.06, 0.58]} center distanceFactor={7} style={{ pointerEvents: 'none' }}>
        <div className="rounded-lg border border-amber-300/55 bg-gradient-to-b from-white via-amber-50/95 to-amber-100/80 px-3.5 py-2 shadow-[0_8px_32px_rgba(217,119,6,0.22),0_0_0_1px_rgba(255,255,255,0.5)]">
          <p className="text-center font-ev-display text-[9px] font-bold uppercase tracking-[0.34em] text-stone-900 sm:text-[10px]">{deskLabel}</p>
        </div>
      </Html>
    </group>
  );
}
