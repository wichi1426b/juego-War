// Prueba de órdenes nuevas: cola con Shift, patrulla, reparar, postura
require('./data.js'); require('./sim.js');
const D = globalThis.D, SIM = globalThis.SIM; let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FALLA:', m); } else console.log('ok:', m); };
const players = [{ team: 0, race: 'h' }, null, null, null, { team: 1, race: 'o' }, null, null, null];
const sim = new SIM.Sim({ map: 0, players, seed: 3 }); sim.onError = e => { bad++; console.log(e.stack); };
const run = n => { for (let i = 0; i < n; i++) sim.step(); };
const hall = sim.ents.find(e => e.o === 0 && e.d.k === 'bld');
const wk = sim.ents.filter(e => e.o === 0 && e.d.cls === 'worker');
// soldados
sim.P[0].gold += 3000; sim.P[0].wood += 3000;
const u = sim.ents.find(e => e.o === 0 && e.d.cls === 'worker');
// cola: dos movimientos
const x0 = u.x, z0 = u.z;
sim.command(0, { c: 'move', ids: [u.id], x: x0 + 6, z: z0 });
sim.command(0, { c: 'move', ids: [u.id], x: x0 + 6, z: z0 + 6, q: 1 });
ok(u.oq && u.oq.length === 1, 'segundo movimiento en cola');
run(150);
ok(Math.abs(u.x - (x0 + 6)) < 1.5 && Math.abs(u.z - (z0 + 6)) < 1.5 && !u.order, 'llegó al segundo punto (' + u.x.toFixed(1) + ',' + u.z.toFixed(1) + ')');
sim.command(0, { c: 'move', ids: [u.id], x: x0, z: z0 }); sim.command(0, { c: 'move', ids: [u.id], x: x0 + 9, z: z0, q: 1 }); sim.command(0, { c: 'stop', ids: [u.id] });
ok(!u.oq || !u.oq.length, 'detener borra la cola');
// reparar
hall.hp = hall.mhp * 0.5; const hp0 = hall.hp, g0 = sim.P[0].gold;
sim.command(0, { c: 'repair', ids: [u.id], t: hall.id });
ok(u.order && u.order.t === 'repair', 'orden de reparar');
run(300);
ok(hall.hp > hp0 + 100, 'el edificio recuperó vida: ' + Math.round(hall.hp) + '/' + hall.mhp);
ok(sim.P[0].gold < g0 || sim.P[0].wood < 3000 + 150 + 0, 'cuesta recursos (' + (g0 - sim.P[0].gold) + ' oro)');
// patrulla y postura (necesita soldados)
const bar = sim.ents.find(e => e.o === 0 && e.k === 'hba');
sim.command(0, { c: 'build', ids: [u.id], b: 'hba', gx: Math.round(hall.x) + 6, gz: Math.round(hall.z) + 6 });
run(900);
const bk = sim.ents.find(e => e.o === 0 && e.k === 'hba' && e.done);
if (bk) {
  sim.command(0, { c: 'train', id: bk.id, u: 'hft' }); sim.command(0, { c: 'train', id: bk.id, u: 'hft' }); run(500);
  const s = sim.ents.filter(e => e.o === 0 && e.k === 'hft');
  ok(s.length >= 1, 'soldados entrenados: ' + s.length);
  const s1 = s[0]; const ax = s1.x, az = s1.z;
  sim.command(0, { c: 'patrol', ids: [s1.id], x: ax + 8, z: az });
  let maxx = -1e9, back = false; for (let i = 0; i < 400; i++) { sim.step(); maxx = Math.max(maxx, s1.x); if (maxx > ax + 6 && s1.x < ax + 3) back = true; }
  ok(back && s1.order && s1.order.t === 'patrol', 'patrulla va y vuelve');
  sim.command(0, { c: 'stance', ids: [s1.id], s: 2 }); ok(s1.stn === 2, 'postura pasiva');
  ok(sim.pstate(0).sn[s1.id] === 2, 'postura en el estado privado');
} else { bad++; console.log('FALLA: no se construyó el cuartel'); }
console.log(bad ? 'FALLAS ' + bad : 'todo bien');
process.exit(bad ? 1 : 0);
