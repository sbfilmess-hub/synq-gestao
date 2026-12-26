// Calendário de conteúdo: o que sai em cada dia, para cada cliente. A peça mora em `producao`, no campo `conteudo`, e nunca leva valor.
// Aqui não se publica em rede nenhuma: a pessoa baixa a peça, copia a legenda e publica.
import { h, $, hoje, dia, iso, somaDias, somaMeses, MESL, norm, db, todos, cfg, sess, gere, colunas, ehFinal, contratosDe, figuras, figsDe, salvarReg, salvarCfg, gravar, pode, novo as op } from "./nucleo.js?v=43";
import { ic, bt, bi, menu, toast, tentar, janela, fechar, perguntar, campo, cp, copiar, erroEm, secao } from "./ui.js?v=43";
import { excluir } from "./fichas.js?v=43";
import { passar } from "./cronometro.js?v=43";
import { linkCerto } from "./espaco.js?v=43";
import { enviarAprovar, situacaoEnvio } from "./enviopecas.js?v=43";

export const FORMATOS = { post: "Post", carrossel: "Carrossel", reels: "Reels", story: "Story", longo: "Vídeo longo", anuncio: "Anúncio", email: "E-mail", texto: "Texto" };
export const nomeF = (k) => cfg.formatos?.[k] || FORMATOS[k] || "Post";
// Onde sai, e quantas letras a legenda costuma aceitar. Passou disso, só avisa.
const ONDE = { Instagram: 2200, Facebook: 0, TikTok: 4000, YouTube: 5000, LinkedIn: 3000, Threads: 500, Pinterest: 500, X: 280, Site: 0, "E-mail": 0 };
const MAX_FIGS = 10, SEM = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
let mes = hoje().slice(0, 7), cli = "", eta = "", arrasta = "";
const cel = () => matchMedia("(max-width:760px)").matches, corDe = (p) => cfg.colunas.find((c) => c.nome === p.etapa)?.cor || "#8b929d", ordem = (a, b) => (a.vencimento || "").localeCompare(b.vencimento || "") || (a.hora || "99").localeCompare(b.hora || "99") || a.titulo.localeCompare(b.titulo);
const nPecas = (n) => `${n} ${n === 1 ? "peça" : "peças"}`, limpa = (c) => ({ formato: c.formato, onde: c.onde || [], legenda: "", figs: [], arquivo: "", publicado: "", linkPost: "", versao: 1 });
// Aprovação do cliente vale para a versão que ele viu.
export const aprovacao = (p) => { const a = p.aprova; if (!a || a.status === "fechado") return ""; if (a.status === "aberto") return "Com o cliente"; if ((a.versao || 1) !== (p.conteudo.versao || 1)) return "Aprovar de novo"; return a.status === "aprovado" ? "Aprovada" : "Pediu ajuste"; };

/* ---------- figuras ---------- */
const reduzir = (src, lado, max) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { let q = .84; for (let n = 0; n < 12; n++) { const k = Math.min(1, lado / Math.max(i.width, i.height)), c = h("canvas", { width: Math.max(1, Math.round(i.width * k)), height: Math.max(1, Math.round(i.height * k)) }), x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); const r = c.toDataURL("image/jpeg", q); if (r.length <= max) return ok(r); q > .6 ? (q -= .08) : (lado *= .82); } no(new Error("grande")); }; i.onerror = () => no(new Error("imagem")); i.src = src; });
const deArquivo = async (f) => { const u = URL.createObjectURL(f); try { return await reduzir(u, 1600, 480000); } finally { URL.revokeObjectURL(u); } };

