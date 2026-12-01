/* Service worker de Garbanzo negro.
   Cambie VERSION cuando modifique archivos para que todos los dispositivos reciban la nueva versión. */
const VERSION = 'v1';
const CACHE = 'garbanzo-negro-' + VERSION;

const RECURSOS = [
  './',
  'index.html',
  'styles.css',
  'ronda.js',
  'app.js',
  'manifest.webmanifest',
  'data/objetos.json',
  'fonts/fraunces-400.woff2',
  'fonts/fraunces-600.woff2',
  'fonts/fraunces-700.woff2',
  'fonts/source-sans-3-400.woff2',
  'fonts/source-sans-3-600.woff2',
  'fonts/source-sans-3-700.woff2',
  'icons/favicon.svg',
  'icons/favicon-32.png',
  'icons/logo.svg',
  'icons/logo-transparente.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];

// Al instalar se guarda todo, incluidas las imágenes que aparecen en data/objetos.json
// (así no hace falta listarlas aquí una por una).
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(RECURSOS.map((url) => new Request(url, { cache: 'reload' })));
    const respuesta = await cache.match('data/objetos.json');
    const datos = await respuesta.json();
    const imagenes = [...new Set(datos.objetos.map((o) => o.imagen))];
    await cache.addAll(imagenes.map((url) => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((c) => c.startsWith('garbanzo-negro-') && c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

// Primero la copia guardada (funciona sin conexión); en segundo plano se actualiza desde la red.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const guardada = await cache.match(req, { ignoreSearch: true });

      const deRed = fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      }).catch(() => undefined);

      if (guardada) {
        event.waitUntil(deRed);
        return guardada;
      }
      const res = await deRed;
      if (res) return res;
      // Sin conexión y sin copia: si se abre la app por otra ruta, se muestra la portada.
      const portada = req.mode === 'navigate' ? await cache.match('index.html') : undefined;
      return portada || new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    })
  );
});
