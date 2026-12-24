/*
 * Offline support. Registered only once someone turns offline use on (see
 * src/lib/offline/app.ts, which fills these caches). Online, everything still comes
 * from the network; this only steps in when the network can't be reached.
 */
const PAGES = "valvelab-offline-pages";
const FILES = "valvelab-offline-files";
const AMPS = "valvelab-offline-amps";
const SHELL = "/offline";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

/** Pages the offline shell can show in full, so a slow network can be given up on */
async function inShell(url) {
  if (/^\/designs(\/|$)/.test(url.pathname)) return true;
  const editor = url.pathname === "/editor";
  const from = url.searchParams.get("from");
  if (editor && !from) return true;
  const amp = editor ? `/amps/${from}` : url.pathname;
  return amp.startsWith("/amps/") && !!(await caches.match(amp, { cacheName: AMPS }));
}

async function cachedPage(url) {
  const pages = await caches.open(PAGES);
  return (await pages.match(url.pathname)) ?? (await pages.match(SHELL));
}

async function navigate(request, url) {
  const network = fetch(request);
  network.catch(() => {}); // handled below
  try {
    if (!(await inShell(url))) return await network;
    let timer;
    const slow = new Promise((resolve) => (timer = setTimeout(resolve, 6000)));
    const first = await Promise.race([network, slow]);
    clearTimeout(timer);
    if (first) return first;
    return (await cachedPage(url)) ?? (await network);
  } catch (e) {
    const page = await cachedPage(url);
    if (page) return page;
    throw e;
  }
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    e.respondWith(navigate(request, url));
  } else if (url.pathname.startsWith("/_next/static/")) {
    // Named after their contents, so a saved copy is never out of date.
    e.respondWith(
      caches.open(FILES).then(async (c) => {
        const r = (await c.match(url.pathname)) ?? (await fetch(request));
        // The simulator's worker reads settings after the "#" in its own address. It takes
        // that address from the response if it has one, without the "#", so pass on a copy that doesn't.
        return request.destination === "worker" && r.ok ? new Response(r.body, { status: r.status, headers: r.headers }) : r;
      }),
    );
  } else if (/\.(js|png|webmanifest|ico)$/.test(url.pathname)) {
    e.respondWith(
      fetch(request).catch(async (err) => {
        const hit = await (await caches.open(FILES)).match(url.pathname);
        if (hit) return hit;
        throw err;
      }),
    );
  }
});
