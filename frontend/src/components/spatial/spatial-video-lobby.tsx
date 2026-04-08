'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { mergeEducationFairLobbyPlaceholders } from './premium-lobby/education-fair-lobby-config';
import type { HotspotPayload, SpatialSpace, SpatialVenuePayload } from './types';

/** Pre-rendered / ambient lobby loop (vFairs-style). Swap URL via env if needed. */
export const SPATIAL_LOBBY_VIDEO_URL =
  process.env.NEXT_PUBLIC_SPATIAL_LOBBY_VIDEO_URL?.trim() ||
  'https://quickdemo.vfairs.com/wp-content/uploads/2022/09/LB-46-vf_1.mp4';

const LOBBY_VIDEO_ZOOM_KEY = 'spatialVideoLobbyZoom';
const LOBBY_ZOOM_MIN = 0.78;
const LOBBY_ZOOM_MAX = 1.35;
/** 1 = full-bleed cover; below 1 zooms out (letterbox); above 1 crops in. */
const LOBBY_ZOOM_DEFAULT = 1;
const LOBBY_ZOOM_STEP = 0.06;

function clampLobbyZoom(n: number) {
  return Math.min(LOBBY_ZOOM_MAX, Math.max(LOBBY_ZOOM_MIN, n));
}

function VideoZoomControl(props: {
  value: number;
  onChange: (n: number) => void;
  expoverse: boolean;
  className?: string;
}) {
  const { value, onChange, expoverse: ev, className } = props;
  const bump = (d: number) => onChange(clampLobbyZoom(value + d));
  return (
    <div
      className={cn(
        'flex items-center gap-1.5 rounded-xl border px-2 py-1.5 shadow-xl backdrop-blur-md',
        ev ? 'border-[var(--ev-border)] bg-[rgba(7,9,15,0.78)]' : 'border-white/20 bg-slate-950/70',
        className
      )}
      role="group"
      aria-label="Lobby video zoom"
    >
      <span className={cn('hidden text-[9px] font-bold uppercase tracking-wider sm:inline', ev ? 'text-[var(--ev-muted)]' : 'text-white/65')}>
        Zoom
      </span>
      <button
        type="button"
        aria-label="Zoom out"
        onClick={() => bump(-LOBBY_ZOOM_STEP)}
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-bold transition hover:bg-white/10',
          ev ? 'text-[var(--ev-text)]' : 'text-white'
        )}
      >
        −
      </button>
      <input
        type="range"
        min={LOBBY_ZOOM_MIN}
        max={LOBBY_ZOOM_MAX}
        step={0.02}
        value={value}
        onChange={(e) => onChange(clampLobbyZoom(Number(e.target.value)))}
        className={cn(
          'h-1.5 w-[72px] cursor-pointer appearance-none rounded-full sm:w-[88px]',
          ev ? 'accent-[var(--ev-accent)]' : 'accent-cyan-400'
        )}
        aria-valuemin={LOBBY_ZOOM_MIN}
        aria-valuemax={LOBBY_ZOOM_MAX}
        aria-valuenow={value}
      />
      <button
        type="button"
        aria-label="Zoom in"
        onClick={() => bump(LOBBY_ZOOM_STEP)}
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-bold transition hover:bg-white/10',
          ev ? 'text-[var(--ev-text)]' : 'text-white'
        )}
      >
        +
      </button>
    </div>
  );
}

type Props = {
  tenantSlug: string;
  eventSlug: string;
  data: SpatialVenuePayload;
  onEnterSpace: (s: SpatialSpace) => void;
  onOpen: (h: HotspotPayload) => void;
  expoverse?: boolean;
  /** Desktop: full-bleed video + absolute hotspots. Mobile: video strip + stacked actions. */
  variant?: 'desktop' | 'mobile';
};

function pillClass(ev: boolean, extra?: string) {
  return cn(
    'rounded-xl border px-4 py-2.5 text-center text-[11px] font-bold uppercase tracking-[0.12em] shadow-lg backdrop-blur-md transition hover:scale-[1.02] active:scale-[0.98] sm:text-xs sm:tracking-[0.14em]',
    ev
      ? 'border-white/20 bg-[rgba(7,9,15,0.72)] text-[var(--ev-text)] hover:border-[var(--ev-accent)] hover:bg-[rgba(15,23,42,0.88)]'
      : 'border-white/30 bg-slate-950/65 text-white hover:border-cyan-300/50 hover:bg-slate-950/80',
    extra
  );
}

function posterClass(ev: boolean) {
  return cn(
    'flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 px-2 py-3 text-center shadow-xl backdrop-blur-md transition hover:brightness-110 sm:py-4',
    ev
      ? 'border-[var(--ev-accent)]/40 bg-[rgba(7,9,15,0.78)] text-[var(--ev-text)] hover:border-[var(--ev-accent)]'
      : 'border-white/25 bg-slate-950/70 text-white hover:border-cyan-300/60'
  );
}

