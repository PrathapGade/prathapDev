import { Router } from 'express';
import { z } from 'zod';
import type { Env } from '../../config/env.js';
import type { DbPool } from '../../shared/database/pool.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { optionalAuthMiddleware } from '../../shared/middleware/authMiddleware.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { ok } from '../../shared/utils/response.js';
import { hashToken } from '../../shared/utils/tokenHash.js';
import rateLimit from 'express-rate-limit';

const pageViewSchema = z.object({
  tenantId: z.coerce.number(),
  // Do not use z.coerce.number() here: JSON null becomes 0 and breaks FK on event_id.
  eventId: z.number().nullable().optional(),
  sessionIdentifier: z.string().min(8),
  pageType: z.string(),
  pageRefId: z.number().nullable().optional(),
  url: z.string().optional().nullable(),
  referrer: z.string().optional().nullable(),
});

const joinClickSchema = z.object({
  tenantId: z.coerce.number(),
  eventId: z.coerce.number(),
  targetType: z.string(),
  targetId: z.coerce.number(),
  joinType: z.string().optional(),
  linkDomain: z.string().optional(),
});

export function createTrackingRouter(env: Env, pool: DbPool): Router {
  const r = Router();
  const lim = rateLimit({ windowMs: 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false });

  r.post(
    '/page-view',
    lim,
    optionalAuthMiddleware(env),
    validateBody(pageViewSchema),
    asyncHandler(async (req, res) => {
      const b = req.body as z.infer<typeof pageViewSchema>;
      const ip = req.ip ?? '';
      const ipHash = ip ? hashToken(ip) : null;
      await pool.execute(
        `INSERT INTO page_views (tenant_id, event_id, user_id, session_identifier, page_type, page_ref_id, url, referrer, ip_hash, user_agent)
         VALUES (:tid, :eid, :uid, :sid, :pt, :ref, :url, :refurl, :iph, :ua)`,
        {
          tid: b.tenantId,
          eid: b.eventId ?? null,
          uid: req.user?.sub ?? null,
          sid: b.sessionIdentifier,
          pt: b.pageType,
          ref: b.pageRefId ?? null,
          url: b.url ?? null,
          refurl: b.referrer ?? null,
          iph: ipHash,
          ua: req.get('user-agent')?.slice(0, 512) ?? null,
        }
      );
      ok(res, { recorded: true });
    })
  );

  r.post(
    '/join-click',
    lim,
    optionalAuthMiddleware(env),
    validateBody(joinClickSchema),
    asyncHandler(async (req, res) => {
      const b = req.body as z.infer<typeof joinClickSchema>;
      await pool.execute(
        `INSERT INTO join_clicks (tenant_id, event_id, user_id, target_type, target_id, join_type, link_domain)
         VALUES (:tid, :eid, :uid, :tt, :tid2, :jt, :ld)`,
        {
          tid: b.tenantId,
          eid: b.eventId,
          uid: req.user?.sub ?? null,
          tt: b.targetType,
          tid2: b.targetId,
          jt: b.joinType ?? null,
          ld: b.linkDomain ?? null,
        }
      );
      ok(res, { recorded: true });
    })
  );

  return r;
}
