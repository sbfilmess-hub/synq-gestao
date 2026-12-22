import { $, h, hoje, norm, lerValor, soma, zap, cfg, db, ops, CORES, equipe } from "./nucleo.js?v=8";
/* ---------- ícones (traço próprio) ---------- */
const I = { pasta: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z", tocar: "M8 5v14l11-7z", olho: "M2.500 12s3.500-6.500 9.500-6.500S21.500 12 21.500 12s-3.500 6.500-9.500 6.500S2.500 12 2.500 12zM12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z", cima: "M6 14l6-6 6 6", pessoa: "M12 12a4 4 0 100-8 4 4 0 000 8zM5 20c0-4 3.500-6 7-6s7 2 7 6", busca: "M11 5a6 6 0 100 12 6 6 0 000-12zM15.500 15.500L20 20", link: "M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3A4 4 0 0011 18.700l1-1", proibido: "M12 4a8 8 0 100 16 8 8 0 000-16zM6.500 6.500l11 11", enviar: "M4 11.500L20 4l-6 16-3-6.500zM11 13.500l4-4", colunas: "M4 5h16v14H4zM12 5v14", camadas: "M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4", certo: "M12 4a8 8 0 100 16 8 8 0 000-16zM8.500 12l2.500 2.500 4.500-5", recibo: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6", coroa: "M4 8l4 4 4-6 4 6 4-4-2 10H6z", pontos: "M12 6v.1M12 12v.1M12 18v.1", entrega: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.500 1.500 0 100-3 1.500 1.500 0 000 3zM17 19a1.500 1.500 0 100-3 1.500 1.500 0 000 3z", baixo: "M6 10l6 6 6-6", assinantes: "M4 8l4 4 4-6 4 6 4-4-2 10H6z", inicio: "M4 4h6v7H4zM14 4h6v4h-6zM14 12h6v8h-6zM4 15h6v5H4z", orcamentos: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6", contratos: "M6 3h8l4 4v14H6zM14 3v4h4M9 14l2 2 4-4", agenda: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", clientes: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 010 6M18 14.500c2 .8 3 2.700 3 5.500", esteiras: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.500a4.500 4.500 0 100 9 4.500 4.500 0 000-9zM12 11.500a.5.5 0 100 1 .5.5 0 000-1", vendas: "M4 20V10M10 20V4M16 20v-8M21 20H3", financas: "M12 3a9 9 0 100 18 9 9 0 000-18zM15 9c-.5-1.200-1.600-1.700-3-1.700-1.700 0-3 .8-3 2.300 0 3.200 6 1.600 6 4.800 0 1.500-1.300 2.300-3 2.300-1.500 0-2.600-.6-3-1.700M12 5.500v13", parcelas: "M3 6h18v12H3zM3 10h18M7 15h4", analise: "M12 3a9 9 0 109 9h-9zM16 3.500A9 9 0 0120.500 8H16z", producao: "M3 6h7l2 3h9v10H3z", galerias: "M3 5h18v14H3zM10 9l5 3-5 3z", produtos: "M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9", digitais: "M6 3h8l4 4v6M14 3v4h4M6 3v18h6M14 20l1-3 5-5 2 2-5 5z", tag: "M4 4h8l8 8-8 8-8-8zM8.500 8.500v.1", copiar: "M8 8h12v12H8zM16 8V4H4v12h4", foto: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9v.1", girar: "M5 12a7 7 0 0112-5l2 2M19 5v4h-4M19 12a7 7 0 01-12 5l-2-2M5 19v-4h4", filtro: "M4 5h16l-6 8v6l-4-2v-4z", lixeira: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13", ajustes: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4", sino: "M6 17V11a6 6 0 0112 0v6l2 1H4zM10 21h4", mais: "M12 5v14M5 12h14", x: "M6 6l12 12M18 6L6 18", menu: "M4 7h16M4 12h16M4 17h16", zap: "M4 20l1.500-4.500A8 8 0 118.500 18.500zM9 9c0 3 3 6 6 6", lapis: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3", imprimir: "M7 9V4h10v5M5 9h14v8h-3v3H8v-3H5zM8 14h8", esq: "M14 6l-6 6 6 6", dir: "M10 6l6 6-6 6", ok: "M5 12l5 5 9-10", relogio: "M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2", alerta: "M12 4l9 16H3zM12 10v4M12 17v.5", importar: "M12 15V4M8 8l4-4 4 4M4 16v4h16v-4", exportar: "M12 4v11M8 11l4 4 4-4M4 16v4h16v-4", sair: "M14 4h6v16h-6M10 8l-4 4 4 4M6 12h9" };
export const ic = (n) => { const e = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(e.namespaceURI, "path"); e.setAttribute("viewBox", "0 0 24 24"); e.setAttribute("class", "ic"); e.setAttribute("aria-hidden", "true"); p.setAttribute("d", I[n]); e.append(p); return e; };
let toastT; export const toast = (m) => { const t = $("#toast"); t.textContent = m; t.className = "on"; clearTimeout(toastT); toastT = setTimeout(() => (t.className = ""), 3600); };
export const tentar = async (fn, ok) => { try { const r = await fn(); if (ok) toast(ok); return r ?? true; } catch (x) { console.error(x); toast(x?.code === "conflito" ? "Outra pessoa alterou este registro agora. Feche e abra de novo para ver a versão atual." : x?.code === "plano" ? "O plano está vencido ou bloqueado: dá para consultar e exportar, mas não para gravar." : x?.code === "permission-denied" ? "O banco recusou. Confira as regras de segurança no Firebase." : navigator.onLine ? "Não foi possível salvar. Tente de novo." : "Sem internet. Nada foi salvo."); return false; } };
export const bt = (t, f, cl = "", i) => h("button", { type: "button", class: "bt " + cl, onclick: f }, i && ic(i), t);
export const bi = (i, t, f, cl = "") => h("button", { type: "button", class: "bi " + cl, title: t, "aria-label": t, onclick: (e) => { e.stopPropagation(); f(e); } }, ic(i));
export const bz = (tel, tam) => zap(tel) && h("a", { class: "bi vz " + (tam || ""), href: zap(tel), target: "_blank", rel: "noopener noreferrer", title: "Abrir no WhatsApp", "aria-label": "Abrir no WhatsApp", onclick: (e) => e.stopPropagation() }, ic("zap"));
export const linkSite = (t, href, cl = "") => h("a", { class: "bt " + cl, href }, t);

/* ---------- janelas ---------- */
export function fechar(d) { d.classList.add("sai"); setTimeout(() => { d.close(); d.remove(); }, matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 160); }
export function janela(tit, ...k) {
  let sujo = false, d; const sair = async () => { if (d.segura && !await d.segura()) return; if (!sujo || await perguntar("Fechar sem salvar?", "O que você digitou será perdido.", "Fechar sem salvar", "x")) fechar(d); };
  d = h("dialog", {}, h("header", {}, h("h2", {}, tit), bi("x", "Fechar", sair)), ...k);
  if ($("form", d)) d.addEventListener("input", () => (sujo = true)); d.sair = sair;
  d.addEventListener("cancel", (e) => { e.preventDefault(); sair(); }); d.addEventListener("close", () => d.remove()); document.body.append(d); d.showModal(); return d;
}
export const perguntar = (tit, txt, sim, cl = "p") => new Promise((ok) => { let r = false; const d = janela(tit, h("p", { class: "txt" }, txt), h("div", { class: "pe" }, bt("Cancelar", () => fechar(d), "vai"), bt(sim, () => { r = true; fechar(d); }, cl))); d.addEventListener("close", () => ok(r)); });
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
export { docCerto } from "./nucleo.js?v=8";
// Mostra o erro no próprio campo e leva a pessoa até ele.
export const erroEm = (c, msg) => { const e = c.in; e.setCustomValidity(msg); e.addEventListener("input", () => e.setCustomValidity(""), { once: true }); e.reportValidity(); return false; };
const LISTAS = { cliente: () => db.clientes.map((x) => x.nome), produto: () => db.produtos.map((x) => x.nome), cat: () => [...cfg.categorias, ...db.parcelas.map((x) => x.categoria)], equipe };
export function campo(f, v = "") {
  if (f.t === "bot") { const n = "r" + nl++, op = ops(f), g = h("div", { class: "opcoes", role: "radiogroup", "aria-label": f.nome }, op.map((o) => h("label", {}, h("input", { type: "radio", name: n, value: o, checked: o === (v || op[0]) }), h("span", {}, o)))); return { el: g, in: g, ler: () => $("input:checked", g)?.value || op[0] }; }
  if (f.t === "tags") { const tem = new Set(String(v).split(",").map((x) => x.trim()).filter(Boolean)), L = [...new Set([...cfg.tags.map((x) => x.nome), ...tem])], g = h("div", { class: "chips" }, L.length ? L.map((t) => h("label", {}, h("input", { type: "checkbox", value: t, checked: tem.has(t) }), h("span", {}, t))) : h("small", {}, "Crie tags em Produção, no botão Tags.")); return { el: g, in: g, ler: () => [...g.querySelectorAll("input:checked")].map((x) => x.value).join(", ") }; }
  if (f.t === "galeria") { const e = h("select", {}, h("option", { value: "" }, "Nenhuma"), db.galerias.map((g) => h("option", { value: g.id }, g.coupleName || "Sem nome"))); e.value = v; return { el: e, in: e, ler: () => e.value }; }
  const L = LISTAS[f.t], id = L && "lista" + nl++;
  const e = f.t === "sel" ? h("select", {}, [...new Set([...ops(f), v])].filter((o) => o !== "" || !v || ops(f).includes("")).map((o) => h("option", { value: o }, o || "Selecione"))) : f.t === "area" ? h("textarea", { rows: f.alto ? 14 : 3, required: !!f.ob }) : h("input", { type: f.t === "money" || L ? "text" : f.t, required: !!f.ob, inputmode: f.t === "money" ? "decimal" : null, list: id, placeholder: f.dica || (f.t === "money" ? "0,00" : null), min: f.t === "number" ? 0 : null, autocomplete: "off" });
  e.value = f.t === "money" ? num2(v) : v; if (e.matches("input")) mascarar(e, f.k);
  return { el: L ? h("div", {}, e, h("datalist", { id }, [...new Set(L())].filter(Boolean).map((o) => h("option", { value: o })))) : e, in: e, ler: () => (f.t === "money" ? lerValor(e.value) : e.value.trim()), por: (x) => (e.value = f.t === "money" ? num2(x) : x) };
}
export const cp = (nome, c, tudo) => h(c.in?.matches?.("div") ? "div" : "label", { class: "cp" + (tudo ? " tudo" : "") }, h("span", {}, nome), c.el);
export const secao = (t, ...k) => h("section", {}, t && h("h3", {}, t), k);
// Lista editável dentro de um formulário (produtos, vendas, despesas, datas, filhos, subtarefas).
export function lista(cols, ini, rotulo, mudou = () => {}) {
  const linhas = [], cx = h("div", { class: "ed" });
  const add = (r = {}) => { const C = cols.map((f) => campo(f, r[f.k] ?? f.pad ?? "")), l = { C, r }; l.el = h("div", { class: "edl" }, C.map((c, i) => h("label", { class: cols[i].cl }, h("small", {}, cols[i].nome), c.el)), bi("x", "Remover", () => { linhas.splice(linhas.indexOf(l), 1); l.el.remove(); mudou(); }, "f")); C.forEach((c, i) => c.in.addEventListener("input", () => { cols[i].ao?.(c.ler(), l); mudou(); })); linhas.push(l); cx.append(l.el); return l; };
  (ini || []).forEach(add);
  return { el: h("div", {}, cx, rotulo && bt(rotulo, () => { add().C[0].in.focus?.(); mudou(); }, "", "mais")), add, limpar: () => { linhas.length = 0; cx.replaceChildren(); }, ler: () => linhas.map((l) => ({ ...l.r, ...Object.fromEntries(cols.map((f, i) => [f.k, l.C[i].ler()])) })) };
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
export async function buscarCep(cep) { const d = String(cep).replace(/\D/g, ""); if (d.length !== 8) return null; try { const r = await fetch(`https://viacep.com.br/ws/${d}/json/`), x = await r.json(); return x.erro ? null : { logradouro: x.logradouro, bairro: x.bairro, cidade: x.localidade, uf: x.uf }; } catch { return null; } }
export const ligarCep = (C) => C.cep?.in.addEventListener("change", async () => { const x = await buscarCep(C.cep.ler()); if (x) toast("Endereço encontrado. Falta só o número."); for (const k in x || {}) if (C[k] && x[k] && !C[k].ler()) C[k].por(x[k]); });
export const copiar = async (t, ok = "Copiado.") => { try { await navigator.clipboard.writeText(t); toast(ok); return true; } catch { toast("Não consegui copiar. Selecione o texto e copie."); return false; } };
