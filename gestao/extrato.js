// Extrato do banco (OFX ou CSV): lido aqui no aparelho. A pessoa confere linha por linha e só então salva.
import { h, brl, dia, norm, db, gravar, novo as op, lerCSV, lerData, somaDias } from "./nucleo.js?v=42";
import { ic, bt, selo, janela, fechar, toast, tentar } from "./ui.js?v=42";
const texto = async (f) => { const b = await f.arrayBuffer(); try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return new TextDecoder("windows-1252").decode(b); } };
// "1.234,56", "-55.90", "R$ 10,00" e "(12,00)" viram número.
export const valorX = (v) => { let s = String(v ?? "").replace(/[^\d,.()+-]/g, ""); const neg = /^\(|-/.test(s); s = s.replace(/[()+-]/g, ""); if (s.includes(",") && s.lastIndexOf(",") > s.lastIndexOf(".")) s = s.replace(/\./g, "").replace(",", "."); else s = s.replace(/,/g, ""); const n = Number(s); return Number.isFinite(n) ? (neg ? -n : n) : NaN; };
const limpa = (t) => String(t || "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
export function lerOFX(t) { return t.split(/<STMTTRN>/i).slice(1).map((b) => { b = b.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0]; const p = (k) => limpa(b.match(new RegExp(`<${k}>([^<\\r\\n]*)`, "i"))?.[1]), d = p("DTPOSTED"); return { data: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`, valor: valorX(p("TRNAMT")), desc: p("MEMO") || p("NAME") || "Lançamento", id: p("FITID") }; }); }
export function lerTabela(t) {
  const L = lerCSV(t), acha = (o, r) => Object.keys(o).find((k) => r.test(norm(k)));
  if (!L.length) return []; const o = L[0], kd = acha(o, /^(data|date|dt)/), kv = acha(o, /^(valor|amount|value|quantia)/), kx = acha(o, /descri|histor|title|titulo|memo|lancamento|detalhe/), ki = acha(o, /identific|^id$|documento/); if (!kd || !kv) return [];
  return L.map((x) => ({ data: lerData(x[kd]), valor: valorX(x[kv]), desc: limpa(x[kx]) || "Lançamento", id: limpa(x[ki]) }));
}
const chave = (x, n) => { const s = `${x.id}|${x.data}|${x.valor}|${norm(x.desc)}|${n}`; let a = 5381, b = 52711; for (const c of s) { const k = c.codePointAt(0); a = (a * 33 ^ k) >>> 0; b = (b * 31 + k) >>> 0; } return "ex" + a.toString(36) + b.toString(36); };
export function conferir(L, P, nomes = []) {
  const vistos = {}, usados = new Set(), indicados = new Set(), todos = [...new Set([...nomes, ...P.map((p) => p.cliente)].filter(Boolean))];
  return L.filter((x) => /^\d{4}-\d\d-\d\d$/.test(x.data || "") && Number.isFinite(x.valor) && x.valor).map((x) => {
    const k0 = `${x.id}|${x.data}|${x.valor}|${x.desc}`; vistos[k0] = (vistos[k0] || 0) + 1; const id = chave(x, vistos[k0]), nat = x.valor < 0 ? "Despesa" : "Receita", v = Math.abs(x.valor), mesmo = (p) => (p.natureza === "Despesa" ? "Despesa" : "Receita") === nat && Math.abs((p.valor || 0) - v) < .005 && !usados.has(p.id);
    // Sobrenome igual não basta: vale quem o banco cita com mais palavras.
    const dito = new Set(norm(x.desc).split(/[^a-z0-9]+/)), cita = (n) => new Set(norm(n || "").split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !/^(dos|das|pix|ltda)$/.test(w) && dito.has(w))).size, citado = (p) => cita(p.cliente), maior = todos.reduce((a, n) => (cita(n) > cita(a) ? n : a), ""), doOutro = (p) => cita(maior) > citado(p);
    const ja = P.find((p) => p.id === id) || P.filter((p) => mesmo(p) && p.pago === x.data && !(p.cliente && doOutro(p))).sort((a, b) => citado(b) - citado(a))[0]; if (ja) { usados.add(ja.id); return { ...x, idP: id, nat, v, ja }; }
    // Duas contas do mesmo valor, ou uma conta só mas o banco cita outro cliente: a linha vem desmarcada, para a pessoa conferir.
    const C = P.filter((p) => mesmo(p) && !p.pago && p.vencimento >= somaDias(x.data, -10) && p.vencimento <= somaDias(x.data, 10)).sort((a, b) => Math.abs(Date.parse(a.vencimento) - Date.parse(x.data)) - Math.abs(Date.parse(b.vencimento) - Date.parse(x.data))), mais = Math.max(0, ...C.map(citado)), M = C.filter((p) => citado(p) === mais), par = M.find((p) => !indicados.has(p.id)) || M[0], outro = par && doOutro(par) ? maior : "", duvida = M.length > 1 ? C.length : outro ? 1 : 0;
    if (par) (duvida ? indicados : usados).add(par.id); return { ...x, idP: id, nat, v, par, duvida, outro };
  });
}
export function importarExtrato() {
  const a = h("input", { type: "file", accept: ".ofx,.csv,.txt" });
  a.onchange = async () => {
    const f = a.files[0]; if (!f) return; if (f.size > 5e6) return toast("Este arquivo é grande demais. Baixe um período menor no banco.", "erro");
    try { const t = await texto(f), R = conferir(/<STMTTRN>/i.test(t) ? lerOFX(t) : lerTabela(t), db.parcelas, db.clientes.map((c) => c.nome)); if (!R.length) return toast("Não achei lançamentos neste arquivo. Baixe o extrato em OFX ou CSV no site do banco.", "erro"); mostrar(R.length > 1000 ? [...R.filter((x) => !x.ja), ...R.filter((x) => x.ja)].slice(0, 1000) : R, R.length); } catch (x) { console.error(x); toast("Não consegui ler este arquivo. Baixe o extrato em OFX ou CSV.", "erro"); }
  }; a.click();
}
function mostrar(R, total = R.length) {
  const S = new Set(R.filter((x) => !x.ja && !x.duvida)), b = h("button", { class: "bt p" }), pinta = () => { b.textContent = S.size ? `Salvar ${S.size} ${S.size === 1 ? "lançamento" : "lançamentos"}` : "Escolha pelo menos um"; b.disabled = !S.size; }, ja = R.filter((x) => x.ja).length, par = R.filter((x) => x.par && !x.duvida).length;
  const d = janela("Conferir o extrato", h("form", { onsubmit: async (e) => { e.preventDefault(); const L = [...S].map((x) => (x.par ? op("parcelas", { ...db.parcelas.find((p) => p.id === x.par.id) || x.par, pago: x.data }) : op("parcelas", { id: x.idP, natureza: x.nat, descricao: x.desc.slice(0, 120), cliente: "", contrato: "", categoria: "", grupo: "Não classificada", conta: "Empresa", vencimento: x.data, valor: x.v, pago: x.data, forma: "", obs: "Do extrato do banco" }))); if (await tentar(() => gravar(L), `${L.length} ${L.length === 1 ? "lançamento salvo" : "lançamentos salvos"}.`)) fechar(d); } },
    h("p", { class: "txt" }, [`${total} lançamentos lidos.`, total > R.length && `Aqui estão ${R.length}. Salve e importe o mesmo arquivo de novo para ver o resto.`, par > 0 && `${par} ${par === 1 ? "combina com uma conta" : "combinam com contas"} em aberto e ${par === 1 ? "recebe" : "recebem"} baixa.`, ja > 0 && `${ja} já ${ja === 1 ? "está" : "estão"} no sistema.`, "O arquivo fica neste aparelho."].filter(Boolean).join(" ")),
    h("div", { class: "alto ext0" }, R.map((x) => h("label", { class: "linha" }, h("input", { type: "checkbox", checked: S.has(x), disabled: !!x.ja, onchange: (e) => { if (e.target.checked && x.par && [...S].some((y) => y.par?.id === x.par.id)) { e.target.checked = false; return toast("Esta conta já recebe a baixa de outra linha."); } e.target.checked ? S.add(x) : S.delete(x); pinta(); } }), h("span", {}, h("b", {}, x.desc), h("small", {}, dia(x.data)), x.ja ? selo("Já está no sistema", "c") : x.duvida ? selo(`${x.outro ? `O banco cita ${x.outro}` : `${x.duvida} contas com este valor`}. Marque só se for ${x.par.descricao}${x.par.cliente ? ", " + x.par.cliente : ""}`, "a") : x.par ? selo(`Baixa em: ${x.par.descricao}${x.par.cliente ? ", " + x.par.cliente : ""}`, "v") : null), h("b", { class: x.nat === "Despesa" ? "vm0" : "vd" }, (x.nat === "Despesa" ? "-" : "") + brl(x.v))))),
    h("div", { class: "pe fixo" }, bt("Cancelar", () => fechar(d), "vai"), b))); pinta();
}
