'use client';

import type { ReactNode } from 'react';

/** Shared HTML chrome for in-scene VR-style labels — consistent with header typography tokens. */
export function LobbyVrFloatingLabel(props: {
  children: ReactNode;
  className?: string;
  /** Stronger border / glow for primary destinations */
  emphasis?: boolean;
  /** Allow wrapped / stacked lines (e.g. title + subtitle) */
  multiline?: boolean;
}) {
  const { children, className = '', emphasis, multiline } = props;
  return (
    <div
      className={[
        'pointer-events-none select-none rounded-lg border px-3 py-1.5 text-center font-ev-sans text-[8px] font-bold uppercase tracking-[0.22em] shadow-lg backdrop-blur-md sm:text-[9px]',
        multiline ? '' : 'whitespace-nowrap',
        emphasis
          ? 'border-amber-300/50 bg-gradient-to-b from-amber-50/98 to-white/95 text-amber-950 shadow-[0_4px_24px_rgba(251,191,36,0.2),0_0_1px_rgba(0,0,0,0.08)]'
          : 'border-white/30 bg-white/96 text-slate-800 shadow-[0_4px_20px_rgba(15,23,42,0.12),0_0_1px_rgba(255,255,255,0.5)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}

export function LobbyVrPortalChip(props: { children: ReactNode; active?: boolean }) {
  const { children, active } = props;
  return (
    <div
      className={[
        'pointer-events-none select-none rounded-lg border px-3.5 py-2 font-ev-sans text-[8px] font-bold uppercase tracking-[0.22em] shadow-md backdrop-blur-md sm:min-w-[9rem] sm:text-[9px]',
        active
          ? 'border-cyan-300/60 bg-cyan-50/98 text-cyan-950 shadow-[0_0_20px_rgba(34,211,238,0.25)] ring-2 ring-cyan-400/35'
          : 'border-slate-600/60 bg-slate-950/88 text-slate-100 shadow-[0_4px_16px_rgba(0,0,0,0.35)]',
      ].join(' ')}
    >
      {children}
    </div>
  );
}

/** Two-line region marker (counselling, booths, etc.) */
export function LobbyVrStackedLabel(props: { title: string; subtitle: string; variant?: 'sky' | 'slate' }) {
  const { title, subtitle, variant = 'sky' } = props;
  const shell =
    variant === 'sky'
      ? 'border-sky-300/45 bg-gradient-to-b from-white/98 to-sky-50/90 text-slate-900 shadow-[0_6px_28px_rgba(14,165,233,0.12)]'
      : 'border-slate-300/50 bg-white/96 text-slate-900 shadow-[0_6px_24px_rgba(15,23,42,0.1)]';
  return (
    <div
      className={`pointer-events-none select-none rounded-lg border px-3 py-2 text-center shadow-lg backdrop-blur-md ${shell}`}
    >
      <p className="font-ev-display text-[8px] font-bold uppercase tracking-[0.26em] sm:text-[9px]">{title}</p>
      <p className="mt-1 font-ev-sans text-[7px] font-semibold uppercase tracking-[0.14em] text-slate-500 sm:text-[8px]">
        {subtitle}
      </p>
    </div>
  );
}

/** Booth / university row badge */
export function LobbyVrBoothBadge(props: { zone: string; name: string }) {
  return (
    <div className="pointer-events-none w-[min(132px,38vw)] select-none rounded-lg border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/95 px-2.5 py-2 text-center shadow-[0_8px_24px_rgba(15,23,42,0.12)] backdrop-blur-sm">
      <p className="font-ev-display text-[6px] font-bold uppercase tracking-[0.22em] text-slate-400 sm:text-[7px]">{props.zone}</p>
      <p className="mt-1 font-ev-sans text-[9px] font-bold uppercase tracking-[0.08em] text-slate-800 sm:text-[10px]">{props.name}</p>
    </div>
  );
}
