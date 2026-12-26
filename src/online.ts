import { CUPS, RACERS, type CupId, type TrackId } from './types';
import {
  MAX_ONLINE_ROOM_PLAYERS,
  ONLINE_PROTOCOL_VERSION,
  type OnlineConnectionState,
  type OnlineErrorCode,
  type OnlineErrorInfo,
  type OnlineLobbySnapshot,
  type OnlinePeer,
  type OnlineRaceFinishPayload,
  type OnlineRaceStartPayload,
  type OnlineTransportMode,
  type OnlineVehicleType,
  type RemoteItemPacket,
  type RemoteKartPacket,
  type RoomSyncPayload,
  type WireEnvelope,
  type WireMessagePayloadMap,
  type WireMessageType,
} from './onlineProtocol';
import {
  BroadcastChannelTransport,
  WebSocketTransport,
  type OnlineTransportAdapter,
  type TransportHandlers,
} from './onlineTransport';
import {
  createSupabaseTransport,
  type SupabaseTransport,
} from './onlineTransportSupabase';
import { resolveSupabaseConfig } from './onlineConfig';

export * from './onlineProtocol';
export * from './onlineTransport';
export * from './onlineTransportSupabase';

const STORAGE_SERVER_KEY = 'rangel_kart_server_url';
const STORAGE_NICK_KEY = 'rangel_kart_nickname';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PEER_TIMEOUT_MS = 6500;
const DEFAULT_COUNTDOWN_MS = 2700;

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function makePeerId(): string {
  return `p_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36).slice(-4)}`;
}

function resolveVehicleType(racerId: string): OnlineVehicleType {
  const racer = RACERS.find((r) => r.id === racerId);
  return racer?.vehicleType === 'motorcycle' ? 'motorcycle' : 'kart';
}

function readInitialServerUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('server')?.trim();
    if (q && /^wss?:\/\//i.test(q)) return q;
    const winCfg = (window as unknown as { RANGEL_SERVER_URL?: string }).RANGEL_SERVER_URL;
    if (typeof winCfg === 'string' && /^wss?:\/\//i.test(winCfg.trim())) {
      return winCfg.trim();
    }
    const saved = window.localStorage?.getItem(STORAGE_SERVER_KEY)?.trim() ?? '';
    if (saved && /^wss?:\/\//i.test(saved)) return saved;
    // Auto-infer the relay from the page origin: when the game is served from
    // http(s)://<host>:<port>, assume the SAME host runs the WebSocket relay on 8080.
    // This makes LAN play zero-config: opening http://<mac-ip>:8000 connects to
    // ws://<mac-ip>:8080 automatically on every device on the network.
    const origin = window.location;
    if (/^https?:$/i.test(origin.protocol) && origin.hostname) {
      const host = origin.hostname;
      const isLocal = host === 'localhost' || host === '127.0.0.1';
      // Only infer for real LAN hosts; for localhost it would just point at itself anyway.
      if (!isLocal) {
        const proto = origin.protocol === 'https:' ? 'wss' : 'ws';
        return `${proto}://${host}:8080`;
      }
    }
  } catch {
    // Ignore storage/URL access errors
  }
  return '';
}

function readInitialNickname(): string {
  try {
    const saved = window.localStorage?.getItem(STORAGE_NICK_KEY)?.trim();
    if (saved) return saved.slice(0, 14).toUpperCase();
  } catch {
    // Ignore storage access errors
  }
  return 'PILOTO';
}

/**
 * Resolves the initial backend from the central backend config (`onlineConfig.ts`),
 * then from a stored server URL. Supabase is never configured from the UI.
 */
function readInitialBackend(serverUrl: string): 'ws' | 'supabase' | 'local' {
  if (resolveSupabaseConfig()) return 'supabase';
  return serverUrl ? 'ws' : 'local';
}

export interface OnlineCallbacks {
  onLobbyChanged: (snapshot: OnlineLobbySnapshot) => void;
  onRaceStart: (payload: OnlineRaceStartPayload) => void;
  onRemoteKartState: (packet: RemoteKartPacket) => void;
  onRemoteItemEvent: (packet: RemoteItemPacket) => void;
  onRemoteRaceFinish?: (payload: OnlineRaceFinishPayload) => void;
}

