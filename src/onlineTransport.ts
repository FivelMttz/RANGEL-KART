import {
  isWireEnvelope,
  type OnlineConnectionState,
  type OnlineErrorCode,
  type OnlineTransportMode,
  type WireEnvelope,
} from './onlineProtocol';

export interface TransportHandlers {
  onStateChange: (
    state: OnlineConnectionState,
    info?: { message?: string; reconnectAttempt?: number }
  ) => void;
  onMessage: (message: WireEnvelope) => void;
  onError: (code: OnlineErrorCode, message: string) => void;
}

/**
 * Pluggable network adapter interface.
 * Any backend transport (raw WebSocket, Colyseus, Socket.IO, PartyKit, WebRTC)
 * can implement this interface and plug directly into `OnlineSession`.
 */
export interface OnlineTransportAdapter {
  readonly mode: OnlineTransportMode;
  readonly url: string;
  getState(): OnlineConnectionState;
  connect(): void;
  disconnect(): void;
  send(message: WireEnvelope): boolean;
  dispose(): void;
}

const CHANNEL_NAME = 'rangel_kart_online_v1';

/**
 * Same-origin BroadcastChannel transport for instant zero-server multi-tab play
 * and automatic offline fallback.
 */
export class BroadcastChannelTransport implements OnlineTransportAdapter {
  public readonly mode: OnlineTransportMode = 'broadcast';
  public readonly url = '';
  private channel: BroadcastChannel | null = null;
  private state: OnlineConnectionState = 'local';

  constructor(private readonly handlers: TransportHandlers) {}

  public getState(): OnlineConnectionState {
    return this.state;
  }

  public connect(): void {
    if (this.channel) {
      this.state = 'local';
      this.handlers.onStateChange('local');
      return;
    }
    if (typeof BroadcastChannel === 'undefined') {
      this.state = 'error';
      this.handlers.onError(
        'UNSUPPORTED_TRANSPORT',
        'Tu navegador no soporta salas en vivo entre pestañas.'
      );
      return;
    }
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.channel.onmessage = (ev: MessageEvent<unknown>) => {
      if (isWireEnvelope(ev.data)) {
        this.handlers.onMessage(ev.data);
      }
    };
    this.state = 'local';
    this.handlers.onStateChange('local');
  }

  public disconnect(): void {
    if (this.channel) {
      this.channel.onmessage = null;
      this.channel.close();
      this.channel = null;
    }
  }

  public send(message: WireEnvelope): boolean {
    if (!this.channel) {
      this.connect();
    }
    if (!this.channel || !message.roomCode) return false;
    try {
      this.channel.postMessage(message);
      return true;
    } catch {
      return false;
    }
  }

  public dispose(): void {
    this.disconnect();
  }
}

export interface WebSocketTransportOptions {
  connectTimeoutMs?: number;
  maxReconnectAttempts?: number;
  baseReconnectDelayMs?: number;
}

const QUEUEABLE_CONTROL_TYPES = new Set<WireEnvelope['type']>([
  'CREATE_ROOM',
  'JOIN_REQ',
  'UPDATE_PEER',
  'SET_READY',
  'SET_TRACK',
  'START_RACE',
  'RACE_FINISH',
]);

/**
 * WebSocket transport adapter with connection timeout, exponential backoff
 * auto-reconnect, and safe control-message queuing during transient drops.
 */
export class WebSocketTransport implements OnlineTransportAdapter {
  public readonly mode: OnlineTransportMode = 'websocket';
  private socket: WebSocket | null = null;
  private state: OnlineConnectionState = 'disconnected';
  private connectTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempt = 0;
  private hasConnectedOnce = false;
  private manualDisconnect = false;
  private pendingQueue: WireEnvelope[] = [];

  private readonly connectTimeoutMs: number;
  private readonly maxReconnectAttempts: number;
  private readonly baseReconnectDelayMs: number;

  constructor(
    public readonly url: string,
    private readonly handlers: TransportHandlers,
    options: WebSocketTransportOptions = {}
  ) {
    this.connectTimeoutMs = options.connectTimeoutMs ?? 4500;
    this.maxReconnectAttempts = options.maxReconnectAttempts ?? 3;
    this.baseReconnectDelayMs = options.baseReconnectDelayMs ?? 1200;
  }

  public getState(): OnlineConnectionState {
    return this.state;
  }

