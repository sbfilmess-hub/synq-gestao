// Cobrança com baixa automática. A empresa liga a própria conta no Asaas, no Mercado Pago ou na InfinitePay; o dinheiro vai direto para ela.
// As chaves ficam no servidor (nuvem/_worker.js) e nunca voltam para a tela. Aqui só existe o nome da conta e o link de cada parcela.
import { DEMO, h, brl, dia, hoje, cfg, pode, sess, conta, db, gere, vencida, salvarCfg, salvarReg, parcelasDe, pagarParcela, FORMAS, iso } from "./nucleo.js?v=41";
import { cobAtiva, cobLigada, temCob, linkVale, linkServe, contas, meioDe, cartaoEnc } from "./encargos.js?v=41";
export { cobAtiva, linkVale, linkServe };
import { bt, campo, cp, janela, fechar, perguntar, tentar, toast, ic, selo, cart, copiar } from "./ui.js?v=41";
export const SERVS = {
  infinitepay: { n: "InfinitePay", i: "raio", tem: ["Pix", "Crédito", "Apple Pay"], r: "Precisa apenas do nome da sua conta.", bt: "Usar minha InfiniteTag", campo: "Sua InfiniteTag", ex: "suaempresa", site: "https://www.infinitepay.io/taxas", custo: "Pix sem tarifa. Cartão com tarifa.",
    p: ["No aplicativo da InfinitePay, abra Configurações do Checkout e ligue o checkout integrado.", "Digite aqui a sua InfiniteTag, o nome que começa com $."] },
  mercadopago: { n: "Mercado Pago", i: "recibo", tem: ["Pix", "Crédito", "Débito", "Saldo Mercado Pago"], r: "Entre com a sua conta e autorize. Aceita débito.", rc: "Pede uma chave da sua conta. Aceita débito.", bt: "Entrar com o Mercado Pago", campo: "Access Token de produção", ex: "APP_USR-...", site: "https://www.mercadopago.com.br", custo: "Tarifa por venda, conforme a forma e o prazo.",
    abre: ["https://www.mercadopago.com.br/developers/panel/app", "Abrir a página da chave"], p: ["Entre em mercadopago.com.br/developers com a conta da empresa e abra Suas integrações.", "Crie uma aplicação com o nome SYNQ. Escolha pagamentos online com o Checkout Pro.", "Em Credenciais de produção, copie o Access Token e cole aqui."] },
  asaas: { n: "Asaas", i: "financas", tem: ["Pix", "Crédito", "Apple Pay", "Google Pay", "Boleto"], r: "Aceita Apple Pay e Google Pay. Pede uma chave.", bt: "Conectar com chave", abre: ["https://www.asaas.com/customerApiAccessToken/index", "Abrir a página da chave"], campo: "Chave de API", ex: "$aact_prod_...", site: "https://www.asaas.com/precos-e-taxas", custo: "Tarifa por cobrança recebida.",
    p: ["No computador, toque no botão abaixo. A página certa do Asaas abre em outra aba.", "Crie uma chave com o nome SYNQ e copie na hora, porque ela aparece uma vez só.", "Volte aqui e toque em Colar."] },
};
const LETRA = { "chave recusada": "O serviço recusou a conexão. Conecte de novo em Configurações, Recebimento automático.", "serviço fora do ar": "O serviço de pagamento não respondeu. Tente de novo em alguns minutos.", "sem conta": "Escolha uma conta de cobrança em Configurações, Recebimento automático.", "sem cofre": "O recebimento automático ainda não está disponível. Fale com o suporte." };
const erroC = (x) => { const e = new Error(LETRA[x.message] || (/^(O |A |Esta )/.test(x.message) ? x.message : "Não consegui falar com o serviço de pagamento. Tente de novo.")); e.dito = true; return e; };
/* ---------- demonstração ---------- */
let D = [], DP = [];
const demo = { cobContas: () => ({ contas: D, botao: true }), cobLigar: (x) => { D = [...D.filter((c) => c.servico !== x.servico).map((c) => ({ ...c, emuso: 0 })), { servico: x.servico, nome: cfg.empresa, emuso: 1, criado: Date.now() }]; return { ok: true, nome: cfg.empresa }; }, cobUsar: (x) => { D = D.map((c) => ({ ...c, emuso: +(c.servico === x.servico) })); return {}; }, cobDesligar: (x) => { D = D.filter((c) => c.servico !== x.servico); return { limpo: true }; },
  cobLink: (x) => ({ url: "https://exemplo.com/pagar/" + x.parcela.slice(0, 8), valor: db.parcelas.find((p) => p.id === x.parcela).valor + (x.acrescimo || 0) / 100, servico: cfg.cobServ }), cobConferir: () => ({ pago: false }), cobPagos: () => { const L = DP; DP = []; return { pagos: L }; }, cobBaixa: () => ({}) };
