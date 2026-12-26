// Área do cliente, pedido de alteração e avaliação, do lado da empresa.
import { avisarCliente } from "./avisocliente.js?v=41";
import { contas, resumoC } from "./encargos.js?v=41";
import { linkServe, formasDe } from "./cobranca.js?v=41";
import { h, brl, hoje, dia, diaDe, norm, soma, somaDias, cfg, sess, db, todos, ehFinal, gere, vencida, estado, codigo, linkDe, daCasa, zap, perfilDe, comVisual, parcelasDe, vendidos, tarefasDe, galeriaDe, temGaleria, mostra, pixCodigo, trocarTexto, salvarReg, portais, publicos, pedirRevisao, fecharRevisao, pedirAvaliacao, proximoContato, aoSair } from "./nucleo.js?v=41";
import { ic, selo, toast, tentar, bt, perguntar, copiar, secao, janela, fechar } from "./ui.js?v=41";
import { linkG, pronta, situacaoG, capaG, filmesDe } from "./galeria.js?v=41";
import { verPedido } from "./pedido.js?v=41";
import { linhaRoteiro } from "./questionario.js?v=41";
import { fonte, enviarLink, verContrato, abrir } from "./fichas.js?v=41";

export const ehAlteracao = (t) => String(t.id).startsWith("alt");
const linkArea = (ct) => linkDe("publico.html?c=" + ct.portal);
const maior = (...L) => L.filter(Boolean).sort().at(-1) || hoje();
const validade = (ct) => new Date(somaDias(maior(ct.data, ct.entrega, ct.portalEm), 365) + "T12:00").toISOString();
const capaLeve = (g) => { const u = capaG(g, 1200) || ""; return u.startsWith("https:") || (u.startsWith("data:image/") && u.length < 60000) ? u : ""; };
const noAr = (g, ct) => !!g && pronta(g) && !!g.shareToken && (situacaoG(g) === "No ar" || !!ct.revisao);
export const entregueEm = (ct) => { const T = tarefasDe(ct), g = temGaleria() && galeriaDe(ct); if (!T.length ? !g || situacaoG(g) !== "No ar" : T.some((t) => !ehFinal(t.etapa))) return ""; return maior(g?.enviada, ...T.map((t) => t.entregue), ct.data); };

// Só o que o cliente pode ver. Nada de custos, lucro, observações, documentos pessoais ou dados de outras pessoas.
export function montar(ct) {
  const g = temGaleria() && galeriaDe(ct), T = tarefasDe(ct).filter((t) => !ehAlteracao(t)), falta = T.find((t) => !ehFinal(t.etapa)), alt = ct.revisao && tarefasDe(ct).find((t) => t.id === "alt" + ct.revisao.token), P = parcelasDe(ct).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  return JSON.parse(JSON.stringify({
    empresa: sess.empresa.id, nomeEmpresa: cfg.empresa, logo: cfg.logo || "", ...comVisual(), recebe: cfg.pixNome || cfg.empresa, contato: zap(cfg.telefone).replace(/\D/g, ""), cliente: ct.cliente, titulo: ct.titulo || ct.cliente, tipo: ct.tipo || "", data: ct.data || "", hora: ct.hora || "", local: ct.local || "", numero: ct.numero || "", fechado: ct.fechado || "", entrega: ct.entrega || "", perfil: perfilDe(ct) || "ambos", fim: ct.status === "Finalizado",
    edicao: { etapa: falta?.etapa || "", ok: T.length > 0 && !falta },
    docs: db.documentos.filter((x) => x.contrato === ct.numero && ["Enviado", "Assinado"].includes(x.status)).map((x) => ({ t: x.titulo, s: x.status === "Assinado" ? "assinado" : "assinar", d: x.assinado || x.enviado || "", k: x.token || "" })).concat(ct.numero ? [...new Map(db.pecas.filter((x) => x.contrato === ct.numero && x.aprova?.status === "aberto").map((x) => [x.aprova.token, x.aprova])).values()].map((a) => ({ t: "Peças para aprovar", s: "aprovar", d: a.prazo || "", k: a.token })) : []),
    parcelas: ct.portalSemValores ? [] : P.slice(0, 150).map((p) => { const s = linkServe(p), em = s && p.cobDia || hoje(), c = p.pago ? { total: p.valor, mais: 0 } : contas(p, em); return { n: p.descricao || "Parcela", v: p.vencimento || "", r: c.total, p: p.pago || "", x: p.pago || s ? "" : pixCodigo(c.total), ...(s ? { l: p.cobUrl, f: formasDe() } : {}), ...(c.mais ? { a: `Inclui ${resumoC(c)}. Calculado em ${dia(em)}.` } : {}) }; }),
    gal: noAr(g, ct) ? { tem: [g.fotos && "f", filmesDe(g).length && "v"].filter(Boolean).join(""), t: g.shareToken, casa: daCasa(), senha: !!g.galleryPassword, capa: g.galleryPassword ? "" : capaLeve(g) } : null,
    rev: ct.revisao ? { k: ct.revisao.token, s: ct.revisao.status, so: !!ct.revisao.soAprovar, prazo: ct.revisao.status === "alterar" ? alt?.vencimento || "" : "" } : null,
    aval: ct.avalia ? { k: ct.avalia.token, s: ct.avaliacao ? "feita" : "aberta" } : null, quest: ct.roteiro ? { k: ct.roteiro.token || "", s: ct.roteiro.respostas ? "feito" : "aberto" } : null, expira: validade(ct),
  }));
}

