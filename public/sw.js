const CACHE_VERSION = "public-20261219";
const STATIC_CACHE = `hawkeri-static-${CACHE_VERSION}`;
const IMAGE_CACHE = `hawkeri-images-${CACHE_VERSION}`;
const PAGE_CACHE = `hawkeri-pages-${CACHE_VERSION}`;

const STATIC_EXTENSIONS = /\.(js|css|woff2?|ttf|otf|eot|ico|svg|png|jpg|jpeg|webp|avif)$/i;
const OFFLINE_URL = "/offline";

const ALL_CACHES = [STATIC_CACHE, IMAGE_CACHE, PAGE_CACHE];

// ── Install: pre-cache offline page ──────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PAGE_CACHE).then((cache) => cache.add(new Request(OFFLINE_URL, {
      credentials: "omit", redirect: "error", cache: "reload",
    })))
  );
  self.skipWaiting();
});

// ── Activate: purge old cache versions ───────────────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("hawkeri-") && !ALL_CACHES.includes(key))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

// ── Fetch ─────────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle GET
  if (request.method !== "GET") return;

  // API responses (including cookie-authenticated requests) use the network.
  if (request.headers.has("authorization") || url.origin === "https://api.andgatebos.com" ||
      url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(request, { cache: "no-store" }).catch(() => new Response(
      JSON.stringify({ success: false, message: "Offline" }),
      { status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
    )));
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Next.js static assets (_next/static) — cache first, long TTL
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Product images / public images — stale-while-revalidate
  if (/^\/(images|fonts|svg)\//.test(url.pathname) && STATIC_EXTENSIONS.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(event, request, IMAGE_CACHE));
    return;
  }

  // HTML navigation — network first, offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(OFFLINE_URL, { cacheName: PAGE_CACHE }).then((res) => res ?? new Response("Offline", { status: 503 }))
      )
    );
    return;
  }
});

// ── Strategies ────────────────────────────────────────────────────────────────

async function fetchPublicAsset(request, cacheName) {
  const response = await fetch(request);
  if (isPublicAsset(response)) {
    try {
      const cache = await caches.open(cacheName);
      await cache.put(request, response.clone());
    } catch { /* A full cache must still allow the network response through. */ }
  }
  return response;
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request, { cacheName }).catch(() => undefined);
  return cached ?? fetchPublicAsset(request, cacheName);
}

async function staleWhileRevalidate(event, request, cacheName) {
  const cached = await caches.match(request, { cacheName }).catch(() => undefined);
  const refresh = fetchPublicAsset(request, cacheName);
  if (cached) {
    event.waitUntil(refresh.catch(() => undefined));
    return cached;
  }
  return refresh;
}

function isPublicAsset(response) {
  return response.ok && !response.redirected && !/private|no-store/i.test(response.headers.get("Cache-Control") || "");
}
