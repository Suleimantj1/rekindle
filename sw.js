// Rekindlee service worker. Keeps the app usable offline after the first visit.
// Everything is stored on the device; the worker never sends your data anywhere.
var CACHE = 'rekindlee-v3';
var PRECACHE = ['./', './manifest.json', './icon.svg'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // Each file is added on its own, so one missing file cannot stop the worker installing.
      return Promise.all(PRECACHE.map(function (url) {
        return fetch(url).then(function (res) {
          return res.ok ? cache.put(url, res) : null;
        }).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Stale while revalidate for same-origin GET requests.
self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) { return; }
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req).then(function (cached) {
        var network = fetch(req).then(function (res) {
          if (res.ok) { cache.put(req, res.clone()); }
          return res;
        });
        if (cached) {
          network.catch(function () {});
          return cached;
        }
        return network;
      });
    })
  );
});
