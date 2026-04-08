'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import { cn } from '@/lib/cn';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

type JoinType = 'PLATFORM_LIVE' | 'INFO_ONLY' | string;

const platformLinkClass = cn(
  'inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold tracking-tight transition-all',
  'bg-[var(--primary)] text-white shadow-sm shadow-zinc-950/10 hover:bg-[var(--primary-hover)] hover:shadow-md',
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] active:translate-y-px'
);

export function JoinActions(props: {
  tenantId: number;
  eventId: number;
  joinType: JoinType;
  joinInstructions?: string | null;
  startDatetime?: string | null;
  endDatetime?: string | null;
  targetType: 'BOOTH' | 'ROOM' | 'SESSION';
  targetId: number;
  tenantSlug: string;
  eventSlug: string;
  entitySlug: string;
}) {
  const accessToken = useAuthStore((s) => s.accessToken);

  const liveKind =
    props.targetType === 'BOOTH' ? 'booth' : props.targetType === 'ROOM' ? 'room' : 'session';
  const liveHref = `/t/${props.tenantSlug}/e/${props.eventSlug}/live/${liveKind}/${props.entitySlug}`;
  const liveCounsellorHref =
    props.targetType === 'ROOM' ? `${liveHref}?as=counsellor` : liveHref;

  const trackJoin = useCallback(async () => {
    try {
      await apiFetch('/tracking/join-click', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: props.tenantId,
          eventId: props.eventId,
          targetType: props.targetType,
          targetId: props.targetId,
          joinType: props.joinType,
          linkDomain: props.targetType === 'ROOM' ? 'platform.builtin' : 'platform.livekit',
        }),
        accessToken,
      });
    } catch {
      /* non-blocking */
    }
  }, [accessToken, props.tenantId, props.eventId, props.targetType, props.targetId, props.joinType]);

  if (props.joinType === 'INFO_ONLY') {
    return (
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-700">
        <p className="font-medium text-zinc-900">Information only</p>
        {props.joinInstructions ? <p className="mt-2 whitespace-pre-wrap">{props.joinInstructions}</p> : null}
      </div>
    );
  }

  const now = Date.now();
  const start = props.startDatetime ? new Date(props.startDatetime).getTime() : null;
  const end = props.endDatetime ? new Date(props.endDatetime).getTime() : null;
  const upcoming = start != null && !Number.isNaN(start) && now < start;
  const ended = end != null && !Number.isNaN(end) && now > end;

  if (ended) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        This session window has ended. For help, visit the support area or request a callback.
      </div>
    );
  }

  if (upcoming) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-700">
        <p className="font-medium text-zinc-900">Opens soon</p>
        <p className="mt-1">
          Available from{' '}
          <span className="font-medium">{props.startDatetime ? new Date(props.startDatetime).toLocaleString() : '—'}</span>
        </p>
        {props.joinInstructions ? <p className="mt-3 text-zinc-600">{props.joinInstructions}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Link href={liveHref} className={platformLinkClass} onClick={() => void trackJoin()}>
        Join in platform
      </Link>
      {props.targetType === 'ROOM' ? (
        <Link
          href={liveCounsellorHref}
          className="text-center text-sm font-medium text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline sm:text-left"
          onClick={() => void trackJoin()}
        >
          Open as counsellor (staff)
        </Link>
      ) : null}
      {props.joinInstructions ? <p className="text-sm text-zinc-600 sm:ml-2">{props.joinInstructions}</p> : null}
    </div>
  );
}
