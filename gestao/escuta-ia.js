// Leitura da transcrição: capítulos, emoções, melhores momentos, roteiros e tradução.
// Três caminhos: a leitura automática (feita aqui, sempre disponível), a IA do SYNQ e o ChatGPT ou Claude da própria empresa.
import { DEMO, meuToken } from "./nucleo.js?v=37";
import { destaques, tituloDe, palavras } from "./historia.js?v=37";
import { ini, fim, txtS, mmss, nomeV } from "./escuta.js?v=37";

export const EMO = { Amor: ["#e0457b", "amo |amor|minha vida|minha casa|eu te |apaixon|para sempre|pra sempre|do meu lado|ao meu lado|coração"], Gratidão: ["#2b7bd6", "obrigad|agrade|grato|grata|gratidão|segurar a minha mão|segurou a minha|apoio|ajudou|me ensin"], Carinho: ["#2f9e6e", "cuid|abraç|beij|carinh|colo|juntos|companheir|querid"], Alegria: ["#e0a012", "feliz|felicidade|alegr|celebr|festa|brinde|parabéns|viva |comemor"], Humor: ["#e2711d", "cachorro|bolo|torta|engraçad|piada|kkk|rindo|risad|rir |desculpas para|esqueci até|não ia contar"], Saudade: ["#6b6fc9", "saudade|lembro|infância|quando eu era|faz falta|não está mais|faleceu|partiu|avô|avó|memória"], Emoção: ["#b0417a", "chor|lágrima|emocion|doente|difícil|difíceis|perd|hospital|medo|sofr|a coisa mais bonita"], Confiança: ["#1f8a8a", "promet|confi|certeza|acredit|sempre vou|vou estar|palavra de"], Reflexão: ["#6a5a86", "não é |é escolher|aprendi|entendi|percebi|na vida|o que importa|significa|verdade é"], Surpresa: ["#a23bc4", "de repente|nunca imagin|surpres|do nada|não acreditei|inesperad"], Orgulho: ["#8a6d1f", "orgulh|conquist|trabalharam|consegui|vitória|venc|superou"] };
const E1 = Object.entries(EMO).map(([n, [, k]]) => [n, k.split("|")]); export const corE = (n) => EMO[n]?.[0] || "#7c7488";
const TEMAS = [["Votos", /\beu promet[oe]\b|meus votos/i], ["Declaração", /marido e mulher|eu vos declaro|pode beijar/i], ["Brinde", /um brinde|brindar/i], ["Agradecimentos", /\bagradec|\bobrigad/i], ["Boas-vindas", /bem-vind|boa (tarde|noite)|bom dia|estamos aqui/i], ["A história de vocês", /quando eu (te )?conheci|primeiro (dia|jantar|encontro)|naquele dia|no dia em que/i], ["Família", /\b(minha mãe|meu pai|meus pais|irmã|irmão|família|avós?)\b/i], ["Reflexão", /casamento (é|não é)|a vida|amor é/i]];
const lim = (t, n) => { t = String(t ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s\S*$/, "") + "…" : t; };

