const CACHE_NAME = 'help-orcamentos-pro-v19';
const ARQUIVOS_CACHE = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './style.css',
  './dados-categorias.js',
  './dados-eletrica.js',
  './dados-hidraulica.js',
  './dados-drywall.js',
  './dados-pintura.js',
  './dados-alvenaria.js',
  './dados-ar-condicionado.js',
  './logo-data.js',
  './pdf.js',
  './app.js?v=4.2',
  './pro.js?v=4.2',
  './auth.js?v=4.3',
  './clientes.js?v=4.3',
  './cloud.js?v=4.2',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ARQUIVOS_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((nomes) =>
      Promise.all(
        nomes.filter((nome) => nome.startsWith('help-orcamentos-pro-') && nome !== CACHE_NAME).map((nome) => caches.delete(nome))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).hostname.endsWith('.supabase.co')) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(CACHE_NAME).then(cache => cache.match('./index.html'))));
    return;
  }
  event.respondWith(
    caches.open(CACHE_NAME).then(cache => cache.match(event.request)).then((respostaCache) => {
      if (respostaCache) return respostaCache;
      return fetch(event.request).catch(() => event.request.mode === 'navigate' ? caches.open(CACHE_NAME).then(cache => cache.match('./index.html')) : Response.error());
    })
  );
});
