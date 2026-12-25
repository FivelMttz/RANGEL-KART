/**
 * RANGEL KART — Standalone WebSocket Multiplayer Relay Server (Protocol v1)
 *
 * Run on any Node.js 18+ host (VPS, Railway, Render, Fly.io, or LAN):
 *   npm init -y && npm install ws
 *   node server/relay.mjs
 *
 * Environment variables:
 *   PORT=8080 (default)
 *   MAX_ROOM_PLAYERS=4 (default)
 *
 * Connect from the game:
 *   - Paste ws://localhost:8080 (or wss://your-domain.com) in the En Línea screen
 *   - Or launch the game with ?server=wss://your-domain.com
 */

import { WebSocketServer, WebSocket } from 'ws';

const PROTOCOL_VERSION = 1;
const PORT = Number(process.env.PORT || 8080);
const MAX_ROOM_PLAYERS = Number(process.env.MAX_ROOM_PLAYERS || 4);
const wss = new WebSocketServer({ port: PORT });

// Log every HTTP upgrade attempt (i.e. every WebSocket handshake), success or not,
// so an unreachable relay shows up as "no upgrade" instead of silence.
wss.on('listening', () => {
  const a = wss.address();
  console.log(`[relay] escuchando ${typeof a === 'string' ? a : `${a.address}:${a.port}`} (pid ${process.pid})`);
});

/** @type {Map<string, Set<WebSocket>>} */
const rooms = new Map();

/** @type {WeakMap<WebSocket, { roomCode: string | null; peerId: string | null }>} */
const meta = new WeakMap();

function sendError(ws, roomCode, code, message) {
  if (ws.readyState !== WebSocket.OPEN) return;
  ws.send(
    JSON.stringify({
      v: PROTOCOL_VERSION,
      roomCode: roomCode || '',
      senderId: 'server',
      type: 'SERVER_ERROR',
      payload: { code, message },
      ts: Date.now(),
    })
  );
}

function joinRoom(ws, roomCode, peerId) {
  leaveRoom(ws);
  if (!rooms.has(roomCode)) {
    rooms.set(roomCode, new Set());
  }
  rooms.get(roomCode).add(ws);
  meta.set(ws, { roomCode, peerId });
}

function leaveRoom(ws, reason = 'disconnect') {
  const info = meta.get(ws);
  if (!info || !info.roomCode) return;
  const set = rooms.get(info.roomCode);
  if (set) {
    set.delete(ws);
    if (info.peerId) {
      broadcastToRoom(info.roomCode, ws, {
        v: PROTOCOL_VERSION,
        roomCode: info.roomCode,
        senderId: info.peerId,
        type: 'LEAVE',
        payload: { peerId: info.peerId, reason },
        ts: Date.now(),
      });
    }
    if (set.size === 0) {
      rooms.delete(info.roomCode);
    }
  }
  meta.set(ws, { roomCode: null, peerId: info.peerId });
}

function broadcastToRoom(roomCode, excludeWs, msgObj) {
  const set = rooms.get(roomCode);
  if (!set) return;
  const raw = JSON.stringify(msgObj);
  for (const client of set) {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(raw);
    }
  }
}

const LOG = process.env.RANGEL_LOG !== '0';
const ts = () => new Date().toISOString().slice(11, 23);
const peerAddr = (req) => req?.socket?.remoteAddress || 'uknown';
let nextConnId = 0;

wss.on('connection', (ws, req) => {
  const connId = ++nextConnId;
  const addr = peerAddr(req);
  meta.set(ws, { connId, roomCode: null, peerId: null });
  if (LOG) console.log(`[${ts()}] #${connId} CONEXION  ${addr} -> ${req?.url || ''}`);

  ws.on('message', (data) => {
    let msg;
    try {
      msg = JSON.parse(String(data));
    } catch {
      if (LOG) console.log(`[${ts()}] #${connId} (JSON inválido) ${String(data).slice(0, 80)}`);
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;
    if (LOG) {
      const rc = typeof msg.roomCode === 'string' && msg.roomCode ? ` sala=${msg.roomCode}` : '';
      console.log(`[${ts()}] #${connId} <- ${msg.type}${rc} from=${msg.senderId || '?'}`);
    }

    if (msg.type === 'PING') {
      ws.send(
        JSON.stringify({
          v: PROTOCOL_VERSION,
          roomCode: msg.roomCode || '',
          senderId: 'server',
          type: 'PONG',
          payload: msg.payload,
          ts: Date.now(),
        })
      );
      return;
    }

    const roomCode = typeof msg.roomCode === 'string' ? msg.roomCode.toUpperCase().trim() : '';
    const senderId = typeof msg.senderId === 'string' ? msg.senderId : '';

    if (msg.type === 'CREATE_ROOM' && roomCode) {
      joinRoom(ws, roomCode, senderId);
      return;
    }

    if (msg.type === 'JOIN_REQ' && roomCode) {
      const set = rooms.get(roomCode);
      if (!set || set.size === 0) {
        sendError(ws, roomCode, 'ROOM_NOT_FOUND', `No se encontró la sala ${roomCode} en el servidor.`);
        return;
      }
      if (set.size >= MAX_ROOM_PLAYERS && !set.has(ws)) {
        sendError(ws, roomCode, 'ROOM_FULL', `La sala ${roomCode} ya está llena (${MAX_ROOM_PLAYERS}/${MAX_ROOM_PLAYERS}).`);
        return;
      }
      joinRoom(ws, roomCode, senderId);
      broadcastToRoom(roomCode, ws, msg);
      return;
    }

    if (msg.type === 'LEAVE') {
      leaveRoom(ws, 'manual');
      return;
    }

    if (roomCode) {
      broadcastToRoom(roomCode, ws, msg);
    }
  });

  ws.on('close', () => {
    if (LOG) console.log(`[${ts()}] #${connId} CIERRE    ${addr}`);
    leaveRoom(ws, 'disconnect');
  });
  ws.on('error', (err) => {
    if (LOG) console.log(`[${ts()}] #${connId} ERROR     ${addr}: ${err?.message || err}`);
  });
});

console.log(
  `[Rangel Kart Relay v${PROTOCOL_VERSION}] WebSocket multiplayer server listening on ws://0.0.0.0:${PORT}`
);
