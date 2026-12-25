import {
  ONLINE_PROTOCOL_VERSION,
  isWireEnvelope,
  type OnlineConnectionState,
  type OnlineTransportMode,
  type WireEnvelope,
} from './onlineProtocol';
import type { OnlineTransportAdapter, TransportHandlers } from './onlineTransport';

/**
 * RANGEL KART — Supabase Realtime (Broadcast) transport adapter.
 *
 * Talks to Supabase's Realtime WebSocket endpoint directly (`/realtime/v1/websocket`,
 * Phoenix protocol v1.0.0), so no external SDK is bundled and the whole protocol v1
 * (`onlineProtocol.ts`) is reused as-is:
 *
 *   roomCode "ABCD"  ->  Realtime channel topic  "realtime:rangel_kart_room:ABCD"
 *   WireEnvelope     ->  broadcast user event    "wire"
 *
 * Room membership and state sync stay host-authoritative, exactly like the WebSocket
 * relay (`server/relay.mjs`): the host answers JOIN_REQ with ROOM_SYNC, and only the
 * host sends ROOM_SYNC / START_RACE / SET_TRACK.
 *
 * Protocol reference: https://supabase.com/docs/guides/realtime/protocol
 */

export interface SupabaseRealtimeConfig {
  /** Project URL, e.g. `https://xxxx.supabase.co` */
  url: string;
  /** Supabase anon (public) API key — safe to ship in the client. */
  anonKey: string;
  /** How long to wait for the initial `phx_join` reply before failing (ms). */
  joinTimeoutMs?: number;
  /** Realtime client timeout in ms (client heartbeat interval is derived from it). */
  timeoutMs?: number;
  /** Realtime API version segment, defaults to `v1`. */
  apiVersion?: string;
}

export interface SupabaseTransportOptions {
  connectTimeoutMs?: number;
  maxReconnectAttempts?: number;
  baseReconnectDelayMs?: number;
}

interface PhoenixFrame {
  topic: string;
  event: string;
  payload: Record<string, unknown>;
  ref: string | null;
  join_ref?: string | null;
}

interface PhoenixJoinPayload {
  config: {
    broadcast: { self: boolean; ack: boolean };
    presence: { key: string };
    private: boolean;
  };
  access_token?: string;
}

const ROOM_TOPIC_PREFIX = 'realtime:rangel_kart_room:';
const IDLE_TOPIC = `${ROOM_TOPIC_PREFIX}_lobby`;

/** Realtime topic for a room code; `""`/`undefined` → the idle lobby topic. */
export function supabaseChannelTopic(roomCode?: string | null): string {
  const clean = (roomCode ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean ? `${ROOM_TOPIC_PREFIX}${clean}` : IDLE_TOPIC;
}

/**
 * Normalizes a project URL into the Realtime WebSocket endpoint.
 * Accepts `https://proj.supabase.co`, `wss://proj.supabase.co`, or a full
 * `wss://proj.supabase.co/realtime/v1/websocket?apikey=...` URL.
 */
export function buildSupabaseRealtimeUrl(
  projectUrl: string,
  anonKey: string,
  apiVersion = 'v1'
): string {
  const trimmed = projectUrl.trim();
  let base: URL;
  try {
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
      base = new URL(trimmed.replace(/^https?:/i, (m) => m)); // keep as-is (http/https/ws/wss)
    } else {
      base = new URL(`https://${trimmed}`);
    }
  } catch {
    throw new Error(`URL de Supabase inválida: ${projectUrl}`);
  }

  // Already a full realtime websocket URL
  if (/\/realtime\/v\d+\/websocket/i.test(base.pathname)) {
    if (!base.searchParams.get('apikey')) base.searchParams.set('apikey', anonKey);
    if (!base.searchParams.get('vsn')) base.searchParams.set('vsn', '1.0.0');
    return base.toString();
  }

  const proto =
    base.protocol === 'http:' || base.protocol === 'ws:' ? 'ws:' : 'wss:';
  const params = new URLSearchParams({ apikey: anonKey, vsn: '1.0.0' });
  return `${proto}//${base.host}/realtime/${apiVersion}/websocket?${params.toString()}`;
}

