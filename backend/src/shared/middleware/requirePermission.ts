import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';

export function requireAnyPermission(...codes: string[]): RequestHandler {
  return (req, _res, next) => {
    const user = req.user;
    if (!user) {
      next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      return;
    }
    if (user.isSuperAdmin) {
      next();
      return;
    }
    const ok = codes.some((c) => user.permissions.includes(c));
    if (!ok) {
      next(new AppError(403, 'Insufficient permissions', 'FORBIDDEN'));
      return;
    }
    next();
  };
}

export function requireAllPermissions(...codes: string[]): RequestHandler {
  return (req, _res, next) => {
    const user = req.user;
    if (!user) {
      next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      return;
    }
    if (user.isSuperAdmin) {
      next();
      return;
    }
    const ok = codes.every((c) => user.permissions.includes(c));
    if (!ok) {
      next(new AppError(403, 'Insufficient permissions', 'FORBIDDEN'));
      return;
    }
    next();
  };
}
