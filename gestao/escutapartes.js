// Partes da área de trabalho da transcrição: resumo, capítulos, emoções, momentos, roteiros e diagramas.
import { h, gere, novoId, hoje, salvarReg } from "./nucleo.js?v=36";
import { ic, bt, bi, menu, toast, janela, fechar, cp, copiar } from "./ui.js?v=36";
import { ini, fim, txtS, nomeV, mmss, duraTxt } from "./escuta.js?v=36";
import * as IA from "./escuta-ia.js?v=36";
import { baixar, docx, nomeLimpo, xmeml, fcpxml } from "./escuta-textos.js?v=36";
import { cortes, criarCorte } from "./cortes.js?v=36";
import { itemNovo, ligaNova } from "./quadro.js?v=36";

export const PARTES = { resumo: ["Resumo", "analise"], texto: ["Transcrição", "transcricoes"], capitulos: ["Capítulos", "camadas"], emocoes: ["Emoções", "emocao"], momentos: ["Melhores momentos", "estrela"], roteiros: ["Roteiros", "notas"], diagramas: ["Diagramas", "mapa"], cortes: ["Cortes", "cortar"] };
const sel = (L, v) => { const s = h("select", {}, L.map(([k, n]) => h("option", { value: k }, n))); s.value = v; return { el: s, in: s }; };
const cab = (t, s, ...b) => h("div", { class: "tr-h" }, h("div", {}, h("h2", {}, t), s && h("p", { class: "fraco" }, s)), h("div", {}, b));
const etiq = (L) => L?.length > 0 && h("div", { class: "tr-e" }, L.map((e) => h("span", { style: `--v:${IA.corE(e)}` }, e)));

/* X: { C, x, ir, tocar(faixas), salvar, volta, aviso } */
export function parte(k, X) { return { resumo, capitulos, emocoes, momentos, roteiros, diagramas, cortes }[k](X); }

// O mesmo pedido por três caminhos: a leitura daqui, a IA do SYNQ ou a conta da própria empresa.
export function comIA(X, modo, extra, usar) {
  const { C, aviso } = X, t = IA.pedido(C, modo, extra), r = h("textarea", { rows: 6, placeholder: "Cole aqui a resposta inteira" }); let d; const fim1 = async (j) => { await usar(j); fechar(d); X.volta(); };
  const ia = gere() && bt("Usar a IA do SYNQ", async () => { ia.disabled = true; ia.textContent = "Lendo…"; try { await fim1(await IA.pedirIA(C, modo, extra)); } catch (e) { aviso(e); } ia.disabled = false; ia.textContent = "Usar a IA do SYNQ"; }, "p", "raio");
  d = janela("Ler com IA", h("p", { class: "txt" }, "O texto da transcrição, com os nomes que aparecem nele, vai para a IA que você escolher. O vídeo não vai."), ia, h("h3", {}, "Ou use o seu ChatGPT ou Claude"), h("p", { class: "fraco" }, "Copie o pedido, cole na sua conta e traga a resposta para cá."), bt("Copiar o pedido", () => copiar(t, "Pedido copiado."), "v", "copiar"), cp("Resposta", { el: r, in: r }), h("div", { class: "pe" }, bt("Usar a resposta", () => { try { fim1(IA.lerJson(r.value)).catch(aviso); } catch (e) { aviso(e); } }, "p")));
}
const lerTudo = (X) => comIA(X, "analise", "", async (j) => { const N = IA.usarAnalise(X.C, j); for (const [a, b] of N) { const v = X.C.vozes.find((z) => z.nome === a); if (v) v.nome = b; } await X.salvar(); toast(N.length ? "Leitura pronta. Confira os nomes das pessoas." : "Leitura pronta.", "ok"); });
const cartao = (X, c, ...mais) => h("article", { class: "tr-k" }, h("header", {}, bt(`${mmss(ini(X.C, c.i))} a ${mmss(fim(X.C, c.f))}`, () => X.tocar([[ini(X.C, c.i), fim(X.C, c.f)]]), "v", "tocar"), h("h3", {}, c.t), c.nota >= 0 && typeof c.nota === "number" && h("b", { title: "Força do trecho, de 0 a 100" }, c.nota)), c.r && h("p", {}, c.r), mais, h("div", { class: "tr-a" }, bt("Criar corte", () => criarCorte(X, c.t, Math.max(0, ini(X.C, c.i) - .15), Math.min(X.C.dur, fim(X.C, c.f) + .25)), "v", "cortar"), !c.fixo && X.C.roteiros.length > 0 && bt("Pôr no roteiro", () => porNoRoteiro(X, c), "v", "notas")));
function porNoRoteiro(X, c) { const { C } = X, s = sel(C.roteiros.map((r, k) => [k, r.t]), 0), d = janela("Pôr no roteiro", h("form", { onsubmit: (e) => { e.preventDefault(); const r = C.roteiros[+s.el.value]; r.cenas.push({ ...(r.cenas.at(-1) || {}), i: c.i, f: c.f, t: c.t, muda: "", nota: "" }); X.salvar().then(() => { fechar(d); toast("Trecho no fim do roteiro.", "ok"); }).catch(X.aviso); } }, cp("Roteiro", s), h("div", { class: "pe" }, h("button", { class: "bt p" }, "Pôr no roteiro")))); }