/** Heuristic: does this string look like a Supabase project URL (or local realtime)? */
export function isSupabaseProjectUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const u = new URL(/^wss?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return (
      /\/realtime\/v\d+\/websocket/i.test(u.pathname) ||
      /\.supabase\.(co|in|net)$/i.test(u.hostname) ||
      u.hostname === 'localhost' ||
      u.hostname === '127.0.0.1'
    );
  } catch {
    return false;
  }
}

/**
 * Supabase Realtime Broadcast transport.
 * Implements the same `OnlineTransportAdapter` contract as `WebSocketTransport`.
 */
export class SupabaseTransport implements OnlineTransportAdapter {
  public readonly mode: OnlineTransportMode = 'websocket';
  public readonly url: string;

  private socket: WebSocket | null = null;
  private state: OnlineConnectionState = 'disconnected';
  private connectTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private reconnectAttempt = 0;
  private hasConnectedOnce = false;
  private manualDisconnect = false;

  private refCounter = 0;
  private joinRef: string | null = null;
  private topic: string = IDLE_TOPIC;
  private roomCode = '';
  private channelJoined = false;
  private pendingQueue: WireEnvelope[] = [];

  private readonly connectTimeoutMs: number;
  private readonly maxReconnectAttempts: number;
  private readonly baseReconnectDelayMs: number;
  private readonly timeoutMs: number;

  constructor(
    private readonly config: SupabaseRealtimeConfig,
    private readonly handlers: TransportHandlers,
    options: SupabaseTransportOptions = {}
  ) {
    this.url = buildSupabaseRealtimeUrl(config.url, config.anonKey, config.apiVersion);
    this.connectTimeoutMs = options.connectTimeoutMs ?? config.joinTimeoutMs ?? 8000;
    this.timeoutMs = config.timeoutMs ?? 15000;
    this.maxReconnectAttempts = options.maxReconnectAttempts ?? 3;
    this.baseReconnectDelayMs = options.baseReconnectDelayMs ?? 1200;
  }

  public getState(): OnlineConnectionState {
    return this.state;
  }

  /** The Realtime channel topic currently bound by this client. */
  public getTopic(): string {
    return this.topic;
  }

  public connect(): void {
    this.manualDisconnect = false;
    this.clearTimers();
    this.closeSocketOnly();
    this.openSocket();
  }

  private nextRef(): string {
    this.refCounter += 1;
    return String(this.refCounter);
  }

  private openSocket(): void {
    this.state = this.reconnectAttempt > 0 ? 'reconnecting' : 'connecting';
    this.channelJoined = false;
    this.handlers.onStateChange(this.state, {
      message:
        this.reconnectAttempt > 0
          ? `Reconectando a Supabase (${this.reconnectAttempt}/${this.maxReconnectAttempts})...`
          : 'Conectando a Supabase Realtime...',
      reconnectAttempt: this.reconnectAttempt,
    });

    let ws: WebSocket;
    try {
      ws = new WebSocket(this.url);
    } catch {
      this.state = 'error';
      this.handlers.onError(
        'CONNECTION_FAILED',
        'No se pudo abrir el WebSocket de Supabase. Respaldo en Canal Local.'
      );
      return;
    }
    this.socket = ws;

    this.connectTimer = window.setTimeout(() => {
      if (this.socket === ws && ws.readyState !== WebSocket.OPEN) {
        this.closeSocketOnly();
        if (this.hasConnectedOnce) {
          this.scheduleReconnect('Tiempo de espera agotado al reconectar con Supabase.');
        } else {
          this.state = 'error';
          this.handlers.onError(
            'CONNECTION_TIMEOUT',
            'Supabase Realtime no respondió. Respaldo en Canal Local.'
          );
        }
      }
    }, this.connectTimeoutMs);

    ws.onopen = () => {
      if (this.socket !== ws) return;
      this.stopConnectTimer();
      this.hasConnectedOnce = true;
      this.reconnectAttempt = 0;
      this.state = 'online';
      this.handlers.onStateChange('online', {
        message: 'Conectado a Supabase Realtime. ¡Crea o únete a una sala!',
        reconnectAttempt: 0,
      });
      this.startHeartbeat();
      // Join the bound room channel (or the idle lobby topic) right away.
      this.joinTopic(this.roomCode ? supabaseChannelTopic(this.roomCode) : IDLE_TOPIC);
    };

    ws.onmessage = (ev: MessageEvent<string>) => {
      if (this.socket !== ws) return;
      this.handleFrame(typeof ev.data === 'string' ? ev.data : String(ev.data));
    };

    ws.onerror = () => {
      if (this.socket !== ws) return;
      this.stopConnectTimer();
      if (!this.hasConnectedOnce) {
        this.closeSocketOnly();
        this.state = 'error';
        this.handlers.onError(
          'CONNECTION_FAILED',
          'No se pudo conectar a Supabase Realtime. Respaldo en Canal Local.'
        );
      }
    };

    ws.onclose = () => {
      if (this.socket !== ws) return;
      this.stopConnectTimer();
      this.socket = null;
      this.channelJoined = false;
      if (this.manualDisconnect) {
        this.state = 'disconnected';
        this.handlers.onStateChange('disconnected', {
          message: 'Desconectado de Supabase Realtime.',
          reconnectAttempt: 0,
        });
        return;
      }
      if (this.hasConnectedOnce) {
        this.scheduleReconnect('Se perdió la conexión con Supabase Realtime.');
      } else if (this.state !== 'error') {
        this.state = 'error';
        this.handlers.onError(
          'CONNECTION_FAILED',
          'Supabase Realtime cerró la conexión. Respaldo en Canal Local.'
        );
      }
    };
  }

