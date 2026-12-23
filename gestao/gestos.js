// Gestos do celular: arrastar para a direita abre o menu, para a esquerda fecha, e puxar uma janela para baixo pelo título fecha.
// No iPhone, arrastar a partir da borda é o "voltar" do próprio aparelho e tirava a pessoa do sistema. Aqui a borda passa a ser do menu.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), BORDA = 28;
const estreito = () => matchMedia("(max-width:760px)").matches, $ = (s) => document.querySelector(s);
// O que está sob o dedo ainda rola para trás na horizontal (quadro, tabela, abas)? Então o gesto é dele.
const rolaLado = (e) => { for (; e && e !== document.body; e = e.parentElement) if (e.scrollLeft > 0 && e.scrollWidth > e.clientWidth && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false; };
const rolador = (e) => { for (; e && e !== document.body; e = e.parentElement) if (e.scrollHeight > e.clientHeight && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return document.scrollingElement; };
const TOQUE = "a,button,summary,label,input,select,textarea,[role=button],[role=option]";

export function ligarGestos({ gaveta, ocupado }) {
  let g = null; const lado = () => $(".lado"), pano = () => $(".pano");
  const poe = (p) => { const l = lado(), v = pano(); l.style.transition = v.style.transition = "none"; l.style.visibility = v.style.visibility = "visible"; l.style.transform = `translateX(${(p - 1) * 100}%)`; v.style.opacity = p; g.p = p; };
  const solta = (abre) => { const l = lado(), v = pano(); if (!l) return; getComputedStyle(l).transform; for (const e of [l, v]) e.style.transition = e.style.visibility = e.style.transform = e.style.opacity = ""; gaveta(abre); };
  const volta = (d) => { d.style.transition = "translate .2s ease-out"; d.style.translate = ""; setTimeout(() => (d.style.transition = ""), 220); };
  addEventListener("touchstart", (e) => {
    if (g?.modo) fim(null); g = null; if (e.touches.length > 1 || ocupado()) return;
    const t = e.touches[0], a = e.target, casca = $(".casca"), d = a.closest("dialog"), borda = IOS && t.clientX < BORDA && !a.closest("canvas,input[type=range]"), aberto = !!casca?.classList.contains("aberto");
    if (borda && e.cancelable) e.preventDefault();   // sem isto o iPhone volta para a página anterior
    g = { x: t.clientX, y: t.clientY, uy: t.clientY, t0: e.timeStamp, a, d, borda, aberto, H: [[e.timeStamp, t.clientX, t.clientY]],
      abre: !!casca && estreito() && !d && !aberto && casca.contains(a) && !a.closest("canvas,input[type=range]") && (t.clientX < BORDA || !rolaLado(a)),
      folha: !!d && estreito() && !d.classList.contains("previa") && d.scrollTop <= 0 && a.closest("header")?.parentElement === d };
  }, { passive: false });
  addEventListener("touchmove", (e) => {
    if (!g) return; const t = e.touches[0], x = t.clientX - g.x, y = t.clientY - g.y, X = Math.abs(x), Y = Math.abs(y);
    if (!g.modo) { if (Math.max(X, Y) < 8) return; g.modo = X > Y * 1.2 ? (g.aberto && x < 0 && estreito() ? "fecha" : g.abre && x > 0 ? "abre" : "nada") : g.folha && y > 0 ? "folha" : g.borda ? "rola" : "nada"; if (g.modo === "rola") g.r = rolador(g.a); }
    if (g.modo === "nada") return; if (e.cancelable) e.preventDefault(); else if (g.modo !== "rola") return fim(null);   // a página já começou a rolar
    g.H.push([e.timeStamp, t.clientX, t.clientY]); if (g.H.length > 6) g.H.shift();
    if (g.modo === "rola") { g.r.scrollTop -= t.clientY - g.uy; g.uy = t.clientY; }
    else if (g.modo === "folha") { g.d.style.transition = "none"; g.d.style.translate = `0 ${Math.max(0, y)}px`; }
    else poe(Math.min(1, Math.max(0, (g.modo === "fecha" ? 1 : 0) + x / lado().offsetWidth)));
  }, { passive: false });
  // e nulo: o aparelho interrompeu o gesto. Tudo volta para onde estava.
  function fim(e) {
    const q = g; if (!q) return; const t = e?.changedTouches[0], u = q.H[0], dt = e ? Math.max(1, e.timeStamp - u[0]) : 1, vx = t ? (t.clientX - u[1]) / dt : 0, vy = t ? (t.clientY - u[2]) / dt : 0;
    if (q.modo === "abre" || q.modo === "fecha") solta(!e ? q.aberto : Math.abs(vx) > .35 ? vx > 0 : q.p > .5);
    else if (q.modo === "folha") { if (e && (t.clientY - q.y > 120 || vy > .6)) { q.d.sair ? q.d.sair() : q.d.dispatchEvent(new Event("cancel", { cancelable: true })) && q.d.close(); } if (q.d.isConnected && !q.d.classList.contains("sai")) volta(q.d); }
    else if (!q.modo && q.borda && e && e.timeStamp - q.t0 < 600) { const c = q.a.closest(TOQUE) || q.a; if (c.matches("input,textarea,select")) c.focus(); c.click(); }   // toque simples na borda continua valendo
    g = null;
  }
  addEventListener("touchend", (e) => { if (!e.touches.length) fim(e); }); addEventListener("touchcancel", () => fim(null));
  // Aplicativo na tela principal do iPhone: se ainda assim o aparelho voltar tudo, a pessoa continua dentro do sistema.
  if (IOS && navigator.standalone) { const guarda = () => history.pushState({ synq: "dentro" }, ""); if (!history.state?.synq) { history.replaceState({ synq: "base" }, ""); guarda(); } addEventListener("popstate", () => history.state?.synq === "base" && guarda()); }
  // Botão ou gesto de voltar do Android com o menu aberto: fecha o menu em vez de sair.
  let vigia = null; return (abre) => { if (!window.CloseWatcher) return; if (!abre) { const v = vigia; vigia = null; v?.destroy(); } else if (!vigia) { vigia = new CloseWatcher(); vigia.onclose = () => { vigia = null; gaveta(false); }; } };
}