/* ---------- manter a cópia do cliente em dia ---------- */
let vez = 0, rodando = false, denovo = false, saiu = 0;
// O controle guarda os códigos dos links: ao sair da conta, ele não fica no aparelho.
aoSair(() => { saiu = Date.now(); clearTimeout(vez); denovo = false; for (const k of Object.keys(localStorage)) if (k.startsWith("gestao-areas-")) localStorage.removeItem(k); });
export function agendarPortais() { if (gere() && !vencida() && sess.empresa && Date.now() - saiu > 5e3) { clearTimeout(vez); vez = setTimeout(atualizar, 1500); } }
const resumo = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
async function atualizar() {
  if (rodando) return (denovo = true); if (estado() === "fora" || !gere() || vencida()) return;
  rodando = true; const comeco = Date.now(), e = sess.empresa.id, CH = "gestao-areas-" + e; let H = {}; try { H = JSON.parse(localStorage.getItem(CH)) || {}; } catch {}
  const troca = async (k, v, f) => { if (H[k] === v || sess.empresa?.id !== e) return; try { await f(); H[k] = v; } catch (x) { console.error("área do cliente", x.code || x); } };
  try {
    for (const ct of todos("contratos").filter((x) => x.portal)) {
      if (ct.excluido || ct.status === "Cancelado") { await troca(ct.portal, "fora", () => portais.apagar(ct.portal)); continue; }
      const d = montar(ct);
      // O contrato assinado continua aberto para o cliente enquanto a área dele valer.
      for (const x of d.docs) if (x.k && x.s === "assinado") await troca("doc" + x.k, d.expira, () => publicos.renovar(x.k, d.expira));
      await troca(ct.portal, resumo(JSON.stringify(d)), () => portais.gravar(ct.portal, d));
    }
    try { if (sess.empresa?.id === e && comeco > saiu) localStorage.setItem(CH, JSON.stringify(H)); } catch {}
  } finally { rodando = false; if (denovo) { denovo = false; agendarPortais(); } }
}

