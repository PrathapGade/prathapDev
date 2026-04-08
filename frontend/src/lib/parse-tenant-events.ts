/** Validates `GET /public/tenant/:slug/events` payload (current shape: `{ tenant, events }`). */
export type TenantEventsPublic = {
  tenant: {
    name: string;
    slug: string;
    support_email: string | null;
    primary_color?: string | null;
    accent_color?: string | null;
    secondary_color?: string | null;
  };
  events: Array<Record<string, unknown>>;
};

export function parseTenantEventsResponse(data: unknown): TenantEventsPublic | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const o = data as Record<string, unknown>;
  const tenant = o.tenant;
  const events = o.events;
  if (!tenant || typeof tenant !== 'object' || Array.isArray(tenant)) return null;
  const t = tenant as Record<string, unknown>;
  if (typeof t.name !== 'string' || typeof t.slug !== 'string') return null;
  if (!Array.isArray(events)) return null;
  return {
    tenant: {
      name: t.name,
      slug: t.slug,
      support_email: (t.support_email as string | null | undefined) ?? null,
      primary_color: t.primary_color as string | null | undefined,
      accent_color: t.accent_color as string | null | undefined,
      secondary_color: t.secondary_color as string | null | undefined,
    },
    events,
  };
}
