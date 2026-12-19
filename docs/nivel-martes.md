# Nivel 1: «Regreso al Martes», diseño

Sigue el guion (`docs/guion.md`, acto 2). Reemplaza al nivel de prueba: reusa su física, sus monedas, bloques y monstruos.

## Lo que ve la persona
- Un pueblo de los años cincuenta, de noche y con tormenta: lluvia en píxeles, relámpagos de vez en cuando.
- Al empezar todo está casi gris. Cada fotograma recogido le devuelve un quinto del color.
- Rollo, la cinta que habla, flota junto a Kino y comenta en cajas de diálogo.
- Al final, una torre del reloj. Una pared de estática le cierra el paso hasta tener los 5 fotogramas.
- Arriba de la torre: el rayo le cae a Kino en las antenas, la estática desaparece, el reloj avanza y es miércoles.

## Mapa (Tiled, `game/assets/level1.tmj`)
- Mismo tileset de 4 casillas: 0 acera, 1 relleno, 2 toldo (se atraviesa desde abajo), 3 cornisa de ladrillo. Se repintan al estilo de los cincuenta.
- Objetos: `spawn`, `coin`, `block`, `enemy`, `frame` (5 fotogramas), `gate` (la pared de estática), `talk` (zonas que disparan un diálogo, propiedad `line`), `npc` (el vendedor, propiedad `line`), `goal` (la punta de la torre).
- El fondo (casas, tiendas, autos redondos, postes) sale de la calle procedural con otro juego de piezas y una semilla fija.

## Llamadas mías (corregibles)
- Sin cuenta regresiva del rayo: la tormenta crece con cada fotograma.
- El vendedor habla en una burbuja que no detiene el juego; Rollo habla en la caja de diálogo, que sí lo detiene.
- El cine, la cartelera, ClaudIA y KIMDb van después, en el acto 1.
