import jwt from 'jsonwebtoken';
import type { JwtUser } from '../types/auth.js';

export function signAccess(user: JwtUser, secret: string, expiresIn: string): string {
  return jwt.sign(
    {
      sub: user.sub,
      uuid: user.uuid,
      email: user.email,
      tenantId: user.tenantId,
      roles: user.roles,
      permissions: user.permissions,
      isSuperAdmin: user.isSuperAdmin,
    },
    secret,
    { expiresIn: expiresIn as jwt.SignOptions['expiresIn'] }
  );
}

export function signRefresh(payload: { sub: number; tid: number | null }, secret: string, expiresIn: string): string {
  return jwt.sign(payload, secret, { expiresIn: expiresIn as jwt.SignOptions['expiresIn'] });
}

export function verifyAccess(token: string, secret: string): JwtUser {
  const decoded = jwt.verify(token, secret) as jwt.JwtPayload & Record<string, unknown>;
  return {
    sub: Number(decoded.sub),
    uuid: String(decoded.uuid),
    email: String(decoded.email),
    tenantId: decoded.tenantId === null || decoded.tenantId === undefined ? null : Number(decoded.tenantId),
    roles: (decoded.roles as string[]) ?? [],
    permissions: (decoded.permissions as string[]) ?? [],
    isSuperAdmin: Boolean(decoded.isSuperAdmin),
  };
}

export function verifyRefresh(token: string, secret: string): { sub: number; tid: number | null } {
  const decoded = jwt.verify(token, secret) as jwt.JwtPayload & { tid?: number | null };
  return { sub: Number(decoded.sub), tid: decoded.tid ?? null };
}
