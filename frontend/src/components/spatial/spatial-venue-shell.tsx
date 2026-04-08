'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { tenantThemeVars, type TenantTheme } from '@/lib/tenant-theme';
import {
  hasSeenSpatialWelcome,
  readVisitorSilhouette,
  type VisitorSilhouette,
} from '@/lib/spatial-visitor-prefs';
import { useExpoverseSpatial } from './expoverse-spatial-context';
import { HotspotSidePanel } from './hotspot-side-panel';
import { MobileSpatialLayout } from './mobile-spatial-layout';
import { SpatialNav } from './spatial-nav';
import { SpatialWelcomeOverlay } from './spatial-welcome-overlay';
import { SpatialViewHud } from './spatial-view-hud';
import { SpatialVideoLobby } from './spatial-video-lobby';
import type { HotspotPayload, SpatialSpace, SpatialVenuePayload } from './types';

function venueLoadingFallback(ev: boolean) {
  return (
    <div
      className={cn(
        'flex h-full w-full min-h-0 items-center justify-center text-sm font-medium',
        ev ? 'bg-[#07090f] text-[var(--ev-muted)]' : 'bg-[#b9c9da] text-slate-600'
      )}
    >
      Preparing spatial view…
    </div>
  );
}

function VenueCanvasDynamicLoader() {
  return venueLoadingFallback(useExpoverseSpatial());
}

const VenueCanvas = dynamic(() => import('./venue-canvas').then((m) => m.VenueCanvas), {
  ssr: false,
  loading: VenueCanvasDynamicLoader,
});

