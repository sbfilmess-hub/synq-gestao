// Roteiros: caminhos lado a lado, conferência da história, troca de falas, ajuste palavra por palavra e vídeo do roteiro inteiro.
import { h, gere } from "./nucleo.js?v=37";
import { bt, bi, menu, toast, janela, fechar, cp } from "./ui.js?v=37";
import { mmss, duraTxt, trechosDe } from "./escuta.js?v=37";
import * as IA from "./escuta-ia.js?v=37";
import * as H from "./historia.js?v=37";
import { baixar, docx, nomeLimpo, xmeml, fcpxml } from "./escuta-textos.js?v=37";
import { criarCorte } from "./cortes.js?v=37";

let aberto = -1, vendo = false, lido = [null, "", null]; export const zerarR = () => { aberto = -1; vendo = false; lido = [null, "", null]; };
const cop = (x) => structuredClone(x), sel = (L, v) => { const s = h("select", {}, L.map(([k, n]) => h("option", { value: k }, n))); s.value = v; return { el: s, in: s }; };
const cab = (t, s, ...b) => h("div", { class: "tr-h" }, h("div", {}, h("h2", {}, t), s && h("p", { class: "fraco" }, s)), h("div", {}, b));
// O estudo do material fica guardado enquanto o texto não muda.
const estudo = (C) => { const k = [C.P.join(" ").length, C.S.length, C.S.map((s) => s[2]).join(""), C.fav.join(), C.G.length, C.leitura, C.P.slice(0, 40).join()].join("|"); if (lido[0] !== C || lido[1] !== k) lido = [C, k, H.estudar(C)]; return lido[2]; };
const faixas = (C, c) => trechosDe(C, ...H.faixaC(C, c), { vicios: true, lista: ["hum", "hã", "ahn", "hmm", "ahm", "uh"] });
const junto = (C, c) => H.textoC(C, c).map((x) => x.t).join(" "), soma = (C, r) => r.cenas.flatMap((c) => faixas(C, c)).reduce((s, [a, b]) => s + b - a, 0), corta = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s\S*$/, "").replace(/[.,:;]+$/, "") + "…" : t);
const NS = "http://www.w3.org/2000/svg", sv = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
function curva(r) {
  const N = r.cenas.map((c) => c.nv ?? .5), n = N.length, P = N.map((v, i) => [n > 1 ? 8 + i * 284 / (n - 1) : 150, 60 - v * 50]), s = sv("svg", { viewBox: "0 0 300 66", class: "tr-cv", role: "img", "aria-label": `Intensidade da emoção em ${n} ${n === 1 ? "cena" : "cenas"}` });
  if (n > 1) { let d = `M${P[0]}`; for (let i = 1; i < n; i++) { const m = (P[i - 1][0] + P[i][0]) / 2; d += `C${m} ${P[i - 1][1]} ${m} ${P[i][1]} ${P[i]}`; } s.append(sv("path", { d: `${d}L${P.at(-1)[0]} 66L${P[0][0]} 66Z`, class: "a" }), sv("path", { d, class: "l" })); } P.forEach(([x, y], i) => { const c = sv("circle", { cx: x, cy: y, r: 3.4 }), t = sv("title", {}); t.textContent = r.cenas[i].t; c.append(t); s.append(c); }); return s;
}

