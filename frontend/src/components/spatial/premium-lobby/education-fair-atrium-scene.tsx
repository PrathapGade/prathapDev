'use client';

import { useState } from 'react';
import { Environment, Html } from '@react-three/drei';
import { DoubleSide } from 'three';
import type { HotspotPayload, SpatialSpace } from '../types';
import type { EducationFairLobbyPlaceholders } from './education-fair-lobby-config';
import { LobbyArchitectureSkeleton } from './lobby-architecture-skeleton';
import { InfoDesk3D } from './info-desk-3d';
import { LobbyMarbleFloor } from './lobby-realistic-floor';
import { LaptopTable, LoungeArmchair, RealisticPlanter } from './lobby-prop-meshes';
import { NavigationHotspot3D } from './navigation-hotspot-3d';
import { LobbyVrBoothBadge, LobbyVrFloatingLabel, LobbyVrStackedLabel } from './lobby-vr-chrome';
import { OrganizerLogo3D, SponsorBoard3D } from './sponsor-board-3d';
import { WelcomingLobbyRobot } from './welcoming-lobby-robot';

/** Continuous bleachers along the west side — wood-forward tiers. */
function LeftGrandstand() {
  const tiers: { x: number; y: number; z: number; w: number; d: number; ry: number }[] = [
    { x: -12.4, y: 0.16, z: -0.8, w: 0.55, d: 12.5, ry: 0.05 },
    { x: -12.95, y: 0.4, z: -0.75, w: 0.52, d: 12.2, ry: 0.05 },
    { x: -13.48, y: 0.64, z: -0.7, w: 0.5, d: 11.9, ry: 0.05 },
    { x: -14.0, y: 0.88, z: -0.65, w: 0.48, d: 11.6, ry: 0.05 },
    { x: -14.5, y: 1.12, z: -0.6, w: 0.46, d: 11.3, ry: 0.05 },
  ];
  return (
    <group>
      {tiers.map((t, i) => (
        <mesh key={i} position={[t.x, t.y, t.z]} rotation={[0, t.ry, 0]} castShadow receiveShadow>
          <boxGeometry args={[t.w, 0.14, t.d]} />
          <meshStandardMaterial color="#8b7355" metalness={0.06} roughness={0.48} envMapIntensity={0.42} />
        </mesh>
      ))}
    </group>
  );
}

function NetworkingTerrace() {
  return (
    <group>
      <mesh position={[12.2, 0.55, 4.8]} rotation={[0.08, -0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.2, 0.14, 5.5]} />
        <meshStandardMaterial color="#b9a08c" metalness={0.07} roughness={0.46} envMapIntensity={0.42} />
      </mesh>
      <LoungeArmchair position={[10.9, 0, 3.15]} rotationY={-0.85} fabric="#e7e5e4" />
      <LoungeArmchair position={[12.85, 0, 3.55]} rotationY={-2.35} fabric="#d6d3d1" />
      <LoungeArmchair position={[11.35, 0, 5.35]} rotationY={-0.45} fabric="#f5f5f4" />
      <LaptopTable position={[11.95, 0, 4.25]} rotationY={-0.55} />
      <LaptopTable position={[10.45, 0, 5.05]} rotationY={0.35} />
      <RealisticPlanter position={[11.2, 0, 4.2]} scale={1} />
    </group>
  );
}

function CounsellingGlass(props: { onOpenPanel: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <group position={[14.2, 0, -5.8]} rotation={[0, -0.55, 0]}>
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 2.7, 2.4]} />
        <meshPhysicalMaterial
          color="#f8fafc"
          metalness={0.14}
          roughness={0.06}
          transmission={0.62}
          thickness={0.2}
          transparent
          opacity={0.42}
          side={DoubleSide}
          envMapIntensity={0.85}
        />
      </mesh>
      <mesh
        position={[0, 1.35, 1.22]}
        castShadow
        receiveShadow
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHover(false);
          if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          props.onOpenPanel();
        }}
      >
        <planeGeometry args={[2.8, 2.2]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive="#7dd3fc"
          emissiveIntensity={hover ? 0.22 : 0.08}
          metalness={0.09}
          roughness={0.2}
          transparent
          opacity={0.68}
          side={DoubleSide}
          envMapIntensity={0.62}
        />
      </mesh>
      <Html position={[0, 2.55, 1.25]} center distanceFactor={7} style={{ pointerEvents: 'none' }}>
        <LobbyVrStackedLabel title="Counselling" subtitle="Private sessions" variant="sky" />
      </Html>
    </group>
  );
}

