// Página que o cliente abre para aprovar as peças: uma por vez, com Aprovar ou Pedir ajuste. Não pede senha.
// O que ele marca fica guardado no aparelho até enviar. Tudo que veio de fora entra na tela como texto puro.
import { h, dia, zap, publicos } from "./nucleo.js?v=41";
import { ic, bt, toast, vigiar } from "./ui.js?v=41";

const CH = (t) => "aprov-" + t.slice(0, 12), ler = (t) => { try { return JSON.parse(localStorage.getItem(CH(t))) || {}; } catch { return {}; } }, guarda = (t, x) => { try { localStorage.setItem(CH(t), JSON.stringify({ ...ler(t), ...x })); } catch {} };
const seguro = (u) => { try { return new URL(u).protocol === "https:" ? u : ""; } catch { return ""; } }, figura = (s) => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s || "") || /^img\//.test(s || "");
const contato = (c, t) => { const u = zap(c); return u && h("a", { class: "bt p", href: u + "?text=" + encodeURIComponent(t), target: "_blank", rel: "noopener noreferrer" }, ic("zap"), "Falar com a empresa"); };

// Link que não abre mais: quem já respondeu lê isso, e quem perdeu o prazo acha o contato da empresa.
export function jaPassou(t, aviso) {
  const x = ler(t); if (!x.e) return false; const p = { nomeEmpresa: x.e };
  x.feito ? aviso(p, "Já recebemos as suas respostas", `${x.e} já está com tudo. Pode fechar esta página.`) : aviso(p, "Peça um novo link", "Este link venceu ou foi trocado pela empresa.", contato(x.c, "Oi! O link para aprovar as peças não abre mais. Pode me mandar outro?")); return true;
}

