# Kinoverse: guion actual (tal como lo muestra el juego hoy)

Tras aplicar las 46 observaciones (ver el final: «✔ aplicado»). Los números de línea `archivo:línea` de las tablas son de antes de los cambios y pueden haberse movido.

Todo lo que dice el juego, en el orden en que lo encuentra el jugador. Textos en español, tal cual están en el código (el inglés existe para cada línea y solo se cita cuando cambia el sentido). Columnas: quién habla, texto exacto, cuándo sale (corto) y fuente `archivo:línea`.

Archivos: `M` = `game/main.js`, `L` = `game/levels/martes/level.mjs`, `C` = `game/charlas.mjs`, `K` = `game/cartelera.mjs`, `LV` = `game/levels.mjs`.
`[...]` = la línea llega de la IA (ClaudIA) cuando hay plugin; si no, sale la propia que se indica.
Las líneas «de paso» (burbuja, no detienen el juego) se cortan con «…» si pasan del ancho de pantalla (unos 75 caracteres en 16:9 a 36 px); las de caja de diálogo son 2 renglones.

---

## 1. Sofá / cartelera (selector de películas)

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| Rótulo (estante) | TU COLECCIÓN | siempre en el sofá | M:395 |
| Rótulo (póster) | Pasear | sobre el póster que lleva a la calle | M:397 |
| Rótulo (puerta) | SALIR | puerta | M:399 |
| TV canal 1 | ▶  JUGAR | parpadea | M:411 |
| TV canal 1 | Mejor: N latas · m:ss | si hay récord guardado | M:412 |
| TV canal 2 | EL CINE / La cartelera de hoy, con ClaudIA / ▶  ENTRAR | canal 2 | M:414-416 |
| Pie de pantalla | Toca la pantalla del televisor · la perilla cambia de canal | siempre | M:420 |
| Nota | 🔇 Sin sonido / 🔊 Con sonido | tocar perilla 2 | M:439 |
| Nota | Aquí van las películas que ves en Kino | tocar hueco vacío del estante | M:446 |
| Nota | «Título» + comentario de ClaudIA (IA; si no, solo el título) | tocar un DVD del estante | M:446-447 |
| Cartelera | CARTELERA DEL KINOVERSE | selector | M:689 |
| Botón | ◀ Volver al sofá | selector | M:690 |
| Blurb | Un pueblo de los cincuenta atrapado en un martes eterno. | película 1 | LV:13 |
| Blurb | Un crucero que se inclina y un agua que no deja de subir. | película 2 (próx.) | LV:16 |
| Blurb | Selva, cercas apagadas y algo enorme que te persigue. | película 3 (próx.) | LV:19 |
| Blurb | Pasillos a oscuras donde solo se ve lo que tu pantalla ilumina. | película 4 (próx.) | LV:22 |
| Títulos | Regreso al Martes / El Barco Que Sí Flotaba / Parque Colmillo / La Mansión de las Trece Puertas | cartel | LV:12-21 |
| Poder | Te enseñará: Rebobinar / Pausa / Adelantar / Proyector ; «Poder ganado: …» si ya la salvó | bajo el cartel | M:699, LV |
| Estado | Completada ✓  ·  Nota: S · 92/100  ·  Mejor tiempo 5:40 ; Cintas 5/5 · Latas 31/40 | película terminada | M:703, LV:64-69 |
| Estado | Cintas 0/5 · Latas 0 | película sin terminar con registro | LV:69 |
| Botón | ▶  Jugar / ▶  Jugar otra vez / Descargar · N MB / Descargando N % · toca para cancelar / Próximamente | según estado | M:709-712 |
| Cartel | PRÓXIMAMENTE | en películas sin pack | M:664 |

## 2. Calle del cine (ClaudIA, caída de Rollo, elecciones)

