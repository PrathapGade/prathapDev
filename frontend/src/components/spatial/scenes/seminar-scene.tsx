'use client';

import { spatialNpcHumanGlb } from '@/lib/spatial-human-models';
import { SpatialNpcFigure } from '../spatial-avatar-fallback';
import { PlinthHotspot } from '../plinth-hotspot';
import { sessionSubtitle } from '../format-spatial';
import type { HotspotPayload, SpatialSession } from '../types';

const MAX = 20;

type Props = {
  sessions: SpatialSession[];
  tenantSlug: string;
  eventSlug: string;
  selectedId: string | null;
  onOpen: (h: HotspotPayload) => void;
};

const AUDIENCE: { pos: [number, number, number]; ry: number; sc: number }[] = [
  { pos: [-3.2, 0, 2.4], ry: 0.5, sc: 0.031 },
  { pos: [-1.2, 0, 3.1], ry: 0.2, sc: 0.03 },
  { pos: [1.4, 0, 3], ry: -0.15, sc: 0.032 },
  { pos: [3.3, 0, 2.2], ry: -0.45, sc: 0.031 },
  { pos: [0, 0, 3.6], ry: 0, sc: 0.029 },
  { pos: [-2.6, 0, 1.2], ry: 0.35, sc: 0.032 },
  { pos: [2.5, 0, 1.1], ry: -0.3, sc: 0.03 },
];

export function SeminarScene(props: Props) {
  const npcUrl = spatialNpcHumanGlb();
  const rows = props.sessions.slice(0, MAX);
  const n = rows.length || 1;
  const arc = Math.PI * 1.35;
  const start = Math.PI * 0.32;
  const r = 8.6;

  return (
    <group>
      <mesh position={[0, 0.5, -5.2]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[18, 0.28, 6.5]} />
        <meshStandardMaterial color="#d1dae6" metalness={0.05} roughness={0.48} />
      </mesh>
      <mesh position={[0, 1.05, -6.6]} rotation={[0.16, 0, 0]}>
        <boxGeometry args={[20, 0.2, 0.45]} />
        <meshStandardMaterial
          color="#e8edf4"
          metalness={0.1}
          roughness={0.38}
          emissive="#1e40af"
          emissiveIntensity={0.05}
        />
      </mesh>
      {[0, 1, 2].map((tier) => (
        <mesh key={tier} position={[0, 0.22 + tier * 0.35, 1.2 + tier * 0.9]} rotation={[-0.05 * tier, 0, 0]}>
          <boxGeometry args={[14 - tier * 1.2, 0.14, 3.2]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.04} roughness={0.55} />
        </mesh>
      ))}

      {AUDIENCE.map((a, i) => (
        <SpatialNpcFigure
          key={i}
          url={npcUrl}
          npcIndex={i + 20}
          position={a.pos}
          rotationY={a.ry}
          gltfScale={a.sc}
          figureScale={0.95}
        />
      ))}

      {rows.map((s, i) => {
        const t = n === 1 ? 0.5 : i / (n - 1);
        const ang = start + t * arc;
        const x = Math.sin(ang) * r;
        const z = Math.cos(ang) * r * 0.92;
        const payload: HotspotPayload = {
          id: `session-${s.id}`,
          kind: 'session',
          title: s.title,
          subtitle: sessionSubtitle(s) ?? undefined,
          detailHref: `/t/${props.tenantSlug}/e/${props.eventSlug}/schedule`,
          ...(s.join_type !== 'INFO_ONLY' ? { live: { kind: 'session' as const, slug: s.slug } } : {}),
        };
        return (
          <PlinthHotspot
            key={s.id}
            position={[x, 0, z]}
            selected={props.selectedId === payload.id}
            payload={payload}
            onOpen={props.onOpen}
            variant="kiosk"
            towerScale={0.78}
            signText={s.title}
          />
        );
      })}
    </group>
  );
}
