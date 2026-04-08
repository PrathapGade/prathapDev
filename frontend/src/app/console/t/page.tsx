import { EventsPanel } from './events-panel';

export default function TenantConsoleHome() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">Events</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">
          Manage programmes, zones, booths, registrations, and analytics for your organization.
        </p>
      </div>
      <EventsPanel />
    </div>
  );
}