Solo la primera vez que se juega la película 1 (`introSeen`).

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| Kino (burbuja) | ¡Noche de cine! Hoy no me la pierdo. | primeros 3,5 s | M:927 |
| Cartel arriba | título, año, ★, director, [«comentario de ClaudIA»] / `…` | al pasar frente a un afiche | M:930-937 |
| Aviso | Toca aquí para saber más | afiche con ficha | M:937 |
| Aviso | Toca aquí para instalar ClaudIA / API KIMDb | falta un plugin | M:939 |
| Ficha | La ficha: «Dirección: », «Sin sinopsis por ahora.», «Tráiler oficial», «Toca para cerrar» | tocar el cartel | M:791-796, K:63 |
| ClaudIA (burbuja) | ClaudIA: ¡Mira la cartelera primero! | llega a la taquilla sin haber visto afiches | M:928 |
| ClaudIA | Bienvenido al Cine Kino. Soy ClaudIA. ¿Ya viste la cartelera? | llega a la taquilla | M:827 |
| ClaudIA | ¿Qué te doy? → elecciones «Recomiéndame una» / «Un boleto, por favor» | tras el saludo (se repite si recomienda) | M:829 |
| ClaudIA [IA] | «Título». frase | si elige «Recomiéndame una» | M:835, K:92-108 |
| ClaudIA (propia) | Todas son buenas. Pero la mejor es la que veas con palomitas. | IA sin respuesta | K:93 |
| ClaudIA (propia) | Hoy todas valen la pena. | falla la petición | M:836 |
| ClaudIA | Aquí tienes. Sala 1. Y oye, si la pantalla se pone gris, no es parte de la película. | «Un boleto, por favor» | M:838 |
| Kino | ¿Cómo que gris? | | M:839 |
| ClaudIA | Nada, nada. ¡Disfruta la función! | | M:840 |
| Rollo | ¡Auch! Cien años de cine y nadie me enseñó a aterrizar. | cae del cielo y Kino se acerca | M:847 |
| Kino | ¡Una cinta que habla! | | M:848 |
| Rollo | Un televisor que camina. Estamos a mano. | | M:849 |
| Rollo | Escucha bien, Kino: has sido elegido. | | M:850 |
| Kino | ¿Yo? Yo solo venía por las palomitas. | | M:851 |
| Rollo | La Estática se está comiendo las películas. Primero los colores, luego las voces y al final nadie las recuerda. | | M:852 |
| La Estática | Shhh. Pronto todo será silencio. | rótulo del hablante: «La Estática» (solo en el cine) | M:853, 804 |
| Rollo | Cada película es un universo, Kino. Y la Estática se los está comiendo uno por uno. | | M:854 |
| Rollo | Solo alguien con pantalla puede entrar a uno. Y solo alguien con antenas puede volver. | | M:855 |
| Kino | ¿Y si me da miedo? | | M:856 |
| Rollo | Perfecto. Los valientes de verdad siempre tienen un poco. | | M:857 |
| Kino (elección) | «...» → ¡Vamos! / ¿Y las palomitas? | | M:858 |
| Rollo | Si salvas el cine, te invito el balde grande. | si elige palomitas | M:859 |
| Rollo | Primera película: «Regreso al Martes». ¡Salta a la pantalla! | cierra la escena | M:860 |

Comentarios de respaldo de ClaudIA sobre afiches (cuando no responde la IA), por turnos (K:24-29): «Esa la vi tres veces. La tercera, despierta.» / «Lleva pañuelos. O palomitas. O las dos.» / «Buena elección. El final no te lo cuento.» / «Dicen que la segunda mitad es mejor. Yo digo que todo.»
Películas inventadas si fallan los plugins (K:20-22): «El Gato Que Sabía Demasiado», «Noche de Palomitas», «Galaxia Lejana, Vecina».

## 3. Inicio del nivel «Regreso al Martes»

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| Rollo | Bienvenido a «Regreso al Martes». El héroe iba a volver a su época, pero la Estática borró el final. | al entrar (también zona x=96) | L:19, M:1110 |
| Kino | ¿Y sin final qué pasa? | | L:20 |
| Rollo | Que el martes no se acaba nunca. Imagínate: ni viernes. | | L:20 |
| Rollo | Aquí se sube por los techos: toldos, balcones, escaleras. Busca las 5 cintas. | | L:21 |
| Rollo (burbuja) | Toca para leer | junto a un afiche de pared | M:1282 |
| Cartel afiche | La película + sinopsis; Dato de cine + pie de foto + [dato de Rollo]; Toca para cerrar | tocar afiche de pared | M:1077-1084, L:110 |

Sinopsis del cartel (L:110): «Un pueblo de los cincuenta quedó atrapado en un martes que no termina: el reloj de la torre se detuvo y el tiempo con él. Dicen que un aprendiz curioso y un viejo relojero intentan darle cuerda para que al fin llegue el miércoles. Pero la Estática se alimenta del final olvidado, y cada rayo de la tormenta es su última oportunidad.»

HUD y avisos fijos: «× vidas», «n/5» cintas, «× latas», tiempo, tres luces de carga; botones «Saltar», pausa; «REBOBINANDO» (M:1256); el botón de rebobinar pasa a «+1» tras la patineta.

