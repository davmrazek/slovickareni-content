// Keeps the game itself (not the day's puzzles, the app stores those) ready for a slow or missing
// connection. The page is always asked for first, so a new version shows up on the next opening.
const BASE = "/hrat";
const FILES = ["/hrat/","/hrat/_expo/static/js/web/PipsScreen-ae51ed677b42b04b72fc38d770551ba2.js","/hrat/_expo/static/js/web/WordleScreen-011ada0babea185985049ac36bc9a29a.js","/hrat/_expo/static/js/web/entry-65cb65da18d75e1964acec293cbfdcd8.js","/hrat/_expo/static/js/web/mega-72dae780a1d6662b15aa2cef578a5f78.js","/hrat/_expo/static/js/web/sentryClient-fb01857b0224b99d519622041b595c41.js","/hrat/assets/node_modules/@expo-google-fonts/archivo-narrow/700Bold/ArchivoNarrow_700Bold.f6075d7cfd866ed6b9d80f742f4ea722.ttf","/hrat/assets/node_modules/@expo-google-fonts/fraunces/700Bold/Fraunces_700Bold.0c859ce19af0584bccfc6941addedf34.ttf","/hrat/assets/node_modules/@expo-google-fonts/fraunces/900Black/Fraunces_900Black.64dd2eb4f9509117d7047543a3b7c46a.ttf"];
const CACHE = "lustilka";

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));

// runs once no page of the previous version is open, so its files are free to go
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      const keep = new Set(FILES.map((f) => new URL(f, location.origin).href));
      for (const r of await c.keys()) if (!keep.has(r.url)) await c.delete(r);
    }),
  ),
);

async function page() {
  const cached = await caches.match(`${BASE}/`);
  const fresh = fetch(`${BASE}/`, { cache: "no-cache" }).then(async (r) => {
    if (!r.ok) throw new Error(String(r.status));
    await (await caches.open(CACHE)).put(`${BASE}/`, r.clone());
    return r;
  });
  if (!cached) return fresh;
  const late = new Promise((done) => setTimeout(done, 3000, cached));
  return Promise.race([fresh.catch(() => cached), late]);
}

async function file(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const r = await fetch(request);
  if (r.ok) await (await caches.open(CACHE)).put(request, r.clone());
  return r;
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(`${BASE}/`)) return;
  if (e.request.mode === "navigate") e.respondWith(page());
  // built files carry a hash of their content in the name, so a cached one is never out of date
  else if (/\/(_expo|assets)\//.test(url.pathname)) e.respondWith(file(e.request));
});
