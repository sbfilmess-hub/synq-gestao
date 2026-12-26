// Ferramentas: o alto das telas de ferramenta (o horizonte) e a página que reúne todas, cada uma com uma cena que mostra o que ela faz.
import { h } from "./nucleo.js?v=43";
import { ic, parado } from "./ui.js?v=43";

let ultima = "";   // o horizonte nasce ao entrar na tela, nunca quando ela só é redesenhada
addEventListener("hashchange", () => { ultima = ""; });
export const ceu = () => h("i", { class: "hz-ceu", "aria-hidden": "true" }), nasce = (k) => { const novo = ultima !== k; ultima = k; return novo && !parado() ? " nasce" : ""; };
export function horizonte(k, tit, sub, marcas = [], ...corpo) {
  return h("section", { class: "hz" + nasce(k) }, ceu(), h("div", { class: "hz0" }, h("h1", {}, tit), h("p", {}, sub), marcas.length > 0 && h("ul", {}, marcas.map(([i, t]) => h("li", {}, ic(i), t))), h("div", { class: "hz1" }, corpo)));
}

/* ---------- cenas ---------- */
const n = (q, f) => Array.from({ length: q }, (_, i) => f(i)), svg = (c, d) => { const s = h("span", { class: c }); s.innerHTML = d; return s; };
const ALT = [30, 54, 82, 46, 68, 96, 60, 38, 74, 90, 52, 34, 64, 86, 44, 70, 58, 32, 78, 50, 92, 40, 62, 36];
const CENAS = {
  transcricoes: () => [h("div", { class: "cn-on" }, n(24, (i) => h("i", { style: `--a:${ALT[i]}%;--i:${i}` }))), h("div", { class: "cn-fl" }, [["#a78bfa", 88], ["#f0abfc", 64], ["#a78bfa", 76]].map(([c, w], i) => h("p", { style: `--i:${i};--w:${w}%` }, h("b", { style: `background:${c}` }), h("i"))))],
  quadros: () => [svg("cn-li", `<svg viewBox="0 0 300 200" preserveAspectRatio="none"><path pathLength="1" d="M98 100C140 100 130 46 178 46"/><path pathLength="1" d="M98 100H178"/><path pathLength="1" d="M98 100C140 100 130 154 178 154"/></svg>`), h("b", { class: "cn-no" }, "Ideia"), ["Cena", "Luz", "Som"].map((t, i) => h("b", { class: "cn-n" + i, style: `--i:${i}` }, t))],
  backup: () => [h("div", { class: "cn-ct" }, ic("backup"), "Cartão A"), h("div", { class: "cn-ds" }, ["Disco 1", "Disco 2"].map((t, i) => h("div", { style: `--i:${i}` }, h("span", {}, t, ic("ok")), h("i", {}, h("i")))))],
  galerias: () => [h("div", { class: "cn-ft" }, n(5, (i) => h("i", { style: `--i:${i};background-image:url(img/casal/${i + 1}-800.jpg)` })))],
  digitais: () => [h("div", { class: "cn-pa" }, h("b", {}, "Contrato"), n(4, (i) => h("i", { style: `--w:${[96, 84, 92, 56][i]}%` })), svg("cn-as", `<svg viewBox="0 0 120 40"><path pathLength="1" d="M6 28C16 4 24 4 22 20S30 36 38 18s10-8 8 4 8 6 12-2 8-4 8 2 10 6 16-4 16-6 30-8"/></svg>`))],
  conversa: () => [h("p", { class: "cn-eu" }, "Marca reunião com a Ana sexta às 15h"), h("div", { class: "cn-el" }, h("span", {}, "Reunião com Ana, sexta, 15h"), h("em", {}, "Confirmar"))],
  cobranca: () => [h("div", { class: "cn-el" }, h("span", {}, "Oi, Ana! A parcela 2 vence amanhã."), h("b", {}, "R$ 850,00")), h("em", { class: "cn-pg" }, ic("ok"), "Pago")],
  reunioes: () => [h("div", { class: "cn-ca" }, n(21, (i) => h("i", { class: [9, 12, 17].includes(i) ? "m" : "", style: `--i:${[9, 12, 17].indexOf(i)}` })))],
};
const cena = (k) => h("div", { class: "cn cn-" + k, "aria-hidden": "true" }, h("div", {}, CENAS[k]()));

