// 学习架 service worker v4：统一网络优先（在线时永远拿最新文件），断网才回落到缓存
const CACHE = "xibao-v12";
const FILES = [
  "./", "index.html", "chapters.html", "gaodai.html", "jiexi.html", "gaoshu.html", "python.html", "en.html", "zhenti.html", "wrong.html",
  "style.css", "app.js", "home.js", "ui.js", "mathfmt.js", "vendor/katex/katex.min.js", "vendor/katex/katex.min.css", "chapters.js", "kaoyan.html", "kaoyan.js", "kaoyan_data.json", "en.js", "zhenti.js", "wrong.js", "mathwrong.js",
  "mathwrong.html", "manifest.json", "icons/icon-192.png", "icons/icon-512.png",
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
  if (url.origin !== self.location.origin) return; // 外站（有道发音等）不拦
  e.respondWith(
    fetch(e.request).then((resp) => {
      if (resp && resp.ok) {
        const copy = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      }
      return resp;
    }).catch(() => caches.match(e.request).then((r) => r || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error())))
  );
});
