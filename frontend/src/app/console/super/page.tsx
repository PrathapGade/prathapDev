import Link from 'next/link';
import { Card } from '@/components/ui/card';

export default function SuperConsolePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-zinc-950">Platform console</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Super admin operations (tenants, platform analytics, audit logs) are available via the API. This UI is a clean placeholder for enterprise
          expansion.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm font-semibold text-zinc-900">Tenants</p>
          <p className="mt-2 text-sm text-zinc-600">GET/POST `/api/v1/admin/tenants`</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-semibold text-zinc-900">Audit</p>
          <p className="mt-2 text-sm text-zinc-600">GET `/api/v1/admin/audit-logs`</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-semibold text-zinc-900">Analytics</p>
          <p className="mt-2 text-sm text-zinc-600">GET `/api/v1/admin/platform-analytics`</p>
        </Card>
      </div>
      <Link className="text-sm text-zinc-700 underline-offset-4 hover:underline" href="/auth/login">
        Back to sign in
      </Link>
    </div>
  );
}
