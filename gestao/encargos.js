// Multa, juros e adicional das cobranças, e por onde o cliente paga. A empresa define a regra geral e pode mudar em cada parcela.
// O valor da parcela nunca muda: os acréscimos são calculados na hora de cobrar e entram no financeiro como uma receita à parte.
import { h, brl, cfg, pode, dias, dia, hoje, db, salvarReg, salvarCfg } from "./nucleo.js?v=41";
import { bt, campo, cp, tentar, toast, cart, ic } from "./ui.js?v=41";
const SV = ["infinitepay", "mercadopago", "asaas"];
export const temCob = () => SV.some(pode);   // há algum serviço que esta empresa pode ligar
export const nomeCob = () => (temCob() ? "Recebimento automático" : "Regras de cobrança");
export const cobLigada = () => SV.includes(cfg.cobServ);   // há conta conectada, mesmo que o serviço tenha voltado para teste
export const cobAtiva = () => cobLigada() && pode(cfg.cobServ);
export const meioDe = (p) => (cobAtiva() && (p?.cobMeio || cfg.cobMeio) !== "pix" ? "conta" : "pix");
const c2 = (v) => Math.round((Number(v) || 0) * 100) / 100, num = (v, max) => Math.min(max, Math.max(0, Number(v) || 0));
export const NADA = { multa: 0, juros: 0, carencia: 0, extra: 0, extraTipo: "R$", extraQuando: "sempre", extraNome: "" };
export const regraDe = (p) => ({ ...NADA, ...(p?.enc || cfg.cobEnc || {}) });
export function contas(p, em = hoje(), meio = meioDe(p), R = regraDe(p)) {
  const v = c2(p.valor), at = p.vencimento ? dias(p.vencimento, em) : 0, tarde = at > num(R.carencia, 90), x = { valor: v, atraso: Math.max(0, at), multa: tarde ? c2(v * num(R.multa, 20) / 100) : 0, juros: tarde ? c2(v * num(R.juros, 20) / 100 / 30 * at) : 0, extra: R.extraQuando === "conta" && meio !== "conta" ? 0 : R.extraTipo === "%" ? c2(v * num(R.extra, 50) / 100) : num(c2(R.extra), v), nome: R.extraNome || "Adicional" };
  // O que sobrou de um atraso anterior, quando a parcela foi adiada sem perdoar os acréscimos. "Sem acréscimo" também tira.
  x.antes = p.enc && !(+p.enc.multa || +p.enc.juros || +p.enc.extra) ? 0 : num(c2(p.acresc), v);
  if (p.natureza === "Despesa") x.antes = x.multa = x.juros = x.extra = 0; x.mais = Math.min(v, c2(x.antes + x.multa + x.juros + x.extra)); x.total = c2(v + x.mais); return x;
}
export const partes = (c) => [["Atraso anterior", c.antes], ["Multa", c.multa], [`Juros de ${c.atraso} ${c.atraso === 1 ? "dia" : "dias"}`, c.juros], [c.nome, c.extra]].filter(([, v]) => v > 0);
export const resumoC = (c) => partes(c).map(([n, v]) => `${n.toLowerCase()} ${brl(v)}`).join(", ").replace(/, ([^,]*)$/, " e $1");
export const quadroC = (p, c = contas(p)) => c.mais > 0 && h("div", { class: "enc-q" }, [["Parcela", c.valor], ...partes(c)].map(([n, v]) => h("p", {}, h("span", {}, n), h("b", {}, brl(v)))));

/* ---------- link ainda serve? ---------- */
// Vale: tem exatamente o valor de hoje. Serve: foi calculado depois do vencimento, há até 7 dias, e o cliente pode usar sem o link mudar todo dia.
export const linkVale = (p) => !!(p.cobUrl && !p.pago && meioDe(p) === "conta" && p.cobServ === cfg.cobServ && p.cobValor === contas(p).total);
export const linkServe = (p) => linkVale(p) || !!(p.cobUrl && !p.pago && p.cobDia && meioDe(p) === "conta" && p.cobServ === cfg.cobServ && p.cobValor === contas(p, p.cobDia).total && dias(p.vencimento, p.cobDia) > num(regraDe(p).carencia, 90) && dias(p.cobDia, hoje()) <= 7);