function WebinarStagePreview() {
  return (
    <group position={[-11.8, 0, -4.5]} rotation={[0, 0.48, 0]}>
      <mesh position={[0, 1.65, -1.14]} castShadow receiveShadow>
        <boxGeometry args={[2.65, 1.58, 0.12]} />
        <meshStandardMaterial color="#1e293b" metalness={0.24} roughness={0.38} envMapIntensity={0.38} />
      </mesh>
      <mesh position={[0, 1.65, -1.06]}>
        <planeGeometry args={[2.38, 1.38]} />
        <meshStandardMaterial
          color="#0c4a6e"
          emissive="#38bdf8"
          emissiveIntensity={0.68}
          metalness={0.09}
          roughness={0.26}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[0, 2.48, -1.06]}>
        <boxGeometry args={[2.72, 0.14, 0.08]} />
        <meshStandardMaterial color="#44403c" metalness={0.2} roughness={0.4} envMapIntensity={0.32} />
      </mesh>
    </group>
  );
}

function ModularBoothUnit(props: { label: string }) {
  const { label } = props;
  return (
    <group>
      <mesh position={[0, -0.15, 0.55]} receiveShadow>
        <boxGeometry args={[2.35, 0.14, 1.05]} />
        <meshStandardMaterial color="#6b5d4f" metalness={0.06} roughness={0.52} envMapIntensity={0.32} />
      </mesh>
      <mesh position={[-0.92, 0.35, 0.42]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 2.15, 0.72]} />
        <meshStandardMaterial color="#f5f5f4" metalness={0.08} roughness={0.36} envMapIntensity={0.52} />
      </mesh>
      <mesh position={[0.92, 0.35, 0.42]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 2.15, 0.72]} />
        <meshStandardMaterial color="#f5f5f4" metalness={0.08} roughness={0.36} envMapIntensity={0.52} />
      </mesh>
      <mesh position={[0, 1.42, 0.15]} castShadow receiveShadow>
        <boxGeometry args={[2.25, 0.22, 0.95]} />
        <meshStandardMaterial color="#e7e5e4" metalness={0.1} roughness={0.34} envMapIntensity={0.48} />
      </mesh>
      <mesh position={[0, 0.95, 0.52]} castShadow receiveShadow>
        <boxGeometry args={[2.05, 0.38, 0.38]} />
        <meshStandardMaterial color="#d6d3d1" metalness={0.12} roughness={0.4} envMapIntensity={0.42} />
      </mesh>
      <mesh position={[0, 0.45, 0.18]}>
        <boxGeometry args={[1.95, 1.55, 0.34]} />
        <meshStandardMaterial color="#fafaf9" metalness={0.09} roughness={0.32} envMapIntensity={0.58} />
      </mesh>
      <mesh position={[0, 0.85, 0.36]}>
        <planeGeometry args={[1.65, 0.42]} />
        <meshStandardMaterial
          color="#0f172a"
          emissive="#334155"
          emissiveIntensity={0.2}
          metalness={0.14}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[0, 0.2, 0.36]}>
        <planeGeometry args={[1.75, 0.55]} />
        <meshStandardMaterial color="#1c1917" metalness={0.16} roughness={0.26} envMapIntensity={0.4} />
      </mesh>
      <Html position={[0, 0.82, 0.38]} transform center distanceFactor={5.2} style={{ pointerEvents: 'none' }}>
        <LobbyVrBoothBadge zone="University row" name={label} />
      </Html>
    </group>
  );
}

function ExhibitBoothFacades(props: { titles: [string, string, string] }) {
  const [a, b, c] = props.titles;
  const items = [
    { x: -2.45, label: a },
    { x: 0, label: b },
    { x: 2.45, label: c },
  ];
  return (
    <group position={[0, 0, -16.2]}>
      <mesh position={[0, 1.85, -0.38]} receiveShadow>
        <boxGeometry args={[9.4, 3.9, 0.28]} />
        <meshStandardMaterial color="#e4e0da" metalness={0.05} roughness={0.6} envMapIntensity={0.34} />
      </mesh>
      {items.map((it) => (
        <group key={it.label} position={[it.x, 1.35, 0.18]}>
          <ModularBoothUnit label={it.label} />
        </group>
      ))}
    </group>
  );
}