export function SpatialVenueShell(props: {
  tenantSlug: string;
  eventSlug: string;
  data: SpatialVenuePayload;
  tenantTheme: TenantTheme | null;
}) {
  const [space, setSpace] = useState<SpatialSpace>('lobby');
  const [hotspot, setHotspot] = useState<HotspotPayload | null>(null);
  const [mobile, setMobile] = useState(false);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [visitorSilhouette, setVisitorSilhouette] = useState<VisitorSilhouette>('neutral');

  useEffect(() => {
    setShowWelcome(!hasSeenSpatialWelcome(props.tenantSlug, props.eventSlug));
    setVisitorSilhouette(readVisitorSilhouette(props.tenantSlug, props.eventSlug));
    setPrefsLoaded(true);
  }, [props.tenantSlug, props.eventSlug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setHotspot(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const apply = () => setMobile(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const onOpen = useCallback((h: HotspotPayload) => {
    setHotspot(h);
  }, []);

  const onEnterSpace = useCallback((s: SpatialSpace) => {
    setSpace(s);
    setHotspot(null);
  }, []);

  const onNav = useCallback((s: SpatialSpace) => {
    setSpace(s);
    setHotspot(null);
  }, []);

  const ev = useExpoverseSpatial();
  const themeStyle = tenantThemeVars(props.tenantTheme ?? undefined);

  return (
    <div
      className={cn(
        'tenant-themed spatial-venue-root flex h-dvh min-h-0 flex-col overflow-hidden',
        !ev && 'bg-[#d7e0ea] text-slate-900',
        ev && 'font-ev-sans'
      )}
      style={themeStyle}
    >
      <header
        className={cn(
          'z-30 shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5',
          ev
            ? 'border-b border-[var(--ev-border)] bg-gradient-to-b from-[rgba(7,9,15,0.96)] to-[rgba(7,9,15,0.82)] backdrop-blur-md'
            : 'border-b border-slate-300/60 bg-white/85 backdrop-blur-md'
        )}
      >
        <div className="min-w-0">
          <Link
            href={`/t/${props.tenantSlug}/e/${props.eventSlug}/lobby`}
            className={cn(
              'text-[10px] font-bold uppercase tracking-[0.18em]',
              ev
                ? 'font-ev-sans text-[var(--ev-muted)] hover:text-[var(--ev-accent)]'
                : 'font-mono text-cyan-800/75 hover:text-[var(--accent)]'
            )}
          >
            ◂ Classic venue
          </Link>
          <p
            className={cn(
              'mt-1 text-[9px] font-bold uppercase tracking-[0.2em]',
              ev ? 'text-[var(--ev-muted)]' : 'font-mono text-slate-400'
            )}
          >
            Virtual education & loan expo
          </p>
          <p
            className={cn(
              'mt-0.5 truncate text-lg font-semibold tracking-tight',
              ev ? 'font-ev-display text-[var(--ev-text)]' : 'font-serif text-slate-900'
            )}
          >
            {props.data.event.title}
          </p>
          <p className={cn('truncate text-xs', ev ? 'text-[var(--ev-muted)]' : 'text-slate-500')}>
            {props.data.tenant.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SpatialNav active={space} onChange={onNav} expoverse={ev} />
          <Link
            href={`/t/${props.tenantSlug}/e/${props.eventSlug}/schedule`}
            className={cn(
              'rounded-md px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] transition',
              ev
                ? 'border border-white/15 bg-[rgba(7,9,15,0.7)] text-[var(--ev-text)] backdrop-blur-md hover:border-[var(--ev-accent)] hover:text-[var(--ev-accent)]'
                : 'rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50'
            )}
          >
            Program
          </Link>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        {mobile ? (
          <div
            className={cn(
              'min-h-0 flex-1 overflow-y-auto pt-4',
              ev
                ? 'bg-[linear-gradient(180deg,#0d1117_0%,#07090f_100%)]'
                : 'bg-[linear-gradient(180deg,#e4ebf3_0%,#d7e0ea_100%)]'
            )}
          >
            {space === 'lobby' ? (
              <SpatialVideoLobby
                variant="mobile"
                tenantSlug={props.tenantSlug}
                eventSlug={props.eventSlug}
                data={props.data}
                onEnterSpace={onEnterSpace}
                onOpen={onOpen}
                expoverse={ev}
              />
            ) : (
              <MobileSpatialLayout
                space={space}
                data={props.data}
                tenantSlug={props.tenantSlug}
                eventSlug={props.eventSlug}
                selectedId={hotspot?.id ?? null}
                onOpen={onOpen}
                expoverse={ev}
              />
            )}
          </div>
        ) : (
          <div className="relative min-h-0 flex-1">
            <div className="absolute inset-0 min-h-0">
              {space === 'lobby' ? (
                <SpatialVideoLobby
                  tenantSlug={props.tenantSlug}
                  eventSlug={props.eventSlug}
                  data={props.data}
                  onEnterSpace={onEnterSpace}
                  onOpen={onOpen}
                  expoverse={ev}
                />
              ) : (
                <VenueCanvas
                  space={space}
                  data={props.data}
                  tenantSlug={props.tenantSlug}
                  eventSlug={props.eventSlug}
                  selectedId={hotspot?.id ?? null}
                  onOpen={onOpen}
                  onEnterSpace={onEnterSpace}
                  showVisitor={prefsLoaded && !showWelcome}
                  visitorSilhouette={visitorSilhouette}
                  darkVenue={ev}
                />
              )}
            </div>
            <SpatialViewHud space={space} mobile={false} expoverse={ev} />
          </div>
        )}
        {mobile ? (
          <p
            className={cn(
              'pointer-events-none shrink-0 px-4 py-2 text-center text-[11px]',
              ev ? 'text-[var(--ev-muted)]' : 'text-slate-500'
            )}
          >
            Tap exhibitor cards for booth media and in-platform live · use the top bar to move between halls
          </p>
        ) : null}
      </div>

      {prefsLoaded && showWelcome ? (
        <SpatialWelcomeOverlay
          tenantSlug={props.tenantSlug}
          eventSlug={props.eventSlug}
          eventTitle={props.data.event.title}
          tenantName={props.data.tenant.name}
          shortDescription={props.data.event.short_description}
          longDescription={props.data.event.long_description}
          bannerUrl={props.data.event.banner_url}
          expoverse={ev}
          onEnterVenue={(sil) => {
            setVisitorSilhouette(sil);
            setShowWelcome(false);
          }}
        />
      ) : null}

      <HotspotSidePanel
        tenantSlug={props.tenantSlug}
        eventSlug={props.eventSlug}
        hotspot={hotspot}
        onClose={() => setHotspot(null)}
        expoverse={ev}
      />
    </div>
  );
}