/**
 * Dual-transport real-time multiplayer session:
 *  - Pluggable `OnlineTransportAdapter` layer (`WebSocketTransport` for backend servers,
 *    `BroadcastChannelTransport` for instant zero-server multi-tab play/fallback)
 *  - Versioned v1 protocol (`src/onlineProtocol.ts`) with room lifecycle, character/vehicle/track
 *    sync, countdown sync, real-time kart/item state, and race finish reporting.
 */
export class OnlineSession {
  public readonly localPeerId: string = makePeerId();
  private transport: OnlineTransportAdapter;
  private serverUrl: string = readInitialServerUrl();
  /** "ws" = relay WebSocket, "supabase" = Supabase Realtime Broadcast, "local" = BroadcastChannel. */
  private backend: 'ws' | 'supabase' | 'local' = 'local';
  private supabaseTransport: SupabaseTransport | null = null;
  private localNickname: string = readInitialNickname();
  private localReady = true;
  private transportMode: OnlineTransportMode = 'broadcast';
  private connectionState: OnlineConnectionState = 'local';
  private pingMs: number | null = null;
  private lastPingSentAt = 0;
  private reconnectAttempt = 0;
  private lastError: OnlineErrorInfo | null = null;
  private kartPacketSeq = 0;

  private status: OnlineLobbySnapshot['status'] = 'idle';
  private roomCode = '';
  private trackId: TrackId = 'pradera';
  private cupId: CupId | null = null;
  private cupRaceIndex = 0;
  private isHost = false;
  private statusMessage = 'Elige Crear Sala o Unirse a Sala para comenzar.';
  private peers = new Map<string, OnlinePeer>();
  private joinTimeout: number | null = null;
  private heartbeatInterval: number | null = null;
  private lastBroadcastTime = 0;

  constructor(private readonly callbacks: OnlineCallbacks) {
    this.transport = new BroadcastChannelTransport(this.createTransportHandlers());
    this.backend = readInitialBackend(this.serverUrl);
    // Supabase is configured from the backend config file (src/onlineConfig.ts).
    // When present it is used automatically for every room — the UI never sees it.
    if (this.backend === 'supabase') {
      this.configureSupabase();
    } else if (this.backend === 'ws') {
      this.connectWebSocket(this.serverUrl);
    }
  }

  private createTransportHandlers(): TransportHandlers {
    return {
      onStateChange: (state, info) => {
        const prevState = this.connectionState;
        this.connectionState = state;
        this.reconnectAttempt = info?.reconnectAttempt ?? 0;

        if (state === 'online') {
          this.lastError = null;
          if (info?.message) {
            this.statusMessage = info.message;
          }
          this.sendPing();

          // Re-attach to active room automatically after a WebSocket reconnect
          if (prevState === 'reconnecting' && this.roomCode && this.isActive()) {
            const self = this.peers.get(this.localPeerId);
            if (self) {
              if (this.isHost) {
                this.post('CREATE_ROOM', {
                  roomCode: this.roomCode,
                  trackId: this.trackId,
                  peer: self,
                });
                this.broadcastRoomSync();
                this.statusMessage = `Reconectado • Sala ${this.roomCode} restaurada.`;
              } else {
                this.post('JOIN_REQ', self);
                this.statusMessage = `Reconectado • Sincronizando sala ${this.roomCode}...`;
              }
            }
          }
        } else if (state === 'connecting' || state === 'reconnecting') {
          this.pingMs = null;
          if (info?.message) {
            this.statusMessage = info.message;
          }
        } else if (state === 'disconnected') {
          this.pingMs = null;
          if (info?.message) {
            this.statusMessage = info.message;
          }
        }

        this.callbacks.onLobbyChanged(this.getSnapshot());
      },
      onMessage: (msg) => {
        this.handleMessage(msg);
      },
      onError: (code, message) => {
        this.lastError = { code, message, at: Date.now() };
        if (this.transportMode === 'websocket') {
          this.fallbackToLocal(message, code);
        } else {
          this.connectionState = 'error';
          this.statusMessage = message;
          this.callbacks.onLobbyChanged(this.getSnapshot());
        }
      },
    };
  }

