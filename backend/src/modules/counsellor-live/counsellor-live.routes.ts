import { Router } from 'express';
import type { DbPool } from '../../shared/database/pool.js';
import { AppError } from '../../shared/errors/AppError.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { ok } from '../../shared/utils/response.js';
import { listRoomMessages, resolveCounsellorRoom } from './counsellor-live.service.js';

function isMissingChatTable(err: unknown): boolean {
  const e = err as { code?: string; errno?: number };
  return e.code === 'ER_NO_SUCH_TABLE' || e.errno === 1146;
}

function isMissingSenderRoleColumn(err: unknown): boolean {
  const e = err as { code?: string; errno?: number; message?: string };
  if (e.code === 'ER_BAD_FIELD_ERROR' || e.errno === 1054) return true;
  return typeof e.message === 'string' && e.message.includes('sender_role');
}

/** Mounted under `/public/tenant/:tenantSlug`. */
export function createCounsellorLiveRouter(pool: DbPool): Router {
  const r = Router({ mergeParams: true });

  r.get(
    '/events/:eventSlug/live/room/:roomSlug/messages',
    asyncHandler(async (req, res) => {
      const tenantSlug = req.params.tenantSlug as string;
      const eventSlug = req.params.eventSlug as string;
      const roomSlug = req.params.roomSlug as string;
      const afterIdRaw = req.query.afterId;
      const afterId =
        typeof afterIdRaw === 'string' && /^\d+$/.test(afterIdRaw) ? Number(afterIdRaw) : null;
      const limitRaw = req.query.limit;
      const limit =
        typeof limitRaw === 'string' && /^\d+$/.test(limitRaw) ? Number(limitRaw) : 50;

      const { roomId } = await resolveCounsellorRoom(pool, tenantSlug, eventSlug, roomSlug);
      try {
        const messages = await listRoomMessages(pool, roomId, afterId, limit);
        ok(res, { messages });
      } catch (err: unknown) {
        if (isMissingChatTable(err)) {
          throw new AppError(
            503,
            'Chat storage is not set up. Run database/006_room_live_chat.sql on MySQL, then restart the API.',
            'CHAT_STORAGE_NOT_READY'
          );
        }
        if (isMissingSenderRoleColumn(err)) {
          throw new AppError(
            503,
            'Run database/007_room_live_messages_sender_role.sql (or npm run migrate:room-chat-role in backend), then restart the API.',
            'CHAT_SENDER_ROLE_NOT_READY'
          );
        }
        throw err;
      }
    })
  );

  return r;
}
