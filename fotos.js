// Fotos da galeria: leitura da lista, grade, tela cheia e download. Usado pela página do cliente e pelo sistema.
import { googleDriveConfig } from "./firebase-config.js";

const el = (t, a = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v != null && v !== false) e.setAttribute(k, v === true ? "" : v); e.append(...f.flat().filter((x) => x != null && x !== false)); return e; };
const D = { coracao: "M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.4c0 6.2-8.5 11.1-8.5 11.1z", baixar: "M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14", fechar: "M6 6l12 12M18 6L6 18", esq: "M14.5 5.5L8 12l6.5 6.5", dir: "M9.5 5.5L16 12l-6.5 6.5" };
const NS = "http://www.w3.org/2000/svg", ic = (n) => { const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "fi"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", D[n]); s.append(p); return s; };

/* ---------- lista ----------
   Uma linha por foto: código, arquivo no Drive, largura, altura, tamanho em bytes, nome do arquivo. */
export const MAX_FOTOS = 3000;
const ehDrive = (id) => /^[A-Za-z0-9_-]{20,}$/.test(id), ehDemo = (id) => /^demo:\d+$/.test(id) || id.startsWith("blob:");
export const lerFotos = (t, demo = false) => String(t || "").split("\n").map((s) => { const [k, id = "", w, h, b, ...n] = s.split(","); return { k, id, w: +w || 3, h: +h || 2, bytes: +b || 0, nome: n.join(",") || "foto.jpg" }; }).filter((f) => /^f[a-z0-9]{4,12}$/.test(f.k) && (ehDrive(f.id) || (demo && ehDemo(f.id)))).slice(0, MAX_FOTOS);
export const textoFotos = (L) => L.map((f) => [f.k, f.id, f.w, f.h, f.bytes, String(f.nome).replace(/[\r\n]/g, " ").slice(0, 120)].join(",")).join("\n");
export const porNome = (L) => { const c = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" }); return [...L].sort((a, b) => c.compare(a.nome, b.nome)); };

// Paisagens desenhadas para a demonstração: nada vem de fora.
function desenho(n, w, h) {
  const c = [["#f4d9c3", "#d98f6c", "#7a5560"], ["#cfdcec", "#7f9cc0", "#3f5676"], ["#e9e2d2", "#a9b18b", "#5b6b51"], ["#f3dfe4", "#c99aa8", "#71566b"], ["#d8e8e4", "#86afa8", "#3e625f"], ["#efe4d8", "#bda188", "#6b5548"]][n % 6], a = (n * 37) % 60, W = w * 100, H = h * 100, y = H * (.55 + (n % 4) * .05);
  return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${c[0]}"/><circle cx="${W * (.25 + (n % 5) * .13)}" cy="${y - H * .16}" r="${H * .09}" fill="#fff" opacity=".85"/><path d="M0 ${y}Q${W * .3} ${y - 40 - a} ${W * .55} ${y}T${W} ${y - 20}V${H}H0Z" fill="${c[1]}"/><path d="M0 ${y + H * .16}Q${W * .35} ${y + a} ${W * .6} ${y + H * .18}T${W} ${y + H * .1}V${H}H0Z" fill="${c[2]}"/></svg>`);
}
export const urlFoto = (f, w = 800) => (ehDrive(f.id) ? `https://lh3.googleusercontent.com/d/${f.id}=w${w}` : f.id.startsWith("blob:") ? f.id : desenho(+f.id.slice(5), f.w, f.h));
export const baixaFoto = (f) => (ehDrive(f.id) ? `https://drive.usercontent.google.com/download?id=${f.id}&export=download&confirm=t` : urlFoto(f));
const tam = (b) => (b >= 1e9 ? (b / 1e9).toFixed(1).replace(".", ",") + " GB" : Math.max(1, Math.round(b / 1e6)) + " MB");

/* ---------- grade em linhas da mesma altura ---------- */
// fav: conjunto de códigos escolhidos. marcar(foto) devolve false quando não pode.
export function gradeFotos(L, { fav, marcar, ver, rotulo = "Escolher" }) {
  const g = el("div", { class: "fgr" }), P = new Map();
  for (const f of L) {
    const img = el("img", { src: urlFoto(f, 800), alt: f.nome, loading: "lazy", decoding: "async", draggable: "false", onerror: () => { if (!img.dataset.x) { img.dataset.x = 1; setTimeout(() => (img.src = urlFoto(f, 801)), 1500 + Math.random() * 2500); } else c.classList.add("ruim"); } });   // o Google limita rajadas: tenta de novo com calma
    const b = marcar && el("button", { class: "fgf", type: "button", onclick: () => marcar(f) }, ic("coracao")), c = el("figure", { style: `--p:${(f.w / f.h).toFixed(4)}` }, el("button", { class: "fgb", type: "button", "aria-label": "Abrir " + f.nome, onclick: () => ver(f) }, img), b);
    P.set(f.k, [c, b]); g.append(c);
  }
  const pinta = (k) => { for (const [x, [c, b]] of k ? [[k, P.get(k)]] : P) if (b) { const on = fav.has(x); c.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.title = on ? "Tirar da escolha" : rotulo; b.setAttribute("aria-label", b.title); } };
  pinta(); return { el: g, pinta, so: (f) => { for (const [k, [c]] of P) c.hidden = !!f && !f(k); } };
}

/* ---------- tela cheia ---------- */
export function abrirFoto(L, i, { fav, marcar, comentar, baixar = true, historia = false, aoAbrir, aoFechar } = {}) {
  let vez = 0, fim = false, zoom = false; const n = el("span", { class: "fvn" }), img = el("img", { alt: "", draggable: "false" }), palco = el("div", { class: "fvp" }, img);
  const cor = marcar && el("button", { class: "fvb", type: "button", onclick: async () => { await marcar(L[i]); pinta(); } }, ic("coracao"), el("span", {}, "Escolher")), dl = baixar && el("a", { class: "fvb", rel: "noopener", download: "", "aria-label": "Baixar esta foto" }, ic("baixar"), el("span", {}, "Baixar"));
  const ant = el("button", { class: "fvs e", type: "button", "aria-label": "Foto anterior", onclick: () => vai(-1) }, ic("esq")), pro = el("button", { class: "fvs d", type: "button", "aria-label": "Próxima foto", onclick: () => vai(1) }, ic("dir"));
  const d = el("dialog", { class: "fv", "aria-label": "Foto em tela cheia" }, el("div", { class: "fvt" }, n, el("div", {}, comentar && el("button", { class: "fvb", type: "button", onclick: () => comentar(L[i]) }, el("span", { class: "sempre" }, "Comentar")), cor, dl, el("button", { class: "fvb so", type: "button", "aria-label": "Fechar", onclick: () => sai() }, ic("fechar")))), palco, ant, pro);
  const pinta = () => { const f = L[i], on = !!fav?.has(f.k); n.replaceChildren(el("b", {}, `${i + 1} de ${L.length}`), el("small", {}, f.nome)); if (cor) { cor.classList.toggle("on", on); cor.setAttribute("aria-pressed", on); cor.lastChild.textContent = on ? "Escolhida" : "Escolher"; } if (dl) { dl.href = baixaFoto(f); dl.setAttribute("download", f.nome); } ant.disabled = !i; pro.disabled = i === L.length - 1; };
  const grande = (f) => urlFoto(f, Math.min(2560, Math.max(1200, Math.ceil(Math.max(innerWidth, innerHeight) * Math.min(2, devicePixelRatio || 1) / 400) * 400)));
  const mostra = () => { const f = L[i], v = ++vez; zoom = false; palco.classList.remove("z"); img.style.cssText = `--p:${f.w / f.h}`; img.alt = f.nome; img.src = urlFoto(f, 800); const b = new Image(); b.onload = () => v === vez && (img.src = b.src); b.src = grande(f); for (const x of [L[i + 1], L[i - 1]]) if (x) new Image().src = grande(x); pinta(); };
  const vai = (p) => { if (L[i + p]) { i += p; mostra(); } };
  const sai = (doBotaoVoltar) => { if (fim) return; fim = true; removeEventListener("popstate", volta); d.close(); d.remove(); if (historia && !doBotaoVoltar && history.state?.foto) history.back(); aoFechar?.(L[i]); }, volta = () => sai(true);
  d.addEventListener("cancel", (e) => { e.preventDefault(); sai(); });
  d.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); vai(e.key === "ArrowLeft" ? -1 : 1); } else if (["Escape", "Backspace", "GoBack", "BrowserBack", "XF86Back"].includes(e.key) || [10009, 461].includes(e.keyCode)) { e.preventDefault(); sai(); } });
  let x0 = 0, y0 = 0, px = null, andou = false;
  palco.addEventListener("pointerdown", (e) => { px = e.pointerId; x0 = e.clientX; y0 = e.clientY; andou = false; });
  palco.addEventListener("pointermove", (e) => { if (e.pointerId !== px || zoom || e.pointerType === "mouse") return; const x = e.clientX - x0; if (Math.abs(x) > 8) { andou = true; img.style.translate = x + "px"; } });
  const solta = (e) => { if (e.pointerId !== px) return; px = null; const x = e.clientX - x0, y = e.clientY - y0; img.style.translate = ""; if (e.type === "pointerup" && !zoom && e.pointerType !== "mouse") { if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) vai(x < 0 ? 1 : -1); else if (y > 110 && Math.abs(y) > Math.abs(x)) sai(); } };
  palco.addEventListener("pointerup", solta); palco.addEventListener("pointercancel", solta);
  palco.addEventListener("dblclick", (e) => { if (andou) return; const r = img.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; zoom = !zoom; palco.classList.toggle("z", zoom); if (zoom) { palco.scrollLeft = img.offsetWidth * fx - palco.clientWidth / 2; palco.scrollTop = img.offsetHeight * fy - palco.clientHeight / 2; } });
  document.body.append(d); d.showModal(); pro.focus({ preventScroll: true }); if (historia) { history.pushState({ foto: 1 }, ""); addEventListener("popstate", volta); } aoAbrir?.(); mostra(); return d;
}

