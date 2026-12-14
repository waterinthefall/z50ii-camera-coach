import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../app/dist');

function walkFiles(dir, baseDir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, baseDir));
    } else {
      const rel = './' + path.relative(baseDir, full).replace(/\\/g, '/');
      if (rel !== './sw.js') {
        results.push(rel);
      }
    }
  }
  return results;
}

if (!fs.existsSync(distDir)) {
  console.error('dist directory not found');
  process.exit(1);
}

const files = walkFiles(distDir, distDir);
const precacheList = ['./', ...files];
const version = `z50ii-coach-v${Date.now()}`;

const swSource = `// Auto-generated full-offline Service Worker (supports both root and GitHub Pages subpath)
const CACHE_NAME = '${version}';
const PRECACHE_URLS = ${JSON.stringify(precacheList, null, 2)};

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for instant offline launch on iPhone Home Screen, with background refresh
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached || caches.match('./index.html'));

      return cached || networkFetch;
    })
  );
});
`;

fs.writeFileSync(path.join(distDir, 'sw.js'), swSource, 'utf8');
console.log(`Generated full offline dist/sw.js precaching ${precacheList.length} files (${version})`);
