// Transcrição dentro do computador da empresa: o áudio não sai daqui. Só o modelo de voz é baixado, uma vez, e fica guardado no navegador.
const BASE = new URL("../vendor/voz/", import.meta.url).href;
const COHERE = "onnx-community/cohere-transcribe-2.0", WHISPER = "onnx-community/whisper-";
export const MODELOS = {
  melhor: { id: COHERE + "-ONNX", novo: 1, gpu: { encoder_model: "q4f16", decoder_model_merged: "q4f16" }, cpu: null },
  boa: { id: COHERE + "-nano-ONNX", novo: 1, gpu: { encoder_model: "q4f16", decoder_model_merged: "q4f16" }, cpu: { encoder_model: "q4", decoder_model_merged: "q4" } },
  leve: { id: WHISPER + "base_timestamped", gpu: { encoder_model: "fp32", decoder_model_merged: "q4" }, cpu: { encoder_model: "q8", decoder_model_merged: "q8" } },
  outras: { id: WHISPER + "large-v3-turbo_timestamped", gpu: { encoder_model: "q4", decoder_model_merged: "q4" }, cpu: null }
};
let T = null, fala = null, qual = "";
const diz = (tipo, x = {}) => self.postMessage({ tipo, ...x });
async function lib() {
  if (T) return T; const t = await import(BASE + "transformers-4.4.0.js"), w = t.env.backends.onnx.wasm;
  const r = await fetch(BASE + "ort-motor.bin"); if (!r.ok) throw new Error("motor");
  w.wasmBinary = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); w.wasmPaths = { mjs: BASE + "ort-motor.js" }; w.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1; w.proxy = false;
  t.env.allowLocalModels = false; t.env.useBrowserCache = false; t.env.useCustomCache = true; t.env.customCache = guarda; return (T = t);
}
// O cache do navegador recusa arquivos muito grandes. Aqui cada parte do modelo vira um arquivo de verdade, que só vale depois de gravado inteiro.
const pasta = async () => (await navigator.storage.getDirectory()).getDirectoryHandle("synq-modelos", { create: true }), nomeA = (k) => encodeURIComponent(String(k).replace(/^https?:\/\/[^/]+\//, "")).replace(/%/g, "_").slice(-180);
const guarda = {
  match: async (k) => { try { const d = await pasta(), n = nomeA(k); await d.getFileHandle(n + ".ok"); const f = await (await d.getFileHandle(n)).getFile(); return new Response(f, { headers: { "content-length": String(f.size) } }); } catch { return undefined; } },
  put: async (k, r) => { const d = await pasta(), n = nomeA(k); try { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await r.body.pipeTo(w); const f = await (await d.getFileHandle(n)).getFile(), esp = +r.headers.get("content-length"); if (esp && f.size < esp && !r.headers.get("content-encoding")) throw new Error("incompleto"); await d.getFileHandle(n + ".ok", { create: true }); navigator.storage.persist?.().catch(() => {}); } catch (e) { console.warn("modelo não guardado:", e.message); await d.removeEntry(n).catch(() => {}); } },
};
// Modelo que saiu de uso não fica ocupando o disco da empresa.
async function varrer(id) { const d = await pasta(), fica = [id, ...Object.values(MODELOS).map((m) => m.id), "onnx-community/wespeaker", "Xenova/yolos"].map(nomeA); for await (const n of d.keys()) if (!fica.some((f) => n.includes(f))) await d.removeEntry(n).catch(() => {}); }
export const temPlaca = async () => { try { const a = await navigator.gpu?.requestAdapter(); return a ? { f16: a.features.has("shader-f16") } : null; } catch { return null; } };
async function abrir(m) {
  if (fala && qual === m) return; const t = await lib(), M = MODELOS[m], placa = await temPlaca(), P = {};
  if (!placa && !M.cpu) throw new Error("placa"); if (fala) { await fala.dispose?.(); fala = null; }
  const dtype = { ...(placa ? M.gpu : M.cpu) }; if (placa && !placa.f16) for (const k in dtype) dtype[k] = { fp16: "fp32", q4f16: "q4" }[dtype[k]] || dtype[k];
  fala = await t.pipeline("automatic-speech-recognition", M.id, { device: placa ? "webgpu" : "wasm", dtype, progress_callback: (p) => { if (p.status !== "progress") return; P[p.file] = [p.loaded || 0, p.total || 0]; const [a, b] = Object.values(P).reduce((s, v) => [s[0] + v[0], s[1] + v[1]], [0, 0]); if (b > 5e6) diz("baixa", { feito: a, total: b }); } });
  qual = m; diz("pronto", { placa: !!placa }); varrer(M.id).catch(() => {});
}
// Assinatura de cada voz (WeSpeaker): serve para saber quem fala em cada trecho.
let voz = null; const abrirVoz = async () => (voz ??= (async () => { const t = await lib(), id = "onnx-community/wespeaker-voxceleb-resnet34-LM"; return [await t.AutoProcessor.from_pretrained(id), await t.AutoModel.from_pretrained(id, { device: "wasm", dtype: "fp32" })]; })().catch((e) => { voz = null; throw e; }));
// Onde estão as pessoas na imagem (YOLOS): serve para a câmera acompanhar no corte vertical.
let olho = null; const abrirOlho = async () => (olho ??= (async () => { const t = await lib(); return t.pipeline("object-detection", "Xenova/yolos-tiny", { device: "wasm", dtype: "q8" }); })().catch((e) => { olho = null; throw e; }));
async function ouvirNovo(audio, language) {
  const p = fala.processor, ent = await p(audio, { language, transcript_mode: "verbatim" }), g = await fala.model.generate({ ...ent, return_dict_in_generate: true, return_alignment_logits: true });
  await g.past_key_values.dispose(); const text = p.decode(g.sequences[0].tolist(), { skip_special_tokens: true }).trim(), L = g.alignment_logits;
  // Em números de 16 bits alguns instantes estouram e perdem o valor. Cada um copia o instante anterior; sem isso, o tempo das palavras do pedaço inteiro se perde.
  for (const t of Object.values(L)) { const d = t.data, c = t.dims.at(-1); for (let i = 0; i < d.length; i++) if (!Number.isFinite(d[i])) d[i] = d[i] === -Infinity ? -65000 : i >= c ? d[i - c] : -20; }
  const r = p.align_word_timestamps(text, L, language); return { text, chunks: r.chunks };
}
self.onmessage = async ({ data: x }) => {
  try {
    if (x.tipo === "abrir") return await abrir(x.modelo);
    if (x.tipo === "ouvir") {
      await abrir(x.modelo); const r = MODELOS[x.modelo].novo ? await ouvirNovo(x.audio, x.idioma || null) : await fala(x.audio, { language: x.idioma || undefined, task: "transcribe", return_timestamps: "word", chunk_length_s: 0, num_beams: 1 });
      diz("ouviu", { n: x.n, palavras: (r.chunks || []).map((c) => [c.text, c.timestamp[0], c.timestamp[1]]), texto: r.text });
    }
    if (x.tipo === "voz") { const L = 96000, i = Math.max(0, (x.audio.length - L) >> 1), [p, m] = await abrirVoz(), o = await m(await p(x.audio.slice(i, i + L))), v = Object.values(o).at(-1).data; let n = 0; for (const a of v) n += a * a; n = Math.sqrt(n) || 1; diz("voz", { n: x.n, v: Float32Array.from(v, (a) => a / n) }); }
    if (x.tipo === "pessoas") { const f = await abrirOlho(), t = await lib(), L = await f(new t.RawImage(x.px, x.w, x.h, 4).rgb(), { threshold: .6, percentage: true }); diz("pessoas", { n: x.n, L: L.filter((o) => o.label === "person").map((o) => [o.box.xmin, o.box.ymin, o.box.xmax, o.box.ymax].map((v) => +v.toFixed(3))) }); }
  } catch (e) { diz("erro", { n: x.n, erro: e.message === "placa" ? "placa" : /fetch|network|motor/i.test(e.message) ? "rede" : String(e.message || e).slice(0, 300) }); }
};
