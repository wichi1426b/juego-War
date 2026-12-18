# Guerra de Reinos — resumen del proyecto

Juego de estrategia en tiempo real en 3D, con la sensación de los clásicos de fantasía estilo Warcraft 3 pero **original**: no usa nombres, personajes, modelos, sonidos ni diseños de Blizzard. Orcos contra Humanos. Todo en español. Funciona en computadora (mouse y teclado) y en celular (táctil).

Versión publicada como artefacto de Claude: https://claude.ai/artifact/A6wH44yoU3G6fYPdk53Fq6

## Reglas para trabajar en este proyecto
- No romper lo que ya funciona. Después de cada cambio en el motor, correr `node test.js` y `node fuzz.js` (deben terminar con 0 errores) y probar en un navegador, en escritorio y celular.
- Mantener el juego fluido: hasta 4 contra 4 con cientos de unidades, también en celulares.
- Diseños, voces y sonidos siempre originales, inspirados en el estilo (proporciones exageradas, armaduras grandes, colores vivos, texturas pintadas a mano), nunca copias del juego original.
- Textos del juego en español.
- Preguntar al usuario antes de cambios grandes.

## Archivos
| Archivo | Qué hace |
|---|---|
| `index.html` | Menús (inicio, configuración, online, sala de espera), HUD y estilos. Carga three.js r128 desde cdnjs. |
| `data.js` | Todos los datos: razas, unidades, edificios, héroes, habilidades, mejoras, objetos, dificultades de la IA y los 3 mapas. |
| `sim.js` | Motor de simulación (sin DOM, se prueba en Node): mapa, rutas A*, recolección, construcción, combate, proyectiles, héroes, auras, IA y codificación del estado para la red. |
| `models.js` | Diseños 3D originales de las 16 unidades, los 16 edificios y la mina, hechos con piezas simples (cajas, cilindros, esferas, cuñas, anillos) inspirados en el estilo de las referencias del usuario. 'T' es el color de equipo exacto y 'D' su versión oscura. |
| `render.js` | Gráficos 3D: modelos hechos de figuras simples fusionadas con colores por vértice y dibujados por instancias, terreno, agua, rocas, árboles, partículas, proyectiles, rayos, anillos de selección y animaciones de muerte. |
| `game.js` | Cliente: menús, sala online, vista interpolada, controles de mouse, teclado y táctiles, barra de órdenes, panel de información, minimapa, mensajes y sonidos sintetizados. |
| `test.js` | Prueba automática: 4v4 de computadoras en los 3 mapas hasta la victoria, revisa conectividad, valores inválidos y rendimiento. |
| `fuzz.js` | Prueba de estrés: miles de órdenes aleatorias e inválidas. |

Para correrlo localmente hay que servir la carpeta (`npx serve .` o `python -m http.server`), porque los scripts se cargan por ruta relativa.

## Arquitectura
- La simulación corre a 10 pasos por segundo (`D.TICK = 0.1`). Un Web Worker marca el ritmo para que siga aunque la pestaña quede en segundo plano.
- El dibujo nunca lee el motor directo: el motor codifica un **snapshot binario** (16 bytes por entidad: id, tipo, dueño, animación, x, z, vida, vida máxima, orientación, extra, nivel y banderas) y la vista lo decodifica e interpola. Las partidas locales y las online usan el mismo camino.
- `pstate(slot)` da el estado privado de cada jugador: recursos, comida, mejoras, colas, punto de reunión, héroes (nivel, xp, maná, objetos, recargas), mensajes y estadísticas.
- Los efectos visuales viajan como eventos `[tipo, idA, idB, x, z]`: 1 proyectil, 2 lluvia de fuego, 3 rayo, 4 curación, 5 torbellino, 6 subida de nivel, 7 invocación, 8 edificio terminado, 9 escudo, 10 curación en área, 11 crítico, 12 maná.
- La IA está dentro de `sim.js` (`aiStep`, `aiHero`, `findSpot`). Tiene orden de construcción, reparto de obreros (5 en oro y el resto en madera), héroes, producción, mejoras, defensa, oleadas de ataque y uso de habilidades.

## Contenido actual
**Recursos:** oro (minas de 12 500 al inicio y de 8 000 en expansiones; entra 1 obrero a la vez y saca 10 por viaje) y madera (50 por árbol, 10 por viaje). Todos empiezan con 500 de oro, 150 de madera, el edificio principal y 5 obreros. Comida máxima: 100.

