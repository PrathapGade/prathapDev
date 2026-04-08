'use client';

import { spatialNpcHumanGlb } from '@/lib/spatial-human-models';
import { SpatialNpcFigure } from '../spatial-avatar-fallback';
import { PlinthHotspot } from '../plinth-hotspot';
import type { EducationFairLobbyPlaceholders } from '../premium-lobby/education-fair-lobby-config';
import { mergeEducationFairLobbyPlaceholders } from '../premium-lobby/education-fair-lobby-config';
import { EducationFairAtriumScene } from '../premium-lobby/education-fair-atrium-scene';
import type { HotspotPayload, SpatialSpace, SpatialZone } from '../types';

type Props = {
  zones: SpatialZone[];
  tenantSlug: string;
  eventSlug: string;
  eventTitle: string;
  bannerUrl?: string | null;
  tenantLogoUrl?: string | null;
  selectedId: string | null;
  onEnterSpace: (s: SpatialSpace) => void;
  onOpen: (h: HotspotPayload) => void;
  /** Optional API-driven copy for sponsor / booth facades (defaults in config). */
  lobbyPlaceholders?: Partial<EducationFairLobbyPlaceholders> | null;
};

const ZONE_KIOSK: { pos: [number, number, number]; ry: number }[] = [
  { pos: [-6.2, 0, 2.2], ry: 0.35 },
  { pos: [6.4, 0, 2.4], ry: -0.32 },
  { pos: [-4.8, 0, 8.0], ry: 0.12 },
  { pos: [4.6, 0, 8.2], ry: -0.15 },
  { pos: [-8.5, 0, 5.5], ry: 0.28 },
  { pos: [8.3, 0, 5.6], ry: -0.25 },
];

/** Crowd layout: staff, approach paths, lounge, stands — varied scale reads as different heights. */
const NPC_SPOTS: { pos: [number, number, number]; ry: number; sc: number }[] = [
  { pos: [-0.48, 0, 5.95], ry: 0.06, sc: 0.0305 },
  { pos: [0.52, 0, 5.88], ry: -0.1, sc: 0.0288 },
  { pos: [-10.75, 0, -3.55], ry: 0.52, sc: 0.0312 },
  { pos: [-2.35, 0, -10.15], ry: 0.12, sc: 0.032 },
  { pos: [2.15, 0, -10.05], ry: -0.15, sc: 0.0275 },
  { pos: [0.65, 0, -7.45], ry: Math.PI - 0.2, sc: 0.030 },
  { pos: [11.05, 0, 3.45], ry: -1.85, sc: 0.031 },
  { pos: [12.45, 0, 4.85], ry: 2.05, sc: 0.027 },
  { pos: [10.55, 0, 5.75], ry: -0.4, sc: 0.0295 },
  { pos: [13.65, 0, -5.15], ry: -2.45, sc: 0.0302 },
  { pos: [-11.45, 0.32, -0.25], ry: 0.38, sc: 0.028 },
  { pos: [-12.05, 0.58, -0.2], ry: 0.33, sc: 0.032 },
  { pos: [-12.55, 0.82, -0.15], ry: 0.28, sc: 0.0265 },
  { pos: [-4.15, 0, 5.15], ry: 0.82, sc: 0.029 },
  { pos: [4.45, 0, 4.95], ry: -0.88, sc: 0.0308 },
  { pos: [-1.15, 0, 5.75], ry: 0.08, sc: 0.0282 },
  { pos: [1.45, 0, 8.15], ry: -3.05, sc: 0.0315 },
  { pos: [-6.8, 0, 6.8], ry: 0.55, sc: 0.029 },
  { pos: [7.1, 0, 6.5], ry: -0.62, sc: 0.030 },
];

/** Main spatial lobby: premium education-fair atrium + data-driven zone kiosks. */
export function LobbyScene(props: Props) {
  const npcUrl = spatialNpcHumanGlb();
  const zlist = props.zones.slice(0, 6);
  const placeholders = mergeEducationFairLobbyPlaceholders(props.lobbyPlaceholders);

  return (
    <group>
      <EducationFairAtriumScene
        eventTitle={props.eventTitle}
        bannerUrl={props.bannerUrl}
        tenantLogoUrl={props.tenantLogoUrl}
        placeholders={placeholders}
        onEnterSpace={props.onEnterSpace}
        onOpen={props.onOpen}
      />

      {NPC_SPOTS.map((s, i) => (
        <SpatialNpcFigure
          key={`npc-${i}`}
          url={npcUrl}
          npcIndex={i}
          position={s.pos}
          rotationY={s.ry}
          gltfScale={s.sc}
          figureScale={0.96}
        />
      ))}

      {zlist.map((z, i) => {
        const slot = ZONE_KIOSK[i % ZONE_KIOSK.length];
        const payload: HotspotPayload = {
          id: `zone-${z.id}`,
          kind: 'zone',
          title: z.name,
          body: z.short_description ?? undefined,
          detailHref: `/t/${props.tenantSlug}/e/${props.eventSlug}/zones/${z.slug}`,
        };
        const lbl = z.name.length > 18 ? `${z.name.slice(0, 16)}…` : z.name;
        return (
          <group key={z.id} position={slot.pos} rotation={[0, slot.ry, 0]}>
            <PlinthHotspot
              position={[0, 0, 0]}
              selected={props.selectedId === payload.id}
              payload={payload}
              onOpen={props.onOpen}
              variant="kiosk"
              towerScale={0.88}
              signText={lbl.slice(0, 22)}
            />
          </group>
        );
      })}
    </group>
  );
}
