import type { CupId, ItemType, TrackId } from './types';

export type OnlineVehicleType = 'kart' | 'motorcycle';

/**
 * Rangel Kart Online Multiplayer Protocol (v1)
 *
 * Shared wire contract between the browser client (`OnlineSession`) and any
 * backend server implementation (e.g. `server/relay.mjs` or an authoritative
 * WebSocket / room server).
 */
export const ONLINE_PROTOCOL_VERSION = 1;

export const MAX_ONLINE_ROOM_PLAYERS = 4;

export type OnlineTransportMode = 'broadcast' | 'websocket';

export type OnlineConnectionState =
  | 'local'
  | 'connecting'
  | 'online'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

export type OnlineRoomStatus = 'idle' | 'hosting' | 'joining' | 'connected' | 'error';

export type OnlineErrorCode =
  | 'INVALID_URL'
  | 'INVALID_CODE'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'RACE_IN_PROGRESS'
  | 'NOT_HOST'
  | 'HOST_LEFT'
  | 'CONNECTION_TIMEOUT'
  | 'CONNECTION_FAILED'
  | 'CONNECTION_LOST'
  | 'RECONNECT_FAILED'
  | 'UNSUPPORTED_TRANSPORT'
  | 'PROTOCOL_MISMATCH'
  | 'UNKNOWN';

export interface OnlineErrorInfo {
  code: OnlineErrorCode;
  message: string;
  at: number;
}

export interface OnlinePeer {
  peerId: string;
  nickname: string;
  racerId: string;
  outfitIndex: number;
  vehicleType?: OnlineVehicleType;
  isHost: boolean;
  ready: boolean;
  connected?: boolean;
  lastSeen: number;
}

export interface RemoteKartPacket {
  peerId: string;
  racerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  steerVisual: number;
  visualSlip: number;
  spinAngle: number;
  drifting: boolean;
  driftStage: number;
  hopTimer: number;
  boostTimer: number;
  shieldTimer: number;
  starTimer?: number;
  shrinkTimer?: number;
  stunTimer: number;
  heldItem?: ItemType;
  lap: number;
  progress: number;
  finished: boolean;
  finishTime: number;
  seq?: number;
  sentAt?: number;
}

export type RemoteItemKind = 'acorn' | 'book' | 'mud' | 'wrapper' | 'lightning';

export interface RemoteItemPacket {
  peerId: string;
  racerId: string;
  item: RemoteItemKind;
  x: number;
  y: number;
  angle: number;
  sentAt?: number;
}

export interface OnlineRaceStartPayload {
  roomCode: string;
  trackId: TrackId;
  peers: OnlinePeer[];
  startedAt: number;
  /** Optional synchronized countdown duration in ms (defaults to 2700ms on client). */
  countdownMs?: number;
  /** When set, the race is part of a Cup (multi-race championship) on this room. */
  cupId?: CupId | null;
  /** 0-based index of the race within the Cup. */
  cupRaceIndex?: number;
}

export interface OnlineRaceFinishPayload {
  peerId: string;
  racerId?: string;
  finishTime: number;
  lap: number;
  rank?: number;
}

export interface CreateRoomPayload {
  roomCode: string;
  trackId: TrackId;
  peer: OnlinePeer;
}

export interface RoomSyncPayload {
  roomCode: string;
  trackId?: TrackId;
  peers: OnlinePeer[];
  inRace?: boolean;
  /** Selected Cup for this room (null = single free race). */
  cupId?: CupId | null;
  /** Current race index within the Cup (0-based). */
  cupRaceIndex?: number;
}

export interface UpdatePeerPayload {
  peerId: string;
  nickname?: string;
  racerId?: string;
  outfitIndex?: number;
  vehicleType?: OnlineVehicleType;
  ready?: boolean;
}

export interface SetReadyPayload {
  peerId: string;
  ready: boolean;
}

export interface SetTrackPayload {
  trackId: TrackId;
}

export interface LeavePayload {
  peerId: string;
  reason?: 'manual' | 'disconnect' | 'kicked';
}

export interface HeartbeatPayload {
  peerId: string;
}

export interface PingPayload {
  t: number;
}

export interface ServerErrorPayload {
  code?: OnlineErrorCode;
  message: string;
}

export interface WireMessagePayloadMap {
  CREATE_ROOM: CreateRoomPayload;
  JOIN_REQ: OnlinePeer;
  ROOM_SYNC: RoomSyncPayload;
  UPDATE_PEER: UpdatePeerPayload;
  SET_READY: SetReadyPayload;
  SET_TRACK: SetTrackPayload;
  LEAVE: LeavePayload;
  START_RACE: OnlineRaceStartPayload;
  KART_STATE: RemoteKartPacket;
  ITEM_EVENT: RemoteItemPacket;
  RACE_FINISH: OnlineRaceFinishPayload;
  HEARTBEAT: HeartbeatPayload;
  PING: PingPayload;
  PONG: PingPayload;
  SERVER_ERROR: ServerErrorPayload;
}

export type WireMessageType = keyof WireMessagePayloadMap;

export interface WireEnvelope<T extends WireMessageType = WireMessageType> {
  /** Protocol version (defaults to 1 when omitted by legacy relays). */
  v?: number;
  roomCode: string;
  senderId: string;
  type: T;
  payload?: WireMessagePayloadMap[T];
  /** Client/server epoch timestamp in ms. */
  ts?: number;
}

/** Backward-compatible alias for generic wire envelopes. */
export type WireMessage = WireEnvelope;

export interface OnlineLobbySnapshot {
  status: OnlineRoomStatus;
  connectionState: OnlineConnectionState;
  transportMode: OnlineTransportMode;
  serverUrl: string;
  pingMs: number | null;
  reconnectAttempt: number;
  roomCode: string;
  trackId: TrackId;
  isHost: boolean;
  localPeerId: string;
  localNickname: string;
  localReady: boolean;
  peers: OnlinePeer[];
  statusMessage: string;
  transportName: string;
  lastError: OnlineErrorInfo | null;
  /** Cup selected for the room (null = single free race). */
  cupId: CupId | null;
  /** 0-based race index within the selected Cup. */
  cupRaceIndex: number;
}

const VALID_WIRE_TYPES = new Set<string>([
  'CREATE_ROOM',
  'JOIN_REQ',
  'ROOM_SYNC',
  'UPDATE_PEER',
  'SET_READY',
  'SET_TRACK',
  'LEAVE',
  'START_RACE',
  'KART_STATE',
  'ITEM_EVENT',
  'RACE_FINISH',
  'HEARTBEAT',
  'PING',
  'PONG',
  'SERVER_ERROR',
]);

export function isWireEnvelope(raw: unknown): raw is WireEnvelope {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Record<string, unknown>;
  return (
    typeof candidate.type === 'string' &&
    VALID_WIRE_TYPES.has(candidate.type) &&
    typeof candidate.roomCode === 'string' &&
    typeof candidate.senderId === 'string'
  );
}
