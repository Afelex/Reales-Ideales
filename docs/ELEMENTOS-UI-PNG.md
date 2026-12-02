# Reales Ideales — Encargo: convertir los elementos CSS de la sala en imágenes PNG

La sala de espera de combate funciona, pero sus marcos, botones, placas y paneles están dibujados con CSS (degradados y sombras). El objetivo es sustituirlos por **imágenes PNG transparentes de plastilina**, con la misma calidad y coherencia que los 16 personajes oficiales, para acercar la sala al diseño aprobado.

Este documento es el encargo para el asistente que genera las imágenes (ChatGPT). La integración en el código la hará después otro asistente; por eso cada pieza indica su uso y cómo se estira.

## Enlaces

- Diseño aprobado (objetivo visual): https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/docs/referencias/sala-de-espera-aprobada.webp
- Comparación referencia / estado actual: https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/docs/capturas/comparacion-referencia-412x915.webp
- Personajes oficiales (estilo de plastilina a igualar), por ejemplo: https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/assets/sala/personajes/idealista-llama.webp y https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/assets/sala/personajes/realista-cuy.webp
- **Aspecto actual de cada elemento** (captura a 3×): `https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/docs/referencias/ui/actual/<archivo>.webp`
- **Recortes del diseño aprobado**: `https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/docs/referencias/ui/diseno/<archivo>.webp`
  - `placa-jugador`, `marco-personaje-y-personaje`, `bloque-estado`, `emblema-1vs1`, `placa-y-bloque-rival`, `marco-mapa`, `panel-modos`, `fila-botones`, `marco-chat`, `barra-grado`
- Lista general de mejoras: https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/docs/MEJORAS-SALA.md

En cada pieza se indica qué captura actual («Actual») y qué recorte del diseño («Diseño») tomar como referencia. **Manda el diseño aprobado; la captura actual solo indica forma, función y proporciones.**

---

## Estado

- **Fase A: entregada e integrada** (UI-01 a UI-10). Las piezas están en `assets/sala/ui/` convertidas a WebP; los PNG originales sumaban 964 KB y los WebP pesan 189 KB.
  - Resultado: https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/docs/capturas/sala-ia-390x844-fase-a.webp
  - El personaje se muestra grande, de cintura para arriba, sobresaliendo del marco y cortado en el borde inferior de la abertura, como en el diseño.
- **Para las fases siguientes:**
  - Mantener el nivel de los bloques de estado y del emblema «1 VS 1», que son las piezas más logradas.
  - En los marcos y paneles grandes, buscar un **borde más grueso y redondeado** (un «tubo» de plastilina con brillo, como el marco azul del diseño) en lugar de dos líneas finas. Si una pieza se rehace, conservar exactamente el mismo lienzo y la misma abertura.
- **Fases B, C y D:** pendientes.

## 1. Reglas comunes para todas las piezas

1. **Estilo:** plastilina artesanal en 3D suave, como los personajes oficiales: bordes redondeados y gruesos, relieve, brillo cálido arriba y sombra suave abajo, textura de modelado visible. Ornamentos dorados. Inspiración andina (grecas escalonadas, tejidos).
2. **Colores de bando:**
   - Idealistas: azul rey a azul marino, con dorado.
   - Realistas: rojo a granate, con dorado.
   - Neutro: beige piedra o arena.
3. **Sin texto, números ni letras** dentro de las imágenes (el juego los escribe encima). Única excepción: el emblema **UI-10 «1 VS 1»**.
4. **Sin iconos ni elementos de Gunbound.**
5. **Formato de entrega:** PNG con **fondo transparente real** (canal alfa). Nada de cuadros grises dibujados para simular la transparencia ni de halos blancos en el contorno. Recórtalo sin márgenes sobrantes salvo que la pieza indique un lienzo fijo.
6. **Tamaño:** el indicado en cada pieza; ya está a 3× para pantallas de móvil nítidas. Respeta exactamente el tamaño del lienzo.
7. **Sombras:** solo la sombra suave pegada a la pieza, dentro del lienzo. Sin sombras proyectadas largas.
8. **Nombres de archivo:** exactamente los indicados, en minúsculas, sin tildes ni espacios. Todos van a la carpeta `assets/sala/ui/`.
9. **Entrega:** en tandas por fase. Al final de cada fase, un **ZIP** con los PNG y una **lámina de revisión** que muestre todas las piezas de la fase sobre un fondo claro y sobre uno oscuro.

