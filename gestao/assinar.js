// A empresa assina o SYNQ: escolhe o plano e a forma, aceita os termos e paga: o Pix aqui mesmo, o cartão na página do Asaas. Nenhum dado de cartão passa por aqui.
import { h, brl, cfg, conta, qr, sess, semPlano } from "./nucleo.js?v=43";
import { bt, campo, copiar, cp, fechar, janela, perguntar, toast } from "./ui.js?v=43";

const FORMAS = [["pix", "Pix", "O QR Code aparece aqui mesmo. Você paga uma vez por mês, por esta tela."], ["credito", "Cartão de crédito", "Você digita o cartão uma vez, na página segura do Asaas. Depois, o valor é cobrado todo mês sozinho."]];
const pede = async (rota, x = {}) => { try { return await conta.cobranca(rota, x); } catch (e) { console.error(rota, e.message); toast(/\s/.test(e.message) && !/fetch|network/i.test(e.message) ? e.message : navigator.onLine ? "Não consegui agora. Tente de novo em alguns minutos." : "Sem internet.", "erro"); } };
const opcoes = (nome, tit, L, atual) => h("div", {}, h("h3", { id: "as-" + nome }, tit), h("div", { class: "pac1", role: "radiogroup", "aria-labelledby": "as-" + nome }, L.map(([k, t, s, v], i) => h("label", {}, h("input", { type: "radio", name: nome, value: k, required: true, checked: atual ? atual === k : !i }), h("span", {}, h("b", {}, t), v && h("strong", {}, v), h("small", {}, s))))));

export const ritmo = { cada: 8000 };   // o teste acelera
// Mostra o Pix e espera o aviso do pagamento. Compara a quantidade de pagamentos porque o acesso pode ser liberado entre uma consulta e outra.
function pagaPix(form, r, antes) {
  const q = h("div", { class: "qr" }, "Gerando…"), sit = h("p", { class: "alerta calmo", role: "status" }, "Esperando o pagamento. Pode deixar esta tela aberta."), cod = bt("Copiar código Pix", () => copiar(r.pix, "Código copiado. Agora cole no app do seu banco."), "p", "copiar");
  form.replaceChildren(h("div", { class: "pix" }, h("div", {}, h("div", { class: "grande" }, brl(r.valor / 100)), h("p", { class: "fraco" }, "No app do banco, leia o QR Code ou use o Pix copia e cola."), h("textarea", { readonly: true, rows: 4, "aria-label": "Código Pix", onfocus: (x) => x.target.select() }, r.pix), cod), q), sit, h("a", { class: "fraco", href: r.url, target: "_blank", rel: "noopener noreferrer" }, "Prefiro pagar na página do Asaas")); cod.focus();
  qr(r.pix).then((u) => q.replaceChildren(h("img", { src: u, alt: "QR Code do Pix" }))).catch(() => (q.textContent = "O QR Code não carregou. Use o código ao lado."));
  let n = 0; const olha = setInterval(async () => {
    if (!form.isConnected || n >= 90) return clearInterval(olha); if (document.hidden) return; n++;
    const v = await conta.cobranca("planoVer", {}).catch(() => null); if (!v || !(v.chegou || v.pagos > antes) || !form.isConnected) return;
    clearInterval(olha); form.replaceChildren(h("p", { class: "alerta calmo", role: "status" }, "Pagamento recebido. O seu acesso está sendo renovado. Não precisa enviar comprovante."), h("div", { class: "pe" }, bt("Continuar", () => location.reload(), "p")));
  }, ritmo.cada);
}

export async function assinar(suporte, botao) {
  if (botao) botao.disabled = true; const v = conta.cobranca ? await pede("planoVer") : { ligado: false }; if (botao) botao.disabled = false; if (!v) return;
  if (!v.ligado && !v.atual) { const d = janela("Continuar no SYNQ Gestão", h("p", { class: "txt" }, "A contratação ainda não está aberta. Fale com o suporte e avisamos você."), h("div", { class: "pe" }, bt("Fechar", () => fechar(d), "vai"), h("a", { class: "bt p", href: suporte }, "Falar com o suporte"))); return; }
  if (v.chegou) { janela("Pagamento recebido", h("p", { class: "txt" }, "O seu pagamento chegou e o acesso está sendo liberado. Não precisa pagar de novo.")); return; }
  const a = v.atual, doc = campo({ k: "documento", ob: !a }, cfg.documento), nome = campo({ ob: !a }, cfg.empresa || sess.empresa?.nome), aceite = h("input", { type: "checkbox", required: true }), b = h("button", { class: "bt p" }, a ? "Pagar ou mudar" : "Ir para o pagamento"), fim = h("div", { "aria-live": "polite" });
  const d = janela(semPlano() ? "Assinar o SYNQ Gestão" : "Sua assinatura", h("form", { class: "ass1", onsubmit: async (ev) => {
    ev.preventDefault(); if (b.disabled) return; const x = Object.fromEntries(new FormData(ev.target)); b.disabled = true;
    if (!a || (a.plano === x.plano && a.forma === x.forma) || await perguntar("Mudar a assinatura?", "A renovação atual para e uma nova começa hoje. O tempo que você já pagou continua valendo.", "Mudar")) {
      const r = await pede("planoPagar", { ...x, aceite: aceite.checked, documento: doc.ler(), nome: nome.ler() });
      if (r?.pix) return pagaPix(ev.target, r, v.pagos);
      // Abre nesta mesma aba: o celular bloqueia janela nova depois de uma espera. O botão fica para quem voltar.
      if (r) { const l = h("a", { class: "bt p", href: r.url, rel: "noreferrer" }, "Abrir a página de pagamento"); fim.replaceChildren(h("p", { class: "alerta calmo" }, "Pronto. Pague na página do Asaas. Quando o pagamento for confirmado, o seu acesso é renovado."), l); b.hidden = true; l.focus(); l.click(); return; }
    }
    b.disabled = false;
  } }, opcoes("plano", "Plano", v.planos.map((p) => [p.k, p.nome, p.pessoas === 1 ? "Para 1 pessoa" : `Para até ${p.pessoas} pessoas`, brl(p.valor / 100) + " por mês"]), a?.plano), opcoes("forma", "Como você quer pagar", FORMAS, a?.forma),
  h("div", { class: "campos" }, cp("Nome de quem assina", nome), cp("CPF ou CNPJ", doc)),
  h("p", { class: "fraco" }, `Quem vende: ${v.vendedor.nome}, ${v.vendedor.documento}. A assinatura se renova todo mês até você parar. Você para quando quiser, nesta tela.`),
  h("label", { class: "sim" }, aceite, h("span", {}, "Li e aceito os ", h("a", { href: "termos.html", target: "_blank", rel: "noopener" }, "Termos de Uso"), ".")), fim,
  h("div", { class: "pe" }, a && bt("Parar a renovação", async () => { if (await perguntar("Parar a renovação?", "Nenhuma cobrança nova será feita. O acesso continua até o fim do período pago.", "Parar", "x") && await pede("planoParar")) { fechar(d); toast("Renovação parada. Nada mais será cobrado."); } }, "x vai"), b)));
}