const pede = async (r, x = {}) => { if (DEMO) return demo[r](x); try { return await conta.cobranca(r, x); } catch (y) { throw erroC(y); } };
const tenta = async (f) => { try { return await f(); } catch (x) { console.error("cobrança", x.message); toast(x.dito ? x.message : "Não consegui concluir. Confira a internet e tente de novo.", "erro"); return null; } };

/* ---------- entrada do Mercado Pago ---------- */
// Na volta, o endereço traz um código de uso único. Ele sai da barra na hora e só vale para quem começou, já com a sessão aberta.
const IDA = "synq-mp"; { const m = /^#\/ajustes\/t\/mp\.(.+)$/.exec(location.hash); if (m) { try { sessionStorage.setItem(IDA, m[1]); } catch {} history.replaceState(null, "", location.pathname + location.search + "#/ajustes/t"); } }
async function terminarMP() {
  let v = ""; try { v = sessionStorage.getItem(IDA) || ""; sessionStorage.removeItem(IDA); } catch {} if (!v) return; if (v === "nao") return toast("A entrada no Mercado Pago não foi concluída. Toque no botão para tentar de novo.", "erro");
  const [estado, codigo] = v.split("."); toast("Conectando o Mercado Pago…"); const r = await tenta(() => pede("cobVoltar", { estado, codigo })); if (r) { toast(`Mercado Pago conectado: ${r.nome}.`); if (reler) await reler(); }
}
async function entrarMP(b) {
  if (DEMO) { await pede("cobLigar", { servico: "mercadopago" }); toast("Na demonstração, a conta conecta direto. No sistema, abre a entrada do Mercado Pago."); return reler(); }
  b.disabled = true; const r = await tenta(() => pede("cobIr")); let u; try { u = r && new URL(r.url); } catch {} if (u?.origin === "https://auth.mercadopago.com") location.assign(u.href); else b.disabled = false;
}

/* ---------- link de cada parcela ---------- */
export const nomeServ = () => SERVS[cfg.cobServ]?.n || "";
export const formasDe = (s = cfg.cobServ) => (SERVS[s]?.tem || []).join(", ").replace(/, ([^,]*)$/, " ou $1");
export async function linkDaParcela(p) {
  if (linkVale(p)) return p.cobUrl; const c = contas(p, hoje(), "conta"), r = await pede("cobLink", { parcela: p.id, acrescimo: Math.round(c.mais * 100) }), a = db.parcelas.find((x) => x.id === p.id) || p;
  await salvarReg("parcelas", { ...a, cobUrl: r.url, cobServ: r.servico, cobValor: r.valor, cobDia: hoje() }, a); return r.url;
}
// O quadro que aparece em "Cobrar parcela". Devolve também como pegar o link, para a mensagem do WhatsApp.
export function quadroLink(p, aoPagar) {
  let url = linkVale(p) ? p.cobUrl : ""; const cx = h("div", { class: "cob1" });
  const pinta = (estado) => cx.replaceChildren(...(url ? [h("p", { class: "rotulo" }, "Link de pagamento, pelo " + SERVS[cfg.cobServ].n), h("div", { class: "ia-e" }, h("code", {}, url), bt("Copiar", () => copiar(url, "Link copiado."), "p", "copiar")), h("p", { class: "fraco" }, `O cliente escolhe entre ${formasDe()}. Quando ele pagar, a parcela é baixada sozinha.`), h("div", { class: "cob1-a" }, bt("Já pagou? Conferir", async () => { const r = await tenta(() => pede("cobConferir", { parcela: p.id })); if (!r) return; if (r.pago) { await buscarPagos(true); aoPagar(); } else toast(r.manual ? "A InfinitePay avisa sozinha quando o pagamento cai. Se já caiu na sua conta, registre o pagamento." : "Ainda não há pagamento neste link."); }, "", "girar"), DEMO && bt("Simular pagamento", async () => { DP.push({ id: "demo" + p.id, parcela: p.id, titulo: p.descricao, quem: p.cliente, valor: Math.round(contas(p).total * 100), forma: "Pix", pago: Date.now(), servico: cfg.cobServ }); await buscarPagos(true); aoPagar(); }, "", "ok"))]
    : estado === "erro" ? [h("p", { class: "alerta calmo" }, "O link não foi criado."), bt("Tentar de novo", criar, "", "girar")] : [h("p", { class: "fraco" }, "Criando o link de pagamento…")]));
  const criar = async () => { pinta(); const u = await tenta(() => linkDaParcela(p)); if (u) url = u; pinta(u ? "" : "erro"); return url; };
  const vez = url ? (pinta(), Promise.resolve(url)) : criar(); return { cx, link: async () => url || await vez || url };
}
export async function linksDeVarias(L) { let n = 0; for (const p of L.filter((x) => meioDe(x) === "conta").slice(0, 40)) { const u = await tenta(() => linkDaParcela(p)); if (!u) break; n++; } if (n) toast(n === 1 ? "Link criado." : `${n} links criados. Eles já aparecem na área do cliente.`); return n; }

/* ---------- baixa ---------- */
let indo = null, ultima = 0;
export function buscarPagos(agora) {
  if (indo) return indo; if (!cobLigada() || !gere() || vencida() || (!agora && Date.now() - ultima < 6e4)) return Promise.resolve(); ultima = Date.now();
  return (indo = (async () => {
    const { pagos } = await pede("cobPagos"), estranhos = [], certos = []; let bons = 0;
    for (const x of pagos) {
      const p = db.parcelas.find((y) => y.id === x.parcela), v = x.valor / 100, data = iso(new Date(x.pago));
      if (p && p.cobPago === x.id) { certos.push(x.id); continue; }   // já gravada, faltou só avisar o servidor
      if (!p || p.pago) { estranhos.push([x, p]); certos.push(x.id); continue; }
      await pagarParcela({ ...p, cobPago: x.id }, { data, valor: Math.min(v, p.valor), mais: Math.max(0, v - p.valor), forma: FORMAS.includes(x.forma) ? x.forma : p.forma || "" }); certos.push(x.id); bons++; if (bons === 1 || pagos.length < 4) toast(`Pagamento recebido: ${brl(v)}${x.quem ? " de " + x.quem : ""}.`);
    }
    if (certos.length) await pede("cobBaixa", { ids: certos });
    if (estranhos.length) janela("Confira estes pagamentos", h("p", { class: "txt" }, "O dinheiro entrou pelo link, mas a parcela já estava paga ou não existe mais. Veja se o cliente pagou duas vezes."), h("div", {}, estranhos.map(([x, p]) => h("div", { class: "linha" }, h("span", { class: "pes" }, ic("alerta"), h("span", {}, h("b", {}, `${brl(x.valor / 100)}${x.quem ? ", " + x.quem : ""}`), h("small", {}, `${x.titulo}, ${x.forma}, pelo ${SERVS[x.servico]?.n || "link"}. ${p ? "A parcela já estava paga." : "A parcela foi apagada."}`)))))));
  })().catch((x) => console.error("pagamentos", x.message)).finally(() => (indo = null)));
}
// Quem tem a área do cliente encontra sempre o link da próxima parcela pronto. Poucos por vez, e para no primeiro erro.
let preparando = false;
export async function prepararLinks() {
  if (preparando || !cobAtiva() || !gere() || vencida()) return; preparando = true;
  try { const L = db.contratos.filter((c) => c.portal && !c.portalSemValores && c.status !== "Cancelado").map((c) => parcelasDe(c).filter((p) => !p.pago && p.natureza !== "Despesa" && p.valor >= 1).sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)))[0]).filter((p) => p && meioDe(p) === "conta" && !linkServe(p)).slice(0, 10); for (const p of L) await linkDaParcela(p); } catch (x) { console.error("links", x.message); } finally { preparando = false; }
}
const ronda = (agora) => buscarPagos(agora).then(prepararLinks);
export function vigiarPagos() { terminarMP(); ronda(true); setInterval(() => document.hidden || ronda(), 18e4); document.addEventListener("visibilitychange", () => document.hidden || ronda()); }

