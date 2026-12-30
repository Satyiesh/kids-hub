/* Offline support. Network first (so updates show up as soon as she is online),
   falling back to the saved copy when there is no internet.
   When you add or rename a file, add it to FILES and bump CACHE. */
var CACHE = 'kids-hub-v2.6';
var FILES = [
  './',
  'index.html',
  'manifest.json',
  'css/app.css',
  'js/core.js',
  'js/hub.js',
  'img/icon-180.png',
  'img/icon-512.png',
  'data/tiles.json',
  'data/videos.json',
  'data/abc.json',
  'data/songs.json',
  'data/numbers.json',
  'data/sketch.json', 'data/learn.json',
  'data/quiz/colours.json', 'data/quiz/shapes.json', 'data/quiz/animals.json',
  'data/quiz/foods.json', 'data/quiz/vehicles.json',
  'data/quiz/faces.json', 'data/quiz/body.json',
  'games/videos/', 'games/videos/index.html', 'games/videos/game.js',
  'games/draw/', 'games/draw/index.html', 'games/draw/game.js',
  'games/sketch/', 'games/sketch/index.html', 'games/sketch/game.js', 'games/sketch/learn.js',
  'games/abc/', 'games/abc/index.html', 'games/abc/game.js',
  'games/count/', 'games/count/index.html', 'games/count/game.js',
  'games/memory/', 'games/memory/index.html', 'games/memory/game.js',
  'games/piano/', 'games/piano/index.html', 'games/piano/game.js',
  'games/quiz/', 'games/quiz/index.html', 'games/quiz/game.js',
  'grownups/index.html', 'grownups/settings.js',
  'grownups/marathi.html', 'grownups/marathi.js'
];
var TIMEOUT_MS = 4000; // slow Wi-Fi: use the saved copy instead of waiting

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.url.indexOf(self.location.origin) !== 0) return; // YouTube etc. go straight through

  e.respondWith(new Promise(function (resolve) {
    var settled = false;
    function fromCache() {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('index.html'); });
    }
    var timer = setTimeout(function () {
      fromCache().then(function (hit) { if (hit && !settled) { settled = true; resolve(hit); } });
    }, TIMEOUT_MS);

    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      clearTimeout(timer);
      if (!settled) { settled = true; resolve(res); }
    }).catch(function () {
      clearTimeout(timer);
      fromCache().then(function (hit) {
        if (!settled) { settled = true; resolve(hit || new Response('Offline', { status: 503 })); }
      });
    });
  }));
});