  /**
   * Plug in a custom `OnlineTransportAdapter` (e.g. a hosted backend SDK adapter).
   */
  public setTransportAdapter(adapter: OnlineTransportAdapter): void {
    this.transport.dispose();
    this.transport = adapter;
    this.transportMode = adapter.mode;
    this.serverUrl = adapter.url;
    this.connectionState = adapter.getState();
    this.pingMs = null;
    this.reconnectAttempt = 0;
    this.lastError = null;
    this.transport.connect();
    this.callbacks.onLobbyChanged(this.getSnapshot());
  }

  public getServerUrl(): string {
    return this.serverUrl;
  }

  public getNickname(): string {
    return this.localNickname;
  }

  public setNickname(rawName: string): void {
    const clean = rawName.trim().replace(/\s+/g, ' ').slice(0, 14).toUpperCase() || 'PILOTO';
    this.localNickname = clean;
    try {
      window.localStorage?.setItem(STORAGE_NICK_KEY, clean);
    } catch {
      // Ignore storage errors
    }
    const self = this.peers.get(this.localPeerId);
    if (self) {
      self.nickname = clean;
      if (this.isHost) {
        this.broadcastRoomSync();
      } else if (this.status === 'connected') {
        this.post('UPDATE_PEER', self);
      }
    }
    this.callbacks.onLobbyChanged(this.getSnapshot());
  }

  /**
   * Configure the online backend (Canal Local ↔ WebSocket relay).
   *
   * - `""` → Canal Local (BroadcastChannel between tabs).
   * - `wss://...` → relay WebSocket (`server/relay.mjs`).
   *
   * Supabase is NOT configured from here: it is configured from the backend config
   * (`src/onlineConfig.ts`). When Supabase credentials are present, it is the primary
   * backend for every room and this method leaves it untouched.
   */
  public configureServer(rawUrl: string): void {
    if (this.backend === 'supabase') {
      return;
    }

    const trimmed = rawUrl.trim();
    if (!trimmed) {
      this.serverUrl = '';
      this.backend = 'local';
      this.lastError = null;
      this.reconnectAttempt = 0;
      this.pingMs = null;
      try {
        window.localStorage?.removeItem(STORAGE_SERVER_KEY);
      } catch {
        // Ignore storage errors
      }
      this.transport.dispose();
      this.transportMode = 'broadcast';
      this.connectionState = 'local';
      this.transport = new BroadcastChannelTransport(this.createTransportHandlers());
      this.statusMessage = 'Modo Canal Local activo (prueba en vivo entre pestañas).';
      this.callbacks.onLobbyChanged(this.getSnapshot());
      return;
    }

    if (!/^wss?:\/\//i.test(trimmed)) {
      this.connectionState = 'error';
      const msg = 'URL inválida. Usa formato ws:// o wss:// (ej. wss://tu-servidor.com).';
      this.lastError = { code: 'INVALID_URL', message: msg, at: Date.now() };
      this.statusMessage = msg;
      this.callbacks.onLobbyChanged(this.getSnapshot());
      return;
    }

    this.connectWebSocket(trimmed);
  }

  /** Connects to the WebSocket relay (`wss://...`). */
  private connectWebSocket(url: string): void {
    this.serverUrl = url;
    this.backend = 'ws';
    this.lastError = null;
    try {
      window.localStorage?.setItem(STORAGE_SERVER_KEY, url);
    } catch {
      // Ignore storage errors
    }

    this.transport.dispose();
    this.transportMode = 'websocket';
    this.connectionState = 'connecting';
    this.pingMs = null;
    this.reconnectAttempt = 0;
    this.transport = new WebSocketTransport(url, this.createTransportHandlers());
    this.transport.connect();
  }

  /**
   * Connects to Supabase Realtime Broadcast using the backend config
   * (`src/onlineConfig.ts`). No arguments: credentials live in the code, never in the UI.
   */
  public configureSupabase(): void {
    const config = resolveSupabaseConfig();
    if (!config) {
      this.connectionState = 'error';
      const msg = 'Supabase no está configurado en el backend.';
      this.lastError = { code: 'INVALID_URL', message: msg, at: Date.now() };
      this.statusMessage = msg;
      this.callbacks.onLobbyChanged(this.getSnapshot());
      return;
    }

    this.serverUrl = config.url;
    this.backend = 'supabase';
    this.lastError = null;
    try {
      window.localStorage?.setItem(STORAGE_SERVER_KEY, config.url);
    } catch {
      // Ignore storage errors
    }

    this.transport.dispose();
    this.transportMode = 'websocket';
    this.connectionState = 'connecting';
    this.pingMs = null;
    this.reconnectAttempt = 0;

    this.transport = createSupabaseTransport(config, this.createTransportHandlers());
    this.supabaseTransport = this.transport as SupabaseTransport;
    this.transport.connect();
    this.callbacks.onLobbyChanged(this.getSnapshot());
  }

