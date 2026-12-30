/* Keeps the app's own files for a fast start. Inventory always comes live from the server.
   Raise the version with every change. Other LWH apps share this web address, so only this app's old caches are removed. */
const PRE = "pernod-inv-", CACHE = PRE + "v1.3.0";
const SHELL = ["./", "index.html", "config.js", "brain.js", "app.js", "users.js", "voice.js", "tools.html", "tools/tools.css", "tools/tools.js", "tools/distance.js", "tools/cube.js", "tools/forklift.js", "tools/loadplan.js", "tools/spirits.js", "manifest.json", "vendor/xlsx.mini.min.js", "fonts/philosopher.woff2", "fonts/noto.woff2", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith(PRE) && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request)));
});
