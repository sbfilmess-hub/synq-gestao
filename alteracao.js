// Pedido de alterações do cliente: comenta no minuto exato do filme ou em uma foto e envia tudo de uma vez.
// Só é carregado quando o link traz o código do pedido (#galeria/pedido). Sem ele, a galeria não muda em nada.
export async function abrirRevisao(pt, { h, toast, fmtTime, fb, demo }) {
  if (!/^[A-Za-z0-9]{24,64}$/.test(pt)) return null;
  const CH = "gestao-demo-publicos", ref = !demo && fb.doc(fb.db, "publicos", pt), banco = () => JSON.parse(localStorage.getItem(CH) || "{}");
  const ler = async () => { if (demo) return banco()[pt]; const s = await fb.getDoc(ref); return s.exists() ? s.data() : null; };
  let p; try { p = await ler(); } catch (e) { if (e?.code === "permission-denied") return null; throw e; }
  const vence = p?.expira?.toDate ? p.expira.toDate() : new Date(p?.expira); if (p?.tipo !== "alteracao" || vence < new Date()) return null;

  const guarda = "pedido-" + pt; let R = { L: [], obs: "", nome: p.cliente || "" }, barra = null, fita = null;
  try { R = { ...R, ...JSON.parse(localStorage.getItem(guarda)) }; } catch {}
  const salva = () => { try { localStorage.setItem(guarda, JSON.stringify(R)); } catch {} pinta(); };
  // Cada filme com os seus pontos na ordem em que aparecem.
  const emOrdem = () => { const V = [...new Set(R.L.map((c) => c.v))]; R.L.sort((a, b) => V.indexOf(a.v) - V.indexOf(b.v) || a.t - b.t); };
  const aberto = () => p.status === "aberto", quantos = (n) => `${n} ${n === 1 ? "ajuste" : "ajustes"}`;
  const seg = (s) => { const v = String(s).trim(); if (!v) return -1; if (!/^\d{1,3}(:[0-5]?\d){0,2}$/.test(v)) return NaN; const n = v.split(":").map(Number); return n.length === 1 ? n[0] * 60 : n.reduce((a, b) => a * 60 + b, 0); };

  // O quadro que está na tela: instante exato, número do quadro e quadros por segundo.
  // A taxa vem do próprio vídeo: vale a que faz os instantes caírem em números inteiros. Sem certeza, vai só o tempo.
  const TAXAS = [24000 / 1001, 24, 25, 30000 / 1001, 30, 48, 50, 60000 / 1001, 60]; let tela = null, visto = null, passos = [], erros = [], vistos = 0;
  function ver(v) {
    tela = v; visto = null; passos = []; erros = TAXAS.map(() => 0); vistos = 0; if (!v?.requestVideoFrameCallback) return;
    const f = (_, m) => { if (tela !== v) return; if (visto && m.presentedFrames - visto.presentedFrames === 1) { const d = m.mediaTime - visto.mediaTime; if (d > 0.01 && d < 0.1) { passos.push(d); if (passos.length > 240) passos.shift(); } } TAXAS.forEach((q, i) => { const n = m.mediaTime * q; erros[i] += Math.abs(n - Math.round(n)); }); vistos++; visto = m; v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f);
  }
  function taxa() {
    if (passos.length < 8) return 0; const d = [...passos].sort((a, b) => a - b)[passos.length >> 1];
    const L = TAXAS.map((q, i) => [q, erros[i] / vistos]).filter(([q]) => Math.abs(q * d - 1) < 0.05).sort((a, b) => a[1] - b[1]); return L.length && L[0][1] < 0.15 ? L[0][0] : 0;
  }
  const mil = (n) => Math.round(n * 1000) / 1000;
  function marca(agora) {
    const v = tela?.isConnected && tela, c = v ? v.currentTime : agora(), certo = v && visto && Math.abs(visto.mediaTime - c) < 0.25, s = certo ? visto.mediaTime : c, f = v ? taxa() : 0; if (!(s > 0)) return { t: -1 };
    return { t: Math.floor(s + 0.0005), s: mil(s), ...(f ? { q: certo ? Math.round(s * f) : Math.floor(s * f + 0.01), f: mil(f) } : {}) };
  }

  function dialogo(tit, k, aoFechar) {
    const d = h("dialog", { class: "rv", "aria-label": tit }, h("header", {}, h("h3", {}, tit), h("button", { class: "rv-x", type: "button", "aria-label": "Fechar", onclick: () => d.close() }, "×")), k);
    d.addEventListener("keydown", (e) => e.stopPropagation());   // Esc e setas aqui não mexem no filme que está atrás
    for (const k of ["input", "change"]) d.addEventListener(k, () => d.querySelector(".rv-erro")?.remove());   // corrigiu, o aviso sai
    d.addEventListener("close", () => { d.remove(); aoFechar?.(); }); document.body.append(d); d.showModal(); return d;
  }
  // O aviso comum fica atrás da janela aberta: aqui o erro aparece dentro dela.
  const erro = (d, t) => { d.querySelector(".rv-erro")?.remove(); d.querySelector(".rv-pe").before(h("p", { class: "rv-erro", role: "alert" }, t)); };
  const campo = (nome, el) => h("label", {}, h("span", {}, nome), el);

  // O tipo de mudança e o fim do trecho são opcionais: ajudam quem edita a entender de primeira.
  const TIPOS = { filme: ["Tirar", "Trocar a cena", "Deixar mais longo", "Deixar mais curto", "Música ou som", "Texto ou nome", "Cor ou luz"], foto: ["Retocar", "Cor ou luz", "Corte da foto", "Trocar por outra", "Tirar"] };
  // t: segundos no filme, ou -1 quando o comentário não tem momento (foto).
  function comentario(c, i, filme, aoFechar, agora) {
    const x = h("textarea", { rows: 3, maxlength: 1000, placeholder: "Escreva do seu jeito. Ex.: tirar esta parte" }), m = filme && h("input", { inputmode: "text", maxlength: 9, placeholder: "0:00", autocomplete: "off" }); x.value = c.x || ""; if (m) m.value = c.t >= 0 ? fmtTime(c.t) : ""; let era = m?.value; const ate = filme && h("input", { inputmode: "text", maxlength: 9, placeholder: "opcional", autocomplete: "off" }); if (ate && c.a > 0) ate.value = fmtTime(c.a);
    let k = c.k || ""; const tipos = h("div", { class: "rv-tipos", role: "group", "aria-label": "Tipo de mudança" }, TIPOS[filme ? "filme" : "foto"].map((n) => h("button", { type: "button", "aria-pressed": String(k === n), onclick: (e) => { k = k === n ? "" : n; for (const b of tipos.children) b.setAttribute("aria-pressed", String(b === e.currentTarget && !!k)); } }, n)));
    // A imagem do ponto pausado, para o cliente ter certeza do que está marcando. Dá para voltar ou avançar um segundo ali mesmo.
    const v = agora && tela?.isConnected ? tela : null, foto = v && h("canvas", { role: "img", "aria-label": "Imagem do momento marcado" }), hora = v && h("b", {}, m.value || "0:00");
    const desenha = () => { if (!v?.videoWidth) return; foto.width = Math.min(1280, v.videoWidth); foto.height = Math.round(foto.width * v.videoHeight / v.videoWidth); try { foto.getContext("2d").drawImage(v, 0, 0, foto.width, foto.height); } catch {} };
    const chega = () => { const t = Math.floor(v.currentTime + 0.0005); m.value = era = hora.textContent = fmtTime(t); requestAnimationFrame(desenha); }, anda = (n) => () => { v.currentTime = Math.min(Math.max(0, v.currentTime + n), v.duration || 1e9); };
    if (v) { desenha(); v.addEventListener("seeked", chega); }
    const tempo = m && h("details", { class: "rv-mais" }, h("summary", {}, "Marcar um trecho ou digitar o tempo"), h("div", { class: "rv-dois" }, campo("Começa em", m), campo("Termina em", ate))); if (tempo && (!agora || c.a > 0)) tempo.open = true;
    const d = dialogo(i < 0 ? "O que você quer mudar aqui?" : "Editar ajuste", h("form", { novalidate: "", onsubmit: (e) => {
      e.preventDefault(); const t = filme ? seg(m.value) : -1, y = x.value.trim() || k; if (!y) { x.focus(); return erro(d, "Escolha uma opção ou escreva o que quer mudar."); }
      if (Number.isNaN(t)) { tempo.open = true; m.focus(); return erro(d, "Escreva o momento como 2:15."); }
      const a = ate ? seg(ate.value) : -1; if (Number.isNaN(a)) { tempo.open = true; ate.focus(); return erro(d, "Escreva o fim do trecho como 2:30."); }
      if (a >= 0 && (t < 0 || a <= t)) { tempo.open = true; ate.focus(); return erro(d, "O fim do trecho precisa ser depois do começo."); }
      if (i < 0 && R.L.length >= 200) return erro(d, "O pedido chegou ao limite de 200 ajustes.");
      // Se o momento não foi trocado à mão, vai o quadro exato que está pausado atrás desta janela.
      const q = filme && m.value === era ? (agora ? marca(agora) : c) : { t }, n = { v: c.v, n: c.n, t: q.t, ...(q.s >= 0 ? { s: q.s } : {}), ...(q.f ? { q: q.q, f: q.f } : {}), ...(a > 0 ? { a } : {}), ...(k ? { k } : {}), x: y, ...(filme ? {} : { foto: 1 }) }; i < 0 ? R.L.push(n) : (R.L[i] = n); emOrdem(); salva(); d.close(); toast(i < 0 ? "Ajuste guardado. Continue vendo e envie tudo no fim." : "Ajuste atualizado.");
    } }, v ? h("figure", { class: "rv-quadro" }, foto, h("figcaption", {}, h("button", { type: "button", "aria-label": "Voltar 1 segundo", onclick: anda(-1) }, "− 1 s"), hora, h("button", { type: "button", "aria-label": "Avançar 1 segundo", onclick: anda(1) }, "+ 1 s"))) : h("p", { class: "rv-de" }, c.n), tipos, campo("Conte o que você quer", x), tempo, h("div", { class: "rv-pe" }, h("button", { class: "rv-bt", type: "button", onclick: () => d.close() }, "Cancelar"), h("button", { class: "rv-bt p", type: "submit" }, "Guardar ajuste"))), () => { v?.removeEventListener("seeked", chega); aoFechar?.(); });
    if (matchMedia("(pointer:fine)").matches) x.focus(); else d.querySelector(".rv-x").blur();
  }

  async function envia(decisao, d, b) {
    const nome = R.nome.trim(); if (nome.length < 2) return erro(d, "Escreva o seu nome.");
    b.disabled = true; const lento = setTimeout(() => erro(d, "Está demorando mais que o normal. Não feche esta página: seus ajustes continuam guardados."), 9000);
    try {
      if (!navigator.onLine) throw new Error("sem internet");
      const resposta = { decisao, nome: nome.slice(0, 200), itens: decisao === "aprovado" ? [] : R.L, obs: decisao === "aprovado" ? "" : R.obs.trim().slice(0, 5000) };
      if (demo) { const T = banco(); if (T[pt]?.status !== "aberto") throw new Error("fechado"); Object.assign(T[pt], { status: "respondido", resposta, respondido: new Date().toISOString() }); localStorage.setItem(CH, JSON.stringify(T)); }
      else { await fb.updateDoc(ref, { status: "respondido", resposta, respondido: fb.serverTimestamp() }); fetch("/avisos/evento", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipo: "cliente", t: pt }) }).catch(() => {}); }
      p = { ...p, status: "respondido", resposta }; try { localStorage.removeItem(guarda); } catch {} d.close(); pinta(); toast(decisao === "aprovado" ? "Aprovado! Obrigado." : "Pedido enviado!");
    } catch (e) {
      console.error(e); b.disabled = false; const q = await ler().catch(() => null);
      if (q && q.status !== "aberto") { p = q; d.close(); pinta(); return toast("Este pedido já foi enviado por outro aparelho.", true); }
      erro(d, navigator.onLine ? "Não consegui enviar. Seus ajustes continuam guardados." : "Sem internet. Seus ajustes continuam guardados.");
    } finally { clearTimeout(lento); }
  }
  const campoNome = () => { const n = h("input", { maxlength: 200, autocomplete: "name" }); n.value = R.nome; n.addEventListener("input", () => { R.nome = n.value; salva(); }); return campo("Seu nome", n); };
  function aprovar() {
    const b = h("button", { class: "rv-bt p", type: "button", onclick: () => envia("aprovado", d, b) }, "Aprovar"), d = dialogo("Aprovar a entrega?", [h("p", {}, `${p.nomeEmpresa} segue para a entrega final. Depois de aprovar, não dá para pedir alterações por este link.`), R.L.length > 0 && h("p", { class: "rv-alerta" }, `Você tem ${quantos(R.L.length)} sem enviar. Se aprovar, ${R.L.length === 1 ? "ele será descartado" : "eles serão descartados"}.`), campoNome(), h("div", { class: "rv-pe" }, h("button", { class: "rv-bt", type: "button", onclick: () => d.close() }, "Voltar"), b)]);
  }
  const linhas = (L, acoes) => L.map((c, i) => h("li", {}, h("div", {}, h("small", {}, c.n + (c.t >= 0 ? " · " + fmtTime(c.t) + (c.a > 0 ? " até " + fmtTime(c.a) : "") : "") + (c.k ? " · " + c.k : "")), c.x !== c.k && h("p", {}, c.x)), acoes?.(c, i)));
  function revisar(aoFechar) {
    const lista = h("ul", {}), o = h("textarea", { rows: 3, maxlength: 5000, placeholder: "Trilha, textos, algo sobre o conjunto…" }), li = h("input", { type: "checkbox" }), b = h("button", { class: "rv-bt p", type: "button" }, "Enviar pedido"); o.value = R.obs; o.addEventListener("input", () => { R.obs = o.value; salva(); });
    const mostra = () => lista.replaceChildren(...(R.L.length ? linhas(R.L, (c, i) => h("span", {}, h("button", { type: "button", onclick: () => comentario(c, i, !c.foto, mostra) }, "Editar"), h("button", { type: "button", onclick: () => { R.L.splice(i, 1); salva(); mostra(); } }, "Apagar"))) : [h("li", { class: "vazio" }, "Nenhum comentário ainda. Abra o filme, e toque em Pedir ajuste no momento certo.")]));
    b.onclick = () => (R.L.length || R.obs.trim() ? (li.checked ? envia("alterar", d, b) : (li.focus(), erro(d, "Marque a confirmação: depois de enviar, não dá para acrescentar."))) : erro(d, "Marque pelo menos um ajuste.")); mostra();
    const d = dialogo("Seu pedido de alterações", [h("p", { class: "rv-alerta" }, "O pedido é enviado uma única vez. Veja o filme e as fotos até o fim e confira a lista antes de enviar."), lista, campo("Algo mais? (opcional)", o), campoNome(), h("label", { class: "rv-ok" }, li, h("span", {}, "Já vi tudo e este é o meu pedido completo.")), h("div", { class: "rv-pe" }, h("button", { class: "rv-bt", type: "button", onclick: () => d.close() }, "Continuar vendo"), b)], typeof aoFechar === "function" ? aoFechar : null);
  }
  const enviado = () => dialogo("O que você pediu", [h("ul", {}, linhas(Array.isArray(p.resposta?.itens) ? p.resposta.itens : [])), p.resposta?.obs && h("p", {}, p.resposta.obs)]);

  function pinta() {
    fita?.pinta(); if (!barra) return; const r = p.resposta?.decisao, bt = (t, f, c = "") => h("button", { type: "button", class: "rv-bt " + c, onclick: f }, t), diz = (a, b) => h("p", {}, h("b", {}, a), h("small", {}, b));
    barra.replaceChildren(...(!aberto() ? (r === "aprovado" ? [diz("Entrega aprovada", `${p.nomeEmpresa} já foi avisada.`)] : [diz("Pedido enviado", `${p.nomeEmpresa} vai avisar quando a nova versão estiver pronta.`), bt("Ver pedido", enviado)])
      : p.soAprovar ? [diz("Nova versão pronta", `Para mudar mais alguma coisa, fale com ${p.nomeEmpresa}.`), bt("Aprovar", aprovar, "p")]
      : [diz(R.L.length ? quantos(R.L.length) : "Quer mudar algo?", R.L.length ? (R.L.length > 1 ? "Guardados" : "Guardado") + " neste aparelho. Falta enviar." : "Toque em Pedir ajuste enquanto assiste. O envio é um só."), bt("Aprovar", aprovar), bt("Revisar e enviar", revisar, "p")]));
  }
  const comenta = () => aberto() && !p.soAprovar;
  return {
    montar() { barra?.remove(); barra = h("div", { class: "rv-barra", role: "region", "aria-label": "Pedido de alterações" }); document.body.append(barra); document.body.classList.add("com-rv"); pinta(); },
    ver,
    // O botão que acompanha o filme. Enquanto o pedido está aberto, marca o ponto; quando já há ajustes, o envio fica ao lado.
    fita(item, agora, tocar) {
      if (p.soAprovar || p.resposta?.decisao === "aprovado") return null;
      const el = h("div", { class: "rv-fita", onclick: (e) => e.stopPropagation(), ondblclick: (e) => e.stopPropagation() }), pausa = (f) => () => { const tocava = tocar(false); f(() => tocava && aberto() && tocar(true)); };
      const marcar = pausa((volta) => { const t = agora(); comentario({ v: item.id || "", n: item.title || "Filme", t: t > 0 ? Math.floor(t) : -1 }, -1, true, volta, agora); });
      const eu = { pinta() { if (!el.isConnected && el.childNodes.length) return void (fita === eu && (fita = null)); const n = R.L.length;
        el.replaceChildren(...(aberto() ? [h("button", { type: "button", class: "rv-marcar", onclick: marcar }, h("i", { "aria-hidden": "true" }), "Pedir ajuste"), n ? h("button", { type: "button", class: "rv-mandar", onclick: pausa(revisar) }, `Revisar e enviar (${n})`) : h("small", {}, "Viu algo para mudar? Toque na hora.")] : [h("button", { type: "button", class: "rv-mandar", onclick: pausa(() => enviado()) }, "Pedido enviado. Ver lista")])); } };
      fita = eu; eu.pinta(); return el;
    },
    foto: comenta() ? (f) => (comenta() ? comentario({ v: f.k, n: f.nome || "Foto", t: -1 }, -1, false) : toast("O pedido já foi enviado.")) : null,
    sair() { barra?.remove(); barra = null; document.body.classList.remove("com-rv"); document.querySelectorAll("dialog.rv").forEach((d) => d.remove()); },
  };
}