  /** True when the current backend is Supabase Realtime. */
  public isSupabase(): boolean {
    return this.backend === 'supabase';
  }

  private fallbackToLocal(message: string, code: OnlineErrorCode = 'CONNECTION_FAILED'): void {
    this.transport.dispose();
    this.supabaseTransport = null;
    this.backend = 'local';
    this.transportMode = 'broadcast';
    this.connectionState = 'local';
    this.pingMs = null;
    this.reconnectAttempt = 0;
    this.lastError = { code, message, at: Date.now() };
    this.transport = new BroadcastChannelTransport(this.createTransportHandlers());
    this.statusMessage = message;
    this.callbacks.onLobbyChanged(this.getSnapshot());
  }

  private post<T extends WireMessageType>(type: T, payload?: WireMessagePayloadMap[T]): void {
    const msg: WireEnvelope<T> = {
      v: ONLINE_PROTOCOL_VERSION,
      roomCode: this.roomCode,
      senderId: this.localPeerId,
      type,
      payload,
      ts: Date.now(),
    };
    this.transport.send(msg);
  }

  private sendPing(): void {
    if (this.transportMode !== 'websocket' || this.connectionState !== 'online') return;
    // Supabase Realtime Broadcast has no server-side PING responder; skip it.
    if (this.backend === 'supabase') return;
    this.lastPingSentAt = performance.now();
    this.post('PING', { t: this.lastPingSentAt });
  }

  public getSnapshot(): OnlineLobbySnapshot {
    const sortedPeers = Array.from(this.peers.values()).sort((a, b) => {
      if (a.isHost && !b.isHost) return -1;
      if (!a.isHost && b.isHost) return 1;
      return a.nickname.localeCompare(b.nickname);
    });

    let transportName = 'CANAL LOCAL';
    if (this.transportMode === 'websocket') {
      const brand = this.backend === 'supabase' ? 'SUPABASE' : 'SERVIDOR WS';
      if (this.connectionState === 'online') {
        transportName = this.pingMs !== null ? `${brand} • ${this.pingMs}ms` : brand;
      } else if (this.connectionState === 'reconnecting') {
        transportName = `RECONECTANDO (${this.reconnectAttempt})...`;
      } else if (this.connectionState === 'disconnected') {
        transportName = `${brand} DESCONECTADO`;
      } else if (this.connectionState === 'error') {
        transportName = 'ERROR DE CONEXIÓN';
      } else {
        transportName = `CONECTANDO ${brand}...`;
      }
    } else if (typeof BroadcastChannel !== 'undefined') {
      transportName = 'CANAL LOCAL EN VIVO';
    }

    return {
      status: this.status,
      connectionState: this.connectionState,
      transportMode: this.transportMode,
      // Supabase stays completely in the backend: never expose its URL to the UI.
      serverUrl: this.backend === 'supabase' ? '' : this.serverUrl,
      pingMs: this.pingMs,
      reconnectAttempt: this.reconnectAttempt,
      roomCode: this.roomCode,
      trackId: this.trackId,
      cupId: this.cupId,
      cupRaceIndex: this.cupRaceIndex,
      isHost: this.isHost,
      localPeerId: this.localPeerId,
      localNickname: this.localNickname,
      localReady: this.localReady,
      peers: sortedPeers,
      statusMessage: this.statusMessage,
      transportName,
      lastError: this.lastError,
    };
  }

  public setTrackId(trackId: TrackId): void {
    this.trackId = trackId;
    if (this.isHost && this.isActive()) {
      this.post('SET_TRACK', { trackId });
      this.broadcastRoomSync();
    }
    this.callbacks.onLobbyChanged(this.getSnapshot());
  }

