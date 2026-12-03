# Tienda de avatares

## Cómo se usa
- Lobby → botón **Avatares** (o menú ☰ → «Tienda de avatares»).
- Tocar la imagen de un artículo lo **prueba** en la vista previa sin guardarlo («Probando»).
- **Equipar** guarda el artículo; **Quitar** lo retira. «Equipar lo que pruebas» guarda toda la vista previa y «Volver a lo equipado» la descarta.
- Las tarjetas equipadas llevan borde verde y «✔ Equipado».
- La parte superior muestra nivel, rango y XP reales del jugador.

## Qué se guarda y dónde se ve
- Fondo (marco hexagonal): `localStorage` `reales-ideales-jugador-marco`, igual que antes.
- Bandera, efecto, accesorios (varios a la vez) y Deluxe: `localStorage` `reales-ideales-jugador-cosmeticos`.
- Se dibujan en la sala de espera (`sala.js`, `.wr-cosm`) en la sala contra la IA y en línea. El servidor recibe `cosmetics` al crear o entrar en una sala, lo valida con `cosmeticos.js` y lo publica para el rival.

## Código
- `cosmeticos.js`: catálogo, `normalize()` (descarta ids desconocidos), `toggle()`, `layers()` (capas detrás/delante de una figura 2:3) y `describe()`. Lo usan la tienda, la sala y `server/multiplayer.js`.
- `avatar-shop.js` / `avatar-shop.css`: interfaz de la tienda y estilos de las capas `.cosm-*`.
- Prueba: `server/multiplayer.test.js` («los cosméticos del avatar se validan…»).

## Pendiente
- Arte final en PNG/WebP transparente para accesorios y modelos Deluxe completos (ahora son iconos vectoriales).
- Mostrar los cosméticos también en el HUD de la partida.
- Precios, inventario y saldo validados en servidor, cuentas y protección de menores antes de cualquier compra. Hoy no hay cobros ni compras.
- Ningún cosmético altera las reglas del juego.
