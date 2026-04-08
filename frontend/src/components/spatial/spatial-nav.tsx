'use client';

import { cn } from '@/lib/cn';
import type { SpatialSpace } from './types';

const ITEMS: { id: SpatialSpace; label: string }[] = [
  { id: 'lobby', label: 'Main hall' },
  { id: 'seminar', label: 'Webinar hall' },
  { id: 'booths', label: 'Exhibit hall' },
  { id: 'counselling', label: 'Counselling' },
];

export function SpatialNav(props: {
  active: SpatialSpace;
  onChange: (s: SpatialSpace) => void;
  className?: string;
  /** ExpoVerse-style dark pill nav (spatial route). */
  expoverse?: boolean;
}) {
  const ev = props.expoverse;
  return (
    <nav
      className={cn(
        'flex flex-wrap items-center gap-1 p-1',
        ev
          ? 'rounded-full border border-white/10 bg-[rgba(7,9,15,0.65)] backdrop-blur-md'
          : 'rounded-full border border-slate-300/80 bg-white/80 shadow-sm backdrop-blur-md',
        props.className
      )}
      aria-label="Venue areas"
    >
      {ITEMS.map((it) => {
        const on = props.active === it.id;
        return (
          <button
            key={it.id}
            type="button"
            onClick={() => props.onChange(it.id)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
              ev
                ? on
                  ? 'bg-[var(--ev-accent)] text-[#120618] shadow-[0_0_14px_rgba(196,181,253,0.35)]'
                  : 'text-[var(--ev-muted)] hover:bg-white/5 hover:text-[var(--ev-text)]'
                : on
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            )}
          >
            {it.label}
          </button>
        );
      })}
    </nav>
  );
}