  /** Host selects the Cup mode for the room (null = single free race). */
  public setCup(cupId: CupId | null, raceIndex = 0): void {
    this.cupId = cupId;
    this.cupRaceIndex = cupId ? Math.max(0, raceIndex) : 0;
    if (cupId) {
      const cup = CUPS.find((c) => c.id === cupId);
      const cupTrack = cup?.tracks[this.cupRaceIndex];
      if (cupTrack) this.trackId = cupTrack;
    }
    if (this.isHost && this.isActive()) {
      this.broadcastRoomSync();
    }
    this.callbacks.onLobbyChanged(this.getSnapshot());
  }

  /** Host advances to a specific Cup race index on the current room. */
  public setCupRaceIndex(raceIndex: number): void {
    if (!this.cupId) return;
    this.cupRaceIndex = Math.max(0, raceIndex);
    const cup = CUPS.find((c) => c.id === this.cupId);
    const cupTrack = cup?.tracks[this.cupRaceIndex];
    if (cupTrack) this.trackId = cupTrack;
    if (this.isHost && this.isActive()) {
      this.broadcastRoomSync();
    }
    this.callbacks.onLobbyChanged(this.getSnapshot());
  }

  public toggleReady(): boolean {
    const self = this.peers.get(this.localPeerId);
    if (!self) return false;
    this.localReady = !this.localReady;
    self.ready = this.localReady;
    self.lastSeen = Date.now();
    if (this.isHost) {
      this.broadcastRoomSync();
    } else if (this.status === 'connected') {
      this.post('SET_READY', { peerId: this.localPeerId, ready: this.localReady });
      this.post('UPDATE_PEER', self);
    }
    this.callbacks.onLobbyChanged(this.getSnapshot());
    return this.localReady;
  }

  public isActive(): boolean {
    return this.status === 'hosting' || this.status === 'connected';
  }

  public isHosting(): boolean {
    return this.isHost && this.status === 'hosting';
  }

  public getRoomCode(): string {
    return this.roomCode;
  }

  public getRemotePeers(): OnlinePeer[] {
    return Array.from(this.peers.values()).filter((p) => p.peerId !== this.localPeerId);
  }

  public createRoom(
    racerId: string,
    outfitIndex: number,
    trackId: TrackId = this.trackId,
    customCode?: string
  ): OnlineLobbySnapshot {
    this.leaveRoom(false);
    this.lastError = null;
    if (this.transportMode === 'broadcast') {
      this.transport.connect();
    }

    const code = (customCode || generateRoomCode())
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
    this.roomCode = code || generateRoomCode();
    this.trackId = trackId;
    this.isHost = true;
    this.localReady = true;
    this.status = 'hosting';
    this.statusMessage =
      this.transportMode === 'websocket'
        ? this.backend === 'supabase'
          ? `Sala ${this.roomCode} creada en Supabase. Comparte el código con tus amigos.`
          : `Sala ${this.roomCode} creada en servidor. Comparte el código con tus amigos.`
        : `Sala ${this.roomCode} activa. Comparte el código o inicia la carrera.`;

    const hostPeer: OnlinePeer = {
      peerId: this.localPeerId,
      nickname: this.localNickname || 'ANFITRIÓN 1P',
      racerId,
      outfitIndex,
      vehicleType: resolveVehicleType(racerId),
      isHost: true,
      ready: true,
      connected: true,
      lastSeen: Date.now(),
    };
    this.peers.clear();
    this.peers.set(this.localPeerId, hostPeer);

    if (this.transportMode === 'websocket') {
      this.post('CREATE_ROOM', { roomCode: this.roomCode, trackId: this.trackId, peer: hostPeer });
    }

    this.startHeartbeat();
    const snap = this.getSnapshot();
    this.callbacks.onLobbyChanged(snap);
    return snap;
  }

