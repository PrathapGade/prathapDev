'use client';

import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { HotspotPayload } from './types';

function enterDestinationLabel(h: HotspotPayload): string {
  switch (h.kind) {
    case 'zone':
      return 'Enter zone';
    case 'session':
      return 'Open in program';
    case 'booth':
      return 'Open partner booth';
    case 'room':
      return 'Open counselling room';
    default:
      return 'Open details';
  }
}

export function HotspotSidePanel(props: {
  tenantSlug: string;
  eventSlug: string;
  hotspot: HotspotPayload | null;
  onClose: () => void;
  className?: string;
  expoverse?: boolean;
}) {
  const h = props.hotspot;
  if (!h) return null;

  const ev = props.expoverse;
  const live = h.live;
  const liveHref = live
    ? `/t/${props.tenantSlug}/e/${props.eventSlug}/live/${live.kind}/${live.slug}`
    : null;

  return (
    <>
      <button
        type="button"
        className={cn(
          'fixed inset-0 z-40 backdrop-blur-[2px]',
          ev ? 'bg-black/40 md:bg-black/35' : 'bg-slate-950/25 md:bg-slate-950/20'
        )}
        aria-label="Close panel"
        onClick={props.onClose}
      />
      <aside
        className={cn(
          'fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-md flex-col border-l backdrop-blur-xl md:max-w-[440px]',
          ev
            ? 'border-[var(--ev-border)] bg-[var(--ev-glass)] shadow-[-16px_0_48px_rgba(0,0,0,0.45)]'
            : 'border-cyan-500/20 bg-white/95 shadow-[-12px_0_48px_rgba(15,23,42,0.14)]',
          props.className
        )}
      >
        <div
          className={cn(
            'flex items-start justify-between gap-4 border-b px-6 py-5',
            ev ? 'border-[var(--ev-border)]' : 'border-slate-200/80'
          )}
        >
          <div className="min-w-0">
            <p
              className={cn(
                'text-[10px] font-bold uppercase tracking-[0.22em]',
                ev ? 'font-ev-sans text-[var(--ev-muted)]' : 'font-mono text-cyan-800/75'
              )}
            >
              {h.kind === 'session'
                ? 'Live programme'
                : h.kind === 'booth'
                  ? 'Partner pavilion'
                  : h.kind === 'room'
                    ? 'Private suite'
                    : h.kind === 'zone'
                      ? 'Exhibition zone'
                      : 'Spatial venue'}
            </p>
            <h2
              className={cn(
                'mt-2 text-xl font-semibold tracking-tight',
                ev ? 'font-ev-display text-[var(--ev-text)]' : 'font-serif text-slate-900'
              )}
            >
              {h.title}
            </h2>
            {h.subtitle ? (
              <p className={cn('mt-2 text-sm', ev ? 'text-[var(--ev-muted)]' : 'text-slate-600')}>{h.subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            className={cn(
              'shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
              ev
                ? 'border-[var(--ev-border)] text-[var(--ev-text)] hover:border-[var(--ev-accent)] hover:text-[var(--ev-accent)]'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            )}
            onClick={props.onClose}
          >
            Close
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {h.body ? (
            <p className={cn('text-sm leading-relaxed', ev ? 'text-[var(--ev-muted)]' : 'text-slate-700')}>{h.body}</p>
          ) : null}

          {h.kind === 'booth' &&
          h.marketing &&
          (h.marketing.bannerUrl || h.marketing.logoUrl || h.marketing.partnerName) ? (
            <div className="mt-6 space-y-4">
              {h.marketing.bannerUrl ? (
                <div
                  className={cn(
                    'overflow-hidden rounded-xl border shadow-sm',
                    ev ? 'border-[var(--ev-border)]' : 'border-slate-200/90'
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={h.marketing.bannerUrl}
                    alt={`${h.title} booth poster`}
                    className="h-36 w-full object-cover"
                  />
                </div>
              ) : null}
              <div className="flex items-start gap-4">
                {h.marketing.logoUrl ? (
                  <div
                    className={cn(
                      'shrink-0 overflow-hidden rounded-lg border p-2 shadow-sm',
                      ev ? 'border-[var(--ev-border)] bg-[var(--ev-surface2)]' : 'border-slate-200 bg-white'
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={h.marketing.logoUrl} alt="" className="h-16 w-16 object-contain" />
                  </div>
                ) : null}
                {h.marketing.partnerName ? (
                  <div>
                    <p
                      className={cn(
                        'text-[9px] font-bold uppercase tracking-wider',
                        ev ? 'font-ev-sans text-[var(--ev-muted)]' : 'font-mono text-slate-500'
                      )}
                    >
                      Partner
                    </p>
                    <p className={cn('text-sm font-semibold', ev ? 'text-[var(--ev-text)]' : 'text-slate-800')}>
                      {h.marketing.partnerName}
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="mt-8 flex flex-col gap-3">
            {h.detailHref ? (
              <Link
                href={h.detailHref}
                className={cn(
                  'inline-flex min-h-12 items-center justify-center rounded-lg px-4 text-sm font-bold uppercase tracking-[0.06em] shadow-md transition',
                  ev
                    ? 'bg-[var(--ev-accent)] text-[#07090f] hover:brightness-110'
                    : 'border-2 border-slate-800 bg-slate-900 normal-case tracking-normal text-white hover:bg-slate-800'
                )}
              >
                {enterDestinationLabel(h)}
              </Link>
            ) : null}

            {liveHref ? (
              <Link
                href={liveHref}
                className={cn(
                  'inline-flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-4 text-center text-sm font-bold uppercase tracking-[0.08em] shadow-lg transition hover:brightness-110',
                  ev
                    ? 'bg-[var(--ev-accent)] text-[#120618] shadow-[0_0_24px_rgba(196,181,253,0.3)]'
                    : 'bg-gradient-to-b from-cyan-400 to-sky-600 text-slate-950 shadow-cyan-500/20'
                )}
              >
                <span>{h.kind === 'room' ? 'Counsellor chat & voice' : 'Join in event platform'}</span>
                <span
                  className={cn(
                    'text-[10px] font-semibold normal-case tracking-normal',
                    ev ? 'text-[#07090f]/80' : 'text-slate-900/80'
                  )}
                >
                  {h.kind === 'room'
                    ? 'In-browser text + optional WebRTC audio (no LiveKit)'
                    : 'Video and chat inside this site'}
                </span>
              </Link>
            ) : null}

            {!h.detailHref && !liveHref ? (
              <p className={cn('text-center text-sm', ev ? 'text-[var(--ev-muted)]' : 'text-slate-500')}>
                No actions configured for this hotspot yet.
              </p>
            ) : null}
          </div>
        </div>
      </aside>
    </>
  );
}
