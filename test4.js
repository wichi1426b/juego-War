// Prueba de contenido nuevo: héroes Montaraz y Brujo, hechizos, estados y unidades de apoyo
require('./data.js'); require('./sim.js');
const D = globalThis.D, SIM = globalThis.SIM; let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FALLA:', m); } else console.log('ok:', m); };
const players = [{ team: 0, race: 'h' }, null, null, null, { team: 1, race: 'o' }, null, null, null];
const sim = new SIM.Sim({ map: 0, players, seed: 3 }); sim.onError = e => { bad++; console.log(e.stack); };
const P = sim.P;
P[0].gold = P[4].gold = 9000; P[0].wood = P[4].wood = 9000;
const hall0 = sim.ents.find(e => e.o === 0 && e.d.main), hall4 = sim.ents.find(e => e.o === 4 && e.d.main);
for (const h of [hall0, hall4]) for (let i = 0; i < 2; i++) { sim.command(h.o, { c: 'tier', id: h.id }); for (let j = 0; j < 800; j++) sim.step(); P[h.o].gold = 9000; P[h.o].wood = 9000; }
ok(hall0.tier === 3 && hall4.tier === 3, 'nivel 3');
const free = (o, gx, gz) => { for (let r = 0; r < 20; r++) { try { const b = sim.placeBuilding(o === 0 ? 'hal' : 'oal', o, gx + r * 4, gz); if (b) return b; } catch (e) {} } };
const mkAltar = o => { const h = o === 0 ? hall0 : hall4; for (let dz = 6; dz < 40; dz += 4) for (let dx = -20; dx < 20; dx += 4) { const gx = Math.floor(h.x) + dx, gz = Math.floor(h.z) + dz; const b = sim.placeBuilding(o === 0 ? 'hal' : 'oal', o, gx, gz); if (b && b.alive) return b; } };
const a0 = mkAltar(0), a4 = mkAltar(4); ok(a0 && a4, 'altares colocados');
const hero = (o, k, altar) => { sim.command(o, { c: 'train', id: altar.id, u: k }); for (let i = 0; i < 600; i++) sim.step(); return P[o].heroes.find(h => h.k === k); };
const rg = hero(0, 'hrg', a0), br = hero(4, 'obr', a4);
ok(rg && br, 'se entrenaron el Montaraz y el Brujo (nivel 2)');
const setLv = (h, lv) => { h.hero.lv = lv; const oh = h.mhp; h.mhp = 0; h.mmp = 0; sim.M && 0; };
rg.hero.lv = 6; br.hero.lv = 6; rg.mp = rg.mmp = br.mp = br.mmp = 999; rg.mmp = br.mmp = 999;
const near = (o, k, x, z) => { const u = sim.mk(k, o, x, z); return u; };
// enemigos de prueba
const e1 = near(4, 'ogr', rg.x + 4, rg.z), e2 = near(4, 'ogr', rg.x + 5, rg.z + 1), e3 = near(4, 'ogr', rg.x + 4, rg.z - 2);
const v0 = e1.hp; sim.command(0, { c: 'cast', ids: [rg.id], a: 'frost', t: e1.id }); for (let i = 0; i < 5; i++) sim.step();
ok(e1.hp < v0 && e1.slowT > 0, `Flecha helada daña y ralentiza (hp ${Math.round(e1.hp)}/${v0}, slow ${e1.slowT && e1.slowT.toFixed(1)})`);
const hv = [e2.hp, e3.hp]; sim.command(0, { c: 'cast', ids: [rg.id], a: 'volley' }); for (let i = 0; i < 5; i++) sim.step();
ok(e2.hp < hv[0] && e3.hp < hv[1], 'Salva de flechas golpea a varios');
const t1 = near(0, 'hft', br.x + 3, br.z); sim.command(4, { c: 'cast', ids: [br.id], a: 'curse', t: t1.id }); for (let i = 0; i < 4; i++) sim.step();
ok(t1.curseT > 0, 'Maldición aplicada');
const t2 = near(0, 'hft', br.x + 5, br.z + 1), t3 = near(0, 'hft', br.x + 6, br.z - 1), th = t2.hp;
sim.command(4, { c: 'cast', ids: [br.id], a: 'quake', x: t2.x, z: t2.z }); let stunned = false;
for (let i = 0; i < 40; i++) { sim.step(); if (t2.stunT > 0) stunned = true; }
ok(stunned && t2.hp < th, `Terremoto daña y aturde (hp ${Math.round(t2.hp)}/${th})`);
// sacerdote cura
const pr = near(0, 'hpr', rg.x - 3, rg.z), wd = near(0, 'hft', rg.x - 4, rg.z); wd.hp = 100; for (let i = 0; i < 60; i++) sim.step();
ok(wd.hp > 150, `el Sacerdote cura aliados (hp ${Math.round(wd.hp)})`);
// berserker: más daño con poca vida
const bk = near(4, 'obk', 20, 20); ok(U_ok(), 'datos de unidades nuevas');
function U_ok() { return ['hpr', 'hmg', 'hrg', 'opr', 'obk', 'obr'].every(k => D.U[k] && D.U[k].name); }
ok(sim.snapshot().length > 0 && sim.pstate(0), 'snapshot y estado válidos');
for (let i = 0; i < 600; i++) sim.step();
console.log(bad ? 'FALLAS ' + bad : 'todo bien'); process.exit(bad ? 1 : 0);
