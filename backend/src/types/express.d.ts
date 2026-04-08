import type { JwtUser } from '../shared/types/auth.js';

declare global {
  namespace Express {
    interface Request {
      user?: JwtUser;
      tenantId?: number | null;
      eventId?: number;
    }
  }
}

export {};
