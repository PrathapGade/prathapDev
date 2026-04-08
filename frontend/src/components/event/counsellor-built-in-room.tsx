'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, apiFetch, getApiWsBase } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { cn } from '@/lib/cn';

const DISPLAY_KEY = 'vep-live-display-name';
const CLIENT_KEY = 'vep-counsellor-cid';
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ICE: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export type ParticipantRole = 'VISITOR' | 'COUNSELLOR';

export type PresenceStatus = 'ACTIVE' | 'BUSY';

type PeerInfo = { displayName: string; role: ParticipantRole; status: PresenceStatus };

type ChatRow = {
  id: number;
  client_id: string;
  display_name: string;
  sender_role: ParticipantRole;
  body: string;
  created_at: string;
};

function normalizeParticipantRole(raw: string | undefined | null): ParticipantRole {
  return raw === 'COUNSELLOR' ? 'COUNSELLOR' : 'VISITOR';
}

function normalizePresenceStatus(raw: string | undefined | null): PresenceStatus {
  return raw === 'BUSY' ? 'BUSY' : 'ACTIVE';
}

function readOrCreateClientId(): string {
  if (typeof window === 'undefined') return '';
  let id = window.localStorage.getItem(CLIENT_KEY)?.trim() ?? '';
  if (!UUID_RE.test(id)) {
    id = crypto.randomUUID();
    window.localStorage.setItem(CLIENT_KEY, id);
  }
  return id;
}

function RemoteAudioOnly(props: { stream: MediaStream }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = props.stream;
    void el.play().catch(() => {});
  }, [props.stream]);
  return <audio ref={ref} autoPlay playsInline className="hidden" />;
}

function RemoteParticipantMedia(props: { stream: MediaStream; name: string }) {
  const vRef = useRef<HTMLVideoElement>(null);
  const hasVideo = props.stream.getVideoTracks().length > 0;
  useEffect(() => {
    const el = vRef.current;
    if (!el || !hasVideo) return;
    el.srcObject = props.stream;
    void el.play().catch(() => {});
  }, [props.stream, hasVideo]);
  if (hasVideo) {
    return (
      <div className="relative w-40 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-black shadow-md sm:w-48">
        <video
          ref={vRef}
          autoPlay
          playsInline
          className="aspect-video h-28 w-full object-cover sm:h-32"
        />
        <p className="absolute bottom-0 left-0 right-0 truncate bg-black/60 px-2 py-1 text-[10px] font-medium text-white">
          {props.name}
        </p>
      </div>
    );
  }
  return <RemoteAudioOnly stream={props.stream} />;
}

function LocalVideoPreview(props: { stream: MediaStream | null }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !props.stream) return;
    el.srcObject = props.stream;
    void el.play().catch(() => {});
  }, [props.stream]);
  if (!props.stream?.getVideoTracks().length) return null;
  return (
    <div className="relative w-40 shrink-0 overflow-hidden rounded-xl border-2 border-sky-500/80 bg-black shadow-md sm:w-48">
      <video ref={ref} autoPlay playsInline muted className="aspect-video h-28 w-full scale-x-[-1] object-cover sm:h-32" />
      <p className="absolute bottom-0 left-0 right-0 bg-sky-900/70 px-2 py-1 text-[10px] font-bold text-white">You</p>
    </div>
  );
}

function initials(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean);
  if (p.length === 0) return '?';
  if (p.length === 1) return p[0]!.slice(0, 2).toUpperCase();
  return (p[0]![0] + p[p.length - 1]![0]).toUpperCase();
}

function MicIcon(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3z" strokeLinecap="round" />
      <path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8" strokeLinecap="round" />
    </svg>
  );
}

function VideoCamIcon(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M15 10l4.553-2.276A1 1 0 0 1 21 8.618v6.764a1 1 0 0 1-1.447.894L15 14M5 18h8a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2z" />
    </svg>
  );
}

function SendIcon(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  );
}

