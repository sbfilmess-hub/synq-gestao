// Service worker: permite instalar o app e converte Range aberto (bytes=0-)
// em Range delimitado de 4 MB sem Referer para o Google Drive entregar HTTP 206 video/mp4.
const CHUNK = 4 * 1024 * 1024;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  let u;
  try { u = new URL(req.url); } catch { return; }
  if (u.hostname !== "drive.usercontent.google.com" || u.pathname !== "/download") return;
  if (req.destination !== "video" && !req.headers.has("range")) return;

  const rawRange = req.headers.get("range") || "bytes=0-";
  const openMatch = rawRange.match(/^bytes=(\d+)-$/i);
  const range = openMatch
    ? `bytes=${openMatch[1]}-${Number(openMatch[1]) + CHUNK - 1}`
    : rawRange;

  e.respondWith(
    fetch(req.url, {
      method: "GET",
      mode: "cors",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { Range: range },
    })
  );
});
