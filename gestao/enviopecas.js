// O lado da empresa na aprovação por link: escolher as peças, mandar, lembrar e fechar o link. O cliente responde em aprovar.js.
import { h, hoje, dia, iso, norm, db, cfg, gere, codigo, colunas, gravar, novo as op, figuras, publicos, pecasPublico, contratosDe, linkDe, zap } from "./nucleo.js?v=42";
import { ic, bt, toast, tentar, janela, fechar, perguntar } from "./ui.js?v=42";
import { enviarLink, fonte } from "./fichas.js?v=42";
import { nomeF, aprovacao } from "./conteudo.js?v=42";
import { linkCerto } from "./espaco.js?v=42";

const MAX = 30, MAX_FIG = 60, nP = (n) => `${n} ${n === 1 ? "peça" : "peças"}`, linkA = (t) => linkDe("publico.html?t=" + t);
export const uteis = (d0, n) => { const [a, m, d] = d0.split("-").map(Number), x = new Date(a, m - 1, d); while (n > 0) { x.setDate(x.getDate() + 1); if (x.getDay() % 6) n--; } return iso(x); };
const doLink = (t) => db.pecas.filter((p) => p.aprova?.token === t && p.aprova.status === "aberto");
const cabem = () => db.pecas.filter((p) => p.cliente && !p.conteudo.publicado && !["Aprovada", "Com o cliente"].includes(aprovacao(p)) && (p.conteudo.figs.length || linkCerto(p.conteudo.arquivo) || p.conteudo.legenda));
// Ajustes combinados no contrato: "2 rodadas" vira 2. Sem número, não há o que conferir.
const combinado = (p) => { const c = p.contrato && db.contratos.find((x) => x.numero === p.contrato), n = String(c?.extra?.rodadas ?? "").match(/\d+/); return n ? +n[0] : null; };
export const passaram = (L) => L.filter((p) => { const c = combinado(p); return c !== null && (p.aprova?.rodada || 0) > c; });
const texto = (cliente, n, prazo, t) => `Oi, ${cliente}! ${n === 1 ? "Uma peça está pronta" : `${n} peças estão prontas`} para você ver. Dá para aprovar ou pedir ajuste em cada uma, pelo celular: ${linkA(t)}${prazo ? `\nSe puder, responda até ${dia(prazo)}.` : ""}\n${cfg.empresa}`;
const mostraLink = (cliente, t, n, prazo) => enviarLink(fonte(cliente).telefone, linkA(t), texto(cliente, n, prazo, t), "Link de aprovação", "O cliente abre sem senha e responde peça por peça. As respostas entram aqui sozinhas. O link vale por 60 dias e é só dele.");
const limpaLink = async (t, n) => { for (let i = 0; i < n; i++) await publicos.apagar(`${t}-${i}`).catch(() => {}); await publicos.apagar(t); };