/* ---------- baixar todas em ZIP ---------- */
const T32 = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = T32[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function zipar(A) {   // [{ nome, dados: Uint8Array }], sem compressão: JPEG já é comprimido
  const P = [], C = []; let pos = 0; const cab = (s, L) => { const b = new DataView(new ArrayBuffer(L.reduce((n, x) => n + x[0], 4))); b.setUint32(0, s, true); let o = 4; for (const [t, v] of L) { t === 2 ? b.setUint16(o, v, true) : b.setUint32(o, v, true); o += t; } return new Uint8Array(b.buffer); };
  for (const { nome, dados } of A) { const n = new TextEncoder().encode(nome), k = crc(dados), t = dados.length, meio = [[2, 0x800], [2, 0], [2, 0], [2, 0x5a21], [4, k], [4, t], [4, t], [2, n.length], [2, 0]]; P.push(cab(0x04034b50, [[2, 20], ...meio]), n, dados); C.push(cab(0x02014b50, [[2, 20], [2, 20], ...meio, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]), n); pos += 30 + n.length + t; }
  const tc = C.reduce((n, x) => n + x.length, 0); return new Blob([...P, ...C, cab(0x06054b50, [[2, 0], [2, 0], [2, A.length], [2, A.length], [4, tc], [4, pos], [2, 0]])], { type: "application/zip" });
}
const CEL = matchMedia("(pointer: coarse)").matches;
export function partes(L, web) { const max = CEL ? 150e6 : 500e6, R = [[]]; let s = 0; for (const f of L) { const b = web ? 1e6 : f.bytes || 8e6; if (s + b > max && R.at(-1).length) { R.push([]); s = 0; } R.at(-1).push(f); s += b; } return R; }
async function pega(f, web, sinal) {
  const u = !ehDrive(f.id) ? urlFoto(f) : web ? urlFoto(f, 2048) : `https://www.googleapis.com/drive/v3/files/${f.id}?alt=media&key=${googleDriveConfig.apiKey}`;
  for (let t = 0; ; t++) { try { const r = await fetch(u, { signal: sinal }); if (r.ok) return new Uint8Array(await r.arrayBuffer()); if (r.status === 404 || t > 2) return null; } catch (e) { if (e.name === "AbortError") throw e; if (t > 2) return null; } await new Promise((ok) => setTimeout(ok, 1000 * 2 ** t)); }
}
export async function juntar(L, web, anda, sinal) {   // devolve { blob, falhas }
  const R = Array(L.length), fila = L.map((_, i) => i); let ok = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { for (let i; (i = fila.shift()) !== undefined;) { R[i] = await pega(L[i], web, sinal); anda(++ok, L.length); } }));
  const usados = new Set(), A = []; R.forEach((dados, i) => { if (!dados) return; let n = L[i].nome.replace(/[\\/:*?"<>|]/g, "-"), k = 2; if (!ehDrive(L[i].id) && !L[i].id.startsWith("blob:")) n = n.replace(/\.\w+$/, ".svg"); const [, b, e] = n.match(/^(.*?)(\.\w+)?$/); while (usados.has(n.toLowerCase())) n = `${b} (${k++})${e || ""}`; usados.add(n.toLowerCase()); A.push({ nome: n, dados }); });
  return { blob: A.length ? zipar(A) : null, falhas: L.filter((_, i) => !R[i]) };
}
// Conteúdo da janela de download. A página põe dentro da janela dela.
export function painelBaixar(L, titulo, { classe = "bt", principal = "bt p" } = {}) {
  let parar = null; const nome = (titulo || "Fotos").replace(/[\\/:*?"<>|]/g, "-"), cx = el("div", { class: "fbx" }), total = L.reduce((n, f) => n + f.bytes, 0);
  const comeca = async (web) => {
    const P = partes(L, web), sinal = (parar = new AbortController()).signal, barra = el("i"), txt = el("p", {}, "Preparando…"), feitos = el("div", { class: "fbl" }); let falhas = [];
    cx.replaceChildren(txt, el("div", { class: "fbb" }, barra), feitos, el("p", { class: "fbn" }, "Deixe esta página aberta até terminar."), el("button", { class: classe, type: "button", onclick: () => { parar.abort(); inicio(); } }, "Cancelar"));
    try {
      for (let p = 0; p < P.length; p++) {
        const r = await juntar(P[p], web, (a, b) => { txt.textContent = (P.length > 1 ? `Parte ${p + 1} de ${P.length}: ` : "") + `${a} de ${b} fotos`; barra.style.width = a / b * 100 + "%"; }, sinal); falhas.push(...r.falhas); if (!r.blob) continue;
        const a = el("a", { class: principal, href: URL.createObjectURL(r.blob), download: `${nome}${P.length > 1 ? ` parte ${p + 1}` : ""}.zip` }, P.length > 1 ? `Salvar parte ${p + 1}` : "Salvar arquivo"); feitos.append(a); a.click();
      }
      txt.textContent = falhas.length === L.length ? "O Google não liberou as fotos agora. Tente de novo mais tarde." : falhas.length ? `Pronto, mas ${falhas.length} ${falhas.length === 1 ? "foto não veio" : "fotos não vieram"}. Tente baixar de novo mais tarde.` : "Pronto. Se o download não começou, toque no botão abaixo."; barra.style.width = "100%"; cx.lastChild.textContent = "Voltar"; cx.querySelector(".fbn").remove();
    } catch (e) { if (e.name !== "AbortError") { console.error(e); txt.textContent = "O download parou. Confira a internet e tente de novo."; cx.lastChild.textContent = "Voltar"; } }
  };
  const op = (t, s, web) => el("button", { class: "fbo", type: "button", onclick: () => comeca(web) }, el("b", {}, t), el("small", {}, s));
  const inicio = () => cx.replaceChildren(el("p", {}, L.length === 1 ? "1 foto em um arquivo ZIP." : `${L.length} fotos em um arquivo ZIP.`), op("Para o celular e redes sociais", "Leve e com ótima nitidez na tela", true), op("Tamanho original", ["Para imprimir e guardar", total > 1e6 && "cerca de " + tam(total)].filter(Boolean).join(", "), false));
  inicio(); return { el: cx, parar: () => parar?.abort() };
}