export function roteiros(X) {
  const { C } = X, r = C.roteiros[aberto]; if (r) return roteiro(X, r); C.caminhos ||= []; const u = C.pedidoR || {};
  const tipo = sel(["Filme completo", "Teaser"].map((k) => [k, k]), u.tipo || "Filme completo"), dur = sel([[0, "Automática"], [30, "30 segundos"], [60, "1 minuto"], [90, "1 min 30"], [180, "3 minutos"], [300, "5 minutos"], [600, "10 minutos"], [1200, "20 minutos"]], String(u.dur || 0)), est = sel(Object.entries(IA.ESTILOS).map(([k, d]) => [k, `${k}: ${d}`]), u.estilo || "Me sugira"), ctx = h("textarea", { rows: 3, maxlength: 600, value: u.contexto || "", placeholder: "Ex.: o avô faleceu no mês passado, dar espaço para essa fala" });
  const op = () => (C.pedidoR = { tipo: tipo.in.value, dur: +dur.in.value, estilo: est.in.value, contexto: ctx.value.trim() }), mostra = async (L) => { C.caminhos = L; vendo = true; await X.salvar(); };
  const cria = () => { const L = H.caminhos(C, { ...op(), E: estudo(C) }); if (!L.length) return toast("Não há fala suficiente para montar uma história."); mostra(L).then(X.volta).catch(X.aviso); }, extra = () => { const o = op(), F = estudo(C).fios.slice(0, 4).map((f) => `${f.w} (trechos ${[...new Set(f.F.map((n) => estudo(C).F[n].s + 1))].join(", ")})`); return `${o.tipo}. Duração das falas: ${o.dur ? duraTxt(o.dur) : "a que o material pedir"}. Estilo: ${o.estilo}. ${o.contexto}${F.length ? ` Detalhes que voltam na conversa: ${F.join("; ")}.` : ""}`; };
  const falta = H.faltas(C, estudo(C));
  return [cab("Roteiros", "Compare histórias diferentes feitas com as mesmas falas. Nada é inventado."), h("div", { class: "campos" }, cp("Entrega", tipo), cp("Duração das falas", dur), cp("Estilo", est)), cp("O que a gravação não conta", { el: ctx, in: ctx }),
    h("div", { class: "tr-a" }, bt("Criar histórias", cria, "p", "notas"), bt("Criar com IA", () => X.comIA("roteiro", extra(), (j) => { const o = op(), L = IA.usarCaminhos(C, j, { tipo: o.tipo, pedido: o.dur, ia: true }); for (const z of L) z.cenas.forEach((c) => (c.nv = forca(C, c))); return mostra(L); }), "v", "raio")), h("p", { class: "fraco" }, "Os trechos favoritos e destacados na transcrição têm prioridade."),
    C.caminhos.length > 0 && vendo && [h("h3", {}, "Escolha um caminho"), h("div", { class: "tr-cs" }, C.caminhos.map((z) => caminho(X, z)))],
    C.caminhos.length > 0 && !vendo && bt(`Ver os ${C.caminhos.length} últimos caminhos`, () => { vendo = true; X.volta(); }, "v", "analise"),
    C.roteiros.length > 0 && h("h3", {}, "Seus roteiros"), C.roteiros.map((z, k) => h("article", { class: "tr-k" }, h("header", {}, h("h3", {}, z.t), h("small", { class: "fraco" }, `${z.cenas.length} ${z.cenas.length === 1 ? "cena" : "cenas"}, ${duraTxt(soma(C, z))}`), menu("", "pontos", ["Duplicar", "copiar", () => { C.roteiros.splice(k + 1, 0, { ...cop(z), t: z.t + " (cópia)" }); X.salvar().then(X.volta).catch(X.aviso); }], ["Apagar", "lixeira", () => { const [a] = C.roteiros.splice(k, 1); X.salvar().then(() => { X.volta(); toast("Roteiro apagado.", "ok", () => { C.roteiros.splice(k, 0, a); X.salvar().then(X.volta).catch(X.aviso); }); }).catch(X.aviso); }])), h("p", {}, z.ideia || z.resumo), h("div", {}, bt("Abrir", () => { aberto = k; X.volta(); }, "v")))),
    falta.length > 0 && h("details", { class: "tr-ft" }, h("summary", {}, "O que falta nesta gravação e o que perguntar"), falta.map((f) => h("p", {}, h("b", {}, f.falta + " "), f.pergunta)))];
}
const forca = (C, c) => { const { wa, wb } = H.palavras(C, c); return Math.max(.2, ...estudo(C).F.filter((f) => f.wa < wb && f.wb > wa).map((f) => f.nv)); };
function caminho(X, z) {
  const { C } = X, a = z.cenas[0], b = z.cenas.at(-1);
  return h("article", { class: "tr-cm" }, h("header", {}, h("h3", {}, z.t), h("small", { class: "fraco" }, `${z.estilo}, ${z.cenas.length} ${z.cenas.length === 1 ? "cena" : "cenas"}, ${duraTxt(soma(C, z))}`)), curva(z), h("p", {}, z.ideia), z.forma && h("p", { class: "fraco" }, z.forma),
    h("p", {}, h("b", {}, "Abre com: "), `“${corta(junto(C, a), 110)}”`), z.cenas.length > 1 && h("p", {}, h("b", {}, "Fecha com: "), `“${corta(junto(C, b), 110)}”`), h("div", { class: "tr-fm" }, h("span", {}, `Sustentação ${z.firme} de 10`), h("i", {}, h("em", { style: `width:${z.firme * 10}%` }))), z.aviso && h("p", { class: "tr-av" }, z.aviso),
    h("div", { class: "tr-a" }, bt("Usar este", () => { const n = cop(z); C.roteiros.push(n); vendo = false; aberto = C.roteiros.length - 1; X.salvar().then(X.volta).catch(X.aviso); }, "p"), bt("Ouvir", () => X.tocar(z.cenas.flatMap((c) => faixas(C, c))), "v", "tocar")));
}

