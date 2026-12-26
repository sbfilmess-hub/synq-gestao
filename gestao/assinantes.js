// O negócio de quem administra a plataforma: assinaturas, cobranças, interessados e dinheiro.
// Tudo o que é seu fica em "negocio", que nenhuma empresa lê. O cadastro da empresa guarda só nome, situação e validade.
import { DEMO, h, iso, brl, hoje, dia, MESES, norm, soma, somaDias, somaMeses, dias, sess, cfg, conta as K, linkDe, novoId, pixCodigo, qr, trocarTexto, zap, FORMAS } from "./nucleo.js?v=43";
import { telaConversas, conversarCom, novas, sup, irPara, semResposta, enviarPara, PRONTAS } from "./suporte.js?v=43";
import { iniciais } from "./fichas.js?v=43";
import { AZUL, FERRO, barrasV, barrasH, linhas } from "./graficos.js?v=43";
import { ic, toast, tentar, bt, bi, bz, selo, fechar, janela, perguntar, campo, cp, secao, lista, copiar } from "./ui.js?v=43";

let ir = () => {}, S = null, P = null, falta = false, V = { aba: "v", sit: "", etapa: "", ano: hoje().slice(0, 4), nat: "" };
export const esquecerNegocio = () => { S = P = null; falta = false; };
const PADRAO = { planos: [{ nome: "Mensal", valor: 0, meses: 1 }, { nome: "Anual", valor: 0, meses: 12 }], diasTeste: 14, meta: 0, pixChave: "", pixNome: "", pixCidade: "",
  msgConvite: "Olá {responsavel}! O acesso da {empresa} ao SYNQ Gestão está pronto. Crie sua senha por este link: {link}\n\nEle funciona uma vez e vence em 7 dias. Seu acesso vale até {validade}.",
  msgTeste: "Olá {responsavel}! O teste da {empresa} no SYNQ Gestão vai até {validade}. Está gostando? Se quiser continuar, o plano {plano} custa {valor}. Posso ajudar em alguma coisa?",
  msgRenovar: "Olá {responsavel}! O plano {plano} da {empresa} no SYNQ Gestão vence em {validade}. O valor da renovação é {valor}.",
  msgVencida: "Olá {responsavel}! O acesso da {empresa} ao SYNQ Gestão venceu em {validade}. Seus dados continuam guardados. Para voltar a gravar, a renovação é {valor}.",
  msgVolta: "Olá {responsavel}! Senti falta da {empresa} no SYNQ Gestão. Pode me contar o que faltou? Sua resposta ajuda a melhorar o sistema.",
  msgInteressado: "Olá {responsavel}! Aqui é do SYNQ Gestão. Vi seu interesse no sistema. Posso liberar um teste grátis para você conhecer?" };
const ORIGENS = ["Instagram", "Indicação", "WhatsApp", "Google", "Evento", "Site", "Outro"], ETAPAS = ["Novo", "Em conversa", "Vai testar", "Virou cliente", "Não quis"], CUSTOS = ["Marketing", "Ferramentas", "Domínio e hospedagem", "Impostos", "Equipe", "Outros"], MOTIVOS = ["Preço", "Não usou", "Faltou recurso", "Foi para outro sistema", "Fechou a empresa", "Outro"];
const SIT = { atraso: ["Vencida", "r"], renovar: ["Vence logo", "a"], fim: ["Teste acabou", "r"], teste: ["Em teste", "b"], dia: ["Em dia", "v"], cortesia: ["Cortesia", "c"], bloqueada: ["Bloqueada", "r"], cancelada: ["Cancelada", "c"], minha: ["Sua empresa", "c"] };

/* ---------- leitura e gravação ---------- */
async function ler() {
  const [E, N, aberto] = await Promise.all([K.empresas(), K.negocio().then((L) => { falta = false; return L; }, (x) => { if (x?.code !== "permission-denied") throw x; falta = true; return []; }), K.cadastroAberto().catch(() => null)]), so = (t) => N.filter((x) => x.tipo === t);
  S = { E, F: Object.fromEntries(so("ficha").map((x) => [x.id, x])), L: so("lanc").sort((a, b) => (b.data + b.criado).localeCompare(a.data + a.criado)), I: so("lead"), cf: { ...PADRAO, ...so("config")[0] }, aberto };
  // Quem se cadastrou sozinho pelo site já chega com nome e contato.
  for (const e of E) if (e.origem === "site" && !S.F[e.id]) S.F[e.id] = { id: e.id, responsavel: e.contato || "", telefone: e.telefone || "", email: e.email || "", origem: "Cadastro no site" };
}
const salvar = async (ops, emp, depois) => { await K.negociar(ops, emp); await ler(); depois?.(); };
const ficha = (e) => S.F[e.id] || {}, reg = (e, x) => ({ id: e.id, reg: { ...ficha(e), ...x, tipo: "ficha" } });
const pagos = (e) => S.L.filter((x) => x.empresa === e.id && x.natureza === "Receita" && x.meses > 0);
function sit(e) {
  const f = ficha(e), v = e.validade >= hoje(); if (e.id === sess.empresa?.id) return "minha"; if (f.cancelada) return "cancelada"; if (e.status !== "ativa") return "bloqueada"; if (f.cortesia && v) return "cortesia";
  if (!pagos(e).length) return v ? "teste" : "fim"; return !v ? "atraso" : e.validade <= somaDias(hoje(), 7) ? "renovar" : "dia";
}
const seloE = (e) => selo(...SIT[sit(e)]);
const plano = (e) => { const f = ficha(e), u = pagos(e)[0], p = S.cf.planos[0] || {}; return { nome: f.plano || u?.plano || p.nome || "Mensal", valor: +f.valor || +u?.valor || +p.valor || 0, meses: +f.meses || +u?.meses || +p.meses || 1 }; };
const mensal = (e) => { const p = plano(e); return p.valor / p.meses; }, periodo = (n) => (n === 1 ? "por mês" : n === 12 ? "por ano" : `a cada ${n} meses`);
const nomes = (n, a, b) => `${n} ${n === 1 ? a : b}`;

