const CACHE_NAME = 'flow-cache-v15';
const STATIC_ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Only handle same-origin static assets
  if (url.origin !== location.origin) return;
  
  // Only cache GET requests for static files
  if (event.request.method !== 'GET') return;
  if (!url.pathname.match(/\.(html|css|js|png|json)$/)) return;
  
  event.respondWith(
    caches.match(event.request).then(cached => {
      return cached || fetch(event.request);
    })
  );
});

self.addEventListener('push', (event) => {
  let data = { title: 'Flow Haber', content: 'Yeni haberler var!' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch(e) {
      data.content = event.data.text();
    }
  }

  const options = {
    body: data.content,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png'
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/')
  );
});
