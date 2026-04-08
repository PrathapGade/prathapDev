import type { IncomingMessage } from 'node:http';
import type { Server } from 'node:http';
import { WebSocket as WsSocket, WebSocketServer } from 'ws';
import type { DbPool } from '../../shared/database/pool.js';
import {
  insertRoomMessage,
  resolveCounsellorRoom,
  type ParticipantRole,
} from './counsellor-live.service.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_PEERS_PER_ROOM = 48;
const MAX_CHAT_PER_MINUTE = 40;
const MAX_BODY = 4000;

type PresenceStatus = 'ACTIVE' | 'BUSY';

type ClientMeta = {
  clientId: string;
  displayName: string;
  role: ParticipantRole;
  status: PresenceStatus;
  tenantSlug: string;
  eventSlug: string;
  roomSlug: string;
  roomId: number;
  eventId: number;
};

function parseParticipantRole(raw: string | null): ParticipantRole {
  const u = raw?.trim().toUpperCase() ?? '';
  return u === 'COUNSELLOR' ? 'COUNSELLOR' : 'VISITOR';
}

function parsePresenceStatus(raw: string | null): PresenceStatus {
  const u = raw?.trim().toUpperCase() ?? '';
  return u === 'BUSY' ? 'BUSY' : 'ACTIVE';
}

const metaByWs = new WeakMap<WsSocket, ClientMeta>();
const channels = new Map<string, Set<WsSocket>>();
const chatRate = new Map<string, number[]>();
const moderateRate = new Map<string, number[]>();
const MAX_MODERATE_PER_MINUTE = 30;

function channelKey(tenantSlug: string, eventSlug: string, roomSlug: string) {
  return `${tenantSlug}\0${eventSlug}\0${roomSlug}`;
}

function safeJsonSend(ws: WsSocket, payload: unknown) {
  if (ws.readyState !== WsSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    /* ignore */
  }
}

/** Visitors only see counsellors in the roster (privacy); counsellors see everyone. */
function peersForJoinSnapshot(channel: Set<WsSocket>, selfClientId: string, recipientRole: ParticipantRole) {
  const peers: {
    clientId: string;
    displayName: string;
    role: ParticipantRole;
    status: PresenceStatus;
  }[] = [];
  for (const w of channel) {
    const m = metaByWs.get(w);
    if (!m || m.clientId === selfClientId) continue;
    if (recipientRole === 'VISITOR' && m.role === 'VISITOR') continue;
    peers.push({ clientId: m.clientId, displayName: m.displayName, role: m.role, status: m.status });
  }
  return peers;
}

function allowModerateRate(key: string): boolean {
  const now = Date.now();
  const arr = moderateRate.get(key) ?? [];
  const fresh = arr.filter((t) => now - t < 60_000);
  if (fresh.length >= MAX_MODERATE_PER_MINUTE) return false;
  fresh.push(now);
  moderateRate.set(key, fresh);
  return true;
}

function broadcastChannel(
  tenantSlug: string,
  eventSlug: string,
  roomSlug: string,
  payload: unknown,
  except?: WsSocket
) {
  const key = channelKey(tenantSlug, eventSlug, roomSlug);
  const set = channels.get(key);
  if (!set) return;
  const data = JSON.stringify(payload);
  for (const ws of set) {
    if (ws === except) continue;
    if (ws.readyState === WsSocket.OPEN) {
      try {
        ws.send(data);
      } catch {
        /* ignore */
      }
    }
  }
}

function broadcastPeerJoined(
  tenantSlug: string,
  eventSlug: string,
  roomSlug: string,
  joining: ClientMeta,
  except: WsSocket
) {
  const key = channelKey(tenantSlug, eventSlug, roomSlug);
  const set = channels.get(key);
  if (!set) return;
  const peerPayload = {
    type: 'peer-joined' as const,
    peer: {
      clientId: joining.clientId,
      displayName: joining.displayName,
      role: joining.role,
      status: joining.status,
    },
  };
  for (const w of set) {
    if (w === except) continue;
    const recv = metaByWs.get(w);
    if (!recv) continue;
    if (recv.role === 'VISITOR' && joining.role === 'VISITOR') continue;
    safeJsonSend(w, peerPayload);
  }
}

function broadcastPeerLeft(
  tenantSlug: string,
  eventSlug: string,
  roomSlug: string,
  leavingClientId: string,
  leavingRole: ParticipantRole
) {
  const key = channelKey(tenantSlug, eventSlug, roomSlug);
  const set = channels.get(key);
  if (!set) return;
  const payload = { type: 'peer-left' as const, clientId: leavingClientId };
  for (const w of set) {
    const recv = metaByWs.get(w);
    if (!recv) continue;
    if (recv.role === 'VISITOR' && leavingRole === 'VISITOR') continue;
    safeJsonSend(w, payload);
  }
}

