import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import type { Env } from '../../config/env.js';
import type { DbPool } from '../../shared/database/pool.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { authMiddleware } from '../../shared/middleware/authMiddleware.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { forgotPasswordSchema, loginSchema, resetPasswordSchema } from './auth.validators.js';

export function createAuthRouter(env: Env, pool: DbPool): Router {
  const r = Router();
  const repo = new AuthRepository(pool);
  const service = new AuthService(env, repo);
  const c = new AuthController(env, pool, service);

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false });
  const leadLikeLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });

  r.post('/login', authLimiter, validateBody(loginSchema), asyncHandler(c.login));
  r.post('/refresh', authLimiter, asyncHandler(c.refresh));
  r.post('/logout', authMiddleware(env), asyncHandler(c.logout));
  r.get('/me', authMiddleware(env), asyncHandler(c.me));
  r.post('/forgot-password', leadLikeLimiter, validateBody(forgotPasswordSchema), asyncHandler(c.forgotPassword));
  r.post('/reset-password', leadLikeLimiter, validateBody(resetPasswordSchema), asyncHandler(c.resetPassword));

  return r;
}
