# Reales Ideales — Mejoras pendientes de la sala de espera

Documento de trabajo para continuar la **sala de espera de combate** (versión publicada el 1 de diciembre de 2026, PR #80).
Está escrito para que un asistente de chat (ChatGPT) pueda leerlo y ayudar **sin acceso directo al repositorio**: genera imágenes y propone cambios de código que el dueño del proyecto sube a mano desde la web de GitHub.

- Repositorio: https://github.com/Afelex/Reales-Ideales
- Juego publicado: https://afelex.github.io/Reales-Ideales/
- Diseño aprobado de la sala (referencia principal): https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/docs/referencias/sala-de-espera-aprobada.webp
- Comparación referencia / implementación actual (412×915): https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/docs/capturas/comparacion-referencia-412x915.webp
- Retratos actuales de los 16 personajes con sus nombres: https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/docs/referencias/personajes-retratos-actuales.webp
- Personajes de cuerpo completo ya aprobados (modelo de estilo y encuadre):
  - Llama idealista (Nube): https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/assets/sala/personajes/idealista-llama.webp
  - Cuy realista (Copo): https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/assets/sala/personajes/realista-cuy.webp
- Reglas del proyecto para asistentes: https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/CLAUDE.md
- Reglamento y guía: https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/README.md

- **Encargo de piezas de interfaz en PNG** (marcos, botones, placas, paneles, iconos): https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/docs/ELEMENTOS-UI-PNG.md

Para leer cualquier archivo del código, usa la forma `https://raw.githubusercontent.com/Afelex/Reales-Ideales/main/<ruta>` (por ejemplo `.../main/sala.css`).

---

## 1. Cómo trabajar con este documento (instrucciones para ChatGPT)

1. **Una tarea por vez.** El dueño te dirá el identificador (por ejemplo `IMG-1` o `COD-3`). No mezcles tareas.
2. **Antes de proponer código, lee el archivo actual** con su enlace `raw` de la rama `main`. El repositorio cambia: no te fíes de versiones anteriores ni de memoria.
3. **Imágenes:**
   - Genera la imagen respetando la sección 2 (dirección artística) y la ficha de la tarea.
   - Si tienes la herramienta de Python, **entrega el archivo final ya preparado**: fondo transparente cuando se pida, recortado sin márgenes sobrantes, redimensionado al tamaño indicado y convertido a **WebP** (calidad 85–90). Dale exactamente el nombre de archivo indicado y ofrécelo para descargar.
   - Si no puedes convertir, entrega PNG con el nombre indicado y avisa: el dueño lo convertirá en https://squoosh.app.
   - Nunca pongas texto, letras, números ni logotipos dentro de una imagen (los textos los pone el juego).
4. **Código:**
   - Entrega cambios como bloques **«Buscar este texto exacto» → «Reemplazar por»**, indicando el archivo. Si el cambio es grande, entrega el archivo completo.
   - El dueño edita en GitHub web (lápiz ✏️ → «Commit changes» → **«Create a new branch… and start a pull request»**). Así GitHub Actions ejecuta las pruebas (`npm test`) antes de fusionar. Recuérdaselo.
   - En cada entrega que cambie archivos del juego, sube el sufijo `?v=` del archivo en `index.html` y la versión `cacheName` en `sw.js` (súmale uno: por ejemplo `'v11'` → `'v12'`). Si agregas archivos necesarios sin conexión, añádelos a `offlineFiles` en `sw.js`.
   - No cambies `game.js`, `ai.js` ni sus pruebas salvo que la tarea lo pida (son las reglas del juego).
   - No uses las clases CSS `.blue` ni `.red` en la sala: el HUD las usa con `grid-area` y descolocan el diseño.
   - Textos legibles desde los 8 años: nada por debajo de 12 px en móvil; botones táctiles de al menos 44 px.
   - Respeta `prefers-reduced-motion` en cualquier animación nueva.
5. **Al terminar cada tarea**, di cómo comprobarla en el juego (qué pantalla abrir y qué mirar) en 360×800, 390×844 y 412×915 (en Chrome: F12 → icono de móvil → tamaño personalizado).

---

## 2. Dirección artística obligatoria (para todas las imágenes)

- Estética **tridimensional artesanal de plastilina** aplicada a un juego 2D: volúmenes suaves, bordes redondeados, marcas de modelado, iluminación cálida.
- **Inspiración andina**: tejidos, grecas escalonadas, flores, montañas con terrazas, colores vivos pero agradables.
- Personajes **antropomórficos**, militares amigables (uniforme de época, bicornio con pluma, charreteras doradas).
- **Idealistas:** azul, ornamentos dorados, **flor de lis**; flor **azul** en el sombrero.
- **Realistas:** rojo, ornamentos dorados, **corona**; flor **roja** en el sombrero.
- Fondos claros y amistosos (celestes, naranjas, pastel). Evitar interfaces oscuras, marrones o medievales genéricas.
- Inspiración en Gunbound **solo** en calidad y distribución. **No** copiar sus personajes, mascotas, pollitos de experiencia, iconos ni logotipos.
- Sin texto dentro de las imágenes.

---

## 3. Estado actual (qué ya funciona)

- Sala de espera única para **Contra la IA** y **Contra otro jugador** (`sala.js`, `sala.css`, sección `#war-room` de `index.html`; la lógica de IA/servidor está en `online.js`).
- Cuatro modos reales en el motor (`MODES` en `game.js`): Clásico, No Especiales, No Tiempo, Muerte súbita de 1 minuto.
- Anfitrión validado por el servidor de Railway (`server/multiplayer.js`): solo él cambia el modo y pulsa ¡¡¡Vamos!!!; inicio automático tras 120 s de inactividad del invitado.
- Experiencia y 20 grados militares (`progression.js`), pantalla final con barra animada y ¡ASCENSO MILITAR!
- Pruebas: `npm test` (79 pruebas) y `node tools/prueba-navegador.js` (18 recorridos con Playwright; se ejecuta en un ordenador con Playwright, no en GitHub Actions).

---

## 4. Lista de mejoras

Cada punto indica **tipo** (Imagen, Código, Decisión), **prioridad** (Alta, Media, Baja) y si es **apto para ChatGPT en chat** (sí / con cuidado / no recomendado).

| ID | Mejora | Tipo | Prioridad | Apto para chat |
|---|---|---|---|---|
| IMG-1 | 14 personajes de cuerpo completo | Imagen | Alta | sí |
| IMG-2 | Escenas de fondo de los paneles (tormenta y fuego) | Imagen | Alta | sí |
| IMG-3 | Tira panorámica del mapa Montañas del Duelo | Imagen | Media | sí |
| IMG-4 | 20 insignias militares de plastilina | Imagen | Media | sí |
| IMG-5 | Fondo pastel nítido de la sala | Imagen | Baja | sí |
| COD-1 | Personajes más grandes, como en la referencia | Código | Alta | con cuidado |
| COD-2 | Panel de modos en una columna con explicación visible | Código | Alta | sí |
| COD-3 | Botones de Jugar otra vez / Lobby / Menú en la pantalla final | Código | Alta | sí |
| COD-4 | Sonido propio para el ascenso militar | Código | Media | sí |
| COD-5 | Elegir bando en línea a la vista | Código | Media | con cuidado |
| COD-6 | Fuente Fredoka disponible sin conexión | Código | Media | sí |
| COD-7 | Limpiar CSS antiguo sin uso | Código | Baja | sí |
| COD-8 | Modos en «Jugar en este dispositivo» | Código | Media | con cuidado |
| COD-9 | Sala en horizontal y escritorio | Código | Baja | con cuidado |
| COD-10 | Conectar las imágenes nuevas (IMG-2 a IMG-5) | Código | según IMG | sí |
| DEC-1 | Relojes de decisión en Muerte súbita | Decisión | Alta | — |
| DEC-2 | ¿No Tiempo conserva el límite de 12 rondas? | Decisión | Baja | — |
| PROY-1 | Cuentas y experiencia verificada en servidor | Proyecto | Media | no recomendado |
| PROY-2 | Salas persistentes y WebSockets en Railway | Proyecto | Baja | no recomendado |
| PROY-3 | Prueba de navegador en GitHub Actions | Proyecto | Media | con cuidado |
| PROY-4 | Dificultad de la IA | Proyecto | Baja | no recomendado |

---

## 5. Encargos de imágenes

### IMG-1 · 14 personajes de cuerpo completo (prioridad alta)

**Problema:** solo la llama idealista (Nube) y el cuy realista (Copo) tienen ilustración de cuerpo completo. Los demás se ven como un medallón redondo dentro del panel y la sala pierde calidad según el personaje elegido.

**Modelo obligatorio:** las dos ilustraciones aprobadas (enlaces arriba). Mismo estilo, misma pose (**brazos cruzados, de pie, mirada decidida**), mismo encuadre (cuerpo entero, pies abajo, sin suelo ni sombra proyectada) y misma escala aparente. Cada personaje debe ser **reconocible** respecto a su retrato actual (lámina de retratos): mismos colores de pelaje/plumas, mismos rasgos.

**Formato de cada archivo:**
- WebP con **fondo transparente**, recortado al contorno del personaje.
- Alto **700 px** (ancho proporcional, unos 540–600 px). Peso orientativo: menos de 90 KB.
- Nombre exacto: `idealista-<animal>.webp` o `realista-<animal>.webp`, en minúsculas y sin tildes.
- Destino en el repositorio: carpeta `assets/sala/`.

**Lista (14):**

| Archivo | Personaje | Bando |
|---|---|---|
| `idealista-mono.webp` | Kiki, mono | Idealista (azul, flor azul) |
| `idealista-guacamayo.webp` | Luma, guacamayo | Idealista |
| `idealista-rana.webp` | Pipa, rana | Idealista |
| `idealista-tigrillo.webp` | Chispa, tigrillo | Idealista |
| `idealista-gallo.webp` | Ciro, gallo | Idealista |
| `idealista-cuy.webp` | Miga, cuy | Idealista |
| `idealista-gato.webp` | Nilo, gato | Idealista |
| `realista-mono.webp` | Tambo, mono | Realista (rojo, flor roja) |
| `realista-llama.webp` | Tika, llama | Realista |
| `realista-guacamayo.webp` | Kora, guacamayo | Realista |
| `realista-rana.webp` | Roco, rana | Realista |
| `realista-tigrillo.webp` | Tizón, tigrillo | Realista |
| `realista-gallo.webp` | Pico, gallo | Realista |
| `realista-gato.webp` | Misu, gato | Realista |

**Uniformes:** idealistas con casaca azul marino, bordados dorados, fajín azul, flor azul en el bicornio y pluma roja; realistas con casaca roja, bordados dorados, fajín rojo, flor roja en el bicornio y pluma roja. Grecas andinas en el faldón, como en los modelos.

**Instrucción para el prompt de imagen (plantilla):**
> Personaje antropomórfico de plastilina hecho a mano, estilo 3D artesanal para videojuego 2D: **<animal> <idealista/realista>** llamado **<nombre>**, de cuerpo completo, de pie, con los brazos cruzados y expresión decidida pero amistosa. Uniforme militar de época **<azul marino con bordados dorados y fajín azul / rojo con bordados dorados y fajín rojo>**, charreteras doradas, grecas andinas en el faldón, bicornio negro con borde dorado, flor **<azul/roja>** y pluma roja. Botas marrones. Iluminación cálida y suave, texturas de plastilina visibles. Fondo transparente, sin suelo, sin sombra proyectada, sin texto. Mismo estilo, proporciones y encuadre que la referencia adjunta.

(Adjunta a ChatGPT la ilustración aprobada del mismo bando y el retrato actual del personaje.)

**Cómo subirlo:** GitHub → carpeta `assets/sala/` → «Add file» → «Upload files». Después hay que registrar cada archivo en `app.js` (tarea **COD-10a**).

### IMG-2 · Escenas de fondo de los paneles (prioridad alta)

**Problema:** detrás de cada personaje hay un degradado plano dibujado con CSS. En la referencia hay escenas pintadas: tormenta eléctrica azul (idealistas) e incendio (realistas).

- `assets/sala/escena-idealista.webp`: cielo nocturno azul con nubes de tormenta y **rayos**, montañas andinas oscuras abajo. Sin personajes ni texto.
- `assets/sala/escena-realista.webp`: **llamas** de plastilina naranjas y amarillas sobre fondo rojo oscuro, brasas, montañas al fondo. Sin personajes ni texto.
- Formato: WebP **opaco** (sin transparencia), **1200 × 480 px**, menos de 120 KB.
- Composición: el **centro** algo más despejado (allí va el personaje); los elementos llamativos hacia los lados. El juego recorta la escena en forma de hexágono alargado, así que no pongas detalles importantes en las esquinas.

### IMG-3 · Tira panorámica del mapa Montañas del Duelo (prioridad media)

**Problema:** el mapa de la sala es un recorte del póster vertical del tablero; se ven media torre y una bandera cortada. En la referencia es un paisaje panorámico limpio.

- `assets/sala/mapa-montanas-del-duelo.webp`: paisaje andino de plastilina con montañas nevadas, terrazas de cultivo, una ciudadela de piedra al centro, cielo celeste con nubes de plastilina. Mismo mundo que el escenario del juego (consulta `assets/escenario/campo-andino-poster.webp`).
- Formato: WebP opaco, **1500 × 420 px**, menos de 150 KB. Sin texto ni flechas.
- La parte inferior central quedará tapada por la etiqueta «Montañas del Duelo»: deja esa zona sin detalles importantes.

### IMG-4 · 20 insignias militares de plastilina (prioridad media)

**Problema:** las insignias actuales son dibujos vectoriales planos (`badgeSvg()` en `progression.js`). Con 36–44 px cuesta distinguir 4 barras de 5.

- 20 archivos `assets/rangos/rango-01.webp` … `rango-20.webp`. WebP con **fondo transparente**, **256 × 256 px**, menos de 25 KB cada uno.
- Base común: **escudo** de plastilina con borde dorado, siempre igual de forma y tamaño.
- Cada familia cambia **también de color de fondo**, no solo de cantidad:
  - Niveles 1–5 (Recluta → Cabo Primero): escudo **azul**, de **1 a 5 galones** (chevrones) dorados.
  - Niveles 6–11 (Sargento Segundo → Suboficial Mayor): escudo **verde**, de **1 a 6 barras** doradas.
  - Niveles 12–15 (Subteniente → Mayor): escudo **granate**, de **1 a 4 estrellas** doradas.
  - Niveles 16–19 (Teniente Coronel → General de División): escudo **morado**, **laureles** dorados a los lados y de **1 a 4 estrellas**.
  - Nivel 20 (Gran Mariscal): escudo **dorado** con **corona**, laureles y 5 estrellas.
- Lista completa de grados y experiencia en `progression.js` (`RANKS`).
- Deben distinguirse a 40 px: haz los galones, barras y estrellas gruesos y bien separados.
- Pide al dueño que suba las 20 juntas en una carpeta nueva `assets/rangos/`. Conectarlas es la tarea **COD-10d**.

### IMG-5 · Fondo pastel nítido de la sala (prioridad baja)

- `assets/sala/fondo-pastel-v2.webp`: paisaje andino de plastilina **muy claro**, cielo celeste a melocotón, terrazas suaves a los lados y en la parte inferior, **centro despejado y luminoso** (encima van todos los paneles). Sin personajes ni texto.
- Formato: WebP opaco, **1080 × 1920 px** (vertical), menos de 200 KB.

---

## 6. Tareas de código

Cada tarea dice qué archivos tocar y cómo saber que quedó bien. Lee siempre los archivos actuales antes de proponer cambios.

### COD-1 · Personajes más grandes, como en la referencia (alta, con cuidado)

- **Situación:** en 390×844 el panel del personaje mide unos 94 px y el personaje unos 81 px. En la referencia, a la misma escala, el panel mide unos 120 px y el personaje unos 160 px, con la cabeza saliendo por encima del panel.
- **Archivos:** `sala.css` (reglas `.wr-seat`, `.wr-hero`, `.wr-hero-art`, `.wr-plate`, `.wr-chat`, `.wr-chat-log`), `sala.js` (función `fit()`: `HERO_MIN`, el tope `cap` y el reparto del espacio libre).
- **Idea:**
  1. En el modo IA el chat solo muestra avisos del sistema: hazlo mucho más bajo (por ejemplo, dos líneas) cuando `#war-room[data-kind="ai"]`.
  2. Dedica ese espacio a los paneles.
  3. Aumenta la altura del personaje respecto al panel (ahora `calc(var(--hero-h) * 1.26)`) para que la cabeza sobresalga como en la referencia, sin que la placa del jugador tape la cara.
- **Comprobar:** en 360×800, 390×844 y 412×915 la sala no debe desplazarse; ningún texto cortado; la placa no tapa la cara; el personaje no se deforma.

### COD-2 · Panel de modos en una columna con explicación visible (alta)

- **Situación:** con menos de 920 px de alto los modos se muestran en dos columnas, y con menos de 880 px se oculta la frase que explica cada modo (`#wr-mode-note`). La referencia usa una sola columna con montañas a los lados.
- **Archivos:** `sala.css` (reglas `.wr-modes`, `.wr-mode-list`, `.wr-mode`, `.wr-mode-note`, `.wr-peaks` y los bloques `@media (max-height: …)` del final del archivo).
- **Objetivo:** una sola columna de filas finas (unos 36–40 px), montañas visibles cuando haya ancho, y la explicación del modo elegido siempre visible en una o dos líneas.
- **Comprobar:** igual que COD-1. Si falta espacio, hazlo junto con COD-1.

### COD-3 · Botones de salida en la pantalla final (alta)

- **Situación:** al terminar una partida solo hay un botón «OK»; Jugar otra vez, Regresar al lobby y Menú aparecen después, en la pantalla de estadísticas.
- **Archivos:** `index.html` (sección `#end-screen`), `app.js` (manejadores de `end-ok`, `stats-again`, `stats-lobby`, `stats-menu`; reutiliza sus funciones), `styles.css`.
- **Objetivo:** en la pantalla final, botones **Jugar otra vez**, **Regresar al lobby**, **Menú principal** y un enlace secundario **Ver estadísticas**. En el tutorial se mantiene el comportamiento actual (botón «Ver capítulos»).
- **Comprobar:** terminar una partida contra la IA (modo Muerte súbita dura 60 s) y probar los cuatro botones.

### COD-4 · Sonido propio para el ascenso (media)

- **Situación:** al subir de grado vuelve a sonar la fanfarria de victoria (`fx.play('victory')` dentro de `renderEndProgression()` en `app.js`).
- **Archivos:** `fx.js` (añadir un efecto nuevo, por ejemplo `'promotion'`, generado por código como los demás), `app.js`.
- **Comprobar:** ganar con poca experiencia restante para ascender. Para probarlo en el navegador: F12 → Consola → `localStorage.setItem('reales-ideales-progresion-v1', JSON.stringify({xp: 45}))` y recargar.

### COD-5 · Elegir bando en línea a la vista (media, con cuidado)

- **Situación:** en una sala en línea el invitado elige bando tocando su personaje → «Cambiar» → pestañas. Es poco evidente.
- **Archivos:** `sala.js` (renderizado de la plaza propia), `sala.css`, `online.js` (función `renderRoom()`; la elección se envía con `chooseFaction()`).
- **Objetivo:** mientras el bando no esté decidido, mostrar en la propia plaza tres botones grandes: **Idealistas**, **Realistas** y **Moneda**. Cuando el servidor asigna los bandos, desaparecen.
- **Comprobar:** dos navegadores distintos (o una ventana normal y otra de incógnito) en la misma sala.

### COD-6 · Fuente Fredoka sin conexión (media)

- **Situación:** la fuente se carga desde Google Fonts y no se guarda para jugar sin conexión (`sw.js` no la incluye).
- **Pasos:**
  1. Descarga Fredoka (licencia SIL Open Font License) en WebFont (`.woff2`), pesos 500, 600 y 700.
  2. Súbela a `assets/fuentes/`.
  3. Declara `@font-face` en `sala.css`.
  4. Quita los tres `<link>` de Google Fonts de `index.html`.
  5. Añade los archivos a `offlineFiles` en `sw.js` y sube `cacheName`.

### COD-7 · Limpiar CSS antiguo sin uso (baja)

- En `online.css` quedan reglas de la sala anterior que ya no usa ningún archivo: `.online-seat`, `.online-seats`, `.offline-ai-matchup`, `.offline-ai-rules`, `.offline-ready-state`, `.offline-ai-versus` (unas 30 reglas).
- Antes de borrar cada selector, busca su nombre en `index.html`, `online.js`, `sala.js` y `app.js`. Borra solo los que no aparezcan.

### COD-8 · Modos en «Jugar en este dispositivo» (media, con cuidado)

- **Situación:** el modo local (dos jugadores en un dispositivo) siempre usa Clásico: `online.js` llama a `onOffline('local', …, 'classic')`.
- **Objetivo:** añadir al formulario local (`#offline-match-form` en `index.html`) un selector de los cuatro modos y pasar el elegido. El motor ya lo admite.

### COD-9 · Sala en horizontal y escritorio (baja, con cuidado)

- **Situación:** en horizontal (por ejemplo 850×384) la sala obliga a desplazarse unos 390 px y los personajes quedan diminutos. En escritorio es una columna estrecha con mucho espacio vacío.
- **Objetivo:**
  - Con `@media (orientation: landscape)`: dos columnas, a la izquierda los participantes y a la derecha mapa, modos, botones y chat.
  - En escritorio: limitar el ancho, pero aprovechar el alto para los personajes.

### COD-10 · Conectar las imágenes nuevas (según IMG)

- **COD-10a (después de IMG-1):** en `app.js`, objeto `fullBodyArt`, añade una línea por cada personaje subido, por ejemplo `'idealista-mono': 'assets/sala/idealista-mono.webp',`. Sube `?v=` de `app.js` en `index.html` y añade los archivos a `offlineFiles` en `sw.js` con `cacheName` nuevo.
- **COD-10b (después de IMG-2):** en `sala.css`, en `.wr-hero-scene` y `.wr-seat[data-side="R"] .wr-hero-scene`, sustituye el fondo dibujado con degradados por `url("assets/sala/escena-idealista.webp") center / cover` (y `escena-realista.webp`). Conserva un color de respaldo.
- **COD-10c (después de IMG-3):** en `index.html`, la imagen `.wr-map-art` pasa a usar `assets/sala/mapa-montanas-del-duelo.webp`; en `sala.css`, ajusta `object-position` a `center`.
- **COD-10d (después de IMG-4):** en `progression.js`, `badgeSvg(level)` devuelve SVG y se usa en varios sitios (`sala.js`, `online.js`, `app.js`). Lo más seguro es añadir una función nueva `badgeImage(level)` que devuelva `<img src="assets/rangos/rango-NN.webp" alt="">` y usarla en los mismos lugares, conservando `badgeSvg` como respaldo. Revisa también `progression.test.js`.
- **COD-10e (después de IMG-5):** en `sala.css`, regla `#online-lobby[data-view="sala"]`, cambia `fondo-pastel.webp` por `fondo-pastel-v2.webp`.

---

## 7. Decisiones del dueño del proyecto

- **DEC-1 · Muerte súbita:** dura 60 s, pero los relojes de decisión siguen siendo de 40 s por turno y 20 s por carta. En un minuto caben uno o dos turnos y casi siempre decide el desempate. Opciones:
  - **a)** acortar los relojes en ese modo (por ejemplo, 10 s por turno y 6 s por carta);
  - **b)** contar solo el tiempo de juego, sin animaciones;
  - **c)** dejarlo así.

  Afecta a `game.js` (`MODES`), `server/multiplayer.js` (`DECISION_MS`) y `app.js` (`TIMER_SECONDS`). Necesita pruebas en `game.test.js` y `server/multiplayer.test.js`. Es una tarea delicada para trabajar en chat.
