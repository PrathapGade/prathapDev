'use client';

import { spatialNpcHumanGlb } from '@/lib/spatial-human-models';
import { BoothBrandPlanes } from '../booth-brand-planes';
import { ExhibitionHallBranding } from '../exhibition-hall-branding';
import { SpatialNpcFigure } from '../spatial-avatar-fallback';
import { PlinthHotspot } from '../plinth-hotspot';
import type { HotspotPayload, SpatialBooth, SpatialZone } from '../types';

function boothMarketing(b: SpatialBooth) {
  const logo = b.logo_url?.trim() || b.partner_logo?.trim() || null;
  const banner = b.banner_url?.trim() || null;
  const partnerName = b.partner_name?.trim() || null;
  return { logoUrl: logo, bannerUrl: banner, partnerName };
}

const MAX = 18;

type Props = {
  zones: SpatialZone[];
  tenantSlug: string;
  eventSlug: string;
  eventBannerUrl?: string | null;
  tenantLogoUrl?: string | null;
  selectedId: string | null;
  onOpen: (h: HotspotPayload) => void;
};

function flatBooths(zones: SpatialZone[]): (SpatialBooth & { zoneSlug: string })[] {
  const out: (SpatialBooth & { zoneSlug: string })[] = [];
  for (const z of zones) {
    for (const b of z.booths) {
      out.push({ ...b, zoneSlug: z.slug });
      if (out.length >= MAX) return out;
    }
  }
  return out;
}

export function BoothHallScene(props: Props) {
  const npcUrl = spatialNpcHumanGlb();
  const booths = flatBooths(props.zones);
  const cols = 4;
  const step = 3.1;
  const ox = -((Math.min(cols, booths.length || 1) - 1) * step) / 2;

  return (
    <group>
      <ExhibitionHallBranding eventBannerUrl={props.eventBannerUrl} tenantLogoUrl={props.tenantLogoUrl} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 2.5]}>
        <planeGeometry args={[3.5, 14]} />
        <meshStandardMaterial color="#b8c5d6" metalness={0.03} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.42, -2.4]}>
        <boxGeometry args={[16, 0.16, 0.32]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.08} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.9, -3.1]}>
        <boxGeometry args={[17, 0.55, 0.12]} />
        <meshStandardMaterial
          color="#f1f5f9"
          metalness={0.1}
          roughness={0.4}
          emissive="#0369a1"
          emissiveIntensity={0.04}
        />
      </mesh>

      {booths.map((b, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = ox + col * step;
        const z = row * step;
        const m = boothMarketing(b);
        const payload: HotspotPayload = {
          id: `booth-${b.id}`,
          kind: 'booth',
          title: b.name,
          body: b.short_description ?? undefined,
          detailHref: `/t/${props.tenantSlug}/e/${props.eventSlug}/booths/${b.slug}`,
          ...(b.join_type !== 'INFO_ONLY' ? { live: { kind: 'booth' as const, slug: b.slug } } : {}),
          marketing: {
            bannerUrl: m.bannerUrl,
            logoUrl: m.logoUrl,
            partnerName: m.partnerName,
          },
        };
        return (
          <group key={b.id}>
            <BoothBrandPlanes anchor={[x, 0, z]} bannerUrl={m.bannerUrl} logoUrl={m.logoUrl} />
            <SpatialNpcFigure
              url={npcUrl}
              npcIndex={i + 3}
              position={[x + 0.95, 0, z + 0.15]}
              rotationY={-0.85}
              gltfScale={0.031 + (i % 4) * 0.001}
              figureScale={0.94}
            />
            <PlinthHotspot
              position={[x, 0, z]}
              selected={props.selectedId === payload.id}
              payload={payload}
              onOpen={props.onOpen}
              variant="compact"
              towerScale={1.05}
              floatingLabel={b.name.length > 22 ? `${b.name.slice(0, 20)}…` : b.name}
            />
          </group>
        );
      })}
    </group>
  );
}
