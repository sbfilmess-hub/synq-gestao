// Adiar uma parcela: nova data, com ou sem o que já somou de atraso, e o mesmo prazo a mais nas próximas do contrato, se a empresa quiser.
import { h, brl, db, dia, hoje, dias, somaDias, somaMeses, zap, vencida, cfg, parcelasDe, adiarParcelas, linkDe } from "./nucleo.js?v=38";
import { bt, campo, cp, janela, fechar, toast, tentar, ic } from "./ui.js?v=38";
import { contas } from "./encargos.js?v=38";
import { avisarCliente } from "./avisocliente.js?v=38";
import { abreZap, fonte } from "./fichas.js?v=38";
export const ultimoAdiamento = (p) => (Array.isArray(p?.adiamentos) ? p.adiamentos.at(-1) : null);
export const textoAdiada = (p) => `Olá ${p.cliente}! A ${String(p.descricao || "parcela").toLowerCase()}, de ${brl(contas(p).total)}, foi adiada. O novo vencimento é ${dia(p.vencimento)}. ${cfg.empresa}`;
export function adiar(p0, pronto) {
  const p = db.parcelas.find((x) => x.id === p0.id) || p0; if (vencida()) return toast("Renove o plano para mudar parcelas."); if (p.pago) return toast("Esta parcela já foi paga."); const h0 = hoje(), base = !p.vencimento || p.vencimento < h0 ? h0 : p.vencimento, c = contas(p), somou = Math.round((c.multa + c.juros + c.antes) * 100) / 100;
  const ct = p.contrato && db.contratos.find((x) => x.numero === p.contrato), prox = ct && p.vencimento ? parcelasDe(ct).filter((x) => x.id !== p.id && !x.pago && x.vencimento >= p.vencimento) : [];
  const data = campo({ t: "date", ob: 1 }, somaDias(base, 7)), motivo = campo({ dica: "Aparece apenas para a empresa" }); motivo.in.maxLength = 200; data.in.min = h0;
  const manter = h("input", { type: "checkbox" }), todas = h("input", { type: "checkbox" }), novo = h("p", { class: "enc-e", role: "status" }), ch = h("div", { class: "rg-d", role: "group", "aria-label": "Prazos prontos" }), b = h("button", { class: "bt p" }, "Adiar parcela"); let d;
  const P = [["3 dias", somaDias(base, 3)], ["7 dias", somaDias(base, 7)], ["15 dias", somaDias(base, 15)], ["1 mês", somaMeses(base, 1)]];
  const pinta = () => { const v = data.ler(), n = v && p.vencimento ? dias(p.vencimento, v) : 0; ch.replaceChildren(...P.map(([t, x]) => h("button", { type: "button", class: x === v ? "on" : "", "aria-pressed": String(x === v), onclick: () => { data.por(x); pinta(); } }, t))); novo.textContent = v ? `Vence em ${dia(v)}, por ${brl(p.valor + (manter.checked ? somou : 0))}.${todas.checked && n > 0 ? ` As próximas ${prox.length} também andam ${n} ${n === 1 ? "dia" : "dias"}.` : ""}` : "Escolha a nova data."; };
  d = janela(p.natureza === "Despesa" ? "Adiar conta" : "Adiar parcela", h("form", { class: "enc-f", oninput: pinta, onchange: pinta, onsubmit: async (e) => {
    e.preventDefault(); const v = data.ler(); if (!v || v < h0) return toast("Escolha uma data de hoje em diante."); if (v === p.vencimento) return toast("Escolha uma data diferente do vencimento atual."); if (todas.checked && v < p.vencimento) return toast("Para mudar as próximas junto, escolha uma data depois do vencimento atual.");
    b.disabled = true; if (!await tentar(() => adiarParcelas(p, { data: v, acresc: manter.checked ? somou : 0, motivo: motivo.ler() || "", junto: todas.checked ? prox : [] }), "Vencimento atualizado.")) { b.disabled = false; return; } fechar(d); pronto?.(); if (p.natureza !== "Despesa" && p.cliente) avisa(p.id, pronto);
  } }, h("p", { class: "fraco" }, `${p.descricao}${p.cliente ? ", " + p.cliente : ""}. ${p.vencimento && p.vencimento < h0 ? "Venceu" : "Vence"} em ${dia(p.vencimento)}.`), ch, h("div", { class: "campos" }, cp("Nova data", data), cp("Motivo", motivo)),
    somou > 0 && h("label", { class: "marca1" }, manter, `Manter ${brl(somou)} de multa e juros que já somaram`), prox.length > 0 && h("label", { class: "marca1" }, todas, prox.length === 1 ? "Adiar também a próxima parcela, pelo mesmo prazo" : `Adiar também as próximas ${prox.length} parcelas, pelo mesmo prazo`), novo,
    ct && p.natureza !== "Despesa" && h("p", { class: "nta" }, ic("contratos"), h("span", {}, "O contrato assinado não muda. Combine a nova data com o cliente por escrito.")), h("div", { class: "pe" }, bt("Cancelar", () => fechar(d), "vai"), b)));
  pinta(); return d;
}
function avisa(id, pronto) {
  const p = db.parcelas.find((x) => x.id === id); if (!p) return; let d; const tel = fonte(p.cliente).telefone, ct = db.contratos.find((x) => x.numero === p.contrato), area = p.contrato && ct?.portal ? `\n\n${linkDe("publico.html?c=" + ct.portal)}` : "";
  d = janela("Parcela adiada", h("p", {}, `Novo vencimento em ${dia(p.vencimento)}. Quer avisar ${p.cliente}?`), h("div", { class: "pe" }, bt("Agora não", () => fechar(d), "vai"), bt("Notificação ou e-mail", () => { fechar(d); avisarCliente({ p, tipo: "adiada", pronto }); }, "", "sino"), zap(tel) && bt("Enviar pelo WhatsApp", () => { fechar(d); abreZap(tel, textoAdiada(p) + area); }, "p", "zap")));
}
