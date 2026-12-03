'use strict';

const scope = new URL(self.registration.scope);
const cachePrefix = 'reales-ideales:' + scope.href + ':';
const cacheName = cachePrefix + 'v24';
const entry = new URL('./', scope).href;

const shell = [
  './', 'manifest.webmanifest', 'pwa.js', 'app.js', 'game.js', 'ai.js', 'combat-fx.js',
  'fx.js', 'tutorial.js', 'progression.js', 'marcos.js', 'sala.js', 'online.js', 'avatar-shop.js', 'avatar-shop.css', 'avatar-shop-art.css', 'styles.css', 'online.css', 'sala.css', 'tutorial.css',
];
const art = (folder, names, extension = 'webp') => names.map(name => `assets/${folder}/${name}.${extension}`);
const animals = ['cuy', 'gallo', 'gato', 'guacamayo', 'llama', 'mono', 'rana', 'tigrillo'];
const offlineFiles = new Set([
  ...shell,
  ...art('avatars/ui', ["boton-azul","boton-activo","boton-deluxe","tarjeta-azul","placa-titulo","placa-bronce","icono-fondos","icono-banderas","icono-efectos","icono-accesorios","icono-deluxe","moneda","gema"]),
  'assets/logo.webp', 'assets/escenario/campo-andino-casillas.js', 'assets/vendor/pixi-8.19.0.min.js',
  ...art('pwa', ['icon-192', 'icon-512', 'icon-maskable-512'], 'png'),
  ...art('clay', ['campo-jardin', 'cordon', 'dorso-idealista', 'dorso-realista', 'flor', 'jardin-derecho',
    'jardin-izquierdo', 'portada-jardin', 'portada-vertical', 'relieve', 'terracota']),
  ...art('clay/emblemas', ['boost', 'cannon', 'decisive', 'idealista', 'major', 'realista', 'rescate', 'turno', 'weaken']),
  ...art('clay/fichas', ['idealista', 'realista'].flatMap(faction => animals.map(animal => `${faction}-${animal}`))),
  ...art('escenario', ['campo-andino-fondo', 'campo-andino-poster']),
  ...art('lobby', ['cabecera-cielo', 'llama', 'otorongo', 'plaza-andina', 'tejido']),
  ...art('poderes', ['electric', 'fire', 'frost', 'random']),
  ...art('sala', ['cordon-tejido', 'esquina-dorada', 'fondo-pastel']),
  ...art('sala/ui', ['emblema-1vs1', 'estado-listo', 'estado-preparando', 'estado-vacio', 'marco-personaje-idealista',
    'marco-personaje-realista', 'marco-personaje-vacio', 'placa-jugador', 'sello-nivel', 'xp-carril', 'xp-relleno']),
  ...art('sala/ui', [
    'barra-grado', 'boton-amarillo', 'boton-azul', 'boton-morado',
    'boton-salir', 'boton-vamos', 'boton-verde', 'campo-mensaje',
    'cinta-mapa', 'estandarte-idealista', 'estandarte-realista', 'fila-modo',
    'fila-modo-elegida', 'globo-cambiar', 'icono-cambiar-personaje', 'icono-chat',
    'icono-enviar', 'icono-modo-clasico', 'icono-modo-muerte-subita', 'icono-modo-no-especiales',
    'icono-modo-no-tiempo', 'laurel', 'marca-elegido', 'marco-chat',
    'marco-mapa', 'montanas-panel', 'panel-chat', 'panel-modos',
    'pestana', 'pestana-activa', 'rayos-titulo', 'tarjeta-personaje-elegida',
    'tarjeta-personaje-idealista', 'tarjeta-personaje-realista', 'titulo-panel', 'ventana',
  ], 'png'),
  ...art('sala/duelo', ['montanas-del-duelo']),
  ...art('sala/duelo', ['cambiar-especial', 'cambiar-personaje', 'cinta-versus', 'estado-amarillo',
    'estado-verde', 'estado-flechas', 'liston', 'panel-idealista', 'panel-realista', 'salir'], 'png'),
  ...art('sala/marcos', ['idealista', 'realista'].flatMap(side =>
    ['rayos', 'castillo', 'fuego', 'espacio', 'sol', 'luna'].map(theme => side + '-' + theme))),
  ...art('sala/personajes', [
    'idealista-cuy', 'idealista-gallo', 'idealista-gato', 'idealista-guacamayo',
    'idealista-llama', 'idealista-mono', 'idealista-sapo', 'idealista-tigrillo',
    'realista-cuy', 'realista-gallo', 'realista-gato', 'realista-guacamayo',
    'realista-llama', 'realista-mono', 'realista-sapo', 'realista-tigrillo',
  ]),
  ...art('ui', ['boton-dorado']),
  ...art('ui/floral', ['conejo-amigos', 'conejo-avatar', 'conejo-clasificacion', 'conejo-logros', 'conejo-reportar',
    'conejo-salir', 'filtro-activo', 'filtro-normal', 'flores-titulo', 'inicio-combate', 'inicio-opciones', 'inicio-tutorial',
    'sala-azul', 'sala-crear', 'sala-entrar', 'sala-enviar', 'sala-terracota', 'textura-azul', 'textura-terracota']),
  ...art('ui/hud', ['atacar', 'casilla-azul', 'casilla-roja', 'casilla-verde', 'fin-turno', 'fuego', 'lupa',
    'marco', 'moneda', 'mover', 'opciones', 'ranura-carta'], 'png'),
  ...art('v014', ['canon', 'canon-idealista', 'cartas-aprobadas', 'exploracion']),
].map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...offlineFiles].map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('Range')) return;
  const url = new URL(request.url);
  url.search = '';
  const isEntry = request.mode === 'navigate' && (url.href === entry || url.href === new URL('index.html', scope).href);
  if (!isEntry && !offlineFiles.has(url.href)) return;
  const key = isEntry ? entry : url.href;

  // La web sigue leyendo la última publicación. La copia instalada se usa al perder la red.
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) ?? Response.error();
  }));
});
