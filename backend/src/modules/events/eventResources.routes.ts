import { Router } from 'express';
import type { RowDataPacket } from 'mysql2';
import type { ResultSetHeader } from 'mysql2';
import { z } from 'zod';
import type { Env } from '../../config/env.js';
import type { DbPool } from '../../shared/database/pool.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { authMiddleware } from '../../shared/middleware/authMiddleware.js';
import { resolveTenantContext } from '../../shared/middleware/resolveTenantContext.js';
import { eventScopeMiddleware } from '../../shared/middleware/eventScope.js';
import { requireAnyPermission } from '../../shared/middleware/requirePermission.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { paginationQuerySchema, offsetLimit, listMeta } from '../../shared/utils/pagination.js';
import { ok, created } from '../../shared/utils/response.js';
import { AppError } from '../../shared/errors/AppError.js';
import { randomUUID } from 'crypto';

const reorderSchema = z.object({ orderedIds: z.array(z.coerce.number()).min(1) });

const configJsonSchema = z.record(z.string(), z.any()).optional().nullable();

function sc(env: Env, pool: DbPool) {
  return [authMiddleware(env), resolveTenantContext, eventScopeMiddleware(pool)] as const;
}

const joinFields = z.object({
  joinType: z.enum(['PLATFORM_LIVE', 'INFO_ONLY']).optional(),
  joinInstructions: z.string().optional().nullable(),
  startDatetime: z.string().optional().nullable(),
  endDatetime: z.string().optional().nullable(),
  moderatorName: z.string().optional().nullable(),
  moderatorEmail: z.string().optional().nullable(),
  moderatorPhone: z.string().optional().nullable(),
});

/** Optional URL / empty string → stored as NULL when empty */
const sessionWebinarUrlFields = z.object({
  webinarInviteUrl: z.string().max(2048).optional().nullable(),
  preRecordingWebinarUrl: z.string().max(2048).optional().nullable(),
});

function normalizeOptionalUrl(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  const t = String(v).trim();
  return t === '' ? null : t;
}

type JoinBody = z.infer<typeof joinFields>;
type BoothCreateBody = {
  zoneId: number;
  partnerId?: number | null;
  name: string;
  slug: string;
  boothType?: string;
  shortDescription?: string;
  longDescription?: string;
  sortOrder?: number;
  isFeatured?: boolean;
} & JoinBody;

type RoomCreateBody = {
  zoneId: number;
  name: string;
  slug: string;
  roomType?: string;
  assignedTeamLabel?: string | null;
  shortDescription?: string;
  longDescription?: string;
  sortOrder?: number;
  isFeatured?: boolean;
  queueEnabled?: boolean;
} & JoinBody;

type SessionCreateBody = {
  title: string;
  slug: string;
  sessionType?: string;
  zoneId?: number | null;
  roomId?: number | null;
  boothId?: number | null;
  shortDescription?: string;
  longDescription?: string;
  speakerLabel?: string;
  startDatetime: string;
  endDatetime: string;
  timezone?: string;
  sortOrder?: number;
  isFeatured?: boolean;
} & JoinBody;

