# Mapas de Guerra de Reinos — código y reglas (para pasar a otra IA)

Escrito para: la IA que va a diseñar mejores mapas para el juego.

El juego es un RTS 3D de fantasía (Orcos contra Humanos) hecho con JavaScript y three.js. Los mapas **no son imágenes ni modelos**: son una lista de datos (`D.MAPS`, en `data.js`) y una función (`genMap`, en `sim.js`) que los convierte en una cuadrícula de 128×128 casillas.

## Reglas que cualquier mapa nuevo debe cumplir
- Tamaño fijo: **128×128 casillas** (`D.N = 128`). 1 casilla = 1 unidad de largo.
- **Simétrico por rotación de 180°**: se define la mitad del Equipo 1 y todo se refleja: la casilla (x, z) pasa a ser (127−x, 127−z). Así ambos equipos tienen exactamente lo mismo.
- Cada mapa admite **de 1 contra 1 hasta 4 contra 4**: 4 puntos de inicio para el Equipo 1 (`starts`) y sus 4 reflejos para el Equipo 2. Cada inicio lleva una mina de oro de 12 500 pegada a la base.
- Debe haber camino por tierra entre todas las bases (hay una prueba automática que lo revisa: `node test.js`).
- Valores de casilla: **0 = suelo libre, 1 = agua (no se camina), 2 = roca (no se camina), 3 = árbol (se tala; da 50 de madera)**.
- Temas visuales existentes: `forest`, `snow`, `desert` (colores en `THEMES`, `render.js`). Un tema nuevo necesita colores, árboles y rocas propios.
- El mapa debe ser fluido en celulares: nada de mapas más grandes ni con miles de objetos sueltos.

## Qué significa cada campo de un mapa
| Campo | Qué es |
|---|---|
| `name`, `desc`, `theme`, `seed` | Nombre, descripción en español, tema visual y semilla del azar (los bordes de bosques y rocas salen de ella) |
| `starts` | 4 inicios del Equipo 1: `x`, `z` y `md` = hacia dónde queda la mina `[-1,0]` izquierda, `[1,0]` derecha, `[0,-1]` arriba, `[0,1]` abajo |
| `exp` | Expansiones: sitio libre con una mina de 8 000 de oro (se refleja al otro lado) |
| `water` | Lagos: `{x, z, r}` círculos de agua |
| `rocks` | Peñascos: `{x, z, r}` círculos de roca |
| `forests` | Bosques: `{x, z, r}` círculos de árboles (borde irregular) |
| `river` | Río horizontal: `z0`–`z1` de grosor y `gaps` = pasos/puentes (rangos de x) |
| `ridge` | Cresta diagonal de roca con `gaps` = pasos |
| `camps` | Campamentos de monstruos neutrales `{x, z, lv}` con nivel 1 a 3 (se reflejan) |
| `shops` | Tiendas del mercader neutral `{x, z}` (se reflejan) |

