/**
 * Advanced Service Worker - PWA Enhancement
 * Multiple cache strategies, background sync, offline support
 */

const CACHE_NAME = 'flowmate-v2';
const STATIC_CACHE = 'flowmate-static-v2';
const DYNAMIC_CACHE = 'flowmate-dynamic-v2';
const API_CACHE = 'flowmate-api-v2';

// Cache stratejileri
const CACHE_STRATEGIES = {
    static: {
        cacheName: STATIC_CACHE,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 gün
        maxEntries: 100
    },
    dynamic: {
        cacheName: DYNAMIC_CACHE,
        maxAge: 24 * 60 * 60 * 1000, // 1 gün
        maxEntries: 50
    },
    api: {
        cacheName: API_CACHE,
        maxAge: 5 * 60 * 1000, // 5 dakika
        maxEntries: 200
    },
    pages: {
        cacheName: DYNAMIC_CACHE,
        maxAge: 60 * 60 * 1000, // 1 saat
        maxEntries: 30
    }
};

// Önyüklenecek statik dosyalar
const PRECACHE_URLS = [
    '/',
    '/offline.html',
    '/icon-192x192.png',
    '/icon-512x512.png',
    '/manifest.json',
    '/robots.txt',
    '/sitemap.xml'
];

// Cache kontrolü
async function isCacheValid(response, maxAge) {
    if (!response.headers.has('date')) return false;

    const date = new Date(response.headers.get('date'));
    const now = new Date();
    return (now - date) < maxAge;
}

// Cache'e ekle
async function addToCache(cacheName, request, response) {
    const cache = await caches.open(cacheName);
    cache.put(request, response.clone());
}

// Cache'den getir
async function getFromCache(cacheName, request) {
    const cache = await caches.open(cacheName);
    const response = await cache.match(request);
    return response;
}

// Network-first stratejisi
async function networkFirst(request, strategy = CACHE_STRATEGIES.api) {
    try {
        const networkResponse = await fetch(request);

        // Başarılı ise cache'e ekle
        if (networkResponse.ok) {
            await addToCache(strategy.cacheName, request, networkResponse);
        }

        return networkResponse;
    } catch (error) {
        // Network hatası, cache'den dene
        const cachedResponse = await getFromCache(strategy.cacheName, request);

        if (cachedResponse) {
            return cachedResponse;
        }

        throw error;
    }
}

// Cache-first stratejisi
async function cacheFirst(request, strategy = CACHE_STRATEGIES.static) {
    const cachedResponse = await getFromCache(strategy.cacheName, request);

    if (cachedResponse && await isCacheValid(cachedResponse, strategy.maxAge)) {
        return cachedResponse;
    }

    try {
        const networkResponse = await fetch(request);

        if (networkResponse.ok) {
            await addToCache(strategy.cacheName, request, networkResponse);
        }

        return networkResponse;
    } catch (error) {
        if (cachedResponse) {
            return cachedResponse;
        }

        throw error;
    }
}

// Stale-while-revalidate stratejisi
async function staleWhileRevalidate(request, strategy = CACHE_STRATEGIES.pages) {
    const cachedResponse = await getFromCache(strategy.cacheName, request);

    const networkPromise = fetch(request).then(networkResponse => {
        if (networkResponse.ok) {
            addToCache(strategy.cacheName, request, networkResponse);
        }
        return networkResponse;
    });

    if (cachedResponse) {
        return cachedResponse;
    }

    return networkPromise;
}

// Cache temizleme
async function cleanupCache(cacheName, maxEntries) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();

    if (keys.length > maxEntries) {
        // En eski entry'leri sil
        const keysToDelete = keys.slice(maxEntries);
        await Promise.all(keysToDelete.map(key => cache.delete(key)));
    }
}