export function SpatialVideoLobby(props: Props) {
  const { tenantSlug, eventSlug, data, onEnterSpace, onOpen, expoverse: ev = false } = props;
  const variant = props.variant ?? 'desktop';
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoErr, setVideoErr] = useState(false);
  const [videoZoom, setVideoZoom] = useState(LOBBY_ZOOM_DEFAULT);
  const ph = mergeEducationFairLobbyPlaceholders(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(LOBBY_VIDEO_ZOOM_KEY);
      if (!raw) return;
      const n = Number(raw);
      if (Number.isFinite(n)) setVideoZoom(clampLobbyZoom(n));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(LOBBY_VIDEO_ZOOM_KEY, String(videoZoom));
    } catch {
      /* ignore */
    }
  }, [videoZoom]);

  const brochure = useCallback(() => {
    onOpen({
      id: 'nav-brochure',
      kind: 'nav',
      title: 'Download brochure',
      body: 'Use the programme for session PDFs and organiser materials, or contact your host for a full event pack.',
      detailHref: `/t/${tenantSlug}/e/${eventSlug}/schedule`,
    });
  }, [eventSlug, onOpen, tenantSlug]);

  const sponsorHit = useCallback(
    (which: 1 | 2) => {
      onOpen({
        id: which === 1 ? 'sponsor-poster-1' : 'sponsor-poster-2',
        kind: 'nav',
        title: which === 1 ? ph.sponsorBoard1 : ph.sponsorBoard2,
        body: 'Sponsor placement — connect your CRM or swap this tile for a partner microsite in production.',
      });
    },
    [onOpen, ph.sponsorBoard1, ph.sponsorBoard2]
  );

  const retryVideo = () => {
    setVideoErr(false);
    void videoRef.current?.play().catch(() => setVideoErr(true));
  };

  const videoStyle = {
    transform: `scale(${videoZoom})`,
    transformOrigin: 'center center' as const,
  };

  const videoNode =
    variant === 'desktop' ? (
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full min-h-full min-w-full object-cover transition-transform duration-200 ease-out"
        style={{ ...videoStyle, objectPosition: '50% 45%' }}
        src={SPATIAL_LOBBY_VIDEO_URL}
        autoPlay
        loop
        muted
        playsInline
        controls={false}
        onError={() => setVideoErr(true)}
      />
    ) : (
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 ease-out"
        style={{ ...videoStyle, objectPosition: '50% 45%' }}
        src={SPATIAL_LOBBY_VIDEO_URL}
        autoPlay
        loop
        muted
        playsInline
        controls={false}
        onError={() => setVideoErr(true)}
      />
    );

  if (variant === 'mobile') {
    return (
      <div
        className={cn(
          'mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col gap-4 overflow-y-auto px-4 pb-8 pt-2 sm:max-w-2xl',
          ev && 'text-[var(--ev-text)]'
        )}
      >
        <div className="relative overflow-hidden rounded-2xl border border-white/10 shadow-xl">
          <div className="relative aspect-video w-full min-h-[180px] bg-black sm:min-h-[200px]">
            {videoNode}
          </div>
          <VideoZoomControl
            value={videoZoom}
            onChange={setVideoZoom}
            expoverse={ev}
            className="pointer-events-auto absolute right-2 top-2 z-10 sm:right-3 sm:top-3"
          />
          {videoErr ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/90 p-4 text-center text-xs text-white">
              <p>Video could not load (network or CORS).</p>
              <button type="button" onClick={retryVideo} className="rounded-lg bg-white/15 px-3 py-1.5 text-[11px] font-semibold">
                Retry
              </button>
            </div>
          ) : null}
        </div>
        <p className={cn('text-center text-[11px]', ev ? 'text-[var(--ev-muted)]' : 'text-slate-500')}>
          Tap an action below. Use the top bar to switch halls.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button type="button" className={pillClass(ev)} onClick={() => onEnterSpace('booths')}>
            Enter exhibit hall
          </button>
          <button type="button" className={pillClass(ev)} onClick={() => onEnterSpace('seminar')}>
            Join webinar
          </button>
          <button type="button" className={pillClass(ev)} onClick={() => onEnterSpace('counselling')}>
            Talk to counsellor
          </button>
          <button type="button" className={pillClass(ev)} onClick={brochure}>
            Download brochure
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={posterClass(ev)} onClick={() => sponsorHit(1)}>
            <span className="text-[9px] font-bold uppercase tracking-wider opacity-80">Sponsor</span>
            <span className="mt-1 line-clamp-2 text-[11px] font-semibold leading-tight">{ph.sponsorBoard1}</span>
          </button>
          <button type="button" className={posterClass(ev)} onClick={() => sponsorHit(2)}>
            <span className="text-[9px] font-bold uppercase tracking-wider opacity-80">Sponsor</span>
            <span className="mt-1 line-clamp-2 text-[11px] font-semibold leading-tight">{ph.sponsorBoard2}</span>
          </button>
        </div>
        <div
          className={cn(
            'flex items-center justify-center gap-3 rounded-xl border p-4',
            ev ? 'border-[var(--ev-border)] bg-[var(--ev-surface)]' : 'border-slate-200 bg-white/90'
          )}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">Organizer</span>
          {data.tenant.logo_url?.trim() ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.tenant.logo_url.trim()} alt="" className="max-h-10 max-w-[160px] object-contain" />
          ) : (
            <span className={cn('text-sm font-semibold', ev ? 'text-[var(--ev-text)]' : 'text-slate-800')}>
              {ph.organizerLogo}
            </span>
          )}
        </div>
      </div>
    );
  }

  /* Desktop: full-bleed video in stage; overlays in safe rails so they do not stack on each other. */
  const sponsorTileClass = cn(
    posterClass(ev),
    'pointer-events-auto z-20 flex h-[min(28vh,220px)] w-[min(22vw,200px)] min-h-[120px] min-w-[104px] sm:h-[min(30vh,240px)]'
  );

  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden bg-black">
      <div className="absolute inset-0 overflow-hidden">{videoNode}</div>
      {videoErr ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-950/92 p-6 text-center">
          <p className="max-w-sm text-sm text-white/90">The lobby video could not be played from this origin.</p>
          <button
            type="button"
            onClick={retryVideo}
            className="rounded-lg bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25"
          >
            Retry playback
          </button>
        </div>
      ) : (
        <>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/30" />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[min(28%,320px)] bg-gradient-to-r from-black/35 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-[min(28%,320px)] bg-gradient-to-l from-black/35 to-transparent" />

          {/* Organizer — top centre (clear of side rails) */}
          <button
            type="button"
            onClick={() =>
              onOpen({
                id: 'organizer-logo-hit',
                kind: 'nav',
                title: data.tenant.name,
                body: `${data.event.title} — hosted by ${data.tenant.name}.`,
              })
            }
            className={cn(
              'absolute left-1/2 top-[max(12px,4%)] z-20 flex max-w-[min(92vw,520px)] -translate-x-1/2 items-center gap-2 rounded-xl border px-3 py-2 shadow-xl backdrop-blur-md pointer-events-auto transition hover:scale-[1.02] sm:px-4 sm:top-[5%]',
              ev
                ? 'border-[var(--ev-border)] bg-[rgba(7,9,15,0.75)]'
                : 'border-white/20 bg-slate-950/60'
            )}
          >
            <span className={cn('hidden text-[9px] font-bold uppercase tracking-[0.2em] sm:inline', ev ? 'text-[var(--ev-muted)]' : 'text-white/70')}>
              Organizer
            </span>
            {data.tenant.logo_url?.trim() ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.tenant.logo_url.trim()} alt="" className="h-8 max-w-[140px] object-contain sm:h-9 sm:max-w-[180px]" />
            ) : (
              <span className={cn('max-w-[200px] truncate text-xs font-bold', ev ? 'text-[var(--ev-text)]' : 'text-white')}>
                {ph.organizerLogo}
              </span>
            )}
          </button>

          {/* Left sponsor — aligned with right rail */}
          <button type="button" onClick={() => sponsorHit(1)} className={cn(sponsorTileClass, 'absolute left-[max(12px,2.5%)] top-[max(96px,14%)] sm:left-[max(16px,3%)] sm:top-[max(104px,13%)]')}>
            <span className="text-[9px] font-bold uppercase tracking-widest opacity-75">Sponsor</span>
            <span className="mt-2 line-clamp-3 text-[10px] font-semibold leading-snug sm:text-[11px]">{ph.sponsorBoard1}</span>
          </button>

          {/* Right rail: zoom + sponsor (no overlap) */}
          <div className="pointer-events-none absolute right-[max(12px,2.5%)] top-[max(12px,4%)] z-30 flex flex-col items-end gap-3 sm:right-[max(16px,3%)] sm:top-[5%] sm:gap-4">
            <VideoZoomControl value={videoZoom} onChange={setVideoZoom} expoverse={ev} className="pointer-events-auto shrink-0" />
            <button type="button" onClick={() => sponsorHit(2)} className={cn(sponsorTileClass, 'pointer-events-auto')}>
              <span className="text-[9px] font-bold uppercase tracking-widest opacity-75">Sponsor</span>
              <span className="mt-2 line-clamp-3 text-[10px] font-semibold leading-snug sm:text-[11px]">{ph.sponsorBoard2}</span>
            </button>
          </div>

          {/* Primary CTAs — lower third, safe area */}
          <div className="absolute bottom-[max(12px,5%)] left-1/2 z-20 flex w-[min(96%,720px)] max-w-[calc(100vw-24px)] -translate-x-1/2 flex-col gap-2 pb-[env(safe-area-inset-bottom,0px)] sm:bottom-[max(16px,6%)] sm:gap-2.5">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              <button type="button" className={pillClass(ev)} onClick={() => onEnterSpace('booths')}>
                Enter exhibit hall
              </button>
              <button type="button" className={pillClass(ev)} onClick={() => onEnterSpace('seminar')}>
                Join webinar
              </button>
              <button type="button" className={pillClass(ev)} onClick={() => onEnterSpace('counselling')}>
                Talk to counsellor
              </button>
              <button type="button" className={pillClass(ev)} onClick={brochure}>
                Download brochure
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
