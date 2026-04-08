import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicShell } from '@/components/layout/public-shell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { VenueHero } from '@/components/event/venue-hero';
import { VenueSectionHeading } from '@/components/event/venue-section-heading';
import { VirtualTradeShowHighlights } from '@/components/event/virtual-trade-show-highlights';
import { PageTracker } from '@/components/event/page-tracker';
import { serverFetch } from '@/lib/server-api';
import { themeFromTenant } from '@/lib/tenant-theme';
import { cn } from '@/lib/cn';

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
    start_datetime?: string;
    end_datetime?: string;
    timezone?: string | null;
    registration_required?: number | boolean;
  };
  zones: Array<{ id: number; name: string; slug: string; short_description: string | null; is_featured: number | boolean }>;
  featuredSessions: Array<{ id: number; title: string; slug: string; start_datetime: string }>;
  announcements: Array<{ id: number; title: string; message: string; announcement_type: string }>;
};

function formatEventRange(ev: Lobby['event']) {
  if (!ev.start_datetime) return null;
  const start = new Date(ev.start_datetime);
  const end = ev.end_datetime ? new Date(ev.end_datetime) : null;
  const tz = ev.timezone ?? 'Asia/Kolkata';
  const sameDay = end && start.toDateString() === end.toDateString();
  if (end && sameDay) {
    return `${start.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · ${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – ${end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${tz}`;
  }
  if (end) {
    return `${start.toLocaleString()} — ${end.toLocaleString()} · ${tz}`;
  }
  return `${start.toLocaleString()} · ${tz}`;
}

function ZoneHallIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 20V10l8-5 8 5v10M9 20v-6h6v6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-white/90"
      />
    </svg>
  );
}

