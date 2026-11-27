/* Service worker Академии.
   Оболочка (загрузчик, вход, иконки) в кэше; страницу мини-аппа загрузчик сохраняет сам. Без сети откроется последняя версия.
   Иконки, вход, манифест: из кэша. API (POST) не трогаем: очередь отметок уже есть в самом мини-аппе. */
const V = 'km-pwa-v3';
const SHELL = ['./', 'index.html', 'login.html', 'manifest.webmanifest', 'pwa-shim.js', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;

  // страницы: сеть, при ошибке кэш (сам мини-апп загрузчик кэширует отдельно)
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(r, copy)); }
        return res;
      }).catch(() => caches.match(r).then((m) => m || caches.match('index.html')))
    );
    return;
  }
  // статика оболочки: кэш, потом сеть
  if (SHELL.some((x) => new URL(x, self.location).pathname === u.pathname)) {
    e.respondWith(caches.match(r).then((m) => m || fetch(r)));
  }
});
