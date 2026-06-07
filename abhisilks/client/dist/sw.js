// AbhiSilks Service Worker — Section A3
// Cache strategy:
//   App shell    → cache first
//   Product imgs → stale while revalidate
//   API calls    → network first with fallback
//   Offline      → show cached products/orders

const CACHE_NAME    = 'abhisilks-v1';
const SHELL_URLS    = ['/', '/offline.html'];
const API_PREFIX    = '/api/';
const IMG_DOMAINS   = ['res.cloudinary.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);

  // Skip non-GET and chrome-extension requests
  if (request.method !== 'GET' || url.protocol === 'chrome-extension:') return;

  // API: network first, fallback to cache
  if (url.pathname.startsWith(API_PREFIX)) {
    e.respondWith(networkFirst(request));
    return;
  }

  // Product images (Cloudinary): stale while revalidate
  if (IMG_DOMAINS.some(d => url.hostname.includes(d))) {
    e.respondWith(staleWhileRevalidate(request));
    return;
  }

  // App shell + static assets: cache first
  e.respondWith(cacheFirst(request));
});

// Network first — tries network, falls back to cache
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request);
    return cached || new Response(JSON.stringify({ offline: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

// Cache first — serves from cache, fetches if missing
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return caches.match('/') || new Response('Offline', { status: 503 });
  }
}

// Stale while revalidate — serves cache immediately, updates in background
async function staleWhileRevalidate(request) {
  const cache  = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request).then(response => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => null);
  return cached || fetchPromise;
}

// Background sync — queue failed actions, retry when online
self.addEventListener('sync', (e) => {
  if (e.tag === 'sync-actions') {
    e.waitUntil(syncQueuedActions());
  }
});

async function syncQueuedActions() {
  // Retrieve queued actions from IndexedDB and retry
  // Implementation: store failed mutations in IDB, retry here
}
