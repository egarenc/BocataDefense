/**
 * Service Worker mínimo de Bocata Defense para habilitar la instalación PWA nativa
 * en todos los navegadores móviles sin retener caché antigua tras futuras actualizaciones.
 */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request));
});
