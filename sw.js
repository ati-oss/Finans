// Filiz service worker: uygulamayı internetsiz de açılır yapar.
// Önce ağdan dener (yeni sürüm hemen gelsin), ağ yoksa son kaydedilen kopyayı verir.
// Kullanıcı verisi burada tutulmaz; o yalnızca tarayıcının localStorage'ında durur.
const CACHE = 'filiz-v1';
const CORE = [
  './', 'index.html', 'ekstre.js', 'manifest.webmanifest',
  'icons/logo.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'i18n/en.js', 'i18n/es.js', 'i18n/pt.js', 'i18n/hi.js', 'i18n/id.js', 'privacy.html'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // Yalnızca kendi dosyalarımız
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const fromCache = () => caches.match(req, { ignoreSearch: true })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  const net = fetch(req);
  // Gelen yeni kopyayı kaydet; tarayıcı bu iş bitmeden service worker'ı durdurmasın
  e.waitUntil(net.then(res => {
    if (res.ok) { const copy = res.clone(); return caches.open(CACHE).then(c => c.put(req, copy)); }
  }).catch(() => {}));
  // Bağlantı takılırsa 3 saniye sonra kayıtlı kopyayı aç; kopya yoksa ağı beklemeye devam et
  const slow = new Promise(r => setTimeout(r, 3000)).then(fromCache).then(hit => hit || net);
  e.respondWith(
    Promise.race([net, slow])
      .catch(() => fromCache().then(hit => hit || Response.error()))
  );
});