## 4. Tramo del pueblo (vecinos, cintas, tarjeta, muro)

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| Vendedor [IA, 3] | (propia, por turnos) ¡Pan fresco del martes! Igual que ayer, que también fue martes. / Hoy hay oferta: dos martes por el precio de uno. | a 300 u del vendedor (x≈900) | C:22, M:1023 |
| Cartero [IA, 2] | (propia) Tengo una carta para usted. La misma de siempre. | cartero (x≈7500) | C:23 |
| Chica del volante [IA, 2] | (propia) ¡Salva la torre del reloj! Ya nadie sabe de qué, pero sálvala. | volantera (x≈63500, junto a la torre) | C:24 |
| Punto de control | ¡Corte! Si te pasa algo, volvemos aquí. | cada checkpoint (4) | L:53 |
| Tarjeta 1.ª cinta | «¡Encontraste una cinta! (1/5)» / «Junta las 5 cintas para abrir el camino a la torre del reloj.» / botón «¡Vamos!» | primera cinta | L:104, LV:73 |
| Rollo | Eso. Mira, volvió el color. Cada cinta le devuelve color al pueblo. | tras cerrar la tarjeta | L:22 |
| Kino | Esto empieza a ser un maratón. | 3.ª cinta | frame3 |
| Rollo | Solo falta una. ¡Sigue la flecha del borde! | 4.ª cinta | L:24 |
| Rollo (burbuja) | Esas latas de película te dan cargas para rebobinar. | 1.ª lata que recoge | `say.reels` |
| Rollo (burbuja) | Una carga más para rebobinar (n). | cada 10 latas, hasta 3 cargas | L:65 |
| Rollo | Los cinco. La Estática ya no puede tapar el camino. | 5.ª cinta | L:25 |
| Rollo | La torre del reloj está al final de la calle. | | L:26 |
| La Estática | Los finales se olvidan. Déjalo todo en gris. | al llegar al muro (x≈66334) | L:27 |
| Rollo (si faltan) | Esta pared solo se abre con las 5 cintas. Tienes N: te faltan M. | tras la línea anterior, con cintas pendientes | L:37 |
| Rollo (si faltan) | Brillan en dorado. Sigue la flecha del borde de la pantalla: te lleva al más cercano. | | L:38 |
| Rollo (burbuja) | ¡La flecha, Kino! | choca de nuevo con el muro (cada 7 s) | L:66 |
| Rollo (burbuja) | ¡Uf! Rebobinado justo a tiempo. | 1.er rebobinado automático | L:63 |
| Rollo (burbuja) | Cuidado con las caídas: una pantalla no rebota. | 1.ª caída mortal cuando ya no quedan cargas | L:64 |
| Rollo (burbuja) | Aquí no rebobino. Cambia una carga por una vida: botón +1. | 1.ª vez que cruza la línea de la patineta con carga | L:57, 134 |
| Rollo (burbuja) | ¡Última vida! Canjea una carga por una vida: botón +1. | con 1 vida, sin rebobinado, con carga | L:58, 135 |
| Cartel flecha | ◀ / ▶ con una cinta | muro cerrado, cinta lejos | M:1273-1279 |

## 5. Patineta y persecución

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| Kino | ¡Una patineta! Agárrate fuerte, Rollo. | sube al camión (x≈10620) | L:28 |
| Rollo | Kino… ¿escuchas ese zumbido? Viene de atrás. | | L:29 |
| Rollo | ¡Es la Estática. ¡Rueda y no pares! | | L:30 |
| Rollo (burbuja) | ¡Otra vez a la patineta! ¡Rápido! | si vuelve a subir tras morir | L:55 |
| Rollo (burbuja) | ¡La Estática nos persigue! Corre y no pares. | arranca el muro | L:59 |
| Rollo (burbuja) | ¡Se acelera! Corre. | primera aceleración | L:60 |
| Rollo (burbuja) | Cuidado, Kino. Si tropiezas, la Estática te alcanza. | primer tropiezo con basurero | L:61 |
| Rollo (burbuja) | La dejamos atrás. Uf. | fin de la persecución (x≈63400) | L:62 |
| Estática (burbuja) | susurro de la IA, o propios: «Shhh… borrando…» / «Shhh… qué final…» / «Shhh… nadie te recordará.» / «Shhh… dicen que tienes virus…» | cada 9-16 s, con un monstruo cerca | C:28, M:1154 |

## 6. El Matón (jefe intermedio, arena x≈63800-65600)

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| El Matón | ¿Y tú qué eres? ¿Un televisor con patas? Este estacionamiento es mío. | Kino entra en la arena; SIEMPRE esta línea fija (la IA solo habla en sus burbujas) | L:81 |
| Kino (elección) | «…» → Vengo por el martes. / Solo voy de paso… / ¿Y tú qué eres, una nube de mal genio? | tras su frase | L:82 |
| El Matón | ¿El martes? El martes se queda gris. Como todo. | respuesta 1 | L:83 |
| El Matón | Nadie pasa. Aquí todo se repite… y tú también, pero en el suelo. | respuesta 2 | L:84 |
| El Matón | ¡¿Nube?! ¡Te voy a dejar sin señal! | respuesta 3 | L:85 |
| Rollo | Cuando embiste no sabe frenar. Salta por encima y deja que choque contra la pared. | siempre, tras la respuesta | L:96 |
| Rollo | Cuando quede sentado y mareado, ¡sáltale en la cabeza! Tres veces. | siempre, tras la respuesta | L:97 |
| Rollo (al paso) | ¡Está mareado! ¡Sáltale en la cabeza! | cada vez que choca contra la pared (y una flecha amarilla le marca la cabeza) | L:say.bossStun |
| El Matón (burbuja) | línea de la IA «matón» o, si no, ¿Otra vez tú? Ven, ven. | tras morir y volver | L:67, 78 |
| El Matón (burbuja) | ¡Eso no me dolió! | 1.er pisotón (quedan 2) | L:68 |
| El Matón (burbuja) | ¡Ahora sí me enojaste! | 2.º pisotón (queda 1) | L:69 |
| El Matón | ¡No… mi martes! ¡Shhh… se me va la señal! | derrotado | L:31 |
| Kino | Uno menos. ¿Hay intermedio? | | bossDown |
| Rollo | ¡Se deshizo en puntitos! Vamos, Kino: la plaza está cerca. | | L:32 |
| Cartel HUD | El Matón + 3 luces de vida | durante la pelea | L:265 |

