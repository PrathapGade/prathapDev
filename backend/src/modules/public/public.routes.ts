import { randomUUID } from 'node:crypto';
import { AccessToken } from 'livekit-server-sdk';
import { Router } from 'express';
import type { RowDataPacket } from 'mysql2';
import rateLimit from 'express-rate-limit';
import type { Env } from '../../config/env.js';
import type { DbPool } from '../../shared/database/pool.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { ok } from '../../shared/utils/response.js';
import { AppError } from '../../shared/errors/AppError.js';

/** Public clients use in-platform LiveKit only — never expose stored legacy URLs. */
function stripPublicJoinFields(row: RowDataPacket): RowDataPacket {
  const r = { ...row } as Record<string, unknown>;
  delete r.join_link;
  delete r.backup_join_link;
  return r as RowDataPacket;
}

function stripPublicJoinMany(rows: RowDataPacket[]) {
  return rows.map(stripPublicJoinFields);
}

/** Reads `pageTemplate` from entity `config_json` for live / UI hints. */
function pageTemplateFromConfig(raw: unknown): string {
  if (raw == null) return 'classic';
  try {
    const o =
      typeof raw === 'string' ? (JSON.parse(raw) as Record<string, unknown>) : (raw as Record<string, unknown>);
    const t = o.pageTemplate;
    return typeof t === 'string' && t.length > 0 ? t : 'classic';
  } catch {
    return 'classic';
  }
}

