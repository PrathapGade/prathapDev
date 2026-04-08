import Link from 'next/link';
import { cn } from '@/lib/cn';
import { tenantThemeVars, type TenantTheme } from '@/lib/tenant-theme';
import { EventMobileDock } from '@/components/layout/event-mobile-dock';

/** Three main places — FAQ lives under Help to cut noise. */
export type EventNavKey = 'lobby' | 'schedule' | 'help';

export function PublicShell(props: {
  tenantName: string;
  tenantSlug: string;
  eventSlug?: string;
  supportEmail?: string | null;
  tenantTheme?: TenantTheme | null;
  /** Shown in header when registration is required */
  registerHref?: string | null;
  children: React.ReactNode;
  className?: string;
  activeEventNav?: EventNavKey | null;
}) {
  const base = `/t/${props.tenantSlug}`;
  const ev = props.eventSlug ? `${base}/e/${props.eventSlug}` : base;
  const isEvent = Boolean(props.eventSlug);

  const initials = props.tenantName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const navItem = (key: EventNavKey, label: string, href: string) => {
    const active = props.activeEventNav === key;
    return (
      <Link
        href={href}
        className={cn(
          'rounded-xl px-3.5 py-2 text-sm font-semibold tracking-tight transition-all duration-200',
          isEvent
            ? active
              ? 'bg-white/12 text-white shadow-[0_0_24px_-4px_color-mix(in_srgb,var(--accent)_65%,transparent)] ring-1 ring-[var(--accent)]/45'
              : 'text-zinc-400 hover:bg-white/[0.07] hover:text-white'
            : active
              ? 'bg-[var(--accent-muted)] text-[var(--accent)] ring-1 ring-[var(--accent)]/20'
              : 'text-zinc-600 hover:bg-zinc-900/[0.06] hover:text-zinc-900'
        )}
      >
        {label}
      </Link>
    );
  };

  const themeStyle = tenantThemeVars(props.tenantTheme ?? undefined);

  return (
    <div className={cn('tenant-themed flex min-h-dvh flex-col', props.className)} style={themeStyle}>
      <header
        className={cn(
          'sticky top-0 z-40 backdrop-blur-xl',
          isEvent
            ? 'border-b border-white/[0.08] bg-gradient-to-b from-zinc-950/95 to-zinc-950/[0.92] text-zinc-100 shadow-[0_8px_40px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06),inset_0_-1px_0_color-mix(in_srgb,var(--accent)_40%,transparent)]'
            : 'border-b border-[var(--border-subtle)] bg-[var(--background-paper)]/90'
        )}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold tracking-wide text-white shadow-lg',
                isEvent
                  ? 'bg-gradient-to-br from-[var(--primary)] to-[color-mix(in_srgb,var(--primary)_65%,#020617)] ring-1 ring-white/20'
                  : 'bg-[var(--primary)] shadow-sm'
              )}
              aria-hidden
            >
              {initials}
            </div>
            <div className="min-w-0">
              <Link
                href={base}
                className={cn(
                  'block truncate font-display text-base font-semibold tracking-tight sm:text-lg',
                  isEvent ? 'text-white hover:text-[var(--accent)]' : 'text-zinc-950 hover:text-[var(--accent)]'
                )}
              >
                {props.tenantName}
              </Link>
              <p className={cn('flex min-w-0 items-center gap-2 truncate text-xs', isEvent ? 'text-zinc-400' : 'text-zinc-600')}>
                {isEvent ? (
                  <>
                    <span className="bg-vr-pill inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-vr-link">
                      <span className="relative flex h-1.5 w-1.5">
                        <span
                          className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60"
                          style={{ backgroundColor: 'color-mix(in srgb, var(--accent) 55%, transparent)' }}
                        />
                        <span className="vr-live-dot relative h-1.5 w-1.5 rounded-full" />
                      </span>
                      Live venue
                    </span>
                    <span className="truncate text-zinc-500">·</span>
                    <span className="truncate text-zinc-500">Browser · no headset</span>
                  </>
                ) : (
                  'Programs & events'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            {props.eventSlug ? (
              <>
                <nav
                  className="hidden flex-wrap items-center gap-1 rounded-2xl border border-white/[0.12] bg-black/25 p-1 shadow-inner shadow-black/20 sm:flex"
                  aria-label="Event"
                >
                  {navItem('lobby', 'Venue', `${ev}/lobby`)}
                  {navItem('schedule', 'Program', `${ev}/schedule`)}
                  {navItem('help', 'Help', `${ev}/help`)}
                </nav>
                {props.registerHref ? (
                  <Link
                    href={props.registerHref}
                    className="rounded-xl bg-gradient-to-r from-[var(--accent)] to-[color-mix(in_srgb,var(--accent)_82%,#0e7490)] px-4 py-2 text-sm font-bold text-white shadow-lg shadow-black/25 ring-1 ring-white/15 transition hover:brightness-110"
                  >
                    Register
                  </Link>
                ) : null}
              </>
            ) : null}
            <Link
              href="/auth/login"
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-semibold',
                isEvent ? 'text-[var(--accent)] hover:bg-white/10' : 'text-[var(--accent)] hover:bg-[var(--accent-muted)]'
              )}
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main
        className={cn(
          'relative flex-1',
          props.eventSlug && 'event-venue-canvas pb-[4.75rem] md:pb-0'
        )}
      >
        {props.children}
      </main>

      {props.eventSlug ? (
        <EventMobileDock eventBasePath={ev} active={props.activeEventNav ?? null} />
      ) : null}

      <footer
        className={cn(
          'mt-auto border-t',
          isEvent ? 'border-zinc-800/80 bg-zinc-950/90 text-zinc-400' : 'border-[var(--border-subtle)] bg-[var(--background-paper)]/90'
        )}
      >
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6">
          <div>
            <p className={cn('text-xs font-semibold uppercase tracking-wider', isEvent ? 'text-zinc-500' : 'text-zinc-500')}>
              Support
            </p>
            <p className={cn('mt-2 text-sm font-medium', isEvent ? 'text-zinc-200' : 'text-zinc-900')}>
              Questions about this event?
            </p>
            <p className="mt-1 text-sm">
              {props.supportEmail ? (
                <a
                  className="font-medium text-[var(--accent)] underline decoration-[var(--accent)]/30 underline-offset-4 hover:decoration-[var(--accent)]"
                  href={`mailto:${props.supportEmail}`}
                >
                  {props.supportEmail}
                </a>
              ) : (
                'Reach out to your organizer for assistance.'
              )}
            </p>
          </div>
          <div className="text-sm leading-relaxed">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">About this space</p>
            <p className="mt-2">
              {props.eventSlug
                ? 'VR-style spatial interface in the browser — no headset required. Three shortcuts (Venue · Program · Help) cover the whole event; FAQs live under Help.'
                : 'Structured virtual programs for education finance — pick an event to enter its spatial venue.'}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
