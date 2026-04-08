'use client';

import { cn } from '@/lib/cn';
import { sessionSubtitle } from './format-spatial';
import type { HotspotPayload, SpatialBooth, SpatialSpace, SpatialVenuePayload } from './types';

function boothMarketing(b: SpatialBooth) {
  const logoUrl = b.logo_url?.trim() || b.partner_logo?.trim() || null;
  const bannerUrl = b.banner_url?.trim() || null;
  const partnerName = b.partner_name?.trim() || null;
  return { logoUrl, bannerUrl, partnerName };
}

function Card(props: {
  title: string;
  subtitle?: string | null;
  onSelect: () => void;
  selected: boolean;
  expoverse?: boolean;
}) {
  const ev = props.expoverse;
  return (
    <button
      type="button"
      onClick={props.onSelect}
      className={cn(
        'w-full skew-y-0 rounded-xl border p-4 text-left shadow-md backdrop-blur-sm transition',
        'origin-center hover:-translate-y-0.5 hover:shadow-lg',
        ev
          ? props.selected
            ? 'border-[var(--ev-accent)] bg-[var(--ev-surface2)] ring-2 ring-[rgba(196,181,253,0.22)]'
            : 'border-[var(--ev-border)] bg-[var(--ev-surface)] hover:border-[var(--ev-border2)]'
          : 'bg-white/90',
        !ev &&
          (props.selected
            ? 'border-cyan-500/50 ring-2 ring-cyan-400/30'
            : 'border-slate-200/90 hover:border-slate-300')
      )}
      style={{
        transform: 'perspective(900px) rotateX(4deg) rotateY(-10deg) translateZ(0)',
        boxShadow: ev
          ? '8px 12px 28px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255,255,255,0.04)'
          : '8px 12px 28px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255,255,255,0.9)',
      }}
    >
      <p
        className={cn(
          'text-[9px] font-bold uppercase tracking-[0.18em]',
          ev ? 'font-ev-sans text-[var(--ev-accent)]' : 'font-mono text-cyan-800/70'
        )}
      >
        Hotspot
      </p>
      <p className={cn('mt-1.5 text-base font-semibold', ev ? 'font-ev-display text-[var(--ev-text)]' : 'font-serif text-slate-900')}>
        {props.title}
      </p>
      {props.subtitle ? (
        <p className={cn('mt-1 text-xs', ev ? 'text-[var(--ev-muted)]' : 'text-slate-600')}>{props.subtitle}</p>
      ) : null}
    </button>
  );
}