async function mandar(L, recado, prazo) {
  const t = codigo(), pecas = []; let n = 0;
  try {
    for (const p of L) { const figs = []; for (const f of p.conteudo.figs) { if (/^img\//.test(f)) { figs.push(f); continue; } const dados = await figuras.ler(f); if (!dados) throw new Error("figura"); const k = `${t}-${n}`; await pecasPublico(k, { dados }); n++; figs.push(k); } pecas.push({ id: p.id, titulo: p.titulo, formato: nomeF(p.conteudo.formato), dia: p.vencimento || "", hora: p.hora || "", legenda: p.conteudo.legenda, arquivo: linkCerto(p.conteudo.arquivo) || "", figs, versao: p.conteudo.versao || 1 }); }
    if (JSON.stringify(pecas).length > 700000) throw Object.assign(new Error("grande"), { code: "grande" });
    await pecasPublico(t, { titulo: "Peças para aprovar", cliente: L[0].cliente, recado, prazo, contato: zap(cfg.telefone).replace(/\D/g, ""), pecas });
    const et = colunas().find((c) => /com o cliente/i.test(c));
    await gravar(L.map((p) => op("producao", { ...p, etapa: et || p.etapa, aprova: { token: t, figs: n, status: "aberto", versao: p.conteudo.versao || 1, rodada: (p.aprova?.rodada || 0) + 1, em: hoje(), prazo, por: "", texto: "" } })));
  } catch (x) { await limpaLink(t, n).catch(() => {}); throw x; }
  return t;
}
export function enviarAprovar(cli0 = "") {
  const T = cabem(); if (!T.length) return toast("Nenhuma peça pronta para enviar. Ela precisa de cliente e de figura, link ou legenda.");
  const nomes = [...new Set(T.map((p) => p.cliente))].sort((a, b) => a.localeCompare(b)), cli = h("select", {}, nomes.map((x) => h("option", { value: x, selected: x === cli0 }, x))), ls = h("div", { class: "ct-es" }), rec = h("textarea", { rows: 2, maxLength: 300, placeholder: "Ex.: seguem as peças da primeira semana." }), pz = h("input", { type: "date", value: uteis(hoje(), 2), min: hoje(), required: true }), av = h("p", { class: "alerta calmo", role: "status", hidden: true }), b = h("button", { class: "bt p" }, "Criar link");
  const M = () => { const s = new Set([...ls.querySelectorAll("input:checked")].map((x) => x.value)); return T.filter((p) => s.has(p.id)); };
  const conta = () => { const L = M(), f = L.reduce((a, p) => a + p.conteudo.figs.length, 0), ex = passaram(L), m = L.length > MAX ? `Escolha até ${MAX} peças por link.` : f > MAX_FIG ? `São ${f} figuras. Cada link leva até ${MAX_FIG}: divida em dois.` : ""; b.disabled = !L.length || !!m; b.textContent = L.length ? `Criar link com ${nP(L.length)}` : "Criar link"; av.textContent = m || (ex.length ? `${nP(ex.length)} ${ex.length === 1 ? "passou" : "passaram"} dos ajustes combinados no contrato. O cliente não vê este aviso: quem decide se cobra à parte é você.` : ""); av.hidden = !av.textContent; };
  const lista = () => { let q = 0; ls.replaceChildren(...T.filter((p) => p.cliente === cli.value).sort((a, x) => (a.vencimento || "9").localeCompare(x.vencimento || "9")).map((p) => { const a = aprovacao(p), on = q < MAX && (p.conteudo.figs.length > 0 || !!linkCerto(p.conteudo.arquivo)) && a !== "Pediu ajuste"; if (on) q++; return h("label", { class: "marca1" }, h("input", { type: "checkbox", value: p.id, checked: on, onchange: conta }), p.mini && h("img", { src: p.mini, alt: "" }), h("span", {}, p.titulo, h("small", {}, [nomeF(p.conteudo.formato), p.vencimento && dia(p.vencimento), a].filter(Boolean).join(", ")))); })); conta(); };
  cli.addEventListener("change", lista);
  const d = janela("Enviar para aprovar", h("form", { onsubmit: async (e) => { e.preventDefault(); if (b.disabled) return; const L = M(), ex = passaram(L); if (ex.length && !await perguntar("Passou dos ajustes combinados", `${nP(ex.length)} já ${ex.length === 1 ? "teve" : "tiveram"} todos os ajustes do contrato. Quer enviar mesmo assim?`, "Enviar mesmo assim")) return; b.disabled = true; b.textContent = "Preparando o link…"; const t = await tentar(() => mandar(L, rec.value.trim(), pz.value)); if (!t) return conta(); fechar(d); mostraLink(L[0].cliente, t, L.length, pz.value); } },
    h("label", { class: "cp" }, h("span", {}, "Cliente"), cli), ls, h("div", { class: "campos" }, h("label", { class: "cp tudo" }, h("span", {}, "Recado curto (se quiser)"), rec), h("label", { class: "cp" }, h("span", {}, "Responder até"), pz)), av, h("div", { class: "pe fixo" }, bt("Cancelar", () => d.sair(), "vai"), b)));
  lista(); return d;
}
// Situação do envio dentro da ficha da peça. Quem é da produção só lê.
export function situacaoEnvio(p, fecha) {
  const a = p.aprova; if (!a) return null; const v = p.conteudo.versao || 1, s = aprovacao(p), mudou = a.versao !== v, H = p.aprovaHist || [], quando = (x) => (x ? new Date(x).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }).replace(", ", " às ") : "");
  const frase = a.status === "aberto" ? `Versão ${a.versao}, enviada em ${dia(a.em)}, aguardando${a.prazo ? `. Prazo: ${dia(a.prazo)}` : ""}.${mudou ? ` O cliente está vendo a versão ${a.versao}. A atual é a ${v}.` : ""}` : `${a.status === "aprovado" ? "Aprovada" : "Ajuste pedido"} por ${a.por} em ${quando(a.quando)}.${mudou ? ` ${a.status === "aprovado" ? "Aprovou" : "Respondeu sobre"} a versão ${a.versao}. A atual é a ${v}.` : ""}`;
  return h("section", { class: "ct-ap " + (s === "Aprovada" ? "ok" : "") }, ic(s === "Aprovada" ? "ok" : a.status === "aberto" ? "relogio" : "alerta"), h("div", {}, h("b", {}, s), h("span", {}, frase), a.status !== "aberto" && a.texto && h("em", {}, a.texto),
    gere() && a.status === "aberto" && h("p", { class: "dir ini" }, bt(a.prazo && a.prazo < hoje() ? "Lembrar cliente" : "Ver link", () => mostraLink(p.cliente, a.token, doLink(a.token).length, a.prazo && a.prazo >= hoje() ? a.prazo : ""), "", "zap"), bt("Fechar link", () => fecharLink(a, fecha), "x")),
    H.length > 1 && h("details", {}, h("summary", {}, "Respostas anteriores"), H.slice(0, -1).reverse().map((x) => h("p", {}, `Versão ${x.versao}: ${x.status === "aprovado" ? "aprovada" : "ajuste pedido"} por ${x.por} em ${quando(x.quando)}`, x.texto && h("em", {}, x.texto))))));
}
async function fecharLink(a, fecha) {
  const L = doLink(a.token); if (!await perguntar("Fechar o link?", `O cliente não consegue mais responder. ${L.length > 1 ? `São ${nP(L.length)} neste link.` : ""} Você pode enviar de novo depois.`, "Fechar link", "x")) return;
  if (await tentar(async () => { await limpaLink(a.token, a.figs || 0); await gravar(doLink(a.token).map((p) => op("producao", { ...p, aprova: { ...p.aprova, status: "fechado", rodada: Math.max(0, p.aprova.rodada - 1) } }))); }, "Link fechado.")) fecha?.();
}
export const avisosP = () => { const G = new Map(); for (const p of db.pecas) if (p.aprova?.status === "aberto" && p.aprova.prazo && p.aprova.prazo < hoje()) G.set(p.aprova.token, [...(G.get(p.aprova.token) || []), p]); return [...[...G].map(([t, L]) => ["relogio", `Sem resposta: ${L[0].cliente}`, `${nP(L.length)} para aprovar, prazo ${dia(L[0].aprova.prazo)}`, () => mostraLink(L[0].cliente, t, L.length, ""), "Lembrar cliente"]), ...db.pecas.filter((p) => aprovacao(p) === "Pediu ajuste" && !p.conteudo.publicado).slice(0, 8).map((p) => ["lapis", `Ajuste pedido: ${p.titulo}`, p.cliente, () => (location.hash = "#/conteudo"), "Ver"])]; };
