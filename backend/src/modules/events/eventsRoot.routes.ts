import { Router } from 'express';
import type { RowDataPacket } from 'mysql2';
import type { ResultSetHeader } from 'mysql2';
import { z } from 'zod';
import type { Env } from '../../config/env.js';
import type { DbPool } from '../../shared/database/pool.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { authMiddleware, optionalAuthMiddleware } from '../../shared/middleware/authMiddleware.js';
import { resolveTenantContext } from '../../shared/middleware/resolveTenantContext.js';
import { requireAnyPermission } from '../../shared/middleware/requirePermission.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { paginationQuerySchema, offsetLimit, listMeta } from '../../shared/utils/pagination.js';
import { ok, created } from '../../shared/utils/response.js';
import { AppError } from '../../shared/errors/AppError.js';
import { randomUUID } from 'crypto';
import { openEventMiddleware } from '../../shared/middleware/eventScope.js';
import rateLimit from 'express-rate-limit';
import { writeAudit } from '../../shared/services/audit.service.js';

const eventBody = z.object({
  title: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  shortDescription: z.string().optional(),
  longDescription: z.string().optional(),
  bannerUrl: z.string().optional(),
  thumbnailUrl: z.string().optional(),
  startDatetime: z.string(),
  endDatetime: z.string(),
  timezone: z.string().optional(),
  venueType: z.string().optional(),
  visibility: z.string().optional(),
  registrationRequired: z.boolean().optional(),
  status: z.string().optional(),
  supportEmail: z.string().email().optional(),
  supportPhone: z.string().optional(),
});

const registrationBody = z.object({
  registrationType: z.enum(['STUDENT', 'PARENT', 'GUEST']).default('STUDENT'),
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  studyDestination: z.string().optional(),
  courseInterest: z.string().optional(),
  fundingRequired: z.boolean().optional(),
  estimatedLoanAmount: z.number().optional(),
  intake: z.string().optional(),
  consentAccepted: z.boolean(),
  source: z.string().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
});