**Humanos**
- Unidades: Campesino, Soldado, Ballestero, Caballero (requiere Herrería) y Jinete de águila (voladora).
- Héroes: Paladín (Luz sagrada, Aura de protección, Escudo divino) y Hechicera (Lluvia de fuego, Aura de claridad, Elemental de agua).
- Edificios: Ayuntamiento, Granja (+6 de comida), Cuartel, Herrería, Altar de héroes, Aguilera, Torre de guardia y Mercado.

**Orcos**
- Unidades: Peón, Guerrero orco, Lancero, Jinete de lobo (requiere Forja; +50% de daño a edificios) y Jinete de buitre (voladora).
- Héroes: Maestro de hachas (Torbellino, Grito de guerra, Golpe crítico) y Chamán (Rayo encadenado, Lobos espirituales, Curación ancestral).
- Edificios: Fortaleza, Madriguera, Campamento de guerra, Forja de guerra, Altar de héroes, Nido de buitres, Torre de vigía orca y Bazar.

**Héroes:** nivel máximo 10 y aprenden habilidades en los niveles 1, 3 y 5. Ganan experiencia al derrotar enemigos cercanos. Se reviven en el altar. Cada jugador tiene un héroe de cada tipo como máximo.

**Mejoras:** armas cuerpo a cuerpo, armas a distancia y armadura, cada una en 3 niveles (+2 por nivel).

**Objetos (tienda):** poción de vida, poción de maná, garras de ataque, anillo de protección, botas de velocidad y amuleto de vida. Inventario de 6 espacios. Los objetos se venden por la mitad de su precio.

**Combate:** reducción de daño por armadura al estilo clásico. Las tropas cuerpo a cuerpo no atacan a las voladoras. Hay proyectiles con tiempo de vuelo. Las unidades responden si las atacan.

**Mapas (128×128, simétricos):**
- Valle del Bosque: lago central; Equipo 1 al oeste, Equipo 2 al este.
- Tundra Helada: río con tres puentes; norte contra sur.
- Dunas Rojas: cresta de roca diagonal con tres pasos.

**Partidas:** Equipo 1 contra Equipo 2, de 1v1 a 4v4. Cada lugar puede ser una persona o una computadora (Fácil, Normal o Difícil). Se gana al destruir todos los edificios enemigos.

**Controles en computadora:** clic para seleccionar, arrastrar para seleccionar varios, clic derecho para dar órdenes; flechas o bordes de pantalla para mover la cámara y rueda para acercar.
- Teclas: M mover, A atacar, S detener, H mantener, B construir, Q W E habilidades, R punto de reunión, Ctrl+número para crear grupos, Espacio para centrar la cámara.

**Controles en celular:** tocar para seleccionar o dar órdenes, arrastrar para mover la cámara, pellizcar para acercar. El botón «Grupo» activa la selección por arrastre, y tocar dos veces una unidad selecciona todas las de su tipo. Hay botones rápidos de Héroe, Ejército e Inactivo.

## Modo online (importante)
- **Nuevo: servidor propio.** `server.js` (Node + `ws`) entrega los archivos y reparte mensajes por WebSocket; `net.js` imita la interfaz `room` de Claude. Se arranca con `npm install` y `npm start` (puerto `PORT` o 8080). Los jugadores abren la URL y escriben el código de sala (o abren `/CODIGO`); no necesitan cuenta de Claude. Dentro de Claude sigue usándose `room`. Probado con dos navegadores (anfitrión y cliente).
- Usa la capacidad `room` de los artefactos de Claude (`window.claude.use('room')`), con los temas `lob`, `cmd`, `snap`, `ps` y `tr` abiertos al nivel "interact".
- **Solo funciona dentro de Claude.** Fuera de Claude (por ejemplo, abriendo el juego desde VS Code o desde un hosting propio) hace falta reemplazar esa capa por un servidor propio (por ejemplo Node con WebSockets) que implemente las mismas operaciones: emitir y escuchar mensajes, presencia y salas con nombre.
- Funcionamiento: el anfitrión ejecuta la simulación. Cada 200 ms envía el snapshot en trozos de hasta 140 entidades (mensajes de 4 KB como máximo), el estado privado de cada jugador cada ~1 s y los árboles cada 2–5 s. Los clientes mandan sus órdenes numeradas y las reenvían hasta que el anfitrión las confirma. Si un jugador se va, la computadora toma su lugar. Si se va el anfitrión, la partida termina.
- Se probó con dos navegadores, con un 10% de mensajes perdidos.
- Para jugar en Claude, los amigos deben estar invitados por correo con permiso «Puede editar» (el enlace público no permite unirse a la sala).

