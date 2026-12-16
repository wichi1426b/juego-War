// Determinismo: una partida repetida desde cero con el registro de órdenes debe dar exactamente el mismo estado
// (es lo que permite que otro jugador tome el mando si el anfitrión se va).
require('./data.js'); require('./sim.js');
const D = globalThis.D, SIM = globalThis.SIM; let bad = 0;
function hash(sim) {
  let h = 0; const add = v => { h = (Math.imul(h, 31) + (v | 0)) | 0; };
  sim.ents.forEach(e => { add(e.id); add(e.x * 100); add(e.z * 100); add(e.hp * 10); add(e.o); add(e.mp * 10); });
  sim.P.forEach(p => { if (p) { add(p.gold); add(p.wood); add(p.fu); add(p.st.kills); } });
  return h + ':' + sim.tickN() + ':' + sim.ents.length;
}
for (const run of [0, 1, 2]) {
  const mk = () => [{ team: 0, race: 'h' }, { team: 0, race: 'o', ai: 'n' }, null, null, { team: 1, race: 'o' }, { team: 1, race: 'h', ai: 'd' }, null, null];
  const cfg = { map: run, players: mk(), seed: 40 + run };
  const A = new SIM.Sim(cfg), log = [], R = SIM.RNG(run + 3), pick = a => a[Math.floor(R() * a.length)];
  const cmds = ['move', 'amove', 'stop', 'attack', 'build', 'train', 'research', 'rally', 'cast', 'patrol', 'stance', 'tier'];
  A.step();
  const N = 4000;
  for (let i = 0; i < N; i++) {
    if (i % 4 === 0) for (const s of [0, 4]) {
      const mine = A.ents.filter(e => e.o === s); if (!mine.length) continue;
      const c = { c: pick(cmds), ids: [pick(mine).id, pick(mine).id], x: R() * 120, z: R() * 120, t: pick(A.ents).id, b: pick(D.TYPES), gx: Math.floor(R() * 128), gz: Math.floor(R() * 128), id: pick(mine).id, u: pick(D.TYPES), r: 'melee', a: pick(Object.keys(D.AB)), q: R() < 0.3 ? 1 : 0 };
      if (R() < 0.05) c.x = NaN;
      const cc = JSON.parse(JSON.stringify(c)); log.push([A.tickN(), s, cc]); A.command(s, cc);
      if (i % 400 === 0) { A.P[s].gold += 800; A.P[s].wood += 400; log.push([A.tickN(), s, { gold: 800, wood: 400 }]); }
    }
    if (i === 2000) { log.push([A.tickN(), 4, { ai: 'n' }]); A.setAI(4, 'n'); }
    if (i === 3000) { log.push([A.tickN(), 4, { ai: null }]); A.setAI(4, null); }
    A.step();
    if (i % 3 === 0) { A.snapshot(); A.takeFx(); A.pstate(0); A.pstate(4); }          // lo que hace la vista en vivo
  }
  const hA = hash(A), endTick = A.tickN();
  const B = new SIM.Sim({ map: run, players: mk(), seed: 40 + run });
  B.step(); let li = 0;
  while (B.tickN() < endTick) {
    while (li < log.length && log[li][0] <= B.tickN()) { const [, s, c] = log[li++]; if (c.gold) { B.P[s].gold += c.gold; B.P[s].wood += c.wood; } else if ('ai' in c) B.setAI(s, c.ai); else B.command(s, c); }
    B.step();
  }
  const hB = hash(B);
  if (hA !== hB) { bad++; console.log('FALLA mapa', run, hA, hB); } else console.log('ok: mapa', run, 'repetición idéntica', hA, 'órdenes', log.length);
}
console.log(bad ? 'FALLAS ' + bad : 'todo bien'); process.exit(bad ? 1 : 0);
