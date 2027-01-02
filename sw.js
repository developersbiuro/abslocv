/* AbsloCV service worker — cache version 3.2.4.
   Bump VERSION in src/build.py on every deploy so visitors get fresh files. */
const CACHE = "abslocv-v3.2.4";
const PRECACHE = ["/", "/templates/", "/builder/", "/cover-letter/", "/cv-checker/", "/assets/app.css?v=3.2.4", "/assets/config.js?v=3.2.4", "/assets/theme-init.js?v=3.2.4", "/assets/app.js?v=3.2.4", "/assets/education-data.js?v=3.2.4", "/assets/global.js?v=3.2.4", "/assets/cv-core.js?v=3.2.4", "/assets/ai.js?v=3.2.4", "/assets/builder.js?v=3.2.4", "/assets/cover.js?v=3.2.4", "/assets/pages.js?v=3.2.4", "/favicon.svg"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: "no-store" }).then(resp => {
      const copy = resp.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return resp;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match("/")))
  );
});
