const CACHE = "cvicka-v0.23.1";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

// Tlačítko Načíst v appce pošle tuhle zprávu, když nová verze zůstala čekat.
self.addEventListener("message", (e) => {
  if (e.data && e.data.typ === "skipWaiting") self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// HTML a navigace: nejdřív síť, ať se nová verze projeví hned; cache je záloha pro offline.
// Ostatní soubory: z cache hned, na pozadí se obnoví.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  // Cizi servery (Rekordnik) jdou mimo cache.
  if (new URL(req.url).origin !== self.location.origin) return;
  // HTML, navigace a seznam karet v knihovne: nejdriv sit.
  const jeJSON = new URL(req.url).pathname.endsWith(".json");
  const jeHTML = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");

  if (jeJSON) {
    e.respondWith(
      fetch(req)
        .then((res) => { const kopie = res.clone(); caches.open(CACHE).then((c) => c.put(req, kopie)).catch(() => {}); return res; })
        .catch(() => caches.match(req))
    );
    return;
  }

  if (jeHTML) {
    e.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          const kopie = res.clone();
          caches.open(CACHE).then((c) => c.put("./index.html", kopie)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("./index.html").then((hit) => hit || caches.match("./")))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => {
      const zeSite = fetch(req)
        .then((res) => {
          const kopie = res.clone();
          caches.open(CACHE).then((c) => c.put(req, kopie)).catch(() => {});
          return res;
        })
        .catch(() => hit);
      return hit || zeSite;
    })
  );
});
