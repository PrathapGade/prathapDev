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

export function createSpeakersRouter(env: Env, pool: DbPool): Router {
  const r = Router();
  const chain = [authMiddleware(env), resolveTenantContext] as const;

  r.get(
    '/',
    ...chain,
    requireAnyPermission('speakers.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const q = paginationQuerySchema.parse(req.query);
      const { limit, offset } = offsetLimit(q);
      const [c] = await pool.execute<(RowDataPacket & { n: number })[]>(
        `SELECT COUNT(*) AS n FROM speakers WHERE tenant_id = :tid AND deleted_at IS NULL`,
        { tid }
      );
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM speakers WHERE tenant_id = :tid AND deleted_at IS NULL ORDER BY full_name LIMIT :limit OFFSET :offset`,
        { tid, limit, offset }
      );
      ok(res, { items: rows, meta: listMeta(Number(c[0]?.n ?? 0), q) });
    })
  );

  r.post(
    '/',
    ...chain,
    requireAnyPermission('speakers.manage'),
    validateBody(z.object({ fullName: z.string(), title: z.string().optional(), companyName: z.string().optional() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const b = req.body as { fullName: string; title?: string; companyName?: string };
      const uuid = randomUUID();
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO speakers (uuid, tenant_id, full_name, title, company_name, status) VALUES (:uuid, :tid, :fn, :ti, :co, 'ACTIVE')`,
        { uuid, tid, fn: b.fullName, ti: b.title ?? null, co: b.companyName ?? null }
      );
      created(res, { id: h.insertId, uuid });
    })
  );

  r.get(
    '/:speakerId',
    ...chain,
    requireAnyPermission('speakers.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const id = Number(req.params.speakerId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM speakers WHERE id = :id AND tenant_id = :tid AND deleted_at IS NULL`,
        { id, tid }
      );
      if (!rows[0]) throw new AppError(404, 'Not found');
      ok(res, rows[0]);
    })
  );

  r.put(
    '/:speakerId',
    ...chain,
    requireAnyPermission('speakers.manage'),
    validateBody(z.record(z.string(), z.any())),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const id = Number(req.params.speakerId);
      const b = req.body as Record<string, unknown>;
      await pool.execute(
        `UPDATE speakers SET
          full_name = COALESCE(:fn, full_name), title = COALESCE(:ti, title), company_name = COALESCE(:co, company_name),
          bio = COALESCE(:bio, bio), avatar_url = COALESCE(:av, avatar_url), email = COALESCE(:em, email), phone = COALESCE(:ph, phone), linkedin_url = COALESCE(:li, linkedin_url)
         WHERE id = :id AND tenant_id = :tid`,
        {
          id,
          tid,
          fn: (b.fullName as string) ?? null,
          ti: (b.title as string) ?? null,
          co: (b.companyName as string) ?? null,
          bio: (b.bio as string) ?? null,
          av: (b.avatarUrl as string) ?? null,
          em: (b.email as string) ?? null,
          ph: (b.phone as string) ?? null,
          li: (b.linkedinUrl as string) ?? null,
        }
      );
      ok(res, { id, updated: true });
    })
  );

  r.patch(
    '/:speakerId/status',
    ...chain,
    requireAnyPermission('speakers.manage'),
    validateBody(z.object({ status: z.string() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const id = Number(req.params.speakerId);
      await pool.execute(`UPDATE speakers SET status = :st WHERE id = :id AND tenant_id = :tid`, {
        st: (req.body as { status: string }).status,
        id,
        tid,
      });
      ok(res, { id });
    })
  );

  r.delete(
    '/:speakerId',
    ...chain,
    requireAnyPermission('speakers.manage'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const id = Number(req.params.speakerId);
      await pool.execute(`UPDATE speakers SET deleted_at = NOW(3) WHERE id = :id AND tenant_id = :tid`, { id, tid });
      ok(res, { deleted: true });
    })
  );

  return r;
}
