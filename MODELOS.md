# Guerra de Reinos: lista de modelos 3D

Juego de estrategia en tiempo real de fantasía, en 3D y en el navegador (computadora y celular). Orcos contra Humanos.

**Estilo:** fantasía pintada a mano, proporciones exageradas (cabezas, manos y armas grandes), armaduras voluminosas, colores vivos. Todo original: sin copiar personajes, nombres ni diseños de Warcraft, Blizzard u otros juegos.

## Requisitos para cada archivo

- **Formato:** `.glb`, un modelo por archivo, con el nombre de la tabla (por ejemplo `hft.glb`).
- **Orientación y origen:** eje Y hacia arriba, el frente mira a +Z, origen en el centro de la base, a la altura del suelo (también en los voladores).
- **Escala:** 1 unidad = 1 casilla del juego.
- **Triángulos:** unidades 2 000 a 4 000 (héroes hasta 5 000), edificios hasta 10 000, árboles hasta 300, rocas y adornos hasta 200. Hay cientos de unidades a la vez, también en celulares.
- **Material:** uno solo por modelo, con una textura de 512×512 como máximo (o colores por vértice). Sin transparencias.
- **Color de equipo:** las zonas que cambian según el jugador (capas, estandartes, tejados, escudos) van pintadas en magenta puro `#FF00FF`.
- **Animaciones de unidades:** esqueleto y clips llamados `quieto`, `caminar`, `atacar` y `morir`. Además `trabajar` y `cargar` para los obreros, y `hechizo` para héroes, sacerdote, curandero y mago. Máximo 25 huesos.
- **Edificios:** sin animación.

## Humanos: unidades

| Archivo | Nombre | Alto | Descripción |
|---|---|---|---|
| `hpe` | Campesino | 1.2 | Obrero con hacha o pico |
| `hft` | Soldado | 1.25 | Espada y escudo |
| `hcb` | Ballestero | 1.25 | Ballesta |
| `hkn` | Caballero | 1.7 | Jinete con armadura pesada a caballo |
| `hea` | Jinete de águila | 1.3 | **Volador.** Lanza martillos |
| `hca` | Catapulta | 1.2 | Máquina de asedio de madera |
| `hpr` | Sacerdote | 1.25 | Curador con túnica y bastón |
| `hmg` | Mago de batalla | 1.25 | Sombrero y báculo |
| `hpa` | Paladín (héroe) | 1.3 | Martillo, armadura dorada |
| `hso` | Hechicera (héroe) | 1.3 | Maga de fuego |
| `hrg` | Montaraz (héroe) | 1.3 | Arco, capucha y capa |
| `swe` | Elemental de agua | 1.25 | Criatura invocada |

Los héroes se entregan a tamaño normal: el juego los agranda un 18 %.

## Orcos: unidades

| Archivo | Nombre | Alto | Descripción |
|---|---|---|---|
| `ope` | Peón | 1.2 | Obrero encorvado con hacha o pico |
| `ogr` | Guerrero orco | 1.35 | Hacha grande |
| `osp` | Lancero | 1.3 | Jabalinas |
| `owr` | Jinete de lobo | 1.6 | Orco sobre lobo |
| `ovr` | Jinete de buitre | 1.3 | **Volador.** Lanza hachas |
| `oca` | Lanzarrocas | 1.2 | Catapulta tosca de troncos y hueso |
| `opr` | Curandero | 1.25 | Curador con plumas y bastón |
| `obk` | Berserker | 1.35 | Dos hachas, sin armadura |
| `obm` | Maestro de hachas (héroe) | 1.35 | Hacha enorme, estandarte |
| `osh` | Chamán (héroe) | 1.3 | Pieles y tótem de rayos |
| `obr` | Brujo (héroe) | 1.3 | Magia oscura, cráneos |
| `swo` | Lobo espiritual | 1.0 | Criatura invocada |

## Monstruos neutrales

| Archivo | Nombre | Alto | Descripción |
|---|---|---|---|
| `nbd` | Bandido | 1.25 | Ladrón con ballesta |
| `nsp` | Araña gigante | 0.9 | Cuadrúpeda o de ocho patas |
| `nog` | Ogro | 1.9 | Grande, con garrote |
| `ngo` | Gólem de roca | 2.1 | Muy grande, de piedra |

## Edificios

La base es el espacio que ocupa en el mapa. El modelo no debe salirse de ella.

| Humanos | Orcos | Base | Alto aprox. |
|---|---|---|---|
| `hth` Ayuntamiento | `oth` Fortaleza | 4×4 | 3.2 |
| `hth_2`, `hth_3` (niveles 2 y 3) | `oth_2`, `oth_3` (niveles 2 y 3) | 4×4 | 3.5 a 4 |
| `hfa` Granja | `ofa` Madriguera | 2×2 | 1.8 |
| `hba` Cuartel | `oba` Campamento de guerra | 3×3 | 2.7 |
| `hbs` Herrería | `obs` Forja de guerra | 3×3 | 2.7 |
| `hal` Altar de héroes | `oal` Altar de héroes | 3×3 | 2.7 |
| `hav` Aguilera | `oav` Nido de buitres | 3×3 | 2.7 |
| `hto` Torre de guardia | `oto` Torre de vigía | 2×2 | 2.8 |
| `hmk` Mercado | `omk` Bazar | 3×3 | 2.7 |
| `hwk` Taller de asedio | `owk` Taller de asedio | 3×3 | 2.7 |

Neutrales: `nsh` Tienda del mercader (3×3) y `mine` Mina de oro (3×3, alto 1.6).

## Terreno

Tres mapas de 128×128 casillas: bosque, nieve y desierto.

**Texturas del suelo** (`.png` de 512×512, repetibles sin costuras, vistas desde arriba):

| Mapa | Archivos |
|---|---|
| Bosque | `bosque_pasto`, `bosque_tierra`, `bosque_orilla` |
| Nieve | `nieve_suelo`, `nieve_camino`, `nieve_hielo` |
| Desierto | `desierto_arena`, `desierto_tierra`, `desierto_orilla` |

Además, `agua` (512×512, repetible).

**Objetos del mapa** (`.glb`, base de 1×1):

| Mapa | Árboles (3 variantes, alto 1.8 a 2.3) | Rocas (3 variantes) |
|---|---|---|
| Bosque | `arbol_bosque_1` a `_3` | `roca_bosque_1` a `_3` |
| Nieve | `arbol_nieve_1` a `_3` (pinos nevados) | `roca_nieve_1` a `_3` |
| Desierto | `arbol_desierto_1` a `_3` (palmeras) | `roca_desierto_1` a `_3` |

## Orden de entrega sugerido

1. Una prueba: `hft.glb`, `ogr.glb` y `hfa.glb`. Con ellos se confirma que el formato funciona antes de hacer el resto.
2. Todas las unidades.
3. Edificios.
4. Terreno, árboles y rocas.
