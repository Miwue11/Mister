// Service worker: permite instalar la app y muestra los avisos (Firebase Cloud Messaging).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});

self.addEventListener("push", e => {
  let payload = {};
  try { payload = e.data ? e.data.json() : {}; } catch { payload = { data: { title: "Cláusulas", body: e.data?.text() || "" } }; }
  const m = payload.data || payload.notification || payload;
  e.waitUntil(self.registration.showNotification(m.title || "Cláusulas virtuales", {
    body: m.body || "",
    tag: m.tag || undefined,
    icon: "icono-192.png",
    badge: "icono-192.png",
    data: { tab: m.tab || "", url: m.url || "" }
  }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const tab = e.notification.data?.tab;
  // Los avisos del juego (Mister-Juego) traen su propia dirección.
  const url = e.notification.data?.url || new URL(tab ? `./?tab=${tab}` : "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.startsWith(new URL(url).origin + new URL(url).pathname.replace(/[^/]*$/, ""))) return c.navigate(url).then(w => (w || c).focus());
    return self.clients.openWindow(url);
  }));
});
