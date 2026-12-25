// Chat que cadastra e altera pelos pedidos. Mostra o que vai mudar, salva quando a pessoa confirma e permite desfazer.
import { botaoVoz } from "./voz.js?v=38";
import { pode, mostra, h, gere, brl, cfg, sess, conta, hoje, norm, db, colunas, salvarCfg, funil, E, desfazer, DEMO } from "./nucleo.js?v=38";
import { ic, bt, bi, janela, fechar, tentar, toast } from "./ui.js?v=38";
import { ver } from "./fichas.js?v=38";
import { gerarDoc } from "./fichas.js?v=38";
import { ligarTelas, pedidoDe, entregar, informar, abrirTela } from "./entregas.js?v=38";
import { limpa, entende, pedidoNovo, ligarEntende, ligarEnvio, ideias, sobre } from "./entende.js?v=38";
import { ACEITA, ErroArq, lerArquivo } from "./arquivos.js?v=38";
import { deTabela, deTexto, tipoArquivo, nomeEm, preparar, juntar, executar, regras, camposEm, nomeDe, valorDe, dataDe, mascarar, desmascarar } from "./pedidos.js?v=38";
let falas = [], pend = null, dono0 = "", ultimo = "", espera = null, anexos = [], d = null, rol, ocupado = false, responder = () => null, semIA = "";
export const ligarAssistente = (f, x) => { responder = f; ligarTelas({ ...x, fecha: (g) => { if (d?.open) fechar(d); g(); }, ir: irPara }); ligarEntende({ ...x, ir: irPara, fecha: (g) => { if (d?.open) fechar(d); g(); } }); ligarEnvio((t) => enviar(t)); };
// Tela fora do menu: a pessoa recebe a explicação, em vez de cair no Início sem saber por quê.
const semTela = (k) => { const b = k.split("/")[0]; return mostra(b) ? "" : pode(b) ? "Essa tela está fora do seu menu. Para usar, ligue em Configurações, Ramo e menu." : "Essa função ainda não está disponível."; };
const irPara = (k) => { const n = semTela(k); if (n) return toast(n); if (d?.open) fechar(d); location.hash = "#/" + k; };
const ligada = () => pode("ia") && cfg.iaChat === true, limpar = () => { falas = []; pend = null; espera = null; anexos = []; ultimo = ""; semIA = ""; ultR = null; };
const diz = (...k) => { const x = { de: "ia", el: h("div", { class: "cvb as-b" }, ...k), t: k.filter((y) => typeof y === "string").join(" ") || k[0]?.textContent || "" }; falas.push(x); pintar(); return x; };
const fala = (t, ...k) => diz(h("p", {}, t), ...k), rapidas = (L) => h("div", { class: "as-r" }, L.map(([t, f]) => h("button", { type: "button", onclick: (e) => { e.currentTarget.parentElement.replaceChildren(); f(); } }, t)));
function pintar() { if (!rol) return; rol.replaceChildren(...(falas.length ? falas.map((x) => x.el) : [inicio()])); rol.scrollTop = rol.scrollHeight; }
const EX = ["Cadastra a Ana Souza, (00) 90000-0000, casamento dia 12/09", "Gastei 50 de uber, 120 de almoço e 300 de gasolina", "Quanto gastei este mês?", "Quero o relatório financeiro em PDF"];
const MAXL = 3;   // acima disso, os cadastros aparecem resumidos, um por linha
const inicio = () => h("div", { class: "cvv as-i" }, h("i", {}, ic("raio")), h("h3", {}, "O que você precisa?"), h("p", { class: "fraco" }, "Cadastre, altere, pergunte ou peça um arquivo. Também leio PDF, Word e planilha pelo clipe."), h("div", {}, EX.map((t) => h("button", { type: "button", onclick: () => enviar(t) }, t))));
/* ---------- preparar, perguntar e confirmar ---------- */
function seguir() {
  const P = []; for (let i = 0; i < pend.acoes.length; i++) {
    const p = preparar(pend.acoes[i]);
    if (pend.arquivo && (p.erro || (p.falta && p.falta !== "tipo" && pend.acoes.length > MAXL))) { p.igual ? (pend.iguais = (pend.iguais || 0) + 1) : (pend.fora = (pend.fora || 0) + 1); pend.acoes.splice(i--, 1); continue; }
    if (p.erro) { if (p.faltaQuem && !pend.acoes[i].vez) { pend.falta = { i, k: "quem" }; return fala(p.erro + " Escreva o nome.", desistir()); } pend.acoes.splice(i--, 1); fala(p.erro, p.ver && h("div", { class: "as-p" }, bt("Abrir", () => { fechar(d); ver(...p.ver); }))); continue; }
    if (p.escolha) { const n = i, meu = pend; pend.falta = { i, k: "escolha", L: p.escolha, ent: p.ent }; return fala(p.pergunta, rapidas([...p.escolha.map((r) => [nomeDe(p.ent, r), () => { if (pend !== meu) return; pend.acoes[n].alvo = r; pend.falta = null; seguir(); }]), ["Nenhum destes", cancelar]])); }
    if (p.falta) { pend.falta = { i, k: p.falta, ent: p.ent }; const dt = E[p.ent].f.find((f) => f.k === p.falta)?.t === "date", R = dt ? ["Hoje", "Amanhã"] : p.falta === "tipo" ? cfg.tipos : null; return fala(p.pergunta, R && rapidas(R.map((x) => [x, () => enviar(x)])), desistir()); }
    P.push(p);
  }
  pend.falta = null; if (!P.length) { if (pend.arquivo) fala(pend.iguais ? "Li o arquivo. Tudo o que está nele já está cadastrado." : "Li o arquivo, mas faltam dados para cadastrar, como o nome ou o valor."); pend = null; return; } pend.pronto = P; cartao(P);
}
const desistir = () => h("button", { type: "button", class: "limpar", onclick: (e) => { e.currentTarget.remove(); cancelar(); } }, "Deixar para lá"), cancelar = () => { if (!pend) return; pend.fecha?.("Cancelado"); pend = null; fala("Tudo bem. Nada foi alterado."); };
function cartao(P) {
  if (P.length > MAXL) return lote(P);
  pend.fecha?.("Substituído"); const pe = h("div", { class: "as-p" }), meu = pend, fecha = (t) => { pe.replaceChildren(h("small", {}, t)); };
  const el = h("div", { class: "as-c" }, P.map((p) => h("section", {}, h("h4", {}, { criar: p.titulo, mudar: `Alterar: ${p.titulo}`, pagar: `Dar baixa: ${p.titulo}`, lixeira: p.titulo }[p.faz]), p.nota && h("p", { class: "fraco" }, p.nota), h("dl", {}, p.linhas.map(([n, a, v]) => h("div", {}, h("dt", {}, n), h("dd", {}, a != null && h("s", {}, a), a != null && ic("dir"), h("span", {}, v))))))), pe);
  meu.fecha = fecha; pe.append(bt("Cancelar", cancelar, "vai"), bt("Confirmar", () => confirmar(meu), "p", "certo")); diz(h("p", {}, P.length > 1 ? `Vou fazer ${P.length} coisas. Confira:` : "Confira antes de salvar:"), el);
}
async function confirmar(meu) {
  if (ocupado || pend !== meu || !meu.pronto) return; ocupado = true;
  const r = await tentar(() => executar(meu.pronto)); ocupado = false; if (!r) return;
  if (r.erro) { meu.fecha("Não terminou"); pend = null; console.error(r.erro); return fala(r.L.length ? "Uma parte foi salva e outra não. Você pode desfazer o que entrou." : "Não consegui salvar. Nada foi alterado. Tente de novo.", r.L.length ? volta(r) : null); }
  const p = meu.pronto.at(-1); ultimo = p.campos?.cliente || p.campos?.nome || p.alvo?.cliente || p.alvo?.nome || ultimo; meu.fecha("Confirmado"); pend = null;
  const x = r.valor && db[r.valor[0]].find((y) => y.id === r.valor[1]); const n = meu.pronto.length; fala(n > 1 ? `Pronto, ${n} itens salvos.` : "Pronto, está salvo.", h("div", { class: "as-p" }, x && n === 1 && bt("Abrir", () => { fechar(d); ver(r.valor[0], x); }), x && r.valor[0] === "contratos" && bt("Preparar contrato", () => { fechar(d); gerarDoc(x, "contrato"); }, "", "contratos"), x && n > 1 && bt("Ver na tela", () => { fechar(d); location.hash = "#/" + r.valor[0]; }), volta(r)));
}
// Primeiro nome de um cliente só vira o nome completo do cadastro, para ficar ligado a ele.
const cheio = (a) => { const q = a.campos?.cliente; if (!q || a.faz !== "criar") return a; const n = norm(q), N = [...new Set([...db.clientes.map((c) => c.nome), ...db.contratos.map((c) => c.cliente)])].filter((x) => x && (norm(x) === n || new RegExp(`(^| )${n.replace(/[^\p{L}\p{N} ]/gu, ".")}( |$)`, "u").test(norm(x)))); return N.length === 1 && N[0] !== q ? { ...a, campos: { ...a.campos, cliente: N[0], ...(a.campos.titulo?.endsWith(q) ? { titulo: a.campos.titulo.slice(0, -q.length) + N[0] } : {}) } } : a; };
let ultR = null; const voltar = async (r, b) => { const n = await tentar(() => desfazer(r.L)); if (n === null || n === false) return; ultR = null; b?.remove(); fala(n.pulou ? "Desfiz o que dava. Alguém já tinha mexido em uma parte, e essa ficou como está." : "Desfeito. Voltou ao que era."); }, volta = (r) => { ultR = r; return bt("Desfazer", (e) => voltar(r, e.currentTarget), "", "girar"); };
/* ---------- entender ---------- */
const consultas = { urgente: "urgente", receber: "receber", pagar: "pagar", entregas: "entregas", responder: "responder" };
const mostra1 = (k) => { const r = responder(consultas[k]); if (!r) return false; diz(h("p", {}, r[0]), h("div", { class: "as-l", onclick: () => fechar(d) }, r[1].slice(0, 6))); return true; };
// Muitos cadastros de uma vez: uma linha para cada, com o que será salvo e um x para tirar.
function lote(P) {
  pend.fecha?.("Substituído"); const meu = pend, pe = h("div", { class: "as-p" }), cx = h("div", { class: "as-lt" }), tit = h("p", {}), conf = bt("", () => confirmar(meu), "p", "certo"); meu.fecha = (t) => { pe.replaceChildren(h("small", {}, t)); cx.classList.add("feito"); };
  const conta1 = () => { const n = meu.pronto.length, ent = [...new Set(meu.pronto.map((p) => E[p.ent].nome.toLowerCase()))].join(" e "); tit.textContent = `Encontrei ${n} para salvar em ${ent}. Confira a lista:`; conf.lastChild.textContent = `Confirmar ${n}`; };
  for (const p of P) { const c = p.campos, v = c.preco ?? c.total ?? c.valor, l = h("details", {}, h("summary", {}, h("span", {}, h("b", {}, p.faz === "criar" ? c.nome || c.descricao || c.cliente || c.titulo : p.titulo), h("small", {}, [p.faz === "mudar" && "atualizar", c.natureza, c.telefone, c.vencimento && !c.natureza ? "" : c.vencimento?.split("-").reverse().join("/"), c.tipo].filter(Boolean).join(", "))), v ? h("b", {}, brl(v)) : null, h("button", { type: "button", class: "bi", title: "Tirar da lista", "aria-label": "Tirar da lista", onclick: (e) => { e.preventDefault(); if (pend !== meu || !meu.pronto) return; const i = meu.pronto.indexOf(p); if (i < 0) return; meu.pronto.splice(i, 1); meu.acoes.splice(i, 1); l.remove(); meu.pronto.length ? conta1() : cancelar(); } }, ic("x"))), h("dl", {}, p.linhas.map(([n, a, x]) => h("div", {}, h("dt", {}, n), h("dd", {}, a != null && h("s", {}, a), a != null && ic("dir"), h("span", {}, x)))))); cx.append(l); }
  pe.append(bt("Cancelar", cancelar, "vai"), conf); conta1(); const av = [meu.iguais && `${meu.iguais} já ${meu.iguais === 1 ? "estava cadastrado" : "estavam cadastrados"}.`, meu.fora && `${meu.fora} sem os dados necessários ${meu.fora === 1 ? "ficou" : "ficaram"} de fora.`, meu.corte && "O arquivo é longo: li o começo. Envie o restante em outro arquivo."].filter(Boolean).join(" "); diz(tit, av && h("p", { class: "fraco" }, av), cx, pe);
}
/* ---------- responder e receber arquivo ---------- */
function responde(r) {
  if (!r) return false; const L = r.linhas || [], cx = h("div", { class: "as-l" }, L.slice(0, 6)); espera = r.falta || null;
  diz(h("p", { class: "as-t" }, r.texto), r.escolha && rapidas(r.escolha.map(([t, f]) => [t, () => responde(f())])), L.length > 0 && cx, L.length > 6 && h("button", { type: "button", class: "limpar", onclick: (e) => { e.currentTarget.remove(); cx.append(...L.slice(6, 200)); } }, `Ver mais ${Math.min(L.length, 200) - 6}`), r.botoes?.some(Boolean) && h("div", { class: "as-p" }, r.botoes)); return true;
}
const contratoSem = (t, quem) => { const c = camposEm(t, "contratos"); delete c.nome; pend?.fecha?.("Substituído"); pend = { acoes: [{ faz: "criar", tipo: "contratos", campos: { ...c, cliente: quem } }] }; fala(`${quem} ainda não tem contrato cadastrado. Vou montar com você.`); seguir(); };
const lendo = (t) => { const p = h("div", { class: "cvb as-b as-e", role: "status" }, h("i"), h("i"), h("i"), h("span", {}, t)); falas.push({ de: "s", el: p }); pintar(); return () => { falas = falas.filter((x) => x.el !== p); pintar(); }; };
async function receber(A, t) {
  const nomes = A.map((a) => a.name).join(", "); falas.push({ de: "eu", t: t || "Enviei um arquivo", el: h("div", { class: "cvb eu0" }, A.map((a) => h("p", { class: "as-f" }, ic("anexo"), a.name)), t && h("p", {}, t)) }); ocupado = true; const fim = lendo("Lendo o arquivo"), eu = sess.uid + (sess.empresa?.id || ""); let acoes = [], corte = false, ia = ligada() && !semIA, tx = "", er = "";
  try {
    const L = []; for (const a of A) L.push(await lerArquivo(a)); const dica = tipoArquivo(t) || tipoArquivo(nomes); tx = L.map((x) => x.texto).join("\n\n"); const tabela = () => L.flatMap((x) => x.tabelas.flatMap((T) => deTabela(T, dica)));
    if (L.every((x) => !/\.docx$/i.test(x.nome))) acoes = tabela();   // planilha com títulos nas colunas não precisa de IA
    if (!acoes.length && ia) { const P = []; let r = tx; while (r && P.length < 3) { let k = r.length > 9000 ? r.lastIndexOf("\n", 9000) : r.length; if (k < 3000) k = Math.min(9000, r.length); P.push(r.slice(0, k)); r = r.slice(k).trim(); } corte = !!r; for (const p of P) { const x = await pelaIA(t || "Cadastre o que está no arquivo.", p); acoes.push(...(x.acoes || []).filter((y) => y.faz === "criar").map((y) => ({ ...y, arquivo: 1 }))); } }
    if (!acoes.length) acoes = tabela(); if (!acoes.length) acoes = deTexto(tx, dica);
  } catch (e) { if (e instanceof ErroArq) er = e.message; else { console.error("arquivo", e.message); if (/429/.test(e.message)) semIA = "cota"; if (!acoes.length && tx) acoes = deTexto(tx, tipoArquivo(t) || tipoArquivo(nomes)); ia = false; } }
  ocupado = false; fim(); if (eu !== dono0) return; if (er) return fala(er); if (semIA === "cota") fala("A cota de IA de hoje acabou. Li o arquivo sem ela, então confira com mais atenção.");
  if (!acoes.length) return fala(ia ? "Li o arquivo, mas não encontrei nada para cadastrar. Diga o que ele tem, como “são os meus produtos”." : "Li o arquivo, mas não reconheci os dados. Em planilha, a primeira linha precisa ter os títulos, como Nome e Valor.", pode("ia") && !ligada() && sess.papel === "dono" && h("div", { class: "as-p" }, bt("Ligar a IA para ler melhor", ligarIA, "", "raio")));
  pend?.fecha?.("Substituído"); pend = { acoes: juntar(acoes).slice(0, 200), arquivo: nomes, corte }; seguir();
}
async function pelaIA(t, arquivo) {
  const M = {}, H = falas.slice(-8, -2).filter((x) => x.t && x.de !== "s").map((x) => ({ de: x.de, t: x.t.slice(0, 500) })); let n = 0;
  const tira = (s) => { let [y, m] = mascarar(s); for (const k in m) { const z = k.replace(/\d+/, () => ++n); y = y.replace(k, "\u0001" + z.slice(1)); M[z] = m[k]; } return y.replace(/\u0001/g, "["); };
  const atual = pend?.acoes ? tira(JSON.stringify(pend.acoes.map(({ faz, tipo, quem, qual, campos }) => ({ faz, tipo, quem, qual, campos })))) : "";
  const r = await conta.ia("conversa", { texto: tira(t).slice(0, 4000), ...(arquivo ? { arquivo: tira(arquivo).slice(0, 12000) } : { antes: H.map((x) => ({ ...x, t: tira(x.t) })), atual: atual.slice(0, 2000) }), sobre: tira(ultimo), listas: { tipos: cfg.tipos, origens: cfg.origens, etapas: funil().map((x) => x[0]), producao: colunas(), categorias: cfg.categorias } }); return desmascarar(r, M);
}
async function enviar(t) {
  t = String(t || "").trim(); if (ocupado) return; if (anexos.length) { const A = anexos; anexos = []; pintaAnexo(); return receber(A, t); } if (!t) return; falas.push({ de: "eu", t, el: h("div", { class: "cvb eu0" }, h("p", {}, t)) }); pintar(); t = limpa(t); const n = norm(t), novo1 = pedidoNovo(t);
  if (/^(desfaz|desfazer|desfaca|volta atras)\b/.test(n) && ultR) { const x = ultR; ultR = null; return voltar(x); }
  const esp = espera; espera = null; if (esp && !novo1 && t.length < 60 && !/^(cancel|deixa|nao|esquece)/.test(n)) { const r = esp === "cliente" ? informar("cliente", t, "") : entregar(esp, t, ""); if (r) return responde(r); return contratoSem("", t); }
  const E1 = !(pend?.pronto && /^(muda|troca|altera|corrige|na verdade|nao,|e |o |a |com )/.test(n) && !regrasNova(t)) && !(pend?.falta && !novo1) && entende(t, ultimo);
  if (E1) { const q = nomeEm(t); if (q) ultimo = q; if (E1.ir) return semTela(E1.ir) ? fala(semTela(E1.ir)) : irPara(E1.ir); if (E1.k) return mostra1(E1.k); if (E1.r) return responde(E1.r); pend?.fecha?.("Substituído"); pend = { acoes: juntar(E1.acoes.map(cheio)) }; seguir(); if (E1.nota && pend?.pronto) fala(E1.nota); return; }
  const ped = pedidoDe(t, ultimo); if (ped) { const q = nomeEm(t) || ultimo, r = ped(); if (nomeEm(t)) ultimo = nomeEm(t); if (r) return responde(r); if (q && /contrato/.test(n)) return contratoSem(t, q); }
  if (pend?.pronto && pend.acoes.length > MAXL && noLote(t, n)) return;
  const pq = responder(null, n), R = regras(t, ultimo), pergunta = pq && (!R.acoes.length || /\?|^(quanto|quem|qual|quais|o que|tenho)\b/.test(n));
  if (pend?.falta && !pergunta && !R.certo && !(novo1 && R.acoes.length) && !(pend.falta.k === "quem" && (t.length > 50 || /\d{3}|@|\n/.test(t))) && !/^(cancel|deixa|nao quero|esquece)/.test(n)) {
    const f = pend.falta, a = pend.acoes[f.i]; if (f.k === "quem") { a.quem = t.slice(0, 80); a.vez = 1; return seguir(); }
    if (f.k === "escolha") { const L = f.L.filter((r) => norm(nomeDe(f.ent, r)).includes(n)); if (L.length === 1) { a.alvo = L[0]; pend.falta = null; return seguir(); } if (t.length < 40) return fala("Toque em uma das opções acima, ou faça outro pedido.", desistir()); }
   else { const v = valorDe(f.ent, E[f.ent].f.find((x) => x.k === f.k), t); if (v !== undefined && t.length < 120) { a.campos[f.k] = v; if (pend.arquivo && f.k === "tipo") for (const x of pend.acoes) if (["contratos", "orcamentos"].includes(x.tipo) && !x.campos.tipo) x.campos.tipo = v; return seguir(); } if (t.length < 40) return fala("Não entendi. Pode escrever de outro jeito?", desistir()); }
  }
  if (pend && /^(cancel|nao\b|deixa|esquece)/.test(n) && n.length < 25) return cancelar(); if (pend?.pronto && /^(sim|confirm|pode|ok|isso|certo|salva)/.test(n) && n.length < 25) return confirmar(pend);
  if (pergunta) return mostra1(pq);
  if (!(ligada() && !semIA) || (R.certo && !pend)) return local(t, R);
  ocupado = true; const p = h("div", { class: "cvb as-b as-e", role: "status" }, h("i"), h("i"), h("i"), h("span", { class: "sr" }, "Lendo o pedido")); falas.push({ de: "s", el: p }); pintar(); let r;
  try { r = await pelaIA(t); } catch (x) { console.error("ia", x.message); if (/429/.test(x.message)) { semIA = "A cota de IA de hoje acabou. Continuo com os pedidos diretos, e amanhã ela volta."; fala(semIA); } else { if (/50[03]/.test(x.message)) semIA = "fora"; fala("A IA não respondeu agora. Vou ler o seu pedido do jeito direto."); } } finally { ocupado = false; falas = falas.filter((x) => x.el !== p); }
  if (!r) return local(t, R); const V = (r.acoes || []).filter((a) => ["ver", "entregar", "abrir"].includes(a.faz)); if (V.length) { for (const a of V) { const x = a.campos?.texto || t, f = a.faz === "abrir" ? abrirTela(x) : a.faz === "ver" ? informar(a.tipo, a.quem, x) : entregar(a.tipo, a.quem, x); if (f) responde(f); else if (a.tipo === "contrato" && a.quem) { if (r.acoes.length === V.length) return contratoSem("", a.quem); fala(`${a.quem} ainda não tem contrato cadastrado. Depois é só pedir “faz o contrato de ${a.quem}”.`); } } r.acoes = r.acoes.filter((a) => !V.includes(a)); if (!r.acoes.length) return; }
  if (r.acoes?.length) { if (r.consulta) mostra1(r.consulta); pend = { ...pend, acoes: juntar(r.acoes), pronto: null, falta: null }; return seguir(); } if (r.consulta && mostra1(r.consulta)) return;
  const s = String(r.pergunta || r.resposta || ""); if (r.pergunta || (s && !/\b(cadastr|salv|alter|cri|marqu|lan[cç]|registr)(ei|ado|ada)\b|\bpronto\b/i.test(s))) return fala(s.slice(0, 600)); local(t, R);
}
function local(t, R) {
  if (pend?.pronto && pend.acoes.length === 1 && (/^(muda|troca|altera|corrige|na verdade|nao,|e |o |a |com |em |por |para |no |na |as |dia |\d)/.test(norm(t)) && !regrasNova(t))) { const a = pend.acoes[0], c = camposEm(t, a.tipo); for (const k in c) if (c[k] === undefined) delete c[k]; if (Object.keys(c).length) { Object.assign(a.campos, c); pend.pronto = null; return seguir(); } }
  const alguem = !R.acoes.length && nomeEm(t); if (alguem && ["clientes", "orcamentos", "contratos"].some((k) => db[k].some((r) => norm(r.nome || r.cliente).includes(norm(alguem))))) return fala(`O que você quer fazer com ${alguem}?`, rapidas(sobre(alguem)), h("p", { class: "fraco" }, `Para guardar um recado, escreva “anota: ${t.slice(0, 80)}”.`));
  if (!R.acoes.length) return fala("Isso eu ainda não sei responder. Cuido dos clientes, da agenda, do dinheiro, dos contratos e dos arquivos da empresa. Escreva o que fazer e com quem, ou escolha:", rapidas(ideias()), pode("ia") && !ligada() && sess.papel === "dono" && h("div", { class: "as-p" }, bt("Ligar a IA para entender melhor", ligarIA, "", "raio")));
  pend?.fecha?.("Substituído"); pend = { acoes: juntar(R.acoes) }; seguir();
}
// Correção em uma lista grande: muda ou tira um item pelo nome, sem mandar a lista para a IA.
function noLote(t, n) {
  if (/^(sim|confirm|pode|ok|isso|certo|salva|cancel|nao\b|deixa|esquece)/.test(n) && n.length < 25) return false; const nome = (a) => norm(a.campos.nome || a.campos.descricao || a.campos.cliente || a.campos.titulo || ""), i = pend.acoes.map((a, k) => [nome(a), k]).filter(([x]) => x && n.includes(x)).sort((a, b) => b[0].length - a[0].length)[0]?.[1]; if (i == null) { if (/^(muda|troca|altera|corrige|tira|remove|apaga)/.test(n)) { fala("Não achei esse nome na lista. Escreva como aparece nela, ou toque no x para tirar."); return true; } return false; }
  if (/\b(tira|remove|apaga|exclui|menos|sem)\b/.test(n)) pend.acoes.splice(i, 1); else { const a = pend.acoes[i], c = camposEm(t, a.tipo); delete c.nome; delete c.tipo; if (a.tipo === "produtos" && c.valor) { c.preco = c.valor; delete c.valor; } if (!Object.keys(c).length) return false; Object.assign(a.campos, c); } if (!pend.acoes.length) { cancelar(); return true; } pend.pronto = null; seguir(); return true;
}
const regrasNova = (t) => /\b(reuniao|despesa|receita|contrato|cliente|equipamento|orcamento)\b/.test(norm(t));
/* ---------- ligar a IA: escolha do dono de cada empresa ---------- */
export function ligarIA(depois) {
  if (!pode("ia")) return;
  if (ligada()) return salvarCfg({ iaChat: false }).then(() => { toast("IA desligada. O chat continua com os pedidos diretos."); estadoIA(); });
  const j = janela("Ligar a IA do chat?", h("p", { class: "txt" }, "Com ela, o chat entende textos longos, erros de digitação e vários pedidos juntos. É grátis, com um limite de uso por dia."), h("ul", { class: "pontos" }, ["O que for escrito no chat é lido por uma IA na Cloudflare, onde o SYNQ funciona. Ela informa que não usa esse conteúdo para treinar modelos.", "CPF, CNPJ, telefone, e-mail e chave Pix são trocados por códigos antes de sair do sistema. Nomes, datas e valores são enviados.", "Os arquivos são lidos no seu aparelho. Só o texto deles vai para a IA, com os mesmos códigos.", "A IA só prepara. Nada é salvo sem alguém da empresa confirmar.", "A empresa responde pelos dados que a equipe escreve e confirma, e pode desligar quando quiser."].map((x) => h("li", {}, x))), h("div", { class: "pe" }, bt("Agora não", () => fechar(j), "vai"), bt("Ligar a IA", () => tentar(() => salvarCfg({ iaChat: true }), "IA ligada.").then((r) => { if (r) { semIA = ""; fechar(j); estadoIA(); if (typeof depois === "function") depois(); } }), "p", "raio")));
}
let bxA; const pintaAnexo = () => bxA?.replaceChildren(...anexos.map((a, i) => h("span", {}, ic("anexo"), h("b", {}, a.name), h("button", { type: "button", "aria-label": `Tirar ${a.name}`, onclick: () => { anexos.splice(i, 1); pintaAnexo(); } }, ic("x"))))), anexar = (L) => { L = [...L].slice(0, 5 - anexos.length); if (!L.length) return; anexos.push(...L); pintaAnexo(); };
let est; const estadoIA = () => { if (est) est.replaceChildren(...(!pode("ia") ? [] : sess.papel === "dono" ? [h("button", { type: "button", role: "switch", "aria-checked": String(ligada()), class: ligada() ? "on" : "", onclick: ligarIA }, h("i"), ligada() ? "IA ligada" : "IA desligada")] : [h("small", {}, ligada() ? "IA ligada" : "")])); };
export function abrirAssistente(texto = "", arquivos = null, rascunho = "") {
  if (!gere()) return toast("O chat de pedidos é para dono e gestor.");
  const q = sess.uid + (sess.empresa?.id || ""); if (q !== dono0) { limpar(); dono0 = q; } if (d?.open) return arquivos ? anexar(arquivos) : texto ? enviar(texto) : null;
  const t = h("textarea", { rows: 1, maxlength: 4000, "aria-label": "Seu pedido", placeholder: "Escreva aqui" }), cresce = () => { t.style.height = "auto"; t.style.height = Math.min(150, t.scrollHeight + 2) + "px"; }, vai = () => { const v = t.value; if ((!v.trim() && !anexos.length) || ocupado) return; t.value = ""; cresce(); enviar(v); };
  t.addEventListener("input", cresce); t.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); vai(); } }); const arq = h("input", { type: "file", accept: ACEITA, multiple: true, hidden: true, onchange: () => { anexar(arq.files); arq.value = ""; t.focus(); } }); bxA = h("div", { class: "as-an" }); t.addEventListener("paste", (e) => { if (e.clipboardData?.files.length) { e.preventDefault(); anexar(e.clipboardData.files); } });
  rol = h("div", { class: "cvm", role: "log", "aria-label": "Conversa", tabindex: 0 }); est = h("div", { class: "as-s" });
  d = janela("Peça ao SYNQ", est, rol, h("div", { class: "cvf" }, bxA, h("div", { class: "cve" }, arq, bi("anexo", "Enviar arquivo", () => arq.click(), "as-cl"), t, botaoVoz(t), bi("enviar", "Enviar", vai, "cvs")), h("small", { class: "fraco" }, DEMO ? "Demonstração: nada é salvo de verdade." : "Confira sempre antes de confirmar."))); d.classList.add("as0"); estadoIA(); pintar(); pintaAnexo(); if (rascunho) { t.value = rascunho; cresce(); } if (arquivos) anexar(arquivos); d.addEventListener("dragover", (e) => { e.preventDefault(); d.classList.add("solta"); }); d.addEventListener("dragleave", (e) => { if (!d.contains(e.relatedTarget)) d.classList.remove("solta"); }); d.addEventListener("drop", (e) => { e.preventDefault(); d.classList.remove("solta"); anexar(e.dataTransfer.files); }); d.addEventListener("close", () => { rol = null; est = null; }); if (texto) enviar(texto); if (innerWidth >= 700) t.focus();
}
