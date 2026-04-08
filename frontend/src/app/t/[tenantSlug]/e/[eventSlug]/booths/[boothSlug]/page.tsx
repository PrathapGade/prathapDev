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
import { BoothLeadForm } from './booth-lead-form';

type BoothBundle = {
  zone: { slug: string; name: string };
  booth: {
    id: number;
    tenant_id: number;
    event_id: number;
    name: string;
    slug: string;
    short_description: string | null;
    long_description: string | null;
    join_type: 'PLATFORM_LIVE' | 'INFO_ONLY' | string;
    join_instructions: string | null;
    start_datetime: string | null;
    end_datetime: string | null;
    partner_name?: string | null;
    config_json?: unknown;
  };
  representatives: Array<{ id: number; name: string; title: string | null; email: string | null }>;
};

export default async function BoothPage({
  params,
}: {
  params: Promise<{ tenantSlug: string; eventSlug: string; boothSlug: string }>;
}) {
  const { tenantSlug, eventSlug, boothSlug } = await params;
  let tenant: {
    id: number;
    name: string;
    slug: string;
    support_email: string | null;
    primary_color?: string | null;
    accent_color?: string | null;
    secondary_color?: string | null;
  };
  let bundle: BoothBundle;
  try {
    const b = await serverFetch<{ tenant: typeof tenant }>(`/public/tenant/${tenantSlug}/events/${eventSlug}`);
    tenant = b.tenant;
    bundle = await serverFetch<BoothBundle>(`/public/tenant/${tenantSlug}/events/${eventSlug}/booths/${boothSlug}`);
  } catch {
    notFound();
  }

  const { booth, zone } = bundle;
  const evBase = `/t/${tenantSlug}/e/${eventSlug}`;
  const templateId = getPageTemplateId('booth', booth.config_json);
  const stackGap = templateId === 'compact' ? 'space-y-6' : 'space-y-10';

  const liveCard = (
    <Card variant="spatial" className="p-8">
      <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-900/75">Live room</h2>
      <div className="mt-4">
        <JoinActions
          tenantId={booth.tenant_id}
          eventId={booth.event_id}
          joinType={booth.join_type}
          joinInstructions={booth.join_instructions}
          startDatetime={booth.start_datetime}
          endDatetime={booth.end_datetime}
          targetType="BOOTH"
          targetId={booth.id}
          tenantSlug={tenant.slug}
          eventSlug={eventSlug}
          entitySlug={booth.slug}
        />
      </div>
    </Card>
  );

  const aboutCard = booth.long_description ? (
    <Card variant="spatial" className="p-8">
      <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-900/75">About</h2>
      <p className="mt-3 whitespace-pre-wrap text-sm text-zinc-700">{booth.long_description}</p>
    </Card>
  ) : null;

  const repsCard = bundle.representatives.length ? (
    <Card variant="spatial" className="p-8">
      <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-900/75">On-site reps</h2>
      <ul className="mt-4 space-y-3 text-sm text-zinc-700">
        {bundle.representatives.map((r) => (
          <li key={r.id}>
            <span className="font-medium text-zinc-900">{r.name}</span>
            {r.title ? <span className="text-zinc-600"> · {r.title}</span> : null}
            {r.email ? (
              <div>
                <a className="text-[var(--accent)] underline-offset-4 hover:underline" href={`mailto:${r.email}`}>
                  {r.email}
                </a>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </Card>
  ) : null;

  const leadBlock = <BoothLeadForm eventId={booth.event_id} boothId={booth.id} />;

  const heroBand =
    templateId === 'hero' ? (
      <div className="mb-2 rounded-2xl bg-gradient-to-br from-cyan-950 via-cyan-900/95 to-zinc-900 px-6 py-10 text-white shadow-lg shadow-cyan-950/20">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200/80">Partner booth</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">{booth.name}</h1>
        {booth.partner_name ? <p className="mt-1 text-sm text-cyan-100/85">{booth.partner_name}</p> : null}
        {booth.short_description ? <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/90">{booth.short_description}</p> : null}
      </div>
    ) : null;

  const standardHeader =
    templateId !== 'hero' ? (
      <VenueSpatialPageHeader
        sectorLabel="Partner booth"
        title={booth.name}
        meta={booth.partner_name}
        description={booth.short_description}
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
      <PageTracker tenantId={tenant.id} eventId={booth.event_id} pageType="BOOTH" pageRefId={booth.id} />
      <div
        className={cn('mx-auto max-w-4xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14', stackGap)}
        data-venue-template={templateId}
        data-venue-entity="booth"
      >
        <EventBreadcrumb
          className="mb-2"
          items={[
            { label: 'Lobby', href: `${evBase}/lobby` },
            { label: zone.name, href: `${evBase}/zones/${zone.slug}` },
            { label: booth.name },
          ]}
        />
        {heroBand}
        {standardHeader}

        {templateId === 'split' ? (
          <>
            <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
              <div className="min-w-0">{liveCard}</div>
              <div className={cn('min-w-0', stackGap)}>
                {aboutCard}
                {repsCard}
              </div>
            </div>
            {leadBlock}
          </>
        ) : (
          <>
            {liveCard}
            {aboutCard}
            {repsCard}
            {leadBlock}
          </>
        )}
      </div>
    </PublicShell>
  );
}
