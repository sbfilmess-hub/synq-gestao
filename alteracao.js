// Pedido de alterações do cliente: comenta no minuto exato do filme ou em uma foto e envia tudo de uma vez.
// Só é carregado quando o link traz o código do pedido (#galeria/pedido). Sem ele, a galeria não muda em nada.
export async function abrirRevisao(pt, { h, toast, fmtTime, fb, demo }) {
  if (!/^[A-Za-z0-9]{24,64}$/.test(pt)) return null;
  const CH = "gestao-demo-publicos", ref = !demo && fb.doc(fb.db, "publicos", pt), banco = () => JSON.parse(localStorage.getItem(CH) || "{}");
  const ler = async () => { if (demo) return banco()[pt]; const s = await fb.getDoc(ref); return s.exists() ? s.data() : null; };
  let p; try { p = await ler(); } catch (e) { if (e?.code === "permission-denied") return null; throw e; }
  const vence = p?.expira?.toDate ? p.expira.toDate() : new Date(p?.expira); if (p?.tipo !== "alteracao" || vence < new Date()) return null;

  const guarda = "pedido-" + pt; let R = { L: [], obs: "", nome: p.cliente || "" }, barra = null;
  try { R = { ...R, ...JSON.parse(localStorage.getItem(guarda)) }; } catch {}
  const salva = () => { try { localStorage.setItem(guarda, JSON.stringify(R)); } catch {} pinta(); };
  const aberto = () => p.status === "aberto", quantos = (n) => `${n} ${n === 1 ? "comentário" : "comentários"}`;
  const seg = (s) => { const v = String(s).trim(); if (!v) return -1; if (!/^\d{1,3}(:[0-5]?\d){0,2}$/.test(v)) return NaN; const n = v.split(":").map(Number); return n.length === 1 ? n[0] * 60 : n.reduce((a, b) => a * 60 + b, 0); };

  function dialogo(tit, k, aoFechar) {
    const d = h("dialog", { class: "rv", "aria-label": tit }, h("header", {}, h("h3", {}, tit), h("button", { class: "rv-x", type: "button", "aria-label": "Fechar", onclick: () => d.close() }, "×")), k);
    d.addEventListener("keydown", (e) => e.stopPropagation());   // Esc e setas aqui não mexem no filme que está atrás
    d.addEventListener("close", () => { d.remove(); aoFechar?.(); }); document.body.append(d); d.showModal(); return d;
  }
  // O aviso comum fica atrás da janela aberta: aqui o erro aparece dentro dela.
  const erro = (d, t) => { d.querySelector(".rv-erro")?.remove(); d.querySelector(".rv-pe").before(h("p", { class: "rv-erro", role: "alert" }, t)); };
  const campo = (nome, el) => h("label", {}, h("span", {}, nome), el);

  // t: segundos no filme, ou -1 quando o comentário não tem momento (foto).
  function comentario(c, i, filme, aoFechar) {
    const x = h("textarea", { rows: 4, maxlength: 1000, required: true, placeholder: "O que você quer mudar?" }), m = filme && h("input", { inputmode: "text", maxlength: 9, placeholder: "0:00", autocomplete: "off" }); x.value = c.x || ""; if (m) m.value = c.t >= 0 ? fmtTime(c.t) : "";
    const d = dialogo(i < 0 ? "Comentar" : "Editar comentário", h("form", { onsubmit: (e) => {
      e.preventDefault(); const t = filme ? seg(m.value) : -1, y = x.value.trim(); if (!y) return x.focus();
      if (Number.isNaN(t)) { m.focus(); return erro(d, "Escreva o momento como 2:15."); }
      if (i < 0 && R.L.length >= 200) return erro(d, "O pedido chegou ao limite de 200 comentários.");
      const n = { v: c.v, n: c.n, t, x: y, ...(filme ? {} : { foto: 1 }) }; i < 0 ? R.L.push(n) : (R.L[i] = n); salva(); d.close(); toast("Comentário guardado. Envie quando terminar.");
    } }, h("p", { class: "rv-de" }, c.n), m && campo("Momento do filme", m), campo("Seu comentário", x), h("div", { class: "rv-pe" }, h("button", { class: "rv-bt", type: "button", onclick: () => d.close() }, "Cancelar"), h("button", { class: "rv-bt p", type: "submit" }, "Guardar"))), aoFechar);
    x.focus();
  }

  async function envia(decisao, d, b) {
    const nome = R.nome.trim(); if (nome.length < 2) return erro(d, "Escreva o seu nome.");
    b.disabled = true;
    try {
      const resposta = { decisao, nome: nome.slice(0, 200), itens: decisao === "aprovado" ? [] : R.L, obs: decisao === "aprovado" ? "" : R.obs.trim().slice(0, 5000) };
      if (demo) { const T = banco(); if (T[pt]?.status !== "aberto") throw new Error("fechado"); Object.assign(T[pt], { status: "respondido", resposta, respondido: new Date().toISOString() }); localStorage.setItem(CH, JSON.stringify(T)); }
      else await fb.updateDoc(ref, { status: "respondido", resposta, respondido: fb.serverTimestamp() });
      p = { ...p, status: "respondido", resposta }; try { localStorage.removeItem(guarda); } catch {} d.close(); pinta(); toast(decisao === "aprovado" ? "Aprovado! Obrigado." : "Pedido enviado!");
    } catch (e) {
      console.error(e); b.disabled = false; const q = await ler().catch(() => null);
      if (q && q.status !== "aberto") { p = q; d.close(); pinta(); return toast("Este pedido já foi enviado por outro aparelho.", true); }
      erro(d, navigator.onLine ? "Não consegui enviar. Seus comentários continuam guardados." : "Sem internet. Seus comentários continuam guardados.");
    }
  }
  const campoNome = () => { const n = h("input", { maxlength: 200, autocomplete: "name" }); n.value = R.nome; n.addEventListener("input", () => { R.nome = n.value; salva(); }); return campo("Seu nome", n); };
  function aprovar() {
    const b = h("button", { class: "rv-bt p", type: "button", onclick: () => envia("aprovado", d, b) }, "Aprovar"), d = dialogo("Aprovar a entrega?", [h("p", {}, `${p.nomeEmpresa} segue para a entrega final. Depois de aprovar, não dá para pedir alterações por este link.`), R.L.length > 0 && h("p", { class: "rv-alerta" }, `Você tem ${quantos(R.L.length)} sem enviar. Se aprovar, ${R.L.length === 1 ? "ele será descartado" : "eles serão descartados"}.`), campoNome(), h("div", { class: "rv-pe" }, h("button", { class: "rv-bt", type: "button", onclick: () => d.close() }, "Voltar"), b)]);
  }
  const linhas = (L, acoes) => L.map((c, i) => h("li", {}, h("div", {}, h("small", {}, c.n + (c.t >= 0 ? " · " + fmtTime(c.t) : "")), h("p", {}, c.x)), acoes?.(c, i)));
  function revisar() {
    const lista = h("ul", {}), o = h("textarea", { rows: 3, maxlength: 5000, placeholder: "Trilha, textos, algo sobre o conjunto…" }), b = h("button", { class: "rv-bt p", type: "button" }, "Enviar pedido"); o.value = R.obs; o.addEventListener("input", () => { R.obs = o.value; salva(); });
    const mostra = () => lista.replaceChildren(...(R.L.length ? linhas(R.L, (c, i) => h("span", {}, h("button", { type: "button", onclick: () => comentario(c, i, !c.foto, mostra) }, "Editar"), h("button", { type: "button", onclick: () => { R.L.splice(i, 1); salva(); mostra(); } }, "Apagar"))) : [h("li", { class: "vazio" }, "Nenhum comentário ainda. Abra o filme, pause no momento certo e toque em Comentar.")]));
    b.onclick = () => (R.L.length || R.obs.trim() ? envia("alterar", d, b) : erro(d, "Escreva pelo menos um comentário.")); mostra();
    const d = dialogo("Seu pedido de alterações", [h("p", { class: "rv-alerta" }, "Confira se está tudo aqui. É um pedido só: depois de enviar, não dá para acrescentar."), lista, campo("Algo mais? (opcional)", o), campoNome(), h("div", { class: "rv-pe" }, h("button", { class: "rv-bt", type: "button", onclick: () => d.close() }, "Continuar vendo"), b)]);
  }
  const enviado = () => dialogo("O que você pediu", [h("ul", {}, linhas(Array.isArray(p.resposta?.itens) ? p.resposta.itens : [])), p.resposta?.obs && h("p", {}, p.resposta.obs)]);

  function pinta() {
    if (!barra) return; const r = p.resposta?.decisao, bt = (t, f, c = "") => h("button", { type: "button", class: "rv-bt " + c, onclick: f }, t), diz = (a, b) => h("p", {}, h("b", {}, a), h("small", {}, b));
    barra.replaceChildren(...(!aberto() ? (r === "aprovado" ? [diz("Entrega aprovada", `${p.nomeEmpresa} já foi avisada.`)] : [diz("Pedido enviado", `${p.nomeEmpresa} vai avisar quando a nova versão estiver pronta.`), bt("Ver pedido", enviado)])
      : p.soAprovar ? [diz("Nova versão pronta", `Para mudar mais alguma coisa, fale com ${p.nomeEmpresa}.`), bt("Aprovar", aprovar, "p")]
      : [diz(R.L.length ? quantos(R.L.length) : "Quer mudar algo?", R.L.length ? "Guardados neste aparelho. Falta enviar." : "Pause o filme no momento e toque em Comentar."), bt("Aprovar", aprovar), bt("Revisar e enviar", revisar, "p")]));
  }
  const comenta = () => aberto() && !p.soAprovar;
  return {
    montar() { barra?.remove(); barra = h("div", { class: "rv-barra", role: "region", "aria-label": "Pedido de alterações" }); document.body.append(barra); document.body.classList.add("com-rv"); pinta(); },
    botao: (item, agora, tocar) => comenta() && h("button", { class: "cx-pilula rv-com", type: "button", title: "Comentar neste momento", onclick: () => { const t = agora(), tocava = tocar(false); comentario({ v: item.id || "", n: item.title || "Filme", t: t > 0 ? Math.floor(t) : -1 }, -1, true, () => tocava && tocar(true)); } }, "Comentar"),
    foto: comenta() ? (f) => (comenta() ? comentario({ v: f.k, n: f.nome || "Foto", t: -1 }, -1, false) : toast("O pedido já foi enviado.")) : null,
    sair() { barra?.remove(); barra = null; document.body.classList.remove("com-rv"); document.querySelectorAll("dialog.rv").forEach((d) => d.remove()); },
  };
}