## 7. Subida a la torre

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| Rollo | ¡El rayo necesita un pararrayos! Algo alto, de metal, con puntas. | pasa x≈67104 (base de la torre) | L:40 |
| Kino | ¿Algo alto, de metal, con puntas? Mis antenas… ¡Ay, no! | | L:40 |
| Rollo | Trepa la torre: techos, franjas de piedra, el alero. ¡Hasta la punta! | | L:41 |
| Rollo | ¡Plano cenital, Kino! La Estática sube desde abajo: no mires atrás. | 1.ª vez que sube el ruido | L:33 |
| Rollo | Si nos alcanza, volvemos al pie de la torre. | | L:34 |
| Rollo (burbuja) | Otra vez. ¡Arriba, arriba! | repite la subida | L:56 |
| Rollo (burbuja) | Nos alcanzó. De vuelta abajo… | la estática lo alcanza | L:56 |

## 8. La Estática (jefa final)

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| La Estática | Subiste hasta aquí… por un final que nadie recuerda. | llega al ala del tejado | L:46 |
| Kino | Yo sí lo recuerdo. Y lo voy a encender. | | L:47 |
| La Estática | Cuando caiga el rayo, me lo trago también. Shhh. | | L:48 |
| Rollo | No la escuches, Kino. El pararrayos. ¡Dale! | luego empieza la pelea | L:49 |
| Rollo (burbuja) | ¡Mareada! ¡Salta encima! | la Estática queda aturdida | L:70 |
| La Estática (burbuja) | Bzzt… ¡Eso zumbó! | cada golpe que no la derrota | `say.finalHit` |
| La Estática (burbuja) | Silencio… por fin… silencio… | derrotada | `say.finalDown` |

Las ondas no tienen texto.

## 9. Final y poder

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| Vendedor | ¿Miércoles? ¡MIÉRCOLES! ¡No preparé nada para el miércoles! | el reloj marca medianoche | L:42 |
| Rollo | Una película salvada. Quedan muchas. | | L:43 |
| Rollo | Kino, el rayo recargó tu control. Ahora rebobinar es tuyo para siempre. | | L:43 |
| Rollo | Rebobinar: retrocedes 3 segundos. Si caes o te golpean, rebobina solo mientras tengas carga. | | L:44 |
| Rollo | Cada 10 latas, una carga más. Ojo: no funciona después de la patineta. | | L:44 |
| Kino | Electrizante. | | L:45 |

## 10. Resultados, game over, vidas extra

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| Pantalla | ¡Lo lograste! | victoria | M:569 |
| Filas | Tiempo / Latas n/N / Cintas n/5 / Monstruos n/N / Caídas / Golpes / Vidas perdidas / Rebobinados / Vidas extra n/N | cuentan una por una | M:549-552 |
| Sello | S, A, B, C o D + «n/100» | al final | M:580-583 |
| Pantalla | ¡Nuevo récord! | si supera su récord | M:584 |
| Botón | Continuar | | M:545 |
| Pantalla | Fin del juego | sin vidas | M:535 |
| Texto | ¡Aún tienes cargas! Cámbialas por vidas y sigue. | bajo el título, solo la primera vez que se ofrece el canje | M:535 |
| Botón | Canjear una carga por una vida (te quedan N) | si tiene cargas | M:531 |
| Botón | Continuar | | M:526 |
| Pausa | Pausa / Continuar / Reiniciar / Volver al sofá / Salir | botón pausa | M:487-491 |
| Cartel | `+1` junto a la foto de Kino | botón de rebobinar tras la patineta | M:255 |

Vidas extra: sin mensaje propio (sonido + estallido).

## 11. Líneas que pueden salir en cualquier momento

| Quién | Texto | Cuándo | Fuente |
|---|---|---|---|
| Rollo [IA, 4] | Datos cortos (≤ 60): «Dato de cine: las primeras películas eran mudas.» / «…el cine mudo tenía música en vivo.» / «…una película son 24 imágenes por segundo.» / «…antes se rodaba en rollos de celuloide.» (turnos; o 4 de la IA) | Kino quieto 7 s | C:29, M:1153 |
| Rollo (cartel) | Datos largos y verificables (`FACTS`), solo en el cartel de un afiche | al leer un afiche | M:1303 |
| Estática [IA, 3 + 1] | los 4 susurros de arriba; el de «virus» se añade siempre a los de la IA | susurro de monstruo cercano | C:28, M:1157 |
| Rollo | ¡Uf! Rebobinado justo a tiempo. / Cuidado con las caídas… (ver 4) | | L:63-64 |
| Rollo | Una carga más para rebobinar (n). | cada 10 latas | L:65 |
| Rollo | ¡Corte! Si te pasa algo, volvemos aquí. | punto de control | L:53 |
| Rollo | Cuidado, Kino. Si tropiezas… | tropiezo | L:61 |
| Vendedor (calle) | ¡Pan fresco del martes! Igual que el de ayer: martes. | ver 4 | C:22 |
| Chica del volante | ¡Salva la torre! Ya nadie sabe de qué, pero sálvala. | ver 4 | C:24 |