function BalconyGallery(props: { placeholders: EducationFairLobbyPlaceholders; tenantLogoUrl?: string | null }) {
  const { placeholders, tenantLogoUrl } = props;
  return (
    <group>
      <mesh position={[0, 4.22, -10.45]} castShadow receiveShadow>
        <boxGeometry args={[26.5, 0.28, 1.55]} />
        <meshStandardMaterial color="#d4ccc2" metalness={0.09} roughness={0.4} envMapIntensity={0.38} />
      </mesh>
      <mesh position={[0, 4.38, -9.68]} castShadow>
        <boxGeometry args={[25, 0.12, 0.22]} />
        <meshStandardMaterial color="#bdaa9a" metalness={0.12} roughness={0.38} />
      </mesh>
      <mesh position={[-12.55, 4.32, -4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[16.2, 0.22, 0.95]} />
        <meshStandardMaterial color="#e5e2de" metalness={0.06} roughness={0.44} envMapIntensity={0.32} />
      </mesh>
      <mesh position={[12.55, 4.32, -4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[16.2, 0.22, 0.95]} />
        <meshStandardMaterial color="#e5e2de" metalness={0.06} roughness={0.44} envMapIntensity={0.32} />
      </mesh>

      <SponsorBoard3D position={[-7.5, 4.88, -11.05]} rotationY={0} label={placeholders.sponsorBoard1} />
      <SponsorBoard3D position={[7.5, 4.88, -11.05]} rotationY={0} label={placeholders.sponsorBoard2} />
      <OrganizerLogo3D
        position={[0, 5.08, -11.02]}
        rotationY={0}
        label={placeholders.organizerLogo}
        logoUrl={tenantLogoUrl}
      />
    </group>
  );
}

export type EducationFairAtriumSceneProps = {
  eventTitle: string;
  bannerUrl?: string | null;
  tenantLogoUrl?: string | null;
  placeholders: EducationFairLobbyPlaceholders;
  onEnterSpace: (s: SpatialSpace) => void;
  onOpen: (h: HotspotPayload) => void;
};

export function EducationFairAtriumScene(props: EducationFairAtriumSceneProps) {
  const { eventTitle, bannerUrl, tenantLogoUrl, placeholders, onEnterSpace, onOpen } = props;

  const openNetworking = () => {
    onOpen({
      id: 'nav-networking-lounge',
      kind: 'nav',
      title: 'Networking & lender marketplace',
      body: 'Terrace lounge ahead — meet lenders, counsellors, and university reps. Use Program in the header for timed sessions and breakout links.',
    });
  };

  return (
    <group>
      <Environment preset="lobby" environmentIntensity={0.82} environmentRotation={[0, 1.02, 0]} />

      <LobbyMarbleFloor />
      <LobbyArchitectureSkeleton />
      <LeftGrandstand />

      <directionalLight position={[-14, 18, 8]} intensity={0.4} color="#d4e9ff" />
      <pointLight position={[0, 9, 2]} intensity={0.34} color="#fff7ed" distance={44} decay={2} />
      <pointLight position={[0, 3.1, 6.9]} intensity={0.52} color="#ffedd5" distance={12} decay={2} />
      <pointLight position={[0, 7.8, -3]} intensity={0.26} color="#e0f2fe" distance={30} decay={2} />

      <BalconyGallery placeholders={placeholders} tenantLogoUrl={tenantLogoUrl} />

      <WebinarStagePreview />

      <NavigationHotspot3D
        position={[-11.5, 0, -4.2]}
        rotationY={0.42}
        overheadLabel="Webinar hall"
        portalLabel="Enter auditorium →"
        variant="arch"
        onActivate={() => onEnterSpace('seminar')}
      />

      <NavigationHotspot3D
        position={[0, 0, -11.8]}
        rotationY={0}
        overheadLabel="Exhibit hall"
        portalLabel="University row & booths →"
        variant="wide"
        onActivate={() => onEnterSpace('booths')}
      />

      <ExhibitBoothFacades titles={[placeholders.boothTitle1, placeholders.boothTitle2, placeholders.boothTitle3]} />

      <NetworkingTerrace />
      <Html position={[12.5, 3.2, 4.2]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
        <LobbyVrFloatingLabel multiline>
          <span className="block">Networking</span>
          <span className="mt-1 block text-[6px] font-semibold normal-case tracking-normal text-slate-600 sm:text-[7px]">
            Lender marketplace
          </span>
        </LobbyVrFloatingLabel>
      </Html>

      <NavigationHotspot3D
        position={[12.8, 0, 4.5]}
        rotationY={-0.65}
        overheadLabel="Networking lounge"
        portalLabel="Lender info →"
        variant="arch"
        onActivate={openNetworking}
      />

      <CounsellingGlass
        onOpenPanel={() => {
          onEnterSpace('counselling');
        }}
      />

      <WelcomingLobbyRobot position={[-2.38, 0, 5.92]} rotationY={0.34} />

      <InfoDesk3D
        eventTitle={eventTitle}
        eventScreenUrl={bannerUrl}
        position={[0, 0, 6.4]}
        rotationY={0}
      />
    </group>
  );
}
