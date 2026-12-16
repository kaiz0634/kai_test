const CACHE_NAME = 'tonkla-ai-v8';
const ASSETS = [
    './',
    './index.html',
    './assets/css/style.css',
    './assets/js/script.js',
    './assets/images/ctc.png',
    './assets/images/tonka.png',
    './assets/images/canteen.jpg',
    './manifest.json',
    'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.map(key => {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    // Only cache GET requests
    if (event.request.method !== 'GET') return;
    
    // Don't cache API calls to Supabase, Gemini, Cloudflare Workers, or Open-Meteo
    const url = new URL(event.request.url);
    if (url.hostname.includes('supabase.co') ||
        url.hostname.includes('googleapis.com') ||
        url.hostname.includes('workers.dev') ||
        url.hostname.includes('open-meteo.com')) {
        return;
    }

    event.respondWith(
        caches.match(event.request)
            .then(response => {
                if (response) return response;
                return fetch(event.request).then(networkResponse => {
                    return caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, networkResponse.clone());
                        return networkResponse;
                    });
                });
            }).catch(() => {
                // Offline fallback (Optional: could serve a custom offline page here)
                return caches.match('./index.html');
            })
    );
});
