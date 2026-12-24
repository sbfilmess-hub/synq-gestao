import { $, h, brl, hoje, somaDias, lerData, norm, lerValor, soma, zap, cfg, db, ops, CORES, equipe, sess } from "./nucleo.js?v=31";
/* ---------- ícones (traço próprio) ---------- */
const I = { compartilhar: "M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2", baixar: "M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14", raio: "M13 3 5 13.5h6L10.5 21 19 10h-6.2z", suporte: "M4 5h16v11H11l-4.500 4v-4H4zM8.500 9h7M8.500 12h4.500", visto: "M2.500 12.500l4 4 8-9M11 15l1.500 1.500 8-9", ajuda: "M12 4a8 8 0 100 16 8 8 0 000-16zM9.800 9.800a2.300 2.300 0 113.400 2c-.800.500-1.200.900-1.200 1.900M12 16.300v.200", lua: "M20 14.200A8 8 0 019.800 4 8 8 0 1020 14.200z", sol: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400", pasta: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z", tocar: "M8 5v14l11-7z", olho: "M2.500 12s3.500-6.500 9.500-6.500S21.500 12 21.500 12s-3.500 6.500-9.500 6.500S2.500 12 2.500 12zM12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z", cima: "M6 14l6-6 6 6", pessoa: "M12 12a4 4 0 100-8 4 4 0 000 8zM5 20c0-4 3.500-6 7-6s7 2 7 6", busca: "M11 5a6 6 0 100 12 6 6 0 000-12zM15.500 15.500L20 20", link: "M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3A4 4 0 0011 18.700l1-1", proibido: "M12 4a8 8 0 100 16 8 8 0 000-16zM6.500 6.500l11 11", enviar: "M4 11.500L20 4l-6 16-3-6.500zM11 13.500l4-4", colunas: "M4 5h16v14H4zM12 5v14", camadas: "M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4", certo: "M12 4a8 8 0 100 16 8 8 0 000-16zM8.500 12l2.500 2.500 4.500-5", recibo: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6", coroa: "M4 8l4 4 4-6 4 6 4-4-2 10H6z", pontos: "M12 6v.1M12 12v.1M12 18v.1", entrega: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.500 1.500 0 100-3 1.500 1.500 0 000 3zM17 19a1.500 1.500 0 100-3 1.500 1.500 0 000 3z", baixo: "M6 10l6 6 6-6", assinantes: "M4 8l4 4 4-6 4 6 4-4-2 10H6z", inicio: "M4 4h6v7H4zM14 4h6v4h-6zM14 12h6v8h-6zM4 15h6v5H4z", orcamentos: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6", contratos: "M6 3h8l4 4v14H6zM14 3v4h4M9 14l2 2 4-4", agenda: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", clientes: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 010 6M18 14.500c2 .8 3 2.700 3 5.500", esteiras: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.500a4.500 4.500 0 100 9 4.500 4.500 0 000-9zM12 11.500a.5.5 0 100 1 .5.5 0 000-1", vendas: "M4 20V10M10 20V4M16 20v-8M21 20H3", financas: "M12 3a9 9 0 100 18 9 9 0 000-18zM15 9c-.5-1.200-1.600-1.700-3-1.700-1.700 0-3 .8-3 2.300 0 3.200 6 1.600 6 4.800 0 1.500-1.300 2.300-3 2.300-1.500 0-2.600-.6-3-1.700M12 5.500v13", parcelas: "M3 6h18v12H3zM3 10h18M7 15h4", analise: "M12 3a9 9 0 109 9h-9zM16 3.500A9 9 0 0120.500 8H16z", producao: "M3 6h7l2 3h9v10H3z", galerias: "M3 5h18v14H3zM10 9l5 3-5 3z", produtos: "M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9", avaliacoes: "M12 3.500l2.600 5.300 5.900.900-4.250 4.100 1 5.800L12 16.900l-5.250 2.700 1-5.800L3.500 9.700l5.900-.900z", digitais: "M6 3h8l4 4v6M14 3v4h4M6 3v18h6M14 20l1-3 5-5 2 2-5 5z", tag: "M4 4h8l8 8-8 8-8-8zM8.500 8.500v.1", copiar: "M8 8h12v12H8zM16 8V4H4v12h4", foto: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9v.1", girar: "M5 12a7 7 0 0112-5l2 2M19 5v4h-4M19 12a7 7 0 01-12 5l-2-2M5 19v-4h4", filtro: "M4 5h16l-6 8v6l-4-2v-4z", lixeira: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13", ajustes: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4", sino: "M6 17V11a6 6 0 0112 0v6l2 1H4zM10 21h4", mais: "M12 5v14M5 12h14", x: "M6 6l12 12M18 6L6 18", menu: "M4 7h16M4 12h16M4 17h16", zap: "M4 20l1.500-4.500A8 8 0 118.500 18.500zM9 9c0 3 3 6 6 6", lapis: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3", imprimir: "M7 9V4h10v5M5 9h14v8h-3v3H8v-3H5zM8 14h8", esq: "M14 6l-6 6 6 6", dir: "M10 6l6 6-6 6", ok: "M5 12l5 5 9-10", relogio: "M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2", alerta: "M12 4l9 16H3zM12 10v4M12 17v.5", importar: "M12 15V4M8 8l4-4 4 4M4 16v4h16v-4", exportar: "M12 4v11M8 11l4 4 4-4M4 16v4h16v-4", sair: "M14 4h6v16h-6M10 8l-4 4 4 4M6 12h9" };
export const ic = (n) => { const e = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(e.namespaceURI, "path"); e.setAttribute("viewBox", "0 0 24 24"); e.setAttribute("class", "ic"); e.setAttribute("aria-hidden", "true"); p.setAttribute("d", I[n]); e.append(p); return e; };
export const parado = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
let toastT; const some = (t) => { t.className = ""; toastT = setTimeout(() => t.hidePopover?.(), 220); };
// Aparece por cima de qualquer janela aberta. tipo: "ok" ou "erro". desfazer: função que volta atrás.
export const toast = (m, tipo = "", desfazer) => {
  const t = $("#toast"); clearTimeout(toastT); if (t.showPopover) { t.popover = "manual"; t.hidePopover(); t.showPopover(); }
  t.replaceChildren(...[tipo && ic(tipo === "ok" ? "ok" : "alerta"), h("span", {}, m), desfazer && h("button", { type: "button", onclick: () => { some(t); desfazer(); } }, "Desfazer")].filter(Boolean)); t.className = tipo; t.toggleAttribute("data-alto", innerWidth < 700 && !!$("dialog[open]:not(.sai)"));   /* no celular, a janela ocupa a base da tela: o aviso vai para o topo */ t.offsetWidth; t.classList.add("on"); toastT = setTimeout(() => some(t), desfazer ? 6500 : 3600);
};
// Enquanto grava, o botão tocado mostra que está trabalhando e não aceita outro toque.
let tocado = null; addEventListener("click", (e) => { tocado = e.target.closest?.("button.bt,button.bi") || null; }, true);
const ocupar = () => { const b = tocado; tocado = null; if (!b) return () => {}; b.setAttribute("aria-busy", "true"); const v = setTimeout(() => b.classList.add("ocupado"), 180); return () => { clearTimeout(v); b.classList.remove("ocupado"); b.removeAttribute("aria-busy"); }; };
export const tentar = async (fn, ok, desfazer) => { const livre = ocupar(); try { const r = await fn(); if (ok) toast(ok, "ok", desfazer); return r ?? true; } catch (x) { console.error(x); toast(x?.code === "conflito" ? "Outra pessoa alterou este registro agora. Feche e abra de novo para ver a versão atual." : x?.code === "plano" ? "O plano está vencido ou bloqueado: dá para consultar e exportar, mas não para gravar." : x?.code === "resource-exhausted" ? "O limite diário do sistema foi atingido. Nada foi salvo. Tente de novo em algumas horas." : x?.code === "permission-denied" ? sess?.admin ? "O banco recusou. Confira as regras de segurança no Firebase." : "Sua conta não tem permissão para fazer isso. Fale com o dono da conta." : navigator.onLine ? "Não foi possível salvar. Tente de novo." : "Sem internet. Nada foi salvo.", "erro"); return false; } finally { livre(); } };
export const bt = (t, f, cl = "", i) => h("button", { type: "button", class: "bt " + cl, onclick: f }, i && ic(i), t);
export const bi = (i, t, f, cl = "") => h("button", { type: "button", class: "bi " + cl, title: t, "aria-label": t, onclick: (e) => { e.stopPropagation(); f(e); } }, ic(i));
export const menu = (rot, i, ...L) => h("details", { class: "menu" }, h("summary", { class: rot ? "bt v" : "bi mm", "aria-label": rot || "Mais opções", onclick: (e) => e.stopPropagation() }, ic(i), rot), h("div", {}, L.filter(Boolean).map(([t, ico, f]) => h("button", { type: "button", onclick: (e) => { e.stopPropagation(); e.target.closest("details").open = false; f(); } }, ic(ico), t))));
export const bz = (tel, tam) => zap(tel) && h("a", { class: "bi vz " + (tam || ""), href: zap(tel), target: "_blank", rel: "noopener noreferrer", title: "Abrir no WhatsApp", "aria-label": "Abrir no WhatsApp", onclick: (e) => e.stopPropagation() }, ic("zap"));
export const linkSite = (t, href, cl = "") => h("a", { class: "bt " + cl, href }, t);

