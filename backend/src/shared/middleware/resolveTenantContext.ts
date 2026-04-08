import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';

/** Resolves active tenant for tenant-scoped admin APIs: JWT tenant, or X-Tenant-Id for super admin */
export const resolveTenantContext: RequestHandler = (req, _res, next) => {
  const user = req.user;
  if (!user) {
    next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    return;
  }
  if (user.isSuperAdmin) {
    const header = req.headers['x-tenant-id'];
    const tid = header ? Number(header) : NaN;
    if (!header || Number.isNaN(tid) || tid <= 0) {
      next(new AppError(400, 'X-Tenant-Id header required for platform admin', 'TENANT_REQUIRED'));
      return;
    }
    req.tenantId = tid;
    next();
    return;
  }
  if (user.tenantId == null) {
    next(new AppError(403, 'No tenant associated with user', 'FORBIDDEN'));
    return;
  }
  req.tenantId = user.tenantId;
  next();
};
