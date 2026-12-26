// Conversa entre a empresa e quem administra o SYNQ. O mesmo quadro serve aos dois lados: "empresa" na tela Suporte, "suporte" no painel de assinantes.
import { h, hoje, iso, dia, somaDias, norm, sess, gere, conversas, aoSair } from "./nucleo.js?v=41";
import { ic, bt, bi, toast, parado, lerFotoLeve, janela, menu } from "./ui.js?v=41";

export const ASSUNTOS = { erro: ["Erro", "Algo deu errado", "alerta", "O que você estava fazendo e o que apareceu na tela?"], dificuldade: ["Dificuldade", "Não sei como fazer", "ajuda", "O que você está tentando fazer?"], ideia: ["Sugestão", "Tenho uma ideia de melhoria", "avaliacoes", "O que deixaria o seu trabalho mais fácil?"], outro: ["Outro assunto", "Plano, pagamento ou outra dúvida", "suporte", "Escreva a sua mensagem"] };
const hora = (d) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), quandoL = (t) => { if (!t) return ""; const d = new Date(t), k = iso(d); return k === hoje() ? hora(d) : k === somaDias(hoje(), -1) ? "Ontem" : dia(k).slice(0, 5); };
const nomeDia = (k) => (k === hoje() ? "Hoje" : k === somaDias(hoje(), -1) ? "Ontem" : dia(k)), foto = (x) => /^data:image\/jpeg;base64,/.test(x || "");
const aparelho = () => { const u = navigator.userAgent; return [/iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : /Mac/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows" : "Outro aparelho", /Edg\//.test(u) ? "Edge" : /CriOS|Chrome\//.test(u) ? "Chrome" : /Firefox|FxiOS/.test(u) ? "Firefox" : /Safari\//.test(u) ? "Safari" : "", `tela ${innerWidth}×${innerHeight}`].filter(Boolean).join(", "); };
const siglas = (n) => (n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
const endereco = /(https:\/\/[^\s<>"']+)/g, comLinks = (t) => String(t).split(endereco).map((p) => (/^https:\/\//.test(p) ? h("a", { href: p, target: "_blank", rel: "noopener noreferrer" }, p) : p));

/* ---------- acompanha as conversas ---------- */
export const sup = { minha: null, todas: [], falta: false, carregou: false }; const guarda = {};   // guarda: o que foi escrito e ainda não foi enviado, por conversa
let avisa = () => {}, solta = null;
export const novas = () => (sess.admin ? sup.todas.filter((c) => c.naoSup > 0).length : sup.minha?.naoEmp || 0);
const caiu = (x) => { console.error("suporte", x?.code || x); sup.falta = true; sup.carregou = true; avisa(); };
export function ligarSuporte(aviso) {
  solta?.(); avisa = aviso; sup.falta = false; let antes = null;
  const chegou = (L, k) => { const n = Object.fromEntries(L.map((c) => [c.id, c[k] || 0])), nova = antes && L.find((c) => (c[k] || 0) > (antes[c.id] || 0)); antes = n; sup.carregou = true; avisa(nova); };
  solta = sess.admin ? conversas.todas((L) => { sup.todas = L; chegou(L, "naoSup"); }, caiu) : conversas.minha((c) => { sup.minha = c; chegou(c ? [c] : [], "naoEmp"); }, caiu);
}
aoSair(() => { solta?.(); solta = null; sup.minha = null; sup.todas = []; sup.carregou = false; for (const k in guarda) delete guarda[k]; fecharQuadro(); });

// Sem resposta: a última palavra é da empresa e o assunto continua aberto, mesmo que já tenha sido lido.
export const semResposta = (c) => c.naoSup > 0 || (c.de === "empresa" && c.situacao !== "resolvida");
// Um aviso ou uma cobrança não responde a pergunta que a empresa fez: se havia uma esperando, ela continua esperando.
export async function enviarPara(e, texto) { const c = sup.todas.find((x) => x.id === e.id), falta = c && semResposta(c) ? Math.max(1, c.naoSup) : 0; await conversas.enviar(e.id, { texto: texto.slice(0, 4000), tipo: "", imagem: "", onde: "" }, "suporte", !!c, e.nome); if (falta) await conversas.pendurar(e.id, falta); }
export const PRONTAS = ["Recebi a sua mensagem. Vou verificar e respondo por aqui.", "Pode me mandar uma foto da tela em que isso aparece?", "Corrigido. Feche e abra o sistema de novo e me conte se funcionou.", "Obrigado pela ideia! Anotei para as próximas melhorias."];

/* ---------- quadro da conversa ---------- */
let aberto = null; const fecharQuadro = () => { aberto?.fim(); aberto = null; };
// lado: quem está usando. onde: a tela em que a pessoa estava antes de abrir o suporte.
function quadro({ id, lado, conv, alvo: para, onde = () => "", topo, vazio, prontas }) {
  let n = 40, L = null, parar = null, img = "", tipo = "", indo = false, colado = true; const g = (guarda[id] ??= { texto: "" }); tipo = g.tipo || "";
  const rol = h("div", { class: "cvm", role: "log", "aria-label": "Mensagens", tabindex: 0 }), aviso = h("p", { class: "cva", role: "status" }), t = h("textarea", { rows: 1, maxlength: 4000, "aria-label": "Mensagem", placeholder: "Escreva a sua mensagem" }, g.texto), prev = h("div", { class: "cvp", hidden: true }), arq = h("input", { type: "file", accept: "image/*", hidden: true });
  const manda = h("button", { type: "submit", class: "bi cvs", "aria-label": "Enviar mensagem", title: "Enviar" }, ic("enviar")), marcas = lado === "empresa" && h("div", { class: "cvt", role: "group", "aria-label": "Assunto" }, Object.entries(ASSUNTOS).map(([k, [nome, , i]]) => h("button", { type: "button", "data-t": k, onclick: () => escolhe(tipo === k ? "" : k) }, ic(i), nome)));
  const cresce = () => { t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 150) + "px"; manda.disabled = indo || (!t.value.trim() && !img); };
  function escolhe(k, foca = true) { tipo = g.tipo = k; if (marcas) for (const b of marcas.children) b.setAttribute("aria-pressed", String(b.dataset.t === k)); t.placeholder = ASSUNTOS[k]?.[3] || "Escreva a sua mensagem"; aviso.textContent = k === "erro" ? "A tela em que você estava e o seu aparelho vão junto. Se puder, anexe uma foto da tela." : ""; if (foca) t.focus({ preventScroll: true }); }
  const poe = async (a) => { if (!a) return; if (!/^image\//.test(a.type)) return toast("Envie uma imagem, como a foto da tela.", "erro"); try { img = await lerFotoLeve(a, 240000); prev.replaceChildren(h("img", { src: img, alt: "Imagem anexada" }), h("span", {}, "Imagem pronta para enviar"), bi("x", "Tirar a imagem", () => { img = ""; prev.hidden = true; cresce(); })); prev.hidden = false; cresce(); } catch { toast("Não consegui abrir esta imagem. Tente outra.", "erro"); } };
  const f = h("form", { class: "cvf", onsubmit: async (e) => {
    e.preventDefault(); const texto = t.value.trim(); if (indo || (!texto && !img)) return; if (!navigator.onLine) return toast("Sem internet. A sua mensagem continua escrita aqui.", "erro");
    indo = true; cresce(); const m = { texto, tipo: lado === "empresa" ? tipo : "", imagem: img, onde: lado === "empresa" ? [onde(), aparelho()].filter(Boolean).join(", ").slice(0, 200) : "" };
    try { colado = true; await conversas.enviar(id, m, lado, conv(), para?.nome); t.value = g.texto = ""; img = ""; prev.hidden = true; if (marcas) escolhe("", false); }
    catch (x) { console.error(x); toast(x?.code === "resource-exhausted" ? "O limite diário do sistema foi atingido. A mensagem continua escrita aqui." : "Não consegui enviar. A mensagem continua escrita aqui.", "erro"); }
    finally { indo = false; cresce(); if (matchMedia("(pointer:fine)").matches) t.focus(); }
  } }, marcas, aviso, prev, h("div", { class: "cve" }, bi("foto", "Anexar imagem", () => arq.click()), arq, prontas && prontasEl(), t, manda));
  function prontasEl() { const L = prontas(); if (!L.length) return null; const m = menu("", "raio", ...L.map((x) => [x, "ok", () => { t.value = g.texto = (t.value.trim() ? t.value.trimEnd() + " " : "") + x; cresce(); t.focus({ preventScroll: true }); }])); m.classList.add("cvpr"); m.firstChild.setAttribute("aria-label", "Respostas prontas"); m.firstChild.title = "Respostas prontas"; return m; }
  arq.onchange = () => { poe(arq.files[0]); arq.value = ""; };
  t.addEventListener("input", () => { g.texto = t.value; cresce(); });
  t.addEventListener("paste", (e) => { const a = [...(e.clipboardData?.files || [])].find((x) => /^image\//.test(x.type)); if (a) { e.preventDefault(); poe(a); } });
  t.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) { e.preventDefault(); f.requestSubmit(); } });
  rol.addEventListener("scroll", () => (colado = rol.scrollHeight - rol.scrollTop - rol.clientHeight < 60), { passive: true });
  const balao = (m, junto) => {
    const meu = m.de === lado, c = conv(), lido = c && (lado === "empresa" ? c.lidoSup : c.lidoEmp), visto = lido && m.quando && lido >= m.quando, s = m.indo ? ["Enviando", "relogio"] : visto ? ["Lida", "visto"] : ["Enviada", "ok"];
    return h("div", { class: "cvb" + (meu ? " eu0" : "") + (junto ? " junto" : ""), "data-m": m.id }, !junto && (!meu || lado === "empresa") && h("b", {}, m.de === "suporte" ? "Suporte SYNQ" : m.nome), m.tipo && ASSUNTOS[m.tipo] && h("em", { class: "cvk " + m.tipo }, ASSUNTOS[m.tipo][0]),
      foto(m.imagem) && h("button", { type: "button", class: "cvi", "aria-label": "Ampliar imagem", onclick: () => janela("Imagem", h("img", { class: "cvg", src: m.imagem, alt: "Imagem enviada na conversa" })).classList.add("larga") }, h("img", { src: m.imagem, alt: "Imagem enviada", onload: () => colado && desce() })), m.texto && h("p", {}, comLinks(m.texto)),
      lado === "suporte" && !meu && m.onde && h("small", { class: "cvo" }, m.onde), h("small", { class: "cvh" }, m.quando ? hora(new Date(m.quando)) : "", meu && h("span", { class: visto ? "lida" : "", role: "img", "aria-label": s[0], title: s[0] }, ic(s[1]))));
  };
  const desce = () => (rol.scrollTop = rol.scrollHeight);
  function pinta() {
    if (!L) return rol.replaceChildren(h("p", { class: "fraco cvv" }, "Carregando…")); if (!L.length) return rol.replaceChildren(vazio?.(escolhe) || h("p", { class: "fraco cvv" }, "Nenhuma mensagem ainda."));
    const alt = rol.scrollHeight - rol.scrollTop; let k0 = "", ant = null; const K = [];
    if (L.length >= n) K.push(bt("Ver mensagens anteriores", () => { n += 60; colado = false; ouve(); }, "v cvmais"));
    for (const m of L) { const k = iso(m.quando ? new Date(m.quando) : new Date()); if (k !== k0) { K.push(h("p", { class: "cvd" }, nomeDia(k))); k0 = k; ant = null; } K.push(balao(m, ant && ant.de === m.de && ant.nome === m.nome && Date.parse(m.quando) - Date.parse(ant.quando) < 3e5)); ant = m; }
    if (conv()?.situacao === "resolvida") K.push(h("p", { class: "cvd" }, lado === "empresa" ? "Conversa marcada como resolvida. Se precisar, é só escrever." : "Você marcou como resolvida."));
    rol.replaceChildren(...K); colado ? desce() : (rol.scrollTop = rol.scrollHeight - alt);
  }
  const visto = () => { const c = conv(); if (c && !document.hidden && el.isConnected && (lado === "empresa" ? c.naoEmp : c.naoSup) > 0) conversas.ler(id, lado).catch((x) => console.error("suporte", x.code)); };
  const ouve = () => { parar?.(); parar = conversas.mensagens(id, n, (x) => { const u = L?.at(-1)?.id; L = x; pinta(); visto(); const b = rol.querySelector(".cvb:last-of-type"); if (u && x.at(-1)?.id !== u && b && !parado()) b.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 180, easing: "ease-out" }); }, (x) => { console.error("suporte", x.code); L = []; pinta(); }); };
  const cab = h("header", { class: "cvc" }), el = h("section", { class: "cvq", "aria-label": "Conversa" }, cab, rol, f); let existia = false;
  const eu = { id, el, atualiza() { cab.replaceChildren(...topo().filter(Boolean)); const c = !!conv(); if (c && !existia) { existia = true; ouve(); } else if (!c && !L) { L = []; pinta(); } else if (L) pinta(); setTimeout(() => { if (!el.isConnected) return; cresce(); if (colado) desce(); visto(); }, 0); }, foca: () => t.focus({ preventScroll: true }), assunto: escolhe, fim() { parar?.(); parar = null; document.removeEventListener("visibilitychange", visto); } };
  document.addEventListener("visibilitychange", visto); pinta(); if (tipo) escolhe(tipo, false); requestAnimationFrame(cresce); return eu;
}

/* ---------- tela da empresa ---------- */
const semRegra = (email) => h("div", { class: "vazio" }, h("span", {}, ic("suporte")), h("h2", {}, "A conversa não abriu agora"), h("p", {}, "Confira a internet e recarregue a página. Se preferir, escreva por e-mail."), h("a", { class: "bt p", href: email }, "Escrever por e-mail"));
let raiz = null; const meuId = () => sess.empresa.id + (gere() ? "" : "_" + sess.uid);
export function telaSuporte({ topo, onde, email }) {
  const cab = topo("suporte", "Suporte", "Conte um erro, tire uma dúvida ou mande uma ideia. A resposta chega aqui.");
  if (sup.falta) return [cab, semRegra(email)]; if (!sup.carregou) return [cab, h("p", { class: "fraco" }, "Carregando…")];
  if (aberto?.lado !== "empresa" || aberto.id !== meuId()) {
    fecharQuadro(); aberto = quadro({ id: meuId(), lado: "empresa", conv: () => sup.minha, onde, topo: () => [h("i", { class: "av cvz" }, ic("suporte")), h("div", {}, h("b", {}, "Suporte SYNQ"), h("small", {}, gere() ? "Dono e gestores da empresa veem esta conversa" : "Esta conversa é sua: a empresa não vê"))],
      vazio: (escolhe) => h("div", { class: "cvn" }, h("h2", {}, "Como podemos ajudar?"), h("div", {}, Object.entries(ASSUNTOS).map(([k, [, frase, i]]) => h("button", { type: "button", onclick: () => escolhe(k) }, ic(i), h("span", {}, frase)))), h("p", { class: "fraco" }, "Não envie senhas. Se mandar uma foto da tela, confira se não aparece nada que você não queira mostrar.")) }); aberto.lado = "empresa";
    raiz = h("div", { class: "cv0", "data-v": "suporte" }, aberto.el);
  }
  aberto.atualiza(); return [cab, raiz];
}

/* ---------- painel de quem administra ---------- */
let VC = { filtro: "", busca: "", sel: "" }; const FILTROS = [["", "Todas"], ["n", "Sem resposta"], ["erro", "Erros"], ["dificuldade", "Dificuldades"], ["ideia", "Sugestões"], ["r", "Resolvidas"]];
let itens = null, chipsF = null, painel = null, D = null;
const nomeDe = (c) => c.nome + (c.pessoa && c.id.includes("_") ? ` (${c.pessoa})` : "");
function pintaLista() {
  if (!itens) return; const passa = (c) => (VC.filtro === "" ? c.situacao !== "resolvida" || c.id === VC.sel : VC.filtro === "n" ? semResposta(c) : VC.filtro === "r" ? c.situacao === "resolvida" : c.tipo === VC.filtro) && (!VC.busca || norm(c.nome + " " + c.pessoa + " " + c.texto).includes(norm(VC.busca))), L = sup.todas.filter(passa);
  for (const b of chipsF.children) { b.setAttribute("aria-pressed", String(b.dataset.fil === VC.filtro)); if (b.dataset.fil === "n") { const n = sup.todas.filter(semResposta).length; b.textContent = n ? `Sem resposta (${n})` : "Sem resposta"; } }
  const foco = document.activeElement?.dataset?.c;
  itens.replaceChildren(...(L.length ? L.map((c) => h("button", { type: "button", class: "cvl" + (c.id === VC.sel ? " on" : "") + (c.naoSup > 0 ? " nova" : ""), "data-c": c.id, "aria-current": c.id === VC.sel ? "true" : null, onclick: () => abrirConversa(c.id) }, h("i", { class: "av" }, siglas(c.nome)), h("span", {}, h("b", {}, nomeDe(c)), h("small", {}, c.de === "suporte" ? "Você: " : c.tipo && ASSUNTOS[c.tipo] && c.tipo !== "outro" ? ASSUNTOS[c.tipo][0] + ": " : "", c.texto)), h("span", { class: "cvx" }, h("time", {}, quandoL(c.quando)), c.naoSup > 0 && h("em", { "aria-label": `${c.naoSup} não lidas` }, c.naoSup)))) : [h("p", { class: "fraco cvv" }, sup.todas.length ? "Nenhuma conversa neste filtro." : "Quando uma empresa escrever, a conversa aparece aqui.")]));
  if (foco) itens.querySelector(`[data-c="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
const alvo = {};   // empresa escolhida que ainda não tem conversa
function abrirConversa(id) {
  VC.sel = id; fecharQuadro(); painel?.classList.add("aberta"); const c = () => sup.todas.find((x) => x.id === id);
  aberto = quadro({ id, lado: "suporte", conv: c, alvo, prontas: D?.prontas, topo: () => { const x = c() || alvo, e = id.split("_")[0]; return [h("button", { type: "button", class: "bi cvr", "aria-label": "Voltar para as conversas", onclick: () => { painel.classList.remove("aberta"); VC.sel = ""; fecharQuadro(); direita(); pintaLista(); } }, ic("esq")), h("i", { class: "av" }, siglas(x.nome)), h("div", {}, h("b", {}, x.nome), h("small", {}, [x.pessoa, D?.situacao?.(e)].filter(Boolean).join(" · ") || "Conversa nova")),
    h("span", { class: "dir" }, c() && (x.situacao === "resolvida" ? bt("Reabrir", () => situa(id, "aberta"), "v", "girar") : bt("Resolvida", () => situa(id, "resolvida"), "v", "ok")), D?.ficha && bt("Ver empresa", () => D.ficha(e), "v", "assinantes"))]; } });
  aberto.lado = "suporte"; direita(); aberto.atualiza(); pintaLista(); if (matchMedia("(pointer:fine)").matches) aberto.foca();
}
const situa = (id, s) => conversas.situar(id, s).then(() => toast(s === "resolvida" ? "Conversa resolvida." : "Conversa reaberta.", "ok"), (x) => { console.error(x); toast("Não consegui salvar. Tente de novo.", "erro"); });
const direita = () => painel?.lastElementChild.replaceChildren(aberto?.el || h("div", { class: "cvn" }, ic("suporte"), h("p", { class: "fraco" }, "Escolha uma conversa para responder.")));
// Começar a conversa a partir da ficha da empresa.
export const conversarCom = (e) => { Object.assign(alvo, { id: e.id, nome: e.nome, pessoa: "", situacao: "aberta" }); VC.filtro = ""; VC.busca = ""; VC.sel = e.id; };
export function telaConversas(dep) {
  D = dep; if (sup.falta) return h("p", { class: "alerta" }, "As conversas ainda não abriram: falta publicar a regra de segurança nova no Firebase.");
  if (!painel) {
    const q = h("input", { type: "search", placeholder: "Buscar conversa", "aria-label": "Buscar conversa", value: VC.busca, oninput: (e) => { VC.busca = e.target.value; pintaLista(); } });
    chipsF = h("div", { class: "cvt", role: "group", "aria-label": "Filtrar" }, FILTROS.map(([k, n]) => h("button", { type: "button", "data-fil": k, onclick: () => { VC.filtro = k; pintaLista(); } }, n))); itens = h("div", { class: "cvi0" });
    painel = h("div", { class: "cv0 cv2", "data-v": "assinantesc" }, h("aside", { "aria-label": "Conversas" }, h("div", { class: "cvq0" }, q, bi("enviar", "Avisar várias empresas", () => D.avisar())), chipsF, itens), h("div", { class: "cvdir" }));
  }
  if (VC.sel && (aberto?.lado !== "suporte" || aberto.id !== VC.sel)) abrirConversa(VC.sel); else { direita(); aberto?.atualiza(); }
  if (!VC.sel) painel.classList.remove("aberta"); pintaLista(); return painel;
}
// Chegou coisa nova com a tela aberta: só o quadro muda, sem mexer no que a pessoa está escrevendo.
export const atualizarSuporte = () => { if (raiz?.isConnected && aberto?.lado === "empresa") aberto.atualiza(); else if (painel?.isConnected) { pintaLista(); aberto?.atualiza(); } };
export const irPara = (id) => { VC.sel = id; if (painel?.isConnected) abrirConversa(id); };