/* ---------- janelas ---------- */
// Dá nome à janela para o leitor de tela e começa no título: um Enter distraído nunca aciona um botão.
export function nomear(d) { const t = $("h1,h2", d); if (!t) return; t.tabIndex = -1; d.setAttribute("aria-label", t.textContent); }
const comecar = (d) => { const c = innerWidth >= 700 && $("form input:not([type=hidden],[type=file],[type=radio],[type=checkbox],[readonly]),form textarea:not([readonly])", d); (c && c.type !== "date" && !c.value ? c : $("h1,h2", d))?.focus({ preventScroll: true }); };
export const abrirJanela = (d) => { nomear(d); document.body.append(d); d.showModal(); comecar(d); return d; };
export function fechar(d) { d.classList.add("sai"); setTimeout(() => { d.close(); d.remove(); }, matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : innerWidth < 700 ? 210 : 160); }
export function janela(tit, ...k) {
  let sujo = false, d; const sair = async () => { if (d.segura && !await d.segura()) return; if (!sujo || await perguntar("Fechar sem salvar?", "O que você digitou será perdido.", "Fechar sem salvar", "x")) fechar(d); };
  d = h("dialog", {}, h("header", {}, h("h2", {}, tit), bi("x", "Fechar", sair)), ...k);
  if ($("form", d)) {
    d.addEventListener("input", () => (sujo = true)); d.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $("form", d)?.requestSubmit(); } });
    d.addEventListener("invalid", (e) => { const g = e.target.closest("details"); if (g) g.open = true; }, true);   // campo obrigatório escondido: abre o grupo antes de avisar
  } d.sair = sair;
  d.addEventListener("cancel", (e) => { e.preventDefault(); sair(); }); d.addEventListener("close", () => d.remove()); return abrirJanela(d);
}
export const perguntar = (tit, txt, sim, cl = "p") => new Promise((ok) => { let r = false; const d = janela(tit, h("p", { class: "txt" }, txt), h("div", { class: "pe" }, bt("Cancelar", () => fechar(d), "vai"), bt(sim, () => { r = true; fechar(d); }, cl))); d.addEventListener("close", () => ok(r)); $(".pe button" + (cl === "p" ? ":last-child" : ""), d).focus(); });
export const num2 = (v) => (v === "" || v == null ? "" : Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
let nl = 0;
// Formata enquanto a pessoa digita. Número com "+" (de fora do Brasil) fica como foi escrito.
const junta = (d, ...P) => { let s = "", i = 0; for (const [n, antes] of P) { const x = d.slice(i, i + n); if (!x) break; s += antes + x; i += n; } return s; };
const MASC = {
  telefone: (v) => { const d = v.replace(/\D/g, ""); return v.trim().startsWith("+") || d.length > 11 ? v : d.length < 3 ? d : `(${d.slice(0, 2)}) ` + junta(d.slice(2), d.length > 10 ? [5, ""] : [4, ""], [4, "-"]); },
  documento: (v) => { const d = v.replace(/\D/g, "").slice(0, 14); return /[A-Za-z]/.test(v) ? v : d.length > 11 ? junta(d, [2, ""], [3, "."], [3, "."], [4, "/"], [2, "-"]) : junta(d, [3, ""], [3, "."], [3, "."], [2, "-"]); },
  cep: (v) => junta(v.replace(/\D/g, "").slice(0, 8), [5, ""], [3, "-"]),
};
export const mascarar = (e, k) => { const m = MASC[k]; if (!m) return; if (k !== "telefone") e.inputMode = "numeric"; e.addEventListener("input", () => { if (e.selectionStart === e.value.length) { const x = m(e.value); if (x !== e.value) e.value = x; } }); };
export { docCerto } from "./nucleo.js?v=31";
export const docFmt = (s) => { const d = String(s || "").replace(/\D/g, ""); return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : d.length === 14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5") : String(s || ""); };
// Mostra o erro no próprio campo e leva a pessoa até ele.
export const erroEm = (c, msg) => { const e = c.in; if (!parado()) e.animate([0, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 300 }); e.setCustomValidity(msg); e.addEventListener("input", () => e.setCustomValidity(""), { once: true }); e.reportValidity(); return false; };
const LISTAS = { cliente: () => db.clientes.map((x) => ({ v: x.nome, s: x.telefone || x.email })), produto: () => db.produtos.map((x) => ({ v: x.nome, s: brl(x.preco) })), local: () => [...db.contratos, ...db.agenda].map((x) => x.local), cat: () => [...cfg.categorias, ...db.parcelas.map((x) => x.categoria)], equipe };
// Sugestões enquanto digita. Fica por cima de tudo, funciona com o dedo e com as setas do teclado.
function sugerir(e, itens) {
  let p = null, L = [], i = -1, calado = false; const id = "sug" + nl++;
  const fora = (ev) => { if (!p?.contains(ev.target)) fecha(); };
  const fecha = () => { if (!p) return; p.remove(); p = null; i = -1; e.setAttribute("aria-expanded", "false"); e.removeAttribute("aria-activedescendant"); removeEventListener("scroll", fora, true); removeEventListener("resize", fecha); };
  const escolhe = (o) => { e.value = o.v; calado = true; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); calado = false; fecha(); };
  const marca = () => [...p.children].forEach((b, k) => { b.setAttribute("aria-selected", String(k === i)); if (k === i) { e.setAttribute("aria-activedescendant", b.id); b.scrollIntoView({ block: "nearest" }); } });
  const abre = () => {
    if (calado) return; const q = norm(e.value), vistos = new Set(); L = itens().map((x) => (typeof x === "string" ? { v: x } : x)).filter((x) => x?.v && !vistos.has(norm(x.v)) && vistos.add(norm(x.v)) && (!q || norm(`${x.v} ${x.s || ""}`).includes(q))); if (q) L.sort((a, b) => norm(b.v).startsWith(q) - norm(a.v).startsWith(q)); L = L.slice(0, 8);
    if (!L.length || (L.length === 1 && norm(L[0].v) === q)) return fecha();
    if (!p) { p = h("div", { class: "sug", role: "listbox", id, "aria-label": "Sugestões" }); (e.closest("dialog") || document.body).append(p); if (p.showPopover) { p.popover = "manual"; p.showPopover(); } addEventListener("scroll", fora, true); addEventListener("resize", fecha); e.setAttribute("aria-expanded", "true"); }
    i = -1; p.replaceChildren(...L.map((o, k) => h("div", { role: "option", id: id + "-" + k, "aria-selected": "false", onpointerdown: (ev) => ev.preventDefault(), onclick: () => escolhe(o) }, h("span", {}, o.v), o.s && h("small", {}, o.s))));
    const r = e.getBoundingClientRect(), alt = Math.min(p.scrollHeight + 2, 300), sobe = innerHeight - r.bottom < alt + 12 && r.top > innerHeight - r.bottom; Object.assign(p.style, { left: r.left + "px", width: r.width + "px", top: sobe ? "auto" : r.bottom + 4 + "px", bottom: sobe ? innerHeight - r.top + 4 + "px" : "auto", maxHeight: Math.min(300, (sobe ? r.top : innerHeight - r.bottom) - 12) + "px" });
  };
  for (const [k, x] of [["role", "combobox"], ["aria-autocomplete", "list"], ["aria-expanded", "false"], ["aria-controls", id]]) e.setAttribute(k, x);
  e.addEventListener("input", abre); e.addEventListener("click", () => p || abre()); e.addEventListener("blur", fecha);
  e.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { ev.preventDefault(); if (!p) abre(); if (p) { i = (i + (ev.key === "ArrowDown" ? 1 : i < 0 ? 0 : -1) + L.length) % L.length; marca(); } }
    else if (p && ev.key === "Enter") { ev.preventDefault(); i >= 0 ? escolhe(L[i]) : fecha(); } else if (p && ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); fecha(); }
  });
}
// Datas a um toque: hoje, amanhã, daqui a uma semana.
const ATALHOS = { frente: [["Hoje", 0], ["Amanhã", 1], ["Em 7 dias", 7], ["Em 30 dias", 30]], hoje: [["Hoje", 0], ["Limpar", null]] };
export function campo(f, v = "") {
  if (f.t === "bot") { const n = "r" + nl++, op = ops(f), g = h("div", { class: "opcoes", role: "radiogroup", "aria-label": f.nome }, op.map((o) => h("label", {}, h("input", { type: "radio", name: n, value: o, checked: o === (v || op[0]) }), h("span", {}, o)))); return { el: g, in: g, ler: () => $("input:checked", g)?.value || op[0], por: (x) => { const i = [...g.querySelectorAll("input")].find((y) => y.value === x); if (i) i.checked = true; } }; }
  if (f.chip && f.t === "sel" && ops(f).length < 10) { const n = "c" + nl++, g = h("div", { class: "chips", role: "radiogroup", "aria-label": f.nome }), faz1 = (o, on) => h("label", {}, h("input", { type: "radio", name: n, value: o, checked: on }), h("span", {}, o || "Sem informar")), L = [...new Set([...ops(f), v])].filter((o) => o !== "" || ops(f).includes("")); g.append(...L.map((o) => faz1(o, o === (v || L[0])))); return { el: g, in: g, ler: () => $("input:checked", g)?.value ?? "", por: (x) => { let i = [...g.querySelectorAll("input")].find((y) => y.value === x); if (!i && x) { g.append(faz1(x, true)); return; } if (i) i.checked = true; } }; }
  if (f.t === "tags") { const tem = new Set(String(v).split(",").map((x) => x.trim()).filter(Boolean)), L = [...new Set([...cfg.tags.map((x) => x.nome), ...tem])], g = h("div", { class: "chips" }, L.length ? L.map((t) => h("label", {}, h("input", { type: "checkbox", value: t, checked: tem.has(t) }), h("span", {}, t))) : h("small", {}, "Crie tags em Produção, no botão Organizar.")); return { el: g, in: g, ler: () => [...g.querySelectorAll("input:checked")].map((x) => x.value).join(", ") }; }
  if (f.t === "galeria") { const e = h("select", {}, h("option", { value: "" }, "Nenhuma"), db.galerias.map((g) => h("option", { value: g.id }, g.coupleName || "Sem nome"))); e.value = v; return { el: e, in: e, ler: () => e.value }; }
  const L = LISTAS[f.t];
  const e = f.t === "sel" ? h("select", {}, [...new Set([...ops(f), v])].filter((o) => o !== "" || !v || ops(f).includes("")).map((o) => h("option", { value: o }, o || "Selecione"))) : f.t === "area" ? h("textarea", { rows: f.alto ? 14 : 3, required: !!f.ob }) : h("input", { type: f.t === "money" || L ? "text" : f.t, required: !!f.ob, inputmode: f.t === "money" ? "decimal" : null, placeholder: f.dica || (f.t === "money" ? "0,00" : null), min: f.t === "number" ? 0 : null, autocomplete: "off" });
  e.value = f.t === "money" ? num2(v) : v; if (e.matches("input")) mascarar(e, f.k);
  if (L) sugerir(e, L); if (f.t === "money") e.addEventListener("blur", () => { if (e.value.trim()) e.value = num2(lerValor(e.value)); });
  const at = f.t === "date" && ATALHOS[f.atalho]; if (at) e.setAttribute("aria-label", f.nome);
  const muda = (x) => { e.value = x; for (const k of ["input", "change"]) e.dispatchEvent(new Event(k, { bubbles: true })); };
  return { grupo: !!at, el: at ? h("div", {}, e, h("div", { class: "atalhos" }, at.map(([t, n]) => h("button", { type: "button", onclick: () => muda(n == null ? "" : somaDias(hoje(), n)) }, t)))) : e, in: e, ler: () => (f.t === "money" ? lerValor(e.value) : e.value.trim()), por: (x) => (e.value = f.t === "money" ? num2(x) : x) };
}
export const cp = (nome, c, tudo) => h(c.grupo || c.in?.matches?.("div") ? "div" : "label", { class: "cp" + (tudo ? " tudo" : "") }, h("span", {}, nome), c.el);
export const secao = (t, ...k) => h("section", {}, t && h("h3", {}, t), k);
// Lista editável dentro de um formulário (produtos, vendas, despesas, datas, filhos, subtarefas).
export function lista(cols, ini, rotulo, mudou = () => {}) {
  const linhas = [], cx = h("div", { class: "ed" });
  const add = (r = {}) => { const C = cols.map((f) => campo(f, r[f.k] ?? f.pad ?? "")), l = { C, r }; l.el = h("div", { class: "edl" }, C.map((c, i) => h("label", { class: cols[i].cl }, h("small", {}, cols[i].nome), c.el)), bi("x", "Remover", () => { linhas.splice(linhas.indexOf(l), 1); l.el.remove(); mudou(); }, "f")); C.forEach((c, i) => c.in.addEventListener("input", () => { cols[i].ao?.(c.ler(), l); mudou(); })); linhas.push(l); cx.append(l.el); return l; };
  (ini || []).forEach(add);
  return { tirar: (se) => { for (const l of [...linhas]) if (se(Object.fromEntries(cols.map((f, i) => [f.k, l.C[i].ler()])))) { linhas.splice(linhas.indexOf(l), 1); l.el.remove(); } }, el: h("div", {}, cx, rotulo && bt(rotulo, () => { add().C[0].in.focus?.(); mudou(); }, "", "mais")), add, limpar: () => { linhas.length = 0; cx.replaceChildren(); }, ler: () => linhas.map((l) => ({ ...l.r, ...Object.fromEntries(cols.map((f, i) => [f.k, l.C[i].ler()])) })) };
}
export const selo = (t, c) => h("span", { class: "selo " + c }, t);

