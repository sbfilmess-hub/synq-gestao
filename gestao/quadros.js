// Lista de quadros visuais, modelos prontos, imagens e link para o cliente.
import { horizonte } from "./ferramentas.js?v=40";
import { h, hoje, dia, db, cfg, gere, salvarReg, novoId, codigo, publicos, figuras, quadroPublico } from "./nucleo.js?v=40";
import { ic, bt, bi, menu, tentar, toast, janela, fechar, campo, cp, copiar, lerFotoLeve } from "./ui.js?v=40";
import { excluir } from "./fichas.js?v=40";
import { abrirQuadro, itemNovo as I, ligaNova as L, mini } from "./quadro.js?v=40";

/* ---------- modelos ---------- */
const mapa = () => {
  const c = I("ideia", 0, 250, { rot: "Tema central", titulo: "O que este projeto precisa dizer", texto: "Resuma em uma frase a mensagem que fica.", dest: true, w: 300, h: 180 }), P = [["Quem vai ver", "Para quem é este trabalho e o que essa pessoa valoriza."], ["História", "O começo, a virada e o final que você quer contar."], ["Imagem e som", "Luz, cor, enquadramento, trilha e ritmo."]].map(([titulo, texto], i) => I("ideia", 420, i * 230, { rot: `Caminho ${i + 1}`, titulo, texto, w: 290, h: 170 }));
  const F = [I("nota", 820, 10, { titulo: "Tom de voz", texto: "Três palavras que combinam com este cliente.", cor: "roxo" }), I("imagem", 820, 215, { titulo: "Cena de referência", texto: "Escolha uma imagem que mostre o clima.", h: 220 }), I("paleta", 820, 480, { titulo: "Cores do projeto", texto: "Troque pelas cores da marca ou do evento." })];
  return { itens: [c, ...P, ...F], liga: [...P.map((p) => L(c.id, p.id)), ...P.map((p, i) => L(p.id, F[i].id))] };
};
const mood = () => {
  const g = I("grupo", 0, 90, { titulo: "Direção visual", w: 860, h: 620 }), g1 = { g: g.id };
  return { itens: [I("texto", 0, 0, { titulo: "O clima deste trabalho", w: 700 }), g, I("imagem", 24, 150, { ...g1, titulo: "Luz principal", texto: "Referência de luz e contraste.", w: 490, h: 330 }), I("imagem", 538, 150, { ...g1, titulo: "Detalhes", texto: "Texturas, mãos, objetos.", w: 298, h: 240 }), I("nota", 538, 414, { ...g1, titulo: "Intenção", texto: "O que a pessoa deve sentir ao ver a primeira cena?", w: 298, h: 270 }), I("paleta", 24, 504, { ...g1, titulo: "Cores", texto: "Tons para luz, figurino e finalização.", w: 490, h: 180 }), I("galeria", 920, 120, { titulo: "Mais referências" }), I("nota", 920, 470, { titulo: "Evitar", texto: "O que não combina com este trabalho.", cor: "rosa", h: 180 })], liga: [] };
};
const funil = () => {
  const D = [["Descoberta", "Quem ainda não conhece", "Vídeo curto que mostra o resultado nos primeiros segundos.", ["Gancho de 3 segundos", "Bastidores rápidos"]], ["Interesse", "Quem já viu e quer saber mais", "Vídeo que explica como você trabalha e prova com exemplos.", ["Depoimento de cliente", "Antes e depois"]], ["Decisão", "Quem está escolhendo", "Vídeo com o convite claro para pedir orçamento.", ["Perguntas comuns", "Convite para conversar"]]], A = [], B = [];
  D.forEach(([titulo, rot, texto, X], i) => { const x = I("ideia", i * 400, 100, { rot, titulo, texto, dest: i === 0, w: 300, h: 180 }), N = X.map((t, k) => I("nota", i * 400 + 10, 340 + k * 150, { titulo: t, texto: "Escreva a ideia do vídeo.", cor: ["roxo", "azul", "verde"][i], h: 120 })); A.push(x, ...N); B.push(...N.map((n) => L(x.id, n.id))); if (i) B.push(L(A.find((z) => z.titulo === D[i - 1][0]).id, x.id, { seta: "fim", tra: "linha" })); });
  return { itens: [I("texto", 0, 0, { titulo: "Cada vídeo com um papel", w: 700 }), ...A], liga: B };
};
const roteiro = () => { const C = ["Abertura", "Apresentação", "Virada", "Ponto alto", "Fechamento"].map((t, i) => [I("imagem", i * 350, 110, { titulo: `${i + 1}. ${t}`, texto: "Descreva o enquadramento.", w: 310, h: 260 }), I("nota", i * 350, 400, { titulo: "Som e fala", texto: "Trilha, ruídos e o que é dito.", w: 310, h: 140, cor: i % 2 ? "azul" : "roxo" })]); return { itens: [I("texto", 0, 0, { titulo: "Cena por cena", w: 700 }), ...C.flat()], liga: C.slice(1).map((c, i) => L(C[i][0].id, c[0].id, { seta: "fim", tra: "linha", lde: "d", lpara: "e" })) }; };
const MOD = { mood: ["Referências visuais", "Junte cenas, luz e cores em uma direção clara.", mood], mapa: ["Mapa mental", "Parta de um tema e ligue as ideias que nascem dele.", mapa], funil: ["Funil de vídeos", "Da descoberta à decisão: cada vídeo com um papel.", funil], roteiro: ["Quadro de cenas", "Desenhe a sequência antes do dia da gravação.", roteiro] };
export const exemplosQ = (H) => [{ id: "qd1", nome: "Casamento da Ana", modelo: "mood", criado: H, ...(() => { const q = mood(), f = q.itens.filter((x) => x.t === "imagem"); f[0].fig = "img/casal/0-1600.jpg"; f[1].fig = "img/casal/1-1600.jpg"; return q; })() }, { id: "qd2", nome: "Ideias para o ano que vem", modelo: "mapa", criado: H, ...mapa() }];

