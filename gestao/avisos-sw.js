// Recebe as notificações com o sistema fechado. Não guarda páginas nem dados: o sistema continua sempre na versão mais nova.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let a = {}; try { a = e.data.json(); } catch {}
  e.waitUntil(Promise.all([self.registration.showNotification(a.t || "SYNQ Gestão", { body: a.x || "Há um aviso novo.", icon: "img/marca/icone-192.png", tag: a.g || "synq", renotify: true, lang: "pt-BR", data: { ir: a.ir || "inicio" } }), self.navigator.setAppBadge?.().catch(() => {})]));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); const ir = String(e.notification.data?.ir || "inicio");
  const area = /^area:([A-Za-z0-9]{24,60})$/.exec(ir)?.[1];
  if (area) return e.waitUntil((async () => { const c = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).find((x) => new URL(x.url).searchParams.get("c") === area); return c ? c.navigate(c.url).then((n) => (n || c).focus(), () => c.focus()) : self.clients.openWindow("publico.html?c=" + area); })());
  e.waitUntil((async () => {
    const L = await self.clients.matchAll({ type: "window", includeUncontrolled: true }), c = L.find((x) => /^\/gestao\/(index\.html)?$/.test(new URL(x.url).pathname) && !new URL(x.url).searchParams.has("demo"));
    if (c) { c.postMessage({ ir }); return c.focus(); } return self.clients.openWindow("./?ir=" + encodeURIComponent(ir));
  })());
});
