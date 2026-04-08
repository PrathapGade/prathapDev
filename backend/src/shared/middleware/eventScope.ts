import type { RequestHandler } from 'express';
import type { RowDataPacket } from 'mysql2';
import type { DbPool } from '../database/pool.js';
import { AppError } from '../errors/AppError.js';

/** Public/open routes: resolve event by id and attach tenant_id without requiring auth */
export function openEventMiddleware(pool: DbPool): RequestHandler {
  return async (req, _res, next) => {
    const eventId = Number(req.params.eventId);
    if (Number.isNaN(eventId)) {
      next(new AppError(400, 'Invalid event id', 'BAD_REQUEST'));
      return;
    }
    const [rows] = await pool.execute<(RowDataPacket & { id: number; tenant_id: number })[]>(
      `SELECT id, tenant_id FROM events WHERE id = :eid AND deleted_at IS NULL AND status IN ('PUBLISHED','LIVE') LIMIT 1`,
      { eid: eventId }
    );
    if (!rows[0]) {
      next(new AppError(404, 'Event not found', 'NOT_FOUND'));
      return;
    }
    req.eventId = rows[0].id;
    req.tenantId = rows[0].tenant_id;
    next();
  };
}

export function eventScopeMiddleware(pool: DbPool): RequestHandler {
  return async (req, _res, next) => {
    const tenantId = req.tenantId;
    if (tenantId == null || Number.isNaN(Number(tenantId))) {
      next(new AppError(400, 'Tenant context missing', 'TENANT_REQUIRED'));
      return;
    }
    const eventId = Number(req.params.eventId);
    if (Number.isNaN(eventId)) {
      next(new AppError(400, 'Invalid event id', 'BAD_REQUEST'));
      return;
    }
    const [rows] = await pool.execute<(RowDataPacket & { id: number })[]>(
      `SELECT id FROM events WHERE id = :eid AND tenant_id = :tid AND deleted_at IS NULL LIMIT 1`,
      { eid: eventId, tid: tenantId }
    );
    if (!rows[0]) {
      next(new AppError(404, 'Event not found', 'NOT_FOUND'));
      return;
    }
    req.eventId = eventId;
    next();
  };
}
