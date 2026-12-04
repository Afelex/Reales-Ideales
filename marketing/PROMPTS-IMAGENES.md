# Prompts de imágenes · Web comercial de Reales Ideales

Guía para generar con ChatGPT (u otra IA de imagen) las imágenes que faltan en la web.
Cada imagen tiene: **nombre de archivo final**, **tamaño**, **referencias** y **prompt**.
Al terminar, guarda los archivos con el nombre indicado en `marketing/media/` para que puedan integrarse.

## Cómo usar esta guía con ChatGPT

1. Abre ChatGPT con generación de imágenes.
2. Pega este mensaje inicial:

   > Lee este documento: https://github.com/Afelex/Reales-Ideales/blob/main/marketing/PROMPTS-IMAGENES.md
   > Abre las imágenes de referencia enlazadas en cada sección y respeta su estilo exacto.
   > Genera las imágenes una por una, en el orden del documento, con el tamaño indicado.

3. Si ChatGPT no puede abrir enlaces, **descarga las referencias y adjúntalas** en el chat junto al prompt.
4. Pide siempre «fondo transparente, PNG» cuando el prompt lo indique.

## Guía de estilo (pegar al inicio de cada prompt)

```
Estilo: figura de plastilina/arcilla artesanal hecha a mano, textura de arcilla visible con huellas suaves,
render 3D cálido tipo stop-motion, iluminación de estudio suave y cálida, colores saturados pero naturales.
Personajes animales antropomorfos tiernos con expresión decidida, ojos negros brillantes, mejillas rosadas.
Uniforme militar histórico (siglo XIX, época de la independencia sudamericana) con charreteras doradas,
bicornio negro con ribete dorado, pluma y flor, faja anudada y bordados textiles andinos
(rombos, zigzag, flores, motivos incaicos). Botas marrones.
Facción Realista: casaca ROJA con dorado. Facción Idealista: casaca AZUL OSCURO con dorado.
Sin texto, sin logotipos, sin marcas de agua.
```

## Referencias de estilo (imágenes oficiales)

| Referencia | Enlace |
|---|---|
| Llama Realista (cuerpo completo) | https://afelex.github.io/Reales-Ideales/marketing/media/llama.webp |
| Gato Realista (cuerpo completo) | https://afelex.github.io/Reales-Ideales/marketing/media/gato-realista.webp |
| Cuy Realista (cuerpo completo) | https://afelex.github.io/Reales-Ideales/marketing/media/cuy-realista.webp |
| Mono Idealista | https://afelex.github.io/Reales-Ideales/marketing/media/mono.webp |
| Tigrillo Idealista | https://afelex.github.io/Reales-Ideales/marketing/media/tigrillo-idealista.webp |
| Ficha circular del gato Idealista | https://afelex.github.io/Reales-Ideales/assets/clay/fichas/idealista-gato.webp |
| Caja oficial | https://afelex.github.io/Reales-Ideales/marketing/media/caja.webp |
| Figura coleccionable (empaque) | https://afelex.github.io/Reales-Ideales/marketing/media/figura-coleccionable.webp |
| Logo | https://afelex.github.io/Reales-Ideales/assets/logo.webp |

---

## A. Personajes transparentes (prioridad alta)

Todas: **PNG con fondo transparente, 1024×1280 px (4:5), personaje de pie, de frente con ligero giro de 3/4,
cuerpo completo de las orejas/plumas a las botas, sin peana ni sombra en el suelo, centrado y con el mismo
encuadre que `llama.webp`.**

### A1. `gato-idealista.webp` — Gato Idealista (para la Edición Premium) ★ imprescindible
Referencias: ficha del gato Idealista + gato Realista (misma anatomía).
```
[Guía de estilo] Gato atigrado naranja con rayas marrones, el MISMO personaje que la referencia del gato
Realista, pero de la facción Idealista: casaca AZUL OSCURO con ribetes y charreteras doradas, faja azul
anudada, bordados andinos en el faldón (rombos rojos, zigzag blanco y amarillo), pantalón crema abombado,
botas marrones, bicornio negro con ribete dorado, flor azul y pluma roja. Brazos cruzados con gesto seguro.
Fondo transparente, PNG, 1024×1280, cuerpo completo, sin peana.
```

### A2. `cuy-idealista-cuerpo.webp`, `llama-idealista.webp` (opcional)
Mismo prompt que A1 cambiando el animal por cuy o llama, tomando como referencia `cuy-realista.webp` /
`llama.webp` y cambiando la casaca a AZUL OSCURO. Sirven para equilibrar 3 + 3 personajes por facción.

