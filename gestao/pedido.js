// Pedido de alteração visto pela empresa: a imagem do quadro, o timecode e o que o cliente pediu.
// A imagem não é guardada: o próprio filme abre no instante marcado e o quadro é desenhado aqui.
import { DEMO, h, dia, iso, db, tempo, timecode, fimTrecho, nomeItem, linhaPedido, ehFinal, gere, temGaleria, galeriaDe, salvarReg } from "./nucleo.js?v=29";
import { ic, bt, janela, copiar, tentar, toast } from "./ui.js?v=29";
import { lerVideo, toca, tocar } from "./galeria.js?v=29";
import { lerFotos, urlFoto } from "../fotos.js?v=66";

const quandoFoi = (s) => { const d = /T/.test(s || "") && new Date(s); return d && !isNaN(d) ? `${dia(iso(d))} às ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : dia(s); };
const noFilme = (x) => (x.s >= 0 ? x.s : x.t);
// Na ordem em que aparecem no filme: quem edita anda uma vez só pela linha do tempo.
const emOrdem = (L) => { const V = [...new Set(L.map((x) => (x.t >= 0 ? x.v : "")))]; return L.map((x, i) => [x, i]).sort(([a, i], [b, j]) => V.indexOf(a.t >= 0 ? a.v : "") - V.indexOf(b.t >= 0 ? b.v : "") || (a.t >= 0 ? noFilme(a) - noFilme(b) : i - j)).map(([x]) => x); };
const taxaTxt = (f) => String(f).replace(".", ",") + " quadros por segundo";
// Vale primeiro o arquivo que o cliente viu; se o pedido é antigo e não guardou, procura na galeria.
const filmeDe = (x, g) => { const v = g?.videos?.find((k) => k.id === x.v), url = x.u || v?.url || ""; return lerVideo(url) ? { title: x.n, url } : null; };
const fotoDe = (x, g) => { const f = g?.fotos && lerFotos(g.fotos, DEMO).find((k) => k.k === x.v) || (x.u && { k: x.v, id: x.u, w: 3, h: 2 }); return f && urlFoto(f, 700); };

// Um leitor por filme, um quadro de cada vez: gasta pouca internet e não esbarra no limite do Drive.
async function desenhar(v, L, vivo) {
  const e = h("video", { preload: "auto", playsinline: true }); e.muted = true;
  const espera = (nome, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error("demorou")), ms); e.addEventListener(nome, () => { clearTimeout(t); ok(); }, { once: true }); e.addEventListener("error", () => { clearTimeout(t); no(new Error("vídeo")); }, { once: true }); });
  try {
    const abriu = espera("loadeddata", 30000); e.src = toca(v); await abriu;
    for (const { x, cx, em = noFilme(x) } of L) {
      if (!vivo()) return;
      try {
        // Meio quadro à frente do início dele: cai sempre dentro do quadro certo, nunca no anterior.
        const chegou = espera("seeked", 20000), pintou = new Promise((ok) => { e.requestVideoFrameCallback?.(() => ok()); setTimeout(ok, e.requestVideoFrameCallback ? 1500 : 250); });
        e.currentTime = Math.min(em + (x.f ? 0.5 / x.f : 0.01), Math.max(0, e.duration - 0.01)); await chegou; await pintou;
        const c = h("canvas", { width: 960, height: Math.round(960 * e.videoHeight / e.videoWidth), role: "img", "aria-label": `Quadro do filme em ${tempo(em)}` }); c.getContext("2d").drawImage(e, 0, 0, c.width, c.height); cx.replaceChildren(c, h("span", { class: "qd-ver" }, x.a > 0 ? (em === x.a ? "Fim do trecho" : "Começo do trecho") : "Abrir neste ponto"));
      } catch { falhou(cx); }
    }
  } catch { L.forEach(({ cx }) => falhou(cx)); } finally { e.removeAttribute("src"); e.load(); }
}
const falhou = (cx) => cx.replaceChildren(h("span", {}, "A imagem não carregou agora. Toque para abrir o filme neste ponto."));

const texto = (p) => [p.titulo, `Pedido por ${p.nome || "cliente"}, ${quandoFoi(p.quando)}`, "", ...p.itens.map((x, i) => `${i + 1}. ${nomeItem(x)}${x.a > 0 ? " até " + fimTrecho(x) : ""}${x.q >= 0 && x.f ? ` (quadro ${x.q}, ${taxaTxt(x.f)})` : ""}\n   ${x.k && x.k !== x.x ? x.k + ": " : ""}${x.x}`), ...(p.obs ? ["", "Geral: " + p.obs] : [])].join("\n");

function cartoes(p, g, alt, filas, conta) {
  const feitoDe = (x) => db.producao.find((t) => t.id === alt?.id)?.subtarefas?.find((s) => s.nome === linhaPedido(x));
  return p.itens.map((x, i) => {
    const v = x.t >= 0 && filmeDe(x, g), ft = x.t < 0 && fotoDe(x, g);
    const quadro = (em) => { const cx = h("button", { type: "button", class: "qd", "aria-label": `Abrir ${x.n} em ${tempo(em)}`, onclick: () => tocar(v, em + (x.f ? 0.5 / x.f : 0)) }, h("span", {}, "Buscando o quadro…")), F = filas.get(v.url) || [v, []]; F[1].push({ x, cx, em }); filas.set(v.url, F); return cx; };
    const cx = v ? h("div", { class: "qds" }, quadro(noFilme(x)), x.a > 0 && quadro(x.a)) : ft ? h("div", { class: "qd" }, h("img", { src: ft, alt: x.n, loading: "lazy" })) : x.t >= 0 && h("div", { class: "qd" }, h("span", {}, "O filme não está mais na galeria."));
    const s = feitoDe(x), m = s && h("input", { type: "checkbox", checked: s.feito === "Sim", onchange: async () => {
      const t = db.producao.find((k) => k.id === alt.id), nome = linhaPedido(x); m.disabled = true;
      if (!await tentar(() => salvarReg("producao", { ...t, subtarefas: t.subtarefas.map((k) => (k.nome === nome ? { ...k, feito: m.checked ? "Sim" : "Não" } : k)) }, t))) m.checked = !m.checked; m.disabled = false; el.classList.toggle("ok", m.checked); conta();
    } });
    const el = h("li", { class: "pd1" + (s?.feito === "Sim" ? " ok" : "") + (cx ? "" : " so") }, cx, h("div", {},
      h("small", {}, `${i + 1} de ${p.itens.length}, ${x.n}`),
      x.k && h("p", { class: "pd-tipo" }, x.k),
      x.t >= 0 && h("p", { class: "tc" }, timecode(x) || tempo(x.t), h("button", { type: "button", class: "elo", onclick: () => copiar(timecode(x) || tempo(x.t), "Timecode copiado.") }, "Copiar")),
      x.a > 0 && h("p", { class: "tc ate" }, "até ", fimTrecho(x), h("small", {}, `${x.a - x.t} ${x.a - x.t === 1 ? "segundo" : "segundos"}`)),
      x.x !== x.k && h("p", { class: "pre fala" }, x.x),
      x.t >= 0 && h("dl", {}, h("div", {}, h("dt", {}, "Tempo no filme"), h("dd", {}, tempo(x.t) + (x.s >= 0 ? "," + String(Math.floor((x.s % 1) * 1000 + 0.5) % 1000).padStart(3, "0") : ""))), x.q >= 0 && h("div", {}, h("dt", {}, "Quadro"), h("dd", {}, x.q.toLocaleString("pt-BR"))), x.f > 0 && h("div", {}, h("dt", {}, "Taxa"), h("dd", {}, taxaTxt(x.f)))),
      m && h("label", { class: "marca1" }, m, " Alteração feita")));
    return el;
  });
}

// Abre pelo contrato (dono e gestor) ou pela tarefa (quem edita, que não vê contratos nem galerias).
export function verPedido({ ct, tarefa }) {
  ct ||= gere() && tarefa && db.contratos.find((c) => c.numero === tarefa.contrato); const g = ct && temGaleria() && galeriaDe(ct), filas = new Map();
  const todos = ct ? [ct.revisao, ...(ct.revisoes || []).slice().reverse()].filter((r) => r && r.status !== "aberto") : [], R = tarefa ? todos.filter((r) => "alt" + r.token === tarefa.id) : todos;
  const L = R.length ? R.map((r) => ({ ...r, itens: r.itens || [], quando: r.quando || r.em })) : tarefa?.pedido ? [{ ...tarefa.pedido, status: "alterar" }] : []; if (!L.length) return toast("Este pedido não tem detalhes guardados.");
  const titulo = "Alterações de " + (ct?.cliente || tarefa?.cliente || "cliente"); let vivo = true;
  const blocos = L.map((r, k) => {
    const alt = tarefa || db.producao.find((t) => t.id === "alt" + r.token), p = { ...r, titulo, itens: emOrdem(r.itens || []) }, and = h("p", { class: "pd-and", role: "status" });
    const conta = () => { const S = db.producao.find((t) => t.id === alt?.id)?.subtarefas || [], n = p.itens.filter((x) => S.some((s) => s.nome === linhaPedido(x))).length, f = p.itens.filter((x) => S.some((s) => s.nome === linhaPedido(x) && s.feito === "Sim")).length; and.replaceChildren(...(n ? [h("b", {}, f === n ? "Tudo feito" : `${f} de ${n} feitas`), h("i", { style: `--p:${f / n}` })] : [])); }; conta();
    if (r.status === "aprovado") return h("section", { class: "pedido1" }, h("h3", {}, "Entrega aprovada"), h("p", { class: "fraco" }, `Por ${r.nome || "cliente"}, ${quandoFoi(r.quando)}.`));
    return h("section", { class: "pedido1" }, L.length > 1 && h("h3", {}, `Pedido ${r.rodada || L.length - k}`),
      h("div", { class: "bt0" }, h("p", { class: "fraco" }, `Enviado por ${r.nome || "cliente"}, ${quandoFoi(r.quando)}.` + (alt?.vencimento && !ehFinal(alt.etapa) ? ` Prazo ${dia(alt.vencimento)}.` : "")), bt("Copiar lista", () => copiar(texto(p), "Lista copiada, com os timecodes."), "", "copiar")),
      r.obs && h("div", { class: "pd-geral" }, h("small", {}, "Sobre o conjunto"), h("p", { class: "pre" }, r.obs)), and, h("ol", { class: "pd0" }, cartoes(p, g, alt, filas, conta)));
  });
  const d = janela(titulo, blocos); d.classList.add("larga"); d.addEventListener("close", () => (vivo = false));
  (async () => { for (const [v, F] of filas.values()) if (vivo) await desenhar(v, F.sort((a, b) => a.em - b.em), () => vivo && d.isConnected); })();
}
