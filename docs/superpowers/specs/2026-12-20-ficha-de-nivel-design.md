# Ficha de nivel: separar el Martes del motor

## Por qué
Vienen más películas (Barco, Colmillo, Mansión) como paquetes descargables (`kino.packs`; Kino sirve sus archivos en
`/packs/<id>/<ruta>`). Hoy la escena de juego (`play` en `game/main.js`) tiene el Martes adentro: carga `assets/level1.tmj`
fijo, y mezcla el motor (cámara, HUD, Kino, monedas, enemigos, plataformas, NPC, diálogos, muertes) con el guion, la torre,
el rayo, la tormenta, El Matón, La Estática y la canción. Para un nivel nuevo habría que copiar la escena entera.

## Objetivo
Un nivel es un módulo (`level.mjs`) que describe todo lo suyo; la escena `play` es genérica y lo recibe. El Martes pasa a
`game/levels/martes/` y el juego se ve y se juega **exactamente igual** que en 0.1.14.

## No objetivos (pasos siguientes, aparte)
- Sacar el poder (rebobinar) de `sim.mjs` a una pieza intercambiable.
- Hacer genérico al jefe de arena (El Matón).
- Mover el arte de Kino, los NPC o el sofá/cartelera/cine (son del juego base).
- Hacer otro nivel.

## Contrato del módulo de nivel
`export default function level(engine)` → objeto. Recibe `engine` (lo que el nivel puede usar del juego: `t`, `pen`/arte,
`thing`, `ART`, `drawText`, `blit`, `snap`, `view`, `sound`, `fx`, `box`, `pass`, `tell`, `rng`, `paint`, …: lo mínimo que
use el Martes) para que un nivel de paquete no importe rutas del juego base. Devuelve:
- `id`, `map` (URL del `.tmj`, relativa al módulo con `new URL(…, import.meta.url)`), `song` (los datos de la canción),
  `seed`/`lanes`/`kinds`/`parts` (pueblo de fondo, edificios y sus partes), `homage`, `synopsis`, `power`.
- `cast`: qué arte usa cada NPC del mapa (`line → prefijo`) y cómo se dibujan los objetos que se mueven (`MOVER`).
- `lines`: el guion (las conversaciones por id) y los textos sueltos que el nivel dice ante cada evento.
- Ganchos opcionales que la escena llama si existen: `enter(ctx)`, `update(ctx, dt)`, `onEvent(ctx, e)`,
  `drawBack(ctx)` (cielo, tormenta, pueblo), `drawWorld(ctx)` (lo propio del nivel dentro del mundo: torre, flecha, jefes,
  rayo), `drawFront(ctx)`. `ctx` = la escena (sim, cámara, reloj, `said`, `talking`, …).

## Carga
`LEVELS` (en `game/levels.mjs`) dice dónde está cada módulo: el Martes viene en el juego (`./levels/martes/level.mjs`); uno
de paquete en `/packs/<id>/level.mjs` (import dinámico cuando el paquete está `ready`). La escena `play` recibe el nivel al
entrar en vez de leer globales.

## Verificación
- `npm test` completo en verde (los tests del sim y del bot del nivel 1 no cambian).
- Un test de contrato: el módulo del Martes cumple la forma de arriba y su `map` existe.
- Prueba en el navegador: cine → nivel, patineta, persecución, El Matón, torre, La Estática y final se ven igual.

## Decisiones (mías, corregibles)
- Inyección por `engine` en vez de imports del juego base: un paquete vive en otra ruta y no puede adivinar las rutas.
- Los NPC (`npcs-art.mjs`) y el arte común quedan en el juego base; el nivel solo dice cuál usa.