/* ---------- ficha do contrato ---------- */
const enviar = (ct, l, msg, t, dica) => enviarLink(fonte(ct.cliente).telefone, l, trocarTexto(cfg[msg], { cliente: ct.cliente, link: l, empresa: cfg.empresa }), t, dica);
const mandarArea = (ct) => enviar(ct, linkArea(ct), "msgPortal", "Área do cliente", "O cliente abre sem senha e vê tudo sempre atualizado. O link é só dele: quem tiver o endereço consegue abrir.");
// Sem Pix o cliente vê as parcelas e não tem como pagar; sem WhatsApp ele não tem como chamar. A empresa decide antes de criar.
async function faltaNaArea(ct) {
  const f = [!cfg.pixChave && !cfg.cobServ && !ct.portalSemValores && "a chave Pix, para o cliente pagar", !cfg.telefone && "o WhatsApp da empresa, para ele falar com você"].filter(Boolean); if (!f.length) return true;
  return new Promise((ok) => { let r = false; const d = janela("Falta um dado da empresa", h("p", { class: "txt" }, `A área do cliente vai ficar sem ${f.join(" e sem ")}.`), h("div", { class: "pe" }, bt("Criar assim mesmo", () => { r = true; fechar(d); }, "vai"), bt("Preencher agora", () => { fechar(d); document.querySelectorAll("dialog[open]").forEach(fechar); location.hash = "#/ajustes/g"; }, "p"))); d.addEventListener("close", () => ok(r)); });
}
async function criarArea(ct) { if (!await faltaNaArea(ct)) return; const r = { ...ct, portal: codigo(), portalEm: hoje() }; if (await tentar(async () => { await portais.gravar(r.portal, montar(r)); await salvarReg("contratos", r, ct); })) mandarArea(r); }
const linkPedido = (ct) => linkG(galeriaDe(ct)) + "/" + ct.revisao.token;
const mandarPedido = (ct) => enviar(ct, linkPedido(ct), ct.revisao.soAprovar ? "msgNova" : "msgAlteracao", ct.revisao.soAprovar ? "Nova versão para aprovar" : "Pedido de alterações", "Este link é diferente do link da galeria: só quem recebe este consegue pedir alterações ou aprovar. A família pode continuar usando o link normal.");
// Nova versão pronta: as alterações pedidas já foram feitas, então a tarefa delas vai para a última etapa.
const fechaAlt = (ct) => { const a = ct.revisao && tarefasDe(ct).find((t) => t.id === "alt" + ct.revisao.token), fim = cfg.colunas.find((x) => x.final)?.nome; return a && fim && !ehFinal(a.etapa) ? salvarReg("producao", { ...a, etapa: fim, entregue: hoje(), subtarefas: (a.subtarefas || []).map((s) => ({ ...s, feito: "Sim" })) }, a) : null; };
const liberar = async (ct, so) => { let t; if (await tentar(async () => { t = await pedirRevisao(ct, so); if (so) await fechaAlt(ct); })) mandarPedido(db.contratos.find((x) => x.id === ct.id) || ct); };
export const pedirAjuste = (ct) => liberar(ct, false);
export const pedirNota = async (ct) => { let t = !ct.avaliacao && ct.avalia?.token; if (!t && !await tentar(async () => { t = await pedirAvaliacao(ct); })) return; enviar(ct, linkDe("publico.html?t=" + t), "msgAvaliacao", "Pedir avaliação", "O cliente dá a nota, escreve como foi e pode indicar amigos. As indicações entram sozinhas em Orçamentos."); };
export const estrelas = (n) => h("span", { class: "nota", role: "img", "aria-label": `${n} de 5` }, "★".repeat(n), h("i", {}, "★".repeat(5 - n)));
const linha = (t, sub, ...b) => h("div", { class: "linha" }, h("span", {}, t, sub && h("small", {}, sub)), h("span", { class: "dir" }, b));
const historico = (ct) => verPedido({ ct });

