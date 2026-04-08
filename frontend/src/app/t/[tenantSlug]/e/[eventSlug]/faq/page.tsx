import { notFound } from 'next/navigation';
import { PublicShell } from '@/components/layout/public-shell';
import { Card } from '@/components/ui/card';
import { VenueSpatialPageHeader } from '@/components/event/venue-section-heading';
import { serverFetch } from '@/lib/server-api';
import { themeFromTenant } from '@/lib/tenant-theme';

type Faq = { id: number; category: string | null; question: string; answer: string };

export default async function FaqPage({ params }: { params: Promise<{ tenantSlug: string; eventSlug: string }> }) {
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
  let faqs: Faq[];
  try {
    const b = await serverFetch<{ tenant: typeof tenant; event: { registration_required?: number | boolean } }>(
      `/public/tenant/${tenantSlug}/events/${eventSlug}`
    );
    tenant = b.tenant;
    regRequired = Boolean(b.event.registration_required);
    faqs = await serverFetch<Faq[]>(`/public/tenant/${tenantSlug}/events/${eventSlug}/faqs`);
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
      <div className="mx-auto max-w-3xl space-y-10 px-4 pb-24 pt-8 sm:px-6 sm:pt-10 md:pb-20">
        <VenueSpatialPageHeader
          sectorLabel="Knowledge base"
          title="FAQs"
          description="Listed under Help in the bar — same place for support."
          back={{ label: 'Help hub', href: `/t/${tenantSlug}/e/${eventSlug}/help` }}
        />
        <div className="space-y-4">
          {faqs.map((f) => (
            <Card key={f.id} variant="spatial" className="p-6 sm:p-7">
              {f.category ? (
                <p className="vr-hud-pill w-fit text-[9px] text-cyan-950/75">{f.category}</p>
              ) : null}
              <h2 className={`font-semibold text-zinc-950 ${f.category ? 'mt-2' : ''} text-lg`}>{f.question}</h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-700">{f.answer}</p>
            </Card>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
