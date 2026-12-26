// Inventário: o que a empresa tem, quanto vale, onde está e quando volta.
import { h, brl, dia, hoje, somaDias, norm, soma, db, CATS_EQ } from "./nucleo.js?v=43";
import { ic, bt, bi, selo, janela, fechar, menu } from "./ui.js?v=43";
import { abrir, excluir } from "./fichas.js?v=43";
// Nomes para preencher mais rápido. Quem não achar o seu escreve do jeito que quiser.
const LISTA = {
  "Câmera": "Sony A7 III|Sony A7 IV|Sony A7 V|Sony A7S III|Sony A7C II|Sony FX3|Sony FX30|Sony FX6|Sony ZV-E10|Canon R5|Canon R6|Canon R6 Mark II|Canon R8|Canon C70|Canon 5D Mark IV|Nikon Z6 II|Nikon Z6 III|Nikon Z8|Fujifilm X-T5|Fujifilm X-H2S|Panasonic S5 II|Panasonic GH6|Blackmagic Pocket 6K|GoPro Hero 12|GoPro Hero 13|DJI Osmo Pocket 3|DJI Osmo Action 5 Pro|Insta360 X4",
  "Lente": "Sony 24-70mm f/2.8 GM II|Sony 70-200mm f/2.8 GM II|Sony 16-35mm f/2.8 GM|Sony 35mm f/1.4 GM|Sony 50mm f/1.2 GM|Sony 85mm f/1.4 GM|Sony 90mm f/2.8 Macro|Canon RF 24-70mm f/2.8|Canon RF 70-200mm f/2.8|Canon RF 50mm f/1.2|Canon RF 85mm f/1.2|Sigma 24-70mm f/2.8|Sigma 18-35mm f/1.8|Sigma 35mm f/1.4|Sigma 85mm f/1.4|Tamron 28-75mm f/2.8|Tamron 35-150mm f/2-2.8|Viltrox 27mm f/1.2",
  "Drone": "DJI Mini 3|DJI Mini 4 Pro|DJI Mini 5 Pro|DJI Air 3|DJI Air 3S|DJI Mavic 3 Pro|DJI Mavic 4 Pro|DJI Avata 2|DJI Inspire 3",
  "Áudio": "DJI Mic|DJI Mic 2|DJI Mic Mini|Rode Wireless Go II|Rode Wireless Pro|Rode VideoMic|Hollyland Lark M2|Sennheiser EW-D|Zoom H1n|Zoom H6|Zoom F3|Tascam DR-10L",
  "Luz": "Godox AD200 Pro|Godox AD600 Pro|Godox V1|Godox SL60W|Godox VL150|Aputure 120D II|Aputure 300D II|Aputure MC|Amaran 200x|Nanlite Forza 60|Nanlite PavoTube|Softbox|Rebatedor",
  "Suporte e movimento": "DJI RS 3|DJI RS 4|DJI RS 4 Pro|Zhiyun Weebill 3|Zhiyun Crane 4|Manfrotto 502|Tripé de câmera|Tripé de luz|Monopé|Slider|Gaiola",
  "Monitor e transmissão": "Atomos Ninja V|Atomos Shinobi|Hollyland Mars 400S|Hollyland Pyro H|Feelworld 5.5|Blackmagic ATEM Mini Pro",
  "Energia e memória": "Bateria de câmera|Bateria V-Mount|Carregador duplo|Cartão SD 128 GB|Cartão SD 256 GB|Cartão CFexpress|SSD externo 1 TB|SSD externo 2 TB|HD externo 4 TB",
  "Computador e outros": "MacBook Pro|MacBook Air|Mac mini|iPad|Monitor de edição|Mochila|Case rígido",
};
export const catDe = (nome) => Object.keys(LISTA).find((c) => LISTA[c].split("|").some((x) => norm(x) === norm(nome) || norm(x).endsWith(" " + norm(nome)))) || "";
const IC = { "Câmera": "foto", Lente: "olho", Drone: "drone", "Áudio": "microfone", Luz: "sol", "Suporte e movimento": "girar", "Monitor e transmissão": "tocar", "Energia e memória": "raio" }, icone = (c) => IC[c] || "camadas";
export const qtdE = (x) => Math.max(1, Math.round(+x.qtd || 1)), totalE = (L) => L.reduce((n, x) => n + qtdE(x) * (x.valor || 0), 0);
const un = (L) => L.reduce((n, x) => n + qtdE(x), 0);
export const atrasado = (x) => x.situacao === "Emprestado" && !!x.volta && x.volta < hoje();
const cor = (x) => (atrasado(x) ? "r" : { "Disponível": "v", "Em uso": "b", "Em conserto": "a", Emprestado: "l" }[x.situacao] || "c");
const onde = (x) => [x.situacao !== "Disponível" && x.com && `Com ${x.com}`, x.situacao !== "Disponível" && x.volta && `${atrasado(x) ? "devia ter voltado em" : "volta em"} ${dia(x.volta).slice(0, 5)}`].filter(Boolean).join(", ");
export const avisosE = () => [...db.equipamentos.filter(atrasado).map((x) => ["relogio", `${x.nome} ainda não voltou`, [x.com && `com ${x.com}`, `era para ${dia(x.volta)}`].filter(Boolean).join(", "), () => abrir("equipamentos", x), "Abrir"]),
  ...db.equipamentos.filter((x) => x.seguro && x.seguro <= somaDias(hoje(), 15) && x.seguro >= somaDias(hoje(), -30)).map((x) => ["alerta", `Seguro ${x.seguro < hoje() ? "vencido" : "vencendo"}: ${x.nome}`, `até ${dia(x.seguro)}`, () => abrir("equipamentos", x), "Abrir"])];
