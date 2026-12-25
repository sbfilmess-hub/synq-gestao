// Central de cobranças pelo WhatsApp. O sistema escolhe quem cobrar hoje, escreve a mensagem e prepara o link ou o Pix.
// O envio é um toque da empresa, pelo próprio WhatsApp dela: não há robô, custo por mensagem nem risco de bloqueio por automação.
import { h, brl, cfg, db, dia, hoje, dias, norm, zap, gere, vencida, salvarCfg, salvarReg, trocarTexto, pixCodigo } from "./nucleo.js?v=38";
import { bt, bi, ic, janela, fechar, tentar, toast, selo, copiar } from "./ui.js?v=38";
import { contas, resumoC, meioDe } from "./encargos.js?v=38";
import { cobAtiva, linkVale, linkDaParcela } from "./cobranca.js?v=38";
import { adiar } from "./adiar.js?v=38";
import { avisarCliente } from "./avisocliente.js?v=38";
import { abreZap, abrir, fonte, cobrar } from "./fichas.js?v=38";
const OPCOES = [-7, -3, -1, 0, 1, 3, 7, 15, 30], nomeE = (n) => (n < 0 ? `${-n} ${n === -1 ? "dia" : "dias"} antes` : n ? `${n} ${n === 1 ? "dia" : "dias"} depois` : "No dia");
const quando = (n) => (n < -1 ? `Vence em ${-n} dias` : n === -1 ? "Vence amanhã" : !n ? "Vence hoje" : n === 1 ? "Venceu ontem" : `Venceu há ${n} dias`);
const avisosDe = (p) => (Array.isArray(p.cobrancas) ? p.cobrancas : []), etapa = (n) => Math.max(...(cfg.cobDias || []).filter((x) => x <= n));
// Uma parcela por cliente, a mais antiga, e nunca duas mensagens no mesmo dia para a mesma pessoa.
export function paraCobrar() {
  if (!gere()) return []; const h0 = hoje(), fora = new Set(db.contratos.filter((c) => c.status === "Cancelado").map((c) => c.numero)), vistos = new Set();
  const abertas = db.parcelas.filter((p) => !p.pago && p.natureza !== "Despesa" && p.cliente && p.vencimento && p.valor > 0 && !fora.has(p.contrato)); for (const p of db.parcelas) if (avisosDe(p).some((a) => a.d === h0)) vistos.add(norm(p.cliente));
  return abertas.map((p) => ({ p, n: dias(p.vencimento, h0) })).map((x) => ({ ...x, e: etapa(x.n) })).filter(({ p, e }) => Number.isFinite(e) && !p.semCobranca && !avisosDe(p).some((a) => a.e >= e)).sort((a, b) => b.n - a.n).filter(({ p }) => { const c = norm(p.cliente); return !vistos.has(c) && vistos.add(c); });
}
const somado = (p, c = contas(p)) => (c.mais ? `\n\nTotal hoje: ${brl(c.total)}. Parcela ${brl(c.valor)}, ${resumoC(c)}.` : "");
export const mensagemCob = (p, n = dias(p.vencimento, hoje())) => trocarTexto(n < 0 ? cfg.msgCobranca : n ? cfg.msgCobAtraso : cfg.msgCobHoje, { cliente: p.cliente, parcela: String(p.descricao || "parcela").toLowerCase(), valor: brl(p.valor), vencimento: dia(p.vencimento), empresa: cfg.empresa }) + somado(p);
export const comoPagar = (p) => { if (linkVale(p)) return `\n\nPague por aqui:\n${p.cobUrl}`; const x = pixCodigo(contas(p).total, (p.contrato || "").replace(/\W/g, "")); return x ? `\n\nPix copia e cola:\n${x}` : ""; };
const atual = (p) => db.parcelas.find((x) => x.id === p.id) || p;
const grava = (p, x) => { const a = atual(p); return tentar(() => salvarReg("parcelas", { ...a, ...x }, a)); };
// Cobrança enviada pela ficha também conta, para a central não repetir a mensagem.
export const marcarCob = (p, outro) => { if (!outro && !zap(fonte(p.cliente).telefone)) return; const n = dias(p.vencimento, hoje()), e = etapa(n); return grava(p, { cobrancas: [...avisosDe(atual(p)), { d: hoje(), e: Number.isFinite(e) ? e : n }].slice(-20) }); };
export function centralCob() {
  const L = paraCobrar(), feitas = new Map(), corpo = h("div", { class: "rg" }); let d, preparando = cobAtiva(), regras = false;
  const enviar = async ({ p, e }) => { p = atual(p); if (p.pago) { toast("Esta parcela já foi paga."); return pinta(); } abreZap(fonte(p.cliente).telefone, mensagemCob(p) + comoPagar(p)); feitas.set(p.id, "enviada"); pinta(); if (!await grava(p, { cobrancas: [...avisosDe(p), { d: hoje(), e }].slice(-20) })) { feitas.delete(p.id); pinta(); } };
  const voltar = async ({ p, e }) => { if (await grava(p, { cobrancas: avisosDe(atual(p)).filter((a) => !(a.d === hoje() && a.e === e)), semCobranca: false })) { feitas.delete(p.id); pinta(); } };
  const parar = async ({ p }) => { if (await grava(p, { semCobranca: true })) { feitas.set(p.id, "parada"); pinta(); } };
  const pinta = () => {
    const falta = L.filter(({ p }) => !feitas.has(p.id)), prox = falta.find(({ p }) => zap(fonte(p.cliente).telefone)), pronto = L.length - falta.length;
    corpo.replaceChildren(...[L.length > 0 && h("div", { class: "rg-t" }, h("p", {}, h("b", {}, brl(L.reduce((s, x) => s + contas(atual(x.p)).total, 0))), ` de ${L.length} ${L.length === 1 ? "cliente" : "clientes"}`), h("small", {}, `${pronto} de ${L.length}`), h("i", { "aria-hidden": "true" }, h("i", { style: `width:${pronto / L.length * 100}%` }))),
      preparando && L.length > 0 && h("p", { class: "fraco" }, "Preparando os links de pagamento…"),
      ...L.map((x) => { const { p, n } = x, f = feitas.get(p.id), tel = zap(fonte(p.cliente).telefone), espera = preparando && meioDe(atual(p)) === "conta" && !linkVale(atual(p)) && p.valor >= 1, u = avisosDe(p).at(-1);
        return h("article", { class: "rg-c" + (f ? " ok" : "") }, h("header", {}, h("div", {}, h("b", {}, p.cliente), h("small", {}, `${p.descricao}, ${brl(contas(atual(p)).total)}${contas(atual(p)).mais ? " com acréscimos" : ""}`)), selo(f ? ({ parada: "Sem cobrança", avisada: "Avisado", adiada: "Adiada" }[f] || "Aberta no WhatsApp") : quando(n), f ? "v" : n > 0 ? "r" : "a")),
          !f && h("details", {}, h("summary", {}, "Ver a mensagem"), h("p", { class: "rg-m" }, mensagemCob(atual(p), n) + comoPagar(atual(p)))), !f && u && h("small", { class: "fraco" }, `Última mensagem em ${dia(u.d)}`),
          h("div", { class: "rg-a" }, f === "adiada" ? h("small", { class: "fraco" }, `Novo vencimento em ${dia(atual(p).vencimento)}`) : f ? bt(f === "parada" ? "Voltar a cobrar" : "Não enviei", () => voltar(x), "", "girar") : [tel ? Object.assign(bt(espera ? "Preparando…" : "Enviar pelo WhatsApp", () => enviar(x), x === prox ? "p" : "", "zap"), { disabled: espera }) : bt("Completar telefone", () => { const c = fonte(p.cliente); fechar(d); abrir("clientes", c.id ? c : { nome: p.cliente }); }, "", "lapis"), bt("Avisar de outro jeito", () => avisarCliente({ p: atual(p), pronto: () => { feitas.set(p.id, "avisada"); pinta(); } }), "", "sino"), bt("Ajustar", () => cobrar(atual(p))?.addEventListener("close", () => d.isConnected && pinta()), "", "ajustes"), bt("Adiar", () => adiar(atual(p), () => { feitas.set(p.id, "adiada"); if (d.isConnected) pinta(); }), "", "agenda"), bt("Não cobrar esta", () => parar(x))])); }),
      !falta.length && h("div", { class: "rg-f" }, ic("certo"), h("b", {}, L.length ? "Todas as cobranças de hoje foram abertas." : "Ninguém para cobrar hoje."), h("p", { class: "fraco" }, "Quando chegar a hora da próxima mensagem, o cliente aparece aqui.")),
      blocoRegras()].filter(Boolean));
  };
  const blocoRegras = () => { const paradas = db.parcelas.filter((p) => p.semCobranca && !p.pago && !feitas.has(p.id)); return h("details", { class: "rg-r", open: regras, ontoggle: (e) => (regras = e.currentTarget.open) }, h("summary", {}, ic("ajustes"), "Quando avisar"), h("p", { class: "fraco" }, "Escolha os dias em relação ao vencimento."), h("div", { class: "rg-d" }, OPCOES.map((n) => { const on = (cfg.cobDias || []).includes(n); return h("button", { type: "button", class: on ? "on" : "", "aria-pressed": String(on), onclick: async () => { const v = on ? cfg.cobDias.filter((x) => x !== n) : [...(cfg.cobDias || []), n].sort((a, b) => a - b); if (await tentar(() => salvarCfg({ cobDias: v }), "Dias atualizados.")) { fechar(d); regras = true; centralCob(); } } }, nomeE(n)); })),
    h("p", { class: "dir ini" }, bt("Mudar as mensagens", () => { fechar(d); location.hash = "#/ajustes/m"; }, "", "lapis")), paradas.length > 0 && [h("p", { class: "fraco" }, "Sem cobrança:"), ...paradas.slice(0, 30).map((p) => h("div", { class: "rg-p" }, h("span", {}, `${p.cliente || ""}, ${p.descricao}`), bt("Voltar a cobrar", async () => { if (await grava(p, { semCobranca: false })) { fechar(d); centralCob(); } })))]); };
  pinta(); d = janela("Cobranças de hoje", h("p", { class: "fraco rg-i" }, "A mensagem abre pronta no seu WhatsApp. Confira e toque em enviar."), corpo);
  if (preparando) (async () => { if (!vencida()) for (const { p } of L.slice(0, 40)) { if (!d.isConnected) return; if (p.valor < 1 || meioDe(atual(p)) !== "conta" || linkVale(atual(p))) continue; try { await linkDaParcela(atual(p)); } catch (x) { toast(x.dito ? x.message : "Não consegui criar os links agora.", "erro"); break; } pinta(); } preparando = false; pinta(); })();
}
export const botaoCob = () => { const n = paraCobrar().length; return gere() && bt(n ? `Cobrar pelo WhatsApp (${n})` : "Cobrar pelo WhatsApp", centralCob, "", "zap"); };