/* ---------- ficha ---------- */
export function abrirPeca(item = {}) {
  const novo = !item.id, c0 = { ...limpa({ formato: "post" }), ...(item.conteudo || {}) }, G = gere(); let d;
  const C = { titulo: campo({ ob: 1, dica: "Ex.: 3 dúvidas sobre o produto" }, item.titulo), cliente: campo({ t: "cliente" }, item.cliente || cli), formato: h("select", {}, Object.keys(FORMATOS).map((k) => h("option", { value: k }, nomeF(k)))), dia: campo({ t: "date" }, item.vencimento || ""), hora: campo({ t: "time" }, item.hora || ""), etapa: campo({ t: "sel", op: () => colunas(), chip: 1, nome: "Etapa" }, item.etapa || colunas()[0]), resp: campo({ t: "equipe" }, item.responsavel || ""), arquivo: campo({ dica: "https://drive.google.com/…" }, c0.arquivo), obs: campo({ t: "area" }, item.obs || ""), publicado: campo({ t: "date", atalho: "hoje", nome: "Publicado em" }, c0.publicado), linkPost: campo({ dica: "https://…" }, c0.linkPost) };
  C.formato.value = c0.formato; C.titulo.in.maxLength = 140; C.titulo.in.required = true;
  // contrato: os do cliente escolhido. Quem é da produção não vê contratos, então só guarda o que já estava.
  const ct = h("select", {}), opCt = () => { const L = contratosDe({ nome: C.cliente.ler() }).filter((x) => x.status !== "Cancelado"), v = ct.value || item.contrato || (novo && L.filter((x) => x.mensal && x.status !== "Finalizado").length === 1 ? L.find((x) => x.mensal && x.status !== "Finalizado").numero : ""); ct.replaceChildren(h("option", { value: "" }, "Sem contrato"), ...L.map((x) => h("option", { value: x.numero }, `${x.titulo || x.tipo} (${x.numero})`))); ct.value = L.some((x) => x.numero === v) ? v : ""; };
  C.cliente.in.addEventListener("change", opCt); opCt();
  const onde = h("div", { class: "chips" }, Object.keys(ONDE).map((k) => h("label", {}, h("input", { type: "checkbox", value: k, checked: c0.onde.includes(k), onchange: () => conta() }), h("span", {}, k)))), lerOnde = () => [...onde.querySelectorAll("input:checked")].map((x) => x.value);
  const leg = h("textarea", { rows: 7, "aria-label": "Legenda" }), cont = h("small", { class: "ct-n", role: "status" }); leg.value = c0.legenda;
  const conta = () => { const n = [...leg.value].length, fora = lerOnde().filter((k) => ONDE[k] && n > ONDE[k]); cont.textContent = `${n} ${n === 1 ? "letra" : "letras"}${fora.length ? `. Passa do que ${fora.map((k) => `${k} aceita (${ONDE[k]})`).join(" e ")}.` : ""}`; cont.classList.toggle("mal", !!fora.length); }; leg.addEventListener("input", conta); conta();
  // figuras: só entram no banco quando a peça é salva
  let figs = c0.figs.map((id) => ({ id })), mexeuF = false; const ls = h("div", { class: "ct-fs" }), arq = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
  const pintaF = () => ls.replaceChildren(...figs.map((f, i) => { const im = h("img", { alt: `Figura ${i + 1}` }); if (f.dados) im.src = f.dados; else figuras.ler(f.id).then((x) => { if (x) im.src = f.dados = x; }, () => {}); return h("figure", {}, im, h("figcaption", {}, h("b", {}, i + 1), i > 0 && bi("esq", `Passar a figura ${i + 1} para antes`, () => { [figs[i - 1], figs[i]] = [figs[i], figs[i - 1]]; mudaF(); }), bi("x", `Tirar a figura ${i + 1}`, () => { figs.splice(i, 1); mudaF(); }))); }), figs.length < MAX_FIGS ? h("button", { type: "button", class: "ct-mais", onclick: () => arq.click() }, ic("mais"), figs.length ? "Mais" : "Adicionar figura") : ""), mudaF = () => { mexeuF = true; leg.dispatchEvent(new Event("input", { bubbles: true })); pintaF(); };
  // Quem toca em Salvar logo depois de anexar espera as imagens ficarem prontas: nenhuma se perde.
  let prontas = Promise.resolve(), faltaF = 0; const prepF = h("p", { class: "fraco", role: "status", hidden: true }), contaF = (n) => { faltaF += n; prepF.hidden = !faltaF; prepF.textContent = faltaF === 1 ? "Preparando 1 figura…" : `Preparando ${faltaF} figuras…`; };
  const junta = async (L) => { for (const f of L) { try { if (figs.length < MAX_FIGS) { const dados = await deArquivo(f); figs.push({ dados }); mudaF(); } } catch { toast(`Não consegui abrir ${f.name}. Use uma imagem JPG ou PNG.`, "erro"); } contaF(-1); } if (figs.length >= MAX_FIGS) toast("Cada peça leva até 10 figuras."); };
  arq.onchange = () => { const L = [...arq.files]; arq.value = ""; if (!L.length) return; contaF(L.length); prontas = prontas.then(() => junta(L)); };
  if (G) pintaF();
  const ap = !novo && item.conteudo ? aprovacao(item) : "";
  const salvar = async () => {
    await prontas; const antes = c0.figs; for (const f of figs) if (!f.id) f.id = await figuras.guardar(f.dados);
    const ids = G ? figs.map((f) => f.id) : c0.figs, l1 = leg.value.replace(/\s+$/, ""), a1 = C.arquivo.ler(), pub = C.publicado.ler(); let mini = item.mini || "";
    if (G && mexeuF) { const p = figs[0]; mini = p ? await reduzir(p.dados || await figuras.ler(p.id), 320, 12000).catch(() => "") : ""; }
    const mudou = l1 !== c0.legenda || a1 !== c0.arquivo || ids.join() !== c0.figs.join(); let et = C.etapa.ler();
    if (pub && !c0.publicado && /publicad|pronto|entregue/i.test(colunas().find(ehFinal) || "")) et = colunas().find(ehFinal);
    const base = { prioridade: "Média", tipo: "", tags: "", subtarefas: [], ...item, titulo: C.titulo.ler(), cliente: C.cliente.ler(), contrato: G ? ct.value : item.contrato || "", vencimento: C.dia.ler(), hora: C.hora.ler(), responsavel: C.resp.ler(), obs: C.obs.ler(), mini, conteudo: { ...c0, formato: C.formato.value, onde: lerOnde(), legenda: l1, figs: ids, arquivo: a1, publicado: pub, linkPost: C.linkPost.ler(), versao: (c0.versao || 1) + (mudou && item.aprova && item.aprova.status !== "fechado" ? 1 : 0) } };
    await salvarReg("producao", novo || et === item.etapa ? { ...base, etapa: et } : passar(base, et), novo ? null : item);
    for (const f of antes) if (!ids.includes(f) && !/^img\//.test(f) && ![...todos("producao"), ...todos("quadros")].some((x) => figsDe(x).includes(f))) figuras.apagar(f).catch((x) => console.error("figura", x.code));
    return true;
  };
  const link = (c, t) => { const v = c.ler(); return v && !linkCerto(v) ? (erroEm(c, t), true) : false; };
  d = janela(novo ? "Nova peça" : "Peça de conteúdo", h("form", { class: "ct-form", onsubmit: async (e) => { e.preventDefault(); if (link(C.arquivo, "Cole o endereço inteiro, começando com https.") || link(C.linkPost, "Cole o endereço inteiro, começando com https.")) return; const b = $("[data-ok]", d); b.disabled = true; const r = await tentar(salvar, "Salvo."); b.disabled = false; if (r) fechar(d); } },
    ap && situacaoEnvio(item, () => fechar(d)),
    secao(null, h("div", { class: "campos" }, cp("Título *", C.titulo, 1), cp("Cliente", C.cliente), G && h("label", { class: "cp" }, h("span", {}, "Contrato"), ct), h("label", { class: "cp" }, h("span", {}, "Formato"), C.formato), cp("Responsável", C.resp), cp("Dia (vazio fica em Ideias)", C.dia), cp("Hora", C.hora), cp("Etapa", C.etapa, 1), h("div", { class: "cp tudo" }, h("span", {}, "Onde sai"), onde))),
    secao("Legenda", h("div", { class: "cp tudo" }, leg, h("p", { class: "ct-lg" }, cont, bt("Copiar legenda", () => (leg.value.trim() ? copiar(leg.value, "Legenda copiada.") : toast("A legenda está vazia.")), "", "copiar")))),
    secao("Peça", G ? h("div", {}, ls, prepF, arq) : item.mini ? h("div", { class: "ct-mi" }, h("img", { src: item.mini, alt: "Miniatura da peça" }), h("p", { class: "fraco" }, "Miniatura. O arquivo inteiro fica no link abaixo ou com quem administra a empresa.")) : h("p", { class: "fraco" }, "Para anexar, cole o link do arquivo."), h("div", { class: "campos" }, cp("Link do arquivo ou do vídeo no Drive", C.arquivo, 1), cp("Observação para a equipe", C.obs, 1))),
    secao("Depois de publicar", h("div", { class: "campos" }, cp("Publicado em", C.publicado), cp("Link da publicação", C.linkPost))),
    h("div", { class: "pe fixo" }, !novo && bt("Excluir", () => excluir("producao", item, () => fechar(d)), "x"), !novo && bt("Repetir", () => { fechar(d); repetir(item); }, "", "girar"), bt("Cancelar", () => d.sair(), "vai"), h("button", { class: "bt p", "data-ok": true }, novo ? "Criar peça" : "Salvar"))));
  return d;
}

/* ---------- repetir e duplicar ---------- */
const NOVA = (p, x) => { const { id, mudou, aprova, aprovaHist, criado, relogio, tempos, diario, entregue, excluido, lote, ...r } = p; return { ...r, etapa: colunas()[0], ...x }; };
export const diasDe = (d0, freq, n) => Array.from({ length: n }, (_, i) => (freq === "Todo mês" ? somaMeses(d0, i + 1) : somaDias(d0, (freq === "Todo dia" ? 1 : 7) * (i + 1))));
function repetir(p) {
  const de = campo({ t: "date", ob: 1 }, p.vencimento || hoje()), fr = campo({ t: "bot", nome: "Frequência", op: ["Toda semana", "Todo dia", "Todo mês"] }), n = campo({ t: "number" }, 4), av = h("p", { class: "fraco", role: "status" }); n.in.min = 1; n.in.max = 31; n.in.required = true;
  const D = () => (de.ler() && +n.ler() >= 1 && +n.ler() <= 31 ? diasDe(de.ler(), fr.ler(), Math.floor(+n.ler())) : []), pinta = () => { const L = D(); av.textContent = L.length ? `Cria ${nPecas(L.length)}, de ${dia(L[0])} a ${dia(L.at(-1))}, com a mesma legenda e as mesmas figuras.` : "Escolha de 1 a 31 repetições."; };
  const d = janela("Repetir a peça", h("form", { onsubmit: async (e) => { e.preventDefault(); const L = D(); if (!L.length) return; if (await tentar(() => gravar(L.map((v) => op("producao", NOVA(p, { vencimento: v, conteudo: { ...p.conteudo, publicado: "", linkPost: "", versao: 1 } })))), `${nPecas(L.length)} no calendário.`)) fechar(d); } }, h("p", { class: "txt" }, p.titulo), h("div", { class: "campos" }, cp("Contar a partir de", de), cp("Quantas vezes", n), cp("Frequência", fr, 1)), av, h("div", { class: "pe" }, bt("Cancelar", () => d.sair(), "vai"), h("button", { class: "bt p" }, "Repetir"))));
  d.addEventListener("input", pinta); d.addEventListener("change", pinta); pinta();
}
// Mesmo dia da semana e mesma semana do mês. A quinta semana que não existe vira a última.
export const noMes = (d0, alvo) => { const [a, m, x] = d0.split("-").map(Number), sem = new Date(a, m - 1, x).getDay(), n = Math.ceil(x / 7), [b, k] = alvo.split("-").map(Number), v = 1 + ((sem - new Date(b, k - 1, 1).getDay() + 7) % 7) + (n - 1) * 7; return iso(new Date(b, k - 1, v > new Date(b, k, 0).getDate() ? v - 7 : v)); };
function duplicar() {
  const L = db.pecas.filter((p) => p.vencimento?.startsWith(mes) && (!cli || norm(p.cliente) === norm(cli))); if (!L.length) return toast("Não há peças neste mês para copiar.");
  const ms = (m) => `${MESL[+m.slice(5) - 1]} de ${m.slice(0, 4)}`, s = h("select", {}, Array.from({ length: 12 }, (_, i) => somaMeses(mes + "-01", i + 1).slice(0, 7)).map((m) => h("option", { value: m }, ms(m)))), av = h("p", { class: "fraco", role: "status" }), pinta = () => { const n = db.pecas.filter((p) => p.vencimento?.startsWith(s.value) && (!cli || norm(p.cliente) === norm(cli))).length; av.textContent = n ? `${ms(s.value)} já tem ${nPecas(n)}. As novas entram junto.` : ""; };
  const d = janela("Duplicar o mês", h("form", { onsubmit: async (e) => { e.preventDefault(); const alvo = s.value; if (await tentar(() => gravar(L.map((p) => op("producao", NOVA(p, { titulo: `${nomeF(p.conteudo.formato)} a definir`, vencimento: noMes(p.vencimento, alvo), obs: "", mini: "", conteudo: limpa(p.conteudo) })))), `${nPecas(L.length)} em ${ms(alvo)}.`)) { mes = alvo; fechar(d); redesenha(); } } }, h("p", { class: "txt" }, `Copia ${nPecas(L.length)} de ${ms(mes)}${cli ? `, de ${cli}` : ""}: formato, dia da semana e hora. A legenda e as figuras ficam em branco.`), h("label", { class: "cp" }, h("span", {}, "Para qual mês"), s), av, h("div", { class: "pe" }, bt("Cancelar", () => d.sair(), "vai"), h("button", { class: "bt p" }, "Duplicar"))));
  s.addEventListener("change", pinta); pinta();
}
function nomes() {
  const C = Object.keys(FORMATOS).map((k) => { const c = campo({}, nomeF(k)); c.in.maxLength = 30; return [k, c]; });
  const d = janela("Nomes dos formatos", h("form", { onsubmit: async (e) => { e.preventDefault(); if (await tentar(() => salvarCfg({ formatos: Object.fromEntries(C.map(([k, c]) => [k, c.ler() || FORMATOS[k]])) }), "Nomes salvos.")) { fechar(d); redesenha(); } } }, h("div", { class: "campos" }, C.map(([k, c]) => cp(FORMATOS[k], c))), h("div", { class: "pe" }, h("button", { class: "bt p" }, "Salvar"))));
}

/* ---------- tela ---------- */
let redesenha = () => {};
const mudaDia = (p, v) => (p.vencimento || "") === v ? null : tentar(() => salvarReg("producao", { ...p, vencimento: v }, p), v ? `Passou para ${dia(v)}.` : "Voltou para Ideias.", () => { const y = db.pecas.find((x) => x.id === p.id); if (y) tentar(() => salvarReg("producao", { ...y, vencimento: p.vencimento || "" }, y), "Voltou para o dia de antes."); });
const cartao = (p) => { const a = aprovacao(p); return h("button", { type: "button", class: "ct-c" + (p.conteudo.publicado ? " foi" : ""), "data-f": p.id, style: `--c:${corDe(p)}`, draggable: "true", title: [p.etapa, a].filter(Boolean).join(", "), ondragstart: (e) => { arrasta = p.id; e.dataTransfer.setData("text", p.id); }, ondragend: () => (arrasta = ""), onclick: () => abrirPeca(p) }, h("small", {}, [p.hora, nomeF(p.conteudo.formato)].filter(Boolean).join(" "), a && ic(a === "Aprovada" ? "ok" : a === "Com o cliente" ? "relogio" : "alerta")), h("b", {}, p.titulo), p.cliente && h("span", {}, p.cliente), h("i", { class: "so-leitor" }, `Etapa: ${p.etapa}${a ? `. ${a}` : ""}`)); };
const solta = (el, v) => { el.addEventListener("dragover", (e) => { if (!arrasta) return; e.preventDefault(); el.classList.add("sobre"); }); el.addEventListener("dragleave", (e) => el.contains(e.relatedTarget) || el.classList.remove("sobre")); el.addEventListener("drop", (e) => { e.preventDefault(); el.classList.remove("sobre"); const p = db.pecas.find((x) => x.id === arrasta); arrasta = ""; if (p) mudaDia(p, v); }); return el; };
export function telaConteudo({ topo, vBusca, acha, vazio, desenhar }) {
  redesenha = desenhar; const [a, m] = mes.split("-").map(Number), nd = new Date(a, m, 0).getDate(), ini = new Date(a, m - 1, 1).getDay(), H = hoje(), clientes = [...new Set(db.pecas.map((p) => p.cliente).filter(Boolean))].sort((x, y) => x.localeCompare(y)); if (cli && !clientes.includes(cli)) cli = "";
  const V = db.pecas.filter(acha).filter((p) => (!cli || p.cliente === cli) && (!eta || p.etapa === eta)).sort(ordem), M = V.filter((p) => p.vencimento?.startsWith(mes)), I = V.filter((p) => !p.vencimento), por = {}; for (const p of M) (por[p.vencimento] ??= []).push(p);
  const anda = (n) => { mes = somaMeses(mes + "-01", n).slice(0, 7); desenhar(); }, nova = (v) => abrirPeca({ vencimento: v || "", cliente: cli }), sel = (rot, v, L, f) => h("label", { class: "vid" }, h("select", { class: "vid", "aria-label": rot, onchange: (e) => { f(e.target.value); desenhar(); } }, h("option", { value: "" }, rot), L.map((x) => h("option", { value: x, selected: x === v }, x))));
  const cab = h("header", { class: "ct-h" }, h("span", { class: "nav" }, bi("esq", "Mês anterior", () => anda(-1)), h("b", {}, `${MESL[m - 1]} ${a}`), bi("dir", "Próximo mês", () => anda(1)), mes !== H.slice(0, 7) && bt("Hoje", () => { mes = H.slice(0, 7); desenhar(); })), h("small", {}, `${nPecas(M.length)}, ${M.filter((p) => p.conteudo.publicado).length} no ar`));
  const ds = (d) => `${mes}-${String(d).padStart(2, "0")}`;
  const grade = () => h("div", { class: "ct-g" }, SEM.map((s) => h("small", {}, s)), Array.from({ length: ini }, () => h("i")), Array.from({ length: nd }, (_, i) => { const v = ds(i + 1), L = por[v] || []; return solta(h("div", { class: "ct-d" + (v === H ? " hj" : "") }, h("button", { type: "button", class: "ct-n1", "aria-label": `Nova peça em ${dia(v)}`, onclick: () => nova(v) }, h("b", {}, i + 1), ic("mais")), L.map(cartao)), v); }));
  const lista = () => (M.length ? h("div", { class: "ct-l" }, Object.keys(por).sort().map((v) => h("section", {}, h("h3", { class: v === H ? "hj" : "" }, `${SEM[new Date(a, m - 1, +v.slice(8)).getDay()]}, ${dia(v).slice(0, 5)}`, v === H && " (hoje)"), por[v].map(cartao)))) : h("p", { class: "fraco ct-0" }, "Nada marcado neste mês."));
  const nada = !db.pecas.length;
  return [topo("conteudo", "Conteúdo", "O que sai em cada dia, para cada cliente.", !nada && vBusca("Buscar peça"), (gere() || !nada) && menu("", "pontos", ["Duplicar o mês", "copiar", duplicar], gere() && ["Nomes dos formatos", "ajustes", nomes]), !nada && gere() && pode("aprovar") && bt("Enviar para aprovar", () => enviarAprovar(cli), "", "enviar"), bt("Nova peça", () => nova(), "p", "mais")),
    nada ? vazio("conteudo", "Monte o mês de cada cliente", "Crie as peças com dia, formato e legenda. O SYNQ organiza e você publica.", bt("Nova peça", () => nova(H), "p", "mais")) : h("div", { class: "faixa" }, clientes.length > 1 && sel("Todos os clientes", cli, clientes, (v) => (cli = v)), sel("Todas as etapas", eta, colunas(), (v) => (eta = v))),
    !nada && h("section", { class: "bloco ct-m" }, cab, cel() ? lista() : grade()),
    !nada && solta(h("section", { class: "bloco ct-i" }, h("div", { class: "bt0" }, h("h2", {}, "Ideias"), h("small", {}, cel() ? "Peças sem dia" : "Peças sem dia. Arraste para o calendário.")), I.length ? h("div", {}, I.map(cartao)) : h("p", { class: "fraco" }, "Nenhuma ideia guardada.")), "")].filter(Boolean);
}
