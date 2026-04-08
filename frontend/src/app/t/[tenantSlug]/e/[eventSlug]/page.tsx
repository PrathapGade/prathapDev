import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { PublicShell } from '@/components/layout/public-shell';
import { SectionRenderer } from '@/components/event/section-renderer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { VenueHero } from '@/components/event/venue-hero';
import { VenueSectionHeading } from '@/components/event/venue-section-heading';
import { VirtualTradeShowHighlights } from '@/components/event/virtual-trade-show-highlights';
import { VrSpatialSurface } from '@/components/event/vr-spatial-surface';
import { PageTracker } from '@/components/event/page-tracker';
import { serverFetch } from '@/lib/server-api';
import { themeFromTenant } from '@/lib/tenant-theme';

type Lobby = {
  tenant: {
    id: number;
    name: string;
    slug: string;
    support_email: string | null;
    primary_color?: string | null;
    accent_color?: string | null;
    secondary_color?: string | null;
  };
  event: {
    id: number;
    title: string;
    slug: string;
    long_description: string | null;
    start_datetime: string;
    end_datetime: string;
    timezone?: string | null;
    registration_required: number | boolean;
  };
  sections: Array<{
    id: number;
    section_type: string;
    title: string | null;
    subtitle: string | null;
    config_json: unknown;
  }>;
  zones: Array<{ id: number; name: string; slug: string; short_description: string | null }>;
  featuredSessions: Array<{ id: number; title: string; slug: string; start_datetime: string; speaker_label: string | null }>;
  announcements: Array<{ id: number; title: string; message: string; announcement_type: string }>;
};

function formatWhen(ev: Lobby['event']) {
  return `${new Date(ev.start_datetime).toLocaleString()} · ${ev.timezone ?? 'Asia/Kolkata'}`;
}

export default async function EventLandingPage({ params }: { params: Promise<{ tenantSlug: string; eventSlug: string }> }) {
  const { tenantSlug, eventSlug } = await params;
  let lobby: Lobby;
  try {
    lobby = await serverFetch<Lobby>(`/public/tenant/${tenantSlug}/events/${eventSlug}/lobby`);
  } catch {
    try {
      await serverFetch<unknown>(`/public/tenant/${tenantSlug}/events/${eventSlug}/spatial-venue`, 20);
    } catch {
      notFound();
    }
    redirect(`/t/${tenantSlug}/e/${eventSlug}/spatial`);
  }

  const reg = Boolean(lobby.event.registration_required);
  const when = formatWhen(lobby.event);
  const fullDesc = lobby.event.long_description?.trim() ?? '';
  const introTruncated = fullDesc.length > 260;
  const intro =
    fullDesc.slice(0, 260) ||
    'An online expo built like a real venue — lobby, themed halls, partner booths, and live sessions you can join from anywhere.';

  return (
    <PublicShell
      tenantName={lobby.tenant.name}
      tenantSlug={lobby.tenant.slug}
      eventSlug={lobby.event.slug}
      supportEmail={lobby.tenant.support_email}
      tenantTheme={themeFromTenant(lobby.tenant)}
      registerHref={reg ? `/t/${tenantSlug}/e/${eventSlug}/register` : undefined}
    >
      <PageTracker tenantId={lobby.tenant.id} eventId={lobby.event.id} pageType="EVENT_LANDING" />
      <div className="mx-auto max-w-6xl space-y-14 px-4 pb-24 pt-8 sm:px-6 sm:pt-10">
        <VenueHero
          variant="landing"
          title={lobby.event.title}
          when={when}
          tenantSlug={tenantSlug}
          eventSlug={eventSlug}
          stats={{
            zones: lobby.zones.length,
            sessions: lobby.featuredSessions.length,
            announcements: lobby.announcements.length,
          }}
          intro={intro + (introTruncated ? '…' : '')}
        />

        <VirtualTradeShowHighlights spatialHref={`/t/${tenantSlug}/e/${eventSlug}/spatial`} />

        {fullDesc && introTruncated ? (
          <VrSpatialSurface className="p-8 sm:p-10">
            <VenueSectionHeading kicker="About this program" title="Full overview" />
            <p className="relative z-[1] mt-4 whitespace-pre-wrap text-base leading-relaxed text-zinc-700">{fullDesc}</p>
          </VrSpatialSurface>
        ) : null}

        <SectionRenderer sections={lobby.sections} />

        <div className="grid gap-6 lg:grid-cols-2">
          <Card variant="spatial" className="p-8">
            <VenueSectionHeading kicker="Agenda" title="Session preview" description="A taste of what’s on the program." />
            <ul className="mt-6 space-y-4">
              {lobby.featuredSessions.map((s) => (
                <li key={s.id} className="flex flex-col border-b border-[var(--border-subtle)] pb-4 last:border-0 last:pb-0">
                  <span className="text-xs font-semibold text-zinc-500">{new Date(s.start_datetime).toLocaleString()}</span>
                  <span className="mt-1 font-serif font-semibold text-zinc-900">{s.title}</span>
                  {s.speaker_label ? <span className="text-sm text-zinc-600">{s.speaker_label}</span> : null}
                </li>
              ))}
            </ul>
            <Link
              className="mt-6 inline-block text-sm font-bold text-[var(--accent)] underline-offset-4 hover:underline"
              href={`/t/${tenantSlug}/e/${eventSlug}/schedule`}
            >
              Full schedule →
            </Link>
          </Card>
          <Card variant="spatial" className="p-8">
            <VenueSectionHeading kicker="Venue map" title="Zones" description="Halls you’ll explore after you enter the lobby." />
            <ul className="mt-6 space-y-4">
              {lobby.zones.map((z) => (
                <li key={z.id}>
                  <Link
                    className="font-serif font-semibold text-zinc-900 underline-offset-4 hover:text-[var(--accent)] hover:underline"
                    href={`/t/${tenantSlug}/e/${eventSlug}/zones/${z.slug}`}
                  >
                    {z.name}
                  </Link>
                  {z.short_description ? <p className="mt-1 text-sm text-zinc-600">{z.short_description}</p> : null}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <Link href={`/t/${tenantSlug}/e/${eventSlug}/lobby`}>
                <Button type="button" variant="primary">
                  Go to lobby
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        <Card
          variant="spatial"
          className="border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-gradient-to-br from-[var(--gold-soft)]/55 to-white/40 p-8 ring-1 ring-[var(--gold)]/20"
        >
          <VenueSectionHeading kicker="Support" title="Questions?" description="One Help page lists how to get around and links to all FAQs." />
          <div className="mt-6">
            <Link href={`/t/${tenantSlug}/e/${eventSlug}/help`}>
              <Button type="button" variant="primary">
                Open Help & FAQs
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </PublicShell>
  );
}
