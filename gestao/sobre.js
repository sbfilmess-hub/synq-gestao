// Página de venda: tudo se move com a rolagem. Sem este arquivo, ou com movimento reduzido, a página vira um texto comum com as mesmas cenas paradas.
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), suave = (t) => t * t * (3 - 2 * t);

/* ---------- desenhos gerados ---------- */
// Só lembra um QR Code: não leva a lugar nenhum.
const qr = $(".qr"), canto = (x, y) => [[0, 0], [10, 0], [0, 10]].some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
const bloco = (x, y, w, h, d, cor) => { const r = document.createElementNS("http://www.w3.org/2000/svg", "rect"); for (const [k, v] of Object.entries({ x, y, width: w, height: h })) r.setAttribute(k, v); r.style.setProperty("--d", d); if (cor) r.style.fill = cor; qr.append(r); };
for (const [x, y] of [[0, 0], [10, 0], [0, 10]]) { bloco(x, y, 7, 7, .04); bloco(x + 1, y + 1, 5, 5, .04, "#fff"); bloco(x + 2, y + 2, 3, 3, .1); }
for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) if (!canto(x, y) && (x * 7 + y * 11 + x * y * 3) % 5 < 2) bloco(x, y, 1.02, 1.02, (.12 + ((x * 13 + y * 29) % 40) / 90).toFixed(2));
const mes = $(".mes");
for (let i = -2; i <= 30; i++) { const s = document.createElement("span"); s.textContent = i > 0 ? i : ""; s.style.setProperty("--d", ((i + 3) * .012).toFixed(3)); if (i === 11) s.className = "dia"; mes.append(s); }

/* ---------- movimento ---------- */
const querMenos = matchMedia("(prefers-reduced-motion:reduce)");
const hist = $(".historia"), palco = $(".palco"), folha = $(".folha"), cenas = $$(".cena"), marcas = $$(".marcas button"), telas = $$(".tela"), itens = $$(".item"), zero = $(".preco"), fecho = $(".fecho");
const N = cenas.length, TROCA = .2;
let assento = null, formas = [], q = 0, alvo = 0, rodando = false;
const medir = () => {
  const base = $(".cenas").getBoundingClientRect(), caixa = cenas[0].querySelector(".caixa"), c = caixa.getBoundingClientRect();
  Object.assign(folha.style, { left: c.left - base.left + "px", top: c.top - base.top + "px", width: c.width + "px", height: c.height + "px" });
  formas = cenas.map((s) => { const v = s.querySelector(".vis"); return [v.offsetTop, c.width - v.offsetLeft - v.offsetWidth, c.height - v.offsetTop - v.offsetHeight, v.offsetLeft, parseFloat(getComputedStyle(v).borderTopLeftRadius)]; });
};
const desenhar = () => {
  const i = Math.min(N - 1, Math.floor(q)), t = q - i, m = i < N - 1 ? suave(lim((t - 1 + TROCA) / TROCA)) : 0;
  const a = formas[i], b = formas[Math.min(N - 1, i + 1)], f = a.map((v, k) => v + (b[k] - v) * m);
  folha.style.clipPath = `inset(${f[0]}px ${f[1]}px ${f[2]}px ${f[3]}px round ${f[4]}px)`;
  cenas.forEach((s, j) => {
    const o = j === i ? lim(1 - m * 2) : j === i + 1 ? lim(m * 2 - 1) : 0;
    s.style.setProperty("--o", o); s.style.setProperty("--y", j === i ? -m : 1 - m);
    s.style.setProperty("--t", j < i ? 1 : j > i + 1 ? 0 : j > i ? m * .3 : lim((i ? .3 : 0) + t / .72 * (i ? .7 : 1)));
    marcas[j].style.setProperty("--m", lim(q - j));
    j === i ? marcas[j].setAttribute("aria-current", "step") : marcas[j].removeAttribute("aria-current");
  });
};
const ler = () => {
  const vh = innerHeight, r = hist.getBoundingClientRect();
  alvo = lim(-r.top / (r.height - vh)) * N;
  palco.style.setProperty("--e", lim(1 - r.top / vh));
  const pos = telas.map((e) => e.getBoundingClientRect());
  telas.forEach((e, k) => { const p = pos[k + 1]; e.style.setProperty("--s", p ? lim(1 - (p.top - pos[k].top) / pos[k].height) : 0); e.style.setProperty("--g", lim((pos[k].top - vh * .35) / (vh * .65))); });
  itens.forEach((e) => e.style.setProperty("--v", suave(lim((vh * .98 - e.getBoundingClientRect().top) / (vh * .36)))));
  zero.style.setProperty("--z", suave(lim((vh * .92 - zero.getBoundingClientRect().top) / (vh * .62))));
  const g = fecho.getBoundingClientRect(); fecho.style.setProperty("--e", lim((vh - g.top) / Math.min(g.height, vh) * 1.25));
};
// A história persegue a rolagem com um leve atraso: a roda do mouse anda aos saltos, o desenho não.
let antes = 0, parou;
// Se a rolagem parar no meio de uma troca, a cena mais próxima termina de entrar. A página em si não sai do lugar.
const assentar = () => { const i = Math.floor(alvo), t = alvo - i; if (querMenos.matches || i >= N - 1 || t <= 1 - TROCA) return; assento = t > 1 - TROCA / 2 ? i + 1 : i + 1 - TROCA; acordar(); };
const quadro = (agora) => {
  ler(); if (assento !== null) alvo = assento; const dt = Math.min(50, agora - antes || 16); antes = agora;
  q += (alvo - q) * (1 - Math.exp(-dt / 90)); if (Math.abs(alvo - q) < .001) q = alvo;
  desenhar(); if (q !== alvo) requestAnimationFrame(quadro); else { rodando = false; antes = 0; }
};
const acordar = () => { if (!rodando && !querMenos.matches) { rodando = true; requestAnimationFrame(quadro); } };
const ligar = () => {
  document.documentElement.classList.toggle("anima", !querMenos.matches);
  if (querMenos.matches) { for (const e of [palco, fecho, zero, ...cenas, ...telas, ...itens]) e.removeAttribute("style"); return; }
  medir(); ler(); q = alvo; desenhar();
};
marcas.forEach((b, i) => b.addEventListener("click", () => { const r = hist.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * (i + .62) / N, behavior: "smooth" }); }));
addEventListener("scroll", () => { assento = null; clearTimeout(parou); parou = setTimeout(assentar, 160); acordar(); }, { passive: true }); addEventListener("resize", ligar); querMenos.addEventListener("change", ligar); document.fonts?.ready.then(ligar);
ligar();