function resumo(X) {
  const { C } = X, fala = C.S.reduce((s, _, i) => s + fim(C, i) - ini(C, i), 0), V = C.vozes.map((v, q) => [v, C.S.reduce((s, z, i) => s + (z[2] === q ? fim(C, i) - ini(C, i) : 0), 0)]).sort((a, b) => b[1] - a[1]);
  return [cab("Resumo", C.leitura === "ia" ? "Lido com IA. Confira antes de usar." : "Leitura automática, feita neste computador. A IA traz títulos e resumos melhores.", bt("Ler com IA", () => lerTudo(X), "p", "raio")), h("div", { class: "tr-n" }, [["Duração", duraTxt(C.dur)], ["Tempo de fala", duraTxt(fala)], ["Palavras", C.P.length.toLocaleString("pt-BR")], ["Pessoas", C.vozes.length]].map(([a, b]) => h("div", {}, h("small", {}, a), h("b", {}, b)))), C.sinopse && h("p", { class: "tr-sin" }, C.sinopse),
    h("h3", {}, "Quem falou mais"), V.map(([v, s]) => h("div", { class: "tr-q" }, h("span", {}, v.nome), h("i", {}, h("em", { style: `width:${s / fala * 100}%;background:${v.cor}` })), h("small", {}, duraTxt(s)))), C.ganchos.length > 0 && h("h3", {}, "Momentos mais fortes"), C.ganchos.slice(0, 4).map((g) => cartao(X, g, etiq(g.e)))];
}
function capitulos(X) {
  const { C } = X; return [cab("Capítulos", "O material dividido por assunto.", bt("Copiar para o YouTube", () => copiar(C.caps.map((c, k) => `${k ? mmss(ini(C, c.i)) : "0:00"} ${c.t}`).join("\n"), "Capítulos copiados."), "v", "copiar"), bt("Ler com IA", () => lerTudo(X), "v", "raio")),
    C.caps.map((c, k) => cartao(X, c, c.temas?.length > 0 && h("p", { class: "fraco" }, c.temas.join(", ")), c.m?.map((m) => bt(`${mmss(ini(C, m.i))} ${m.t}`, () => X.tocar([[ini(C, m.i), fim(C, m.f)]]), "v")), h("div", {}, bi("lapis", "Mudar o título", () => { const n = h("input", { value: c.t, maxlength: 90, required: true }), d = janela("Título do capítulo", h("form", { onsubmit: (e) => { e.preventDefault(); C.caps[k].t = n.value.trim() || c.t; X.salvar().then(() => { fechar(d); X.volta(); }).catch(X.aviso); } }, cp("Título", { el: n, in: n }), h("div", { class: "pe" }, h("button", { class: "bt p" }, "Guardar")))); }))))];
}
function emocoes(X) {
  const { C } = X, L = Object.entries(C.emo).map(([s, [e, n]]) => ({ s: +s, e, n })).sort((a, b) => a.s - b.s), N = [...new Set(L.flatMap((x) => x.e))], cx = h("div", {}); let so = "";
  const pinta = () => cx.replaceChildren(h("div", { class: "tr-f" }, ["", ...N].map((e) => h("button", { type: "button", "aria-pressed": String(so === e), onclick: () => { so = e; pinta(); } }, e || "Todas"))), ...L.filter((x) => !so || x.e.includes(so)).map((x) => cartao(X, { t: nomeV(C, x.s), r: txtS(C, x.s), i: x.s, f: x.s }, etiq(x.e), h("small", { class: "fraco" }, `Intensidade ${x.n} de 10`)))); pinta();
  return [cab("Emoções", "Onde o sentimento aparece na fala."), h("div", { class: "tr-m" }, L.map((x) => h("button", { type: "button", title: `${mmss(ini(C, x.s))}: ${x.e.join(", ")}`, "aria-label": `${x.e[0]} em ${mmss(ini(C, x.s))}`, style: `left:${ini(C, x.s) / C.dur * 100}%;width:${Math.max(.8, (fim(C, x.s) - ini(C, x.s)) / C.dur * 100)}%;height:${30 + x.n * 7}%;background:${IA.corE(x.e[0])}`, onclick: () => X.ir(ini(C, x.s), true) }))), cx];
}
const momentos = (X) => [cab("Melhores momentos", "Trechos que funcionam sozinhos, do mais forte ao mais fraco.", bt("Ler com IA", () => lerTudo(X), "v", "raio")), X.C.ganchos.length ? X.C.ganchos.map((g) => cartao(X, g, etiq(g.e))) : h("p", { class: "fraco" }, "Não encontrei trechos fortes neste material.")];