/* ---------- formulário, o mesmo na regra geral e em cada parcela ---------- */
export function formEnc(R, base = 1000, conta = cobAtiva()) {
  const C = { multa: campo({ t: "money" }, R.multa), juros: campo({ t: "money" }, R.juros), carencia: campo({ t: "number" }, String(R.carencia || 0)), extra: campo({ t: "money" }, R.extra), extraTipo: campo({ t: "sel", op: ["Reais", "Porcentagem"] }, R.extraTipo === "%" ? "Porcentagem" : "Reais"), extraNome: campo({ t: "text", dica: "Ex.: Taxa de deslocamento" }, R.extraNome), extraQuando: campo({ t: "sel", op: ["Em toda cobrança", "Apenas na conta de recebimento"] }, R.extraQuando === "conta" ? "Apenas na conta de recebimento" : "Em toda cobrança") };
  const ler = () => ({ multa: num(C.multa.ler(), 20), juros: num(C.juros.ler(), 20), carencia: Math.round(num(C.carencia.ler(), 90)), extra: num(C.extra.ler(), C.extraTipo.ler() === "Porcentagem" ? 50 : 1e6), extraTipo: C.extraTipo.ler() === "Porcentagem" ? "%" : "R$", extraNome: C.extraNome.ler().slice(0, 40), extraQuando: C.extraQuando.ler().startsWith("Apenas") ? "conta" : "sempre" });
  const ex = h("p", { class: "enc-e", role: "status" }), av = h("p", { class: "alerta calmo" }), pinta = () => { const r = ler(), c = contas({ valor: base, vencimento: "2026-01-01" }, "2026-01-11", "conta", r); ex.textContent = c.mais ? `Exemplo: ${brl(base)} com 10 dias de atraso fica ${brl(c.total)} (${resumoC(c)}).` : `Exemplo: ${brl(base)} com 10 dias de atraso continua ${brl(base)}.`; av.hidden = !(r.multa > 2 || r.juros > 1); };
  av.textContent = "Para consumidores, o usual é multa de até 2% e juros de até 1% ao mês. Acima disso, confirme com um advogado.";
  const poe = (x) => { C.multa.por(x.multa); C.juros.por(x.juros); C.extra.por(x.extra); if (!x.carencia) C.carencia.por("0"); pinta(); };
  const el = h("div", { class: "enc-f", oninput: pinta, onchange: pinta }, h("div", { class: "rg-d" }, h("button", { type: "button", onclick: () => poe(NADA) }, "Sem acréscimo"), h("button", { type: "button", onclick: () => poe({ ...ler(), multa: 2, juros: 1 }) }, "Multa de 2% e juros de 1% ao mês")),
    h("div", { class: "campos" }, cp("Multa por atraso (%)", C.multa), cp("Juros por mês (%)", C.juros), cp("Dias de tolerância", C.carencia), cp("Valor adicional", C.extra), cp("O adicional é em", C.extraTipo), cp("Nome do adicional", C.extraNome), conta && cp("Quando somar o adicional", C.extraQuando, 1)), av, ex);
  pinta(); return { el, ler };
}
const chips = (nome, L, v, muda) => h("div", { class: "rg-d", role: "group", "aria-label": nome }, L.map(([k, n]) => h("button", { type: "button", class: k === v ? "on" : "", "aria-pressed": String(k === v), onclick: () => k !== v && muda(k) }, n)));
// Escolhas de uma cobrança: por onde o cliente paga e quais acréscimos entram.
export function opcoesCob(p, nomeConta, refaz) {
  const guarda = async (x) => { const a = db.parcelas.find((y) => y.id === p.id) || p; if (await tentar(() => salvarReg("parcelas", { ...a, ...x }, a))) refaz(); };
  const zero = (e) => !(+e.multa || +e.juros || +e.extra), modo = !p.enc ? "regra" : zero(p.enc) ? "nada" : "nesta", caixa = h("div", {}), abreF = () => { const F = formEnc(regraDe(p), p.valor); caixa.replaceChildren(F.el, h("p", { class: "dir ini" }, bt("Aplicar nesta cobrança", () => guarda({ enc: F.ler() }), "p"))); };
  const el = h("div", { class: "enc-o" }, h("p", { class: "rotulo" }, "Como o cliente paga"), cobAtiva() ? chips("Como o cliente paga", [["conta", `Conta de recebimento (${nomeConta})`], ["pix", "Pix direto"]], meioDe(p), (k) => guarda({ cobMeio: k })) : h("p", { class: "fraco" }, "Pix direto na sua chave." + (temCob() ? " Para aceitar cartão e baixar sozinho, conecte uma conta em Configurações, Recebimento automático." : "")),
    h("p", { class: "rotulo" }, "Multa, juros e adicional"), chips("Multa, juros e adicional", [["regra", "Regra da empresa"], ["nada", "Sem acréscimo"], ["nesta", "Mudar nesta"]], modo, (k) => (k === "regra" ? guarda({ enc: null }) : k === "nada" ? guarda({ enc: { ...NADA } }) : abreF())), caixa);
  if (modo === "nesta") abreF(); return el;
}
export function cartaoEnc() {
  const F = formEnc(regraDe()), meio = campo({ t: "sel", op: ["Conta de recebimento conectada", "Pix direto na minha chave"] }, cfg.cobMeio === "pix" ? "Pix direto na minha chave" : "Conta de recebimento conectada"), b = h("button", { class: "bt p" }, "Salvar");
  return h("form", { onsubmit: async (e) => { e.preventDefault(); b.disabled = true; await tentar(() => salvarCfg({ cobEnc: F.ler(), cobMeio: meio.ler().startsWith("Pix") ? "pix" : "conta" }), "Regras de cobrança salvas."); b.disabled = false; } }, temCob() ? [h("div", { class: "campos" }, cp("As cobranças saem por", meio, 1)), h("p", { class: "fraco" }, "Sem conta conectada, a cobrança sai com o seu Pix.")] : "", F.el, h("p", { class: "nta" }, ic("contratos"), h("span", {}, "Cobre apenas o que está combinado no contrato com o cliente. A regra vale para parcelas em aberto, e você pode mudar ou tirar os acréscimos em cada cobrança.")), h("p", { class: "dir" }, b));
}