---

## B. Producto (prioridad alta)

### B1. `contenido-completa.webp` — Contenido de la Edición Completa (flat lay) · 1600×1200 (4:3)
```
Fotografía cenital (flat lay) de producto sobre una manta tejida andina en tonos crema y terracota, luz
natural cálida de ventana. Contenido ordenado: caja de Reales Ideales (usar referencia de la caja oficial)
abierta a un lado; tablero de cartón rígido desplegado; 20 piezas de juego estilo plastilina (8 rojas y
2 cañones rojos, 8 azules y 2 cañones azules) agrupadas por color; 56 cartas en dos mazos (rojo y azul)
con algunas abiertas en abanico; manual de instrucciones; librito de 6 páginas; tarjeta con código QR;
6 fichas redondas de habilidades especiales (fuego, rayo, hielo, azar). Composición limpia, aspecto de
catálogo profesional, sin texto legible inventado.
```

### B2. `contenido-premium.webp` — Contenido de la Edición Premium · 1600×1200 (4:3)
```
Igual que B1 pero sobre fondo oscuro elegante (madera oscura y tela negra) con detalles dorados:
playmat de neopreno enrollado parcialmente; 20 piezas impresas y pintadas en 3D con acabado detallado;
figura de arcilla de 13 cm de la llama Realista de pie en primer plano (usar referencia llama.webp);
56 cartas, manual, librito, tarjeta QR y 6 fichas de habilidades. Iluminación dramática cálida,
sensación de edición coleccionista de lujo.
```

### B3. `figura-escala.webp` — Figura de 13 cm a escala · 1200×1200 (1:1)
```
Fotografía de producto: figura de arcilla de 13 cm de la llama Realista (referencia llama.webp) sobre una
mesa de madera, junto a una mano adulta y una taza de cerámica andina para mostrar su tamaño real.
Profundidad de campo suave, luz cálida.
```

### B4. `piezas-detalle.webp` — Pieza normal vs. pieza especial (cañón) · 1600×900 (16:9)
```
Macrofotografía de dos piezas de juego estilo plastilina sobre el tablero: una pieza normal roja de un
personaje Realista y un cañón rojo de bronce con ornamentos dorados. Al fondo desenfocado, piezas azules.
```

---

## C. Escenas y portada (prioridad media)

### C1. `portada-escritorio.webp` · 1920×1080 (16:9)
```
[Guía de estilo] Escena horizontal en una plaza colonial andina con montañas nevadas al fondo, flores
fucsias y macetas de cerámica. A la DERECHA del encuadre, la llama Realista (roja) y el gato Idealista
(azul) frente a frente, desafiándose. El tercio IZQUIERDO más oscuro y despejado, para colocar texto encima.
Luz dorada del atardecer.
```

### C2. `portada-movil.webp` · 1080×1350 (4:5)
Mismo prompt que C1 en vertical, con los personajes en la mitad superior y el tercio inferior oscuro y
despejado para texto.

### C3. `familia-jugando.webp` · 1600×1000
```
Fotografía cálida de una familia sudamericana (abuela, padre e hija de 10 años) jugando Reales Ideales en
la mesa del comedor, riendo; tablero y piezas rojas y azules visibles, mantel andino, luz de tarde.
Estilo fotografía publicitaria natural, sin texto.
```

---

## D. Redes sociales (prioridad media)

### D1. `og-compartir.jpg` · 1200×630
```
Imagen promocional horizontal: caja de Reales Ideales (referencia) a la izquierda, la llama Realista y el
gato Idealista a la derecha, fondo de plaza andina desenfocado. Espacio limpio arriba para un titular.
Sin texto inventado (el texto se añade después).
```

---

## Entrega

| Archivo | Prioridad | Dónde se usará |
|---|---|---|
| `gato-idealista.webp` | ★★★ | Edición Premium, figura de 13 cm, facción Idealista |
| `contenido-completa.webp` | ★★★ | Tarjeta Edición Completa |
| `contenido-premium.webp` | ★★★ | Tarjeta Edición Premium |
| `figura-escala.webp` | ★★ | Bloque figura de 13 cm |
| `piezas-detalle.webp` | ★★ | Sección «Cómo se juega» |
| `portada-escritorio.webp`, `portada-movil.webp` | ★★ | Portada |
| `familia-jugando.webp` | ★ | Sección «Diseñado para compartir» |
| `og-compartir.jpg` | ★ | Vista previa en WhatsApp y redes |

Sube los archivos a `marketing/media/` (o envíalos en el chat) y se integrarán en la web
optimizados a WebP en varios tamaños.