## Siguientes pasos (en este orden)
1. **Voces y sonidos**
   - El usuario está generando voces originales con ElevenLabs (Voice Design): una voz grave y gutural para los orcos y una de caballero noble para los humanos.
   - Archivos esperados en `assets/audio/`: `h_` o `o_` seguido de `ataque`, `combate`, `seleccion`, `orden`, `listo`, `construido`, `comida`, `oro`, `madera`, `nivel`, `heroe_muerto`, `victoria` y `derrota` (`.mp3`).
   - Efectos en `assets/audio/sfx/`: espada, ballesta, hacha, fuego, rayo, curación, construcción, mina, tala y cuerno de guerra.
   - Integrar con volumen separado para efectos, voces y música, y que no se repitan demasiado seguido.
   - Mientras tanto, se pueden mejorar los sonidos sintetizados de `game.js`.
2. **Modelos 3D**
   - Hecho: `models.js` (v2) usa piezas orgánicas (cápsulas, torsos abombados, cajas redondeadas) de 500 a 4 700 triángulos por modelo.
   - Hecho: texturas pintadas generadas en el sombreador (`render.js`, `GL_PAT`): 1 piedra, 2 madera, 3 tejas (color 'R' = tejas del color de equipo), 4 paja, 5 piel o tela, 6 metal. El patrón sale del color en `PAT` o de `L.pat`.
   - Hecho: animación por huesos en el sombreador (`GL_ANIM`). Cada pieza lleva hueso y pivote (`L.bone(id, pivote, piezas)`): 1 y 2 piernas, 3 brazo izquierdo, 4 brazo del arma, 5 cabeza, 6 y 7 alas, 9 a 12 patas de montura, 13 cola, 14 y 15 brazos de tirador. Hay animaciones de caminar, atacar (levantar y golpear), trabajar (talar, minar, construir), lanzar hechizos, aletear y galopar, con un solo dibujo por tipo de unidad.
   - Hecho (parte 1 del pulido, orcos): los 8 modelos orcos rehechos en `models.js` con ayudas nuevas: `limb` (miembro entre dos articulaciones), `pole`/`at` (armas agarradas por la mano), `spike`, `plate`, `scaleAbout`, `orcBody`, `orcHead`, `wolf`. Cada brazo y arma se construye a partir de la articulación y la mano, así nada se separa del hueso. Primitivas con menos polígonos en `render.js` (esferas, anillos y cápsulas por tamaño; `L.sphl`). Triángulos: peón 1 800, guerrero 3 200, lancero 2 300, jinete de lobo 4 100, jinete de buitre 3 500, héroes 3 200 a 3 300. Galería antes y después en `galeria/`.
   - Reemplazar los modelos de figuras simples por modelos originales con estilo de fantasía pintado a mano, generados con Meshy (texto o imagen a 3D, con texturas, esqueleto y animaciones de caminar, atacar y morir).
   - Requisitos: formato GLB, pocos polígonos (unidades de 3 000 a 5 000 triángulos, edificios de hasta 10 000) y un color de equipo aplicado a una parte del material.
   - Integrar con GLTFLoader y conservar una versión con figuras simples para celulares débiles.
   - Rutas sugeridas: `assets/models/<tipo>.glb`.
3. **Monstruos neutrales:** campamentos que no se mueven y atacan cuando alguien se acerca. Dan experiencia, oro y objetos. Por ejemplo: ogros, arañas, bandidos y gólems, con niveles de dificultad.
4. Otras ideas: niebla de guerra, que la IA se expanda a otras minas, mejora del edificio principal por niveles, partidas guardadas, más unidades y héroes, y música.