export function secaoCliente(ct) {
  const g = temGaleria() && galeriaDe(ct), r = ct.revisao, a = ct.avaliacao, alt = r && db.producao.find((t) => t.id === "alt" + r.token), n = (r?.itens?.length || 0) + (r?.obs ? 1 : 0), ja = (!!r && r.status !== "aberto") || ct.revisoes?.length > 0;
  return secao("Área do cliente",
    ct.portal ? linha("Link do cliente", ct.portalSemValores ? "Contrato, andamento e galeria. As parcelas estão ocultas." : "Contrato, parcelas, andamento e galeria. Atualiza sozinho.",
      bt("Copiar", () => copiar(linkArea(ct), "Link copiado."), "", "copiar"), bt("Enviar", () => mandarArea(ct), "p", "zap"), bt("Avisar", () => avisarCliente({ ct }), "", "sino"), bt(ct.portalSemValores ? "Mostrar parcelas" : "Ocultar parcelas", () => tentar(() => salvarReg("contratos", { ...ct, portalSemValores: !ct.portalSemValores }, ct), "Pronto. A área do cliente será atualizada.")),
      bt("Desativar", async () => { if (await perguntar("Desativar a área do cliente?", "O link para de funcionar na hora. Se precisar, você cria outro depois.", "Desativar", "x")) tentar(async () => { await portais.apagar(ct.portal); await salvarReg("contratos", { ...ct, portal: "", portalEm: "" }, ct); }, "Link desativado."); }, "x"))
      : linha("Tudo em um link só", "Contrato, parcelas, andamento da edição e galeria, sem senha.", bt("Criar link", () => criarArea(ct), "p", "link")),
    linhaRoteiro(ct, linha, enviarLink, fonte(ct.cliente).telefone),
    temGaleria() && linha(["Alterações ", r && selo(...({ aberto: [r.soAprovar ? "Esperando aprovação" : "Esperando o cliente", "a"], alterar: [alt && ehFinal(alt.etapa) ? "Alterações feitas" : "Alterações pedidas", alt && ehFinal(alt.etapa) ? "b" : "r"], aprovado: ["Aprovado", "v"] }[r.status]))],
      !g || !pronta(g) ? "Monte a galeria primeiro para o cliente poder comentar." : !r ? "O cliente comenta no quadro exato e envia um pedido só." : r.status === "aberto" ? `Liberado em ${dia(r.em)}.` : r.status === "aprovado" ? `Por ${r.nome || ct.cliente}, em ${diaDe(r.quando)}.` : `${n} ${n === 1 ? "item" : "itens"}${alt ? `, prazo ${dia(alt.vencimento)}` : ""}.`,
      ja && bt(r?.status === "alterar" ? "Ver pedido" : "Ver pedidos", () => historico(ct)), g && pronta(g) && [
        !r && bt("Liberar pedido", () => liberar(ct), "p", "zap"),
        r?.status === "aberto" && [bt("Encerrar", async () => { if (await perguntar("Encerrar este pedido?", "O link de alterações para de funcionar. Os comentários que o cliente ainda não enviou se perdem.", "Encerrar", "x")) tentar(() => fecharRevisao(ct), "Pedido encerrado."); }, "x"), bt("Enviar link", () => mandarPedido(ct), "p", "zap")],
        r?.status === "alterar" && [alt && bt("Abrir tarefa", () => abrir("producao", alt)), bt("Liberar outro pedido", async () => { if (await perguntar("Liberar outro pedido de alterações?", "No modelo de contrato, o cliente tem um pedido. Libere outro só se vocês combinaram.", "Liberar")) liberar(ct); }), bt("Nova versão pronta", () => liberar(ct, true), "p", "zap")],
        r?.status === "aprovado" && bt("Liberar outro pedido", async () => { if (await perguntar("Liberar outro pedido de alterações?", "O cliente já aprovou a entrega. Libere outro só se vocês combinaram.", "Liberar")) liberar(ct); })]),
    (a || ct.avalia || mostra("avaliacoes")) && linha(["Avaliação ", a && estrelas(a.nota)], a ? [a.texto || "Sem comentário.", a.indicacoes ? ` Indicou ${a.indicacoes}.` : ""].join("") : ct.avalia ? `Pedida em ${dia(ct.avalia.em)}. Esperando o cliente.` : "Peça depois da entrega, com indicação de amigos junto.",
      a ? a.texto && bt("Copiar", () => copiar(a.texto), "", "copiar") : bt(ct.avalia ? "Enviar de novo" : "Pedir avaliação", () => pedirNota(ct), entregueEm(ct) ? "p" : "", "zap")));
}

