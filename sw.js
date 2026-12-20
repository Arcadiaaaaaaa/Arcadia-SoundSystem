/* SoundSystem · service worker: guarda la app en el teléfono para usarla sin internet.
   Cambia VERSION cuando quieras forzar que todos reciban una versión nueva. */
const VERSION = 'ss-v1';
const SHELL = ['./', 'index.html', 'perfil-base.js', 'icono-180.png', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const nav = req.mode === 'navigate';
  e.respondWith((async () => {
    // navegación: ignora ?a=artista para encontrar el index guardado
    const cached = await caches.match(nav ? 'index.html' : req);
    const update = fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(nav ? 'index.html' : req, copy));
      }
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(update); return cached; }   // abre al instante; se actualiza para la próxima vez
    return (await update) || new Response('Sin conexión', { status: 503 });
  })());
});
