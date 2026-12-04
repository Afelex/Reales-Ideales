# Modelo de negocio de Reales Ideales: microtransacciones, juego físico y ecosistema

Estado: análisis y propuesta (diciembre de 2026). No cambia reglas ni código. Los precios son **hipótesis para validar**, no precios para publicar (ver `marketing/README.md`).

## 1. Resumen ejecutivo

1. **Primero el juego físico; la app es su puerta de entrada.** La venta de la Edición Completa y la Premium es el ingreso inmediato. La app gratuita funciona como demo, tutorial y comunidad, y desbloquea contenido digital con la tarjeta QR de cada caja.
2. **Microtransacciones solo cosméticas y sin cajas de botín.** La audiencia empieza a los 8 años y el juego es competitivo. Vender ventaja (poderes, cartas, fuerza) o premios al azar destruiría la confianza de los padres y te expondría a problemas legales. El catálogo de `avatar-shop.js` ya sigue esa línea.
3. **Tres motores de ingreso digital, en este orden:** (a) objetos cosméticos a precio fijo, (b) un pase de temporada ligado a la progresión militar ya existente y (c) paquetes que acompañan cada producto físico nuevo.
4. **Un producto, dos formatos.** Cada lanzamiento (expansión, figura, escenario) tiene una versión física y una digital, y una desbloquea a la otra. Eso sostiene el negocio a largo plazo.
5. **El bloqueo principal es técnico:** hoy no hay cuentas, inventario persistente ni pagos. El perfil vive en `localStorage` y las salas de Railway viven en memoria. Sin esa base no se puede vender nada digital de forma segura.

## 2. Qué tienes hoy (diagnóstico desde el repositorio)

| Activo | Estado | Valor comercial |
|---|---|---|
| Motor de reglas (`game.js`), IA, tutorial de 8 misiones, 4 modos | Sólido y con pruebas | Producto jugable gratis: adquisición de jugadores |
| Multijugador en línea (`server/multiplayer.js`) | Una instancia, salas en memoria | Base de la retención; falta persistencia |
| Progresión militar: 20 grados, XP (`progression.js`) | Local, sin cuenta; sin ventajas en combate | Columna vertebral de un pase de temporada |
| Monedas por partida (`COIN_REWARDS`) | Se reinician en cada partida | Embrión de una moneda blanda |
| Tienda de avatares (`avatar-shop.js`, `docs/TIENDA-AVATARES.md`) | Prototipo visual: fondos, banderas, efectos, accesorios, Deluxe; cartera «Gemas/Monedas» sin datos | Catálogo inicial casi diseñado |
| Marcos de sala (`marcos.js`): 7 temas × 2 bandos | Gratuitos y equipables | Primeros objetos vendibles o de recompensa |
| 16 personajes (8 animales por bando) con nombre propio | Retratos de arte plastilina | Variantes (skins) por personaje |
| Escenarios en video con una herramienta de medición (`tools/medir_escenario.py`) | 1 escenario en video y la Plaza en SVG | Producto premium digital de bajo costo marginal |
| Web comercial (`marketing/`) con Completa y Premium y una lista de espera | Sin precios | Canal de preventa |
| Tarjeta QR en ambas cajas | Definida en el contenido | **El puente físico-digital ya está en la caja** |

Incoherencias a resolver antes de imprimir:
- La web anuncia **48 cartas de acción**, pero el mazo digital tiene **28 por facción (56)**. Debe coincidir el número entre la caja, el manual, la web y la app.
- Las **6 fichas de habilidades** (3 poderes × 2 bandos) coinciden con `POWERS`. Si se añaden poderes, se convierten en un producto de expansión físico y digital, no en una compra suelta de la app.

## 3. Principios del modelo

