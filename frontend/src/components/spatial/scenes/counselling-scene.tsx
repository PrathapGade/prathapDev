'use client';

import { spatialNpcHumanGlb } from '@/lib/spatial-human-models';
import { SpatialNpcFigure } from '../spatial-avatar-fallback';
import { PlinthHotspot } from '../plinth-hotspot';
import type { HotspotPayload, SpatialRoom, SpatialZone } from '../types';

const MAX = 14;
const step = 2.85;

type Props = {
  zones: SpatialZone[];
  tenantSlug: string;
  eventSlug: string;
  selectedId: string | null;
  onOpen: (h: HotspotPayload) => void;
};

function flatRooms(zones: SpatialZone[]): (SpatialRoom & { zoneSlug: string })[] {
  const out: (SpatialRoom & { zoneSlug: string })[] = [];
  for (const z of zones) {
    for (const r of z.rooms) {
      out.push({ ...r, zoneSlug: z.slug });
      if (out.length >= MAX) return out;
    }
  }
  return out;
}

export function CounsellingScene(props: Props) {
  const npcUrl = spatialNpcHumanGlb();
  const rooms = flatRooms(props.zones);
  const n = rooms.length;
  const ox = -(((n || 1) - 1) * step) / 2;

  return (
    <group>
      <mesh position={[0, 0.55, -1.4]}>
        <boxGeometry args={[0.16, 1.25, 9.5]} />
        <meshStandardMaterial color="#dce4ee" metalness={0.05} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.22, -1.4]}>
        <boxGeometry args={[0.22, 0.14, 9.6]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.12} roughness={0.4} />
      </mesh>

      {rooms.map((r, i) => {
        const x = ox + i * step;
        const payload: HotspotPayload = {
          id: `room-${r.id}`,
          kind: 'room',
          title: r.name,
          subtitle: `${r.room_type}${r.assigned_team_label ? ` · ${r.assigned_team_label}` : ''}`,
          body: r.short_description ?? undefined,
          detailHref: `/t/${props.tenantSlug}/e/${props.eventSlug}/rooms/${r.slug}`,
          ...(r.join_type !== 'INFO_ONLY' ? { live: { kind: 'room' as const, slug: r.slug } } : {}),
        };
        return (
          <group key={r.id} position={[x, 0, 0.65]}>
            <mesh position={[0, 0.52, 0]}>
              <boxGeometry args={[1.45, 1.05, 0.1]} />
              <meshStandardMaterial color="#f8fafc" metalness={0.04} roughness={0.52} />
            </mesh>
            <mesh position={[0, 0.52, 0.06]}>
              <planeGeometry args={[1.15, 0.75]} />
              <meshStandardMaterial
                color="#e0f2fe"
                metalness={0.06}
                roughness={0.45}
                emissive="#0284c7"
                emissiveIntensity={0.06}
                transparent
                opacity={0.9}
              />
            </mesh>
            <SpatialNpcFigure
              url={npcUrl}
              npcIndex={i + 40}
              position={[-0.55, 0, 0.35]}
              rotationY={0.4}
              gltfScale={0.03}
              figureScale={0.92}
            />
            <PlinthHotspot
              position={[0, 0, 0.58]}
              selected={props.selectedId === payload.id}
              payload={payload}
              onOpen={props.onOpen}
              variant="kiosk"
              towerScale={0.68}
              signText={r.name}
            />
          </group>
        );
      })}
    </group>
  );
}
