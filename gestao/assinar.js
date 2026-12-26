// A empresa assina o SYNQ: escolhe o plano e a forma, aceita os termos e paga na página do Asaas. Nenhum dado de cartão passa por aqui.
import { h, brl, cfg, conta, sess, semPlano } from "./nucleo.js?v=41";
import { bt, campo, cp, fechar, janela, perguntar, toast } from "./ui.js?v=41";

const FORMAS = [["pix", "Pix", "Se a página de pagamento mostrar o Pix Automático, você autoriza uma vez e o valor sai da conta todo mês. Sem ele, você paga cada mês por aqui."], ["credito", "Cartão de crédito", "O valor é cobrado no cartão todo mês, sem você precisar fazer nada."]];
const pede = async (rota, x = {}) => { try { return await conta.cobranca(rota, x); } catch (e) { console.error(rota, e.message); toast(/\s/.test(e.message) && !/fetch|network/i.test(e.message) ? e.message : navigator.onLine ? "Não consegui agora. Tente de novo em alguns minutos." : "Sem internet.", "erro"); } };
const opcoes = (nome, tit, L, atual) => h("div", {}, h("h3", { id: "as-" + nome }, tit), h("div", { class: "pac1", role: "radiogroup", "aria-labelledby": "as-" + nome }, L.map(([k, t, s, v], i) => h("label", {}, h("input", { type: "radio", name: nome, value: k, required: true, checked: atual ? atual === k : !i }), h("span", {}, h("b", {}, t), v && h("strong", {}, v), h("small", {}, s))))));

export async function assinar(suporte, botao) {
  if (botao) botao.disabled = true; const v = conta.cobranca ? await pede("planoVer") : { ligado: false }; if (botao) botao.disabled = false; if (!v) return;
  if (!v.ligado && !v.atual) { const d = janela("Continuar no SYNQ Gestão", h("p", { class: "txt" }, "A contratação ainda não está aberta. Fale com o suporte e avisamos você."), h("div", { class: "pe" }, bt("Fechar", () => fechar(d), "vai"), h("a", { class: "bt p", href: suporte }, "Falar com o suporte"))); return; }
  if (v.chegou) { janela("Pagamento recebido", h("p", { class: "txt" }, "O seu pagamento chegou e o acesso está sendo liberado. Não precisa pagar de novo.")); return; }
  const a = v.atual, doc = campo({ k: "documento", ob: !a }, cfg.documento), nome = campo({ ob: !a }, cfg.empresa || sess.empresa?.nome), aceite = h("input", { type: "checkbox", required: true }), b = h("button", { class: "bt p" }, a ? "Pagar ou mudar" : "Ir para o pagamento"), fim = h("div", { "aria-live": "polite" });
  const d = janela(semPlano() ? "Assinar o SYNQ Gestão" : "Sua assinatura", h("form", { class: "ass1", onsubmit: async (ev) => {
    ev.preventDefault(); if (b.disabled) return; const x = Object.fromEntries(new FormData(ev.target)); b.disabled = true;
    if (!a || (a.plano === x.plano && a.forma === x.forma) || await perguntar("Mudar a assinatura?", "A renovação atual para e uma nova começa hoje. O tempo que você já pagou continua valendo.", "Mudar")) {
      const r = await pede("planoPagar", { ...x, aceite: aceite.checked, documento: doc.ler(), nome: nome.ler() });
      // Um link de verdade, e não uma janela aberta sozinha: o celular bloqueia janela que abre depois de uma espera.
      if (r) { const l = h("a", { class: "bt p", href: r.url, target: "_blank", rel: "noopener noreferrer" }, "Abrir a página de pagamento"); fim.replaceChildren(h("p", { class: "alerta calmo" }, "Pronto. Pague na página do Asaas. Quando o pagamento for confirmado, o seu acesso é renovado."), l); b.hidden = true; l.focus(); return; }
    }
    b.disabled = false;
  } }, opcoes("plano", "Plano", v.planos.map((p) => [p.k, p.nome, p.pessoas === 1 ? "Para 1 pessoa" : `Para até ${p.pessoas} pessoas`, brl(p.valor / 100) + " por mês"]), a?.plano), opcoes("forma", "Como você quer pagar", FORMAS, a?.forma),
  h("div", { class: "campos" }, cp("Nome de quem assina", nome), cp("CPF ou CNPJ", doc)),
  h("p", { class: "fraco" }, `Quem vende: ${v.vendedor.nome}, ${v.vendedor.documento}. A assinatura se renova todo mês até você parar. Você para quando quiser, nesta tela.`),
  h("label", { class: "sim" }, aceite, h("span", {}, "Li e aceito os ", h("a", { href: "termos.html", target: "_blank", rel: "noopener" }, "Termos de Uso"), ".")), fim,
  h("div", { class: "pe" }, a && bt("Parar a renovação", async () => { if (await perguntar("Parar a renovação?", "Nenhuma cobrança nova será feita. O acesso continua até o fim do período pago.", "Parar", "x") && await pede("planoParar")) { fechar(d); toast("Renovação parada. Nada mais será cobrado."); } }, "x vai"), b)));
}
