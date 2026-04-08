'use client';

import Link from 'next/link';
import { cn } from '@/lib/cn';

type NavKey = 'lobby' | 'schedule' | 'help';

function IconVenue({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 3L4 9v12h16V9l-8-6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9 21V12h6v9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconCalendar({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconHelp({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9.5 9.5a2.5 2.5 0 115 0c0 2-2.5 1.5-2.5 4M12 17h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function EventMobileDock(props: { eventBasePath: string; active: NavKey | null | undefined }) {
  const { eventBasePath, active } = props;
  const item = (key: NavKey, href: string, label: string, Icon: typeof IconVenue) => (
    <Link
      href={href}
      className={cn(
        'flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-2 transition-all duration-200',
        active === key
          ? 'text-[var(--accent)] shadow-[0_0_20px_-6px_color-mix(in_srgb,var(--accent)_55%,transparent)]'
          : 'text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200'
      )}
    >
      <span
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-xl transition-colors',
          active === key ? 'bg-white/[0.1] ring-1 ring-[var(--accent)]/40' : 'bg-transparent'
        )}
      >
        <Icon className="h-6 w-6 shrink-0" />
      </span>
      <span className="max-w-[4.5rem] truncate text-center text-[10px] font-bold uppercase tracking-wide">{label}</span>
    </Link>
  );

  return (
    <nav
      className="vr-dock fixed bottom-0 left-0 right-0 z-50 border-t border-white/[0.08] bg-gradient-to-t from-zinc-950 via-zinc-950/98 to-zinc-950/90 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-12px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl md:hidden"
      aria-label="Event navigation"
    >
      <div className="mx-auto flex max-w-lg">
        {item('lobby', `${eventBasePath}/lobby`, 'Venue', IconVenue)}
        {item('schedule', `${eventBasePath}/schedule`, 'Program', IconCalendar)}
        {item('help', `${eventBasePath}/help`, 'Help', IconHelp)}
      </div>
    </nav>
  );
}