/* ---------- mensagens ---------- */
const CAMPOS = { teste: "msgTeste", fim: "msgVencida", renovar: "msgRenovar", dia: "msgRenovar", atraso: "msgVencida", bloqueada: "msgVencida", cancelada: "msgVolta" };
function mensagem(tit, tel, mail, txt, pix, e) {
  const t = h("textarea", { rows: 9, "aria-label": "Mensagem" }, txt + (pix ? `\n\nPix copia e cola:\n${pix}` : "")), u = zap(tel); let d;
  d = janela(tit, h("div", { class: "cp" }, h("span", {}, "Confira o texto antes de enviar"), t), !u && h("p", { class: "fraco" }, `Sem WhatsApp completo no cadastro. ${e ? "Envie pelo sistema, por e-mail ou copie o texto." : "Copie o texto ou envie por e-mail."}`),
    h("div", { class: "pe" }, bt("Copiar", () => copiar(t.value, "Mensagem copiada."), "vai", "copiar"), mail && bt("E-mail", () => { location.href = `mailto:${encodeURIComponent(mail)}?subject=${encodeURIComponent("SYNQ Gestão")}&body=${encodeURIComponent(t.value)}`; }, "", "enviar"), e && !sup.falta && bt("Pelo sistema", () => tentar(async () => { await enviarPara(e, t.value.trim()); fechar(d); }, "Mensagem enviada. A resposta chega em Conversas."), u ? "" : "p", "suporte"), u && bt("WhatsApp", () => { open(u + "?text=" + encodeURIComponent(t.value), "_blank", "noopener,noreferrer"); fechar(d); }, "p", "zap")));
}
const dados = (e, link = "") => { const f = ficha(e), p = plano(e); return { empresa: e.nome, responsavel: (f.responsavel || e.contato || "").split(" ")[0] || "tudo bem", validade: dia(e.validade), plano: p.nome, valor: p.valor ? brl(p.valor) : "a combinar", link }; };
const meuPix = () => (S.cf.pixChave ? { pixChave: S.cf.pixChave, pixNome: S.cf.pixNome, pixCidade: S.cf.pixCidade, empresa: "SYNQ GESTAO" } : cfg);
const falar = (e) => { const f = ficha(e); mensagem(`Mensagem para ${e.nome}`, f.telefone, f.email, trocarTexto(S.cf[CAMPOS[sit(e)] || "msgRenovar"], dados(e)), "", e); };
function cobrar(e) {
  const p = plano(e), f = ficha(e); if (!p.valor) { toast("Defina o valor do plano desta empresa primeiro."); return editar(e); }
  const pix = pixCodigo(p.valor, "SYNQ" + e.id.replace(/\W/g, "").slice(0, 12), meuPix()), q = h("div", { class: "qr" }, "Gerando…"); let d;
  d = janela("Cobrar assinatura", h("div", { class: "pix" }, h("div", {}, h("p", { class: "rotulo" }, e.nome), h("div", { class: "grande" }, brl(p.valor)), h("p", { class: "fraco" }, `Plano ${p.nome}, acesso até ${dia(e.validade)}`), pix ? [h("p", { class: "rotulo" }, "Pix copia e cola"), h("textarea", { readonly: true, rows: 4, "aria-label": "Código Pix", onfocus: (x) => x.target.select() }, pix), bt("Copiar código", () => copiar(pix, "Código Pix copiado."), "", "copiar"), !S.cf.pixChave && h("p", { class: "fraco" }, `Usando o Pix de ${cfg.pixNome || cfg.empresa}. Para receber em outra conta, mude em Ajustes.`)] : h("p", { class: "alerta calmo" }, "Cadastre a chave Pix em Ajustes para gerar o QR code.")), pix && q), h("p", { class: "fraco" }, "O sistema não vê a sua conta. Quando o dinheiro cair, registre o pagamento para liberar o acesso."),
    h("div", { class: "pe" }, bt("Registrar pagamento", () => { fechar(d); receber(e); }, "vai"), bt("Enviar cobrança", () => { fechar(d); mensagem(`Cobrança de ${e.nome}`, f.telefone, f.email, trocarTexto(S.cf[["atraso", "fim", "bloqueada"].includes(sit(e)) ? "msgVencida" : sit(e) === "teste" ? "msgTeste" : "msgRenovar"], dados(e)), pix, e); }, "p", "enviar")));
  if (pix) qr(pix).then((u) => q.replaceChildren(h("img", { src: u, alt: "QR code do Pix" }))).catch(() => (q.textContent = "O QR code não carregou. Use o código ao lado."));
}

// Um recado para várias empresas de uma vez, entregue na conversa de cada uma.
function avisarVarias() {
  if (sup.falta) return toast("As conversas ainda não abriram: falta publicar a regra de segurança nova no Firebase.", "erro");
  const C = S.E.filter((e) => !["minha", "cancelada"].includes(sit(e))).sort((a, b) => a.nome.localeCompare(b.nome)); if (!C.length) return toast("Ainda não há empresas para avisar.");
  const G = [["", "Todas"], ...Object.keys(SIT).filter((k) => C.some((e) => sit(e) === k)).map((k) => [k, SIT[k][0]])], t = campo({ t: "area", ob: 1, dica: "Ex.: Olá {responsavel}! Agora dá para personalizar os contratos com a sua marca." }), M = C.map((e) => [e, h("input", { type: "checkbox", checked: true, onchange: () => conta() })]), qt = h("b", {}), feito = new Set(); let d;
  const F0 = h("div", { class: "cvt", role: "group", "aria-label": "Escolher por situação" }, G.map(([k, n]) => h("button", { type: "button", "aria-pressed": String(!k), onclick: (x) => { for (const [e, c] of M) c.checked = !k || sit(e) === k; for (const b of F0.children) b.setAttribute("aria-pressed", String(b === x.currentTarget)); conta(); } }, n)));
  const conta = () => { const n = M.filter((x) => x[1].checked).length; qt.textContent = n ? `Vai para ${nomes(n, "empresa", "empresas")}` : "Nenhuma empresa marcada"; d?.querySelector("form .pe button:last-child")?.replaceChildren(n ? `Enviar para ${n}` : "Enviar"); };
  d = formulario("Avisar empresas", [cp("Mensagem *", t, 1), h("p", { class: "fraco" }, "Cada empresa recebe na conversa dela, sem ver as outras. {responsavel}, {empresa} e {validade} são trocados sozinhos."), secao("Quem recebe", F0, h("div", { class: "quem0" }, M.map(([e, c]) => h("label", {}, c, h("span", {}, e.nome), seloE(e)))), h("p", {}, qt))], "Enviar", async () => {
    const L = M.filter((x) => x[1].checked && !feito.has(x[0].id)).map((x) => x[0]); if (!L.length) { toast("Marque pelo menos uma empresa.", "erro"); return false; }
    // Se a internet cair no meio, quem já recebeu não recebe de novo.
    return tentar(async () => { for (const e of L) { await enviarPara(e, trocarTexto(t.ler(), dados(e))); feito.add(e.id); } }, `Aviso enviado para ${nomes(L.length, "empresa", "empresas")}.`);
  }); d.classList.add("larga"); conta();
}