function broadcastPeerStatus(
  tenantSlug: string,
  eventSlug: string,
  roomSlug: string,
  subjectClientId: string,
  subjectRole: ParticipantRole,
  status: PresenceStatus
) {
  const key = channelKey(tenantSlug, eventSlug, roomSlug);
  const set = channels.get(key);
  if (!set) return;
  const payload = {
    type: 'peer-status' as const,
    clientId: subjectClientId,
    status,
    role: subjectRole,
  };
  const data = JSON.stringify(payload);
  for (const w of set) {
    const recv = metaByWs.get(w);
    if (!recv) continue;
    if (recv.role === 'VISITOR' && subjectRole === 'VISITOR' && subjectClientId !== recv.clientId) continue;
    if (w.readyState === WsSocket.OPEN) {
      try {
        w.send(data);
      } catch {
        /* ignore */
      }
    }
  }
}

function allowChatRate(key: string): boolean {
  const now = Date.now();
  const arr = chatRate.get(key) ?? [];
  const fresh = arr.filter((t) => now - t < 60_000);
  if (fresh.length >= MAX_CHAT_PER_MINUTE) return false;
  fresh.push(now);
  chatRate.set(key, fresh);
  return true;
}

function findPeerSocket(channel: Set<WsSocket>, targetClientId: string): WsSocket | null {
  for (const w of channel) {
    const m = metaByWs.get(w);
    if (m?.clientId === targetClientId) return w;
  }
  return null;
}

async function handleMessage(
  pool: DbPool,
  ws: WsSocket,
  raw: string,
  meta: ClientMeta,
  channelSockets: Set<WsSocket>
) {
  let msg: {
    type?: string;
    body?: string;
    status?: string;
    targetClientId?: string;
    data?: unknown;
    scope?: string;
    audioMuted?: boolean;
    videoMuted?: boolean;
  };
  try {
    msg = JSON.parse(raw) as typeof msg;
  } catch {
    return;
  }
  const t = msg.type;
  if (t === 'set-status' && (msg.status === 'ACTIVE' || msg.status === 'BUSY')) {
    meta.status = msg.status;
    broadcastPeerStatus(
      meta.tenantSlug,
      meta.eventSlug,
      meta.roomSlug,
      meta.clientId,
      meta.role,
      meta.status
    );
    return;
  }

  if (t === 'moderate-media' && meta.role === 'COUNSELLOR') {
    const rateKey = `${channelKey(meta.tenantSlug, meta.eventSlug, meta.roomSlug)}:${meta.clientId}`;
    if (!allowModerateRate(rateKey)) {
      safeJsonSend(ws, { type: 'error', code: 'RATE_LIMIT', message: 'Too many moderation actions' });
      return;
    }
    const scope = msg.scope === 'one' ? 'one' : msg.scope === 'all' ? 'all' : null;
    if (!scope) {
      safeJsonSend(ws, { type: 'error', code: 'BAD_MODERATION', message: 'scope must be all or one' });
      return;
    }
    const hasAudio = typeof msg.audioMuted === 'boolean';
    const hasVideo = typeof msg.videoMuted === 'boolean';
    if (!hasAudio && !hasVideo) {
      safeJsonSend(ws, { type: 'error', code: 'BAD_MODERATION', message: 'audioMuted and/or videoMuted required' });
      return;
    }
    const payload: {
      type: 'media-moderation';
      audioMuted?: boolean;
      videoMuted?: boolean;
    } = { type: 'media-moderation' };
    if (hasAudio) payload.audioMuted = msg.audioMuted;
    if (hasVideo) payload.videoMuted = msg.videoMuted;

    if (scope === 'all') {
      for (const peer of channelSockets) {
        if (peer === ws) continue;
        safeJsonSend(peer, payload);
      }
      return;
    }

    const tid = typeof msg.targetClientId === 'string' ? msg.targetClientId.trim() : '';
    if (!UUID_RE.test(tid)) {
      safeJsonSend(ws, { type: 'error', code: 'BAD_MODERATION', message: 'Invalid targetClientId' });
      return;
    }
    if (tid === meta.clientId) {
      safeJsonSend(ws, { type: 'error', code: 'BAD_MODERATION', message: 'Cannot target yourself' });
      return;
    }
    const target = findPeerSocket(channelSockets, tid);
    if (!target) {
      safeJsonSend(ws, { type: 'error', code: 'NOT_FOUND', message: 'Participant not in room' });
      return;
    }
    safeJsonSend(target, payload);
    return;
  }
  if (t === 'chat' && typeof msg.body === 'string') {
    const body = msg.body.trim();
    if (body.length < 1 || body.length > MAX_BODY) {
      safeJsonSend(ws, { type: 'error', code: 'BAD_MESSAGE', message: 'Invalid message length' });
      return;
    }
    const rateKey = `${channelKey(meta.tenantSlug, meta.eventSlug, meta.roomSlug)}:${meta.clientId}`;
    if (!allowChatRate(rateKey)) {
      safeJsonSend(ws, { type: 'error', code: 'RATE_LIMIT', message: 'Too many messages' });
      return;
    }
    try {
      const row = await insertRoomMessage(
        pool,
        meta.roomId,
        meta.eventId,
        meta.clientId,
        meta.displayName,
        meta.role,
        body
      );
      const out = {
        type: 'chat' as const,
        id: row.id,
        clientId: row.client_id,
        displayName: row.display_name,
        senderRole: row.sender_role,
        body: row.body,
        createdAt: row.created_at,
      };
      const data = JSON.stringify(out);
      for (const peer of channelSockets) {
        if (peer.readyState === WsSocket.OPEN) {
          try {
            peer.send(data);
          } catch {
            /* ignore */
          }
        }
      }
    } catch (e) {
      const code = e instanceof Error && e.message.includes('room_live_messages') ? 'DB_SCHEMA' : 'SEND_FAILED';
      safeJsonSend(ws, {
        type: 'error',
        code,
        message:
          code === 'DB_SCHEMA'
            ? 'Chat storage is not migrated. Run database/006_room_live_chat.sql and 007_room_live_messages_sender_role.sql (or npm run migrate:room-chat-role in backend).'
            : 'Could not save message.',
      });
    }
    return;
  }

  if (t === 'voice-signal' && typeof msg.targetClientId === 'string' && msg.data != null) {
    const target = findPeerSocket(channelSockets, msg.targetClientId);
    if (!target || target.readyState !== WsSocket.OPEN) return;
    safeJsonSend(target, {
      type: 'voice-signal',
      fromClientId: meta.clientId,
      data: msg.data,
    });
  }
}

