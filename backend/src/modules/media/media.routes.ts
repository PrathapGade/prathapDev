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

export function createMediaRouter(env: Env, pool: DbPool): Router {
  const r = Router();
  const chain = [authMiddleware(env), resolveTenantContext] as const;

  r.post(
    '/upload',
    ...chain,
    requireAnyPermission('media.manage'),
    validateBody(
      z.object({
        fileName: z.string(),
        fileUrl: z.string().url(),
        fileType: z.string(),
        mimeType: z.string().optional(),
        fileSize: z.coerce.number().optional(),
        eventId: z.coerce.number().optional().nullable(),
        altText: z.string().optional(),
      })
    ),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const b = req.body as {
        fileName: string;
        fileUrl: string;
        fileType: string;
        mimeType?: string;
        fileSize?: number;
        eventId?: number | null;
        altText?: string;
      };
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO media_assets (tenant_id, event_id, uploaded_by, file_name, file_url, file_type, mime_type, file_size, alt_text)
         VALUES (:tid, :eid, :uid, :fn, :url, :ft, :mt, :fs, :alt)`,
        {
          tid,
          eid: b.eventId ?? null,
          uid: req.user?.sub ?? null,
          fn: b.fileName,
          url: b.fileUrl,
          ft: b.fileType,
          mt: b.mimeType ?? null,
          fs: b.fileSize ?? null,
          alt: b.altText ?? null,
        }
      );
      created(res, { id: h.insertId, fileUrl: b.fileUrl });
    })
  );

  r.get(
    '/',
    ...chain,
    requireAnyPermission('media.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const q = paginationQuerySchema.parse(req.query);
      const { limit, offset } = offsetLimit(q);
      const [c] = await pool.execute<(RowDataPacket & { n: number })[]>(
        `SELECT COUNT(*) AS n FROM media_assets WHERE tenant_id = :tid`,
        { tid }
      );
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM media_assets WHERE tenant_id = :tid ORDER BY created_at DESC LIMIT :limit OFFSET :offset`,
        { tid, limit, offset }
      );
      ok(res, { items: rows, meta: listMeta(Number(c[0]?.n ?? 0), q) });
    })
  );

  r.delete(
    '/:mediaId',
    ...chain,
    requireAnyPermission('media.manage'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const id = Number(req.params.mediaId);
      await pool.execute(`DELETE FROM media_assets WHERE id = :id AND tenant_id = :tid`, { id, tid });
      ok(res, { deleted: true });
    })
  );

  return r;
}
