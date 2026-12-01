# Reales Ideales

Lee [el reglamento y la guía de ejecución](README.md) antes de editar. Este repositorio contiene la demo para dos jugadores en un dispositivo o contra la IA, con poderes especiales por bando. El README describe el estado actual y su historial resume las versiones anteriores.

- `index.html` contiene el tablero y los controles. `styles.css` da estilo al tablero, las fichas, las cartas y los botones. `app.js` conecta la interfaz con el motor, coloca el escenario y dibuja el HUD. `fx.js` genera sonidos y música. `game.js` aplica las reglas. `ai.js` decide las jugadas de la IA.
- Para pulir la interfaz, trabaja en una rama visual y concentra los cambios en HTML, CSS y la presentación de `app.js`. Los cambios del reglamento van en una propuesta aparte.
- Prioriza fichas distinguibles y texto legible desde los ocho años. Haz que se reconozcan de inmediato la ficha elegida, sus destinos, la información oculta y el resultado del combate.
- Si añades efectos para ataque, captura, rescate o invocación, usa los eventos que ya genera el motor. Respeta `prefers-reduced-motion` y mantén comprensible la acción aunque se desactive la animación.
- Abre `index.html` en un navegador y compara PC y móvil. Comprueba el cambio de jugador durante las cuatro oportunidades para revelar cartas, el avance tras una victoria y la progresión militar.
- Ejecuta `node --test` desde la raíz. En el pull request incluye capturas o un vídeo breve y el resultado de las pruebas.

## Reglas tácticas vigentes
- Un movimiento normal y un ataque máximo por turno; los avances posteriores al combate son extraordinarios. El turno avanza solo al agotarse las jugadas legales.
- Fuerza base 0 para todas las fichas; el cañón suma +2 al atacar. No hay vanguardia. El empate elimina a ambas fichas.
- **Poderes especiales** (`POWERS` en `game.js`): se eligen con la bandera de cada bando. Cada turno propio suma una carga. Fuego Victorioso mantiene el +3 y la aproximación de una casilla. Asalto Eléctrico requiere dos cargas y permite salto más ataque a distancia con +1. Escarcha Especial suma +1 y congela dos cartas rivales durante ese combate. Ningún cañón puede usar un poder.
- Tres cartas en reserva por facción; dos activaciones por jugador en cada batalla. Invocar cañón transforma al instante la ficha que combate y suma +2. Combo de dos cartas idénticas: +1. Dos Golpes decisivos vencedores abren la fase `combo` para eliminar otra ficha (o pasar).
- Rescates: inmediatos al llegar a una estrella rival o guardados para usarlos desde el siguiente turno propio. La ficha recuperada se coloca en una casilla libre de su propio color.
- Fin: eliminación total, 12 rondas o 10 minutos (desempate por fichas, cartas activadas y cartas potentes). Las monedas (`COIN_REWARDS`) son solo marcador: no deciden la victoria.
- **Modos de combate** (`MODES` en `game.js`, `state.mode`): Clásico, No Especiales (sin poderes ni cargas, también la IA), No Tiempo (sin reloj general ni relojes de decisión; se mantienen las 12 rondas) y Muerte súbita de 1 minuto. El servidor y `app.js` leen `matchMs` y `decisionTimers` del modo.
- Cualquier cambio de reglas va en una propuesta aparte, con pruebas en `game.test.js` y simulación IA contra IA.

## Interfaz y GitHub Pages
- Diseño responsive en `index.html`, `styles.css` y `app.js`. Jerarquía actual: HUD superior con dos `.seat` (retrato, vida de ocho segmentos, rescates y mazo) y reloj/ronda/turno; escenario `.field`; dock `.controls` con la barra superior (opciones, monedas, estado `.hud-status-line`, mover y atacar) y la fila del poder elegido, tres cartas y fin de turno.
- Texto legible desde los ocho años: en móvil ningún texto del HUD por debajo de ~12 px. Comprobar 360×640 y 390×844 antes de publicar.
- `#deck-I` y `#deck-R` están en el HUD de cada bando.
- Las tres cartas de la reserva viven en el dock (`#hud-hand`, `renderHands()` en `app.js`); no volver a un cajón superpuesto. En modo local cada jugador las descubre con «Ver mano de…» (`handOwner`); al cambiar de jugador vuelven a ocultarse.
- Durante el combate las ranuras de cartas activadas aparecen sobre el tablero solo después de las animaciones del ataque y se retiran al resolverlo. Las reservas privadas nunca se muestran al rival. Nada debe tapar las fichas ni desplazarse.
- Textos visibles sin códigos (I5, C6): usar `pieceName()`/`describe()`. Los tableros son escenarios de `BOARD_THEMES` en `app.js`: «Campo andino» (video en bucle, por defecto) y «Plaza» (SVG, `buildBoardArt()`). Si cambia el arte de un escenario, vuelve a medirlo con `tools/medir_escenario.py`; no corregir la perspectiva ni usar imágenes con códigos pintados. Casillas, fichas y animaciones comparten las coordenadas del fotograma (`sceneGeometry`, `cellPoint()`, `layoutScene()`); en móvil vertical el video ocupa toda la pantalla.
- El ataque empieza al elegir un objetivo. Los avisos de turno, defensa y resultado viven en el HUD. `fxBusy` y `busy()` coordinan animaciones, velocidad y temporizador. Las partículas viven en `combat-fx.js` (PixiJS, `assets/vendor/`) y se llaman desde `effectFor()` con coordenadas de `cellPoint()`. Usar texturas generadas por código permite abrir `file://`. Las cartas se presentan con `cardThrow()` y los números aparecen junto a la ficha afectada.
- La clase `body.playing` activa el layout `100dvh`; todo el scroll de historial/ayuda queda dentro de sus paneles y el de acciones dentro del dock.
- Los cambios visuales no alteran `game.js`, `ai.js` ni sus pruebas; no confundir un cambio de interfaz con uno de mecánicas.
- Sala de espera (`sala.js`, `sala.css`, `#war-room`): la misma para Contra la IA y en línea. Solo el anfitrión cambia el modo y pulsa ¡¡¡Vamos!!!; el servidor lo valida, igual que el inicio automático tras 120 s de inactividad del invitado. No reutilizar las clases `.blue`/`.red` del HUD (tienen `grid-area`).
- Partir siempre de la última versión de `main`: este repositorio lo editan varios asistentes.
- Subir el sufijo `?v=` de los archivos en `index.html` en cada entrega para que el navegador no use versiones guardadas.
- Asegurar que la app siga compatible con publicación automática en `https://afelex.github.io/Reales-Ideales/`.
