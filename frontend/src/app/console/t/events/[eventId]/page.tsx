import Link from 'next/link';
import { Suspense } from 'react';
import { EventManagementDashboard } from './event-management-dashboard';

export default async function TenantEventConsolePage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return (
    <Suspense
      fallback={
        <div className="bg-white px-4 py-8 sm:px-6 sm:py-10">
          <div className="mx-auto max-w-6xl">
            <Link className="text-sm text-zinc-600 underline-offset-4 hover:underline" href="/console/t">
              ← Back to events
            </Link>
            <p className="mt-6 text-sm text-zinc-600">Loading console…</p>
          </div>
        </div>
      }
    >
      <div className="bg-white">
        <EventManagementDashboard eventId={eventId} />
      </div>
    </Suspense>
  );
}
