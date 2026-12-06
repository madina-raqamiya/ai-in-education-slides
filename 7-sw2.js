/* نسخة الشبكة أولاً: الملفات الطازجة دائماً عند الاتصال، ونسخة محفوظة للفتح بدون إنترنت */
var CACHE = 'aiedu-shell-v1';
var SHELL = ['./', 'index.html', 'slides.js', 'app.js', '73-home.jpg',
  '105-Tajawal-Regular.ttf', '106-Tajawal-Bold.ttf', '107-Tajawal-ExtraBold.ttf'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL);
  }).catch(function () {}).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u;
  try { u = new URL(req.url); } catch (err) { return; }
  if (u.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok && res.type === 'basic' && req.url.indexOf('?r=') === -1) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (m) {
        return m || caches.match('index.html');
      });
    })
  );
});
