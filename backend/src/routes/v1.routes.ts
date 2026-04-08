import { Router } from 'express';
import type { Env } from '../config/env.js';
import type { DbPool } from '../shared/database/pool.js';
import { createAuthRouter } from '../modules/auth/auth.routes.js';
import { createAdminRouter } from '../modules/admin/admin.routes.js';
import { createTenantRouter } from '../modules/tenant/tenant.routes.js';
import { createEventsRootRouter } from '../modules/events/eventsRoot.routes.js';
import { createEventNestedRouter } from '../modules/events/eventNested.routes.js';
import { createEventResourcesRouter } from '../modules/events/eventResources.routes.js';
import { createPartnersRouter } from '../modules/partners/partners.routes.js';
import { createSpeakersRouter } from '../modules/speakers/speakers.routes.js';
import {
  createBoothRepresentativesRouter,
  createSessionSpeakersRouter,
  createFormFieldsRouter,
} from '../modules/auxiliary/auxiliary.routes.js';
import { createMediaRouter } from '../modules/media/media.routes.js';
import { createTrackingRouter } from '../modules/tracking/tracking.routes.js';
import { createPublicRouter } from '../modules/public/public.routes.js';
import { createCounsellorLiveRouter } from '../modules/counsellor-live/counsellor-live.routes.js';

export function createV1Router(env: Env, pool: DbPool): Router {
  const v1 = Router();

  v1.use('/auth', createAuthRouter(env, pool));
  v1.use('/admin', createAdminRouter(env, pool));
  v1.use('/tenant', createTenantRouter(env, pool));

  v1.use('/events', createEventsRootRouter(env, pool));
  v1.use('/events/:eventId', createEventNestedRouter(env, pool));
  v1.use('/events/:eventId', createEventResourcesRouter(env, pool));

  v1.use('/partners', createPartnersRouter(env, pool));
  v1.use('/speakers', createSpeakersRouter(env, pool));
  v1.use('/booths/:boothId/representatives', createBoothRepresentativesRouter(env, pool));
  v1.use('/sessions/:sessionId/speakers', createSessionSpeakersRouter(env, pool));
  v1.use('/forms/:formId/fields', createFormFieldsRouter(env, pool));

  v1.use('/media', createMediaRouter(env, pool));
  v1.use('/tracking', createTrackingRouter(env, pool));

  v1.use('/public/tenant/:tenantSlug', createPublicRouter(env, pool));
  v1.use('/public/tenant/:tenantSlug', createCounsellorLiveRouter(pool));

  return v1;
}