## Hoja de ruta antes de publicar el servidor online (decidida con el usuario)
Hecho: orcos y humanos rehechos (galería en `galeria/`), servidor online (listo para Render: `render.yaml`, `PUBLICAR.md`) con código de sala, chat en partida (Enter).
Pendiente, por fases (probar con `node test.js`, `node fuzz.js` y dos navegadores en cada fase):
1. Modelos (HECHO): carga de recursos (variantes `hpe_g/_w`, `ope_g/_w`, pose de carga = estado 5), tala con astillas y martillo con chispas (estado 6), huesos de codo (16/17, 21/22) y rodilla (18/19) con pivote del padre (`aPivP`), giro de cintura (hueso 20; solo si el 4º valor de `aAnim` lleva +100), estilo de ataque por tipo (tabla `STY` en `render.js`, 4º valor de `aAnim`) y muertes (caer hacia atrás, de lado, montura que se desploma, voladoras girando). Falta revisar en celular y con cientos de unidades.
2. Motor (HECHO): niebla de guerra (solo en la vista: `updateFog`/`applyFog` en game.js calculan lo que ve el equipo propio y `R3.setFog` oscurece suelo, agua, árboles y rocas; las unidades enemigas fuera de visión no se dibujan ni se pueden elegir y los edificios vistos se recuerdan atenuados; la IA no usa niebla y online cada cliente recibe todo el estado, así que no impide hacer trampa), cola de órdenes con Mayús (`u.oq`, máx. 8; orden con `q:1`), patrulla (`patrol`), reparar (`repair`, 35% del costo, obreros), postura `stance` s=0 agresivo, 1 defensivo (ataca lo cercano y vuelve), 2 pasivo. Pruebas nuevas en `test2.js`; `fuzz.js` también las usa.
3. Combate (HECHO): tipos de ataque (normal, perforante, asedio, mágico, héroe) y de armadura (ligera, media, pesada, fortificada, héroe, sin armadura) con la tabla `D.DMG` en data.js (los hechizos la ignoran; el panel de información muestra los tipos); asedio: Taller de asedio (`hwk`/`owk`, requiere Herrería o Forja) que entrena Catapulta/Lanzarrocas (`hca`/`oca`: alcance 9, daño en área `splash`, proyectil lento `pspd`, prefieren edificios, no atacan voladores; la IA Normal/Difícil construye 2/4); golpes visibles detectados en la vista por caída de vida (`hitD`): destello rojo, chispas o polvo, números flotantes, humo y fuego en edificios dañados, y peñascos con arco e impacto.
4. Economía y mundo (HECHO): edificio principal con 3 niveles (comando `tier`, `D.TIERUP`; nivel 2 desbloquea caballería, voladoras y taller de asedio con la propiedad `tier` de cada tipo; nivel 3 le da ataque; se ve en el modelo `hth_2`/`hth_3`/`oth_2`/`oth_3` y en el 4º dato `lv` del snapshot); monstruos neutrales (dueño 9: Bandido, Araña, Ogro, Gólem) en campamentos de nivel 1 a 3 (`D.CAMPS`, `camps`/`shops` en cada mapa), con correa, regreso y regeneración, oro de recompensa (`bg`), experiencia (`xp`) y un objeto de botín para el héroe cercano al despejar (si no hay héroe, la mitad de su precio en oro); tiendas neutrales del mercader (`nsh`, dueño 8) con existencias limitadas y reposición (`D.SHOPSTOCK`, `D.SHOPREST`; el estado público va en `pstate.sh`); la IA mejora el edificio principal, despeja el campamento que guarda una mina libre y funda una segunda base (`aiExpand`). Prueba: `test3.js`.
5. Contenido (HECHO): tercer héroe por raza (requiere edificio principal nivel 2): Humanos **Montaraz** `hrg` (Flecha helada: daño + ralentiza 50% 5 s; Evasión pasiva 20%; Salva de flechas a 6 enemigos) y Orcos **Brujo** `obr` (Maldición: +30% de daño recibido 12 s; Drenar vida pasiva 20%; Terremoto: 4 sacudidas en área que aturdan 1,2 s). Unidades nuevas: Sacerdote `hpr` / Curandero `opr` (apoyo: curan solos 22 de vida cada 1,5 s al aliado más herido en 6 casillas; requieren Herrería/Forja), Mago de batalla `hmg` (magia con daño en área, nivel 2, requiere Altar) y Berserker `obk` (más daño cuanto menos vida; nivel 2, requiere Forja); se entrenan en Cuartel/Campamento. Estados nuevos en el motor: `slowT`, `stunT`, `curseT` (evento visual `[14, id, tipo]`: 1 hielo, 2 aturdido, 3 maldición, 4 esquiva). La IA los usa (`D.RACES.x.support/elite`, hasta 3 héroes, hechizos en `aiHero`). Modelos nuevos en `models.js` (`robedMage`, `shaman`, `axeMaster` parametrizados, `M.hrg`). Prueba: `test4.js`.
6. Interfaz y sonido (HECHO): `game.js` tiene tres buses de volumen (efectos, voces, música; menú «Sonido», guardado en `gdr-vol`). Efectos sintetizados con posición (golpes cuerpo a cuerpo, flechas, magia, fuego, rayo, curación, terremoto, tala, construcción, cuerno, etc.) que se atenúan con la distancia y se limitan por instante. Música procedural distinta por raza (orcos con tambores) que sube de intensidad en combate. **Archivos reales:** si existe `assets/audio/manifest.json` (lista de rutas, p. ej. `["assets/audio/h_seleccion.mp3","assets/audio/sfx/espada.mp3"]`) el juego usa esos archivos en vez de la síntesis (nombres de efectos en `SFXFILE`, de voces en `VOXK`; voces solo suenan si el archivo existe). Alertas: ataque (ping rojo en el minimapa), héroe muerto, comida/oro/madera; botón «Alerta», Retroceso o Espacio sin selección llevan la cámara a la última alerta. Señales al equipo: Alt+clic en mapa o minimapa (pulsación larga en el minimapa en celular), viajan por el canal `chat` con `{p:1,s,x,z}`. Pantalla final con tabla de todos los jugadores (`pstate.as`, `allStats()` en sim.js: tropas, bajas, pérdidas, oro, madera, edificios, nivel de héroe, puntos).
7. Red (HECHO): **identidad estable**: `net.js` guarda una clave secreta por pestaña (`sessionStorage`) y `server.js` deriva de ella el id público; si el jugador se reconecta recupera sus salas, y en las salas de partida (`g-…`) cuenta como presente 15 s tras caerse (`test6.js`). `net.js` reintenta sin límite y avisa con `room.onState`. **Pausa online** del anfitrión (mensaje `chat` `{l:3}` cada segundo mientras dura, banner `#netBan`). **Relevo de jugadores**: el anfitrión vigila la presencia (`netWatch`, `presence {sl, h}`): a los 12 s sin un jugador la computadora toma su lugar (`hostSetAI`) y, si vuelve, recupera el mando. **Traspaso del anfitrión**: el anfitrión registra cada orden con su paso (`G.log`, `hostCmd`, siempre pasada por JSON) y la reparte por `chat` (`l:1` registro, `l:0` cabecera con la configuración, `l:2` petición de órdenes perdidas, `l:5` aviso del nuevo anfitrión). Si se va, el jugador humano de menor lugar repite la partida desde cero con ese registro (`becomeHost`; la simulación es determinista, `test5.js`) y sigue como anfitrión con época `ep` mayor; los demás lo siguen (`switchHost`); un anfitrión antiguo que vuelve pasa a cliente (`demoteToClient`). Probado con el servidor real y dos navegadores (pausa y traspaso). **Limitaciones:** no hay reingreso tras recargar la página (solo si la conexión se cae y vuelve con la misma pestaña); dentro de Claude (`room`) no hay periodo de gracia del servidor ni `onState`; el traspaso tarda unos 20 s (gracia del servidor + elección) más el tiempo de repetir la partida (~1 s por cada 5 minutos).
8. Publicar (HECHO, 2026-12-17): en línea en https://guerra-de-reinos-ts2w.onrender.com (Render, plan gratis, desde https://github.com/wichi1426b/juego-War, rama `main`; repositorio público). Para actualizar: commit y `git push` (Render vuelve a desplegar; las partidas en curso se cortan). Probado desde fuera con dos navegadores (uno con vista de celular): crear sala, unirse por enlace, jugar, pausa y traspaso del anfitrión.

9. Herramientas de prueba y pulido (HECHO en local, sin publicar; idea tomada del repositorio de ejemplo lampe-games/godot-open-rts, MIT): botón «Velocidad ×½/1/2/4» (`G.speed`, solo partidas locales), «Cambiar de jugador / observar» en el menú (`switchModal`/`switchTo`; el lugar que se deja pasa a la computadora con `setAI`; observar = sin niebla y sin órdenes, `G.spec`), marca de orden en el suelo que se encoge (`R3.ring(..., shrink)`) y medidor de rendimiento con F3 (FPS, entidades, llamadas de dibujo, triángulos). Música: coro que tararea una melodía original por raza (`hum`, `MPROG.mel`).
