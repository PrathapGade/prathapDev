'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { VIRTUAL_TRADE_SHOW_FEATURES } from '@/lib/virtual-trade-show-features';
import type { VisitorSilhouette } from '@/lib/spatial-visitor-prefs';
import { markSpatialWelcomeComplete } from '@/lib/spatial-visitor-prefs';
import { SpatialWelcomeHeroVisual } from './spatial-welcome-hero-visual';

function FeatureIcon({
  children,
  className,
  expoverse,
}: {
  children: ReactNode;
  className?: string;
  expoverse?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-md',
        expoverse
          ? 'bg-gradient-to-br from-[#c4b5fd] to-[#7c3aed] text-[#120618] shadow-[0_0_20px_rgba(196,181,253,0.25)]'
          : 'bg-gradient-to-br from-cyan-400/90 to-sky-700 shadow-cyan-900/20',
        className
      )}
    >
      {children}
    </div>
  );
}

const FEATURE_ICONS: ReactNode[] = [
  <svg key="i0" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>,
  <svg key="i1" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>,
  <svg key="i2" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
  </svg>,
  <svg key="i3" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>,
  <svg key="i4" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>,
  <svg key="i5" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
  </svg>,
];

const FEATURES = VIRTUAL_TRADE_SHOW_FEATURES.map((f, i) => ({
  ...f,
  icon: FEATURE_ICONS[i] ?? null,
}));