/* ---------- roteiros ---------- */
let abertoR = -1;
function roteiros(X) {
  const { C } = X, r = C.roteiros[abertoR]; if (r) return roteiro(X, r);
  const tipo = sel([["Filme completo", "Filme completo"], ["Teaser", "Teaser"]], "Filme completo"), dur = sel([[0, "Automática"], [45, "45 segundos"], [90, "1 min 30"], [180, "3 minutos"], [300, "5 minutos"], [600, "10 minutos"], [1200, "20 minutos"]], "0"), est = sel(Object.entries(IA.ESTILOS).map(([k, d]) => [k, `${k}: ${d}`]), "Me sugira"), ctx = h("textarea", { rows: 3, maxlength: 600, placeholder: "Ex.: a mãe da noiva faleceu, dar espaço para essa fala" });
  const op = () => ({ tipo: tipo.in.value, dur: +dur.in.value, estilo: est.in.value, contexto: ctx.value.trim() }), guarda = async (L) => { C.roteiros.push(...L); await X.salvar(); };
  return [cab("Roteiros", "Monta a ordem das falas usando só o que foi dito."), h("div", { class: "campos" }, cp("Entrega", tipo), cp("Duração das falas", dur), cp("Estilo", est)), cp("O que a gravação não conta", { el: ctx, in: ctx }),
    h("div", { class: "tr-a" }, bt("Montar roteiro", () => guarda([IA.roteiroSozinho(C, op())]).then(() => { abertoR = C.roteiros.length - 1; X.volta(); }).catch(X.aviso), "p", "notas"), bt("Pedir 3 caminhos para a IA", () => { const o = op(); comIA(X, "roteiro", `${o.tipo}. Duração das falas: ${o.dur ? duraTxt(o.dur) : "a que o material pedir"}. Estilo: ${o.estilo}. ${o.contexto}`, (j) => guarda(IA.usarCaminhos(C, j, { tipo: o.tipo, pedido: o.dur }))); }, "v", "raio")),
    C.roteiros.length > 0 && h("h3", {}, "Seus roteiros"), C.roteiros.map((z, k) => h("article", { class: "tr-k" }, h("header", {}, h("h3", {}, z.t), menu("", "pontos", ["Apagar", "lixeira", () => { const [a] = C.roteiros.splice(k, 1); X.salvar().then(() => { X.volta(); toast("Roteiro apagado.", "ok", () => { C.roteiros.splice(k, 0, a); X.salvar().then(X.volta).catch(X.aviso); }); }).catch(X.aviso); }])), h("p", {}, z.ideia || z.resumo), z.aviso && h("p", { class: "fraco" }, z.aviso), h("div", {}, bt("Abrir", () => { abertoR = k; X.volta(); }, "v"))))];
}
function roteiro(X, r) {
  const { C, x } = X, T = r.cenas.map((c) => [ini(C, c.i), fim(C, c.f)]), s = IA.duraR(C, r), nome = nomeLimpo(r.t), move = (k, d) => { const [c] = r.cenas.splice(k, 1); if (d) r.cenas.splice(k + d, 0, c); X.salvar().then(X.volta).catch(X.aviso); }, falas = (c) => Array.from({ length: c.f - c.i + 1 }, (_, n) => c.i + n), G = r.cenas.map((c) => ({ t: `${c.ato}: ${c.t}`, r: [c.muda, c.nota].filter(Boolean).join(" "), L: falas(c) }));
  return [cab(r.t, `${duraTxt(s)} de fala${r.pedido ? `, pedido de ${duraTxt(r.pedido)}` : ""}`, bt("Todos", () => { abertoR = -1; X.volta(); }, "v", "voltar"), bt("Ouvir na ordem", () => X.tocar(T), "p", "tocar"), menu("Baixar", "exportar", ["Word (DOCX)", "contratos", () => docx(C, r.t, [], { nota: r.ideia || r.resumo, grupos: G }).then((b) => baixar(nome + ".docx", b)).catch(X.aviso)], ["Premiere e DaVinci (XML)", "producao", () => baixar(nome + ".xml", xmeml(C, x.arquivo, [{ nome: r.t, T }]), "application/xml")], ["Final Cut (FCPXML)", "producao", () => baixar(nome + ".fcpxml", fcpxml(C, x.arquivo, [{ nome: r.t, T }]), "application/xml")])),
    r.pedido > 0 && s < r.pedido * .85 && h("p", { class: "fraco" }, "O material não chega ao tempo pedido. Nada foi inventado para completar."), h("p", {}, r.ideia || r.resumo),
    r.cenas.map((c, k) => cartao(X, { t: `${c.ato}: ${c.t}`, i: c.i, f: c.f, fixo: true }, h("blockquote", {}, falas(c).map((n) => h("p", {}, h("b", {}, nomeV(C, n) + ": "), txtS(C, n)))), c.muda && h("p", {}, h("b", {}, "O que muda: "), c.muda), c.nota && h("p", {}, h("b", {}, "Montagem: "), c.nota), h("div", {}, k > 0 && bi("cima", "Subir", () => move(k, -1)), k < r.cenas.length - 1 && bi("baixo", "Descer", () => move(k, 1)), r.cenas.length > 1 && bi("x", "Tirar do roteiro", () => move(k, 0)))))];
}

