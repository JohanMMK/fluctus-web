// Zonnescan-app (PWA) — service worker v1 (geserveerd met Service-Worker-Allowed: /app/) (30-11-2026, Johan). Netwerk eerst; zonder netwerk de laatst geziene versie
// van de app (pagina, iconen, manifest). Gegevens (API) gaan altijd naar het netwerk.
const CACHE = 'zonnescan-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || !u.pathname.startsWith('/app/')) return;
  e.respondWith(fetch(r).then((res) => { const c = res.clone(); caches.open(CACHE).then((x) => x.put(r, c)).catch(() => {}); return res; })
    .catch(() => caches.match(r).then((m) => m || new Response('Offline — open de app opnieuw met internet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))));
});