// Quadro para assinar com o dedo ou o mouse. ler() devolve uma imagem pequena, ou "" se estiver vazio.
export function quadroAssinatura(ini) {
  const c = h("canvas", { width: 900, height: 300, class: "assinar", tabindex: 0, "aria-label": "Quadro para assinar" }), x = c.getContext("2d"); let on = false, tem = false, u;
  Object.assign(x, { lineWidth: 5, lineCap: "round", lineJoin: "round", strokeStyle: "#15171c" });
  if (ini) { const i = new Image(); i.onload = () => { if (!tem) x.drawImage(i, 0, 0, 900, 300); }; i.src = ini; }
  const p = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 900 / r.width, (e.clientY - r.top) * 300 / r.height]; };
  c.onpointerdown = (e) => { if (ini) { x.clearRect(0, 0, 900, 300); ini = ""; } on = tem = true; c.setPointerCapture?.(e.pointerId); u = p(e); x.beginPath(); x.arc(u[0], u[1], 2, 0, 7); x.stroke(); };
  c.onpointermove = (e) => { if (!on) return; const q = p(e); x.beginPath(); x.moveTo(...u); x.lineTo(...q); x.stroke(); u = q; };
  c.onpointerup = c.onpointercancel = () => (on = false);
  return { el: h("div", {}, c, h("button", { type: "button", class: "limpar", onclick: () => { x.clearRect(0, 0, 900, 300); tem = false; ini = ""; } }, "Limpar assinatura")), ler: () => { if (ini) return ini; if (!tem) return ""; const m = h("canvas", { width: 450, height: 150 }); m.getContext("2d").drawImage(c, 0, 0, 450, 150); return m.toDataURL("image/png"); } };
}
// Imagem escolhida pela pessoa, reduzida antes de guardar.
export const lerImagem = (arq, lado = 360) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(arq); i.onload = () => { const k = Math.min(1, lado / Math.max(i.width, i.height)), c = h("canvas", { width: Math.round(i.width * k), height: Math.round(i.height * k) }); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/png")); }; i.onerror = () => no(new Error("imagem")); i.src = u; });
// Foto para o papel do contrato: JPEG pequeno, para caber no documento que o cliente abre.
export const lerFotoLeve = (arq, max = 90000) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(arq); i.onload = () => { URL.revokeObjectURL(u); let lado = 1300, r = ""; for (let v = 0; v < 8; v++, lado *= .85) { const k = Math.min(1, lado / Math.max(i.width, i.height)), c = h("canvas", { width: Math.round(i.width * k), height: Math.round(i.height * k) }); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); r = c.toDataURL("image/jpeg", .72); if (r.length <= max) return ok(r); } no(new Error("grande")); }; i.onerror = () => no(new Error("imagem")); i.src = u; });
export async function buscarCep(cep) { const d = String(cep).replace(/\D/g, ""); if (d.length !== 8) return null; try { const r = await fetch(`https://viacep.com.br/ws/${d}/json/`), x = await r.json(); return x.erro ? null : { logradouro: x.logradouro, bairro: x.bairro, cidade: x.localidade, uf: x.uf }; } catch { return null; } }
// Onde fica a empresa: o CEP preenche o resto. Cidade e estado viram "Campo Grande - MS", do jeito que entra nas cláusulas.
export const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
export function camposLocal(x = {}, ob = true) {
  const m = String(x.cidade || "").match(/^(.*?)\s*[-–,/]\s*([A-Za-z]{2})$/), uf0 = m && UFS.includes(m[2].toUpperCase()) ? m[2].toUpperCase() : "", C = { cep: campo({ k: "cep", dica: "00000-000" }, x.cep || ""), logradouro: campo({}, x.rua || (x.numero || x.bairro ? "" : x.endereco) || ""), numero: campo({}, x.numero || ""), bairro: campo({}, x.bairro || ""), cidade: campo({ ob }, uf0 ? m[1] : x.cidade || ""), uf: campo({ t: "sel", op: ["", ...UFS] }, uf0) };
  C.uf.in.required = ob; for (const [k, a] of [["cep", "postal-code"], ["logradouro", "address-line1"], ["cidade", "address-level2"], ["uf", "address-level1"]]) C[k].in.autocomplete = a; for (const k of ["logradouro", "bairro", "cidade"]) C[k].in.maxLength = 120; C.numero.in.maxLength = 20; let ult = "";
  C.cep.in.addEventListener("input", async () => { const d = C.cep.ler().replace(/\D/g, ""); if (d.length !== 8 || d === ult) return; ult = d; const y = await buscarCep(d); if (!y || C.cep.ler().replace(/\D/g, "") !== d) return; for (const k in y) if (y[k]) C[k].por(y[k]); C.numero.in.focus(); });
  return { C, el: [["CEP, preenche o resto", "cep"], ["Rua ou avenida", "logradouro"], ["Número e complemento", "numero"], ["Bairro", "bairro"], ["Cidade" + (ob ? " *" : ""), "cidade"], ["Estado" + (ob ? " *" : ""), "uf"]].map(([n, k]) => cp(n, C[k])), ler: () => { const r = Object.fromEntries(Object.entries(C).map(([k, c]) => [k, c.ler()])); return { cep: r.cep, rua: r.logradouro, numero: r.numero, bairro: r.bairro, endereco: [r.logradouro, r.numero, r.bairro, r.logradouro && r.cep && "CEP " + r.cep].filter(Boolean).join(", "), cidade: [r.cidade, r.uf].filter(Boolean).join(" - ") }; } };
}
export const ligarCep = (C) => C.cep?.in.addEventListener("change", async () => { const x = await buscarCep(C.cep.ler()); if (x) toast("Endereço encontrado. Falta só o número."); for (const k in x || {}) if (C[k] && x[k] && !C[k].ler()) C[k].por(x[k]); });
export const copiar = async (t, ok = "Copiado.") => { try { await navigator.clipboard.writeText(t); toast(ok); return true; } catch { toast("Não consegui copiar. Selecione o texto e copie."); return false; } };

