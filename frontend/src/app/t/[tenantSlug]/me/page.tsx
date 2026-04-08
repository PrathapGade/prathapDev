import Link from 'next/link';
import { PublicShell } from '@/components/layout/public-shell';
import { Card } from '@/components/ui/card';
import { serverFetch } from '@/lib/server-api';
import { parseTenantEventsResponse } from '@/lib/parse-tenant-events';
import { themeFromTenant } from '@/lib/tenant-theme';

export default async function MePage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  let tenant: {
    name: string;
    slug: string;
    support_email: string | null;
    primary_color?: string | null;
    accent_color?: string | null;
    secondary_color?: string | null;
  };
  try {
    const raw = await serverFetch<unknown>(`/public/tenant/${tenantSlug}/events`);
    const parsed = parseTenantEventsResponse(raw);
    if (!parsed || parsed.events.length === 0) throw new Error('empty');
    tenant = parsed.tenant;
  } catch {
    tenant = { name: tenantSlug, slug: tenantSlug, support_email: null };
  }

  return (
    <PublicShell
      tenantName={tenant.name}
      tenantSlug={tenant.slug}
      supportEmail={tenant.support_email}
      tenantTheme={themeFromTenant(tenant)}
    >
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <h1 className="font-serif text-3xl font-semibold text-zinc-950">My activity</h1>
        <Card className="p-6">
          <p className="text-sm text-zinc-700">
            Signed-in activity (bookmarks, registrations tied to your account) will appear here as you use the platform. This MVP page is a
            placeholder for a richer “My journey” experience.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="text-sm font-medium text-[var(--accent)] underline-offset-4 hover:underline" href={`/t/${tenant.slug}`}>
              Browse events
            </Link>
            <Link className="text-sm font-medium text-zinc-700 underline-offset-4 hover:underline" href="/auth/login">
              Sign in
            </Link>
          </div>
        </Card>
      </div>
    </PublicShell>
  );
}
