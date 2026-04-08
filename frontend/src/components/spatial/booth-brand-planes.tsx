'use client';

import { SpatialRasterImage } from './spatial-raster-image';

/** Poster + logo planes behind a booth plinth (marketing material in-scene). */
export function BoothBrandPlanes(props: {
  bannerUrl: string | null | undefined;
  logoUrl: string | null | undefined;
  /** Booth anchor on the floor (plinth center). */
  anchor: [number, number, number];
}) {
  const [bx, , bz] = props.anchor;
  const hasBanner = Boolean(props.bannerUrl?.trim());
  const hasLogo = Boolean(props.logoUrl?.trim());

  return (
    <group position={[bx, 0, bz]}>
      <group rotation={[0, Math.PI, 0]}>
        {hasBanner ? (
          <SpatialRasterImage url={props.bannerUrl!} position={[0, 1.18, -1.02]} size={[2.25, 0.82]} transparent />
        ) : null}
        {hasLogo ? (
          <SpatialRasterImage url={props.logoUrl!} position={[-0.82, 1.42, -0.92]} size={[0.48, 0.48]} transparent />
        ) : null}
      </group>
    </group>
  );
}
