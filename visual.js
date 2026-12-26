// Identidade da empresa: cor, letra, fundo, cantos e frases. Um lugar só pinta o contrato, a área do cliente e a galeria.
// O que chega aqui pode vir de um link público: só passa o que está nas listas abaixo, e texto nunca vira código.
export const LETRAS = {
  jost: ["Leve", "Jost", 300, "Jost:wght@300;400", 1.06], krona: ["Marcante", "Krona One", 400, "Krona+One", .8], geist: ["Neutra", "Geist", 600, "Geist:wght@400;500;600", .94],
  cormorant: ["Clássica", "Cormorant Garamond", 500, "Cormorant+Garamond:wght@400;500;600", 1.16], playfair: ["Elegante", "Playfair Display", 400, "Playfair+Display:wght@400;500", 1], marcellus: ["Refinada", "Marcellus", 400, "Marcellus", 1], syne: ["Ousada", "Syne", 600, "Syne:wght@500;600", .94],
};
export const CAPAS = { esquerda: "À esquerda", centro: "No centro", faixa: "Faixa colorida" };
export const PADRAO_V = { cor: "", letra: "", tema: "claro", capa: "esquerda", canto: "redondo", saud: "", frase: "", site: "", insta: "", foto: "" };
const HEX = /^#[0-9a-f]{6}$/i, FOTO = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, corta = (t, n) => (typeof t === "string" ? t.trim().slice(0, n) : "");
export const siteLimpo = (t) => corta(t, 120).replace(/^https?:\/\//i, "").replace(/\/+$/, ""), instaLimpo = (t) => corta(t, 80).replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "");
export function lerVisual(v) {
  v = v && typeof v === "object" ? v : {}; const s = siteLimpo(v.site), i = instaLimpo(v.insta);
  return { cor: HEX.test(v.cor) ? v.cor.toLowerCase() : "", letra: Object.hasOwn(LETRAS, v.letra) ? v.letra : "", tema: v.tema === "escuro" ? "escuro" : "claro", capa: Object.hasOwn(CAPAS, v.capa) ? v.capa : "esquerda", canto: v.canto === "reto" ? "reto" : "redondo", saud: corta(v.saud, 200), frase: corta(v.frase, 120), site: /^[\w-]+(\.[\w-]+)+(\/[\w./-]*)?$/.test(s) ? s : "", insta: /^[\w.]{1,40}$/.test(i) ? i : "", foto: FOTO.test(v.foto || "") && v.foto.length < 130000 ? v.foto : "" };
}
export const mudouVisual = (v) => JSON.stringify(lerVisual(v)) !== JSON.stringify(PADRAO_V);

/* ---------- cor: qualquer tom escolhido continua legível ---------- */
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), hex = (L) => "#" + L.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, "0")).join("");
const luz = (c) => { const [r, g, b] = rgb(c).map((x) => ((x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
export const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mistura = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
const firme = (c, fundo, para, n = 4.6) => { let r = c; for (let k = .06; contraste(r, fundo) < n && k <= 1; k += .06) r = mistura(c, para, k); return r; };
const sobre = (c) => (contraste("#ffffff", c) >= 4.5 ? "#ffffff" : "#15121b");
export function tons(cor) {
  const az = firme(cor, "#ffffff", "#000000"), azE = firme(cor, "#1e1a28", "#ffffff"), pri = contraste(cor, "#ffffff") < 1.25 ? az : cor, priE = contraste(cor, "#121018") < 1.6 ? azE : cor, sombra = (c) => `rgba(${rgb(c)},.2)`;
  return { claro: { pri, pri2: mistura(pri, "#000000", .14), sobre: sobre(pri), az, az2: mistura(az, "#000000", .15), azc: mistura(cor, "#ffffff", .92), azs: sombra(az) }, escuro: { pri: priE, pri2: mistura(priE, "#ffffff", .12), sobre: sobre(priE), az: azE, az2: mistura(azE, "#ffffff", .2), azc: mistura(cor, "#121018", .8), azs: sombra(azE) } };
}

/* ---------- letra ---------- */
let espera = Promise.resolve();
export const letraPronta = () => espera;
export function carregaLetra(k) {
  const L = LETRAS[k]; if (!L) return; const id = "letra-" + k; if (document.getElementById(id)) return;
  const l = Object.assign(document.createElement("link"), { id, rel: "stylesheet", href: `https://fonts.googleapis.com/css2?family=${L[3]}&display=swap` });
  const vez = new Promise((ok) => { l.onload = l.onerror = ok; setTimeout(ok, 5000); }).then(() => document.fonts?.load(`${L[2]} 20px "${L[1]}"`).catch(() => {})); espera = Promise.all([espera, vez]); document.head.append(l);
}

/* ---------- pinta a página do cliente ---------- */
const vars = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(";");
export function vestir(bruto) {
  const v = lerVisual(bruto); let e = document.getElementById("visual"); if (!e) document.head.append(e = Object.assign(document.createElement("style"), { id: "visual" }));
  const L = LETRAS[v.letra], c = []; carregaLetra(v.letra);
  if (v.cor) { const t = tons(v.cor); c.push(`:root:root:root:root{${vars(t.claro)}}@media screen{:root:root:root:root.escuro{${vars(t.escuro)}}}.bt.p,.cliente .btn-gold,.rv-bt.p,.andar .ok i,.cliente .cx-chip.on{color:var(--sobre)!important}`); }
  if (L) c.push(`:root:root:root{--n:"${L[1]}",serif}.meu h1,.agora1 h2,.pub h1,.pub h2,.cliente .cx-titulo,.cliente .cl-cab h2{font-family:var(--n)!important;font-weight:${L[2]}!important;font-variant-numeric:lining-nums;letter-spacing:${["jost", "geist", "syne", "krona"].includes(v.letra) ? "-.02em" : "0"}!important}.meu h1,.cliente .cx-titulo{font-size:calc(clamp(34px,8vw,54px)*${L[4]})!important}`);
  if (v.canto === "reto") c.push(`:root:root:root{--r:0px;--r2:0px}:is(.pub .bt,.meu .bt,.agora1,.acapa,.mcapa,.cx-pilula,.cx-redondo,.cx-play,.cx-card-img,.cx-card-pv,.cx-chip,.btn,.rv-bt,.pub input,.pub textarea,.pub select,dialog,.ctr .facil,.ft-item,.ft-item img,.rv-tipos button,.rv-quadro,.rv-quadro button,.rv-alerta):not(.cx-player *){border-radius:0!important}`);
  e.textContent = c.join("\n"); return v;
}
// O modo do cliente manda, se ele já escolheu. Sem escolha, vale o fundo da empresa.
export function fundo(v, chave) { let t = ""; try { t = chave ? localStorage.getItem(chave) : ""; } catch {} const e = (t || v.tema) === "escuro"; document.documentElement.classList.toggle("escuro", e); document.querySelector('meta[name="theme-color"]')?.setAttribute("content", e ? "#08070b" : "#ffffff"); }

// Logotipo sem fundo: o escuro clareia no fundo preto, e o branco escurece no fundo branco. Com fundo próprio, fica como é.
const lida = (i, lado) => { const c = document.createElement("canvas"); c.width = c.height = lado; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, lado, lado); return x.getImageData(0, 0, lado, lado).data; };
export function logotipo(src, nome, cl = "logo1") {
  if (!FOTO.test(src || "")) return null; const i = Object.assign(document.createElement("img"), { src, alt: nome || "", className: cl });
  const ver = () => { try { const d = lida(i, 24); if (![0, 23 * 4, 24 * 23 * 4].some((p) => d[p + 3] < 20)) return; let s = 0, n = 0, cor = 0; for (let p = 0; p < d.length; p += 4) if (d[p + 3] > 60) { const a = Math.max(d[p], d[p + 1], d[p + 2]), b = Math.min(d[p], d[p + 1], d[p + 2]); s += (a + b) / 2; cor += a - b; n++; } if (!n) return; s /= n; i.classList.add("lgv"); if (s > 205) i.classList.add("lgb"); else if (s < 80 && cor / n < 60) i.classList.add("lgp"); } catch {} };
  i.addEventListener("load", ver); if (i.complete && i.naturalWidth) ver(); return i;
}
// Cor que mais aparece no logotipo, sem contar branco, preto e cinza.
export const corDoLogo = (src) => new Promise((ok) => { const i = new Image(); i.onerror = () => ok(""); i.onload = () => { try { const d = lida(i, 60), B = new Map(); for (let p = 0; p < d.length; p += 4) { const L = [d[p], d[p + 1], d[p + 2]], a = Math.max(...L), b = Math.min(...L); if (d[p + 3] < 160 || a - b < 45 || a < 40) continue; const k = L.map((x) => x >> 5).join(), q = B.get(k) || [0, 0, 0, 0]; L.forEach((x, j) => (q[j] += x)); q[3]++; B.set(k, q); } const m = [...B.values()].sort((a, b) => b[3] - a[3])[0]; ok(m ? hex(m.slice(0, 3).map((x) => x / m[3])) : ""); } catch { ok(""); } }; i.src = src; });

// Estilo do contrato. A folha é sempre branca, em qualquer fundo escolhido.
export function vesteFolha(el, bruto) {
  const v = lerVisual(bruto), L = LETRAS[v.letra]; if (v.cor) { const t = tons(v.cor).claro; for (const [k, x] of [["--rx1", t.az], ["--rxc", t.azc], ["--rxl", mistura(t.az, "#ffffff", .6)], ["--rxf", t.pri], ["--rxs", t.sobre]]) el.style.setProperty(k, x); }
  if (L) { carregaLetra(v.letra); el.style.setProperty("--tit", `"${L[1]}"`); el.style.setProperty("--titp", String(L[2])); el.style.setProperty("--titk", String(+(L[4] / 1.06).toFixed(3))); }
  if (v.capa !== "esquerda") el.classList.add("cp-" + v.capa); if (v.canto === "reto") el.classList.add("cp-reto"); return v;
}
// Site e Instagram da empresa, prontos para o rodapé.
export const contatos = (v) => [v.site && [v.site, "https://" + v.site], v.insta && ["@" + v.insta, "https://www.instagram.com/" + v.insta]].filter(Boolean);
