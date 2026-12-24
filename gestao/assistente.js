// Chat que cadastra e altera pelos pedidos. Mostra o que vai mudar, salva quando a pessoa confirma e permite desfazer.
import { h, gere, cfg, sess, conta, hoje, norm, db, colunas, salvarCfg, funil, E, desfazer, DEMO } from "./nucleo.js?v=33";
import { ic, bt, bi, janela, fechar, tentar, toast } from "./ui.js?v=33";
import { ver } from "./fichas.js?v=33";
import { preparar, juntar, executar, regras, camposEm, nomeDe, valorDe, dataDe, mascarar, desmascarar } from "./pedidos.js?v=33";
let falas = [], pend = null, dono0 = "", ultimo = "", d = null, rol, ocupado = false, responder = () => null, semIA = "";
export const ligarAssistente = (f) => { responder = f; };
const ligada = () => cfg.iaChat === true, limpar = () => { falas = []; pend = null; ultimo = ""; semIA = ""; };
const diz = (...k) => { const x = { de: "ia", el: h("div", { class: "cvb as-b" }, ...k), t: k.filter((y) => typeof y === "string").join(" ") || k[0]?.textContent || "" }; falas.push(x); pintar(); return x; };
const fala = (t, ...k) => diz(h("p", {}, t), ...k), rapidas = (L) => h("div", { class: "as-r" }, L.map(([t, f]) => h("button", { type: "button", onclick: (e) => { e.currentTarget.parentElement.replaceChildren(); f(); } }, t)));
function pintar() { if (!rol) return; rol.replaceChildren(...(falas.length ? falas.map((x) => x.el) : [inicio()])); rol.scrollTop = rol.scrollHeight; }
const EX = ["Cadastra a Ana Souza, (00) 90000-0000, casamento dia 12/09", "Marca reunião com a Ana sexta às 15h", "Lança uma despesa de R$ 300 de combustível hoje", "O que tenho a receber?"];
const inicio = () => h("div", { class: "cvv as-i" }, h("i", {}, ic("raio")), h("h3", {}, "O que você precisa?"), h("p", { class: "fraco" }, "Escreva o pedido ou cole a conversa com o cliente. Eu preparo, você confere e confirma."), h("div", {}, EX.map((t) => h("button", { type: "button", onclick: () => enviar(t) }, t))));
/* ---------- preparar, perguntar e confirmar ---------- */
function seguir() {
  const P = []; for (let i = 0; i < pend.acoes.length; i++) {
    const p = preparar(pend.acoes[i]);
    if (p.erro) { if (p.faltaQuem && !pend.acoes[i].vez) { pend.falta = { i, k: "quem" }; return fala(p.erro + " Escreva o nome.", desistir()); } pend.acoes.splice(i--, 1); fala(p.erro, p.ver && h("div", { class: "as-p" }, bt("Abrir", () => { fechar(d); ver(...p.ver); }))); continue; }
    if (p.escolha) { const n = i, meu = pend; pend.falta = { i, k: "escolha", L: p.escolha, ent: p.ent }; return fala(p.pergunta, rapidas([...p.escolha.map((r) => [nomeDe(p.ent, r), () => { if (pend !== meu) return; pend.acoes[n].alvo = r; pend.falta = null; seguir(); }]), ["Nenhum destes", cancelar]])); }
    if (p.falta) { pend.falta = { i, k: p.falta, ent: p.ent }; const dt = E[p.ent].f.find((f) => f.k === p.falta)?.t === "date", R = dt ? ["Hoje", "Amanhã"] : p.falta === "tipo" ? cfg.tipos : null; return fala(p.pergunta, R && rapidas(R.map((x) => [x, () => enviar(x)])), desistir()); }
    P.push(p);
  }
  pend.falta = null; if (!P.length) { pend = null; return; } pend.pronto = P; cartao(P);
}
const desistir = () => h("button", { type: "button", class: "limpar", onclick: (e) => { e.currentTarget.remove(); cancelar(); } }, "Deixar para lá"), cancelar = () => { if (!pend) return; pend.fecha?.("Cancelado"); pend = null; fala("Tudo bem. Nada foi alterado."); };
function cartao(P) {
  pend.fecha?.("Substituído"); const pe = h("div", { class: "as-p" }), meu = pend, fecha = (t) => { pe.replaceChildren(h("small", {}, t)); };
  const el = h("div", { class: "as-c" }, P.map((p) => h("section", {}, h("h4", {}, { criar: p.titulo, mudar: `Alterar: ${p.titulo}`, pagar: `Dar baixa: ${p.titulo}`, lixeira: p.titulo }[p.faz]), p.nota && h("p", { class: "fraco" }, p.nota), h("dl", {}, p.linhas.map(([n, a, v]) => h("div", {}, h("dt", {}, n), h("dd", {}, a != null && h("s", {}, a), a != null && ic("dir"), h("span", {}, v))))))), pe);
  meu.fecha = fecha; pe.append(bt("Cancelar", cancelar, "vai"), bt("Confirmar", () => confirmar(meu), "p", "certo")); diz(h("p", {}, P.length > 1 ? `Vou fazer ${P.length} coisas. Confira:` : "Confira antes de salvar:"), el);
}
async function confirmar(meu) {
  if (ocupado || pend !== meu || !meu.pronto) return; ocupado = true;
  const r = await tentar(() => executar(meu.pronto)); ocupado = false; if (!r) return;
  if (r.erro) { meu.fecha("Não terminou"); pend = null; console.error(r.erro); return fala(r.L.length ? "Uma parte foi salva e outra não. Você pode desfazer o que entrou." : "Não consegui salvar. Nada foi alterado. Tente de novo.", r.L.length ? volta(r) : null); }
  const p = meu.pronto.at(-1); ultimo = p.campos?.cliente || p.campos?.nome || p.alvo?.cliente || p.alvo?.nome || ultimo; meu.fecha("Confirmado"); pend = null;
  const x = r.valor && db[r.valor[0]].find((y) => y.id === r.valor[1]); fala("Pronto, está salvo.", h("div", { class: "as-p" }, x && bt("Abrir", () => { fechar(d); ver(r.valor[0], x); }), volta(r)));
}
const volta = (r) => bt("Desfazer", async (e) => { const b = e.currentTarget, n = await tentar(() => desfazer(r.L)); if (n === null || n === false) return; b.remove(); fala(n.pulou ? "Desfiz o que dava. Alguém já tinha mexido em uma parte, e essa ficou como está." : "Desfeito. Voltou ao que era."); }, "", "girar");
/* ---------- entender ---------- */
const consultas = { urgente: "urgente", receber: "receber", pagar: "pagar", entregas: "entregas", responder: "responder" };
const mostra1 = (k) => { const r = responder(consultas[k]); if (!r) return false; diz(h("p", {}, r[0]), h("div", { class: "as-l", onclick: () => fechar(d) }, r[1].slice(0, 6))); return true; };
async function pelaIA(t) {
  const M = {}, H = falas.slice(-8, -2).filter((x) => x.t && x.de !== "s").map((x) => ({ de: x.de, t: x.t.slice(0, 500) })); let n = 0;
  const tira = (s) => { let [y, m] = mascarar(s); for (const k in m) { const z = k.replace(/\d+/, () => ++n); y = y.replace(k, "\u0001" + z.slice(1)); M[z] = m[k]; } return y.replace(/\u0001/g, "["); };
  const atual = pend?.acoes ? tira(JSON.stringify(pend.acoes.map(({ faz, tipo, quem, qual, campos }) => ({ faz, tipo, quem, qual, campos })))) : "";
  const r = await conta.ia("conversa", { texto: tira(t).slice(0, 4000), antes: H.map((x) => ({ ...x, t: tira(x.t) })), atual: atual.slice(0, 2000), sobre: tira(ultimo), listas: { tipos: cfg.tipos, origens: cfg.origens, etapas: funil().map((x) => x[0]), producao: colunas(), categorias: cfg.categorias } }); return desmascarar(r, M);
}
async function enviar(t) {
  t = String(t || "").trim(); if (!t || ocupado) return; falas.push({ de: "eu", t, el: h("div", { class: "cvb eu0" }, h("p", {}, t)) }); pintar(); const n = norm(t);
  const pq = responder(null, n), R = regras(t, ultimo), pergunta = pq && (!R.acoes.length || /\?|^(quanto|quem|qual|quais|o que|tenho)\b/.test(n));
  if (pend?.falta && !pergunta && !R.certo && !(pend.falta.k === "quem" && (t.length > 50 || /\d{3}|@|\n/.test(t))) && !/^(cancel|deixa|nao quero|esquece)/.test(n)) {
    const f = pend.falta, a = pend.acoes[f.i]; if (f.k === "quem") { a.quem = t.slice(0, 80); a.vez = 1; return seguir(); }
    if (f.k === "escolha") { const L = f.L.filter((r) => norm(nomeDe(f.ent, r)).includes(n)); if (L.length === 1) { a.alvo = L[0]; pend.falta = null; return seguir(); } if (t.length < 40) return fala("Toque em uma das opções acima, ou faça outro pedido.", desistir()); }
   else { const v = valorDe(f.ent, E[f.ent].f.find((x) => x.k === f.k), t); if (v !== undefined && t.length < 120) { a.campos[f.k] = v; return seguir(); } if (t.length < 40) return fala("Não entendi. Pode escrever de outro jeito?", desistir()); }
  }
  if (pend && /^(cancel|nao\b|deixa|esquece)/.test(n) && n.length < 25) return cancelar(); if (pend?.pronto && /^(sim|confirm|pode|ok|isso|certo|salva)/.test(n) && n.length < 25) return confirmar(pend);
  if (pergunta) return mostra1(pq);
  if (!(ligada() && !semIA) || (R.certo && !pend)) return local(t, R);
  ocupado = true; const p = h("div", { class: "cvb as-b as-e", role: "status" }, h("i"), h("i"), h("i"), h("span", { class: "sr" }, "Lendo o pedido")); falas.push({ de: "s", el: p }); pintar(); let r;
  try { r = await pelaIA(t); } catch (x) { console.error("ia", x.message); if (/429/.test(x.message)) { semIA = "A cota de IA de hoje acabou. Continuo com os pedidos diretos, e amanhã ela volta."; fala(semIA); } else if (/50[03]/.test(x.message)) semIA = "fora"; } finally { ocupado = false; falas = falas.filter((x) => x.el !== p); }
  if (!r) return local(t, R); if (r.acoes?.length) { if (r.consulta) mostra1(r.consulta); pend = { ...pend, acoes: juntar(r.acoes), pronto: null, falta: null }; return seguir(); } if (r.consulta && mostra1(r.consulta)) return;
  const s = String(r.pergunta || r.resposta || ""); if (r.pergunta || (s && !/\b(cadastr|salv|alter|cri|marqu|lan[cç]|registr)(ei|ado|ada)\b|\bpronto\b/i.test(s))) return fala(s.slice(0, 600)); local(t, R);
}
function local(t, R) {
  if (pend?.pronto && pend.acoes.length === 1 && (/^(muda|troca|altera|corrige|na verdade|nao,|e |o |a |com )/.test(norm(t)) && !regrasNova(t))) { const a = pend.acoes[0], c = camposEm(t, a.tipo); for (const k in c) if (c[k] === undefined) delete c[k]; if (Object.keys(c).length) { Object.assign(a.campos, c); pend.pronto = null; return seguir(); } }
  if (!R.acoes.length) return fala(ligada() ? "Não entendi este pedido. Tente dizer o que fazer e com quem, como “muda o telefone da Ana para (00) 90000-0000”." : "Não entendi este pedido. Tente uma frase direta, como “marca reunião com a Ana sexta às 15h”.", !ligada() && sess.papel === "dono" && h("div", { class: "as-p" }, bt("Ligar a IA para entender melhor", ligarIA, "", "raio")));
  pend?.fecha?.("Substituído"); pend = { acoes: juntar(R.acoes) }; seguir();
}
const regrasNova = (t) => /\b(reuniao|despesa|receita|contrato|cliente|equipamento|orcamento)\b/.test(norm(t));
/* ---------- ligar a IA: escolha do dono de cada empresa ---------- */
export function ligarIA() {
  if (ligada()) return salvarCfg({ iaChat: false }).then(() => { toast("IA desligada. O chat continua com os pedidos diretos."); estadoIA(); });
  const j = janela("Ligar a IA do chat?", h("p", { class: "txt" }, "Com ela, o chat entende textos longos, erros de digitação e vários pedidos juntos. É grátis, com um limite de uso por dia."), h("ul", { class: "pontos" }, ["O que for escrito no chat é lido por uma IA na Cloudflare, onde o SYNQ funciona. Ela informa que não usa esse conteúdo para treinar modelos.", "CPF, CNPJ, telefone, e-mail e chave Pix são trocados por códigos antes de sair do sistema.", "A IA só prepara. Nada é salvo sem alguém da empresa confirmar.", "A empresa responde pelos dados que a equipe escreve e confirma, e pode desligar quando quiser."].map((x) => h("li", {}, x))), h("div", { class: "pe" }, bt("Agora não", () => fechar(j), "vai"), bt("Ligar a IA", () => tentar(() => salvarCfg({ iaChat: true }), "IA ligada.").then((r) => { if (r) { semIA = ""; fechar(j); estadoIA(); } }), "p", "raio")));
}
let est; const estadoIA = () => { if (est) est.replaceChildren(...(sess.papel === "dono" ? [h("button", { type: "button", role: "switch", "aria-checked": String(ligada()), class: ligada() ? "on" : "", onclick: ligarIA }, h("i"), ligada() ? "IA ligada" : "IA desligada")] : [h("small", {}, ligada() ? "IA ligada" : "")])); };
export function abrirAssistente(texto = "") {
  if (!gere()) return toast("O chat de pedidos é para dono e gestor.");
  const q = sess.uid + (sess.empresa?.id || ""); if (q !== dono0) { limpar(); dono0 = q; } if (d?.open) return texto ? enviar(texto) : null;
  const t = h("textarea", { rows: 1, maxlength: 4000, "aria-label": "Seu pedido", placeholder: "Escreva ou cole aqui" }), cresce = () => { t.style.height = "auto"; t.style.height = Math.min(150, t.scrollHeight + 2) + "px"; }, vai = () => { const v = t.value; if (!v.trim() || ocupado) return; t.value = ""; cresce(); enviar(v); };
  t.addEventListener("input", cresce); t.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); vai(); } }); rol = h("div", { class: "cvm", role: "log", "aria-label": "Conversa", tabindex: 0 }); est = h("div", { class: "as-s" });
  d = janela("Peça ao SYNQ", est, rol, h("div", { class: "cvf" }, h("div", { class: "cve" }, t, bi("enviar", "Enviar", vai, "cvs")), h("small", { class: "fraco" }, DEMO ? "Demonstração: nada é salvo de verdade." : "Confira sempre antes de confirmar."))); d.classList.add("as0"); estadoIA(); pintar(); d.addEventListener("close", () => { rol = null; est = null; }); if (texto) enviar(texto); if (innerWidth >= 700) t.focus();
}
