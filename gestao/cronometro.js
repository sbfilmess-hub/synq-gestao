// Cronômetro: quanto tempo cada etapa de cada trabalho levou. Fica na própria tarefa: tempos = { etapa: segundos }, relogio = { desde, etapa, quem }.
import { h, hoje, db, sess, ehFinal, colunas, salvarReg } from "./nucleo.js?v=42";
import { ic, bt, tentar, janela, fechar, campo, cp, secao } from "./ui.js?v=42";
export const horas = (s) => { const m = Math.floor(s / 60); return m < 1 ? "menos de 1 min" : m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`; };
const corre = (t) => (t.relogio?.desde ? Math.max(0, (Date.now() - Date.parse(t.relogio.desde)) / 1000) : 0), LONGO = 10 * 3600;
const soma1 = (t, seg) => ({ ...(t.tempos || {}), [t.relogio.etapa]: Math.round((t.tempos?.[t.relogio.etapa] || 0) + seg) });
// Além do total por etapa, guarda quem trabalhou em cada dia: é o que aparece em Horas da equipe.
const guarda = (t, seg) => { const k = `${hoje()}|${(t.relogio.quem || sess.nome || "Equipe").slice(0, 60)}`; return { tempos: soma1(t, seg), diario: { ...(t.diario || {}), [k]: Math.round((t.diario?.[k] || 0) + seg) } }; };
export const totalT = (t) => Object.values(t.tempos || {}).reduce((a, x) => a + x, 0) + corre(t);
// Mudou de etapa com o relógio ligado: guarda o tempo na etapa antiga e segue contando na nova. Na última etapa, para.
export const passar = (r, etapa) => (r.relogio?.desde && etapa !== r.relogio.etapa ? { ...r, etapa, ...guarda(r, Math.min(corre(r), LONGO)), relogio: ehFinal(etapa) ? null : { ...r.relogio, desde: new Date().toISOString(), etapa } } : { ...r, etapa });
const agora = (id) => db.producao.find((x) => x.id === id);
const liga = (id) => { const t = agora(id); return tentar(() => salvarReg("producao", { ...t, relogio: { desde: new Date().toISOString(), etapa: t.etapa, quem: sess.nome || "" } }, t), "Contando o tempo."); };
const para = (id, seg) => { const t = agora(id); if (!t.relogio) return; return tentar(() => salvarReg("producao", { ...t, ...guarda(t, seg), relogio: null }, t), `${horas(seg)} em ${t.relogio.etapa}.`); };
function parar(id) {
  const t = agora(id), s = corre(t); if (s < LONGO) return para(id, s);
  const c = campo({ t: "number", ob: 1 }, 8); c.in.min = 0; c.in.max = Math.ceil(s / 3600); c.in.step = "any"; const d = janela("O cronômetro ficou ligado por " + horas(s), h("form", { onsubmit: (e) => { e.preventDefault(); const v = Number(c.ler()); if (!(v >= 0) || v * 3600 > s + 3600) return; fechar(d); para(id, Math.min(v * 3600, s)); } }, h("p", { class: "txt" }, "Parece que alguém esqueceu de parar. Quantas horas de trabalho foram de verdade?"), cp("Horas trabalhadas", c), h("div", { class: "pe" }, bt("Voltar", () => fechar(d), "vai"), h("button", { class: "bt p" }, "Guardar"))));
}
const mostra = (t) => { const s = Math.floor(totalT(t)), d2 = (v) => String(v).padStart(2, "0"); return `${Math.floor(s / 3600)}:${d2(Math.floor(s / 60) % 60)}:${d2(s % 60)}`; };
export const botao = (t) => { const on = !!t.relogio?.desde; return h("button", { type: "button", class: "cron" + (on ? " on" : ""), title: on ? `Parar. Ligado${t.relogio.quem ? " por " + t.relogio.quem : ""} em ${t.relogio.etapa}` : "Contar o tempo nesta etapa", "aria-label": on ? "Parar o cronômetro" : "Ligar o cronômetro", "aria-pressed": String(on), onclick: (e) => { e.stopPropagation(); on ? parar(t.id) : liga(t.id); } }, ic(on ? "parar" : "tocar"), h("span", on ? { "data-cron": t.id } : {}, on ? mostra(t) : totalT(t) ? horas(totalT(t)) : "Contar tempo")); };
setInterval(() => { if (!document.hidden) for (const e of document.querySelectorAll("[data-cron]")) { const t = agora(e.dataset.cron); if (t?.relogio) e.textContent = mostra(t); } }, 1000);
export const temposDe = (t) => { const L = Object.entries(t.tempos || {}).filter(([, s]) => s > 0); return (L.length > 0 || t.relogio) && secao("Tempo de trabalho", L.map(([e, s]) => h("div", { class: "linha" }, e, h("b", {}, horas(s)))), h("div", { class: "linha" }, h("b", {}, "Total"), h("b", {}, horas(totalT(t))))); };
// Média por etapa e por tipo de trabalho: ajuda a pôr preço e prazo.
export function verTempos() {
  const T = db.producao.filter((t) => Object.values(t.tempos || {}).some((s) => s > 0)), G = [...new Set(T.map((t) => t.tipo || "Outros"))];
  janela("Tempo por etapa", T.length ? G.map((g) => { const M = T.filter((t) => (t.tipo || "Outros") === g), E = [...new Set([...colunas(), ...M.flatMap((t) => Object.keys(t.tempos || {}))])].map((e) => [e, M.map((t) => t.tempos?.[e] || 0).filter(Boolean)]).filter(([, L]) => L.length), mx = Math.max(...E.map(([, L]) => L.reduce((a, x) => a + x, 0) / L.length));
    return secao(g, h("div", { class: "cron-t" }, E.map(([e, L]) => { const m = L.reduce((a, x) => a + x, 0) / L.length; return h("div", {}, h("span", {}, e, h("small", {}, `média de ${L.length} ${L.length === 1 ? "trabalho" : "trabalhos"}`)), h("i", { "aria-hidden": "true" }, h("i", { style: `width:${m / mx * 100}%` })), h("b", {}, horas(m))); }))); })
    : h("p", { class: "txt" }, "Ainda não há tempo guardado. Na Produção, toque em Contar tempo quando começar a trabalhar e toque de novo quando parar."));
}
