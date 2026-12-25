// Leitura econômica do banco. O navegador guarda uma cópia criptografada dos registros e, ao abrir, busca só o que mudou.
// A chave fica no banco: quem perde o acesso à empresa não consegue mais abrir a cópia. Na dúvida, lê tudo de novo.
const DIA = 864e5, VALE = 30 * DIA, FOLGA = DIA;   // a folga cobre relógios errados entre aparelhos
const porId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function sincronia({ F, loja, ocupado = () => false, agora = Date.now, fora = () => !navigator.onLine }) {
  const guardar = [], tiras = {}, fins = []; let morto = false;
  // Entrega a lista inteira a cada mudança, igual a ouvir a coleção toda.
  const ouvir = async (nome, colecao, entrega, erro) => {
    let M = new Map(), cheio = 0, visto = 0,
      certo = false, parar = () => {}, vez = 0;   // cheio: última leitura completa; visto: última vez em que a cópia foi conferida com o banco
    const guarda = () => { clearTimeout(vez); vez = setTimeout(() => { if (!morto && certo && !ocupado()) loja.gravar(nome, { cheio, visto, L: [...M.values()] }).catch(() => {}); }, 1500); };
    const mostra = () => entrega([...M.values()].sort(porId));
    fins.push(() => { clearTimeout(vez); parar(); }); guardar.push(guarda); tiras[nome] = (id) => { if (M.delete(id)) { mostra(); guarda(); } };   // apagado de vez: a consulta do que mudou não avisa
    // Saiu da consulta do que mudou: foi apagado ou uma gravação recusada voltou atrás. O banco é que diz.
    const confere = (d) => F.getDoc(d.ref).then((x) => { if (morto) return; x.exists() ? M.set(d.id, { ...x.data(), id: d.id }) : M.delete(d.id); mostra(); guarda(); }, () => {});
    // O Firebase pode entregar parte dos registros antes de dizer que a lista está completa. Só confia depois desse aviso;
    // sem internet, segue com o que tiver.
    const seguir = (q, tudo) => new Promise((ok, no) => {
      let limpo = !tudo, pronto = false, espera = 0;
      const abre = () => { if (pronto || morto) return; pronto = true; clearTimeout(espera); if (tudo) mostra(); ok(); };
      parar = F.onSnapshot(q, { includeMetadataChanges: true }, (s) => {
        if (morto) return; if (!limpo) { M = new Map(); limpo = true; }
        const L = s.docChanges(), doBanco = !s.metadata.fromCache;
        for (const c of L) c.type === "removed" ? (tudo ? M.delete(c.doc.id) : confere(c.doc)) : M.set(c.doc.id, { ...c.doc.data(), id: c.doc.id });
        if (doBanco) { visto = agora(); if (tudo) { cheio ||= agora(); certo = true; } }
        if (!pronto) { if (doBanco || fora()) abre(); else espera ||= setTimeout(abre, 4000); } else if (L.length && (tudo || certo)) mostra();
        if (doBanco && !s.metadata.hasPendingWrites) guarda();
      }, (x) => { clearTimeout(espera); no(x); if (!morto) erro(x); });
    });
    const salvo = await loja.ler(nome).catch(() => null), t = agora(); if (morto) return;
    if (salvo?.L?.length && salvo.cheio <= t && t - salvo.cheio < VALE && salvo.visto <= t && salvo.L.every((x) => x.id)) try {
      M = new Map(salvo.L.map((x) => [x.id, x])); cheio = salvo.cheio;
      const [, n] = await Promise.all([seguir(F.query(colecao, F.where("mudou", ">", new Date(salvo.visto - FOLGA).toISOString())), false), F.getCountFromServer(colecao)]);
      if (n.data().count !== M.size) throw new Error("contagem");   // algo foi apagado de vez ou escapou
      if (morto) return; certo = true; mostra(); guarda(); return;
    } catch (x) { if (morto) return; if (x?.code === "permission-denied" || x?.code === "resource-exhausted") throw x; parar(); cheio = 0; certo = false; }
    await seguir(colecao, true);
  };
  return { ouvir, gravou: () => guardar.forEach((f) => f()), tirar: (nome, id) => tiras[nome]?.(id), parar: () => { morto = true; fins.forEach((f) => f()); } };
}

/* ---------- onde a cópia fica: IndexedDB, sempre criptografada ---------- */
const abrir = () => new Promise((ok, no) => { const r = indexedDB.open("gestao-copia", 1); r.onupgradeneeded = () => r.result.createObjectStore("c"); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error || new Error("copia")); });
const usar = async (modo, f) => { const b = await abrir(); try { return await new Promise((ok, no) => { const t = b.transaction("c", modo), r = f(t.objectStore("c")); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { b.close(); } };
export const novaChave = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
export const chaveProducao = async (c) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("producao|" + c)))));
export const temCopia = () => usar("readonly", (s) => s.count()).then((n) => n > 0, () => false);
export const limparCopia = () => usar("readwrite", (s) => s.clear()).catch(() => {});
export async function lojaLocal(dono, chave) {
  const K = await crypto.subtle.importKey("raw", Uint8Array.from(atob(chave), (c) => c.charCodeAt(0)), "AES-GCM", false, ["encrypt", "decrypt"]), ad = (n) => new TextEncoder().encode(dono + "|" + n);
  // Outra pessoa ou empresa usou este navegador antes: a cópia dela não fica.
  await usar("readwrite", (s) => { const r = s.getAllKeys(); r.onsuccess = () => r.result.forEach((k) => String(k).startsWith(dono + "|") || s.delete(k)); });
  return {
    ler: async (n) => { const x = await usar("readonly", (s) => s.get(dono + "|" + n)); return x ? JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: x.iv, additionalData: ad(n) }, K, x.d))) : null; },
    gravar: async (n, v) => { const iv = crypto.getRandomValues(new Uint8Array(12)), d = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: ad(n) }, K, new TextEncoder().encode(JSON.stringify(v))); await usar("readwrite", (s) => s.put({ iv, d }, dono + "|" + n)); },
  };
}
