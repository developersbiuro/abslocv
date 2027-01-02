/* AbsloCV service worker — cache version 2.8.19.
   Bump VERSION in src/build.py on every deploy so visitors get fresh files. */
const CACHE = "abslocv-v2.8.19";
const PRECACHE = ["/", "/templates/", "/builder/", "/cover-letter/", "/cv-checker/", "/assets/app.css?v=2.8.19", "/assets/config.js?v=2.8.19", "/assets/theme-init.js?v=2.8.19", "/assets/app.js?v=2.8.19", "/assets/education-data.js?v=2.8.19", "/assets/global.js?v=2.8.19", "/assets/cv-core.js?v=2.8.19", "/assets/ai.js?v=2.8.19", "/assets/builder.js?v=2.8.19", "/assets/cover.js?v=2.8.19", "/assets/pages.js?v=2.8.19", "/favicon.svg"];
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
