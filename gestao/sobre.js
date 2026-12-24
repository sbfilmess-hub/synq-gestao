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
// Onde cada recado começa: fração da janela (centro do papel) e giro. Larga e estreita.
const SOLTOS = [[.2, .5, -5, .38, .43], [.78, .47, 4, .6, .51], [.47, .6, -2, .46, .59], [.24, .74, 3, .56, .67], [.76, .7, -6, .44, .75], [.52, .87, 2, .56, .83]];
telasFoco(); function telasFoco() { for (const t of document.querySelectorAll(".tela")) t.style.setProperty("--foco", t.dataset.foco); }
const querMenos = matchMedia("(prefers-reduced-motion:reduce)");
const hist = $(".historia"), palco = $(".palco"), folha = $(".folha"), cenas = $$(".cena"), marcas = $$(".marcas button"), telas = $$(".tela"), itens = $$(".item"), zero = $(".preco"), fecho = $(".fecho"), janelaI = $(".janela"), sala = $(".sala"), bag = $(".bagunca"), mesa = $(".mesa"), papeis = $$(".linhas li"), passagens = $$(".passagens li"), ecras = $$(".ecra"), frase = $(".manifesto p");
const fita = $(".fita");
const N = cenas.length, TROCA = .2;
frase.replaceChildren(...frase.textContent.split(" ").flatMap((w) => { const s = document.createElement("span"); s.textContent = w; return [s, " "]; })); const palavras = [...frase.children];
let assento = null, formas = [], q = 0, alvo = 0, rodando = false;
const medir = () => {
  const base = $(".cenas").getBoundingClientRect(), caixa = cenas[0].querySelector(".caixa"), c = caixa.getBoundingClientRect();
  Object.assign(folha.style, { left: c.left - base.left + "px", top: c.top - base.top + "px", width: c.width + "px", height: c.height + "px" });
  const m = mesa.getBoundingClientRect(), estreita = innerWidth <= 800;
  papeis.forEach((li, i) => { const c = li.querySelector(".q"), b = li.getBoundingClientRect(), [fx, fy, g, ex, ey] = SOLTOS[i], w = c.offsetWidth; let x = (estreita ? ex : fx) * m.width - w / 2; x = Math.min(m.width - w - 10, Math.max(10, x)); c.style.setProperty("--x", x - (b.left - m.left) + "px"); c.style.setProperty("--y", (estreita ? ey : fy) * m.height - (b.top - m.top + b.height / 2) + "px"); c.style.setProperty("--g", (estreita ? g * .5 : g) + "deg"); });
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
// O celular mostra a resposta da pergunta que está sendo lida. Vale também sem animação.
const acompanhar = () => {
  let vez = 0; const linha = innerHeight * (innerWidth <= 800 ? .82 : .55); passagens.forEach((e, k) => { if (e.getBoundingClientRect().top < linha) vez = k; });
  if (!passagens[vez].classList.contains("vez")) [passagens, ecras].forEach((L) => L.forEach((e, k) => e.classList.toggle("vez", k === vez)));
};
const ler = () => {
  const vh = innerHeight, r = hist.getBoundingClientRect();
  alvo = lim(-r.top / (r.height - vh)) * N;
  palco.style.setProperty("--e", lim(1 - r.top / vh));
  const pos = telas.map((e) => e.getBoundingClientRect());
  telas.forEach((e, k) => { const p = pos[k + 1]; e.style.setProperty("--s", p ? lim(1 - (p.top - pos[k].top) / pos[k].height) : 0); e.style.setProperty("--g", lim((pos[k].top - vh * .35) / (vh * .65))); });
  itens.forEach((e) => e.style.setProperty("--v", suave(lim((vh * .98 - e.getBoundingClientRect().top) / (vh * .36)))));
  zero.style.setProperty("--z", suave(lim((vh * .92 - zero.getBoundingClientRect().top) / (vh * .62))));
  telas.forEach((e, k) => e.style.setProperty("--f", suave(lim((vh * .42 - pos[k].top) / (vh * .5) + .25)).toFixed(3)));
  janelaI.style.setProperty("--c", suave(lim(scrollY / (vh * .55))).toFixed(4));
  const bb = bag.getBoundingClientRect(), t = lim(-bb.top / (bb.height - vh)), depois = suave(lim((t - .3) / .2));
  mesa.style.setProperty("--a", suave(1 - lim((t - .2) / .13)).toFixed(3)); mesa.style.setProperty("--b", depois.toFixed(3));
  papeis.forEach((li, i) => { const p = suave(lim((t - .2 - i * .055) / .26)); li.style.setProperty("--p", p.toFixed(4)); li.style.setProperty("--r", lim((p - .78) / .22).toFixed(3)); });
  acompanhar();
  const fr = frase.getBoundingClientRect(), lido = lim((vh * .86 - fr.top) / (fr.height + vh * .34)) * (palavras.length + 5); palavras.forEach((e, k) => e.style.setProperty("--o", lim(.2 + (lido - k) / 5, .2).toFixed(2)));
  const ft = fita.getBoundingClientRect(); fita.style.setProperty("--m", lim((vh - ft.top) / (vh + ft.height)).toFixed(4));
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
  if (querMenos.matches) { for (const e of [palco, fecho, zero, janelaI, mesa, ...palavras, ...papeis, ...cenas, ...telas, ...itens]) e.removeAttribute("style"); return; }
  telasFoco(); medir(); ler(); q = alvo; desenhar();
};
marcas.forEach((b, i) => b.addEventListener("click", () => { const r = hist.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * (i + .62) / N, behavior: "smooth" }); }));
addEventListener("scroll", () => { if (querMenos.matches) return acompanhar(); assento = null; clearTimeout(parou); parou = setTimeout(assentar, 160); acordar(); }, { passive: true }); addEventListener("resize", ligar); querMenos.addEventListener("change", ligar); document.fonts?.ready.then(ligar);
ligar();