1. **Cero pago por ventaja.** Fuerza, cartas, poderes, cargas, rescates, cañones y tiempo nunca se venden. Un poder nuevo se lanza **gratis para todos** en la app (o con la expansión física) y lo que se vende es su apariencia.
2. **Sin cajas de botín ni recompensas aleatorias pagadas.** El comprador sabe siempre qué recibe. Algunos países ya las restringen para menores (por ejemplo, Bélgica, y Brasil para niños y adolescentes con el ECA Digital). Además, son la principal fuente de quejas de los padres.
3. **Precio claro en moneda real.** Si existe una moneda premium, que el cambio sea redondo y que los paquetes coincidan con los precios de los objetos (sin saldos sobrantes). Para un público infantil se recomienda empezar **sin moneda premium**: compras directas a precio fijo.
4. **Compras siempre tras la aprobación de un adulto** (control parental y límite de gasto). Nada de temporizadores de oferta para presionar a los niños.
5. **El juego físico nunca queda incompleto.** La caja trae todo lo necesario para jugar. Lo digital amplía la experiencia, no la completa.

## 4. Diseño de las microtransacciones

### 4.1 Economía de dos niveles

| Moneda | Cómo se obtiene | Para qué sirve | Notas |
|---|---|---|---|
| **Monedas** (blanda, ya existe) | Jugando: combates potentes, bajas, misiones diarias, ascensos | Objetos comunes, marcos, colores | Hacerlas persistentes por cuenta y calcularlas en el servidor en las partidas en línea |
| **Compra directa** (dinero real) | Tienda | Objetos premium, pase, paquetes | Evita «Gemas» hasta medir si hacen falta; el prototipo puede ocultar esa cartera |

Regla de equilibrio: **todo lo que se puede comprar con Monedas se consigue en un tiempo razonable** (unas 1–2 semanas de juego normal por objeto común). Lo exclusivo de pago es solo estético.

### 4.2 Catálogo (aprovechando lo que ya existe)

| Categoría | Ejemplos con base en el repo | Monedas | Pago (hipótesis USD) |
|---|---|---|---|
| Marcos de sala | Rayos, Castillo, Fuego, Espacio, Sol, Luna | Sí (comunes) | — |
| Estandartes | Sol, Lunar | Sí | 0,99 (edición especial) |
| Accesorios de retrato | Lentes, sombrero, bandana, capa, sticker | Sí | 0,99–1,99 en conjuntos |
| Efectos de poder (apariencia) | Llama eterna, tormenta, escarcha, estrellas | Parcial | 1,99–2,99 |
| **Variantes de personaje** | Tambo con uniforme de gala, Kiki pirata… (16 personajes base) | No | 2,99–4,99 |
| **Piezas del tablero** (aspecto de las 8 fichas de un bando) | «Pintadas a mano», «Bronce», «Arcilla negra» | No | 3,99–5,99 |
| **Escenarios animados** | Nuevos videos medidos con `medir_escenario.py` | No | 3,99–4,99 |
| Reversos y marcos de cartas | Por facción o temporada | Sí/No | 1,99 |
| Animaciones de victoria y de Golpe decisivo | Usan los eventos del motor y `combat-fx.js` | No | 1,99–2,99 |
| Música de batalla | Pistas de temporada (`fx.js`) | No | 0,99 |
| **Deluxe** | Guardián del Sol, Centinela lunar, Soberano de los Andes | No | 7,99–9,99 (paquete completo) |

Los objetos de más valor son los que **se ven en la partida del rival**: piezas, efectos de poder, escenarios y animaciones de victoria. Por eso conviene producirlos primero.

### 4.3 Pase de temporada («Campaña»)

- Temporadas de 8–10 semanas con un tema andino o histórico (ligado al librito de historia).
- **Vía gratuita** y **vía de Campaña** (pago, hipótesis 3,99–4,99 USD). Avanza con la XP que ya otorga `progression.js` (30/25/20 por resultado) más misiones semanales.
- El grado militar permanente sigue igual. La Campaña es una segunda barra paralela y no se pierde lo ganado.
- Recompensas: marcos y monedas en la vía gratuita; una variante de personaje, un aspecto de piezas y un escenario en la de pago.
- Para menores: sin «compra de niveles» al final de temporada y con aviso claro de la fecha de cierre.

### 4.4 Paquetes

