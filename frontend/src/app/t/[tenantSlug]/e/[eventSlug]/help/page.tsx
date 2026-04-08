import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicShell } from '@/components/layout/public-shell';
import { Card } from '@/components/ui/card';
import { VenueSpatialPageHeader } from '@/components/event/venue-section-heading';
import { serverFetch } from '@/lib/server-api';
import { themeFromTenant } from '@/lib/tenant-theme';

export default async function HelpPage({ params }: { params: Promise<{ tenantSlug: string; eventSlug: string }> }) {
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
  try {
    const b = await serverFetch<{ tenant: typeof tenant; event: { registration_required?: number | boolean } }>(
      `/public/tenant/${tenantSlug}/events/${eventSlug}`
    );
    tenant = b.tenant;
    regRequired = Boolean(b.event.registration_required);
  } catch {
    notFound();
  }

  return (
    <PublicShell
      tenantName={tenant.name}
      tenantSlug={tenant.slug}
      eventSlug={eventSlug}
      supportEmail={tenant.support_email}
      tenantTheme={themeFromTenant(tenant)}
      registerHref={regRequired ? `/t/${tenantSlug}/e/${eventSlug}/register` : undefined}
      activeEventNav="help"
    >
      <div className="mx-auto max-w-3xl space-y-8 px-4 pb-24 pt-8 sm:px-6 sm:pt-10 md:pb-20">
        <VenueSpatialPageHeader
          sectorLabel="Support HUD"
          title="Help"
          description="Everything in one place — jump back into the VR venue or read FAQs below."
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href={`/t/${tenantSlug}/e/${eventSlug}/lobby`}
            className="rounded-2xl border border-cyan-500/20 bg-white/75 p-5 font-semibold text-zinc-900 shadow-vr-panel backdrop-blur-md transition hover:border-cyan-400/35 hover:text-[var(--accent)]"
          >
            ◂ Venue lobby
          </Link>
          <Link
            href={`/t/${tenantSlug}/e/${eventSlug}/schedule`}
            className="rounded-2xl border border-cyan-500/20 bg-white/75 p-5 font-semibold text-zinc-900 shadow-vr-panel backdrop-blur-md transition hover:border-cyan-400/35 hover:text-[var(--accent)]"
          >
            Program schedule →
          </Link>
          <Link
            href={`/t/${tenantSlug}/e/${eventSlug}/faq`}
            className="rounded-2xl border border-cyan-500/20 bg-white/75 p-5 font-semibold text-zinc-900 shadow-vr-panel backdrop-blur-md transition hover:border-cyan-400/35 hover:text-[var(--accent)] sm:col-span-2"
          >
            Browse all FAQs →
          </Link>
        </div>
        <Card variant="spatial" className="p-8">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-900/75">Contact</h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-700">
            For platform issues, email{' '}
            {tenant.support_email ? (
              <a
                className="font-semibold text-[var(--accent)] underline decoration-[var(--accent)]/25 underline-offset-4 hover:decoration-[var(--accent)]"
                href={`mailto:${tenant.support_email}`}
              >
                {tenant.support_email}
              </a>
            ) : (
              'the organizer'
            )}
            . For product questions, visit a lender booth or counsellor room inside the venue.
          </p>
        </Card>
      </div>
    </PublicShell>
  );
}
