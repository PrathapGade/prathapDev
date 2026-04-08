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

function scoped(env: Env, pool: DbPool) {
  const chain = [authMiddleware(env), resolveTenantContext, eventScopeMiddleware(pool)] as const;
  return chain;
}

export function createEventNestedRouter(env: Env, pool: DbPool): Router {
  const r = Router({ mergeParams: true });

  /* ---------- Sections ---------- */
  r.get(
    '/sections',
    ...scoped(env, pool),
    requireAnyPermission('sections.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM event_sections WHERE event_id = :eid ORDER BY sort_order, id`,
        { eid }
      );
      ok(res, rows);
    })
  );
  r.post(
    '/sections',
    ...scoped(env, pool),
    requireAnyPermission('sections.manage'),
    validateBody(
      z.object({
        sectionType: z.string(),
        title: z.string().optional(),
        subtitle: z.string().optional(),
        configJson: z.record(z.string(), z.any()).optional(),
        sortOrder: z.number().optional(),
        isVisible: z.boolean().optional(),
      })
    ),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const b = req.body as {
        sectionType: string;
        title?: string;
        subtitle?: string;
        configJson?: Record<string, unknown>;
        sortOrder?: number;
        isVisible?: boolean;
      };
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO event_sections (event_id, section_type, title, subtitle, config_json, sort_order, is_visible)
         VALUES (:eid, :st, :ti, :su, CAST(:cj AS JSON), :so, :vis)`,
        {
          eid,
          st: b.sectionType,
          ti: b.title ?? null,
          su: b.subtitle ?? null,
          cj: b.configJson ? JSON.stringify(b.configJson) : null,
          so: b.sortOrder ?? 0,
          vis: b.isVisible === false ? 0 : 1,
        }
      );
      created(res, { id: h.insertId });
    })
  );
  r.put(
    '/sections/:sectionId',
    ...scoped(env, pool),
    requireAnyPermission('sections.manage'),
    validateBody(
      z.object({
        sectionType: z.string().optional(),
        title: z.string().optional(),
        subtitle: z.string().optional(),
        configJson: z.record(z.string(), z.any()).optional(),
        sortOrder: z.number().optional(),
        isVisible: z.boolean().optional(),
      })
    ),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const sid = Number(req.params.sectionId);
      const b = req.body as {
        sectionType?: string;
        title?: string;
        subtitle?: string;
        configJson?: Record<string, unknown>;
        sortOrder?: number;
        isVisible?: boolean;
      };
      await pool.execute(
        `UPDATE event_sections SET
          section_type = COALESCE(:st, section_type),
          title = COALESCE(:ti, title),
          subtitle = COALESCE(:su, subtitle),
          config_json = COALESCE(CAST(:cj AS JSON), config_json),
          sort_order = COALESCE(:so, sort_order),
          is_visible = COALESCE(:vis, is_visible)
         WHERE id = :sid AND event_id = :eid`,
        {
          sid,
          eid,
          st: b.sectionType ?? null,
          ti: b.title ?? null,
          su: b.subtitle ?? null,
          cj: b.configJson ? JSON.stringify(b.configJson) : null,
          so: b.sortOrder ?? null,
          vis: b.isVisible === undefined ? null : b.isVisible ? 1 : 0,
        }
      );
      ok(res, { id: sid, updated: true });
    })
  );
  r.delete(
    '/sections/:sectionId',
    ...scoped(env, pool),
    requireAnyPermission('sections.manage'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const sid = Number(req.params.sectionId);
      await pool.execute(`DELETE FROM event_sections WHERE id = :sid AND event_id = :eid`, { sid, eid });
      ok(res, { deleted: true });
    })
  );
  r.patch(
    '/sections/reorder',
    ...scoped(env, pool),
    requireAnyPermission('sections.manage'),
    validateBody(reorderSchema),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const { orderedIds } = req.body as z.infer<typeof reorderSchema>;
      let o = 0;
      for (const id of orderedIds) {
        await pool.execute(`UPDATE event_sections SET sort_order = :o WHERE id = :id AND event_id = :eid`, {
          o: o++,
          id,
          eid,
        });
      }
      ok(res, { reordered: true });
    })
  );

  /* ---------- Zones ---------- */
  r.get(
    '/zones',
    ...scoped(env, pool),
    requireAnyPermission('zones.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM event_zones WHERE event_id = :eid AND deleted_at IS NULL ORDER BY sort_order, id`,
        { eid }
      );
      ok(res, rows);
    })
  );
  r.post(
    '/zones',
    ...scoped(env, pool),
    requireAnyPermission('zones.manage'),
    validateBody(
      z.object({
        name: z.string(),
        slug: z.string(),
        zoneType: z.string().optional(),
        shortDescription: z.string().optional(),
        longDescription: z.string().optional(),
        sortOrder: z.number().optional(),
        isFeatured: z.boolean().optional(),
      })
    ),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const b = req.body as {
        name: string;
        slug: string;
        zoneType?: string;
        shortDescription?: string;
        longDescription?: string;
        sortOrder?: number;
        isFeatured?: boolean;
      };
      const uuid = randomUUID();
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO event_zones (uuid, tenant_id, event_id, name, slug, zone_type, short_description, long_description, sort_order, is_featured, status, created_by)
         VALUES (:uuid, :tid, :eid, :name, :slug, :zt, :sd, :ld, :so, :feat, 'ACTIVE', :cb)`,
        {
          uuid,
          tid,
          eid,
          name: b.name,
          slug: b.slug,
          zt: b.zoneType ?? 'GENERAL',
          sd: b.shortDescription ?? null,
          ld: b.longDescription ?? null,
          so: b.sortOrder ?? 0,
          feat: b.isFeatured ? 1 : 0,
          cb: req.user?.sub ?? null,
        }
      );
      created(res, { id: h.insertId, uuid });
    })
  );
  r.get(
    '/zones/:zoneId',
    ...scoped(env, pool),
    requireAnyPermission('zones.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const zid = Number(req.params.zoneId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM event_zones WHERE id = :id AND event_id = :eid AND deleted_at IS NULL`,
        { id: zid, eid }
      );
      if (!rows[0]) throw new AppError(404, 'Zone not found');
      ok(res, rows[0]);
    })
  );
  r.put(
    '/zones/:zoneId',
    ...scoped(env, pool),
    requireAnyPermission('zones.manage'),
    validateBody(
      z.object({
        name: z.string().optional(),
        slug: z.string().optional(),
        zoneType: z.string().optional(),
        shortDescription: z.string().optional(),
        longDescription: z.string().optional(),
        bannerUrl: z.string().optional(),
        iconName: z.string().optional(),
        colorCode: z.string().optional(),
        sortOrder: z.number().optional(),
        isFeatured: z.boolean().optional(),
      })
    ),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const zid = Number(req.params.zoneId);
      const b = req.body as Record<string, unknown>;
      await pool.execute(
        `UPDATE event_zones SET
          name = COALESCE(:name, name), slug = COALESCE(:slug, slug), zone_type = COALESCE(:zt, zone_type),
          short_description = COALESCE(:sd, short_description), long_description = COALESCE(:ld, long_description),
          banner_url = COALESCE(:bu, banner_url), icon_name = COALESCE(:ic, icon_name), color_code = COALESCE(:cc, color_code),
          sort_order = COALESCE(:so, sort_order), is_featured = COALESCE(:feat, is_featured), updated_by = :ub
         WHERE id = :id AND event_id = :eid AND deleted_at IS NULL`,
        {
          id: zid,
          eid,
          name: (b.name as string) ?? null,
          slug: (b.slug as string) ?? null,
          zt: (b.zoneType as string) ?? null,
          sd: (b.shortDescription as string) ?? null,
          ld: (b.longDescription as string) ?? null,
          bu: (b.bannerUrl as string) ?? null,
          ic: (b.iconName as string) ?? null,
          cc: (b.colorCode as string) ?? null,
          so: (b.sortOrder as number) ?? null,
          feat: b.isFeatured === undefined ? null : b.isFeatured ? 1 : 0,
          ub: req.user?.sub ?? null,
        }
      );
      ok(res, { id: zid, updated: true });
    })
  );
  r.patch(
    '/zones/:zoneId/status',
    ...scoped(env, pool),
    requireAnyPermission('zones.manage'),
    validateBody(z.object({ status: z.string() })),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const zid = Number(req.params.zoneId);
      const { status } = req.body as { status: string };
      await pool.execute(`UPDATE event_zones SET status = :st WHERE id = :id AND event_id = :eid`, {
        st: status,
        id: zid,
        eid,
      });
      ok(res, { id: zid, status });
    })
  );
  r.delete(
    '/zones/:zoneId',
    ...scoped(env, pool),
    requireAnyPermission('zones.manage'),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const zid = Number(req.params.zoneId);
      await pool.execute(`UPDATE event_zones SET deleted_at = NOW(3) WHERE id = :id AND event_id = :eid`, {
        id: zid,
        eid,
      });
      ok(res, { deleted: true });
    })
  );
  r.patch(
    '/zones/reorder',
    ...scoped(env, pool),
    requireAnyPermission('zones.manage'),
    validateBody(reorderSchema),
    asyncHandler(async (req, res) => {
      const eid = req.eventId!;
      const { orderedIds } = req.body as z.infer<typeof reorderSchema>;
      let o = 0;
      for (const id of orderedIds) {
        await pool.execute(`UPDATE event_zones SET sort_order = :o WHERE id = :id AND event_id = :eid`, {
          o: o++,
          id,
          eid,
        });
      }
      ok(res, { reordered: true });
    })
  );

  /* ---------- Analytics overview ---------- */
  r.get(
    '/analytics/overview',
    ...scoped(env, pool),
    requireAnyPermission('analytics.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const [[regs]] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM event_registrations WHERE tenant_id = ? AND event_id = ?`,
        [tid, eid]
      );
      const [[leads]] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM lead_submissions WHERE tenant_id = ? AND event_id = ?`,
        [tid, eid]
      );
      const [[pv]] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM page_views WHERE tenant_id = ? AND event_id = ?`,
        [tid, eid]
      );
      const [[jc]] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM join_clicks WHERE tenant_id = ? AND event_id = ?`,
        [tid, eid]
      );
      ok(res, {
        registrations: Number(regs.c),
        leadSubmissions: Number(leads.c),
        pageViews: Number(pv.c),
        joinClicks: Number(jc.c),
      });
    })
  );

  r.get(
    '/analytics/booths',
    ...scoped(env, pool),
    requireAnyPermission('analytics.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT b.id, b.name, b.slug,
                (SELECT COUNT(*) FROM page_views pv WHERE pv.tenant_id = b.tenant_id AND pv.event_id = b.event_id AND pv.page_type = 'BOOTH' AND pv.page_ref_id = b.id) AS views,
                (SELECT COUNT(*) FROM join_clicks jc WHERE jc.tenant_id = b.tenant_id AND jc.event_id = b.event_id AND jc.target_type = 'BOOTH' AND jc.target_id = b.id) AS joins
         FROM booths b WHERE b.tenant_id = ? AND b.event_id = ? AND b.deleted_at IS NULL ORDER BY views DESC LIMIT 20`,
        [tid, eid]
      );
      ok(res, rows);
    })
  );

  r.get(
    '/analytics/rooms',
    ...scoped(env, pool),
    requireAnyPermission('analytics.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT r.id, r.name, r.slug,
                (SELECT COUNT(*) FROM page_views pv WHERE pv.tenant_id = r.tenant_id AND pv.event_id = r.event_id AND pv.page_type = 'ROOM' AND pv.page_ref_id = r.id) AS views,
                (SELECT COUNT(*) FROM join_clicks jc WHERE jc.tenant_id = r.tenant_id AND jc.event_id = r.event_id AND jc.target_type = 'ROOM' AND jc.target_id = r.id) AS joins
         FROM rooms r WHERE r.tenant_id = ? AND r.event_id = ? AND r.deleted_at IS NULL ORDER BY views DESC LIMIT 20`,
        [tid, eid]
      );
      ok(res, rows);
    })
  );

  r.get(
    '/analytics/sessions',
    ...scoped(env, pool),
    requireAnyPermission('analytics.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT s.id, s.title, s.slug,
                (SELECT COUNT(*) FROM page_views pv WHERE pv.tenant_id = s.tenant_id AND pv.event_id = s.event_id AND pv.page_type = 'SESSION' AND pv.page_ref_id = s.id) AS views,
                (SELECT COUNT(*) FROM join_clicks jc WHERE jc.tenant_id = s.tenant_id AND jc.event_id = s.event_id AND jc.target_type = 'SESSION' AND jc.target_id = s.id) AS joins
         FROM sessions s WHERE s.tenant_id = ? AND s.event_id = ? AND s.deleted_at IS NULL ORDER BY s.start_datetime`,
        [tid, eid]
      );
      ok(res, rows);
    })
  );

  r.get(
    '/analytics/registrations',
    ...scoped(env, pool),
    requireAnyPermission('analytics.view'),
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
    '/analytics/leads',
    ...scoped(env, pool),
    requireAnyPermission('analytics.view'),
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
    '/analytics/conversion',
    ...scoped(env, pool),
    requireAnyPermission('analytics.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = req.eventId!;
      const [[regs]] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM event_registrations WHERE tenant_id = ? AND event_id = ?`,
        [tid, eid]
      );
      const [[leads]] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM lead_submissions WHERE tenant_id = ? AND event_id = ?`,
        [tid, eid]
      );
      const [[pv]] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM page_views WHERE tenant_id = ? AND event_id = ?`,
        [tid, eid]
      );
      const rN = Number(regs.c);
      const lN = Number(leads.c);
      const pN = Number(pv.c);
      ok(res, {
        funnel: {
          pageViews: pN,
          registrations: rN,
          leadSubmissions: lN,
        },
        rates: {
          registrationRate: pN ? rN / pN : 0,
          leadRate: rN ? lN / rN : 0,
        },
      });
    })
  );

  return r;
}