export default async function LobbyPage({ params }: { params: Promise<{ tenantSlug: string; eventSlug: string }> }) {
  const { tenantSlug, eventSlug } = await params;
  let lobby: Lobby;
  try {
    lobby = await serverFetch<Lobby>(`/public/tenant/${tenantSlug}/events/${eventSlug}/lobby`);
  } catch {
    notFound();
  }

  const when = formatEventRange(lobby.event);
  const reg = Boolean(lobby.event.registration_required);
  const firstZoneSlug = lobby.zones[0]?.slug ?? null;

  const zoneGrad = [
    'from-[color-mix(in_srgb,var(--primary)_50%,#0a0a0a)]',
    'from-[color-mix(in_srgb,var(--accent)_42%,#0a0a0a)]',
    'from-emerald-950/90',
  ] as const;

  return (
    <PublicShell
      tenantName={lobby.tenant.name}
      tenantSlug={lobby.tenant.slug}
      eventSlug={lobby.event.slug}
      supportEmail={lobby.tenant.support_email}
      tenantTheme={themeFromTenant(lobby.tenant)}
      registerHref={reg ? `/t/${tenantSlug}/e/${eventSlug}/register` : undefined}
      activeEventNav="lobby"
    >
      <PageTracker tenantId={lobby.tenant.id} eventId={lobby.event.id} pageType="LOBBY" />
      <div className="mx-auto max-w-6xl space-y-14 px-4 pb-24 pt-8 sm:px-6 sm:pt-10">
        <VenueHero
          variant="lobby"
          title={lobby.event.title}
          when={when}
          tenantSlug={tenantSlug}
          eventSlug={eventSlug}
          firstZoneSlug={firstZoneSlug}
          stats={{
            zones: lobby.zones.length,
            sessions: lobby.featuredSessions.length,
            announcements: lobby.announcements.length,
          }}
          intro="VR-style venue: explore halls and booths in a few clicks. Use Venue / Program / Help in the bar — Register appears there when required."
        />

        <VirtualTradeShowHighlights spatialHref={`/t/${tenantSlug}/e/${eventSlug}/spatial`} />

        {lobby.announcements.length ? (
          <section className="space-y-6">
            <VenueSectionHeading
              kicker="Organizer broadcasts"
              title="Announcements"
              description="Heads-up from your hosts — session changes, spotlight booths, and program notes."
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {lobby.announcements.map((a) => (
                <div key={a.id} className="rounded-2xl border border-cyan-500/15 bg-white/75 p-5 shadow-vr-panel backdrop-blur-md">
                  <div className="flex gap-3 border-l-[3px] border-[var(--gold)] pl-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-900">{a.title}</p>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-600">{a.message}</p>
                      {a.announcement_type ? (
                        <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{a.announcement_type}</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="space-y-6">
          <VenueSectionHeading
            kicker="Expo floor"
            title="Zones & halls"
            description="Each zone is a curated wing of the venue — step inside to find booths, counsellor rooms, and themed sessions."
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {lobby.zones.map((z, i) => (
              <Link
                key={z.id}
                href={`/t/${tenantSlug}/e/${eventSlug}/zones/${z.slug}`}
                className="group block overflow-hidden rounded-2xl border border-cyan-500/22 bg-white/80 shadow-vr-panel outline-none ring-0 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-cyan-400/35 hover:shadow-[0_0_48px_-12px_color-mix(in_srgb,var(--accent)_30%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
              >
                <div
                  className={cn(
                    'vr-zone-tile-header relative flex h-36 items-center justify-center bg-gradient-to-br via-zinc-900/90 to-zinc-950',
                    zoneGrad[i % 3]
                  )}
                >
                  <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.55),transparent)]" />
                  <ZoneHallIcon className="relative z-[1] h-12 w-12 opacity-95" />
                  {z.is_featured ? (
                    <span className="absolute right-3 top-3 rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--gold)] ring-1 ring-[var(--gold)]/25">
                      Featured hall
                    </span>
                  ) : null}
                </div>
                <div className="space-y-2 bg-white/40 p-5 backdrop-blur-[2px]">
                  <h3 className="font-serif text-lg font-semibold text-zinc-950 group-hover:text-[var(--accent)]">{z.name}</h3>
                  {z.short_description ? <p className="text-sm leading-relaxed text-zinc-600">{z.short_description}</p> : null}
                  <p className="pt-1 font-mono text-xs font-bold uppercase tracking-wider text-cyan-800/80 group-hover:text-[var(--accent)]">
                    Enter sector →
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {lobby.featuredSessions.length > 0 ? (
          <section className="space-y-6" id="highlights">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <VenueSectionHeading
                kicker="Program"
                title="Featured sessions"
                description="Teasers only — open Program for the full list and join links."
              />
              <Link
                className="shrink-0 text-sm font-bold text-[var(--accent)] underline-offset-4 hover:underline"
                href={`/t/${tenantSlug}/e/${eventSlug}/schedule`}
              >
                Full program →
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {lobby.featuredSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex gap-0 overflow-hidden rounded-2xl border border-cyan-500/18 bg-white/78 shadow-vr-panel backdrop-blur-md"
                >
                  <div className="w-1.5 shrink-0 bg-gradient-to-b from-cyan-500 to-[var(--accent)]" aria-hidden />
                  <div className="flex min-w-0 flex-1 gap-4 p-5 sm:p-6">
                    <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-cyan-500/20 bg-zinc-950 text-center text-white shadow-[0_0_20px_-4px_rgba(34,211,238,0.35)]">
                      <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-cyan-300/70">Start</span>
                      <span className="mt-0.5 text-sm font-bold tabular-nums">
                        {new Date(s.start_datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-zinc-500">{new Date(s.start_datetime).toLocaleString()}</p>
                      <p className="mt-1 font-serif text-lg font-semibold text-zinc-900">{s.title}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <Card variant="spatial" className="p-8">
          <VenueSectionHeading
            kicker="Simple path"
            title="Two steps"
            description="Everything else is optional — Help includes FAQs so you don’t chase extra menus."
          />
          <ol className="mt-6 space-y-4 text-sm leading-relaxed text-zinc-700">
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-muted)] text-xs font-bold text-[var(--accent)]">
                1
              </span>
              <span>
                <strong className="text-zinc-900">Walk the floor</strong> — open a zone above, then booths and rooms inside.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-muted)] text-xs font-bold text-[var(--accent)]">
                2
              </span>
              <span>
                <strong className="text-zinc-900">Program</strong> in the top bar for the full schedule and joins.
              </span>
            </li>
          </ol>
          <div className="mt-8 flex flex-wrap gap-3 border-t border-[var(--border-subtle)] pt-6">
            <Link href={`/t/${tenantSlug}/e/${eventSlug}/help`}>
              <Button type="button" variant="primary">
                Help & FAQs
              </Button>
            </Link>
            <Link href={`/t/${tenantSlug}/me`}>
              <Button type="button" variant="ghost">
                My activity
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </PublicShell>
  );
}