function roteiro(X, r) {
  const { C, x } = X, E = estudo(C), T = r.cenas.flatMap((c) => faixas(C, c)), s = soma(C, r), nome = nomeLimpo(r.t), O = H.conferir(C, r, E);
  // Toda mudança refaz atos e orientações, sem apagar o que a pessoa ou a IA escreveu.
  const muda = (fn, msg) => { const antes = cop(r); fn(); if (r.cenas.length) H.reescrever(C, r, E); X.salvar().then(() => { X.volta(); if (msg) toast(msg, "ok", () => { for (const k in r) delete r[k]; Object.assign(r, antes); X.salvar().then(X.volta).catch(X.aviso); }); }).catch(X.aviso); };
  const G = r.cenas.map((c, k) => ({ t: `${k + 1}. ${c.ato}: ${c.t}`, r: [c.muda, c.nota && "Montagem: " + c.nota].filter(Boolean).join(" "), L: H.textoC(C, c).map((z, n) => ({ a: n ? null : H.faixaC(C, c)[0], n: C.vozes[z.q]?.nome || "Pessoa", t: z.t })) }));
  const versao = (dur, tipo) => { const L = H.caminhos(C, { tipo, dur, estilo: IA.ESTILOS[r.estilo] ? r.estilo : "Me sugira", quantos: 1, E }); if (!L[0]) return; L[0].base = r.base || r.t; L[0].t = `${L[0].base}, ${dur < 60 ? dur + " segundos" : dur === 60 ? "1 minuto" : dur / 60 + " minutos"}`; C.roteiros.push(L[0]); aberto = C.roteiros.length - 1; X.salvar().then(X.volta).catch(X.aviso); };
  const ver = [...new Set(r.cenas.flatMap((c) => c.ver || []))];
  return [cab(r.t, `${r.cenas.length} ${r.cenas.length === 1 ? "cena" : "cenas"}, ${duraTxt(s)} de fala${r.pedido ? `, pedido de ${duraTxt(r.pedido)}` : ""}`, bt("Todos", () => { aberto = -1; X.volta(); }, "v", "voltar"), bt("Ouvir na ordem", () => X.tocar(T), "p", "tocar"), bt("Criar vídeo", () => criarCorte(X, r.t, T[0][0], T[0][1], T), "v", "cortar"),
      menu("Outra versão", "copiar", ["30 segundos", "notas", () => versao(30, "Teaser")], ["1 minuto", "notas", () => versao(60, "Teaser")], ["3 minutos", "notas", () => versao(180, "Filme completo")], ["5 minutos", "notas", () => versao(300, "Filme completo")]),
      menu("Baixar", "exportar", ["Word (DOCX)", "contratos", () => docx(C, r.t, [], { nota: [r.ideia || r.resumo, r.forma, ver.length && "Imagens para separar: " + ver.join(", ") + "."].filter(Boolean).join(" "), grupos: G }).then((b) => baixar(nome + ".docx", b)).catch(X.aviso)], ["Premiere e DaVinci (XML)", "producao", () => baixar(nome + ".xml", xmeml(C, x.arquivo, [{ nome: r.t, T }]), "application/xml")], ["Final Cut (FCPXML)", "producao", () => baixar(nome + ".fcpxml", fcpxml(C, x.arquivo, [{ nome: r.t, T }]), "application/xml")])),
    h("p", { class: "tr-sin" }, r.ideia || r.resumo), curva(r), r.forma && h("p", { class: "fraco" }, r.forma),
    O.length > 0 && h("div", { class: "tr-cf" }, h("h3", {}, "Confira antes de montar"), O.map((o) => h("div", {}, h("p", {}, o.t), o.faz && bt(o.faz.r, () => muda(() => { const c = r.cenas[o.k], w = H.palavras(C, c); Object.assign(c, w, { wa: o.faz.wa ?? w.wa, wb: o.faz.wb ?? w.wb }); acerta(C, c); }, "Fala ajustada."), "v")))),
    r.cenas.map((c, k) => cena(X, r, c, k, muda, E)), h("div", { class: "tr-a" }, bt("Adicionar fala", () => trocar(X, r, r.cenas.length, muda, E), "v", "mais")), ver.length > 0 && [h("h3", {}, "Imagens para separar"), h("p", {}, ver.join(", "))]];
}
const acerta = (C, c) => { c.i = C.S.findIndex(([a, b]) => c.wa >= a && c.wa < b); c.f = C.S.findIndex(([a, b]) => c.wb > a && c.wb <= b); };
function cena(X, r, c, k, muda, E) {
  const { C } = X, [a, b] = H.faixaC(C, c), move = (d) => muda(() => { const [z] = r.cenas.splice(k, 1); r.cenas.splice(k + d, 0, z); });
  return h("article", { class: "tr-k tr-cn" }, h("header", {}, h("span", { class: "tr-nn" }, k + 1), h("div", {}, h("small", { class: "fraco" }, c.ato), h("h3", {}, c.t)), bt(`${mmss(a)}, ${duraTxt(b - a)}`, () => X.tocar(faixas(C, c)), "v", "tocar")),
    h("blockquote", {}, H.textoC(C, c).map((z) => h("p", {}, h("b", {}, (C.vozes[z.q]?.nome || "Pessoa") + ": "), z.t))), c.muda && h("p", {}, h("b", {}, "O que muda: "), c.muda), c.nota && h("p", {}, h("b", {}, "Montagem: "), c.nota),
    h("div", { class: "tr-a" }, bt("Trocar fala", () => trocar(X, r, k, muda, E), "v", "refazer"), bt("Ajustar", () => ajustar(X, c, muda), "v", "cortar"), k > 0 && bi("cima", "Subir", () => move(-1)), k < r.cenas.length - 1 && bi("baixo", "Descer", () => move(1)), bi("lapis", "Editar os textos", () => escrever(X, c, muda)), r.cenas.length > 1 && bi("x", "Tirar do roteiro", () => muda(() => r.cenas.splice(k, 1), "Cena tirada."))));
}
function trocar(X, r, k, muda, E) {
  const { C } = X, L = H.opcoes(C, r, k, E), novo = k === r.cenas.length; if (!L.length) return toast("Todas as falas boas já estão neste roteiro.");
  const d = janela(novo ? "Adicionar fala" : "Trocar fala", h("p", { class: "fraco" }, novo ? "Entra antes do encerramento. Depois é só mudar de lugar." : "As que combinam melhor com este ponto da história vêm primeiro."), L.map((z) => { const f = H.faixaC(C, z), q = H.textoC(C, z)[0]; return h("article", { class: "tr-k" }, h("p", {}, h("b", {}, (C.vozes[q?.q]?.nome || "Pessoa") + ": "), corta(junto(C, z), 240)), h("div", { class: "tr-a" }, bt("Usar", () => { fechar(d); muda(() => r.cenas.splice(novo ? Math.max(1, k - 1) : k, novo ? 0 : 1, { ...z, ato: "", muda: "", nota: "" }), novo ? "Fala adicionada." : "Fala trocada."); }, "p"), bt(duraTxt(f[1] - f[0]), () => X.tocar([f]), "v", "tocar"))); }));
}
function ajustar(X, c, muda) {
  const { C } = X; let { wa, wb } = H.palavras(C, c); const s0 = Math.max(0, C.S.findIndex((s) => wa < s[1]) - 1), s1 = Math.min(C.S.length - 1, C.S.findIndex((s) => wb <= s[1]) + 1), cx = h("div", { class: "tr-fl" }), inf = h("p", { class: "fraco", "aria-live": "polite" });
  const f = () => H.faixaC(C, { wa, wb }), pinta = (foco) => { const [a, b] = f(); inf.textContent = `${duraTxt(b - a)} de fala`; cx.replaceChildren(...C.S.slice(s0, s1 + 1).map(([a1, b1, q]) => h("p", {}, h("b", {}, (C.vozes[q]?.nome || "Pessoa") + ": "), C.P.slice(a1, b1).map((p, n) => { const i = a1 + n; return p && h("button", { type: "button", "data-i": i, "aria-pressed": String(i >= wa && i < wb), onclick: () => { if (i < wa) wa = i; else if (i >= wb) wb = i + 1; else if (i - wa < wb - 1 - i) wa = i; else wb = i + 1; pinta(i); } }, p); })))); if (foco != null) cx.querySelector(`[data-i="${foco}"]`)?.focus(); };
  pinta(); const d = janela("Ajustar a fala", h("p", { class: "txt" }, "Toque na primeira e na última palavra que ficam."), cx, inf, h("div", { class: "pe" }, bt("Ouvir", () => X.tocar([f()]), "v", "tocar"), bt("Guardar", () => { fechar(d); muda(() => { Object.assign(c, { wa, wb }); acerta(C, c); }, "Fala ajustada."); }, "p")));
}
function escrever(X, c, muda) {
  const t = h("input", { value: c.t, maxlength: 90, required: true }), m = h("textarea", { rows: 3, maxlength: 400, value: c.muda || "" }), n = h("textarea", { rows: 4, maxlength: 600, value: c.nota || "" });
  const d = janela("Textos da cena", h("form", { onsubmit: (e) => { e.preventDefault(); fechar(d); muda(() => Object.assign(c, { t: t.value.trim() || c.t, muda: m.value.trim(), nota: n.value.trim(), meu: true })); } }, cp("Nome da cena", { el: t, in: t }), cp("O que muda", { el: m, in: m }), cp("Montagem", { el: n, in: n }), h("div", { class: "pe" }, h("button", { class: "bt p" }, "Guardar"))));
}