export function createEventsRootRouter(env: Env, pool: DbPool): Router {
  const r = Router();
  const auth = authMiddleware(env);
  const tenant = [auth, resolveTenantContext];

  r.get(
    '/',
    ...tenant,
    requireAnyPermission('events.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const q = paginationQuerySchema.parse(req.query);
      const { limit, offset } = offsetLimit(q);
      const search = q.q ? `%${q.q}%` : null;
      const [countRows] = await pool.execute<(RowDataPacket & { c: number })[]>(
        `SELECT COUNT(*) AS c FROM events WHERE tenant_id = :tid AND deleted_at IS NULL
         ${search ? 'AND (title LIKE :s OR slug LIKE :s)' : ''}`,
        search ? { tid, s: search } : { tid }
      );
      const total = Number(countRows[0]?.c ?? 0);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, uuid, title, slug, start_datetime, end_datetime, status, visibility, registration_required, thumbnail_url
         FROM events WHERE tenant_id = :tid AND deleted_at IS NULL
         ${search ? 'AND (title LIKE :s OR slug LIKE :s)' : ''}
         ORDER BY start_datetime DESC LIMIT :limit OFFSET :offset`,
        search ? { tid, s: search, limit, offset } : { tid, limit, offset }
      );
      ok(res, { items: rows, meta: listMeta(total, q) });
    })
  );

  r.post(
    '/',
    ...tenant,
    requireAnyPermission('events.manage'),
    validateBody(eventBody),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const b = req.body as z.infer<typeof eventBody>;
      const uuid = randomUUID();
      const [header] = await pool.execute<ResultSetHeader>(
        `INSERT INTO events (uuid, tenant_id, title, slug, short_description, long_description, banner_url, thumbnail_url,
          start_datetime, end_datetime, timezone, venue_type, visibility, registration_required, status, support_email, support_phone, created_by)
         VALUES (:uuid, :tid, :title, :slug, :sd, :ld, :bu, :tu, :start, :end, :tz, :vt, :vis, :rr, :st, :se, :sp, :cb)`,
        {
          uuid,
          tid,
          title: b.title,
          slug: b.slug,
          sd: b.shortDescription ?? null,
          ld: b.longDescription ?? null,
          bu: b.bannerUrl ?? null,
          tu: b.thumbnailUrl ?? null,
          start: b.startDatetime,
          end: b.endDatetime,
          tz: b.timezone ?? 'Asia/Kolkata',
          vt: b.venueType ?? 'VIRTUAL',
          vis: b.visibility ?? 'PUBLIC',
          rr: b.registrationRequired ? 1 : 0,
          st: b.status ?? 'DRAFT',
          se: b.supportEmail ?? null,
          sp: b.supportPhone ?? null,
          cb: req.user?.sub ?? null,
        }
      );
      created(res, { id: header.insertId, uuid });
    })
  );

  r.get(
    '/:eventId',
    ...tenant,
    requireAnyPermission('events.view'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = Number(req.params.eventId);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM events WHERE id = :id AND tenant_id = :tid AND deleted_at IS NULL`,
        { id: eid, tid }
      );
      if (!rows[0]) throw new AppError(404, 'Event not found');
      ok(res, rows[0]);
    })
  );

  r.put(
    '/:eventId',
    ...tenant,
    requireAnyPermission('events.manage'),
    validateBody(eventBody.partial()),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = Number(req.params.eventId);
      const b = req.body as Partial<z.infer<typeof eventBody>>;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id FROM events WHERE id = :id AND tenant_id = :tid AND deleted_at IS NULL`,
        { id: eid, tid }
      );
      if (!rows[0]) throw new AppError(404, 'Event not found');
      await pool.execute(
        `UPDATE events SET
          title = COALESCE(:title, title),
          slug = COALESCE(:slug, slug),
          short_description = COALESCE(:sd, short_description),
          long_description = COALESCE(:ld, long_description),
          banner_url = COALESCE(:bu, banner_url),
          thumbnail_url = COALESCE(:tu, thumbnail_url),
          start_datetime = COALESCE(:start, start_datetime),
          end_datetime = COALESCE(:end, end_datetime),
          timezone = COALESCE(:tz, timezone),
          venue_type = COALESCE(:vt, venue_type),
          visibility = COALESCE(:vis, visibility),
          registration_required = COALESCE(:rr, registration_required),
          status = COALESCE(:st, status),
          support_email = COALESCE(:se, support_email),
          support_phone = COALESCE(:sp, support_phone),
          updated_by = :ub
         WHERE id = :id`,
        {
          id: eid,
          title: b.title ?? null,
          slug: b.slug ?? null,
          sd: b.shortDescription ?? null,
          ld: b.longDescription ?? null,
          bu: b.bannerUrl ?? null,
          tu: b.thumbnailUrl ?? null,
          start: b.startDatetime ?? null,
          end: b.endDatetime ?? null,
          tz: b.timezone ?? null,
          vt: b.venueType ?? null,
          vis: b.visibility ?? null,
          rr: b.registrationRequired === undefined ? null : b.registrationRequired ? 1 : 0,
          st: b.status ?? null,
          se: b.supportEmail ?? null,
          sp: b.supportPhone ?? null,
          ub: req.user?.sub ?? null,
        }
      );
      ok(res, { id: eid, updated: true });
    })
  );

  r.patch(
    '/:eventId/status',
    ...tenant,
    requireAnyPermission('events.manage'),
    validateBody(z.object({ status: z.string() })),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = Number(req.params.eventId);
      const { status } = req.body as { status: string };
      await pool.execute(`UPDATE events SET status = :st WHERE id = :id AND tenant_id = :tid`, {
        st: status,
        id: eid,
        tid,
      });
      ok(res, { id: eid, status });
    })
  );

  r.delete(
    '/:eventId',
    ...tenant,
    requireAnyPermission('events.delete'),
    asyncHandler(async (req, res) => {
      const tid = req.tenantId!;
      const eid = Number(req.params.eventId);
      await pool.execute(`UPDATE events SET deleted_at = NOW(3) WHERE id = :id AND tenant_id = :tid`, { id: eid, tid });
      ok(res, { id: eid, deleted: true });
    })
  );

  const regLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false });
  r.post(
    '/:eventId/register',
    regLimiter,
    openEventMiddleware(pool),
    optionalAuthMiddleware(env),
    validateBody(registrationBody),
    asyncHandler(async (req, res) => {
      const tenantId = req.tenantId!;
      const eventId = req.eventId!;
      const b = req.body as z.infer<typeof registrationBody>;
      if (!b.consentAccepted) throw new AppError(400, 'Consent required');
      const uuid = randomUUID();
      const uid = req.user?.sub ?? null;
      const [header] = await pool.execute<ResultSetHeader>(
        `INSERT INTO event_registrations (uuid, tenant_id, event_id, user_id, registration_type, full_name, email, phone,
          country, state, city, study_destination, course_interest, funding_required, estimated_loan_amount, intake,
          consent_accepted, source, utm_source, utm_medium, utm_campaign, registration_status)
         VALUES (:uuid, :tid, :eid, :uid, :rt, :fn, :em, :ph, :co, :st, :ci, :sd, :ci2, :fr, :ela, :intake, 1, :src, :us, :um, :uc, 'REGISTERED')`,
        {
          uuid,
          tid: tenantId,
          eid: eventId,
          uid,
          rt: b.registrationType,
          fn: b.fullName,
          em: b.email.toLowerCase(),
          ph: b.phone ?? null,
          co: b.country ?? null,
          st: b.state ?? null,
          ci: b.city ?? null,
          sd: b.studyDestination ?? null,
          ci2: b.courseInterest ?? null,
          fr: b.fundingRequired == null ? null : b.fundingRequired ? 1 : 0,
          ela: b.estimatedLoanAmount ?? null,
          intake: b.intake ?? null,
          src: b.source ?? 'web',
          us: b.utmSource ?? null,
          um: b.utmMedium ?? null,
          uc: b.utmCampaign ?? null,
        }
      );
      await writeAudit(pool, {
        tenantId,
        userId: uid,
        moduleName: 'registrations',
        actionName: 'public_register',
        entityType: 'event_registration',
        entityId: header.insertId,
        newValues: { email: b.email },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      created(res, { id: header.insertId, uuid });
    })
  );

  const leadSubmitBody = z.object({
    formSlug: z.string(),
    fullName: z.string().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    payload: z.record(z.string(), z.any()),
    boothId: z.coerce.number().optional(),
    roomId: z.coerce.number().optional(),
    sessionId: z.coerce.number().optional(),
    sourcePage: z.string().optional(),
    sourceType: z.string().optional(),
  });

  const leadLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 40, standardHeaders: true, legacyHeaders: false });

  const callbackBody = z.object({
    fullName: z.string(),
    email: z.string().email(),
    phone: z.string().optional(),
    preferredTime: z.string().optional(),
    notes: z.string().optional(),
    requestedForType: z.string(),
    requestedForId: z.coerce.number().optional().nullable(),
    boothId: z.coerce.number().optional().nullable(),
    roomId: z.coerce.number().optional().nullable(),
  });
  r.post(
    '/:eventId/callback-requests',
    leadLimiter,
    openEventMiddleware(pool),
    optionalAuthMiddleware(env),
    validateBody(callbackBody),
    asyncHandler(async (req, res) => {
      const tenantId = req.tenantId!;
      const eventId = req.eventId!;
      const b = req.body as z.infer<typeof callbackBody>;
      const [h] = await pool.execute<ResultSetHeader>(
        `INSERT INTO callback_requests (tenant_id, event_id, booth_id, room_id, requested_for_type, requested_for_id, full_name, email, phone, preferred_time, notes, status)
         VALUES (:tid, :eid, :bid, :rid, :rft, :rfi, :fn, :em, :ph, :pt, :notes, 'NEW')`,
        {
          tid: tenantId,
          eid: eventId,
          bid: b.boothId ?? null,
          rid: b.roomId ?? null,
          rft: b.requestedForType,
          rfi: b.requestedForId ?? null,
          fn: b.fullName,
          em: b.email,
          ph: b.phone ?? null,
          pt: b.preferredTime ?? null,
          notes: b.notes ?? null,
        }
      );
      created(res, { id: h.insertId });
    })
  );

  r.post(
    '/:eventId/leads/submit',
    leadLimiter,
    openEventMiddleware(pool),
    optionalAuthMiddleware(env),
    validateBody(leadSubmitBody),
    asyncHandler(async (req, res) => {
      const tenantId = req.tenantId!;
      const eventId = req.eventId!;
      const b = req.body as z.infer<typeof leadSubmitBody>;
      const [forms] = await pool.execute<(RowDataPacket & { id: number })[]>(
        `SELECT id FROM lead_forms WHERE event_id = :eid AND slug = :slug AND status = 'ACTIVE' LIMIT 1`,
        { eid: eventId, slug: b.formSlug }
      );
      if (!forms[0]) throw new AppError(404, 'Form not found');
      const formId = forms[0].id;
      const uuid = randomUUID();
      const uid = req.user?.sub ?? null;
      const [header] = await pool.execute<ResultSetHeader>(
        `INSERT INTO lead_submissions (uuid, tenant_id, event_id, form_id, booth_id, room_id, session_id, user_id,
          full_name, email, phone, payload_json, source_page, source_type, submission_status)
         VALUES (:uuid, :tid, :eid, :fid, :bid, :rid, :sid, :uid, :fn, :em, :ph, CAST(:pj AS JSON), :sp, :st, 'NEW')`,
        {
          uuid,
          tid: tenantId,
          eid: eventId,
          fid: formId,
          bid: b.boothId ?? null,
          rid: b.roomId ?? null,
          sid: b.sessionId ?? null,
          uid,
          fn: b.fullName ?? null,
          em: b.email?.toLowerCase() ?? null,
          ph: b.phone ?? null,
          pj: JSON.stringify(b.payload),
          sp: b.sourcePage ?? null,
          st: b.sourceType ?? 'web',
        }
      );
      created(res, { id: header.insertId, uuid });
    })
  );

  return r;
}
