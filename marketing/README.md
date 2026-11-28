# Web comercial de Reales Ideales

Ruta pública prevista: https://afelex.github.io/Reales-Ideales/marketing/

Esta carpeta es independiente del juego. Edita `index.html`, `styles.css` y `app.js`. `media/` contiene las imágenes comerciales aprobadas, no reemplazarlas con arte inventado. La caja original está dividida en seis fragmentos binarios debido al límite del conector de subida; se reconstruye sin pérdidas en app.js. Las figuras JPG con fondo blanco se recortan en el navegador mediante transparencia de fondo conectado a bordes. Los vídeos originales se sirven desde assets/ del juego. Mantener la demo actual y distinguir funciones previstas (multijugador online, premios y puntos persistentes) de las disponibles. No publicar precios ni disponibilidad sin confirmación. Para colaboradores: trabajar en esta carpeta y crear un PR, sin modificar el juego.

## Facciones (v2)
Los personajes de las facciones se muestran de cuerpo completo (`.lineup` / `.hero-fig`). Para añadir el **cuy** y el **gato realistas**, sube `media/cuy-realista.webp` y `media/gato-realista.webp` (cuerpo completo, fondo transparente, estilo de `llama.webp`) y añade un `<figure class="hero-fig side">` en el lugar marcado con un comentario en `index.html`. No usar fichas circulares en esa sección.
Las versiones `.webp` y `-720.webp` de `media/` son copias optimizadas de los JPG/PNG originales, que se conservan sin cambios.
