import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EventLiveRoom, type LiveEntityKind } from '@/components/event/event-live-room';
import { serverFetch } from '@/lib/server-api';
import { tenantThemeVars, themeFromTenant } from '@/lib/tenant-theme';

const KINDS: LiveEntityKind[] = ['session', 'room', 'booth'];

export default async function EventLivePage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string; eventSlug: string; kind: string; entitySlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tenantSlug, eventSlug, kind: kindRaw, entitySlug } = await params;
  if (!KINDS.includes(kindRaw as LiveEntityKind)) notFound();

  const kind = kindRaw as LiveEntityKind;
  const sp = await searchParams;
  const asParam = typeof sp.as === 'string' ? sp.as.toLowerCase() : '';
  const joinAsCounsellor = kind === 'room' && (asParam === 'counsellor' || asParam === 'staff');

  let tenant: {
    name: string;
    slug: string;
    support_email: string | null;
    primary_color?: string | null;
    accent_color?: string | null;
    secondary_color?: string | null;
  };
  let eventTitle: string;
  try {
    const b = await serverFetch<{
      tenant: typeof tenant;
      event: { title: string };
    }>(`/public/tenant/${tenantSlug}/events/${eventSlug}`);
    tenant = b.tenant;
    eventTitle = b.event.title;
  } catch {
    notFound();
  }

  const themeStyle = tenantThemeVars(themeFromTenant(tenant));
  const evBase = `/t/${tenantSlug}/e/${eventSlug}`;
  const backHref = kind === 'session' ? `${evBase}/schedule` : `${evBase}/lobby`;

  const kindLabel =
    kind === 'session' ? 'Session' : kind === 'room' ? 'Counselling room' : 'Partner booth';

  return (
    <div
      className="tenant-themed flex h-dvh flex-col overflow-hidden bg-zinc-950 text-zinc-100"
      style={themeStyle}
    >
      <header className="z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-zinc-950/95 px-4 py-3 backdrop-blur-md">
        <div className="min-w-0">
          <Link
            href={backHref}
            className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300/90 hover:text-cyan-200"
          >
            ◂ Back
          </Link>
          <p className="mt-1 truncate text-sm font-semibold text-white">{eventTitle}</p>
          <p className="truncate text-xs text-zinc-500">
            {kindLabel} · in-platform live
          </p>
        </div>
        <nav className="flex flex-wrap gap-2 text-xs font-semibold">
          <Link
            href={`${evBase}/lobby`}
            className="rounded-full border border-white/15 px-3 py-1.5 text-zinc-300 hover:border-white/30 hover:text-white"
          >
            Venue
          </Link>
          <Link
            href={`${evBase}/schedule`}
            className="rounded-full border border-white/15 px-3 py-1.5 text-zinc-300 hover:border-white/30 hover:text-white"
          >
            Program
          </Link>
        </nav>
      </header>

      <main className="min-h-0 flex-1">
        <EventLiveRoom
          tenantSlug={tenantSlug}
          eventSlug={eventSlug}
          kind={kind}
          entitySlug={entitySlug}
          backHref={backHref}
          joinAsCounsellor={joinAsCounsellor}
        />
      </main>
    </div>
  );
}