export function CounsellorBuiltInRoom(props: {
  tenantSlug: string;
  eventSlug: string;
  roomSlug: string;
  backHref: string;
  /** From live URL ?as=counsellor — staff lands with counsellor mode pre-selected. */
  defaultJoinAsCounsellor?: boolean;
}) {
  const user = useAuthStore((s) => s.user);
  const [displayName, setDisplayName] = useState('');
  const [clientId, setClientId] = useState('');
  const [inRoom, setInRoom] = useState(false);
  const [messages, setMessages] = useState<ChatRow[]>([]);
  const [draft, setDraft] = useState('');
  const [sessionName, setSessionName] = useState('');
  const [peers, setPeers] = useState<Map<string, PeerInfo>>(new Map());
  const [participantRole, setParticipantRole] = useState<ParticipantRole>(() =>
    props.defaultJoinAsCounsellor ? 'COUNSELLOR' : 'VISITOR'
  );
  const [wsError, setWsError] = useState<string | null>(null);
  const [chatSchemaError, setChatSchemaError] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const [myAvailability, setMyAvailability] = useState<PresenceStatus>('ACTIVE');
  const myAvailabilityRef = useRef(myAvailability);
  myAvailabilityRef.current = myAvailability;
  const [localPreviewStream, setLocalPreviewStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [roomMeta, setRoomMeta] = useState<{ name: string; short_description: string | null } | null>(null);
  const [peopleOpenMobile, setPeopleOpenMobile] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const seenIds = useRef<Set<number>>(new Set());
  const listRef = useRef<HTMLDivElement>(null);

  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const iceQueueRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const offerBufferRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    setClientId(readOrCreateClientId());
    const stored = window.localStorage.getItem(DISPLAY_KEY)?.trim();
    const fromAuth = user?.email?.split('@')[0]?.trim();
    setDisplayName(stored || fromAuth || '');
  }, [user?.email]);

  useEffect(() => {
    if (props.defaultJoinAsCounsellor) setParticipantRole('COUNSELLOR');
  }, [props.defaultJoinAsCounsellor]);

  const remoteIds = useMemo(
    () => [...peers.keys()].filter((id) => id !== clientId),
    [peers, clientId]
  );

  const loadHistory = useCallback(async () => {
    const { messages: rows } = await apiFetch<{ messages: ChatRow[] }>(
      `/public/tenant/${props.tenantSlug}/events/${props.eventSlug}/live/room/${props.roomSlug}/messages?limit=100`
    );
    const normalized = rows.map((m) => ({
      ...m,
      sender_role: normalizeParticipantRole(m.sender_role as string),
    }));
    seenIds.current = new Set(normalized.map((m) => m.id));
    setMessages(normalized);
  }, [props.eventSlug, props.roomSlug, props.tenantSlug]);

  const teardownPeerConnectionsOnly = useCallback(() => {
    pcsRef.current.forEach((pc) => pc.close());
    pcsRef.current.clear();
    iceQueueRef.current.clear();
    offerBufferRef.current.clear();
    setRemoteStreams(new Map());
  }, []);

  const teardownMedia = useCallback(() => {
    teardownPeerConnectionsOnly();
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
  }, [teardownPeerConnectionsOnly]);

  const voiceOnRef = useRef(voiceOn);
  const videoOnRef = useRef(videoOn);
  const mediaOpenRef = useRef(false);
  useEffect(() => {
    voiceOnRef.current = voiceOn;
    videoOnRef.current = videoOn;
    mediaOpenRef.current = voiceOn || videoOn;
  }, [voiceOn, videoOn]);

  const ensureLocalMedia = useCallback(async () => {
    const wantA = voiceOnRef.current;
    const wantV = videoOnRef.current;
    if (!wantA && !wantV) return null;
    let s = localStreamRef.current;
    if (!s) {
      s = await navigator.mediaDevices.getUserMedia({
        audio: wantA,
        video: wantV ? { facingMode: 'user' } : false,
      });
      localStreamRef.current = s;
      return s;
    }
    if (wantV && !s.getVideoTracks().length) {
      const vs = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      vs.getVideoTracks().forEach((t) => s!.addTrack(t));
    }
    if (wantA && !s.getAudioTracks().length) {
      const as = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      as.getAudioTracks().forEach((t) => s!.addTrack(t));
    }
    if (!wantV) {
      s.getVideoTracks().forEach((t) => {
        t.stop();
        s!.removeTrack(t);
      });
    }
    if (!wantA) {
      s.getAudioTracks().forEach((t) => {
        t.stop();
        s!.removeTrack(t);
      });
    }
    return s;
  }, []);

  const sendVoice = useCallback((targetClientId: string, data: unknown) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: 'voice-signal', targetClientId, data }));
  }, []);

  const sendMediaModeration = useCallback(
    (scope: 'all' | 'one', targetClientId: string | undefined, audioMuted?: boolean, videoMuted?: boolean) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(
        JSON.stringify({
          type: 'moderate-media',
          scope,
          targetClientId,
          ...(audioMuted !== undefined ? { audioMuted } : {}),
          ...(videoMuted !== undefined ? { videoMuted } : {}),
        })
      );
    },
    []
  );

  const flushIce = useCallback(async (remoteId: string, pc: RTCPeerConnection) => {
    const q = iceQueueRef.current.get(remoteId) ?? [];
    iceQueueRef.current.delete(remoteId);
    for (const c of q) {
      try {
        await pc.addIceCandidate(c);
      } catch {
        /* ignore */
      }
    }
  }, []);

  const getOrCreatePc = useCallback(
    async (remoteId: string) => {
      let pc = pcsRef.current.get(remoteId);
      if (pc) return pc;
      pc = new RTCPeerConnection(ICE);
      pcsRef.current.set(remoteId, pc);
      const stream = await ensureLocalMedia();
      if (!stream) throw new Error('No local media');
      const aLive = voiceOnRef.current;
      const vLive = videoOnRef.current;
      stream.getTracks().forEach((t) => {
        if (t.kind === 'audio') t.enabled = aLive;
        if (t.kind === 'video') t.enabled = vLive;
        pc?.addTrack(t, stream);
      });
      pc.onicecandidate = (e) => {
        if (e.candidate) sendVoice(remoteId, { type: 'ice', candidate: e.candidate.toJSON() });
      };
      pc.ontrack = (ev) => {
        const ms = ev.streams[0];
        if (ms) setRemoteStreams((prev) => new Map(prev).set(remoteId, ms));
      };
      return pc;
    },
    [ensureLocalMedia, sendVoice]
  );

  const onRemoteOffer = useCallback(
    async (fromId: string, sdp: string) => {
      const pc = await getOrCreatePc(fromId);
      await pc.setRemoteDescription({ type: 'offer', sdp });
      await flushIce(fromId, pc);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendVoice(fromId, { type: 'answer', sdp: answer.sdp });
    },
    [flushIce, getOrCreatePc, sendVoice]
  );

  const onRemoteAnswer = useCallback(
    async (fromId: string, sdp: string) => {
      const pc = pcsRef.current.get(fromId);
      if (!pc) return;
      await pc.setRemoteDescription({ type: 'answer', sdp });
      await flushIce(fromId, pc);
    },
    [flushIce]
  );

  const onRemoteIce = useCallback(async (fromId: string, candidate: RTCIceCandidateInit) => {
    const pc = pcsRef.current.get(fromId);
    if (!pc || !pc.remoteDescription) {
      const q = iceQueueRef.current.get(fromId) ?? [];
      q.push(candidate);
      iceQueueRef.current.set(fromId, q);
      return;
    }
    try {
      await pc.addIceCandidate(candidate);
    } catch {
      /* ignore */
    }
  }, []);

  const connectVoiceToPeer = useCallback(
    async (remoteId: string, self: string) => {
      if (remoteId === self) return;
      if (self.localeCompare(remoteId) >= 0) return;
      const pc = await getOrCreatePc(remoteId);
      if (pc.signalingState !== 'stable') return;
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendVoice(remoteId, { type: 'offer', sdp: offer.sdp });
    },
    [getOrCreatePc, sendVoice]
  );

  const handleVoiceSignal = useCallback(
    (fromId: string, data: { type?: string; sdp?: string; candidate?: RTCIceCandidateInit }) => {
      if (!data?.type) return;
      if (data.type === 'offer' && typeof data.sdp === 'string') {
        if (!mediaOpenRef.current) {
          offerBufferRef.current.set(fromId, data.sdp);
          return;
        }
        void onRemoteOffer(fromId, data.sdp);
        return;
      }
      if (data.type === 'answer' && typeof data.sdp === 'string') {
        void onRemoteAnswer(fromId, data.sdp);
        return;
      }
      if (data.type === 'ice' && data.candidate) {
        void onRemoteIce(fromId, data.candidate);
      }
    },
    [onRemoteAnswer, onRemoteIce, onRemoteOffer]
  );

  const voiceHandlerRef = useRef(handleVoiceSignal);
  voiceHandlerRef.current = handleVoiceSignal;

  useEffect(() => {
    if (!voiceOn && !videoOn) {
      setLocalPreviewStream(null);
      teardownMedia();
      return;
    }
    void (async () => {
      try {
        await ensureLocalMedia();
        setLocalPreviewStream(localStreamRef.current);
        teardownPeerConnectionsOnly();
        for (const [fromId, sdp] of [...offerBufferRef.current.entries()]) {
          offerBufferRef.current.delete(fromId);
          await onRemoteOffer(fromId, sdp);
        }
        for (const rid of remoteIds) {
          await connectVoiceToPeer(rid, clientId);
        }
      } catch {
        setVoiceOn(false);
        setVideoOn(false);
        setLocalPreviewStream(null);
      }
    })();
  }, [
    voiceOn,
    videoOn,
    clientId,
    connectVoiceToPeer,
    ensureLocalMedia,
    onRemoteOffer,
    remoteIds,
    teardownMedia,
    teardownPeerConnectionsOnly,
  ]);

  const disconnectWs = useCallback(() => {
    wsRef.current?.close();
    wsRef.current = null;
  }, []);

  useEffect(() => {
    if (!inRoom || !clientId || !sessionName) return;
    setWsError(null);
    const wsBase = getApiWsBase();
    const q = new URLSearchParams({
      tenantSlug: props.tenantSlug,
      eventSlug: props.eventSlug,
      roomSlug: props.roomSlug,
      clientId,
      displayName: sessionName,
      role: participantRole,
      availability: myAvailabilityRef.current,
    });
    const ws = new WebSocket(`${wsBase}/live/ws?${q.toString()}`);
    wsRef.current = ws;

    ws.onopen = () => {
      try {
        ws.send(JSON.stringify({ type: 'set-status', status: myAvailabilityRef.current }));
      } catch {
        /* ignore */
      }
    };

    ws.onmessage = (ev) => {
      let msg: {
        type?: string;
        id?: number;
        clientId?: string;
        displayName?: string;
        body?: string;
        createdAt?: string;
        role?: string;
        senderRole?: string;
        status?: string;
        role?: string;
        audioMuted?: boolean;
        videoMuted?: boolean;
        peers?: { clientId: string; displayName: string; role?: string; status?: string }[];
        peer?: { clientId: string; displayName: string; role?: string; status?: string };
        fromClientId?: string;
        data?: { type?: string; sdp?: string; candidate?: RTCIceCandidateInit };
      };
      try {
        msg = JSON.parse(ev.data as string) as typeof msg;
      } catch {
        return;
      }
      if (msg.type === 'joined' && msg.peers) {
        const m = new Map<string, PeerInfo>();
        for (const p of msg.peers) {
          m.set(p.clientId, {
            displayName: p.displayName,
            role: normalizeParticipantRole(p.role),
            status: normalizePresenceStatus(p.status),
          });
        }
        setPeers(m);
        return;
      }
      if (msg.type === 'peer-joined' && msg.peer) {
        setPeers((prev) =>
          new Map(prev).set(msg.peer!.clientId, {
            displayName: msg.peer!.displayName,
            role: normalizeParticipantRole(msg.peer!.role),
            status: normalizePresenceStatus(msg.peer!.status),
          })
        );
        return;
      }
      if (msg.type === 'peer-status' && msg.clientId && msg.status) {
        setPeers((prev) => {
          const cur = prev.get(msg.clientId!);
          if (!cur) return prev;
          const n = new Map(prev);
          n.set(msg.clientId!, { ...cur, status: normalizePresenceStatus(msg.status) });
          return n;
        });
        return;
      }
      if (msg.type === 'media-moderation') {
        if (msg.audioMuted === true) setVoiceOn(false);
        if (msg.audioMuted === false) setVoiceOn(true);
        if (msg.videoMuted === true) setVideoOn(false);
        if (msg.videoMuted === false) setVideoOn(true);
        return;
      }
      if (msg.type === 'peer-left' && msg.clientId) {
        const leftId = msg.clientId;
        const pc = pcsRef.current.get(leftId);
        if (pc) {
          pc.close();
          pcsRef.current.delete(leftId);
        }
        iceQueueRef.current.delete(leftId);
        offerBufferRef.current.delete(leftId);
        setRemoteStreams((prev) => {
          const n = new Map(prev);
          n.delete(leftId);
          return n;
        });
        setPeers((prev) => {
          const n = new Map(prev);
          n.delete(leftId);
          return n;
        });
        return;
      }
      if (msg.type === 'chat' && msg.id != null && msg.body != null) {
        if (seenIds.current.has(msg.id)) return;
        seenIds.current.add(msg.id);
        setMessages((prev) => [
          ...prev,
          {
            id: msg.id!,
            client_id: msg.clientId ?? '',
            display_name: msg.displayName ?? 'Guest',
            sender_role: normalizeParticipantRole(msg.senderRole),
            body: msg.body!,
            created_at: msg.createdAt ?? new Date().toISOString(),
          },
        ]);
        return;
      }
      if (msg.type === 'error' && msg.code === 'DB_SCHEMA') {
        setChatSchemaError(true);
        return;
      }
      if (msg.type === 'voice-signal' && msg.fromClientId && msg.data) {
        voiceHandlerRef.current(msg.fromClientId, msg.data);
      }
    };

    ws.onerror = () => setWsError('Connection error');
    ws.onclose = () => {
      if (wsRef.current === ws) wsRef.current = null;
    };

    return () => {
      ws.close();
      if (wsRef.current === ws) wsRef.current = null;
    };
  }, [
    inRoom,
    clientId,
    sessionName,
    participantRole,
    props.eventSlug,
    props.roomSlug,
    props.tenantSlug,
  ]);

  const enterRoom = useCallback(async () => {
    setWsError(null);
    const name = displayName.trim() || 'Guest';
    window.localStorage.setItem(DISPLAY_KEY, name);
    setChatSchemaError(false);
    const cid = readOrCreateClientId();
    setClientId(cid);
    try {
      await loadHistory();
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setWsError(
          'Room or event was not found. Check the URL, or confirm the event is published and the counselling room slug is correct.'
        );
        return;
      }
      if (e instanceof ApiError && e.code === 'CHAT_STORAGE_NOT_READY') {
        setWsError(
          'The server is missing the chat database table. Run the SQL file database/006_room_live_chat.sql on your MySQL database, restart the backend, then click Enter room again.'
        );
        return;
      }
      if (e instanceof ApiError && e.code === 'CHAT_SENDER_ROLE_NOT_READY') {
        setWsError(
          'Run database/007_room_live_messages_sender_role.sql (or from the backend folder: npm run migrate:room-chat-role), restart the API, then try again.'
        );
        return;
      }
      if (e instanceof ApiError && (e.status === 0 || e.code === 'NETWORK_ERROR')) {
        setWsError(
          'Cannot reach the API. Start the backend (e.g. npm run dev in the backend folder), and set frontend/.env.local to NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1 using the same host you open in the browser (localhost vs 127.0.0.1 must match CORS_ORIGIN in backend/.env).'
        );
        return;
      }
      if (e instanceof ApiError) {
        setWsError(e.message || 'The server returned an error while loading messages.');
        return;
      }
      setWsError('Could not load chat history. Check the browser Network tab for the failing request.');
      return;
    }
    setSessionName(name);
    setInRoom(true);
  }, [displayName, loadHistory]);

  useEffect(() => {
    return () => {
      disconnectWs();
      teardownMedia();
    };
  }, [disconnectWs, teardownMedia]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!inRoom) return;
    void apiFetch<{ room: { name: string; short_description: string | null } }>(
      `/public/tenant/${props.tenantSlug}/events/${props.eventSlug}/rooms/${props.roomSlug}`
    )
      .then((r) =>
        setRoomMeta({ name: r.room.name, short_description: r.room.short_description ?? null })
      )
      .catch(() => setRoomMeta(null));
  }, [inRoom, props.eventSlug, props.roomSlug, props.tenantSlug]);

  const peopleRows = useMemo(() => {
    const rows: {
      id: string;
      label: string;
      isSelf: boolean;
      role: ParticipantRole;
      status: PresenceStatus;
    }[] = [];
    rows.push({
      id: clientId,
      label: sessionName,
      isSelf: true,
      role: participantRole,
      status: myAvailability,
    });
    for (const [id, info] of peers) {
      if (id === clientId) continue;
      rows.push({
        id,
        label: info.displayName,
        isSelf: false,
        role: info.role,
        status: info.status,
      });
    }
    return rows;
  }, [clientId, myAvailability, participantRole, peers, sessionName]);

  const remoteLabels = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of peopleRows) m.set(r.id, r.label);
    return m;
  }, [peopleRows]);

  useEffect(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    try {
      ws.send(JSON.stringify({ type: 'set-status', status: myAvailability }));
    } catch {
      /* ignore */
    }
  }, [myAvailability]);

  const sendChat = useCallback(() => {
    const body = draft.trim();
    if (!body || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'chat', body }));
    setDraft('');
  }, [draft]);

  if (!inRoom) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-6 px-6">
        <div className="w-full max-w-md space-y-2 text-center">
          <h2 className="text-lg font-semibold text-white">Join counselling support</h2>
          <p className="text-sm text-zinc-400">
            One shared room: <strong className="text-zinc-300">visitors</strong> ask for help;{' '}
            <strong className="text-zinc-300">counsellors</strong> reply in the same thread. Voice, optional video, and
            Active/Busy status show who is free to connect.
          </p>
        </div>
        <div className="w-full max-w-lg space-y-3">
          <p className="text-center text-[11px] font-bold uppercase tracking-wider text-zinc-500">I am joining as</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setParticipantRole('VISITOR')}
              className={cn(
                'rounded-xl border-2 p-4 text-left transition',
                participantRole === 'VISITOR'
                  ? 'border-cyan-500/80 bg-cyan-950/35 shadow-[0_0_20px_-8px_rgba(34,211,238,0.4)]'
                  : 'border-white/10 bg-zinc-900/40 hover:border-white/20'
              )}
            >
              <p className="font-semibold text-white">Visitor · attendee</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Get answers from counsellors in this room. Your messages are labeled as visitor.
              </p>
            </button>
            <button
              type="button"
              onClick={() => setParticipantRole('COUNSELLOR')}
              className={cn(
                'rounded-xl border-2 p-4 text-left transition',
                participantRole === 'COUNSELLOR'
                  ? 'border-violet-500/80 bg-violet-950/35 shadow-[0_0_20px_-8px_rgba(167,139,250,0.35)]'
                  : 'border-white/10 bg-zinc-900/40 hover:border-white/20'
              )}
            >
              <p className="font-semibold text-white">Counsellor · staff</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Reply to visitors; your messages show a staff badge. Use an admin bookmark with{' '}
                <code className="rounded bg-black/30 px-1 text-[10px] text-zinc-300">?as=counsellor</code> on the live URL.
              </p>
            </button>
          </div>
        </div>
        <div className="w-full max-w-sm space-y-3 text-left">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">Display name</label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={80}
            placeholder="How you appear in the room"
            className="w-full rounded-lg border border-white/15 bg-zinc-900/80 px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-cyan-500/50 focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
          />
        </div>
        {wsError ? <p className="max-w-md text-center text-sm text-amber-300">{wsError}</p> : null}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => void enterRoom()}
            className="rounded-lg bg-gradient-to-b from-cyan-400 to-sky-600 px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
          >
            Enter room
          </button>
          <Link
            href={props.backHref}
            className="text-sm font-medium text-zinc-400 underline-offset-4 hover:text-white hover:underline"
          >
            Cancel
          </Link>
        </div>
      </div>
    );
  }

  const roomTitle = roomMeta?.name ?? 'Counsellor support';

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-gradient-to-b from-slate-900 via-slate-900 to-zinc-950 px-2 py-2 sm:px-3 sm:py-3 md:px-4 md:py-4">
      <div className="mx-auto flex h-full w-full max-w-6xl min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-600/40 bg-white text-slate-900 shadow-[0_24px_80px_-12px_rgba(0,0,0,0.45)]">
        <div className="flex shrink-0 flex-col gap-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Live support · Chatroom</p>
            <h2 className="truncate text-lg font-semibold tracking-tight text-slate-900">{roomTitle}</h2>
            <p className="mt-0.5 text-xs leading-snug text-slate-600">
              {roomMeta?.short_description ??
                'Everyone in this room shares one conversation. You can also start a voice call so others online can hear you.'}
            </p>
            {participantRole === 'COUNSELLOR' ? (
              <p className="mt-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-900">
                Counsellor mode: you see everyone who joined; visitors only see themselves and staff in the list. You can mute/unmute
                participant mic and video using the counsellor controls.
              </p>
            ) : (
              <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                Visitor mode: the people list shows you and counsellors only — not other visitors. Voice and video reach counsellors; a counsellor can mute
                your mic or camera when needed.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2 sm:items-end">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <label className="flex items-center gap-2 text-[11px] text-slate-600">
                <span className="hidden font-medium sm:inline">My status</span>
                <select
                  value={myAvailability}
                  onChange={(e) => setMyAvailability(e.target.value as PresenceStatus)}
                  className="max-w-[11rem] rounded-full border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-semibold text-slate-800 shadow-sm"
                  aria-label="Your availability for calls"
                >
                  <option value="ACTIVE">Active — free to connect</option>
                  <option value="BUSY">Busy — do not disturb</option>
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setVoiceOn((v) => !v)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition',
                  voiceOn
                    ? 'border-emerald-500/60 bg-emerald-50 text-emerald-900 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                )}
              >
                <MicIcon className="h-4 w-4 shrink-0" />
                {voiceOn ? 'Voice on' : 'Voice'}
              </button>
              <button
                type="button"
                onClick={() => setVideoOn((v) => !v)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition',
                  videoOn
                    ? 'border-sky-500/60 bg-sky-50 text-sky-900 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                )}
              >
                <VideoCamIcon className="h-4 w-4 shrink-0" />
                {videoOn ? 'Video on' : 'Video'}
              </button>
              <Link
                href={props.backHref}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Leave room
              </Link>
            </div>
          </div>
        </div>

        {(voiceOn || videoOn || remoteStreams.size > 0) && (
          <div className="shrink-0 border-b border-slate-200 bg-slate-950 px-3 py-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">Live video & audio</p>
            <div className="flex flex-wrap items-start gap-2">
              <LocalVideoPreview stream={localPreviewStream} />
              {[...remoteStreams.entries()].map(([id, stream]) => (
                <RemoteParticipantMedia key={id} stream={stream} name={remoteLabels.get(id) ?? 'Participant'} />
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
              People marked <strong className="text-emerald-400">Active</strong> are signaling they can take voice/video.{' '}
              <strong className="text-amber-400">Busy</strong> means do not disturb — you can still try to connect, but they may
              not answer.
            </p>
          </div>
        )}

        {chatSchemaError ? (
          <p className="shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950">
            Run <code className="rounded bg-amber-100/80 px-1 font-mono text-[11px]">database/006_room_live_chat.sql</code> and{' '}
            <code className="rounded bg-amber-100/80 px-1 font-mono text-[11px]">007_room_live_messages_sender_role.sql</code>{' '}
            (or <code className="font-mono text-[11px]">npm run migrate:room-chat-role</code> in backend) on MySQL.
          </p>
        ) : null}
        {wsError ? (
          <p className="shrink-0 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-900">{wsError}</p>
        ) : null}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* People in chat — vFairs-style roster */}
          <aside className="flex shrink-0 flex-col border-b border-slate-200 bg-slate-50/90 md:w-72 md:border-b-0 md:border-r">
            <button
              type="button"
              className="flex w-full items-center justify-between px-4 py-3 text-left md:pointer-events-none md:cursor-default"
              onClick={() => setPeopleOpenMobile((o) => !o)}
              aria-expanded={peopleOpenMobile}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">People in chat</p>
                <p className="text-xs text-slate-600">
                  {peopleRows.length} online · interact in the group thread below
                </p>
              </div>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 md:hidden">
                {peopleOpenMobile ? 'Hide' : 'Show'}
              </span>
            </button>
            <div
              className={cn(
                'min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3',
                peopleOpenMobile ? 'max-h-48 border-t border-slate-200 pt-2' : 'hidden max-h-48 md:block md:max-h-none md:border-t md:border-slate-200 md:pt-2'
              )}
            >
              {peopleRows.map((row) => (
                <div
                  key={row.id}
                  className="rounded-xl border border-transparent bg-white/80 px-3 py-2.5 shadow-sm ring-1 ring-slate-200/60"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white',
                        row.isSelf ? 'bg-sky-600' : row.role === 'COUNSELLOR' ? 'bg-violet-600' : 'bg-slate-600'
                      )}
                    >
                      {initials(row.label)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {row.label}
                        {row.isSelf ? (
                          <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-sky-600">You</span>
                        ) : null}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                            row.role === 'COUNSELLOR'
                              ? 'bg-violet-100 text-violet-800'
                              : 'bg-slate-200 text-slate-700'
                          )}
                        >
                          {row.role === 'COUNSELLOR' ? 'Counsellor' : 'Visitor'}
                        </span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                            row.status === 'BUSY' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800'
                          )}
                        >
                          {row.status === 'BUSY' ? 'Busy' : 'Active'}
                        </span>
                      </div>
                    </div>
                  </div>
                  {participantRole === 'COUNSELLOR' && !row.isSelf ? (
                    <div className="mt-2 flex flex-wrap gap-1 border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() => sendMediaModeration('one', row.id, true, undefined)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Mute mic
                      </button>
                      <button
                        type="button"
                        onClick={() => sendMediaModeration('one', row.id, false, undefined)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Unmute mic
                      </button>
                      <button
                        type="button"
                        onClick={() => sendMediaModeration('one', row.id, undefined, true)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Mute video
                      </button>
                      <button
                        type="button"
                        onClick={() => sendMediaModeration('one', row.id, undefined, false)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Unmute video
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            {participantRole === 'COUNSELLOR' ? (
              <div className="border-t border-violet-200 bg-violet-50/60 px-3 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-violet-900">Counsellor controls</p>
                <p className="mt-1 text-[10px] leading-snug text-violet-900/85">
                  These controls are visible only to counsellors. Visitors cannot access moderation actions.
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => sendMediaModeration('all', undefined, true, undefined)}
                    className="rounded-lg border border-violet-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-violet-900 shadow-sm hover:bg-violet-50"
                  >
                    Mute all mics
                  </button>
                  <button
                    type="button"
                    onClick={() => sendMediaModeration('all', undefined, false, undefined)}
                    className="rounded-lg border border-violet-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-violet-900 shadow-sm hover:bg-violet-50"
                  >
                    Unmute all mics
                  </button>
                  <button
                    type="button"
                    onClick={() => sendMediaModeration('all', undefined, undefined, true)}
                    className="rounded-lg border border-violet-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-violet-900 shadow-sm hover:bg-violet-50"
                  >
                    Mute all video
                  </button>
                  <button
                    type="button"
                    onClick={() => sendMediaModeration('all', undefined, undefined, false)}
                    className="rounded-lg border border-violet-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-violet-900 shadow-sm hover:bg-violet-50"
                  >
                    Unmute all video
                  </button>
                </div>
              </div>
            ) : null}
            <div className="hidden border-t border-slate-200 bg-white/60 px-4 py-3 text-[11px] leading-relaxed text-slate-500 md:block">
              <p className="font-semibold text-slate-700">How this room works</p>
              <p className="mt-1">
                Same thread for everyone. Set <strong className="text-slate-800">Active</strong> or{' '}
                <strong className="text-slate-800">Busy</strong> so others know if you are free for voice/video. Turn on{' '}
                <strong className="text-slate-800">Video</strong> or <strong className="text-slate-800">Voice</strong> to connect
                (browser WebRTC).
              </p>
            </div>
          </aside>

          {/* Embedded chat box */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-slate-100/80">
            <div className="shrink-0 border-b border-slate-200/80 bg-white/90 px-4 py-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Chat box</p>
              <p className="text-xs text-slate-600">Public thread for this counselling room — type below to reach the group.</p>
            </div>
            <div
              ref={listRef}
              className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-4"
              aria-live="polite"
            >
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/50 py-12 text-center">
                  <p className="text-sm font-medium text-slate-700">No messages yet</p>
                  <p className="mt-1 max-w-sm text-xs text-slate-500">
                    Say hello — counsellors and other attendees in this room will see your message here.
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const mine = m.client_id === clientId;
                  const staff = m.sender_role === 'COUNSELLOR';
                  return (
                    <div key={m.id} className={cn('flex gap-2', mine ? 'flex-row-reverse' : 'flex-row')}>
                      <div
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white',
                          mine ? 'bg-sky-600' : staff ? 'bg-violet-600' : 'bg-slate-500'
                        )}
                      >
                        {mine ? initials(sessionName) : initials(m.display_name)}
                      </div>
                      <div className={cn('max-w-[min(100%,28rem)]', mine ? 'items-end' : 'items-start')}>
                        <div
                          className={cn(
                            'rounded-2xl rounded-tl-sm border px-3.5 py-2.5 text-sm shadow-sm',
                            mine
                              ? 'border-sky-200 bg-sky-600 text-white'
                              : staff
                                ? 'border-violet-200 bg-violet-50 text-slate-800'
                                : 'border-slate-200 bg-white text-slate-800'
                          )}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <p
                              className={cn(
                                'text-[10px] font-bold uppercase tracking-wide',
                                mine ? 'text-sky-100' : 'text-slate-500'
                              )}
                            >
                              {mine ? 'You' : m.display_name}
                            </p>
                            {staff ? (
                              <span
                                className={cn(
                                  'rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide',
                                  mine ? 'bg-white/20 text-white' : 'bg-violet-200 text-violet-900'
                                )}
                              >
                                Counsellor
                              </span>
                            ) : !mine ? (
                              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-700">
                                Visitor
                              </span>
                            ) : (
                              <span className="rounded-full bg-sky-500/40 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-sky-100">
                                Visitor
                              </span>
                            )}
                          </div>
                          <p className={cn('mt-1 whitespace-pre-wrap leading-relaxed', mine ? 'text-white' : 'text-slate-800')}>
                            {m.body}
                          </p>
                          <p className={cn('mt-1.5 text-[10px]', mine ? 'text-sky-200' : 'text-slate-400')}>
                            {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="shrink-0 border-t border-slate-200 bg-white p-3 sm:p-4">
              <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 shadow-inner">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendChat();
                    }
                  }}
                  maxLength={4000}
                  rows={1}
                  placeholder="Write a message to the room…"
                  className="max-h-32 min-h-[44px] min-w-0 flex-1 resize-none rounded-xl border-0 bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
                />
                <button
                  type="button"
                  onClick={sendChat}
                  className="mb-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm transition hover:bg-sky-500"
                  aria-label="Send message"
                >
                  <SendIcon className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-center text-[10px] text-slate-500">
                Microphone / camera run only while Voice or Video is on · best for small groups · strict networks may need TURN
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
