// Transcrição: lê o áudio aos pedaços, transcreve no próprio computador, separa as vozes e guarda só o texto. O vídeo nunca sai daqui.
import { h, falas, novoId } from "./nucleo.js?v=37";
export const lib = () => import("../vendor/mediabunny-1.66.8.js");
export const ACEITA = "video/*,audio/*,.mp4,.mov,.mkv,.webm,.m4v,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.ts,.mts";
export const CORES_V = ["#7c3aed", "#2b7bd6", "#c8463c", "#12937f", "#c77f0a", "#b04a78", "#4d6b8a", "#6b8e23"];
export const CORES_G = [["Amarelo", "#f7d154"], ["Verde", "#8fd694"], ["Azul", "#8ec5f5"], ["Rosa", "#f3a6c8"]];
const R = 16000, FALA14 = ["pt", "en", "es", "fr", "it", "de", "nl", "pl", "el", "zh", "ja", "ko", "vi", "ar"];
export const mmss = (s, cheio) => { s = Math.max(0, s); const H = Math.floor(s / 3600), M = Math.floor(s % 3600 / 60), S = Math.floor(s % 60), z = (n) => String(n).padStart(2, "0"); return H || cheio ? `${H}:${z(M)}:${z(S)}` : `${M}:${z(S)}`; };
export const duraTxt = (s) => (s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min`);
const erro = (m, code) => Object.assign(new Error(m), { code });

/* ---------- trabalhador ---------- */
let W = null, espera = new Map(), nId = 0, aoBaixar = null;
function motor() {
  if (W) return W; W = new Worker(new URL("./escuta-motor.js?v=37", import.meta.url), { type: "module" });
  W.onmessage = ({ data: x }) => { if (x.tipo === "baixa") return aoBaixar?.(x.feito, x.total); if (x.tipo === "pronto") return aoBaixar?.(1, 1); const e = espera.get(x.n); if (!e) return; espera.delete(x.n); x.tipo === "erro" ? e.no(x.erro === "placa" ? erro("Este computador não tem a placa de vídeo que este modo pede. Escolha “Equilibrada” ou “Rápida”.", "placa") : x.erro === "rede" ? erro("Não consegui baixar o modelo de voz. Confira a internet e tente de novo.", "rede") : erro("O computador não conseguiu transcrever. Feche outros programas e tente um modo mais leve. (" + x.erro.slice(0, 80) + ")", "motor")) : e.ok(x); };
  W.onerror = () => { const L = [...espera.values()]; desligar(); L.forEach((e) => e.no(erro("O navegador não abriu o modelo de voz. Atualize o Chrome ou o Edge.", "motor"))); }; return W;
}
export function desligar() { W?.terminate(); W = null; for (const e of espera.values()) e.no(new DOMException("", "AbortError")); espera = new Map(); }
const pede = (m, passa = []) => new Promise((ok, no) => { const n = ++nId; espera.set(n, { ok, no }); motor().postMessage({ ...m, n }, passa); });
export const acharPessoas = async (img) => { const r = await pede({ tipo: "pessoas", px: img.data, w: img.width, h: img.height }); return r.L; };
export const temPlaca = async () => { try { return !!(await navigator.gpu?.requestAdapter()); } catch { return false; } };

/* ---------- leitura do arquivo ---------- */
export async function abrirMidia(arq) {
  const m = await lib(), input = new m.Input({ source: new m.BlobSource(arq), formats: m.ALL_FORMATS });
  let a, v; try { [a, v] = [await input.getPrimaryAudioTrack(), await input.getPrimaryVideoTrack()]; } catch { input.dispose?.(); throw erro("Não consigo ler este arquivo. Use MP4, MOV, MKV, WEBM, MP3, WAV, M4A, AAC, OGG ou FLAC.", "formato"); }
  const dur = await input.computeDuration(); return { m, input, a, v, dur, w: v ? await v.getDisplayWidth() : 0, h: v ? await v.getDisplayHeight() : 0, fps: v ? (await v.computePacketStats(90).catch(() => 0))?.averagePacketRate || 30 : 0, fecha: () => input.dispose?.() };
}
// Pedaços de 60 s em 16 kHz mono, um por vez: um filme de três horas não enche a memória.
async function* mono(M, de, ate, sinal) {
  const s = new M.m.AudioBufferSink(M.a), P = 60;
  for (let t = de; t < ate; t += P) {
    // Junta na taxa original e converte de uma vez: converter bloco a bloco suja o som e faz o modelo errar palavras.
    sinal?.throwIfAborted(); const fim = Math.min(ate, t + P), n = Math.max(1, Math.round((fim - t) * R)), oc = new OfflineAudioContext(1, n, R); let j = null, r = 0;
    for await (const { buffer, timestamp } of s.buffers(t, fim)) { if (!j) { r = buffer.sampleRate; j = new AudioBuffer({ length: Math.ceil((fim - t) * r) + 1, numberOfChannels: 1, sampleRate: r }); } if (buffer.sampleRate !== r) continue; const d = j.getChannelData(0), o = Math.round((timestamp - t) * r), q = buffer.numberOfChannels; for (let c = 0; c < q; c++) { const e = buffer.getChannelData(c); for (let i = Math.max(0, -o); i < e.length && o + i < d.length; i++) d[o + i] += e[i] / q; } }
    if (j) { const f = oc.createBufferSource(); f.buffer = j; f.connect(oc.destination); f.start(); }
    yield (await oc.startRendering()).getChannelData(0);
  }
}
const forca = (b, a, z) => { let s = 0; for (let i = a; i < z; i++) s += b[i] * b[i]; return Math.sqrt(s / Math.max(1, z - a)); };
// Corta no ponto mais quieto entre 16 e 28 segundos, para nunca partir uma palavra.
function corte(b) { if (b.length <= 28 * R) return b.length; let m = 9, p = 28 * R; for (let i = 16 * R; i < 27.6 * R; i += R * .05) { const f = forca(b, i, i + R * .3); if (f < m) { m = f; p = i + R * .15; } } return Math.round(p); }
const INVENTA = /^(legendas? (pela|por)|amara\.org|obrigad[oa] por assistir|inscreva-se no canal|transcri[çc][ãa]o (e legendas )?por|www\.)/i;
function limpar(P, base) {
  const L = []; for (const [t, a, b] of P) { const x = t.trim(); if (!x) continue; const u = L.at(-1); if (/^[-,.!?;:%)”"]/.test(x) && !/^\s/.test(t) && u) { u.t += x; u.b = base + (b ?? a); continue; } if (x === "-" || a == null) continue; L.push({ t: x, a: base + a, b: base + Math.max(b ?? a, a + .06) }); }
  for (let i = 6; i < L.length; i++) { const k = L[i].t.toLowerCase(); if ([1, 2, 3, 4, 5].every((j) => L[i - j].t.toLowerCase() === k)) L.splice(i--, 1); }   // repetição presa
  return INVENTA.test(L.map((x) => x.t).join(" ")) ? [] : L;
}
// "um" entre vírgulas é hesitação, não artigo.
const hesita = (P) => { P.forEach((p, i) => { if (/^um[,.…]+$/i.test(p.t) && (!i || /[,.…?!]$/.test(P[i - 1].t))) p.t = p.t.replace(/^um/i, (x) => (x[0] === "U" ? "Hum" : "hum")); }); return P; };
// Nomes que a empresa informou: quem soa igual passa a ser escrito como ela escreveu (Thiago, Tiago; Rafaela, Raphaela).
const som = (t) => t.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "").replace(/ph/g, "f").replace(/ch|sh/g, "x").replace(/h/g, "").replace(/y/g, "i").replace(/w/g, "v").replace(/ck|qu|k|q/g, "c").replace(/z/g, "s").replace(/n(?=$|[pb])/g, "m").replace(/(.)\1+/g, "$1").replace(/e$/, "i");
export function comNomes(P, nomes) {
  const N = new Map(String(nomes || "").split(/[,;\s]+/).filter((n) => n.length > 2 && /^\p{Lu}/u.test(n)).map((n) => [som(n), n])); if (!N.size) return P;
  for (const p of P) { const m = p.t.match(/^(\P{L}*)(\p{Lu}[\p{L}'’]+)(\P{L}*)$/u), n = m && N.get(som(m[2])); if (n) p.t = m[1] + n + m[3]; } return P;
}
/* Devolve o corpo da transcrição. ao({ fase, p, texto }) mostra o andamento. */
export async function transcrever(arq, { modelo = "melhor", idioma = "pt", de = 0, ate = 0, vozes = 0, nomes = "", ao = () => {}, sinal } = {}) {
  const M = await abrirMidia(arq); if (!M.a) { M.fecha(); throw erro("Este vídeo não tem áudio.", "formato"); }
  if (!await M.a.canDecode()) { M.fecha(); throw erro("O navegador não abre o áudio deste arquivo. Exporte em MP4 ou WAV e tente de novo.", "formato"); }
  if (modelo === "melhor" && idioma !== "auto" && !FALA14.includes(idioma)) modelo = "outras";
  const fimT = ate > de ? Math.min(ate, M.dur) : M.dur, total = fimT - de, pico = [], larg = Math.max(.05, M.dur / 900), F = []; let W1 = [], buf = new Float32Array(0), base = de; const parar = () => desligar(); sinal?.addEventListener("abort", parar, { once: true });
  aoBaixar = (f, t) => ao(t > 1 && f < t ? { fase: "baixa", p: f / t, mb: t / 1e6 } : { fase: "ouve", p: 0 }); let trava = null; try { trava = await navigator.wakeLock?.request("screen"); } catch {}
  const pedaco = async (n) => {
    const b = buf.slice(0, n), b0 = base; buf = buf.slice(n); base += n / R; if (forca(b, 0, b.length) < .0016) return;
    const r = await pede({ tipo: "ouvir", modelo, idioma: idioma === "auto" ? "" : idioma, audio: b }); aoBaixar = null; const P = comNomes(hesita(limpar(r.palavras, b0)), nomes); if (!P.length) return;
    const g = frases(P); for (const f of g) { const ini = Math.max(0, Math.round((P[f[0]].a - b0) * R)), z = Math.min(b.length, Math.round((P[f[1] - 1].b - b0) * R)), n0 = z - ini, usa = n0 > 5 * R ? [ini + Math.round((n0 - 5 * R) / 2), ini + Math.round((n0 + 5 * R) / 2)] : [ini, z]; F.push({ i: W1.length + f[0], f: W1.length + f[1], s: n0 / R, pcm: n0 > .7 * R ? b.slice(...usa) : null }); }
    W1 = W1.concat(P);
  };
  try {
    ao({ fase: "abre", p: 0 });
    for await (const x of mono(M, de, fimT, sinal)) {
      const passo = Math.round(larg * R); for (let i = 0; i < x.length; i += passo) { let m = 0; for (let j = i; j < Math.min(x.length, i + passo); j += 7) m = Math.max(m, Math.abs(x[j])); pico.push(Math.round(Math.min(1, m) * 99)); }
      const y = new Float32Array(buf.length + x.length); y.set(buf); y.set(x, buf.length); buf = y;
      while (buf.length > 28 * R) { await pedaco(corte(buf)); sinal?.throwIfAborted(); ao({ fase: "ouve", p: (base - de) / total, texto: W1.slice(-14).map((w) => w.t).join(" ") }); }
    }
    if (buf.length > R * .3) await pedaco(buf.length); if (!W1.length) throw erro("Não encontrei fala neste arquivo.", "vazio");
    let k = 0; const comV = F.filter((f) => f.pcm); for (const f of comV) { sinal?.throwIfAborted(); try { f.v = (await pede({ tipo: "voz", audio: f.pcm })).v; } catch (x) { if (sinal?.aborted) throw x; console.error("voz", x.message); break; } f.pcm = null; ao({ fase: "vozes", p: ++k / comV.length }); }
    const nv = agrupar(F, vozes); ao({ fase: "fim", p: 1 });
    return { v: 1, dur: M.dur, de, ate: fimT, w: M.w, h: M.h, fps: +M.fps.toFixed(3), idioma, modelo, pico, P: W1.map((w) => w.t), A: W1.map((w) => Math.round(w.a * 100)), B: W1.map((w) => Math.round(w.b * 100)), S: juntar(F, W1), vozes: Array.from({ length: nv }, (_, i) => ({ nome: `Pessoa ${i + 1}`, cor: CORES_V[i % CORES_V.length] })), G: [], fav: [], caps: [], emo: {}, ganchos: [], cortes: [], roteiros: [], caminhos: [], sinopse: "", trad: {} };
  } catch (x) { if (sinal?.aborted) throw new DOMException("", "AbortError"); throw x; }
  finally { aoBaixar = null; sinal?.removeEventListener("abort", parar); trava?.release().catch(() => {}); M.fecha(); }
}
const pontua = (t) => /[.!?…]["”']?$/.test(t);
function frases(P) { const L = []; let i = 0; for (let k = 0; k < P.length; k++) if (k === P.length - 1 || P[k + 1].a - P[k].b > .6 || pontua(P[k].t)) { L.push([i, k + 1]); i = k + 1; } return L; }
// Vozes: agrupa as frases mais longas pela semelhança e encaixa as curtas na mais parecida.
export function agrupar(F, quantas = 0) {
  const com = F.filter((f) => f.v), cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }; if (!com.length) { F.forEach((f) => (f.q = 0)); return 1; }
  const base = [...com].sort((a, b) => b.s - a.s).slice(0, 320).filter((f, i) => f.s >= 2.4 || i < 6), G = base.map((f) => [f]), S = base.map((a) => base.map((b) => cos(a.v, b.v))); let ult = 1;
  while (G.length > 1) {
    let m = -2, p = 0, q = 1; for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) if (S[i][j] > m) { m = S[i][j]; p = i; q = j; }
    if (quantas ? G.length <= quantas : m < .54 || (m < .66 && ult - m > .08)) break; ult = Math.min(ult, m);
    const a = G[p].length, b = G[q].length; for (let i = 0; i < G.length; i++) if (i !== p && i !== q) S[p][i] = S[i][p] = (S[p][i] * a + S[q][i] * b) / (a + b); G[p].push(...G[q]); G.splice(q, 1); S.splice(q, 1); S.forEach((l) => l.splice(q, 1));
  }
  const grandes = quantas ? G : G.filter((g) => g.reduce((s, f) => s + f.s, 0) > 3 || G.length < 3), cen = (grandes.length ? grandes : G).map((g) => { const v = new Float32Array(g[0].v.length); for (const f of g) for (let i = 0; i < v.length; i++) v[i] += f.v[i] * f.s; const n = Math.hypot(...v); return v.map((x) => x / n); });
  let ant = 0; for (const f of F) { if (f.v) { let m = -2; cen.forEach((c, i) => { const s = cos(c, f.v); if (s > m) { m = s; f.q = i; } }); } else f.q = ant; ant = f.q; }
  const ordem = []; for (const f of F) { if (!ordem.includes(f.q)) ordem.push(f.q); f.q = ordem.indexOf(f.q); } return ordem.length;
}
function juntar(F, W1) { const S = []; for (const f of F) { const u = S.at(-1), n = u ? u[1] - u[0] : 0; if (u && u[2] === f.q && W1[f.i].a - W1[f.i - 1].b < 1.3 && (n + f.f - f.i <= 34 || n < 7)) u[1] = f.f; else S.push([f.i, f.f, f.q]); } return S; }

/* ---------- acesso ---------- */
export const ini = (C, s) => C.A[C.S[s][0]] / 100, fim = (C, s) => C.B[C.S[s][1] - 1] / 100;
export const txtS = (C, s, l) => (l && C.trad[l]?.[s]) || C.P.slice(C.S[s][0], C.S[s][1]).filter(Boolean).join(" ");
export const segEm = (C, t) => { let r = 0; for (let i = 0; i < C.S.length && ini(C, i) <= t + .05; i++) r = i; return r; };
export const palEm = (C, t) => { let a = 0, b = C.A.length - 1; const x = Math.round(t * 100); while (a < b) { const m = (a + b + 1) >> 1; C.A[m] <= x ? (a = m) : (b = m - 1); } return a; };
export const segDe = (C, p) => C.S.findIndex((s) => p >= s[0] && p < s[1]);
export const nomeV = (C, s) => C.vozes[C.S[s][2]]?.nome || "Pessoa";
export const entre = (C, a, b) => { const L = []; for (let i = 0; i < C.P.length; i++) if (C.A[i] / 100 >= a - .04 && C.B[i] / 100 <= b + .12 && C.P[i]) L.push(i); return L; };
export const VICIOS = ["hum", "hã", "ahn", "ã", "éé", "é...", "uh", "um,", "ahm", "hmm", "tipo assim", "né?", "né,", "né.", "aham"];
export const ehVicio = (t, L = VICIOS) => { const x = t.toLowerCase().trim(); return L.some((v) => x === v || x.replace(/[.,!?…]+$/, "") === v); };
/* Trechos que ficam depois de tirar palavras, vícios e pausas. */
export function trechosDe(C, a, b, { fora = [], pausas = 0, vicios = false, lista } = {}) {
  const lim = [0, .9, .55, .3][pausas], sobra = [0, .28, .16, .08][pausas], T = new Set(fora), W = entre(C, a, b); if (!W.length || (!pausas && !vicios && !fora.length)) return [[a, b]];
  const L = []; let x = null; const some = (i) => T.has(i) || (vicios && ehVicio(C.P[i], lista));
  W.forEach((i, k) => { const wa = C.A[i] / 100, wb = C.B[i] / 100; if (some(i)) { if (x) { L.push(x); x = null; } return; } const prox = k === 0, ant = k ? C.B[W[k - 1]] / 100 : a, corta = lim && wa - ant > lim; if (!x) x = [prox && !lim ? a : Math.max(a, wa - Math.min(.06, Math.max(0, (wa - ant) / 2))), wb]; else if (corta) { x[1] = Math.min(ant + sobra, wa); L.push(x); x = [Math.max(x[1], wa - .06), wb]; } else x[1] = wb; });
  if (x) { x[1] = Math.min(b, lim ? x[1] + sobra : b); L.push(x); } return L.filter((t) => t[1] - t[0] > .05);
}

/* ---------- arrumar o texto ---------- */
// As palavras nunca mudam de número: cortes, marcas e legendas apontam para elas. Palavra tirada fica vazia; palavra nova entra junto da vizinha.
export function trocarTexto(C, s, novo) {
  const [a, b] = C.S[s], O = []; for (let i = a; i < b; i++) if (C.P[i]) O.push(i); const N = novo.trim().split(/\s+/).filter(Boolean), n = O.length, m = N.length; if (!m || !n) return false;
  const T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = C.P[O[i]] === N[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  let i = 0, j = 0, ant = -1, sobra = []; const troca = (I, J) => { if (!I.length) { if (J.length) ant >= 0 ? (C.P[ant] += " " + J.join(" ")) : (sobra = J); return; } I.forEach((x, k) => { C.P[x] = J.slice(Math.floor(k * J.length / I.length), Math.floor((k + 1) * J.length / I.length)).join(" "); if (C.P[x]) ant = x; }); };
  while (i < n || j < m) { const I = [], J = []; while ((i < n || j < m) && !(i < n && j < m && C.P[O[i]] === N[j])) { if (j >= m || (i < n && T[i + 1][j] >= T[i][j + 1])) I.push(O[i++]); else J.push(N[j++]); } troca(I, J); if (i < n && j < m) { if (sobra.length) { C.P[O[i]] = sobra.join(" ") + " " + C.P[O[i]]; sobra = []; } ant = O[i]; i++; j++; } }
  for (const l in C.trad) C.trad[l][s] = ""; return true;
}
const remapa = (C, ini1, fim1) => { for (const L of [C.ganchos, C.caps, ...C.caps.map((c) => c.m || []), ...C.roteiros.map((r) => r.cenas), ...C.caminhos.map((r) => r.cenas || [])]) for (const x of L) { x.i = ini1(x.i); x.f = Math.max(x.i, fim1(x.f)); } C.emo = Object.fromEntries(Object.entries(C.emo).map(([k, v]) => [ini1(+k), v])); C.fav = [...new Set(C.fav.map(ini1))]; };
export function dividir(C, s, p) { const [a, b, q] = C.S[s]; if (p <= a || p >= b) return false; C.S.splice(s, 1, [a, p, q], [p, b, q]); remapa(C, (i) => (i > s ? i + 1 : i), (i) => (i >= s ? i + 1 : i)); for (const l in C.trad) C.trad[l].splice(s, 1, "", ""); return true; }
export function unir(C, s) { if (s + 1 >= C.S.length) return false; C.S[s][1] = C.S[s + 1][1]; C.S.splice(s + 1, 1); const m = (i) => (i > s ? i - 1 : i); remapa(C, m, m); for (const l in C.trad) C.trad[l].splice(s, 2, [C.trad[l][s], C.trad[l][s + 1]].filter(Boolean).join(" ")); return true; }
export function vozDe(C, s, q) { if (q === C.vozes.length) C.vozes.push({ nome: `Pessoa ${q + 1}`, cor: CORES_V[q % CORES_V.length] }); C.S[s][2] = q; }
export function juntarVozes(C, de, para) { C.S.forEach((s) => { if (s[2] === de) s[2] = para; if (s[2] > de) s[2]--; }); C.vozes.splice(de, 1); }

/* ---------- guardar ---------- */
const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export const fechar = async (C) => b64(new Uint8Array(await new Response(new Blob([JSON.stringify(C)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()));
export const abrir = async (t) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text()); };
export async function guardarCorpo(id, C) { const t = await fechar(C); if (t.length > 950000) throw erro("Esta transcrição ficou grande demais para guardar. Divida o arquivo em partes.", "grande"); await falas.repor(id, t); }
export const lerCorpo = async (id) => { const t = await falas.ler(id); if (!t) throw erro("Não encontrei o texto desta transcrição.", "sumiu"); return abrir(t); };
export const idCorpo = novoId;

/* ---------- o arquivo de mídia continua no computador ---------- */
const vivos = new Map(); let bd = null;
const banco = () => (bd ??= new Promise((ok, no) => { const r = indexedDB.open("synq-midia", 1); r.onupgradeneeded = () => r.result.createObjectStore("a"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch((e) => { bd = null; throw e; }));
const loja = async (modo, f) => { const b = await banco(); return new Promise((ok, no) => { const r = f(b.transaction("a", modo).objectStore("a")); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
export async function lembrarMidia(id, arq, alca) { vivos.set(id, arq); if (alca) await loja("readwrite", (s) => s.put(alca, id)).catch(() => {}); }
export const esquecerMidia = (id) => { vivos.delete(id); loja("readwrite", (s) => s.delete(id)).catch(() => {}); };
export async function midia(id, pedir) {
  if (vivos.has(id)) return vivos.get(id); const a = await loja("readonly", (s) => s.get(id)).catch(() => null); if (!a?.getFile) return null;
  try { if (await a.queryPermission?.({ mode: "read" }) !== "granted" && !(pedir && await a.requestPermission({ mode: "read" }) === "granted")) return pedir ? null : "pedir"; const f = await a.getFile(); vivos.set(id, f); return f; } catch { return null; }
}
export async function escolherMidia(varios) {
  if (window.showOpenFilePicker) try { const L = await showOpenFilePicker({ multiple: !!varios, id: "synq-falas", types: [{ description: "Vídeo ou áudio", accept: { "video/*": [".mp4", ".mov", ".mkv", ".webm", ".m4v", ".mts", ".ts"], "audio/*": [".mp3", ".wav", ".m4a", ".aac", ".ogg", ".opus", ".flac"] } }] }); return Promise.all(L.map(async (a) => ({ arq: await a.getFile(), alca: a }))); } catch (x) { if (x.name === "AbortError") return []; }
  return new Promise((ok) => { const i = h("input", { type: "file", accept: ACEITA, multiple: !!varios }); i.onchange = () => ok([...i.files].map((arq) => ({ arq }))); i.oncancel = () => ok([]); i.click(); });
}
export async function capaDe(arq) { let M; try { M = await abrirMidia(arq); if (!M.v || !await M.v.canDecode()) return ""; const s = new M.m.CanvasSink(M.v, { width: 320, height: Math.round(320 * M.h / M.w / 2) * 2, fit: "contain" }), q = await s.getCanvas(Math.min(M.dur * .15, 20)); if (!q) return ""; const c = document.createElement("canvas"); c.width = q.canvas.width; c.height = q.canvas.height; c.getContext("2d").drawImage(q.canvas, 0, 0); return c.toDataURL("image/jpeg", .6); } catch { return ""; } finally { M?.fecha(); } }
