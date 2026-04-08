import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import type { Env } from './config/env.js';
import type { DbPool } from './shared/database/pool.js';
import { errorHandler } from './shared/middleware/errorHandler.js';
import { createV1Router } from './routes/v1.routes.js';

export function createApp(env: Env, pool: DbPool) {
  const app = express();
  app.disable('x-powered-by');
  // Default CORP is same-origin and blocks fetch() from the Next.js dev origin (e.g. :3000 → :4000).
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/api/v1', createV1Router(env, pool));

  app.use(errorHandler);
  return app;
}
