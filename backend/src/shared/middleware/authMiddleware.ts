import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';
import type { Env } from '../../config/env.js';
import { verifyAccess } from '../utils/jwt.js';

export function authMiddleware(env: Env): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    const bearer = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    const cookieToken = (req as unknown as { cookies?: Record<string, string> }).cookies?.access_token;
    const token = bearer || cookieToken;
    if (!token) {
      next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      return;
    }
    try {
      req.user = verifyAccess(token, env.JWT_ACCESS_SECRET);
      req.tenantId = req.user.tenantId;
      next();
    } catch {
      next(new AppError(401, 'Invalid or expired token', 'UNAUTHORIZED'));
    }
  };
}

export function optionalAuthMiddleware(env: Env): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    const bearer = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!bearer) {
      next();
      return;
    }
    try {
      req.user = verifyAccess(bearer, env.JWT_ACCESS_SECRET);
      req.tenantId = req.user.tenantId;
    } catch {
      /* ignore */
    }
    next();
  };
}
