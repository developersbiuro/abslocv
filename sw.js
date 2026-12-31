/* AbsloCV service worker — cache version 2.6.2.
   Bump VERSION in src/build.py on every deploy so visitors get fresh files. */
const CACHE = "abslocv-v2.6.2";
const PRECACHE = ["/", "/templates/", "/builder/", "/cover-letter/", "/cv-checker/", "/assets/app.css", "/assets/config.js", "/assets/theme-init.js", "/assets/app.js", "/assets/education-data.js", "/assets/global.js", "/assets/cv-core.js", "/assets/ai.js", "/assets/builder.js", "/assets/cover.js", "/assets/pages.js", "/favicon.svg"];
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
    fetch(e.request).then(resp => {
      const copy = resp.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return resp;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match("/")))
  );
});
