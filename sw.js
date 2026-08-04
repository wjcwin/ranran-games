/**
 * sw.js
 * 轻量级 PWA Service Worker
 * 实现离线预缓存与拦截逻辑
 */

const CACHE_NAME = 'ranran-pastel-wonderland-v1';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './index.css',
  './main.js',
  './core/GameCore.js',
  './ui/Renderer.js',
  './ui/AudioSynthesizer.js',
  './ui/DOMRenderer.js',
  './ui/CanvasRenderer.js',
  './assets/manifest.json',
  './assets/config.json',
  './assets/images/magic_wand.svg',
  './core/MatchingGame.js',
  './core/PaintingGame.js',
  './core/JigsawGame.js',
  './core/CountingGame.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // 离线预缓存核心资产
      return cache.addAll(PRECACHE_ASSETS).catch(err => {
        console.warn('Pre-cache warning (some files might be missing initially):', err);
      });
    })
  );
  self.skipWaiting();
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
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // 对 config.json 实行 Stale-While-Revalidate (对比更新) 策略
  if (url.pathname.endsWith('config.json')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache => {
        return cache.match(event.request).then(cachedResponse => {
          const fetchPromise = fetch(event.request).then(networkResponse => {
            cache.put(event.request, networkResponse.clone());
            return networkResponse;
          }).catch(() => {
            // 离线状态下发生错误静默返回缓存
          });
          return cachedResponse || fetchPromise;
        });
      })
    );
  } else {
    // 其余静态文件一律使用 Cache-First (缓存优先) 保证离线秒开与 0ms 延迟
    event.respondWith(
      caches.match(event.request).then(cachedResponse => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(event.request).then(networkResponse => {
          // 仅缓存成功的静态 GET 请求
          if (networkResponse && networkResponse.status === 200 && event.request.method === 'GET') {
            const cacheCopy = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, cacheCopy);
            });
          }
          return networkResponse;
        }).catch(() => {
          // 离线静默处理
        });
      })
    );
  }
});
