import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicShell } from '@/components/layout/public-shell';
import { Card } from '@/components/ui/card';
import { VenueSpatialPageHeader } from '@/components/event/venue-section-heading';
import { PageTracker } from '@/components/event/page-tracker';
import { serverFetch } from '@/lib/server-api';
import { themeFromTenant } from '@/lib/tenant-theme';

type ZoneBundle = {
  zone: { id: number; name: string; slug: string; long_description: string | null };
  booths: Array<{ id: number; name: string; slug: string; short_description: string | null }>;
  rooms: Array<{ id: number; name: string; slug: string; short_description: string | null; room_type: string }>;
  sessions: Array<{ id: number; title: string; slug: string; start_datetime: string }>;
};

export default async function ZonePage({
  params,
}: {
  params: Promise<{ tenantSlug: string; eventSlug: string; zoneSlug: string }>;
}) {
  const { tenantSlug, eventSlug, zoneSlug } = await params;
  let tenant: {
    id: number;
    name: string;
    slug: string;
    support_email: string | null;
    primary_color?: string | null;
    accent_color?: string | null;
    secondary_color?: string | null;
  };
  let eventId: number;
  let bundle: ZoneBundle;
  try {
    const b = await serverFetch<{ tenant: typeof tenant; event: { id: number } }>(`/public/tenant/${tenantSlug}/events/${eventSlug}`);
    tenant = b.tenant;
    eventId = b.event.id;
    bundle = await serverFetch<ZoneBundle>(`/public/tenant/${tenantSlug}/events/${eventSlug}/zones/${zoneSlug}`);
  } catch {
    notFound();
  }

  const evBase = `/t/${tenantSlug}/e/${eventSlug}`;

  return (
    <PublicShell
      tenantName={tenant.name}
      tenantSlug={tenant.slug}
      eventSlug={eventSlug}
      supportEmail={tenant.support_email}
      tenantTheme={themeFromTenant(tenant)}
      activeEventNav="lobby"
    >
      <PageTracker tenantId={tenant.id} eventId={eventId} pageType="ZONE" pageRefId={bundle.zone.id} />
      <div className="mx-auto max-w-6xl space-y-12 px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
        <VenueSpatialPageHeader
          back={{ label: 'Return to lobby', href: `${evBase}/lobby` }}
          sectorLabel="Spatial zone"
          title={bundle.zone.name}
          description={bundle.zone.long_description}
        />

        <section className="space-y-4">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-cyan-900/75">Booth nodes</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {bundle.booths.map((b) => (
              <Link
                key={b.id}
                href={`/t/${tenantSlug}/e/${eventSlug}/booths/${b.slug}`}
                className="group block outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
              >
                <Card variant="spatial" className="h-full p-6 transition duration-300 group-hover:-translate-y-0.5">
                  <p className="font-semibold text-zinc-900 group-hover:text-[var(--accent)]">{b.name}</p>
                  {b.short_description ? <p className="mt-2 text-sm leading-relaxed text-zinc-600">{b.short_description}</p> : null}
                  <p className="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-cyan-800/80 group-hover:text-[var(--accent)]">
                    Open booth →
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-cyan-900/75">Counsellor rooms</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {bundle.rooms.map((r) => (
              <Link
                key={r.id}
                href={`/t/${tenantSlug}/e/${eventSlug}/rooms/${r.slug}`}
                className="group block outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
              >
                <Card variant="spatial" className="h-full p-6 transition duration-300 group-hover:-translate-y-0.5">
                  <p className="vr-hud-pill w-fit text-[9px] text-cyan-950/70">{r.room_type}</p>
                  <p className="mt-2 font-semibold text-zinc-900 group-hover:text-[var(--accent)]">{r.name}</p>
                  {r.short_description ? <p className="mt-2 text-sm leading-relaxed text-zinc-600">{r.short_description}</p> : null}
                  <p className="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-cyan-800/80 group-hover:text-[var(--accent)]">
                    Enter room →
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-cyan-900/75">Live sessions here</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {bundle.sessions.map((s) => (
              <Card key={s.id} variant="spatial" className="p-6">
                <p className="text-xs font-medium text-zinc-500">{new Date(s.start_datetime).toLocaleString()}</p>
                <p className="mt-2 font-semibold text-zinc-900">{s.title}</p>
                <Link
                  className="mt-4 inline-block text-sm font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
                  href={`/t/${tenantSlug}/e/${eventSlug}/schedule`}
                >
                  View in schedule →
                </Link>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