/* ---------- galeria de fotos: escolher de verdade ---------- */
const conta = $(".conta"), coracoes = $$(".ft button");
coracoes.forEach((b) => b.addEventListener("click", () => {
  const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on);
  const n = coracoes.filter((x) => x.getAttribute("aria-pressed") === "true").length; conta.firstElementChild.textContent = n; conta.lastElementChild.textContent = n === 1 ? "escolhida" : "escolhidas";
  if (querMenos.matches) return;
  if (on) b.firstElementChild.animate([{ transform: "scale(.7)" }, { transform: "scale(1.28)", offset: .45 }, { transform: "scale(1)" }], { duration: 340, easing: "cubic-bezier(.2,.8,.2,1)" });
  conta.firstElementChild.animate([{ transform: `translateY(${on ? 9 : -9}px)`, opacity: .2 }, { transform: "none", opacity: 1 }], { duration: 200, easing: "cubic-bezier(.23,1,.32,1)" });
}));

/* ---------- galeria de filmes: só baixa o vídeo quando a pessoa chega nele ---------- */
const video = $(".sala video"), caps = $$(".cap"), pausa = $(".pausa");
let naTela = false, quer = !querMenos.matches && !navigator.connection?.saveData;
const situar = () => { sala.classList.toggle("parado", !quer); pausa.setAttribute("aria-label", quer ? "Pausar o filme" : "Tocar o filme"); if (naTela && quer) { if (!video.src) video.src = video.dataset.src; video.play().catch(() => {}); } else video.pause(); };
const passar = (b) => {
  if (b.hasAttribute("aria-current") && video.src) { quer = video.paused; return situar(); }
  caps.forEach((x) => { x.removeAttribute("aria-current"); x.style.removeProperty("--m"); }); b.setAttribute("aria-current", "true"); video.classList.add("troca");
  setTimeout(() => { video.style.setProperty("--foco", b.dataset.foco); video.poster = `img/casal/${b.dataset.f}.jpg?v=37`; video.src = `img/casal/${b.dataset.f}.mp4?v=37`; video.classList.remove("troca"); situar(); }, querMenos.matches ? 0 : 280);
};
caps.forEach((b) => b.addEventListener("click", () => { if (!b.hasAttribute("aria-current")) quer = true; passar(b); }));
pausa.addEventListener("click", () => { quer = !quer; situar(); });
video.addEventListener("timeupdate", () => $(".cap[aria-current]").style.setProperty("--m", video.duration ? (video.currentTime / video.duration).toFixed(3) : 0));
video.addEventListener("ended", () => passar(caps[(caps.findIndex((x) => x.hasAttribute("aria-current")) + 1) % caps.length]));
new IntersectionObserver(([e]) => { naTela = e.isIntersecting; situar(); }, { threshold: .15 }).observe($(".tela-f"));