// Service Worker event listeners
self.addEventListener('install', (event) => {
    console.log('Service Worker installing...');

    event.waitUntil(
        caches.open(STATIC_CACHE).then(cache => {
            return cache.addAll(PRECACHE_URLS);
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    console.log('Service Worker activating...');

    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE && cacheName !== API_CACHE) {
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);

    // Sadece HTTP isteklerini handle et
    if (!request.url.startsWith('http')) {
        return;
    }

    // API istekleri
    if (url.pathname.startsWith('/api/')) {
        event.respondWith(networkFirst(request, CACHE_STRATEGIES.api));
        return;
    }

    // Static assets
    if (request.destination === 'script' ||
        request.destination === 'style' ||
        request.destination === 'image' ||
        request.destination === 'font') {
        event.respondWith(cacheFirst(request, CACHE_STRATEGIES.static));
        return;
    }

    // Pages
    if (request.destination === 'document' || request.mode === 'navigate') {
        event.respondWith(staleWhileRevalidate(request, CACHE_STRATEGIES.pages));
        return;
    }

    // Diğer istekler
    event.respondWith(fetch(request));
});

// Background Sync
self.addEventListener('sync', (event) => {
    if (event.tag === 'background-sync') {
        event.waitUntil(doBackgroundSync());
    }
});

async function doBackgroundSync() {
    try {
        // Offline'da kaydedilen verileri senkronize et
        const offlineData = await getOfflineData();

        for (const data of offlineData) {
            try {
                await fetch(data.url, {
                    method: data.method,
                    headers: data.headers,
                    body: data.body
                });

                // Başarılı ise offline veriyi sil
                await removeOfflineData(data.id);
            } catch (error) {
                console.error('Background sync failed:', error);
            }
        }
    } catch (error) {
        console.error('Background sync error:', error);
    }
}

// Offline data management
async function getOfflineData() {
    const cache = await caches.open(DYNAMIC_CACHE);
    const keys = await cache.keys();
    const offlineData = [];

    for (const key of keys) {
        if (key.url.startsWith('offline-')) {
            const response = await cache.match(key);
            if (response) {
                const data = await response.json();
                offlineData.push(data);
            }
        }
    }

    return offlineData;
}

async function removeOfflineData(id) {
    const cache = await caches.open(DYNAMIC_CACHE);
    await cache.delete(`offline-${id}`);
}

// Push notifications
self.addEventListener('push', (event) => {
    const options = {
        body: event.data.text(),
        icon: '/icon-192x192.png',
        badge: '/badge-72x72.png',
        vibrate: [100, 50, 100],
        data: event.data.json(),
        actions: [
            {
                action: 'explore',
                title: 'Keşfet',
                icon: '/images/explore.png'
            },
            {
                action: 'close',
                title: 'Kapat',
                icon: '/images/close.png'
            }
        ]
    };

    event.waitUntil(
        self.registration.showNotification('FlowMate', options)
    );
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    if (event.action === 'explore') {
        event.waitUntil(
            clients.openWindow('/app')
        );
    }
});

// Message handling
self.addEventListener('message', (event) => {
    const data = event.data;

    switch (data.type) {
        case 'SKIP_WAITING':
            self.skipWaiting();
            break;

        case 'CACHE_UPDATE':
            updateCache();
            break;

        case 'CLEAR_CACHE':
            clearAllCaches();
            break;

        default:
            console.log('Unknown message type:', data.type);
    }
});

async function updateCache() {
    const cacheNames = await caches.keys();
    const oldCaches = cacheNames.filter(name =>
        name.startsWith('flowmate-') && name !== STATIC_CACHE
    );

    await Promise.all(
        oldCaches.map(name => caches.delete(name))
    );
}

async function clearAllCaches() {
    const cacheNames = await caches.keys();
    await Promise.all(
        cacheNames.map(name => caches.delete(name))
    );
}

// Performance monitoring (via console — duplicate fetch listener kaldırıldı)

// Error handling
self.addEventListener('error', (event) => {
    console.error('Service Worker error:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
});

// Network status monitoring
self.addEventListener('online', () => {
    console.log('Service Worker: Online');
});

self.addEventListener('offline', () => {
    console.log('Service Worker: Offline');
});
