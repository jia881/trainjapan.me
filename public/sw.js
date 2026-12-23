const CACHE_NAME = 'japan-rail-v9';
const MEDIA_CACHE_NAME = 'japan-rail-media-v1';
const MAX_MEDIA_ENTRIES = 120;
const ACTIVE_CACHES = new Set([CACHE_NAME, MEDIA_CACHE_NAME]);
const PRECACHE_URLS = [
  '/',
  '/climate-zones.json',
  '/routes.low.json',
  '/manifest.webmanifest',
  '/icon.svg',
  '/icon-192.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => undefined)
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !ACTIVE_CACHES.has(k)).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

function isImmutableBundle(pathname) {
  return pathname.startsWith('/_next/static/');
}

function isMediaAsset(pathname) {
  return (
    pathname.startsWith('/photo/') ||
    pathname.startsWith('/images/attractions/') ||
    pathname.startsWith('/images/thumbs/')
  );
}

function isCoreSwrAsset(pathname) {
  return (
    pathname === '/climate-zones.json' ||
    pathname === '/routes.low.json' ||
    pathname === '/routes.json' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/icon.svg' ||
    pathname === '/icon-192.png' ||
    pathname === '/icon-512.png' ||
    pathname === '/apple-touch-icon.png' ||
    pathname.startsWith('/textures/')
  );
}

async function pruneCache(cache, maxEntries) {
  const keys = await cache.keys();
  const excess = keys.length - maxEntries;
  if (excess <= 0) return;
  for (let i = 0; i < excess; i++) {
    await cache.delete(keys[i]);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/_next/webpack-hmr')) return;

  // NetworkFirst for top-level HTML navigations with offline fallback to precached '/'
  if (request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const response = await fetch(request);
          if (response && response.ok && response.type === 'basic') {
            cache.put('/', response.clone()).catch(() => undefined);
          }
          return response;
        } catch {
          return (await cache.match(request)) || (await cache.match('/')) || Response.error();
        }
      })
    );
    return;
  }

  // CacheFirst for content-hashed immutable Next.js static bundles (JS/CSS/fonts)
  if (isImmutableBundle(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          cache.put(request, response.clone()).catch(() => undefined);
        }
        return response;
      })
    );
    return;
  }

  const isMedia = isMediaAsset(url.pathname);
  if (!isMedia && !isCoreSwrAsset(url.pathname)) return;

  const targetCache = isMedia ? MEDIA_CACHE_NAME : CACHE_NAME;

  // Stale-while-revalidate for map geometry, climate zones, textures, and capped static photos
  event.respondWith(
    caches.open(targetCache).then(async (cache) => {
      const cached = await cache.match(request);
      const networkPromise = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const putTask = cache.put(request, response.clone());
            if (isMedia) {
              putTask.then(() => pruneCache(cache, MAX_MEDIA_ENTRIES)).catch(() => undefined);
            } else {
              putTask.catch(() => undefined);
            }
          }
          return response;
        })
        .catch(() => undefined);

      return cached || (await networkPromise) || Response.error();
    })
  );
});