- **Paquete de inicio** (una sola vez por cuenta): variante de personaje + marco + escenario. Es la mejor conversión de primera compra.
- **Paquete de bando** (Idealistas o Realistas): refuerza la identidad de equipo.
- **Paquete de producto físico**: se desbloquea con el código de la caja (ver §5).

## 5. Integración entre el juego físico y el digital

### 5.1 De la caja a la app (tarjeta QR)

Cada caja lleva un **código único** (debajo de una pestaña o dentro de la caja, no visible en fotos) que se canjea una vez por cuenta:

| Edición | Desbloqueo digital propuesto |
|---|---|
| **Completa** | Paquete Fundador: insignia «Fundador», marco exclusivo, reverso de cartas de la caja y la Campaña de la primera temporada |
| **Premium** | Todo lo anterior + **la figura de 13 cm en versión Deluxe digital** (llama Realista o gato Idealista, según la caja), aspecto de piezas «Pintadas en 3D» y escenario «Playmat Premium» |

Con esto, el código de la caja da valor a la app y la app da datos al negocio: la tasa de canje indica cuántos compradores físicos se vuelven jugadores digitales.

### 5.2 De la app a la caja

- Los jugadores digitales que alcanzan ciertos grados reciben un **cupón de descuento** para la edición física (no un premio en dinero).
- La demo termina con «Juega esto en tu mesa» y lleva a `marketing/#ediciones`.
- La lista de espera de la web se convierte en **preventa con incentivo digital**: quien reserva recibe el código Fundador antes del envío.
- Cuidado con el «programa de recompensas» que anuncia la web: canjear puntos por premios físicos entre menores puede considerarse un sorteo o una promoción regulada. Conviene limitarlo a cupones y contenido digital hasta tener asesoría legal.

### 5.3 Ediciones físicas: recomendaciones de producto

- **Completa:** producto de volumen. Fija el precio con una regla de margen (precio de venta ≈ 4–5 veces el costo puesto en almacén cuando se vende en tiendas; ≈ 2,5–3 veces en venta directa) y cotiza con al menos dos fabricantes.
- **Premium:** las piezas impresas y pintadas en 3D y la figura de arcilla son artesanales y difíciles de escalar. Conviene una **tirada limitada y numerada**, vendida en preventa, con plazos de entrega realistas. La figura puede venderse también **por separado** como línea coleccionable.
- **Producto intermedio (opcional):** «Mejora Premium» para quien ya tiene la Completa (playmat + piezas pintadas, sin caja ni cartas). Sube el gasto medio sin canibalizar.

## 6. Sostenibilidad: hoja de ruta de productos

Ciclo propuesto: **una expansión física al año** y **4–5 temporadas digitales al año**, conectadas por el mismo tema.

| Línea | Físico | Digital | Notas |
|---|---|---|---|
| Expansiones de reglas | Nuevos poderes (fichas), cartas nuevas, escenario de tablero | Mismo contenido **gratis** en la app para todos; el aspecto premium se vende | Cada regla nueva va en una propuesta con pruebas y simulación IA contra IA (CLAUDE.md) |
| Figuras coleccionables | Serie de los 16 personajes (8 por bando), por oleadas | Cada figura incluye un código con su variante Deluxe digital | Venta directa conocida (sin sobres sorpresa) |
| Playmats y escenarios | Playmats con el arte de cada escenario | Escenario animado del mismo arte | Reutiliza el arte: un costo, dos productos |
| Mercancía | Peluches, estampas, ropa con los bandos | Marcos y estandartes asociados | Bajo riesgo, alto margen |
| Educación | Kit para colegios con el librito de historia ampliado | Modo aula / torneos escolares | Encaja con «desde los 8 años» y la temática andina |
| Comunidad | Torneos presenciales en tiendas | Ligas en línea, clasificación por temporada | Las inscripciones pueden pagarse; los premios, en producto |

## 7. Requisitos técnicos (de lo que existe a lo necesario)

Orden recomendado; cada paso desbloquea el siguiente:

1. **Cuentas.** Sustituir `readProgressProfile()`/`writeProgressProfile()` de `app.js` (ya aislados para esto) por un perfil en el servidor. Inicio de sesión de un adulto con perfiles infantiles o, como mínimo, verificación de edad y consentimiento parental.
2. **Persistencia.** Base de datos (por ejemplo, Postgres en Railway) para perfiles, XP, monedas, inventario y códigos canjeados. Hoy las salas se pierden al reiniciar el servidor.
3. **Inventario autoritativo.** El servidor decide qué objetos tiene cada cuenta; el cliente solo muestra. Las monedas de partidas en línea se calculan en el servidor (el motor ya registra los eventos `reward`).
4. **Canje de códigos.** Generación de códigos únicos por lote de fabricación, canje de una sola vez, límite de intentos y panel para invalidar lotes filtrados.
5. **Pagos.**
   - Web/PWA (GitHub Pages): pasarela externa con soporte local (por ejemplo, Stripe o Mercado Pago, según el país).
   - Si se publica en Google Play o en la App Store: los bienes digitales deben usar la facturación de la tienda (comisión del 15–30 %). Conviene decidir los canales antes de fijar los precios.
   - Validación de recibos en el servidor y reembolsos.
6. **Analítica de eventos.** Retención D1/D7/D30, partidas por día, conversión a primera compra, ingreso por usuario que paga, canje de códigos por edición y uso de cada objeto.
7. **Cumplimiento.** Ley de protección de datos del país de venta (por ejemplo, la Ley 29733 en el Perú), COPPA si se vende en EE. UU., RGPD-K si se vende en la UE, y política de privacidad y términos adaptados a menores. **Requiere revisión legal antes de cobrar.**

GitHub Pages puede seguir sirviendo el cliente: la tienda y el inventario se resuelven en el servidor, de modo que la publicación automática sigue igual.

## 8. Fases de implementación

| Fase | Objetivo | Entregables | Indicador de éxito |
|---|---|---|---|
| **0. Preventa física** (ahora) | Financiar la primera tirada | Precios cerrados, preventa (directa o financiamiento colectivo), código Fundador prometido | Reservas frente al objetivo de la tirada |
| **1. Cuentas y canje** | Unir caja y app | Cuentas, inventario, canje de códigos, monedas persistentes, objetos ganables | % de cajas canjeadas; retención D7 |
| **2. Tienda cosmética** | Primer ingreso digital | Compra directa, control parental, 15–25 objetos iniciales | Conversión ≥ 2–5 % de jugadores activos |
| **3. Campaña de temporada** | Ingreso recurrente | Pase gratuito y de pago, misiones | % de compra del pase; finalización |
| **4. Expansión conjunta** | Crecimiento | Expansión física + temporada temática + figura | Ventas cruzadas físico ↔ digital |

## 9. Riesgos principales

| Riesgo | Mitigación |
|---|---|
| Percepción de pago por ventaja (poderes) | Poderes siempre gratuitos; solo se vende su apariencia |
| Regulación de menores y pagos | Sin cajas de botín, control parental, asesoría legal antes de la fase 2 |
| Base de jugadores pequeña para sostener la tienda | Los ingresos iniciales vienen del físico; lo digital se planifica como complemento hasta tener retención |
| Costos y plazos de la Premium artesanal | Tirada limitada en preventa, figura como línea aparte |
| Filtración de códigos | Códigos únicos ocultos, canje de un solo uso, invalidación por lote |
| Servidor de una sola instancia | Persistencia en base de datos antes de vender inventario |
| Costo de producir arte | Reutilizar el pipeline de plastilina y video: cada arte se convierte en un producto físico y uno digital |

## 10. Decisiones pendientes del equipo

1. Países y canales de venta (web, Google Play, App Store, tiendas físicas).
2. Precio y costo de la Completa y la Premium; tamaño de la tirada Premium.
3. ¿Moneda premium («Gemas») o solo compra directa? Recomendación: compra directa al inicio.
4. Contenido exacto del paquete Fundador por edición.
5. Número de cartas de la caja (48 frente a 56 del mazo digital).
6. Tema de la primera temporada y de la primera expansión física.