export function aprovar(p, token, { pagina, aviso }) {
  document.title = p.titulo; const P = (Array.isArray(p.pecas) ? p.pecas : []).slice(0, 30), n = P.length, g = ler(token), R = Array.isArray(g.r) && g.r.length === n ? g.r : P.map(() => null); guarda(token, { e: p.nomeEmpresa, c: p.contato || "" });
  const recebido = () => aviso(p, "Já recebemos as suas respostas", `Obrigado! ${p.nomeEmpresa} já está com tudo. Pode fechar esta página.`);
  if (p.status !== "aberto" || g.feito) return recebido(); if (!n) return aviso(p, "Este link está vazio", "Peça um novo para a empresa.");
  const IM = new Map(), traz = (k) => { if (!IM.has(k)) IM.set(k, (/^img\//.test(k) ? Promise.resolve(k) : publicos.ler(k).then((x) => x?.dados)).then((s) => { if (!figura(s)) throw new Error("figura"); return s; }).catch((x) => { IM.delete(k); throw x; })); return IM.get(k); };
  let i = R.findIndex((x) => !x), vez = 0; if (i < 0) i = n; const marca = (k, v) => { R[k] = v; guarda(token, { r: R }); }, vai = (k) => { i = k; mostra(); scrollTo(0, 0); document.querySelector(".apv h1")?.focus({ preventScroll: true }); }, segue = () => { const falta = R.findIndex((x, k) => k > i && !x); vai(falta >= 0 ? falta : R.every(Boolean) ? n : R.findIndex((x) => !x)); };
  function mostra() {
    if (i >= n) return fim(); const x = P[i], r = R[i], eu = ++vez, F = Array.isArray(x.figs) ? x.figs.slice(0, 10) : [], figs = h("div", { class: "apv-fs" + (F.length > 1 ? " varias" : "") }), nota = h("p", { class: "apv-n", role: "status" }), sim = h("button", { type: "button", class: "bt p grandao", disabled: F.length > 0, onclick: () => { marca(i, { ok: true, x: "" }); segue(); } }, ic("ok"), "Aprovar"), cx = h("div", { class: "apv-aj" });
    const carrega = async () => { nota.replaceChildren("Abrindo a imagem…"); sim.disabled = true; figs.replaceChildren(...F.map(() => h("i", {}))); try { const L = await Promise.all(F.map(traz)); const I = L.map((s, k) => h("img", { src: s, alt: F.length > 1 ? `Figura ${k + 1} de ${F.length}: ${x.titulo}` : x.titulo })); await Promise.all(I.map((m) => m.decode())); if (eu !== vez) return; figs.replaceChildren(...I); sim.disabled = false; nota.replaceChildren(F.length > 1 ? `São ${F.length} figuras. Arraste para o lado para ver todas.` : ""); } catch (e) { console.error(e); if (eu !== vez) return; figs.replaceChildren(); nota.replaceChildren("A imagem não abriu, então ainda não dá para aprovar esta peça. ", bt("Tentar de novo", carrega)); } }; if (F.length) carrega();
    const ajuste = () => { const t = h("textarea", { rows: 4, maxLength: 1000, required: true, "aria-label": "O que precisa mudar", placeholder: "Ex.: trocar a foto da capa e tirar a última frase." }); t.value = r && !r.ok ? r.x : ""; cx.replaceChildren(h("form", { onsubmit: (e) => { e.preventDefault(); const v = t.value.trim(); if (v.length < 2) return toast("Escreva o que precisa mudar."); marca(i, { ok: false, x: v }); segue(); } }, h("label", { class: "cp" }, h("span", {}, "O que precisa mudar?"), t), h("button", { class: "bt p grandao" }, "Guardar e continuar"))); t.focus(); };
    pagina(p, h("section", { class: "bloco apv" }, h("p", { class: "apv-c" }, i > 0 && h("button", { type: "button", class: "bt", onclick: () => vai(i - 1) }, "Voltar"), h("span", {}, `${i + 1} de ${n}`), h("i", { "aria-hidden": "true" }, h("i", { style: `width:${(i + 1) / n * 100}%` }))),
      i === 0 && p.recado && h("p", { class: "apv-r" }, p.recado), h("h1", { tabindex: -1 }, x.titulo), h("p", { class: "fraco" }, [x.formato, x.dia && `sai em ${dia(x.dia)}${x.hora ? " às " + x.hora : ""}`].filter(Boolean).join(", ")),
      F.length > 0 && figs, nota, seguro(x.arquivo) && h("a", { class: "bt", href: x.arquivo, target: "_blank", rel: "noopener noreferrer" }, ic("tocar"), F.length ? "Abrir o arquivo" : "Abrir a peça"), x.legenda && h("div", { class: "apv-l" }, h("b", {}, "Legenda"), h("p", {}, x.legenda)),
      r && h("p", { class: "apv-e" }, ic(r.ok ? "ok" : "lapis"), r.ok ? "Você aprovou esta peça." : "Você pediu ajuste nesta peça."), h("div", { class: "apv-b" }, sim, h("button", { type: "button", class: "bt grandao", onclick: ajuste }, "Pedir ajuste")), cx));
  }
  function fim() {
    vez++; const A = R.filter((x) => x.ok).length, J = n - A, nome = h("input", { type: "text", required: true, minLength: 2, maxLength: 200, autocomplete: "name" }), av = h("p", { class: "apv-n", role: "status" }), b = h("button", { class: "bt p grandao" }, "Enviar respostas"); nome.value = ler(token).nome || p.cliente || ""; let indo = false;
    const manda = async () => {
      if (indo) return; const quem = nome.value.trim(); if (quem.length < 2) return nome.focus(); indo = b.disabled = true; guarda(token, { nome: quem });
      try { await vigiar(() => publicos.responder(token, J ? { nome: quem, decisao: "alterar", itens: R.map((x, k) => ({ n: k, x: x.ok ? "" : x.x.slice(0, 1000), ok: x.ok })), obs: "" } : { nome: quem, decisao: "aprovado", itens: [], obs: "" }), (t) => (av.textContent = t)); guarda(token, { feito: 1, r: null }); aviso(p, "Respostas enviadas", `Obrigado! ${p.nomeEmpresa} já recebeu.`); scrollTo(0, 0); }
      catch (e) { console.error(e); indo = b.disabled = false; if (!navigator.onLine) { av.textContent = "Sem internet. As suas respostas estão guardadas e vão assim que a conexão voltar, com esta página aberta."; addEventListener("online", () => b.isConnected && manda(), { once: true }); return; } const v = await publicos.ler(token).catch(() => null); if (v?.status === "respondido") { guarda(token, { feito: 1, r: null }); return recebido(); } av.textContent = "Não consegui enviar. As suas respostas continuam guardadas. Tente de novo em um minuto."; }
    };
    pagina(p, h("section", { class: "bloco apv" }, h("h1", { tabindex: -1 }, "Confira e envie"), h("p", { class: "fraco" }, [A && `${A} ${A === 1 ? "aprovada" : "aprovadas"}`, J && `${J} com ajuste`].filter(Boolean).join(" e ") + ". Depois de enviar, não dá para mudar por aqui."),
      h("ol", { class: "apv-s" }, P.map((x, k) => h("li", {}, h("button", { type: "button", onclick: () => vai(k) }, ic(R[k].ok ? "ok" : "lapis"), h("span", {}, h("b", {}, x.titulo), h("small", {}, R[k].ok ? "Aprovada" : R[k].x)), h("em", {}, "Mudar"))))),
      h("form", { onsubmit: (e) => { e.preventDefault(); manda(); } }, h("label", { class: "cp" }, h("span", {}, "Seu nome"), nome), av, b)));
  }
  mostra();
}
