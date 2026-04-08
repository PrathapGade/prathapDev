import type { RequestHandler } from 'express';
import type { RowDataPacket } from 'mysql2';
import type { DbPool } from '../database/pool.js';
import { AppError } from '../errors/AppError.js';

export function boothTenantMiddleware(pool: DbPool): RequestHandler {
  return async (req, _res, next) => {
    const bid = Number(req.params.boothId);
    const tid = req.tenantId!;
    if (Number.isNaN(bid)) {
      next(new AppError(400, 'Invalid booth id'));
      return;
    }
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id FROM booths WHERE id = :id AND tenant_id = :tid AND deleted_at IS NULL`,
      { id: bid, tid }
    );
    if (!rows[0]) {
      next(new AppError(404, 'Booth not found'));
      return;
    }
    next();
  };
}

export function sessionTenantMiddleware(pool: DbPool): RequestHandler {
  return async (req, _res, next) => {
    const sid = Number(req.params.sessionId);
    const tid = req.tenantId!;
    if (Number.isNaN(sid)) {
      next(new AppError(400, 'Invalid session id'));
      return;
    }
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id FROM sessions WHERE id = :id AND tenant_id = :tid AND deleted_at IS NULL`,
      { id: sid, tid }
    );
    if (!rows[0]) {
      next(new AppError(404, 'Session not found'));
      return;
    }
    next();
  };
}

export function formTenantMiddleware(pool: DbPool): RequestHandler {
  return async (req, _res, next) => {
    const fid = Number(req.params.formId);
    const tid = req.tenantId!;
    if (Number.isNaN(fid)) {
      next(new AppError(400, 'Invalid form id'));
      return;
    }
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id FROM lead_forms WHERE id = :id AND tenant_id = :tid`,
      { id: fid, tid }
    );
    if (!rows[0]) {
      next(new AppError(404, 'Form not found'));
      return;
    }
    next();
  };
}
