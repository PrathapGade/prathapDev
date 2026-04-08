import { Router } from 'express';
import type { RowDataPacket } from 'mysql2';
import { z } from 'zod';
import type { Env } from '../../config/env.js';
import type { DbPool } from '../../shared/database/pool.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { authMiddleware } from '../../shared/middleware/authMiddleware.js';
import { resolveTenantContext } from '../../shared/middleware/resolveTenantContext.js';
import { requireAnyPermission } from '../../shared/middleware/requirePermission.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { paginationQuerySchema, offsetLimit, listMeta } from '../../shared/utils/pagination.js';
import { ok, created } from '../../shared/utils/response.js';
import { AppError } from '../../shared/errors/AppError.js';
import { randomUUID } from 'crypto';
import type { ResultSetHeader } from 'mysql2';
import { hashPassword } from '../../shared/utils/password.js';
import { writeAudit } from '../../shared/services/audit.service.js';

const profileUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  legalName: z.string().optional(),
  supportEmail: z.string().email().optional(),
  supportPhone: z.string().optional(),
  logoUrl: z.string().url().optional().or(z.literal('')),
  faviconUrl: z.string().url().optional().or(z.literal('')),
});

const themeSchema = z.object({
  primaryColor: z.string().optional(),
  secondaryColor: z.string().optional(),
  accentColor: z.string().optional(),
  themeJson: z.record(z.string(), z.any()).optional(),
});

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  roleCodes: z.array(z.string()).min(1),
});

const updateUserSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  roleCodes: z.array(z.string()).optional(),
});

const userStatusSchema = z.object({ status: z.enum(['ACTIVE', 'INVITED', 'SUSPENDED']) });

