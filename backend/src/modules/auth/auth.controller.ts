import type { CookieOptions, Request, Response } from 'express';
import type { Env } from '../../config/env.js';
import { created, ok } from '../../shared/utils/response.js';
import { writeAudit } from '../../shared/services/audit.service.js';
import type { DbPool } from '../../shared/database/pool.js';
import { AuthService } from './auth.service.js';

function refreshCookieOptions(env: Env): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export class AuthController {
  constructor(
    private readonly env: Env,
    private readonly pool: DbPool,
    private readonly service: AuthService
  ) {}

  login = async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    const result = await this.service.login(email, password);
    res.cookie('refresh_token', result.refreshToken, refreshCookieOptions(this.env));
    await writeAudit(this.pool, {
      tenantId: result.user.tenantId,
      userId: result.user.sub,
      moduleName: 'auth',
      actionName: 'login',
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    ok(res, {
      accessToken: result.accessToken,
      user: {
        id: result.user.sub,
        uuid: result.user.uuid,
        email: result.user.email,
        tenantId: result.user.tenantId,
        roles: result.user.roles,
        permissions: result.user.permissions,
        isSuperAdmin: result.user.isSuperAdmin,
      },
    });
  };

  refresh = async (req: Request, res: Response) => {
    const raw = req.cookies?.refresh_token as string | undefined;
    const result = await this.service.refresh(raw);
    ok(res, { accessToken: result.accessToken, user: result.user });
  };

  logout = async (req: Request, res: Response) => {
    const userId = req.user?.sub;
    const raw = req.cookies?.refresh_token as string | undefined;
    if (userId) {
      await this.service.logout(userId, raw);
    }
    res.clearCookie('refresh_token', { path: '/api/v1/auth' });
    ok(res, { loggedOut: true });
  };

  me = async (req: Request, res: Response) => {
    const userId = req.user!.sub;
    const u = await this.service.me(userId);
    ok(res, u);
  };

  forgotPassword = async (req: Request, res: Response) => {
    const { email } = req.body as { email: string };
    await writeAudit(this.pool, {
      moduleName: 'auth',
      actionName: 'forgot_password_request',
      newValues: { email },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    ok(res, { message: 'If an account exists for this email, you will receive reset instructions.' });
  };

  resetPassword = async (_req: Request, res: Response) => {
    if (!this.env.PASSWORD_RESET_ENABLED) {
      res.status(501).json({
        success: false,
        error: { message: 'Password reset is not enabled in this deployment.', code: 'NOT_IMPLEMENTED' },
      });
      return;
    }
    ok(res, { ok: true });
  };
}
