import Link from 'next/link';
import { VIRTUAL_TRADE_SHOW_FEATURES } from '@/lib/virtual-trade-show-features';
import { Card } from '@/components/ui/card';
import { VenueSectionHeading } from '@/components/event/venue-section-heading';
import { cn } from '@/lib/cn';

function IconDevice() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="5" y="3" width="14" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 18h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function IconLead() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 11a3 3 0 100-6 3 3 0 000 6z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 21v-1a5 5 0 0110 0v1M17 11h4M19 9v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function IconBrand() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 6h16v12H4V6z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 10h8M8 14h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function IconLive() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="6" width="14" height="12" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <path d="M17 10l4-2v8l-4-2" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
function IconBooth() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 20V10l8-5 8 5v10" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9 20v-6h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
function IconCampus() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 5v2M12 17v2M5 12h2M17 12h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const FEATURE_ICONS = [IconDevice, IconLead, IconBrand, IconLive, IconBooth, IconCampus] as const;

export function VirtualTradeShowHighlights(props: { spatialHref?: string; className?: string }) {
  return (
    <section className={props.className}>
      <VenueSectionHeading
        kicker="Experience design"
        title="Built like a real trade floor — in the browser"
        description="Spatial cues, sponsor-ready surfaces, and one continuous journey from lobby to booth to live session."
      />
      <Card variant="spatial" className="mt-8 overflow-hidden p-0 sm:p-0">
        <div className="border-b border-vr-soft bg-gradient-to-r from-[var(--vr-pill-bg)] via-transparent to-[color-mix(in_srgb,var(--primary)_10%,transparent)] px-6 py-4 sm:px-8">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-vr-label-muted">Capability matrix</p>
        </div>
        <ul className="grid gap-px bg-[var(--vr-line-soft)] sm:grid-cols-2 lg:grid-cols-3">
          {VIRTUAL_TRADE_SHOW_FEATURES.map((f, i) => {
            const Icon = FEATURE_ICONS[i] ?? IconCampus;
            const featured = i === 0;
            return (
              <li
                key={f.title}
                className={cn(
                  'group relative bg-gradient-to-br from-white/92 via-white/85 to-white/75 p-5 backdrop-blur-md transition duration-300 sm:p-6',
                  'hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--accent)_22%,transparent)]',
                  featured && 'sm:col-span-2 lg:col-span-2 lg:row-span-1 lg:flex lg:items-start lg:gap-8 lg:p-8'
                )}
              >
                <div
                  className={cn(
                    'vr-icon-tile flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-[1.03]',
                    featured && 'lg:h-14 lg:w-14'
                  )}
                >
                  <Icon />
                </div>
                <div className={cn('mt-4 min-w-0', featured && 'lg:mt-0')}>
                  <p className="font-display text-base font-semibold text-zinc-900 sm:text-lg">{f.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">{f.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
        {props.spatialHref ? (
          <div className="border-t border-vr-soft bg-gradient-to-r from-[color-mix(in_srgb,var(--accent)_4%,#f8fafc)] to-white/90 px-6 py-5 sm:px-8">
            <p className="text-sm text-zinc-700">
              <span className="font-semibold text-zinc-900">Go spatial</span> — walk the 3D lobby, halls, and portals.{' '}
              <Link
                href={props.spatialHref}
                className="font-bold text-[var(--accent)] underline decoration-[var(--accent)]/30 underline-offset-4 hover:decoration-[var(--accent)]"
              >
                Open spatial venue
              </Link>
            </p>
          </div>
        ) : null}
      </Card>
    </section>
  );
}