function escolher() {
  let cat = ""; const q = h("input", { type: "search", placeholder: "Busque por marca ou modelo", "aria-label": "Buscar equipamento" }), ch = h("div", { class: "chips eq-ch", role: "group", "aria-label": "Categoria" }), cx = h("div", { class: "eq-lista" });
  const T = Object.entries(LISTA).flatMap(([c, l]) => l.split("|").map((n) => [n, c])), ir = (x) => { fechar(d); abrir("equipamentos", x); };
  const pinta = () => { const t = norm(q.value).split(/\s+/).filter(Boolean), L = T.filter(([n, c]) => (!cat || c === cat) && t.every((p) => norm(n).includes(p)));
    ch.replaceChildren(...["", ...Object.keys(LISTA)].map((c) => h("button", { type: "button", class: c === cat ? "on" : "", "aria-pressed": String(c === cat), onclick: () => { cat = c; pinta(); } }, c || "Todos")));
    cx.replaceChildren(...L.map(([nome, categoria]) => h("button", { type: "button", onclick: () => ir({ nome, categoria }) }, h("i", {}, ic(icone(categoria))), h("span", {}, h("b", {}, nome), h("small", {}, categoria)), ic("mais"))), h("button", { type: "button", class: "eq-novo", onclick: () => ir({ nome: q.value.trim(), ...(cat ? { categoria: cat } : {}) }) }, h("i", {}, ic("lapis")), h("span", {}, h("b", {}, q.value.trim() ? `Cadastrar “${q.value.trim()}”` : "Escrever o nome"), h("small", {}, "Não está na lista")))); };
  q.addEventListener("input", pinta); const d = janela("Qual equipamento?", q, ch, cx); d.classList.add("eq-jan"); pinta(); if (innerWidth >= 700) q.focus();
}
export function telaEquipamentos({ topo, vBusca, vExp, acha, vista, desenhar, conta, vazio }) {
  const T = db.equipamentos, C = CATS_EQ.filter((c) => T.some((x) => x.categoria === c)), cat = C.includes(vista.eq) ? vista.eq : "", L = T.filter(acha).filter((x) => !cat || x.categoria === cat).sort((a, b) => atrasado(b) - atrasado(a) || CATS_EQ.indexOf(a.categoria) - CATS_EQ.indexOf(b.categoria) || a.nome.localeCompare(b.nome)), fora = T.filter((x) => x.situacao && x.situacao !== "Disponível");
  if (!T.length) return [topo("equipamentos", "Equipamentos", "O que a empresa tem, quanto vale e onde está."), h("section", { class: "eq-topo vaz1" }, luz(), h("div", {}, h("h2", {}, "Seu equipamento, sempre à vista"), h("p", {}, "Cadastre câmeras, lentes, drones e luzes. Você sabe quanto vale tudo, com quem está cada item e o que precisa voltar."), bt("Adicionar equipamento", escolher, "p", "mais")))];
  return [topo("equipamentos", "Equipamentos", "O que a empresa tem, quanto vale e onde está.", vBusca("Buscar equipamento"), vExp("equipamentos"), bt("Adicionar", escolher, "p", "mais")),
    h("section", { class: "eq-topo", "aria-label": "Resumo" }, luz(), h("div", {}, h("span", {}, "Valor do equipamento"), conta(totalE(T), brl), h("div", { class: "eq-nums" }, [[un(T), "itens"], [un(T) - un(fora), "disponíveis"], [un(fora), "fora ou em uso"]].map(([v, t]) => h("div", {}, conta(v), h("small", {}, t)))))),
    C.length > 1 && h("div", { class: "chips eq-ch", role: "group", "aria-label": "Categoria" }, ["", ...C].map((c) => h("button", { type: "button", class: c === cat ? "on" : "", "aria-pressed": String(c === cat), onclick: () => { vista.eq = c; desenhar(); } }, c || "Todos", h("em", {}, T.filter((x) => !c || x.categoria === c).length)))),
    L.length ? h("div", { class: "grade" }, L.map((x) => h("article", { class: "prod eq-c", "data-f": x.id, "data-t": x.mudou || "", tabindex: 0, onclick: () => abrir("equipamentos", x), onkeydown: (e) => e.key === "Enter" && e.target === e.currentTarget && abrir("equipamentos", x) },
      h("header", {}, h("i", { class: "eq-i" }, ic(icone(x.categoria))), h("span", {}, h("b", {}, x.nome), h("small", {}, x.categoria, qtdE(x) > 1 && ` · ${qtdE(x)} unidades`)), menu("", "pontos", ["Editar", "lapis", () => abrir("equipamentos", x)], ["Mover para a lixeira", "lixeira", () => excluir("equipamentos", x)])),
      h("div", {}, selo(x.situacao || "Disponível", cor(x)), onde(x) && h("small", { class: atrasado(x) ? "vm0" : "" }, onde(x)), x.valor ? h("strong", {}, brl(qtdE(x) * x.valor)) : null)))) : vazio("busca", "Nada encontrado", "Tente outro nome ou outra categoria.")];
}
const luz = () => h("div", { class: "eq-luz", "aria-hidden": "true" }, h("i"), h("i"), h("i"));