/* ---------- avisos e tela de avaliações ---------- */
export const paraAvaliar = () => (mostra("avaliacoes") ? vendidos() : []).map((ct) => [ct, !ct.avalia && !ct.avaliacao && entregueEm(ct)]).filter(([, d]) => d && d <= hoje() && d >= somaDias(hoje(), -60)).sort((a, b) => b[1].localeCompare(a[1]));
export const avisosCliente = () => [
  ...vendidos().filter((c) => c.revisao?.status === "alterar").map((c) => [c, db.producao.find((t) => t.id === "alt" + c.revisao.token)]).filter(([, t]) => t && !ehFinal(t.etapa)).map(([c, t]) => ["lapis", `Alterações pedidas: ${c.cliente}`, `prazo ${dia(t.vencimento)}`, () => verPedido({ ct: c }), "Ver pedido"]),
  ...vendidos().filter((c) => c.revisao?.status === "aprovado" && c.status !== "Finalizado" && tarefasDe(c).some((t) => !ehFinal(t.etapa))).map((c) => ["ok", `Aprovado: ${c.cliente}`, "falta a entrega final", () => verContrato(c.id), "Abrir"]),
  ...paraAvaliar().slice(0, 5).map(([c, d]) => ["coroa", `Peça a avaliação: ${c.cliente}`, `entregue em ${dia(d)}`, () => pedirNota(c), "Pedir"]),
];
export function telaAvaliacoes(topo, kpis, bloco) {
  const L = vendidos().filter((c) => c.avaliacao).sort((a, b) => String(b.avaliacao.quando).localeCompare(String(a.avaliacao.quando))), P = paraAvaliar(), E = vendidos().filter((c) => c.avalia && !c.avaliacao), I = db.orcamentos.filter((o) => String(o.id).startsWith("ind")), F = I.filter((o) => o.etapa === "Fechado");
  return [topo("coroa", "Avaliações", "O que os clientes acharam e quem eles indicaram."),
    kpis([L.length ? soma(L, (c) => c.avaliacao.nota) / L.length : 0, (v) => (L.length ? v.toFixed(1).replace(".", ",") : "Sem nota"), "Nota média", `${L.length} ${L.length === 1 ? "avaliação" : "avaliações"}`], [E.length, String, "Esperando resposta", "pedidos enviados"], [I.length, String, "Indicações", `${F.length} ${F.length === 1 ? "fechou" : "fecharam"} contrato`]),
    P.length > 0 && bloco("Hora de pedir", "Entregues nos últimos 60 dias", P.map(([c, d]) => linha(c.cliente, `${c.tipo} · entregue em ${dia(d)}`, bt("Pedir avaliação", () => pedirNota(c), "p", "zap")))),
    bloco("Avaliações recebidas", "", L.length ? L.map((c) => { const a = c.avaliacao; return h("div", { class: "aval" }, h("div", { class: "bt0" }, estrelas(a.nota), selo(a.publicar ? "Pode publicar" : "Não publicar", a.publicar ? "v" : "a")), a.texto && h("p", { class: "pre" }, a.texto), h("div", { class: "bt0" }, h("small", {}, `${a.nome} · ${c.tipo} · ${diaDe(a.quando)}`), h("span", { class: "dir" }, a.texto && a.publicar && bt("Copiar", () => copiar(`“${a.texto}”\n${a.nome}`), "", "copiar"), bt("Abrir contrato", () => verContrato(c.id))))); }) : h("p", { class: "fraco" }, "Nenhuma avaliação ainda. Depois de entregar, peça pelo botão no contrato.")),
    E.length > 0 && bloco("Esperando resposta", "", E.map((c) => linha(c.cliente, `pedida em ${dia(c.avalia.em)}`, bt("Enviar de novo", () => pedirNota(c), "", "zap"))))];
}
