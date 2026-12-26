// Tudo o que sai da transcrição: textos, legendas, linhas do tempo para os programas de edição, áudio e pacotes.
import { h } from "./nucleo.js?v=42";
import { ini, fim, txtS, nomeV, entre, mmss, lib, abrirMidia } from "./escuta.js?v=42";
const esc = (t) => String(t).replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]);
export const nomeLimpo = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "transcricao";
export const baixar = (nome, dado, tipo = "text/plain;charset=utf-8") => { const u = URL.createObjectURL(dado instanceof Blob ? dado : new Blob([dado], { type: tipo })), a = h("a", { href: u, download: nome, hidden: true }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };

/* ---------- texto ---------- */
export const texto = (C, L, { l, tempo = true, vozes = true } = {}) => L.map((s) => [[tempo && mmss(ini(C, s)), vozes && nomeV(C, s)].filter(Boolean).join("  "), txtS(C, s, l)].filter(Boolean).join("\n")).join("\n\n");
export const papelT = (C, tit, L, { l, nota = "", grupos } = {}) => { const um = (s) => h("div", { style: "margin:0 0 14px" }, h("p", { style: "font:700 11px Geist,sans-serif;color:#5b21b6;margin:0 0 2px" }, `${mmss(ini(C, s))}  ${nomeV(C, s)}`), h("p", { style: "font:400 14px/1.55 Geist,sans-serif;color:#1e1a28;margin:0" }, txtS(C, s, l))); return h("div", { style: "background:#fff;padding:0" }, h("h1", { style: "font:300 28px Jost,sans-serif;color:#1e1a28;margin:0 0 6px" }, tit), nota && h("p", { style: "font:400 13px/1.5 Geist,sans-serif;color:#5f5870;margin:0 0 22px" }, nota), (grupos || [{ L }]).map((g) => h("div", { style: "margin:0 0 20px" }, g.t && h("h2", { style: "font:700 17px Geist,sans-serif;color:#1e1a28;margin:14px 0 6px" }, g.t), g.r && h("p", { style: "font:400 13px/1.5 Geist,sans-serif;color:#5f5870;margin:0 0 10px" }, g.r), g.L.map(um)))); };

/* ---------- legendas ---------- */
export const PRESETS = { "Redes sociais": { car: 24, lin: 2, min: .7, max: 4 }, YouTube: { car: 42, lin: 2, min: 1, max: 6 }, TV: { car: 37, lin: 2, min: 1, max: 6 }, Streaming: { car: 42, lin: 2, min: .83, max: 7 }, "Palavra por palavra": { car: 1, lin: 1, min: .15, max: 2 } };
// W: [[texto, início, fim]], já no tempo de saída.
export function blocos(W, { car = 42, lin = 2, min = 1, max = 6, palavras = 0 } = {}) {
  const L = []; let b = null; const linhas = (T) => { const R = [""]; let n = 0; for (const t of T) { const u = R.at(-1); if (u && (palavras ? n >= palavras : (u + " " + t).length > car)) { R.push(t); n = 1; } else { R[R.length - 1] = u ? u + " " + t : t; n++; } } return R; };
  for (const [t, a, z] of W) { const novo = !b || a - b.f > 1 || z - b.i > max || linhas([...b.T, t]).length > lin || (/[.!?…]$/.test(b.T.at(-1)) && b.f - b.i > min); if (novo) L.push((b = { i: a, f: z, T: [t] })); else { b.T.push(t); b.f = z; } }
  return L.map((x, k) => ({ i: x.i, f: Math.max(x.f, Math.min(x.i + min, L[k + 1]?.i ?? 1e9)), t: linhas(x.T).join("\n") }));
}
const tc = (s, p) => { const ms = Math.round(s * 1000), z = (n, k = 2) => String(n).padStart(k, "0"); return `${z(Math.floor(ms / 3600000))}:${z(Math.floor(ms % 3600000 / 60000))}:${z(Math.floor(ms % 60000 / 1000))}${p}${z(ms % 1000, 3)}`; };
export const srt = (B) => B.map((b, i) => `${i + 1}\n${tc(b.i, ",")} --> ${tc(b.f, ",")}\n${b.t}\n`).join("\n");
export const vtt = (B) => "WEBVTT\n\n" + B.map((b) => `${tc(b.i, ".")} --> ${tc(b.f, ".")}\n${b.t}\n`).join("\n");
// Palavras no tempo de uma montagem. Na tradução não há tempo por palavra: o da frase é repartido.
export function noTempo(C, T, { l, vel = 1, troca = {} } = {}) {
  const S = []; let o = 0; for (const [a, b] of T) {
    if (l && C.trad[l]) C.S.forEach((s, k) => { const i = Math.max(a, ini(C, k)), f = Math.min(b, fim(C, k)); if (f - i < .25) return; const W = txtS(C, k, l).split(/\s+/), z = fim(C, k) - ini(C, k); W.forEach((w, n) => { const x = ini(C, k) + z * n / W.length, y = x + z / W.length; if (x >= a - .05 && y <= b + .15) S.push([w, (x - a + o) / vel, (y - a + o) / vel, -1, k]); }); });
    else for (const i of entre(C, a, b)) S.push([troca[i] ?? C.P[i], (Math.max(a, C.A[i] / 100) - a + o) / vel, (Math.min(b, C.B[i] / 100) - a + o) / vel, i]); o += b - a;
  } return S.filter((x) => x[0]);
}

/* ---------- pacote zip e Word ---------- */
const TAB = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export async function zip(L) {
  const P = [], D = []; let o = 0; const enc = new TextEncoder(); for (const [nome, dado] of L) { const n = enc.encode(nome), d = dado instanceof Blob ? new Uint8Array(await dado.arrayBuffer()) : enc.encode(dado); let c = ~0; for (let i = 0; i < d.length; i++) c = TAB[(c ^ d[i]) & 255] ^ (c >>> 8); c = ~c >>> 0;
    const cab = (ass, tam) => { const b = new DataView(new ArrayBuffer(tam)); b.setUint32(0, ass, true); const x = ass === 0x02014b50 ? 2 : 0; if (x) b.setUint16(4, 20, true); b.setUint16(4 + x, 20, true); b.setUint16(6 + x, 0x800, true); b.setUint16(12 + x, 0x5a21, true); b.setUint32(14 + x, c, true); b.setUint32(18 + x, d.length, true); b.setUint32(22 + x, d.length, true); b.setUint16(26 + x, n.length, true); if (x) b.setUint32(42, o, true); return new Uint8Array(b.buffer); };
    P.push(cab(0x04034b50, 30), n, d); D.push(cab(0x02014b50, 46), n); o += 30 + n.length + d.length; }
  const t = D.reduce((s, x) => s + x.length, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, L.length, true); f.setUint16(10, L.length, true); f.setUint32(12, t, true); f.setUint32(16, o, true); return new Blob([...P, ...D, new Uint8Array(f.buffer)], { type: "application/zip" });
}
export async function docx(C, tit, L, { l, nota = "", grupos } = {}) {
  const p = (t, o = "") => `<w:p><w:pPr><w:spacing w:after="${o.includes("sz") ? 60 : 200}"/></w:pPr><w:r><w:rPr>${o}</w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r></w:p>`, N = '<w:b/><w:color w:val="5B21B6"/><w:sz w:val="18"/>';
  const corpo = [p(tit, '<w:b/><w:sz w:val="36"/>'), nota && p(nota), ...(grupos || [{ L }]).flatMap((g) => [g.t && p(g.t, '<w:b/><w:sz w:val="26"/>'), g.r && p(g.r), ...g.L.flatMap((s) => typeof s === "object" ? [p([s.a != null && mmss(s.a), s.n].filter(Boolean).join("  "), N), p(s.t)] : [p(`${mmss(ini(C, s))}  ${nomeV(C, s)}`, N), p(txtS(C, s, l))])])].filter(Boolean).join("");
  return new Blob([await zip([["[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'], ["_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'], ["word/document.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${corpo}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`]])], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}

/* ---------- linha do tempo para os editores ---------- */
const taxa = (f) => { const L = [[24000, 1001], [24, 1], [25, 1], [30000, 1001], [30, 1], [48, 1], [50, 1], [60000, 1001], [60, 1]]; return L.reduce((a, b) => (Math.abs(b[0] / b[1] - f) < Math.abs(a[0] / a[1] - f) ? b : a)); };
/* M: [{ nome, T: [[a, b], …] }]. desloca: segundos a somar quando a mídia está dentro de uma linha do tempo já sincronizada. */
export function xmeml(C, arq, M, desloca = 0) {
  const [n, d] = taxa(C.fps || 30), F = n / d, tb = Math.round(F), nt = d > 1 ? "TRUE" : "FALSE", q = (s) => Math.round(s * F), R = `<rate><timebase>${tb}</timebase><ntsc>${nt}</ntsc></rate>`, tot = q(C.dur + desloca), vid = C.w > 0; let k = 0, deu = false;
  const file = () => (deu ? '<file id="m1"/>' : ((deu = true), `<file id="m1"><name>${esc(arq)}</name><pathurl>file://localhost/${encodeURIComponent(arq)}</pathurl>${R}<duration>${tot}</duration><media>${vid ? `<video><samplecharacteristics>${R}<width>${C.w}</width><height>${C.h}</height></samplecharacteristics></video>` : ""}<audio><channelcount>2</channelcount></audio></media></file>`));
  const seq = M.map(({ nome, T }) => { const id0 = k; const clipe = (t) => { let o = 0; return T.map(([a, b], i) => { const x = q(a + desloca), y = q(b + desloca), s = o; o += y - x; const ref = (z) => `<link><linkclipref>${z}${id0}-${i}</linkclipref><mediatype>${z === "v" ? "video" : "audio"}</mediatype><trackindex>1</trackindex><clipindex>${i + 1}</clipindex></link>`; return `<clipitem id="${t}${id0}-${i}"><name>${esc(arq)}</name><duration>${tot}</duration>${R}<start>${s}</start><end>${o}</end><in>${x}</in><out>${y}</out>${file()}${t === "a" ? "<sourcetrack><mediatype>audio</mediatype><trackindex>1</trackindex></sourcetrack>" : ""}${vid ? ref("v") : ""}${ref("a")}</clipitem>`; }).join(""); }; k++;
    const v = vid ? `<video><format><samplecharacteristics>${R}<width>${C.w}</width><height>${C.h}</height></samplecharacteristics></format><track>${clipe("v")}</track></video>` : "", a = `<audio><track>${clipe("a")}</track></audio>`;
    return `<sequence id="s${id0}"><name>${esc(nome)}</name><duration>${T.reduce((s, [a1, b1]) => s + q(b1 + desloca) - q(a1 + desloca), 0)}</duration>${R}<media>${v}${a}</media><timecode>${R}<string>00:00:00:00</string><frame>0</frame><displayformat>NDF</displayformat></timecode></sequence>`; }).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE xmeml>\n<xmeml version="5">${M.length > 1 ? `<bin><name>${esc(arq)}</name><children>${seq}</children></bin>` : seq}</xmeml>`;
}
export function fcpxml(C, arq, M, { desloca = 0, legendas } = {}) {
  const [n, d] = taxa(C.fps || 30), q = (s) => Math.round(s * n / d), T1 = (f) => (f ? `${f * d}/${n}s` : "0s"), vid = C.w > 0;
  const proj = M.map(({ nome, T }, k) => { let o = 0; const B = legendas?.[k] || [], cl = T.map(([a, b]) => { const x = q(a + desloca), y = q(b + desloca), s = o, ds = y - x; o += ds; const tit = B.filter((z) => q(z.i) >= s && q(z.i) < s + ds).map((z, i) => `<title ref="r3" lane="1" name="${esc(z.t.replace(/\n/g, " ").slice(0, 40))}" offset="${T1(x + q(z.i) - s)}" start="0s" duration="${T1(Math.max(1, Math.min(q(z.f), s + ds) - q(z.i)))}"><text><text-style ref="t${k}-${s}-${i}">${esc(z.t)}</text-style></text><text-style-def id="t${k}-${s}-${i}"><text-style font="Helvetica" fontSize="60" fontColor="1 1 1 1" alignment="center"/></text-style-def></title>`).join(""); return `<asset-clip ref="r2" name="${esc(arq)}" offset="${T1(s)}" start="${T1(x)}" duration="${T1(ds)}" audioRole="dialogue">${tit}</asset-clip>`; }).join(""); return `<project name="${esc(nome)}"><sequence format="r1" duration="${T1(o)}" tcStart="0s" tcFormat="NDF"><spine>${cl}</spine></sequence></project>`; }).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE fcpxml>\n<fcpxml version="1.9"><resources><format id="r1" name="FFVideoFormatRateUndefined" frameDuration="${d}/${n}s" width="${C.w || 1920}" height="${C.h || 1080}"/><asset id="r2" name="${esc(arq)}" start="0s" duration="${T1(q(C.dur + desloca))}" hasAudio="1"${vid ? ' hasVideo="1" format="r1"' : ""} audioSources="1" audioChannels="2" audioRate="48000"><media-rep kind="original-media" src="file:///${encodeURIComponent(arq)}"/></asset><effect id="r3" name="Basic Title" uid=".../Titles.localized/Bumper:Opener.localized/Basic Title.localized/Basic Title.moti"/></resources><library><event name="SYNQ Gestão">${proj}</event></library></fcpxml>`;
}

/* ---------- áudio ---------- */
// Emendas com 8 ms de subida e descida, para não estalar.
export async function* somDe(M, T, ctxR) {
  const s = new M.m.AudioBufferSink(M.a); for (const [a, b] of T) for await (const { buffer, timestamp } of s.buffers(a, b)) {
    const r = buffer.sampleRate, x = Math.max(0, Math.round((a - timestamp) * r)), y = Math.min(buffer.length, Math.round((b - timestamp) * r)); if (y <= x) continue; const o = new AudioBuffer({ length: y - x, numberOfChannels: Math.min(2, buffer.numberOfChannels), sampleRate: r }), g = r * .008, i0 = Math.round((timestamp - a) * r) + x, tot = Math.round((b - a) * r);
    for (let c = 0; c < o.numberOfChannels; c++) { const d = o.getChannelData(c); d.set(buffer.getChannelData(c).subarray(x, y)); for (let i = 0; i < d.length; i++) { const p = i0 + i; if (p < g) d[i] *= Math.max(0, p / g); else if (p > tot - g) d[i] *= Math.max(0, (tot - p) / g); else if (p >= g) i = Math.max(i, Math.min(d.length - 1, Math.floor(tot - g - i0) - 1)); } } yield o;
  }
}
// Tudo sai em 48 kHz estéreo: gravador de celular e áudio de mensagem vêm em taxas que o vídeo final não aceita. A conta segue de um bloco para o outro, sem estalo.
export async function* em48(L) {
  let r = 0, pos = 0, fim = [0, 0], tem = false; for await (const b of L) {
    if (b.sampleRate === 48000 && b.numberOfChannels === 2) { yield b; continue; } if (r !== b.sampleRate) { r = b.sampleRate; pos = 0; tem = false; } const k = r / 48000, n0 = b.length, E = [b.getChannelData(0), b.getChannelData(Math.min(1, b.numberOfChannels - 1))], n = Math.max(0, Math.ceil((n0 - 1 - pos) / k)); if (n) { const o = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: 48000 }); for (let c = 0; c < 2; c++) { const s = o.getChannelData(c), e = E[c]; for (let i = 0; i < n; i++) { const p = pos + i * k, j = Math.floor(p), f = p - j, a = j < 0 ? (tem ? fim[c] : e[0]) : e[j], z = e[Math.min(n0 - 1, j + 1)]; s[i] = a + (z - a) * f; } } yield o; } pos = pos + n * k - n0; fim = E.map((e) => e[n0 - 1]); tem = true;
  }
}
export async function audioDe(arq, T, tipo = "m4a") {
  const M = await abrirMidia(arq); try { const m = M.m, alvo = new m.BufferTarget(), wav = tipo === "wav", out = new m.Output({ format: wav ? new m.WavOutputFormat() : new m.Mp4OutputFormat({ fastStart: "in-memory" }), target: alvo }), src = new m.AudioBufferSource(wav ? { codec: "pcm-s16" } : { codec: "aac", bitrate: 192000 }); out.addAudioTrack(src); await out.start(); for await (const b of em48(somDe(M, T))) await src.add(b); src.close(); await out.finalize(); return new Blob([alvo.buffer], { type: wav ? "audio/wav" : "audio/mp4" }); } finally { M.fecha(); }
}
export { lib };
