// CACHE_NAME is auto-synced from routes.bin + climate-zones.json hash by scripts/sync_public_data.mjs.
const CACHE_NAME = 'japan-rail-v15-283895f8';
const MEDIA_CACHE_NAME = 'japan-rail-media-v5';
const SPLASH_CACHE_NAME = 'japan-rail-splash-v1';
const MAX_MEDIA_ENTRIES = 160;
const MAX_SPLASH_ENTRIES = 4;
const ACTIVE_CACHES = new Set([CACHE_NAME, MEDIA_CACHE_NAME, SPLASH_CACHE_NAME]);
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

function isSplashAsset(pathname) {
  return pathname.startsWith('/splash/');
}

function isMediaAsset(pathname) {
  return (
    pathname.startsWith('/photo/') ||
    pathname.startsWith('/images/attractions/') ||
    pathname.startsWith('/images/thumbs/')
  );
}

function isVersionedDataAsset(pathname) {
  return (
    pathname === '/climate-zones.json' ||
    pathname === '/routes.low.json' ||
    pathname === '/routes.bin' ||
    pathname === '/routes.json' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/icon.svg' ||
    pathname === '/icon-192.png' ||
    pathname === '/icon-512.png' ||
    pathname === '/apple-touch-icon.png' ||
    pathname.startsWith('/textures/') ||
    pathname.startsWith('/i18n/')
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

  // NetworkFirst for top-level HTML navigations; cache each normalized path separately so
  // static SEO subpages never overwrite the root '/' app shell cache entry.
  if (request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    const cacheKey = url.pathname === '/index.html' ? '/' : url.pathname;
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const response = await fetch(request);
          if (response && response.ok && response.type === 'basic') {
            cache.put(cacheKey, response.clone()).catch(() => undefined);
          }
          return response;
        } catch {
          return (
            (await cache.match(cacheKey)) ||
            (await cache.match(request)) ||
            (await cache.match('/')) ||
            Response.error()
          );
        }
      })
    );
    return;
  }

  // CacheFirst for immutable Next.js static bundles (JS/CSS/fonts)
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

  // CacheFirst with tiny cap for active splash poster/video so repeat visits don't re-download MP4s
  if (isSplashAsset(url.pathname) && !request.headers.has('range')) {
    event.respondWith(
      caches.open(SPLASH_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok && response.status === 200 && response.type === 'basic') {
          cache
            .put(request, response.clone())
            .then(() => pruneCache(cache, MAX_SPLASH_ENTRIES))
            .catch(() => undefined);
        }
        return response;
      })
    );
    return;
  }

  // CacheFirst for versioned core JSONs, textures, and capped static photos (bump CACHE_NAME on release)
  const isMedia = isMediaAsset(url.pathname);
  if (!isMedia && !isVersionedDataAsset(url.pathname)) return;

  const targetCache = isMedia ? MEDIA_CACHE_NAME : CACHE_NAME;
  event.respondWith(
    caches.open(targetCache).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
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
  );
});