/* ---------- a página ---------- */
const GRUPOS = { c: "Criação", a: "Arquivos", r: "Clientes" };
const LISTA = [["transcricoes", "Transcrição", "A fala dos seus vídeos vira texto, legenda, roteiro e corte.", "c"], ["quadros", "Quadros visuais", "Referências, mapa mental e sequência de cenas em um espaço livre.", "c"], ["galerias", "Galerias", "Entregue fotos e filmes em uma página com a sua marca.", "a"], ["backup", "Backup dos cartões", "Copie o cartão para vários discos e confira cada arquivo.", "a"], ["digitais", "Contratos digitais", "Prepare, envie e acompanhe a assinatura pelo celular.", "r"], ["cobranca", "Cobranças", "A mensagem pronta para o WhatsApp, com a forma de pagamento incluída.", "r"], ["conversa", "Pedir pelo chat", "Escreva o que precisa. Você confere e confirma antes de salvar.", "c"], ["reunioes", "Reuniões", "Horários, confirmações e o histórico de cada conversa.", "r"]];
const vistas = new Set();   // a cena toca uma vez quando aparece e de novo quando o mouse chega
const olho = "IntersectionObserver" in window ? new IntersectionObserver((L) => { for (const x of L) if (x.isIntersecting) { vistas.add(x.target.dataset.f); x.target.classList.add("toca"); olho.unobserve(x.target); } }, { threshold: .35 }) : null;
const denovo = (e) => { if (e.pointerType === "mouse") for (const a of e.currentTarget.getAnimations({ subtree: true })) if (a.animationName) { a.cancel(); a.play(); } };
export function telaFerramentas({ vista, desenhar, pode, abrir, busca, acha, vazio }) {
  const D = LISTA.filter(([k]) => pode(k)), v = vista.fer || "", L = D.filter((x) => (!v || x[3] === v) && acha({ a: x[1], b: x[2] }));
  const pil = (k, t, q) => h("button", { type: "button", class: v === k ? "on" : "", "aria-pressed": String(v === k), onclick: () => { vista.fer = k; desenhar(); } }, t, h("em", {}, q));
  return [horizonte("ferramentas", "Ferramentas", "Tudo o que ajuda você a criar, entregar e receber, em um só lugar.", [], busca("Buscar ferramenta"), h("div", { class: "pils", role: "group", "aria-label": "Tipo de ferramenta" }, pil("", "Todas", D.length), Object.entries(GRUPOS).map(([k, t]) => { const q = D.filter((x) => x[3] === k).length; return q > 0 && pil(k, t, q); }))),
    L.length ? h("div", { class: "fr-ls" }, L.map(([k, t, s, g]) => { const c = h("button", { type: "button", class: "fr-cd luz", "data-f": "fr-" + k, onclick: () => abrir(k), onpointerenter: denovo }, cena(k), h("span", { class: "fr-tx" }, h("small", {}, GRUPOS[g]), h("b", {}, t), h("span", {}, s))); if (!olho || parado() || vistas.has("fr-" + k)) c.classList.add("ja"); else olho.observe(c); return c; })) : vazio("quadros", "Nenhuma ferramenta encontrada", "Tente outra palavra.")];
}

// A luz acompanha o mouse na borda dos cartões que abrem alguma coisa.
const LUZ = ".bt.p,.luz,.qd-md,.qd-cd,.tr-cd,.ata0>*,.bloco.atalho";
if (matchMedia("(hover:hover) and (pointer:fine)").matches) document.addEventListener("pointermove", (e) => { const c = e.target.closest?.(LUZ); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px"); }, { passive: true });

/* ---------- botões de escolha que deslizam e botões que mostram que estão trabalhando ---------- */
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("button"); if (!b) return;
  const g = b.closest(".troca"), on = g?.querySelector(".on"), nome = b.textContent.trim();
  if (on && on !== b && !parado()) { const a = on.getBoundingClientRect(); requestAnimationFrame(() => requestAnimationFrame(() => { const p = b.isConnected ? b : [...document.querySelectorAll(".troca .on")].find((x) => x.textContent.trim() === nome); if (!p?.classList.contains("on")) return; const c = p.getBoundingClientRect(); if (Math.abs(a.top - c.top) > 4) return; p.animate([{ transform: `translateX(${a.left - c.left}px)`, width: a.width + "px" }, { transform: "none", width: c.width + "px" }], { duration: 260, easing: "cubic-bezier(.22,1,.36,1)", pseudoElement: "::before" }); })); }
  if (b.matches(".bt")) setTimeout(() => { if (!b.disabled || !b.textContent.trim().endsWith("…")) return; b.setAttribute("aria-busy", "true"); const t = setInterval(() => { if (b.disabled && b.isConnected) return; clearInterval(t); b.removeAttribute("aria-busy"); }, 150); }, 60);
}, true);
