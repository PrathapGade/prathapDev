'use client';

import type { ReactElement } from 'react';
import { Html } from '@react-three/drei';
import { DoubleSide } from 'three';
import { SpatialRasterImage } from '../spatial-raster-image';

const WOOD = '#c9a87a';
const WOOD_DARK = '#8b6f4a';
const STONE = '#e2e6eb';
const WALL = '#eef1f5';

function TieredSeating() {
  const rows = 5;
  const desksPerArc = 11;
  const out: ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    const radius = 5.2 + r * 1.05;
    const z0 = 1.15 + r * 0.72;
    const y = 0.12 + r * 0.2;
    const ang0 = -0.62 * Math.PI;
    const ang1 = 0.62 * Math.PI;
    for (let i = 0; i < desksPerArc; i++) {
      const t = i / Math.max(desksPerArc - 1, 1);
      const ang = ang0 + t * (ang1 - ang0);
      const x = Math.sin(ang) * radius * 0.98;
      const z = z0 + Math.cos(ang) * radius * 0.22;
      out.push(
        <group key={`${r}-${i}`} position={[x, y, z]} rotation={[0, ang + Math.PI, 0]}>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.52, 0.06, 0.38]} />
            <meshStandardMaterial color={WOOD} metalness={0.08} roughness={0.52} />
          </mesh>
          <mesh position={[0, 0.22, -0.06]}>
            <boxGeometry args={[0.42, 0.28, 0.06]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.12} roughness={0.45} />
          </mesh>
          <mesh position={[0.2, 0.32, 0.08]} rotation={[0.35, 0, 0]}>
            <planeGeometry args={[0.22, 0.14]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0ea5e9"
              emissiveIntensity={0.45}
              metalness={0.02}
              roughness={0.35}
              side={DoubleSide}
            />
          </mesh>
        </group>
      );
    }
  }
  return <group>{out}</group>;
}

function StageAndScreen(props: {
  eventTitle: string;
  bannerUrl: string | null;
  tenantLogo: string | null;
  dark: boolean;
}) {
  const { eventTitle, bannerUrl, tenantLogo, dark } = props;
  const screenZ = -11.02;
  const woodRough = dark ? 0.5 : 0.42;

  return (
    <group>
      <mesh position={[0, 0.28, -9.35]} rotation={[0.04, 0, 0]}>
        <boxGeometry args={[14.5, 0.36, 4.2]} />
        <meshStandardMaterial color={WOOD} metalness={0.06} roughness={woodRough} />
      </mesh>
      <mesh position={[0, 0.52, -9.9]} rotation={[0.08, 0, 0]}>
        <boxGeometry args={[12.8, 0.22, 2.8]} />
        <meshStandardMaterial color={WOOD_DARK} metalness={0.08} roughness={0.48} />
      </mesh>

      <mesh position={[0, 3.15, -11.28]}>
        <boxGeometry args={[26.5, 6.6, 0.38]} />
        <meshStandardMaterial color={WALL} metalness={0.05} roughness={0.44} />
      </mesh>
      <mesh position={[0, 0.82, -11.12]}>
        <boxGeometry args={[26.5, 0.26, 0.12]} />
        <meshStandardMaterial color="#dce3ec" metalness={0.06} roughness={0.4} />
      </mesh>

      {bannerUrl ? (
        <mesh position={[0, 2.65, -11.06]}>
          <planeGeometry args={[15.2, 4.85]} />
          <meshStandardMaterial
            color="#0c1222"
            emissive="#1e1b4b"
            emissiveIntensity={dark ? 0.12 : 0.08}
            metalness={0.04}
            roughness={0.4}
            side={DoubleSide}
          />
        </mesh>
      ) : (
        <mesh position={[0, 2.65, -11.06]}>
          <planeGeometry args={[15.2, 4.85]} />
          <meshStandardMaterial
            color={dark ? '#1e1033' : '#312e81'}
            emissive={dark ? '#4c1d95' : '#4338ca'}
            emissiveIntensity={dark ? 0.35 : 0.22}
            metalness={0.04}
            roughness={0.35}
            side={DoubleSide}
          />
        </mesh>
      )}

      {bannerUrl ? (
        <group position={[0, 2.65, screenZ]}>
          <SpatialRasterImage url={bannerUrl} position={[0, 0, 0]} size={[14.8, 4.6]} transparent />
        </group>
      ) : null}

      <group position={[-5.2, 1.05, -9.55]} rotation={[0, 0.12, 0]}>
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 1.1, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.2} roughness={0.35} />
        </mesh>
      </group>

      {!bannerUrl ? (
        <Html
          transform
          occlude={false}
          position={[0, 2.65, -10.99]}
          center
          distanceFactor={5.2}
          style={{ pointerEvents: 'none', width: 'min(720px, 92vw)' }}
        >
          <div
            className="pointer-events-none rounded-xl px-4 py-3 text-center shadow-[0_24px_80px_rgba(0,0,0,0.35)] sm:px-6 sm:py-5"
            style={{
              background: dark
                ? 'linear-gradient(160deg, rgba(76,29,149,0.92) 0%, rgba(30,58,138,0.88) 55%, rgba(15,23,42,0.9) 100%)'
                : 'linear-gradient(155deg, rgba(91,33,182,0.9) 0%, rgba(37,99,235,0.85) 50%, rgba(30,64,175,0.88) 100%)',
              border: '1px solid rgba(255,255,255,0.12)',
            }}
          >
            <div className="flex flex-wrap items-center justify-center gap-3 opacity-90">
              {tenantLogo ? (
                <img src={tenantLogo} alt="" className="h-7 w-auto max-w-[100px] object-contain brightness-0 invert sm:h-8" />
              ) : null}
              <p className="font-ev-display text-[10px] font-bold uppercase tracking-[0.28em] text-white/90 sm:text-[11px]">
                Virtual education expo
              </p>
            </div>
            <h1 className="mt-2 font-ev-display text-lg font-bold leading-tight tracking-tight text-white drop-shadow-md sm:text-2xl">
              {eventTitle}
            </h1>
            <p className="mt-1.5 font-ev-sans text-[11px] font-medium text-violet-100/95 sm:text-sm">
              Global learning · Trusted lenders · Limitless opportunities
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:gap-3">
              {['Live webinars', 'Talk to advisors', 'Brochures'].map((label) => (
                <span
                  key={label}
                  className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 font-ev-sans text-[9px] font-semibold uppercase tracking-wider text-white/95 backdrop-blur-sm sm:text-[10px]"
                >
                  {label}
                </span>
              ))}
            </div>
            <div className="mt-4 flex justify-center">
              <span className="rounded-full bg-violet-400 px-5 py-2 font-ev-sans text-[10px] font-bold uppercase tracking-[0.14em] text-slate-950 shadow-lg sm:text-xs">
                Explore · Connect · Succeed
              </span>
            </div>
          </div>
        </Html>
      ) : null}

      <mesh position={[-6.4, 2.2, -11.05]} rotation={[0, 0.08, 0]}>
        <planeGeometry args={[1.15, 1.15]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.04} roughness={0.4} />
      </mesh>
      {tenantLogo ? (
        <group position={[-6.4, 2.2, -11.04]} rotation={[0, 0.08, 0]}>
          <SpatialRasterImage url={tenantLogo} position={[0, 0, 0]} size={[1.05, 1.05]} transparent />
        </group>
      ) : null}
    </group>
  );
}

