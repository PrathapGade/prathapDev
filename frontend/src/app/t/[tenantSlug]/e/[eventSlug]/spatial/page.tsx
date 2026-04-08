import { notFound } from 'next/navigation';
import { SpatialVenueShell } from '@/components/spatial/spatial-venue-shell';
import type { SpatialVenuePayload } from '@/components/spatial/types';
import { serverFetch } from '@/lib/server-api';
import { themeFromTenant } from '@/lib/tenant-theme';

export default async function SpatialVenuePage({
  params,
}: {
  params: Promise<{ tenantSlug: string; eventSlug: string }>;
}) {
  const { tenantSlug, eventSlug } = await params;
  let data: SpatialVenuePayload;
  try {
    data = await serverFetch<SpatialVenuePayload>(
      `/public/tenant/${tenantSlug}/events/${eventSlug}/spatial-venue`,
      20
    );
  } catch {
    notFound();
  }

  return (
    <SpatialVenueShell
      tenantSlug={tenantSlug}
      eventSlug={eventSlug}
      data={data}
      tenantTheme={themeFromTenant(data.tenant) ?? null}
    />
  );
}
