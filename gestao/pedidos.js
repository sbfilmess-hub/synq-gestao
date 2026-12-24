// O chat entende um pedido e prepara a mudança. Aqui ficam a leitura do texto, a conferência de cada campo e a gravação.
// Nada é salvo sem passar por preparar(): valor, data, nome e permissão são conferidos aqui, nunca pela IA.
import { E, ops, db, norm, hoje, somaDias, MESL, dia, brl, lerValor, cfg, funil, colunas, ehFinal, gravar, anotar, novo, salvarReg, paraLixeira, contratoNovo, fatiar, numeroNovo, lancar, pagarParcela, servicoDe, CATS_EQ } from "./nucleo.js?v=33";
import { lerColado } from "./ui.js?v=33";
import { catDe } from "./equipamentos.js?v=33";
export const TIPOS = ["clientes", "orcamentos", "contratos", "agenda", "producao", "parcelas", "equipamentos", "produtos"];
// O que nunca muda pelo chat: vínculos internos, números e o que só vale com assinatura.
const FORA = { contratos: ["numero", "galeria", "status", "total", "cliente", "servico"], parcelas: ["contrato", "pago"], orcamentos: ["numero", "motivo"], producao: ["entregue"], clientes: ["criado"], agenda: ["repete"] };
const DIAS = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"], MESN = MESL.map(norm);
const certa = (a, m, d) => { const x = new Date(a, m - 1, d); return x.getMonth() === m - 1 && x.getDate() === d && a > 1900 && a < 2100 ? `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : ""; };
export function dataDe(t, passado = false) {
  const s = norm(t), H = hoje(), [ano, mes, d0] = H.split("-").map(Number); let m;
  if ((m = s.match(/\b(\d{4})-(\d\d)-(\d\d)\b/))) return certa(+m[1], +m[2], +m[3]);
  const semAno = (d, me) => { const r = certa(ano, me, d); return !passado && r && r < H ? certa(ano + 1, me, d) : r; };
  if ((m = s.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d\d))?\b/))) return m[3] ? certa(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2], +m[1]) : semAno(+m[1], +m[2]);
  if ((m = s.match(new RegExp(`\\b(\\d{1,2})[ºo]? de (${MESN.join("|")})(?: (?:de )?(\\d{4}))?`)))) return m[3] ? certa(+m[3], MESN.indexOf(m[2]) + 1, +m[1]) : semAno(+m[1], MESN.indexOf(m[2]) + 1);
  if (/depois de amanha/.test(s)) return somaDias(H, 2); if (/\bamanha\b/.test(s)) return somaDias(H, 1); if (/\bhoje\b/.test(s)) return H; if (/\bontem\b/.test(s)) return somaDias(H, -1);
  if ((m = s.match(/\b(?:em|daqui a?) (\d{1,3}) dias?\b/))) return somaDias(H, +m[1]);
  if ((m = s.match(/\bdia (\d{1,2})\b/)) || (m = s.match(/^(\d{1,2})$/))) { for (let i = 0; i < 12; i++) { const me = (mes - 1 + i) % 12 + 1, r = certa(ano + (mes - 1 + i > 11 ? 1 : 0), me, +m[1]); if (r && (r >= H || passado)) return r; } return ""; }
  if ((m = s.match(new RegExp(`\\b(${DIAS.join("|")})\\b`)))) { const n = (DIAS.indexOf(m[1]) - new Date(ano, mes - 1, d0).getDay() + 7) % 7 || 7; return somaDias(H, n); }
  return "";
}
export function horaDe(t) { const s = norm(t); let m = s.match(/\b([01]?\d|2[0-3])(?::|h)([0-5]\d)?(?:hs?|min)?\b/) || s.match(/\bas ([01]?\d|2[0-3])\b(?!\/)/) || s.match(/^([01]?\d|2[0-3])$/) || s.match(/\b(\d{1,2}) da (?:tarde|noite|manha)/); if (!m) return ""; let h = +m[1]; if (h < 12 && /da (tarde|noite)/.test(s)) h += 12; return `${String(h).padStart(2, "0")}:${m[2] || "00"}`; }
const SEMN = (t) => String(t).replace(/\d{4}-\d\d-\d\d/g, " ").replace(/\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/g, " ").replace(/\d{3}\.\d{3}\.\d{3}-\d\d/g, " ").replace(/(\+?55\s*)?\(?\d{2}\)?\s*9?\d{4}[-\s]?\d{4}\b/g, " ");
export function dinheiroDe(t) {
  if (typeof t === "number") return t > 0 ? Math.round(t * 100) / 100 : 0;
  const s = SEMN(t).toLowerCase(); let m = s.match(/r\$\s*(\d[\d.,]*)\s*(mil\b|k\b)?/) || s.match(/(\d[\d.,]*)\s*(mil\b|k\b|reais\b|conto\b)/) || s.match(/(\d{1,3}(?:\.\d{3})+(?:,\d\d)?)()/) || s.match(/\b(?:de|por|para|pra|valor|total)\s+(\d{3,}(?:,\d\d)?)()\b(?!\s*(?:x\b|vezes|parcelas))/) || s.match(/^\s*(\d+(?:[.,]\d{1,2})?)()\s*$/);
  if (!m) return 0; const n = lerValor(m[1].replace(/[.,]$/, "")); return Math.round(n * (/^(mil|k)$/.test(m[2] || "") ? 1000 : 1) * 100) / 100;
}
const tel = (v) => lerColado("telefone: " + v).telefone || "", cpf = (v) => lerColado("cpf: " + v).documento || "", conta = (v) => { const d = String(v).replace(/\D/g, ""); return d.length >= 10 && d.length <= 13; };
// Transforma o que foi escrito no formato do campo. Devolve undefined quando não serve.
export function valorDe(ent, f, v) {
  if (v == null || v === "") return undefined; const t = String(v).trim().slice(0, 600);
  if (f.k === "telefone") return conta(t) ? tel(t) || undefined : undefined; if (f.k === "documento") return [11, 14].includes(t.replace(/\D/g, "").length) ? cpf(t) || undefined : undefined;
  if (f.t === "email" || f.k === "email") return t.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0]; if (f.t === "money") return dinheiroDe(v) || undefined;
  if (f.t === "date") return dataDe(t, ["nascimento", "comprado", "fechado", "criado"].includes(f.k)) || undefined; if (f.t === "time") return horaDe(t) || undefined; if (f.t === "number") return Math.max(1, Math.round(parseFloat(t)) || 0) || undefined;
  const op = f.t === "cat" ? cfg.categorias : f.t === "equipe" ? cfg.equipe.map((x) => x.nome || x) : f.op ? ops(f) : null;
  if (op) { const n = norm(t), L = op.filter(Boolean), a = L.find((o) => norm(o) === n) || L.find((o) => n && (norm(o).startsWith(n) || new RegExp(`\\b${norm(o).replace(/[^\w ]/g, ".")}\\b`).test(n))) || (ent === "orcamentos" && f.k === "etapa" ? funil().find((x) => norm(x[1]) === n)?.[0] : ""); return a || (["cat", "equipe"].includes(f.t) ? t.slice(0, 60) : undefined); }
  return t.slice(0, f.t === "area" ? 600 : 160);
}
/* ---------- quem é ---------- */
const titulo = (ent, r) => r[E[ent].tit] || r.cliente || "", texto = (ent, r) => norm([titulo(ent, r), r.cliente, r.descricao, r.numero].filter(Boolean).join(" "));
export const nomeDe = (ent, r) => ({ parcelas: () => `${r.descricao}${r.cliente ? ", " + r.cliente : ""}: ${brl(r.valor)}, vence ${dia(r.vencimento)}`, agenda: () => `${r.titulo}, ${dia(r.data)}${r.hora ? " às " + r.hora : ""}`, orcamentos: () => `${r.cliente}, ${r.tipo || "orçamento"}${r.valor ? ", " + brl(r.valor) : ""}`, contratos: () => `${r.titulo || r.cliente}${r.data ? ", " + dia(r.data) : ""}`, clientes: () => [r.nome, r.telefone].filter(Boolean).join(", ") }[ent] || (() => titulo(ent, r)))();
function achar(ent, quem, qual, faz) {
  const vivos = { orcamentos: (r) => !["Fechado", "Perdido"].includes(r.etapa), contratos: (r) => r.status !== "Cancelado", producao: (r) => !ehFinal(r.etapa), agenda: (r) => r.data >= hoje(), parcelas: (r) => !r.pago }[ent] || (() => true), P = norm(quem).replace(/[^\p{L}\p{N} ]/gu, " ").split(" ").filter((x) => x.length > 1 && !["de", "da", "do", "dos", "das"].includes(x));
  const bate = (L, ps) => L.filter((r) => { const t = " " + texto(ent, r).replace(/[^\p{L}\p{N}]/gu, " ") + " "; return ps.every((p) => t.includes(" " + p)); });
  const busca = (L) => { let r = P.length ? bate(L, P) : L; const q = norm(qual).replace(/[^\p{L}\p{N} ]/gu, " ").trim(); if (q && r.length > 1) { const n = q.match(/\d+/)?.[0], x = n ? r.filter((y) => new RegExp(`(^|\\D)${n}(\\D|$)`).test(y.descricao || titulo(ent, y))) : bate(r, q.split(" ").filter((z) => z.length > 2)); if (x.length) r = x; } return r; };
  if (!P.length && !qual) return []; const L = db[ent]; let r = busca(L.filter(vivos)); if (!r.length && faz !== "pagar") r = busca(L);
  const igual = r.filter((x) => norm(titulo(ent, x)) === norm(quem) || norm(x.cliente) === norm(quem)); if (igual.length === 1) r = igual;
  const k = { parcelas: "vencimento", agenda: "data", contratos: "data", producao: "vencimento" }[ent]; return k ? r.sort((a, b) => (a[k] || "9").localeCompare(b[k] || "9")) : r;
}
const assinado = (ct) => ct?.numero && db.documentos.some((d) => d.contrato === ct.numero && d.status === "Assinado");
const mostrar = (f, v) => (f.t === "money" ? brl(v) : f.t === "date" ? dia(v) : v === "" || v == null ? "vazio" : String(v)), pedeCampo = { cliente: "Qual é o nome do cliente?", nome: "Qual é o nome?", titulo: "Que nome eu dou?", data: "Para que dia?", descricao: "Lançamento de quê?", valor: "Qual é o valor?", total: "Qual é o valor total?", tipo: "Qual é o tipo de trabalho?" };
/* ---------- confere e monta a mudança ---------- */
export function preparar(a) {
  const ent = a.tipo, e = E[ent]; if (!TIPOS.includes(ent)) return { erro: "Isso eu não consigo fazer pelo chat." };
  const c = a.campos || {}, campos = {}, p = { ...a, ent, campos, linhas: [], falta: "", escolha: null }, fora = FORA[ent] || [];
  for (const f of e.f) if (f.k in c) { const v = valorDe(ent, f, c[f.k]); if (v !== undefined) campos[f.k] = v; }
  const linha = (n, d, x) => p.linhas.push([n, d, x]), F = (k) => e.f.find((f) => f.k === k);
  if (a.faz === "criar") {
    if (ent === "clientes") { const ja = db.clientes.find((x) => norm(x.nome) === norm(campos.nome)); if (ja) { const n = { ...a, faz: "mudar", alvo: ja, campos: { ...c } }; delete n.campos.nome; const r = preparar(n); return r.erro || !r.linhas.length ? { erro: `${ja.nome} já está nos clientes.`, ver: ["clientes", ja] } : { ...r, nota: "Este cliente já existe: vou completar o cadastro." }; } }
    if (["contratos", "orcamentos"].includes(ent) && !campos.tipo && cfg.tipos.length === 1) campos.tipo = cfg.tipos[0];
    if (ent === "contratos") {
      const orc = a.orc || (() => { const L = campos.cliente ? achar("orcamentos", campos.cliente, "").filter((o) => !["Fechado", "Perdido"].includes(o.etapa)) : []; return L.length === 1 ? L[0] : null; })(); p.orc = orc;
      if (orc) { campos.cliente = orc.cliente; for (const [k, v] of [["tipo", orc.tipo], ["data", orc.data], ["local", orc.local], ["origem", orc.origem], ["produto", orc.produto], ["total", orc.valor]]) if (!campos[k] && v) campos[k] = v; p.nota = `Vou usar o orçamento de ${orc.cliente}, que passa para fechado.`; }
      p.vezes = Math.max(1, Math.min(60, parseInt(c.vezes) || 1)); p.primeira = dataDe(c.primeira || "") || hoje(); p.ficha = { telefone: valorDe("clientes", E.clientes.f.find((f) => f.k === "telefone"), c.telefone), email: valorDe("clientes", { k: "email" }, c.email), documento: valorDe("clientes", { k: "documento" }, c.documento) };
    }
    if (ent === "equipamentos" && campos.nome && !campos.categoria && catDe(campos.nome)) campos.categoria = catDe(campos.nome);
    if (ent === "agenda") { campos.tipo ||= "Reunião"; if (!campos.titulo) campos.titulo = campos.cliente ? `${campos.tipo} com ${campos.cliente}` : campos.tipo; }
    if (ent === "parcelas") { campos.natureza ||= "Despesa"; campos.vencimento ||= hoje(); p.vezes = Math.max(1, Math.min(60, parseInt(c.vezes) || 1)); if (/^(sim|true|hoje|pago)$/i.test(c.pago || "") || c.pago === true) p.pago = campos.vencimento < hoje() ? campos.vencimento : hoje(); }
    if (ent === "producao" && !campos.titulo && campos.cliente) campos.titulo = campos.cliente;
    const precisa = [...e.f.filter((f) => f.ob && f.k !== "numero").map((f) => f.k), ...(["contratos", "orcamentos"].includes(ent) ? ["tipo"] : []), ...(ent === "contratos" ? ["total"] : ent === "parcelas" ? ["valor"] : [])]; for (const k of precisa) if (!campos[k]) { p.falta = k; p.pergunta = pedeCampo[k] || `Qual é o campo “${F(k)?.nome || k}”?`; break; }
    for (const f of e.f) if (campos[f.k] !== undefined) linha(f.nome, null, mostrar(f, campos[f.k]));
    if (ent === "contratos" && campos.total) { const L = fatiar(campos.total, p.vezes, p.primeira); linha("Pagamento", null, L.length > 1 ? `${L.length} parcelas de ${brl(L[0].valor)}, a primeira em ${dia(L[0].vencimento)}` : `À vista, em ${dia(p.primeira)}`); for (const [k, n] of [["telefone", "Telefone"], ["email", "E-mail"], ["documento", "CPF/CNPJ"]]) if (p.ficha[k]) linha(n, null, p.ficha[k]); }
    if (ent === "parcelas" && p.vezes > 1) linha("Repetição", null, `${p.vezes} vezes, uma por mês`); if (p.pago) linha("Situação", null, p.pago === hoje() ? "Pago hoje" : `Pago em ${dia(p.pago)}`);
    if (ent === "contratos" && !p.falta && !campos.data) p.nota = [p.nota, "Sem data do trabalho: dá para completar depois."].filter(Boolean).join(" "); p.titulo = e.novo; return p;
  }
  const L = a.alvo ? [a.alvo] : achar(ent, a.quem, a.qual, a.faz).filter((r) => a.faz !== "pagar" || !c.natureza || (r.natureza === "Despesa") === (c.natureza === "Despesa"));
  // "Muda o casamento do Hugo": pode ser orçamento ou contrato. Se não está em um, procura no outro.
  const par = { orcamentos: "contratos", contratos: "orcamentos" }[ent]; if (!L.length && par && !a.par && a.quem && a.faz === "mudar" && achar(par, a.quem, a.qual, a.faz).length) { const { valor, total, etapa, ...x } = c; return preparar({ ...a, tipo: par, par: 1, campos: { ...x, ...(valor || total ? { [par === "contratos" ? "total" : "valor"]: valor || total } : {}) } }); }
  if (!L.length) return { erro: a.quem || a.qual ? `Não encontrei ${e.um} de “${a.quem || a.qual}”.` : `De qual ${e.um} você está falando?`, faltaQuem: a };
  if (L.length > 1) { p.escolha = L.slice(0, 6); p.pergunta = `Encontrei ${L.length}. Qual deles?`; return p; }
  const r = p.alvo = db[ent].find((x) => x.id === L[0].id) || L[0]; p.titulo = nomeDe(ent, r);
  if (a.faz === "lixeira") { if (ent === "contratos" && assinado(r)) return { erro: "Este contrato já foi assinado. Abra o contrato para decidir o que fazer.", ver: [ent, r] }; linha("Mover para a lixeira", null, ent === "contratos" ? "Parcelas em aberto, tarefas e datas vão junto" : "Dá para restaurar depois"); return p; }
  if (a.faz === "pagar") { if (ent !== "parcelas") return { erro: "Só parcelas e contas podem ser marcadas como pagas." }; if (r.pago) return { erro: `${r.descricao} já está paga.` }; p.data = dataDe(c.data || c.pago || "", true) || hoje(); if (p.data > hoje()) p.data = hoje(); const v = dinheiroDe(c.valor || 0); p.valor = v && v < r.valor ? v : r.valor; p.forma = valorDe(ent, F("forma"), c.forma) || r.forma || ""; linha(r.natureza === "Despesa" ? "Pago em" : "Recebido em", null, dia(p.data)); linha("Valor", null, brl(p.valor)); if (p.valor < r.valor) linha("Fica em aberto", null, brl(r.valor - p.valor)); if (p.forma) linha("Forma", null, p.forma); return p; }
  if (ent === "contratos" && assinado(r)) return { erro: "Este contrato já foi assinado, então não mudo pelo chat. Abra para fazer um aditivo ou corrigir.", ver: [ent, r] };
  if (ent === "orcamentos" && campos.etapa === "Fechado") return preparar({ faz: "criar", tipo: "contratos", orc: r, campos: { ...c, cliente: r.cliente } }); if (ent === "orcamentos" && campos.etapa === "Perdido") return { erro: "Para marcar como não fechado, abra o orçamento e diga o motivo.", ver: [ent, r] };
  const barrado = fora.filter((k) => k in campos); for (const k of fora) delete campos[k];
  for (const f of e.f) if (f.k in campos) { if (String(r[f.k] ?? "") === String(campos[f.k])) delete campos[f.k]; else linha(f.nome, mostrar(f, r[f.k]), mostrar(f, campos[f.k])); }
  if (!p.linhas.length) return barrado.length ? { erro: "Isso eu não mudo pelo chat, porque mexe em valores ou vínculos. Abra para alterar.", ver: [ent, r] } : { erro: Object.keys(c).length ? `Em “${nomeDe(ent, r)}” já está assim, ou não entendi o novo valor.` : "O que você quer mudar?", ver: [ent, r] };
  return p;
}
// Cliente novo no mesmo pedido que um contrato entra pela ficha do contrato, para não nascer em dobro.
export function juntar(L) { const ct = L.find((a) => a.faz === "criar" && a.tipo === "contratos"); if (!ct) return L; return L.filter((a) => { if (a === ct || a.faz !== "criar" || a.tipo !== "clientes") return true; const n = a.campos?.nome; if (n && ct.campos.cliente && norm(n) !== norm(ct.campos.cliente)) return true; ct.campos = { telefone: a.campos.telefone, email: a.campos.email, documento: a.campos.documento, ...ct.campos, cliente: ct.campos.cliente || n }; return false; }); }
export const executar = (P) => anotar(async () => { let ultimo = null; for (const p of P) {
  const { ent, campos: c, alvo: r } = p;
  if (p.faz === "lixeira") await paraLixeira(ent, r); else if (p.faz === "pagar") await pagarParcela(r, { data: p.data, valor: p.valor, forma: p.forma });
  else if (p.faz === "mudar") { await salvarReg(ent, { ...r, ...c }, r); ultimo = [ent, r.id]; }
  else if (ent === "contratos") { const { total, produto, ...x } = c, k = contratoNovo({ fechado: hoje(), hora: "", fim: "", local: "", origem: "", data: "", obs: "", servico: servicoDe(c.tipo), ...x, tipo: c.tipo || cfg.tipos[0] || "", titulo: c.titulo || [c.tipo, c.cliente].filter(Boolean).join(" "), produto: produto || "", numero: numeroNovo(), total, itens: [{ nome: produto || c.tipo || "Serviço contratado", valor: total }], desconto: 0, vendas: [] }, { orc: p.orc || undefined, ficha: p.ficha, parcelas: fatiar(total, p.vezes, p.primeira) }); await gravar(k); ultimo = [ent, k[0].reg.id]; }
  else if (ent === "parcelas") await lancar({ conta: "Empresa", categoria: "", forma: "", obs: "", cliente: "", ...c, pago: p.pago || "" }, p.vezes, false);
  else { const x = novo(ent, { ...{ clientes: { pessoa: "Pessoa Física", status: "Ativo", criado: hoje() }, orcamentos: { etapa: "Novo", criado: hoje(), tipo: cfg.tipos[0] || "" }, agenda: { hora: "", fim: "", local: "", repete: "Não se repete", obs: "" }, producao: { etapa: colunas()[0], prioridade: "Média", tags: "", obs: "", subtarefas: [] }, equipamentos: { categoria: CATS_EQ.at(-1), qtd: 1, situacao: "Disponível" }, produtos: { tipo: "Pacote" } }[ent], ...c }).reg; await salvarReg(ent, x, null); ultimo = [ent, x.id]; }
} return ultimo; });
/* ---------- dados que não saem do sistema ---------- */
export function mascarar(t) { const M = {}, n = {}; const troca = (s, re, k) => s.replace(re, (x) => { const c = `[${k}${(n[k] = (n[k] || 0) + 1)}]`; M[c] = x.trim(); return c; }); let s = String(t);
  s = troca(s, /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "EMAIL"); s = troca(s, /\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/gi, "CHAVE"); s = troca(s, /\b\d{2}\.?\d{3}\.?\d{3}\/\d{4}-?\d{2}\b|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, "CPF"); s = s.replace(/\b(cpf|cnpj)([\s:]*)(\d{11}|\d{14})\b/gi, (x, a, b, d) => a + b + troca(d, /\d+/, "CPF")); s = troca(s, /(?:\+?55\s*)?\(?\b\d{2}\)?\s*9?\s?\d{4}[-\s.]?\d{4}\b/g, "TEL"); s = troca(s, /\b\d{11,14}\b/g, "CPF"); return [s, M]; }
export const desmascarar = (x, M) => (typeof x === "string" ? x.replace(/\[(?:EMAIL|CHAVE|CPF|TEL)\d+\]/g, (k) => M[k] ?? "") : Array.isArray(x) ? x.map((y) => desmascarar(y, M)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, desmascarar(v, M)])) : x);
/* ---------- regras: resolvem os pedidos diretos sem IA ---------- */
const PARA = new Set("cadastra cadastre cadastrar cria crie criar marca marque marcar agenda agende agendar muda mude mudar troca troque altera altere passa passe coloca coloque lanca lance adiciona adicione novo nova registra registre reuniao cliente contrato orcamento despesa receita parcela hoje amanha sexta segunda terca quarta quinta sabado domingo whatsapp instagram r por para o a ele ela apaga apague exclui remove quente morno frio".split(" "));
export function nomeEm(t) {
  const n = " " + norm(t).replace(/[^\p{L}\p{N}]/gu, " ") + " ", C = [...new Set(["clientes", "orcamentos", "contratos", "agenda", "producao", "parcelas"].flatMap((k) => db[k].map((r) => r.nome || r.cliente)).filter(Boolean))].filter((x) => n.includes(" " + norm(x) + " ")).sort((a, b) => b.length - a.length); if (C[0]) return C[0];
  const m = String(t).match(/\p{Lu}[\p{L}'’]+(?:\s+(?:(?:e|de|da|do|dos|das)\s+)?\p{Lu}[\p{L}'’]+)*/gu) || [], T = new Set([...cfg.tipos, ...cfg.origens, ...MESL].map(norm));
  for (const x of m) { const w = x.split(/\s+/); while (w.length && (PARA.has(norm(w[0])) || ["e", "de", "da", "do"].includes(norm(w[0])))) w.shift(); const y = w.join(" "); if (y && !T.has(norm(y))) return y; }
  const k = String(t).match(/(?:cliente|cadastr\w*|para|pra|com|d[ao]s?)\s+(?:(?:o|a|os|as|cliente|novo|nova)\s+)*([\p{L}][\p{L} ]{1,40}?)(?=\s*(?:,|\d|\(|$|\s(?:casamento|ensaio|anivers[aá]rio|15 anos|evento|telefone|whats|dia|por|no|na|em|para|pra|as|às|como|amanh[aã]|hoje|sexta|segunda|ter[cç]a|quarta|quinta|s[aá]bado|domingo)(?![\p{L}])))/iu)?.[1]?.trim();
  return k && !k.split(" ").some((w) => PARA.has(norm(w))) ? k.replace(/(^|\s)(\p{L})(\p{L}*)/gu, (x, a, b, c) => (["e", "de", "da", "do", "dos", "das"].includes((b + c).toLowerCase()) ? a + (b + c).toLowerCase() : a + b.toUpperCase() + c)) : "";
}
const qualTipo = (n) => [["equipamentos", /equipamento|camera|lente|drone|microfone|tripe/], ["parcelas", /despesa|receita|gastei|gasto|paguei|lancamento|parcela|boleto|\bconta\b/], ["contratos", /contrato|fechou|fechei|fechamos/], ["orcamentos", /orcamento|\blead\b|proposta|pedido de/], ["agenda", /reuniao|compromisso|visita|agenda|\bmarca(r|)\b.*\b(as|dia|para)\b/], ["producao", /tarefa|producao|edicao|\bfilme\b|\balbum\b|entrega/], ["produtos", /produto|pacote/], ["clientes", /cliente|cadastr|telefone|e-?mail|\bcpf\b/]].find(([, r]) => r.test(n))?.[0] || "";
export function camposEm(t, ent) {
  const n = norm(t), L = lerColado(t), c = {}, v = dinheiroDe(t), d = dataDe(t, ent === "parcelas"), h = horaDe(SEMN(t).replace(/r\$\s*[\d.,]+/gi, "")), x = n.match(/\b(\d{1,2})\s*(?:x\b|vezes|parcelas)/);
  for (const k of ["telefone", "email", "documento", "instagram", "cep"]) if (L[k]) c[k] = L[k]; if (!c.telefone) { const m = t.match(/\b\d{2}\s?9?\d{4}[-\s]?\d{4}\b/); if (m) c.telefone = tel(m[0]); } if (L.nome) c.nome = L.nome;
  const tipo = cfg.tipos.find((y) => n.includes(norm(y))); if (tipo) c.tipo = tipo; const o = cfg.origens.find((y) => new RegExp(`(pelo|pela|por|do|via|veio d[oa]) ${norm(y)}`).test(n)); if (o) c.origem = o;
  if (v) c[ent === "contratos" ? "total" : "valor"] = v; if (d) c[{ parcelas: "vencimento", producao: "vencimento", equipamentos: "volta" }[ent] || "data"] = d; if (h) c.hora = h; if (x) c.vezes = x[1]; const q = n.match(/\b(quente|morno|frio)\b/); if (q) c.temperatura = q[1];
  const pr = n.match(/primeira (?:parcela )?(?:em |no |para )?((?:dia )?[\w/ ]{1,20})/); if (pr && dataDe(pr[1])) { c.primeira = dataDe(pr[1]); const s = norm(t).replace(pr[0], ""); if (c.data === c.primeira) { const y = dataDe(s); if (y) c.data = y; else delete c.data; } } return c;
}
// Devolve { acoes, certo }. "certo" só é verdadeiro quando o pedido é um só e direto; senão a IA, se estiver ligada, lê também.
export function regras(t, ultimo = "") {
  const n = norm(t), quem = nomeEm(t) || (/\b(ela|ele|dela|dele|deles|esse|essa)\b/.test(n) ? ultimo : ""), curto = t.length < 170 && !/\n/.test(t), ent = qualTipo(n), um = (a, certo = true) => ({ acoes: [a], certo: certo && curto && !/,? e (marca|cria|cadastra|lanca|muda|agenda|passa)/.test(n) });
  if (/\b(apag|exclu|remov|delet)\w*/.test(n)) return um({ faz: "lixeira", tipo: ent || "clientes", quem, qual: n.match(/parcela (\d+)/)?.[0] || "", campos: {} }, !!ent && !!quem);
  if ((/\b(pagou|recebi|quitou|quitad[ao])\b/.test(n) || /\b(marca|coloca|registra|da baixa|baixa)\b.*\b(pag[oa]s?|recebid[ao]|baixa)\b/.test(n)) && !/\blanca/.test(n)) return um({ faz: "pagar", tipo: "parcelas", quem, qual: n.match(/parcela (\d+)/)?.[0] || n.match(/(\d+)[aª] parcela/)?.[0] || (quem ? "" : n.replace(/.*\b(?:conta|despesa|boleto)s? (?:d[aeo]s? )?/, "").replace(/\b(como|pag[oa]|hoje)\b.*/, "").trim()), campos: { ...(dataDe(t, true) ? { data: dataDe(t, true) } : {}), ...(FORMA(n) ? { forma: FORMA(n) } : {}) } }, !!quem);
  if (/^(por favor,? )?(muda|mude|mudar|troca|troque|altera|altere|atualiza|atualize|passa|passe|corrige|corrija|remarca|remarque|adia|adiantar?|emprestei|emprestamos|empresta|devolveram|devolveu|coloca|coloque|marca|marque)\b/.test(n) && !(ent === "agenda" && /^(marca|marque|coloca)/.test(n) && !db.agenda.some((x) => x.data >= hoje() && quem && norm(x.titulo + " " + x.cliente).includes(norm(quem)) && /\b(para|pra)\b/.test(n) && !/\b(marca|marque)\b/.test(n)))) {
    const eq = db.equipamentos.find((x) => n.includes(norm(x.nome))); if (eq) { const s = [["Emprestado", /emprest/], ["Em conserto", /conserto|manutencao|assistencia/], ["Em uso", /em uso/], ["Disponível", /disponivel|voltou|devolv/]].find(([, r]) => r.test(n))?.[0], com = t.match(/(?:para|pra|com|ao|à)\s+(?:o |a )?(\p{Lu}[\p{L} ]+?)(?=\s+(?:até|dia|por)|[,.]|$)/u)?.[1]; return um({ faz: "mudar", tipo: "equipamentos", alvo: eq, campos: { ...(s ? { situacao: s } : {}), ...(s === "Disponível" ? {} : com ? { com } : {}), ...(dataDe(t) ? { volta: dataDe(t) } : {}) } }); }
    const c = camposEm(t, ent), col = colunas().find((x) => new RegExp(`\\b${norm(x).replace(/[^\w ]/g, ".")}\\b`).test(n)), et = cfg.etapas.find((x) => n.includes(norm(x.nome)))?.nome;
    if (c.temperatura) return um({ faz: "mudar", tipo: "orcamentos", quem, campos: { temperatura: c.temperatura } }, !!quem); if (col && !["orcamentos", "agenda", "parcelas"].includes(ent)) return um({ faz: "mudar", tipo: "producao", quem, campos: { etapa: col } }, !!quem); if (et) return um({ faz: "mudar", tipo: "orcamentos", quem, campos: { etapa: et } }, !!quem);
    if (["telefone", "email", "documento", "instagram", "cep"].some((k) => c[k])) return um({ faz: "mudar", tipo: "clientes", quem, campos: Object.fromEntries(Object.entries(c).filter(([k]) => ["telefone", "email", "documento", "instagram", "cep"].includes(k))) }, !!quem);
    if (ent === "orcamentos" || c.valor) return um({ faz: "mudar", tipo: ent || "orcamentos", quem, campos: c }, !!quem && !!ent); if (/entrega|prazo/.test(n)) return um({ faz: "mudar", tipo: "producao", quem, campos: { vencimento: c.data || c.vencimento } }, !!quem);
    if (c.data || c.hora || c.vencimento) return um({ faz: "mudar", tipo: ["contratos", "parcelas"].includes(ent) ? ent : "agenda", quem, qual: n.match(/parcela (\d+)/)?.[0] || "", campos: c }, !!quem && !!ent); return um({ faz: "mudar", tipo: ent || "clientes", quem, campos: c }, false);
  }
  const cria = /\b(cadastr|cri[ae]|adicion|lanc|registr|nov[oa]\b|agend|marc|coloc|abr[ae]|inclu|fechou|fechei|fechamos|gastei|paguei)/.test(n); if (!cria && !lerColado(t).nome) return { acoes: [], certo: false };
  const ti = ent || "clientes", c = camposEm(t, ti);
  if (ti === "parcelas") { c.natureza = /receita|recebi|entrada/.test(n) ? "Receita" : "Despesa"; const d = t.match(/(?:reais|r\$\s*[\d.,]+|\d)\s*(?:com|de|do|da|em|no|na)\s+(?!\d)([\p{L}][\p{L} ]+?)(?=\s+(?:hoje|ontem|amanh|dia|no dia|em \d|para|pra|vence|que)|[,.]|$)/iu)?.[1] || t.match(/(?:despesa|receita|conta|boleto)\s+(?:com|de|do|da)\s+(?!r\$|\d)([\p{L}][\p{L} ]+?)(?=\s+(?:de|por|hoje|ontem|dia|no valor|r\$)|[,.\d]|$)/iu)?.[1]; if (d) c.descricao = d[0].toUpperCase() + d.slice(1); if (/paguei|gastei|\bpag[oa]\b/.test(n)) c.pago = "sim"; return um({ faz: "criar", tipo: ti, campos: c }, !!c.descricao && !!c.valor); }
  if (ti === "equipamentos") { const k = t.replace(/^.*?\b(?:adicion\w*|cadastr\w*|compr\w*|registr\w*|inclu\w*|nov[oa])\s+/i, "").replace(/^(?:uma?|o|a|\d+|equipamento|c[âa]mera|lente|drone)\s+/i, "").replace(/^(?:uma?|o|a|c[âa]mera|lente|drone)\s+/i, "").replace(/\s*(?:nos?|aos?) equipamentos?.*$/i, "").replace(/\s*(?:,|\bpor\b|\bde r\$|\bno valor|\bvalor|r\$).*$/i, "").trim(); if (k) c.nome = k; delete c.telefone; c.categoria = CATS_EQ.find((y) => n.includes(norm(y))) || (/camera/.test(n) ? "Câmera" : undefined); return um({ faz: "criar", tipo: ti, campos: c }, !!k && k.length < 60); }
  c[ti === "clientes" || ti === "produtos" ? "nome" : "cliente"] = quem || c.nome || undefined; if (ti === "agenda") { const y = ["Reunião", "Ensaio", "Entrega", ...cfg.tipos].find((z) => n.includes(norm(z))); if (/visita/.test(n)) c.titulo = "Visita" + (quem ? ` com ${quem}` : ""); c.tipo = y || "Reunião"; }
  const extra = ti === "clientes" && c.tipo && (c.data || c.valor) ? [{ faz: "criar", tipo: "orcamentos", campos: { ...c, cliente: c.nome, nome: undefined } }] : [], r = um({ faz: "criar", tipo: ti, campos: c }, !!quem && !!ent); r.acoes.push(...extra); return r;
}
const FORMA = (n) => (/\bpix\b/.test(n) ? "Pix" : /dinheiro/.test(n) ? "Dinheiro" : /debito/.test(n) ? "Cartão de débito" : /credito|cartao/.test(n) ? "Cartão de crédito" : /transfer/.test(n) ? "Transferência" : /boleto/.test(n) ? "Boleto" : "");
