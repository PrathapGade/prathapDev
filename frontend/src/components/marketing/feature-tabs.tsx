'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';

const FEATURES = [
  {
    id: 'registration',
    label: 'Registration',
    title: 'Registration that matches your programme',
    description:
      'Collect attendee details, manage statuses, and keep a single source of truth for who is attending — without juggling spreadsheets.',
    bullets: ['Custom forms and fields', 'Status tracking', 'Tenant-scoped data'],
  },
  {
    id: 'venue',
    label: 'Virtual venue',
    title: 'Zones, booths, and spatial layouts',
    description:
      'Structure your event into zones and booths so visitors can browse exhibitors, resources, and calls-to-action in an orderly way.',
    bullets: ['Configurable zones', 'Booth pages and assets', 'Spatial demo experiences'],
  },
  {
    id: 'live',
    label: 'Live sessions',
    title: 'In-browser video and chat',
    description:
      'Run webinars and counselling-style sessions with live video where your product supports it, so attendees stay inside one experience.',
    bullets: ['Session scheduling', 'Room and webinar flows', 'Integrated join actions'],
  },
  {
    id: 'leads',
    label: 'Lead capture',
    title: 'Forms and follow-up ready data',
    description:
      'Capture interest at booths and touchpoints, then export or integrate using your existing workflows.',
    bullets: ['Lead forms', 'Callbacks and handoffs', 'Basic analytics hooks'],
  },
  {
    id: 'ops',
    label: 'Operations',
    title: 'Manager console for your team',
    description:
      'A dedicated console for event staff to update content, monitor registrations, and adjust configuration as the event evolves.',
    bullets: ['Event dashboard', 'Content and FAQ management', 'Role-aware access'],
  },
] as const;

type FeatureId = (typeof FEATURES)[number]['id'];

export function FeatureTabs() {
  const [active, setActive] = useState<FeatureId>('registration');
  const current = FEATURES.find((f) => f.id === active)!;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div
        className="flex gap-1 overflow-x-auto border-b border-zinc-200 px-2 py-2 sm:px-4"
        role="tablist"
        aria-label="Platform capabilities"
      >
        {FEATURES.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={active === f.id}
            onClick={() => setActive(f.id)}
            className={cn(
              'shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm',
              active === f.id
                ? 'bg-[var(--primary)] text-white shadow-sm shadow-zinc-950/15'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="p-6 sm:p-8" role="tabpanel">
        <h3 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">{current.title}</h3>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base">{current.description}</p>
        <ul className="mt-6 grid gap-2 sm:grid-cols-3">
          {current.bullets.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-zinc-700">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