  private scheduleReconnect(reason: string): void {
    if (this.manualDisconnect) return;
    if (this.reconnectAttempt >= this.maxReconnectAttempts) {
      this.state = 'disconnected';
      this.pendingQueue = [];
      this.handlers.onError(
        'RECONNECT_FAILED',
        `${reason} No se pudo reconectar tras ${this.maxReconnectAttempts} intentos. Respaldo en Canal Local.`
      );
      return;
    }

    this.reconnectAttempt += 1;
    const delayMs = this.baseReconnectDelayMs * Math.pow(2, this.reconnectAttempt - 1);
    this.state = 'reconnecting';
    this.handlers.onStateChange('reconnecting', {
      message: `${reason} Reintentando (${this.reconnectAttempt}/${this.maxReconnectAttempts})...`,
      reconnectAttempt: this.reconnectAttempt,
    });

    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manualDisconnect) {
        this.openSocket();
      }
    }, delayMs);
  }

  private startHeartbeat(): void {
    if (this.heartbeatTimer !== null) return;
    // Supabase recommends a heartbeat at least every 25s; use half the timeout, capped.
    const interval = Math.max(5000, Math.min(20000, Math.floor(this.timeoutMs / 2)));
    this.heartbeatTimer = window.setInterval(() => {
      this.sendFrame('phoenix', 'heartbeat', {}, null);
    }, interval);
  }

  private sendFrame(
    topic: string,
    event: string,
    payload: object,
    joinRef: string | null
  ): boolean {
    const ws = this.socket;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    const frame: PhoenixFrame = {
      topic,
      event,
      payload: payload as Record<string, unknown>,
      ref: this.nextRef(),
      join_ref: joinRef,
    };
    try {
      ws.send(JSON.stringify(frame));
      return true;
    } catch {
      return false;
    }
  }

  /** Sends `phx_join` for the given topic (leaves the previous topic if needed). */
  private joinTopic(topic: string): void {
    const prevTopic = this.topic;
    if (this.socket?.readyState === WebSocket.OPEN && prevTopic !== topic) {
      this.sendFrame(prevTopic, 'phx_leave', {}, this.joinRef);
    }
    this.topic = topic;
    this.channelJoined = false;
    const joinRef = this.nextRef();
    this.joinRef = joinRef;
    const joinPayload: PhoenixJoinPayload = {
      config: {
        broadcast: { self: true, ack: false },
        presence: { key: this.roomCode || '_lobby' },
        private: false,
      },
      access_token: this.config.anonKey,
    };
    this.sendFrame(topic, 'phx_join', joinPayload, joinRef);
  }

  private handleFrame(raw: string): void {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }
    if (!parsed || typeof parsed !== 'object') return;
    const frame = parsed as Partial<PhoenixFrame>;
    const topic = typeof frame.topic === 'string' ? frame.topic : '';

    switch (frame.event) {
      case 'phx_reply': {
        if (topic !== this.topic) return;
        const payload = frame.payload as
          | { status?: string; response?: { reason?: unknown } }
          | undefined;
        if (payload?.status === 'ok') {
          this.channelJoined = true;
          this.flushQueue();
          return;
        }
        // Join rejected (bad apikey, channel not allowed, ...)
        this.channelJoined = false;
        this.state = 'error';
        this.handlers.onError(
          'CONNECTION_FAILED',
          `Supabase rechazó el canal (${String(payload?.response?.reason ?? payload?.status ?? 'error')}). Respaldo en Canal Local.`
        );
        return;
      }
      case 'phx_error': {
        if (topic !== this.topic) return;
        // Channel process crashed: re-join unless we're tearing down.
        this.channelJoined = false;
        window.setTimeout(() => {
          if (!this.manualDisconnect && this.socket?.readyState === WebSocket.OPEN) {
            this.joinTopic(this.topic);
          }
        }, 400);
        return;
      }
      case 'phx_close': {
        if (topic !== this.topic) return;
        this.channelJoined = false;
        return;
      }
      case 'broadcast': {
        const payload = frame.payload as { event?: string; payload?: unknown } | undefined;
        if (payload?.event === 'wire' && isWireEnvelope(payload.payload)) {
          this.handlers.onMessage(payload.payload);
        }
        return;
      }
      case 'presence_state':
      case 'presence_diff':
      case 'system':
        return;
      default: {
        // Non-Phoenix frame: accept a bare protocol envelope as a fallback.
        if (isWireEnvelope(parsed)) {
          this.handlers.onMessage(parsed);
        }
      }
    }
  }

  private flushQueue(): void {
    if (!this.channelJoined) return;
    const queued = this.pendingQueue.splice(0, this.pendingQueue.length);
    for (const msg of queued) {
      this.postWire(msg);
    }
  }

  /** Broadcasts a protocol envelope on the channel bound to its roomCode. */
  private postWire(message: WireEnvelope): boolean {
    const room = message.roomCode?.toUpperCase();
    if (!room) return false;
    const desiredTopic = supabaseChannelTopic(room);
    if (desiredTopic !== this.topic) {
      this.roomCode = room;
      // Queue the message before switching rooms so it goes out as soon as the
      // new channel's phx_reply lands (flushQueue is called from the reply handler).
      if (this.pendingQueue.length < 32) this.pendingQueue.push(message);
      this.joinTopic(desiredTopic);
      return true;
    }
    if (!this.channelJoined) {
      if (this.pendingQueue.length < 32) this.pendingQueue.push(message);
      return true;
    }
    const wire: WireEnvelope = { ...message, v: ONLINE_PROTOCOL_VERSION };
    return this.sendFrame(
      this.topic,
      'broadcast',
      { type: 'broadcast', event: 'wire', payload: wire },
      this.joinRef
    );
  }

  public send(message: WireEnvelope): boolean {
    if (!message.roomCode) return false;
    if (this.state === 'connecting' || this.state === 'reconnecting') {
      if (this.pendingQueue.length < 32) this.pendingQueue.push(message);
      return true;
    }
    if (this.state === 'online') {
      return this.postWire(message);
    }
    return false;
  }

  public disconnect(): void {
    this.manualDisconnect = true;
    this.clearTimers();
    this.pendingQueue = [];
    this.channelJoined = false;
    if (this.socket && this.socket.readyState === WebSocket.OPEN && this.topic) {
      this.sendFrame(this.topic, 'phx_leave', {}, this.joinRef);
    }
    this.closeSocketOnly();
    this.state = 'disconnected';
  }

  public dispose(): void {
    this.disconnect();
  }

  private stopConnectTimer(): void {
    if (this.connectTimer !== null) {
      window.clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
  }

  private clearTimers(): void {
    this.stopConnectTimer();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private closeSocketOnly(): void {
    if (!this.socket) return;
    const ws = this.socket;
    this.socket = null;
    ws.onopen = null;
    ws.onmessage = null;
    ws.onerror = null;
    ws.onclose = null;
    try {
      ws.close();
    } catch {
      // Ignore close errors
    }
  }
}

/** Convenience factory used by `OnlineSession`. */
export function createSupabaseTransport(
  config: SupabaseRealtimeConfig,
  handlers: TransportHandlers,
  options?: SupabaseTransportOptions
): SupabaseTransport {
  return new SupabaseTransport(config, handlers, options);
}

/** Turns an unknown thrown value into a readable message. */
export function describeSupabaseError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}
