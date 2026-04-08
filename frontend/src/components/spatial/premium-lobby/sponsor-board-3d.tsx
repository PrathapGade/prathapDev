'use client';

import { Html } from '@react-three/drei';
import { DoubleSide } from 'three';

export type SponsorBoard3DProps = {
  position: [number, number, number];
  rotationY?: number;
  label: string;
  width?: number;
  height?: number;
};

/** Mezzanine sponsor plaque — bronze frame, uplight wash, premium HTML tile. */
export function SponsorBoard3D(props: SponsorBoard3DProps) {
  const { position, rotationY = 0, label, width = 2.8, height = 1.35 } = props;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, -0.16]}>
        <planeGeometry args={[width + 0.6, height + 0.42]} />
        <meshStandardMaterial color="#020617" emissive="#0f172a" emissiveIntensity={0.5} roughness={0.94} />
      </mesh>
      <mesh position={[0, -height * 0.42, -0.08]} rotation={[-0.18, 0, 0]}>
        <planeGeometry args={[width + 0.35, 0.55]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={0.55}
          roughness={0.75}
          transparent
          opacity={0.35}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 0, -0.07]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.32, height + 0.24, 0.14]} />
        <meshStandardMaterial color="#1e293b" metalness={0.48} roughness={0.28} envMapIntensity={0.58} />
      </mesh>
      <mesh position={[-(width / 2 + 0.02), 0, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.06, height + 0.12, 0.08]} />
        <meshStandardMaterial color="#78350f" metalness={0.35} roughness={0.42} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[(width / 2 + 0.02), 0, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.06, height + 0.12, 0.08]} />
        <meshStandardMaterial color="#78350f" metalness={0.35} roughness={0.42} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.02]} receiveShadow>
        <planeGeometry args={[width + 0.08, height + 0.08]} />
        <meshStandardMaterial
          color="#fcd34d"
          emissive="#fbbf24"
          emissiveIntensity={0.32}
          metalness={0.24}
          roughness={0.4}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0, 0.05]} receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial color="#fafaf9" metalness={0.1} roughness={0.3} side={DoubleSide} envMapIntensity={0.68} />
      </mesh>
      <Html position={[0, 0, 0.08]} transform center distanceFactor={6} style={{ pointerEvents: 'none' }}>
        <div className="flex h-[76px] w-[144px] flex-col items-center justify-center rounded-lg border border-stone-200/90 bg-gradient-to-b from-white via-stone-50 to-stone-100/95 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_12px_32px_rgba(15,23,42,0.08)] sm:h-[88px] sm:w-[172px]">
          <p className="font-ev-display text-[6px] font-bold uppercase tracking-[0.28em] text-amber-800/80 sm:text-[7px]">Sponsor</p>
          <p className="mt-1.5 text-center font-ev-sans text-[10px] font-bold uppercase leading-tight tracking-[0.1em] text-stone-700 sm:text-[11px]">
            {label}
          </p>
        </div>
      </Html>
    </group>
  );
}

export type OrganizerLogo3DProps = {
  position: [number, number, number];
  rotationY?: number;
  label: string;
  logoUrl?: string | null;
};

export function OrganizerLogo3D(props: OrganizerLogo3DProps) {
  const { position, rotationY = 0, label, logoUrl } = props;
  const url = logoUrl?.trim();
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, -0.14]}>
        <planeGeometry args={[2.72, 1.42]} />
        <meshStandardMaterial color="#020617" emissive="#1e1b4b" emissiveIntensity={0.42} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0, -0.05]} castShadow receiveShadow>
        <boxGeometry args={[2.34, 1.18, 0.12]} />
        <meshStandardMaterial color="#0f172a" metalness={0.32} roughness={0.34} envMapIntensity={0.52} />
      </mesh>
      <mesh position={[0, 0.52, 0.03]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.08, 0.06]} />
        <meshStandardMaterial color="#c4b5fd" emissive="#a78bfa" emissiveIntensity={0.25} metalness={0.2} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.03]} castShadow receiveShadow>
        <boxGeometry args={[2.16, 1.02, 0.05]} />
        <meshStandardMaterial color="#fafafa" metalness={0.08} roughness={0.2} envMapIntensity={0.72} />
      </mesh>
      <Html position={[0, 0, 0.07]} transform center distanceFactor={6.5} style={{ pointerEvents: 'none' }}>
        <div className="flex h-[58px] w-[min(210px,52vw)] flex-col items-center justify-center rounded-lg border-2 border-slate-200/80 bg-white px-3 shadow-[0_10px_36px_rgba(15,23,42,0.14)]">
          <p className="font-ev-display text-[6px] font-bold uppercase tracking-[0.26em] text-slate-400 sm:text-[7px]">Organizer</p>
          <div className="mt-1 flex min-h-[36px] w-full items-center justify-center">
            {url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt="" className="max-h-11 w-auto max-w-[190px] object-contain" />
            ) : (
              <p className="text-center font-ev-display text-[10px] font-bold uppercase tracking-[0.14em] text-slate-700 sm:text-[11px]">
                {label}
              </p>
            )}
          </div>
        </div>
      </Html>
    </group>
  );
}
