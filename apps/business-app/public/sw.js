// Web build only. EAS Hosting answers Range requests with the whole file (200), and iOS Safari
// refuses to play a video without a partial (206) reply. This worker fetches each bundled .mp4
// once and serves the ranges itself. It touches nothing else, so a new deploy is never stale.
const CACHE = "sparkr-video-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin || !url.pathname.endsWith(".mp4")) return;
  const range = e.request.headers.get("range");
  if (range) e.respondWith(partial(url.href, range));
});

// Asset names carry a content hash, so a cached copy can't go out of date.
async function whole(href) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(href);
  if (hit) return hit.blob();
  const res = await fetch(href);
  if (res.status !== 200) throw new Error(`Video ${res.status}`);
  await cache.put(href, res.clone()).catch(() => {});
  return res.blob();
}

async function partial(href, range) {
  const blob = await whole(href);
  const [, from, to] = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const start = from ? Number(from) : to ? Math.max(0, blob.size - Number(to)) : 0;
  const end = from && to ? Math.min(Number(to), blob.size - 1) : blob.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${blob.size}` } });
  return new Response(blob.slice(start, end + 1, "video/mp4"), {
    status: 206,
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${blob.size}`,
      "Accept-Ranges": "bytes",
    },
  });
}