### Huevo de pascua: los que piden el código

La primera vez que Kino pasa cerca del chico de la gorra (PED2, el voceador de la calle; a menos de 450 u), salen tres burbujas de paso, en cola: Voceador «¡Extra, extra! ¡Piden el código de Kino!» → Kino «Kino es mío. Los plugins sí son libres.» → Rollo «Y no, no tiene virus. Solo estática.» Código: `drawPeds` anota dónde está (`newsboyX`) y `play.update` lo dispara (`say.newsboy/newsKino/newsRollo`, una vez por partida). Además, un susurro de La Estática: «Shhh… dicen que tienes virus…»

## 12. Líneas generadas (IA)

`loadCharlas` (C:40) hace UNA petición a ClaudIA (plugin `xuper-plugin/kino-plugin-claudia`, puerta `askJson`) mientras carga el nivel, con datos reales de la película homenajeada que le da API KIMDb (`kinotvapp/kino-plugin-imdb-api`, puerta `imdb`). Pide, por rol (máx. 10 palabras, sin emojis ni comillas, sin nombres de la película real): vendedor 3, cartero 2, volantera 2, matón 4, estática 3, rollo 4. Cada respuesta se limpia (70 caracteres), se descarta si nombra personajes de la película original (`FORBIDDEN`, C:33) y se pasa sin repetir lo que el jugador ya oyó (`salta.heard`, hasta 60). Aparte: ClaudIA comenta afiches y recomienda (K:70-109) y comenta DVD del estante (M:447).
Respaldos propios (C:22-29): vendedor 2 líneas, cartero 1, volantera 1, matón 2, estática 4, rollo 4 (ver tablas arriba).

---

## Observaciones

Formato: **qué pasa** (archivo:línea) → _sugerencia_.

### Texto: tono, claridad y coherencia de historia

