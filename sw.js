// Caches the app shell so Bloom opens offline. Bump CACHE when files change.
// Requests to the sign-in service (supabase.co) are never touched here.
var CACHE = 'bloom-v22';
var FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'clinic.html', 'clinic.js', 'clinic-data.js', 'clinic-face.js'];
var STATIC_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var ours = url.origin === location.origin;
  if (!ours && STATIC_HOSTS.indexOf(url.hostname) < 0) return;
  e.respondWith(
    fetch(req).then(function (r) {
      if (r.ok || r.type === 'opaque') { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return r;
    }).catch(function () {
      return caches.match(req).then(function (m) { return m || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()); });
    })
  );
});
