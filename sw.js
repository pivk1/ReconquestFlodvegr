// Service worker aplikacije Flóðvegr za igralce (nastane pri gradnji; različica sledi vsebini lupine).
const VERSION = "cec18c7baceba15d";
const SHELL = ["app.css","app.js","ikona-192.png","ikona-512.png","ikona-apple.png","ikona-maskable.png","index.html","liki/list.webp","manifest.webmanifest","zemljevidi/igralski-mali.webp","zemljevidi/igralski.webp"];
const SHELL_CACHE = 'flodvegr-lupina-' + VERSION;
const FONTS = 'flodvegr-pisave';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('flodvegr-lupina-') && k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    const scope = new URL(self.registration.scope);
    if (!url.pathname.startsWith(scope.pathname)) return;
    const path = decodeURIComponent(url.pathname.slice(scope.pathname.length));
    // vsebino (igralci.json) in knjigo shranjuje aplikacija sama (data.ts)
    if (path === 'igralci.json' || path.startsWith('knjiga/')) return;
    if (req.mode === 'navigate') {
      if (path !== '' && path !== 'index.html') return;
      e.respondWith(caches.match(new URL('index.html', scope).href, { cacheName: SHELL_CACHE }).then((r) => r || fetch(req)));
      return;
    }
    if (!SHELL.includes(path)) return;
    e.respondWith(caches.match(req, { cacheName: SHELL_CACHE, ignoreSearch: true }).then((r) => r || fetch(req)));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(FONTS).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const r = await fetch(req);
        if (r.ok || r.type === 'opaque') c.put(req, r.clone());
        return r;
      }),
    );
  }
});
