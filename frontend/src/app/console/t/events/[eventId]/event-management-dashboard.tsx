'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { VenueTemplatePreview } from '@/components/console/venue-template-preview';
import { VrTemplateReferencesStrip } from '@/components/console/vr-template-references-strip';
import { cn } from '@/lib/cn';
import {
  BOOTH_PAGE_TEMPLATES,
  getPageTemplateId,
  mergePageTemplateConfig,
  ROOM_PAGE_TEMPLATES,
  WEBINAR_PAGE_TEMPLATES,
  type VenueTemplateKind,
} from '@/lib/venue-page-templates';

const TAB_IDS = [
  'overview',
  'zones',
  'booths',
  'sessions',
  'rooms',
  'templates',
  'registrations',
  'leads',
  'analytics',
  'forms',
  'announcements',
  'faqs',
  'callbacks',
] as const;
type TabId = (typeof TAB_IDS)[number];

const EMPTY_IDS: number[] = [];

type ListMeta = { page: number; pageSize: number; total: number; totalPages: number };

function isTabId(s: string | null): s is TabId {
  return s != null && (TAB_IDS as readonly string[]).includes(s);
}

function errLabel(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Request failed';
}

function forbidden(e: unknown) {
  return e instanceof ApiError && e.status === 403;
}

const field =
  'mt-1 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-400';
const lbl = 'text-xs font-medium text-zinc-600';
/** Flat white panels — avoids default Card elevation in admin UI */
const consoleCard = 'rounded-lg border border-zinc-200 bg-white shadow-none ring-0';

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog">
      <Card className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-zinc-200 p-6 shadow-lg ring-0">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
          <button type="button" className="text-sm text-zinc-500 hover:text-zinc-800" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </Card>
    </div>
  );
}

type EventRow = {
  id: number;
  title: string;
  slug: string;
  status: string;
  start_datetime: string;
  end_datetime: string;
  timezone?: string;
};

export function EventManagementDashboard({ eventId: eventIdStr }: { eventId: string }) {
  const eventId = Number(eventIdStr);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const tab: TabId = isTabId(tabParam) ? tabParam : 'overview';

  const setTab = useCallback(
    (t: TabId) => {
      const p = new URLSearchParams(searchParams.toString());
      p.set('tab', t);
      router.push(`${pathname}?${p.toString()}`);
    },
    [pathname, router, searchParams]
  );

  const accessToken = useAuthStore((s) => s.accessToken);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const user = useAuthStore((s) => s.user);

  const auth = useMemo(
    () => ({ accessToken: accessToken!, tenantId: activeTenantId! }),
    [accessToken, activeTenantId]
  );

  const base = `/events/${eventId}`;
  const qc = useQueryClient();

  const eventQ = useQuery({
    queryKey: ['console-event', activeTenantId, eventId],
    enabled: Boolean(accessToken && activeTenantId && !Number.isNaN(eventId)),
    queryFn: () => apiFetch<EventRow>(base, auth),
  });

  if (!accessToken || !user) {
    return <p className="text-sm text-zinc-600">Please sign in.</p>;
  }
  if (user.isSuperAdmin && !activeTenantId) {
    return <p className="text-sm text-zinc-600">Select an active tenant to manage events.</p>;
  }
  if (!activeTenantId) {
    return <p className="text-sm text-zinc-600">No tenant context on your account.</p>;
  }
  if (Number.isNaN(eventId)) {
    return <p className="text-sm text-red-700">Invalid event id.</p>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <Link className="text-sm text-zinc-600 underline-offset-4 hover:underline" href="/console/t">
          ← Back to events
        </Link>
        {eventQ.isLoading && <h1 className="mt-4 text-xl font-semibold text-zinc-900 sm:text-2xl">Loading…</h1>}
        {eventQ.isError && (
          <p className="mt-4 text-sm text-red-700">
            {forbidden(eventQ.error) ? 'You do not have permission to view this event.' : errLabel(eventQ.error)}
          </p>
        )}
        {eventQ.data && (
          <>
            <h1 className="mt-4 text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">{eventQ.data.title}</h1>
            <p className="mt-2 text-sm text-zinc-600">
              {eventQ.data.slug} · {eventQ.data.status} ·{' '}
              {new Date(eventQ.data.start_datetime).toLocaleString()} —{' '}
              {new Date(eventQ.data.end_datetime).toLocaleString()}
            </p>
          </>
        )}
      </div>

      <div className="-mx-4 overflow-x-auto border-b border-zinc-200 sm:mx-0">
        <div className="flex min-w-min gap-0 px-4 sm:px-0">
          {TAB_IDS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                'shrink-0 border-b-2 px-3 py-2.5 text-xs font-medium capitalize transition-colors',
                tab === t
                  ? 'border-[var(--primary)] text-zinc-900'
                  : 'border-transparent text-zinc-600 hover:border-zinc-300 hover:text-zinc-900'
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && <OverviewPanel base={base} auth={auth} />}
      {tab === 'zones' && <ZonesPanel base={base} auth={auth} qc={qc} />}
      {tab === 'booths' && <BoothsPanel base={base} auth={auth} qc={qc} />}
      {tab === 'sessions' && <SessionsPanel base={base} auth={auth} qc={qc} />}
      {tab === 'rooms' && <RoomsPanel base={base} auth={auth} qc={qc} />}
      {tab === 'templates' && <TemplatesPanel base={base} auth={auth} qc={qc} />}
      {tab === 'registrations' && <RegistrationsPanel base={base} auth={auth} qc={qc} />}
      {tab === 'leads' && <LeadsPanel base={base} auth={auth} qc={qc} />}
      {tab === 'analytics' && <AnalyticsPanel base={base} auth={auth} />}
      {tab === 'forms' && <FormsPanel base={base} auth={auth} qc={qc} />}
      {tab === 'announcements' && <AnnouncementsPanel base={base} auth={auth} qc={qc} />}
      {tab === 'faqs' && <FaqsPanel base={base} auth={auth} qc={qc} />}
      {tab === 'callbacks' && <CallbacksPanel base={base} auth={auth} qc={qc} />}
    </div>
  );
}

function OverviewPanel({ base, auth }: { base: string; auth: { accessToken: string; tenantId: number } }) {
  const metrics = useQuery({
    queryKey: ['console-analytics-overview', auth.tenantId, base],
    queryFn: () => apiFetch<{ registrations: number; leadSubmissions: number; pageViews: number; joinClicks: number }>(`${base}/analytics/overview`, auth),
  });

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.isError && (
        <Card className={cn(consoleCard, 'p-4 sm:col-span-2 lg:col-span-4')}>
          <p className="text-sm text-amber-800">
            {forbidden(metrics.error)
              ? 'Analytics requires the analytics.view permission.'
              : errLabel(metrics.error)}
          </p>
        </Card>
      )}
      {metrics.data && (
        <>
          {(
            [
              ['Registrations', metrics.data.registrations],
              ['Lead submissions', metrics.data.leadSubmissions],
              ['Page views', metrics.data.pageViews],
              ['Join clicks', metrics.data.joinClicks],
            ] as const
          ).map(([label, n]) => (
            <Card key={label} className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
              <p className="mt-2 text-3xl font-semibold text-zinc-900">{n}</p>
            </Card>
          ))}
        </>
      )}
      {metrics.isLoading && <p className="text-sm text-zinc-600">Loading metrics…</p>}
    </div>
  );
}

type ZoneRow = {
  id: number;
  name: string;
  slug: string;
  zone_type: string;
  sort_order: number;
  status: string;
};

function ZonesPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const q = useQuery({ queryKey: ['zones', base], queryFn: () => apiFetch<ZoneRow[]>(`${base}/zones`, auth) });
  const [order, setOrder] = useState<number[] | null>(null);
  const ids = useMemo(() => order ?? q.data?.map((z) => z.id) ?? EMPTY_IDS, [order, q.data]);

  const createM = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<{ id: number }>(`${base}/zones`, { ...auth, method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['zones', base] }),
  });

  const updateM = useMutation({
    mutationFn: ({ id, body }: { id: number; body: Record<string, unknown> }) =>
      apiFetch(`${base}/zones/${id}`, { ...auth, method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['zones', base] }),
  });

  const deleteM = useMutation({
    mutationFn: (id: number) => apiFetch(`${base}/zones/${id}`, { ...auth, method: 'DELETE' }),
    onSuccess: () => {
      setOrder(null);
      qc.invalidateQueries({ queryKey: ['zones', base] });
    },
  });

  const reorderM = useMutation({
    mutationFn: (orderedIds: number[]) =>
      apiFetch(`${base}/zones/reorder`, { ...auth, method: 'PATCH', body: JSON.stringify({ orderedIds }) }),
    onSuccess: () => {
      setOrder(null);
      qc.invalidateQueries({ queryKey: ['zones', base] });
    },
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [edit, setEdit] = useState<ZoneRow | null>(null);

  const orderedZones = useMemo(() => {
    const list = q.data ?? [];
    const map = new Map(list.map((z) => [z.id, z]));
    return ids.map((id) => map.get(id)).filter((x): x is ZoneRow => Boolean(x));
  }, [q.data, ids]);

  const move = (index: number, dir: -1 | 1) => {
    const next = [...ids];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setOrder(next);
  };

  if (q.isLoading) return <p className="text-sm text-zinc-600">Loading zones…</p>;
  if (q.isError) {
    return (
      <p className="text-sm text-red-700">
        {forbidden(q.error) ? 'You need zones.manage or events.view to manage zones.' : errLabel(q.error)}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => setCreateOpen(true)}>
          New zone
        </Button>
        {order && (
          <>
            <Button type="button" variant="secondary" onClick={() => setOrder(null)}>
              Reset order
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={reorderM.isPending}
              onClick={() => reorderM.mutate(ids)}
            >
              Save order
            </Button>
          </>
        )}
      </div>
      {(createM.error || updateM.error || deleteM.error || reorderM.error) && (
        <p className="text-sm text-red-700">{errLabel(createM.error ?? updateM.error ?? deleteM.error ?? reorderM.error)}</p>
      )}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2">Order</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Slug</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orderedZones.map((z, i) => (
              <tr key={z.id} className="border-b border-zinc-100">
                <td className="px-3 py-2">
                  <div className="flex gap-1">
                    <Button type="button" variant="ghost" className="px-2 py-1 text-xs" onClick={() => move(i, -1)}>
                      ↑
                    </Button>
                    <Button type="button" variant="ghost" className="px-2 py-1 text-xs" onClick={() => move(i, 1)}>
                      ↓
                    </Button>
                  </div>
                </td>
                <td className="px-3 py-2 font-medium text-zinc-900">{z.name}</td>
                <td className="px-3 py-2 text-zinc-600">{z.slug}</td>
                <td className="px-3 py-2 text-zinc-600">{z.zone_type}</td>
                <td className="px-3 py-2 text-zinc-600">{z.status}</td>
                <td className="px-3 py-2">
                  <Button type="button" variant="ghost" className="px-2 py-1 text-xs" onClick={() => setEdit(z)}>
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-2 py-1 text-xs text-red-700"
                    onClick={() => {
                      if (confirm('Delete this zone?')) deleteM.mutate(z.id);
                    }}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {createOpen && (
        <ZoneFormModal
          title="Create zone"
          onClose={() => setCreateOpen(false)}
          submitting={createM.isPending}
          onSubmit={(b) => createM.mutate(b, { onSuccess: () => setCreateOpen(false) })}
        />
      )}
      {edit && (
        <ZoneFormModal
          title="Edit zone"
          initial={edit}
          onClose={() => setEdit(null)}
          submitting={updateM.isPending}
          onSubmit={(b) => updateM.mutate({ id: edit.id, body: b }, { onSuccess: () => setEdit(null) })}
        />
      )}
    </div>
  );
}

function ZoneFormModal({
  title,
  initial,
  onClose,
  onSubmit,
  submitting,
}: {
  title: string;
  initial?: ZoneRow;
  onClose: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
  submitting: boolean;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const body: Record<string, unknown> = {
            name: String(fd.get('name') || ''),
            slug: String(fd.get('slug') || ''),
            zoneType: String(fd.get('zoneType') || 'GENERAL'),
            shortDescription: String(fd.get('shortDescription') || '') || undefined,
            longDescription: String(fd.get('longDescription') || '') || undefined,
          };
          if (initial) {
            body.bannerUrl = String(fd.get('bannerUrl') || '') || undefined;
            body.iconName = String(fd.get('iconName') || '') || undefined;
            body.colorCode = String(fd.get('colorCode') || '') || undefined;
          }
          onSubmit(body);
        }}
      >
        <div>
          <label className={lbl}>Name</label>
          <input className={field} name="name" required defaultValue={initial?.name} />
        </div>
        <div>
          <label className={lbl}>Slug</label>
          <input className={field} name="slug" required defaultValue={initial?.slug} />
        </div>
        <div>
          <label className={lbl}>Zone type</label>
          <input className={field} name="zoneType" defaultValue={initial?.zone_type ?? 'GENERAL'} />
        </div>
        <div>
          <label className={lbl}>Short description</label>
          <input className={field} name="shortDescription" />
        </div>
        <div>
          <label className={lbl}>Long description</label>
          <textarea className={field} name="longDescription" rows={3} />
        </div>
        {initial && (
          <>
            <div>
              <label className={lbl}>Banner URL</label>
              <input className={field} name="bannerUrl" />
            </div>
            <div>
              <label className={lbl}>Icon name</label>
              <input className={field} name="iconName" />
            </div>
            <div>
              <label className={lbl}>Color code</label>
              <input className={field} name="colorCode" placeholder="#336699" />
            </div>
          </>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

type BoothRow = {
  id: number;
  zone_id: number;
  partner_id: number | null;
  name: string;
  slug: string;
  booth_type: string;
  banner_url: string | null;
  logo_url: string | null;
  booth_status: string;
  status: string;
  sort_order: number;
  short_description?: string | null;
  config_json?: unknown;
};

const BOOTH_STATUSES = ['SCHEDULED', 'LIVE', 'PAUSED', 'ENDED'] as const;

function BoothsPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const zonesQ = useQuery({ queryKey: ['zones', base], queryFn: () => apiFetch<ZoneRow[]>(`${base}/zones`, auth) });
  const boothsQ = useQuery({ queryKey: ['booths', base], queryFn: () => apiFetch<BoothRow[]>(`${base}/booths`, auth) });
  const partnersQ = useQuery({
    queryKey: ['partners', 'short'],
    queryFn: () => apiFetch<{ items: { id: number; name: string }[] }>('/partners?page=1&pageSize=200', auth),
  });

  const createM = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<{ id: number }>(`${base}/booths`, { ...auth, method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['booths', base] }),
  });

  const updateM = useMutation({
    mutationFn: ({ id, body }: { id: number; body: Record<string, unknown> }) =>
      apiFetch(`${base}/booths/${id}`, { ...auth, method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['booths', base] }),
  });

  const deleteM = useMutation({
    mutationFn: (id: number) => apiFetch(`${base}/booths/${id}`, { ...auth, method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['booths', base] }),
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [edit, setEdit] = useState<BoothRow | null>(null);

  if (boothsQ.isLoading || zonesQ.isLoading) return <p className="text-sm text-zinc-600">Loading…</p>;
  if (boothsQ.isError) {
    return (
      <p className="text-sm text-red-700">
        {forbidden(boothsQ.error) ? 'You need booths.manage or events.view for booths.' : errLabel(boothsQ.error)}
      </p>
    );
  }

  const zones = zonesQ.data ?? [];
  const partners = partnersQ.data?.items ?? [];

  return (
    <div className="space-y-4">
      <Button type="button" onClick={() => setCreateOpen(true)} disabled={!zones.length}>
        New booth
      </Button>
      {!zones.length && <p className="text-sm text-amber-800">Create a zone before adding booths.</p>}
      {(createM.error || updateM.error || deleteM.error) && (
        <p className="text-sm text-red-700">{errLabel(createM.error ?? updateM.error ?? deleteM.error)}</p>
      )}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Zone</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Booth status</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(boothsQ.data ?? []).map((b) => (
              <tr key={b.id} className="border-b border-zinc-100">
                <td className="px-3 py-2 font-medium text-zinc-900">{b.name}</td>
                <td className="px-3 py-2 text-zinc-600">{zones.find((z) => z.id === b.zone_id)?.name ?? b.zone_id}</td>
                <td className="px-3 py-2 text-zinc-600">{b.booth_type}</td>
                <td className="px-3 py-2 text-zinc-600">{b.booth_status}</td>
                <td className="px-3 py-2">
                  <Button type="button" variant="ghost" className="px-2 py-1 text-xs" onClick={() => setEdit(b)}>
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-2 py-1 text-xs text-red-700"
                    onClick={() => {
                      if (confirm('Delete this booth?')) deleteM.mutate(b.id);
                    }}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {createOpen && (
        <BoothFormModal
          title="Create booth"
          zones={zones}
          partners={partners}
          onClose={() => setCreateOpen(false)}
          submitting={createM.isPending}
          onSubmit={(b) => createM.mutate(b, { onSuccess: () => setCreateOpen(false) })}
        />
      )}
      {edit && (
        <BoothFormModal
          title="Edit booth"
          zones={zones}
          partners={partners}
          initial={edit}
          onClose={() => setEdit(null)}
          submitting={updateM.isPending}
          onSubmit={(body) => updateM.mutate({ id: edit.id, body }, { onSuccess: () => setEdit(null) })}
        />
      )}
    </div>
  );
}

function BoothFormModal({
  title,
  zones,
  partners,
  initial,
  onClose,
  onSubmit,
  submitting,
}: {
  title: string;
  zones: ZoneRow[];
  partners: { id: number; name: string }[];
  initial?: BoothRow;
  onClose: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
  submitting: boolean;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const partnerRaw = fd.get('partnerId');
          const body: Record<string, unknown> = {
            zoneId: Number(fd.get('zoneId')),
            name: String(fd.get('name') || ''),
            slug: String(fd.get('slug') || ''),
            boothType: String(fd.get('boothType') || 'LENDER'),
            bannerUrl: String(fd.get('bannerUrl') || '') || null,
            logoUrl: String(fd.get('logoUrl') || '') || null,
            shortDescription: String(fd.get('shortDescription') || '') || undefined,
            longDescription: String(fd.get('longDescription') || '') || undefined,
          };
          if (partnerRaw && String(partnerRaw) !== '') body.partnerId = Number(partnerRaw);
          else body.partnerId = null;
          if (initial) {
            body.boothStatus = String(fd.get('boothStatus') || initial.booth_status);
          }
          onSubmit(body);
        }}
      >
        <div>
          <label className={lbl}>Zone</label>
          <select className={field} name="zoneId" required defaultValue={initial?.zone_id}>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={lbl}>Partner (optional)</label>
          <select className={field} name="partnerId" defaultValue={initial?.partner_id ?? ''}>
            <option value="">— None —</option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={lbl}>Name</label>
          <input className={field} name="name" required defaultValue={initial?.name} />
        </div>
        <div>
          <label className={lbl}>Slug</label>
          <input className={field} name="slug" required defaultValue={initial?.slug} />
        </div>
        <div>
          <label className={lbl}>Booth type</label>
          <input className={field} name="boothType" defaultValue={initial?.booth_type ?? 'LENDER'} />
        </div>
        <div>
          <label className={lbl}>Banner URL</label>
          <input className={field} name="bannerUrl" defaultValue={initial?.banner_url ?? ''} />
        </div>
        <div>
          <label className={lbl}>Logo URL</label>
          <input className={field} name="logoUrl" defaultValue={initial?.logo_url ?? ''} />
        </div>
        {initial && (
          <div>
            <label className={lbl}>Booth status</label>
            <select className={field} name="boothStatus" defaultValue={initial.booth_status}>
              {BOOTH_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className={lbl}>Short description</label>
          <input className={field} name="shortDescription" />
        </div>
        <div>
          <label className={lbl}>Long description</label>
          <textarea className={field} name="longDescription" rows={3} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

type SessionRow = {
  id: number;
  title: string;
  slug: string;
  session_type: string;
  start_datetime: string;
  end_datetime: string;
  timezone?: string | null;
  zone_id: number | null;
  room_id: number | null;
  booth_id: number | null;
  join_type?: string | null;
  join_instructions?: string | null;
  short_description?: string | null;
  long_description?: string | null;
  speaker_label?: string | null;
  webinar_invite_url?: string | null;
  pre_recording_webinar_url?: string | null;
  is_featured?: number | boolean | null;
  config_json?: unknown;
};

function truncateMiddle(s: string, max = 40): string {
  if (s.length <= max) return s;
  const keep = max - 3;
  const head = Math.ceil(keep / 2);
  const tail = Math.floor(keep / 2);
  return `${s.slice(0, head)}…${s.slice(-tail)}`;
}

function SessionFormModal({
  title,
  initial,
  zones,
  rooms,
  booths,
  onClose,
  onSubmit,
  submitting,
}: {
  title: string;
  initial?: SessionRow;
  zones: ZoneRow[];
  rooms: { id: number; name: string }[];
  booths: BoothRow[];
  onClose: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
  submitting: boolean;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const z = fd.get('zoneId');
          const r = fd.get('roomId');
          const b = fd.get('boothId');
          const body: Record<string, unknown> = {
            title: String(fd.get('title') || ''),
            slug: String(fd.get('slug') || ''),
            sessionType: String(fd.get('sessionType') || 'WEBINAR'),
            startDatetime: String(fd.get('startDatetime') || ''),
            endDatetime: String(fd.get('endDatetime') || ''),
            timezone: String(fd.get('timezone') || 'Asia/Kolkata'),
            zoneId: z && String(z) !== '' ? Number(z) : null,
            roomId: r && String(r) !== '' ? Number(r) : null,
            boothId: b && String(b) !== '' ? Number(b) : null,
            shortDescription: String(fd.get('shortDescription') || '') || undefined,
            longDescription: String(fd.get('longDescription') || '') || undefined,
            speakerLabel: String(fd.get('speakerLabel') || '') || undefined,
            joinType: String(fd.get('joinType') || 'PLATFORM_LIVE'),
            joinInstructions: String(fd.get('joinInstructions') || '') || undefined,
            webinarInviteUrl: String(fd.get('webinarInviteUrl') || '').trim() || null,
            preRecordingWebinarUrl: String(fd.get('preRecordingWebinarUrl') || '').trim() || null,
            isFeatured: fd.get('isFeatured') === 'on' || fd.get('isFeatured') === 'true',
          };
          onSubmit(body);
        }}
      >
        <div>
          <label className={lbl}>Title</label>
          <input className={field} name="title" required defaultValue={initial?.title} />
        </div>
        <div>
          <label className={lbl}>Slug</label>
          <input className={field} name="slug" required defaultValue={initial?.slug} />
        </div>
        <div>
          <label className={lbl}>Session type</label>
          <input className={field} name="sessionType" defaultValue={initial?.session_type ?? 'WEBINAR'} />
        </div>
        <div>
          <label className={lbl}>Start (ISO or MySQL datetime)</label>
          <input
            className={field}
            name="startDatetime"
            required
            placeholder="2026-04-10T10:00:00"
            defaultValue={
              initial?.start_datetime
                ? String(initial.start_datetime).replace(' ', 'T').replace(/\.\d{3}Z?$/, '')
                : undefined
            }
          />
        </div>
        <div>
          <label className={lbl}>End (ISO or MySQL datetime)</label>
          <input
            className={field}
            name="endDatetime"
            required
            placeholder="2026-04-10T11:00:00"
            defaultValue={
              initial?.end_datetime
                ? String(initial.end_datetime).replace(' ', 'T').replace(/\.\d{3}Z?$/, '')
                : undefined
            }
          />
        </div>
        <div>
          <label className={lbl}>Timezone</label>
          <input className={field} name="timezone" defaultValue={initial?.timezone ?? 'Asia/Kolkata'} />
        </div>
        <div>
          <label className={lbl}>Join type</label>
          <select className={field} name="joinType" defaultValue={initial?.join_type ?? 'PLATFORM_LIVE'}>
            <option value="PLATFORM_LIVE">PLATFORM_LIVE</option>
            <option value="INFO_ONLY">INFO_ONLY</option>
          </select>
        </div>
        <div>
          <label className={lbl}>Webinar invite URL</label>
          <input
            className={field}
            name="webinarInviteUrl"
            type="text"
            placeholder="https://…"
            defaultValue={initial?.webinar_invite_url ?? ''}
          />
        </div>
        <div>
          <label className={lbl}>Pre-recording webinar URL</label>
          <input
            className={field}
            name="preRecordingWebinarUrl"
            type="text"
            placeholder="https://…"
            defaultValue={initial?.pre_recording_webinar_url ?? ''}
          />
        </div>
        <div>
          <label className={lbl}>Join instructions</label>
          <textarea className={field} name="joinInstructions" rows={2} defaultValue={initial?.join_instructions ?? ''} />
        </div>
        <div>
          <label className={lbl}>Speaker label</label>
          <input className={field} name="speakerLabel" defaultValue={initial?.speaker_label ?? ''} />
        </div>
        <div>
          <label className={lbl}>Short description</label>
          <input className={field} name="shortDescription" defaultValue={initial?.short_description ?? ''} />
        </div>
        <div>
          <label className={lbl}>Long description</label>
          <textarea className={field} name="longDescription" rows={3} defaultValue={initial?.long_description ?? ''} />
        </div>
        <div>
          <label className={lbl}>Zone</label>
          <select className={field} name="zoneId" defaultValue={initial?.zone_id ?? ''}>
            <option value="">—</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={lbl}>Room</label>
          <select className={field} name="roomId" defaultValue={initial?.room_id ?? ''}>
            <option value="">—</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={lbl}>Booth</label>
          <select className={field} name="boothId" defaultValue={initial?.booth_id ?? ''}>
            <option value="">—</option>
            {booths.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            name="isFeatured"
            id="sessionFeatured"
            defaultChecked={Boolean(initial?.is_featured)}
            value="true"
          />
          <label htmlFor="sessionFeatured" className={lbl}>
            Featured session
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : initial ? 'Save' : 'Create'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function SessionsPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const q = useQuery({ queryKey: ['sessions', base], queryFn: () => apiFetch<SessionRow[]>(`${base}/sessions`, auth) });
  const zonesQ = useQuery({ queryKey: ['zones', base], queryFn: () => apiFetch<ZoneRow[]>(`${base}/zones`, auth) });
  const roomsQ = useQuery({ queryKey: ['rooms', base], queryFn: () => apiFetch<{ id: number; name: string }[]>(`${base}/rooms`, auth) });
  const boothsQ = useQuery({ queryKey: ['booths', base], queryFn: () => apiFetch<BoothRow[]>(`${base}/booths`, auth) });

  const createM = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<{ id: number }>(`${base}/sessions`, { ...auth, method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sessions', base] }),
  });

  const updateM = useMutation({
    mutationFn: ({ id, body }: { id: number; body: Record<string, unknown> }) =>
      apiFetch(`${base}/sessions/${id}`, { ...auth, method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sessions', base] }),
  });

  const deleteM = useMutation({
    mutationFn: (id: number) => apiFetch(`${base}/sessions/${id}`, { ...auth, method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sessions', base] }),
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [edit, setEdit] = useState<SessionRow | null>(null);

  if (q.isError) {
    return (
      <p className="text-sm text-red-700">
        {forbidden(q.error) ? 'You need sessions.manage or events.view for sessions.' : errLabel(q.error)}
      </p>
    );
  }
  if (q.isLoading || zonesQ.isLoading || roomsQ.isLoading || boothsQ.isLoading) {
    return <p className="text-sm text-zinc-600">Loading sessions…</p>;
  }

  const zones = zonesQ.data ?? [];
  const rooms = roomsQ.data ?? [];
  const booths = boothsQ.data ?? [];

  return (
    <div className="space-y-4">
      <Button type="button" onClick={() => setCreateOpen(true)}>
        New session
      </Button>
      {(createM.error || updateM.error || deleteM.error) && (
        <p className="text-sm text-red-700">{errLabel(createM.error ?? updateM.error ?? deleteM.error)}</p>
      )}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2">Title</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Start</th>
              <th className="px-3 py-2">End</th>
              <th className="px-3 py-2">Invite URL</th>
              <th className="px-3 py-2">Pre-recording</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(q.data ?? []).map((s) => (
              <tr key={s.id} className="border-b border-zinc-100">
                <td className="px-3 py-2 font-medium text-zinc-900">{s.title}</td>
                <td className="px-3 py-2 text-zinc-600">{s.session_type}</td>
                <td className="px-3 py-2 text-zinc-600">{new Date(s.start_datetime).toLocaleString()}</td>
                <td className="px-3 py-2 text-zinc-600">{new Date(s.end_datetime).toLocaleString()}</td>
                <td className="max-w-[200px] truncate px-3 py-2 text-zinc-600" title={s.webinar_invite_url ?? undefined}>
                  {s.webinar_invite_url ? (
                    <a href={s.webinar_invite_url} className="text-blue-700 underline" target="_blank" rel="noreferrer">
                      {truncateMiddle(s.webinar_invite_url)}
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="max-w-[200px] truncate px-3 py-2 text-zinc-600" title={s.pre_recording_webinar_url ?? undefined}>
                  {s.pre_recording_webinar_url ? (
                    <a href={s.pre_recording_webinar_url} className="text-blue-700 underline" target="_blank" rel="noreferrer">
                      {truncateMiddle(s.pre_recording_webinar_url)}
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-3 py-2">
                  <Button type="button" variant="ghost" className="px-2 py-1 text-xs" onClick={() => setEdit(s)}>
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-2 py-1 text-xs text-red-700"
                    onClick={() => {
                      if (confirm('Delete this session?')) deleteM.mutate(s.id);
                    }}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {createOpen && (
        <SessionFormModal
          title="Create session"
          zones={zones}
          rooms={rooms}
          booths={booths}
          onClose={() => setCreateOpen(false)}
          submitting={createM.isPending}
          onSubmit={(body) => createM.mutate(body, { onSuccess: () => setCreateOpen(false) })}
        />
      )}
      {edit && (
        <SessionFormModal
          title="Edit session"
          initial={edit}
          zones={zones}
          rooms={rooms}
          booths={booths}
          onClose={() => setEdit(null)}
          submitting={updateM.isPending}
          onSubmit={(body) => updateM.mutate({ id: edit.id, body }, { onSuccess: () => setEdit(null) })}
        />
      )}
    </div>
  );
}

type RoomRow = {
  id: number;
  zone_id: number;
  name: string;
  slug: string;
  room_type: string;
  short_description?: string | null;
  config_json?: unknown;
};

function RoomsPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const zonesQ = useQuery({ queryKey: ['zones', base], queryFn: () => apiFetch<ZoneRow[]>(`${base}/zones`, auth) });
  const q = useQuery({ queryKey: ['rooms', base], queryFn: () => apiFetch<RoomRow[]>(`${base}/rooms`, auth) });

  const createM = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<{ id: number }>(`${base}/rooms`, { ...auth, method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rooms', base] }),
  });

  const [open, setOpen] = useState(false);

  if (q.isError) {
    return (
      <p className="text-sm text-red-700">
        {forbidden(q.error) ? 'You need rooms.manage or events.view for rooms.' : errLabel(q.error)}
      </p>
    );
  }
  if (q.isLoading || zonesQ.isLoading) return <p className="text-sm text-zinc-600">Loading…</p>;

  const zones = zonesQ.data ?? [];

  return (
    <div className="space-y-4">
      <Button type="button" onClick={() => setOpen(true)} disabled={!zones.length}>
        New room
      </Button>
      {createM.error && <p className="text-sm text-red-700">{errLabel(createM.error)}</p>}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Zone</th>
              <th className="px-3 py-2">Type</th>
            </tr>
          </thead>
          <tbody>
            {q.data!.map((r) => (
              <tr key={r.id} className="border-b border-zinc-100">
                <td className="px-3 py-2 font-medium text-zinc-900">{r.name}</td>
                <td className="px-3 py-2 text-zinc-600">{zones.find((z) => z.id === r.zone_id)?.name ?? r.zone_id}</td>
                <td className="px-3 py-2 text-zinc-600">{r.room_type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open && (
        <Modal title="Create room" onClose={() => setOpen(false)}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              createM.mutate(
                {
                  zoneId: Number(fd.get('zoneId')),
                  name: String(fd.get('name')),
                  slug: String(fd.get('slug')),
                  roomType: String(fd.get('roomType') || 'COUNSELLOR'),
                },
                { onSuccess: () => setOpen(false) }
              );
            }}
          >
            <div>
              <label className={lbl}>Zone</label>
              <select className={field} name="zoneId" required>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={lbl}>Name</label>
              <input className={field} name="name" required />
            </div>
            <div>
              <label className={lbl}>Slug</label>
              <input className={field} name="slug" required />
            </div>
            <div>
              <label className={lbl}>Room type</label>
              <input className={field} name="roomType" defaultValue="COUNSELLOR" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createM.isPending}>
                Create
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

type RegRow = {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  registration_status: string;
  notes: string | null;
  created_at: string;
};

const REG_STATUSES = ['REGISTERED', 'CONFIRMED', 'CHECKED_IN', 'CANCELLED', 'WAITLIST'] as const;

function RegistrationsPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['registrations', base, page],
    queryFn: () =>
      apiFetch<{ items: RegRow[]; meta: ListMeta }>(`${base}/registrations?page=${page}&pageSize=20`, auth),
  });

  const statusM = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiFetch(`${base}/registrations/${id}/status`, { ...auth, method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['registrations', base] }),
  });

  const notesM = useMutation({
    mutationFn: ({ id, notes }: { id: number; notes: string }) =>
      apiFetch(`${base}/registrations/${id}`, {
        ...auth,
        method: 'PUT',
        body: JSON.stringify({ notes, registrationStatus: undefined }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['registrations', base] }),
  });

  if (q.isLoading) return <p className="text-sm text-zinc-600">Loading registrations…</p>;
  if (q.isError) {
    return (
      <p className="text-sm text-red-700">
        {forbidden(q.error) ? 'You need registrations.view to list registrations.' : errLabel(q.error)}
      </p>
    );
  }

  const { items, meta } = q.data!;

  return (
    <div className="space-y-4">
      {(statusM.error || notesM.error) && (
        <p className="text-sm text-red-700">{errLabel(statusM.error ?? notesM.error)}</p>
      )}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Notes</th>
              <th className="px-3 py-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-b border-zinc-100">
                <td className="px-3 py-2 font-medium text-zinc-900">{r.full_name}</td>
                <td className="px-3 py-2 text-zinc-600">{r.email}</td>
                <td className="px-3 py-2">
                  <select
                    className={cn(field, 'mt-0 py-1.5')}
                    value={r.registration_status}
                    onChange={(e) => statusM.mutate({ id: r.id, status: e.target.value })}
                  >
                    {REG_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    {!REG_STATUSES.includes(r.registration_status as (typeof REG_STATUSES)[number]) && (
                      <option value={r.registration_status}>{r.registration_status}</option>
                    )}
                  </select>
                </td>
                <td className="max-w-xs px-3 py-2">
                  <NotesCell
                    initial={r.notes ?? ''}
                    onSave={(notes) => notesM.mutate({ id: r.id, notes })}
                    busy={notesM.isPending}
                  />
                </td>
                <td className="px-3 py-2 text-zinc-600">{new Date(r.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-sm text-zinc-600">
        <span>
          Page {meta.page} of {meta.totalPages} ({meta.total} total)
        </span>
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={page >= meta.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

function NotesCell({ initial, onSave, busy }: { initial: string; onSave: (v: string) => void; busy: boolean }) {
  const [v, setV] = useState(initial);
  return (
    <div className="flex flex-col gap-1">
      <textarea className={cn(field, 'min-h-[52px] text-xs')} value={v} onChange={(e) => setV(e.target.value)} />
      <Button type="button" variant="outline" className="self-start px-2 py-1 text-xs" disabled={busy} onClick={() => onSave(v)}>
        Save notes
      </Button>
    </div>
  );
}

type LeadRow = {
  id: number;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  submission_status: string;
  notes: string | null;
  submitted_at: string;
  form_id: number;
};

const LEAD_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'WON', 'LOST'] as const;

function LeadsPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['leads', base, page],
    queryFn: () => apiFetch<{ items: LeadRow[]; meta: ListMeta }>(`${base}/leads?page=${page}&pageSize=20`, auth),
  });

  const statusM = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiFetch(`${base}/leads/${id}/status`, { ...auth, method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leads', base] }),
  });

  const notesM = useMutation({
    mutationFn: ({ id, notes }: { id: number; notes: string }) =>
      apiFetch(`${base}/leads/${id}`, { ...auth, method: 'PUT', body: JSON.stringify({ notes }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leads', base] }),
  });

  if (q.isLoading) return <p className="text-sm text-zinc-600">Loading leads…</p>;
  if (q.isError) {
    return (
      <p className="text-sm text-red-700">
        {forbidden(q.error) ? 'You need leads.view to list leads.' : errLabel(q.error)}
      </p>
    );
  }

  const { items, meta } = q.data!;

  return (
    <div className="space-y-4">
      {(statusM.error || notesM.error) && (
        <p className="text-sm text-red-700">{errLabel(statusM.error ?? notesM.error)}</p>
      )}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Notes</th>
              <th className="px-3 py-2">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-b border-zinc-100">
                <td className="px-3 py-2 font-medium text-zinc-900">{r.full_name ?? '—'}</td>
                <td className="px-3 py-2 text-zinc-600">{r.email ?? '—'}</td>
                <td className="px-3 py-2">
                  <select
                    className={cn(field, 'mt-0 py-1.5')}
                    value={r.submission_status}
                    onChange={(e) => statusM.mutate({ id: r.id, status: e.target.value })}
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    {!LEAD_STATUSES.includes(r.submission_status as (typeof LEAD_STATUSES)[number]) && (
                      <option value={r.submission_status}>{r.submission_status}</option>
                    )}
                  </select>
                </td>
                <td className="max-w-xs px-3 py-2">
                  <NotesCell
                    initial={r.notes ?? ''}
                    onSave={(notes) => notesM.mutate({ id: r.id, notes })}
                    busy={notesM.isPending}
                  />
                </td>
                <td className="px-3 py-2 text-zinc-600">{new Date(r.submitted_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-sm text-zinc-600">
        <span>
          Page {meta.page} of {meta.totalPages} ({meta.total} total)
        </span>
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={page >= meta.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

function AnalyticsPanel({ base, auth }: { base: string; auth: object }) {
  const overview = useQuery({
    queryKey: ['analytics-overview', base],
    queryFn: () => apiFetch(`${base}/analytics/overview`, auth),
  });
  const conversion = useQuery({
    queryKey: ['analytics-conversion', base],
    queryFn: () => apiFetch<{
      funnel: { pageViews: number; registrations: number; leadSubmissions: number };
      rates: { registrationRate: number; leadRate: number };
    }>(`${base}/analytics/conversion`, auth),
  });
  const booths = useQuery({
    queryKey: ['analytics-booths', base],
    queryFn: () => apiFetch<{ id: number; name: string; views: number; joins: number }[]>(`${base}/analytics/booths`, auth),
  });
  const rooms = useQuery({
    queryKey: ['analytics-rooms', base],
    queryFn: () => apiFetch<{ id: number; name: string; views: number; joins: number }[]>(`${base}/analytics/rooms`, auth),
  });
  const sessions = useQuery({
    queryKey: ['analytics-sessions', base],
    queryFn: () => apiFetch<{ id: number; title: string; views: number; joins: number }[]>(`${base}/analytics/sessions`, auth),
  });

  const err =
    overview.error || conversion.error || booths.error || rooms.error || sessions.error
      ? errLabel(overview.error ?? conversion.error ?? booths.error ?? rooms.error ?? sessions.error)
      : null;
  const allForbidden =
    [overview, conversion, booths, rooms, sessions].every((q) => q.isError && forbidden(q.error));

  if ([overview, conversion, booths, rooms, sessions].every((q) => q.isLoading)) {
    return <p className="text-sm text-zinc-600">Loading analytics…</p>;
  }

  if (allForbidden) {
    return <p className="text-sm text-amber-800">You need analytics.view to see this tab.</p>;
  }

  return (
    <div className="space-y-6">
      {err && !allForbidden && <p className="text-sm text-red-700">{err}</p>}
      {conversion.data && (
        <Card className={cn(consoleCard, 'p-5')}>
          <p className="text-sm font-semibold text-zinc-900">Conversion</p>
          <p className="mt-2 text-sm text-zinc-600">
            Registration rate: {(conversion.data.rates.registrationRate * 100).toFixed(2)}% (registrations / page views)
          </p>
          <p className="text-sm text-zinc-600">
            Lead rate: {(conversion.data.rates.leadRate * 100).toFixed(2)}% (leads / registrations)
          </p>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <AnalyticsTable title="Top booths" rows={booths.data} nameKey="name" />
        <AnalyticsTable title="Top rooms" rows={rooms.data} nameKey="name" />
        <AnalyticsTable title="Sessions" rows={sessions.data} nameKey="title" />
      </div>
    </div>
  );
}

function AnalyticsTable({
  title,
  rows,
  nameKey,
}: {
  title: string;
  rows?: { id: number; views: number; joins: number; name?: string; title?: string }[];
  nameKey: 'name' | 'title';
}) {
  if (!rows) return null;
  return (
    <Card className={cn(consoleCard, 'overflow-hidden p-0')}>
      <p className="border-b border-zinc-100 px-4 py-3 text-sm font-semibold text-zinc-900">{title}</p>
      <table className="w-full text-left text-xs">
        <thead className="bg-zinc-50/80 text-zinc-500">
          <tr>
            <th className="px-3 py-2">{nameKey === 'name' ? 'Name' : 'Title'}</th>
            <th className="px-3 py-2">Views</th>
            <th className="px-3 py-2">Joins</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-zinc-100">
              <td className="px-3 py-2 text-zinc-800">{(nameKey === 'name' ? r.name : r.title) ?? '—'}</td>
              <td className="px-3 py-2 text-zinc-600">{r.views}</td>
              <td className="px-3 py-2 text-zinc-600">{r.joins}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

type FormRow = { id: number; name: string; slug: string; title: string; status: string };

function FormsPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const q = useQuery({ queryKey: ['lead-forms', base], queryFn: () => apiFetch<FormRow[]>(`${base}/forms`, auth) });
  const createM = useMutation({
    mutationFn: (body: Record<string, string>) =>
      apiFetch(`${base}/forms`, { ...auth, method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lead-forms', base] }),
  });
  const [open, setOpen] = useState(false);

  if (q.isError) {
    return (
      <p className="text-sm text-red-700">
        {forbidden(q.error) ? 'You need forms.manage or events.view for lead forms.' : errLabel(q.error)}
      </p>
    );
  }
  if (q.isLoading) return <p className="text-sm text-zinc-600">Loading forms…</p>;

  return (
    <div className="space-y-4">
      <Button type="button" onClick={() => setOpen(true)}>
        New form
      </Button>
      {createM.error && <p className="text-sm text-red-700">{errLabel(createM.error)}</p>}
      <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
        {q.data!.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <p className="font-medium text-zinc-900">{f.title}</p>
              <p className="text-xs text-zinc-500">
                {f.slug} · {f.status}
              </p>
            </div>
          </li>
        ))}
      </ul>
      {open && (
        <Modal title="Create lead form" onClose={() => setOpen(false)}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              createM.mutate(
                {
                  name: String(fd.get('name')),
                  slug: String(fd.get('slug')),
                  title: String(fd.get('title')),
                  description: String(fd.get('description') || ''),
                  formType: String(fd.get('formType') || 'GENERIC'),
                },
                { onSuccess: () => setOpen(false) }
              );
            }}
          >
            <div>
              <label className={lbl}>Internal name</label>
              <input className={field} name="name" required />
            </div>
            <div>
              <label className={lbl}>Slug</label>
              <input className={field} name="slug" required />
            </div>
            <div>
              <label className={lbl}>Public title</label>
              <input className={field} name="title" required />
            </div>
            <div>
              <label className={lbl}>Description</label>
              <textarea className={field} name="description" rows={2} />
            </div>
            <div>
              <label className={lbl}>Form type</label>
              <input className={field} name="formType" defaultValue="GENERIC" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createM.isPending}>
                Create
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

type AnnRow = { id: number; title: string; message: string; announcement_type: string; priority: number; is_visible: number };

function AnnouncementsPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const q = useQuery({ queryKey: ['announcements', base], queryFn: () => apiFetch<AnnRow[]>(`${base}/announcements`, auth) });
  const createM = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch(`${base}/announcements`, { ...auth, method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['announcements', base] }),
  });
  const delM = useMutation({
    mutationFn: (id: number) => apiFetch(`${base}/announcements/${id}`, { ...auth, method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['announcements', base] }),
  });
  const [open, setOpen] = useState(false);

  if (q.isError) {
    return (
      <p className="text-sm text-red-700">
        {forbidden(q.error) ? 'You need announcements.manage or events.view.' : errLabel(q.error)}
      </p>
    );
  }
  if (q.isLoading) return <p className="text-sm text-zinc-600">Loading…</p>;

  return (
    <div className="space-y-4">
      <Button type="button" onClick={() => setOpen(true)}>
        New announcement
      </Button>
      {(createM.error || delM.error) && (
        <p className="text-sm text-red-700">{errLabel(createM.error ?? delM.error)}</p>
      )}
      <ul className="space-y-3">
        {q.data!.map((a) => (
          <Card key={a.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-zinc-900">{a.title}</p>
                <p className="mt-1 text-sm text-zinc-600">{a.message}</p>
                <p className="mt-2 text-xs text-zinc-500">
                  {a.announcement_type} · priority {a.priority} · {a.is_visible ? 'visible' : 'hidden'}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                className="shrink-0 text-red-700"
                onClick={() => {
                  if (confirm('Delete announcement?')) delM.mutate(a.id);
                }}
              >
                Delete
              </Button>
            </div>
          </Card>
        ))}
      </ul>
      {open && (
        <Modal title="Create announcement" onClose={() => setOpen(false)}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              createM.mutate(
                {
                  title: String(fd.get('title')),
                  message: String(fd.get('message')),
                  announcementType: String(fd.get('announcementType') || 'INFO'),
                  priority: Number(fd.get('priority') || 0),
                },
                { onSuccess: () => setOpen(false) }
              );
            }}
          >
            <div>
              <label className={lbl}>Title</label>
              <input className={field} name="title" required />
            </div>
            <div>
              <label className={lbl}>Message</label>
              <textarea className={field} name="message" required rows={4} />
            </div>
            <div>
              <label className={lbl}>Type</label>
              <input className={field} name="announcementType" defaultValue="INFO" />
            </div>
            <div>
              <label className={lbl}>Priority</label>
              <input className={field} name="priority" type="number" defaultValue={0} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createM.isPending}>
                Create
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

type FaqRow = { id: number; question: string; answer: string; category: string | null; sort_order: number };

function FaqsPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const q = useQuery({ queryKey: ['faqs', base], queryFn: () => apiFetch<FaqRow[]>(`${base}/faqs`, auth) });
  const createM = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch(`${base}/faqs`, { ...auth, method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['faqs', base] }),
  });
  const delM = useMutation({
    mutationFn: (id: number) => apiFetch(`${base}/faqs/${id}`, { ...auth, method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['faqs', base] }),
  });
  const [open, setOpen] = useState(false);

  if (q.isError) {
    return (
      <p className="text-sm text-red-700">
        {forbidden(q.error) ? 'You need faqs.manage or events.view.' : errLabel(q.error)}
      </p>
    );
  }
  if (q.isLoading) return <p className="text-sm text-zinc-600">Loading…</p>;

  return (
    <div className="space-y-4">
      <Button type="button" onClick={() => setOpen(true)}>
        New FAQ
      </Button>
      {(createM.error || delM.error) && <p className="text-sm text-red-700">{errLabel(createM.error ?? delM.error)}</p>}
      <ul className="space-y-3">
        {q.data!.map((f) => (
          <Card key={f.id} className="p-4">
            <p className="font-medium text-zinc-900">{f.question}</p>
            <p className="mt-2 text-sm text-zinc-600">{f.answer}</p>
            <Button
              type="button"
              variant="ghost"
              className="mt-2 px-2 py-1 text-xs text-red-700"
              onClick={() => {
                if (confirm('Delete FAQ?')) delM.mutate(f.id);
              }}
            >
              Delete
            </Button>
          </Card>
        ))}
      </ul>
      {open && (
        <Modal title="Create FAQ" onClose={() => setOpen(false)}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              createM.mutate(
                {
                  question: String(fd.get('question')),
                  answer: String(fd.get('answer')),
                  category: String(fd.get('category') || '') || undefined,
                  sortOrder: Number(fd.get('sortOrder') || 0),
                },
                { onSuccess: () => setOpen(false) }
              );
            }}
          >
            <div>
              <label className={lbl}>Question</label>
              <input className={field} name="question" required />
            </div>
            <div>
              <label className={lbl}>Answer</label>
              <textarea className={field} name="answer" required rows={4} />
            </div>
            <div>
              <label className={lbl}>Category</label>
              <input className={field} name="category" />
            </div>
            <div>
              <label className={lbl}>Sort order</label>
              <input className={field} name="sortOrder" type="number" defaultValue={0} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createM.isPending}>
                Create
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

type CallbackRow = { id: number; full_name: string; email: string; phone: string | null; status: string; created_at: string };

const CB_STATUSES = ['NEW', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const;

function TemplatesPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const boothsQ = useQuery({ queryKey: ['booths', base], queryFn: () => apiFetch<BoothRow[]>(`${base}/booths`, auth) });
  const roomsQ = useQuery({ queryKey: ['rooms', base], queryFn: () => apiFetch<RoomRow[]>(`${base}/rooms`, auth) });
  const sessionsQ = useQuery({ queryKey: ['sessions', base], queryFn: () => apiFetch<SessionRow[]>(`${base}/sessions`, auth) });

  const putBoothCfg = useMutation({
    mutationFn: ({ id, configJson }: { id: number; configJson: Record<string, unknown> }) =>
      apiFetch(`${base}/booths/${id}`, { ...auth, method: 'PUT', body: JSON.stringify({ configJson }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['booths', base] }),
  });
  const putRoomCfg = useMutation({
    mutationFn: ({ id, configJson }: { id: number; configJson: Record<string, unknown> }) =>
      apiFetch(`${base}/rooms/${id}`, { ...auth, method: 'PUT', body: JSON.stringify({ configJson }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rooms', base] }),
  });
  const putSessionCfg = useMutation({
    mutationFn: ({ id, configJson }: { id: number; configJson: Record<string, unknown> }) =>
      apiFetch(`${base}/sessions/${id}`, { ...auth, method: 'PUT', body: JSON.stringify({ configJson }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sessions', base] }),
  });

  const [preview, setPreview] = useState<{
    kind: VenueTemplateKind;
    templateId: string;
    title: string;
    subtitle: string | null;
  } | null>(null);

  const err =
    boothsQ.error || roomsQ.error || sessionsQ.error
      ? errLabel(boothsQ.error ?? roomsQ.error ?? sessionsQ.error)
      : null;
  const allForbidden =
    boothsQ.isError &&
    roomsQ.isError &&
    sessionsQ.isError &&
    forbidden(boothsQ.error) &&
    forbidden(roomsQ.error) &&
    forbidden(sessionsQ.error);

  if (allForbidden) {
    return (
      <p className="text-sm text-amber-800">
        You need access to booths, rooms, and sessions to manage page templates.
      </p>
    );
  }

  const webinars = (sessionsQ.data ?? []).filter((s) => s.session_type === 'WEBINAR');
  const mutErr = putBoothCfg.error ?? putRoomCfg.error ?? putSessionCfg.error;

  return (
    <div className="space-y-8">
      <p className="text-sm text-zinc-600">
        Choose how each booth, counselling room, and webinar session appears on public venue pages and (for webinars)
        the in-platform live shell. Settings are stored in <code className="rounded bg-zinc-100 px-1 text-xs">config_json.pageTemplate</code>.
        Pick a template, then click <strong>Save</strong>. If saving webinars fails, apply{' '}
        <code className="rounded bg-zinc-100 px-1 text-xs">database/005_sessions_config_json_upgrade.sql</code> to your database.
      </p>
      <VrTemplateReferencesStrip />
      {err && !allForbidden && <p className="text-sm text-red-700">{err}</p>}
      {mutErr && <p className="text-sm text-red-700">{errLabel(mutErr)}</p>}

      {preview && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4" role="dialog">
          <Card className={cn(consoleCard, 'w-full max-w-md p-6 shadow-lg')}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-zinc-900">Template preview</h3>
                <p className="mt-1 text-xs text-zinc-600">
                  Wireframe for <span className="font-medium text-zinc-800">{preview.templateId}</span>. Public pages and
                  live video use the same template id where supported.
                </p>
              </div>
              <button type="button" className="text-sm text-zinc-500 hover:text-zinc-800" onClick={() => setPreview(null)}>
                Close
              </button>
            </div>
            <div className="mx-auto mt-6 flex w-52 justify-center">
              <div className="origin-top scale-[1.4]">
                <VenueTemplatePreview
                  kind={preview.kind}
                  templateId={preview.templateId}
                  title={preview.title}
                  subtitle={preview.subtitle}
                />
              </div>
            </div>
          </Card>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900">Booths</h2>
        {boothsQ.isLoading ? (
          <p className="text-sm text-zinc-600">Loading booths…</p>
        ) : boothsQ.isError ? (
          <p className="text-sm text-red-700">
            {forbidden(boothsQ.error) ? 'No access to booths.' : errLabel(boothsQ.error)}
          </p>
        ) : (
          <TemplateEntityTable
            rows={boothsQ.data ?? []}
            templates={BOOTH_PAGE_TEMPLATES}
            kind="booth"
            nameKey="name"
            descriptionKey="short_description"
            onSave={(row, templateId) => {
              putBoothCfg.mutate({
                id: row.id,
                configJson: mergePageTemplateConfig(row.config_json, templateId),
              });
            }}
            onPreview={(row, templateId) =>
              setPreview({
                kind: 'booth',
                templateId,
                title: row.name,
                subtitle: row.short_description ?? null,
              })
            }
            savingId={putBoothCfg.isPending ? putBoothCfg.variables?.id ?? null : null}
          />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900">Rooms</h2>
        {roomsQ.isLoading ? (
          <p className="text-sm text-zinc-600">Loading rooms…</p>
        ) : roomsQ.isError ? (
          <p className="text-sm text-red-700">
            {forbidden(roomsQ.error) ? 'No access to rooms.' : errLabel(roomsQ.error)}
          </p>
        ) : (
          <TemplateEntityTable
            rows={roomsQ.data ?? []}
            templates={ROOM_PAGE_TEMPLATES}
            kind="room"
            nameKey="name"
            descriptionKey="short_description"
            onSave={(row, templateId) => {
              putRoomCfg.mutate({
                id: row.id,
                configJson: mergePageTemplateConfig(row.config_json, templateId),
              });
            }}
            onPreview={(row, templateId) =>
              setPreview({
                kind: 'room',
                templateId,
                title: row.name,
                subtitle: row.short_description ?? null,
              })
            }
            savingId={putRoomCfg.isPending ? putRoomCfg.variables?.id ?? null : null}
          />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900">Webinar sessions</h2>
        {sessionsQ.isLoading ? (
          <p className="text-sm text-zinc-600">Loading sessions…</p>
        ) : sessionsQ.isError ? (
          <p className="text-sm text-red-700">
            {forbidden(sessionsQ.error) ? 'No access to sessions.' : errLabel(sessionsQ.error)}
          </p>
        ) : webinars.length === 0 ? (
          <p className="text-sm text-zinc-600">No sessions with type WEBINAR. Create or set session type to WEBINAR.</p>
        ) : (
          <TemplateEntityTable
            rows={webinars}
            templates={WEBINAR_PAGE_TEMPLATES}
            kind="webinar"
            nameKey="title"
            descriptionKey="short_description"
            onSave={(row, templateId) => {
              putSessionCfg.mutate({
                id: row.id,
                configJson: mergePageTemplateConfig(row.config_json, templateId),
              });
            }}
            onPreview={(row, templateId) =>
              setPreview({
                kind: 'webinar',
                templateId,
                title: row.title,
                subtitle: row.short_description ?? null,
              })
            }
            savingId={putSessionCfg.isPending ? putSessionCfg.variables?.id ?? null : null}
          />
        )}
      </section>
    </div>
  );
}

type TemplateRow = {
  id: number;
  config_json?: unknown;
  name?: string;
  title?: string;
  short_description?: string | null;
};

function TemplateEntityTable<T extends TemplateRow>({
  rows,
  templates,
  kind,
  nameKey,
  descriptionKey,
  onSave,
  onPreview,
  savingId,
}: {
  rows: T[];
  templates: { id: string; label: string; description: string }[];
  kind: VenueTemplateKind;
  nameKey: 'name' | 'title';
  descriptionKey: 'short_description';
  onSave: (row: T, templateId: string) => void;
  onPreview: (row: T, templateId: string) => void;
  savingId: number | null;
}) {
  const [drafts, setDrafts] = useState<Record<number, string>>({});

  useEffect(() => {
    setDrafts((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const row of rows) {
        const saved = getPageTemplateId(kind, row.config_json);
        if (next[row.id] !== undefined && next[row.id] === saved) {
          delete next[row.id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [rows, kind]);

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
      <table className="w-full min-w-[800px] text-left text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs font-medium uppercase tracking-wide text-zinc-500">
          <tr>
            <th className="px-3 py-2">{nameKey === 'title' ? 'Session' : 'Name'}</th>
            <th className="px-3 py-2">Template</th>
            <th className="px-3 py-2">Thumb</th>
            <th className="px-3 py-2">Preview</th>
            <th className="px-3 py-2">Save</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const label = (row[nameKey] as string) ?? '—';
            const desc = (row[descriptionKey] as string | null | undefined) ?? null;
            const saved = getPageTemplateId(kind, row.config_json);
            const current = drafts[row.id] ?? saved;
            const dirty = current !== saved;
            return (
              <tr key={row.id} className="border-b border-zinc-100">
                <td className="px-3 py-2 font-medium text-zinc-900">{label}</td>
                <td className="max-w-xs px-3 py-2">
                  <select
                    className={cn(field, 'mt-0 py-1.5')}
                    value={current}
                    disabled={savingId === row.id}
                    title={templates.find((t) => t.id === current)?.description}
                    onChange={(e) => setDrafts((d) => ({ ...d, [row.id]: e.target.value }))}
                  >
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-zinc-500">{templates.find((t) => t.id === current)?.description}</p>
                </td>
                <td className="w-28 px-2 py-2">
                  <div className="w-24 origin-top-left scale-75">
                    <VenueTemplatePreview kind={kind} templateId={current} title={label} subtitle={desc} />
                  </div>
                </td>
                <td className="px-3 py-2">
                  <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={() => onPreview(row, current)}>
                    Preview
                  </Button>
                </td>
                <td className="px-3 py-2">
                  <Button
                    type="button"
                    variant="secondary"
                    className="px-2 py-1 text-xs"
                    disabled={savingId === row.id || !dirty}
                    onClick={() => onSave(row, current)}
                  >
                    {savingId === row.id ? 'Saving…' : 'Save'}
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CallbacksPanel({ base, auth, qc }: { base: string; auth: object; qc: ReturnType<typeof useQueryClient> }) {
  const q = useQuery({
    queryKey: ['callbacks', base],
    queryFn: () => apiFetch<CallbackRow[]>(`${base}/callback-requests`, auth),
  });
  const statusM = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiFetch(`${base}/callback-requests/${id}/status`, {
        ...auth,
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['callbacks', base] }),
  });

  if (q.isLoading) return <p className="text-sm text-zinc-600">Loading callbacks…</p>;
  if (q.isError) {
    return (
      <p className="text-sm text-red-700">
        {forbidden(q.error) ? 'You need callbacks.manage for this list.' : errLabel(q.error)}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {statusM.error && <p className="text-sm text-red-700">{errLabel(statusM.error)}</p>}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {q.data!.map((c) => (
              <tr key={c.id} className="border-b border-zinc-100">
                <td className="px-3 py-2 font-medium text-zinc-900">{c.full_name}</td>
                <td className="px-3 py-2 text-zinc-600">{c.email}</td>
                <td className="px-3 py-2">
                  <select
                    className={cn(field, 'mt-0 py-1.5')}
                    value={c.status}
                    onChange={(e) => statusM.mutate({ id: c.id, status: e.target.value })}
                  >
                    {CB_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    {!CB_STATUSES.includes(c.status as (typeof CB_STATUSES)[number]) && (
                      <option value={c.status}>{c.status}</option>
                    )}
                  </select>
                </td>
                <td className="px-3 py-2 text-zinc-600">{new Date(c.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