## Código: datos de los 3 mapas actuales (`data.js`)
```js
/* ---------- mapas (se dibuja la mitad del equipo 1 y se refleja para el equipo 2) ---------- */
D.MAPS = [
  { id: 0, name: 'Valle del Bosque', theme: 'forest', seed: 1234567, desc: 'Bosques verdes y un lago central. Equipo 1 al oeste, equipo 2 al este.',
    starts: [{ x: 18, z: 60, md: [-1, 0] }, { x: 18, z: 96, md: [-1, 0] }, { x: 18, z: 26, md: [-1, 0] }, { x: 46, z: 112, md: [0, 1] }],
    exp: [{ x: 64, z: 28 }, { x: 40, z: 72 }],
    water: [{ x: 64, z: 64, r: 7 }],
    rocks: [{ x: 50, z: 46, r: 2 }, { x: 34, z: 84, r: 2 }],
    forests: [{ x: 40, z: 40, r: 5 }, { x: 38, z: 98, r: 4 }, { x: 56, z: 84, r: 4 }, { x: 52, z: 14, r: 5 }, { x: 80, z: 38, r: 4 }, { x: 30, z: 6, r: 4 }],
    camps: [{ x: 30, z: 50, lv: 1 }, { x: 64, z: 92, lv: 2 }, { x: 52, z: 8, lv: 3 }], shops: [{ x: 64, z: 46 }], lines: [] },
  { id: 1, name: 'Tundra Helada', theme: 'snow', seed: 7654321, desc: 'Un río helado con tres puentes. Equipo 1 al norte, equipo 2 al sur.',
    starts: [{ x: 60, z: 18, md: [0, -1] }, { x: 96, z: 18, md: [0, -1] }, { x: 26, z: 18, md: [0, -1] }, { x: 16, z: 48, md: [-1, 0] }],
    exp: [{ x: 42, z: 46 }, { x: 98, z: 44 }],
    water: [], rocks: [{ x: 76, z: 40, r: 2 }, { x: 30, z: 34, r: 2 }],
    forests: [{ x: 78, z: 22, r: 4 }, { x: 44, z: 22, r: 3 }, { x: 116, z: 40, r: 4 }, { x: 60, z: 46, r: 3 }, { x: 28, z: 52, r: 3 }],
    river: { z0: 60, z1: 63, gaps: [[13, 21], [59, 68], [106, 114]] }, camps: [{ x: 60, z: 36, lv: 1 }, { x: 14, z: 36, lv: 2 }, { x: 112, z: 8, lv: 3 }], shops: [{ x: 64, z: 40 }], lines: [] },
  { id: 2, name: 'Dunas Rojas', theme: 'desert', seed: 2468135, desc: 'Desierto con una cresta de roca diagonal y tres pasos. Equipo 1 al noroeste, equipo 2 al sureste.',
    starts: [{ x: 20, z: 28, md: [-1, 0] }, { x: 54, z: 16, md: [0, -1] }, { x: 16, z: 62, md: [-1, 0] }, { x: 88, z: 16, md: [0, -1] }],
    exp: [{ x: 44, z: 50 }, { x: 70, z: 34 }],
    water: [{ x: 34, z: 42, r: 3 }], rocks: [{ x: 36, z: 78, r: 3 }, { x: 102, z: 34, r: 3 }],
    forests: [{ x: 30, z: 10, r: 3 }, { x: 8, z: 86, r: 4 }, { x: 110, z: 10, r: 3 }, { x: 60, z: 46, r: 3 }],
    ridge: { gaps: [[42, 50], [59, 68], [77, 85]] }, camps: [{ x: 28, z: 52, lv: 1 }, { x: 60, z: 30, lv: 2 }, { x: 100, z: 8, lv: 3 }], shops: [{ x: 56, z: 56 }], lines: [] }
];
```