/* ---------- Configurações ---------- */
let cx = null, de = "", reler = null;
export function painelCob() {
  const quem = sess.uid + (sess.empresa?.id || ""); if (cx && de === quem) return cx; de = quem; const dono = sess.papel === "dono", ls = h("div", { class: "cob0" }, h("div", { class: "osso" }));
  const ler = async () => { let L, botao; try { const r = await pede("cobContas"); L = r.contas; botao = r.botao; } catch (x) { console.error("contas", x.message); return ls.replaceChildren(h("p", { class: "fraco" }, "Não consegui ver as contas agora."), bt("Tentar de novo", ler, "", "girar")); }
    const uso = L.find((c) => c.emuso)?.servico || ""; if (dono && !vencida() && (cfg.cobServ || "") !== uso) await salvarCfg({ cobServ: uso }).catch((x) => console.error(x));
    ls.replaceChildren(...["mercadopago", "infinitepay", "asaas"].filter((k) => pode(k) || L.some((c) => c.servico === k)).map((k) => { const S = SERVS[k], c = L.find((x) => x.servico === k), on = c?.emuso, porBotao = k === "mercadopago" && botao, entrar = (e) => (porBotao ? entrarMP(e.currentTarget) : ligarS(k)), vence = c?.vence && c.vence - Date.now() < 30 * 864e5;
      return h("section", { class: "cob-s" + (on ? " on" : "") }, h("header", {}, h("i", {}, ic(S.i)), h("div", {}, h("b", {}, S.n), h("small", {}, c ? c.nome : k === "mercadopago" && !botao ? S.rc : S.r)), on ? selo("Em uso", "v") : c ? selo("Conectada") : ""), h("p", { class: "cob-f" }, S.tem.map((x) => h("span", {}, x))), h("small", { class: "fraco" }, S.custo, " ", h("a", { href: S.site, target: "_blank", rel: "noopener" }, "Ver tarifas")),
        vence && h("p", { class: "alerta calmo" }, `Entre de novo até ${dia(iso(new Date(c.vence)))} para continuar recebendo por aqui.`), dono && h("div", { class: "cob-a" }, !pode(k) ? [h("p", { class: "fraco" }, "Este serviço está em ajuste. Os pagamentos de links já enviados continuam sendo reconhecidos."), bt("Desconectar", () => soltar(k), "x")] : c ? [!on && bt("Usar esta", async () => { if (await tenta(() => pede("cobUsar", { servico: k }).then(() => true))) { toast(`As próximas cobranças saem pelo ${S.n}.`); ler(); } }, "p"), bt(porBotao ? "Entrar de novo" : k === "infinitepay" ? "Trocar conta" : "Trocar chave", entrar, vence ? "p" : ""), bt("Desconectar", () => soltar(k), "x")] : bt(k === "mercadopago" && !botao ? "Conectar com chave" : S.bt, entrar, !L.length && k === "mercadopago" ? "p" : "", "link"))); })); };
  const soltar = async (k) => { if (!await perguntar(`Desconectar ${SERVS[k].n}?`, "A chave é apagada do SYNQ. Links já enviados continuam abrindo, mas o pagamento deles não será mais baixado sozinho.", "Desconectar", "x")) return; const r = await tenta(() => pede("cobDesligar", { servico: k })); if (r) { toast(r.limpo === false ? "Desconectada aqui. Apague também o webhook SYNQ Gestão no painel do Asaas." : "Desconectada."); ler(); } };
  const ligarS = (k) => { const S = SERVS[k], cola = navigator.clipboard?.readText && k !== "infinitepay", tag = k === "infinitepay", c = campo({ ob: DEMO ? 0 : 1 }); if (!tag) c.in.type = "password"; Object.assign(c.in, { autocomplete: "off", spellcheck: false, placeholder: S.ex, maxLength: 420 }); let d;
    const vai = h("button", { class: "bt p" }, "Conectar");
    d = janela("Conectar " + S.n, h("form", { class: "cob-l", onsubmit: async (e) => { e.preventDefault(); if (vai.disabled) return; const ch = c.ler().trim(); if (!ch && !DEMO) return toast("Preencha o campo para conectar."); vai.disabled = true; vai.textContent = "Conferindo…"; const r = await tenta(() => pede("cobLigar", { servico: k, chave: ch })); vai.disabled = false; vai.textContent = "Conectar"; if (!r) return; c.in.value = ""; fechar(d); await ler(); r.teste ? conferirTag(r) : toast(`${S.n} conectado: ${r.nome}.`); } },
      h("ol", { class: "nps" }, S.p.map((t, i) => h("li", {}, h("i", {}, String(i + 1)), h("span", {}, t)))), S.abre && h("p", { class: "dir ini" }, h("a", { class: "bt", href: S.abre[0], target: "_blank", rel: "noopener" }, ic("link"), S.abre[1])), h("div", { class: "campos" }, cp(S.campo, c, 1)), cola && h("p", { class: "dir ini" }, bt("Colar", async () => { try { c.in.value = (await navigator.clipboard.readText()).trim().slice(0, 420); toast(c.in.value ? "Chave colada. Agora toque em Conectar." : "Não há nada copiado."); } catch { c.in.focus(); toast("O navegador não deixou colar. Segure o campo e escolha Colar."); } }, "", "copiar")), h("p", { class: "nta" }, ic("cadeado"), h("span", {}, tag ? "A InfiniteTag não é senha: ela diz ao serviço para qual conta vai o dinheiro. Confira letra por letra." : "A chave dá acesso à sua conta no serviço. Ela fica criptografada no servidor, não aparece mais em nenhuma tela, e o SYNQ a usa apenas para criar links e conferir pagamentos. Você pode apagar a chave lá quando quiser.")), DEMO && h("p", { class: "fraco" }, "Na demonstração, não precisa preencher: toque em Conectar."),
      h("div", { class: "pe" }, bt("Agora não", () => fechar(d), "vai"), vai))); };
  // Uma letra errada na tag mandaria o dinheiro para outra pessoa. O link de teste mostra o nome de quem recebe.
  const conferirTag = (r) => { const d = janela("Confira se é a sua conta", h("p", { class: "txt" }, "Abra o link de teste, de R$ 1,00, e veja se o nome que aparece é o da sua empresa. Não precisa pagar."), h("p", { class: "dir ini" }, h("a", { class: "bt", href: r.teste, target: "_blank", rel: "noopener" }, ic("link"), "Abrir o link de teste")), h("div", { class: "pe" }, bt("Não é a minha", async () => { fechar(d); await tenta(() => pede("cobDesligar", { servico: "infinitepay" })); ler(); toast("Desconectada. Confira a InfiniteTag e tente de novo."); }, "x"), bt("É a minha conta", () => { fechar(d); toast("InfinitePay conectada."); }, "p"))); };
  reler = ler; ler(); cx = h("div", { class: "aj4" }, (temCob() || cobLigada()) && cart("recibo", "Escolha por onde receber", dono ? "Conecte uma ou mais contas e use a que preferir" : "O dono da empresa escolhe a conta", ls, null, "sem-pe"),
    cart("financas", "Regras de cobrança", "Multa, juros, adicional ou nada disso", cartaoEnc(), null, "sem-pe"),
    temCob() && cart("ajuda", "Como funciona", "O dinheiro cai direto na sua conta", h("ol", { class: "nps" }, ["Em uma parcela, toque em Cobrar. O SYNQ cria o link de pagamento com o valor certo.", "O cliente abre pelo WhatsApp ou pela área dele e escolhe como pagar.", "Na área do cliente, o link da próxima parcela fica pronto sozinho.", "Quando o serviço confirma, você recebe um aviso e a parcela fica paga na próxima vez que o SYNQ estiver aberto."].map((t, i) => h("li", {}, h("i", {}, String(i + 1)), h("span", {}, t)))), h("small", { class: "fraco" }, "As tarifas são cobradas por cada serviço, na sua conta. O SYNQ não cobra nada por isso. Pagamentos feitos direto na sua chave Pix, estornos e devoluções não são reconhecidos aqui."), "sem-pe"));
  return cx;
}