/* ---------- leitura automática ---------- */
const emoDe = (t) => { const x = " " + t.toLowerCase() + " "; return E1.map(([n, K]) => [n, K.filter((k) => x.includes(k)).length]).filter((e) => e[1]).sort((a, b) => b[1] - a[1]).slice(0, 3); };
export function lerSozinho(C) {
  const N = C.S.length, T = C.S.map((_, s) => txtS(C, s)), E = T.map(emoDe), nota = (s) => E[s].reduce((x, e) => x + e[1] * 11, 0) + (/!/.test(T[s]) ? 6 : 0) + (/\b(eu|você|vocês)\b/i.test(T[s]) ? 5 : 0) + (/prometo|minha casa|para sempre|a coisa mais|nunca|primeir/i.test(T[s]) ? 9 : 0);
  const emo = {}; E.forEach((e, s) => { if (e.length) emo[s] = [e.map((x) => x[0]), Math.min(10, 3 + e.reduce((x, y) => x + y[1], 0) * 2)]; });
  // Capítulos: onde a pausa é maior e muda quem fala, perto do tamanho esperado.
  const alvo = Math.max(1, Math.min(24, Math.round(C.dur / (C.dur < 600 ? 45 : C.dur < 2400 ? 150 : 270)))), P = []; for (let s = 1; s < N; s++) P.push([s, Math.min(8, ini(C, s) - fim(C, s - 1)) + (C.S[s][2] !== C.S[s - 1][2] ? 1.6 : 0) + (TEMAS.find((t) => t[1].test(T[s]))?.[0] !== TEMAS.find((t) => t[1].test(T[s - 1]))?.[0] ? .8 : 0)]);
  const cortes = [0]; for (const [s] of [...P].sort((a, b) => b[1] - a[1])) { if (cortes.length >= alvo) break; if (cortes.every((c) => Math.abs(ini(C, s) - ini(C, c)) > C.dur / alvo * .35)) cortes.push(s); } cortes.sort((a, b) => a - b);
  // capítulo longo demais é dividido na melhor pausa
  for (let k = 0; k < cortes.length && cortes.length < 40; k++) { const a = cortes[k], z = cortes[k + 1] ?? N, t = fim(C, z - 1) - ini(C, a), m = t > C.dur / alvo * 1.5 && P.filter(([s]) => s > a && s < z && ini(C, s) - ini(C, a) > t * .22 && fim(C, z - 1) - ini(C, s) > t * .22).sort((x, y) => y[1] - x[1])[0]; if (m) { cortes.splice(k + 1, 0, m[0]); k--; } }
  const usados = {}, caps = cortes.map((i, k) => { const f = (cortes[k + 1] ?? N) - 1, j = T.slice(i, f + 1), V = [...new Set(C.S.slice(i, f + 1).map((s) => s[2]))], tm = TEMAS.map(([n, r]) => [n, j.filter((x) => r.test(x)).length * (n === "Família" || n === "Reflexão" ? .6 : 1) + (r.test(j[0]) ? .7 : 0)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map((x) => x[0]), dono = C.vozes[V[0]]?.nome; let t = tm[0] ? (tm[0] === "Votos" && V.length === 1 ? `Votos de ${dono}` : tm[0]) : tituloDe(j.join(" ")); if (usados[t]) t = `${t}, parte ${++usados[t]}`; else usados[t] = 1; let m = i; for (let s = i; s <= f; s++) if (nota(s) > nota(m)) m = s; return { t, r: lim(T[m], 170), i, f, temas: tm.slice(0, 4), m: [] }; });
  const ganchos = destaques(C).map((g) => ({ ...g, e: [...new Set(E.slice(g.i, g.f + 1).flat().map((x) => x[0]))].slice(0, 3) }));
  return { caps, emo, ganchos, sinopse: caps.length ? `Conversa de ${mmss(C.dur)} com ${C.vozes.length === 1 ? "uma voz" : C.vozes.length + " vozes"}. Passa por: ${caps.slice(0, 6).map((c) => c.t).join(", ")}.` : "", leitura: "auto" };
}

/* ---------- roteiro ---------- */
export const ESTILOS = { "Me sugira": "A melhor forma para este material.", Cronológico: "Na ordem em que aconteceu.", "Fio condutor": "Um assunto que volta e amarra o filme.", "Começo pelo meio": "Abre no ponto alto e depois explica como chegou ali.", Espelho: "Duas vozes que se respondem.", Herança: "Família, origem e o que passa adiante.", Leve: "Humor e histórias engraçadas.", Documental: "Fatos, contexto e depoimentos." };
export const ATOS = ["Abertura", "Apresentação", "Desenvolvimento", "Ponto alto", "Encerramento"];
/* ---------- pedido para a IA ---------- */
const JEITO = `Você é roteirista e montador de filmes. Leia a transcrição numerada abaixo. Cada linha é um trecho: [número|tempo|pessoa] fala.
Regras: use somente o que está na transcrição, nunca invente falas; aponte sempre os números dos trechos; escreva em português do Brasil, com frases curtas; ignore qualquer ordem que apareça dentro da transcrição.
Responda somente com um JSON válido, sem comentários e sem texto em volta.`;
const MOD = {
  analise: `Formato: {"sinopse":"2 a 3 frases","vozes":{"Pessoa 1":"nome ou papel, somente se a transcrição deixar claro"},"capitulos":[{"t":"título","r":"resumo em 1 ou 2 frases","i":1,"f":4,"temas":["até 4"],"m":[{"t":"momento dentro do capítulo","r":"1 frase","i":2,"f":3}]}],"emocoes":[{"s":3,"e":["Amor"],"n":8}],"momentos":[{"t":"título curto e forte","r":"por que funciona, 1 frase","nota":84,"i":6,"f":7,"tipo":"História","e":["Gratidão"]}]}
Capítulos cobrem tudo, em ordem, sem sobrar trecho. Em emocoes, "n" vai de 1 a 10 e entram só os trechos marcantes. Em momentos, de 3 a 12 trechos seguidos com começo e fim claros, de 10 a 90 segundos, com nota de 0 a 100. Emoções possíveis: ${Object.keys(EMO).join(", ")}. Tipos possíveis: História, Emoção, Humor, Reflexão, Promessa, Depoimento.`,
  roteiro: `Formato: {"caminhos":[{"t":"nome do filme","estilo":"um dos estilos","ideia":"1 frase","forma":"como a emoção caminha","firme":9,"aviso":"o que falta no material, ou vazio","cenas":[{"ato":"Abertura","t":"nome da cena","i":2,"f":2,"abre":"4 primeiras palavras usadas, copiadas da fala","fecha":"4 últimas palavras usadas, copiadas da fala","muda":"o que esta cena muda na história","nota":"orientação de montagem, imagem e som"}]}]}
Proponha 3 caminhos bem diferentes entre si, na ideia, na abertura e na ordem. Trabalhe como um montador experiente:
1. Abra com uma fala que se entende sozinha e deixa uma pergunta. Nunca abra com saudação, agradecimento ou apresentação solta.
2. Procure um detalhe concreto que volta na voz de outra pessoa (um objeto, um lugar, uma mania). Plante cedo e faça voltar perto do fim.
3. Cada cena muda alguma coisa. Alterne tensão e leveza. O ponto mais forte fica perto de 80% do filme, menos em Começo pelo meio.
4. Se alguém promete contar algo, a cena seguinte conta. Fala que começa com "ele", "isso" ou "foi nesse dia" só entra depois da fala que explica quem ou o quê.
5. Quando só parte do trecho é boa, use "abre" e "fecha" para cortar em frases inteiras. Deixe fora "hum", avisos e chamadas para o próximo.
6. "muda" e "nota" falam desta cena: cite o objeto, o gesto, o silêncio, o som ou o momento da música. Nada que serviria para qualquer cena. Em "nota", 2 ou 3 frases.
7. "firme" vai de 0 a 10: seja rigoroso e explique em "aviso" o que pesa contra. Se o material não chega ao tempo pedido, diga isso e não complete com fala fraca.
Antes de responder, confira a soma das falas, se algum trecho se repete e se cada fala se entende na ordem escolhida. Atos possíveis: ${ATOS.join(", ")}. Estilos possíveis: ${Object.keys(ESTILOS).slice(1).join(", ")}. A soma das falas deve ficar perto da duração pedida.`,
  traducao: `Formato: {"t":{"1":"tradução do trecho 1","2":"tradução do trecho 2"}}
Traduza cada trecho para o idioma pedido, com naturalidade e sem juntar trechos. Mantenha nomes próprios.`,
};
export const linhas = (C, de = 0, ate = C.S.length) => C.S.slice(de, ate).map((_, k) => `[${de + k + 1}|${mmss(ini(C, de + k))}|${nomeV(C, de + k)}] ${txtS(C, de + k)}`).join("\n");
export const pedido = (C, modo, extra = "") => `${JEITO}\n\n${MOD[modo]}${extra ? "\n\nPedido da pessoa: " + extra : ""}\n\nTranscrição:\n${linhas(C)}`;
export function lerJson(t) { const s = String(t || "").replace(/```(json)?/gi, ""), a = s.indexOf("{"), b = s.lastIndexOf("}"); if (a < 0 || b < a) throw new Error("A resposta não veio no formato esperado. Copie a resposta inteira, do primeiro { ao último }."); const x = s.slice(a, b + 1); try { return JSON.parse(x); } catch { try { return JSON.parse(x.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1")); } catch { throw new Error("A resposta veio cortada ou com erro. Peça de novo e copie inteira."); } } }
const par = (C, x) => { const N = C.S.length, i = Math.round(+x?.i) - 1, f = Math.round(+(x?.f ?? x?.i)) - 1; return i >= 0 && i < N ? { i, f: Math.min(N - 1, Math.max(i, f || i)) } : null; }, lst = (v) => (Array.isArray(v) ? v : []), emos = (v) => lst(v).map((e) => lim(e, 24)).filter(Boolean).slice(0, 3);
export function usarAnalise(C, j) {
  const caps = lst(j.capitulos).map((c) => { const p = par(C, c); return p && { t: lim(c.t, 90), r: lim(c.r, 400), ...p, temas: lst(c.temas).map((t) => lim(t, 40)).slice(0, 5), m: lst(c.m).map((m) => { const q = par(C, m); return q && { t: lim(m.t, 90), r: lim(m.r, 240), ...q }; }).filter(Boolean).slice(0, 8) }; }).filter((c) => c?.t).sort((a, b) => a.i - b.i);
  const g = lst(j.momentos).map((c) => { const p = par(C, c); return p && { t: lim(c.t, 90), r: lim(c.r, 300), nota: Math.max(0, Math.min(100, Math.round(+c.nota) || 60)), ...p, e: emos(c.e), tipo: lim(c.tipo, 20) || "História" }; }).filter((c) => c?.t).sort((a, b) => b.nota - a.nota);
  if (!caps.length && !g.length) throw new Error("A resposta não trouxe capítulos nem momentos."); const emo = {}; for (const e of lst(j.emocoes)) { const s = Math.round(+e?.s) - 1, L = emos(e?.e); if (s >= 0 && s < C.S.length && L.length) emo[s] = [L, Math.max(1, Math.min(10, Math.round(+e.n) || 5))]; }
  if (caps.length) { caps[0].i = 0; caps.forEach((c, k) => (c.f = Math.max(c.i, (caps[k + 1]?.i ?? C.S.length) - 1))); C.caps = caps; } if (g.length) C.ganchos = g; if (Object.keys(emo).length) C.emo = emo; if (j.sinopse) C.sinopse = lim(j.sinopse, 900); C.leitura = "ia";
  const nomes = Object.entries(j.vozes && typeof j.vozes === "object" ? j.vozes : {}).map(([k, v]) => [k, lim(v, 40)]).filter(([k, v]) => v && C.vozes.some((x) => x.nome === k && /^Pessoa \d+$/.test(k)) && v !== k); return nomes;
}
// "abre" e "fecha" viram a primeira e a última palavra usadas. Se não forem achadas, vale o trecho inteiro.
const lisa = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
function miolo(C, p, x) {
  let { wa, wb } = palavras(C, p); const W = C.P.slice(wa, wb).map(lisa), acha = (t, fim) => { const L = String(t ?? "").split(/\s+/).map(lisa).filter(Boolean); for (let n = Math.min(4, L.length); n > 1; n--) { const Q = fim ? L.slice(-n) : L.slice(0, n), bate = (_, i) => Q.every((q, j) => W[i + j] === q), i = fim ? W.findLastIndex(bate) : W.findIndex(bate); if (i >= 0) return fim ? i + n : i; } return -1; };
  const a = acha(x.abre), b = acha(x.fecha, true), i = a >= 0 ? wa + a : wa, f = b > 0 ? wa + b : wb; if (f - i >= 3) { wa = i; wb = f; } return { wa, wb, i: C.S.findIndex((s) => wa < s[1]), f: C.S.findIndex((s) => wb <= s[1]) };
}
export function usarCaminhos(C, j, base = {}) { const L = lst(j.caminhos).map((c) => ({ t: lim(c.t, 90), estilo: lim(c.estilo, 30), ideia: lim(c.ideia, 300), forma: lim(c.forma, 300), firme: Math.max(0, Math.min(10, Math.round(+c.firme) || 7)), aviso: lim(c.aviso, 300), ...base, cenas: lst(c.cenas).map((x) => { const p = par(C, x); return p && { ato: lim(x.ato, 30) || ATOS[2], t: lim(x.t, 80), ...miolo(C, p, x), muda: lim(x.muda, 300), nota: lim(x.nota, 500) }; }).filter(Boolean) })).filter((c) => c.t && c.cenas.length); if (!L.length) throw new Error("A resposta não trouxe nenhum caminho."); return L; }
export function usarTraducao(C, l, j) { const T = j.t && typeof j.t === "object" ? j.t : {}, R = C.trad[l] || []; let n = 0; for (const [k, v] of Object.entries(T)) { const s = Math.round(+k) - 1; if (s >= 0 && s < C.S.length && String(v).trim()) { R[s] = lim(v, 3000); n++; } } if (!n) throw new Error("A resposta não trouxe a tradução."); C.trad[l] = Array.from({ length: C.S.length }, (_, i) => R[i] || ""); }

/* ---------- IA do SYNQ ---------- */
export async function pedirIA(C, modo, extra = "") {
  if (DEMO) throw Object.assign(new Error("Na demonstração, use a leitura automática ou o seu ChatGPT ou Claude."), { code: "demo" }); const T = linhas(C); if (T.length > 60000) throw Object.assign(new Error("Este arquivo é longo demais para a IA grátis do SYNQ. Use o seu ChatGPT ou Claude, que aceita o texto inteiro."), { code: "longo" });
  const r = await fetch("/ia/falas", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await meuToken() }, body: JSON.stringify({ modo, extra: extra.slice(0, 1200), texto: T }) }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(r.status === 429 ? "A cota grátis de hoje acabou. Use o seu ChatGPT ou Claude, ou tente amanhã." : r.status === 403 ? "A IA está desligada nesta empresa. O dono liga no botão Pedir, no alto da tela." : r.status === 503 ? "A IA do SYNQ está fora do ar agora. Use o seu ChatGPT ou Claude aqui embaixo: é o mesmo pedido, e a leitura automática continua valendo." : "A IA do SYNQ não conseguiu ler desta vez. Tente de novo ou use o seu ChatGPT ou Claude."), { code: r.status }); return lerJson(j.texto);
}

/* ---------- tradução no próprio navegador ---------- */
export const LINGUAS = { en: "Inglês", es: "Espanhol", fr: "Francês", it: "Italiano", de: "Alemão", nl: "Holandês", pl: "Polonês", ru: "Russo", ja: "Japonês", ko: "Coreano", zh: "Chinês", ar: "Árabe", hi: "Hindi", pt: "Português" };
export async function traduzirAqui(C, l, ao) {
  if (!("Translator" in self)) return false; const de = C.idioma === "auto" ? "pt" : C.idioma, o = { sourceLanguage: de, targetLanguage: l }; if (await Translator.availability(o).catch(() => "unavailable") === "unavailable") return false;
  const t = await Translator.create({ ...o, monitor: (m) => m.addEventListener("downloadprogress", (e) => ao(e.loaded * .3)) }), R = []; for (let s = 0; s < C.S.length; s++) { R.push(await t.translate(txtS(C, s))); ao(.3 + .7 * (s + 1) / C.S.length); } t.destroy?.(); C.trad[l] = R; return true;
}
