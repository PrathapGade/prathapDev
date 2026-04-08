'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { Card } from '@/components/ui/card';

type EventRow = { id: number; title: string; slug: string; status: string; start_datetime: string };

export function EventsPanel() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const user = useAuthStore((s) => s.user);

  const q = useQuery({
    queryKey: ['tenant-events', activeTenantId],
    enabled: Boolean(accessToken && activeTenantId),
    queryFn: async () =>
      apiFetch<{ items: EventRow[] }>('/events?page=1&pageSize=50', {
        accessToken: accessToken!,
        tenantId: activeTenantId!,
      }),
  });

  if (!accessToken || !user) {
    return <p className="text-sm text-zinc-600">Please sign in.</p>;
  }

  if (user.isSuperAdmin && !activeTenantId) {
    return <p className="text-sm text-zinc-600">Select a tenant using X-Tenant-Id in API clients, or set an active tenant in a future UI control.</p>;
  }

  if (!activeTenantId) {
    return <p className="text-sm text-zinc-600">No tenant context on your account.</p>;
  }

  if (q.isLoading) return <p className="text-sm text-zinc-600">Loading events…</p>;
  if (q.isError) return <p className="text-sm text-red-700">Failed to load events.</p>;

  const items = q.data?.items ?? [];
  if (items.length === 0) {
    return (
      <Card className="rounded-lg border border-zinc-200 bg-white p-8 text-center shadow-none ring-0">
        <p className="text-sm text-zinc-600">No events yet. Create one from the API or seed the demo dataset.</p>
      </Card>
    );
  }

  return (
    <div className="grid gap-3">
      {items.map((e) => (
        <Card
          key={e.id}
          className="rounded-lg border border-zinc-200 bg-white p-4 shadow-none ring-0 transition-colors hover:border-zinc-300 sm:p-5"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-zinc-900">{e.title}</p>
              <p className="text-xs text-zinc-500">
                {e.slug} · {e.status} · {new Date(e.start_datetime).toLocaleString()}
              </p>
            </div>
            <Link
              className="text-sm font-medium text-[var(--primary)] underline-offset-4 hover:underline"
              href={`/console/t/events/${e.id}`}
            >
              Manage
            </Link>
          </div>
        </Card>
      ))}
    </div>
  );
}
