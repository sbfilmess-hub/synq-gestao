// Contrato mensal: cria as parcelas dos próximos meses, avisa reajuste e renovação, pausa e encerra.
// Cada parcela tem endereço fixo (m-contrato-AAAAMM). Por isso dois aparelhos nunca criam em dobro, e o que a pessoa apagou, pagou ou mudou não é refeito.
import { h, brl, hoje, dia, MESL, somaDias, somaMeses, FORMAS, DEMO, db, todos, gere, vencida, sess, lixeira, novo as op, novoId, parcelasNovas, criarSeFaltar, salvarReg, anotar, desfazer } from "./nucleo.js?v=42";
import { bt, campo, cp, secao, selo, janela, fechar, tentar, toast, erroEm } from "./ui.js?v=42";

const num = (mes) => +mes.slice(0, 4) * 12 + +mes.slice(5, 7) - 1, mesK = (n) => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`, deM = (d) => d.slice(0, 7);
const doId = (p) => { const s = String(p.id).slice(-6); return `${s.slice(0, 4)}-${s.slice(4)}`; }, nomeM = (mes) => `${MESL[+mes.slice(5, 7) - 1].toLowerCase()} de ${mes.slice(0, 4)}`;
const ultimo = (mes) => new Date(+mes.slice(0, 4), +mes.slice(5, 7), 0).getDate(), noMes = (mes, d) => `${mes}-${String(Math.min(d, ultimo(mes))).padStart(2, "0")}`;
const JANELA = 3, TETO = 24;   // meses à frente e quantas parcelas no máximo de uma vez

/* ---------- contas ---------- */
const partido = (m) => m.prop && m.inicio.slice(8) !== "01";
// O último dia do contrato. Vazio: sem prazo. Quem renova sozinho mostra o fim do período em que está.
export function termino(m, h0 = hoje()) {
  if (m.fim) return m.fim; if (!m.meses) return "";
  const f = (t) => somaDias(partido(m) ? somaMeses(deM(m.inicio) + "-01", t + 1) : somaMeses(m.inicio, t), -1); let t = m.meses; if (m.renova) while (f(t) < h0) t += m.meses; return f(t);
}
export const valorEm = (m, mes) => { const H = m.historico || []; let v = H.length ? H[0].antes : m.valor; for (const x of H) if (x.vale <= mes) v = x.depois; return v; };
const pausado = (m, mes) => (m.pausas || []).some((p) => p.de <= mes && mes <= p.ate);
// As parcelas que deveriam existir e ainda não existem, nem na lixeira.
export function faltam(ct, h0 = hoje()) {
  const m = ct.mensal, L = []; if (!m?.valor || !m.inicio || ct.excluido || (ct.status || "Ativo") !== "Ativo") return L;
  const ja = new Set(todos("parcelas").map((p) => p.id)), fim = m.renova && !m.fim ? "" : termino(m, h0), ate = somaMeses(h0 > m.inicio ? h0 : m.inicio, JANELA), n0 = num(deM(m.inicio));
  for (let n = n0; L.length < TETO; n++) {
    const mes = mesK(n), id = `m-${ct.id}-${mes.replace("-", "")}`; let v = noMes(mes, m.dia), valor = valorEm(m, mes);
    if (n === n0 && partido(m)) { const u = ultimo(mes); valor = Math.round((Math.round(valor * 100) * (u - +m.inicio.slice(8) + 1)) / u) / 100; if (v < m.inicio) v = m.inicio; }
    if (v > ate || (fim && v > fim)) break;
    if (v < m.inicio || pausado(m, mes) || m.sem?.includes(mes) || ja.has(id)) continue;
    L.push({ id, descricao: `Mensalidade ${mes.slice(5)}/${mes.slice(0, 4)}`, vencimento: v, valor, auto: valor, pago: "", forma: m.forma || "" });
  }
  return L;
}
// O lançamento "Fixa, todo mês" criado a partir daqui também continua sozinho, até a pessoa apagar "este e os próximos".
export function fixasFaltam(h0 = hoje()) {
  const G = {}; for (const p of todos("parcelas")) if (p.serie && p.segue !== undefined) (G[p.serie] ||= []).push(p);
  return Object.values(G).flatMap((S) => {
    if (S.some((p) => p.segue === false)) return []; S.sort((a, b) => doId(a).localeCompare(doId(b))); const u = S.filter((p) => !p.excluido).at(-1), L = []; if (!u) return L;
    const { natureza, descricao, cliente = "", contrato = "", categoria = "", grupo = "", conta = "Empresa", valor, forma = "", obs = "", serie, diaFixo } = u;
    for (let n = num(doId(S.at(-1))) + 1; L.length < TETO; n++) { const mes = mesK(n), v = noMes(mes, diaFixo); if (v > somaMeses(h0, JANELA)) break; L.push(op("parcelas", { id: serie + mes.replace("-", ""), natureza, descricao, cliente, contrato, categoria, grupo, conta, valor, forma, obs, serie, fixa: true, segue: true, diaFixo, vencimento: v, pago: "" })); }
    return L;
  });
}
// Uma vez por dia em cada aparelho, só com o que já está na memória. Sem internet, tenta na próxima abertura.
let indo = null;
export function conferirMensais(agora) {
  const K = "gestao-mensal:" + (sess.empresa?.id || ""), feito = () => { try { return localStorage.getItem(K) === hoje(); } catch { return false; } };
  if (indo || !gere() || vencida() || (!DEMO && !navigator.onLine) || (!agora && feito())) return indo || Promise.resolve(0);
  const L = [...db.contratos.flatMap((ct) => parcelasNovas(ct, faltam(ct))), ...fixasFaltam()];
  return (indo = (L.length ? criarSeFaltar(L) : Promise.resolve(0)).then((n) => { if (!DEMO) try { localStorage.setItem(K, hoje()); } catch {} return n; }).finally(() => (indo = null)));
}

/* ---------- mudanças ---------- */
const doCt = (ct, L) => L.filter((p) => String(p.id).startsWith(`m-${ct.id}-`)), abertas = (ct) => doCt(ct, db.parcelas).filter((p) => !p.pago);
const muda = (ct, m, junto = [], mais = {}) => salvarReg("contratos", { ...ct, ...mais, mensal: { ...ct.mensal, ...m } }, ct, junto);
export function reajustar(ct, valor, vale) {
  const m = ct.mensal, antes = valorEm(m, vale), I = ct.itens || [];
  return muda(ct, { valor, historico: [...(m.historico || []), { em: hoje(), por: sess.nome || "", antes, depois: valor, vale }].slice(-60) },
    abertas(ct).filter((p) => p.valor === p.auto && doId(p) >= vale && !(partido(m) && doId(p) === deM(m.inicio))).map((p) => op("parcelas", { ...p, valor, auto: valor })), I.length === 1 ? { itens: [{ ...I[0], valor }], desconto: 0 } : {});
}
const tirar = (L, lote) => L.map((p) => op("parcelas", { ...p, excluido: new Date().toISOString(), lote }));
const volta = (ct, lote, serve = () => true) => lixeira().filter((x) => x.ent === "parcelas" && x.r.lote === lote && String(x.r.id).startsWith(`m-${ct.id}-`) && serve(x.r)).map((x) => { const y = { ...x.r }; delete y.excluido; delete y.lote; return op("parcelas", y); });
export const pausar = (ct, de, ate) => { const lote = novoId(); return muda(ct, { pausas: [...(ct.mensal.pausas || []), { de, ate, lote }] }, tirar(abertas(ct).filter((p) => doId(p) >= de && doId(p) <= ate), lote)); };
export const pausaDe = (m, mes = deM(hoje())) => (m.pausas || []).find((p) => p.ate >= mes);
export const retomar = (ct, mes = deM(hoje())) => { const p = pausaDe(ct.mensal, mes), ate = mesK(num(mes) - 1); return muda(ct, { pausas: ct.mensal.pausas.flatMap((x) => (x !== p ? [x] : ate < x.de ? [] : [{ ...x, ate }])) }, volta(ct, p.lote, (y) => doId(y) >= mes)); };
export const renovar = (ct, n) => muda(ct, { meses: ct.mensal.meses + n });
export const encerrar = (ct, fim) => { const loteFim = novoId(); return muda(ct, { fim, loteFim }, tirar(abertas(ct).filter((p) => p.vencimento > fim), loteFim)); };
export const reabrir = (ct) => muda(ct, { fim: "", loteFim: "" }, volta(ct, ct.mensal.loteFim));

/* ---------- textos ---------- */
export const resumoM = (m) => { const t = termino(m); return `Mensal, ${brl(valorEm(m, deM(hoje())))}, todo dia ${m.dia}, ${m.fim ? `encerrado em ${dia(m.fim)}` : !t ? "sem prazo" : m.renova ? `renova sozinho em ${dia(somaDias(t, 1))}` : `até ${dia(t)}`}`; };
const REAJ = { nenhum: "Sem reajuste", percentual: "Percentual combinado", indice: "Índice" };
const reajTxt = (m) => { const r = m.reajuste || {}; return r.tipo === "percentual" ? `a cada 12 meses, o valor aumenta ${String(r.valor).replace(".", ",")}%, no mês de ${MESL[r.mes - 1].toLowerCase()}` : r.tipo === "indice" ? `a cada 12 meses, o valor é corrigido pelo ${r.valor}, no mês de ${MESL[r.mes - 1].toLowerCase()}` : "não há reajuste combinado; mudança de valor só com o acordo das duas partes"; };
// O que o texto do contrato usa. O primeiro serve para contrato que não é mensal e usa o mesmo modelo.
export const TEXTO_M = { reajuste: "a cada 12 meses, o valor é corrigido pelo IPCA ou pelo índice que o substituir", renovacao: "o contrato se renova por meses iguais enquanto ninguém avisar que quer sair", aviso: "30" };
export const textoM = (m) => ({ total: `${brl(m.valor)} por mês`, forma: m.forma || "", parcelas: `${brl(m.valor)} por mês, todo dia ${m.dia}`, parcelas_lista: [`- ${brl(m.valor)} por mês, com vencimento todo dia ${m.dia}`, `- Início em ${dia(m.inicio)}${partido(m) ? ", com o primeiro mês proporcional aos dias" : ""}`, m.meses ? `- Duração de ${m.meses} meses` : "- Sem prazo para terminar"].join("\n"),
  reajuste: reajTxt(m), aviso: String(m.aviso), renovacao: !m.meses ? "o contrato continua até uma das partes avisar que quer sair" : m.renova ? `o contrato vale por ${m.meses} meses e se renova pelo mesmo prazo enquanto ninguém avisar que quer sair` : `o contrato vale por ${m.meses} meses e termina no fim do prazo; para continuar, as partes combinam a renovação` });

/* ---------- avisos do Início ---------- */
export function alvoReajuste(m, h0 = hoje()) {   // o mês do reajuste, no mês que vem ou neste, se ainda não foi tratado
  const r = m.reajuste; if (!r?.mes || r.tipo === "nenhum" || m.fim) return "";
  return [1, 0].map((d) => mesK(num(deM(h0)) + d)).find((mes) => +mes.slice(5) === r.mes && num(mes) - num(deM(m.inicio)) >= 12 && !(m.historico || []).some((x) => num(x.vale) >= num(mes) - 2)) || "";
}
export const fimPerto = (m, h0 = hoje()) => { const t = !m.fim && !m.renova && termino(m, h0); return t && t >= somaDias(h0, -30) && t <= somaDias(h0, 30) ? t : ""; };
export const avisosM = () => db.contratos.filter((c) => c.mensal && (c.status || "Ativo") === "Ativo").flatMap((c) => { const t = fimPerto(c.mensal), a = alvoReajuste(c.mensal); return [t && ["girar", `Contrato mensal ${t < hoje() ? "terminou" : "termina"} em ${dia(t)}: ${c.cliente}`, "renove ou encerre", () => janRenovar(c), "Resolver"], a && ["parcelas", `Reajuste em ${nomeM(a)}: ${c.cliente}`, REAJ[c.mensal.reajuste.tipo].toLowerCase() + (c.mensal.reajuste.valor ? `: ${c.mensal.reajuste.valor}${c.mensal.reajuste.tipo === "percentual" ? "%" : ""}` : ""), () => janReajustar(c, a), "Reajustar"]].filter(Boolean); });

/* ---------- janelas ---------- */
// Grava, completa os meses que faltam e deixa desfazer.
async function fazer(d, f, ok, desfaz = true) { let L; const r = await tentar(async () => { const x = await anotar(f); if (x.erro) throw x.erro; L = x.L; await conferirMensais(1); }, ok, desfaz && (() => tentar(() => desfazer(L), "Desfeito."))); if (r) fechar(d); return r; }
const form = (f, sim, corpo, ...antes) => { let d; d = janela(f.t, h("form", { onsubmit: (e) => { e.preventDefault(); f.sim(d); } }, corpo, h("div", { class: "pe" }, bt("Cancelar", () => fechar(d), "vai"), antes.map(([t, g]) => bt(t, () => g(d))), h("button", { class: "bt p" }, sim)))); return d; };
const mesC = (nome, v) => { const L = Array.from({ length: 25 }, (_, i) => mesK(num(deM(hoje())) + i)), N = L.map(nomeM), c = campo({ t: "sel", op: N }, nomeM(v)); return { el: cp(nome, c), ler: () => L[N.indexOf(c.ler())], in: c.in }; };
const txt = (...k) => h("p", { class: "txt" }, k);
export function janReajustar(ct, vale = mesK(num(deM(hoje())) + 1)) {
  const m = ct.mensal, r = m.reajuste || {}, novo = r.tipo === "percentual" ? Math.round(m.valor * (100 + Number(r.valor))) / 100 : m.valor, v = campo({ t: "money", ob: 1 }, novo), q = mesC("Vale a partir de", vale);
  return form({ t: "Reajustar mensalidade", sim: (d) => { if (v.ler() === valorEm(m, q.ler())) return erroEm(v, "Escreva um valor diferente do atual."); fazer(d, () => reajustar(ct, v.ler(), q.ler()), "Valor reajustado."); } }, "Reajustar",
    [txt("Hoje são ", h("b", {}, brl(valorEm(m, deM(hoje())))), ` por mês. ${r.tipo === "indice" ? `O contrato usa o ${r.valor}: confira o índice e escreva o valor novo.` : r.tipo === "percentual" ? `Já calculei ${String(r.valor).replace(".", ",")}%.` : ""}`), h("div", { class: "campos" }, cp("Valor novo por mês", v), q.el), h("p", { class: "fraco" }, "Muda só as parcelas em aberto desse mês em diante. As pagas e as que você mudou à mão ficam como estão. O contrato já assinado não muda de texto.")],
    ...(alvoReajuste(m) ? [["Manter o valor", (d) => fazer(d, () => reajustar(ct, valorEm(m, vale), vale), "Certo. O valor continua o mesmo.")]] : []));
}
export function janPausar(ct) {
  const a = mesK(num(deM(hoje())) + 1), de = mesC("Primeiro mês sem cobrança", a), ate = mesC("Último mês sem cobrança", a);
  return form({ t: "Pausar contrato mensal", sim: (d) => (ate.ler() < de.ler() ? erroEm(ate, "O último mês precisa ser depois do primeiro.") : fazer(d, () => pausar(ct, de.ler(), ate.ler()), "Contrato pausado.")) }, "Pausar", [h("div", { class: "campos" }, de.el, ate.el), h("p", { class: "fraco" }, "Nenhuma parcela é criada nesse período. As que já estavam em aberto nesses meses vão para a lixeira.")]);
}
export function janRenovar(ct) {
  const t = termino(ct.mensal), n = campo({ t: "bot", nome: "Renovar por", op: ["3 meses", "6 meses", "12 meses"] }, `${[3, 6, 12].includes(ct.mensal.meses) ? ct.mensal.meses : 12} meses`);
  return form({ t: "Renovar contrato mensal", sim: (d) => fazer(d, () => renovar(ct, parseInt(n.ler())), "Contrato renovado.") }, "Renovar", [txt(h("b", {}, ct.cliente), `. O prazo ${t < hoje() ? "terminou" : "termina"} em ${dia(t)}.`), cp("Renovar por", n, 1)], ["Deixar terminar", (d) => fazer(d, () => encerrar(ct, t), "Certo. O contrato termina nessa data.")]);
}
export function janEncerrar(ct) {
  const m = ct.mensal, c = campo({ t: "date", ob: 1 }, m.aviso ? somaDias(hoje(), m.aviso) : hoje());
  return form({ t: "Encerrar contrato mensal", sim: (d) => (c.ler() < m.inicio ? erroEm(c, "A data precisa ser depois do início do contrato.") : fazer(d, () => encerrar(ct, c.ler()), "Contrato encerrado.")) }, "Encerrar", [h("div", { class: "campos" }, cp("Último dia do contrato", c, 1)), h("p", { class: "fraco" }, `${m.aviso ? `O combinado é avisar com ${m.aviso} dias, e a data já considera isso. ` : ""}As parcelas em aberto depois dessa data vão para a lixeira. As pagas e as vencidas ficam.`)]);
}
// Faixa na página do contrato.
export function faixaM(ct) {
  const m = ct.mensal, p = pausaDe(m), vivo = (ct.status || "Ativo") === "Ativo", H = (m.historico || []).filter((x) => x.antes !== x.depois);
  return h("section", { class: "mens1" }, h("p", {}, h("b", {}, resumoM(m)), p && [" ", selo(p.de <= deM(hoje()) ? `Pausado até ${nomeM(p.ate)}` : `Pausa de ${nomeM(p.de)} a ${nomeM(p.ate)}`, "a")]), H.length > 0 && h("small", {}, `Último reajuste: de ${brl(H.at(-1).antes)} para ${brl(H.at(-1).depois)}, a partir de ${nomeM(H.at(-1).vale)}.`),
    vivo && h("div", { class: "dir ini" }, m.fim ? bt("Reabrir", () => tentar(async () => { await reabrir(ct); await conferirMensais(1); }, "Contrato reaberto.")) : [bt("Reajustar", () => janReajustar(ct)), p ? bt("Retomar", () => tentar(async () => { await retomar(ct); await conferirMensais(1); }, "Contrato retomado.")) : bt("Pausar", () => janPausar(ct)), m.meses > 0 && !m.renova && bt("Renovar", () => janRenovar(ct)), bt("Encerrar", () => janEncerrar(ct), "x")]));
}

/* ---------- campos do contrato novo ---------- */
export function camposM({ valor, data, mudou }) {
  const d = campo({ t: "number", ob: 1 }, +hoje().slice(8)), ini = campo({ t: "date", ob: 1 }, data() || hoje()), dur = campo({ t: "bot", nome: "Duração", op: ["3 meses", "6 meses", "12 meses", "Sem prazo"] }, "12 meses"), fim = campo({ t: "bot", nome: "Ao terminar", op: ["Renovar", "Encerrar"] }), tipo = campo({ t: "sel", op: Object.values(REAJ) }), pc = campo({ t: "money", dica: "5,00" }), ind = campo({ dica: "IPCA" }), mes = campo({ t: "sel", op: MESL }), av = campo({ t: "number" }, 30), forma = campo({ t: "sel", op: FORMAS }, FORMAS[0]), prop = h("input", { type: "checkbox" }), diz = h("p", { class: "confere ok", role: "status" });
  Object.assign(d.in, { min: 1, max: 31 }); av.in.max = 365; ind.in.maxLength = 40; let meu = false, mesMeu = false; ini.in.addEventListener("input", () => (meu = true)); mes.in.addEventListener("input", () => (mesMeu = true));
  const cFim = cp("Ao terminar", fim, 1), cPc = cp("Quanto por cento", pc), cInd = cp("Qual índice", ind), cMes = cp("Mês do reajuste", mes), cProp = h("label", { class: "marca1 tudo" }, prop, "Cobrar o primeiro mês proporcional aos dias"), qual = () => Object.keys(REAJ).find((k) => REAJ[k] === tipo.ler());
  const ler = () => { const k = qual(); return { valor: valor(), dia: Math.max(1, Math.min(31, Math.floor(+d.ler()) || 1)), inicio: ini.ler(), prop: prop.checked, meses: parseInt(dur.ler()) || 0, renova: dur.ler() !== "Sem prazo" && fim.ler() === "Renovar", forma: forma.ler(), reajuste: { tipo: k, valor: k === "percentual" ? pc.ler() : k === "indice" ? ind.ler() : "", mes: MESL.indexOf(mes.ler()) + 1 }, aviso: Math.max(0, Math.floor(+av.ler()) || 0), pausas: [], historico: [], fim: "" }; };
  const pinta = () => {
    if (!meu && data()) ini.por(data()); if (!mesMeu && ini.ler()) mes.por(MESL[+ini.ler().slice(5, 7) - 1]); const m = ler(), k = qual(); cFim.hidden = !m.meses; cPc.hidden = k !== "percentual"; cInd.hidden = k !== "indice"; cMes.hidden = k === "nenhum"; cProp.hidden = !m.inicio || m.inicio.slice(8) === "01";
    const L = m.valor && /^20\d\d-/.test(m.inicio) ? faltam({ id: "novo", mensal: m }) : []; diz.textContent = L.length ? `${brl(m.valor)} por mês. A primeira parcela, de ${brl(L[0].valor)}, vence em ${dia(L[0].vencimento)}.${termino(m) ? ` ${m.renova ? "Renova" : "Termina"} em ${dia(m.renova ? somaDias(termino(m), 1) : termino(m))}.` : " Continua até você encerrar."} As próximas parcelas são criadas sozinhas.` : "Escolha um produto ou escreva o valor do mês.";
  };
  const el = h("div", { class: "pag1" }, h("h4", {}, "Como é a mensalidade?"), h("div", { class: "campos" }, cp("Dia do vencimento", d), cp("Começa em", ini), cProp, cp("Duração", dur, 1), cFim, cp("Forma de pagamento", forma), cp("Aviso para sair, em dias", av), cp("Reajuste a cada 12 meses", tipo), cPc, cInd, cMes), diz, h("p", { class: "fraco" }, "O texto do contrato mensal é um ponto de partida. Leia, ajuste ao que foi combinado e, se puder, peça a revisão de um advogado antes de enviar."));
  el.addEventListener("input", () => { pinta(); mudou(); }); el.addEventListener("change", () => { pinta(); mudou(); });
  return { el, ler, pinta, resumo: () => { const m = ler(); return m.valor ? resumoM(m) : ""; }, certo: () => { const m = ler(), n = +d.ler(); if (!(n >= 1 && n <= 31)) return [d, "Escolha um dia de 1 a 31."]; if (!/^20\d\d-/.test(m.inicio)) return [ini, "Confira a data de início."]; if (m.reajuste.tipo === "percentual" && !(m.reajuste.valor > 0 && m.reajuste.valor <= 100)) return [pc, "Escreva um percentual entre 0,01 e 100."]; if (m.reajuste.tipo === "indice" && !m.reajuste.valor) return [ind, "Escreva o nome do índice."]; return null; } };
}