export function SpatialWelcomeOverlay(props: {
  tenantSlug: string;
  eventSlug: string;
  eventTitle: string;
  tenantName: string;
  shortDescription: string | null | undefined;
  longDescription: string | null | undefined;
  bannerUrl: string | null | undefined;
  expoverse?: boolean;
  onEnterVenue: (silhouette: VisitorSilhouette) => void;
}) {
  const [silhouette, setSilhouette] = useState<VisitorSilhouette>('neutral');

  const intro =
    props.shortDescription?.trim() ||
    props.longDescription?.trim()?.slice(0, 280) ||
    'Explore partner booths, join live conversations, and move through the halls at your own pace.';

  const enter = () => {
    markSpatialWelcomeComplete(props.tenantSlug, props.eventSlug, silhouette);
    props.onEnterVenue(silhouette);
  };

  const ev = props.expoverse;

  const opt = (id: VisitorSilhouette, label: string, hint: string) => (
    <button
      key={id}
      type="button"
      onClick={() => setSilhouette(id)}
      className={cn(
        'flex flex-col rounded-xl border-2 px-4 py-3 text-left transition',
        ev
          ? silhouette === id
            ? 'border-[var(--ev-accent)] bg-[rgba(196,181,253,0.1)] shadow-[0_0_20px_rgba(196,181,253,0.14)]'
            : 'border-[var(--ev-border)] bg-[var(--ev-surface)] hover:border-[var(--ev-border2)]'
          : silhouette === id
            ? 'border-cyan-500 bg-cyan-50/90 shadow-md shadow-cyan-500/15'
            : 'border-slate-200 bg-white/80 hover:border-slate-300'
      )}
    >
      <span className={cn('text-sm font-bold', ev ? 'text-[var(--ev-text)]' : 'text-slate-900')}>{label}</span>
      <span className={cn('mt-1 text-xs', ev ? 'text-[var(--ev-muted)]' : 'text-slate-600')}>{hint}</span>
    </button>
  );

  return (
    <div
      className={cn(
        'fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto px-4 py-8 backdrop-blur-md sm:py-10',
        ev ? 'bg-[#07090f]/95' : 'bg-slate-950/88'
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby="spatial-welcome-title"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: ev
            ? `linear-gradient(90deg, rgba(196,181,253,0.22) 1px, transparent 1px), linear-gradient(rgba(196,181,253,0.12) 1px, transparent 1px)`
            : `linear-gradient(90deg, rgba(56,189,248,0.45) 1px, transparent 1px), linear-gradient(rgba(56,189,248,0.3) 1px, transparent 1px)`,
          backgroundSize: '44px 44px',
        }}
      />
      <div
        className={cn(
          'relative w-full max-w-5xl overflow-hidden rounded-2xl border shadow-[0_0_80px_-24px_rgba(0,0,0,0.5)]',
          ev ? 'border-[var(--ev-border)] bg-[var(--ev-surface)]' : 'border-cyan-500/20 bg-white shadow-[0_0_80px_-24px_rgba(34,211,238,0.35)]'
        )}
      >
        <div
          className={cn(
            'border-b px-6 py-8 text-white sm:px-10 sm:py-10',
            ev ? 'border-[var(--ev-border)] bg-gradient-to-r from-[#0a0d14] via-[#111827] to-[#0a0d14]' : 'border-slate-200/90 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900'
          )}
        >
          {props.bannerUrl ? (
            <div className="mb-6 overflow-hidden rounded-xl border border-white/10 shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={props.bannerUrl} alt="" className="h-36 w-full object-cover sm:h-40" />
            </div>
          ) : null}
          <div className="flex flex-col items-stretch gap-8 lg:flex-row lg:items-center lg:gap-10">
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  'text-[10px] font-bold uppercase tracking-[0.28em]',
                  ev ? 'font-ev-sans text-[var(--ev-accent)]' : 'font-mono text-cyan-300/90'
                )}
              >
                Virtual trade shows · {props.tenantName}
              </p>
              <h1
                id="spatial-welcome-title"
                className={cn(
                  'mt-3 max-w-3xl text-2xl font-semibold leading-tight tracking-tight sm:text-3xl md:text-4xl',
                  ev ? 'font-ev-display text-[var(--ev-text)]' : 'font-serif'
                )}
              >
                A welcoming host in a state-of-the-art exhibition hall
              </h1>
              <p
                className={cn(
                  'mt-2 text-lg sm:text-xl',
                  ev ? 'font-ev-display text-[var(--ev-accent)]' : 'font-serif text-cyan-100/90'
                )}
              >
                {props.eventTitle}
              </p>
              <p
                className={cn('mt-4 max-w-2xl text-sm leading-relaxed sm:text-base', ev ? 'text-[var(--ev-muted)]' : 'text-slate-300')}
              >
                {intro}
              </p>
            </div>
            <SpatialWelcomeHeroVisual expoverse={ev} />
          </div>
        </div>

        <div
          className={cn(
            'border-b px-6 py-8 sm:px-10',
            ev ? 'border-[var(--ev-border)] bg-[var(--ev-bg)]' : 'border-slate-200/80 bg-slate-50/80'
          )}
        >
          <h2
            className={cn(
              'text-[10px] font-bold uppercase tracking-[0.22em]',
              ev ? 'font-ev-sans text-[var(--ev-muted)]' : 'font-mono text-slate-500'
            )}
          >
            Virtual trade shows made easy
          </h2>
          <p className={cn('mt-2 max-w-2xl text-sm', ev ? 'text-[var(--ev-muted)]' : 'text-slate-600')}>
            Everything below is how this hall is designed to behave—one surface for sponsors, sessions, and visitors.
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li
                key={f.title}
                className={cn(
                  'flex gap-3 rounded-xl border p-4 shadow-sm',
                  ev ? 'border-[var(--ev-border)] bg-[var(--ev-surface2)]' : 'border-slate-200/90 bg-white'
                )}
              >
                <FeatureIcon expoverse={ev}>{f.icon}</FeatureIcon>
                <div className="min-w-0">
                  <p className={cn('text-sm font-bold', ev ? 'text-[var(--ev-text)]' : 'text-slate-900')}>{f.title}</p>
                  <p className={cn('mt-1 text-xs leading-relaxed', ev ? 'text-[var(--ev-muted)]' : 'text-slate-600')}>
                    {f.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className={cn('px-6 py-8 sm:px-10', ev && 'bg-[var(--ev-surface)]')}>
          <p
            className={cn(
              'text-[10px] font-bold uppercase tracking-[0.22em]',
              ev ? 'font-ev-sans text-[var(--ev-muted)]' : 'font-mono text-slate-500'
            )}
          >
            Your walkthrough figure
          </p>
          <p className={cn('mt-2 text-xs leading-relaxed', ev ? 'text-[var(--ev-muted)]' : 'text-slate-600')}>
            A full-body avatar follows your view in the 3D hall (idle and walk). Pick a body line that feels closest to you.
            For photo-style avatars, your host can set Ready Player Me GLB URLs in{' '}
            <code
              className={cn('rounded px-1 py-0.5 text-[10px]', ev ? 'bg-[var(--ev-surface2)] text-[var(--ev-text)]' : 'bg-slate-100')}
            >
              NEXT_PUBLIC_SPATIAL_AVATAR_*
            </code>{' '}
            in{' '}
            <code
              className={cn('rounded px-1 py-0.5 text-[10px]', ev ? 'bg-[var(--ev-surface2)] text-[var(--ev-text)]' : 'bg-slate-100')}
            >
              frontend/.env.local
            </code>
            . Preferences stay on this device only.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {opt('neutral', 'Neutral', 'Balanced proportions')}
            {opt('feminine', 'Feminine-styled', 'Narrower shoulders, softer line')}
            {opt('masculine', 'Masculine-styled', 'Broader shoulders, upright line')}
          </div>

          <div
            className={cn(
              'mt-8 flex flex-col gap-4 border-t pt-8 sm:flex-row sm:items-center sm:justify-between',
              ev ? 'border-[var(--ev-border)]' : 'border-slate-200/90'
            )}
          >
            <p className={cn('text-[11px] leading-relaxed', ev ? 'text-[var(--ev-muted)]' : 'text-slate-500')}>
              Open partner plinths for logos and posters, then launch in-platform live from the side panel—same tab, same event.
            </p>
            <button
              type="button"
              onClick={enter}
              className={cn(
                'shrink-0 rounded-lg px-8 py-3.5 text-sm font-bold uppercase tracking-[0.08em] shadow-lg transition hover:brightness-110',
                ev
                  ? 'bg-[var(--ev-accent)] text-[#120618] shadow-[0_0_28px_rgba(196,181,253,0.3)]'
                  : 'rounded-xl bg-gradient-to-b from-cyan-400 to-sky-600 tracking-wide text-slate-950 shadow-cyan-500/25'
              )}
            >
              Enter the exhibition floor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
