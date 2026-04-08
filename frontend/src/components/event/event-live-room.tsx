'use client';

import { LiveKitRoom, RoomAudioRenderer, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CounsellorBuiltInRoom } from '@/components/event/counsellor-built-in-room';
import { ApiError, apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { cn } from '@/lib/cn';

export type LiveEntityKind = 'session' | 'room' | 'booth';

const DISPLAY_KEY = 'vep-live-display-name';

type TokenBundle = {
  token: string;
  serverUrl: string;
  roomName: string;
  pageTemplate?: string;
};

type LiveKitKind = 'session' | 'booth';

function EventLiveKitRoom(props: {
  tenantSlug: string;
  eventSlug: string;
  kind: LiveKitKind;
  entitySlug: string;
  backHref: string;
}) {
  const user = useAuthStore((s) => s.user);
  const [displayName, setDisplayName] = useState('');
  const [bundle, setBundle] = useState<TokenBundle | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [configError, setConfigError] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = window.localStorage.getItem(DISPLAY_KEY)?.trim();
    const fromAuth = user?.email?.split('@')[0]?.trim();
    const initial = stored || fromAuth || '';
    setDisplayName(initial);
  }, [user?.email]);

  const publicLivekitUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL?.trim() || null;

  const effectiveServerUrl = useMemo(() => {
    if (!bundle) return undefined;
    return publicLivekitUrl || bundle.serverUrl;
  }, [bundle, publicLivekitUrl]);

  const connect = useCallback(async () => {
    const name = displayName.trim() || 'Guest';
    setLoading(true);
    setFetchError(null);
    setConfigError(false);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(DISPLAY_KEY, name);
      }
      const q = new URLSearchParams({
        kind: props.kind,
        slug: props.entitySlug,
        displayName: name,
      });
      const data = await apiFetch<TokenBundle>(
        `/public/tenant/${props.tenantSlug}/events/${props.eventSlug}/live/token?${q.toString()}`
      );
      setBundle(data);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'LIVE_NOT_CONFIGURED') {
        setConfigError(true);
      } else if (e instanceof ApiError) {
        setFetchError(e.message);
      } else {
        setFetchError('Could not start live room.');
      }
      setBundle(null);
    } finally {
      setLoading(false);
    }
  }, [displayName, props.entitySlug, props.eventSlug, props.kind, props.tenantSlug]);

  if (configError) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="max-w-md text-sm text-zinc-300">
          In-platform video is not enabled on this server yet. Start LiveKit (for example{' '}
          <code className="rounded bg-white/10 px-1 py-0.5 text-xs text-cyan-200">docker compose up -d livekit</code>
          ) and set <code className="rounded bg-white/10 px-1 py-0.5 text-xs text-cyan-200">LIVEKIT_*</code> in{' '}
          <code className="rounded bg-white/10 px-1 py-0.5 text-xs text-cyan-200">backend/.env</code>.
        </p>
        <Link
          href={props.backHref}
          className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
        >
          Go back
        </Link>
      </div>
    );
  }

  const liveTemplate = bundle?.pageTemplate ?? 'classic';

  if (!bundle) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-6 px-6">
        <div className="w-full max-w-sm space-y-3 text-left">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">Display name</label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={80}
            placeholder="How you appear in the room"
            className="w-full rounded-lg border border-white/15 bg-zinc-900/80 px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-cyan-500/50 focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
          />
        </div>
        {fetchError ? <p className="max-w-md text-center text-sm text-amber-300">{fetchError}</p> : null}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => void connect()}
            className="rounded-lg bg-gradient-to-b from-cyan-400 to-sky-600 px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? 'Connecting…' : 'Join room'}
          </button>
          <Link
            href={props.backHref}
            className="text-sm font-medium text-zinc-400 underline-offset-4 hover:text-white hover:underline"
          >
            Cancel
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex h-full min-h-0 w-full flex-col bg-zinc-950',
        liveTemplate === 'stage' && 'ring-2 ring-inset ring-cyan-500/25',
        liveTemplate === 'minimal' && 'bg-black',
        liveTemplate === 'sidebar' && 'border-l-4 border-cyan-600/45'
      )}
      data-live-template={liveTemplate}
    >
      <LiveKitRoom
        serverUrl={effectiveServerUrl}
        token={bundle.token}
        connect
        audio
        video
        className="flex min-h-0 flex-1 flex-col"
        onDisconnected={() => setBundle(null)}
        onError={(err) => {
          setFetchError(err.message);
          setBundle(null);
        }}
      >
        <RoomAudioRenderer />
        <VideoConference className="min-h-0 flex-1" />
      </LiveKitRoom>
    </div>
  );
}

export function EventLiveRoom(props: {
  tenantSlug: string;
  eventSlug: string;
  kind: LiveEntityKind;
  entitySlug: string;
  backHref: string;
  /** Opened with ?as=counsellor or ?as=staff — pre-select counsellor (staff) mode on the gate. */
  joinAsCounsellor?: boolean;
}) {
  if (props.kind === 'room') {
    return (
      <CounsellorBuiltInRoom
        tenantSlug={props.tenantSlug}
        eventSlug={props.eventSlug}
        roomSlug={props.entitySlug}
        backHref={props.backHref}
        defaultJoinAsCounsellor={props.joinAsCounsellor ?? false}
      />
    );
  }

  return (
    <EventLiveKitRoom
      tenantSlug={props.tenantSlug}
      eventSlug={props.eventSlug}
      kind={props.kind}
      entitySlug={props.entitySlug}
      backHref={props.backHref}
    />
  );
}
