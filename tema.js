// Aplica o tema antes de a página aparecer. O sistema e a galeria do cliente guardam a escolha separados.
(() => {
  const R = document.documentElement, K = R.dataset.tema || "tema", cor = () => document.querySelector('meta[name="theme-color"]')?.setAttribute("content", R.classList.contains("escuro") ? "#08070b" : "#ffffff");
  let t = ""; try { t = localStorage.getItem(K); } catch {}
  // "auto" segue o aparelho. Sem escolha, claro.
  const M = matchMedia("(prefers-color-scheme:dark)"), ap = () => { R.classList.toggle("escuro", t === "escuro" || (t === "auto" && M.matches)); cor(); }; ap(); M.addEventListener?.("change", ap);
  window.modoTema = (v) => { if (v) { t = v; try { localStorage.setItem(K, v); } catch {} ap(); } return t || "claro"; };
  window.temaEscuro = () => R.classList.contains("escuro");
  window.trocarTema = () => { const e = !R.classList.contains("escuro"); window.modoTema(e ? "escuro" : "claro"); return e; };
  addEventListener("storage", (e) => { if (e.key === K) { t = e.newValue || ""; ap(); } });
})();
