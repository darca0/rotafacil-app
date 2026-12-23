// Guarda o app e as bibliotecas para abrir sem sinal. Mapa e rotas não são guardados.
const CACHE = 'rotafacil-v1';
const LIBS = [
  'https://cdn.tailwindcss.com/',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    // guarda a página que registrou o app, seja qual for o nome do arquivo
    const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    await Promise.allSettled([
      ...pages.map(p => c.add(p.url)),
      ...LIBS.map(async url => {
        const req = new Request(url, { mode: 'no-cors' });
        await c.put(req, await fetch(req));
      })
    ]);
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (LIBS.includes(req.url)) {
    e.respondWith(caches.match(req.url, { ignoreVary: true }).then(hit => hit || fetch(req)));
    return;
  }
  if (new URL(req.url).origin !== self.location.origin) return;
  // arquivos do próprio app: rede primeiro, para atualizações chegarem; sem sinal, usa a cópia
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req)));
});
