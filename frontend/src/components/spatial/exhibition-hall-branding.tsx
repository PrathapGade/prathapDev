'use client';

import { SpatialRasterImage } from './spatial-raster-image';

function FallbackPanel({ w, h, z }: { w: number; h: number; z: number }) {
  return (
    <mesh position={[0, 1.35, z]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial color="#e2e8f0" metalness={0.06} roughness={0.5} emissive="#1e40af" emissiveIntensity={0.04} />
    </mesh>
  );
}

/** Back-wall event banner + optional tenant logo for exhibition / partner hall. */
export function ExhibitionHallBranding(props: {
  eventBannerUrl: string | null | undefined;
  tenantLogoUrl: string | null | undefined;
}) {
  const banner = props.eventBannerUrl?.trim();
  const logo = props.tenantLogoUrl?.trim();

  return (
    <group position={[0, 0, -3.35]}>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[17.5, 0.2, 0.35]} />
        <meshStandardMaterial color="#f1f5f9" metalness={0.08} roughness={0.42} />
      </mesh>
      {banner ? (
        <SpatialRasterImage url={banner} position={[0, 1.35, 0.22]} size={[14.5, 3.2]} transparent />
      ) : (
        <FallbackPanel w={14.5} h={3.2} z={0.2} />
      )}
      {logo ? <SpatialRasterImage url={logo} position={[-6.35, 2.65, 0.26]} size={[1.35, 1.35]} transparent /> : null}
    </group>
  );
}
