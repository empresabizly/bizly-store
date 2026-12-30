// Service worker mínimo: permite que el navegador ofrezca "Instalar app".
// No guarda nada en caché a propósito, para que los clientes siempre vean
// el catálogo y los precios actualizados.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {
  // Sin lógica: la petición sigue su curso normal a la red.
});