async function onConnection(pool: DbPool, ws: WsSocket, req: IncomingMessage) {
  const host = req.headers.host ?? 'localhost';
  let url: URL;
  try {
    url = new URL(req.url ?? '/', `http://${host}`);
  } catch {
    ws.close(1008, 'Bad URL');
    return;
  }

  const tenantSlug = url.searchParams.get('tenantSlug')?.trim() ?? '';
  const eventSlug = url.searchParams.get('eventSlug')?.trim() ?? '';
  const roomSlug = url.searchParams.get('roomSlug')?.trim() ?? '';
  const clientId = url.searchParams.get('clientId')?.trim() ?? '';
  const displayNameRaw = url.searchParams.get('displayName')?.trim() ?? 'Guest';
  const role = parseParticipantRole(url.searchParams.get('role'));
  const status = parsePresenceStatus(url.searchParams.get('availability'));

  if (!tenantSlug || !eventSlug || !roomSlug || !UUID_RE.test(clientId)) {
    ws.close(1008, 'Invalid join parameters');
    return;
  }

  const displayName = displayNameRaw.slice(0, 80) || 'Guest';

  let roomId: number;
  let eventId: number;
  try {
    const r = await resolveCounsellorRoom(pool, tenantSlug, eventSlug, roomSlug);
    roomId = r.roomId;
    eventId = r.eventId;
  } catch {
    ws.close(1008, 'Room not found');
    return;
  }

  const key = channelKey(tenantSlug, eventSlug, roomSlug);
  let set = channels.get(key);
  if (!set) {
    set = new Set();
    channels.set(key, set);
  }
  if (set.size >= MAX_PEERS_PER_ROOM) {
    ws.close(1008, 'Room is full');
    return;
  }

  const meta: ClientMeta = {
    clientId,
    displayName,
    role,
    status,
    tenantSlug,
    eventSlug,
    roomSlug,
    roomId,
    eventId,
  };
  metaByWs.set(ws, meta);
  set.add(ws);

  safeJsonSend(ws, {
    type: 'joined',
    clientId,
    role,
    status,
    peers: peersForJoinSnapshot(set, clientId, role),
  });
  broadcastPeerJoined(tenantSlug, eventSlug, roomSlug, meta, ws);

  ws.on('message', (data) => {
    const m = metaByWs.get(ws);
    if (!m) return;
    const text = typeof data === 'string' ? data : data.toString('utf8');
    void handleMessage(pool, ws, text, m, set!);
  });

  ws.on('close', () => {
    const ch = channels.get(key);
    if (!ch) return;
    const leaving = metaByWs.get(ws);
    const leavingId = leaving?.clientId ?? clientId;
    const leavingRole = leaving?.role ?? role;
    ch.delete(ws);
    if (ch.size === 0) channels.delete(key);
    broadcastPeerLeft(tenantSlug, eventSlug, roomSlug, leavingId, leavingRole);
  });
}

export function attachCounsellorLiveWss(server: Server, pool: DbPool) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const host = req.headers.host ?? 'localhost';
    let pathname: string;
    try {
      pathname = new URL(req.url ?? '/', `http://${host}`).pathname;
    } catch {
      socket.destroy();
      return;
    }
    if (pathname !== '/api/v1/live/ws') {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      void onConnection(pool, ws, req);
    });
  });
}
