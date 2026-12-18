const version = "sb-ui-2.0.0-4";
const shell = [
  "/",
  "/manifest.webmanifest",
  "/assets/favicon.svg",
  ...[
    "index",
    "tramites",
    "servicios",
    "agenda",
    "urgencias",
    "detalle",
    "proyecto",
    "sistema-de-diseno",
  ].map((n) => "/" + n + ".html"),
  ...["base", "tokens", "pages", "components"].map((n) => "/css/" + n + ".css"),
  ...[
    "core/tema",
    "core/chrome",
    "core/catalogo",
    "core/render",
    "core/iconos",
    "core/utils",
    "core/orientador",
    "core/reportes",
    "data/datos",
    "pages/agenda",
    "pages/servicios",
    "pages/urgencias",
    "pages/home",
    "pages/detalle",
    "pages/explorar",
    "pages/preparar",
    "pages/sistema",
    "pages/tramites",
    "pages/proyecto",
  ].map((n) => "/js/" + n + ".js"),
];
self.addEventListener("install", (ev) =>
  ev.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(shell))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (ev) =>
  ev.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("sb-ui-") && k !== version) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (ev) => {
  const url = new URL(ev.request.url);
  if (ev.request.method !== "GET" || url.origin !== self.location.origin || !shell.includes(url.pathname))
    return;
  ev.respondWith(
    (async () => {
      const cache = await caches.open(version);
      try {
        const r = await fetch(ev.request);
        if (r.ok) await cache.put(url.pathname, r.clone());
        return r;
      } catch {
        return (await cache.match(url.pathname)) || Response.error();
      }
    })(),
  );
});
