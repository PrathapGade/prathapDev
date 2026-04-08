import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

function StatChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-white/70 backdrop-blur-sm">
      {children}
    </span>
  );
}

export function VenueHero(props: {
  variant: 'lobby' | 'landing';
  title: string;
  when?: string | null;
  tenantSlug: string;
  eventSlug: string;
  stats: { zones: number; sessions: number; announcements: number };
  intro: string;
  firstZoneSlug?: string | null;
}) {
  const base = `/t/${props.tenantSlug}/e/${props.eventSlug}`;
  const { zones, sessions, announcements } = props.stats;

  return (
    <section className="venue-hero vr-hero-panel relative overflow-hidden rounded-3xl border border-vr-strong bg-zinc-950 text-white shadow-[0_0_80px_-20px_color-mix(in_srgb,var(--accent)_35%,transparent),0_28px_64px_-16px_rgba(0,0,0,0.55)] ring-1 ring-white/[0.12]">
      <div className="vr-hero-accent-rail pointer-events-none absolute inset-y-0 left-0 w-1" aria-hidden />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_120%_90%_at_50%_-45%,color-mix(in_srgb,var(--accent)_50%,transparent),transparent_58%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_50%_at_100%_0%,color-mix(in_srgb,var(--primary)_48%,transparent),transparent_52%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_30%,rgba(0,0,0,0.72)_100%)]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
          backgroundImage: `linear-gradient(to right, color-mix(in srgb, var(--accent) 22%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--accent) 14%, transparent) 1px, transparent 1px)`,
          backgroundSize: '48px 48px',
          transform: 'perspective(420px) rotateX(14deg)',
          transformOrigin: 'center top',
        }}
      />

      <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-12 lg:px-12">
        <div className="flex flex-wrap items-center gap-3">
          <span className="bg-vr-pill inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-vr-link shadow-[0_0_20px_-6px_color-mix(in_srgb,var(--accent)_45%,transparent)]">
            <span className="relative flex h-2 w-2">
              <span
                className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70"
                style={{ backgroundColor: 'color-mix(in srgb, var(--accent) 50%, transparent)' }}
              />
              <span className="vr-live-dot relative h-2 w-2 rounded-full" />
            </span>
            {props.variant === 'lobby' ? 'Immersive lobby' : 'Virtual trade show'}
          </span>
          {props.when ? (
            <span className="rounded-lg border border-white/10 bg-black/20 px-2.5 py-1 font-mono text-[11px] text-white/60 sm:text-xs">
              {props.when}
            </span>
          ) : null}
        </div>

        <h1 className="mt-6 max-w-4xl font-display text-3xl font-bold leading-[1.1] tracking-tight text-balance sm:text-4xl lg:text-[2.85rem] lg:leading-[1.08]">
          {props.title}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">{props.intro}</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {zones ? <StatChip>{zones} hall{zones === 1 ? '' : 's'}</StatChip> : null}
          {sessions ? <StatChip>{sessions} session highlight{sessions === 1 ? '' : 's'}</StatChip> : null}
          {announcements ? <StatChip>{announcements} broadcast{announcements === 1 ? '' : 's'}</StatChip> : null}
        </div>

        <p className="mt-4 max-w-xl text-xs leading-relaxed text-white/45">
          Desktop: full spatial exploration · Mobile: fast booth-first path. Use <strong className="text-white/55">Venue</strong>,{' '}
          <strong className="text-white/55">Program</strong>, and <strong className="text-white/55">Help</strong> in the bar.
        </p>

        <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {props.variant === 'lobby' ? (
            <>
              {props.firstZoneSlug ? (
                <Link href={`${base}/zones/${props.firstZoneSlug}`}>
                  <Button type="button" variant="onDark" className="min-h-[52px] min-w-[200px] px-7 text-base font-semibold">
                    Enter expo floor
                  </Button>
                </Link>
              ) : (
                <Link href={`${base}/schedule`}>
                  <Button type="button" variant="onDark" className="min-h-[52px] min-w-[200px] px-7 text-base font-semibold">
                    View program
                  </Button>
                </Link>
              )}
              <Link href={`${base}/spatial`}>
                <Button
                  type="button"
                  variant="onDark"
                  className={cn(
                    'min-h-[52px] border-2 px-7 text-base font-semibold text-vr-link shadow-[0_0_28px_-8px_color-mix(in_srgb,var(--accent)_40%,transparent)]',
                    'border-[color:var(--vr-secondary-cta-border)] bg-gradient-to-b from-[color-mix(in_srgb,var(--accent)_22%,transparent)] to-[color-mix(in_srgb,var(--accent)_10%,transparent)]',
                    'hover:border-[color-mix(in_srgb,var(--accent)_65%,white)] hover:from-[color-mix(in_srgb,var(--accent)_30%,transparent)] hover:to-[color-mix(in_srgb,var(--accent)_14%,transparent)]'
                  )}
                >
                  Open 3D spatial view
                </Button>
              </Link>
              <Link
                href={`${base}/schedule`}
                className="text-vr-link text-center text-sm font-semibold underline-offset-4 hover:text-white hover:underline sm:text-left"
              >
                Full schedule →
              </Link>
            </>
          ) : (
            <>
              <Link href={`${base}/lobby`}>
                <Button type="button" variant="onDark" className="min-h-[52px] min-w-[220px] px-7 text-base font-semibold">
                  Enter immersive venue
                </Button>
              </Link>
              <Link href={`${base}/spatial`}>
                <Button
                  type="button"
                  variant="onDark"
                  className={cn(
                    'min-h-[52px] border-2 px-7 text-base font-semibold text-vr-link shadow-[0_0_28px_-8px_color-mix(in_srgb,var(--accent)_40%,transparent)]',
                    'border-[color:var(--vr-secondary-cta-border)] bg-gradient-to-b from-[color-mix(in_srgb,var(--accent)_22%,transparent)] to-[color-mix(in_srgb,var(--accent)_10%,transparent)]',
                    'hover:border-[color-mix(in_srgb,var(--accent)_65%,white)] hover:from-[color-mix(in_srgb,var(--accent)_30%,transparent)] hover:to-[color-mix(in_srgb,var(--accent)_14%,transparent)]'
                  )}
                >
                  Launch 3D lobby
                </Button>
              </Link>
              <Link
                href={`${base}/schedule`}
                className="text-vr-link text-center text-sm font-semibold underline-offset-4 hover:text-white hover:underline sm:text-left"
              >
                Program schedule →
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
