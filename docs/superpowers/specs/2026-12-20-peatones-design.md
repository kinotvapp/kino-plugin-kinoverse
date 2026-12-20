# Peatones del martes — rediseño

## Por qué
Los peatones de la vereda del fondo (nivel 1) se ven genéricos y feos: son un solo muñeco (`walker` en
`game/level-art.mjs`) con 4 paletas, gorra + abrigo + punto de ojo, y un paso de 2 cuadros casi iguales.
Al lado del vendedor, el cartero y la chica de los volantes desentonan. El dueño quiere subir el detalle
al nivel de esos personajes, empezando por los peatones.

## Objetivo
- Cada peatón es una persona distinta, reconocible por su silueta, con un objeto propio.
- Un poco más grandes: de 64×120 a unos **90×150** unidades lógicas (≈28×47 px reales; el cartero es 110×170).
  Siguen leyéndose como gente del fondo.
- Caminata de **4 cuadros** (contacto, paso, contacto, paso) con un leve rebote del cuerpo.
- Cara con el lenguaje de los demás personajes: ojo con brillo, nariz, boca o expresión, sombreado con `volume`.

## Elenco (decisión propia, corregible)
1. Señora del mercado: pañuelo en la cabeza, bolsa de compras con verduras asomando.
2. Abuelo: sombrero, bastón que acompaña el paso, espalda algo encorvada.
3. Canillita: gorra, pila de diarios bajo el brazo.
4. Oficinista: traje, sombrero, maletín.
5. Muchacha: vestido de época con falda amplia, cartera.
6. Señor leyendo el diario mientras camina.

Los 7 peatones de `PEDS` en `main.js` se reparten entre los 6 (uno se repite, lejos del otro).

## No-objetivos
- No tocar NPCs, jugador, Estática ni el resto del arte del nivel.
- Sin comportamientos nuevos (no hablan, no reaccionan); siguen en gris hasta que su tramo se cura.

## Enfoques
- **Una función de pintura por personaje** con `pixel-pen` (como el vendedor/cartero). Elegido: es como está
  hecho todo el arte del juego y da siluetas realmente distintas.
- Cuerpo común + partes intercambiables (cabezas, sombreros, objetos): más combinaciones, pero vuelve al
  aspecto de muñeco repetido que el dueño quiere eliminar. Descartado.
- Sprites PNG dibujados aparte: rompe la convención de arte en código del juego. Descartado.

## Qué cambia
- `game/level-art.mjs`: reemplazar `walker` por 6 pinturas, `PEDS_ART` con 6 × 4 cuadros.
- `game/main.js`: `PEDS` con los 6 tipos; elegir cuadro `% 4` con ritmo ~180 ms; mismo pie de apoyo (`py`).

## Verificación
- Hoja de contacto con `tools/preview-characters.mjs` adaptado, comparada junto a vendedor/cartero.
- Captura en el juego: que no tapen puertas ni carteles de las fachadas al ser más altos.

## Queda al constructor
Colores exactos, poses de cada cuadro y cómo se mueve cada objeto al caminar.