## 2. Piezas que se estiran («9 partes»)

Muchas piezas cambian de ancho o de alto según la pantalla: botones, placas, paneles y barras. Esas piezas se dibujan en formato **«9 partes»**:

```
┌────┬───────────────┬────┐
│ E  │   borde sup.  │ E  │   E = esquinas: NO se deforman.
├────┼───────────────┼────┤
│ b. │               │ b. │   Bordes: se estiran solo a lo largo.
│izq.│    centro     │der.│   Deben ser UNIFORMES (iguales en todo su largo).
├────┼───────────────┼────┤
│ E  │   borde inf.  │ E  │   Centro: se estira en ambas direcciones; color o textura uniforme.
└────┴───────────────┴────┘
```

- La columna **«Márgenes 9 partes»** indica cuántos píxeles mide cada esquina (arriba, derecha, abajo, izquierda). Todo adorno especial (flores, grecas, remaches) debe quedar **dentro de las esquinas**. Las franjas intermedias y el centro deben repetirse sin variaciones, o la pieza se verá deformada al estirarse.
- Si una pieza estirable lleva un adorno central, como el rombo del cordón tejido, entrégalo **aparte**, como pieza fija.

---

## 3. Lista de piezas

Columnas:
- **Fase:** orden de entrega (A primero).
- **Tipo:** **Fija** (se muestra con su proporción) o **9 partes**.
- **Lienzo:** ancho × alto en píxeles.

### Fase A — Participantes y estado (lo más visible)

| ID | Archivo | Qué es | Tipo | Lienzo | Márgenes 9 partes | Actual | Diseño |
|---|---|---|---|---|---|---|---|
| UI-01 | `marco-personaje-idealista.png` | Marco **hexagonal alargado** azul con borde dorado grueso, **interior transparente** (detrás irá la escena de tormenta y delante el personaje) | Fija (3:1) | 1200 × 400 | — | `01-marco-personaje-idealista` | `marco-personaje-y-personaje` |
| UI-02 | `marco-personaje-realista.png` | Igual que UI-01, en **rojo** con dorado | Fija (3:1) | 1200 × 400 | — | `02-marco-personaje-realista` | `placa-y-bloque-rival` |
| UI-03 | `marco-personaje-vacio.png` | Igual, en **piedra beige** (plaza libre o bando sin decidir) | Fija (3:1) | 1200 × 400 | — | `03-marco-personaje-vacio` | — |
| UI-04 | `estado-preparando.png` | Bloque en forma de **flecha** que apunta a la **derecha**, naranja con borde dorado y **dos galones claros (»)** en la mitad superior; mitad inferior lisa para el texto. **Sin el «100 %» del diseño** | Fija | 360 × 340 | — | `04-estado-preparando` | `bloque-estado` |
| UI-05 | `estado-listo.png` | Igual que UI-04, en **verde** | Fija | 360 × 340 | — | `05-estado-listo` | `bloque-estado` |
| UI-06 | `estado-vacio.png` | Igual que UI-04, en **gris piedra** (plaza libre o desconectado) | Fija | 360 × 340 | — | `06-estado-vacio` | `bloque-estado` |
| UI-07 | `placa-jugador.png` | **Placa** de terracota o naranja con borde dorado, donde van insignia, nombre, grado y barra de experiencia | 9 partes | 600 × 190 | 50 / 50 / 50 / 50 | `07-placa-jugador` | `placa-jugador` |
| UI-08 | `sello-nivel.png` | Pastilla **azul marino** con borde dorado para «Nvl. 12» | 9 partes | 180 × 60 | 28 / 28 / 28 / 28 | `08-sello-nivel` | `placa-jugador` |
| UI-09a | `xp-carril.png` | Carril oscuro (marrón chocolate) con borde dorado fino de la **barra de experiencia** | 9 partes | 420 × 54 | 26 / 26 / 26 / 26 | `09-barra-experiencia` | `placa-jugador` |
| UI-09b | `xp-relleno.png` | **Relleno dorado** brillante de la barra (sin borde exterior; va dentro del carril) | 9 partes | 420 × 42 | 20 / 20 / 20 / 20 | `09-barra-experiencia` | `placa-jugador` |
| UI-10 | `emblema-1vs1.png` | Emblema **«1 VS 1»**: «1» blancos con contorno azul marino, «VS» naranja o rojo, rayos dorados a ambos lados (única pieza con texto) | Fija | 720 × 270 | — | `10-emblema-1vs1` | `emblema-1vs1` |

