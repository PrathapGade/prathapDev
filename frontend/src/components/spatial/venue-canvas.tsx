'use client';

import { Suspense, useCallback } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { EnterpriseStage, PerimeterWalls } from './enterprise-stage';
import { LobbyCameraRig } from './premium-lobby/lobby-camera-rig';
import { BoothHallScene } from './scenes/booth-hall-scene';
import { CounsellingScene } from './scenes/counselling-scene';
import { LobbyScene } from './scenes/lobby-scene';
import { SeminarScene } from './scenes/seminar-scene';
import type { HotspotPayload, SpatialSpace, SpatialVenuePayload } from './types';
import { VisitorPresence } from './visitor-presence';
import type { VisitorSilhouette } from '@/lib/spatial-visitor-prefs';

const _zoomDir = new THREE.Vector3();

function ZoomInIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ZoomOutIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M5 12h14" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SpatialOrbitZoomOverlay(props: { isLobby: boolean; darkVenue: boolean }) {
  const { camera, controls } = useThree();
  const minDistance = props.isLobby ? 7.5 : 7;
  const maxDistance = props.isLobby ? 26 : 24;

  const applyZoom = useCallback(
    (factor: number) => {
      const oc = controls as OrbitControlsImpl | null;
      if (!oc?.target) return;
      const target = oc.target;
      _zoomDir.subVectors(camera.position, target);
      const len = _zoomDir.length();
      if (len < 1e-4) return;
      const next = THREE.MathUtils.clamp(len * factor, minDistance, maxDistance);
      _zoomDir.normalize().multiplyScalar(next);
      camera.position.copy(target).add(_zoomDir);
      oc.update();
    },
    [camera, controls, minDistance, maxDistance]
  );

  const shell = props.darkVenue
    ? 'border border-white/15 bg-[rgba(7,9,15,0.88)] text-[var(--ev-text)] shadow-[0_8px_32px_rgba(0,0,0,0.4)]'
    : 'border border-slate-300/80 bg-white/92 text-slate-800 shadow-[0_8px_28px_rgba(15,23,42,0.12)]';

  const icon = 'h-5 w-5 shrink-0';

  const btn =
    'flex h-10 w-10 items-center justify-center rounded-md transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ev-accent)] disabled:opacity-40';

  const btnClassic =
    'flex h-10 w-10 items-center justify-center rounded-md transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-40';

  return (
    <Html fullscreen wrapperClass="pointer-events-none" prepend zIndexRange={[100, 0]} pointerEvents="none">
      <div className="pointer-events-none absolute inset-0">
        <div
          className="pointer-events-auto absolute bottom-6 right-5 flex flex-col gap-0.5 rounded-xl p-1 backdrop-blur-md md:bottom-8 md:right-6"
          role="group"
          aria-label="Zoom view"
        >
          <div className={`overflow-hidden rounded-lg ${shell}`}>
            <button
              type="button"
              className={props.darkVenue ? btn : btnClassic}
              aria-label="Zoom in"
              onClick={() => applyZoom(0.88)}
            >
              <ZoomInIcon className={icon} />
            </button>
            <div
              className={
                props.darkVenue ? 'mx-1 border-t border-white/10' : 'mx-1 border-t border-slate-200/90'
              }
            />
            <button
              type="button"
              className={props.darkVenue ? btn : btnClassic}
              aria-label="Zoom out"
              onClick={() => applyZoom(1 / 0.88)}
            >
              <ZoomOutIcon className={icon} />
            </button>
          </div>
        </div>
      </div>
    </Html>
  );
}

