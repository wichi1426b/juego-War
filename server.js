/* Guerra de Reinos — servidor: entrega los archivos del juego y reparte mensajes entre jugadores por WebSocket.
   No ejecuta la simulación: el anfitrión sigue siendo un navegador. El servidor solo hace de "sala":
   mensajes por tema, presencia (qué partidas hay abiertas) y salas con nombre. Uso: node server.js (puerto PORT o 8080). */
'use strict';
const zlib = require('zlib'), GZ = new Map(), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const ROOT = __dirname, PORT = process.env.PORT || 8080;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.json': 'application/json', '.ico': 'image/x-icon' };
const PUBLIC = /^\/(index\.html|data\.js|sim\.js|models\.js|render\.js|net\.js|game\.js|assets\/.+)$/;

const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/health') { res.writeHead(200); return res.end('ok'); }
  if (p === '/' || /^\/[A-Za-z0-9]{0,8}$/.test(p)) p = '/index.html';           // /ABC123 también abre el juego
  if (!PUBLIC.test(p) || p.includes('..')) { res.writeHead(404); return res.end('No encontrado'); }
  fs.readFile(path.join(ROOT, p), (e, d) => {
    if (e) { res.writeHead(404); return res.end('No encontrado'); }
    const ext = path.extname(p), h = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' };
    if (/\.(html|js|json)$/.test(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) {     // los scripts pesan mucho: se comprimen (y se guardan comprimidos)
      let z = GZ.get(p); if (!z || z.m !== d.length) { z = { m: d.length, b: zlib.gzipSync(d, { level: 9 }) }; GZ.set(p, z); }
      h['Content-Encoding'] = 'gzip'; h['Vary'] = 'Accept-Encoding'; res.writeHead(200, h); return res.end(z.b);
    }
    res.writeHead(200, h); res.end(d);
  });
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32 * 1024 });
const rooms = new Map();                       // nombre -> Set de clientes
const MAX_ROOMS_PER_CLIENT = 4, MAX_CLIENTS_PER_ROOM = 24;

function send(ws, o) { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }
function peersOf(name) { const s = rooms.get(name); return s ? [...s].map(c => ({ peer: c.id, presence: c.pres[name] || {} })) : []; }
function announce(name, left) { const s = rooms.get(name); if (!s) return; const peers = peersOf(name); s.forEach(c => send(c, { t: 'peers', room: name, peers, left: left || [] })); }
function leave(ws, name) {
  const s = rooms.get(name); if (!s || !s.delete(ws)) return;
  delete ws.pres[name]; ws.joined.delete(name);
  if (!s.size) rooms.delete(name); else announce(name, [{ peer: ws.id }]);
}

/* Identidad estable: el cliente manda una clave secreta; su identificador público es un hash de ella. Si se reconecta con la misma
   clave recupera sus salas. En las salas de partida ("g-…") un jugador que se cae sigue contando como presente 15 s. */
const byId = new Map(), GRACE = 15000;
function adopt(ws, old) {
  clearTimeout(old.gt);
  for (const name of old.joined) { const s = rooms.get(name); if (s) { s.delete(old); s.add(ws); } ws.joined.add(name); if (old.pres[name]) ws.pres[name] = old.pres[name]; }
  old.joined.clear(); old.pres = {}; old.dead = true; try { old.terminate(); } catch (e) { }
}
wss.on('connection', (ws, req) => {
  let key = ''; try { key = new URL(req.url, 'http://x').searchParams.get('k') || ''; } catch (e) { }
  key = /^[A-Za-z0-9]{8,64}$/.test(key) ? key : '';
  ws.id = key ? crypto.createHash('sha1').update('gdr' + key).digest('hex').slice(0, 12) : crypto.randomBytes(6).toString('hex');
  ws.joined = new Set(); ws.pres = {}; ws.alive = true; ws.bucket = 80; ws.last = Date.now();
  const old = byId.get(ws.id); byId.set(ws.id, ws); if (old && old !== ws) adopt(ws, old);
  send(ws, { t: 'hello', id: ws.id });
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (raw) => {
    const now = Date.now(); ws.bucket = Math.min(120, ws.bucket + (now - ws.last) / 10); ws.last = now;     // ~100 mensajes por segundo
    if (--ws.bucket < 0) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.room !== 'string' || m.room.length > 40) return;
    const name = m.room;
    if (m.t === 'join') {
      if (ws.joined.has(name)) return announce(name);
      if (ws.joined.size >= MAX_ROOMS_PER_CLIENT) return send(ws, { t: 'error', room: name, code: 'too_many' });
      let s = rooms.get(name); if (!s) rooms.set(name, s = new Set());
      if (s.size >= MAX_CLIENTS_PER_ROOM) return send(ws, { t: 'error', room: name, code: 'full' });
      s.add(ws); ws.joined.add(name); announce(name);
    } else if (!ws.joined.has(name)) return;
    else if (m.t === 'leave') leave(ws, name);
    else if (m.t === 'pres' && m.p && typeof m.p === 'object') {
      const cur = ws.pres[name] || (ws.pres[name] = {});
      for (const k of Object.keys(m.p)) { if (m.p[k] === null) delete cur[k]; else cur[k] = m.p[k]; }
      if (JSON.stringify(cur).length > 2000) { ws.pres[name] = {}; return; }
      announce(name);
    } else if (m.t === 'emit' && typeof m.topic === 'string' && m.topic.length < 12) {
      const s = rooms.get(name); if (!s) return;
      const out = JSON.stringify({ t: 'msg', room: name, topic: m.topic, data: m.data, peer: ws.id });
      s.forEach(c => { if (c !== ws && c.readyState === 1) c.send(out); });
    }
  });
  ws.on('close', () => {
    if (ws.dead) return;
    const game = [...ws.joined].filter(n => n.startsWith('g-')), other = [...ws.joined].filter(n => !n.startsWith('g-'));
    other.forEach(n => leave(ws, n));
    if (!game.length) { if (byId.get(ws.id) === ws) byId.delete(ws.id); return; }
    ws.gt = setTimeout(() => { game.forEach(n => leave(ws, n)); if (byId.get(ws.id) === ws) byId.delete(ws.id); }, GRACE);
  });
  ws.on('error', () => { });
});
setInterval(() => { wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; try { ws.ping(); } catch (e) { } }); }, 30000);

server.listen(PORT, () => console.log('Guerra de Reinos en http://localhost:' + PORT));
