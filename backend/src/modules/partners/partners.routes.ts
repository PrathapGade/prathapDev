import { Router } from 'express';
import type { RowDataPacket } from 'mysql2';
import type { ResultSetHeader } from 'mysql2';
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

export function createPartnersRouter(env: Env, pool: DbPool): Router {
  const r = Router();
  const chain = [authMiddleware(env), resolveTenantContext] as const;

  r.get(
    '/',
    ...chain,
    requireAnyPermission('partners.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const q = paginationQuerySchema.parse(req.query);
      const { limit, offset } = offsetLimit(q);
      const s = q.q ? `%${q.q}%` : null;
      const [c] = await pool.execute<(RowDataPacket & { n: number })[]>(
        `SELECT COUNT(*) AS n FROM partners WHERE tenant_id = :tid AND deleted_at IS NULL ${s ? 'AND name LIKE :s' : ''}`,
        s ? { tid, s } : { tid }
      );
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM partners WHERE tenant_id = :tid AND deleted_at IS NULL ${s ? 'AND name LIKE :s' : ''} ORDER BY created_at DESC LIMIT :limit OFFSET :offset`,
        s ? { tid, s, limit, offset } : { tid, limit, offset }
      );
      ok(res, { items: rows, meta: listMeta(Number(c[0]?.n ?? 0), q) });
    })
  );

  r.post(
    '/',
    ...chain,
    requireAnyPermission('partners.manage'),
    validateBody(z.object({ name: z.string(), partnerType: z.string().optional(), shortDescription: z.string().optional() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const b = req.body as { name: string; partnerType?: string; shortDescription?: string };
      const uuid = randomUUID();
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO partners (uuid, tenant_id, name, partner_type, short_description, status)
         VALUES (:uuid, :tid, :name, :pt, :sd, 'ACTIVE')`,
        { uuid, tid, name: b.name, pt: b.partnerType ?? 'LENDER', sd: b.shortDescription ?? null }
      );
      created(res, { id: h.insertId, uuid });
    })
  );

  r.get(
    '/:partnerId',
    ...chain,
    requireAnyPermission('partners.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const id = Number(req.params.partnerId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM partners WHERE id = :id AND tenant_id = :tid AND deleted_at IS NULL`,
        { id, tid }
      );
      if (!rows[0]) throw new AppError(404, 'Not found');
      ok(res, rows[0]);
    })
  );

  r.put(
    '/:partnerId',
    ...chain,
    requireAnyPermission('partners.manage'),
    validateBody(z.record(z.string(), z.any())),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const id = Number(req.params.partnerId);
      const b = req.body as Record<string, unknown>;
      await pool.execute(
        `UPDATE partners SET
          name = COALESCE(:name, name), partner_type = COALESCE(:pt, partner_type), logo_url = COALESCE(:logo, logo_url),
          website_url = COALESCE(:web, website_url), email = COALESCE(:em, email), phone = COALESCE(:ph, phone),
          short_description = COALESCE(:sd, short_description), long_description = COALESCE(:ld, long_description)
         WHERE id = :id AND tenant_id = :tid AND deleted_at IS NULL`,
        {
          id,
          tid,
          name: (b.name as string) ?? null,
          pt: (b.partnerType as string) ?? null,
          logo: (b.logoUrl as string) ?? null,
          web: (b.websiteUrl as string) ?? null,
          em: (b.email as string) ?? null,
          ph: (b.phone as string) ?? null,
          sd: (b.shortDescription as string) ?? null,
          ld: (b.longDescription as string) ?? null,
        }
      );
      ok(res, { id, updated: true });
    })
  );

  r.patch(
    '/:partnerId/status',
    ...chain,
    requireAnyPermission('partners.manage'),
    validateBody(z.object({ status: z.string() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const id = Number(req.params.partnerId);
      await pool.execute(`UPDATE partners SET status = :st WHERE id = :id AND tenant_id = :tid`, {
        st: (req.body as { status: string }).status,
        id,
        tid,
      });
      ok(res, { id });
    })
  );

  r.delete(
    '/:partnerId',
    ...chain,
    requireAnyPermission('partners.manage'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const id = Number(req.params.partnerId);
      await pool.execute(`UPDATE partners SET deleted_at = NOW(3) WHERE id = :id AND tenant_id = :tid`, { id, tid });
      ok(res, { deleted: true });
    })
  );

  return r;
}
