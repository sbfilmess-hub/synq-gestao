// Service worker mínimo: permite instalar o app. Sempre busca da internet (filmes e dados ficam atualizados).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
