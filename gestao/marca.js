// "Sua marca": logotipo, cor, letra, fundo e frases, com a prévia das páginas verdadeiras do cliente ao lado.
import { h, cfg, db, hoje, somaDias, salvarCfg, resumoDe, daCasa, temGaleria, exemploG, galeria, perfilDe } from "./nucleo.js?v=38";
import { LETRAS, CAPAS, PADRAO_V, lerVisual, siteLimpo, instaLimpo, carregaLetra, corDoLogo, contraste } from "../visual.js?v=68";
import { ic, toast, tentar, bt, campo, cp, lerImagem, lerFotoLeve, perguntar, erroEm } from "./ui.js?v=38";
import { exemploDoc, exemploPdf } from "./fichas.js?v=38";
import { ESTILOS_PDF, TAMANHOS, PADRAO_P, lerPdf, lerFolha, guiaA4, moldura } from "./capas.js?v=38";
import { baixarPdf } from "./pdf.js?v=38";
import { pronta } from "./galeria.js?v=38";

const CORES = [["Roxo", "#6d28d9"], ["Azul", "#1f4fd8"], ["Verde", "#1f6b4f"], ["Vinho", "#7a1f3d"], ["Terracota", "#b4532a"], ["Dourado", "#a67c2d"], ["Rosa", "#c2477f"], ["Preto", "#1c1a20"]];
const escolheImg = (f) => { const a = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp" }); a.onchange = () => a.files[0] && f(a.files[0]); a.click(); };
// Pontos de partida. Depois de escolher um, cada detalhe continua livre.
const ESTILOS = [["Essencial", { cor: "#6d28d9", letra: "", tema: "claro", capa: "esquerda", canto: "redondo" }], ["Clássico", { cor: "#7a1f3d", letra: "cormorant", tema: "claro", capa: "centro", canto: "reto" }], ["Revista", { cor: "#1c1a20", letra: "playfair", tema: "claro", capa: "esquerda", canto: "reto" }], ["Cinema", { cor: "#a67c2d", letra: "syne", tema: "escuro", capa: "faixa", canto: "reto" }], ["Delicado", { cor: "#c2477f", letra: "marcellus", tema: "claro", capa: "centro", canto: "redondo" }], ["Moderno", { cor: "#1f4fd8", letra: "geist", tema: "claro", capa: "faixa", canto: "redondo" }]];
let atual = null;
export const marcaSuja = () => !!atual?.sujo();

export function painelMarca(fotosCtr) {
  const v = { ...PADRAO_V, ...lerVisual(cfg.visual) }; const pf = lerPdf(cfg.pdf); let logo = cfg.logo || "", nome = cfg.empresa, antes = JSON.stringify([v, logo, pf]), aba = "contrato", doLogo = "";
  const sujo = () => JSON.stringify([lerVisual(v), logo, lerPdf(pf)]) !== antes, pe = h("div", { class: "pe mcpe" }), sit = h("small", { role: "status" });
  const muda = (x) => { Object.assign(v, x); marcaPe(); pintaEst(); manda(); };
  const marcaPe = () => { const s = sujo(); sit.textContent = s ? "Mudanças não salvas" : "Tudo salvo"; salva.disabled = !s; };

  /* ---------- controles ---------- */
  const radios = (nomeG, L, k, cl, faz) => h("div", { class: "mcop " + cl, role: "radiogroup", "aria-label": nomeG }, L.map(([id, t]) => h("label", {}, h("input", { type: "radio", name: "mc-" + k, value: id, checked: v[k] === id, onchange: () => muda({ [k]: id }) }), h("span", {}, faz?.(id), h("b", {}, t)))));
  const cores = h("div", { class: "mccor" }), livre = h("input", { type: "color", "aria-label": "Escolher outra cor" }), cod = h("input", { type: "text", maxlength: 7, "aria-label": "Código da cor", placeholder: "#6d28d9", spellcheck: false, autocapitalize: "off" });
  const pintaCores = () => {
    const L = [...(doLogo && !CORES.some((c) => c[1] === doLogo) ? [["Do seu logotipo", doLogo]] : []), ...CORES], agora = v.cor || "#6d28d9";
    cores.replaceChildren(...L.map(([n, c]) => h("button", { type: "button", class: "mcb", "aria-pressed": String(agora === c), title: n, "aria-label": n, style: `--c:${c}`, onclick: () => { muda({ cor: c }); pintaCores(); } }, agora === c && ic("ok")))); for (const b of cores.children) if (contraste(getComputedStyle(b).getPropertyValue("--c").trim() || "#000000", "#ffffff") < 3) b.classList.add("clara"); livre.value = cod.value = agora;
  };
  livre.addEventListener("input", () => { cod.value = livre.value; muda({ cor: livre.value }); }); livre.addEventListener("change", pintaCores);
  cod.addEventListener("input", () => { const c = cod.value.trim().replace(/^#?/, "#").toLowerCase(); if (/^#[0-9a-f]{6}$/.test(c)) { muda({ cor: c }); pintaCores(); } }); cod.addEventListener("blur", pintaCores);

  // Com logotipo, o estilo usa a cor dele.
  const corDe = (e) => doLogo || e.cor, est = h("div", { class: "mcest", role: "group", "aria-label": "Estilos prontos" });
  const acerta = () => { cx.querySelectorAll("input[type=radio]").forEach((r) => (r.checked = (v[r.name.slice(3)] || "") === r.value)); pintaCores(); };
  const pintaEst = () => est.replaceChildren(...ESTILOS.map(([n, e]) => { const c = corDe(e), on = ["letra", "tema", "capa", "canto"].every((k) => v[k] === e[k]) && (v.cor || "#6d28d9") === c, L = LETRAS[e.letra]; return h("button", { type: "button", "aria-pressed": String(on), onclick: () => { muda({ ...e, cor: c }); acerta(); } }, h("i", { class: `mce ${e.tema} ${e.capa} ${e.canto}`, "aria-hidden": "true", style: `--c:${c};--ct:${contraste(c, "#ffffff") < 3 ? "#15121b" : "#fff"}` }, h("u", { style: L ? `font-family:"${L[1]}";font-weight:${L[2]}` : "" }, "Ana e Leo"), h("s"), h("s")), h("b", {}, n)); }));

  const cxLogo = h("div", { class: "mclogo" });
  const pintaLogo = () => cxLogo.replaceChildren(h("div", { class: "mcq" }, logo ? h("img", { src: logo, alt: "Seu logotipo" }) : h("b", {}, nome)), h("p", { class: "dir ini" }, bt(logo ? "Trocar logotipo" : "Enviar logotipo", () => escolheImg(async (a) => { try { logo = await lerImagem(a); } catch { return toast("Não consegui ler essa imagem."); } doLogo = await corDoLogo(logo); if (doLogo) toast("Achei a cor do seu logotipo. Ela está na lista de cores."); pintaLogo(); pintaCores(); pintaEst(); marcaPe(); manda(); })), logo && bt("Remover", () => { logo = doLogo = ""; pintaLogo(); pintaCores(); pintaEst(); marcaPe(); manda(); }, "x")), h("small", { class: "fraco" }, "PNG sem fundo fica melhor. Sem logotipo, aparece o nome da empresa."));
  /* ---------- PDF ---------- */
  const mudaP = (x) => { Object.assign(pf, x); marcaPe(); if (aba !== "pdf") troca("pdf"); else manda(); }, cxPdf = h("div", {}), fotos1 = () => (cfg.fotosContrato || []).length > 0;
  const chave1 = (k, n, d, some) => !some && h("label", { class: "mcsw" }, h("input", { type: "checkbox", role: "switch", checked: pf[k], onchange: (e) => mudaP({ [k]: e.target.checked }) }), h("span", {}, h("b", {}, n), h("small", {}, d)));
  const regua1 = (k, n, a, b) => h("label", { class: "mcrg" }, h("span", {}, n), h("input", { type: "range", min: a, max: b, step: 5, value: pf[k], oninput: (e) => mudaP({ [k]: +e.target.value }) }));
  const pintaPdf = () => cxPdf.replaceChildren(
    h("div", { class: "mcop mcpdf", role: "radiogroup", "aria-label": "Capa do PDF" }, Object.entries(ESTILOS_PDF).map(([k, [n, d]]) => h("label", { title: d }, h("input", { type: "radio", name: "mp-estilo", value: k, checked: pf.estilo === k, onchange: () => { mudaP({ estilo: k }); pintaPdf(); } }), h("span", {}, h("i", { class: "mpg " + k, "aria-hidden": "true" }, h("u"), h("u"), h("u")), h("b", {}, n))))),
    pf.estilo === "foto" && !fotos1() ? h("p", { class: "alerta calmo" }, "Escolha a foto de abertura em “Fotos do contrato”, logo abaixo. Sem foto, a capa sai com a sua cor.") : "",
    h("h3", {}, "Letra do texto"), h("div", { class: "mcop mctam", role: "radiogroup", "aria-label": "Tamanho da letra" }, Object.entries(TAMANHOS).map(([k, n]) => h("label", {}, h("input", { type: "radio", name: "mp-tam", value: k, checked: pf.tam === k, onchange: () => mudaP({ tam: k }) }), h("span", {}, h("b", {}, n))))),
    h("h3", {}, "O que aparece"), h("div", { class: "mcsws" }, chave1("quadros", "Quadros “Em poucas palavras”", "Explicam cada parte em linguagem simples"), chave1("cabeca", "Cabeçalho com a sua marca", "Logotipo e nome do cliente em toda página", !!pf.folha), chave1("agua", "Logotipo ao fundo", logo ? "Bem claro, atrás do texto" : "Envie o logotipo para usar", !!pf.folha), chave1("rubrica", "Espaço para rubrica", "Uma linha no pé de cada página, para quem imprime")),
    h("h3", {}, "Papel timbrado"), h("p", { class: "fraco" }, "Já tem uma arte de folha A4? Ela vira o fundo de todas as páginas, e o texto cai na área livre."),
    h("p", { class: "dir ini" }, bt(pf.folha ? "Trocar a arte" : "Enviar arte A4", () => escolheImg(async (a) => { try { mudaP({ folha: await lerFolha(a) }); pintaPdf(); } catch (e) { toast(e.message); } }), "", "enviar"), bt("Baixar guia", () => { const a = h("a", { href: guiaA4(pf), download: "guia-papel-timbrado-A4.png" }); a.click(); }, "vai", "exportar"), pf.folha && bt("Remover", () => { mudaP({ folha: "" }); pintaPdf(); }, "x")),
    pf.folha ? h("div", { class: "mcrgs" }, regua1("topo", "Espaço no topo", 50, 360), regua1("baixo", "Espaço no rodapé", 60, 320)) : "",
    h("p", { class: "dir ini mcbx" }, bt("Baixar um exemplo em PDF", (e) => { const x = exemploPdf({ logo, visual: lerVisual(v), pdf: lerPdf(pf) }); baixarPdf(e.currentTarget, x.partes, { titulo: "Exemplo de contrato", autor: nome, marca: x.marca }); }, "p", "exportar")));
  const folhas = h("div", { class: "mcfl", tabindex: 0, "aria-label": "Páginas do PDF" }); let vezP = 0;
  // As primeiras páginas, desenhadas com o mesmo papel do arquivo final.
  const mandaPdf = () => { cancelAnimationFrame(vezP); vezP = requestAnimationFrame(() => {
    const y = folhas.scrollTop, o = exemploPdf({ logo, visual: lerVisual(v), pdf: lerPdf(pf) }), M = moldura(o.marca), P = M.P, L = o.partes(), capa = L.find((x) => x.matches(".pcapa")), doc = L.find((x) => x.matches(".papel")); doc.classList.add("a4");
    const pag = (k, cl = "") => h("div", { class: "mcpg " + cl }, h("div", { class: "a4x" }, k)), topo = P.folha ? P.topo : M.cab ? 104 : 54, baixo = P.folha ? P.baixo : 78;
    const p1 = h("div", { class: "mcp1", style: `padding-top:${doc.querySelector(".capa1") && !P.folha ? 0 : topo}px${P.folha ? `;background:#fff url(${P.folha}) 0 0/794px 1123px no-repeat` : ""}` }, M.cab && !doc.querySelector(".capa1") && h("div", { class: "a4x a4cab" }, M.cab), P.agua && logo && !P.folha && h("img", { class: "mcagua", src: logo, alt: "" }), h("div", { class: "mccorta", style: `height:${1123 - topo - baixo}px` }, doc), h("div", { class: "mcpe1", style: `--rx1:${M.cor}` }, h("span", {}, P.folha ? "" : M.pe), P.rubrica && h("span", {}, "Rubrica ____________"), h("b", {}, "1 de 9")));
    folhas.replaceChildren(...[capa && pag(capa), pag(p1)].filter(Boolean)); const k = folhas.clientWidth ? (folhas.clientWidth - 32) / 794 : .4; folhas.style.setProperty("--k", k.toFixed(4)); folhas.scrollTop = y;
  }); };
  const cxFoto = h("div", { class: "mcfoto" });
  const pintaFoto = () => cxFoto.replaceChildren(v.foto ? h("img", { src: v.foto, alt: "Foto de abertura" }) : "", h("p", { class: "dir ini" }, bt(v.foto ? "Trocar foto" : "Escolher foto", () => escolheImg(async (a) => { try { muda({ foto: await lerFotoLeve(a) }); pintaFoto(); troca("area"); } catch { toast("Não consegui ler essa foto."); } })), v.foto && bt("Remover", () => { muda({ foto: "" }); pintaFoto(); }, "x")), h("small", { class: "fraco" }, "Abre a área do cliente enquanto a galeria não fica pronta. Use só fotos que você tem autorização para mostrar."));
  const T = Object.fromEntries([["saud", "Boas-vindas na área do cliente", { t: "area", dica: "" }, 200], ["frase", "Frase da empresa, no rodapé", {}, 120], ["site", "Site", { dica: "suaempresa.com.br" }, 120], ["insta", "Instagram", { dica: "@suaempresa" }, 80]].map(([k, n, f, m]) => { const c = campo(f, k === "insta" && v.insta ? "@" + v.insta : v[k]); c.in.maxLength = m; if (k === "saud") c.in.placeholder = "Que bom ter você com a gente. Aqui você acompanha tudo."; c.in.addEventListener("input", () => muda({ [k]: c.in.value })); return [k, [n, c]]; }));

  /* ---------- prévia ---------- */
  // As páginas são as mesmas que o cliente abre. A moldura só recebe dados de exemplo.
  const H = hoje(), tipo = cfg.tipos?.[0] || "Trabalho", ct = db.contratos.find((x) => x.status !== "Cancelado"), casal = (a) => new URL(`img/casal/${a}`, location.href.split(/[?#]/)[0]).href;
  const G = (temGaleria() && db.galerias.find((g) => pronta(g))) || { coupleName: "Nome do cliente", date: H, message: "Foi uma alegria contar essa história.", heroCover: casal("0-1600.jpg"), videos: cfg.perfil === "foto" ? [] : [{ id: "v1", title: "Filme completo", url: "https://drive.google.com/file/d/exemplo0000000000/view", cover: casal("1-800.jpg"), duration: "12:00" }, { id: "v2", title: "Teaser", url: "https://drive.google.com/file/d/exemplo0000000001/view", cover: casal("2-800.jpg"), duration: "1:00" }], fotos: "" };
  const visual = () => lerVisual(v), frames = {}, prontas = {};
  const dados = { contrato: () => exemploDoc(), area: () => ({ cliente: "Nome do cliente", tipo, data: somaDias(H, 20), hora: "", local: "", entrega: somaDias(H, 80), perfil: ct ? perfilDe(ct) : cfg.perfil, contato: "5500000000000", recebe: nome, docs: [{ t: "Contrato", s: "assinado", d: H, k: "exemplo00000000000000000" }], parcelas: [{ n: "Entrada", v: H, r: 500, p: H, x: "" }, { n: "Parcela 2", v: somaDias(H, 25), r: 1000, p: "", x: "exemplo" }], edicao: { etapa: "", ok: false }, gal: null, rev: null, aval: null }) };
  const manda = () => {
    if (aba === "pdf") return mandaPdf(); const f = frames[aba]; if (!f || !prontas[aba]) return; const w = f.contentWindow, o = location.origin;
    if (aba === "galeria") { const g = exemploG(G), { foto, ...x } = visual(); w.postMessage({ previa: 1, g: { ...g, empresa: "previa", marca: nome, visual: { ...x, logo } } }, o); }
    else if (aba === "area") w.postMessage({ previa: 1, tela: "area", p: { ...dados.area(), nomeEmpresa: nome, logo, visual: visual() } }, o);
    else { const x = dados.contrato(); resumoDe(x.texto).then((r) => w.postMessage({ previa: 1, tela: "contrato", p: { titulo: x.titulo, texto: x.texto, resumo: r, cliente: "Nome do cliente", nomeEmpresa: nome, logo, visual: visual(), contratada: cfg.assinatura || "", documento: cfg.documento || "", fotos: cfg.fotosContrato || [], status: "aberto", expira: somaDias(H, 30) } }, o)); }
  };
  const ouvir = (e) => { if (!cx.isConnected) return removeEventListener("message", ouvir); if (e.origin !== location.origin || e.data?.previa !== "pronta") return; for (const k in frames) if (frames[k].contentWindow === e.source) { prontas[k] = true; if (k === aba) manda(); } };
  const palco = h("div", { class: "mctela" }), botoes = [["contrato", "Contrato"], ["pdf", "PDF"], ["area", "Área do cliente"], temGaleria() && !daCasa() && ["galeria", "Galeria"]].filter(Boolean), trilha = h("div", { class: "abas0 mcabas", role: "group", "aria-label": "Prévia" });
  const troca = (k) => {
    if (!botoes.some((b) => b[0] === k)) return; aba = k; trilha.replaceChildren(...botoes.map(([id, t]) => h("button", { type: "button", "aria-pressed": String(id === aba), onclick: () => troca(id) }, t)));
    folhas.hidden = k !== "pdf"; if (k === "pdf") { if (!folhas.isConnected) palco.append(folhas); } else if (!frames[k]) { frames[k] = h("iframe", { title: "Prévia: " + botoes.find((b) => b[0] === k)[1], src: k === "galeria" ? "../filmes.html?demo=1&previa=1" : "publico.html?demo=1&previa=" + k }); palco.append(frames[k]); }
    for (const x in frames) frames[x].hidden = x !== k; manda();
  };

  /* ---------- salvar ---------- */
  const salva = bt("Salvar a marca", async () => {
    const s = siteLimpo(v.site), i = instaLimpo(v.insta), x = lerVisual(v); if (s && !x.site) return erroEm(T.site[1], "Confira o endereço do site, como suaempresa.com.br."); if (i && !x.insta) return erroEm(T.insta[1], "Confira o nome no Instagram."); salva.disabled = true;
    if (JSON.stringify({ ...cfg, visual: x, logo, pdf: pf }).length > 980000) return toast("As imagens da marca ficaram pesadas demais juntas. Troque o logotipo ou a arte por um arquivo mais simples.");
    if (await tentar(async () => { const np = lerPdf(pf); await salvarCfg({ visual: x, logo, pdf: np }); antes = JSON.stringify([x, logo, np]); if (temGaleria()) await galeria.marca(); }, "Marca salva. Vale para os contratos, a área do cliente e as galerias.")) Object.assign(v, x); marcaPe();
  }, "p");
  const zera = bt("Voltar ao padrão", async () => { if (!await perguntar("Voltar ao visual do sistema?", "Cor, letra, fundo e frases voltam ao começo. O logotipo continua. Você ainda precisa salvar.", "Voltar ao padrão")) return; Object.assign(v, PADRAO_V); Object.assign(pf, PADRAO_P); pintaPdf(); for (const k in T) T[k][1].por(""); acerta(); pintaFoto(); marcaPe(); pintaEst(); manda(); }, "vai");
  pe.append(sit, h("button", { type: "button", class: "bt vai mcver", onclick: () => cx.querySelector(".mcp").scrollIntoView({ behavior: "smooth", block: "start" }) }, ic("olho"), "Prévia"), salva);

  const parte = (t, s, ...k) => h("section", { class: "mcs" }, h("h2", {}, t), s && h("p", { class: "fraco" }, s), k);
  for (const k in LETRAS) carregaLetra(k);
  const cx = h("div", { class: "mc1" }, h("div", { class: "mcc" },
    parte("Logotipo", "", cxLogo), parte("Comece por um estilo", "Um toque muda cor, letra, abertura e fundo. Depois, ajuste o que quiser.", est), parte("Cor", "Botões, links e detalhes. O sistema ajusta o tom para o texto continuar fácil de ler.", cores, h("div", { class: "mclivre" }, livre, cod)),
    parte("Letra dos títulos", "", radios("Letra dos títulos", [["", "Padrão"], ...Object.entries(LETRAS).map(([k, L]) => [k, L[0]])], "letra", "mclet", (k) => h("i", { style: k ? `font-family:"${LETRAS[k][1]}";font-weight:${LETRAS[k][2]}` : "" }, "Ana e Leo"))),
    parte("Abertura do contrato", "", radios("Abertura do contrato", Object.entries(CAPAS), "capa", "mccap", (k) => h("i", { class: "mcm " + k }, h("u"), h("u"), h("u")))),
    parte("PDF dos contratos", "A capa e o acabamento do arquivo que o cliente guarda. Vale também para propostas.", cxPdf),
    parte("Fundo da área e da galeria", "O contrato é sempre branco, como folha.", radios("Fundo", [["claro", "Claro"], ["escuro", "Escuro"]], "tema", "mccap", (k) => h("i", { class: "mcf " + k }))),
    parte("Cantos", "", radios("Cantos", [["redondo", "Arredondados"], ["reto", "Retos"]], "canto", "mccap", (k) => h("i", { class: "mck " + k }))),
    parte("Frases e contatos", "Em branco, não aparece nada.", h("div", { class: "campos" }, Object.entries(T).map(([k, [n, c]]) => cp(n, c, k === "saud" || k === "frase")))),
    parte("Foto de abertura", "", cxFoto), h("section", { class: "mcs" }, fotosCtr()), h("div", { class: "mczera" }, zera), pe), h("aside", { class: "mcp", id: "previa-marca" }, trilha, palco, h("button", { type: "button", class: "bt vai mcvolta", onclick: () => cx.scrollIntoView({ behavior: "smooth", block: "start" }) }, "Voltar a editar")));
  pintaLogo(); pintaCores(); pintaFoto(); pintaPdf(); marcaPe(); new ResizeObserver(() => aba === "pdf" && mandaPdf()).observe(palco); addEventListener("message", ouvir); if (logo) corDoLogo(logo).then((c) => { doLogo = c; if (c) { pintaCores(); pintaEst(); } }); pintaEst(); troca("contrato"); atual = { sujo };
  return cx;
}
addEventListener("beforeunload", (e) => { if (atual?.sujo() && document.querySelector(".mc1")) e.preventDefault(); });
