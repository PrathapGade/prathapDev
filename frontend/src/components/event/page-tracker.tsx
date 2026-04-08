'use client';

import { useEffect } from 'react';
import { apiFetch } from '@/lib/api';
import { getOrCreateSessionId } from '@/lib/session-id';
import { useAuthStore } from '@/store/auth-store';

export function PageTracker(props: {
  tenantId: number;
  eventId?: number | null;
  pageType: string;
  pageRefId?: number | null;
}) {
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (cancelled) return;
        await apiFetch('/tracking/page-view', {
          method: 'POST',
          body: JSON.stringify({
            tenantId: props.tenantId,
            eventId: props.eventId ?? null,
            sessionIdentifier: getOrCreateSessionId(),
            pageType: props.pageType,
            pageRefId: props.pageRefId ?? null,
            url: typeof window !== 'undefined' ? window.location.href : null,
            referrer: typeof document !== 'undefined' ? document.referrer || null : null,
          }),
          accessToken,
        });
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accessToken, props.eventId, props.pageRefId, props.pageType, props.tenantId]);

  return null;
}
