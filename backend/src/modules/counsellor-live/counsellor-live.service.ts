import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import type { DbPool } from '../../shared/database/pool.js';
import { AppError } from '../../shared/errors/AppError.js';

export type ParticipantRole = 'VISITOR' | 'COUNSELLOR';

export type CounsellorMessageRow = {
  id: number;
  client_id: string;
  display_name: string;
  sender_role: ParticipantRole;
  body: string;
  created_at: string;
};

export async function resolveCounsellorRoom(
  pool: DbPool,
  tenantSlug: string,
  eventSlug: string,
  roomSlug: string
): Promise<{ roomId: number; eventId: number }> {
  const [tenants] = await pool.execute<RowDataPacket[]>(
    `SELECT id FROM tenants WHERE slug = :s AND deleted_at IS NULL AND status = 'ACTIVE' LIMIT 1`,
    { s: tenantSlug }
  );
  if (!tenants[0]) throw new AppError(404, 'Tenant not found');

  const [events] = await pool.execute<RowDataPacket[]>(
    `SELECT id FROM events WHERE tenant_id = :tid AND slug = :es AND deleted_at IS NULL AND status IN ('PUBLISHED','LIVE') LIMIT 1`,
    { tid: tenants[0].id, es: eventSlug }
  );
  if (!events[0]) throw new AppError(404, 'Event not found');

  const eid = events[0].id as number;
  const [rooms] = await pool.execute<RowDataPacket[]>(
    `SELECT id FROM rooms WHERE event_id = :eid AND slug = :rs AND deleted_at IS NULL AND status = 'ACTIVE' LIMIT 1`,
    { eid, rs: roomSlug }
  );
  if (!rooms[0]) throw new AppError(404, 'Room not found');

  return { roomId: rooms[0].id as number, eventId: eid };
}

export async function listRoomMessages(
  pool: DbPool,
  roomId: number,
  afterId: number | null,
  limit: number
): Promise<CounsellorMessageRow[]> {
  const lim = Math.min(Math.max(limit, 1), 100);
  const [rows] = await pool.execute<RowDataPacket[]>(
    afterId != null && afterId > 0
      ? `SELECT id, client_id, display_name, sender_role, body, created_at
         FROM room_live_messages WHERE room_id = :rid AND id > :aid ORDER BY id ASC LIMIT ${lim}`
      : `SELECT id, client_id, display_name, sender_role, body, created_at
         FROM room_live_messages WHERE room_id = :rid ORDER BY id DESC LIMIT ${lim}`,
    afterId != null && afterId > 0 ? { rid: roomId, aid: afterId } : { rid: roomId }
  );
  const list = rows as CounsellorMessageRow[];
  if (afterId != null && afterId > 0) return list;
  return list.reverse();
}

export async function insertRoomMessage(
  pool: DbPool,
  roomId: number,
  eventId: number,
  clientId: string,
  displayName: string,
  senderRole: ParticipantRole,
  body: string
): Promise<CounsellorMessageRow> {
  const [header] = await pool.execute<ResultSetHeader>(
    `INSERT INTO room_live_messages (room_id, event_id, client_id, display_name, sender_role, body)
     VALUES (:rid, :eid, :cid, :dn, :sr, :body)`,
    { rid: roomId, eid: eventId, cid: clientId, dn: displayName, sr: senderRole, body }
  );
  const id = Number(header.insertId);
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, client_id, display_name, sender_role, body, created_at FROM room_live_messages WHERE id = :id LIMIT 1`,
    { id }
  );
  const row = rows[0] as CounsellorMessageRow | undefined;
  if (!row) throw new AppError(500, 'Failed to load message');
  return row;
}