/* ---------- formulários ---------- */
const formulario = (tit, corpo, sim, ao, extra) => { let d, indo = false; d = janela(tit, h("form", { onsubmit: async (x) => { x.preventDefault(); if (indo) return; indo = true; try { if (await ao() !== false) fechar(d); } finally { indo = false; } } }, corpo, h("div", { class: "pe" }, extra || bt("Cancelar", () => d.sair(), "vai"), h("button", { class: "bt p" }, sim)))); return d; };
const nomesPlano = () => S.cf.planos.map((p) => p.nome).filter(Boolean);
// Escolher o plano preenche valor e duração; os dois continuam livres para um preço combinado.
const camposPlano = (p) => { const n = campo({ t: "sel", op: ["", ...nomesPlano()] }, p.nome), v = campo({ t: "money" }, p.valor || ""), m = campo({ t: "number", ob: 1 }, p.meses || 1); m.in.min = 1; m.in.max = 60; n.in.addEventListener("change", () => { const x = S.cf.planos.find((y) => y.nome === n.ler()); if (x) { v.por(x.valor || ""); m.por(x.meses || 1); } }); return { n, v, m, ler: () => ({ plano: n.ler(), valor: v.ler(), meses: Math.min(60, Math.max(1, Math.round(+m.ler()) || 1)) }) }; };
const contatoDe = (f) => ({ responsavel: campo({}, f.responsavel), telefone: campo({ t: "tel", k: "telefone" }, f.telefone), email: campo({ t: "email" }, f.email), documento: campo({ k: "documento" }, f.documento), cidade: campo({}, f.cidade), origem: campo({ t: "sel", op: ["", ...ORIGENS] }, f.origem) });
const mostraContato = (C) => h("div", { class: "campos" }, cp("Responsável", C.responsavel), cp("WhatsApp", C.telefone), cp("E-mail", C.email), cp("CPF ou CNPJ", C.documento), cp("Cidade", C.cidade), cp("Como conheceu", C.origem));
const lerC = (C) => Object.fromEntries(Object.entries(C).map(([k, c]) => [k, c.ler()]));
function convite(e, c) { const f = ficha(e), link = linkDe("?convite=" + c); mensagem(`Convite de ${e.nome}`, f.telefone, f.email, trocarTexto(S.cf.msgConvite, dados(e, link))); }
function nova(lead) {
  const n = campo({ ob: 1 }, lead?.empresa || lead?.nome || ""), a = campo({ t: "date", ob: 1 }, somaDias(hoje(), +S.cf.diasTeste || 14)), C = contatoDe({ ...lead, responsavel: lead?.nome }), p = camposPlano(S.cf.planos[0] || {});
  formulario("Nova empresa", [secao("", h("div", { class: "campos" }, cp("Nome da empresa *", n), cp("Teste grátis até *", a))), secao("Contato", mostraContato(C)), secao("Plano depois do teste", h("div", { class: "campos" }, cp("Plano", p.n), cp("Valor", p.v), cp("Dura quantos meses", p.m)))], "Criar e gerar convite", async () => {
    let x; if (!await tentar(async () => { x = await K.criarEmpresa({ nome: n.ler(), contato: "", status: "ativa", validade: a.ler() }); })) return false;
    // A empresa já existe: se só a ficha falhar, o convite aparece mesmo assim.
    if (!falta) await tentar(() => K.negociar([{ id: x.id, reg: { tipo: "ficha", ...lerC(C), ...p.ler(), notas: lead?.notas || "", desde: hoje() } }, ...(lead ? [{ id: lead.id, reg: { ...lead, etapa: "Virou cliente", virou: x.id } }] : [])]));
    await tentar(ler); P(); convite(S.E.find((y) => y.id === x.id) || x, x.convite);
  });
}
function editar(e) {
  const f = ficha(e), n = campo({ ob: 1 }, e.nome), C = contatoDe({ ...f, responsavel: f.responsavel || e.contato }), p = camposPlano(plano(e)), v = campo({ t: "date", ob: 1 }, e.validade), c = h("input", { type: "checkbox", checked: !!f.cortesia }), o = campo({ t: "area" }, f.notas);
  formulario(`Editar ${e.nome}`, [secao("", h("div", { class: "campos" }, cp("Nome da empresa *", n), cp("Acesso até *", v))), secao("Contato", mostraContato(C)), secao("Plano", h("div", { class: "campos" }, cp("Plano", p.n), cp("Valor", p.v), cp("Dura quantos meses", p.m)), h("label", { class: "marca1" }, c, " Cortesia: usa sem pagar e não entra na receita")), secao("Anotações só suas", cp("A empresa não vê", o, 1))], "Salvar", () => tentar(() => salvar([reg(e, { ...lerC(C), ...p.ler(), cortesia: c.checked, notas: o.ler() })], { id: e.id, nome: n.ler(), ...(v.ler() !== e.validade ? { validade: v.ler() } : {}) }, P), "Cadastro salvo."));
}
// O único lugar que grava pagamento de assinatura e renova o acesso, para o registro à mão e para o automático.
const lancaPago = async (e, id, x, l, situacao = {}, minimo = "") => { const antes = e.validade, mes = somaMeses(antes > hoje() ? antes : hoje(), x.meses), depois = mes > minimo ? mes : minimo; await salvar([{ id, reg: { tipo: "lanc", natureza: "Receita", categoria: "Assinatura", empresa: e.id, nome: e.nome, ...x, ...l, antes, depois, criado: new Date().toISOString() } }, reg(e, { ...x, cancelada: "", motivo: "", cortesia: false })], { id: e.id, ...situacao, validade: depois, pago: true }, P); };
// Dias de acesso depois da próxima cobrança: quem paga em dia não trava enquanto o painel não é aberto. Não acumula de um mês para o outro.
const FOLGA = 5; let liberando = false;
// Assinaturas pagas pelo Asaas: libera o acesso e avisa o servidor. O lançamento tem número fixo, então repetir não renova duas vezes.
// O servidor libera sozinho quando tem a conta de serviço do Firebase. Aqui fica o que ele não conseguiu.
export async function liberarPagos() {
  if (liberando) return; liberando = true;
  try {
    const { pagos: L } = await K.cobranca("planoPagos", {}); if (!L.length) return; await ler(); let n = 0;
    for (const p of L) { const id = "asaas-" + p.id, e = S.E.find((y) => y.id === p.empresa); if (!e || falta) { console.error("pagamento sem liberar", p.id); continue; }
      if (!S.L.some((y) => y.id === id)) { await lancaPago(e, id, { plano: p.plano, valor: p.valor / 100, meses: 1 }, { descricao: `Plano ${p.plano}, pago pelo Asaas`, data: iso(new Date(p.pago)), forma: p.forma }, {}, somaDias(somaMeses(iso(new Date(p.pago)), 1), FOLGA)); n++; }
      await K.cobranca("planoBaixa", { ids: [p.id] }); }
    if (n) toast(n === 1 ? "Uma assinatura foi paga e liberada." : `${n} assinaturas foram pagas e liberadas.`);
  } finally { liberando = false; }
}
// Cancelada ou bloqueada não pode continuar sendo cobrada. Se falhar aqui, a mudança não acontece.
const pararCobranca = async (e) => { if (K.cobranca) await K.cobranca("planoEncerra", { empresa: e.id }); };
async function contaAsaas() {
  let v; if (!await tentar(async () => { v = await K.cobranca("planoConta", {}); })) return;
  const n = campo({ ob: 1 }, v.nome), dc = campo({ ob: 1, k: "documento" }, v.documento), k = campo({ t: "password" }), li = h("input", { type: "checkbox", role: "switch", checked: v.ligado }); k.in.autocomplete = "off";
  formulario("Receber assinaturas pelo Asaas", [h("p", { class: "txt" }, v.conta ? `Conta ligada: ${v.conta}. Deixe a chave em branco para manter.` : "No Asaas, crie uma chave de API na área de integrações e cole aqui. Ela fica cifrada e não aparece de novo."), h("p", { class: "alerta" + (v.sozinho === "erro" ? "" : " calmo") }, { ok: "Liberação automática funcionando: quem paga recebe o acesso sozinho.", erro: "A liberação automática não está funcionando. O acesso de quem paga é liberado quando você abre o SYNQ." }[v.sozinho] || "O acesso de quem paga é liberado quando você abre o SYNQ."), h("div", { class: "campos" }, cp("Nome de quem vende *", n), cp("CPF ou CNPJ de quem vende *", dc), cp("Chave do Asaas", k, 1)),
    h("label", { class: "sim" }, li, h("span", {}, "Contratação aberta", h("small", {}, "As empresas passam a assinar e pagar pelo sistema. O preço aparece sempre na página de apresentação.")))], "Salvar", async () => {
    try { await K.cobranca("planoLigar", { nome: n.ler(), documento: dc.ler(), chave: k.ler(), ligado: li.checked }); toast(li.checked ? "Contratação aberta." : "Salvo. A contratação está fechada."); } catch (x) { toast(/\s/.test(x.message) ? x.message : "Não consegui salvar. Tente de novo.", "erro"); return false; } });
}
async function exemploTeste(ev) {
  const b = ev.currentTarget; b.disabled = true;
  try { const r = await K.cobranca("planoEmail", {}); toast(r.sozinho === "ok" ? `Funcionando. O exemplo foi para ${r.para}.` : `O exemplo foi para ${r.para}, mas falta a chave do banco para os avisos saírem sozinhos.`, r.sozinho === "ok" ? "ok" : "erro"); } catch (x) { toast(/\s/.test(x.message) ? x.message : "Não consegui enviar. Tente de novo.", "erro"); }
  b.disabled = false;
}
function receber(e) {
  const p = camposPlano(plano(e)), d = campo({ t: "date", ob: 1 }, hoje()), fo = campo({ t: "sel", op: FORMAS }, "Pix"), ob = campo({}), id = novoId(), base = e.validade > hoje() ? e.validade : hoje(), ate = h("p", { class: "alerta calmo" }), conta = () => { ate.textContent = `O acesso vai de ${dia(e.validade)} para ${dia(somaMeses(base, p.ler().meses))}.`; };
  p.n.in.addEventListener("change", conta); p.m.in.addEventListener("input", conta); conta();
  formulario("Registrar pagamento", [h("p", { class: "rotulo" }, e.nome), h("div", { class: "campos" }, cp("Plano", p.n), cp("Valor recebido *", p.v), cp("Libera quantos meses *", p.m), cp("Recebido em *", d), cp("Forma", fo), cp("Observação", ob)), ate], "Confirmar pagamento", () => {
    const x = p.ler(); if (!(x.valor > 0)) { toast("Informe o valor recebido.", "erro"); return false; } const depois = somaMeses(base, x.meses);
    return tentar(() => lancaPago(e, id, x, { descricao: ob.ler() || `Plano ${x.plano || "avulso"}`, data: d.ler(), forma: fo.ler() }, { status: "ativa" }), `Pagamento registrado. Acesso até ${dia(depois)}.`);
  });
}
async function apagarLanc(x) {
  const e = S.E.find((y) => y.id === x.empresa), volta = e && x.antes && e.validade === x.depois;
  if (!await perguntar("Apagar este lançamento?", `${x.nome || x.descricao}, ${brl(x.valor)} em ${dia(x.data)}. ${volta ? `O acesso volta para ${dia(x.antes)}.` : x.depois ? "A validade atual da empresa não muda: ajuste em Editar, se precisar." : ""} Não dá para desfazer.`, "Apagar", "x")) return;
  await tentar(() => salvar([{ id: x.id, apagar: true }], e && x.meses > 0 ? { id: e.id, ...(volta ? { validade: x.antes } : {}), pago: pagos(e).some((y) => y.id !== x.id) } : null, P), "Lançamento apagado.");
}
function lancar(natureza) {
  const D = natureza === "Despesa", de = campo({ ob: 1 }), v = campo({ t: "money", ob: 1 }), d = campo({ t: "date", ob: 1 }, hoje()), c = campo({ t: "sel", op: D ? CUSTOS : ["Serviço", "Treinamento", "Outros"] }), id = novoId();
  formulario(D ? "Nova despesa" : "Outra receita", [h("div", { class: "campos" }, cp("Descrição *", de, 1), cp("Valor *", v), cp("Data *", d), cp("Categoria", c)), h("p", { class: "fraco" }, D ? "Gastos do SYNQ Gestão. Eles não entram nas finanças da sua produtora." : "Para assinatura, abra a empresa e use Registrar pagamento.")], "Salvar", () => { if (!(v.ler() > 0)) { toast("Informe o valor.", "erro"); return false; } return tentar(() => salvar([{ id, reg: { tipo: "lanc", natureza, descricao: de.ler(), valor: v.ler(), data: d.ler(), categoria: c.ler(), meses: 0, criado: new Date().toISOString() } }], null, P), "Lançamento salvo."); });
}
function interessado(l = {}) {
  const n = campo({ ob: 1 }, l.nome), e = campo({}, l.empresa), t = campo({ t: "tel", k: "telefone" }, l.telefone), m = campo({ t: "email" }, l.email), o = campo({ t: "sel", op: ["", ...ORIGENS] }, l.origem), et = campo({ t: "sel", op: ETAPAS }, l.etapa || "Novo"), p = campo({ t: "date" }, l.proximo), no = campo({ t: "area" }, l.notas), id = l.id || novoId(); let d;
  d = formulario(l.id ? l.nome : "Novo interessado", [h("div", { class: "campos" }, cp("Nome *", n), cp("Empresa", e), cp("WhatsApp", t), cp("E-mail", m), cp("Como conheceu", o), cp("Etapa", et), cp("Falar de novo em", p), cp("Anotações", no, 1))], "Salvar", () => tentar(() => salvar([{ id, reg: { ...l, tipo: "lead", nome: n.ler(), empresa: e.ler(), telefone: t.ler(), email: m.ler(), origem: o.ler(), etapa: et.ler(), proximo: p.ler(), notas: no.ler(), criado: l.criado || hoje() } }], null, P), "Interessado salvo."),
    l.id && bt("Apagar", async () => { if (await perguntar(`Apagar ${l.nome}?`, "Some da lista de interessados. Não dá para desfazer.", "Apagar", "x") && await tentar(() => salvar([{ id: l.id, apagar: true }], null, P), "Interessado apagado.")) fechar(d); }, "vai x"));
}
async function bloquear(e) {
  const b = e.status === "ativa"; if (b && !await perguntar(`Bloquear ${e.nome}?`, "Ela continua podendo consultar e exportar, mas não grava nada novo.", "Bloquear", "x")) return;
  await tentar(async () => { if (b) await pararCobranca(e); await K.mudarEmpresa(e.id, { status: b ? "bloqueada" : "ativa" }); await ler(); P(); }, b ? "Empresa bloqueada." : "Empresa liberada.");
}
// A conta de teste vê também o que ainda não foi liberado para as outras empresas (recursos.js). A marca é gravada só pelo administrador.
async function contaTeste(e) {
  if (!e.teste && !await perguntar(`Liberar funções em teste para ${e.nome}?`, "Ela passa a ver e usar funções que as outras empresas ainda não veem, como IA e recebimento automático. Elas podem falhar: escolha uma empresa sua.", "Liberar")) return;
  await tentar(async () => { await K.mudarEmpresa(e.id, { teste: !e.teste }); await ler(); P(); }, e.teste ? "As funções em teste foram escondidas nesta empresa." : "Funções em teste liberadas para esta empresa.");
}
function cancelar(e) { const m = campo({ t: "sel", op: MOTIVOS }), o = campo({ t: "area" }); formulario(`Cancelar ${e.nome}`, [h("p", { class: "txt" }, `O acesso continua até ${dia(e.validade)}. Depois, a empresa só consulta e exporta. Nenhum dado dela é apagado.`), h("div", { class: "campos" }, cp("Motivo", m, 1), cp("O que ela contou", o, 1))], "Marcar como cancelada", () => tentar(async () => { await pararCobranca(e); await salvar([reg(e, { cancelada: hoje(), motivo: m.ler(), saida: o.ler() })], null, P); }, "Assinatura cancelada.")); }
const reativar = (e) => tentar(() => salvar([reg(e, { cancelada: "", motivo: "" })], null, P), "Assinatura reativada.");
function darDias(e) { const n = campo({ t: "number", ob: 1 }, 7), b = e.validade > hoje() ? e.validade : hoje(); n.in.min = 1; n.in.max = 365; formulario("Dar mais dias", [h("p", { class: "txt" }, `${e.nome} tem acesso até ${dia(e.validade)}. Os dias somam sem registrar pagamento.`), cp("Quantos dias", n)], "Liberar", () => tentar(async () => { await K.mudarEmpresa(e.id, { validade: somaDias(b, Math.min(365, Math.max(1, Math.round(+n.ler()) || 1))) }); await ler(); P(); }, "Dias liberados.")); }
async function reconvidar(e) { let c; if (await tentar(async () => { c = await K.reconvidar(e); await ler(); P(); })) convite(S.E.find((x) => x.id === e.id) || e, c); }

