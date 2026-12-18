// Mantém esta calculadora funcionando sem internet.
// Ao alterar arquivos, troque a versão abaixo (ex.: -v2, -v3...) para o
// aparelho pegar a versão nova em vez de ficar preso na antiga em cache.
const PREFIXO = 'calc-furos-balanceamento-';
// Cache interno: esta versão é separada da versão mostrada na capa.
const VERSAO = PREFIXO + 'v2';
const ARQUIVOS = [
  './', 'index.html', 'manifest.webmanifest',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'icons/maskable-192.png', 'icons/maskable-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Apaga só caches antigos DESTA calculadora: os outros apps do Eddie
  // dividem o mesmo domínio (mafesil.github.io) e têm caches próprios.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXO) && k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const fonte = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (fonte) {
    // Fonte Montserrat: usa o cache se já baixou; sem rede e sem cache,
    // o CSS cai para a fonte do sistema (fallback já previsto no index).
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
      const copia = resp.clone();
      caches.open(VERSAO).then(c => c.put(e.request, copia));
      return resp;
    })));
    return;
  }
  if (url.origin !== self.location.origin) return;
  // Rede primeiro: com internet, sempre a versão mais nova (nunca fica
  // preso numa antiga); sem internet, serve a cópia guardada.
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) {
        const copia = r.clone();
        caches.open(VERSAO).then(c => c.put(e.request, copia));
      }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then(r => r || caches.match('index.html')))
  );
});
