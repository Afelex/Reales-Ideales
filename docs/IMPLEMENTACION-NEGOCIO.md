# Implementación del ecosistema físico-digital — propuesta inicial
Fecha: 4 de diciembre de 2026. Complementa el análisis del PR #101, sin fusionarlo ni modificar las reglas del motor. Las cifras económicas nuevas son hipótesis de prueba; no constituyen precios definitivos ni promesas comerciales.

## 1. Base confirmada
- 27 hexágonos: 8 azules, 8 rojos y 11 neutrales, con cuatro estrellas integradas.
- 56 cartas de acción (28 por facción): 8 Refuerzo, 8 Debilitar, 4 Refuerzo mayor, 2 Golpe decisivo, 2 Invocar cañón y 4 Exploración por mazo. El motor es la referencia; se corrige el texto comercial y la guía de imágenes, sin alterar la distribución.
- 16 personajes base gratuitos, 20 grados militares. Las piezas de cañón se representan con 4 componentes adicionales físicos (dos por bando), no implican que haya 20 combatientes iniciales.

## 2. Economía beta local (implementada en este PR)
| Resultado elegible | XP vigente | Oro de prueba |
|---|---:|---:|
| Victoria | 30 | 20 |
| Empate | 25 | 15 |
| Derrota | 20 | 10 |
| Abandono propio | 0 | 0 |
El oro se concede al finalizar partidas contra IA o en línea según los resultados ya usados por la progresión; no se concede en muerte súbita, abandono de cualquier bando, tutorial ni juego local compartido. La XP anterior no se altera. Las monedas de combate (10 por acción potente, 20 por baja según el motor) son un marcador independiente; no se transfieren a la cartera. El oro comienza en cero para perfiles antiguos, persiste en el mismo navegador y sigue acumulándose al llegar al grado 20. Se reutiliza la deduplicación local de partidas (ventana de 250 identificadores), no apta para comercio. Se retira el indicador de gemas. Ninguna compra, intercambio, canje, saldo real ni cobro está habilitado. No se importará automáticamente este saldo a una economía comercial.
 
## 3. Propuesta de catálogo y progresión
Mantener 2.660 XP para Gran Mariscal en beta y observar el ritmo (aproximadamente 106–107 partidas a 25 XP de media). Separar la XP de temporada de la militar: la primera seguirá avanzando aunque se llegue a Gran Mariscal. Oro ganado, jamás comprado; precios hipotéticos: accesorio sencillo 100, marco nuevo 150, estela 200, aspecto de fichas 300–500. Los marcos y personajes actualmente gratuitos se conservan. Estelas y skins deben mantener identificación de facción, tamaño y legibilidad, y respetar movimiento reducido. Sin cajas de azar, gemas, pago por potencia, niveles comprados o promociones con presión sobre menores. No implementar gasto local hasta inventario seguro; los precios de dinero real se validarán más adelante.

## 4. Componentes físicos por caja
| Componente | Completa | Premium |
|---|---:|---:|
| Caja (objetivo 30 × 25 cm, verificar encaje) | 1 | 1 |
| Tablero 27 hexágonos | 1 cartón rígido | 1 playmat |
| Fichas normales (8 por bando; objetivo 3,5 cm) | 16 | 16 en 3D |
| Cañones (2 por bando) | 4 | 4 en 3D |
| Cartas (28 por bando) | 56 | 56 |
| Fichas de poderes (3 por bando) | 6 | 6 |
| Manual de juego | 1 | 1 |
| Librito de historia (objetivo 6 páginas) | 1 | 1 |
| Tarjeta QR / código individual oculto | 1 | 1 |
| Figura coleccionable 13 cm | 0 | 1 |
| Marcadores de rescate (2 por bando) | 4 propuestos | 4 propuestos |
| Marcadores de carga, rondas y ayudas | definir tras prototipo | definir tras prototipo |
Estrellas impresas en el tablero. Validar si las fichas de poderes tienen un dial o reverso para cargas y si los rescates pueden integrarse a un soporte de jugador. Evaluar inserto, separación de mazos, embalaje, legibilidad y seguridad de piezas antes de cotizar. Sin necesidad de móvil ni reloj en mesa (12 rondas según reglas actuales).
Precio objetivo Completa USD 30; costo ideal USD 12 y máximo de referencia USD 14, sin incluir gastos que aún no se han cotizado. Premium sin precio definitivo; probar dos prototipos de cada edición antes del tiraje. No anunciar códigos canjeables hasta tener el servicio funcional; el QR inicial puede dirigir a la demo.
 
## 5. Siguientes entregas en orden
1. Beta local: comprobar saldo, XP, no duplicación, reinicio de navegador, grado máximo y tienda; comparar PC y móvil. Medir recompensas reales por sesión sin registrar datos personales innecesarios.
2. Cuenta opcional con consentimiento adecuado, perfil adulto y perfiles infantiles; PostgreSQL en Railway. Separar modo invitado de cuenta comercial. Definir migración explícita de XP local sin convertir oro beta en valor.
3. Liquidación autoritativa del servidor: ID de partida único; validación de resultado y elegibilidad, transacción atómica de XP/oro e inventario; evitar doble canje y abuso; práctica IA local no genera saldo comercial verificable. Probar reinicio, reconexión, concurrencia y límites.
4. Catálogo persistente, propiedad y equipamiento: conservar objetos gratuitos; implementar primero estelas, fichas y accesorios; validar que el rival vea los cosméticos permitidos sin cambiar reglas.
5. Lotes y códigos QR de un solo uso global: código secreto oculto y hash en servidor, canje transaccional, trazabilidad por edición y anulación de lotes. Fundador Completa: insignia, marco y reverso; Premium añade figura digital, piezas y escenario. Campaña inaugural solo cuando esté operativa.
6. Pagos directos a precio fijo (sin gemas) después de revisión legal, protección de menores y pruebas de seguridad; después, campaña gratuita y eventualmente versión pagada. Los descuentos físicos son hipótesis posteriores, no canjeables con oro beta.
 
## 6. Criterios de aceptación
Sin cambios a game.js/ai.js; perfiles anteriores conservan XP y adquieren oro inicial cero; tutorial, modo compartido, muerte súbita y abandonos no generan oro de prueba; recargar no repite el abono dentro de la ventana local; rango máximo sigue ganando oro; tienda muestra saldo local sin gemas y sin opción de compra; página comercial anuncia 56 cartas; arte fotográfico se revisará por separado si muestra cantidades antiguas. Ejecutar npm test y una prueba manual móvil y escritorio antes de fusionar.