  public connect(): void {
    this.manualDisconnect = false;
    this.clearTimers();
    this.closeSocketOnly();
    this.openSocket();
  }

  private openSocket(): void {
    this.state = this.reconnectAttempt > 0 ? 'reconnecting' : 'connecting';
    const msg =
      this.reconnectAttempt > 0
        ? `Reconectando al servidor (${this.reconnectAttempt}/${this.maxReconnectAttempts})...`
        : `Conectando al servidor ${this.url}...`;
    this.handlers.onStateChange(this.state, {
      message: msg,
      reconnectAttempt: this.reconnectAttempt,
    });

    let ws: WebSocket;
    try {
      ws = new WebSocket(this.url);
    } catch {
      this.state = 'error';
      this.handlers.onError(
        'CONNECTION_FAILED',
        'WebSocket bloqueado o no disponible. Usando Canal Local.'
      );
      return;
    }

    this.socket = ws;

    this.connectTimer = window.setTimeout(() => {
      if (this.socket === ws && ws.readyState !== WebSocket.OPEN) {
        this.closeSocketOnly();
        if (this.hasConnectedOnce) {
          this.scheduleReconnect('Tiempo de espera agotado al reconectar.');
        } else {
          this.state = 'error';
          this.handlers.onError(
            'CONNECTION_TIMEOUT',
            'No respondió el servidor. Usando Canal Local de respaldo.'
          );
        }
      }
    }, this.connectTimeoutMs);

    ws.onopen = () => {
      if (this.socket !== ws) return;
      this.clearConnectTimer();
      this.hasConnectedOnce = true;
      this.reconnectAttempt = 0;
      this.state = 'online';
      this.handlers.onStateChange('online', {
        message: 'Conectado al servidor en línea. ¡Crea o únete a una sala!',
        reconnectAttempt: 0,
      });
      this.flushQueue();
    };

    ws.onmessage = (ev: MessageEvent<string>) => {
      if (this.socket !== ws) return;
      try {
        const parsed: unknown = JSON.parse(ev.data);
        if (isWireEnvelope(parsed)) {
          this.handlers.onMessage(parsed);
        }
      } catch {
        // Ignore malformed JSON frames
      }
    };

    ws.onerror = () => {
      if (this.socket !== ws) return;
      this.clearConnectTimer();
      if (!this.hasConnectedOnce) {
        this.closeSocketOnly();
        this.state = 'error';
        this.handlers.onError(
          'CONNECTION_FAILED',
          'No se pudo conectar al servidor WebSocket. Respaldo en Canal Local.'
        );
      }
      // If we were already connected, ws.onclose will handle graceful reconnection
    };

    ws.onclose = () => {
      if (this.socket !== ws) return;
      this.clearConnectTimer();
      this.socket = null;
      if (this.manualDisconnect) {
        this.state = 'disconnected';
        this.handlers.onStateChange('disconnected', {
          message: 'Desconectado del servidor WebSocket.',
          reconnectAttempt: 0,
        });
        return;
      }
      if (this.hasConnectedOnce) {
        this.scheduleReconnect('Se perdió la conexión con el servidor.');
      } else if (this.state !== 'error') {
        this.state = 'error';
        this.handlers.onError(
          'CONNECTION_FAILED',
          'Conexión rechazada por el servidor. Respaldo en Canal Local.'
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

  private flushQueue(): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
    const queued = this.pendingQueue.splice(0, this.pendingQueue.length);
    for (const msg of queued) {
      try {
        this.socket.send(JSON.stringify(msg));
      } catch {
        // Ignore transient send error
      }
    }
  }

  public send(message: WireEnvelope): boolean {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      try {
        this.socket.send(JSON.stringify(message));
        return true;
      } catch {
        return false;
      }
    }

    if (
      (this.state === 'connecting' || this.state === 'reconnecting') &&
      QUEUEABLE_CONTROL_TYPES.has(message.type)
    ) {
      if (this.pendingQueue.length < 16) {
        this.pendingQueue.push(message);
      }
      return true;
    }

    return false;
  }

  public disconnect(): void {
    this.manualDisconnect = true;
    this.clearTimers();
    this.pendingQueue = [];
    this.closeSocketOnly();
    this.state = 'disconnected';
  }

  public dispose(): void {
    this.disconnect();
  }

  private clearConnectTimer(): void {
    if (this.connectTimer !== null) {
      window.clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
  }

  private clearTimers(): void {
    this.clearConnectTimer();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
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
