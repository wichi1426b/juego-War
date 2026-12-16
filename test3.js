// Prueba de economía y mundo: campamentos neutrales, expansión y niveles de la IA, tienda neutral
require('./data.js'); require('./sim.js');
const D = globalThis.D, SIM = globalThis.SIM; let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FALLA:', m); } else console.log('ok:', m); };
for (const map of [0, 1, 2]) {
  const players = [{ team: 0, race: 'h', ai: 'd' }, null, null, null, { team: 1, race: 'o', ai: 'd' }, null, null, null];
  const sim = new SIM.Sim({ map, players, seed: 5 + map }); sim.onError = e => { bad++; console.log(e.stack); };
  const mon0 = sim.ents.filter(e => e.o === 9).length, shops = sim.ents.filter(e => e.k === 'nsh').length;
  ok(mon0 >= 12 && shops === 2, `mapa ${map}: ${mon0} monstruos, ${shops} tiendas`);
  let maxTier = 1, maxHalls = 1, secs = 0;
  for (let i = 0; i < 12000 && !sim.over(); i++) {
    sim.step();
    if (i % 50 === 0) { sim.ents.forEach(e => { if (e.d.main && e.o < 8) maxTier = Math.max(maxTier, e.tier); }); for (const s of [0, 4]) maxHalls = Math.max(maxHalls, sim.ents.filter(e => e.o === s && e.d.main && e.alive).length); }
  }
  const mon1 = sim.ents.filter(e => e.o === 9).length;
  console.log(`  mapa ${map}: t=${Math.round(sim.time())} monstruos ${mon0}->${mon1}, nivel máx ${maxTier}, bases máx ${maxHalls}, over ${JSON.stringify(sim.over())}`);
  ok(maxTier >= 2, `mapa ${map}: la IA mejora su edificio principal (nivel ${maxTier})`);
  ok(mon1 < mon0, `mapa ${map}: se despejaron campamentos`);
  if (map === 0) ok(maxHalls >= 2, `mapa 0: la IA fundó una expansión (${maxHalls} bases)`);
  const ps = sim.pstate(0); ok(ps.tr >= 1 && ps.sh && Object.keys(ps.sh).length === 2, `estado privado: nivel ${ps.tr}, tiendas ${Object.keys(ps.sh).length}`);
}
// compra en tienda neutral
{
  const players = [{ team: 0, race: 'h' }, null, null, null, { team: 1, race: 'o' }, null, null, null];
  const sim = new SIM.Sim({ map: 0, players, seed: 2 }); sim.onError = e => { bad++; console.log(e.stack); };
  const sh = sim.ents.find(e => e.k === 'nsh'), p = sim.P[0]; p.gold += 2000;
  const hall = sim.ents.find(e => e.o === 0 && e.d.main);
  // héroe artificial: altar no disponible, así que comprobamos la lógica de “sin héroe cerca”
  sim.command(0, { c: 'buy', id: sh.id, it: 'pot' }); sim.step();
  ok(sh.stock.pot === 3, 'sin héroe cerca no se compra');
  // nivel del edificio principal
  p.gold += 1000; p.wood += 1000; sim.command(0, { c: 'tier', id: hall.id });
  for (let i = 0; i < 700; i++) sim.step();
  ok(hall.tier === 2 && hall.mhp === 1500 + 500, `el edificio principal subió a nivel 2 (vida ${hall.mhp})`);
  sim.command(0, { c: 'tier', id: hall.id }); for (let i = 0; i < 900; i++) sim.step();
  ok(hall.tier === 3 && hall.d.dmg, 'nivel 3: el edificio dispara');
  ok(sim.snapshot().length > 0, 'snapshot válido');
}
console.log(bad ? 'FALLAS ' + bad : 'todo bien'); process.exit(bad ? 1 : 0);
