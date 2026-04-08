import { Router } from 'express';
import type { RowDataPacket } from 'mysql2';
import { z } from 'zod';
import type { Env } from '../../config/env.js';
import type { DbPool } from '../../shared/database/pool.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { authMiddleware } from '../../shared/middleware/authMiddleware.js';
import { requireAnyPermission } from '../../shared/middleware/requirePermission.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { paginationQuerySchema, offsetLimit, listMeta } from '../../shared/utils/pagination.js';
import { ok, created } from '../../shared/utils/response.js';
import { AppError } from '../../shared/errors/AppError.js';
import { randomUUID } from 'crypto';
import type { ResultSetHeader } from 'mysql2';
import { writeAudit } from '../../shared/services/audit.service.js';

const tenantCreateSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  legalName: z.string().optional(),
  supportEmail: z.string().email().optional(),
  supportPhone: z.string().optional(),
  primaryColor: z.string().optional(),
  secondaryColor: z.string().optional(),
  accentColor: z.string().optional(),
  planCode: z.string().optional(),
});

const tenantUpdateSchema = tenantCreateSchema.partial();

const statusSchema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED', 'ARCHIVED']) });

export function createAdminRouter(env: Env, pool: DbPool): Router {
  const r = Router();
  const auth = authMiddleware(env);

  r.use(auth);

  r.get(
    '/tenants',
    requireAnyPermission('admin.tenants.view'),
    asyncHandler(async (req, res) => {
      const q = paginationQuerySchema.parse(req.query);
      const { limit, offset } = offsetLimit(q);
      const search = q.q ? `%${q.q}%` : null;
      const [countRows] = await pool.execute<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM tenants WHERE deleted_at IS NULL ${search ? 'AND (name LIKE :s OR slug LIKE :s)' : ''}`,
        search ? { s: search } : {}
      );
      const total = Number(countRows[0]?.c ?? 0);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, uuid, name, slug, status, plan_code, created_at, updated_at
         FROM tenants WHERE deleted_at IS NULL
         ${search ? 'AND (name LIKE :s OR slug LIKE :s)' : ''}
         ORDER BY created_at DESC LIMIT :limit OFFSET :offset`,
        search ? { s: search, limit, offset } : { limit, offset }
      );
      ok(res, { items: rows, meta: listMeta(total, q) });
    })
  );

  r.post(
    '/tenants',
    requireAnyPermission('admin.tenants.manage'),
    validateBody(tenantCreateSchema),
    asyncHandler(async (req, res) => {
      const b = req.body as z.infer<typeof tenantCreateSchema>;
      const uuid = randomUUID();
      const [result] = await pool.execute<ResultSetHeader>(
        `INSERT INTO tenants (uuid, name, slug, legal_name, support_email, support_phone, primary_color, secondary_color, accent_color, plan_code, status)
         VALUES (:uuid, :name, :slug, :legal, :se, :sp, :pc, :sc, :ac, :plan, 'ACTIVE')`,
        {
          uuid,
          name: b.name,
          slug: b.slug,
          legal: b.legalName ?? null,
          se: b.supportEmail ?? null,
          sp: b.supportPhone ?? null,
          pc: b.primaryColor ?? null,
          sc: b.secondaryColor ?? null,
          ac: b.accentColor ?? null,
          plan: b.planCode ?? null,
        }
      );
      const id = result.insertId;
      await writeAudit(pool, {
        userId: req.user?.sub ?? null,
        moduleName: 'admin',
        actionName: 'tenant_create',
        entityType: 'tenant',
        entityId: id,
        newValues: b,
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      created(res, { id, uuid });
    })
  );

  r.get(
    '/tenants/:tenantId',
    requireAnyPermission('admin.tenants.view'),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.tenantId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM tenants WHERE id = :id AND deleted_at IS NULL LIMIT 1`,
        { id }
      );
      if (!rows[0]) throw new AppError(404, 'Tenant not found');
      ok(res, rows[0]);
    })
  );

  r.put(
    '/tenants/:tenantId',
    requireAnyPermission('admin.tenants.manage'),
    validateBody(tenantUpdateSchema),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.tenantId);
      const b = req.body as z.infer<typeof tenantUpdateSchema>;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id FROM tenants WHERE id = :id AND deleted_at IS NULL`,
        { id }
      );
      if (!rows[0]) throw new AppError(404, 'Tenant not found');
      await pool.execute(
        `UPDATE tenants SET
          name = COALESCE(:name, name),
          slug = COALESCE(:slug, slug),
          legal_name = COALESCE(:legal, legal_name),
          support_email = COALESCE(:se, support_email),
          support_phone = COALESCE(:sp, support_phone),
          primary_color = COALESCE(:pc, primary_color),
          secondary_color = COALESCE(:sc, secondary_color),
          accent_color = COALESCE(:ac, accent_color),
          plan_code = COALESCE(:plan, plan_code)
         WHERE id = :id`,
        {
          id,
          name: b.name ?? null,
          slug: b.slug ?? null,
          legal: b.legalName ?? null,
          se: b.supportEmail ?? null,
          sp: b.supportPhone ?? null,
          pc: b.primaryColor ?? null,
          sc: b.secondaryColor ?? null,
          ac: b.accentColor ?? null,
          plan: b.planCode ?? null,
        }
      );
      await writeAudit(pool, {
        userId: req.user?.sub ?? null,
        moduleName: 'admin',
        actionName: 'tenant_update',
        entityType: 'tenant',
        entityId: id,
        newValues: b,
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      ok(res, { id, updated: true });
    })
  );

  r.patch(
    '/tenants/:tenantId/status',
    requireAnyPermission('admin.tenants.manage'),
    validateBody(statusSchema),
    asyncHandler(async (req, res) => {
      const id = Number(req.params.tenantId);
      const { status } = req.body as z.infer<typeof statusSchema>;
      await pool.execute(`UPDATE tenants SET status = :st WHERE id = :id AND deleted_at IS NULL`, {
        st: status,
        id,
      });
      ok(res, { id, status });
    })
  );

  r.get(
    '/platform-analytics',
    requireAnyPermission('admin.platform.view'),
    asyncHandler(async (_req, res) => {
      const [tRows] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM tenants WHERE deleted_at IS NULL`
      );
      const [uRows] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM users WHERE deleted_at IS NULL`
      );
      const [eRows] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM events WHERE deleted_at IS NULL`
      );
      const [rRows] = await pool.query<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM event_registrations`
      );
      const [lRows] = await pool.query<(RowDataPacket & { c: number })[]>(`SELECT COUNT(*) AS c FROM lead_submissions`);
      ok(res, {
        tenants: Number(tRows[0]?.c ?? 0),
        users: Number(uRows[0]?.c ?? 0),
        events: Number(eRows[0]?.c ?? 0),
        registrations: Number(rRows[0]?.c ?? 0),
        leadSubmissions: Number(lRows[0]?.c ?? 0),
      });
    })
  );

  r.get(
    '/audit-logs',
    requireAnyPermission('admin.audit.view'),
    asyncHandler(async (req, res) => {
      const q = paginationQuerySchema.parse(req.query);
      const { limit, offset } = offsetLimit(q);
      const [countRows] = await pool.execute<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM audit_logs`
      );
      const total = Number(countRows[0]?.c ?? 0);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT :limit OFFSET :offset`,
        { limit, offset }
      );
      ok(res, { items: rows, meta: listMeta(total, q) });
    })
  );

  r.get(
    '/system-settings',
    requireAnyPermission('admin.settings.manage'),
    asyncHandler(async (_req, res) => {
      const [rows] = await pool.execute<RowDataPacket[]>(`SELECT * FROM system_settings ORDER BY setting_key`);
      ok(res, rows);
    })
  );

  r.put(
    '/system-settings',
    requireAnyPermission('admin.settings.manage'),
    validateBody(z.record(z.string(), z.any())),
    asyncHandler(async (req, res) => {
      const body = req.body as Record<string, unknown>;
      for (const [key, value] of Object.entries(body)) {
        await pool.execute(
          `INSERT INTO system_settings (setting_key, setting_value_json, updated_by)
           VALUES (:k, CAST(:v AS JSON), :uid)
           ON DUPLICATE KEY UPDATE setting_value_json = CAST(:v AS JSON), updated_by = :uid`,
          { k: key, v: JSON.stringify(value), uid: req.user?.sub ?? null }
        );
      }
      ok(res, { saved: true });
    })
  );

  return r;
}
