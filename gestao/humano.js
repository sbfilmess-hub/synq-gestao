// Verificação de humano na entrada (Cloudflare Turnstile). A confirmação do navegador só vale depois que o nosso servidor confere com a Cloudflare.
import { h } from "./nucleo.js?v=43";
// Chave pública do site, criada no painel da Cloudflare. A chave secreta fica só no servidor.
const SITE = "0x4AAAAAAG-_vUjTWX27VpxS", LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const CHAVE = LOCAL ? "1x00000000000000000000AA" : /\.github\.io$/.test(location.hostname) ? "" : SITE;   // a de teste, da própria Cloudflare, só vale neste computador; no github.io não há servidor para conferir
let pronto; const carregar = () => pronto ??= new Promise((ok, no) => {
  const s = h("script", { src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" });
  s.onload = () => ok(window.turnstile); s.onerror = () => { pronto = null; s.remove(); no(new Error("verificação")); }; document.head.append(s);
});
export function verificacao(aviso) {
  if (!CHAVE) return { el: null, falta: () => "", conferir: async () => {}, renovar: () => {} };
  let id = null, t = "", T = null; const el = h("div", { class: "humano" });
  const montar = async () => {
    el.replaceChildren(h("span", { class: "fraco" }, "Carregando a verificação…"));
    try {
      T = await carregar(); if (!el.isConnected) return; el.replaceChildren();
      id = T.render(el, { sitekey: CHAVE, theme: window.temaEscuro?.() ? "dark" : "light", size: "flexible", language: "pt-br", action: "entrada", callback: (x) => { t = x; aviso(""); }, "expired-callback": () => (t = ""), "error-callback": () => { t = ""; aviso("A verificação não carregou. Confira a internet e recarregue a página."); return true; } });
    } catch { el.replaceChildren(h("span", { class: "fraco" }, "A verificação não carregou."), h("button", { type: "button", class: "limpar", onclick: montar }, "Tentar de novo")); }
  };
  queueMicrotask(montar);
  const renovar = () => { t = ""; if (T && id !== null && el.isConnected) T.reset(id); };
  return { el, falta: (texto) => t && !texto ? "" : "Confirme que você é humano para continuar.", renovar,
    // Cada confirmação vale uma vez: depois de usada, a caixa recomeça.
    conferir: async () => {
      let r; try { r = await fetch("/avisos/humano", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t }) }); } catch { throw { code: "auth/network-request-failed" }; }
      if (!r.ok) throw { code: "humano" };
    } };
}