export function MobileSpatialLayout(props: {
  space: SpatialSpace;
  data: SpatialVenuePayload;
  tenantSlug: string;
  eventSlug: string;
  selectedId: string | null;
  onOpen: (h: HotspotPayload) => void;
  expoverse?: boolean;
}) {
  const { space, data, tenantSlug, eventSlug, selectedId, onOpen, expoverse: ev } = props;

  if (space === 'lobby') {
    return (
      <div className="grid gap-3 px-4 pb-6">
        <p className={cn('px-1 text-center text-xs', ev ? 'text-[var(--ev-muted)]' : 'text-slate-500')}>
          Tap a zone to open details. Use the bar above to jump halls.
        </p>
        {data.zones.map((z) => {
          const id = `zone-${z.id}`;
          return (
            <Card
              key={z.id}
              title={z.name}
              subtitle={z.short_description}
              selected={selectedId === id}
              expoverse={ev}
              onSelect={() =>
                onOpen({
                  id,
                  kind: 'zone',
                  title: z.name,
                  body: z.short_description,
                  detailHref: `/t/${tenantSlug}/e/${eventSlug}/zones/${z.slug}`,
                })
              }
            />
          );
        })}
      </div>
    );
  }

  if (space === 'seminar') {
    return (
      <div className="grid gap-3 px-4 pb-6">
        {data.sessions.slice(0, 24).map((s) => {
          const id = `session-${s.id}`;
          return (
            <Card
              key={s.id}
              title={s.title}
              subtitle={sessionSubtitle(s)}
              selected={selectedId === id}
              expoverse={ev}
              onSelect={() =>
                onOpen({
                  id,
                  kind: 'session',
                  title: s.title,
                  subtitle: sessionSubtitle(s),
                  detailHref: `/t/${tenantSlug}/e/${eventSlug}/schedule`,
                  ...(s.join_type !== 'INFO_ONLY' ? { live: { kind: 'session' as const, slug: s.slug } } : {}),
                })
              }
            />
          );
        })}
      </div>
    );
  }

  if (space === 'booths') {
    const booths = data.zones.flatMap((z) => z.booths).slice(0, 24);
    return (
      <div className="grid gap-3 px-4 pb-6">
        {booths.map((b) => {
          const id = `booth-${b.id}`;
          const m = boothMarketing(b);
          return (
            <button
              key={b.id}
              type="button"
              onClick={() =>
                onOpen({
                  id,
                  kind: 'booth',
                  title: b.name,
                  body: b.short_description,
                  detailHref: `/t/${tenantSlug}/e/${eventSlug}/booths/${b.slug}`,
                  ...(b.join_type !== 'INFO_ONLY' ? { live: { kind: 'booth' as const, slug: b.slug } } : {}),
                  marketing: {
                    bannerUrl: m.bannerUrl,
                    logoUrl: m.logoUrl,
                    partnerName: m.partnerName,
                  },
                })
              }
              className={cn(
                'w-full rounded-xl border p-4 text-left shadow-md backdrop-blur-sm transition',
                'hover:-translate-y-0.5 hover:shadow-lg',
                ev
                  ? selectedId === id
                    ? 'border-[var(--ev-accent)] bg-[var(--ev-surface2)] ring-2 ring-[rgba(196,181,253,0.22)]'
                    : 'border-[var(--ev-border)] bg-[var(--ev-surface)] hover:border-[var(--ev-border2)]'
                  : 'bg-white/90',
                !ev &&
                  (selectedId === id
                    ? 'border-cyan-500/50 ring-2 ring-cyan-400/30'
                    : 'border-slate-200/90 hover:border-slate-300')
              )}
            >
              <div className="flex gap-3">
                {m.logoUrl ? (
                  <div
                    className={cn(
                      'shrink-0 overflow-hidden rounded-lg border',
                      ev ? 'border-[var(--ev-border)] bg-[var(--ev-surface2)]' : 'border-slate-200 bg-white'
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.logoUrl} alt="" className="h-14 w-14 object-contain" />
                  </div>
                ) : null}
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'text-[9px] font-bold uppercase tracking-[0.18em]',
                      ev ? 'font-ev-sans text-[var(--ev-accent)]' : 'font-mono text-cyan-800/70'
                    )}
                  >
                    Partner booth
                  </p>
                  <p className={cn('mt-1 text-base font-semibold', ev ? 'font-ev-display text-[var(--ev-text)]' : 'font-serif text-slate-900')}>
                    {b.name}
                  </p>
                  {b.short_description ? (
                    <p className={cn('mt-1 line-clamp-2 text-xs', ev ? 'text-[var(--ev-muted)]' : 'text-slate-600')}>
                      {b.short_description}
                    </p>
                  ) : null}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  const rooms = data.zones.flatMap((z) => z.rooms).slice(0, 24);
  return (
    <div className="grid gap-3 px-4 pb-6">
      {rooms.map((r) => {
        const id = `room-${r.id}`;
        return (
          <Card
            key={r.id}
            title={r.name}
            subtitle={`${r.room_type}${r.assigned_team_label ? ` · ${r.assigned_team_label}` : ''}`}
            selected={selectedId === id}
            expoverse={ev}
            onSelect={() =>
              onOpen({
                id,
                kind: 'room',
                title: r.name,
                subtitle: `${r.room_type}${r.assigned_team_label ? ` · ${r.assigned_team_label}` : ''}`,
                body: r.short_description,
                detailHref: `/t/${tenantSlug}/e/${eventSlug}/rooms/${r.slug}`,
                ...(r.join_type !== 'INFO_ONLY' ? { live: { kind: 'room' as const, slug: r.slug } } : {}),
              })
            }
          />
        );
      })}
    </div>
  );
}