/* ---------- diagramas ---------- */
let modoD = "mapa";
const NS = "http://www.w3.org/2000/svg", sv = (t, a = {}, ...k) => { const e = document.createElementNS(NS, t); for (const [n, v] of Object.entries(a)) e.setAttribute(n, v); e.append(...k); return e; };
const quebra = (t, n) => { const L = [""]; for (const w of String(t).split(/\s+/)) (L.at(-1) + " " + w).trim().length > n && L.at(-1) ? L.push(w) : (L[L.length - 1] = (L.at(-1) + " " + w).trim()); return L.slice(0, 3); };
function desenho(X) {
  const { C, x } = X, G = [], caixa = (a, b, w, t, cor, i) => { const L = quebra(t, Math.floor(w / 8)), g = sv("g", i == null ? {} : { style: "cursor:pointer" }, sv("rect", { x: a, y: b, width: w, height: 58, rx: 12, fill: "#ffffff", stroke: cor, "stroke-width": 2 }), ...L.map((l, k) => { const e = sv("text", { x: a + 12, y: b + 34 + (k - (L.length - 1) / 2) * 16, "font-size": 13, "font-family": "sans-serif", fill: "#17141f" }); e.textContent = l; return e; })); if (i != null) g.addEventListener("click", () => X.ir(i, true)); G.push(g); }, liga = (d) => G.unshift(sv("path", { d, fill: "none", stroke: "#a78bfa", "stroke-width": 2 })); let W, H;
  if (modoD === "mapa") { let y = 20; const R = []; for (const c of C.caps) { const F = C.ganchos.filter((g) => g.i >= c.i && g.i <= c.f), y0 = y; F.forEach((g) => { caixa(620, y, 260, g.t, "#12937f", ini(C, g.i)); y += 74; }); if (!F.length) y += 74; const m = (y0 + y - 74) / 2; caixa(310, m, 250, c.t, "#7c3aed", ini(C, c.i)); F.forEach((_, n) => liga(`M560 ${m + 29}C590 ${m + 29} 590 ${y0 + n * 74 + 29} 620 ${y0 + n * 74 + 29}`)); R.push(m); } H = y + 10; W = 900; const m = H / 2 - 29; caixa(20, m, 230, x.nome, "#5b21b6"); R.forEach((r) => liga(`M250 ${m + 29}C280 ${m + 29} 280 ${r + 29} 310 ${r + 29}`)); }
  else if (modoD === "fluxo") { W = 420; H = C.caps.length * 98 + 10; C.caps.forEach((c, k) => { caixa(60, 20 + k * 98, 300, `${mmss(ini(C, c.i))} ${c.t}`, "#7c3aed", ini(C, c.i)); if (k) liga(`M210 ${k * 98 - 20}V${20 + k * 98}`); }); }
  else { W = Math.max(900, C.caps.length * 200 + 60); H = 270; liga(`M30 135H${W - 30}`); C.caps.forEach((c, k) => { const a = 30 + k * 200; caixa(a, k % 2 ? 175 : 37, 180, `${mmss(ini(C, c.i))} ${c.t}`, "#7c3aed", ini(C, c.i)); liga(`M${a + 90} ${k % 2 ? 175 : 95}V135`); }); }
  return sv("svg", { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img", "aria-label": "Diagrama da transcrição" }, sv("rect", { width: W, height: H, fill: "#faf9fc" }), ...G);
}
function diagramas(X) {
  const { C, x } = X, s = desenho(X), W = +s.getAttribute("width"), H = +s.getAttribute("height"), nome = nomeLimpo(x.nome) + "-" + modoD, svg = () => new XMLSerializer().serializeToString(s);
  const png = async () => { const i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg()); await i.decode(); const k = Math.min(2, 8000 / Math.max(W, H)), c = h("canvas", { width: W * k, height: H * k }); c.getContext("2d").drawImage(i, 0, 0, W * k, H * k); baixar(nome + ".png", await new Promise((ok) => c.toBlob(ok))); };
  const quadro = async () => { const c = itemNovo("ideia", 0, 200, { rot: "Tema", titulo: x.nome, dest: true }), P = C.caps.map((p, k) => itemNovo("ideia", 420, k * 180, { rot: mmss(ini(C, p.i)), titulo: p.t, texto: p.r })); await salvarReg("quadros", { id: novoId(), nome: x.nome, modelo: "mapa", criado: hoje(), itens: [c, ...P], liga: P.map((p) => ligaNova(c.id, p.id)) }); toast("Está em Quadros visuais.", "ok"); };
  return [cab("Diagramas", "Toque em um item para ouvir.", gere() && bt("Levar para Quadros visuais", () => quadro().catch(X.aviso), "v", "quadros"), menu("Baixar", "exportar", ["Imagem (PNG)", "foto", () => png().catch(X.aviso)], ["Vetor (SVG)", "mapa", () => baixar(nome + ".svg", svg(), "image/svg+xml")])), h("div", { class: "tr-f" }, [["mapa", "Mapa mental"], ["fluxo", "Fluxo"], ["linha", "Linha do tempo"]].map(([k, n]) => h("button", { type: "button", "aria-pressed": String(modoD === k), onclick: () => { modoD = k; X.volta(); } }, n))), h("div", { class: "tr-d" }, s)];
}
export const zerar = () => { abertoR = -1; };
