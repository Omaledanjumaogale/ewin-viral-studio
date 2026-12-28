/* E-WIN Viral Studio service worker: offline app shell, cached pages and images. */
const VERSION = 'v7';
const CACHE_PREFIX = 'ewin-viral-studio-';
const STATIC_CACHE = `${CACHE_PREFIX}static-${VERSION}`;
const PAGES_CACHE = `${CACHE_PREFIX}pages-${VERSION}`;
const IMAGES_CACHE = `${CACHE_PREFIX}images-${VERSION}`;
const OFFLINE_URL = '/offline';
const PRECACHE_STATIC = ['/offline', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];
const PRECACHE_PAGES = ['/', '/studio', '/guide', '/marketplace'];

self.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const staticCache = await caches.open(STATIC_CACHE);
			await Promise.allSettled(PRECACHE_STATIC.map((url) => staticCache.add(new Request(url, { cache: 'reload' }))));
			const pageCache = await caches.open(PAGES_CACHE);
			await Promise.allSettled(PRECACHE_PAGES.map((url) => pageCache.add(new Request(url, { cache: 'reload' }))));
		})()
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keep = [STATIC_CACHE, PAGES_CACHE, IMAGES_CACHE];
			const keys = await caches.keys();
			await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && !keep.includes(key)).map((key) => caches.delete(key)));
			await self.clients.claim();
		})()
	);
});

self.addEventListener('message', (event) => {
	if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* Focus an open tab or open the URL when a system popup is clicked. */
self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const target = (event.notification.data && event.notification.data.url) || '/';
	event.waitUntil(
		(async () => {
			const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
			for (const client of all) {
				if ('focus' in client) {
					if ('navigate' in client && target && client.url.indexOf(target) === -1) {
						try {
							await client.focus();
						} catch {
							// focus may fail in some browsers; still open the page below
						}
					} else {
						return client.focus();
					}
				}
			}
			return self.clients.openWindow(target);
		})()
	);
});

function isCacheable(response) {
	return Boolean(response && response.ok && (response.type === 'basic' || response.type === 'default'));
}

async function networkFirst(request, cacheName, fallbackUrl) {
	const cache = await caches.open(cacheName);
	try {
		const response = await fetch(request);
		if (isCacheable(response)) await cache.put(request, response.clone());
		return response;
	} catch {
		const cached = await cache.match(request);
		if (cached) return cached;
		if (fallbackUrl) {
			// The offline page lives in the static cache, so check all app caches.
			const fallback = (await cache.match(fallbackUrl)) || (await caches.match(fallbackUrl));
			if (fallback) return fallback;
		}
		return new Response('Offline', { status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain' } });
	}
}

async function cacheFirst(request, cacheName) {
	const cache = await caches.open(cacheName);
	const cached = await cache.match(request);
	if (cached) return cached;
	const response = await fetch(request);
	if (isCacheable(response)) await cache.put(request, response.clone());
	return response;
}

async function staleWhileRevalidate(request, cacheName) {
	const cache = await caches.open(cacheName);
	const cached = await cache.match(request);
	const network = fetch(request)
		.then(async (response) => {
			if (isCacheable(response)) await cache.put(request, response.clone());
			return response;
		})
		.catch(() => null);
	return cached || (await network) || new Response('Offline', { status: 503, statusText: 'Offline' });
}

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;
	if (url.pathname === '/sw.js' || url.pathname.startsWith('/admin') || url.pathname.startsWith('/api/')) return;
	if (request.headers.has('range')) return;

	if (request.mode === 'navigate') {
		event.respondWith(networkFirst(request, PAGES_CACHE, OFFLINE_URL));
		return;
	}
	if (url.pathname.startsWith('/_app/immutable/')) {
		event.respondWith(cacheFirst(request, STATIC_CACHE));
		return;
	}
	if (url.pathname.startsWith('/images/') || url.pathname.startsWith('/icons/')) {
		event.respondWith(staleWhileRevalidate(request, IMAGES_CACHE));
		return;
	}
	event.respondWith(networkFirst(request, PAGES_CACHE));
});