1. **El poder llega «al final» pero se usa desde el principio.** Rollo explica Rebobinar solo en L:44 y dice «ese rayo te dejó algo», pero `powers: { rewind: true, rewindCharges: 3 }` (M:1103) lo da desde el primer paso, con botón, cargas y «Te rebobiné» (L:63). → _Que Rollo lo presente al inicio («Tu control tiene un botón: rebobinar»), o que el final diga «mejoró tu control»: «Kino, el rayo recargó tu control. Ahora rebobinar es tuyo para siempre.»_ **✔ aplicado:** Final: «Una película salvada. Quedan muchas.» y luego «Kino, el rayo recargó tu control. Ahora rebobinar es tuyo para siempre.»
2. **La explicación del poder es un bloque de 4 frases** (L:44, ≈200 caracteres, 3-4 páginas de caja). → _Partir en dos cajas: «Rebobinar: retrocedes 3 segundos. Si caes o te golpean, rebobina solo mientras tengas carga.» / «Cada 10 latas, una carga más. Ojo: no funciona después de la patineta.»_ **✔ aplicado:** El poder va en dos cajas (retroceso y cargas) más la nota «no funciona después de la patineta».
3. **El jugador que no está en pantalla táctil no sabe qué es «+1»** (L:57, 58): «Toca +1» no vale con teclado/mando (la tecla es X). → _«Aquí no rebobino. Cambia una carga por una vida con el botón de rebobinar.»_ **✔ aplicado:** «Aquí no rebobino. Cambia una carga por una vida: botón +1.» / «¡Última vida! Canjea una carga por una vida: botón +1.»
4. **Falta el aviso al perder todas las vidas** que pidió el jugador: en «Fin del juego» solo aparece el botón largo «Canjear una carga y seguir (te quedan N)» (M:531), sin explicación la primera vez. → _Una línea de Rollo bajo el título la primera vez: «¡Aún tienes cargas! Cámbialas por vidas y sigue.»_ **✔ aplicado:** Bajo «Fin del juego», la primera vez: «¡Aún tienes cargas! Cámbialas por vidas y sigue.»
5. **Triple repetición de «5 cintas»**: intro (L:21), tarjeta (L:104) y frame1 (L:23) dicen lo mismo en 30 s. → _Quitar «Lleva la cuenta arriba… 5 cintas» de frame1 y dejar solo «¡Eso! Mira, volvió el color. Cada cinta le devuelve color al pueblo.»_ **✔ aplicado:** «Eso. Mira, volvió el color. Cada cinta le devuelve color al pueblo.»
6. **frame4 «Falta uno. Está arriba. Siempre está arriba.»** (L:24) es falso casi siempre: la cinta que falta puede estar en cualquier sitio. → _«Solo falta una. ¡Sigue la flecha del borde!»_ **✔ aplicado:** «Solo falta una. ¡Sigue la flecha del borde!»
7. **«Aquí se sube por los edificios…»** (L:21) es una frase larga de manual que suena a Rollo explicando el tutorial. → _«Aquí se sube por los techos: toldos, balcones, escaleras. Busca las 5 cintas.»_ **✔ aplicado:** «Aquí se sube por los techos: toldos, balcones, escaleras. Busca las 5 cintas.»
8. **El Matón: su frase de apertura es la de la IA, no la escrita** (L:81). `voices.maton()` siempre devuelve algo (C:27), así que «¿Y tú qué eres? ¿Un televisor con patas? Este estacionamiento es mío.» nunca sale. Peor: con IA, una línea cualquiera (p. ej. «Hoy hay oferta…») abre el duelo y las respuestas de Kino no encajan. → _Fijar la línea de apertura (que menciona el «estacionamiento» y la «tele con patas»), y dejar la IA solo para las burbujas de durante la pelea._ **✔ aplicado:** La apertura del Matón es siempre la fija; la IA solo habla en su burbuja de «otra vez».
9. **Muerte del Matón fuera de personaje** (L:31): «Está bien… el martes tampoco era tan bonito» lo vuelve filosófico; en `guion.md` era «¡Esto no se queda así!». → _«¡No… mi martes! ¡Shhh… se me va la señal!»_ **✔ aplicado:** «¡No… mi martes! ¡Shhh… se me va la señal!»
10. **Rollo celebra a un enemigo «deshecho en puntitos»** (L:32) y luego «la plaza está cerca», dos ideas pegadas. → _«¡Se deshizo en puntitos! Vamos, Kino: la plaza está cerca.»_ **✔ aplicado:** «¡Se deshizo en puntitos! Vamos, Kino: la plaza está cerca.»
11. **El Matón dice «mando yo» pero Kino responde «Vengo por el martes»**: solo tiene sentido si la apertura es la fija (obs. 8). La opción 2 «Solo voy de paso…» recibe «Nadie pasa… te vas a repetir en el suelo», que se entiende mal («repetir en el suelo»). → _«Nadie pasa. Aquí todo se repite… y tú también, pero en el suelo.»_ **✔ aplicado:** «Nadie pasa. Aquí todo se repite… y tú también, pero en el suelo.»
12. **La Estática en la calle del cine tiene nombre «¿La Estática?»** (M:804) y repite la línea de respaldo de los susurros «Shhh. Pronto todo será silencio.» (C:28). Esa frase aparece luego **como susurro de enemigos en cualquier momento**, lo que la deja sin efecto dramático. → _Dejar la del cine como única; susurros: «Shhh… borrando…» / «Shhh… qué final…»_ **✔ aplicado:** Susurros: «Shhh… borrando…» / «Shhh… qué final…» / «Shhh… nadie te recordará.»; la frase del cine solo en el cine.
13. **«Los finales se olvidan. Déjalo en gris.»** (L:27) la dice la Estática a Kino pero habla de «lo» sin referente. → _«Los finales se olvidan. Déjalo todo en gris.»_ **✔ aplicado:** «Los finales se olvidan. Déjalo todo en gris.»
14. **Mismo objetivo explicado tres veces para la torre**: gateOpen (L:26), tower (L:40) y climb (L:33-34) repiten «pararrayos», «subir». → _Quitar de gateOpen la mención del pararrayos: «¡Los cinco! La torre está al final de la calle.»_ **✔ aplicado:** «Los cinco. La Estática ya no puede tapar el camino.» / «La torre del reloj está al final de la calle.»
15. **«Ay, no.»** de Kino (L:40) es plana y no se entiende por qué reacciona (no hay mención de que él es el pararrayos). → _«¿Algo alto, de metal, con puntas? Mis antenas… ¡Ay, no!»_ **✔ aplicado:** «¿Algo alto, de metal, con puntas? Mis antenas… ¡Ay, no!»
16. **El «Dato de cine» de Rollo** (C:29) afirma que «los primeros rayos se pintaban a mano»: dudoso y se repite si no hay IA (una sola línea de respaldo, sale cada 7 s de quietud). → _Varias frases verificables: «Dato de cine: las primeras películas no tenían sonido, solo música en vivo.»_ **✔ aplicado:** Cuatro datos cortos verificables (mudas, música en vivo, 24 imágenes por segundo, celuloide).
17. **Rollo cambia de tema sin transición al final** (L:43-45): «ese rayo te dejó algo» → explicación → «Una película salvada. Quedan muchas.» → _Poner el cierre antes: «Una película salvada. Quedan muchas.» y luego el poder._ **✔ aplicado:** Cierre antes del poder (ver 1).
18. **El Vendedor dice «No preparé nada para el miércoles»** (L:42): buen chiste, pero habla solo y sin contexto (no se ve en pantalla en ese momento). → _Mantener, añadir la señal visual o la burbuja con su nombre._ **✔ aplicado:** Ya sale con el rótulo «Vendedor» en la caja; sin cambios de texto.
19. **Kino habla poco y sus réplicas son planas**: «Ay, no.», «¿Y sin final qué pasa?», «Electrizante.» (L:20, 40, 45). Sin humor propio durante el nivel. → _Añadir 1-2 réplicas: al recoger la 3.ª cinta «Esto empieza a ser un maratón.»_ **✔ aplicado:** Kino: «Esto empieza a ser un maratón.» (3.ª cinta) y «Uno menos. ¿Hay intermedio?» (tras el Matón).
20. **Voz de Rollo inconsistente**: dramático y cinéfilo en el cine («cien años de cine», M:847) y práctico/instructor en el nivel («Trepa la torre: los techos de abajo, las franjas de piedra, el alero», L:41). → _Dar más giros de cine: «¡Plano cenital, Kino! ¡Sube!»_ **✔ aplicado:** «¡Plano cenital, Kino! La Estática sube desde abajo: no mires atrás.»
21. **Muchas exclamaciones**: casi toda línea de Rollo en L:25-45 tiene «¡…!» (más de 20 en el nivel). → _Bajar el volumen en la mitad (frame1, bossDown, climb)._ **✔ aplicado:** Bajadas las exclamaciones en frame1, frame4, gateOpen, skate, climb, tower, bubbles de persecución y poder.