/* ---------- colar os dados do cliente ---------- */
// Lê uma mensagem com os dados do cliente e separa cada um. Tudo acontece neste aparelho; o texto não é enviado nem guardado.
const ROTULOS = [["nome", /^(nome( completo)?|cliente|noiv[oa]|contratante|respons[aá]vel)$/], ["documento", /^(cpf|cnpj|cpf\/cnpj|documento)$/], ["telefone", /^(telefone|celular|whats ?app|whats|zap|fone|contato|tel)$/], ["email", /^(e-?mail)$/], ["nascimento", /^(data de nascimento|nascimento|nasc|dn)$/], ["instagram", /^(instagram|insta|ig)$/], ["cep", /^cep$/], ["logradouro", /^(endere[cç]o|rua|avenida|logradouro)$/], ["numero", /^(n[uú]mero|n[º°o]?)$/], ["complemento", /^(complemento|apto|apartamento)$/], ["bairro", /^bairro$/], ["cidade", /^cidade$/], ["uf", /^(uf|estado)$/], ["data", /^(data|data do (evento|casamento|trabalho)|dia do (evento|casamento))$/], ["local", /^(local|local do (evento|casamento|trabalho))$/]];
export function lerColado(txt) {
  const r = {}, t = String(txt || ""), p = (k, v) => { v = String(v || "").trim(); if (v && !r[k]) r[k] = v; };
  for (const l of t.split(/\n/)) { const m = l.match(/^[\s*•\-_]*([^:]{1,28}?)[\s*_]*:[\s*_]*(.+?)[\s*_]*$/); if (!m) continue; const k = ROTULOS.find(([, x]) => x.test(m[1].trim().toLowerCase()))?.[0]; if (k) p(k, m[2]); }
  p("email", t.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0]); p("documento", t.match(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/)?.[0]); p("cep", t.match(/\b\d{2}\.?\d{3}-\d{3}\b(?!-)/)?.[0]); p("telefone", t.match(/(?:\+?55\s*)?\(\d{2}\)\s*9?\s?\d{4}[-\s.]?\d{4}\b|\b\d{2}\s9\d{4}[-\s]?\d{4}\b/)?.[0]); p("instagram", t.match(/(?:^|\s)(@[\w.]{3,30})\b/)?.[1]);
  const L1 = t.split(/\n/).map((x) => x.trim()).filter(Boolean)[0] || ""; if (/^\p{Lu}[\p{L}'’.]+(?: \p{L}[\p{L}'’.]*){1,6}$/u.test(L1)) p("nome", L1);
  for (const k of ["nascimento", "data"]) if (r[k]) { r[k] = lerData(r[k].replace(/[.\-](?=\d)/g, "/").replace(/^(\d{4})\/(\d\d)\/(\d\d)$/, "$1-$2-$3")); if (!r[k]) delete r[k]; }
  for (const k of ["documento", "telefone", "cep"]) if (r[k]) r[k] = MASC[k](k === "telefone" ? r[k].replace(/^\+?55\s*(?=\(?\d{2}\)?\s*9?\s?\d{4})/, "") : r[k]);
  if (r.uf) r.uf = r.uf.slice(0, 2).toUpperCase(); return r;
}
const ACHOU = { nome: "nome", documento: "CPF/CNPJ", telefone: "telefone", email: "e-mail", nascimento: "nascimento", instagram: "Instagram", cep: "CEP", logradouro: "endereço", cidade: "cidade", data: "data do evento", local: "local" };
export function colarDados(usar, serve = Object.keys(ACHOU)) {
  const a = h("textarea", { rows: 4, "aria-label": "Mensagem com os dados do cliente", placeholder: "Nome: Maria Exemplo\nCPF: 000.000.000-00\nTelefone: (00) 90000-0000" }), s = h("small", { role: "status" }, "O texto é lido só neste aparelho.");
  a.addEventListener("input", () => { const x = lerColado(a.value), k = Object.keys(x).filter((y) => ACHOU[y] && serve.includes(y)); if (!a.value.trim()) return (s.textContent = "O texto é lido só neste aparelho."); s.textContent = k.length ? `Preenchi: ${k.map((y) => ACHOU[y]).join(", ")}. Confira abaixo.` : "Não reconheci nenhum dado. Tente uma linha para cada um, como “CPF: 000…”."; if (k.length) usar(x); });
  return { el: h("details", { class: "dobra1 colar1" }, h("summary", {}, ic("copiar"), h("span", {}, "Colar dados do WhatsApp"), h("small", {}, "preenche sozinho")), h("div", {}, a, s)) };
}