- **DEC-2 · No Tiempo:** hoy conserva el límite de 12 rondas porque es regla del juego de mesa. ¿Se mantiene?

---

## 8. Proyectos grandes (mejor no hacerlos en chat)

- **PROY-1 · Cuentas y experiencia verificada:** la experiencia se calcula y guarda en el navegador (`localStorage`, clave `reales-ideales-progresion-v1`). Cualquiera puede editarla, y el grado que ve el rival no está verificado. Hace falta un sistema de cuentas con perfil guardado en el servidor.
- **PROY-2 · Salas persistentes y WebSockets:** las salas viven en la memoria de una sola instancia de Railway (cada despliegue cierra las partidas en curso), y la sincronización consulta el servidor cada 750 ms por HTTP.
- **PROY-3 · Prueba de navegador en GitHub Actions:** añadir un trabajo que instale Playwright y ejecute `node tools/prueba-navegador.js`. Tarda unos 4 minutos porque incluye una partida real de Muerte súbita.
- **PROY-4 · Dificultad de la IA:** hoy hay una sola IA (`ai.js`).

---

## 9. Cómo comprobar cualquier cambio

1. Abre el PR en GitHub y espera la marca verde de **Tests** (ejecuta `npm test`).
2. Abre el juego (`index.html` de la rama, o el publicado tras fusionar) en Chrome → F12 → modo móvil: **360×800, 390×844 y 412×915**.
3. **Recorrido mínimo:**
   - ¡Jugar! → Combate → Crear partida → Contra la IA;
   - toca tu personaje → Cambiar; Especial; cambia de modo;
   - Empezar → ¡Listo! → ¡¡¡Vamos!!!
4. **Revisa que:**
   - nada se desplaza;
   - ningún texto queda cortado;
   - nada tapa a los personajes;
   - la consola (F12) no muestra errores rojos.
5. Tras fusionar, GitHub Pages tarda 1–3 minutos en publicar. Si el navegador muestra la versión vieja, recarga con Ctrl+F5.
