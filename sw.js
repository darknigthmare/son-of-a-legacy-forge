const CACHE = 'legacy-forge-v1.8.0';
const CACHE_PREFIX = 'legacy-forge-';
const APP_SHELL = './index.html';
const CORE_ASSETS = [
  './', './index.html', './styles.css', './manifest.webmanifest', './icon.svg',
  './src/voyages.js', './assets/routes.webp', './assets/reunion.webp', './assets/relics.webp',
  './device.css', './quay.css', './assets/ark.webp', './assets/harbour.webp', './src/device.js', './src/quay.js',
  './academy.css', './inheritance.css', './src/academy.js', './src/inheritance.js',
  './assets/sentinels.webp', './assets/swarm.webp', './assets/watchers.webp', './assets/flight.webp', './assets/crossroads.webp',
  './bench.css', './src/bench.js', './src/legend.js', './src/pure.js', './assets/legend.webp', './assets/dive.webp', './assets/guard.webp',
  './assets/dash.webp', './assets/awaken.webp', './assets/rise.webp',
  './assets/epilogues.webp', './assets/embers.mp3', './assets/cradle.mp3', './assets/depths.mp3', './assets/siege.mp3',
  './expansion.css', './src/weather.js', './src/expansion.js',
  './assets/lost.webp', './assets/lost-bosses.webp', './assets/plant.webp', './assets/pass.webp', './assets/windup.webp', './assets/release.webp',
  './src/main.js', './src/data.js', './src/utils.js', './src/validation.js',
  './src/storage.js', './src/render.js', './src/fusion.js', './src/audio.js',
  './src/signatures.js', './src/story.js', './src/reverse.js', './src/journal.js',
  './assets/stride.webp', './assets/strike.webp', './assets/motion.webp', './assets/chroniques.webp', './assets/ascended.webp',
  './src/arena.js', './src/art.js', './assets/forge.webp', './assets/heirs.webp',
  './assets/origins.webp', './assets/realms.webp', './assets/sprites.webp', './assets/upgrades.webp', './assets/endings.webp', './assets/bosses.webp'
];
const CORE_URLS = new Set(CORE_ASSETS.map(asset => new URL(asset, self.location.href).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function networkFirstNavigation(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    const url = new URL(request.url);
    const scope = new URL(self.registration.scope);
    const shell = new URL(APP_SHELL, scope);
    const isShell = (url.pathname === scope.pathname || url.pathname === shell.pathname) &&
      response.headers.get('content-type')?.includes('text/html');
    if (response.ok && isShell) {
      await cache.put(APP_SHELL, response.clone());
    }
    return response;
  } catch {
    return (await cache.match(APP_SHELL)) || Response.error();
  }
}

async function networkFirstAsset(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }
  if (CORE_URLS.has(request.url)) event.respondWith(networkFirstAsset(request));
});
