// Rafım: uygulama dosyalarını telefonda tutar, internetsiz açılır.
// Veriler (filmler, kitaplar, anahtar) burada değil, telefonun kendi deposunda.
const SURUM = 'rafim-1';
const DOSYALAR = ['./', 'index.html', 'manifest.json', 'ikon-192.png', 'ikon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    // önce ağ (yeni sürüm gelsin), yoksa telefondaki kopya
    e.respondWith(fetch(r).then(res => { const k = res.clone(); caches.open(SURUM).then(c => c.put(r, k)); return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || caches.match('index.html'))));
  } else if (/^(upload\.wikimedia\.org|covers\.openlibrary\.org|books\.google\.com|books\.googleusercontent\.com|fonts\.(googleapis|gstatic)\.com)$/.test(u.hostname)) {
    // kapaklar ve yazı tipleri: bir kez indir, sonra telefondan
    e.respondWith(caches.open(SURUM + '-ek').then(c => c.match(r).then(x => x || fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }))));
  }
});
