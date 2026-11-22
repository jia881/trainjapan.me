const CACHE_NAME = 'japan-rail-v7';
const PRECACHE_URLS = [
  '/',
  '/climate-zones.json',
  '/routes.low.json',
  '/manifest.webmanifest',
  '/icon.svg',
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
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

function isImmutableBundle(pathname) {
  return pathname.startsWith('/_next/static/');
}

function isSwrAsset(pathname) {
  return (
    pathname === '/climate-zones.json' ||
    pathname === '/routes.low.json' ||
    pathname === '/routes.json' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/icon.svg' ||
    pathname.startsWith('/photo/') ||
    pathname.startsWith('/images/attractions/')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/_next/webpack-hmr')) return;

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

  if (!isSwrAsset(url.pathname)) return;

  // Stale-while-revalidate for map geometry, climate zones, and static photos
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      const networkPromise = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            cache.put(request, response.clone()).catch(() => undefined);
          }
          return response;
        })
        .catch(() => undefined);

      return cached || (await networkPromise) || Response.error();
    })
  );
});
