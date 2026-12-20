/*
 * Damra Play service worker — kept small and conservative.
 *  - Precaches the offline pages and app icons.
 *  - Cache-first for immutable build assets (/_next/static/*) and icons.
 *  - Network-first for page navigations, falling back to the offline page.
 *  - NEVER caches API data, Server Actions (POST) or RSC payloads: player data
 *    must always be fresh and must not outlive a sign-out.
 * Bump VERSION to drop old caches.
 */
const VERSION = "v3"
const STATIC_CACHE = `damra-static-${VERSION}`
const PAGES_CACHE = `damra-pages-${VERSION}`
const OFFLINE_PAGES = ["/km/offline", "/en/offline"]
const PRECACHE = [...OFFLINE_PAGES, "/manifest.webmanifest", "/icons/180", "/icons/192", "/icons/512", "/icons/maskable-512"]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES_CACHE)
      // One missing icon must not abort the whole precache (addAll is all-or-nothing).
      .then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC_CACHE && k !== PAGES_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting()
})

function offlinePageFor(url) {
  return url.pathname.startsWith("/en") ? "/en/offline" : "/km/offline"
}

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (request.method !== "GET") return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // RSC payloads and prefetches carry player data: always network.
  if (request.headers.get("RSC") || request.headers.get("Next-Router-Prefetch") || url.searchParams.has("_rsc")) return

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(request)
        if (hit) return hit
        const res = await fetch(request)
        if (res.ok) cache.put(request, res.clone())
        return res
      }),
    )
    return
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(PAGES_CACHE)
        return (await cache.match(offlinePageFor(url))) || Response.error()
      }),
    )
  }
})
