/**
 * RANGEL KART — tiny static server for LAN play.
 *
 *   node scripts/serve.mjs            # serves on 0.0.0.0:8000
 *   PORT=9000 node scripts/serve.mjs
 *
 * Unlike `python3 -m http.server`, this:
 *   - sends no-cache headers so phones never hold a stale `dist/bundle.js`
 *   - logs client IP + UA + path (so you can see exactly when another device connects)
 *   - prints a banner with the LAN URL to open on phones
 */
import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 8000);
const RELAY_PORT = Number(process.env.RELAY_PORT || 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
};

const ts = () => new Date().toISOString().slice(11, 23);

function lanIps() {
  const out = [];
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const addr of list || []) {
      if (addr.family === 'IPv4' && !addr.internal) out.push({ name, ip: addr.address });
    }
  }
  return out;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';

  // Prevent path traversal
  const filePath = normalize(join(root, pathname));
  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }

  // Serve real files only
  let stat;
  try {
    stat = statSync(filePath);
    if (stat.isDirectory()) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
  } catch {
    res.writeHead(404);
    res.end('not found');
    return;
  }

  const ip = (req.socket.remoteAddress || '').replace('::ffff:', '');
  const ua = String(req.headers['user-agent'] || '').slice(0, 60);
  // Log the "page loads" and the bundle strongly; skip noisy asset spam.
  if (pathname === '/index.html' || pathname === '/dist/bundle.js') {
    console.log(`[${ts()}] ${ip} ${pathname}  ua="${ua}"`);
  }

  const type = MIME[extname(filePath).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': stat.size,
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    Pragma: 'no-cache',
    Expires: '0',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[serve] Rangel Kart web en 0.0.0.0:${PORT} (pid ${process.pid})`);
  for (const { name, ip } of lanIps()) {
    console.log(`[serve]   -> http://${ip}:${PORT}   (relay: ws://${ip}:${RELAY_PORT})  [${name}]`);
  }
});