### Consistencia de términos

22. **«cintas» vs «fotogramas»**: el juego ya dice «cintas» (L:21, LV:69, M:550); `docs/guion.md`, `docs/mecanicas.md` y `docs/nivel-martes.md` siguen diciendo «fotogramas». El código usa `frame` en todo; hay una línea en main.js:1020 con comentario. → _Actualizar docs._ **✔ aplicado:** Los tres docs marcados como históricos y «fotogramas» → «cintas».
23. **«latas» (carretes) nunca se presenta** en diálogo: aparece en el HUD (icono), resultados «Latas» (M:549), selector y L:44 «Cada 10 latas», más «Mejor: N latas» (M:412). Con «cintas» ya para las cintas VHS, «latas/cintas» confunde. → _Una línea de Rollo la primera vez: «Esas latas de película dan cargas de rebobinado.»_ **✔ aplicado:** Rollo: «Esas latas de película te dan cargas para rebobinar.» (1.ª lata).
24. **«patineta» vs «patinete»**: el juego usa «patineta» en todo lugar (L:28, 55; C:13); `guion.md` y mecánicas usan «patineta» y «tabla». Sin «patinete». OK, solo cuidar el inglés (skateboard/board).
25. **«la estática» minúscula vs «la Estática»**: chase/tropiezo/trepa usan minúscula (L:33, 59, 61) pero el personaje es «La Estática» (L:30). Aquí hay dos sentidos: el muro (ruido) y la villana. → _Decidir: «¡La Estática nos persigue!» (siempre mayúscula si es ella)._ **✔ aplicado:** «La Estática» con mayúscula cuando es ella (persecución, tropiezo, trepa).
26. **«Rebobinar» (verbo/poder) vs «rebobina solo»**, y «carga» vs «vida»: en L:57 «cada carga vale una vida» vs «Canjear una carga y seguir» (M:531) vs «Rebobinados» (M:552). Coherente pero mezcla «carga», «canjear» y «+1». → _Unificar: «canjear carga por vida»._ **✔ aplicado:** Unificado: «canjear una carga por una vida» (botón y burbujas).
27. **Hablante del Matón: «El Matón»** (L:11) vs «Matón de Estática» en docs; en inglés «The Bully»; la IA lo pide «matón grande hecho de estática» (C:15). OK, solo docs.
28. **Nombres de rol sin personaje**: `lalo` y `profe` se piden a la IA (C:13-14, OWN C:25-26) y se envían en la petición, pero **no existen en el mapa ni se usan** (`voices.lalo/profe` sin referencia). Tampoco existen Teleauto, Profe Chispas, Lalo ni el cartero con cartas (guion.md). → _Quitar de ROLES para ahorrar tokens, o escribir el nivel._ **✔ aplicado:** `lalo` y `profe` fuera de ROLES y OWN.
29. **Rollo «te rebobiné»** (L:63) vs poder de Kino («tu control», L:43): ¿quién rebobina? → _«¡Uf! Rebobinado justo a tiempo.»_ **✔ aplicado:** «¡Uf! Rebobinado justo a tiempo.»

### Variedades del español y estilo

30. **Mezcla de variedades**: «palomitas» (España/México) junto a «balde grande» (Colombia, M:859), «audífonos» y «volantes» (LatAm), «Aquí tienes. Sala 1.» (neutro), «oye» (M:838). No hay `vosotros`, `coger` ni `vale` en el juego. → _Elegir español neutro latinoamericano: «cubeta/balde» ya es LatAm; cambiar «palomitas» por «crispetas» solo si se quiere regional._
31. **Tuteo vs usted**: el cartero usa «usted» (C:23) y los demás «tú». Es intencional y cómico; documentarlo.
32. **«Imagínate: ni viernes.»** (L:20) con «Imagínate» (tú, LatAm, correcto); sin acento incorrecto. Revisados acentos y signos: no se hallaron «¿¡» ausentes en los textos del juego. Línea M:858 usa «...» (tres puntos ASCII) mientras el resto usa «…» (L:82): unificar. **✔ aplicado:** «...» → «…» en la elección del cine.
33. **Pie de pantalla M:420 largo** (≈64 caracteres, 24 px): cabe. OK.

