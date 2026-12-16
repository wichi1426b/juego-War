// Servidor: identidad estable y 15 s de gracia en las salas de partida
const { spawn } = require('child_process'); const WebSocket = require('ws');
const PORT = 8123 + Math.floor(Math.random() * 500); let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FALLA:', m); } else console.log('ok:', m); };
const srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT }, stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
function client(key) {
  return new Promise(res => {
    const c = { ws: new WebSocket(`ws://localhost:${PORT}/ws?k=${key}`), msgs: [] };
    c.ws.on('message', d => { const m = JSON.parse(d); c.msgs.push(m); if (m.t === 'hello') { c.id = m.id; res(c); } });
    c.send = o => c.ws.send(JSON.stringify(o));
  });
}
(async () => {
  await wait(800);
  const a = await client('aaaaaaaaaaaa'), b = await client('bbbbbbbbbbbb');
  ok(a.id !== b.id && a.id.length === 12, 'identificadores distintos');
  for (const c of [a, b]) c.send({ t: 'join', room: 'g-test' });
  a.send({ t: 'pres', room: 'g-test', p: { sl: 0 } }); b.send({ t: 'pres', room: 'g-test', p: { sl: 4 } });
  await wait(300);
  const idB = b.id; b.msgs.length = 0; a.msgs.length = 0;
  b.ws.terminate(); await wait(2500);
  ok(!a.msgs.some(m => m.t === 'peers' && m.left && m.left.length), 'no se anuncia la salida antes de 15 s');
  const b2 = await client('bbbbbbbbbbbb'); ok(b2.id === idB, 'misma identidad al reconectar');
  b2.send({ t: 'join', room: 'g-test' }); await wait(400);
  const last = [...a.msgs].reverse().find(m => m.t === 'peers'), pb = last && last.peers.find(p => p.peer === idB);
  ok(pb && pb.presence.sl === 4, 'conserva su presencia tras reconectar');
  b2.msgs.length = 0; a.send({ t: 'emit', room: 'g-test', topic: 'chat', data: { x: 1 } }); await wait(300);
  ok(b2.msgs.some(m => m.t === 'msg' && m.data.x === 1), 'recibe mensajes de la sala');
  a.msgs.length = 0; b2.ws.terminate(); await wait(16500);
  ok(a.msgs.some(m => m.t === 'peers' && m.left && m.left.some(p => p.peer === idB)), 'tras 15 s sin volver se anuncia la salida');
  a.ws.close(); srv.kill(); console.log(bad ? 'FALLAS ' + bad : 'todo bien'); process.exit(bad ? 1 : 0);
})();
