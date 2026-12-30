/*
 * Offline support. Registered only once someone turns offline use on (see
 * src/lib/offline/app.ts, which fills these caches). Online, everything still comes
 * from the network; this only steps in when the network can't be reached.
 */
const PAGES = "valvelab-offline-pages";
const FILES = "valvelab-offline-files";
const AMPS = "valvelab-offline-amps";
const SHELL = "/offline";
/** Safari finds nothing saved from a response with a Vary header unless told to ignore it */
const ANY = { ignoreVary: true };

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

/*
 * A phone can think it's connected when nothing gets through. Once a request has gone
 * unanswered, don't wait as long for the next ones, until something does arrive.
 */
let quietSince = 0;
/** Someone said "I'm online": wait for a slow connection until then */
let patientUntil = 0;
self.addEventListener("message", (e) => {
  if (e.data?.patientUntil) [patientUntil, quietSince] = [e.data.patientUntil, 0];
});
const patience = (ms) => (Date.now() < patientUntil ? 60000 : Date.now() - quietSince < 60000 ? Math.min(ms, 700) : ms);

/** The network's answer, or undefined if there's none within `ms`. Throws if it fails. */
async function answer(network, ms) {
  let timer;
  const slow = new Promise((resolve) => (timer = setTimeout(resolve, patience(ms))));
  const first = await Promise.race([network, slow]).finally(() => clearTimeout(timer));
  if (!first) quietSince = Date.now();
  return first;
}
const listen = (network) =>
  network.then(
    () => (quietSince = 0),
    () => {},
  );

/** Pages the offline shell can show in full, so a slow network can be given up on */
async function inShell(url) {
  if (/^\/designs(\/|$)/.test(url.pathname)) return true;
  const editor = url.pathname === "/editor";
  const from = url.searchParams.get("from");
  if (editor && !from) return true;
  const amp = editor ? `/amps/${from}` : url.pathname;
  return amp.startsWith("/amps/") && !!(await caches.match(amp, { cacheName: AMPS, ...ANY }));
}

async function cachedPage(url) {
  const pages = await caches.open(PAGES);
  return (await pages.match(url.pathname, ANY)) ?? (await pages.match(SHELL, ANY));
}

async function navigate(request, url) {
  // Find the saved page before trying the network. It's then ready if that fails, and Safari
  // shows nothing at all when a page's request fails before this has looked for a saved one.
  const saved = await cachedPage(url);
  if (saved && !navigator.onLine) return saved;
  const network = fetch(request);
  listen(network);
  try {
    return (await answer(network, saved && (await inShell(url)) ? 3000 : 12000)) ?? saved ?? (await network);
  } catch (e) {
    if (saved) return saved;
    throw e;
  }
}

/**
 * The part of a page the app asks for when a link is clicked. With no answer it would show
 * "Loading…" for ever; when this fails, it loads the page in full instead, as above.
 */
async function link(request, url) {
  if (!navigator.onLine) return Response.error();
  const network = fetch(request);
  listen(network);
  return (await answer(network, (await inShell(url)) ? 3000 : 12000)) ?? Response.error();
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    e.respondWith(navigate(request, url));
  } else if (request.headers.get("RSC")) {
    e.respondWith(link(request, url));
  } else if (url.pathname.startsWith("/_next/static/")) {
    // Named after their contents, so a saved copy is never out of date.
    e.respondWith(
      caches.open(FILES).then(async (c) => {
        const r = (await c.match(url.pathname, ANY)) ?? (await fetch(request));
        // The simulator's worker reads settings after the "#" in its own address. It takes
        // that address from the response if it has one, without the "#", so pass on a copy that doesn't.
        return request.destination === "worker" && r.ok ? new Response(r.body, { status: r.status, headers: r.headers }) : r;
      }),
    );
  } else if (/\.(js|png|webmanifest|ico)$/.test(url.pathname)) {
    e.respondWith(
      fetch(request).catch(async (err) => {
        const hit = await (await caches.open(FILES)).match(url.pathname, ANY);
        if (hit) return hit;
        throw err;
      }),
    );
  }
});
