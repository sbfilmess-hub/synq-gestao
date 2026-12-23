// Editor do contrato: a pessoa vê a folha pronta, toca na cláusula e muda ali mesmo. Números e citações se acertam sozinhos.
import { $, h, cfg, norm, montarTexto, EVENTOS } from "./nucleo.js?v=28";
import { ic, bt, bi, menu, toast, fechar, janela, perguntar, campo, cp, parado } from "./ui.js?v=28";
import { lerContrato, escreverContrato, escreverItens, todas, numeros, temCapa, organizar, novaClausula, soTexto } from "./clausulas.js?v=28";
import { PRONTAS } from "./contratos.js?v=28";
import { desenharDoc, cenario, EXEMPLO, verModelo } from "./fichas.js?v=28";

// Na tela, os dados que entram sozinhos têm nome de gente: ‹Nome do cliente› em vez de {cliente}.
const DADOS = { cliente: "Nome do cliente", documento: "CPF ou CNPJ do cliente", endereco: "Endereço do cliente", telefone: "Telefone do cliente", email: "E-mail do cliente", cliente2: "Segundo contratante", documento2: "CPF do segundo contratante", telefone2: "Telefone do segundo contratante", aniversariante: "Aniversariante", nascimento: "Nascimento da aniversariante", testemunha: "Testemunha", numero: "Número do contrato", trabalho: "Título do trabalho", produtos: "Produtos", inclui: "O que inclui", data: "Data do trabalho", horario: "Horário", local: "Local", entrega: "Data de entrega", total: "Valor total", forma: "Forma de pagamento", parcelas: "Parcelas", parcelas_lista: "Lista de parcelas", empresa: "Nome da empresa", empresa_documento: "CPF ou CNPJ da empresa", empresa_endereco: "Endereço da empresa", empresa_telefone: "Telefone da empresa", empresa_email: "E-mail da empresa", representante: "Representante da empresa", representante_documento: "CPF do representante", cidade: "Cidade da empresa", servico: "Serviço", hoje: "Data de hoje", hoje_extenso: "Data de hoje por extenso", participantes: "Quem participa", qtd_fotos: "Fotos incluídas", trocas: "Trocas de roupa", imovel: "Imóvel", area: "Área", acesso: "Quem abre o imóvel", projeto: "Projeto", uso: "Onde o material vai aparecer", uso_prazo: "Prazo de uso", formatos: "Formatos de entrega", duracao: "Duração final", material: "Como o material chega", funcao: "Função", equipamento: "Equipamento", entrega_material: "Como o material é entregue" };
const GRUPOS = [["Cliente", ["cliente", "documento", "endereco", "telefone", "email", "cliente2", "aniversariante", "testemunha"]], ["Trabalho", ["trabalho", "data", "horario", "local", "entrega", "produtos", "total", "forma", "numero"]], ["Do seu ramo", ["participantes", "qtd_fotos", "trocas", "imovel", "area", "acesso", "projeto", "uso", "uso_prazo", "formatos", "duracao", "material", "funcao", "equipamento", "entrega_material"]], ["Empresa", ["empresa", "empresa_documento", "empresa_endereco", "empresa_telefone", "empresa_email", "representante", "cidade", "hoje", "hoje_extenso"]]];
const FESTA = { casamento: "só em casamento", "15anos": "só em 15 anos", outros: "só nos outros eventos" }, SERV = { foto: "só se tiver foto", video: "só se tiver filmagem", sofoto: "só quando for apenas foto", sovideo: "só quando for apenas filmagem", fotoevideo: "só quando tiver foto e filmagem" };
const ehBullet = (x) => /^\s*[•\-*✓]\s+/.test(x), semMarca = (x) => x.replace(/^\s*[•\-*✓]\s+/, "").trim(), segura = (x) => x.replace(/^\s*[#>~?[\]:]+\s*/, "").replace(/⟦|⟧/g, "");

export function abrirEditor({ titulo = "Editar contrato", nome = "", texto = "", guardadas = [], modelo = true, original = "", salvar, menuExtra = [] }) {
  const doc = lerContrato(texto); doc.guardadas = guardadas.map((g) => ({ ...novaClausula(g.titulo, "", g.texto, g.num !== false), parte: g.parte }));
  let editando = "", tras = [], inicio = "", d, ultimo = null; const foto = () => JSON.stringify({ topo: doc.topo, partes: doc.partes, guardadas: doc.guardadas }), volta = (s) => Object.assign(doc, JSON.parse(s)), sujo = () => foto() !== inicio || nomeC?.ler() !== nome;
  const lembra = () => { const s = foto(); if (tras.at(-1) !== s) tras.push(s); if (tras.length > 60) tras.shift(); };
  const nomeC = modelo && campo({ ob: 1, dica: "Nome do modelo" }, nome), folha = h("div", { class: "papel ctr edp" }), indice = h("nav", { class: "edi", "aria-label": "Cláusulas" }), q = modelo && cenario(texto, () => pinta());
  const EX = () => (modelo ? EXEMPLO(...q.ler()) : {}), vale = (tags) => { if (!modelo || !tags.length) return true; const [p, e] = q.ler(), f = p !== "filme", v = p !== "foto", V = { foto: f, video: v, sofoto: f && !v, sovideo: v && !f, fotoevideo: f && v, [e]: true }; return tags.every((t) => V[t]); };

  /* ---------- texto amigável e de volta ---------- */
  const N = () => numeros(doc), nomeDe = (k) => [...todas(doc), ...doc.guardadas].find((c) => c.id === k)?.titulo;
  const cita = (t) => { const n = N(); return t.replace(/([Cc]láusula) ⟦(\w+)⟧/g, (x, p, k) => (n[k] ? `${p} ${n[k]}` : `cláusula “${nomeDe(k) || "removida"}”`)); };
  const amigo = (t) => cita(String(t || "")).replace(/\{(\w+)\}/g, (m, k) => (DADOS[k] ? `‹${DADOS[k]}›` : m));
  const deAmigo = (t) => { const n = Object.fromEntries(Object.entries(N()).map(([k, v]) => [v, k])); return segura(t).replace(/‹([^›]*)›/g, (m, x) => { const k = Object.keys(DADOS).find((y) => norm(DADOS[y]) === norm(x)); return k ? `{${k}}` : m; }).replace(/([Cc]láusula) (\d+)\b(?!\s*·)/g, (m, p, x) => (n[x] ? `${p} ⟦${n[x]}⟧` : m)); };

  // Caixa de texto que cresce com o conteúdo. O negrito fica guardado por trecho, sem mostrar asteriscos.
  function caixa(v, muda, rot, dica = "", so1) {
    const neg = [...String(v).matchAll(/\*\*([^*]+)\*\*/g)].map((m) => amigo(m[1])), e = h("textarea", { rows: 1, "aria-label": rot, placeholder: dica, maxlength: 4000 }); e.value = amigo(String(v).replace(/\*\*/g, ""));
    const alto = () => { e.style.height = "auto"; e.style.height = e.scrollHeight + 2 + "px"; }, sai = () => { let t = so1 ? e.value.replace(/\s*\n\s*/g, " ") : e.value; for (const x of neg) if (x && t.includes(x)) t = t.replace(x, `**${x}**`); muda(t.split("\n").map(deAmigo).join("\n")); };
    for (const k of ["focus", "click", "input"]) e.addEventListener(k, () => (ultimo = e)); e.addEventListener("input", () => { alto(); sai(); }); e.negrito = () => { const x = e.value.slice(e.selectionStart, e.selectionEnd).trim(); if (!x || x.includes("\n")) return toast("Selecione um trecho da mesma linha primeiro."); const i = neg.indexOf(x); i < 0 ? neg.push(x) : neg.splice(i, 1); sai(); toast(i < 0 ? "Trecho em negrito." : "Negrito retirado."); };
    requestAnimationFrame(alto); return e;
  }
  // Linhas de dentro de um item. As que ninguém mexeu continuam com as condições que tinham.
  const partesDe = (l) => { const m = l.match(/^((?:\[\w+\] ?)*\??)\s*(- )?(.*)$/); return { pre: m[1], bul: m[2] || "", t: m[3] }; };
  const juntaSubs = (novas, velhas) => novas.filter((x) => x.trim()).map((x, i) => { const bul = ehBullet(x), t = semMarca(x), V = velhas.map(partesDe), igual = V.find((v) => v.t === t) || (V.length === novas.length ? V[i] : null); return `${igual?.pre ? igual.pre.replace(/\s*$/, igual.pre.endsWith("?") ? "" : " ") : ""}${bul ? "- " : ""}${t}`; });

  /* ---------- formulário de um item ---------- */
  function quando(b) {
    if (!modelo) return null; const usaE = q.el && /Tipo de evento/.test(q.el.textContent), e = b.tags.find((t) => FESTA[t]) || "", s = b.tags.find((t) => SERV[t]) || "", diz = [FESTA[e], SERV[s]].filter(Boolean).join(" e "); if (!q.el && !diz) return null;
    const sel = (O, v, rot) => h("select", { "aria-label": rot, onchange: (ev) => { b.tags = [...b.tags.filter((t) => !O[t]), ...(ev.target.value ? [ev.target.value] : [])]; resumo.textContent = "Aparece " + ([FESTA, SERV].map((M) => M[b.tags.find((t) => M[t])]).filter(Boolean).join(" e ") || "sempre"); } }, h("option", { value: "" }, "sempre"), Object.entries(O).map(([k, n]) => h("option", { value: k, selected: k === v }, n))), resumo = h("summary", {}, "Aparece " + (diz || "sempre"));
    return h("details", { class: "edq" }, resumo, usaE && sel(FESTA, e, "Em qual evento"), sel(SERV, s, "Em qual serviço"));
  }
  function formItem(b, I, refaz) {
    const move = (n) => () => { const i = I.indexOf(b), j = i + n; if (j < 0 || j >= I.length) return; const e = [I[i].esp, I[j].esp]; [I[i], I[j]] = [I[j], I[i]]; [I[i].esp, I[j].esp] = [e[0], e[1]]; refaz(); }, F = [];
    if (b.tipo === "resumo") F.push(h("small", {}, "Em poucas palavras"), caixa(b.texto, (t) => (b.texto = t), "Resumo em poucas palavras", "Explique a cláusula como se falasse com o cliente", 1));
    else if (b.tipo === "capa") F.push(h("small", {}, "Título da capa"), caixa(b.titulo, (t) => (b.titulo = t.replace(/\|/g, "")), "Título da capa", "", 1), h("small", {}, "Nome em destaque"), caixa(b.nome, (t) => (b.nome = t), "Nome em destaque", "", 1));
    else if (b.tipo === "dado") F.push(h("p", { class: "edd" }, ic("ok"), b.dado === "inclui" ? "Lista do que está incluído. Vem do produto escolhido no contrato." : "Lista de parcelas. Vem do pagamento combinado no contrato."));
    else if (b.tipo === "tempo") F.push(h("small", {}, "Linha do tempo: etapa e prazo até a próxima"), h("div", { class: "edt" }, b.passos.map((x, i) => { const c = h("input", { value: amigo(x.replace(/^:\w+:\s*/, "")), "aria-label": i % 2 ? "Prazo" : "Etapa", class: i % 2 ? "pz" : "", maxlength: 60 }), ico = x.match(/^:\w+:\s*/)?.[0] || ""; c.addEventListener("input", () => (b.passos[i] = ico + deAmigo(c.value.replace(/>/g, "")))); return c; })), h("div", { class: "atalhos" }, h("button", { type: "button", onclick: () => { b.passos.push("até 5 dias", ":sim: Nova etapa"); refaz(); } }, ic("mais"), "Etapa"), b.passos.length > 3 && h("button", { type: "button", onclick: () => { b.passos.splice(-2); refaz(); } }, "Tirar a última")));
    else if (b.tipo === "lista") F.push(h("small", {}, "Lista, um item por linha"), caixa(b.linhas.map((x) => partesDe(x).t).join("\n"), (t) => (b.linhas = juntaSubs(t.split("\n").map((x) => "- " + semMarca(x)).filter((x) => x.length > 2), b.linhas)), "Itens da lista"));
    else if (b.tipo === "item") {
      const t = h("input", { value: amigo(b.titulo), placeholder: "Título (opcional)", "aria-label": "Título do parágrafo", maxlength: 80 }); t.addEventListener("input", () => { b.titulo = deAmigo(t.value).replace(/[:*]/g, "").trim(); b.forte = b.titulo.length > 38 || !/^[A-ZÀ-Ý]/.test(b.titulo); if (!b.titulo) b.forte = false; });
      const temT = !!b.titulo || (!b.texto && !b.subs.length), poe = !temT && h("button", { type: "button", class: "edtt", onclick: () => { t.hidden = false; poe.hidden = true; t.focus(); } }, "Pôr título"); t.hidden = !temT;
      F.push(t, caixa([b.texto, ...b.subs.map((x) => { const p = partesDe(x); return (p.bul ? "• " : "") + p.t; })].join("\n"), (v) => { const [a, ...r] = v.split("\n"); b.texto = a; b.subs = juntaSubs(r, b.subs); }, "Texto do parágrafo", "Escreva a regra. Comece uma linha com • para fazer uma lista"), poe);
    } else F.push(caixa(b.texto, (t) => (b.texto = t), "Texto", "Escreva o texto"));
    return h("div", { class: "edv " + b.tipo }, h("div", {}, F, quando(b)), h("div", { class: "eda" }, bi("esq", "Subir parágrafo", move(-1), "gira"), bi("dir", "Descer parágrafo", move(1), "gira"), bi("lixeira", "Tirar parágrafo", () => { I.splice(I.indexOf(b), 1); refaz(); })));
  }

  /* ---------- edição de uma cláusula ---------- */
  function edicao(c, I, ehTopo) {
    const antes = foto(), cx = h("div", { class: "eds" }), f = h("section", { class: "edfm", "aria-label": "Editando" });
    const refaz = () => { const A = I.filter((b) => vale(b.tags)), B = I.filter((b) => !vale(b.tags)); cx.replaceChildren(...A.map((b) => formItem(b, I, refaz)), ...(B.length ? [h("details", { class: "edo" }, h("summary", {}, `Outras versões desta parte (${B.length})`), h("p", { class: "fraco" }, "Entram no lugar destas quando o serviço ou o tipo de evento é outro."), B.map((b) => formItem(b, I, refaz)))] : [])); };
    const novo = (x) => () => { I.push({ esp: x.tipo !== "item" || I.at(-1)?.tipo !== "item", tags: [], opc: false, ...x }); refaz(); const L = cx.querySelectorAll(".edv"), e = [...L].filter((y) => !y.closest(".edo")).at(-1); $("input,textarea", e)?.focus(); }; refaz();
    const t = !ehTopo && (c.titulo || c.num) && h("input", { class: "edtit", value: c.titulo, "aria-label": "Nome da cláusula", placeholder: "Nome da cláusula", maxlength: 90 }); if (t) t.addEventListener("input", () => (c.titulo = segura(t.value)));
    const pronto = () => { if (t && !c.titulo.trim()) { t.focus(); return toast("Dê um nome para a cláusula."); } if (/‹[^›]*›/.test(JSON.stringify(I))) return toast("Há um dado entre ‹ › que eu não reconheci. Apague e use “Inserir dado”."); for (let i = I.length - 1; i >= 0; i--) { const b = I[i]; if ((b.tipo === "item" && !b.texto.trim() && !b.titulo && !b.subs.length) || (["texto", "resumo"].includes(b.tipo) && !b.texto.trim()) || (b.tipo === "lista" && !b.linhas.length)) I.splice(i, 1); } if (antes !== foto()) { if (tras.at(-1) !== antes) tras.push(antes); } editando = ""; pinta(c?.id || "topo"); };
    const inserir = h("details", { class: "menu ede" }, h("summary", { class: "bt" }, ic("mais"), "Inserir dado"), h("div", {}, h("p", { class: "fraco" }, "Entra sozinho em cada contrato."), GRUPOS.map(([g, L]) => { const X = L.filter((k) => g !== "Do seu ramo" || texto.includes(`{${k}}`)); return X.length > 0 && [h("small", {}, g), X.map((k) => h("button", { type: "button", onclick: () => { inserir.open = false; const e = ultimo?.isConnected && ultimo; if (!e) return toast("Toque primeiro no texto onde o dado deve entrar."); e.focus(); e.setRangeText(`‹${DADOS[k]}›`, e.selectionStart, e.selectionEnd, "end"); e.dispatchEvent(new Event("input", { bubbles: true })); } }, DADOS[k]))]; })));
    f.append(...[t && h("label", { class: "edn" }, c.num && h("small", {}, `Cláusula ${N()[c.id] || ""}`), t), cx, h("div", { class: "edb" }, h("button", { type: "button", onclick: novo({ tipo: "item", ico: "lista", jeito: "", num: !!c?.num, forte: false, titulo: "", texto: "", subs: [] }) }, ic("mais"), "Parágrafo"), !I.some((b) => b.tipo === "resumo") && h("button", { type: "button", onclick: () => { I.unshift({ esp: false, tags: [], opc: false, tipo: "resumo", texto: "" }); if (I[1]) I[1].esp = true; refaz(); $("textarea", cx).focus(); } }, ic("mais"), "Resumo"), h("button", { type: "button", onclick: novo({ tipo: "lista", linhas: [] }) }, ic("mais"), "Lista"), h("button", { type: "button", onmousedown: (e) => e.preventDefault(), onclick: () => (ultimo?.isConnected ? ultimo.negrito() : toast("Selecione um trecho do texto primeiro.")) }, h("b", {}, "N"), "Negrito"), modelo && inserir),
      h("div", { class: "pe" }, bt("Cancelar", () => { volta(antes); editando = ""; pinta(c?.id || "topo"); }, "vai"), bt("Pronto", pronto, "p"))].filter(Boolean));
    f.pronto = pronto; return f;
  }
  const abreEd = (id) => { if (editando) { const f = $(".edfm", folha); f?.pronto(); if (editando) return; } editando = id; pinta(id, 1); };

  /* ---------- mexer nas cláusulas ---------- */
  const onde = (c) => { for (const p of doc.partes) { const i = p.cl.indexOf(c); if (i >= 0) return [p, i]; } };
  function mover(c, n) { lembra(); const [p, i] = onde(c), P = doc.partes, k = P.indexOf(p); if (p.cl[i + n]) { p.cl.splice(i, 1); p.cl.splice(i + n, 0, c); } else if (P[k + n]) { p.cl.splice(i, 1); n < 0 ? P[k - 1].cl.push(c) : P[k + 1].cl.unshift(c); } pinta(c.id); }
  function tirar(c) { lembra(); const [p, i] = onde(c); p.cl.splice(i, 1); doc.guardadas.unshift({ ...c, parte: p.titulo }); pinta(p.cl[Math.min(i, p.cl.length - 1)]?.id); toast(`“${c.titulo || p.titulo}” saiu do contrato e ficou guardada no fim da página.`); }
  function usar(g) { lembra(); doc.guardadas.splice(doc.guardadas.indexOf(g), 1); const p = doc.partes.find((x) => x.titulo === g.parte) || doc.partes.at(-1); const { parte, ...c } = g, foro = p.cl.findIndex((x) => x.titulo === "Foro"); foro >= 0 ? p.cl.splice(foro, 0, c) : p.cl.push(c); pinta(c.id); }
  function copia(c) { lembra(); const [p, i] = onde(c), n = { ...JSON.parse(JSON.stringify(c)), id: novaClausula("x").id, titulo: c.titulo + " (cópia)" }; p.cl.splice(i + 1, 0, n); pinta(n.id); }
  function adicionar(p, i) {
    const poe = (c) => { fechar(j); lembra(); p.cl.splice(i, 0, c); editando = ""; abreEd(c.id); }, b = h("input", { type: "search", placeholder: "Buscar: multa, drone, viagem…", "aria-label": "Buscar cláusula" }), L = h("div", { class: "edpr" });
    const lista = () => { const n = norm(b.value); L.replaceChildren(h("button", { type: "button", class: "branco", onclick: () => poe(novaClausula("", "", ":lista: #. ")) }, h("b", {}, ic("lapis"), "Escrever a minha"), h("small", {}, "Comece com a página em branco")), ...PRONTAS.filter(([t, r]) => !n || norm(t + " " + r).includes(n)).map(([t, r, x]) => h("button", { type: "button", onclick: () => poe(novaClausula(t, r, x)) }, h("b", {}, t), h("small", {}, r)))); };
    b.addEventListener("input", lista); lista(); const j = janela("Adicionar cláusula", h("p", { class: "txt" }, "Escolha uma pronta e ajuste os valores, ou escreva a sua."), h("div", {}, b), L); if (matchMedia("(pointer:fine)").matches) b.focus();
  }

  /* ---------- a folha ---------- */
  const pedaco = (L) => { const el = desenharDoc(montarTexto(`# x\n\n## y\n\n${cita(L.join("\n"))}`, EX())); return [...($(".parte", el)?.children || [])].filter((x) => x.localName !== "h2"); };
  function bloco(c, i, p) {
    if (editando === c.id) return h("div", { class: "edk on", "data-c": c.id }, edicao(c, c.itens)); const n = N()[c.id], K = pedaco([c.titulo ? `### ${n ? `Cláusula ${n} · ` : ""}${c.titulo}` : "", "", ...escreverItens(c.itens, n)]), nomeC1 = c.titulo || p.titulo;
    const some = !vale(c.tags) || (!K.some((x) => x.localName !== "h3") && c.itens.length);
    return h("div", { class: "edk", "data-c": c.id }, h("div", { class: "edm" }, bt("Editar", () => abreEd(c.id), "", "lapis"), bi("esq", `Subir ${nomeC1}`, () => mover(c, -1), "gira"), bi("dir", `Descer ${nomeC1}`, () => mover(c, 1), "gira"), menu("", "pontos", ["Adicionar outra abaixo", "mais", () => adicionar(p, i + 1)], ["Duplicar", "copiar", () => copia(c)], ["Tirar do contrato", "lixeira", () => tirar(c)])),
      h("div", { class: "edc", onclick: () => !String(getSelection()) && abreEd(c.id) }, some ? [h("h3", {}, c.titulo), h("p", { class: "fraco" }, "Esta cláusula não aparece neste tipo de contrato. Toque para editar.")] : K));
  }
  function parte(p, k) {
    const t = h("input", { class: "edh", value: p.titulo, "aria-label": "Nome desta parte do contrato", maxlength: 80 }); t.addEventListener("focus", lembra); t.addEventListener("change", () => { p.titulo = segura(t.value).trim() || p.titulo; t.value = p.titulo; pintaIndice(); });
    return h("section", { class: "parte" }, t, p.cl.map((c, i) => bloco(c, i, p)), h("button", { type: "button", class: "edmais", onclick: () => adicionar(p, p.cl.length) }, ic("mais"), "Adicionar cláusula aqui"));
  }
  function pintaIndice() {
    const n = N(), vai = (id) => { $(`[data-c="${id}"]`, folha)?.scrollIntoView({ block: "start", behavior: parado() ? "auto" : "smooth" }); };
    indice.replaceChildren(h("button", { type: "button", onclick: () => vai("topo") }, "Capa"), ...doc.partes.flatMap((p) => p.cl.map((c) => h("button", { type: "button", onclick: () => vai(c.id) }, n[c.id] && h("i", {}, n[c.id]), h("span", {}, c.titulo || p.titulo)))));
  }
  const desfaz = bt("Desfazer", () => { if (editando) { editando = ""; } if (!tras.length) return; volta(tras.pop()); pinta(); toast("Mudança desfeita."); }, "edz", "girar"); desfaz.title = "Desfazer a última mudança";
  function pinta(foco, abriu) {
    const y = d ? cont.scrollTop : 0; pintaIndice(); desfaz.disabled = !tras.length;
    const topo = editando === "topo" ? h("div", { class: "edk on", "data-c": "topo" }, edicao(null, doc.topo, 1)) : h("div", { class: "edk", "data-c": "topo" }, h("div", { class: "edm" }, bt("Editar", () => abreEd("topo"), "", "lapis")), h("div", { class: "edc", onclick: () => abreEd("topo") }, [...desenharDoc(montarTexto(cita(escreverItens(doc.topo, 0).join("\n")), EX())).children]));
    folha.replaceChildren(topo, ...doc.partes.map(parte), ...(doc.guardadas.length ? [h("section", { class: "edg" }, h("h3", {}, "Cláusulas guardadas"), h("p", { class: "fraco" }, "Não entram no contrato. Ficam aqui para usar quando precisar."), doc.guardadas.map((g) => h("div", { class: "linha" }, h("span", {}, g.titulo || g.parte || "Sem título"), h("span", { class: "dir" }, bt("Usar de novo", () => usar(g), "", "mais"), bi("lixeira", "Apagar de vez", async () => { if (await perguntar(`Apagar “${g.titulo || "esta cláusula"}” de vez?`, "Dá para desfazer só até salvar.", "Apagar", "x")) { lembra(); doc.guardadas.splice(doc.guardadas.indexOf(g), 1); pinta(); } }))))) ] : []));
    if (!d) return; cont.scrollTop = y; const e = foco && $(`[data-c="${foco}"]`, folha); if (!e) return;
    const r = e.getBoundingClientRect(), c = cont.getBoundingClientRect(); if (abriu || r.top < c.top || r.top > c.bottom - 80) e.scrollIntoView({ block: "start" });
    if (abriu) { const x = $("input,textarea", e); if (x && (matchMedia("(pointer:fine)").matches || !x.value)) x.focus({ preventScroll: true }); } else if (!parado()) e.animate([{ backgroundColor: "var(--azs)" }, { backgroundColor: "transparent" }], { duration: 900, easing: "ease-out" });
  }
  async function gravar1() {
    if (editando) { $(".edfm", folha)?.pronto(); if (editando) return; } const n = modelo ? nomeC.ler() : nome; if (!n) { nomeC.in.focus(); return toast("Dê um nome para o modelo."); }
    if (!todas(doc).length) return toast("O contrato está sem cláusulas."); salva.disabled = true;
    const ok = await salvar({ nome: n, texto: escreverContrato(doc), guardadas: doc.guardadas.map((g) => ({ titulo: g.titulo, parte: g.parte || "", num: g.num, texto: cita(soTexto(g)) })) }); salva.disabled = false; if (ok) { d.segura = null; fechar(d); }
  }
  const cru = () => { const t = h("textarea", { rows: 18, class: "edcru", "aria-label": "Texto do contrato" }); t.value = escreverContrato(doc); const j = janela("O contrato como texto", h("p", { class: "txt" }, "Para copiar, ou para quem prefere mexer no texto inteiro. Cada sinal no começo da linha define o visual: “##” é uma parte, “###” uma cláusula e “>” o resumo."), t, h("div", { class: "pe" }, bt("Cancelar", () => fechar(j), "vai"), bt("Usar este texto", () => { if (!temCapa(t.value)) return toast("O texto precisa começar com “# ” e o título."); lembra(); const x = lerContrato(t.value); doc.topo = x.topo; doc.partes = x.partes; editando = ""; pinta(); fechar(j); }, "p"))); };
  const salva = bt("Salvar", gravar1, "p"), ver = () => { if (editando) $(".edfm", folha)?.pronto(); if (!editando) verModelo(escreverContrato(doc)); };
  const cont = h("div", { class: "edw" }, q?.el && h("p", { class: "edq" }, "Este modelo se adapta ao trabalho. Escolha um caso para ver como ele fica:"), q?.el, folha);
  d = janela(titulo, h("div", { class: "ed0" }, h("div", { class: "edtopo" }, modelo && h("label", { class: "cp" }, h("span", {}, "Nome do modelo"), nomeC.el), h("p", { class: "fraco" }, "Toque em qualquer parte da folha para mudar. Os números das cláusulas se acertam sozinhos.")), indice, cont, h("div", { class: "pe fixo" }, menu("Mais opções", "pontos", ["Ver o contrato inteiro", "digitais", ver], ["Ver como texto", "copiar", cru], original && ["Voltar ao texto original", "girar", async () => { if (!await perguntar("Voltar ao texto original?", "As suas mudanças neste modelo saem. Dá para desfazer antes de salvar.", "Voltar ao original")) return; lembra(); const x = lerContrato(original); doc.topo = x.topo; doc.partes = x.partes; editando = ""; pinta(); }], ...menuExtra.map(([t, i, f]) => [t, i, () => f(() => { d.segura = null; fechar(d); })])), desfaz, bt("Cancelar", () => d.sair(), "vai"), salva)));
  d.classList.add("larga", "edd0"); d.segura = async () => { if (!sujo()) return true; return perguntar("Sair sem salvar?", "As mudanças feitas neste contrato serão perdidas.", "Sair sem salvar", "x"); };
  inicio = foto(); pinta(); return d;
}

// Modelo novo: começar de um pronto, trazer o contrato que a pessoa já usa, ou escrever do zero.
export function novoModelo(prontos, salvar) {
  const segue = (nome, texto) => { fechar(d); abrirEditor({ titulo: "Novo modelo", nome, texto, salvar }); };
  const colar = () => { const t = h("textarea", { rows: 14, "aria-label": "Texto do seu contrato", placeholder: "Copie o contrato do Word ou do PDF e cole aqui" }), j = janela("Trazer o meu contrato", h("p", { class: "txt" }, "Cole o texto inteiro. O sistema encontra as cláusulas e monta a folha. Depois você confere e ajusta."), t, h("div", { class: "pe" }, bt("Cancelar", () => fechar(j), "vai"), bt("Organizar", () => { if (t.value.trim().length < 80) return toast("Cole o contrato inteiro primeiro."); fechar(j); segue("Meu contrato", temCapa(t.value) ? t.value : organizar(t.value, "Contrato")); }, "p"))); t.focus(); };
  const d = janela("Novo modelo de contrato", h("div", { class: "edpr" }, h("button", { type: "button", onclick: colar }, h("b", {}, ic("copiar"), "Trazer o contrato que eu já uso"), h("small", {}, "Cole o texto e o sistema separa as cláusulas")), h("button", { type: "button", onclick: () => segue("", "# Contrato | {cliente}\n\n:data!: Data: {data}\n:moeda!: Valor: {total}\n\n## Cláusulas\n\n### Cláusula 1 · Serviço\n\n> Escreva aqui o que foi combinado.\n\n{inclui}\n\n### Cláusula 2 · Pagamento\n\n:moeda: Valor total: {total}\n\n{parcelas_lista}") }, h("b", {}, ic("lapis"), "Começar do zero"), h("small", {}, "Com serviço e pagamento, o resto você escreve")), prontos.map((b) => h("button", { type: "button", onclick: () => segue(b.nome + " (meu)", b.texto) }, h("b", {}, b.nome), h("small", {}, "Pronto para ajustar")))));
}
// Texto simples, sem o visual de folha: oferece organizar em cláusulas antes de editar.
export const precisaOrganizar = (t) => !temCapa(t);
