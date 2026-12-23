// Versão leve do filme: o próprio navegador converte para MP4 1080p, que abre rápido e gasta pouco do limite diário do Drive.
const LARG = 1920, ALT = 1080, TAXA = 8e6;
const lib = () => import("../vendor/mediabunny-1.66.8.js");
export const podeConverter = () => typeof VideoEncoder === "function" && typeof VideoDecoder === "function";
// Acima de 12 Mb/s o 4G trava e poucas exibições já esgotam o limite do Drive.
export const pesado = (bytes, seg, altura = 0) => (seg > 0 && bytes * 8 / seg > 12e6) || altura > 1200;

const erro = (m, code) => Object.assign(new Error(m), { code });
async function destino(m) {
  // Grava em um arquivo temporário do navegador: filme longo não cabe na memória.
  try {
    const raiz = await navigator.storage.getDirectory(), nome = `leve-${crypto.randomUUID()}.mp4`, arq = await raiz.getFileHandle(nome, { create: true });
    if (!arq.createWritable) { await raiz.removeEntry(nome); throw 0; }
    const w = await arq.createWritable(); let fechado = false;
    const alvo = new m.StreamTarget(new WritableStream({ write: (p) => w.write(p), close: () => { fechado = true; return w.close(); }, abort: async () => { fechado = true; await w.abort().catch(() => {}); } }), { chunked: true });
    return { alvo, pega: () => arq.getFile(), limpa: async () => { if (!fechado) await w.abort().catch(() => {}); await raiz.removeEntry(nome).catch(() => {}); } };
  } catch { const alvo = new m.BufferTarget(); return { alvo, pega: async () => new Blob([alvo.buffer], { type: "video/mp4" }), limpa: async () => {} }; }
}
/* origem: um File, ou { url, buscar } para ler do Drive aos pedaços.
   Devolve null quando o arquivo já é leve, ou { arquivo, limpa }. */
export async function criarLeve(origem, { sinal, anda, sempre = false } = {}) {
  if (!podeConverter()) throw erro("Este navegador não converte vídeo. Use o Chrome ou o Edge atualizado no computador.", "navegador");
  const m = await lib(); sinal?.throwIfAborted();
  const fonte = origem instanceof Blob ? new m.BlobSource(origem) : new m.UrlSource(origem.url, { fetchFn: origem.buscar });
  const input = new m.Input({ source: fonte, formats: m.ALL_FORMATS }); let d = null, conv = null; const parar = () => conv?.cancel().catch(() => {});
  try {
    const v = await input.getPrimaryVideoTrack().catch(() => null); if (!v) throw erro("Este arquivo não é um vídeo que o navegador consiga ler. Exporte em MP4 (H.264).", "formato");
    const [w, h, seg, st, codec] = [await v.getDisplayWidth(), await v.getDisplayHeight(), await v.computeDuration(), await v.computePacketStats(120), await v.getCodec()];
    const bytes = origem instanceof Blob ? origem.size : origem.bytes;
    if (!sempre && codec === "avc" && !pesado(bytes, seg, Math.min(w, h)) && /mp4/i.test(origem.type || "mp4")) return null;
    if (!await v.canDecode()) throw erro("O navegador não abre este formato de vídeo, então o cliente também não vai conseguir. Exporte em MP4 (H.264).", "formato");
    const caixa = w >= h ? [LARG, ALT] : [ALT, LARG], k = Math.min(1, caixa[0] / w, caixa[1] / h), par = (n) => Math.max(2, Math.round(n * k / 2) * 2);
    d = await destino(m); const output = new m.Output({ format: new m.Mp4OutputFormat({ fastStart: "reserve" }), target: d.alvo });
    conv = await m.Conversion.init({ input, output, tracks: "primary", showWarnings: false,
      video: { width: par(w), height: par(h), fit: "contain", codec: "avc", bitrate: TAXA, forceTranscode: true, keyFrameInterval: 2, maximumPacketCount: Math.ceil(seg * Math.max(st.averagePacketRate, 24) * 1.2) + 300 },
      audio: async (a) => ({ codec: "aac", bitrate: 192000, maximumPacketCount: Math.ceil(await a.computeDuration() * Math.max(48000, await a.getSampleRate()) / 1024 * 1.2) + 300 }) });
    if (!conv.isValid || conv.discardedTracks.some((x) => x.track.type === "audio" && x.reason !== "max_track_count_of_type_reached" && x.reason !== "discarded_by_user")) throw erro("Não consegui converter este arquivo aqui. Exporte uma versão em MP4 (H.264, 1080p) e envie em “Mais opções”.", "formato");
    conv.onProgress = (p) => anda?.(Math.min(1, p)); sinal?.addEventListener("abort", parar, { once: true }); sinal?.throwIfAborted();
    await conv.execute(); sinal?.throwIfAborted();
    const b = await d.pega(), arquivo = new File([b], "leve.mp4", { type: "video/mp4" }), limpa = d.limpa; if (!arquivo.size) throw erro("A conversão saiu vazia. Tente de novo."); d = null;
    return { arquivo, limpa };
  } catch (x) { if (sinal?.aborted) throw new DOMException("", "AbortError"); throw x; }
  finally { sinal?.removeEventListener("abort", parar); await d?.limpa(); input.dispose?.(); }
}
