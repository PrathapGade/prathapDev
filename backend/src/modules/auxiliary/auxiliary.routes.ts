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
import { boothTenantMiddleware, sessionTenantMiddleware, formTenantMiddleware } from '../../shared/middleware/resourceScope.js';
import { ok, created } from '../../shared/utils/response.js';

const reorderBody = z.object({ orderedIds: z.array(z.coerce.number()).min(1) });

export function createBoothRepresentativesRouter(env: Env, pool: DbPool): Router {
  const r = Router({ mergeParams: true });
  const chain = [authMiddleware(env), resolveTenantContext, boothTenantMiddleware(pool)] as const;

  r.get(
    '/',
    ...chain,
    requireAnyPermission('booths.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const bid = Number(req.params.boothId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM booth_representatives WHERE booth_id = :bid ORDER BY sort_order`,
        { bid }
      );
      ok(res, rows);
    })
  );

  r.post(
    '/',
    ...chain,
    requireAnyPermission('booths.manage'),
    validateBody(z.object({ name: z.string(), email: z.string().optional(), phone: z.string().optional(), title: z.string().optional() })),
    asyncHandler(async (req, res) => {
      const bid = Number(req.params.boothId);
      const b = req.body as { name: string; email?: string; phone?: string; title?: string };
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO booth_representatives (booth_id, name, email, phone, title, sort_order) VALUES (:bid, :name, :em, :ph, :ti, 0)`,
        { bid, name: b.name, em: b.email ?? null, ph: b.phone ?? null, ti: b.title ?? null }
      );
      created(res, { id: h.insertId });
    })
  );

  r.put(
    '/:repId',
    ...chain,
    requireAnyPermission('booths.manage'),
    validateBody(z.record(z.string(), z.any())),
    asyncHandler(async (req, res) => {
      const bid = Number(req.params.boothId);
      const rid = Number(req.params.repId);
      const b = req.body as Record<string, unknown>;
      await pool.execute(
        `UPDATE booth_representatives SET name = COALESCE(:name, name), email = COALESCE(:em, email), phone = COALESCE(:ph, phone), title = COALESCE(:ti, title)
         WHERE id = :rid AND booth_id = :bid`,
        {
          rid,
          bid,
          name: (b.name as string) ?? null,
          em: (b.email as string) ?? null,
          ph: (b.phone as string) ?? null,
          ti: (b.title as string) ?? null,
        }
      );
      ok(res, { id: rid, updated: true });
    })
  );

  r.delete(
    '/:repId',
    ...chain,
    requireAnyPermission('booths.manage'),
    asyncHandler(async (req, res) => {
      const bid = Number(req.params.boothId);
      const rid = Number(req.params.repId);
      await pool.execute(`DELETE FROM booth_representatives WHERE id = :rid AND booth_id = :bid`, { rid, bid });
      ok(res, { deleted: true });
    })
  );

  return r;
}

export function createSessionSpeakersRouter(env: Env, pool: DbPool): Router {
  const r = Router({ mergeParams: true });
  const chain = [authMiddleware(env), resolveTenantContext, sessionTenantMiddleware(pool)] as const;

  r.post(
    '/',
    ...chain,
    requireAnyPermission('sessions.manage'),
    validateBody(z.object({ speakerId: z.coerce.number(), sortOrder: z.number().optional() })),
    asyncHandler(async (req, res) => {
      const sid = Number(req.params.sessionId);
      const b = req.body as { speakerId: number; sortOrder?: number };
      await pool.execute(
        `INSERT INTO session_speakers (session_id, speaker_id, sort_order) VALUES (:sid, :spid, :so)
         ON DUPLICATE KEY UPDATE sort_order = VALUES(sort_order)`,
        { sid, spid: b.speakerId, so: b.sortOrder ?? 0 }
      );
      created(res, { sessionId: sid, speakerId: b.speakerId });
    })
  );

  r.delete(
    '/:speakerId',
    ...chain,
    requireAnyPermission('sessions.manage'),
    asyncHandler(async (req, res) => {
      const sid = Number(req.params.sessionId);
      const spid = Number(req.params.speakerId);
      await pool.execute(`DELETE FROM session_speakers WHERE session_id = :sid AND speaker_id = :spid`, { sid, spid });
      ok(res, { deleted: true });
    })
  );

  return r;
}

export function createFormFieldsRouter(env: Env, pool: DbPool): Router {
  const r = Router({ mergeParams: true });
  const chain = [authMiddleware(env), resolveTenantContext, formTenantMiddleware(pool)] as const;

  r.get(
    '/',
    ...chain,
    requireAnyPermission('forms.manage', 'events.view'),
    asyncHandler(async (req, res) => {
      const fid = Number(req.params.formId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM lead_form_fields WHERE form_id = :fid ORDER BY sort_order`,
        { fid }
      );
      ok(res, rows);
    })
  );

  r.post(
    '/',
    ...chain,
    requireAnyPermission('forms.manage'),
    validateBody(
      z.object({
        fieldKey: z.string(),
        fieldLabel: z.string(),
        fieldType: z.string(),
        sortOrder: z.number().optional(),
        isRequired: z.boolean().optional(),
      })
    ),
    asyncHandler(async (req, res) => {
      const fid = Number(req.params.formId);
      const b = req.body as {
        fieldKey: string;
        fieldLabel: string;
        fieldType: string;
        sortOrder?: number;
        isRequired?: boolean;
      };
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO lead_form_fields (form_id, field_key, field_label, field_type, sort_order, is_required, is_active)
         VALUES (:fid, :fk, :fl, :ft, :so, :req, 1)`,
        {
          fid,
          fk: b.fieldKey,
          fl: b.fieldLabel,
          ft: b.fieldType,
          so: b.sortOrder ?? 0,
          req: b.isRequired ? 1 : 0,
        }
      );
      created(res, { id: h.insertId });
    })
  );

  r.put(
    '/:fieldId',
    ...chain,
    requireAnyPermission('forms.manage'),
    validateBody(z.record(z.string(), z.any())),
    asyncHandler(async (req, res) => {
      const fid = Number(req.params.formId);
      const id = Number(req.params.fieldId);
      const b = req.body as Record<string, unknown>;
      await pool.execute(
        `UPDATE lead_form_fields SET
          field_label = COALESCE(:fl, field_label), field_type = COALESCE(:ft, field_type), placeholder = COALESCE(:pl, placeholder),
          is_required = COALESCE(:req, is_required), is_active = COALESCE(:act, is_active)
         WHERE id = :id AND form_id = :fid`,
        {
          id,
          fid,
          fl: (b.fieldLabel as string) ?? null,
          ft: (b.fieldType as string) ?? null,
          pl: (b.placeholder as string) ?? null,
          req: b.isRequired === undefined ? null : b.isRequired ? 1 : 0,
          act: b.isActive === undefined ? null : b.isActive ? 1 : 0,
        }
      );
      ok(res, { id, updated: true });
    })
  );

  r.delete(
    '/:fieldId',
    ...chain,
    requireAnyPermission('forms.manage'),
    asyncHandler(async (req, res) => {
      const fid = Number(req.params.formId);
      const id = Number(req.params.fieldId);
      await pool.execute(`DELETE FROM lead_form_fields WHERE id = :id AND form_id = :fid`, { id, fid });
      ok(res, { deleted: true });
    })
  );

  r.patch(
    '/reorder',
    ...chain,
    requireAnyPermission('forms.manage'),
    validateBody(reorderBody),
    asyncHandler(async (req, res) => {
      const fid = Number(req.params.formId);
      let o = 0;
      for (const id of (req.body as z.infer<typeof reorderBody>).orderedIds) {
        await pool.execute(`UPDATE lead_form_fields SET sort_order = :o WHERE id = :id AND form_id = :fid`, {
          o: o++,
          id,
          fid,
        });
      }
      ok(res, { reordered: true });
    })
  );

  return r;
}