export function VenueCanvas(props: {
  space: SpatialSpace;
  data: SpatialVenuePayload;
  tenantSlug: string;
  eventSlug: string;
  selectedId: string | null;
  onOpen: (h: HotspotPayload) => void;
  onEnterSpace: (s: SpatialSpace) => void;
  /** After welcome flow; visitor figure follows camera movement. */
  showVisitor: boolean;
  visitorSilhouette: VisitorSilhouette;
  /** ExpoVerse-style dark hall (spatial route layout). */
  darkVenue?: boolean;
}) {
  const {
    space,
    data,
    tenantSlug,
    eventSlug,
    selectedId,
    onOpen,
    onEnterSpace,
    showVisitor,
    visitorSilhouette,
    darkVenue = false,
  } = props;

  const isLobby = space === 'lobby';
  const brightAuditorium = isLobby && !darkVenue;
  const bg = isLobby ? (darkVenue ? '#353342' : '#d8e4ef') : darkVenue ? '#0a0d14' : '#b9c9da';
  const fogColor = isLobby ? (darkVenue ? '#5c5a6b' : '#cfdcea') : darkVenue ? '#07090f' : '#b9c9da';

  return (
    <Canvas
      shadows
      className="block h-full w-full min-h-0 touch-none"
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.06;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
      camera={{
        position: isLobby ? (darkVenue ? [0, 5.45, 13.2] : [0, 5.85, 12.6]) : [0, 6.8, 12.4],
        fov: isLobby ? 40 : 38,
        near: 0.5,
        far: 200,
      }}
      dpr={[1, 1.4]}
    >
      <fog
        attach="fog"
        args={
          isLobby ? (darkVenue ? [fogColor, 38, 96] : [fogColor, 22, 62]) : darkVenue ? [fogColor, 18, 58] : [fogColor, 16, 52]
        }
      />
      <color attach="background" args={[bg]} />
      <hemisphereLight
        intensity={darkVenue ? (isLobby ? 0.32 : 0.38) : brightAuditorium ? 0.66 : 0.55}
        groundColor={darkVenue ? (isLobby ? '#2a2038' : '#1a2540') : brightAuditorium ? '#c4b5a1' : '#94a3b8'}
        color={darkVenue ? (isLobby ? '#e8e0f5' : '#c8d4f0') : brightAuditorium ? '#fffefb' : '#ffffff'}
      />
      <ambientLight intensity={darkVenue ? (isLobby ? 0.38 : 0.22) : brightAuditorium ? 0.5 : 0.35} />
      <directionalLight
        position={[14, 26, 16]}
        intensity={darkVenue ? (isLobby ? 0.92 : 0.65) : brightAuditorium ? 1.06 : 0.95}
        color={isLobby ? '#fff8f0' : '#ffffff'}
        castShadow={isLobby}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={80}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={20}
        shadow-camera-bottom={-10}
        shadow-bias={-0.00028}
      />
      <directionalLight
        position={[-10, 12, -8]}
        intensity={darkVenue ? 0.18 : 0.25}
        color={darkVenue ? '#6b8cce' : '#bfdbfe'}
      />
      <pointLight
        position={[0, 4.2, -1]}
        intensity={darkVenue ? (isLobby ? 0.35 : 0.28) : brightAuditorium ? 0.52 : 0.4}
        color={darkVenue ? (isLobby ? '#c4b5fd' : '#a5c4ff') : '#e0f2fe'}
        distance={28}
        decay={2}
      />
      {isLobby ? (
        <pointLight position={[0, 4.5, -8]} intensity={darkVenue ? 0.22 : 0.38} color="#fef9c3" distance={28} decay={2} />
      ) : null}

      {isLobby ? null : (
        <>
          <EnterpriseStage />
          <PerimeterWalls />
        </>
      )}

      {/* drei SoftShadows mutates ShaderChunk for RGBA-packed depth; Three r183 uses sampler2DShadow for PCF — shader break. */}
      <ContactShadows
        position={[0, 0.02, 0]}
        opacity={0.2}
        scale={58}
        blur={isLobby ? 3.1 : 2.4}
        far={isLobby ? 9.5 : 8}
        color="#0f172a"
      />

      {showVisitor ? (
        <Suspense fallback={null}>
          <VisitorPresence silhouette={visitorSilhouette} />
        </Suspense>
      ) : null}

      {space === 'lobby' ? (
        <Suspense fallback={null}>
          <LobbyScene
            zones={data.zones}
            tenantSlug={tenantSlug}
            eventSlug={eventSlug}
            eventTitle={data.event.title}
            bannerUrl={data.event.banner_url}
            tenantLogoUrl={data.tenant.logo_url}
            selectedId={selectedId}
            onEnterSpace={onEnterSpace}
            onOpen={onOpen}
          />
        </Suspense>
      ) : null}
      {space === 'seminar' ? (
        <Suspense fallback={null}>
          <SeminarScene
            sessions={data.sessions}
            tenantSlug={tenantSlug}
            eventSlug={eventSlug}
            selectedId={selectedId}
            onOpen={onOpen}
          />
        </Suspense>
      ) : null}
      {space === 'booths' ? (
        <Suspense fallback={null}>
          <BoothHallScene
            zones={data.zones}
            tenantSlug={tenantSlug}
            eventSlug={eventSlug}
            eventBannerUrl={data.event.banner_url}
            tenantLogoUrl={data.tenant.logo_url}
            selectedId={selectedId}
            onOpen={onOpen}
          />
        </Suspense>
      ) : null}
      {space === 'counselling' ? (
        <Suspense fallback={null}>
          <CounsellingScene
            zones={data.zones}
            tenantSlug={tenantSlug}
            eventSlug={eventSlug}
            selectedId={selectedId}
            onOpen={onOpen}
          />
        </Suspense>
      ) : null}

      <OrbitControls
        key={isLobby ? 'lobby-orbit' : 'default-orbit'}
        makeDefault
        enablePan={false}
        minPolarAngle={0.42}
        maxPolarAngle={Math.PI / 2.08}
        minDistance={isLobby ? 7.5 : 7}
        maxDistance={isLobby ? 26 : 24}
        target={isLobby ? [0, 2.15, -4.2] : [0, 1.1, 0]}
        enableDamping
        dampingFactor={0.085}
      />
      <SpatialOrbitZoomOverlay isLobby={isLobby} darkVenue={darkVenue} />
      {isLobby && showVisitor ? <LobbyCameraRig active darkVenue={darkVenue} /> : null}
    </Canvas>
  );
}