/* ---------- lista ---------- */
let aberto = null, dono = "";
const cabe = (q) => { if (JSON.stringify(q).length > 700000) throw Object.assign(new Error("grande"), { code: "grande" }); };
const nomear = (nome, tit, sim) => new Promise((ok) => { let r = ""; const c = campo({ ob: 1 }, nome); c.in.maxLength = 120; const d = janela(tit, h("form", { onsubmit: (e) => { e.preventDefault(); r = c.ler().trim(); if (r) fechar(d); } }, cp("Nome do quadro", c, 1), h("div", { class: "pe" }, bt("Cancelar", () => fechar(d), "vai"), h("button", { class: "bt p" }, sim)))); d.addEventListener("close", () => ok(r)); c.in.focus(); c.in.select(); });
async function criarQ(k) { const nome = await nomear(k ? MOD[k][0] : "", k ? `Novo quadro: ${MOD[k][0].toLowerCase()}` : "Novo quadro", "Criar quadro"); if (!nome) return; const id = novoId(); if (await tentar(() => salvarReg("quadros", { id, nome, modelo: k || "", criado: hoje(), ...(k ? MOD[k][2]() : { itens: [], liga: [] }) }))) abrirQ(id); }
const atual = (id) => db.quadros.find((x) => x.id === id);
export function abrirQ(id) {
  const x = atual(id); if (!x) return toast("Este quadro não está mais na lista."); aberto?.fim(); dono = id; let mexeu = false;
  aberto = abrirQuadro({ dados: x, nome: x.nome, modelo: MOD[x.modelo]?.[0] || "", edita: gere(), figura: figuras.ler,
    guardarFig: async (f) => { const dados = await lerFotoLeve(f, 160000); return { id: await figuras.guardar(dados), dados }; },
    salvar: async (q) => { cabe(q); const a = atual(id); if (!a) throw new Error("sumiu"); mexeu = true; await salvarReg("quadros", { ...a, itens: q.itens, liga: q.liga }, a); },
    renomear: async () => { await aberto.salva(); const a = atual(id), n = await nomear(a.nome, "Renomear quadro", "Guardar"); if (!n || n === a.nome) return ""; return (await tentar(() => salvarReg("quadros", { ...a, nome: n }, a), "Nome alterado.")) ? n : ""; },
    compartilhar: () => { mexeu = false; compartilhar(id); }, sair: () => { aberto = null; dono = ""; const a = atual(id); if (mexeu && a?.link) publicar(a).catch((e) => { console.error(e); toast("O quadro foi salvo, mas o link do cliente não foi atualizado. Abra Compartilhar e atualize.", "erro"); }); } });
}
export const sairQ = () => { aberto?.fim(); aberto = null; dono = ""; };
addEventListener("hashchange", sairQ);

