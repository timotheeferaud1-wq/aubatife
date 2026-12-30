// Service worker de l'admin : affiche les notifications push. Aucune mise en cache, portée limitée à /admin.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.titre || "Aubatifé", {
    body: d.corps || "", icon: "/app/icone-192.png", lang: "fr", data: { url: d.url || "/admin" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/admin", self.location.origin);
  if (url.origin !== self.location.origin) return;
  e.waitUntil((async () => {
    if (url.pathname === "/admin") {
      const ouvertes = await self.clients.matchAll({ type: "window" });
      const admin = ouvertes.find((c) => new URL(c.url).pathname === "/admin");
      if (admin) {
        try { await admin.navigate(url.href); return await admin.focus(); } catch {}
      }
    }
    return self.clients.openWindow(url.href);
  })());
});
