import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicShell } from '@/components/layout/public-shell';
import { Card } from '@/components/ui/card';
import { VenueSpatialPageHeader } from '@/components/event/venue-section-heading';
import { serverFetch } from '@/lib/server-api';
import { themeFromTenant } from '@/lib/tenant-theme';

type Session = {
  id: number;
  title: string;
  slug: string;
  start_datetime: string;
  end_datetime: string;
  speaker_label: string | null;
  join_type: 'PLATFORM_LIVE' | 'INFO_ONLY' | string;
};

export default async function SchedulePage({ params }: { params: Promise<{ tenantSlug: string; eventSlug: string }> }) {
  const { tenantSlug, eventSlug } = await params;
  let tenant: {
    name: string;
    slug: string;
    support_email: string | null;
    primary_color?: string | null;
    accent_color?: string | null;
    secondary_color?: string | null;
  };
  let regRequired = false;
  let sessions: Session[];
  try {
    const b = await serverFetch<{ tenant: typeof tenant; event: { registration_required?: number | boolean } }>(
      `/public/tenant/${tenantSlug}/events/${eventSlug}`
    );
    tenant = b.tenant;
    regRequired = Boolean(b.event.registration_required);
    sessions = await serverFetch<Session[]>(`/public/tenant/${tenantSlug}/events/${eventSlug}/sessions`);
  } catch {
    notFound();
  }

  const byDay = new Map<string, Session[]>();
  for (const s of sessions) {
    const d = new Date(s.start_datetime).toDateString();
    const arr = byDay.get(d) ?? [];
    arr.push(s);
    byDay.set(d, arr);
  }

  return (
    <PublicShell
      tenantName={tenant.name}
      tenantSlug={tenant.slug}
      eventSlug={eventSlug}
      supportEmail={tenant.support_email}
      tenantTheme={themeFromTenant(tenant)}
      registerHref={regRequired ? `/t/${tenantSlug}/e/${eventSlug}/register` : undefined}
      activeEventNav="schedule"
    >
      <div className="mx-auto max-w-4xl space-y-10 px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
        <VenueSpatialPageHeader
          sectorLabel="Program timeline"
          title="Schedule"
          description="Sessions grouped by day. Join in-platform for video and chat."
        />
        {[...byDay.entries()].map(([day, rows]) => (
          <div key={day} className="space-y-4">
            <h2 className="border-b border-cyan-500/20 pb-2 font-mono text-sm font-bold uppercase tracking-[0.15em] text-cyan-900/80">
              {day}
            </h2>
            <div className="space-y-3">
              {rows.map((s) => (
                <Card key={s.id} variant="spatial" className="p-5 sm:p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex gap-4">
                      <div className="flex w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-cyan-500/15 bg-zinc-950 py-2 text-center text-white shadow-[0_0_16px_-4px_rgba(34,211,238,0.3)]">
                        <span className="font-mono text-[9px] font-bold uppercase text-cyan-300/75">Start</span>
                        <span className="text-xs font-bold text-[var(--accent)]">
                          {new Date(s.start_datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500">
                          Until {new Date(s.end_datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p className="mt-1 font-semibold text-zinc-900">{s.title}</p>
                        {s.speaker_label ? <p className="mt-1 text-sm text-zinc-600">{s.speaker_label}</p> : null}
                      </div>
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:items-end sm:pl-4">
                      {s.join_type === 'INFO_ONLY' ? (
                        <span className="text-xs font-medium text-zinc-500">Info only</span>
                      ) : (
                        <Link
                          className="text-sm font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
                          href={`/t/${tenantSlug}/e/${eventSlug}/live/session/${s.slug}`}
                        >
                          Join in platform →
                        </Link>
                      )}
                      <Link className="text-xs text-zinc-500 underline-offset-4 hover:text-zinc-800 hover:underline" href={`/t/${tenantSlug}/e/${eventSlug}/lobby`}>
                        Back to lobby
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </PublicShell>
  );
}
