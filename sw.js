// Rafım: uygulama dosyalarını telefonda tutar, internetsiz açılır.
// Veriler (filmler, kitaplar, anahtar) burada değil, telefonun kendi deposunda.
const SURUM = 'rafim-2';
const KAPAK = 'rafim-kapak'; // sürüm değişse de silinmez
const DOSYALAR = ['./', 'index.html', 'manifest.json', 'ikon-192.png', 'ikon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM && x !== KAPAK).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
// bir kez indir, sonra telefondan
async function sakla(e, istek) {
  const c = await caches.open(KAPAK), x = await c.match(e.request.url);
  if (x) return x;
  const res = await fetch(istek);
  if (res.ok || res.type === 'opaque') e.waitUntil(c.put(e.request.url, res.clone()).catch(() => {}));
  return res;
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    // önce ağ (yeni sürüm gelsin), yoksa telefondaki kopya
    e.respondWith(fetch(r).then(res => { const k = res.clone(); caches.open(SURUM).then(c => c.put(r, k)); return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || caches.match('index.html'))));
  } else if (/^(upload\.wikimedia\.org|covers\.openlibrary\.org)$/.test(u.hostname)) {
    // CORS ile iste: hata cevabı kapak sanılıp saklanmasın
    e.respondWith(sakla(e, new Request(r.url, { mode: 'cors', credentials: 'omit' })));
  } else if (/^(books\.google\.com|books\.googleusercontent\.com|fonts\.(googleapis|gstatic)\.com)$/.test(u.hostname)) {
    e.respondWith(sakla(e, r));
  }
});
