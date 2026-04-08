import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicShell } from '@/components/layout/public-shell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { serverFetch } from '@/lib/server-api';
import { parseTenantEventsResponse } from '@/lib/parse-tenant-events';
import { themeFromTenant } from '@/lib/tenant-theme';
import { VenueSectionHeading } from '@/components/event/venue-section-heading';

type EventRow = {
  id: number;
  title: string;
  slug: string;
  short_description: string | null;
  start_datetime: string;
  end_datetime: string;
  thumbnail_url: string | null;
};

type TenantRow = {
  name: string;
  slug: string;
  support_email: string | null;
  primary_color?: string | null;
  accent_color?: string | null;
  secondary_color?: string | null;
};

export default async function TenantEventsPage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  let raw: unknown;
  try {
    raw = await serverFetch<unknown>(`/public/tenant/${tenantSlug}/events`);
  } catch {
    notFound();
  }
  const parsed = parseTenantEventsResponse(raw);
  if (!parsed) notFound();
  const tenant: TenantRow = parsed.tenant;
  const events = parsed.events as EventRow[];
  if (!events.length) notFound();

  return (
    <PublicShell
      tenantName={tenant.name}
      tenantSlug={tenant.slug}
      supportEmail={tenant.support_email}
      tenantTheme={themeFromTenant(tenant)}
    >
      <div className="mx-auto max-w-6xl space-y-12 px-4 pb-24 pt-8 sm:px-6 sm:pt-10">
        <section className="relative overflow-hidden rounded-3xl border border-vr-strong bg-zinc-950 text-white shadow-2xl shadow-zinc-950/40 ring-1 ring-white/[0.07]">
          <div className="vr-hero-accent-rail pointer-events-none absolute inset-y-0 left-0 w-1" aria-hidden />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_100%_80%_at_20%_-25%,color-mix(in_srgb,var(--accent)_42%,transparent),transparent_55%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_100%_0%,color-mix(in_srgb,var(--primary)_45%,transparent),transparent_50%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.5),transparent_45%)]" />
          <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-14">
            <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.28em] text-vr-link">
              <span className="vr-live-dot h-1.5 w-1.5 rounded-full" aria-hidden />
              Virtual programs hub
            </p>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.5rem]">{tenant.name}</h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/78">
              Immersive trade-show stack: each program opens a dedicated venue — lobby, expo zones, live sessions, and a{' '}
              <strong className="text-white/90">3D spatial floor</strong> you can explore from the browser. Pick a card to
              enter, or open Details for the full brief.
            </p>
            <p className="mt-8 inline-flex items-center rounded-lg border border-white/10 bg-white/[0.06] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-white/55">
              {events.length} upcoming {events.length === 1 ? 'program' : 'programs'}
            </p>
          </div>
        </section>

        <VenueSectionHeading
          kicker="Your tickets"
          title="Upcoming virtual events"
          description="Each card opens a dedicated venue with its own lobby, schedule, and expo floor."
        />
        <div className="grid gap-6 md:grid-cols-2">
          {events.map((ev, i) => (
            <Card
              key={ev.id}
              variant="raised"
              className="group flex flex-col justify-between overflow-hidden p-0 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl"
            >
              <div
                className={
                  i % 2 === 0
                    ? 'h-24 bg-gradient-to-r from-[color-mix(in_srgb,var(--primary)_55%,#18181b)] to-zinc-900'
                    : 'h-24 bg-gradient-to-r from-[color-mix(in_srgb,var(--accent)_45%,#18181b)] to-zinc-900'
                }
              />
              <div className="flex flex-1 flex-col justify-between p-8">
                <div>
                  <h2 className="font-display text-xl font-bold text-zinc-950 group-hover:text-[var(--accent)]">{ev.title}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-600">{ev.short_description}</p>
                  <p className="mt-5 text-xs font-semibold text-zinc-500">
                    {new Date(ev.start_datetime).toLocaleString()} — {new Date(ev.end_datetime).toLocaleString()}
                  </p>
                </div>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <Link href={`/t/${tenant.slug}/e/${ev.slug}/lobby`}>
                    <Button type="button" variant="primary" className="min-h-[48px] w-full min-w-[200px] sm:w-auto">
                      Enter VR venue
                    </Button>
                  </Link>
                  <Link
                    href={`/t/${tenant.slug}/e/${ev.slug}`}
                    className="text-center text-sm font-semibold text-zinc-600 underline-offset-4 hover:text-[var(--accent)] hover:underline sm:text-left"
                  >
                    Event details & register →
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
