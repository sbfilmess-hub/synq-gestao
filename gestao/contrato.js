// Criar e editar contrato: quatro passos curtos, com o resumo sempre à vista.
import { $, h, brl, hoje, dia, dias, norm, soma, somaDias, somaMeses, FORMAS, E, cfg, db, todos, gravar, parcelasDe, totalDe, numeroNovo, fatiar, contratoNovo, salvarReg, eventoDe, ramoDe, servicoDe, servicoDito, jeitoDe, prazoDe, PERFIS, pode, novoId, vencida, fimPlano } from "./nucleo.js?v=40";
import { ligarCep, ic, toast, tentar, bt, fechar, janela, perguntar, campo, cp, lista, erroEm, parado, colarDados, docCerto } from "./ui.js?v=40";
import { camposM, faltam } from "./mensal.js?v=40";
import { avisarData, fonte, verContrato, gerarDoc } from "./fichas.js?v=40";

const CAD = ["telefone", "email", "documento", "nascimento", "instagram", "cep", "logradouro", "numero", "complemento", "bairro", "cidade", "uf"];
const semana = (d) => new Date(d + "T12:00").toLocaleDateString("pt-BR", { weekday: "long" });
const quando = (d) => { if (!/^20\d\d-/.test(d || "")) return ""; const n = dias(hoje(), d); return `${semana(d)}, ${n > 1 ? `faltam ${n} dias` : n === 1 ? "é amanhã" : !n ? "é hoje" : "já passou"}`; };
const somaHoras = (t, n) => { const [a, b] = t.split(":").map(Number), m = (a * 60 + b + Math.round(n * 60)) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
// O último jeito de receber fica lembrado neste aparelho. Só a preferência, nunca dados do cliente.
const PREF = "gestao-pagamento", pref = () => { try { return JSON.parse(localStorage.getItem(PREF)) || {}; } catch { return {}; } };
const MODOS = ["À vista", "Parcelado", "Entrada + parcelas", "Cartão de crédito"];

export function formContrato(item = {}, orc, abreEm = 0) {   // abreEm: já mostra o passo onde está o que falta
  if (!item.id && vencida()) return toast(fimPlano(), "erro");
  const novo = !item.id, F = Object.fromEntries(E.contratos.f.map((f) => [f.k, f])), C = {}, mexeu = new Set(); let cServ, cData, cHora, cFim, cLocal, d, passo = 0, criado = "", outro = !novo;
  const c = (k, p = "") => (C[k] = campo(F[k], (k === "servico" ? servicoDito(item) || null : item[k]) ?? p)), dobra = (t, s, aberto, ...k) => h("details", { class: "dobra1", open: !!aberto }, h("summary", {}, ic("mais"), h("span", {}, t), s && h("small", {}, s)), h("div", {}, k)), marca = (on) => h("input", { type: "checkbox", checked: !!on });
  for (const [k, p] of [["cliente"], ["tipo", cfg.tipos[0]], ["servico", servicoDe(cfg.tipos[0])], ["origem"], ["fechado", hoje()], ["titulo"], ["numero", novo ? numeroNovo() : ""], ["data"], ["hora"], ["fim"], ["entrega"], ["local"], ["galeria"], ["obs"]]) c(k, p);
  C.obs.in.setAttribute("aria-label", "Observações");

  /* 1. cliente */
  const FD = orc?.ficha || {}, soDoc = (v) => String(v || "").toUpperCase().replace(/[^0-9A-Z]/g, ""), de = fonte(item.cliente);
  // Mesmo nome e outro CPF: quem preencheu o formulário não é o cliente que já estava cadastrado.
  const outraPessoa = (x) => !!(novo && x.id && x.documento && FD.documento && soDoc(x.documento) !== soDoc(FD.documento)), deFora = outraPessoa(de);
  const fc = novo ? Object.fromEntries(CAD.map((k) => [k, campo(E.clientes.f.find((f) => f.k === k), FD[k] || (!deFora && de[k]) || (k !== "numero" && orc?.[k]) || "")])) : {};
  ligarCep(fc); let ligado = de.id || "", verDados = false;
  const cartao = h("div", { class: "cl1", role: "status" }), nomes = { telefone: "telefone", email: "e-mail", documento: "CPF/CNPJ" };
  const dados = novo && h("div", { class: "cl2" }, h("div", { class: "campos" }, cp("Telefone", fc.telefone), cp("E-mail", fc.email), cp("CPF/CNPJ", fc.documento), cp("Data de nascimento", fc.nascimento), cp("De onde veio", C.origem, 1)),
    dobra("Endereço e Instagram", "aparecem no contrato", CAD.slice(4).some((k) => fc[k].ler()), h("div", { class: "campos" }, cp("CEP", fc.cep), cp("Cidade", fc.cidade), cp("Rua", fc.logradouro, 1), cp("Número", fc.numero), cp("Complemento", fc.complemento), cp("Bairro", fc.bairro), cp("Estado", fc.uf), cp("Instagram", fc.instagram, 1))));
  const pintaCl = () => {
    const n = C.cliente.ler(), x = fonte(n); if (novo && x.id && x.origem && !C.origem.ler()) C.origem.por(x.origem); if (dados) dados.hidden = !n || (!!x.id && !verDados);
    const val = (k) => (novo ? fc[k].ler() : x[k]), faltam = Object.keys(nomes).filter((k) => !val(k)).map((k) => nomes[k]);
    cartao.replaceChildren(...(!n ? [] : x.id ? [h("i", { class: "av" }, ic("pessoa")), h("div", {}, h("b", {}, x.nome), h("small", {}, [val("telefone"), val("email")].filter(Boolean).join(" · ") || "Cliente já cadastrado"), faltam.length > 0 && h("small", { class: "am" }, `Falta ${faltam.join(", ")}`)), novo && h("button", { type: "button", class: "limpar", onclick: () => { verDados = !verDados; pintaCl(); if (verDados) fc.telefone.in.focus(); } }, verDados ? "Recolher" : faltam.length ? "Completar" : "Ver dados")] : [h("i", { class: "av" }, ic("mais")), h("div", {}, h("b", {}, "Cliente novo"), h("small", {}, novo ? "Será cadastrado junto com o contrato." : "Este nome ainda não está nos seus clientes."))]).filter(Boolean));
    cartao.hidden = !n;
  };
  // Trocou de cliente: os dados do anterior nunca vão parar no cadastro do outro.
  C.cliente.in.addEventListener("change", () => { const x = fonte(C.cliente.ler()); if (novo && (x.id || "") !== ligado) { if (x.id) for (const k in fc) fc[k].por(x[k] || ""); else if (ligado) for (const k in fc) fc[k].por(FD[k] || ""); ligado = x.id || ""; verDados = false; } pintaCl(); resumir(); });
  C.cliente.in.addEventListener("input", () => { pintaCl(); resumir(); });
  const colar = novo && colarDados((x) => { if (x.nome && !C.cliente.ler()) { C.cliente.por(x.nome); C.cliente.in.dispatchEvent(new Event("change")); } for (const k in fc) if (x[k]) fc[k].por(x[k]); if (x.data && !C.data.ler()) { C.data.por(x.data); C.data.in.dispatchEvent(new Event("input", { bubbles: true })); } if (x.local && !C.local.ler()) C.local.por(x.local); verDados = true; pintaCl(); resumir(); });
  const s2 = marca(item.segundo?.nome), S = { nome: campo({}, item.segundo?.nome), documento: campo({ k: "documento" }, item.segundo?.documento), telefone: campo({ t: "tel", k: "telefone" }, item.segundo?.telefone) }, cxS = h("div", { class: "campos" }, cp("Nome", S.nome, 1), cp("CPF", S.documento), cp("Telefone", S.telefone));
  const tw = marca(item.testemunha?.nome), T = { nome: campo({}, item.testemunha?.nome), documento: campo({ k: "documento" }, item.testemunha?.documento) }, cxT = h("div", { class: "campos" }, cp("Nome da testemunha", T.nome), cp("CPF da testemunha", T.documento));
  const N15 = { nome: campo({}, item.aniversariante?.nome), nascimento: campo({ t: "date" }, item.aniversariante?.nascimento) }, cx15 = h("div", { class: "quadroc" }, h("p", { class: "fraco" }, "Em 15 anos, o cliente do contrato é o pai, a mãe ou o responsável."), h("div", { class: "campos" }, cp("Nome da aniversariante", N15.nome), cp("Nascimento da aniversariante", N15.nascimento))), r2 = h("span", {});
  // Cada ramo pergunta o que precisa: o imóvel, a campanha, a função no freelance. O que já foi escrito volta se a pessoa trocar o tipo.
  const X = { ...item.extra }, cxR = h("div", { class: "campos" }), camposR = {}; let ramoR = "";
  function pintaRamo() {
    const t = C.tipo.ler(), j = jeitoDe(t), nome = (c, n) => { const s = c.firstElementChild; if (s) s.textContent = n; }; if (!cData) return; nome(cData, j.data); nome(cLocal, j.local || "Local");
    for (const c of [cHora, cFim, cLocal]) c.hidden = !j.hora; if (novo && !mexeu.has("servico")) C.servico.por(servicoDe(t)); if (ramoR === ramoDe(t)) return; ramoR = ramoDe(t); for (const k in camposR) { X[k] = camposR[k].ler(); delete camposR[k]; }
    cxR.replaceChildren(...j.campos.map(([k, n, ex]) => { const c = (camposR[k] = campo({ dica: "Ex.: " + ex }, X[k] || "")); c.in.maxLength = 300; return cp(n, c); })); if (cxR.children.length % 2) cxR.lastChild.classList.add("tudo"); cxR.hidden = !j.campos.length;
    const D = (j.prazo || 120) < 60 ? [3, 5, 10, 20, 30] : [30, 60, 90, 120, 180]; prazos.replaceChildren(...D.map(btPrazo)); if (d) sugerir();
  }
  const extraDe = () => { const L = jeitoDe(C.tipo.ler()).campos.map(([k]) => [k, camposR[k]?.ler()]).filter(([, v]) => v); return jeitoDe(C.tipo.ler()).campos.length ? Object.fromEntries(L) : null; };
  const pessoas = () => { const e = eventoDe(C.tipo.ler()); cx15.hidden = e !== "15anos"; cxS.hidden = !s2.checked; cxT.hidden = !tw.checked; r2.textContent = { casamento: "Incluir o par do casal", "15anos": "Incluir outro responsável" }[e] || "Incluir outro contratante"; pintaRamo(); };
  for (const x of [s2, tw]) x.addEventListener("change", () => { pessoas(); if (x.checked) (x === s2 ? S : T).nome.in.focus(); });

  /* 2. trabalho */
  const dica = h("small", { class: "dica1", role: "status" }), prazo = () => Number(db.produtos.find((p) => itens.ler().some((i) => i.nome === p.nome) && Number(p.prazo))?.prazo) || prazoDe(C.tipo.ler());
  // Entrega e término são calculados até a pessoa escrever os próprios.
  const sugerir = () => { const t = C.data.ler(), p = db.produtos.find((x) => itens.ler().some((i) => i.nome === x.nome) && parseFloat(x.horas) > 0); if (novo) { if (!mexeu.has("entrega")) C.entrega.por(/^20\d\d-/.test(t) ? somaDias(t, prazo()) : ""); if (!mexeu.has("fim") && C.hora.ler() && p) C.fim.por(somaHoras(C.hora.ler(), parseFloat(p.horas))); } dica.textContent = quando(t); };
  for (const k of ["entrega", "fim", "tipo", "titulo", "servico"]) C[k].in.addEventListener("input", () => mexeu.add(k));
  for (const k of ["data", "hora"]) for (const e of ["input", "change"]) C[k].in.addEventListener(e, () => { sugerir(); resumir(); });
  const btPrazo = (n) => h("button", { type: "button", onclick: () => { const t = C.data.ler(); if (!t) return toast("Escolha primeiro a data do trabalho."); mexeu.add("entrega"); C.entrega.por(somaDias(t, n)); resumir(); } }, `${n} dias`), prazos = h("div", { class: "atalhos" });
  const datas = novo && lista([{ k: "titulo", nome: "O que é", cl: "cresce", dica: "Ensaio, segundo dia" }, { k: "data", nome: "Data", t: "date" }, { k: "hora", nome: "Hora", t: "time" }], [], "Adicionar data");

  /* 3. valores */
  const ini = item.itens?.length ? item.itens : item.produto || item.total ? [{ nome: item.produto || item.titulo || item.tipo || "Projeto", valor: item.total || 0 }] : [];
  const itens = lista([{ k: "nome", nome: "Produto ou serviço", t: "produto", cl: "cresce", ao: (t, l) => { const p = db.produtos.find((x) => x.nome === t); if (p && !l.C[1].ler()) { l.C[1].por(p.preco); usou(p); } } }, { k: "valor", nome: "Valor", t: "money" }], ini, "Adicionar outro item", () => { contas(1); pintaProd(); });
  const usou = (p) => { if (p.modalidade && !mexeu.has("tipo") && novo && !orc) { C.tipo.por(p.modalidade); pessoas(); } sugerir(); };
  const prods = h("div", { class: "prods1", role: "group", "aria-label": "Seus produtos" }); let todosP = false;
  const pintaProd = () => {
    const tem = new Set(itens.ler().map((x) => x.nome)), t = C.tipo.ler(), L = [...db.produtos].sort((a, b) => (b.modalidade === t) - (a.modalidade === t)), do1 = L.filter((p) => p.modalidade === t || tem.has(p.nome)), V = todosP || !do1.length ? L : do1, foco = prods.contains(document.activeElement) && document.activeElement.dataset.p;
    prods.replaceChildren(...V.map((p) => h("button", { type: "button", "data-p": p.id, "aria-pressed": String(tem.has(p.nome)), onclick: () => { if (tem.has(p.nome)) itens.tirar((x) => x.nome === p.nome); else { itens.tirar((x) => !x.nome && !x.valor); itens.add({ nome: p.nome, valor: p.preco }); usou(p); } contas(1); pintaProd(); } }, h("i", {}, ic(tem.has(p.nome) ? "ok" : "mais")), h("span", {}, h("b", {}, p.nome), h("small", {}, [p.horas && `${parseFloat(p.horas) || p.horas} horas`, p.prazo && `entrega em ${p.prazo} dias`].filter(Boolean).join(" · "))), h("strong", {}, brl(p.preco)))), ...(V.length < L.length ? [h("button", { type: "button", class: "todos1", onclick: () => { todosP = true; pintaProd(); } }, `Ver todos os ${L.length} produtos`)] : []));
    if (foco) [...prods.children].find((x) => x.dataset.p === foco)?.focus();
  };
  const vendas = lista([{ k: "nome", nome: "Item vendido", cl: "cresce" }, { k: "valor", nome: "Valor", t: "money" }], item.vendas, "Adicionar venda", () => contas(1)), despesas = novo && lista([{ k: "nome", nome: "Despesa", cl: "cresce" }, { k: "valor", nome: "Valor", t: "money" }, { k: "data", nome: "Vencimento", t: "date" }], [], "Adicionar despesa");
  const desc = campo({ t: "money" }, item.desconto || ""); desc.in.addEventListener("input", () => contas(1));
  const base = () => soma(itens.ler()) + soma(vendas.ler()), pct = h("div", { class: "atalhos" }, [0, 5, 10, 15].map((n) => h("button", { type: "button", onclick: () => { desc.por(n ? Math.round(base() * n) / 100 : ""); contas(1); } }, n ? `${n}%` : "Sem desconto")));
  const tot = h("div", { class: "total" }), total = () => totalDe({ itens: itens.ler(), desconto: desc.ler(), vendas: vendas.ler() });

  // Pagamento: só no contrato novo. Depois, as parcelas são editadas na ficha.
  const P0 = pref(), modo = campo({ t: "bot", nome: "Como o cliente vai pagar", op: MODOS }, MODOS.includes(P0.modo) ? P0.modo : MODOS[0]), qtd = campo({ t: "number" }, P0.n > 1 ? P0.n : 3), forma = campo({ t: "sel", op: FORMAS }, P0.forma || FORMAS[0]), prim = campo({ t: "date" }, hoje()), ent = campo({ t: "money" }), entF = campo({ t: "sel", op: FORMAS }, P0.entF || FORMAS[0]), pagaJa = marca(false), confere = h("p", { class: "confere", role: "status" }); let pe0 = P0.pct || 30, primMexeu = false; qtd.in.min = 1; qtd.in.max = 120;
  const parc = novo && lista([{ k: "descricao", nome: "Parcela", cl: "cresce" }, { k: "vencimento", nome: "Vencimento", t: "date" }, { k: "valor", nome: "Valor", t: "money" }, { k: "forma", nome: "Forma", t: "sel", op: FORMAS }, { k: "paga", nome: "Já paga?", t: "sel", op: ["Não", "Sim"], cl: "mini1" }], [], "Adicionar parcela", () => contas());
  const rolP = h("div", { class: "rolp" }), edP = novo && h("div", { hidden: true }, parc.el), btP = h("button", { type: "button", class: "limpar", onclick: () => { edP.hidden = !edP.hidden; rolP.hidden = !edP.hidden; btP.textContent = edP.hidden ? "Ajustar uma a uma" : "Pronto"; contas(); } }, "Ajustar uma a uma");
  const nEnt = h("div", { class: "atalhos" }, [10, 20, 30, 50].map((n) => h("button", { type: "button", "data-n": n, onclick: () => { pe0 = n; contas(1); } }, `${n}%`))), nQtd = h("div", { class: "atalhos" }), rotP = h("span", {}, "Primeiro vencimento");
  const cQ = h("div", { class: "cp" }, h("span", {}, "Quantas parcelas"), qtd.el, nQtd), cE = h("div", { class: "cp" }, h("span", {}, "Valor da entrada"), ent.el, nEnt), cEF = cp("Forma da entrada", entF), cJa = h("label", { class: "marca1 tudo" }, pagaJa, "A entrada já foi paga"), cF = cp("Forma de pagamento", forma), cP = h("label", { class: "cp" }, rotP, prim.el);
  qtd.in.setAttribute("aria-label", "Quantas parcelas"); ent.in.setAttribute("aria-label", "Valor da entrada");
  // Quantas parcelas mensais cabem até a véspera do evento.
  const ateEvento = () => { const t = C.data.ler(), p = prim.ler(); if (!t || !p) return 0; let n = 0; while (n < 60 && somaMeses(p, n) < t) n++; return n; };
  const pintaQ = (n = Math.max(1, +qtd.ler() || 1), ev = ateEvento()) => nQtd.replaceChildren(...[2, 3, 5, 10, 12].map((k) => h("button", { type: "button", "aria-pressed": String(k === n), onclick: () => { qtd.por(k); contas(1); } }, `${k}x`)), ...(ev > 1 ? [h("button", { type: "button", "aria-pressed": String(ev === n), onclick: () => { qtd.por(ev); contas(1); } }, `Até o ${jeitoDe(C.tipo.ler()).ev}, ${ev}x`)] : []));
  const refaz = () => {
    const m = modo.ler(), t = total(), L = [], comE = m === "Entrada + parcelas", vista = m === "À vista", cartaoC = m === "Cartão de crédito";
    if (!primMexeu) prim.por(comE ? somaMeses(hoje(), 1) : hoje()); if (comE && pe0) ent.por(Math.round(t * pe0) / 100);
    const n = Math.max(1, Math.min(120, +qtd.ler() || 1)), ev = ateEvento(); cQ.hidden = vista || cartaoC; cE.hidden = cEF.hidden = cJa.hidden = !comE; cF.hidden = cartaoC; rotP.textContent = vista ? "Vencimento" : cartaoC ? "Quando o dinheiro entra" : "Primeiro vencimento";
    for (const b of nEnt.children) b.setAttribute("aria-pressed", String(+b.dataset.n === pe0)); pintaQ(n, ev);
    const e = comE ? Math.min(ent.ler(), t) : 0; if (e) L.push({ descricao: "Entrada", vencimento: hoje(), valor: e, forma: entF.ler(), paga: pagaJa.checked ? "Sim" : "Não" });
    L.push(...fatiar(Math.round((t - e) * 100) / 100, vista || cartaoC ? 1 : n, prim.ler() || hoje()).map((p) => ({ ...p, forma: cartaoC ? "Cartão de crédito" : forma.ler(), paga: "Não" }))); parc.limpar(); L.forEach((p) => parc.add(p));
  };
  const resumoP = () => { const L = parc.ler().filter((p) => p.valor), e = L.find((p) => p.descricao === "Entrada"), R = L.filter((p) => p !== e), iguais = R.length > 1 && Math.abs(R[0].valor - R.at(-1).valor) < 1; return [e && `Entrada de ${brl(e.valor)}`, R.length === 1 ? `${e ? "mais " : ""}${brl(R[0].valor)} em ${dia(R[0].vencimento)}` : R.length ? `${e ? "mais " : ""}${R.length}x ${iguais ? "de " + brl(R[0].valor) : "que somam " + brl(soma(R))}` : ""].filter(Boolean).join(", "); };
  // Mensal: o total dos itens é o valor de cada mês, e as parcelas são criadas sozinhas.
  const temM = novo && pode("mensal"), jeitoM = campo({ t: "bot", nome: "Tipo de contrato", op: ["Projeto", "Mensal"] }), eM = () => (novo ? temM && jeitoM.ler() === "Mensal" : !!item.mensal), M1 = temM && camposM({ valor: total, data: () => (jeitoDe(C.tipo.ler()).hora ? "" : C.data.ler()), mudou: () => resumir() });
  jeitoM.in.addEventListener("change", () => { mexeu.add("mensal"); contas(1); });
  function contas(re) {
    if (temM && !mexeu.has("mensal")) jeitoM.por(jeitoDe(C.tipo.ler()).mensal ? "Mensal" : "Projeto");
    const t = total(), mm = novo && eM(); tot.replaceChildren(h("span", {}, mm ? "Valor por mês" : "Total do contrato"), h("b", {}, brl(t))); if (temM) { M1.el.hidden = !mm; cxPag.hidden = mm; dbVen.hidden = mm; if (mm) { M1.pinta(); confere.className = "confere ok"; return resumir(); } }
    if (novo) {
      if (re) refaz(); const L = parc.ler(), s = soma(L), dif = Math.round((t - s) * 100) / 100, ok = !dif;
      rolP.replaceChildren(...L.filter((p) => p.valor).map((p) => h("div", {}, h("span", {}, p.descricao), h("span", {}, dia(p.vencimento)), h("small", {}, p.paga === "Sim" ? "Paga" : p.forma), h("b", {}, brl(p.valor)))));
      confere.className = "confere " + (ok ? "ok" : "mal"); confere.replaceChildren(ok ? (t ? `As parcelas somam ${brl(s)}, igual ao total.` : "Escolha um produto ou escreva o valor para calcular as parcelas.") : `As parcelas somam ${brl(s)}, e o total é ${brl(t)}. `, !ok && L.length ? h("button", { type: "button", class: "limpar", onclick: () => { const N = parc.ler(), u = N.at(-1); u.valor = Math.round((u.valor + dif) * 100) / 100; if (u.valor < 0) return toast("A diferença é maior que a última parcela. Ajuste as outras primeiro."); parc.limpar(); N.forEach((p) => parc.add(p)); contas(); } }, "Acertar na última parcela") : "");
    }
    resumir();
  }
  prim.in.addEventListener("input", () => (primMexeu = true)); ent.in.addEventListener("input", () => (pe0 = 0));
  for (const x of [modo, qtd, forma, prim, ent, entF]) x.in.addEventListener("input", () => contas(1)); pagaJa.addEventListener("change", () => contas(1));

  /* 4. revisar */
  const doc = marca(true), falta = h("div", { class: "falta1" }), rev = h("div", { class: "rev1" });
  const irCampo = (p, x) => { ir(p); if (p === 0 && x !== C.cliente) { verDados = true; pintaCl(); } const a = x?.in; if (!a) return; const g = a.closest("details"); if (g) g.open = true; a.focus({ preventScroll: true }); a.scrollIntoView({ block: "center", behavior: parado() ? "auto" : "smooth" }); };
  const pendencias = () => { const x = fonte(C.cliente.ler()), v = (k) => (novo ? fc[k].ler() : x[k]); return [!C.cliente.ler() && ["Cliente", 0, C.cliente], ...(novo ? [!v("documento") && ["CPF/CNPJ do cliente", 0, fc.documento], !v("telefone") && ["Telefone do cliente", 0, fc.telefone], !v("logradouro") && ["Endereço do cliente", 0, fc.cep]] : []), eventoDe(C.tipo.ler()) === "15anos" && !N15.nome.ler() && ["Nome da aniversariante", 0, N15.nome], !C.data.ler() && [jeitoDe(C.tipo.ler()).data, 1, C.data], ...(jeitoDe(C.tipo.ler()).hora ? [!C.hora.ler() && ["Horário", 1, C.hora], !C.local.ler() && [jeitoDe(C.tipo.ler()).local, 1, C.local]] : []), !total() && ["Produto e valor", 2, null]].filter(Boolean); };
  const linhasI = () => itens.ler().filter((x) => x.nome || x.valor);
  const bloco1 = (p, t, a, b) => h("button", { type: "button", onclick: () => ir(p) }, h("small", {}, t), h("b", {}, a || "Não informado"), b && h("span", {}, b), h("em", {}, "Alterar"));
  const lado = h("aside", { class: "resumo1", "aria-label": "Resumo do contrato" });
  function resumir() {
    if (!d) return; const n = C.cliente.ler(), t = total(), I = linhasI(), dt = C.data.ler(), M = pendencias(), hor = [C.hora.ler(), C.fim.ler()].filter(Boolean).join(" às "), pg = !novo ? "" : eM() ? M1.resumo() : resumoP();
    lado.replaceChildren(...[h("p", { class: "tt1" }, h("small", {}, C.tipo.ler()), h("b", {}, n || "Escolha o cliente")), h("p", {}, ic("agenda"), h("span", {}, dt ? [dia(dt), hor && ` · ${hor}`, h("small", {}, quando(dt))] : h("em", {}, "Sem data"))), C.local.ler() && h("p", {}, ic("entrega"), h("span", {}, C.local.ler())), I.length > 0 && h("ul", {}, I.map((x) => h("li", {}, h("span", {}, x.nome || "Item"), h("b", {}, brl(x.valor)))), desc.ler() > 0 && h("li", {}, h("span", {}, "Desconto"), h("b", {}, "− " + brl(desc.ler())))), h("p", { class: "soma1" }, h("span", {}, novo && eM() ? "Por mês" : "Total"), h("strong", {}, brl(t))), t > 0 && pg && h("small", {}, pg), novo && n && passo < 3 && h("button", { type: "button", class: "limpar", onclick: criarJa }, "Criar agora")].filter(Boolean));
    totM.replaceChildren(h("small", {}, novo && eM() ? "Por mês" : "Total"), h("b", {}, brl(t)));
    rev.replaceChildren(bloco1(0, "Cliente", n, [novo ? fc.telefone.ler() : fonte(n).telefone, s2.checked && S.nome.ler() && `com ${S.nome.ler()}`].filter(Boolean).join(" · ")), bloco1(1, C.tipo.ler(), dt && `${dia(dt)}${hor ? " · " + hor : ""}`, C.local.ler()), bloco1(2, "Valor", brl(t), pg || I.map((x) => x.nome).join(", ")));
    falta.replaceChildren(...(M.length ? [h("p", {}, "Ainda falta para o contrato ficar completo. Você pode criar agora e preencher depois."), h("div", { class: "atalhos" }, M.map(([r, p, x]) => h("button", { type: "button", onclick: () => irCampo(p, x) }, ic("mais"), r)))] : [h("p", { class: "ok1" }, ic("ok"), "Tudo preenchido. É só criar.")]));
    const feito = [!!n, !!dt, t > 0, false]; nav.forEach((b, i) => { b.classList.toggle("ok", feito[i] && i !== passo); $("i", b).replaceChildren(feito[i] && i !== passo ? ic("ok") : String(i + 1)); });
  }

  /* montagem */
  const pas = (t, s, ...k) => h("section", { "aria-label": t }, h("header", {}, h("h3", { tabindex: -1 }, t), s && h("p", { class: "fraco" }, s)), k);
  cServ = cp("O contrato é de", C.servico, 1); cServ.hidden = (cfg.perfil || "ambos") !== "ambos" && C.servico.ler() === PERFIS[cfg.perfil]; cData = cp("Data do trabalho", C.data, 1); cHora = cp("Início", C.hora); cFim = cp("Término", C.fim); cLocal = cp("Local", C.local, 1); C.data.in.after(dica, avisarData(C.data, item));
  const cxPag = h("div", { class: "pag1" }, h("h4", {}, "Como o cliente vai pagar?"), modo.el, h("div", { class: "campos" }, cE, cEF, cJa, cQ, cF, cP), h("div", { class: "bt0" }, h("h4", {}, "Parcelas"), btP), rolP, edP, confere), dbVen = dobra("Vendas extras", "somam no total", item.vendas?.length, vendas.el);
  const Q = [
    pas("Quem está contratando?", novo ? "Escolha um cliente ou escreva um nome novo." : "", h("div", { class: "campos" }, cp("Cliente", C.cliente, 1)), cartao, dados, colar?.el, h("div", { class: "campos sep1" }, cp("Tipo de trabalho", C.tipo, 1)), cx15, h("label", { class: "marca1" }, s2, r2), cxS),
    pas("Quando e como?", "O dia entra sozinho na agenda e na produção.", h("div", { class: "campos" }, cData, cHora, cFim, cLocal, h("div", { class: "cp tudo" }, h("span", {}, "Data de entrega"), (C.entrega.in.setAttribute("aria-label", "Data de entrega"), C.entrega.el), prazos), cServ), cxR, datas && dobra("Outras datas", "ensaio, segundo dia", 0, datas.el)),
    pas(novo ? "Valores e pagamento" : "Valores", novo && db.produtos.length ? "Toque no que foi vendido. As parcelas são calculadas sozinhas." : "", temM && h("div", { class: "campos" }, cp("Tipo de contrato", jeitoM, 1)), ...(item.mensal ? [h("p", { class: "txt" }, "Este contrato é mensal. O valor, a pausa e o encerramento ficam na página do contrato.")] : [db.produtos.length > 0 && prods, h("div", { class: "itens1" }, itens.el), h("div", { class: "campos" }, h("div", { class: "cp" }, h("span", {}, "Desconto"), (desc.in.setAttribute("aria-label", "Desconto"), desc.el), pct)), tot]),
      novo && cxPag, temM && M1.el, !novo && !item.mensal && h("p", { class: "fraco" }, "As parcelas são alteradas na ficha do contrato."),
      dbVen, despesas && dobra("Despesas deste contrato", "entram nas contas a pagar", 0, despesas.el)),
    pas(novo ? "Confira e crie" : "Outros detalhes", "", rev, falta, novo && h("label", { class: "marca1 destaque1" }, doc, h("span", {}, "Já preparar o documento para assinatura", h("small", {}, "Você revisa o texto antes de enviar ao cliente."))), h("div", { class: "campos" }, cp("Observações", C.obs, 1)),
      dobra(novo ? "Título, número e testemunha" : "Título, número, origem e testemunha", "", !novo, h("div", { class: "campos" }, cp("Título na agenda", C.titulo, 1), cp("Número do contrato", C.numero), cp("Fechado em", C.fechado), !novo && cp("De onde veio o cliente", C.origem, 1), cp("Galeria", C.galeria, 1)), h("label", { class: "marca1" }, tw, "Incluir testemunha"), cxT)),
  ];
  const nav = ["Cliente", "Trabalho", novo ? "Pagamento" : "Valores", novo ? "Revisar" : "Detalhes"].map((t, i) => h("button", { type: "button", onclick: () => ir(i) }, h("i", {}, String(i + 1)), h("span", {}, t))), corpo = h("div", { class: "corpo1" }, Q), totM = h("p", { class: "totm" }), volta = bt("Voltar", () => ir(passo - 1), "vai"), vai = h("button", { class: "bt p", "data-ok": true });
  const anoCerto = (v) => !v || /^20\d\d-/.test(v);
  // Confere só o que foi preenchido. O que falta pode ficar para depois.
  function certo(ate) {
    const no = (p, x, m) => { irCampo(p, x); erroEm(x, m); return false; }, mail = novo && fc.email.ler(), t = C.data.ler(), en = C.entrega.ler();
    if (ate >= 0) {
      if (outraPessoa(fonte(C.cliente.ler()))) return no(0, C.cliente, "Já existe um cliente com este nome e outro CPF. Se for outra pessoa, acrescente algo ao nome, como a cidade. Se for a mesma, corrija o CPF na ficha dela.");
      if (novo && fc.documento.ler() && !docCerto(fc.documento.ler())) return no(0, fc.documento, "Este CPF ou CNPJ não é válido. Confira os números.");
      if (mail && !/^\S+@\S+\.\S+$/.test(mail)) return no(0, fc.email, "Este e-mail não parece completo.");
      if (s2.checked && !S.nome.ler()) return no(0, S.nome, "Escreva o nome ou desmarque a opção.");
      if (s2.checked && S.documento.ler() && !docCerto(S.documento.ler())) return no(0, S.documento, "Este CPF não é válido. Confira os números.");
    }
    if (ate >= 1) {
      if (!anoCerto(t)) return no(1, C.data, "Confira o ano da data.");
      if (!anoCerto(en) || (t && en && en < t)) return no(1, C.entrega, "A entrega precisa ser depois do trabalho.");
    }
    if (ate >= 2 && novo && eM()) { const x = !total() ? [null, "Escreva o valor de cada mês."] : M1.certo(); if (x) { ir(2); if (!x[0]) { toast(x[1]); return false; } return no(2, x[0], x[1]); } }
    if (ate >= 2 && desc.ler() > base()) return no(2, desc, "O desconto é maior que o valor do contrato.");
    return true;
  }
  function ir(n) {
    if (n > 0 && novo && !C.cliente.ler()) { passo = 0; mostra(); return erroEm(C.cliente, "Escolha ou escreva o nome do cliente."); }
    const antes = passo; passo = Math.max(0, Math.min(3, n)); if (antes === passo) return; mostra(); if (passo === 2) { pintaProd(); if (novo) pintaQ(); } corpo.scrollTop = 0; if (innerWidth < 900) d.scrollTop = 0;
    if (!parado()) Q[passo].animate([{ opacity: 0, transform: `translateX(${passo > antes ? 18 : -18}px)` }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,.8,.2,1)" });
    $("h3", Q[passo]).focus({ preventScroll: true });
  }
  function mostra() { Q.forEach((q, i) => (q.hidden = i !== passo)); nav.forEach((b, i) => (i === passo ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"))); volta.hidden = !passo || !novo; vai.textContent = !novo ? "Salvar alterações" : passo < 3 ? "Continuar" : "Criar contrato"; resumir(); }
  const grava = () => {
    const r = { ...item, ...Object.fromEntries(Object.entries(C).map(([k, x]) => [k, x.ler()])), itens: linhasI(), desconto: desc.ler(), vendas: vendas.ler().filter((x) => x.nome || x.valor), aniversariante: eventoDe(C.tipo.ler()) === "15anos" && N15.nome.ler() ? { nome: N15.nome.ler(), nascimento: N15.nascimento.ler() } : item.aniversariante || null, segundo: s2.checked && S.nome.ler() ? { nome: S.nome.ler(), documento: S.documento.ler(), telefone: S.telefone.ler() } : null, extra: extraDe(), testemunha: tw.checked ? { nome: T.nome.ler(), documento: T.documento.ler() } : null };
    r.total = totalDe(r); if (novo && eM()) { r.id = novoId(); r.vendas = []; r.mensal = M1.ler(); if (!jeitoDe(r.tipo).hora && !r.data) { r.data = r.mensal.inicio; r.entrega ||= somaDias(r.data, prazo()); } } r.produto = r.itens.map((x) => x.nome).filter(Boolean).join(", "); r.titulo ||= `${r.tipo} ${r.cliente}`;
    if (!novo) return salvarReg("contratos", r, item);
    const L = contratoNovo(r, { orc, ficha: Object.fromEntries(Object.entries(fc).map(([k, x]) => [k, x.ler()])), datas: datas.ler(), despesas: despesas.ler(), parcelas: r.mensal ? faltam(r) : parc.ler().filter((p) => p.valor).map(({ paga, ...p }) => ({ ...p, pago: paga === "Sim" ? (p.vencimento < hoje() ? p.vencimento : hoje()) : "" })) });
    return gravar(L).then((x) => { criado = L[0].reg.id; try { localStorage.setItem(PREF, JSON.stringify({ modo: modo.ler(), n: +qtd.ler() || 1, forma: forma.ler(), entF: entF.ler(), pct: pe0 })); } catch {} return x; });
  };
  async function criarJa() {
    const n = C.numero.ler(); if (!C.cliente.ler()) { passo = 0; mostra(); return erroEm(C.cliente, "Escolha ou escreva o nome do cliente."); }
    const noNumero = (m) => { irCampo(3, C.numero); return erroEm(C.numero, m); };
    if (!n) return noNumero("Escreva o número do contrato."); if (todos("contratos").some((x) => x.numero === n && x.id !== item.id)) return noNumero("Já existe um contrato com esse número.");
    if (!certo(3)) return;
    if (novo && confere.classList.contains("mal")) { ir(2); confere.scrollIntoView({ block: "center" }); return toast("Acerte as parcelas: a soma não bate com o total."); }
    if (novo && !eM() && parc.ler().some((p) => p.valor && (!p.vencimento || !anoCerto(p.vencimento)))) { ir(2); return toast("Confira o vencimento das parcelas."); }
    if (novo && !total() && !await perguntar("Criar contrato sem valor?", "Sem valor, ele não entra no financeiro. Se for esquecimento, volte e escolha o produto.", "Criar sem valor")) return;
    if (vai.disabled) return; vai.disabled = true; const r = await tentar(grava, novo ? "Contrato criado, com parcelas, agenda e produção." : "Contrato salvo."); vai.disabled = false; if (!r) return;
    fechar(d);
    if (!novo) {   // o valor mudou e as parcelas não acompanharam: avisa na hora e leva até elas
      const ct = db.contratos.find((x) => x.id === item.id);
      if (ct && ct.total !== item.total && Math.round((ct.total - soma(parcelasDe(ct))) * 100)) { if (!document.querySelector("dialog.ficha0[open]")) verContrato(ct.id); toast("Contrato salvo. O total mudou: acerte as parcelas."); }
      return;
    }
    if (!criado) return; verContrato(criado); if (doc.checked) { const ct = db.contratos.find((x) => x.id === criado); if (ct) gerarDoc(ct, "contrato"); }
  }
  C.tipo.in.addEventListener("input", () => { pessoas(); pintaProd(); resumir(); });
  if (!db.produtos.length && !ini.length) itens.add();
  const f = h("form", { class: "ctf", novalidate: true, onsubmit: (e) => { e.preventDefault(); if (!certo(passo)) return; novo && passo < 3 ? ir(passo + 1) : criarJa(); } }, h("nav", { class: "passosc", "aria-label": "Passos do contrato" }, nav), corpo, lado, h("div", { class: "pe fixo" }, totM, volta, vai));
  f.addEventListener("input", () => resumir());
  // Toque em produto ou atalho também conta como alteração: fechar sem salvar pergunta antes.
  f.addEventListener("click", (e) => { if (e.target.closest(".prods1 button,.atalhos button")) f.dispatchEvent(new Event("input", { bubbles: true })); });
  Q.forEach((q, i) => (q.hidden = i > 0)); d = janela(novo ? "Novo contrato" : "Editar contrato", f); d.classList.add("ct0"); pessoas(); pintaCl(); sugerir(); contas(1); pintaProd(); mostra();
  if (abreEm) { ir(abreEm); [...Q[abreEm].querySelectorAll("input:not([type=radio],[type=checkbox])")].find((x) => !x.value && x.getClientRects().length)?.focus(); }
  return d;
}