export function createEventResourcesRouter(env: Env, pool: DbPool): Router {
  const r = Router({ mergeParams: true });

  /* ---------- Booths ---------- */
  r.get(
    '/booths',
    ...sc(env, pool),
    requireAnyPermission('booths.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM booths WHERE event_id = :eid AND deleted_at IS NULL ORDER BY sort_order, id`,
        { eid }
      );
      ok(res, rows);
    })
  );
  r.post(
    '/booths',
    ...sc(env, pool),
    requireAnyPermission('booths.manage'),
    validateBody(
      z
        .object({
          zoneId: z.coerce.number(),
          partnerId: z.coerce.number().optional().nullable(),
          name: z.string(),
          slug: z.string(),
          boothType: z.string().optional(),
          bannerUrl: z.string().optional().nullable(),
          logoUrl: z.string().optional().nullable(),
          shortDescription: z.string().optional(),
          longDescription: z.string().optional(),
          sortOrder: z.number().optional(),
          isFeatured: z.boolean().optional(),
          configJson: configJsonSchema,
        })
        .merge(joinFields)
    ),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const b = req.body as BoothCreateBody & {
        bannerUrl?: string | null;
        logoUrl?: string | null;
        configJson?: Record<string, unknown> | null;
      };
      const uuid = randomUUID();
      const cfg =
        'configJson' in b && b.configJson !== undefined
          ? b.configJson === null
            ? null
            : JSON.stringify(b.configJson)
          : null;
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO booths (uuid, tenant_id, event_id, zone_id, partner_id, name, slug, booth_type, banner_url, logo_url, short_description, long_description,
          join_type, join_link, backup_join_link, join_instructions, start_datetime, end_datetime, moderator_name, moderator_email, moderator_phone,
          sort_order, is_featured, booth_status, status, config_json, created_by)
         VALUES (:uuid, :tid, :eid, :zid, :pid, :name, :slug, :bt, :bnu, :lgu, :sd, :ld, :jt, :jl, :bj, :ji, :st, :en, :mn, :me, :mp, :so, :feat, 'SCHEDULED', 'ACTIVE', CAST(:cfg AS JSON), :cb)`,
        {
          uuid,
          tid,
          eid,
          zid: b.zoneId,
          pid: b.partnerId ?? null,
          name: b.name,
          slug: b.slug,
          bt: b.boothType ?? 'LENDER',
          bnu: b.bannerUrl ?? null,
          lgu: b.logoUrl ?? null,
          sd: b.shortDescription ?? null,
          ld: b.longDescription ?? null,
          jt: b.joinType ?? 'PLATFORM_LIVE',
          jl: null,
          bj: null,
          ji: b.joinInstructions ?? null,
          st: b.startDatetime ?? null,
          en: b.endDatetime ?? null,
          mn: b.moderatorName ?? null,
          me: b.moderatorEmail ?? null,
          mp: b.moderatorPhone ?? null,
          so: b.sortOrder ?? 0,
          feat: b.isFeatured ? 1 : 0,
          cfg,
          cb: req.user?.sub ?? null,
        }
      );
      created(res, { id: h.insertId, uuid });
    })
  );
  r.get(
    '/booths/:boothId',
    ...sc(env, pool),
    requireAnyPermission('booths.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const bid = Number(req.params.boothId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM booths WHERE id = :id AND event_id = :eid AND deleted_at IS NULL`,
        { id: bid, eid }
      );
      if (!rows[0]) throw new AppError(404, 'Booth not found');
      ok(res, rows[0]);
    })
  );
  r.put(
    '/booths/:boothId',
    ...sc(env, pool),
    requireAnyPermission('booths.manage'),
    validateBody(
      z
        .object({
          zoneId: z.coerce.number().optional(),
          partnerId: z.coerce.number().optional().nullable(),
          name: z.string().optional(),
          slug: z.string().optional(),
          boothType: z.string().optional(),
          bannerUrl: z.string().optional().nullable(),
          logoUrl: z.string().optional().nullable(),
          shortDescription: z.string().optional(),
          longDescription: z.string().optional(),
          sortOrder: z.number().optional(),
          isFeatured: z.boolean().optional(),
          boothStatus: z.string().optional(),
          configJson: configJsonSchema,
        })
        .merge(joinFields)
        .partial()
    ),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const bid = Number(req.params.boothId);
      const b = req.body as Record<string, unknown>;
      const cfgSet = 'configJson' in b ? 1 : 0;
      const cfgNull = 'configJson' in b && b.configJson === null ? 1 : 0;
      const cfgJson =
        'configJson' in b && b.configJson !== null && b.configJson !== undefined
          ? JSON.stringify(b.configJson)
          : null;
      await pool.execute(
        `UPDATE booths SET
          zone_id = COALESCE(:zid, zone_id), partner_id = COALESCE(:pid, partner_id),
          name = COALESCE(:name, name), slug = COALESCE(:slug, slug), booth_type = COALESCE(:bt, booth_type),
          banner_url = COALESCE(:bnu, banner_url), logo_url = COALESCE(:lgu, logo_url),
          short_description = COALESCE(:sd, short_description), long_description = COALESCE(:ld, long_description),
          join_type = COALESCE(:jt, join_type),
          join_instructions = COALESCE(:ji, join_instructions), start_datetime = COALESCE(:st, start_datetime), end_datetime = COALESCE(:en, end_datetime),
          moderator_name = COALESCE(:mn, moderator_name), moderator_email = COALESCE(:me, moderator_email), moderator_phone = COALESCE(:mp, moderator_phone),
          sort_order = COALESCE(:so, sort_order), is_featured = COALESCE(:feat, is_featured),
          booth_status = COALESCE(:bst, booth_status),
          config_json = IF(:cfgSet = 1, IF(:cfgNull = 1, NULL, CAST(:cfgJson AS JSON)), config_json),
          updated_by = :ub
         WHERE id = :id AND event_id = :eid`,
        {
          id: bid,
          eid,
          zid: (b.zoneId as number) ?? null,
          pid: b.partnerId === undefined ? null : (b.partnerId as number | null),
          name: (b.name as string) ?? null,
          slug: (b.slug as string) ?? null,
          bt: (b.boothType as string) ?? null,
          bnu: b.bannerUrl === undefined ? null : (b.bannerUrl as string | null),
          lgu: b.logoUrl === undefined ? null : (b.logoUrl as string | null),
          sd: (b.shortDescription as string) ?? null,
          ld: (b.longDescription as string) ?? null,
          jt: (b.joinType as string) ?? null,
          ji: (b.joinInstructions as string) ?? null,
          st: (b.startDatetime as string) ?? null,
          en: (b.endDatetime as string) ?? null,
          mn: (b.moderatorName as string) ?? null,
          me: (b.moderatorEmail as string) ?? null,
          mp: (b.moderatorPhone as string) ?? null,
          so: (b.sortOrder as number) ?? null,
          feat: b.isFeatured === undefined ? null : b.isFeatured ? 1 : 0,
          bst: (b.boothStatus as string) ?? null,
          cfgSet,
          cfgNull,
          cfgJson,
          ub: req.user?.sub ?? null,
        }
      );
      ok(res, { id: bid, updated: true });
    })
  );
  r.patch(
    '/booths/:boothId/status',
    ...sc(env, pool),
    requireAnyPermission('booths.manage'),
    validateBody(z.object({ status: z.string() })),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const bid = Number(req.params.boothId);
      await pool.execute(`UPDATE booths SET status = :st WHERE id = :id AND event_id = :eid`, {
        st: (req.body as { status: string }).status,
        id: bid,
        eid,
      });
      ok(res, { id: bid });
    })
  );
  r.delete(
    '/booths/:boothId',
    ...sc(env, pool),
    requireAnyPermission('booths.manage'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const bid = Number(req.params.boothId);
      await pool.execute(`UPDATE booths SET deleted_at = NOW(3) WHERE id = :id AND event_id = :eid`, { id: bid, eid });
      ok(res, { deleted: true });
    })
  );
  r.patch(
    '/booths/reorder',
    ...sc(env, pool),
    requireAnyPermission('booths.manage'),
    validateBody(reorderSchema),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      let o = 0;
      for (const id of (req.body as z.infer<typeof reorderSchema>).orderedIds) {
        await pool.execute(`UPDATE booths SET sort_order = :o WHERE id = :id AND event_id = :eid`, { o: o++, id, eid });
      }
      ok(res, { reordered: true });
    })
  );

  /* ---------- Rooms ---------- */
  r.get(
    '/rooms',
    ...sc(env, pool),
    requireAnyPermission('rooms.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM rooms WHERE event_id = :eid AND deleted_at IS NULL ORDER BY sort_order, id`,
        { eid }
      );
      ok(res, rows);
    })
  );
  r.post(
    '/rooms',
    ...sc(env, pool),
    requireAnyPermission('rooms.manage'),
    validateBody(
      z
        .object({
          zoneId: z.coerce.number(),
          name: z.string(),
          slug: z.string(),
          roomType: z.string().optional(),
          assignedTeamLabel: z.string().optional().nullable(),
          shortDescription: z.string().optional(),
          longDescription: z.string().optional(),
          sortOrder: z.number().optional(),
          isFeatured: z.boolean().optional(),
          queueEnabled: z.boolean().optional(),
          configJson: configJsonSchema,
        })
        .merge(joinFields)
    ),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const b = req.body as RoomCreateBody & { configJson?: Record<string, unknown> | null };
      const uuid = randomUUID();
      const cfg =
        'configJson' in b && b.configJson !== undefined
          ? b.configJson === null
            ? null
            : JSON.stringify(b.configJson)
          : null;
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO rooms (uuid, tenant_id, event_id, zone_id, name, slug, room_type, assigned_team_label, short_description, long_description,
          join_type, join_link, backup_join_link, join_instructions, start_datetime, end_datetime, moderator_name, moderator_email, moderator_phone,
          sort_order, is_featured, queue_enabled, room_status, status, config_json, created_by)
         VALUES (:uuid, :tid, :eid, :zid, :name, :slug, :rt, :tl, :sd, :ld, :jt, :jl, :bj, :ji, :st, :en, :mn, :me, :mp, :so, :feat, :qe, 'SCHEDULED', 'ACTIVE', CAST(:cfg AS JSON), :cb)`,
        {
          uuid,
          tid,
          eid,
          zid: b.zoneId,
          name: b.name,
          slug: b.slug,
          rt: b.roomType ?? 'COUNSELLOR',
          tl: b.assignedTeamLabel ?? null,
          sd: b.shortDescription ?? null,
          ld: b.longDescription ?? null,
          jt: b.joinType ?? 'PLATFORM_LIVE',
          jl: null,
          bj: null,
          ji: b.joinInstructions ?? null,
          st: b.startDatetime ?? null,
          en: b.endDatetime ?? null,
          mn: b.moderatorName ?? null,
          me: b.moderatorEmail ?? null,
          mp: b.moderatorPhone ?? null,
          so: b.sortOrder ?? 0,
          feat: b.isFeatured ? 1 : 0,
          qe: b.queueEnabled ? 1 : 0,
          cfg,
          cb: req.user?.sub ?? null,
        }
      );
      created(res, { id: h.insertId, uuid });
    })
  );
  r.get(
    '/rooms/:roomId',
    ...sc(env, pool),
    requireAnyPermission('rooms.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const rid = Number(req.params.roomId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM rooms WHERE id = :id AND event_id = :eid AND deleted_at IS NULL`,
        { id: rid, eid }
      );
      if (!rows[0]) throw new AppError(404, 'Room not found');
      ok(res, rows[0]);
    })
  );
  r.put(
    '/rooms/:roomId',
    ...sc(env, pool),
    requireAnyPermission('rooms.manage'),
    validateBody(
      z
        .object({
          zoneId: z.coerce.number().optional(),
          name: z.string().optional(),
          slug: z.string().optional(),
          roomType: z.string().optional(),
          assignedTeamLabel: z.string().optional().nullable(),
          shortDescription: z.string().optional(),
          longDescription: z.string().optional(),
          sortOrder: z.number().optional(),
          isFeatured: z.boolean().optional(),
          queueEnabled: z.boolean().optional(),
          configJson: configJsonSchema,
        })
        .merge(joinFields)
        .partial()
    ),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const rid = Number(req.params.roomId);
      const b = req.body as Record<string, unknown>;
      const cfgSet = 'configJson' in b ? 1 : 0;
      const cfgNull = 'configJson' in b && b.configJson === null ? 1 : 0;
      const cfgJson =
        'configJson' in b && b.configJson !== null && b.configJson !== undefined
          ? JSON.stringify(b.configJson)
          : null;
      await pool.execute(
        `UPDATE rooms SET
          zone_id = COALESCE(:zid, zone_id), name = COALESCE(:name, name), slug = COALESCE(:slug, slug), room_type = COALESCE(:rt, room_type),
          assigned_team_label = COALESCE(:tl, assigned_team_label), short_description = COALESCE(:sd, short_description), long_description = COALESCE(:ld, long_description),
          join_type = COALESCE(:jt, join_type),
          join_instructions = COALESCE(:ji, join_instructions), start_datetime = COALESCE(:st, start_datetime), end_datetime = COALESCE(:en, end_datetime),
          moderator_name = COALESCE(:mn, moderator_name), moderator_email = COALESCE(:me, moderator_email), moderator_phone = COALESCE(:mp, moderator_phone),
          sort_order = COALESCE(:so, sort_order), is_featured = COALESCE(:feat, is_featured), queue_enabled = COALESCE(:qe, queue_enabled),
          config_json = IF(:cfgSet = 1, IF(:cfgNull = 1, NULL, CAST(:cfgJson AS JSON)), config_json),
          updated_by = :ub
         WHERE id = :id AND event_id = :eid`,
        {
          id: rid,
          eid,
          zid: (b.zoneId as number) ?? null,
          name: (b.name as string) ?? null,
          slug: (b.slug as string) ?? null,
          rt: (b.roomType as string) ?? null,
          tl: (b.assignedTeamLabel as string) ?? null,
          sd: (b.shortDescription as string) ?? null,
          ld: (b.longDescription as string) ?? null,
          jt: (b.joinType as string) ?? null,
          ji: (b.joinInstructions as string) ?? null,
          st: (b.startDatetime as string) ?? null,
          en: (b.endDatetime as string) ?? null,
          mn: (b.moderatorName as string) ?? null,
          me: (b.moderatorEmail as string) ?? null,
          mp: (b.moderatorPhone as string) ?? null,
          so: (b.sortOrder as number) ?? null,
          feat: b.isFeatured === undefined ? null : b.isFeatured ? 1 : 0,
          qe: b.queueEnabled === undefined ? null : b.queueEnabled ? 1 : 0,
          cfgSet,
          cfgNull,
          cfgJson,
          ub: req.user?.sub ?? null,
        }
      );
      ok(res, { id: rid, updated: true });
    })
  );
  r.patch(
    '/rooms/:roomId/status',
    ...sc(env, pool),
    requireAnyPermission('rooms.manage'),
    validateBody(z.object({ status: z.string() })),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const rid = Number(req.params.roomId);
      await pool.execute(`UPDATE rooms SET status = :st WHERE id = :id AND event_id = :eid`, {
        st: (req.body as { status: string }).status,
        id: rid,
        eid,
      });
      ok(res, { id: rid });
    })
  );
  r.delete(
    '/rooms/:roomId',
    ...sc(env, pool),
    requireAnyPermission('rooms.manage'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const rid = Number(req.params.roomId);
      await pool.execute(`UPDATE rooms SET deleted_at = NOW(3) WHERE id = :id AND event_id = :eid`, { id: rid, eid });
      ok(res, { deleted: true });
    })
  );
  r.patch(
    '/rooms/reorder',
    ...sc(env, pool),
    requireAnyPermission('rooms.manage'),
    validateBody(reorderSchema),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      let o = 0;
      for (const id of (req.body as z.infer<typeof reorderSchema>).orderedIds) {
        await pool.execute(`UPDATE rooms SET sort_order = :o WHERE id = :id AND event_id = :eid`, { o: o++, id, eid });
      }
      ok(res, { reordered: true });
    })
  );

  /* ---------- Sessions ---------- */
  r.get(
    '/sessions',
    ...sc(env, pool),
    requireAnyPermission('sessions.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM sessions WHERE event_id = :eid AND deleted_at IS NULL ORDER BY start_datetime`,
        { eid }
      );
      ok(res, rows);
    })
  );
  r.post(
    '/sessions',
    ...sc(env, pool),
    requireAnyPermission('sessions.manage'),
    validateBody(
      z
        .object({
          title: z.string(),
          slug: z.string(),
          sessionType: z.string().optional(),
          zoneId: z.coerce.number().optional().nullable(),
          roomId: z.coerce.number().optional().nullable(),
          boothId: z.coerce.number().optional().nullable(),
          shortDescription: z.string().optional(),
          longDescription: z.string().optional(),
          speakerLabel: z.string().optional(),
          startDatetime: z.string(),
          endDatetime: z.string(),
          timezone: z.string().optional(),
          sortOrder: z.number().optional(),
          isFeatured: z.boolean().optional(),
          configJson: configJsonSchema,
        })
        .merge(joinFields)
        .merge(sessionWebinarUrlFields)
    ),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const b = req.body as SessionCreateBody & {
        configJson?: Record<string, unknown> | null;
        webinarInviteUrl?: string | null;
        preRecordingWebinarUrl?: string | null;
      };
      const uuid = randomUUID();
      const cfg =
        'configJson' in b && b.configJson !== undefined
          ? b.configJson === null
            ? null
            : JSON.stringify(b.configJson)
          : null;
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO sessions (uuid, tenant_id, event_id, zone_id, room_id, booth_id, title, slug, session_type, short_description, long_description, speaker_label,
          start_datetime, end_datetime, timezone, join_type, join_link, backup_join_link, join_instructions, webinar_invite_url, pre_recording_webinar_url, sort_order, is_featured, config_json, session_status, status, created_by)
         VALUES (:uuid, :tid, :eid, :zid, :rid, :bid, :title, :slug, :stt, :sd, :ld, :sl, :sdt, :edt, :tz, :jt, :jl, :bj, :ji, :wiu, :pru, :so, :feat, CAST(:cfg AS JSON), 'SCHEDULED', 'ACTIVE', :cb)`,
        {
          uuid,
          tid,
          eid,
          zid: b.zoneId ?? null,
          rid: b.roomId ?? null,
          bid: b.boothId ?? null,
          title: b.title,
          slug: b.slug,
          stt: b.sessionType ?? 'WEBINAR',
          sd: b.shortDescription ?? null,
          ld: b.longDescription ?? null,
          sl: b.speakerLabel ?? null,
          sdt: b.startDatetime,
          edt: b.endDatetime,
          tz: b.timezone ?? 'Asia/Kolkata',
          jt: b.joinType ?? 'PLATFORM_LIVE',
          jl: null,
          bj: null,
          ji: b.joinInstructions ?? null,
          wiu: normalizeOptionalUrl(b.webinarInviteUrl),
          pru: normalizeOptionalUrl(b.preRecordingWebinarUrl),
          so: b.sortOrder ?? 0,
          feat: b.isFeatured ? 1 : 0,
          cfg,
          cb: req.user?.sub ?? null,
        }
      );
      created(res, { id: h.insertId, uuid });
    })
  );
  r.get(
    '/sessions/:sessionId',
    ...sc(env, pool),
    requireAnyPermission('sessions.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const sid = Number(req.params.sessionId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM sessions WHERE id = :id AND event_id = :eid AND deleted_at IS NULL`,
        { id: sid, eid }
      );
      if (!rows[0]) throw new AppError(404, 'Session not found');
      ok(res, rows[0]);
    })
  );
  r.put(
    '/sessions/:sessionId',
    ...sc(env, pool),
    requireAnyPermission('sessions.manage'),
    validateBody(
      z
        .object({
          title: z.string().optional(),
          slug: z.string().optional(),
          sessionType: z.string().optional(),
          zoneId: z.coerce.number().optional().nullable(),
          roomId: z.coerce.number().optional().nullable(),
          boothId: z.coerce.number().optional().nullable(),
          shortDescription: z.string().optional(),
          longDescription: z.string().optional(),
          speakerLabel: z.string().optional(),
          startDatetime: z.string().optional(),
          endDatetime: z.string().optional(),
          timezone: z.string().optional(),
          sortOrder: z.number().optional(),
          isFeatured: z.boolean().optional(),
          configJson: configJsonSchema,
        })
        .merge(joinFields)
        .merge(sessionWebinarUrlFields)
        .partial()
    ),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const sid = Number(req.params.sessionId);
      const b = req.body as Record<string, unknown>;
      const wiuSet = Object.prototype.hasOwnProperty.call(b, 'webinarInviteUrl') ? 1 : 0;
      const pruSet = Object.prototype.hasOwnProperty.call(b, 'preRecordingWebinarUrl') ? 1 : 0;
      const cfgSet = 'configJson' in b ? 1 : 0;
      const cfgNull = 'configJson' in b && b.configJson === null ? 1 : 0;
      const cfgJson =
        'configJson' in b && b.configJson !== null && b.configJson !== undefined
          ? JSON.stringify(b.configJson)
          : null;
      await pool.execute(
        `UPDATE sessions SET
          zone_id = COALESCE(:zid, zone_id), room_id = COALESCE(:rid, room_id), booth_id = COALESCE(:bid, booth_id),
          title = COALESCE(:title, title), slug = COALESCE(:slug, slug), session_type = COALESCE(:stt, session_type),
          short_description = COALESCE(:sd, short_description), long_description = COALESCE(:ld, long_description), speaker_label = COALESCE(:sl, speaker_label),
          start_datetime = COALESCE(:sdt, start_datetime), end_datetime = COALESCE(:edt, end_datetime), timezone = COALESCE(:tz, timezone),
          join_type = COALESCE(:jt, join_type), join_instructions = COALESCE(:ji, join_instructions),
          webinar_invite_url = IF(:wiuSet = 1, :wiu, webinar_invite_url),
          pre_recording_webinar_url = IF(:pruSet = 1, :pru, pre_recording_webinar_url),
          sort_order = COALESCE(:so, sort_order), is_featured = COALESCE(:feat, is_featured),
          config_json = IF(:cfgSet = 1, IF(:cfgNull = 1, NULL, CAST(:cfgJson AS JSON)), config_json),
          updated_by = :ub
         WHERE id = :id AND event_id = :eid`,
        {
          id: sid,
          eid,
          zid: b.zoneId === undefined ? null : (b.zoneId as number | null),
          rid: b.roomId === undefined ? null : (b.roomId as number | null),
          bid: b.boothId === undefined ? null : (b.boothId as number | null),
          title: (b.title as string) ?? null,
          slug: (b.slug as string) ?? null,
          stt: (b.sessionType as string) ?? null,
          sd: (b.shortDescription as string) ?? null,
          ld: (b.longDescription as string) ?? null,
          sl: (b.speakerLabel as string) ?? null,
          sdt: (b.startDatetime as string) ?? null,
          edt: (b.endDatetime as string) ?? null,
          tz: (b.timezone as string) ?? null,
          jt: (b.joinType as string) ?? null,
          ji: (b.joinInstructions as string) ?? null,
          wiuSet,
          wiu: wiuSet ? normalizeOptionalUrl(b.webinarInviteUrl) : null,
          pruSet,
          pru: pruSet ? normalizeOptionalUrl(b.preRecordingWebinarUrl) : null,
          so: (b.sortOrder as number) ?? null,
          feat: b.isFeatured === undefined ? null : b.isFeatured ? 1 : 0,
          cfgSet,
          cfgNull,
          cfgJson,
          ub: req.user?.sub ?? null,
        }
      );
      ok(res, { id: sid, updated: true });
    })
  );
  r.patch(
    '/sessions/:sessionId/status',
    ...sc(env, pool),
    requireAnyPermission('sessions.manage'),
    validateBody(z.object({ status: z.string() })),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const sid = Number(req.params.sessionId);
      await pool.execute(`UPDATE sessions SET status = :st WHERE id = :id AND event_id = :eid`, {
        st: (req.body as { status: string }).status,
        id: sid,
        eid,
      });
      ok(res, { id: sid });
    })
  );
  r.delete(
    '/sessions/:sessionId',
    ...sc(env, pool),
    requireAnyPermission('sessions.manage'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const sid = Number(req.params.sessionId);
      await pool.execute(`UPDATE sessions SET deleted_at = NOW(3) WHERE id = :id AND event_id = :eid`, { id: sid, eid });
      ok(res, { deleted: true });
    })
  );
  r.patch(
    '/sessions/reorder',
    ...sc(env, pool),
    requireAnyPermission('sessions.manage'),
    validateBody(reorderSchema),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      let o = 0;
      for (const id of (req.body as z.infer<typeof reorderSchema>).orderedIds) {
        await pool.execute(`UPDATE sessions SET sort_order = :o WHERE id = :id AND event_id = :eid`, { o: o++, id, eid });
      }
      ok(res, { reordered: true });
    })
  );

  /* ---------- Registrations (admin) ---------- */
  r.get(
    '/registrations',
    ...sc(env, pool),
    requireAnyPermission('registrations.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const q = paginationQuerySchema.parse(req.query);
      const { limit, offset } = offsetLimit(q);
      const [c] = await pool.query<(RowDataPacket & { n: number })[]>(
        `SELECT COUNT(*) AS n FROM event_registrations WHERE tenant_id = ? AND event_id = ?`,
        [tid, eid]
      );
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM event_registrations WHERE tenant_id = ? AND event_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        [tid, eid, limit, offset]
      );
      ok(res, { items: rows, meta: listMeta(Number(c[0]?.n ?? 0), q) });
    })
  );
  r.get(
    '/registrations/:registrationId',
    ...sc(env, pool),
    requireAnyPermission('registrations.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const rid = Number(req.params.registrationId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM event_registrations WHERE id = :id AND tenant_id = :tid AND event_id = :eid`,
        { id: rid, tid, eid }
      );
      if (!rows[0]) throw new AppError(404, 'Not found');
      ok(res, rows[0]);
    })
  );
  r.put(
    '/registrations/:registrationId',
    ...sc(env, pool),
    requireAnyPermission('registrations.manage'),
    validateBody(z.record(z.string(), z.any())),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const rid = Number(req.params.registrationId);
      const b = req.body as Record<string, unknown>;
      await pool.execute(
        `UPDATE event_registrations SET
          full_name = COALESCE(:fn, full_name), email = COALESCE(:em, email), phone = COALESCE(:ph, phone),
          notes = COALESCE(:notes, notes), registration_status = COALESCE(:st, registration_status)
         WHERE id = :id AND tenant_id = :tid AND event_id = :eid`,
        {
          id: rid,
          tid,
          eid,
          fn: (b.fullName as string) ?? null,
          em: (b.email as string) ?? null,
          ph: (b.phone as string) ?? null,
          notes: (b.notes as string) ?? null,
          st: (b.registrationStatus as string) ?? null,
        }
      );
      ok(res, { id: rid, updated: true });
    })
  );
  r.patch(
    '/registrations/:registrationId/status',
    ...sc(env, pool),
    requireAnyPermission('registrations.manage'),
    validateBody(z.object({ status: z.string() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const rid = Number(req.params.registrationId);
      await pool.execute(
        `UPDATE event_registrations SET registration_status = :st WHERE id = :id AND tenant_id = :tid AND event_id = :eid`,
        { st: (req.body as { status: string }).status, id: rid, tid, eid }
      );
      ok(res, { id: rid });
    })
  );

  /* ---------- Lead forms ---------- */
  r.get(
    '/forms',
    ...sc(env, pool),
    requireAnyPermission('forms.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const [rows] = await pool.execute<RowDataPacket[]>(`SELECT * FROM lead_forms WHERE event_id = :eid`, { eid });
      ok(res, rows);
    })
  );
  r.post(
    '/forms',
    ...sc(env, pool),
    requireAnyPermission('forms.manage'),
    validateBody(
      z.object({
        name: z.string(),
        slug: z.string(),
        formType: z.string().optional(),
        title: z.string(),
        description: z.string().optional(),
        successMessage: z.string().optional(),
        submitButtonLabel: z.string().optional(),
      })
    ),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const b = req.body as {
        name: string;
        slug: string;
        formType?: string;
        title: string;
        description?: string;
        successMessage?: string;
        submitButtonLabel?: string;
      };
      const uuid = randomUUID();
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO lead_forms (uuid, tenant_id, event_id, name, slug, form_type, title, description, success_message, submit_button_label, status, created_by)
         VALUES (:uuid, :tid, :eid, :name, :slug, :ft, :title, :desc, :sm, :sbl, 'ACTIVE', :cb)`,
        {
          uuid,
          tid,
          eid,
          name: b.name,
          slug: b.slug,
          ft: b.formType ?? 'GENERIC',
          title: b.title,
          desc: b.description ?? null,
          sm: b.successMessage ?? null,
          sbl: b.submitButtonLabel ?? null,
          cb: req.user?.sub ?? null,
        }
      );
      created(res, { id: h.insertId, uuid });
    })
  );
  r.get(
    '/forms/:formId',
    ...sc(env, pool),
    requireAnyPermission('forms.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const fid = Number(req.params.formId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM lead_forms WHERE id = :id AND event_id = :eid`,
        { id: fid, eid }
      );
      if (!rows[0]) throw new AppError(404, 'Form not found');
      ok(res, rows[0]);
    })
  );
  r.put(
    '/forms/:formId',
    ...sc(env, pool),
    requireAnyPermission('forms.manage'),
    validateBody(
      z.object({
        name: z.string().optional(),
        slug: z.string().optional(),
        title: z.string().optional(),
        description: z.string().optional(),
        successMessage: z.string().optional(),
        submitButtonLabel: z.string().optional(),
        status: z.string().optional(),
      })
    ),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const fid = Number(req.params.formId);
      const b = req.body as Record<string, unknown>;
      await pool.execute(
        `UPDATE lead_forms SET
          name = COALESCE(:name, name), slug = COALESCE(:slug, slug), title = COALESCE(:title, title),
          description = COALESCE(:desc, description), success_message = COALESCE(:sm, success_message),
          submit_button_label = COALESCE(:sbl, submit_button_label), status = COALESCE(:st, status), updated_by = :ub
         WHERE id = :id AND event_id = :eid`,
        {
          id: fid,
          eid,
          name: (b.name as string) ?? null,
          slug: (b.slug as string) ?? null,
          title: (b.title as string) ?? null,
          desc: (b.description as string) ?? null,
          sm: (b.successMessage as string) ?? null,
          sbl: (b.submitButtonLabel as string) ?? null,
          st: (b.status as string) ?? null,
          ub: req.user?.sub ?? null,
        }
      );
      ok(res, { id: fid, updated: true });
    })
  );
  r.delete(
    '/forms/:formId',
    ...sc(env, pool),
    requireAnyPermission('forms.manage'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const fid = Number(req.params.formId);
      await pool.execute(`DELETE FROM lead_forms WHERE id = :id AND event_id = :eid`, { id: fid, eid });
      ok(res, { deleted: true });
    })
  );

  /* ---------- Leads (admin) ---------- */
  r.get(
    '/leads',
    ...sc(env, pool),
    requireAnyPermission('leads.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const q = paginationQuerySchema.parse(req.query);
      const { limit, offset } = offsetLimit(q);
      const [c] = await pool.query<(RowDataPacket & { n: number })[]>(
        `SELECT COUNT(*) AS n FROM lead_submissions WHERE tenant_id = ? AND event_id = ?`,
        [tid, eid]
      );
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM lead_submissions WHERE tenant_id = ? AND event_id = ? ORDER BY submitted_at DESC LIMIT ? OFFSET ?`,
        [tid, eid, limit, offset]
      );
      ok(res, { items: rows, meta: listMeta(Number(c[0]?.n ?? 0), q) });
    })
  );
  r.get(
    '/leads/:leadId',
    ...sc(env, pool),
    requireAnyPermission('leads.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const lid = Number(req.params.leadId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM lead_submissions WHERE id = :id AND tenant_id = :tid AND event_id = :eid`,
        { id: lid, tid, eid }
      );
      if (!rows[0]) throw new AppError(404, 'Not found');
      ok(res, rows[0]);
    })
  );
  r.put(
    '/leads/:leadId',
    ...sc(env, pool),
    requireAnyPermission('leads.manage'),
    validateBody(z.object({ notes: z.string().optional() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const lid = Number(req.params.leadId);
      const { notes } = req.body as { notes?: string };
      await pool.execute(`UPDATE lead_submissions SET notes = COALESCE(:n, notes) WHERE id = :id AND tenant_id = :tid AND event_id = :eid`, {
        n: notes ?? null,
        id: lid,
        tid,
        eid,
      });
      ok(res, { id: lid, updated: true });
    })
  );
  r.patch(
    '/leads/:leadId/status',
    ...sc(env, pool),
    requireAnyPermission('leads.manage'),
    validateBody(z.object({ status: z.string() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const lid = Number(req.params.leadId);
      await pool.execute(
        `UPDATE lead_submissions SET submission_status = :st WHERE id = :id AND tenant_id = :tid AND event_id = :eid`,
        { st: (req.body as { status: string }).status, id: lid, tid, eid }
      );
      ok(res, { id: lid });
    })
  );
  r.patch(
    '/leads/:leadId/assign',
    ...sc(env, pool),
    requireAnyPermission('leads.manage'),
    validateBody(z.object({ assignedTo: z.coerce.number().nullable() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const lid = Number(req.params.leadId);
      await pool.execute(
        `UPDATE lead_submissions SET assigned_to = :a WHERE id = :id AND tenant_id = :tid AND event_id = :eid`,
        { a: (req.body as { assignedTo: number | null }).assignedTo, id: lid, tid, eid }
      );
      ok(res, { id: lid });
    })
  );

  /* ---------- FAQs ---------- */
  r.get(
    '/faqs',
    ...sc(env, pool),
    requireAnyPermission('faqs.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const tid = req.tenantId!;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM faqs WHERE event_id = :eid AND tenant_id = :tid ORDER BY sort_order`,
        { eid, tid }
      );
      ok(res, rows);
    })
  );
  r.post(
    '/faqs',
    ...sc(env, pool),
    requireAnyPermission('faqs.manage'),
    validateBody(z.object({ question: z.string(), answer: z.string(), category: z.string().optional(), sortOrder: z.number().optional() })),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const tid = req.tenantId!;
      const b = req.body as { question: string; answer: string; category?: string; sortOrder?: number };
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO faqs (tenant_id, event_id, category, question, answer, sort_order, is_visible, created_by)
         VALUES (:tid, :eid, :cat, :q, :a, :so, 1, :cb)`,
        {
          tid,
          eid,
          cat: b.category ?? null,
          q: b.question,
          a: b.answer,
          so: b.sortOrder ?? 0,
          cb: req.user?.sub ?? null,
        }
      );
      created(res, { id: h.insertId });
    })
  );
  r.put(
    '/faqs/:faqId',
    ...sc(env, pool),
    requireAnyPermission('faqs.manage'),
    validateBody(z.object({ question: z.string().optional(), answer: z.string().optional(), category: z.string().optional(), sortOrder: z.number().optional(), isVisible: z.boolean().optional() })),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const tid = req.tenantId!;
      const fid = Number(req.params.faqId);
      const b = req.body as Record<string, unknown>;
      await pool.execute(
        `UPDATE faqs SET
          question = COALESCE(:q, question), answer = COALESCE(:a, answer), category = COALESCE(:cat, category),
          sort_order = COALESCE(:so, sort_order), is_visible = COALESCE(:vis, is_visible), updated_by = :ub
         WHERE id = :id AND event_id = :eid AND tenant_id = :tid`,
        {
          id: fid,
          eid,
          tid,
          q: (b.question as string) ?? null,
          a: (b.answer as string) ?? null,
          cat: (b.category as string) ?? null,
          so: (b.sortOrder as number) ?? null,
          vis: b.isVisible === undefined ? null : b.isVisible ? 1 : 0,
          ub: req.user?.sub ?? null,
        }
      );
      ok(res, { id: fid, updated: true });
    })
  );
  r.delete(
    '/faqs/:faqId',
    ...sc(env, pool),
    requireAnyPermission('faqs.manage'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const tid = req.tenantId!;
      const fid = Number(req.params.faqId);
      await pool.execute(`DELETE FROM faqs WHERE id = :id AND event_id = :eid AND tenant_id = :tid`, {
        id: fid,
        eid,
        tid,
      });
      ok(res, { deleted: true });
    })
  );

  /* ---------- Announcements ---------- */
  r.get(
    '/announcements',
    ...sc(env, pool),
    requireAnyPermission('announcements.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const tid = req.tenantId!;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM announcements WHERE event_id = :eid AND tenant_id = :tid ORDER BY priority DESC, id DESC`,
        { eid, tid }
      );
      ok(res, rows);
    })
  );
  r.post(
    '/announcements',
    ...sc(env, pool),
    requireAnyPermission('announcements.manage'),
    validateBody(z.object({ title: z.string(), message: z.string(), announcementType: z.string().optional(), priority: z.number().optional() })),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const tid = req.tenantId!;
      const b = req.body as { title: string; message: string; announcementType?: string; priority?: number };
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO announcements (tenant_id, event_id, title, message, announcement_type, priority, is_visible, created_by)
         VALUES (:tid, :eid, :ti, :msg, :at, :pr, 1, :cb)`,
        {
          tid,
          eid,
          ti: b.title,
          msg: b.message,
          at: b.announcementType ?? 'INFO',
          pr: b.priority ?? 0,
          cb: req.user?.sub ?? null,
        }
      );
      created(res, { id: h.insertId });
    })
  );
  r.put(
    '/announcements/:announcementId',
    ...sc(env, pool),
    requireAnyPermission('announcements.manage'),
    validateBody(z.object({ title: z.string().optional(), message: z.string().optional(), priority: z.number().optional(), isVisible: z.boolean().optional() })),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const tid = req.tenantId!;
      const aid = Number(req.params.announcementId);
      const b = req.body as Record<string, unknown>;
      await pool.execute(
        `UPDATE announcements SET
          title = COALESCE(:ti, title), message = COALESCE(:msg, message), priority = COALESCE(:pr, priority),
          is_visible = COALESCE(:vis, is_visible), updated_by = :ub
         WHERE id = :id AND event_id = :eid AND tenant_id = :tid`,
        {
          id: aid,
          eid,
          tid,
          ti: (b.title as string) ?? null,
          msg: (b.message as string) ?? null,
          pr: (b.priority as number) ?? null,
          vis: b.isVisible === undefined ? null : b.isVisible ? 1 : 0,
          ub: req.user?.sub ?? null,
        }
      );
      ok(res, { id: aid, updated: true });
    })
  );
  r.delete(
    '/announcements/:announcementId',
    ...sc(env, pool),
    requireAnyPermission('announcements.manage'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const tid = req.tenantId!;
      const aid = Number(req.params.announcementId);
      await pool.execute(`DELETE FROM announcements WHERE id = :id AND event_id = :eid AND tenant_id = :tid`, {
        id: aid,
        eid,
        tid,
      });
      ok(res, { deleted: true });
    })
  );

  /* ---------- Callback requests (admin) ---------- */
  r.get(
    '/callback-requests',
    ...sc(env, pool),
    requireAnyPermission('callbacks.manage'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM callback_requests WHERE tenant_id = :tid AND event_id = :eid ORDER BY created_at DESC`,
        { tid, eid }
      );
      ok(res, rows);
    })
  );
  r.patch(
    '/callback-requests/:requestId/status',
    ...sc(env, pool),
    requireAnyPermission('callbacks.manage'),
    validateBody(z.object({ status: z.string() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const rid = Number(req.params.requestId);
      await pool.execute(
        `UPDATE callback_requests SET status = :st WHERE id = :id AND tenant_id = :tid AND event_id = :eid`,
        { st: (req.body as { status: string }).status, id: rid, tid, eid }
      );
      ok(res, { id: rid });
    })
  );

  /* ---------- Bookmarks ---------- */
  r.get(
    '/bookmarks',
    ...sc(env, pool),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const uid = req.user!.sub;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM bookmarks WHERE tenant_id = :tid AND event_id = :eid AND user_id = :uid`,
        { tid, eid, uid }
      );
      ok(res, rows);
    })
  );
  r.post(
    '/bookmarks',
    ...sc(env, pool),
    validateBody(z.object({ targetType: z.string(), targetId: z.coerce.number() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const uid = req.user!.sub;
      const b = req.body as { targetType: string; targetId: number };
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT IGNORE INTO bookmarks (tenant_id, event_id, user_id, target_type, target_id) VALUES (:tid, :eid, :uid, :tt, :tid2)`,
        { tid, eid, uid, tt: b.targetType, tid2: b.targetId }
      );
      created(res, { id: h.insertId || b.targetId });
    })
  );
  r.delete(
    '/bookmarks/:bookmarkId',
    ...sc(env, pool),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const uid = req.user!.sub;
      const bid = Number(req.params.bookmarkId);
      await pool.execute(`DELETE FROM bookmarks WHERE id = :id AND tenant_id = :tid AND event_id = :eid AND user_id = :uid`, {
        id: bid,
        tid,
        eid,
        uid,
      });
      ok(res, { deleted: true });
    })
  );

  return r;
}