Notas de la fase A:
- En UI-01, UI-02 y UI-03 el grosor del borde debe ser de unos 40–50 px en el lienzo de 1200 px. Las puntas izquierda y derecha del hexágono ocupan cada una unos 150 px de ancho.
- El rival usa los mismos marcos y bloques en **espejo**: el juego los voltea, no hace falta dibujarlos dos veces.

### Fase B — Botones de acción

| ID | Archivo | Qué es | Tipo | Lienzo | Márgenes 9 partes | Actual | Diseño |
|---|---|---|---|---|---|---|---|
| UI-11 | `boton-azul.png` | Botón redondeado **azul** de plastilina, borde inferior más oscuro (efecto pulsable) y brillo arriba | 9 partes | 480 × 170 | 60 / 60 / 70 / 60 | `11-boton-azul-cambiar-personaje` | `fila-botones` |
| UI-12 | `boton-morado.png` | Igual, **morado** | 9 partes | 480 × 170 | 60 / 60 / 70 / 60 | `12-boton-morado-especial` | `fila-botones` |
| UI-13 | `boton-amarillo.png` | Igual, **amarillo dorado** (Empezar) | 9 partes | 480 × 170 | 60 / 60 / 70 / 60 | `13-boton-amarillo-empezar` | `fila-botones` |
| UI-14 | `boton-verde.png` | Igual, **verde** (¡Listo!) | 9 partes | 480 × 170 | 60 / 60 / 70 / 60 | `14-boton-verde-listo` | — |
| UI-15 | `boton-vamos.png` | Botón grande tipo **píldora**: degradado amarillo, naranja y rojo, borde granate grueso y aro dorado. Es el botón más llamativo de la sala | 9 partes | 720 × 190 | 80 / 95 / 80 / 95 | `15-boton-vamos` | — |
| UI-16 | `icono-cambiar-personaje.png` | Icono: silueta de personaje con **dos flechas circulares** doradas | Fija | 144 × 144 | — | `11-boton-azul-cambiar-personaje` | `fila-botones` |
| UI-17 | `boton-salir.png` | **Escudo** azul con borde dorado y **flecha de regreso** dorada (botón completo) | Fija | 150 × 160 | — | `29-boton-salir` | `barra-grado` (la pieza central) |

### Fase C — Mapa y modos de juego

