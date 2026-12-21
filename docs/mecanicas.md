# Kinoverse: mecánicas y poderes

> Documento histórico: el juego actual se describe en `docs/guion-actual.md`.

Documento vivo: qué sabe hacer Kino, qué aprende en cada película y qué piezas tiene cada nivel. Se actualiza a medida que se diseña.

## La idea
*Kinoverse* es Kino en el multiverso de las películas: cada película es un universo con sus propias reglas, su ambiente y su forma de verse.

Kino es un televisor. Cada película que salva le enseña un **poder de televisor**: un botón del control remoto. Eso explica por qué solo alguien con pantalla puede entrar a una película.

## Controles (celular)
- Izquierda, derecha y **Saltar**.
- Si mantiene la misma dirección más de 2 segundos, **corre solo**.
- Cuando aprende un poder, aparece **un segundo botón** con el ícono del control remoto. Si tiene varios, ese botón cambia de poder; nunca hay más de dos botones de acción.

## Lo básico (desde el principio)
- Caminar, correr solo y saltar más alto si mantiene el botón.
- Pisar a los monstruos de estática.
- Rebotar en los toldos: cada color rebota distinto.
- Subirse a lo que se mueve: canastas, letreros que se columpian, persianas, cuerdas de ropa, materas que caen y el camión.
- Patinar enganchado a un vehículo.
- Recoger latas de película y las 5 cintas de cada película.

## Poderes por película

| # | Película | Poder | Qué hace | Estado |
|---|---|---|---|---|
| 1 | Regreso al Martes (tiempo) | **Rebobinar** ⏪ | Retrocede 3 s. Si lo golpean o cae y tiene carga, rebobina solo en vez de perder una vida. 3 cargas; cada 10 latas, +1. | **En construcción** |
| 2 | El Barco Que Sí Flotaba (agua) | **Pausa** ⏸ | Congela por 2 s lo que se mueve: el agua que sube, los muebles que se deslizan, los enemigos. | Idea |
| 3 | Parque Colmillo (persecución) | **Adelantar** ⏩ | Impulso rápido: escapar de los dinosaurios y cruzar huecos largos. | Idea |
| 4 | La Mansión de las Trece Puertas (oscuridad) | **Proyector** 💡 | Su pantalla ilumina: revela plataformas escondidas y espanta a los fantasmas de estática. | Idea |
| 5 | (por definir) | **Zapping** 📺 | Teletransporte corto a través de paredes delgadas, como cambiar de canal. | Idea |

### Reglas para los poderes
- **Se gana al final de su película**, en el momento culminante de la historia (en la 1, el rayo en las antenas).
- **Abre caminos en las películas anteriores:** latas o cintas extra que solo se alcanzan con un poder posterior. Así vale la pena volver a jugarlas.
- **Cada película se diseña para su poder:** el poder que se gana se presenta en el nivel siguiente y ese nivel lo pone a prueba.

## Piezas por película

### 1. Regreso al Martes
- **Duración:** unos 12 minutos la primera vez, en 5 tramos con puntos de control: la calle, los techos, la persecución, el jefe intermedio y la plaza con la torre.
- **Ambiente:** pueblo de los cincuenta, de noche y con tormenta. Gris hasta recuperar las cintas. Luces de noche y humo.
- **Se trepan:** toldos que rebotan, balcones, escaleras de incendio, techos, chimeneas, tanques y neones.
- **Se mueven:** canasta del limpiavidrios, letrero colgante, persiana, cuerda de ropa, matera que cae y camión de reparto con patineta.
- **Enemigos:** monstruos de estática.
- **Jefe intermedio, el Matón de Estática:** embiste por el estacionamiento del diner. Se le pisa 3 veces (haciéndolo chocar contra el camión o cayéndole desde un toldo) y cada vez va más rápido.
- **Jefa final, la Estática,** en la torre: (1) ondas de interferencia que se saltan, (2) borra las plataformas pisadas, (3) atraer 3 rayos con las antenas. El tercero enciende el Teleauto y da **Rebobinar**.
- **Encargo:** las 3 cartas del cartero en los techos, que dan una cinta.
- **Personajes (homenajes de espíritu, no copias):** el Profe Chispas (inventor), Lalo (chico de patineta), el Teleauto (televisor gigante con ruedas), el vendedor, el cartero y la chica del volante.
- **Guiños:** torre del reloj, volante de «¡Salva la torre del reloj!», señal «88», patineta tras el camión, foto que se borra (las vidas), cable del pararrayos hasta el Teleauto.
- **Después:** interiores (diner con rocola, barbería, ferretería), escenas eliminadas que solo se alcanzan con poderes posteriores, y medallas (todas las latas, sin rebobinar, contra reloj, todos los secretos).

### Regla de los homenajes
Se usan arquetipos y situaciones, nunca nombres, caras, ropa característica, vehículos, logos, música ni frases de la película original: el juego se publica en la tienda de Kino.

### 2. El Barco Que Sí Flotaba (idea)
- Un barco que se inclina: el suelo cambia de ángulo y los muebles se deslizan.
- El agua sube por los pisos: hay que trepar antes de que llegue (**Pausa** la detiene un momento).
- La orquesta que nunca deja de tocar marca el ritmo de las plataformas.

### 3. Parque Colmillo (idea)
- Persecución: un dinosaurio grande empuja la pantalla hacia adelante (**Adelantar** para escapar).
- Selva, cercas eléctricas apagadas, lianas y un jeep.

### 4. La Mansión de las Trece Puertas (idea)
- Oscuridad: solo se ve lo que ilumina **Proyector**.
- Retratos que miran, puertas que engañan y un mayordomo amable de más.

## La IA en los diálogos
- **La historia es fija y escrita:** la IA no cambia la trama.
- **ClaudIA pone la sal:** lo que dicen los vecinos al pasar, las burlas del Matón, los susurros de la Estática y las curiosidades de cine de Rollo.
- **Se pide todo en una sola petición al empezar el nivel,** mientras Kino camina, así que cuando llega ya están listas.
- **API KIMDb aporta datos reales** de la película homenajeada para las curiosidades.
- **Si ClaudIA no responde,** se usan nuestras frases.
- **Nunca nombres de la película original:** se le pide a la IA y además el juego descarta cualquier frase que los traiga.

## Cada jugador vive su propia partida
- **La cartelera es la de hoy:** cambia con el día.
- **ClaudIA escribe frases nuevas cada partida,** y el juego recuerda lo que ya escuchaste para que no se repita.
- **Gustos:** con el permiso de biblioteca, ClaudIA recomienda según lo que la persona ve en Kino. Kino solo lo entrega en el momento en que la persona toca algo, y nunca títulos para adultos ni datos de otros perfiles.
- **Carteles de la película homenajeada:** fotos distintas de las galerías de KIMDb (respaldo: TMDB), descargadas al ancho exacto en que se ven, con su descripción para «Leer».
- **Variación del nivel (por hacer):** cartas del cartero en lugares distintos, clima (lluvia, neblina, tormenta seca), fondo del pueblo y carteles distintos en cada partida.
- **Memoria (por hacer):** Rollo recuerda lo que hiciste, por ejemplo el hueco donde caíste tres veces.

## Lo que se usa de Kino
- **ClaudIA** (plugin `xuper-plugin/kino-plugin-claudia`): la cartelera del día, sus comentarios y sus recomendaciones en la taquilla.
- **API KIMDb** (plugin `kinotvapp/kino-plugin-imdb-api`): las fichas de las películas de la cartelera.
- Los dos van en `bundles` y `consumes` del juego.