  public joinRoom(rawCode: string, racerId: string, outfitIndex: number): void {
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (code.length < 3) {
      this.status = 'error';
      const msg = 'Ingresa un código de sala válido (4 caracteres).';
      this.lastError = { code: 'INVALID_CODE', message: msg, at: Date.now() };
      this.statusMessage = msg;
      this.callbacks.onLobbyChanged(this.getSnapshot());
      return;
    }

    this.leaveRoom(false);
    this.lastError = null;
    const hasWs =
      this.transportMode === 'websocket' &&
      (this.connectionState === 'online' || this.connectionState === 'connecting');
    if (!hasWs) {
      this.transport.connect();
      if (this.transport.getState() === 'error') {
        this.status = 'error';
        this.callbacks.onLobbyChanged(this.getSnapshot());
        return;
      }
    }

    this.roomCode = code;
    this.isHost = false;
    this.localReady = true;
    this.status = 'joining';
    this.statusMessage = `Buscando sala ${code}...`;
    this.peers.clear();

    const localPeer: OnlinePeer = {
      peerId: this.localPeerId,
      nickname: this.localNickname || 'PILOTO',
      racerId,
      outfitIndex,
      vehicleType: resolveVehicleType(racerId),
      isHost: false,
      ready: true,
      connected: true,
      lastSeen: Date.now(),
    };
    this.peers.set(this.localPeerId, localPeer);
    this.callbacks.onLobbyChanged(this.getSnapshot());

    this.post('JOIN_REQ', localPeer);

    this.joinTimeout = window.setTimeout(() => {
      if (this.status === 'joining') {
        this.status = 'error';
        const msg = hasWs
          ? `No se encontró la sala ${code} en el servidor.`
          : `No se encontró la sala ${code} activa. Abre otra pestaña para probar o crea esta sala.`;
        this.lastError = { code: 'ROOM_NOT_FOUND', message: msg, at: Date.now() };
        this.statusMessage = msg;
        this.callbacks.onLobbyChanged(this.getSnapshot());
      }
    }, hasWs ? 3200 : 1500);
  }

  public updateLocalRacer(racerId: string, outfitIndex: number): void {
    const self = this.peers.get(this.localPeerId);
    if (!self) return;
    self.racerId = racerId;
    self.outfitIndex = outfitIndex;
    self.vehicleType = resolveVehicleType(racerId);
    self.lastSeen = Date.now();

    if (this.isHost) {
      this.broadcastRoomSync();
    } else if (this.status === 'connected') {
      this.post('UPDATE_PEER', self);
    }
    this.callbacks.onLobbyChanged(this.getSnapshot());
  }

  public startOnlineRace(countdownMs = DEFAULT_COUNTDOWN_MS): OnlineRaceStartPayload | null {
    if (!this.isHost || !this.roomCode) return null;
    this.kartPacketSeq = 0;
    let startTrack: TrackId = this.trackId;
    if (this.cupId) {
      const cup = CUPS.find((c) => c.id === this.cupId);
      const cupTrack = cup?.tracks[this.cupRaceIndex];
      if (cupTrack) startTrack = cupTrack;
    }
    const payload: OnlineRaceStartPayload = {
      roomCode: this.roomCode,
      trackId: startTrack,
      peers: this.getSnapshot().peers,
      startedAt: Date.now(),
      countdownMs,
      cupId: this.cupId,
      cupRaceIndex: this.cupRaceIndex,
    };
    this.post('START_RACE', payload);
    return payload;
  }

  public sendKartState(packet: Omit<RemoteKartPacket, 'peerId' | 'seq' | 'sentAt'>): void {
    if (!this.isActive()) return;
    const now = performance.now();
    if (now - this.lastBroadcastTime < 45) return; // ~22 Hz
    this.lastBroadcastTime = now;
    this.kartPacketSeq += 1;
    this.post('KART_STATE', {
      ...packet,
      peerId: this.localPeerId,
      seq: this.kartPacketSeq,
      sentAt: Date.now(),
    });
  }

  public sendItemEvent(packet: Omit<RemoteItemPacket, 'peerId' | 'sentAt'>): void {
    if (!this.isActive()) return;
    this.post('ITEM_EVENT', { ...packet, peerId: this.localPeerId, sentAt: Date.now() });
  }

  public sendRaceFinish(finishTime: number, lap: number, racerId?: string, rank?: number): void {
    if (!this.isActive()) return;
    this.post('RACE_FINISH', {
      peerId: this.localPeerId,
      racerId,
      finishTime,
      lap,
      rank,
    });
  }