export function createPublicRouter(env: Env, pool: DbPool): Router {
  const r = Router({ mergeParams: true });

  async function loadTenant(slug: string) {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id, uuid, name, slug, logo_url, favicon_url, support_email, support_phone, primary_color, secondary_color, accent_color, theme_json, status
       FROM tenants WHERE slug = :s AND deleted_at IS NULL AND status = 'ACTIVE' LIMIT 1`,
      { s: slug }
    );
    return rows[0] ?? null;
  }

  async function loadEvent(tenantId: number, slug: string) {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT * FROM events WHERE tenant_id = :tid AND slug = :s AND deleted_at IS NULL AND status IN ('PUBLISHED','LIVE') LIMIT 1`,
      { tid: tenantId, s: slug }
    );
    return rows[0] ?? null;
  }

  r.get(
    '/events',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, uuid, title, slug, short_description, start_datetime, end_datetime, timezone, thumbnail_url, banner_url, registration_required, status
         FROM events WHERE tenant_id = :tid AND deleted_at IS NULL AND status IN ('PUBLISHED','LIVE') ORDER BY start_datetime DESC`,
        { tid: tenant.id }
      );
      ok(res, {
        tenant: {
          name: tenant.name,
          slug: tenant.slug,
          support_email: tenant.support_email,
          logo_url: tenant.logo_url,
          primary_color: tenant.primary_color,
          secondary_color: tenant.secondary_color,
          accent_color: tenant.accent_color,
        },
        events: rows,
      });
    })
  );

  r.get(
    '/events/:eventSlug',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      ok(res, { tenant, event: ev });
    })
  );

  r.get(
    '/events/:eventSlug/lobby',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      const eid = ev.id;
      const [sections] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM event_sections WHERE event_id = :eid AND is_visible = 1 ORDER BY sort_order`,
        { eid }
      );
      const [zones] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM event_zones WHERE event_id = :eid AND deleted_at IS NULL AND status = 'ACTIVE' ORDER BY sort_order`,
        { eid }
      );
      const [sessions] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM sessions WHERE event_id = :eid AND deleted_at IS NULL AND status = 'ACTIVE' AND is_featured = 1 ORDER BY start_datetime LIMIT 12`,
        { eid }
      );
      const [announcements] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM announcements WHERE event_id = :eid AND is_visible = 1 ORDER BY priority DESC LIMIT 10`,
        { eid }
      );
      ok(res, {
        tenant,
        event: ev,
        sections,
        zones,
        featuredSessions: stripPublicJoinMany(sessions),
        announcements,
      });
    })
  );

  r.get(
    '/events/:eventSlug/zones',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM event_zones WHERE event_id = :eid AND deleted_at IS NULL AND status = 'ACTIVE' ORDER BY sort_order`,
        { eid: ev.id }
      );
      ok(res, rows);
    })
  );

  r.get(
    '/events/:eventSlug/zones/:zoneSlug',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      const [zones] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM event_zones WHERE event_id = :eid AND slug = :zs AND deleted_at IS NULL LIMIT 1`,
        { eid: ev.id, zs: req.params.zoneSlug }
      );
      if (!zones[0]) throw new AppError(404, 'Zone not found');
      const z = zones[0];
      const [booths] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM booths WHERE zone_id = :zid AND deleted_at IS NULL AND status = 'ACTIVE' ORDER BY sort_order`,
        { zid: z.id }
      );
      const [rooms] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM rooms WHERE zone_id = :zid AND deleted_at IS NULL AND status = 'ACTIVE' ORDER BY sort_order`,
        { zid: z.id }
      );
      const [sess] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM sessions WHERE zone_id = :zid AND deleted_at IS NULL AND status = 'ACTIVE' ORDER BY start_datetime`,
        { zid: z.id }
      );
      ok(res, {
        zone: z,
        booths: stripPublicJoinMany(booths),
        rooms: stripPublicJoinMany(rooms),
        sessions: stripPublicJoinMany(sess),
      });
    })
  );

  r.get(
    '/events/:eventSlug/booths/:boothSlug',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT b.*, p.name AS partner_name, p.logo_url AS partner_logo,
                z.slug AS zone_slug, z.name AS zone_name
         FROM booths b
         LEFT JOIN partners p ON p.id = b.partner_id
         INNER JOIN event_zones z ON z.id = b.zone_id AND z.event_id = b.event_id AND z.deleted_at IS NULL
         WHERE b.event_id = :eid AND b.slug = :bs AND b.deleted_at IS NULL LIMIT 1`,
        { eid: ev.id, bs: req.params.boothSlug }
      );
      if (!rows[0]) throw new AppError(404, 'Booth not found');
      const { zone_slug, zone_name, ...booth } = rows[0] as RowDataPacket & {
        zone_slug: string;
        zone_name: string;
      };
      const [reps] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM booth_representatives WHERE booth_id = :bid ORDER BY sort_order`,
        { bid: booth.id }
      );
      ok(res, {
        booth: stripPublicJoinFields(booth as RowDataPacket),
        representatives: reps,
        zone: { slug: zone_slug, name: zone_name },
      });
    })
  );

  r.get(
    '/events/:eventSlug/rooms/:roomSlug',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT r.*, z.slug AS zone_slug, z.name AS zone_name
         FROM rooms r
         INNER JOIN event_zones z ON z.id = r.zone_id AND z.event_id = r.event_id AND z.deleted_at IS NULL
         WHERE r.event_id = :eid AND r.slug = :rs AND r.deleted_at IS NULL LIMIT 1`,
        { eid: ev.id, rs: req.params.roomSlug }
      );
      if (!rows[0]) throw new AppError(404, 'Room not found');
      const { zone_slug, zone_name, ...room } = rows[0] as RowDataPacket & {
        zone_slug: string;
        zone_name: string;
      };
      ok(res, {
        room: stripPublicJoinFields(room as RowDataPacket),
        zone: { slug: zone_slug, name: zone_name },
      });
    })
  );

  r.get(
    '/events/:eventSlug/sessions',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      const q = (req.query.q as string | undefined)?.trim();
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM sessions WHERE event_id = :eid AND deleted_at IS NULL AND status = 'ACTIVE'
         ${q ? 'AND (title LIKE :s OR speaker_label LIKE :s)' : ''}
         ORDER BY start_datetime`,
        q ? { eid: ev.id, s: `%${q}%` } : { eid: ev.id }
      );
      ok(res, stripPublicJoinMany(rows));
    })
  );

  /** One payload for spatial / 3D venue UI: zones + booths + rooms + sessions (trimmed fields). */
  r.get(
    '/events/:eventSlug/spatial-venue',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      const eid = ev.id;

      const [zones] = await pool.execute<RowDataPacket[]>(
        `SELECT id, name, slug, zone_type, short_description, long_description, sort_order, is_featured
         FROM event_zones WHERE event_id = :eid AND deleted_at IS NULL AND status = 'ACTIVE' ORDER BY sort_order, id`,
        { eid }
      );
      const [booths] = await pool.execute<RowDataPacket[]>(
        `SELECT b.id, b.zone_id, b.name, b.slug, b.short_description, b.join_type,
                b.banner_url, b.logo_url,
                p.name AS partner_name, p.logo_url AS partner_logo
         FROM booths b
         LEFT JOIN partners p ON p.id = b.partner_id AND p.deleted_at IS NULL
         WHERE b.event_id = :eid AND b.deleted_at IS NULL AND b.status = 'ACTIVE'
         ORDER BY b.zone_id, b.sort_order, b.id`,
        { eid }
      );
      const [rooms] = await pool.execute<RowDataPacket[]>(
        `SELECT id, zone_id, name, slug, short_description, room_type, join_type, assigned_team_label
         FROM rooms WHERE event_id = :eid AND deleted_at IS NULL AND status = 'ACTIVE'
         ORDER BY zone_id, sort_order, id`,
        { eid }
      );
      const [sessions] = await pool.execute<RowDataPacket[]>(
        `SELECT id, zone_id, title, slug, start_datetime, end_datetime, speaker_label, join_type
         FROM sessions WHERE event_id = :eid AND deleted_at IS NULL AND status = 'ACTIVE' ORDER BY start_datetime`,
        { eid }
      );

      const byZone = <T extends { zone_id: number | null }>(rows: T[]) => {
        const m = new Map<number, T[]>();
        for (const r of rows) {
          if (r.zone_id == null) continue;
          const k = r.zone_id;
          const arr = m.get(k) ?? [];
          arr.push(r);
          m.set(k, arr);
        }
        return m;
      };
      const boothsMap = byZone(booths as RowDataPacket[] as { zone_id: number }[]);
      const roomsMap = byZone(rooms as RowDataPacket[] as { zone_id: number }[]);
      const sessionsMap = byZone(sessions as RowDataPacket[] as { zone_id: number }[]);

      const zonesOut = zones.map((z) => ({
        ...z,
        booths: boothsMap.get(z.id as number) ?? [],
        rooms: roomsMap.get(z.id as number) ?? [],
        sessions: sessionsMap.get(z.id as number) ?? [],
      }));

      ok(res, {
        tenant: {
          name: tenant.name,
          slug: tenant.slug,
          support_email: tenant.support_email,
          logo_url: tenant.logo_url ?? null,
          primary_color: tenant.primary_color,
          secondary_color: tenant.secondary_color,
          accent_color: tenant.accent_color,
        },
        event: {
          id: ev.id,
          title: ev.title,
          slug: ev.slug,
          short_description: ev.short_description ?? null,
          long_description: ev.long_description ?? null,
          banner_url: ev.banner_url ?? null,
          start_datetime: ev.start_datetime,
          end_datetime: ev.end_datetime,
          timezone: ev.timezone,
        },
        zones: zonesOut,
        sessions,
      });
    })
  );

  r.get(
    '/events/:eventSlug/faqs',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM faqs WHERE event_id = :eid AND tenant_id = :tid AND is_visible = 1 ORDER BY sort_order`,
        { eid: ev.id, tid: tenant.id }
      );
      ok(res, rows);
    })
  );

  r.get(
    '/events/:eventSlug/announcements',
    asyncHandler(async (req, res) => {
      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM announcements WHERE event_id = :eid AND tenant_id = :tid AND is_visible = 1 ORDER BY priority DESC`,
        { eid: ev.id, tid: tenant.id }
      );
      ok(res, rows);
    })
  );

  const liveTokenLimit = rateLimit({
    windowMs: 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
  });

  r.get(
    '/events/:eventSlug/live/token',
    liveTokenLimit,
    asyncHandler(async (req, res) => {
      if (!env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET || !env.LIVEKIT_URL) {
        throw new AppError(503, 'Live video is not configured on this server', 'LIVE_NOT_CONFIGURED');
      }

      const kind = String(req.query.kind ?? '');
      const slug = String(req.query.slug ?? '').trim();
      const displayNameRaw = String(req.query.displayName ?? '').trim();
      const displayName = displayNameRaw.slice(0, 80) || 'Guest';

      if (!slug || !['session', 'room', 'booth'].includes(kind)) {
        throw new AppError(400, 'Query kind (session|room|booth) and slug are required', 'VALIDATION_ERROR');
      }

      const tenant = await loadTenant(req.params.tenantSlug);
      if (!tenant) throw new AppError(404, 'Tenant not found');
      const ev = await loadEvent(tenant.id, req.params.eventSlug);
      if (!ev) throw new AppError(404, 'Event not found');
      const eid = ev.id as number;

      let entityId: number;
      let pageTemplate = 'classic';
      if (kind === 'session') {
        const [rows] = await pool.execute<RowDataPacket[]>(
          `SELECT id, config_json FROM sessions WHERE event_id = :eid AND slug = :slug AND deleted_at IS NULL AND status = 'ACTIVE' LIMIT 1`,
          { eid, slug }
        );
        if (!rows[0]) throw new AppError(404, 'Session not found');
        entityId = rows[0].id as number;
        pageTemplate = pageTemplateFromConfig(rows[0].config_json);
      } else if (kind === 'room') {
        const [rows] = await pool.execute<RowDataPacket[]>(
          `SELECT id, config_json FROM rooms WHERE event_id = :eid AND slug = :slug AND deleted_at IS NULL AND status = 'ACTIVE' LIMIT 1`,
          { eid, slug }
        );
        if (!rows[0]) throw new AppError(404, 'Room not found');
        entityId = rows[0].id as number;
        pageTemplate = pageTemplateFromConfig(rows[0].config_json);
      } else {
        const [rows] = await pool.execute<RowDataPacket[]>(
          `SELECT id, config_json FROM booths WHERE event_id = :eid AND slug = :slug AND deleted_at IS NULL AND status = 'ACTIVE' LIMIT 1`,
          { eid, slug }
        );
        if (!rows[0]) throw new AppError(404, 'Booth not found');
        entityId = rows[0].id as number;
        pageTemplate = pageTemplateFromConfig(rows[0].config_json);
      }

      const roomName = `evt${eid}_${kind}_${entityId}`.replace(/[^a-zA-Z0-9_]/g, '_');

      const token = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
        identity: randomUUID(),
        name: displayName,
        ttl: '8h',
      });
      token.addGrant({
        roomJoin: true,
        room: roomName,
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
      });

      ok(res, {
        token: await token.toJwt(),
        serverUrl: env.LIVEKIT_URL,
        roomName,
        pageTemplate,
      });
    })
  );

  return r;
}
