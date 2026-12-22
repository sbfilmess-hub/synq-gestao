// Aplica o tema antes de a página aparecer. O sistema e a galeria do cliente guardam a escolha separados.
(() => {
  const R = document.documentElement, K = R.dataset.tema || "tema", cor = () => document.querySelector('meta[name="theme-color"]')?.setAttribute("content", R.classList.contains("escuro") ? "#08070b" : "#ffffff");
  let t = ""; try { t = localStorage.getItem(K); } catch {}
  R.classList.toggle("escuro", t === "escuro"); cor();
  window.temaEscuro = () => R.classList.contains("escuro");
  window.trocarTema = () => { const e = R.classList.toggle("escuro"); try { localStorage.setItem(K, e ? "escuro" : "claro"); } catch {} cor(); return e; };
  addEventListener("storage", (e) => { if (e.key === K) { R.classList.toggle("escuro", e.newValue === "escuro"); cor(); } });
})();