### Longitud de burbujas (límite práctico ≈ 75 caracteres; avisar > 60)

34. Burbujas de nivel todas ≤ 53 caracteres (L:53-70), excepto las de IA: el Vendedor propio mide 63 (C:22), la volantera 62 (C:24), el dato de Rollo 88 (C:29). **El dato de Rollo (88) se corta con «…»** en pantallas de 16:9 (M:735). Las líneas de la IA (hasta 130 caracteres, `safeLine` C:34, cuando se piden «máx. 16 palabras») se cortarán a menudo. → _Bajar `max` de `safeLine` a 70 para roles que van en burbuja (todos menos Rollo en cartel) y pedir 10 palabras._ **✔ aplicado:** `safeLine` máx. 70; se pide a la IA ≤ 10 palabras; vendedor y volantera acortados a ≤ 60.
35. Para leer en el cartel (afiche) el dato de Rollo no se corta; la misma línea de 88 caracteres sí sale como burbuja de inactividad. → _Usar dos conjuntos: corto (burbuja) y largo (cartel)._ **✔ aplicado:** Burbujas con datos cortos; el cartel usa `FACTS` (largos).

### Líneas que nunca salen o se repiten

36. La apertura del Matón (L:81) nunca sale (obs. 8).  **✔ aplicado:** Resuelto con 8.
37. `bossHit` con hp 0 pasa `""` (L:157): no se muestra. Correcto, pero deja al Matón callado en el golpe de gracia: la línea de derrota (L:31) es la única.  **✔ aplicado:** El golpe de gracia ya no queda mudo: sale la línea de derrota del Matón (9) y, en la Estática, `say.finalDown`.
38. **«Falta 1 cinta» y `gateShut`** dicen casi lo mismo seguidos (L:37, 66) cuando el jugador choca dos veces. → _Quitar la burbuja o cambiarla: «¡La flecha, Kino!»_ **✔ aplicado:** Burbuja → «¡La flecha, Kino!»
39. El susurro de monstruo «Shhh. Pronto todo será silencio.» (C:28) es igual a la línea del cine (M:853) y la del muro de la Estática; tres usos de la misma idea.  **✔ aplicado:** Resuelto con 12.
40. «¡Cuidado con las caídas: una pantalla no rebota!» (L:64) depende de `!sim.rewind.enabled`: con rewind siempre habilitado (M:1103) **nunca sale**. → _Quitarla o activarla cuando no queden cargas._ **✔ aplicado:** La burbuja de caídas sale cuando no quedan cargas.
41. «Aquí no rebobino…» y «¡Última vida!…» (L:134-135): salen solo si `S.rollo`; la segunda con `sim.lives === 1`. Bien. Pero si no hay cargas **no hay ninguna pista** de que existe el canje (ver obs. 4). **✔ aplicado:** Resuelto con 4 y 3.
42. La tarjeta de la primera cinta cita «5 cintas»; si cambia `total` en otro nivel se actualiza, pero la tarjeta fija «(1/5)» sale en inglés/español OK.

### Tono familiar

43. «¡¿Nube?! ¡Te voy a dejar sin señal!», «te vas a repetir en el suelo» y «Que el martes no se acaba nunca. Imagínate: ni viernes.»: apropiados. «Déjalo en gris» y «me lo trago también» de la Estática son oscuros pero suaves. Sin contenido inadecuado. «Matón» y «te vas a repetir en el suelo» rozan amenaza física; atenuar la 2.ª respuesta (obs. 11). **✔ aplicado:** Respuesta 2 del Matón atenuada (11).
44. El susurro «Shhh» es el recurso de miedo del juego: suficiente, no abusar. **✔ aplicado:** Sin cambios; ahora los susurros son variados.

### Documentación vieja (no es texto del juego, pero confunde)

45. `docs/guion.md` describe un nivel distinto al actual: Profe Chispas, Lalo, Teleauto, camión de la leche, 3 cartas del cartero, «88», fotogramas, tres fases de la Estática, final con ClaudIA y «Electrizante» repetido, elecciones «¿De qué trata esta?». Nada de eso está en el juego hoy. → _Marcar `guion.md` como histórico o reescribirlo con este documento._ **✔ aplicado:** `guion.md` marcado como histórico.
46. El guion viejo dice que la Estática dice «Shhh. Pronto todo será silencio.» dentro del cine y aquí lo dice el hablante «¿La Estática?». Coincide; solo difiere el rótulo. **✔ aplicado:** Rótulo del cine: «La Estática».

Sin cambios por decisión: 24, 27, 30 («palomitas» y «balde» se dejan), 31, 33, 42.