/* ---------- ficha da empresa ---------- */
function abrir(id) {
  const e = S.E.find((x) => x.id === id); if (!e) return; const f = ficha(e), p = plano(e), s = sit(e), H = pagos(e), minha = s === "minha", dado = (t, v) => h("div", { class: "dado" }, h("small", {}, t), h("b", {}, v || h("em", {}, "Não informado"))); let d; const vai = (g) => () => { fechar(d); g(e); };
  const nota = campo({ dica: "Ex.: pediu ajuda com a galeria" }), id0 = novoId(), conversa = h("form", { class: "linkc", onsubmit: async (x) => { x.preventDefault(); const t = nota.ler(); if (t && await tentar(() => salvar([reg(e, { conversas: [{ id: id0, em: hoje(), texto: t }, ...(f.conversas || []).filter((y) => y.id !== id0)].slice(0, 100) })], null, P), "Conversa anotada.")) { fechar(d); abrir(id); } } }, nota.el, h("button", { class: "bt" }, "Anotar")); nota.in.setAttribute("aria-label", "Anotar conversa");
  d = janela(e.nome, h("div", { class: "neg1" }, h("p", { class: "faixa" }, seloE(e), e.teste && selo("Vê funções em teste", "a"), h("small", {}, `acesso até ${dia(e.validade)}`)),
    !minha && h("div", { class: "faixa ini" }, bt("Registrar pagamento", vai(receber), "p", "certo"), bt("Cobrar", vai(cobrar), "", "recibo"), bt("Conversar", vai(() => { conversarCom(e); ir("c"); }), "", "suporte"), bt("WhatsApp", vai(falar), "", "zap")),
    secao("Assinatura", h("div", { class: "dados" }, dado("Plano", p.nome), dado("Valor", p.valor ? `${brl(p.valor)} ${periodo(p.meses)}` : ""), dado("Cliente desde", dia(e.criado)), dado("Já pagou", brl(soma(H))), f.cancelada && dado("Cancelada em", `${dia(f.cancelada)}${f.motivo ? " · " + f.motivo : ""}`))),
    secao("Contato", h("div", { class: "dados" }, dado("Responsável", f.responsavel || e.contato), dado("WhatsApp", f.telefone), dado("E-mail", f.email), dado("CPF ou CNPJ", f.documento), dado("Cidade", f.cidade), dado("Como conheceu", f.origem))),
    f.notas && secao("Anotações só suas", h("p", { class: "txt" }, f.notas)), f.saida && secao("Ao sair, contou", h("p", { class: "txt" }, f.saida)),
    !minha && secao("Pagamentos", H.length ? H.map((x) => h("div", { class: "linha" }, h("span", {}, brl(x.valor), h("small", {}, [dia(x.data), x.forma, x.depois && `liberou até ${dia(x.depois)}`].filter(Boolean).join(" · "))), bi("lixeira", "Apagar pagamento", async () => { fechar(d); await apagarLanc(x); }, "f"))) : h("p", { class: "fraco" }, "Nenhum pagamento registrado.")),
    !minha && secao("Registro de contatos", conversa, (f.conversas || []).map((x) => h("div", { class: "linha" }, h("span", {}, x.texto, h("small", {}, dia(x.em)))))),
    h("div", { class: "pe faixa" }, bt("Editar", vai(editar), "vai", "lapis"), !minha && [bt("Dar mais dias", vai(darDias), "", "agenda"), bt("Novo convite", vai(reconvidar), "", "link"), bt(e.teste ? "Esconder funções em teste" : "Liberar funções em teste", vai(contaTeste)), f.cancelada ? bt("Reativar", vai(reativar)) : bt("Cancelar assinatura", vai(cancelar)), bt(e.status === "ativa" ? "Bloquear" : "Liberar", vai(bloquear), e.status === "ativa" ? "x" : "p")])));
}

