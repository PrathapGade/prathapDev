import { notFound } from 'next/navigation';
import { PublicShell } from '@/components/layout/public-shell';
import { Card } from '@/components/ui/card';
import { serverFetch } from '@/lib/server-api';
import { themeFromTenant } from '@/lib/tenant-theme';
import { RegisterForm } from './register-form';

export default async function RegisterPage({ params }: { params: Promise<{ tenantSlug: string; eventSlug: string }> }) {
  const { tenantSlug, eventSlug } = await params;
  let bundle: {
    tenant: {
      name: string;
      slug: string;
      support_email: string | null;
      primary_color?: string | null;
      accent_color?: string | null;
      secondary_color?: string | null;
    };
    event: { id: number; slug: string; title: string };
  };
  try {
    bundle = await serverFetch(`/public/tenant/${tenantSlug}/events/${eventSlug}`);
  } catch {
    notFound();
  }

  return (
    <PublicShell
      tenantName={bundle.tenant.name}
      tenantSlug={bundle.tenant.slug}
      eventSlug={bundle.event.slug}
      supportEmail={bundle.tenant.support_email}
      tenantTheme={themeFromTenant(bundle.tenant)}
      activeEventNav={null}
    >
      <div className="mx-auto max-w-xl space-y-8 px-4 pb-24 pt-8 sm:px-6 sm:pt-10 md:pb-20">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Registration</p>
          <h1 className="font-serif text-3xl font-semibold text-zinc-950 sm:text-4xl">Register</h1>
          <p className="text-sm text-zinc-600">{bundle.event.title}</p>
        </div>
        <Card variant="raised">
          <RegisterForm eventId={bundle.event.id} tenantSlug={tenantSlug} eventSlug={eventSlug} />
        </Card>
      </div>
    </PublicShell>
  );
}