## Código: el generador (`sim.js`)
```js
/* ====================== MAPA ====================== */
function genMap(id) {
  var M = D.MAPS[id], rng = RNG(M.seed), g = new Uint8Array(N * N), i, x, z;
  function put(x, z, v) { if (x < 0 || z < 0 || x >= N || z >= N) return; g[z * N + x] = v; g[(N - 1 - z) * N + (N - 1 - x)] = v; }
  function disc(cx, cz, r, v, rag) { var R = Math.ceil(r); for (var dz = -R; dz <= R; dz++) for (var dx = -R; dx <= R; dx++) { var lim = r * r; if (rag) lim -= rng() * r * 1.6; if (dx * dx + dz * dz <= lim) put(cx + dx, cz + dz, v); } }
  function rect(x0, z0, w, h, v) { for (var zz = z0; zz < z0 + h; zz++) for (var xx = x0; xx < x0 + w; xx++) put(xx, zz, v); }
  for (i = 0; i < N; i++) for (var b = 0; b < 3; b++) { put(i, b, 3); put(b, i, 3); }
  M.forests.forEach(function (f) { disc(f.x, f.z, f.r, 3, 1); });
  M.water.forEach(function (w) { disc(w.x, w.z, w.r, 1, 0); });
  M.rocks.forEach(function (r) { disc(r.x, r.z, r.r, 2, 1); });
  if (M.river) for (z = M.river.z0; z <= M.river.z1; z++) for (x = 0; x < N; x++) {
    var gap = M.river.gaps.some(function (q) { return x >= q[0] && x <= q[1]; }); if (!gap) put(x, z, 1);
  }
  if (M.ridge) for (x = 26; x <= 101; x++) for (z = 0; z < N; z++) {
    if (Math.abs(x + z - 127) > 1) continue;
    var gp = M.ridge.gaps.some(function (q) { return x >= q[0] && x <= q[1]; }); if (!gp) put(x, z, 2);
  }
  var starts = [], mines = [];
  M.starts.forEach(function (s) {
    disc(s.x, s.z, 11, 0, 0);
    var px = s.md[1], pz = s.md[0];
    disc(s.x - s.md[0] * 0 + px * 11 + s.md[0] * 2, s.z + pz * 11 + s.md[1] * 2, 3.6, 3, 1);
    disc(s.x - px * 11 + s.md[0] * 2, s.z - pz * 11 + s.md[1] * 2, 3.6, 3, 1);
    var gx = s.md[0] < 0 ? s.x - 9 : s.md[0] > 0 ? s.x + 6 : s.x - 1, gz = s.md[1] < 0 ? s.z - 9 : s.md[1] > 0 ? s.z + 6 : s.z - 1;
    rect(gx - 1, gz - 1, 5, 5, 0); rect(s.x - 3, s.z - 3, 6, 6, 0);
    starts.push({ x: s.x, z: s.z, mine: { gx: gx, gz: gz } });
  });
  M.starts.forEach(function (s, k) { var a = starts[k]; starts.push({ x: N - a.x, z: N - a.z, mine: { gx: N - a.mine.gx - 3, gz: N - a.mine.gz - 3 } }); });
  starts.forEach(function (s) { mines.push({ gx: s.mine.gx, gz: s.mine.gz, gold: 12500 }); });
  M.exp.forEach(function (e) { disc(e.x, e.z, 5, 0, 0); mines.push({ gx: e.x - 1, gz: e.z - 1, gold: 8000 }); mines.push({ gx: N - e.x - 2, gz: N - e.z - 2, gold: 8000 }); });
  var trees = [], treeAt = new Int32Array(N * N).fill(-1);
  for (z = 0; z < N; z++) for (x = 0; x < N; x++) if (g[z * N + x] === 3) { treeAt[z * N + x] = trees.length; trees.push({ x: x + 0.5, z: z + 0.5, w: 50 }); }
  return { id: id, def: M, theme: M.theme, g: g, trees: trees, treeAt: treeAt, starts: starts, mines: mines };
}
```

## Colores de cada tema (`render.js`)
```js
var THEMES = {
  forest: { sky: 0x9cc4e4, g1: 0x4f7a32, g2: 0x5e8a3a, dirt: 0x7a6040, water: 0x2a6a9a, rock: 0x7a7a78, fog: 0x9cc4e4 },
  snow:   { sky: 0xc8d8e8, g1: 0xe2e9ee, g2: 0xf2f6f8, dirt: 0xb8b0a8, water: 0x9ad0e8, rock: 0x8a9aa8, fog: 0xd0dde8 },
  desert: { sky: 0xe8c898, g1: 0xd8a868, g2: 0xe2b878, dirt: 0xb07a48, water: 0x2a8aa8, rock: 0xb06a40, fog: 0xe8cca0 }
};
```

## Monstruos neutrales por nivel de campamento (`data.js`)
```js
D.CAMPS = { 1: ['nsp', 'nsp', 'nbd'], 2: ['nog', 'nbd', 'nbd', 'nsp'], 3: ['ngo', 'nog', 'nbd', 'nbd'] };
```
`nbd` Bandido, `nsp` Araña, `nog` Ogro, `ngo` Gólem. Dan oro, experiencia y un objeto al héroe que los derrota.

## Lo que se le puede pedir a la otra IA
1. **Más mapas** con el mismo formato (nuevos objetos `{ id: 3, ... }` para `D.MAPS`), por ejemplo: pantano, volcán, ruinas con isla central, desfiladero con un solo paso, mapa con dos ríos. Cada uno con su descripción en español.
2. **Mejor generador**: colinas, desniveles, caminos, lagos con forma irregular, bosques con claros, puentes visibles y variación de altura. Hoy el terreno es plano, y lo ideal es que la función siga devolviendo la misma cuadrícula `g` para no romper el motor.
3. **Arte del terreno**: texturas de suelo de 512×512 que se repiten, listadas en `MODELOS.md`.

Todo lo que entregue debe ir en español, ser original (sin copiar mapas de otros juegos) y pasar `node test.js` y `node fuzz.js` con 0 errores.