/* ---------- link do cliente ---------- */
const figsDe = (q) => [...new Set(q.itens.flatMap((x) => [x.fig, ...(x.figs || []).map((f) => f.fig)]).filter(Boolean))], enderecoQ = (t) => new URL("publico.html?t=" + t, location.href).href;
// O link leva uma cópia: o que o cliente abre nunca é o quadro de trabalho.
async function publicar(x, t = x.link) {
  const L = figsDe(x).slice(0, 60), M = {}; let n = 0; for (const id of L) { const dados = await figuras.ler(id).catch(() => ""); if (!dados) continue; const k = `${t}-${n++}`; M[id] = k; await publicos.apagar(k).catch(() => {}); await quadroPublico(k, { dados }); }
  for (let i = n; i < (x.linkFigs || 0); i++) await publicos.apagar(`${t}-${i}`).catch(() => {});
  await publicos.apagar(t).catch(() => {}); await quadroPublico(t, { titulo: x.nome, itens: x.itens, liga: x.liga, figs: M }); return n;
}
async function fecharLink(x) { for (let i = 0; i < (x.linkFigs || 0); i++) await publicos.apagar(`${x.link}-${i}`).catch(() => {}); await publicos.apagar(x.link); const a = atual(x.id); await salvarReg("quadros", { ...a, link: "", linkFigs: 0 }, a); }
function compartilhar(id) {
  const cx = h("div", { class: "qd-sh" }), d = janela("Compartilhar por link", h("p", { class: "txt" }, "Quem tem o link vê este quadro sem entrar no sistema. Só para leitura."), cx);
  const mostra = () => { const x = atual(id), on = !!x.link; let indo = false; const faz = async (f, ok) => { if (indo) return; indo = true; cx.classList.add("indo"); await tentar(f, ok); indo = false; cx.classList.remove("indo"); mostra(); };
    const c = h("input", { type: "checkbox", role: "switch", checked: on, "aria-label": "Link público", onchange: () => (on ? faz(() => fecharLink(atual(id)), "Link desligado. Quem tinha o endereço não abre mais.") : faz(async () => { const t = codigo(), n = await publicar(atual(id), t), a = atual(id); await salvarReg("quadros", { ...a, link: t, linkFigs: n }, a); }, "Link pronto para enviar.")) });
    cx.replaceChildren(...[h("label", { class: "linha chave0" }, h("span", {}, h("b", {}, "Link público"), h("small", {}, on ? "Ligado. As mudanças aparecem para o cliente quando você fecha o quadro." : "Desligado")), c), on && h("div", { class: "qd-en" }, h("input", { type: "text", readOnly: true, value: enderecoQ(x.link), "aria-label": "Endereço do quadro", onfocus: (e) => e.target.select() }), bt("Copiar", () => copiar(enderecoQ(x.link), "Link copiado."), "p", "copiar")), on && h("p", { class: "dir ini" }, h("a", { class: "bt", href: enderecoQ(x.link), target: "_blank", rel: "noopener" }, ic("olho"), "Ver como o cliente"), bt("Atualizar agora", () => faz(async () => { const n = await publicar(atual(id)), a = atual(id); if (n !== a.linkFigs) await salvarReg("quadros", { ...a, linkFigs: n }, a); }, "Link atualizado."), "", "girar"))].filter(Boolean)); };
  mostra();
}

const arteM = (k) => { const q = MOD[k][2](); return h("div", { class: "qd-am" }, mini(q)); }, miniQ = new Map(), miniDe = (x) => { const c = miniQ.get(x.id); if (c && c.m === x.mudou) return c.s.cloneNode(true); const s = mini(x); miniQ.set(x.id, { m: x.mudou, s }); return s.cloneNode(true); };
export function telaQuadros({ vBusca, acha, vazio }) {
  const T = db.quadros, V = T.filter((x) => acha({ nome: x.nome })).sort((a, b) => String(b.mudou || "").localeCompare(String(a.mudou || "")));
  return [horizonte("quadros", "Quadros visuais", "Junte referências, ligue ideias e apresente a sua direção.", [], T.length > 0 && vBusca("Buscar quadro"), bt("Novo quadro", () => criarQ(""), "p", "mais")),
    h("section", { class: "qd-ms" }, h("h2", {}, "Comece por um modelo"), h("div", {}, Object.entries(MOD).map(([k, [n, s]]) => h("button", { type: "button", class: "qd-md", onclick: () => criarQ(k) }, arteM(k), h("b", {}, n), h("small", {}, s))))),
    T.length > 0 && h("h2", { class: "qd-h2" }, "Seus quadros"),
    V.length ? h("div", { class: "qd-ls" }, V.map((x) => h("article", { class: "qd-cd", "data-f": x.id, "data-t": x.mudou || null }, h("button", { type: "button", class: "qd-ab", "aria-label": "Abrir " + x.nome, onclick: () => abrirQ(x.id) }, x.itens?.length ? miniDe(x) : h("span", { class: "qd-vz" }, ic("quadros"), "Quadro vazio")), h("footer", {}, h("div", {}, h("b", {}, x.nome), h("small", {}, [`${x.itens?.length || 0} ${x.itens?.length === 1 ? "item" : "itens"}`, x.mudou && dia(x.mudou.slice(0, 10)), x.link && "com link"].filter(Boolean).join(" · "))), menu("", "pontos", ["Abrir", "olho", () => abrirQ(x.id)], ["Renomear", "lapis", async () => { const n = await nomear(x.nome, "Renomear quadro", "Guardar"); if (n) tentar(() => salvarReg("quadros", { ...x, nome: n }, x), "Nome alterado."); }], ["Compartilhar", "compartilhar", () => compartilhar(x.id)], ["Duplicar", "copiar", () => tentar(() => salvarReg("quadros", { ...x, id: novoId(), nome: `${x.nome} (cópia)`.slice(0, 120), link: "", linkFigs: 0, criado: hoje() }), "Quadro duplicado.")], ["Mover para a lixeira", "lixeira", async () => { if (x.link) await tentar(() => fecharLink(x)); excluir("quadros", atual(x.id) || x); }])))))
      : T.length ? vazio("quadros", "Nenhum quadro encontrado", "Tente outra palavra.") : vazio("quadros", "Nenhum quadro ainda", "Escolha um modelo acima ou comece com um espaço livre.", bt("Novo quadro", () => criarQ(""), "p", "mais"))];
}