| ID | Archivo | Qué es | Tipo | Lienzo | Márgenes 9 partes | Actual | Diseño |
|---|---|---|---|---|---|---|---|
| UI-18 | `marco-mapa.png` | **Marco de piedra** beige claro, con relieve y borde redondeado, **interior transparente** (dentro va el paisaje) | 9 partes | 1200 × 300 | 60 / 60 / 60 / 60 | `16-marco-mapa` | `marco-mapa` |
| UI-19 | `cinta-mapa.png` | **Cinta o placa azul** con borde dorado donde va «Montañas del Duelo» | 9 partes | 640 × 130 | 50 / 60 / 50 / 60 | `17-cinta-nombre-mapa` | `marco-mapa` |
| UI-20 | `estandarte-idealista.png` | Estandarte colgante **azul** con **flor de lis** dorada y astil con remate dorado | Fija | 150 × 300 | — | `16-marco-mapa` | `marco-mapa` |
| UI-21 | `estandarte-realista.png` | Igual, **rojo** con **corona** dorada | Fija | 150 × 300 | — | `16-marco-mapa` | `marco-mapa` |
| UI-22 | `panel-modos.png` | **Panel azul** de plastilina con textura, borde azul claro en relieve y **volutas doradas en las 4 esquinas** | 9 partes | 1200 × 600 | 140 / 140 / 140 / 140 | `18-panel-modos` | `panel-modos` |
| UI-23 | `titulo-panel.png` | Placa azul oscuro redondeada para el título «Modo de juego» | 9 partes | 700 × 130 | 55 / 60 / 55 / 60 | `19-titulo-modo-de-juego` | `panel-modos` |
| UI-24 | `rayos-titulo.png` | Tres **rayos dorados** cortos (adorno junto al título; el juego lo voltea para el otro lado) | Fija | 120 × 100 | — | `19-titulo-modo-de-juego` | `panel-modos` |
| UI-25 | `fila-modo.png` | **Fila hundida** azul oscuro para cada modo (estado normal) | 9 partes | 900 × 120 | 55 / 55 / 55 / 55 | `21-fila-modo-normal` | `panel-modos` |
| UI-26 | `fila-modo-elegida.png` | La misma fila, **iluminada** con borde dorado y brillo (modo elegido) | 9 partes | 900 × 120 | 55 / 55 / 55 / 55 | `20-fila-modo-seleccionada` | — |
| UI-27 | `marca-elegido.png` | Círculo **verde** con **visto blanco** y borde blanco | Fija | 90 × 90 | — | `20-fila-modo-seleccionada` | — |
| UI-28 | `icono-modo-clasico.png` | Dos **espadas cruzadas** de plastilina, hojas plateadas y empuñaduras doradas | Fija | 160 × 160 | — | `22-icono-clasico` | — |
| UI-29 | `icono-modo-no-especiales.png` | **Llama de fuego** con una **X roja** delante | Fija | 160 × 160 | — | `23-icono-no-especiales` | `panel-modos` |
| UI-30 | `icono-modo-no-tiempo.png` | **Reloj de arena** con una **X roja** delante | Fija | 160 × 160 | — | `24-icono-no-tiempo` | `panel-modos` |
| UI-31 | `icono-modo-muerte-subita.png` | **Cronómetro** naranja y dorado | Fija | 160 × 160 | — | `25-icono-muerte-subita` | `panel-modos` |
| UI-32 | `montanas-panel.png` | Grupo de **tres montañas** azules con nieve (adorno lateral del panel) | Fija | 300 × 210 | — | `26-montanas-panel` | `panel-modos` |

Nota: el cordón tejido rosa bajo el panel ya existe (`assets/sala/cordon-tejido.webp`). Solo rehazlo si puedes mejorarlo manteniendo el diseño.

### Fase D — Chat, barra de grado y ventanas

