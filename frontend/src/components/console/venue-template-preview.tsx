'use client';

import type { VenueTemplateKind } from '@/lib/venue-page-templates';
import { cn } from '@/lib/cn';

type Props = {
  kind: VenueTemplateKind;
  templateId: string;
  title: string;
  subtitle?: string | null;
  className?: string;
};

/** Scaled-down wireframe of public / live layouts for the tenant console. */
export function VenueTemplatePreview({ kind, templateId, title, subtitle, className }: Props) {
  const t = title.trim() || 'Sample title';
  const s = (subtitle ?? '').trim() || 'Supporting description line.';

  const liveBlock = (
    <div className="rounded border border-cyan-500/40 bg-cyan-950/40 p-2">
      <p className="font-mono text-[5px] font-bold uppercase tracking-wider text-cyan-300/90">Live</p>
      <div className="mt-1 h-6 rounded bg-zinc-800/90" />
    </div>
  );

  const storyBlock = (
    <div className="rounded border border-zinc-600/50 bg-zinc-900/50 p-2">
      <p className="font-mono text-[5px] font-bold uppercase text-zinc-500">Story</p>
      <div className="mt-1 space-y-0.5">
        <div className="h-1 w-full rounded bg-zinc-600/60" />
        <div className="h-1 w-[92%] rounded bg-zinc-600/40" />
      </div>
    </div>
  );

  if (kind === 'webinar') {
    return (
      <div
        className={cn(
          'relative overflow-hidden rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white shadow-inner',
          templateId === 'stage' && 'ring-2 ring-cyan-500/35',
          templateId === 'minimal' && 'border-zinc-800 bg-black',
          templateId === 'sidebar' && 'border-l-4 border-cyan-500/60 pl-2',
          className
        )}
      >
        <div className="mb-1 flex items-center justify-between gap-1">
          <div className="h-1.5 w-12 rounded bg-zinc-600" />
          <div className="h-1.5 w-6 rounded bg-zinc-700" />
        </div>
        <p className="line-clamp-2 text-[7px] font-semibold leading-tight text-white">{t}</p>
        <p className="mt-0.5 line-clamp-1 text-[5px] text-zinc-500">{s}</p>
        <div className={cn('mt-2 rounded bg-zinc-900', templateId === 'minimal' ? 'h-20' : 'h-16')}>
          <div className="flex h-full items-center justify-center text-[5px] text-zinc-600">Video</div>
        </div>
      </div>
    );
  }

  const heroTop =
    templateId === 'hero' || (kind === 'room' && templateId === 'warm') ? (
      <div
        className={cn(
          '-mx-0.5 -mt-0.5 mb-1.5 rounded-t-md bg-gradient-to-br px-2 py-2 text-white',
          kind === 'room' && templateId === 'warm'
            ? 'from-amber-900/90 to-zinc-900'
            : 'from-cyan-900 to-zinc-900'
        )}
      >
        <p className="font-mono text-[4px] uppercase tracking-widest text-white/70">
          {kind === 'booth' ? 'Booth' : 'Room'}
        </p>
        <p className="mt-0.5 text-[7px] font-semibold leading-tight">{t}</p>
        <p className="mt-0.5 line-clamp-2 text-[5px] text-white/80">{s}</p>
      </div>
    ) : null;

  const headerBlock =
    templateId !== 'hero' && !(kind === 'room' && templateId === 'warm') ? (
      <div className="mb-1.5 space-y-0.5">
        <div className="h-1 w-10 rounded bg-zinc-600" />
        <p className="text-[7px] font-semibold leading-tight text-zinc-200">{t}</p>
        <p className="line-clamp-2 text-[5px] text-zinc-500">{s}</p>
      </div>
    ) : null;

  if (templateId === 'split') {
    return (
      <div className={cn('rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white', className)}>
        {heroTop}
        {headerBlock}
        <div className="grid grid-cols-2 gap-1.5">
          {liveBlock}
          <div className="space-y-1">{storyBlock}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white',
        templateId === 'compact' && 'space-y-1',
        templateId !== 'compact' && 'space-y-1.5',
        className
      )}
    >
      {heroTop}
      {headerBlock}
      {liveBlock}
      {storyBlock}
    </div>
  );
}