function LandscapeWindows(props: { dark: boolean }) {
  const em = props.dark ? 0.08 : 0.14;
  return (
    <>
      {[
        [16.2, 2.85, 1.5],
        [16.2, 2.85, -2.8],
      ].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[11, 5.4]} />
          <meshStandardMaterial
            color="#86efac"
            emissive="#22c55e"
            emissiveIntensity={em}
            metalness={0.02}
            roughness={0.25}
            transparent
            opacity={0.88}
            side={DoubleSide}
          />
        </mesh>
      ))}
      <mesh position={[16.05, 2.2, -0.6]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[10.6, 3.8]} />
        <meshStandardMaterial
          color="#bbf7d0"
          emissive="#4ade80"
          emissiveIntensity={em * 0.85}
          metalness={0.02}
          roughness={0.35}
          transparent
          opacity={0.35}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

/** University-fair style auditorium: tiered wood seating, main stage LED wall, side daylight windows. */
export function LobbyEnvironment(props: {
  eventTitle: string;
  bannerUrl?: string | null;
  tenantLogoUrl?: string | null;
  /** ExpoVerse spatial route — dimmer house lights, stronger screen glow */
  darkVenue?: boolean;
}) {
  const banner = props.bannerUrl?.trim() || null;
  const tenantLogo = props.tenantLogoUrl?.trim() || null;
  const dark = Boolean(props.darkVenue);

  const sky = dark ? '#1c1828' : '#e4ebf4';
  const floorMetal = dark ? 0.22 : 0.28;

  return (
    <group>
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[130, 32, 22]} />
        <meshBasicMaterial color={sky} transparent opacity={dark ? 0.97 : 0.94} depthWrite={false} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]}>
        <planeGeometry args={[70, 70]} />
        <meshPhysicalMaterial
          color={STONE}
          metalness={floorMetal}
          roughness={dark ? 0.28 : 0.22}
          clearcoat={0.4}
          clearcoatRoughness={0.35}
          reflectivity={0.45}
        />
      </mesh>

      {[-20, -7, 7, 20].map((z, i) => (
        <mesh key={`ceil-${i}`} position={[0, 5.45, z]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.2, 0.07, 12, 52]} />
          <meshStandardMaterial
            color="#fafafa"
            emissive={dark ? '#a78bfa' : '#fef3c7'}
            emissiveIntensity={dark ? 0.2 : 0.5}
            metalness={0.12}
            roughness={0.34}
          />
        </mesh>
      ))}

      <mesh position={[-17.2, 2.75, -1]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[24, 5.6]} />
        <meshStandardMaterial color={WALL} metalness={0.04} roughness={0.48} side={DoubleSide} />
      </mesh>

      <LandscapeWindows dark={dark} />

      <StageAndScreen eventTitle={props.eventTitle} bannerUrl={banner} tenantLogo={tenantLogo} dark={dark} />
      <TieredSeating />
    </group>
  );
}