  public leaveRoom(notify = true): void {
    if (this.roomCode) {
      this.post('LEAVE', { peerId: this.localPeerId, reason: 'manual' });
    }
    if (this.joinTimeout !== null) {
      window.clearTimeout(this.joinTimeout);
      this.joinTimeout = null;
    }
    if (this.heartbeatInterval !== null) {
      window.clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    this.status = 'idle';
    this.roomCode = '';
    this.isHost = false;
    this.peers.clear();
    this.lastError = null;
    this.statusMessage = 'Elige Crear Sala o Unirse a Sala para comenzar.';
    if (notify) {
      this.callbacks.onLobbyChanged(this.getSnapshot());
    }
  }

  public dispose(): void {
    this.leaveRoom(false);
    this.transport.dispose();
    this.supabaseTransport = null;
  }

  private startHeartbeat(): void {
    if (this.heartbeatInterval !== null) {
      window.clearInterval(this.heartbeatInterval);
    }
    this.heartbeatInterval = window.setInterval(() => {
      if (!this.isActive()) return;
      const now = Date.now();
      const self = this.peers.get(this.localPeerId);
      if (self) self.lastSeen = now;
      this.post('HEARTBEAT', { peerId: this.localPeerId });
      if (this.transportMode === 'websocket') {
        this.sendPing();
      }

      // Prune timed-out peers
      let pruned = false;
      for (const [id, peer] of this.peers.entries()) {
        if (id === this.localPeerId) continue;
        if (now - peer.lastSeen > PEER_TIMEOUT_MS) {
          this.peers.delete(id);
          pruned = true;
        }
      }
      if (pruned) {
        if (this.isHost) {
          this.broadcastRoomSync();
        }
        this.callbacks.onLobbyChanged(this.getSnapshot());
      }
    }, 1500);
  }

  private broadcastRoomSync(): void {
    if (!this.isHost) return;
    const payload: RoomSyncPayload = {
      roomCode: this.roomCode,
      trackId: this.trackId,
      peers: Array.from(this.peers.values()),
      cupId: this.cupId,
      cupRaceIndex: this.cupRaceIndex,
    };
    this.post('ROOM_SYNC', payload);
  }

  private handleMessage(msg: WireEnvelope): void {
    if (!msg) return;

    if (msg.type === 'PONG') {
      if (this.lastPingSentAt > 0) {
        this.pingMs = Math.max(1, Math.round(performance.now() - this.lastPingSentAt));
        this.callbacks.onLobbyChanged(this.getSnapshot());
      }
      return;
    }

    if (msg.type === 'SERVER_ERROR') {
      if (this.joinTimeout !== null) {
        window.clearTimeout(this.joinTimeout);
        this.joinTimeout = null;
      }
      const data = msg.payload as WireMessagePayloadMap['SERVER_ERROR'] | undefined;
      const code: OnlineErrorCode = data?.code ?? 'UNKNOWN';
      const message = data?.message || 'Error del servidor en línea.';
      this.status = 'error';
      this.lastError = { code, message, at: Date.now() };
      this.statusMessage = message;
      this.callbacks.onLobbyChanged(this.getSnapshot());
      return;
    }

    if (msg.senderId === this.localPeerId) return;
    if (!this.roomCode || msg.roomCode !== this.roomCode) return;

    const now = Date.now();

    if (msg.type === 'JOIN_REQ' && this.isHost) {
      const incoming = msg.payload as OnlinePeer | undefined;
      if (!incoming?.peerId) return;
      if (this.peers.size >= MAX_ONLINE_ROOM_PLAYERS && !this.peers.has(incoming.peerId)) return;
      const slotNum = this.peers.size + 1;
      const cleanName = incoming.nickname?.trim() || `PILOTO ${slotNum}P`;
      this.peers.set(incoming.peerId, {
        ...incoming,
        nickname: cleanName,
        vehicleType: incoming.vehicleType ?? resolveVehicleType(incoming.racerId),
        isHost: false,
        ready: incoming.ready ?? true,
        connected: true,
        lastSeen: now,
      });
      this.statusMessage = `Sala ${this.roomCode} • ${this.peers.size}/${MAX_ONLINE_ROOM_PLAYERS} piloto(s) conectados.`;
      this.broadcastRoomSync();
      this.callbacks.onLobbyChanged(this.getSnapshot());
      return;
    }

    if (msg.type === 'ROOM_SYNC' && !this.isHost) {
      const data = msg.payload as RoomSyncPayload | undefined;
      if (!data?.peers) return;
      if (this.joinTimeout !== null) {
        window.clearTimeout(this.joinTimeout);
        this.joinTimeout = null;
      }
      if (data.trackId) {
        this.trackId = data.trackId;
      }
      if (data.cupId !== undefined) {
        this.cupId = data.cupId;
      }
      if (typeof data.cupRaceIndex === 'number') {
        this.cupRaceIndex = data.cupRaceIndex;
      }
      this.peers.clear();
      for (const p of data.peers) {
        this.peers.set(p.peerId, {
          ...p,
          vehicleType: p.vehicleType ?? resolveVehicleType(p.racerId),
          connected: true,
          lastSeen: now,
        });
      }
      if (this.status === 'joining') {
        this.status = 'connected';
        this.lastError = null;
        this.startHeartbeat();
      }
      this.statusMessage = `Conectado a sala ${this.roomCode} (${this.peers.size}/${MAX_ONLINE_ROOM_PLAYERS}). Esperando al anfitrión...`;
      this.callbacks.onLobbyChanged(this.getSnapshot());
      return;
    }

    if ((msg.type === 'UPDATE_PEER' || msg.type === 'SET_READY') && this.isHost) {
      const incoming = msg.payload as Partial<OnlinePeer> & { peerId?: string };
      if (!incoming?.peerId) return;
      const existing = this.peers.get(incoming.peerId);
      if (existing) {
        if (incoming.racerId) {
          existing.racerId = incoming.racerId;
          existing.vehicleType = incoming.vehicleType ?? resolveVehicleType(incoming.racerId);
        }
        if (typeof incoming.outfitIndex === 'number') existing.outfitIndex = incoming.outfitIndex;
        if (typeof incoming.ready === 'boolean') existing.ready = incoming.ready;
        if (incoming.nickname) existing.nickname = incoming.nickname;
        existing.lastSeen = now;
        this.broadcastRoomSync();
        this.callbacks.onLobbyChanged(this.getSnapshot());
      }
      return;
    }

    if (msg.type === 'SET_TRACK' && !this.isHost) {
      const data = msg.payload as WireMessagePayloadMap['SET_TRACK'] | undefined;
      if (data?.trackId) {
        this.trackId = data.trackId;
        this.callbacks.onLobbyChanged(this.getSnapshot());
      }
      return;
    }

    if (msg.type === 'LEAVE') {
      const data = msg.payload as WireMessagePayloadMap['LEAVE'] | undefined;
      if (!data?.peerId) return;
      const leaving = this.peers.get(data.peerId);
      this.peers.delete(data.peerId);
      if (leaving?.isHost && !this.isHost) {
        this.status = 'error';
        const msgText = 'El anfitrión cerró la sala.';
        this.lastError = { code: 'HOST_LEFT', message: msgText, at: now };
        this.statusMessage = msgText;
        this.callbacks.onLobbyChanged(this.getSnapshot());
      } else if (this.isHost) {
        this.statusMessage = `Sala ${this.roomCode} • ${this.peers.size}/${MAX_ONLINE_ROOM_PLAYERS} piloto(s) conectados.`;
        this.broadcastRoomSync();
        this.callbacks.onLobbyChanged(this.getSnapshot());
      }
      return;
    }

    if (msg.type === 'HEARTBEAT') {
      const data = msg.payload as WireMessagePayloadMap['HEARTBEAT'] | undefined;
      const existing = data?.peerId ? this.peers.get(data.peerId) : undefined;
      if (existing) existing.lastSeen = now;
      return;
    }

    if (msg.type === 'START_RACE' && !this.isHost && this.status === 'connected') {
      const payload = msg.payload as OnlineRaceStartPayload | undefined;
      if (payload?.peers) {
        this.callbacks.onRaceStart(payload);
      }
      return;
    }

    if (msg.type === 'KART_STATE') {
      const packet = msg.payload as RemoteKartPacket | undefined;
      if (packet?.peerId) {
        const existing = this.peers.get(packet.peerId);
        if (existing) existing.lastSeen = now;
        this.callbacks.onRemoteKartState(packet);
      }
      return;
    }

    if (msg.type === 'ITEM_EVENT') {
      const packet = msg.payload as RemoteItemPacket | undefined;
      if (packet?.peerId) {
        this.callbacks.onRemoteItemEvent(packet);
      }
      return;
    }

    if (msg.type === 'RACE_FINISH') {
      const payload = msg.payload as OnlineRaceFinishPayload | undefined;
      if (payload?.peerId) {
        this.callbacks.onRemoteRaceFinish?.(payload);
      }
    }
  }
}
