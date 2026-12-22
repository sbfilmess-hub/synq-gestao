// Galeria com senha: o que é particular vai para o banco criptografado (AES-256). A chave nasce da senha digitada,
// que nunca é gravada no link. Quem tem só o link recebe um texto ilegível, mesmo lendo o banco direto.
const VOLTAS = 600000, txt = new TextEncoder();
const para64 = (b) => { let s = ""; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
const de64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const aes = (chave) => crypto.subtle.importKey("raw", de64(chave), "AES-GCM", false, ["encrypt", "decrypt"]);
const limpa = (t) => String(t).trim().toLowerCase(); // copiar do WhatsApp costuma trazer espaço, e o celular põe maiúscula
const DENTRO = ["date", "venue", "message", "heroId", "heroBackground", "heroCover", "heroStart", "videos", "fotos", "escolha", "semBaixar"];

// O sal é o código da galeria: a mesma senha continua valendo depois de editar, e nunca repete entre galerias.
export async function chaveDaSenha(senha, galleryId) {
  const k = await crypto.subtle.importKey("raw", txt.encode(limpa(senha)), "PBKDF2", false, ["deriveBits"]);
  return para64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: txt.encode("galeria:" + galleryId), iterations: VOLTAS }, k, 256));
}
// Recebe o documento público e devolve a versão que pode ir para o banco.
export async function fecharLink(d) {
  if (!d.galleryPassword) return { ...d, galleryPassword: "", fechado: null };
  const iv = crypto.getRandomValues(new Uint8Array(12)), chave = await chaveDaSenha(d.galleryPassword, d.galleryId);
  const dados = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aes(chave), txt.encode(JSON.stringify(Object.fromEntries(DENTRO.map((k) => [k, d[k]])))));
  return { ...d, date: "", venue: "", message: "", heroId: "", heroBackground: "", heroCover: "", heroStart: 0, videos: [], ...("fotos" in d ? { fotos: "", escolha: 0, semBaixar: false } : {}), galleryPassword: "", fechado: { iv: para64(iv), dados: para64(dados) } };
}
// Com a chave errada, dá erro.
export async function abrirLink(d, chave) {
  const x = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: de64(d.fechado.iv) }, await aes(chave), de64(d.fechado.dados))));
  return { ...d, ...Object.fromEntries(DENTRO.map((k) => [k, x[k] ?? d[k] ?? ""])), fechado: null };
}
