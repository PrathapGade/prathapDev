'use client';

import { Html } from '@react-three/drei';
import { Suspense, useRef, useState } from 'react';
import { DoubleSide } from 'three';
import type { Group } from 'three';
import { KioskSignText } from './kiosk-sign-text';
import type { HotspotPayload } from './types';

function setCursor(pointer: boolean) {
  if (typeof document === 'undefined') return;
  document.body.style.cursor = pointer ? 'pointer' : 'auto';
}

type PointerProps = {
  onPick: () => void;
};

function useHotspotPointer(props: PointerProps) {
  const [hover, setHover] = useState(false);
  return {
    hover,
    bind: {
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
        props.onPick();
      },
    },
  };
}

/** Kiosk-style hotspot: readable from distance, enterprise signage language. */
export function PlinthHotspot(props: {
  position: [number, number, number];
  selected: boolean;
  onOpen: (h: HotspotPayload) => void;
  payload: HotspotPayload;
  /** Overall scale (1 = lobby default; &lt;1 for dense grids). */
  towerScale?: number;
  variant?: 'kiosk' | 'compact';
  /** 3D label on kiosk screen (truncated). */
  signText?: string;
  /** Floating HTML label (compact / zones). */
  floatingLabel?: string;
}) {
  const g = useRef<Group>(null);
  const variant = props.variant ?? 'kiosk';
  const scale = props.towerScale ?? 1;
  const { hover, bind } = useHotspotPointer({ onPick: () => props.onOpen(props.payload) });

  const emissive = props.selected ? 0.14 : hover ? 0.09 : 0.03;

  if (variant === 'compact') {
    const s = props.towerScale ? 1.15 * props.towerScale : 1.15;
    return (
      <group ref={g} position={props.position} scale={scale}>
        <mesh {...bind}>
          <boxGeometry args={[s, 0.22, s]} />
          <meshStandardMaterial
            color={hover ? '#e0e7f0' : '#f4f7fb'}
            metalness={0.1}
            roughness={0.38}
            emissive="#1e40af"
            emissiveIntensity={emissive}
          />
        </mesh>
        <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]} {...bind}>
          <torusGeometry args={[s * 0.42, 0.04, 12, 32]} />
          <meshStandardMaterial
            color="#38bdf8"
            metalness={0.2}
            roughness={0.35}
            emissive="#0ea5e9"
            emissiveIntensity={hover || props.selected ? 0.35 : 0.12}
          />
        </mesh>
        {props.floatingLabel ? (
          <Html center distanceFactor={9} position={[0, 0.52, 0]} style={{ pointerEvents: 'none' }}>
            <div className="max-w-[140px] rounded-md border border-slate-400/80 bg-white/95 px-2 py-1 text-center text-[9px] font-bold uppercase leading-tight tracking-wide text-slate-800 shadow-md">
              {props.floatingLabel}
            </div>
          </Html>
        ) : null}
      </group>
    );
  }

  return (
    <group ref={g} position={props.position} scale={scale}>
      <mesh {...bind} position={[0, 0.11, 0]}>
        <boxGeometry args={[2.05, 0.22, 2.05]} />
        <meshStandardMaterial
          color={hover ? '#dce6f2' : '#eef4fa'}
          metalness={0.1}
          roughness={0.4}
          emissive="#1e3a5f"
          emissiveIntensity={emissive}
        />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} {...bind}>
        <torusGeometry args={[0.95, 0.045, 10, 40]} />
        <meshStandardMaterial
          color="#7dd3fc"
          metalness={0.22}
          roughness={0.32}
          emissive="#0284c7"
          emissiveIntensity={hover || props.selected ? 0.45 : 0.18}
        />
      </mesh>
      <mesh position={[0, 0.75, 0]} {...bind}>
        <cylinderGeometry args={[0.07, 0.09, 1.15, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.25} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.42, 0]} {...bind}>
        <boxGeometry args={[1.05, 0.62, 0.07]} />
        <meshStandardMaterial
          color="#f8fafc"
          metalness={0.08}
          roughness={0.28}
          emissive="#0c4a6e"
          emissiveIntensity={0.04}
        />
      </mesh>
      <mesh position={[0, 1.42, 0.045]} {...bind}>
        <planeGeometry args={[0.88, 0.48]} />
        <meshStandardMaterial
          color="#0f172a"
          metalness={0.15}
          roughness={0.25}
          emissive="#38bdf8"
          emissiveIntensity={0.08}
        />
      </mesh>
      {props.signText ? (
        <Suspense fallback={null}>
          <KioskSignText text={props.signText} />
        </Suspense>
      ) : null}
    </group>
  );
}

/** Grand portal — switches hall; reads as architecture, not a flat tile. */
export function PortalPad(props: {
  position: [number, number, number];
  onActivate: () => void;
  accent?: boolean;
}) {
  const { hover, bind } = useHotspotPointer({ onPick: props.onActivate });
  const accent = props.accent;

  return (
    <group position={props.position}>
      <mesh {...bind} position={[0, 0.08, 0]}>
        <boxGeometry args={[4.2, 0.16, 4.2]} />
        <meshStandardMaterial
          color={accent ? '#dbeafe' : '#f1f5f9'}
          metalness={0.08}
          roughness={0.42}
          emissive={accent ? '#0369a1' : '#64748b'}
          emissiveIntensity={hover ? 0.12 : accent ? 0.07 : 0.04}
        />
      </mesh>
      <mesh position={[-1.35, 1.35, 0]} {...bind}>
        <boxGeometry args={[0.38, 2.75, 0.38]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.06} roughness={0.48} />
      </mesh>
      <mesh position={[1.35, 1.35, 0]} {...bind}>
        <boxGeometry args={[0.38, 2.75, 0.38]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.06} roughness={0.48} />
      </mesh>
      <mesh position={[0, 2.72, 0]} {...bind}>
        <boxGeometry args={[3.35, 0.32, 0.42]} />
        <meshStandardMaterial
          color="#f8fafc"
          metalness={0.12}
          roughness={0.35}
          emissive="#0ea5e9"
          emissiveIntensity={hover ? 0.1 : 0.05}
        />
      </mesh>
      <mesh position={[0, 1.35, 0.22]} {...bind}>
        <planeGeometry args={[2.4, 2.35]} />
        <meshStandardMaterial
          color={accent ? '#bae6fd' : '#e0f2fe'}
          metalness={0.04}
          roughness={0.45}
          transparent
          opacity={0.42}
          emissive="#0284c7"
          emissiveIntensity={hover ? 0.15 : 0.06}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}
