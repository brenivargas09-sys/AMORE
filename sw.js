/* AMORA STUDIO · PWA OFFLINE-FIRST */
const CACHE_NAME = 'amora-studio-cache-v58';
const SHELL = [
  './', './index.html', './styles.css', './app.js', './qrcode.js', './amora-integral.js', './manifest.json',
  './invitacion.html', './invitacion.js', './music-player.js', './musica/piano-romantico.wav', './musica/vals-de-amor.wav', './musica/suave-recuerdo.wav', './musica/te-esperaba.m4a', './musica/todo-cambio.m4a', './musica/que-mas-puedo-pedir.m4a', './musica/banda-ms-solo-con-verte.mp4', './publica/index.html',
  './publica/estilos.css', './publica/styles.css', './publica/invitacion.html', './publica/invitacion.js',
  './ejemplo-boda/index.html', './icons/favicon.png', './icons/icon-192.png',
  './icons/icon-512.png', './collage-boda.jpg',
  './login.html', './panel-cliente.html', './panel-admin.html', './cuenta.css', './cuenta-tema.js', './api-service.js',
  './fotos/foto-01.jpg', './fotos/foto-03.jpg', './fotos/foto-04.jpg',
  './fotos/foto-06.jpg', './fotos/foto-08.jpg', './fotos/foto-09.jpg',
  './fotos/foto-10.jpg', './fotos/foto-11.jpg',
  './tienda/adorno-ramo.jpg', './tienda/adorno-arco.jpg',
  './tienda/adorno-velas.jpg', './tienda/adorno-centro.jpg',
  './tienda/adorno-luminaria.jpg', './tienda/adorno-topper.jpg',
  './fotos/google-boda-1.jpg', './fotos/google-boda-2.jpg', './fotos/google-boda-3.jpg'
];
const APP_CODE = new Set(['', 'index.html', 'styles.css', 'app.js', 'qrcode.js', 'manifest.json', 'invitacion.html', 'invitacion.js', 'amora-integral.js', 'music-player.js', 'publica-url.txt', 'login.html', 'panel-cliente.html', 'panel-admin.html', 'cuenta.css', 'cuenta-tema.js', 'api-service.js']);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const results = await Promise.allSettled(SHELL.map(path => cache.add(path)));
    const failed = results.filter(result => result.status === 'rejected').length;
    if (failed) console.warn('[AMORA PWA] Recursos que no pudieron precargarse:', failed);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('amora-studio-cache-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

function relativePath(url) {
  const base = new URL(self.registration.scope).pathname;
  return new URL(url).pathname.slice(base.length);
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // La API (Node/Express) nunca se cachea: siempre debe ir a la red.
  if (url.pathname.startsWith('/api/') || url.port === '3000') return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match(request)) || (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  const path = relativePath(request.url);
  if (APP_CODE.has(path)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match(request)) || (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      return Response.error();
    }
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) if ('focus' in client) return client.focus();
    return self.clients.openWindow('./');
  })());
});