export function createTenantRouter(env: Env, pool: DbPool): Router {
  const r = Router();
  r.use(authMiddleware(env));
  r.use(resolveTenantContext);

  r.get(
    '/profile',
    requireAnyPermission('tenant.profile.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, uuid, name, slug, legal_name, logo_url, favicon_url, support_email, support_phone,
                primary_color, secondary_color, accent_color, theme_json, status, plan_code, metadata_json, created_at, updated_at
         FROM tenants WHERE id = :id AND deleted_at IS NULL LIMIT 1`,
        { id: tid }
      );
      if (!rows[0]) throw new AppError(404, 'Tenant not found');
      ok(res, rows[0]);
    })
  );

  r.put(
    '/profile',
    requireAnyPermission('tenant.profile.manage'),
    validateBody(profileUpdateSchema),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const b = req.body as z.infer<typeof profileUpdateSchema>;
      await pool.execute(
        `UPDATE tenants SET
          name = COALESCE(:name, name),
          legal_name = COALESCE(:legal, legal_name),
          support_email = COALESCE(:se, support_email),
          support_phone = COALESCE(:sp, support_phone),
          logo_url = COALESCE(NULLIF(:logo, ''), logo_url),
          favicon_url = COALESCE(NULLIF(:fav, ''), favicon_url)
         WHERE id = :id AND deleted_at IS NULL`,
        {
          id: tid,
          name: b.name ?? null,
          legal: b.legalName ?? null,
          se: b.supportEmail ?? null,
          sp: b.supportPhone ?? null,
          logo: b.logoUrl ?? null,
          fav: b.faviconUrl ?? null,
        }
      );
      await writeAudit(pool, {
        tenantId: tid,
        userId: req.user?.sub ?? null,
        moduleName: 'tenant',
        actionName: 'profile_update',
        entityType: 'tenant',
        entityId: tid,
        newValues: b,
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      ok(res, { updated: true });
    })
  );

  r.get(
    '/theme',
    requireAnyPermission('tenant.profile.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT primary_color, secondary_color, accent_color, theme_json FROM tenants WHERE id = :id AND deleted_at IS NULL`,
        { id: tid }
      );
      ok(res, rows[0] ?? {});
    })
  );

  r.put(
    '/theme',
    requireAnyPermission('tenant.profile.manage'),
    validateBody(themeSchema),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const b = req.body as z.infer<typeof themeSchema>;
      await pool.execute(
        `UPDATE tenants SET
          primary_color = COALESCE(:pc, primary_color),
          secondary_color = COALESCE(:sc, secondary_color),
          accent_color = COALESCE(:ac, accent_color),
          theme_json = COALESCE(CAST(:tj AS JSON), theme_json)
         WHERE id = :id`,
        {
          id: tid,
          pc: b.primaryColor ?? null,
          sc: b.secondaryColor ?? null,
          ac: b.accentColor ?? null,
          tj: b.themeJson ? JSON.stringify(b.themeJson) : null,
        }
      );
      ok(res, { updated: true });
    })
  );

  r.get(
    '/users',
    requireAnyPermission('tenant.users.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const q = paginationQuerySchema.parse(req.query);
      const { limit, offset } = offsetLimit(q);
      const search = q.q ? `%${q.q}%` : null;
      const [countRows] = await pool.execute<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM users WHERE tenant_id = :tid AND deleted_at IS NULL
         ${search ? 'AND (email LIKE :s OR full_name LIKE :s)' : ''}`,
        search ? { tid, s: search } : { tid }
      );
      const total = Number(countRows[0]?.c ?? 0);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, uuid, email, full_name, phone, status, last_login_at, created_at
         FROM users WHERE tenant_id = :tid AND deleted_at IS NULL
         ${search ? 'AND (email LIKE :s OR full_name LIKE :s)' : ''}
         ORDER BY created_at DESC LIMIT :limit OFFSET :offset`,
        search ? { tid, s: search, limit, offset } : { tid, limit, offset }
      );
      ok(res, { items: rows, meta: listMeta(total, q) });
    })
  );

  r.post(
    '/users',
    requireAnyPermission('tenant.users.manage'),
    validateBody(createUserSchema),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const b = req.body as z.infer<typeof createUserSchema>;
      const uuid = randomUUID();
      const fullName = `${b.firstName} ${b.lastName}`.trim();
      const password_hash = await hashPassword(b.password);
      const [header] = await pool.execute<ResultSetHeader>(
        `INSERT INTO users (uuid, tenant_id, first_name, last_name, full_name, email, phone, password_hash, status)
         VALUES (:uuid, :tid, :fn, :ln, :full, :email, :phone, :ph, 'ACTIVE')`,
        {
          uuid,
          tid,
          fn: b.firstName,
          ln: b.lastName,
          full: fullName,
          email: b.email.toLowerCase(),
          phone: b.phone ?? null,
          ph: password_hash,
        }
      );
      const userId = header.insertId;
      for (const code of b.roleCodes) {
        const [roles] = await pool.execute<(RowDataPacket & { id: number })[]>(
          `SELECT id FROM roles WHERE code = :c LIMIT 1`,
          { c: code }
        );
        const rid = roles[0]?.id;
        if (!rid) continue;
        if (code === 'SUPER_ADMIN') continue;
        await pool.execute(
          `INSERT INTO user_roles (user_id, role_id, tenant_id) VALUES (:uid, :rid, :tid)`,
          { uid: userId, rid, tid }
        );
      }
      created(res, { id: userId, uuid });
    })
  );

  r.get(
    '/users/:userId',
    requireAnyPermission('tenant.users.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const userId = Number(req.params.userId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, uuid, email, full_name, phone, status, created_at FROM users WHERE id = :id AND tenant_id = :tid AND deleted_at IS NULL`,
        { id: userId, tid }
      );
      if (!rows[0]) throw new AppError(404, 'User not found');
      const [roles] = await pool.execute<RowDataPacket[]>(
        `SELECT r.code FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = :uid AND ur.tenant_id = :tid`,
        { uid: userId, tid }
      );
      ok(res, { ...rows[0], roles: roles.map((x) => x.code) });
    })
  );

  r.put(
    '/users/:userId',
    requireAnyPermission('tenant.users.manage'),
    validateBody(updateUserSchema),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const userId = Number(req.params.userId);
      const b = req.body as z.infer<typeof updateUserSchema>;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id FROM users WHERE id = :id AND tenant_id = :tid AND deleted_at IS NULL`,
        { id: userId, tid }
      );
      if (!rows[0]) throw new AppError(404, 'User not found');
      if (b.firstName || b.lastName) {
        const [u] = await pool.execute<RowDataPacket[]>(`SELECT first_name, last_name FROM users WHERE id = :id`, {
          id: userId,
        });
        const fn = b.firstName ?? u[0].first_name;
        const ln = b.lastName ?? u[0].last_name;
        await pool.execute(
          `UPDATE users SET first_name = :fn, last_name = :ln, full_name = :full, phone = COALESCE(:phone, phone) WHERE id = :id`,
          { id: userId, fn, ln, full: `${fn} ${ln}`, phone: b.phone ?? null }
        );
      } else if (b.phone !== undefined) {
        await pool.execute(`UPDATE users SET phone = :phone WHERE id = :id`, { id: userId, phone: b.phone });
      }
      if (b.roleCodes) {
        await pool.execute(`DELETE FROM user_roles WHERE user_id = :uid AND tenant_id = :tid`, { uid: userId, tid });
        for (const code of b.roleCodes) {
          const [roleRows] = await pool.execute<(RowDataPacket & { id: number })[]>(
            `SELECT id FROM roles WHERE code = :c LIMIT 1`,
            { c: code }
          );
          const rid = roleRows[0]?.id;
          if (!rid || code === 'SUPER_ADMIN') continue;
          await pool.execute(
            `INSERT INTO user_roles (user_id, role_id, tenant_id) VALUES (:uid, :rid, :tid)`,
            { uid: userId, rid, tid }
          );
        }
      }
      ok(res, { updated: true });
    })
  );

  r.patch(
    '/users/:userId/status',
    requireAnyPermission('tenant.users.manage'),
    validateBody(userStatusSchema),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const userId = Number(req.params.userId);
      const { status } = req.body as z.infer<typeof userStatusSchema>;
      await pool.execute(`UPDATE users SET status = :st WHERE id = :id AND tenant_id = :tid`, {
        st: status,
        id: userId,
        tid,
      });
      ok(res, { id: userId, status });
    })
  );

  r.get(
    '/roles',
    requireAnyPermission('tenant.users.view'),
    asyncHandler(async (_req, res) => {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, code, name, scope_type, description FROM roles WHERE scope_type IN ('TENANT','EVENT') ORDER BY id`
      );
      ok(res, rows);
    })
  );

  r.get(
    '/permissions',
    requireAnyPermission('tenant.users.view'),
    asyncHandler(async (_req, res) => {
      const [rows] = await pool.execute<RowDataPacket[]>(`SELECT id, code, name, module_name FROM permissions ORDER BY module_name, code`);
      ok(res, rows);
    })
  );

  return r;
}