/* ---------- contas do painel ---------- */
const mesDe = (n) => somaMeses(hoje().slice(0, 7) + "-01", n).slice(0, 7), rotM = (m) => `${MESES[+m.slice(5) - 1]}/${m.slice(2, 4)}`;
function numeros() {
  const C = S.E.filter((e) => sit(e) !== "minha"), por = (...k) => C.filter((e) => k.includes(sit(e))), pag = por("dia", "renovar"), atr = por("atraso"), m = mesDe(0), R = (q, n) => soma(S.L.filter((x) => x.natureza === n && x.data.startsWith(q))), virou = C.filter((e) => pagos(e).length).length, acabou = por("fim").length + C.filter((e) => sit(e) === "cancelada" && !pagos(e).length).length, m30 = somaDias(hoje(), 30);
  return { C, por, pag, atr, mrr: soma(pag, mensal), emAtraso: soma(atr, (e) => plano(e).valor), rec: R(m, "Receita"), des: R(m, "Despesa"), antes: R(mesDe(-1), "Receita"), conv: virou + acabou ? virou / (virou + acabou) * 100 : 0, base: virou + acabou, sairam: C.filter((e) => ficha(e).cancelada >= somaDias(hoje(), -30)).length, prev: soma(pag.filter((e) => e.validade <= m30), (e) => plano(e).valor), R };
}
function fazer() {
  const h0 = hoje(), L = []; for (const e of S.E) { const s = sit(e), n = dias(h0, e.validade), f = ficha(e), quando = n < 0 ? `há ${nomes(-n, "dia", "dias")}` : n === 0 ? "hoje" : n === 1 ? "amanhã" : `em ${n} dias`, p = plano(e), val = p.valor ? ` · ${brl(p.valor)}` : "";
    if (s === "atraso") L.push([0, n, "alerta", e, `Venceu ${quando}${val}`, "Cobrar", cobrar]); else if (s === "renovar") L.push([1, n, "relogio", e, `Vence ${quando}${val}`, "Cobrar", cobrar]); else if (s === "fim" && n >= -30) L.push([2, n, "pessoa", e, `O teste acabou ${quando}`, "Mensagem", falar]); else if (s === "teste" && n <= 3) L.push([2, n, "pessoa", e, `O teste acaba ${quando}`, "Mensagem", falar]);
    else if (s === "dia" && !f.telefone && !f.email) L.push([4, 0, "lapis", e, "Sem WhatsApp nem e-mail no cadastro", "Completar", editar]); }
  for (const l of S.I) if (l.proximo && l.proximo <= h0 && !["Virou cliente", "Não quis"].includes(l.etapa)) L.push([3, dias(h0, l.proximo), "zap", l, `Interessado: falar ${l.proximo === h0 ? "hoje" : "desde " + dia(l.proximo)}`, "Abrir", interessado]);
  for (const c of sup.todas) if (semResposta(c)) L.push([-1, Date.parse(c.quando) / 1e13, "suporte", { nome: c.nome }, c.texto, "Responder", () => { irPara(c.id); ir("c"); }]);
  return L.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/* ---------- abas ---------- */
function visao({ kpis, bloco, pct }) {
  const N = numeros(), T = fazer(), M = Array.from({ length: 12 }, (_, i) => mesDe(i - 11)), novas = M.map((m) => N.C.filter((e) => (e.criado || "").startsWith(m)).length), org = {}; N.C.forEach((e) => { const o = ficha(e).origem || "Não informado"; org[o] = (org[o] || 0) + 1; }); const G = Object.entries(org).sort((a, b) => b[1] - a[1]), meta = +S.cf.meta || 0, K0 = Object.keys(SIT).filter((k) => k !== "minha" && N.por(k).length);
  return [kpis([N.mrr, brl, "Receita por mês", meta ? `${Math.round(N.mrr / meta * 100)}% da meta de ${brl(meta)}` : `${brl(N.mrr * 12)} em um ano`], [N.pag.length, String, "Pagando", N.pag.length ? `${brl(N.mrr / N.pag.length)} cada, por mês` : "nenhuma ainda"], [N.por("teste").length, String, "Em teste", `${N.por("fim").length} com teste acabado`], [N.emAtraso, brl, "Em atraso", nomes(N.atr.length, "empresa vencida", "empresas vencidas")]),
    h("div", { class: "faz1" }, bloco("Para fazer", T.length ? nomes(T.length, "pendência", "pendências") : "", T.length ? T.slice(0, 12).map(([, , i, x, t, b, f]) => h("div", { class: "linha" }, h("span", { class: "pes" }, ic(i), h("span", {}, x.nome, h("small", {}, t))), h("span", { class: "dir" }, bz(x.telefone || ficha(x).telefone), bt(b, () => f(x))))) : h("p", { class: "fraco" }, "Tudo em dia. Nenhuma cobrança ou contato pendente."), T.length > 12 && h("p", { class: "fraco" }, `E mais ${T.length - 12} na aba Empresas.`))),
    kpis([N.rec, brl, "Recebido no mês", `${brl(N.antes)} no mês passado`], [N.rec - N.des, brl, "Lucro do mês", `${brl(N.des)} de despesas`], [N.prev, brl, "A receber em 30 dias", "renovações previstas"], [N.conv, pct, "Testes que viraram clientes", N.base ? `de ${nomes(N.base, "teste", "testes")} · ${nomes(N.sairam, "saída", "saídas")} em 30 dias` : "sem testes concluídos"]),
    bloco("Dinheiro nos últimos 12 meses", "", linhas(M.map(rotM), [{ n: "Recebido", c: AZUL, v: M.map((m) => N.R(m, "Receita")) }, { n: "Despesas", c: FERRO, v: M.map((m) => N.R(m, "Despesa")) }], brl)),
    h("div", { class: "tres graf0" }, bloco("Empresas novas por mês", "", barrasV(M.slice(-6).map(rotM), novas.slice(-6), String, 5)), bloco("Situação das empresas", "", K0.length ? barrasH(K0.map((k) => SIT[k][0]), K0.map((k) => N.por(k).length), String) : h("p", { class: "fraco" }, "Nenhuma empresa ainda.")), bloco("De onde vêm", "", G.length ? barrasH(G.slice(0, 6).map((x) => x[0]), G.slice(0, 6).map((x) => x[1]), String) : h("p", { class: "fraco" }, "Preencha “Como conheceu” no cadastro.")))];
}
function empresas({ acha, vazio, sel, vBusca, csv }) {
  const ord = ["atraso", "renovar", "fim", "teste", "dia", "cortesia", "bloqueada", "cancelada", "minha"], L = S.E.filter((e) => (V.sit ? sit(e) === V.sit : sit(e) !== "cancelada") && acha({ ...ficha(e), ...e })).sort((a, b) => ord.indexOf(sit(a)) - ord.indexOf(sit(b)) || a.validade.localeCompare(b.validade)), n = (k) => S.E.filter((e) => sit(e) === k).length;
  const sai = () => csv("assinantes", [["Empresa", "Situação", "Acesso até", "Plano", "Valor", "Meses", "Responsável", "WhatsApp", "E-mail", "CPF ou CNPJ", "Cidade", "Origem", "Desde", "Total pago"], ...S.E.map((e) => { const f = ficha(e), p = plano(e); return [e.nome, SIT[sit(e)][0], dia(e.validade), p.nome, p.valor.toFixed(2).replace(".", ","), p.meses, f.responsavel || e.contato, f.telefone, f.email, f.documento, f.cidade, f.origem, dia(e.criado), soma(pagos(e)).toFixed(2).replace(".", ",")]; })]);
  const falta1 = (e) => { const d = dias(hoje(), e.validade); return d < 0 ? `venceu há ${nomes(-d, "dia", "dias")}` : d === 0 ? "vence hoje" : d > 60 ? `até ${dia(e.validade)}` : `mais ${nomes(d, "dia", "dias")}`; }, chip = (k, nome, q) => h("button", { type: "button", "aria-pressed": String(V.sit === k), onclick: () => { V.sit = k; P(); } }, nome, h("small", {}, q));
  return [h("div", { class: "faixa" }, vBusca("Buscar empresa, responsável, cidade…"), bt("Avisar empresas", avisarVarias, "", "enviar"), bt("Planilha", sai, "v", "exportar")),
    h("div", { class: "cvt emp2", role: "group", "aria-label": "Filtrar por situação" }, chip("", "Todas", S.E.length - n("cancelada")), ord.filter((k) => k !== "minha" && n(k)).map((k) => chip(k, SIT[k][0], n(k)))),
    L.length ? h("div", { class: "emp3" }, L.map((e) => { const f = ficha(e), p = plano(e), s = sit(e), pagante = s !== "minha" && s !== "cortesia";
      return h("article", { class: "bloco" }, h("button", { class: "nom0", onclick: () => abrir(e.id) }, h("i", { class: "av", "aria-hidden": "true" }, iniciais(e.nome)), h("span", {}, h("b", {}, e.nome), h("small", {}, f.responsavel || e.contato || "Sem responsável"))), seloE(e),
        h("dl", {}, h("div", {}, h("dt", {}, "Plano"), h("dd", {}, pagante ? p.nome : "Sem cobrança")), h("div", {}, h("dt", {}, "Valor"), h("dd", {}, pagante && p.valor > 0 ? `${brl(p.valor)} ${periodo(p.meses)}` : "Não se aplica")), h("div", {}, h("dt", {}, "Acesso"), h("dd", { class: ["atraso", "fim", "bloqueada"].includes(s) ? "vm0" : s === "renovar" ? "am" : "" }, falta1(e)))),
        h("div", { class: "dir" }, bz(f.telefone), bt("Abrir", () => abrir(e.id), "v"), s !== "minha" && (["atraso", "renovar", "fim"].includes(s) && p.valor > 0 ? bt("Cobrar", () => cobrar(e), "p") : bt("Receber", () => receber(e))))); })) : vazio("assinantes", "Nenhuma empresa aqui", "Mude o filtro ou limpe a busca.")];
}
function interessados({ acha, vazio, sel, vBusca }) {
  const L = S.I.filter((l) => (V.etapa ? l.etapa === V.etapa : !["Virou cliente", "Não quis"].includes(l.etapa)) && acha(l)).sort((a, b) => (a.proximo || "9").localeCompare(b.proximo || "9") || (b.criado || "").localeCompare(a.criado || "")), n = (k) => S.I.filter((l) => l.etapa === k).length;
  return [h("div", { class: "faixa" }, vBusca("Buscar interessado…"), sel(V.etapa, [["", "Em aberto"], ...ETAPAS.map((k) => [k, `${k} (${n(k)})`])], (v) => (V.etapa = v), "Etapa", "filtro"), bt("Novo interessado", () => interessado(), "", "mais")),
    L.length ? h("section", { class: "bloco" }, L.map((l) => h("div", { class: "linha emp0" }, h("button", { class: "nom0", onclick: () => interessado(l) }, h("b", {}, l.nome), h("small", {}, [l.empresa, l.origem, l.proximo && `falar em ${dia(l.proximo)}`].filter(Boolean).join(" · ") || "Sem detalhes")), h("span", { class: "dir" }, selo(l.etapa, { Novo: "b", "Em conversa": "a", "Vai testar": "a", "Virou cliente": "v" }[l.etapa] || "c"), l.etapa !== "Virou cliente" && [bt("Mensagem", () => mensagem(`Mensagem para ${l.nome}`, l.telefone, l.email, trocarTexto(S.cf.msgInteressado, { responsavel: l.nome.split(" ")[0], empresa: l.empresa || l.nome })), "", "zap"), bt("Criar teste", () => nova(l), "p")])))) : vazio("orcamentos", "Nenhum interessado aqui", "Anote quem perguntou sobre o sistema e quando falar de novo.", bt("Novo interessado", () => interessado(), "p", "mais"))];
}
function dinheiro({ kpis, bloco, sel, vazio, csv, pct }) {
  const A = [...new Set([hoje().slice(0, 4), ...S.L.map((x) => x.data.slice(0, 4))])].sort().reverse(), doAno = S.L.filter((x) => x.data.startsWith(V.ano)), L = doAno.filter((x) => !V.nat || x.natureza === V.nat), r = soma(doAno.filter((x) => x.natureza === "Receita")), d = soma(doAno.filter((x) => x.natureza === "Despesa")), cat = {}; doAno.filter((x) => x.natureza === "Despesa").forEach((x) => (cat[x.categoria] = (cat[x.categoria] || 0) + x.valor));
  const CT = Object.entries(cat).sort((a, b) => b[1] - a[1]), M = MESES.map((m, i) => { const q = `${V.ano}-${String(i + 1).padStart(2, "0")}`, s = (n) => soma(doAno.filter((x) => x.natureza === n && x.data.startsWith(q))); return [m, s("Receita"), s("Despesa")]; }).filter((x) => x[1] || x[2]);
  const sai = () => csv(`negocio-${V.ano}`, [["Data", "Tipo", "Empresa", "Descrição", "Categoria", "Forma", "Valor"], ...L.map((x) => [dia(x.data), x.natureza, x.nome || "", x.descricao, x.categoria, x.forma || "", x.valor.toFixed(2).replace(".", ",")])]);
  return [h("div", { class: "faixa" }, sel(V.ano, A.map((a) => [a, a]), (v) => (V.ano = v), "Ano", "agenda"), sel(V.nat, [["", "Receitas e despesas"], ["Receita", "Receitas"], ["Despesa", "Despesas"]], (v) => (V.nat = v), "Tipo", "filtro"), bt("Planilha", sai, "v", "exportar"), bt("Outra receita", () => lancar("Receita")), bt("Nova despesa", () => lancar("Despesa"), "", "mais")),
    kpis([r, brl, "Recebido no ano", nomes(doAno.filter((x) => x.natureza === "Receita").length, "entrada", "entradas")], [d, brl, "Despesas no ano", nomes(doAno.filter((x) => x.natureza === "Despesa").length, "gasto", "gastos")], [r - d, brl, "Lucro no ano", "recebido menos despesas"], [r ? (r - d) / r * 100 : 0, pct, "Margem", "o que sobra de cada real"]),
    M.length > 0 && h("div", { class: "tres graf0" }, bloco("Mês a mês", "", h("div", { class: "rol" }, h("table", {}, h("thead", {}, h("tr", {}, ["Mês", "Recebido", "Despesas", "Lucro"].map((x, i) => h("th", { class: i ? "d" : null }, x)))), h("tbody", {}, M.map(([m, a, b]) => h("tr", {}, h("td", {}, m), [a, b, a - b].map((x) => h("td", { class: "d" }, brl(x))))))))), bloco("Para onde vai", "", CT.length ? barrasH(CT.map((x) => x[0]), CT.map((x) => x[1]), brl) : h("p", { class: "fraco" }, "Nenhuma despesa registrada."))),
    L.length ? bloco("Lançamentos", "", L.slice(0, 200).map((x) => h("div", { class: "linha" }, h("span", {}, x.nome || x.descricao, h("small", {}, [dia(x.data), x.nome && x.descricao, x.categoria, x.forma].filter(Boolean).join(" · "))), h("span", { class: "dir" }, h("b", {}, (x.natureza === "Despesa" ? "− " : "") + brl(x.valor)), bi("lixeira", "Apagar lançamento", () => apagarLanc(x), "f")))), L.length > 200 && h("p", { class: "fraco" }, "Mostrando os 200 mais recentes. A planilha traz todos.")) : vazio("financas", "Nenhum lançamento em " + V.ano, "Os pagamentos das empresas aparecem aqui sozinhos. Registre também os gastos do negócio.")];
}
function ajustes({ bloco }) {
  const c = S.cf, pl = lista([{ k: "nome", nome: "Nome", cl: "cresce", ob: 1 }, { k: "valor", nome: "Valor", t: "money" }, { k: "meses", nome: "Meses", t: "number", cl: "mini1", pad: 1 }], c.planos, "Novo plano"), t = campo({ t: "number" }, c.diasTeste), m = campo({ t: "money" }, c.meta || ""), k = campo({}, c.pixChave), n = campo({}, c.pixNome), ci = campo({}, c.pixCidade), pr = campo({ t: "area" }, (c.prontas || PRONTAS).join("\n"));
  const T = { msgConvite: "Convite de acesso", msgTeste: "Durante o teste", msgRenovar: "Renovação", msgVencida: "Acesso vencido", msgVolta: "Quem cancelou", msgInteressado: "Primeiro contato" }, X = Object.fromEntries(Object.keys(T).map((x) => [x, campo({ t: "area" }, c[x])]));
  const ab = h("input", { type: "checkbox", role: "switch", checked: S.aberto !== false, onchange: async () => { ab.disabled = true; if (!await tentar(async () => { await K.abrirCadastro(ab.checked); S.aberto = ab.checked; }, ab.checked ? "Cadastro pelo site aberto." : "Cadastro pelo site fechado.")) ab.checked = !ab.checked; ab.disabled = false; } });
  return h("form", { class: "neg0", onsubmit: (e) => { e.preventDefault(); const { id, ...resto } = c; tentar(() => salvar([{ id: "config", reg: { ...resto, tipo: "config", planos: pl.ler().filter((x) => x.nome).map((x) => ({ nome: x.nome, valor: +x.valor || 0, meses: Math.min(60, Math.max(1, Math.round(+x.meses) || 1)) })), diasTeste: Math.min(365, Math.max(1, Math.round(+t.ler()) || 14)), meta: m.ler(), pixChave: k.ler(), pixNome: n.ler(), pixCidade: ci.ler(), prontas: pr.ler().split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 20), ...Object.fromEntries(Object.entries(X).map(([a, b]) => [a, b.ler() || PADRAO[a]])) } }], null, P), "Ajustes salvos."); } },
    bloco("Cadastro pelo site", "", h("label", { class: "sim" }, ab, h("span", {}, "Aceitar cadastros novos", h("small", {}, "Quem confirma o e-mail começa a usar na hora, com 14 dias grátis. Você muda a validade de cada empresa quando quiser.")))),
    bloco("Planos", "Mudar aqui não altera o valor de quem já assina.", pl.el, h("div", { class: "campos" }, cp("Dias de teste por convite", t), cp("Meta de receita por mês", m))),
    K.cobranca && bloco("Pagamento automático", "As empresas assinam pelo sistema, no Pix ou no cartão, e a cobrança se repete todo mês.", h("div", { class: "faixa" }, bt("Configurar o Asaas", contaAsaas, "", "recibo"))),
    K.cobranca && bloco("Avisos de fim do teste", "Três e-mails automáticos para quem ainda não assinou: até 3 dias antes, no último dia e 3 dias depois.", h("div", { class: "faixa" }, bt("Receber um exemplo", exemploTeste, "", "sino"))),
    bloco("Pix para receber as assinaturas", "", h("p", { class: "fraco" }, `Em branco, usa o Pix de ${cfg.empresa}.`), h("div", { class: "campos" }, cp("Chave Pix", k, 1), cp("Nome de quem recebe", n), cp("Cidade", ci))),
    bloco("Mensagens", "", h("p", { class: "fraco" }, "O sistema troca {empresa}, {responsavel}, {validade}, {plano}, {valor} e {link}."), h("div", { class: "campos" }, Object.keys(T).map((x) => cp(T[x], X[x])))), bloco("Respostas prontas da conversa", "", h("div", { class: "pr0" }, cp("Uma por linha. Elas aparecem no botão do raio, ao lado de onde você escreve.", pr, 1))), h("div", { class: "pe" }, h("button", { class: "bt p" }, "Salvar ajustes")));
}
// Quantas conversas esperam resposta, no nome da aba. Muda sem redesenhar a tela.
const contaC = h("span", {}, "Conversas"); export const contarConversas = () => (contaC.textContent = novas() ? `Conversas (${novas()})` : "Conversas");
export function telaAssinantes(U) {
  contarConversas();
  P = U.desenhar; ir = U.ir; if (!S) { S = { E: [], F: {}, L: [], I: [], cf: { ...PADRAO }, indo: 1 }; ler().then(P, (x) => { console.error(x); S.erro = 1; delete S.indo; P(); }); }
  const { topo, qtd, vazio, abas } = U, A = { v: visao, c: () => telaConversas({ ficha: (id) => (S.E.some((e) => e.id === id) ? abrir(id) : toast("Esta empresa não está mais na lista.")), prontas: () => S.cf.prontas || PRONTAS, avisar: avisarVarias, situacao: (id) => { const e = S.E.find((y) => y.id === id); return e ? `${SIT[sit(e)][0]}, acesso até ${dia(e.validade)}` : ""; } }), e: empresas, i: interessados, d: dinheiro, a: ajustes }, aba = U.aba() || "v", clientes = S.E.filter((e) => e.id !== sess.empresa?.id).length, abertos = S.I.filter((l) => !["Virou cliente", "Não quis"].includes(l.etapa)).length;
  const cab = topo("coroa", ["Assinantes", !S.indo && qtd(clientes)], "Seu negócio com o SYNQ Gestão. Você não vê os dados das empresas.", !DEMO && h("a", { class: "bt", href: "https://console.firebase.google.com/project/galeria-sb-filmes/firestore/databases/-default-/usage", target: "_blank", rel: "noopener noreferrer", title: "O plano grátis permite 50 mil leituras e 20 mil gravações por dia, somando todas as empresas" }, "Uso do banco"), bt("Atualizar", () => tentar(async () => { await ler(); P(); }, "Painel atualizado."), "v", "girar"), !S.indo && !S.erro && bt("Nova empresa", () => nova(), "p", "mais"));
  if (S.indo) return [cab, h("p", { class: "fraco" }, "Carregando…")]; if (S.erro) return [cab, vazio("alerta", "Não consegui carregar", "Confira a internet e tente de novo.", bt("Tentar de novo", () => { S = null; P(); }, "p", "girar"))];
  return [cab, falta && h("p", { class: "alerta" }, "O painel ainda não pode guardar pagamentos e cadastros: falta publicar a regra de segurança nova no Firebase."), h("div", { class: "folhaaba" }, abas("neg", "v", ["v", "Visão geral", "inicio"], ["c", contaC, "suporte"], ["e", `Empresas (${clientes})`, "assinantes"], ["i", `Interessados (${abertos})`, "orcamentos"], ["d", "Dinheiro", "financas"], ["a", "Ajustes", "ajustes"])), A[aba](U)];
}