| ID | Archivo | Qué es | Tipo | Lienzo | Márgenes 9 partes | Actual | Diseño |
|---|---|---|---|---|---|---|---|
| UI-33 | `marco-chat.png` | **Marco de piedra** beige como UI-18, más alto, **interior transparente** | 9 partes | 1200 × 340 | 60 / 60 / 60 / 60 | `27-marco-chat` | `marco-chat` |
| UI-34 | `panel-chat.png` | **Panel azul marino** hundido donde se leen los mensajes | 9 partes | 900 × 260 | 45 / 45 / 45 / 45 | `27-marco-chat` | `marco-chat` |
| UI-35 | `campo-mensaje.png` | **Campo de texto** tipo píldora azul oscuro, hundido | 9 partes | 700 × 130 | 60 / 60 / 60 / 60 | `27-marco-chat` | `marco-chat` |
| UI-36 | `icono-chat.png` | **Bocadillo** de diálogo azul con tres puntos blancos | Fija | 130 × 115 | — | `27-marco-chat` | `marco-chat` |
| UI-37 | `icono-enviar.png` | **Avión de papel** blanco con contorno azul | Fija | 110 × 110 | — | `27-marco-chat` | `marco-chat` |
| UI-38 | `barra-grado.png` | **Barra granate** con borde dorado grueso (zona inferior «Próximo grado») | 9 partes | 1200 × 210 | 70 / 70 / 70 / 70 | `28-barra-grado` | `barra-grado` |
| UI-39 | `laurel.png` | **Rama de laurel** dorada (lado izquierdo; el juego la voltea para el derecho) | Fija | 160 × 280 | — | `28-barra-grado` | `barra-grado` |
| UI-40 | `ventana.png` | **Ventana emergente** azul (selector de personaje y de Especial), borde dorado y esquinas ornamentadas | 9 partes | 1000 × 1000 | 130 / 130 / 130 / 130 | `31-ventana-selector` | — |
| UI-41 | `tarjeta-personaje-idealista.png` | **Tarjeta** azul oscuro vertical, borde azul, donde se muestra un personaje en el selector | 9 partes | 240 × 400 | 40 / 40 / 40 / 40 | `33-tarjeta-personaje-normal` | — |
| UI-42 | `tarjeta-personaje-realista.png` | Igual, granate | 9 partes | 240 × 400 | 40 / 40 / 40 / 40 | — | — |
| UI-43 | `tarjeta-personaje-elegida.png` | Marco **dorado brillante** que se superpone a la tarjeta elegida (interior transparente) | 9 partes | 240 × 400 | 40 / 40 / 40 / 40 | `32-tarjeta-personaje-seleccionada` | — |
| UI-44 | `pestana.png` / `pestana-activa.png` | **Pestaña** tipo píldora: normal (azul oscuro) y activa (azul brillante con borde dorado) | 9 partes | 420 × 130 | 60 / 60 / 60 / 60 | `34-pestanas-bando` | — |
| UI-45 | `globo-cambiar.png` | **Globo** crema con borde dorado y **pico hacia arriba** en el centro (ventana pequeña «Cambiar») | Fija | 400 × 220 | — | `30-popup-cambiar` | — |

---

## 4. Ficha de entrega (obligatoria en cada fase)

Junto al ZIP, entrega una tabla con, para cada archivo:

- el **nombre**;
- el **tamaño real** del lienzo;
- en las piezas de 9 partes, los **márgenes reales** usados (si tuviste que cambiarlos);
- cualquier diferencia con lo pedido.

Así quien la integre no tendrá que adivinar.

## 5. Cómo se integrarán (para quien escriba el código)

- Las piezas van en `assets/sala/ui/`. Si el PNG pesa más de unos 150 KB, conviértelo a WebP (calidad 90) conservando la transparencia.
- **Piezas de 9 partes:** `border-image: url(...) <márgenes> fill / <grosor en px CSS> stretch;` (los márgenes del lienzo a 3× se dividen entre 3 para el grosor en CSS).
- **Piezas fijas:** `<img>` o `background` con `background-size: contain`, sin deformar.
- **Marcos de personaje (UI-01 a UI-03, proporción 3:1):** la escena (IMG-2 de `docs/MEJORAS-SALA.md`) va debajo y el personaje encima. Para no deformar las puntas, el código debe mantener el panel en proporción 3:1; hoy `fit()` en `sala.js` cambia el alto.
- **Piezas espejo:** `transform: scaleX(-1)` (marcos y bloques del rival, segundo laurel, segundo grupo de rayos).
- **Al integrar:**
  - subir los `?v=` de `index.html`;
  - añadir las piezas a `offlineFiles` y subir `cacheName` en `sw.js`;
  - comprobar 360×800, 390×844 y 412×915 sin desplazamiento ni textos cortados (`tools/prueba-navegador.js` y la auditoría visual).
