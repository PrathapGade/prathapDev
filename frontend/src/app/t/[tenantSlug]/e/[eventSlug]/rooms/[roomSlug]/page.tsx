import { notFound } from 'next/navigation';
import { PublicShell } from '@/components/layout/public-shell';
import { EventBreadcrumb } from '@/components/layout/event-breadcrumb';
import { Card } from '@/components/ui/card';
import { VenueSpatialPageHeader } from '@/components/event/venue-section-heading';
import { JoinActions } from '@/components/event/join-actions';
import { PageTracker } from '@/components/event/page-tracker';
import { serverFetch } from '@/lib/server-api';
import { themeFromTenant } from '@/lib/tenant-theme';
import { getPageTemplateId } from '@/lib/venue-page-templates';
import { cn } from '@/lib/cn';

type Room = {
  id: number;
  tenant_id: number;
  event_id: number;
  name: string;
  slug: string;
  room_type: string;
  short_description: string | null;
  long_description: string | null;
  join_type: 'PLATFORM_LIVE' | 'INFO_ONLY' | string;
  join_instructions: string | null;
  start_datetime: string | null;
  end_datetime: string | null;
  assigned_team_label: string | null;
  config_json?: unknown;
};

export default async function RoomPage({
  params,
}: {
  params: Promise<{ tenantSlug: string; eventSlug: string; roomSlug: string }>;
}) {
  const { tenantSlug, eventSlug, roomSlug } = await params;
  let tenant: {
    id: number;
    name: string;
    slug: string;
    support_email: string | null;
    primary_color?: string | null;
    accent_color?: string | null;
    secondary_color?: string | null;
  };
  let room: Room;
  let zone: { slug: string; name: string };
  try {
    const b = await serverFetch<{ tenant: typeof tenant }>(`/public/tenant/${tenantSlug}/events/${eventSlug}`);
    tenant = b.tenant;
    const payload = await serverFetch<{ room: Room; zone: { slug: string; name: string } }>(
      `/public/tenant/${tenantSlug}/events/${eventSlug}/rooms/${roomSlug}`
    );
    room = payload.room;
    zone = payload.zone;
  } catch {
    notFound();
  }

  const evBase = `/t/${tenantSlug}/e/${eventSlug}`;
  const templateId = getPageTemplateId('room', room.config_json);
  const stackGap = templateId === 'compact' ? 'space-y-6' : 'space-y-10';

  const liveCard = (
    <Card variant="spatial" className="p-8">
      <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-900/75">Live room</h2>
      <div className="mt-4">
        <JoinActions
          tenantId={room.tenant_id}
          eventId={room.event_id}
          joinType={room.join_type}
          joinInstructions={room.join_instructions}
          startDatetime={room.start_datetime}
          endDatetime={room.end_datetime}
          targetType="ROOM"
          targetId={room.id}
          tenantSlug={tenant.slug}
          eventSlug={eventSlug}
          entitySlug={room.slug}
        />
      </div>
    </Card>
  );

  const briefingCard = room.long_description ? (
    <Card variant="spatial" className="p-8">
      <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-900/75">Briefing</h2>
      <p className="mt-3 whitespace-pre-wrap text-sm text-zinc-700">{room.long_description}</p>
    </Card>
  ) : null;

  const heroBand =
    templateId === 'hero' ? (
      <div className="mb-2 rounded-2xl bg-gradient-to-br from-cyan-950 via-cyan-900/95 to-zinc-900 px-6 py-10 text-white shadow-lg shadow-cyan-950/20">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200/80">{room.room_type}</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">{room.name}</h1>
        {room.assigned_team_label ? <p className="mt-1 text-sm text-cyan-100/85">{room.assigned_team_label}</p> : null}
        {room.short_description ? <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/90">{room.short_description}</p> : null}
      </div>
    ) : null;

  const warmBand =
    templateId === 'warm' ? (
      <div className="mb-2 rounded-2xl bg-gradient-to-br from-amber-950 via-amber-900/90 to-zinc-900 px-6 py-10 text-white shadow-lg shadow-amber-950/25">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200/85">{room.room_type}</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">{room.name}</h1>
        {room.assigned_team_label ? <p className="mt-1 text-sm text-amber-100/90">{room.assigned_team_label}</p> : null}
        {room.short_description ? <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/90">{room.short_description}</p> : null}
      </div>
    ) : null;

  const standardHeader =
    templateId !== 'hero' && templateId !== 'warm' ? (
      <VenueSpatialPageHeader
        sectorLabel={room.room_type}
        title={room.name}
        meta={room.assigned_team_label}
        description={room.short_description}
      />
    ) : null;

  return (
    <PublicShell
      tenantName={tenant.name}
      tenantSlug={tenant.slug}
      eventSlug={eventSlug}
      supportEmail={tenant.support_email}
      tenantTheme={themeFromTenant(tenant)}
      activeEventNav="lobby"
    >
      <PageTracker tenantId={tenant.id} eventId={room.event_id} pageType="ROOM" pageRefId={room.id} />
      <div
        className={cn('mx-auto max-w-4xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14', stackGap)}
        data-venue-template={templateId}
        data-venue-entity="room"
      >
        <EventBreadcrumb
          className="mb-2"
          items={[
            { label: 'Lobby', href: `${evBase}/lobby` },
            { label: zone.name, href: `${evBase}/zones/${zone.slug}` },
            { label: room.name },
          ]}
        />
        {heroBand}
        {warmBand}
        {standardHeader}

        {templateId === 'split' ? (
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <div className="min-w-0">{liveCard}</div>
            <div className="min-w-0">{briefingCard}</div>
          </div>
        ) : (
          <>
            {liveCard}
            {briefingCard}
          </>
        )}
      </div>
    </PublicShell>
  );
}
