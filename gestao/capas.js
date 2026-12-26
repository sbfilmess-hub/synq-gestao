// O acabamento do PDF: capa, cabeçalho, papel timbrado e certificado de assinatura. O texto do documento não muda, só a roupa.
import { h } from "./nucleo.js?v=42";
import { vesteFolha, contatos, logotipo } from "../visual.js?v=69";
export const ESTILOS_PDF = { cor: ["Cor da marca", "Um cartão com a cor da sua marca e os dados embaixo"], foto: ["Foto", "Uma foto sua abre o documento"], revista: ["Revista", "Branco, com título grande e faixa lateral"], classico: ["Clássico", "Tudo no centro, com moldura fina"], simples: ["Sem capa", "O texto começa na primeira página"] };
export const TAMANHOS = { compacto: "Compacta", normal: "Normal", grande: "Grande" };
export const PADRAO_P = { estilo: "cor", tam: "normal", quadros: true, cabeca: true, agua: false, rubrica: false, folha: "", topo: 150, baixo: 130 };
const IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, lim = (x, a, b, p) => { const n = Math.round(Number(x)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : p; }, bool = (x, p) => (typeof x === "boolean" ? x : p);
// Pode vir de um link público: só passa o que está na lista.
export function lerPdf(p) {
  p = p && typeof p === "object" ? p : {}; const D = PADRAO_P;
  return { estilo: Object.hasOwn(ESTILOS_PDF, p.estilo) ? p.estilo : D.estilo, tam: Object.hasOwn(TAMANHOS, p.tam) ? p.tam : D.tam, quadros: bool(p.quadros, D.quadros), cabeca: bool(p.cabeca, D.cabeca), agua: bool(p.agua, D.agua), rubrica: bool(p.rubrica, D.rubrica), folha: IMG.test(p.folha || "") && p.folha.length <= 130000 ? p.folha : "", topo: lim(p.topo, 50, 360, D.topo), baixo: lim(p.baixo, 60, 320, D.baixo) };
}
const marca = (o, cl) => h("div", { class: "marca9 " + cl }, logotipo(o.logo, o.empresa, "") || h("strong", {}, o.empresa || ""));
const corpoNome = (n) => (n.length > 44 ? 34 : n.length > 28 ? 42 : n.length > 16 ? 52 : 62);

/* ---------- capa ---------- */
function capa(P, o, tipo, nome, fatos) {
  const foto = P.estilo === "foto" && (o.fotos || []).find((x) => IMG.test(x?.src || "")), est = P.estilo === "foto" && !foto ? "cor" : P.estilo;
  const cx = h("section", { class: `pcapa pc-${est}` }), V = vesteFolha(cx, o.visual), k = est === "foto" ? .8 : est === "classico" ? .86 : 1; cx.classList.remove("cp-centro", "cp-faixa");
  const tit = h("div", { class: "pc-t" }, h("span", { class: "pc-k" }, tipo), h("h1", { style: `--tn:${Math.round(corpoNome(nome || tipo) * k)}px` }, nome || o.empresa || ""), o.numero && h("small", {}, `Nº ${o.numero}`));
  const F = fatos.length ? h("dl", { class: "pc-f" }, fatos.map(([a, b]) => h("div", {}, h("dt", {}, a), h("dd", {}, b)))) : null, pe = h("p", { class: "pc-p" }, h("b", {}, o.empresa || ""), [V.frase, ...contatos(V).map((x) => x[0])].filter(Boolean).map((x) => h("span", {}, x)));
  if (foto) cx.append(h("img", { class: "fundo1", src: foto.src, alt: "", style: `object-position:50% ${Math.min(100, Math.max(0, Number(foto.y ?? 45) || 0))}%` }));
  cx.append(h("div", { class: "pc-m" }, est === "cor" ? h("div", { class: "pc-c" }, marca(o, ""), tit) : [marca(o, ""), tit], F, pe)); return cx;
}
/* ---------- certificado ---------- */
function certificado(o) {
  const a = o.prova; if (!a) return null; const L = [["Documento", o.titulo], ["Contrato", o.numero], ["Assinado por", a.nome], ["CPF ou CNPJ", a.documento], ["Data e hora", a.quando], ["Aparelho usado", a.aparelho], ["Empresa", [o.empresa, o.documento].filter(Boolean).join(", ")]].filter((x) => x[1]);
  const cx = h("section", { class: "pcert" }); vesteFolha(cx, o.visual); cx.classList.remove("cp-centro", "cp-faixa");
  cx.append(h("h2", {}, "Certificado de assinatura"), h("p", {}, "Este documento foi lido e assinado por meio eletrônico. Os dados abaixo foram registrados no momento da assinatura."), h("dl", {}, L.map(([x, y]) => h("div", {}, h("dt", {}, x), h("dd", {}, y)))), IMG.test(a.assinatura || "") && h("div", { class: "pcert-a" }, h("img", { src: a.assinatura, alt: "Assinatura" }), h("span", {}, a.nome)), a.resumo && h("div", { class: "pcert-c" }, h("b", {}, "Código de verificação do texto"), h("span", {}, a.resumo), h("small", {}, "O código é calculado a partir do texto. Se uma letra mudar, o código também muda.")));
  return cx;
}
// "Mozilla/5.0 (iPhone…" vira "iPhone, Safari": quem lê o certificado entende.
export const aparelhoDe = (u = "") => { const s = String(u), a = /iPhone/.test(s) ? "iPhone" : /iPad/.test(s) ? "iPad" : /Android/.test(s) ? "Celular Android" : /Macintosh/.test(s) ? "Computador Mac" : /Windows/.test(s) ? "Computador Windows" : /Linux/.test(s) ? "Computador Linux" : "", n = /Edg\//.test(s) ? "Edge" : /OPR\//.test(s) ? "Opera" : /Firefox|FxiOS/.test(s) ? "Firefox" : /Chrome|CriOS/.test(s) ? "Chrome" : /Safari/.test(s) ? "Safari" : ""; return [a, n].filter(Boolean).join(", ") || s.slice(0, 80); };
/* ---------- veste ---------- */
// Recebe o papel já com o texto e devolve as folhas do PDF. O título e os dados principais passam para a capa, sem repetir.
export function vesteA4(doc, o = {}) {
  const P = lerPdf(o.pdf), S = [], c1 = doc.querySelector(".capa1"), alvo = doc.querySelector(":scope>.alvo1"); doc.classList.add("pf", "pf-" + P.tam, "pe-" + P.estilo); if (!P.quadros) doc.classList.add("pf-semq");
  if (P.estilo !== "simples" && (c1 || o.titulo)) {
    const nome = c1 ? (c1.querySelector("h1 span") ? c1.querySelector("h1 b") : null)?.textContent || "" : o.cliente || "", tipo = c1 ? (c1.querySelector("h1 span") || c1.querySelector("h1 b"))?.textContent || "" : o.titulo;
    const fatos = alvo ? [...alvo.querySelectorAll(".it")].map((x) => [x.querySelector("span")?.textContent || "", x.querySelector("b")?.textContent || ""]).filter((x) => x[1] && x[1] !== "—") : o.fatos || [];
    S.push(capa(P, o, tipo, nome, fatos)); c1?.remove(); alvo?.remove(); doc.classList.add("pf-dep");
  } else if (P.folha) doc.classList.add("pf-tim");
  S.push(doc); const ce = certificado(o); if (ce) S.push(ce); return S;
}
// O que se repete em toda página: cabeçalho e rodapé, no desenho da marca.
export function moldura(o = {}) {
  const P = lerPdf(o.pdf), V0 = h("div", { class: "pcab" }), V = vesteFolha(V0, o.visual); V0.classList.remove("cp-centro", "cp-faixa", "cp-reto");
  if (P.cabeca && !P.folha) V0.append(marca(o, "mc"), h("span", {}, o.resumoCab || o.titulo || ""));
  return { P, cab: V0.childElementCount ? V0 : null, cor: corDe(V0), pe: [o.empresa, V.site || (V.insta && "@" + V.insta), o.numero && `Nº ${o.numero}`].filter(Boolean).join("   |   ") };
}
const corDe = (el) => el.style.getPropertyValue("--rx1").trim() || "#5f25c9";

/* ---------- papel timbrado ---------- */
export const lerFolha = (arq) => new Promise((ok, no) => {
  const i = new Image(), u = URL.createObjectURL(arq); i.onerror = () => { URL.revokeObjectURL(u); no(new Error("Não consegui ler essa imagem.")); };
  i.onload = () => { URL.revokeObjectURL(u); const pr = i.naturalHeight / i.naturalWidth; if (pr < 1.3 || pr > 1.53) return no(new Error("A arte precisa estar em pé, no tamanho de uma folha A4 (por exemplo, 1240 × 1754).")); let r = ""; for (const [w, q] of [[1240, .86], [1240, .74], [1080, .72], [940, .68], [820, .62], [700, .55]]) { const c = h("canvas", { width: w, height: Math.round(w * 1.4143) }), x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); r = c.toDataURL("image/jpeg", q); if (r.length <= 130000) return ok(r); } no(new Error("Esta arte tem detalhes demais. Use um desenho mais simples, com fundo claro.")); };
  i.src = u;
});
// Desenho com a área do texto marcada, para montar a arte no Canva ou no Photoshop.
export function guiaA4(P) {
  const c = h("canvas", { width: 1240, height: 1754 }), x = c.getContext("2d"), k = 1240 / 794, t = P.topo * k, b = P.baixo * k; x.fillStyle = "#fff"; x.fillRect(0, 0, 1240, 1754); x.fillStyle = "#f3effc"; x.fillRect(60 * k, t, 1240 - 120 * k, 1754 - t - b); x.setLineDash([14, 10]); x.lineWidth = 3; x.strokeStyle = "#6d28d9"; x.strokeRect(60 * k, t, 1240 - 120 * k, 1754 - t - b); x.fillStyle = "#6d28d9"; x.font = "500 34px sans-serif"; x.textAlign = "center"; x.fillText("O texto do documento fica aqui", 620, 860); x.fillStyle = "#8a8496"; x.font = "400 26px sans-serif"; x.fillText("Seu cabeçalho", 620, t / 2); x.fillText("Seu rodapé", 620, 1754 - b / 2); return c.toDataURL("image/png");
}
