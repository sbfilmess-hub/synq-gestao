// PDF e impressão dos documentos. O PDF é montado aqui no aparelho, sem mandar nada para fora: o papel é desenhado numa folha A4 invisível e copiado linha a linha, com o texto selecionável.
import { h } from "./nucleo.js?v=41";
import { letraPronta } from "../visual.js?v=69";
import { bt, fechar, janela, toast } from "./ui.js?v=41";
import { moldura } from "./capas.js?v=41";

const LARG = 794, ALT = 1123, PT = 595.28 / LARG, RAIZ = new URL("../vendor/", import.meta.url).href;
let pronto = null;
const base64 = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error("fonte " + r.status); const b = new Uint8Array(await r.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
function carregar() {
  return pronto ||= Promise.all([
    window.jspdf || new Promise((ok, no) => { const s = document.createElement("script"); s.src = RAIZ + "jspdf-4.2.1.js"; s.onload = ok; s.onerror = () => no(new Error("biblioteca de PDF")); document.head.append(s); }),
    ...["geist-400", "geist-600", "jost-300"].map((n) => base64(`${RAIZ}fontes/${n}.ttf`)),
  ]).then(([, ...F]) => F).catch((e) => { pronto = null; throw e; });
}
const cor = (c) => { const m = String(c).match(/[\d.]+/g)?.map(Number) || [0, 0, 0, 0]; if (/^color\(srgb/.test(c)) m.splice(0, 3, ...m.slice(0, 3).map((x) => Math.round(x * 255))); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
const tela = (w, a) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(a)); return c; };

/* ---------- lê o papel já desenhado ---------- */
function linhas(no, cs, base) {
  const t = no.data, L = [], R = document.createRange(), junta = (s, r, esp) => { if (!r.width) return; const u = L.at(-1), top = r.top - base.top; if (u && Math.abs(u.top - top) < 3) { u.s += (u.esp ? " " : "") + s; u.w = r.right - base.left - u.x; u.esp = esp; } else L.push({ s, x: r.left - base.left, w: r.width, top, alt: r.height, esp }); };
  for (const m of t.matchAll(/\S+/g)) {
    const a = m.index, b = a + m[0].length, esp = /\s/.test(t[b] || ""); R.setStart(no, a); R.setEnd(no, b); const Q = R.getClientRects();
    if (Q.length < 2) { if (Q[0]) junta(m[0], Q[0], esp); continue; }
    let i = a; for (const ch of m[0]) { R.setStart(no, i); i += ch.length; R.setEnd(no, i); const r = R.getClientRects()[0]; if (r) junta(ch, r, i === b && esp); }   // palavra partida em duas linhas
  }
  const f = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, x = tela(1, 1).getContext("2d"); x.font = f; const M = x.measureText("Hg"), as = M.fontBoundingBoxAscent ?? parseFloat(cs.fontSize) * .95, de = M.fontBoundingBoxDescent ?? parseFloat(cs.fontSize) * .25;
  return L.map((l) => ({ t: "txt", s: cs.textTransform === "uppercase" ? l.s.toUpperCase() : l.s, x: l.x, w: l.w, y0: l.top, y1: l.top + l.alt, y: l.top + (l.alt - as - de) / 2 + as, tam: parseFloat(cs.fontSize), fonte: /^"?jost/i.test(cs.fontFamily) && Number(cs.fontWeight) < 350 ? "jost" : /^"?geist/i.test(cs.fontFamily) ? "geist" : "", forte: Number(cs.fontWeight) > 500, c: cor(cs.color), f }));
}
function colher(raiz) {
  const mc = raiz.querySelector(".ctr") || raiz.querySelector(".pcab"), hx = mc && getComputedStyle(mc).getPropertyValue("--rx1").trim(), tinta = /^#[0-9a-f]{6}$/i.test(hx) ? { r: parseInt(hx.slice(1, 3), 16), g: parseInt(hx.slice(3, 5), 16), b: parseInt(hx.slice(5, 7), 16) } : { r: 95, g: 37, b: 201 };   // as bolinhas das listas usam a cor da empresa
  const base = raiz.getBoundingClientRect(), P = [], travas = [], blocos = [], caixa = (r) => ({ x: r.left - base.left, y0: r.top - base.top, w: r.width, y1: r.bottom - base.top });
  const anda = (el, corte) => {
    const cs = getComputedStyle(el), r = caixa(el.getBoundingClientRect()); if (cs.display === "none" || cs.visibility === "hidden") return;
    const fig = el.localName === "img" || el.localName === "svg"; if (fig && !r.w) return;
    const bg = cor(cs.backgroundColor); if (bg.a) P.push({ t: "cx", papel: el === raiz || el.matches(".papel"), ...r, c: bg, corte, raio: cs.borderRadius.endsWith("%") ? r.w / 2 : parseFloat(cs.borderRadius) || 0 });
    for (const [l, x, y0, w, y1] of [["Left", r.x, r.y0, 0, r.y1], ["Right", r.x + r.w, r.y0, 0, r.y1], ["Top", r.x, r.y0, r.w, 0], ["Bottom", r.x, r.y1, r.w, 0]]) {
      const e = parseFloat(cs[`border${l}Width`]), c = cor(cs[`border${l}Color`]); if (!e || cs[`border${l}Style`] === "none" || !c.a) continue;
      P.push(l === "Left" || l === "Right" ? { t: "cx", x: l === "Left" ? x : x - e, y0, w: e, y1, c, corte } : { t: "cx", x, y0: l === "Top" ? y0 : y0 - e, w, y1: l === "Top" ? y0 + e : y0, c, corte });
    }
    if (fig) { P.push({ t: el.localName, el, cs, ...r, corte }); if (!el.matches(".fundo1")) travas.push([r.y0, r.y1]); return; }
    if (cs.overflow === "hidden" && el !== raiz && !el.matches(".papel")) corte = r;
    if (el.matches(".quadro1 li:not(.tit9)")) P.push({ t: "bola", c: tinta, x: r.x + 4.5, y0: r.y0, y: r.y0 + parseFloat(cs.paddingTop) + parseFloat(cs.lineHeight) / 2, r: 2.6 });
    if (el.matches(".it .sub2,.solto>div>p:first-child")) P.push({ t: "bola", c: tinta, x: r.x + 4.5, y0: r.y0, y: r.y0 + parseFloat(cs.lineHeight) / 2, r: 2.4 });
    for (const n of el.childNodes) if (n.nodeType === 3) { const L = linhas(n, cs, base); P.push(...L.map((l) => ({ ...l, corte }))); travas.push(...L.map((l) => [l.y0, l.y1])); } else if (n.nodeType === 1) anda(n, corte);
  };
  anda(raiz, null);
  // o que não pode ser partido entre duas páginas, e os títulos, que nunca ficam sozinhos no pé da folha
  for (const e of raiz.querySelectorAll(".it,.facil,.quadro1,.fluxo,.alvo1,.faixa0,.assina,.fecho,.capa1,.tabr,tr,.pcert-a,.pcert-c")) { const r = caixa(e.getBoundingClientRect()), an = e.matches(".fluxo") && e.previousElementSibling; blocos.push([an ? (an.localName === "p" ? caixa(an.getBoundingClientRect()).y0 : r.y0 - 22) : r.y0, r.y1]); }
  for (const e of raiz.querySelectorAll("h1,h2,h3,.tabr caption,.faixa0,h3+.facil")) { if (!e.offsetHeight) continue; const depois = (x) => { let y = x.nextElementSibling; while (y && !y.offsetHeight) y = y.nextElementSibling; return y; }; let n = depois(e) || depois(e.parentElement); if (n?.matches(".parte")) n = [...n.children].find((x) => x.offsetHeight); if (!n) continue; const a = caixa(e.getBoundingClientRect()), b = caixa(n.getBoundingClientRect()); if (b.y0 >= a.y0) blocos.push([a.y0, Math.min(b.y1, b.y0 + 64)]); }
  // a capa ocupa uma folha só dela, e o certificado sempre começa em folha nova
  const cp = raiz.querySelector(".pcapa"), quebras = [...raiz.querySelectorAll(".pcert")].map((e) => caixa(e.getBoundingClientRect()).y0); return { P, travas, blocos, quebras, capa: cp ? caixa(cp.getBoundingClientRect()).y1 : 0, fim: Math.max(0, ...travas.map((x) => x[1]), ...blocos.map((x) => x[1])) };
}
function paginar({ travas, blocos, fim, quebras, capa }, sangra, CIMA, BAIXO) {
  const G = []; let ini = 0, topo = sangra ? 0 : CIMA; if (capa) { G.push({ ini: 0, fim: capa, topo: 0, capa: true }); ini = capa; topo = CIMA; }
  const recua = (y, L) => { for (let mudou = true; mudou;) { mudou = false; for (const [a, b] of L) if (a < y - .5 && b > y + .5) { y = a; mudou = true; } } return y; };
  while (ini < fim - 1 && G.length < 200) {
    const q = quebras.find((x) => x > ini + 1 && x < ini + ALT - BAIXO - topo); if (q) { G.push({ ini, fim: q, topo }); ini = q; topo = CIMA; continue; } const teto = ini + ALT - BAIXO - topo; let y = teto >= fim ? fim + 1 : recua(teto, [...travas, ...blocos]); if (y < ini + (teto - ini) * .45) y = recua(teto, travas); if (y <= ini + 5) y = teto;
    G.push({ ini, fim: y, topo }); const prox = travas.filter((t) => t[1] > y + .5).map((t) => t[0]), ant = ini; ini = prox.length ? Math.max(y, Math.min(...prox) - 4) : fim; if (ini <= ant) break; topo = CIMA;
  }
  return G;
}

/* ---------- figuras ---------- */
const abre = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("figura")); i.src = src; });
async function doSvg(p, cache) {
  const c = p.el.cloneNode(true), A = [p.el, ...p.el.querySelectorAll("*")], B = [c, ...c.querySelectorAll("*")]; A.forEach((a, i) => { const s = getComputedStyle(a); for (const k of ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin"]) B[i].setAttribute(k, s.getPropertyValue(k)); B[i].removeAttribute("class"); });
  const vira = p.el.matches(".vira"), k = p.w > 100 ? 2.5 : 5; c.setAttribute("width", p.w); c.setAttribute("height", p.y1 - p.y0); c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); const xml = new XMLSerializer().serializeToString(c), id = vira + xml;
  if (cache.has(id)) return cache.get(id); const i = await abre("data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml)), t = tela(p.w * k, (p.y1 - p.y0) * k), x = t.getContext("2d"); if (vira) { x.translate(0, t.height); x.scale(1, -1); } x.drawImage(i, 0, 0, t.width, t.height);
  const r = { src: t.toDataURL("image/png"), tipo: "PNG", nome: "s" + cache.size }; cache.set(id, r); return r;
}
async function daImg(p, n) {
  const q = (k) => parseFloat(p.cs[k]) || 0, x = p.x + q("paddingLeft") + q("borderLeftWidth"), y0 = p.y0 + q("paddingTop") + q("borderTopWidth"), w = p.w - q("paddingLeft") - q("paddingRight") - q("borderLeftWidth") - q("borderRightWidth"), a = p.y1 - q("paddingBottom") - q("borderBottomWidth") - y0; if (w < 1 || a < 1) return null;
  const i = await abre(p.el.src), k = Math.min(2.6, 2000 / w), t = tela(w * k, a * k), c = t.getContext("2d"), cobre = p.cs.objectFit === "cover", e = Math[cobre ? "max" : "min"](t.width / i.naturalWidth, t.height / i.naturalHeight), py = cobre ? (parseFloat(p.cs.objectPosition.split(" ")[1]) || 0) / 100 : .5, lw = i.naturalWidth * e, la = i.naturalHeight * e;
  if (cobre) { c.fillStyle = "#fff"; c.fillRect(0, 0, t.width, t.height); } c.drawImage(i, (t.width - lw) / 2, (t.height - la) * py, lw, la);
  const fx = p.el.matches(".cp-faixa .marca9 .lgv,.pc-cor .marca9 .lgv"); if (fx || p.el.matches(".marca9 .lgb")) { c.globalCompositeOperation = "source-in"; c.fillStyle = fx ? getComputedStyle(p.el.closest(".pcapa,.papel")).getPropertyValue("--rxs").trim() || "#ffffff" : "#17131f"; c.fillRect(0, 0, t.width, t.height); }
  return { x, y0, w, y1: y0 + a, src: t.toDataURL(cobre ? "image/jpeg" : "image/png", .88), tipo: cobre ? "JPEG" : "PNG", nome: "i" + n };
}

// Só arredonda a caixa que cabe inteira na página.
const el0 = (p, a, b, x0, x1) => Math.abs(a - p.y0) < .5 && Math.abs(b - p.y1) < .5 && Math.abs(x0 - p.x) < .5 && Math.abs(x1 - p.x - p.w) < .5;

/* ---------- monta o arquivo ---------- */
const folhaA4 = (partes) => { const f = h("div", { class: "a4x" }, partes); for (const p of f.querySelectorAll(".papel")) p.classList.add("a4"); return f; };
const esperar = (cx) => Promise.all([document.fonts?.ready, ...["400 14px Geist", "600 14px Geist", "300 14px Jost"].map((f) => document.fonts?.load(f).catch(() => {})), ...[...cx.querySelectorAll("img")].map((i) => i.decode().catch(() => {}))]);
export async function criarPdf(partes, { titulo = "Documento", rodape = "", autor = "", marca } = {}) {
  const M = moldura(marca || { pdf: { estilo: "simples", cabeca: false } }), F = await carregar(), cx = h("div", { class: "a4fora", "aria-hidden": "true", inert: true }, folhaA4(partes), M.cab && h("div", { class: "a4x a4cab" }, M.cab)); document.body.append(cx);
  try {
    await letraPronta(); await esperar(cx); const raiz = cx.firstElementChild, T = M.P.folha, CIMA = T ? M.P.topo : M.cab ? 104 : 54, BAIXO = T ? M.P.baixo : 78, D = colher(raiz), K = M.cab && colher(cx.querySelector(".a4cab")), G = paginar(D, !!raiz.querySelector(".capa1") && !T, CIMA, BAIXO), pdf = new window.jspdf.jsPDF({ unit: "pt", format: "a4", compress: true, putOnlyUsedFonts: true });
    [["geist", "normal"], ["geist", "bold"], ["jost", "normal"]].forEach(([n, e], i) => { const a = `${n}-${e}.ttf`; pdf.addFileToVFS(a, F[i]); pdf.addFont(a, n, e); }); pdf.setProperties({ title: titulo, author: autor, creator: "SYNQ Gestão" });
    const cache = new Map(); let n = 0; for (const p of [...D.P, ...(K?.P || [])]) if (p.t === "svg" || p.t === "img") p.fig = await (p.t === "svg" ? doSvg(p, cache) : daImg(p, n++)).catch(() => null);
    const alfa = (a) => pdf.setGState(new pdf.GState({ opacity: a })), pinta = (c) => { pdf.setFillColor(c.r, c.g, c.b); if (c.a < 1) alfa(c.a); }, tinta = cor(`rgb(${[1, 3, 5].map((i) => parseInt(M.cor.slice(i, i + 2), 16)).join()})`);
    const desenha = (P, g) => {
      const Y = (y) => (y - g.ini + g.topo) * PT;
      for (const p of P) {
        if (p.t === "txt" || p.t === "bola") { const m = p.t === "txt" ? (p.y0 + p.y1) / 2 : p.y; if (m < g.ini || m >= g.fim) continue; }
        if (p.t === "bola") { pdf.setFillColor(p.c.r, p.c.g, p.c.b); pdf.circle(p.x * PT, Y(p.y), p.r * PT, "F"); continue; }
        if (p.t === "txt") {
          pdf.setFont(p.fonte || "geist", p.fonte === "geist" && p.forte ? "bold" : "normal"); pdf.setFontSize(p.tam * PT); const Mt = pdf.getFont().metadata, s = p.s.normalize("NFC");
          if (!p.fonte || [...s].some((c) => c !== " " && !Mt.characterToGlyph(c.codePointAt(0)))) { const t = tela((p.w + 4) * 4, (p.y1 - p.y0) * 4), c = t.getContext("2d"); c.scale(4, 4); c.font = p.f; c.fillStyle = `rgb(${p.c.r},${p.c.g},${p.c.b})`; c.fillText(s, 0, p.y - p.y0, p.w + 1); pdf.addImage(t.toDataURL("image/png"), "PNG", p.x * PT, Y(p.y0), (p.w + 4) * PT, (p.y1 - p.y0) * PT, undefined, "FAST"); continue; }   // letra que a fonte não tem (emoji, outro alfabeto) vai como figura
          pdf.setTextColor(p.c.r, p.c.g, p.c.b); pdf.text(s, p.x * PT, Y(p.y), { charSpace: s.length > 1 ? (p.w * PT - pdf.getTextWidth(s)) / s.length : 0 }); continue;
        }
        const q = p.fig && p.fig.w ? p.fig : p, a = Math.max(p.y0, g.ini, p.corte?.y0 ?? -1e9), b = Math.min(p.y1, g.fim, p.corte?.y1 ?? 1e9), x0 = Math.max(0, p.x, p.corte?.x ?? 0), x1 = Math.min(LARG, p.x + p.w, p.corte ? p.corte.x + p.corte.w : LARG); if (b - a < .3 || x1 - x0 < .3) continue;
        if (p.t === "cx") { pinta(p.c); p.raio && el0(p, a, b, x0, x1) ? pdf.roundedRect(x0 * PT, Y(a), (x1 - x0) * PT, (b - a) * PT, p.raio * PT, p.raio * PT, "F") : pdf.rect(x0 * PT, Y(a), (x1 - x0) * PT, (b - a) * PT, "F"); if (p.c.a < 1) alfa(1); continue; }
        if (!p.fig) continue; pdf.saveGraphicsState(); pdf.rect(x0 * PT, Y(a), (x1 - x0) * PT, (b - a) * PT, null); pdf.clip(); pdf.discardPath(); pdf.addImage(p.fig.src, p.fig.tipo, q.x * PT, Y(q.y0), q.w * PT, (q.y1 - q.y0) * PT, p.fig.nome, "FAST"); pdf.restoreGraphicsState();
      }
    };
    const agua = M.P.agua && !T && marca?.logo ? await abre(marca.logo).catch(() => null) : null, folhas = G.filter((g) => !g.capa).length; let num = 0;
    G.forEach((g, i) => {
      if (i) pdf.addPage(); if (g.capa) return desenha(D.P, g); num++;
      if (T) pdf.addImage(T, "JPEG", 0, 0, 595.28, 841.89, "timbrado", "FAST");
      desenha(D.P.filter((p) => !(T && p.papel)), g);
      if (agua) { const w = 300, a = Math.min(300, w * agua.naturalHeight / agua.naturalWidth), l = a * agua.naturalWidth / agua.naturalHeight; alfa(.06); pdf.addImage(marca.logo, "PNG", (595.28 - l) / 2, (841.89 - a) / 2, l, a, "agua", "FAST"); alfa(1); }
      if (K && (g.topo || i)) desenha(K.P, { ini: 0, fim: 100, topo: 0 });
      const pg = `${num} de ${folhas}`, y = T ? 841.89 - M.P.baixo * PT + 20 : 811; pdf.setFont("geist", "normal"); pdf.setFontSize(8); pdf.setTextColor(110, 104, 122);
      if (!T) { pdf.setFillColor(226, 221, 236); pdf.rect(60 * PT, 795, 595.28 - 120 * PT, .6, "F"); pdf.setFillColor(tinta.r, tinta.g, tinta.b); pdf.rect(60 * PT, 794.6, 34, 1.4, "F"); pdf.text(pdf.splitTextToSize(rodape || M.pe, M.P.rubrica ? 270 : 400)[0] || "", 60 * PT, y, { charSpace: 0 }); }
      if (M.P.rubrica) { pdf.text("Rubrica", 372, y, { charSpace: 0 }); pdf.setFillColor(150, 144, 162); pdf.rect(402, y + 1, 78, .5, "F"); }
      pdf.setFont("geist", "bold"); pdf.setTextColor(tinta.r, tinta.g, tinta.b); pdf.text(pg, 595.28 - 60 * PT - pdf.getTextWidth(pg), y, { charSpace: 0 });
    });
    return { blob: pdf.output("blob"), paginas: G.length };
  } finally { cx.remove(); }
}

/* ---------- botões ---------- */
export const nomeArquivo = (t) => (String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90) || "documento") + ".pdf";
const baixa = (blob, nome) => { const u = URL.createObjectURL(blob), a = h("a", { href: u, download: nome, hidden: true }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
export async function baixarPdf(b, partes, o) {
  if (b.disabled) return; const antes = [...b.childNodes]; b.disabled = true; b.setAttribute("aria-busy", "true"); b.replaceChildren("Montando o PDF…");
  try {
    const nome = nomeArquivo(o.titulo), { blob } = await criarPdf(typeof partes === "function" ? partes() : partes, o), arq = new File([blob], nome, { type: "application/pdf" }), toque = matchMedia("(pointer:coarse)").matches;
    if (!toque || !navigator.canShare?.({ files: [arq] })) { baixa(blob, nome); return toast("PDF salvo nos seus downloads."); }
    const d = janela("O PDF está pronto", h("p", { class: "txt" }, nome), h("div", { class: "pe" }, bt("Baixar", () => { baixa(blob, nome); fechar(d); }, "vai", "exportar"), bt("Compartilhar", () => navigator.share({ files: [arq] }).then(() => fechar(d)).catch(() => {}), "p", "enviar")));
  } catch (e) { console.error(e); toast(navigator.onLine ? "Não foi possível montar o PDF. Tente de novo." : "Sem internet. Conecte e tente de novo."); }
  finally { b.disabled = false; b.removeAttribute("aria-busy"); b.replaceChildren(...antes); }
}
const tira = () => document.querySelector("#folha")?.remove();
export async function imprimirDoc(partes) {
  tira(); const f = h("div", { id: "folha" }, folhaA4(typeof partes === "function" ? partes() : partes)); document.body.append(f); await Promise.race([esperar(f), new Promise((ok) => setTimeout(ok, 2500))]);
  // No celular o aviso de "terminou" chega antes de a folha ser lida, então ela só sai bem depois.
  addEventListener("afterprint", () => setTimeout(() => f.remove(), matchMedia("(pointer:coarse)").matches ? 60000 : 800), { once: true }); print();
}
