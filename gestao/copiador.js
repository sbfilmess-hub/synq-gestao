// Copia um cartão para um ou mais discos e confere cada arquivo. Não mexe na tela e não usa a internet: tudo acontece neste computador.
// Nunca apaga nem substitui um arquivo diferente que já exista: a cópia nova ganha outro nome.
const PEDACO = 8 * 1024 * 1024, LIXO = /^(\._.*|\.DS_Store|\.Spotlight-V100|\.Trashes|\.fseventsd|\.TemporaryItems|\.DocumentRevisions-V100|System Volume Information|\$RECYCLE\.BIN|Thumbs\.db|desktop\.ini)$/i;
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join(""), sha = async (b) => hex(await crypto.subtle.digest("SHA-256", b));
export const nomePasta = (s) => String(s || "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().replace(/^\.+|[. ]+$/g, "").slice(0, 80);
export class Parou extends Error {}

export async function listar(dir, base = [], L = [], vez = () => {}) {
  for await (const [nome, x] of dir.entries()) { if (LIXO.test(nome)) continue; if (x.kind === "directory") await listar(x, [...base, nome], L, vez); else { L.push({ nome, base, x, tam: (await x.getFile()).size }); if (L.length % 50 === 0) vez(L.length); } }
  return L;
}
const motivo = (x) => (x?.name === "QuotaExceededError" ? "O disco ficou sem espaço." : x?.name === "NotAllowedError" ? "O navegador não deixou gravar neste disco." : ["NotFoundError", "NotReadableError", "InvalidStateError"].includes(x?.name) ? "O disco parou de responder. Confira o cabo." : "Não foi possível gravar neste disco.");
const outro = (nome, n) => { if (n < 2) return nome; const i = nome.lastIndexOf("."); return i > 0 ? `${nome.slice(0, i)} (${n})${nome.slice(i)}` : `${nome} (${n})`; };
const achar = async (dir, nome) => { try { return await dir.getFileHandle(nome); } catch (x) { if (x.name === "NotFoundError") return null; throw x; } };

// Lê o arquivo de volta e compara cada pedaço com o original.
async function igual(h, tam, S, ver, sinal) {
  const f = await h.getFile(); if (f.size !== tam) return false;
  for (let i = 0; i < S.length; i++) { ver(); if (sinal.parar) throw new Parou(); const b = await f.slice(i * PEDACO, Math.min(tam, (i + 1) * PEDACO)).arrayBuffer(); if (await sha(b) !== S[i]) return false; sinal.andou(b.byteLength); }
  return true;
}

// destinos: [{ nome, dir }]. Devolve o que aconteceu em cada disco. "ao" recebe o andamento.
export async function copiar({ origem, destinos, caminho, ao = () => {}, sinal = {} }) {
  ao({ fase: "lendo", vistos: 0 }); const L = await listar(origem, [], [], (n) => ao({ fase: "lendo", vistos: n })); if (!L.length) throw new Error("vazio");
  const bytes = L.reduce((a, x) => a + x.tam, 0), D = destinos.map((d) => ({ ...d, erro: "", certos: 0, ja: 0, outros: 0, ruins: [] })), ruins = [], total = bytes * (1 + D.length) || 1; let feito = 0, n = 0, nome = "", seguidas = 0;
  const conta = () => ao({ fase: "copiando", feito, total, n, arquivos: L.length, nome, bytes }); sinal.andou = (b) => { feito += b; conta(); };
  for (const d of D) try { let p = d.dir; for (const x of caminho) p = await p.getDirectoryHandle(x, { create: true }); d.base = p; } catch (x) { d.erro = motivo(x); }
  const vivos = () => D.filter((d) => !d.erro), linhas = [];
  for (const a of L) {
    if (sinal.parar) throw new Parou(); if (!vivos().length) break; n++; nome = [...a.base, a.nome].join("/"); const antes = feito; conta();
    // 1. Em cada disco: o arquivo já existe? Um arquivo vazio é resto de uma cópia interrompida e pode ser refeito.
    const V = []; for (const d of vivos()) try { let p = d.base; for (const x of a.base) p = await p.getDirectoryHandle(x, { create: true }); const j = await achar(p, a.nome), t = j ? (await j.getFile()).size : -1; V.push({ d, p, j, livre: !j || (t === 0 && a.tam > 0), mesmo: t === a.tam }); } catch (x) { d.erro = motivo(x); }
    // 2. Lê o original uma vez só e grava em todos ao mesmo tempo.
    const S = []; for (const v of V) if (v.livre) try { v.j = await v.p.getFileHandle(a.nome, { create: true }); v.w = await v.j.createWritable(); } catch (x) { v.d.erro = motivo(x); }
    try {
      const f = await a.x.getFile();
      for (let i = 0; i < f.size; i += PEDACO) { if (sinal.parar) throw new Parou(); const b = await f.slice(i, i + PEDACO).arrayBuffer(); const [s] = await Promise.all([sha(b), ...V.filter((v) => v.w && !v.d.erro).map((v) => v.w.write(b).catch((x) => { v.d.erro = motivo(x); }))]); S.push(s); feito += b.byteLength; conta(); }
      if (f.size !== a.tam) throw new Error("mudou"); seguidas = 0;
    } catch (x) {
      for (const v of V) if (v.w) await v.w.abort().catch(() => {});
      if (x instanceof Parou) throw x; ruins.push(nome); feito = antes + a.tam * (1 + D.length); if (++seguidas >= 3) throw Object.assign(new Error("cartao"), { ruins, D, L }); continue;
    }
    // 3. Fecha, lê de volta e compara. Se não bater, tenta mais uma vez. Se já havia outro arquivo com o mesmo nome, guarda ao lado.
    await Promise.all(V.map(async (v) => {
      if (v.d.erro) return; const d = v.d, ver = () => { if (d.erro) throw new Error("erro"); };
      const gravar = async (h) => { const w = await h.createWritable(), f = await a.x.getFile(); try { for (let i = 0; i < f.size; i += PEDACO) { if (sinal.parar) throw new Parou(); await w.write(await f.slice(i, i + PEDACO).arrayBuffer()); } await w.close(); } catch (x) { await w.abort().catch(() => {}); throw x; } };
      try {
        if (v.w) { await v.w.close(); let ok = await igual(v.j, a.tam, S, ver, sinal); if (!ok) { await gravar(v.j); ok = await igual(v.j, a.tam, S, ver, sinal); } ok ? d.certos++ : d.ruins.push(nome); return; }
        if (v.mesmo && await igual(v.j, a.tam, S, ver, sinal)) { d.ja++; d.certos++; return; }
        for (let k = 2; k < 100; k++) { const m = outro(a.nome, k), j = await achar(v.p, m), t = j ? (await j.getFile()).size : -1; if (j && t > 0 && !(t === a.tam && await igual(j, a.tam, S, ver, sinal))) continue; if (!j || (t === 0 && a.tam > 0)) { const h = await v.p.getFileHandle(m, { create: true }); await gravar(h); if (!await igual(h, a.tam, S, ver, sinal)) { d.ruins.push(nome); return; } } d.outros++; d.certos++; return; }
        d.ruins.push(nome);
      } catch (x) { if (x instanceof Parou) throw x; d.erro ||= motivo(x); }
    }));
    linhas.push(`${await sha(new TextEncoder().encode(S.join("")))}  ${a.tam}  ${nome}`); feito = antes + a.tam * (1 + D.length); conta();
  }
  if (sinal.parar) throw new Parou();
  const bons = D.filter((d) => !d.erro && !d.ruins.length && !ruins.length && d.certos === L.length), agora = new Date();
  const rel = [`Conferência de backup, SYNQ Gestão`, `Data: ${agora.toLocaleString("pt-BR")}`, `Pasta: ${caminho.join("/")}`, `Arquivos: ${L.length}`, `Tamanho: ${bytes} bytes`, `Arquivos que não puderam ser lidos: ${ruins.length ? ruins.join(", ") : "nenhum"}`, "", "Código de conferência, tamanho e arquivo:", ...linhas, ""].join("\r\n");
  for (const d of bons) try { const h = await d.base.getFileHandle(`Conferencia SYNQ ${agora.toISOString().slice(0, 19).replace(/[:T]/g, "-")}.txt`, { create: true }), w = await h.createWritable(); await w.write(rel); await w.close(); } catch (x) { console.error("relatório", x.name); }
  return { arquivos: L.length, bytes, ruins, D, copias: bons.length };
}
