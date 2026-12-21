# Nivel 1: «Regreso al Martes», diseño (versión 2)

> Documento histórico: el juego actual se describe en `docs/guion-actual.md`.

Sigue el guion (`docs/guion.md`, acto 2). La versión 1 se parecía demasiado a Mario (bloques flotantes, monedas, casillas). En esta, **el pueblo es el nivel**: se sube por los edificios mismos.

## Lo que pidió el dueño (2026-12-18)
- Subirse a los edificios, no a plataformas sueltas.
- Cintas de cine en vez de monedas.
- Plataformas que se mueven, con personalidad.
- Guiños a la película, sin copiarla.

## Por dónde se camina
- **Abajo:** la calle, con los monstruos de estática.
- **En medio:** toldos que rebotan (cada color rebota distinto), balcones y escaleras de incendio, piso a piso.
- **Arriba:** techos, chimeneas, tanques de agua y letreros de neón.
- No hay bloques flotantes ni monedas.

## Lo que se mueve
- **Toldo elástico:** se hunde al caer y lanza a Kino hacia arriba.
- **Persiana enrollable:** sale y entra de la pared, en ciclo.
- **Letrero colgante:** se columpia de su cadena.
- **Canasta del limpiavidrios:** sube y baja por una fachada.
- **Cuerda de ropa:** se hunde bajo su peso.
- **Matera:** cae poco después de pisarla y vuelve a su sitio.
- **Camión de reparto:** recorre la calle y se puede ir encima. Detrás va el tramo en patineta.

## Coleccionables
- **Latas de película** en vez de monedas.
- **5 cintas:** siguen siendo la misión y le devuelven el color al pueblo.

## Guiños (insinuados; nada de nombres, imágenes, música ni frases de la original)
- Un volante de «¡Salva la torre del reloj!».
- El tramo en patineta enganchado al camión.
- Una señal de velocidad «88».
- Las vidas son una foto de Kino que se va borrando.
- El cable del pararrayos va de la torre a un poste.

## Personalidad
- **Vecinos que repiten su martes:** el cartero con la misma carta, el periódico siempre con «MARTES» y el vendedor.
- **Rollo comenta lo que haces:** al caer, cuando te quedas quieto y cuando encuentras algo escondido.

## Cómo está hecho
- **El mapa (Tiled) coloca edificios**, cada uno con `kind` y `seed`. Cada tipo de edificio sabe qué partes suyas se pisan (`parts`). Dibujo y camino son lo mismo.
- **Lo que se mueve** son objetos del mapa con sus propiedades.
- **La simulación es pura** y recibe las partes desde el arte. Se prueba en Node, con un bot que termina el nivel.