/* ---------- menu que recolhe ao descer e volta ao subir ---------- */
const topo = $(".topo"); let yA = scrollY;
addEventListener("scroll", () => { const y = scrollY; topo.classList.toggle("solto", y > 80); if (Math.abs(y - yA) > 6) { topo.classList.toggle("some", y > yA && y > 260 && !topo.contains(document.activeElement)); yA = y; } }, { passive: true });
topo.addEventListener("focusin", () => topo.classList.remove("some"));

/* ---------- luz que acompanha o mouse nos cartões ---------- */
addEventListener("pointermove", (e) => { const c = e.target.closest?.(".pc,.caixa-p,.liga>div"); if (!c || e.pointerType === "touch") return; const b = c.getBoundingClientRect(); c.style.setProperty("--mx", e.clientX - b.left + "px"); c.style.setProperty("--my", e.clientY - b.top + "px"); }, { passive: true });

/* ---------- partes que acordam uma vez, quando aparecem ---------- */
const olho = new IntersectionObserver((L) => L.forEach((e) => { e.target.classList.toggle("perto", e.isIntersecting); if (e.isIntersecting) e.target.classList.add("viu"); }), { threshold: .3 });
$$(".pc,.liga,.moldura,.caixa-p,.letreiro").forEach((e) => olho.observe(e));

/* ---------- pedir por escrito: mostra o que o sistema faz, sem salvar nada ---------- */
const PEDIDOS = [["Reunião com Ana", [["Dia", "Sexta-feira"], ["Horário", "15:00"]], "Na agenda"], ["Três gastos", [["Uber", "R$ 50,00"], ["Almoço", "R$ 120,00"], ["Gasolina", "R$ 300,00"]], "Nas finanças"], ["Cliente novo: Ana Souza", [["Trabalho", "Casamento"], ["Data", "12/09"]], "Cadastrada"]];
const papo = $(".caixa-p"), eu = $(".eu"), ele = $(".ele"), ideias = $$(".ideias button"); let digita, comecou = false;
const pedir = (i, anda = !querMenos.matches) => {
  clearInterval(digita); const [t, L, f] = PEDIDOS[i], frase = ideias[i].textContent; ideias.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); ele.className = "ele";
  ele.querySelector("b").textContent = t; ele.querySelector("dl").replaceChildren(...L.map(([a, b]) => { const d = document.createElement("div"), x = document.createElement("dt"), y = document.createElement("dd"); x.textContent = a; y.textContent = b; d.append(x, y); return d; })); ele.querySelector(".feito span").textContent = f;
  const fim = () => { eu.classList.remove("digita"); ele.classList.add("veio"); };
  if (!anda) { eu.textContent = frase; return fim(); }
  let n = 0; eu.textContent = ""; eu.classList.add("digita"); digita = setInterval(() => { eu.textContent = frase.slice(0, ++n); if (n >= frase.length) { clearInterval(digita); digita = setTimeout(fim, 380); } }, 26);
};
ideias.forEach((b, i) => b.addEventListener("click", () => { comecou = true; pedir(i); }));
$(".conf").addEventListener("click", () => { ele.classList.add("ok"); $(".desf").focus({ preventScroll: true }); }); $(".desf").addEventListener("click", () => { ele.classList.remove("ok"); $(".conf").focus({ preventScroll: true }); });
pedir(0, false); new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); if (!comecou) pedir(0); }, { threshold: .45 }).observe(papo);
