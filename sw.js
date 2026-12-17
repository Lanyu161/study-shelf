// 学习架 service worker v2：只缓存小的页面壳；网页导航走网络优先，避免网络慢时被缓存卡住
const CACHE = "xibao-v3";
const FILES = [
  "./", "index.html", "chapters.html", "gaodai.html", "jiexi.html", "en.html", "zhenti.html", "wrong.html",
  "style.css", "app.js", "chapters.js", "en.js", "zhenti.js", "wrong.js",
  "manifest.json", "icons/icon-192.png", "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.allSettled(FILES.map((f) => c.add(f)))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // 外站（如有道发音）不拦
  if (e.request.mode === "navigate") {
    // 页面：先走网络，网不好才用缓存
    e.respondWith(
      fetch(e.request).then((resp) => {
        const copy = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return resp;
      }).catch(() => caches.match(e.request).then((r) => r || caches.match("index.html")))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then((hit) =>
      hit || fetch(e.request).then((resp) => {
        const copy = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return resp;
      })
    )
  );
});
