import { firebaseConfig, googleDriveConfig } from "./firebase-config.js";
import { fecharLink, abrirLink, chaveDaSenha } from "./fechadura.js?v=68";
import { vestir, fundo, logotipo, contatos } from "./visual.js?v=68";
import { lerFotos, urlFoto, gradeFotos, abrirFoto, painelBaixar } from "./fotos.js?v=68";

const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
// filmes.html usa este mesmo código com a marca da empresa assinante. Em index.html, nada muda.
const NEUTRA = document.documentElement.hasAttribute("data-neutra");
const DEMO_G = NEUTRA && new URLSearchParams(location.search).has("demo"); // demonstração do sistema de gestão: lê só o que está neste navegador
const demoShare = (t) => { let d; try { d = JSON.parse(localStorage.getItem("gestao-demo-galerias"))?.[t]; } catch {} return { exists: () => !!d, data: () => d }; };
let BRAND = NEUTRA ? "Galeria" : "SB Filmes";
const PREVIA = NEUTRA && parent !== window && new URLSearchParams(location.search).has("previa"); // moldura de “Sua marca”, no sistema
let VISUAL = null, LOGO = ""; // identidade da empresa dona da galeria
const marcaEl = () => logotipo(LOGO, BRAND, "cx-logo-img") || h("b", { class: "cx-logo-txt" }, BRAND);
function usaVisual(d) { if (!NEUTRA) return; LOGO = d.visual?.logo || ""; VISUAL = vestir(d.visual); fundo(VISUAL, PREVIA ? "" : "tema-galeria"); }
const logoTxt = () => (NEUTRA ? [BRAND] : ["SB ", h("span", {}, "FILMES")]);

const app = document.getElementById("app");
let fb = null;          // { auth, db, fns... }
let currentUser = null;
let isAdmin = false;
let revisao = null;     // pedido de alteração aberto pelo link próprio do cliente (alteracao.js); sem ele, nada muda na galeria

// Páginas do cliente usam a identidade do sistema, clara ou escura. A TV e o painel antigo continuam escuros.
function tema(claro) {
  document.documentElement.classList.toggle("cliente", claro);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", claro && !window.temaEscuro?.() ? "#ffffff" : "#08070b");
}

function botaoTema() {
  const b = h("button", { class: "cx-redondo", onclick: () => { window.trocarTema?.(); pinta(); } }), pinta = () => { const e = !!window.temaEscuro?.(); b.title = e ? "Usar modo claro" : "Usar modo escuro"; b.setAttribute("aria-label", b.title); b.replaceChildren(icon(e ? "sol" : "lua")); };
  pinta(); return b;
}

/* ===================== utilidades ===================== */
const ICONS = {
  lua: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M20 14.200A8 8 0 019.800 4 8 8 0 1020 14.200z"/></svg>',
  sol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.5" stroke-linecap="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 15l7-7 7 7"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19v-3a6 6 0 0 1 6-6h10"/><path d="M15 5l5 5-5 5"/></svg>',
  tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 21h8M12 17v4"/></svg>',
  chevronDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 9l7 7 7-7"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  muted: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  heartFill: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  fullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
  exitFullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.5 17.5 0 0 1-3.2 4.4M6.6 6.6A17.7 17.7 0 0 0 2 12s3.5 7 10 7c1.6 0 3.1-.4 4.4-1"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H7a4 4 0 0 1-.8-7.9A5.5 5.5 0 0 1 16.9 9.5 3.5 3.5 0 0 1 17.5 19z"/></svg>',
  airplay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"/><polygon points="12 15 17 21 7 21 12 15" fill="currentColor" stroke="none"/></svg>',
};

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v; // somente para ícones internos
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const icon = (name) => h("span", { html: ICONS[name], style: { display: "contents" } });

let toastTimer;
function toast(msg, err = false) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = "toast show" + (err ? " err" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = "toast"), 3200);
}

const safeUrl = (u) => (typeof u === "string" && (/^https:\/\//i.test(u.trim()) || (DEMO_G && u.startsWith("blob:"))) ? u.trim() : "");
const bgUrl = (u) => (safeUrl(u) ? `url("${safeUrl(u).replace(/["\\\n\r]/g, "")}")` : "");

function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}

/* ===================== vídeos ===================== */
export function parseVideo(raw) {
  const url = (raw || "").trim();
  if (!url) return null;
  let m;
  if (DEMO_G && url.startsWith("blob:")) return { provider: "file", id: url };
  // Somente Google Drive (e arquivos diretos). YouTube e Vimeo não são mais usados.
  // Google Drive
  m = url.match(/(?:drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)|drive\.usercontent\.google\.com\/download\?(?:.*&)?id=)([A-Za-z0-9_-]{20,})/);
  if (m) return { provider: "drive", id: m[1] };
  // Arquivo direto (mp4, webm, m3u8...)
  if (/^https:\/\/.+\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url)) return { provider: "file", id: url };
  return null;
}

/* Vídeo de fundo: somente YouTube (não gasta a cota do Drive). Os filmes continuam só no Drive. */
function parseBackground(raw) {
  const url = (raw || "").trim();
  const m = url.match(/^(?:https?:\/\/)?(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/i);
  return m ? { provider: "youtube", id: m[1] } : null;
}

function normalizeCoverUrl(u) {
  const clean = safeUrl(u);
  if (!clean) return "";
  const m = clean.match(/drive\.google\.com\/thumbnail\?(?:.*&)?id=([A-Za-z0-9_-]{20,})/i);
  if (m) return `https://lh3.googleusercontent.com/d/${m[1]}=w2560`;
  return clean;
}
function autoCover(v) {
  if (!v) return "";
  if (v.provider === "youtube") return `https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`;
  if (v.provider === "drive") return `https://lh3.googleusercontent.com/d/${v.id}=w2560`;
  if (v.provider === "vimeo") return `https://vumbnail.com/${v.id}.jpg`;
  return "";
}
function downloadUrl(item) {
  const raw = (item.download || "").trim();
  const d = parseVideo(raw) || (raw ? null : parseVideo(item.url));
  if (d?.provider === "drive") return `https://drive.usercontent.google.com/download?id=${d.id}&export=download&confirm=t`;
  if (d?.provider === "file") return d.id;
  if (raw && safeUrl(raw) && !d) return safeUrl(raw);
  if (raw && d && d.provider !== "youtube" && d.provider !== "vimeo") return safeUrl(raw);
  return "";
}
function isAutoDownloadUrl(url) {
  return /^https:\/\/drive\.usercontent\.google\.com\/download\?/i.test(url || "");
}
/* Endereço de vídeo direto (player HTML5, fundo e AirPlay): arquivo .mp4 ou Google Drive (HTTP 206 + CORS) */
function streamUrl(item) {
  for (const raw of [item.url, item.download]) {
    const d = parseVideo((raw || "").trim());
    if (d?.provider === "file") return d.id;
    if (d?.provider === "drive") return driveStreamUrl(d.id);
  }
  return "";
}
/* Link de vídeo do Drive que a própria TV (Apple TV / Chromecast) consegue abrir sozinha:
   API do Drive com chave pública — aceita pedaços (Range), CORS e não depende do site. */
function driveStreamUrl(id) {
  const key = googleDriveConfig?.apiKey;
  return key
    ? `https://www.googleapis.com/drive/v3/files/${id}?alt=media&key=${key}`
    : `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
}
/* Motivo da falha, para o aviso do player: pede o arquivo como o player pede, lê só a resposta e para. */
async function driveFailCode(id, mediaError) {
  try {
    const r = await fetch(driveStreamUrl(id), { headers: { Range: "bytes=0-" }, referrerPolicy: "strict-origin-when-cross-origin" });
    if (r.ok) { r.body?.cancel?.(); return mediaError === 4 || mediaError === 3 ? "FORMATO" : "INTERNET"; }
    const why = await r.json().then((j) => j?.error?.errors?.[0]?.reason || "").catch(() => "");
    if (/quota|limit/i.test(why)) return "RECUSA";
    if (r.status === 404 || /notFound|permission/i.test(why)) return "ACESSO";
    return "DRIVE " + r.status;
  } catch {
    // A recusa do Google (limite do arquivo ou bloqueio da rede) chega sem CORS e parece queda: se o arquivo existe e está liberado, foi recusa.
    try {
      const r = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?fields=id&key=${googleDriveConfig.apiKey}`);
      return r.ok ? "RECUSA" : r.status === 404 ? "ACESSO" : "DRIVE " + r.status;
    } catch { return "REDE"; }
  }
}
const FALHAS = {
  RECUSA: "O Google não liberou o filme para esta internet agora. Tente em outra conexão, como o 4G do celular, ou volte mais tarde.",
  FORMATO: "Este aparelho não conseguiu tocar o arquivo. Tente em outro navegador ou baixe o filme.",
  ACESSO: "O arquivo não está liberado. Avise quem enviou a galeria para você.",
  INTERNET: "A conexão está instável. Confira a internet e tente de novo.",
  REDE: "Sem resposta agora. Confira a internet e tente de novo.",
};
const driveAltUrl = (id) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
const coverOf = (item) => normalizeCoverUrl(item?.cover) || autoCover(parseVideo(item?.url));
function applyCover(el, item, customCover = "", fallbackBg = "") {
  const explicit = normalizeCoverUrl(customCover || item?.cover);
  const v = item ? parseVideo(item.url) : null;
  const cover = explicit || autoCover(v);
  if (!cover) { if (fallbackBg) el.style.background = fallbackBg; return; }
  el.style.backgroundImage = bgUrl(cover);
  if (!explicit && v?.provider === "youtube") {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth < 200) el.style.backgroundImage = bgUrl(`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`);
    };
    img.src = cover;
  }
}

// Espera a capa chegar com a tela clara de "Abrindo a galeria…": montar antes deixava a galeria preta até a foto carregar.
// Foto do Drive ganha por baixo uma versão pequena, que chega primeiro. Passado o limite, a galeria abre do mesmo jeito.
function capaChegou(el, limite = 2500) {
  const u = el.style.backgroundImage.match(/^url\(["']?(.+?)["']?\)$/)?.[1];
  if (!u) return Promise.resolve();
  const leve = /^https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]+=w2560$/.test(u) ? u.replace(/2560$/, "640") : "";
  if (leve) el.style.backgroundImage = `${bgUrl(u)}, ${bgUrl(leve)}`;
  const vem = (x) => { const i = new Image(); i.src = x; return i.decode(); };
  return Promise.race([Promise.any([u, leve].filter(Boolean).map(vem)).catch(() => {}), new Promise((ok) => setTimeout(ok, limite))]);
}

function playerEmbed(v) {
  if (v.provider === "youtube")
    return `https://www.youtube.com/embed/${v.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&vq=hd2160`;
  if (v.provider === "drive") return `https://drive.google.com/file/d/${v.id}/preview`;
  if (v.provider === "vimeo") return `https://player.vimeo.com/video/${v.id}?autoplay=1&title=0&byline=0&portrait=0${v.hash ? "&h=" + v.hash : ""}`;
  return "";
}

/* ===================== Firebase ===================== */
async function initFirebase() {
  const [{ initializeApp }, authMod, fsMod] = await Promise.all([
    import(SDK + "firebase-app.js"),
    import(SDK + "firebase-auth.js"),
    import(SDK + "firebase-firestore.js"),
  ]);
  const fapp = initializeApp(firebaseConfig);
  // Sem getAuth: no iPhone ele carrega uma janela do Google, que não usamos, antes de abrir a galeria.
  const auth = authMod.initializeAuth(fapp, { persistence: [authMod.browserLocalPersistence, authMod.indexedDBLocalPersistence, authMod.browserSessionPersistence] });
  const db = fsMod.getFirestore(fapp);
  fb = { initializeApp, fapp, auth, db, ...authMod, ...fsMod };
}

async function createClientWithRollback(email, password, onCreated) {
  // Usa uma instância secundária para não deslogar o administrador.
  // Se salvar a galeria ou o convite falhar, apaga o usuário recém-criado para não deixar conta órfã.
  const name = "secondary-" + Date.now();
  const sec = fb.initializeApp(firebaseConfig, name);
  const secAuth = fb.getAuth(sec);
  let cred = null;
  let created = false;
  try {
    cred = await fb.createUserWithEmailAndPassword(secAuth, email, password);
    const uid = cred.user.uid;
    const result = await onCreated(uid);
    created = true;
    await fb.signOut(secAuth);
    return result;
  } catch (e) {
    if (cred && !created) {
      try { await fb.deleteUser(cred.user); } catch {}
    }
    try { await fb.signOut(secAuth); } catch {}
    throw e;
  } finally {
    try { const { deleteApp } = await import(SDK + "firebase-app.js"); await deleteApp(sec); } catch {}
  }
}

function authError(e) {
  const c = e?.code || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")) return "E-mail ou senha incorretos.";
  if (c.includes("too-many-requests")) return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
  if (c.includes("email-already-in-use")) return "Já existe uma conta com esse e-mail.";
  if (c.includes("weak-password") || c.includes("password-does-not-meet")) return "A senha precisa ter pelo menos 8 caracteres.";
  if (c.includes("invalid-email")) return "E-mail inválido.";
  if (c.includes("network")) return "Sem conexão. Verifique sua internet.";
  if (/verification-code|code-expired|totp/.test(c)) return "Código incorreto ou vencido. Entre de novo e use o código que está na tela agora.";
  if (c.includes("permission-denied")) return "Sem permissão para essa ação.";
  return "Algo deu errado. Tente novamente.";
}

/* ===================== roteamento ===================== */
const RESERVED_ROUTES = new Set(["", "admin", "tv", "parear", "convite", "galeria", "cliente", "novo", "todos", "g"]);
const LAST_GALLERY_KEY = "sb-last-gallery";
const SHARE_URL = (token) => location.origin + location.pathname + (DEMO_G ? "?demo=1" : "") + "#" + token;
let pairingBusy = false;

function closeAllOverlays() {
  document.querySelectorAll(".overlay").forEach((ov) => closeOverlay(ov, ov._onClose, true));
}
let previaFeita = "";
if (PREVIA) {
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.source !== parent || !e.data?.previa || !e.data.g) return;
    const g = e.data.g, { visual, ...resto } = g, id = JSON.stringify([resto, visual?.logo, visual?.frase, visual?.site, visual?.insta]); BRAND = g.marca || "Galeria"; usaVisual(g);
    if (id !== previaFeita) { previaFeita = id; stopHero(); closeAllOverlays(); renderGallery("previa", false, false, "", g); }
  });
  addEventListener("click", (e) => { if (e.target.closest("a,button")) { e.preventDefault(); e.stopPropagation(); } }, true);
}
function route() {
  if (PREVIA) return parent.postMessage({ previa: "pronta" }, location.origin);
  stopHero();
  stopTV();
  closeAllOverlays();
  revisao?.sair(); revisao = null;
  const hash = location.hash.replace(/^#\/?/, "");
  const [page, id] = hash.split("/");
  if (page === "convite" && id) return renderInvite(id);
  if (page === "g" && id) return renderDirectGallery(id);
  if (page && !RESERVED_ROUTES.has(page)) return renderDirectGallery(page, id);
  if (NEUTRA && !["tv", "parear"].includes(page) && !IS_RECEIVER && (page === "admin" || !currentUser?.isAnonymous)) return renderPrivateHome(); // sem painel nesta página
  if (!currentUser) {
    if (page === "admin") return renderLogin();
    if (page === "tv" || IS_RECEIVER) return startTV();
    if (page === "parear" && id) return pairFromLink(id);
    return renderPrivateHome();
  }
  // navegador que já foi usado como TV: o link do painel abre o login, não o QR code
  if (currentUser.isAnonymous && page === "admin") return renderLogin();
  if (currentUser.isAnonymous) return renderTV();
  if (page === "parear" && id) return pairFromLink(id);
  if (isAdmin) {
    if (page === "todos") return renderAll({ asAdmin: true });
    if (page === "galeria" && id) return renderGallery(id, true);
    if (page === "cliente" && id) return renderEditor(id);
    if (page === "novo") return renderEditor(null);
    return renderAdmin();
  }
  return renderGallery(currentUser.uid, false);
}
window.addEventListener("hashchange", route);
window.addEventListener("popstate", () => {
  const ovs = document.querySelectorAll(".overlay");
  const ov = ovs[ovs.length - 1];
  if (ov) closeOverlay(ov, ov._closing || ov._onClose, true);
});
const go = (path) => { if (location.hash === "#/" + path) route(); else location.hash = "/" + path; };

function mount(...nodes) {
  app.replaceChildren(...nodes.flat().filter((n) => n != null && n !== false));
  window.scrollTo(0, 0);
}

/* ===================== login ===================== */
/* ===================== app na tela inicial (iPhone e Android) ===================== */
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js?v=39").catch(() => {});
const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const SHARE_IOS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
async function installApp() {
  if (deferredInstall) {
    deferredInstall.prompt();
    try { const r = await deferredInstall.userChoice; if (r.outcome === "accepted") toast("App adicionado à tela inicial!"); } catch {}
    deferredInstall = null;
    return;
  }
  let ov;
  const steps = IS_IOS
    ? [h("li", {}, "Toque no botão Compartilhar ", h("span", { html: SHARE_IOS }), " (na barra do Safari, embaixo ou em cima)."),
       h("li", {}, "Role a lista e toque em ", h("b", {}, "Adicionar à Tela de Início"), "."),
       h("li", {}, "Toque em ", h("b", {}, "Adicionar"), ". Pronto: o ícone SB Filmes fica junto dos seus apps.")]
    : [h("li", {}, "Toque no menu ", h("b", {}, "⋮"), " do navegador (canto de cima)."),
       h("li", {}, "Toque em ", h("b", {}, "Adicionar à tela inicial"), " ou ", h("b", {}, "Instalar app"), "."),
       h("li", {}, "Confirme. O ícone SB Filmes fica junto dos seus apps.")];
  const inApp = /Instagram|FBAN|FBAV|WhatsApp/i.test(UA);
  const note = IS_IOS && (!/Safari/.test(UA) || /CriOS|FxiOS/.test(UA) || inApp)
    ? h("p", { class: "note" }, "Se não aparecer a opção, abra este link no Safari.")
    : (IS_ANDROID && inApp ? h("p", { class: "note" }, "Se não aparecer a opção, abra este link no Chrome.") : null);
  const d = h("div", { class: "dialog tv-dialog install" },
    h("button", { class: "icon-btn close", "aria-label": "Fechar", onclick: () => closeOverlay(ov) }, icon("close")),
    h("img", { src: "icons/icon-192.png", alt: "", class: "install-icon" }),
    h("h3", {}, "SB Filmes no seu celular"),
    h("p", { class: "note", style: { margin: 0 } }, "Deixe seus filmes a um toque, como um app:"),
    h("ol", { class: "install-steps" }, steps), note);
  ov = overlay(d);
}
function maybeInstallBanner() {
  if (NEUTRA || isStandalone() || (!IS_IOS && !IS_ANDROID)) return;
  try { if (localStorage.getItem("sb-install-dismissed")) return; } catch {}
  const close = () => { banner.remove(); try { localStorage.setItem("sb-install-dismissed", "1"); } catch {} };
  const banner = h("div", { class: "install-banner" },
    h("img", { src: "icons/icon-192.png", alt: "" }),
    h("div", {}, h("b", {}, "Adicionar à tela inicial"), h("span", {}, "Seus filmes a um toque, como um app")),
    h("button", { class: "pill-btn", onclick: () => { close(); installApp(); } }, "Adicionar"),
    h("button", { class: "icon-btn", "aria-label": "Agora não", onclick: close }, icon("close")));
  setTimeout(() => document.body.appendChild(banner), 2500);
}

/* ===================== convite: o cliente cria a própria senha ===================== */
let inviteBusy = false;
const INVITE_URL = (code) => location.origin + location.pathname + "#/convite/" + code;
function randomCode(n = 24) {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const b = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(b, (x) => a[x % a.length]).join("");
}
async function createInvite(uid, email, tmp, couple) {
  const code = randomCode();
  await fb.setDoc(fb.doc(fb.db, "invites", code), {
    uid, email, tmp, couple: couple || "",
    expires: fb.Timestamp.fromMillis(Date.now() + 30 * 864e5),
    createdAt: fb.serverTimestamp(),
  });
  await fb.updateDoc(fb.doc(fb.db, "galleries", uid), { inviteCode: code });
  return code;
}
function inviteMessage(link, couple) {
  return `Olá${couple ? ", " + couple : ""}! Sua galeria SB Filmes está pronta 🎬\n\nToque no link para criar sua senha e assistir aos seus filmes:\n${link}`;
}
function inviteBox(link, email, couple) {
  const text = inviteMessage(link, couple);
  return [
    h("div", { class: "cred-box" }, h("div", {}, "Link de convite: ", h("b", { style: { wordBreak: "break-all" } }, link)), h("div", {}, "E-mail: ", h("b", {}, email))),
    h("p", { class: "note" }, "O casal abre o link e cria a própria senha — você não fica sabendo qual é. O link vale por 30 dias e só pode ser usado uma vez."),
    h("div", { class: "video-actions" },
      h("a", { class: "btn btn-gold btn-sm", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + encodeURIComponent(text), style: { textDecoration: "none" } }, "Enviar pelo WhatsApp"),
      h("a", { class: "btn btn-line btn-sm", href: `mailto:${email}?subject=${encodeURIComponent("Sua galeria SB Filmes está pronta")}&body=${encodeURIComponent(text)}`, style: { textDecoration: "none" } }, "Enviar por e-mail"),
      h("button", { class: "btn btn-line btn-sm", onclick: async () => { try { await navigator.clipboard.writeText(text); toast("Mensagem copiada!"); } catch { toast("Não foi possível copiar.", true); } } }, "Copiar mensagem")),
  ];
}

async function renderInvite(code) {
  tema(true);
  document.title = `${BRAND} · Criar senha`;
  stopHero();
  const box = h("div", { class: "login-card" }, h("div", { class: "logo" }, logoTxt()), h("div", { class: "spinner" }));
  mount(h("div", { class: "login" }, h("div", { class: "login-bg" }), box));
  let inv = null;
  let loadErr = null;
  try { const snap = await fb.getDoc(fb.doc(fb.db, "invites", code)); inv = snap.exists() ? snap.data() : null; }
  catch (e) { loadErr = e; }
  if (loadErr) {
    box.replaceChildren(h("div", { class: "logo" }, logoTxt()),
      h("div", { class: "tagline" }, "Não foi possível abrir este convite."),
      h("p", { class: "note", style: { textAlign: "center" } }, authError(loadErr)),
      h("button", { class: "btn btn-gold", type: "button", onclick: () => renderInvite(code) }, "Tentar novamente"),
      h("a", { class: "link-btn", href: "#/" }, "Ir para o login"));
    return;
  }
  const valid = inv && (!inv.expires || inv.expires.toMillis() > Date.now());
  if (!valid) {
    box.replaceChildren(h("div", { class: "logo" }, logoTxt()),
      h("div", { class: "tagline" }, "Este convite já foi usado ou expirou."),
      h("p", { class: "note", style: { textAlign: "center" } }, "Se você já criou sua senha, é só entrar. Esqueceu? Use “Esqueci minha senha”."),
      h("a", { class: "btn btn-gold", href: "#/", style: { textDecoration: "none", textAlign: "center" } }, "Entrar"));
    return;
  }
  const err = h("div", { class: "error-msg" });
  const p1 = h("input", { type: "password", autocomplete: "new-password", required: true, minlength: "8", placeholder: "Mínimo 8 caracteres" });
  const p2 = h("input", { type: "password", autocomplete: "new-password", required: true, minlength: "8", placeholder: "Repita a senha" });
  const user = h("input", { type: "email", autocomplete: "username", value: inv.email, readonly: true });
  const btn = h("button", { class: "btn btn-gold", type: "submit" }, "Criar senha e assistir");
  const form = h("form", { class: "login-card", onsubmit: async (e) => {
      e.preventDefault(); err.textContent = "";
      if (p1.value.length < 8) return (err.textContent = "A senha precisa ter pelo menos 8 caracteres.");
      if (p1.value !== p2.value) return (err.textContent = "As senhas não são iguais.");
      if (currentUser && !currentUser.isAnonymous && currentUser.uid !== inv.uid &&
          !confirm(`Você está conectado como ${currentUser.email}. Continuar vai sair dessa conta. Continuar?`)) return;
      btn.disabled = true; btn.textContent = "Criando…";
      inviteBusy = true;
      let signedInTemp = false;
      try {
        const cred = await fb.signInWithEmailAndPassword(fb.auth, inv.email, inv.tmp);
        signedInTemp = true;
        await fb.updatePassword(cred.user, p1.value);
        try { await fb.deleteDoc(fb.doc(fb.db, "invites", code)); } catch {}
        inviteBusy = false;
        currentUser = cred.user;
        try { isAdmin = (await fb.getDoc(fb.doc(fb.db, "admins", cred.user.uid))).exists(); } catch { isAdmin = false; }
        toast("Senha criada! Bem-vindos à sua galeria.");
        history.replaceState(null, "", location.pathname + location.search + "#/");
        route();
      } catch (ex) {
        if (signedInTemp) {
          try { await fb.signOut(fb.auth); } catch {}
        }
        inviteBusy = false;
        err.textContent = ex?.code?.includes("invalid-credential") ? "Este convite não é mais válido. Peça um novo à SB Filmes." : authError(ex);
        btn.disabled = false; btn.textContent = "Criar senha e assistir";
      }
    } },
    h("div", { class: "logo" }, logoTxt()),
    h("div", { class: "tagline" }, inv.couple ? `Olá, ${inv.couple}!` : "Bem-vindos!"),
    h("p", { class: "note", style: { textAlign: "center", margin: "0 0 6px" } }, "Crie sua senha para assistir aos seus filmes."),
    h("div", { class: "field" }, h("label", {}, "Seu e-mail de acesso"), user),
    h("div", { class: "field" }, h("label", {}, "Nova senha"), p1),
    h("div", { class: "field" }, h("label", {}, "Confirmar senha"), p2),
    err, btn);
  mount(h("div", { class: "login" }, h("div", { class: "login-bg" }), form));
}

function renderPrivateHome() {
  tema(true);
  document.title = `${BRAND}`;
  mount(h("div", { class: "center-msg" }, h("div", {},
    h("div", { class: "boot-logo" }, logoTxt()),
    h("h2", {}, NEUTRA ? "Entrega privada de fotos e filmes" : "Entrega privada de filmes"),
    h("p", {}, NEUTRA ? "Use o link exclusivo que você recebeu para acessar sua galeria." : "Use o link exclusivo enviado pela SB Filmes para acessar sua galeria."),
    h("a", { class: "cx-rodape-link", href: "#tv", style: { marginTop: "10px" } }, "Abrir na TV"))));
}

function renderLogin() {
  tema(true);
  document.title = `${BRAND} · Administração`;
  const err = h("div", { class: "error-msg" });
  const email = h("input", { type: "email", id: "email", autocomplete: "username", required: true, placeholder: "seuemail@exemplo.com" });
  const pass = h("input", { type: "password", id: "pass", autocomplete: "current-password", required: true, placeholder: "••••••••" });
  const btn = h("button", { class: "btn btn-gold", type: "submit" }, "Entrar");
  // Conta com verificação em duas etapas: a senha já foi aceita e falta o código do aplicativo autenticador.
  const segundoPasso = async (ex) => {
    if (ex?.code !== "auth/multi-factor-auth-required") throw ex;
    const r = fb.getMultiFactorResolver(fb.auth, ex), G = fb.TotpMultiFactorGenerator;
    const c = await new Promise((ok) => { const k = h("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "7", required: true, placeholder: "000000" }), f = h("form", { class: "login-card", onsubmit: (e) => { e.preventDefault(); f.replaceWith(form); ok(k.value.replace(/\D/g, "")); } }, h("div", { class: "logo" }, logoTxt()), h("div", { class: "tagline" }, "Verificação em duas etapas"), h("div", { class: "field" }, h("label", {}, "Código do aplicativo autenticador"), k), h("button", { class: "btn btn-gold", type: "submit" }, "Entrar")); form.replaceWith(f); k.focus(); });
    let ult = ex; for (const x of r.hints.filter((y) => y.factorId === G.FACTOR_ID)) try { return await r.resolveSignIn(G.assertionForSignIn(x.uid, c)); } catch (y) { ult = y; if (y.code !== "auth/invalid-verification-code") break; }
    throw ult;
  };
  const form = h("form", { class: "login-card", onsubmit: async (e) => {
      e.preventDefault(); err.textContent = ""; btn.disabled = true; btn.textContent = "Entrando…";
      try { await fb.signInWithEmailAndPassword(fb.auth, email.value.trim(), pass.value).catch(segundoPasso); }
      catch (ex) { err.textContent = authError(ex); btn.disabled = false; btn.textContent = "Entrar"; }
    } },
    h("div", { class: "logo" }, logoTxt()),
    h("div", { class: "tagline" }, "Painel administrativo"),
    h("div", { class: "field" }, h("label", { for: "email" }, "E-mail"), email),
    h("div", { class: "field" }, h("label", { for: "pass" }, "Senha"), pass),
    err, btn,
    h("button", { type: "button", class: "link-btn", onclick: async () => {
        const v = email.value.trim();
        if (!v) { err.textContent = "Digite seu e-mail acima para receber o link de nova senha."; return; }
        try { await fb.sendPasswordResetEmail(fb.auth, v, { url: location.origin + location.pathname + "#/admin" }); toast("Se o e-mail estiver cadastrado, você receberá um link."); }
        catch (ex) { err.textContent = authError(ex); }
      } }, "Esqueci minha senha")
  );
  mount(h("div", { class: "login" }, h("div", { class: "login-bg" }), form));
}

/* ===================== topo ===================== */
function topbar(label, extra = []) {
  const bar = h("header", { class: "topbar" },
    h("a", { class: "logo", href: "#/", style: { textDecoration: "none" } }, logoTxt()),
    h("div", { class: "topbar-right" },
      ...extra,
      label ? h("span", { class: "who" }, label) : null,
      h("button", { class: "btn btn-line btn-sm", onclick: () => {
        history.replaceState(null, "", location.pathname + location.search + "#/admin");
        fb.signOut(fb.auth);
      } }, "Sair")
    )
  );
  bar.classList.toggle("solid", window.scrollY > 40);
  return bar;
}
window.addEventListener("scroll", () => {
  const bar = document.querySelector(".topbar");
  if (bar) bar.classList.toggle("solid", window.scrollY > 40);
}, { passive: true });

/* ===================== link direto secreto & favoritos ===================== */
function shareMessage(link, couple) {
  return `Olá${couple ? ", " + couple : ""}! Sua galeria SB Filmes está pronta 🎬\n\nToque no link para assistir aos seus filmes:\n${link}`;
}
function directLinkBox(token, email, couple, onRotate) {
  const link = SHARE_URL(token);
  const text = shareMessage(link, couple);
  return [
    h("div", { class: "cred-box" },
      h("div", {}, "Link direto da galeria: ", h("b", { style: { wordBreak: "break-all" } }, link)),
      email ? h("div", {}, "E-mail: ", h("b", {}, email)) : null),
    h("p", { class: "note" }, "O casal abre direto pelo link, sem cadastro nem login. Guarde este endereço com cuidado — só quem tem o link consegue acessar."),
    h("div", { class: "video-actions" },
      h("a", { class: "btn btn-gold btn-sm", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + encodeURIComponent(text), style: { textDecoration: "none" } }, "Enviar pelo WhatsApp"),
      email ? h("a", { class: "btn btn-line btn-sm", href: `mailto:${email}?subject=${encodeURIComponent("Sua galeria SB Filmes está pronta")}&body=${encodeURIComponent(text)}`, style: { textDecoration: "none" } }, "Enviar por e-mail") : null,
      h("button", { class: "btn btn-line btn-sm", type: "button", onclick: async () => { try { await navigator.clipboard.writeText(link); toast("Link copiado"); } catch { toast("Não foi possível copiar.", true); } } }, "Copiar link"),
      h("button", { class: "btn btn-line btn-sm", type: "button", onclick: async () => { try { await navigator.clipboard.writeText(text); toast("Mensagem copiada"); } catch { toast("Não foi possível copiar.", true); } } }, "Copiar mensagem"),
      h("a", { class: "btn btn-line btn-sm", href: "#" + token, style: { textDecoration: "none" } }, "Abrir galeria"),
      onRotate ? h("button", { class: "btn btn-danger btn-sm", type: "button", onclick: onRotate }, "Trocar link") : null),
  ];
}

function publicShareData(galleryId, d = {}) {
  return fecharLink({
    galleryId,
    coupleName: d.coupleName || "",
    date: d.date || "",
    venue: d.venue || "",
    message: d.message || "",
    heroId: d.heroId || "",
    heroBackground: d.heroBackground || "",
    heroCover: d.heroCover || "",
    heroStart: d.heroStart || 0,
    galleryPassword: d.galleryPassword || "",
    fotos: d.fotos || "", escolha: Number(d.escolha) || 0, semBaixar: !!d.semBaixar,
    videos: (d.videos || []).map((v, i) => ({
      id: v.id || "",
      title: (v.title || "").trim(),
      url: (v.url || "").trim(),
      cover: (v.cover || "").trim(),
      duration: (v.duration || "").trim(),
      download: (v.download || "").trim(),
      order: v.order ?? i,
    })),
    updatedAt: fb.serverTimestamp(),
  }); // com senha, vai criptografado
}

async function createShareToken(galleryId, galleryData, oldToken = "") {
  const token = randomCode(32);
  await fb.setDoc(fb.doc(fb.db, "shares", token), { ...await publicShareData(galleryId, galleryData), createdAt: fb.serverTimestamp() });
  await fb.updateDoc(fb.doc(fb.db, "galleries", galleryId), { shareToken: token });
  if (oldToken && oldToken !== token) {
    try { await fb.deleteDoc(fb.doc(fb.db, "shares", oldToken)); } catch {}
  }
  return token;
}

async function renderDirectGallery(token, pedido = "") {
  tema(true);
  document.title = `${BRAND} · Galeria`;
  mount(h("div", { class: "cx-loading" }, h("span", {}, "Abrindo a galeria…")));
  try {
    const snap = DEMO_G ? demoShare(token) : await fb.getDoc(fb.doc(fb.db, "shares", token));
    if (!snap.exists() || !snap.data()?.galleryId) {
      return mount(h("div", { class: "center-msg" }, h("div", {},
        h("div", { class: "boot-logo" }, logoTxt()),
        h("h2", {}, "Galeria não encontrada"),
        h("p", {}, NEUTRA ? "Este link não está mais ativo ou foi substituído por um novo. Peça o endereço atualizado a quem enviou." : "Este link não está mais ativo ou foi substituído por um novo. Fale com a SB Filmes para receber o endereço atualizado."))));
    }
    const shareData = snap.data();
    const galleryId = shareData.galleryId;
    if (!!shareData.empresa !== NEUTRA) return location.replace((shareData.empresa ? "filmes.html" : "./") + "#" + token); // cada galeria abre na página da própria marca
    if (NEUTRA) { BRAND = shareData.marca || "Galeria"; usaVisual(shareData); }
    try { localStorage.setItem(LAST_GALLERY_KEY, JSON.stringify({ token, galleryId })); } catch {}
    if (pedido) try {
      const m = await import("./alteracao.js?v=68"), veio = location.hash;
      const r = await m.abrirRevisao(pedido, { h, toast, fmtTime, fb, demo: DEMO_G });
      if (location.hash === veio) { revisao?.sair(); revisao = r; }
      if (!r) toast("O pedido de alterações não está mais disponível. A galeria continua normal.");
    } catch (e) { console.error(e); toast("Não consegui abrir o pedido de alterações. Recarregue a página.", true); }
    // Link direto é sempre isolado como visão do cliente (nunca exibe barra/links de admin)
    return renderGallery(galleryId, false, false, token, shareData);
  } catch (e) {
    return mount(h("div", { class: "center-msg" }, h("div", {},
      h("h2", {}, "Não foi possível abrir a galeria"),
      h("p", {}, authError(e)),
      h("button", { class: "btn btn-gold", type: "button", onclick: () => renderDirectGallery(token, pedido) }, "Tentar novamente"))));
  }
}

async function loadFavorites(galleryId, shareToken) {
  if (DEMO_G) shareToken = "";
  let ids = [];
  try { ids = JSON.parse(localStorage.getItem("sb-favs-" + galleryId) || "[]"); } catch {}
  if (shareToken) {
    try {
      const snap = await fb.getDoc(fb.doc(fb.db, "galleryFavorites", shareToken));
      if (snap.exists() && Array.isArray(snap.data().ids)) {
        ids = snap.data().ids;
        try { localStorage.setItem("sb-favs-" + galleryId, JSON.stringify(ids)); } catch {}
      }
    } catch {}
  }
  return new Set(ids);
}
// Grava só o que mudou: o casal pode escolher junto, cada um no seu celular.
async function saveFavorites(galleryId, shareToken, favSet, id) {
  if (DEMO_G) shareToken = "";
  try { localStorage.setItem("sb-favs-" + galleryId, JSON.stringify([...favSet])); } catch {}
  if (!shareToken) return;
  try {
    await fb.setDoc(fb.doc(fb.db, "galleryFavorites", shareToken), { ids: favSet.has(id) ? fb.arrayUnion(id) : fb.arrayRemove(id), updatedAt: fb.serverTimestamp() }, { merge: true });
  } catch (e) { console.error(e); toast("Não consegui salvar sua escolha. Confira a internet e tente de novo.", true); }
}

function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const s = String(sec % 60).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${String(mins).padStart(2, "0")}:${s}` : `${mins}:${s}`;
}

function openDownloadModal(videos) {
  const dls = (videos || []).map((v) => ({ v, url: downloadUrl(v) })).filter((x) => x.url);
  if (!dls.length) return toast("Nenhum arquivo disponível para baixar.");
  let ov;
  const rows = dls.map(({ v, url }) => {
    const auto = isAutoDownloadUrl(url);
    return h("div", { class: "cx-dl-row" },
      h("div", { class: "cx-dl-info" },
        h("b", {}, v.title || "Filme"),
        h("span", {}, [v.duration, "Arquivo original em alta"].filter(Boolean).join(" · "))),
      h("a", {
        class: "cx-dl-btn",
        href: url,
        ...(auto ? {} : { target: "_blank" }),
        rel: "noopener",
        download: "",
        onclick: () => toast("Iniciando download em qualidade máxima…"),
      }, "Baixar"));
  });
  const modal = h("div", { class: "cx-dl-modal" },
    h("button", { class: "close", "aria-label": "Fechar", onclick: () => closeOverlay(ov) }, icon("close")),
    h("h3", {}, "Baixar"),
    h("p", { class: "cx-dl-sub" }, `${dls.length} ${dls.length === 1 ? "arquivo pronto" : "arquivos prontos"} em qualidade máxima.`),
    h("div", { class: "cx-dl-list" }, rows));
  ov = overlay(modal);
}

/* ===================== galeria do cliente (estilo cinema Flux) ===================== */
let heroCleanup = null;
let heroPause = null;
let heroResume = null;
function stopHero() { if (heroCleanup) { heroCleanup(); heroCleanup = null; } heroPause = null; heroResume = null; }

async function renderGallery(uid, asAdmin, tvMode = false, shareToken = "", preloadedData = null) {
  tema(!tvMode);
  mount(h("div", { class: "cx-loading" }, h("span", {}, "Abrindo a galeria…")));
  let data = preloadedData;
  if (!data) {
    try {
      const snap = await fb.getDoc(fb.doc(fb.db, "galleries", uid));
      if (!snap.exists()) {
        if (tvMode) return renderTVPairing("Esta galeria não está mais disponível.");
        return mount(asAdmin ? topbar(currentUser.email) : null, h("div", { class: "center-msg" }, h("div", {},
          h("h2", {}, "Sua galeria está sendo preparada"),
          h("p", {}, "Assim que ela ficar pronta, tudo aparece aqui. Qualquer dúvida, fale com a SB Filmes."))));
      }
      data = snap.data();
    } catch (e) {
      return mount(asAdmin ? topbar(currentUser.email) : null, h("div", { class: "center-msg" }, h("div", {},
        h("h2", {}, "Não foi possível abrir a galeria"), h("p", {}, authError(e)))));
    }
  }

  const couple = data.coupleName || "Nossa galeria";
  document.title = `${couple} — ${BRAND}`;
  const effectiveToken = shareToken || data.shareToken || "";

  // Senha opcional da galeria (estilo Flux Studio)
  if (data.galleryPassword && !asAdmin && !tvMode) {
    let unlocked = false;
    try { unlocked = sessionStorage.getItem("sb-pass-" + uid) === data.galleryPassword; } catch {}
    if (!unlocked) {
      const err = h("div", { class: "error-msg" });
      const pw = h("input", { type: "password", placeholder: "Digite a senha", autocomplete: "off", required: true });
      const form = h("form", { class: "login-card", onsubmit: (e) => {
          e.preventDefault();
          const limpa = (t) => String(t).trim().toLowerCase(); // copiar do WhatsApp costuma trazer espaço, e o celular põe maiúscula
          if (limpa(pw.value) === limpa(data.galleryPassword)) {
            try { sessionStorage.setItem("sb-pass-" + uid, data.galleryPassword); } catch {}
            renderGallery(uid, asAdmin, tvMode, shareToken, data); // cliente do link direto não pode reler a galeria privada
          } else {
            err.textContent = "Senha incorreta. Tente novamente.";
            pw.select();
          }
        } },
        h("div", { class: "logo" }, logoTxt()),
        h("div", { class: "tagline" }, couple),
        h("p", { class: "note", style: { textAlign: "center", margin: 0 } }, "Esta galeria está protegida por senha."),
        h("div", { class: "field" }, h("label", {}, "Senha"), pw),
        err,
        h("button", { class: "btn btn-gold", type: "submit" }, "Entrar"));
      return mount(h("div", { class: "cx-gate" }, form));
    }
  }

  // Galeria com senha: os filmes chegam criptografados e só a senha certa abre.
  if (data.fechado) {
    const guarda = "sb-chave-" + uid;
    let chave = data.chave || "";
    try { chave = chave || sessionStorage.getItem(guarda) || ""; } catch {}
    if (chave) try { return renderGallery(uid, asAdmin, tvMode, shareToken, await abrirLink(data, chave)); } catch {}
    if (tvMode) return renderTVPairing("Esta galeria tem senha. Abra no celular, digite a senha e conecte a TV de novo.");
    const err = h("div", { class: "error-msg" });
    const pw = h("input", { type: "password", placeholder: "Digite a senha", autocomplete: "off", required: true });
    const btn = h("button", { class: "btn btn-gold", type: "submit" }, "Entrar");
    return mount(h("div", { class: "cx-gate" }, h("form", { class: "login-card", onsubmit: async (e) => {
        e.preventDefault();
        err.textContent = ""; btn.disabled = true; btn.textContent = "Abrindo…";
        try {
          const nova = await chaveDaSenha(pw.value, data.galleryId || uid), aberta = await abrirLink(data, nova);
          try { sessionStorage.setItem(guarda, nova); } catch {}
          renderGallery(uid, asAdmin, tvMode, shareToken, aberta);
        } catch {
          err.textContent = "Senha incorreta. Tente novamente.";
          btn.disabled = false; btn.textContent = "Entrar"; pw.select();
        }
      } },
      h("div", { class: "logo" }, logoTxt()),
      h("div", { class: "tagline" }, couple),
      h("p", { class: "note", style: { textAlign: "center", margin: 0 } }, "Esta galeria está protegida por senha."),
      h("div", { class: "field" }, h("label", {}, "Senha"), pw),
      err, btn)));
  }

  const videos = (data.videos || []).filter((v) => parseVideo(v.url)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const heroItem = videos.find((v) => v.id === data.heroId) || videos[0];
  const heroIdx = heroItem ? Math.max(0, videos.indexOf(heroItem)) : 0;
  const fotos = lerFotos(data.fotos, DEMO_G);
  const favs = await loadFavorites(uid, effectiveToken);

  const bar = asAdmin ? h("div", { class: "ed-admin" },
    h("span", {}, "Visão do cliente"),
    h("a", { href: "#/cliente/" + uid }, "Editar"),
    h("a", { href: "#/" }, "Clientes")) : null;

  // ----- hero cinema
  const hasAnyDownload = videos.some((v) => downloadUrl(v));
  const soundBtn = h("button", { class: "cx-redondo hidden", title: "Som do filme de fundo", "aria-label": "Ativar som" }, icon("muted"));
  const heroSection = h("header", { class: "cx-hero" });
  const bgWrap = h("div", { class: "cx-hero-bg" });
  const poster = h("div", { class: "cx-hero-poster" });
  applyCover(poster, heroItem, data.heroCover, tvMode ? "#15171c" : "");
  if (fotos[0] && !data.heroCover && !coverOf(heroItem)) poster.style.backgroundImage = `url("${urlFoto(fotos[0], 2560)}")`;
  bgWrap.append(poster);

  const topo = h("div", { class: "cx-topo" },
    h("div", { class: "cx-marca" }, tvMode ? h("b", { class: "cx-logo-txt" }, BRAND) : marcaEl()),
    h("div", { class: "cx-acoes" },
      tvMode
        ? h("button", { class: "cx-pilula cx-tv-btn", onclick: disconnectTV }, icon("tv"), "Desconectar")
        : !videos.length ? null : h("button", { class: "cx-pilula cx-tv-btn", title: "Enviar para TV via AirPlay", "aria-label": "Enviar para TV via AirPlay", onclick: () => airplayButton([heroItem, ...videos.filter((x) => x !== heroItem)].filter(Boolean)) }, icon("airplay"), "AirPlay"),
      soundBtn,
      !tvMode ? botaoTema() : null,
      hasAnyDownload && !tvMode ? h("button", { class: "cx-redondo", title: "Baixar filmes", "aria-label": "Baixar filmes", onclick: () => openDownloadModal(videos) }, icon("down")) : null,
      !tvMode ? h("button", { class: "cx-redondo", title: "Compartilhar", "aria-label": "Compartilhar", onclick: () => shareGallery(heroItem, effectiveToken, fotos.length > 0) }, icon("share")) : null));

  const subParts = [formatDate(data.date), data.venue].filter(Boolean);
  const metaText = tvMode && videos.length > 1 ? `${videos.length} filmes` : "";
  const playLabel = videos.length > 1 ? "Assistir tudo" : tvMode ? "Ver" : "Assistir";
  const heroTxt = h("div", { class: "cx-txt" },
    h("h1", { class: "cx-titulo" }, couple),
    subParts.length ? h("p", { class: "cx-sub" }, tvMode ? subParts.join(" · ") : subParts.map((x) => h("span", {}, x))) : null,
    metaText ? h("p", { class: "cx-meta" }, metaText) : null,
    heroItem ? h("button", { class: "cx-play", onclick: () => openPlayer(heroItem, { tvMode, playlist: videos, index: heroIdx, shareToken: effectiveToken, galleryId: uid }) }, icon("play"), playLabel) : null,
    fotos.length ? h("button", { class: heroItem ? "cx-play vaz" : "cx-play", onclick: () => (tvMode ? abreFoto(fotos, fotos[0]) : document.querySelector("#fotos")?.scrollIntoView({ behavior: "smooth" })) }, heroItem ? `Ver ${fotos.length} ${fotos.length === 1 ? "foto" : "fotos"}` : "Ver fotos") : null);

  const stage = h("div", { class: "cx-hero-stage" }, bgWrap, tvMode ? [h("div", { class: "cx-veu" }), topo, heroTxt] : null);

  // ----- fila de cards na base do hero (com progresso e filtro de favoritos)
  let showOnlyFavs = false;
  const fila = h("div", { class: "cx-fila" });
  const filterBar = h("div", { class: "cx-filter-bar hidden" });
  const canHover = window.matchMedia("(hover: hover)").matches;

  const favV = () => videos.filter((v) => favs.has(v.id)).length;
  const updateFilterBar = () => {
    if (tvMode || videos.length < 2 || !favV()) {
      filterBar.classList.add("hidden");
      showOnlyFavs = false;
      fila.querySelectorAll(".cx-card").forEach((c) => c.classList.remove("hidden"));
      return;
    }
    filterBar.classList.remove("hidden");
    const bAll = h("button", {
      class: "cx-chip" + (!showOnlyFavs ? " on" : ""),
      type: "button",
      onclick: () => { showOnlyFavs = false; applyFilter(); }
    }, `Todos (${videos.length})`);
    const bFav = h("button", {
      class: "cx-chip" + (showOnlyFavs ? " on" : ""),
      type: "button",
      onclick: () => { showOnlyFavs = true; applyFilter(); }
    }, icon("heartFill"), `Favoritos (${favV()})`);
    filterBar.replaceChildren(bAll, bFav);
  };
  const applyFilter = () => {
    updateFilterBar();
    fila.querySelectorAll(".cx-card").forEach((c) => {
      c.classList.toggle("hidden", showOnlyFavs && !favs.has(c.dataset.vid));
    });
  };

  videos.forEach((it, idx) => {
    const imgEl = h("div", { class: "cx-card-img" });
    applyCover(imgEl, it);
    if (fotos.length && !coverOf(it)) imgEl.style.backgroundImage = `url("${urlFoto(fotos[(idx * 2 + 3) % fotos.length], 800)}")`;
    const vInfo = parseVideo(it.url);
    const isFav = favs.has(it.id);

    // Progresso salvo ("Continuar assistindo")
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem("sb-pos-" + (it.id || vInfo?.id)) || "null"); } catch {}
    const hasProgress = saved && saved.t > 10 && saved.dur > 0 && saved.t < saved.dur - 20;
    const pct = hasProgress ? Math.min(100, Math.max(4, Math.round((saved.t / saved.dur) * 100))) : 0;

    const favBtn = !tvMode ? h("button", {
      class: "cx-fav" + (isFav ? " on" : ""),
      title: isFav ? "Remover dos favoritos" : "Favoritar filme",
      "aria-label": isFav ? "Remover dos favoritos" : "Favoritar filme",
      onclick: async (e) => {
        e.stopPropagation();
        if (favs.has(it.id)) { favs.delete(it.id); toast("Removido dos favoritos"); }
        else { favs.add(it.id); toast("Salvo nos favoritos"); }
        const on = favs.has(it.id);
        favBtn.classList.toggle("on", on);
        favBtn.replaceChildren(icon(on ? "heartFill" : "heart"));
        favBtn.setAttribute("aria-label", on ? "Remover dos favoritos" : "Favoritar filme");
        favBtn.title = favBtn.getAttribute("aria-label");
        applyFilter();
        await saveFavorites(uid, effectiveToken, favs, it.id);
      }
    }, icon(isFav ? "heartFill" : "heart")) : null;

    const subLabel = hasProgress
      ? `Continuar · ${fmtTime(saved.t)}`
      : ("Ver" + (it.duration ? " · " + it.duration : ""));

    const btn = h("button", {
      class: "cx-card-btn",
      "aria-label": "Ver " + (it.title || "Filme"),
      onclick: () => openPlayer(it, { tvMode, playlist: videos, index: idx, shareToken: effectiveToken, galleryId: uid })
    },
      imgEl,
      h("div", { class: "cx-card-txt" },
        h("b", {}, it.title || "Filme"),
        h("small", {}, icon("play"), subLabel)),
      hasProgress ? h("div", { class: "cx-card-prog" }, h("i", { style: { width: pct + "%" } })) : null);

    const card = h("div", { class: "cx-card", "data-vid": it.id }, btn, favBtn);

    // preview silencioso no hover (desktop, arquivos .mp4 diretos)
    if (canHover && vInfo?.provider === "file") {
      let pvTimer = null, pvVid = null;
      card.addEventListener("pointerenter", () => {
        pvTimer = setTimeout(() => {
          pvVid = h("video", { class: "cx-card-pv", src: vInfo.id, muted: true, loop: true, playsinline: true, autoplay: true });
          pvVid.muted = true;
          pvVid.addEventListener("playing", () => pvVid?.classList.add("on"));
          btn.insertBefore(pvVid, btn.querySelector(".cx-card-txt"));
        }, 450);
      });
      card.addEventListener("pointerleave", () => {
        clearTimeout(pvTimer);
        if (pvVid) { try { pvVid.pause(); pvVid.removeAttribute("src"); pvVid.load(); } catch {} pvVid.remove(); pvVid = null; }
      });
    }
    fila.append(card);
  });
  updateFilterBar();

  const scrollFila = (dir) => fila.scrollBy({ left: dir * Math.max(280, fila.clientWidth * 0.75), behavior: "smooth" });
  const filaWrap = videos.length
    ? h("div", { class: "cx-fila-cx" },
        filterBar,
        h("div", { class: "cx-fila-wrap" },
          tvMode && videos.length > 3 ? h("button", { class: "cx-seta left", "aria-label": "Anterior", onclick: () => scrollFila(-1) }, icon("left")) : null,
          fila,
          tvMode && videos.length > 3 ? h("button", { class: "cx-seta right", "aria-label": "Próximo", onclick: () => scrollFila(1) }, icon("right")) : null))
    : fotos.length ? null : h("div", { class: "cx-fila-cx" }, h("div", { class: "cx-empty" }, "Sua galeria está sendo finalizada com carinho. Volte em breve."));

  // ----- fotos: grade, tela cheia, escolha e download
  const limite = Number(data.escolha) || 0, escolhidas = () => fotos.filter((f) => favs.has(f.k));
  let grade = null, soEscolhidas = false;
  const abreFoto = (L, f) => abrirFoto(L, Math.max(0, L.indexOf(f)), { fav: favs, marcar: tvMode ? null : marcaFoto, baixar: !data.semBaixar && !tvMode, comentar: tvMode ? null : revisao?.foto, historia: true, aoAbrir: () => heroPause?.(), aoFechar: () => { heroResume?.(); pintaFotos(); } });
  const marcaFoto = async (f) => {
    if (!favs.has(f.k) && limite && escolhidas().length >= limite) return toast(`Você já escolheu ${limite} fotos. Tire uma para trocar.`);
    favs.has(f.k) ? favs.delete(f.k) : favs.add(f.k);
    grade.pinta(f.k); contaFotos(); await saveFavorites(uid, effectiveToken, favs, f.k);
  };
  const filtroF = h("div", { class: "cl-abas" }), contaF = h("p", { class: "cl-dica" });
  const contaFotos = () => {
    const n = escolhidas().length;
    const aba = (t, on, f) => h("button", { type: "button", class: on ? "on" : "", "aria-pressed": String(on), onclick: f }, t);
    filtroF.replaceChildren(aba(`Todas (${fotos.length})`, !soEscolhidas, () => { soEscolhidas = false; pintaFotos(); }), aba(`Escolhidas (${n})`, soEscolhidas, () => { soEscolhidas = true; pintaFotos(); }));
    contaF.textContent = limite ? (n >= limite ? `Tudo certo: você escolheu as ${limite} fotos. A escolha já está salva.` : `Toque no coração para escolher ${limite} fotos. ${n ? `Faltam ${limite - n}.` : "A escolha é salva sozinha."}`) : soEscolhidas && !n ? "Nenhuma foto escolhida ainda. Toque no coração das suas favoritas." : "Toque no coração para guardar suas favoritas. A escolha é salva sozinha.";
  };
  const pintaFotos = () => { contaFotos(); grade?.so(soEscolhidas ? (k) => favs.has(k) : null); };
  const baixaFotos = () => {
    let ov; const L = soEscolhidas && escolhidas().length ? escolhidas() : fotos, p = painelBaixar(L, couple + (L === fotos ? "" : " escolhidas"), { classe: "cx-dl-btn", principal: "cx-play" });
    ov = overlay(h("div", { class: "cx-dl-modal" }, h("button", { class: "close", "aria-label": "Fechar", onclick: () => closeOverlay(ov, ov._onClose) }, icon("close")), h("h3", {}, L === fotos ? "Baixar as fotos" : "Baixar as escolhidas"), p.el), p.parar);
  };
  let fotosSec = null;
  if (fotos.length && !tvMode) {
    grade = gradeFotos(fotos, { fav: favs, marcar: marcaFoto, ver: (f) => abreFoto(soEscolhidas ? escolhidas() : fotos, f) });
    fotosSec = h("section", { class: "cl-sec", id: "fotos" }, h("div", { class: "cl-cab" }, h("h2", {}, "Fotos"), data.semBaixar ? null : h("button", { class: "cx-pilula", onclick: baixaFotos }, icon("down"), "Baixar fotos")), filtroF, contaF, grade.el);
    contaFotos();
  }

  heroSection.append(stage);
  if (tvMode && filaWrap) heroSection.append(filaWrap);

  const msg = data.message ? h("section", { class: "cx-msg" },
    h("div", { class: "cx-msg-lbl" }, NEUTRA ? "Mensagem" : "Para vocês"),
    h("p", {}, data.message), tvMode ? null : h("span", { class: "cl-ass" }, BRAND)) : null;

  const canLogout = currentUser && !currentUser.isAnonymous && !tvMode && !shareToken;
  const footer = h("footer", { class: "cx-rodape" },
    h("b", {}, BRAND), VISUAL?.frase && !tvMode ? h("p", { class: "cl-frase" }, VISUAL.frase) : null,
    h("span", {}, "Entrega privada · " + couple + (data.date ? " · " + formatDate(data.date) : "")),
    h("div", { class: "cx-rodape-links" },
      ...(VISUAL && !tvMode ? contatos(VISUAL) : []).map(([t, u]) => h("a", { class: "cx-rodape-link", href: u, target: "_blank", rel: "noopener noreferrer" }, t)),
      NEUTRA || tvMode || isStandalone() ? null : h("button", { class: "cx-rodape-link", onclick: installApp }, "Adicionar à tela inicial"),
      canLogout ? h("button", { class: "cx-rodape-link", onclick: () => fb.signOut(fb.auth) }, "Sair") : null));

  if (tvMode) mount(bar, heroSection, msg, footer);
  else {
    const temCapa = parseBackground(data.heroBackground) || data.heroCover || coverOf(heroItem) || fotos[0];
    if (temCapa) stage.append(h("div", { class: "cl-veu" }), heroTxt);
    if (temCapa && !PREVIA) { const veio = location.hash; await capaChegou(poster); if (location.hash !== veio) return; }
    mount(bar, h("div", { class: "cli" + (temCapa ? " com-capa" : "") }, topo, temCapa ? heroSection : heroTxt, msg,
      filaWrap ? h("section", { class: "cl-sec" }, videos.length ? h("div", { class: "cl-cab" }, h("h2", {}, videos.length === 1 ? "Filme" : "Filmes")) : null, filaWrap) : null, fotosSec, footer));
    // O topo fica transparente sobre a capa e ganha fundo quando ela sai da tela.
    if (temCapa) topo.classList.add("sobre"), /* o cabeçalho ganha fundo assim que o nome do cliente chega nele, para um texto não passar por cima do outro */ new IntersectionObserver((L) => topo.classList.toggle("sobre", L.at(-1).boundingClientRect.top > 78), { rootMargin: "-80px 0px 0px", threshold: [0, .25, .5, .75, 1] }).observe(stage.querySelector(".cx-titulo") || stage);
  }

  if (!tvMode && !asAdmin) revisao?.montar();

  // fade-in cinematográfico (.pronta) + vídeo de fundo
  const markReady = () => heroSection.classList.add("pronta");
  setTimeout(markReady, 220);
  const bgSource = parseBackground(data.heroBackground);
  if (bgSource) {
    startHeroBackground(bgSource, bgWrap, poster, soundBtn, data.heroStart || 0, {
      cinema: true,
      onVideoOn: () => { markReady(); heroSection.classList.add("video-on"); },
      onVideoOff: () => heroSection.classList.remove("video-on"),
    });
  }

  if (!tvMode && !asAdmin) maybeInstallBanner();
  if (tvMode) setTimeout(() => document.querySelector(".cx-play")?.focus(), 400);
}

function buildRow(title, items, heroItem, opts = {}) {
  const track = h("div", { class: "row-track" + (opts.forceRow ? " force-row" : "") });
  items.forEach((it) => {
    const dl = downloadUrl(it);
    const imgEl = h("div", { class: "card-img" });
    applyCover(imgEl, it);
    const card = h("div", { class: "ed-card" },
      h("button", { class: "ed-card-btn", onclick: () => openPlayer(it, { tvMode: !!opts.tvMode }), "aria-label": "Ver " + (it.title || "") },
        imgEl,
        h("div", { class: "ed-card-shade" }),
        h("div", { class: "ed-card-info" },
          h("div", { class: "ed-card-title" }, it.title || "Filme"),
          h("div", { class: "ed-card-sub" }, icon("play"), "Ver", it.duration ? h("span", { class: "ed-dur" }, it.duration) : null))),
      dl && !opts.tvMode ? h("a", { class: "round-btn card-dl", href: dl, ...(isAutoDownloadUrl(dl) ? {} : { target: "_blank" }), rel: "noopener", download: "", title: "Baixar " + (it.title || ""), "aria-label": "Baixar " + (it.title || ""), onclick: () => toast("Iniciando download em qualidade máxima…") }, icon("down")) : null);
    track.append(card);
  });
  const scroll = (dir) => track.scrollBy({ left: dir * track.clientWidth * 0.85, behavior: "smooth" });
  return h("section", {},
    title ? h("div", { class: "row-head" }, h("h2", { class: "row-title" }, title)) : null,
    h("div", { class: "row-wrap" },
      h("button", { class: "row-arrow left", "aria-label": "Anterior", onclick: () => scroll(-1) }, icon("left")),
      track,
      h("button", { class: "row-arrow right", "aria-label": "Próximo", onclick: () => scroll(1) }, icon("right"))));
}

/* ----- vídeo de fundo do hero ----- */
let ytApiPromise = null;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytApiPromise) ytApiPromise = new Promise((res, rej) => {
    window.onYouTubeIframeAPIReady = () => res(window.YT);
    const s = h("script", { src: "https://www.youtube.com/iframe_api" });
    s.onerror = () => { ytApiPromise = null; s.remove(); rej(new Error("youtube-api-failed")); };
    document.head.append(s);
  });
  return ytApiPromise;
}

function lockYtQuality(yt, wanted = "highres") {
  if (!yt) return;
  try {
    const levels = yt.getAvailableQualityLevels?.() || [];
    const best = levels.find((l) => l !== "auto") || "highres";
    const pick = wanted === "auto"
      ? best
      : (wanted === "highres" ? best : (levels.includes(wanted) ? wanted : best));
    yt.setPlaybackQualityRange?.(pick, pick);
    yt.setPlaybackQuality?.(pick);
  } catch {}
}

function startHeroBackground(src, media, poster, soundBtn, start, opts = {}) {
  let alive = true;
  let intentionallyPaused = false;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  const bindWakeListeners = (resumeFn, intervalMs = 1500) => {
    const onWake = () => {
      if (!alive || intentionallyPaused || document.hidden || document.querySelector(".overlay")) return;
      resumeFn();
    };
    const onVis = () => { if (!document.hidden) onWake(); };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onWake);
    window.addEventListener("pageshow", onWake);
    window.addEventListener("touchstart", onWake, { passive: true });
    window.addEventListener("pointerdown", onWake, { passive: true });
    const timer = setInterval(onWake, intervalMs);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("pageshow", onWake);
      window.removeEventListener("touchstart", onWake);
      window.removeEventListener("pointerdown", onWake);
    };
  };

  if (src.provider === "youtube") {
    // A capa fica sempre por baixo. O vídeo só aparece tocando: parado, o YouTube desenha os botões dele por cima.
    const holder = h("div", { class: opts.cinema ? "cx-hero-ytwrap" : "hero-frame" });
    media.append(holder);
    const COVER_MS = 3200;   // tempo que o YouTube leva para recolher título e botões depois do play
    const from = start || 0;
    let player = null, ytRef = null;
    let showTimer = null, stallTimer = null, loopTimer = null;
    let errored = false;
    let clean = false;       // tocando sem interrupção há COVER_MS: nenhum botão na tela
    let stuckCount = 0, remounts = 0;

    const blocked = () => !alive || errored || intentionallyPaused || document.hidden || !!document.querySelector(".overlay");
    const isPlaying = () => { try { return player?.getPlayerState?.() === ytRef.PlayerState.PLAYING; } catch { return false; } };

    const showVideo = () => {
      if (blocked() || !clean) return;
      holder.classList.add("on");
      opts.onVideoOn?.();
      soundBtn.classList.remove("hidden");
    };
    const hideVideo = () => {
      holder.classList.remove("on");
      opts.onVideoOff?.();
    };
    const interrupted = () => {
      clearTimeout(showTimer); showTimer = null;
      clearTimeout(stallTimer); stallTimer = null;
      clean = false;
      hideVideo();
    };
    const armShow = () => {
      if (clean) return showVideo();
      if (showTimer) return;
      showTimer = setTimeout(() => {
        showTimer = null;
        if (!alive || !isPlaying()) return;
        clean = true;
        showVideo();
      }, COVER_MS);
    };

    // O YouTube escolhe a qualidade pelo tamanho do quadro: monta em 4K (3840x2160) e reduz para caber.
    const fitQuality = () => {
      const ifr = holder.querySelector("iframe");
      const w = holder.offsetWidth, hh = holder.offsetHeight;
      if (!ifr || !w || !hh) return;
      const k = Math.max(1, 3840 / w, 2160 / hh);
      Object.assign(ifr.style, { width: w * k + "px", height: hh * k + "px", maxWidth: "none", transform: `scale(${1 / k})`, transformOrigin: "0 0" });
    };

    const mountYtPlayer = (YT) => {
      if (!alive || errored) return;
      interrupted();
      try { player?.destroy(); } catch {}
      const slot = h("div", { id: "hero-yt-" + Date.now() });
      holder.replaceChildren(slot);
      stuckCount = 0;
      const mine = player = new YT.Player(slot.id, {
        width: 3840, height: 2160,
        videoId: src.id,
        playerVars: {
          autoplay: 1, mute: 1, controls: 0,
          playsinline: 1, origin: location.origin,
          rel: 0, iv_load_policy: 3, disablekb: 1, fs: 0, start: from,
        },
        events: {
          onReady: (e) => {
            if (!alive || player !== mine) return;
            try {
              const ifr = e.target.getIframe?.();
              if (ifr) {
                ifr.setAttribute("tabindex", "-1");
                ifr.setAttribute("aria-hidden", "true");
              }
              fitQuality();
              e.target.mute();
              if (!blocked()) e.target.playVideo();
            } catch {}
          },
          onStateChange: (e) => {
            if (!alive || player !== mine) return;
            const S = YT.PlayerState;
            if (e.data === S.PLAYING) {
              stuckCount = 0;
              remounts = 0;
              clearTimeout(stallTimer); stallTimer = null;
              armShow();
            } else if (e.data === S.BUFFERING) {
              // volta do loop é quase instantânea; se a internet travar, mostra a capa no lugar do círculo girando
              if (!stallTimer) stallTimer = setTimeout(hideVideo, 900);
            } else {
              interrupted();
              if (e.data === S.ENDED) { try { e.target.seekTo(from, true); } catch {} }
              setTimeout(ensureYtPlaying, 60);
            }
          },
          onError: () => { errored = true; interrupted(); soundBtn.classList.add("hidden"); },
        },
      });
      soundBtn.onclick = () => {
        try {
          if (player.isMuted()) { player.unMute(); player.setVolume(70); soundBtn.replaceChildren(icon("sound")); }
          else { player.mute(); soundBtn.replaceChildren(icon("muted")); }
        } catch {}
      };
    };

    const ensureYtPlaying = () => {
      if (blocked() || !ytRef || !player) return;
      try {
        const st = player.getPlayerState?.();
        if (st === undefined) return;   // ainda carregando
        if (st === ytRef.PlayerState.PLAYING) { stuckCount = 0; armShow(); return; }
        if (st === ytRef.PlayerState.BUFFERING) return;
        stuckCount += 1;
        if (stuckCount >= 5 && remounts < 4) {
          remounts += 1;
          mountYtPlayer(ytRef);
          return;
        }
        player.mute?.();
        soundBtn.replaceChildren(icon("muted"));
        player.playVideo?.();
      } catch {}
    };

    loadYouTubeApi().then((YT) => {
      if (!alive) return;
      ytRef = YT;
      mountYtPlayer(YT);
    }).catch(() => {});

    // Volta ao começo logo antes do fim: se chegasse ao fim, o YouTube mostraria a tela final com botões.
    loopTimer = setInterval(() => {
      try {
        if (!isPlaying()) return;
        const dur = player.getDuration?.() || 0;
        if (dur > 2 && player.getCurrentTime() >= dur - 1) player.seekTo(from, true);
      } catch {}
    }, 150);

    // Saiu do site: cobre com a capa. Voltou: se não parou, reaparece na hora; se o celular pausou, dá play de novo.
    const onLeave = () => { if (document.hidden) hideVideo(); else { stuckCount = 0; remounts = 0; } };
    document.addEventListener("visibilitychange", onLeave);
    window.addEventListener("resize", fitQuality);
    const unbindWake = bindWakeListeners(ensureYtPlaying, 1000);
    heroPause = () => { intentionallyPaused = true; interrupted(); try { player?.pauseVideo(); } catch {} };
    heroResume = () => {
      intentionallyPaused = false;
      stuckCount = 0;
      remounts = 0;
      ensureYtPlaying();
    };
    heroCleanup = () => {
      alive = false;
      clearTimeout(showTimer);
      clearTimeout(stallTimer);
      clearInterval(loopTimer);
      document.removeEventListener("visibilitychange", onLeave);
      window.removeEventListener("resize", fitQuality);
      unbindWake();
      try { player?.destroy(); } catch {}
    };
    return;
  }

}

/* ----- player e overlays ----- */
function closeOverlay(ov, onClose, fromHistory = false) {
  if (!ov || !ov.isConnected || ov._closed) return;
  if (!fromHistory && history.state?.sbOverlay) {
    if (ov._backing) return;
    ov._backing = true;
    ov._closing = onClose;
    history.back();
    return;
  }
  ov._closed = true;
  ov._backing = false;
  ov.remove();
  if (!document.querySelector(".overlay")) document.body.style.overflow = "";
  onClose?.();
}
function overlay(content, onClose) {
  const ov = h("div", { class: "overlay", role: "dialog", "aria-modal": "true" }, content);
  ov.addEventListener("click", (e) => { if (e.target === ov) closeOverlay(ov, onClose); });
  document.body.style.overflow = "hidden";
  document.body.append(ov);
  ov._onClose = onClose;
  history.pushState({ sbOverlay: true }, "");
  return ov;
}

const QUALITY_OPTS = [
  { id: "highres", label: "4K · Máxima (travada)", pill: "4K", desc: "Mantém sempre a maior qualidade disponível (4K / 1080p)." },
  { id: "hd1080", label: "1080p · Full HD", pill: "1080p", desc: "Ótima nitidez e carregamento rápido." },
  { id: "hd720", label: "720p · mais leve", pill: "720p", desc: "Ideal para redes móveis ou Wi-Fi fraco." },
  { id: "auto", label: "Automática", pill: "Auto · 4K", desc: "Dá prioridade ao 4K. Muda sozinha se a internet não aguentar." },
];

const DUPLA = [
  { id: "leve", label: "Recomendada", desc: "Full HD. Abre rápido no celular, no 4G e na TV." },
  { id: "original", label: "Original", desc: "O arquivo completo, na qualidade máxima. Só para internet bem rápida." },
];
function openQualityModal(provider, currentQ, onPick) {
  let ov;
  const opts = provider === "youtube" || provider === "dupla"
    ? (provider === "dupla" ? DUPLA : QUALITY_OPTS).map((q) => h("button", {
        class: "fp-opt" + (q.id === currentQ ? " on" : ""),
        type: "button",
        onclick: () => { onPick(q); closeOverlay(ov); }
      }, h("b", {}, q.label), h("span", {}, q.desc)))
    : [h("div", { class: "fp-opt on", style: { cursor: "default" } },
        h("b", {}, (provider === "drive" || provider === "file") ? "4K · Qualidade original" : "Qualidade automática"),
        h("span", {}, (provider === "drive" || provider === "file") ? "Reproduzindo o arquivo original em qualidade máxima sem compressão." : "A qualidade é ajustada automaticamente pelo servidor de vídeo."))];
  const box = h("div", { class: "fp-caixa" },
    h("button", { class: "close", "aria-label": "Fechar", onclick: () => closeOverlay(ov) }, icon("close")),
    h("h3", {}, "Qualidade"),
    h("div", { class: "fp-opts" }, opts),
    h("button", { class: "fp-close-txt", type: "button", onclick: () => closeOverlay(ov) }, "Fechar"));
  ov = overlay(box);
}

function openPlayer(item, opts = {}) {
  const { tvMode = false, playlist = [], index = 0, shareToken = "", galleryId = "" } = opts;
  const v = parseVideo(item.url);
  if (!v) return toast("Link de vídeo inválido.", true);
  heroPause?.();

  const posKey = "sb-pos-" + (item.id || v.id);
  let savedPos = null;
  try { savedPos = JSON.parse(localStorage.getItem(posKey) || "null"); } catch {}

  let ytPlayer = null;
  let videoEl = null;
  let setQPill = null;
  let trocaQ = null;
  let currentQ = "highres";
  let saveTimer = null;
  let nextTimer = null;
  let nextCard = null;
  let media;

  const getTime = () => {
    try {
      if (videoEl) return { t: videoEl.currentTime || 0, dur: videoEl.duration || 0 };
      if (ytPlayer?.getCurrentTime) return { t: ytPlayer.getCurrentTime() || 0, dur: ytPlayer.getDuration() || 0 };
    } catch {}
    return { t: 0, dur: 0 };
  };
  const seekTo = (t) => {
    try {
      if (videoEl) videoEl.currentTime = Math.max(0, t);
      else if (ytPlayer?.seekTo) ytPlayer.seekTo(Math.max(0, t), true);
    } catch {}
  };
  const persistPos = (clear = false) => {
    if (clear) { try { localStorage.removeItem(posKey); } catch {} return; }
    const { t, dur } = getTime();
    if (t > 10 && (!dur || t < dur - 20)) {
      try { localStorage.setItem(posKey, JSON.stringify({ t: Math.floor(t), dur: Math.floor(dur || 0), at: Date.now() })); } catch {}
    } else if (dur && t >= dur - 20) {
      try { localStorage.removeItem(posKey); } catch {}
    }
  };

  let ov;
  const content = h("div", { class: "cx-player" });

  const clearNext = () => {
    if (nextTimer) { clearInterval(nextTimer); nextTimer = null; }
    if (nextCard) { nextCard.remove(); nextCard = null; }
  };
  const playNext = () => {
    clearNext();
    const nextItem = playlist[index + 1];
    if (!nextItem) return;
    closeOverlay(ov, () => {
      after();
      openPlayer(nextItem, { tvMode, playlist, index: index + 1, shareToken, galleryId });
    });
  };
  const showUpNext = () => {
    const nextItem = playlist[index + 1];
    if (!nextItem || nextCard) return;
    let left = 6;
    const lbl = h("small", {}, `A seguir em ${left}s`);
    nextCard = h("div", { id: "cxProx", class: "cx-prox" },
      lbl,
      h("b", {}, nextItem.title || "Próximo filme"),
      h("div", { class: "cx-prox-bts" },
        h("button", { class: "btn btn-gold btn-sm", type: "button", onclick: playNext }, "Assistir agora"),
        h("button", { class: "btn btn-line btn-sm", type: "button", onclick: clearNext }, "Cancelar")));
    content.append(nextCard);
    nextTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) playNext();
      else lbl.textContent = `A seguir em ${left}s`;
    }, 1000);
  };

  const directStream = v.provider === "file" ? v.id : (v.provider === "drive" ? streamUrl(item) : "");
  if (directStream) {
    const posterUrl = coverOf(item);
    videoEl = h("video", {
      src: directStream,
      poster: posterUrl || null,
      controls: true,
      autoplay: true,
      playsinline: true,
      preload: v.provider === "drive" ? "metadata" : "auto",
      controlsList: "nodownload",
      referrerpolicy: "no-referrer",
      "x-webkit-airplay": "allow",
      airplay: "allow",
    });
    videoEl.volume = 1;
    revisao?.ver(videoEl);
    videoEl.addEventListener("loadedmetadata", () => {
      const vh = Math.min(videoEl?.videoWidth || 0, videoEl?.videoHeight || 0) || videoEl?.videoHeight || 0;
      const vw = Math.max(videoEl?.videoWidth || 0, videoEl?.videoHeight || 0);
      const lbl = vw >= 3800 || vh >= 2000 ? "4K" : vw >= 2500 ? "2.7K" : vh >= 1000 ? "HD" : vh ? vh + "p" : "4K";
      if (typeof setQPill === "function") setQPill(lbl);
    });
    const bufEl = h("div", { class: "cx-pl-buf hidden", "aria-hidden": "true" }, h("div", { class: "spinner" }));
    const hideBuf = () => bufEl.classList.add("hidden");
    const showBuf = () => { if (videoEl) bufEl.classList.remove("hidden"); };
    videoEl.addEventListener("waiting", showBuf);
    videoEl.addEventListener("loadedmetadata", hideBuf);
    videoEl.addEventListener("loadeddata", hideBuf);
    videoEl.addEventListener("canplay", hideBuf);
    videoEl.addEventListener("playing", hideBuf);
    videoEl.addEventListener("pause", () => { hideBuf(); persistPos(false); });
    videoEl.addEventListener("loadedmetadata", () => {
      if (savedPos?.t > 10 && (!videoEl?.duration || savedPos.t < videoEl.duration - 20)) {
        videoEl.currentTime = savedPos.t;
        toast("Continuando de " + fmtTime(savedPos.t));
      }
    }, { once: true });
    videoEl.addEventListener("ended", () => { hideBuf(); persistPos(true); showUpNext(); });
    const wrap = h("div", { style: { position: "relative", width: "100%", height: "100%" } }, videoEl, bufEl);
    if (v.provider === "drive") {
      // Tenta os endereços do arquivo (e o original, se houver versão leve). Nunca troca
      // para o leitor do Drive: se nenhum abrir, mostra um aviso curto no próprio player.
      const original = parseVideo(item.download);
      const sources = [driveStreamUrl(v.id), driveAltUrl(v.id)];
      if (original?.provider === "drive" && original.id !== v.id) {
        const leve = [...sources], cheia = driveStreamUrl(original.id);
        sources.push(cheia);
        trocaQ = (q) => {
          currentQ = q;
          sources.splice(0, sources.length, ...(q === "original" ? [cheia, ...leve] : [...leve, cheia]));
          resumeAt = videoEl.currentTime || 0; fails = 0; srcIdx = -1; load();
        };
        currentQ = "leve";
      }
      let srcIdx = 0;
      let fails = 0;        // falhas seguidas; zera quando o filme volta a andar
      let resumeAt = 0;
      let stallTimer = null;
      let retryTimer = null;
      let failBox = null;
      const alive = () => wrap.isConnected && !!videoEl;
      const clearFail = () => { failBox?.remove(); failBox = null; };
      const showFail = () => {
        if (failBox) return;
        hideBuf();
        content.classList.remove("idle");
        const dlu = downloadUrl(item);
        const code = h("small", { class: "cx-pl-cod" }), txt = h("p", {}, "");
        const btBaixar = dlu ? h("a", { class: "cx-pilula", href: dlu, target: "_blank", rel: "noopener" }, icon("down"), "Baixar filme") : null;
        failBox = h("div", { class: "cx-pl-erro", role: "alert" },
          h("b", {}, "O filme não abriu agora"), txt,
          h("div", { class: "cx-pl-erro-bts" },
            h("button", { class: "cx-pilula", type: "button", onclick: () => { fails = 0; srcIdx = -1; load(); } }, "Tentar de novo"),
            btBaixar),
          code);
        wrap.append(failBox);
        driveFailCode(v.id, videoEl?.error?.code).then((c) => {
          code.textContent = "Código: " + c;
          txt.textContent = FALHAS[c] || "O Google não entregou o arquivo. Tente de novo em alguns minutos.";
        });
      };
      const load = () => {
        clearTimeout(retryTimer);
        if (!alive()) return;
        srcIdx = (srcIdx + 1) % sources.length;
        clearFail();
        showBuf();
        videoEl.src = sources[srcIdx];
        videoEl.play().catch(() => {});
        armStall();
      };
      // Internet lenta não é erro: só troca de endereço se ficar 30 s sem receber nada.
      const armStall = () => {
        clearTimeout(stallTimer);
        stallTimer = setTimeout(() => {
          if (!alive() || videoEl.readyState >= 1) return;
          if (videoEl.networkState !== HTMLMediaElement.NETWORK_LOADING) return hideBuf(); // o celular espera o toque no play
          onFail();
        }, 30000);
      };
      const onFail = () => {
        clearTimeout(stallTimer);
        if (!alive() || failBox) return;
        resumeAt = videoEl.currentTime || resumeAt;
        fails += 1;
        if (fails > sources.length) return showFail();
        showBuf();
        clearTimeout(retryTimer);
        retryTimer = setTimeout(load, fails === 1 ? 0 : 1500);
      };
      videoEl.addEventListener("error", onFail);
      videoEl.addEventListener("progress", () => { if (videoEl && videoEl.readyState < 1 && !failBox) armStall(); });
      videoEl.addEventListener("loadedmetadata", () => {
        clearTimeout(stallTimer);
        clearFail();
        if (resumeAt && videoEl) videoEl.currentTime = resumeAt;
      });
      videoEl.addEventListener("timeupdate", () => {
        if (videoEl && fails && videoEl.currentTime > resumeAt + 3) { fails = 0; resumeAt = 0; }
      });
      showBuf();
      armStall();
    }
    media = wrap;
  } else if (v.provider === "youtube") {
    const slot = h("div", { id: "yt-player-" + Date.now() });
    media = h("div", { style: { width: "100%", height: "100%" } }, slot);
    const startSec = savedPos?.t > 10 && (!savedPos.dur || savedPos.t < savedPos.dur - 20) ? Math.floor(savedPos.t) : 0;
    loadYouTubeApi().then((YT) => {
      if (!slot.isConnected) return;
      ytPlayer = new YT.Player(slot.id, {
        videoId: v.id,
        width: "100%", height: "100%",
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1, iv_load_policy: 3, vq: "hd2160", origin: location.origin, ...(startSec ? { start: startSec } : {}) },
        events: {
          onReady: (e) => {
            try {
              e.target.getIframe?.()?.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
              lockYtQuality(e.target, currentQ);
              e.target.playVideo();
            } catch {}
            if (startSec) toast("Continuando de " + fmtTime(startSec));
          },
          onStateChange: (e) => {
            if (e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING) {
              if (currentQ !== "auto") lockYtQuality(e.target, currentQ);
            }
            if (e.data === YT.PlayerState.PAUSED) persistPos(false);
            if (e.data === YT.PlayerState.ENDED) { persistPos(true); showUpNext(); }
          },
          onPlaybackQualityChange: (e) => {
            if (currentQ === "auto") return;
            const now = Date.now();
            if (now - (e.target._lastQ || 0) > 1500) {
              e.target._lastQ = now;
              lockYtQuality(e.target, currentQ);
            }
          },
          onError: () => {
            if (!media.isConnected) return;
            media.replaceChildren(
              h("div", { class: "center-msg", style: { minHeight: "100%", height: "100%", background: "#000" } },
                h("div", {},
                  h("h2", { style: { fontSize: "24px" } }, "Não foi possível incorporar este vídeo"),
                  h("p", {}, "Toque abaixo para assistir diretamente no YouTube."),
                  h("a", { class: "cx-play", href: `https://www.youtube.com/watch?v=${v.id}`, target: "_blank", rel: "noopener", style: { textDecoration: "none", marginTop: "8px" } }, icon("play"), "Abrir no YouTube"))));
          },
        },
      });
    }).catch(() => {
      if (slot.isConnected) {
        media.replaceChildren(h("iframe", { src: playerEmbed(v), referrerpolicy: "strict-origin-when-cross-origin", allow: "autoplay; fullscreen; picture-in-picture; encrypted-media", allowfullscreen: true, title: item.title || "Filme" }));
      }
    });
  } else {
    media = h("iframe", { src: playerEmbed(v), referrerpolicy: "strict-origin-when-cross-origin", allow: "autoplay; fullscreen; picture-in-picture; encrypted-media", allowfullscreen: true, title: item.title || "Filme" });
  }

  saveTimer = setInterval(() => persistPos(false), 4000);

  const qPillText = h("span", {}, trocaQ ? "HD" : "4K");
  setQPill = (t) => { qPillText.textContent = t; };
  const qBtn = h("button", {
    class: "cx-pilula cx-pl-q",
    type: "button",
    title: "Qualidade",
    "aria-label": "Qualidade",
    onclick: () => openQualityModal(trocaQ ? "dupla" : v.provider, currentQ, (q) => {
      if (trocaQ) { if (q.id !== currentQ) { trocaQ(q.id); toast("Qualidade: " + q.label); } return; }
      currentQ = q.id;
      if (q.id === "auto") qPillText.replaceChildren(h("span", { class: "fp-auto" }, "Auto · "), "4K");
      else qPillText.textContent = q.pill;
      if (ytPlayer) lockYtQuality(ytPlayer, q.id);
      toast("Qualidade: " + q.label);
    }),
  }, icon("sliders"), qPillText);

  const toggleFs = () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (content.requestFullscreen) content.requestFullscreen();
      else if (videoEl?.webkitEnterFullscreen) videoEl.webkitEnterFullscreen();
    } catch {}
  };
  const fsBtn = h("button", { class: "cx-redondo", type: "button", title: "Tela cheia (F)", "aria-label": "Tela cheia", onclick: toggleFs }, icon("fullscreen"));
  const onFsChange = () => fsBtn.replaceChildren(icon(document.fullscreenElement ? "exitFullscreen" : "fullscreen"));
  document.addEventListener("fullscreenchange", onFsChange);

  let idleTimer = null;
  const resetIdle = () => {
    content.classList.remove("idle");
    clearTimeout(idleTimer);
    if (window.matchMedia("(hover: hover)").matches) {
      idleTimer = setTimeout(() => {
        const ovs = document.querySelectorAll(".overlay");
        if (ovs[ovs.length - 1] === ov && !nextCard && !content.querySelector(".cx-pl-erro")) content.classList.add("idle");
      }, 3500);
    }
  };
  content.addEventListener("mousemove", resetIdle, { passive: true });
  content.addEventListener("pointerdown", resetIdle, { passive: true });
  resetIdle();

  const onKey = (e) => {
    const ovs = document.querySelectorAll(".overlay");
    if (ovs[ovs.length - 1] !== ov) return;
    resetIdle();
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    if (e.key === " " || e.key === "k" || e.key === "K") {
      if (videoEl) { e.preventDefault(); videoEl.paused ? videoEl.play().catch(() => {}) : videoEl.pause(); }
      else if (ytPlayer?.getPlayerState) {
        e.preventDefault();
        try { ytPlayer.getPlayerState() === 1 ? ytPlayer.pauseVideo() : ytPlayer.playVideo(); } catch {}
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault(); seekTo(getTime().t - 10);
    } else if (e.key === "ArrowRight") {
      e.preventDefault(); seekTo(getTime().t + 10);
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault(); toggleFs();
    } else if (e.key === "m" || e.key === "M") {
      e.preventDefault();
      if (videoEl) videoEl.muted = !videoEl.muted;
      else if (ytPlayer?.isMuted) { try { ytPlayer.isMuted() ? ytPlayer.unMute() : ytPlayer.mute(); } catch {} }
    }
  };
  document.addEventListener("keydown", onKey);

  const after = () => {
    clearInterval(saveTimer);
    clearTimeout(idleTimer);
    clearNext();
    persistPos(false);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("fullscreenchange", onFsChange);
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch {}
    try { ytPlayer?.destroy(); } catch {}
    if (videoEl) { try { videoEl.pause(); videoEl.removeAttribute("src"); videoEl.load(); } catch {} }
    heroResume?.();
  };

  const openPlaylistModal = () => {
    let subOv;
    const opts = playlist.map((pItem, pIdx) => {
      const active = pIdx === index;
      return h("button", {
        class: "fp-opt" + (active ? " on" : ""),
        type: "button",
        onclick: () => {
          if (active) return closeOverlay(subOv);
          closeOverlay(subOv, () => {
            closeOverlay(ov, () => {
              after();
              openPlayer(pItem, { tvMode, playlist, index: pIdx, shareToken, galleryId });
            });
          });
        }
      },
        h("b", {}, `${pIdx + 1}. ${pItem.title || "Filme"}`),
        h("span", {}, active ? "Tocando agora" : (pItem.duration || "Assistir agora")));
    });
    const box = h("div", { class: "fp-caixa" },
      h("button", { class: "close", "aria-label": "Fechar", onclick: () => closeOverlay(subOv) }, icon("close")),
      h("h3", {}, `Filmes (${playlist.length})`),
      h("div", { class: "fp-opts" }, opts),
      h("button", { class: "fp-close-txt", type: "button", onclick: () => closeOverlay(subOv) }, "Fechar"));
    subOv = overlay(box);
  };
  const playlistBtn = playlist.length > 1
    ? h("button", { class: "cx-pilula cx-pl-list", type: "button", title: "Escolher filme", "aria-label": "Escolher filme", onclick: openPlaylistModal }, icon("list"), h("span", { class: "cx-pl-lbl" }, `Filmes (${index + 1}/${playlist.length})`))
    : null;

  const dl = downloadUrl(item);
  let dlBtn = null;
  const closeBtn = h("button", { class: "cx-redondo", type: "button", "aria-label": "Fechar", title: "Fechar (Esc)", onclick: () => closeOverlay(ov, after) }, icon("close"));
  const tvOrAirplayBtn = h("button", {
    class: "cx-pilula cx-pl-ap",
    type: "button",
    title: "Assistir na TV",
    "aria-label": "Assistir na TV",
    onclick: async () => {
      if (content.querySelector(".cx-pl-erro")) return toast("Toque em “Tentar de novo” antes de enviar para a TV.");
      if (videoEl && typeof videoEl.webkitShowPlaybackTargetPicker === "function") {
        try { return videoEl.webkitShowPlaybackTargetPicker(); } catch {}
      }
      if (videoEl?.remote?.prompt) {
        try { await videoEl.remote.prompt(); return; }
        catch (e) {
          if (e?.name === "NotFoundError") return toast("Nenhuma TV encontrada. Deixe o celular no mesmo Wi-Fi da TV (Chromecast / Google TV).", true);
          if (e?.name === "AbortError") return;
        }
      }
      airplayButton([item, ...playlist.filter((x) => x !== item)].filter(Boolean));
    },
  }, icon("tv"), h("span", { class: "cx-pl-lbl" }, "TV"));
  const showQualityBtn = v.provider === "youtube" || v.provider === "drive" || v.provider === "file";
  const actions = tvMode
    ? h("div", { class: "cx-pl-bts" }, playlistBtn, fsBtn, closeBtn)
    : h("div", { class: "cx-pl-bts" },
        playlistBtn,
        showQualityBtn ? qBtn : null,
        tvOrAirplayBtn,
        fsBtn,
        dlBtn = !dl ? null : h("a", { class: "cx-redondo", href: dl, ...(isAutoDownloadUrl(dl) ? {} : { target: "_blank" }), rel: "noopener", download: "", title: "Baixar original em alta qualidade", "aria-label": "Baixar original", onclick: () => toast("Iniciando download em qualidade máxima…") }, icon("down")),
        closeBtn);

  content.append(
    h("div", { class: "cx-pl-topo" },
      h("h3", { class: "cx-pl-titulo" }, item.title || "Filme"),
      actions),
    h("div", { class: "cx-pl-stage" }, h("div", { class: "cx-pl-box" }, media)));
  const fita = !tvMode && revisao?.fita(item, () => getTime().t, (toca) => { // pausa para comentar (e diz se estava tocando) ou continua
    try {
      if (toca) return void (videoEl ? videoEl.play().catch(() => {}) : ytPlayer?.playVideo?.());
      clearNext();
      const tocava = videoEl ? !videoEl.paused && !videoEl.ended : ytPlayer?.getPlayerState?.() === 1;
      videoEl ? videoEl.pause() : ytPlayer?.pauseVideo?.();
      return tocava;
    } catch {}
  });
  if (fita) content.querySelector(".cx-pl-stage").append(fita);
  ov = overlay(content, after);
}

/* ===================== TV: transmitir e controle remoto ===================== */
function castButton(v, getMedia) {
  if (v.provider === "youtube") {
    // No celular abre o app do YouTube, que tem o botão de transmitir (Chromecast, Smart TV, AirPlay).
    return h("a", { class: "pill-btn", href: `https://www.youtube.com/watch?v=${v.id}`, target: "_blank", rel: "noopener", title: "Assistir na TV", "aria-label": "Assistir na TV" }, icon("tv"), "TV");
  }
  if (v.provider === "file") {
    return h("button", { class: "pill-btn", title: "Assistir na TV", "aria-label": "Assistir na TV", onclick: async () => {
      const el = getMedia();
      try {
        if (el.webkitShowPlaybackTargetPicker) return el.webkitShowPlaybackTargetPicker();
        if (el.remote?.prompt) return await el.remote.prompt();
      } catch {}
      toast("Use o espelhamento de tela do seu celular ou computador para enviar à TV.");
    } }, icon("tv"), "TV");
  }
  return null;
}

async function shareGallery(item, shareToken = "", fotos = false) {
  const url = shareToken ? SHARE_URL(shareToken) : location.origin + location.pathname;
  const data = { title: BRAND, text: fotos ? `Veja nossa galeria, por ${BRAND}` : `Assista ${item?.title ? "ao " + item.title : "ao nosso filme"} na galeria ${BRAND}`, url };
  try {
    if (navigator.share) { await navigator.share(data); return; }
  } catch (e) { if (e?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("Link copiado"); }
  catch { toast(url); }
}

const BACK_KEYS = new Set(["Escape", "Backspace", "GoBack", "BrowserBack", "XF86Back"]);
const BACK_CODES = new Set([10009, 461, 8, 27]);
function focusables() {
  const root = document.querySelector(".overlay") || document;
  return [...root.querySelectorAll("button:not([disabled]), a[href], input:not([disabled]), textarea, [tabindex='0']")]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" && !el.closest(".hidden"); });
}
function moveFocus(dir) {
  const items = focusables();
  if (!items.length) return;
  const cur = document.activeElement;
  if (!cur || cur === document.body || !items.includes(cur)) {
    const first = items.find((el) => el.matches(".ver-btn, .ed-btn, .ed-card-btn")) || items[0];
    first.focus(); first.scrollIntoView({ block: "center", behavior: "smooth" }); return;
  }
  const a = cur.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bestScore = Infinity;
  for (const el of items) {
    if (el === cur) continue;
    const b = el.getBoundingClientRect();
    const bx = b.left + b.width / 2, by = b.top + b.height / 2;
    const dx = bx - ax, dy = by - ay;
    const ok = dir === "right" ? dx > 4 : dir === "left" ? dx < -4 : dir === "down" ? dy > 4 : dy < -4;
    if (!ok) continue;
    const main = dir === "left" || dir === "right" ? Math.abs(dx) : Math.abs(dy);
    const cross = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
    const score = main + cross * 2.5;
    if (score < bestScore) { bestScore = score; best = el; }
  }
  if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" }); }
}
document.addEventListener("keydown", (e) => {
  const tag = (document.activeElement?.tagName || "").toLowerCase();
  const typing = tag === "input" || tag === "textarea";
  const ovs = document.querySelectorAll(".overlay");
  const topOv = ovs[ovs.length - 1];
  const inPlayer = topOv && topOv.querySelector(".cx-player");
  const map = { ArrowRight: "right", ArrowLeft: "left", ArrowDown: "down", ArrowUp: "up" };
  if (map[e.key] && !typing && !inPlayer) { e.preventDefault(); document.body.classList.add("tv-nav"); moveFocus(map[e.key]); return; }
  if (e.key === "Escape" || ((BACK_KEYS.has(e.key) || BACK_CODES.has(e.keyCode)) && !typing)) {
    if (topOv) { e.preventDefault(); closeOverlay(topOv, topOv._onClose); }
  }
});
document.addEventListener("mousedown", () => document.body.classList.remove("tv-nav"));

/* ===================== galeria completa ===================== */
const CATEGORIES = [
  ["Filmes completos", (t) => t.includes("complet") || t === "filme"],
  ["Cerimônias na íntegra", (t) => t.includes("cerim")],
  ["Pré-weddings", (t) => t.includes("pre wedding") || t.includes("pre-wedding") || t.includes("prewedding")],
  ["Trailers", (t) => t.includes("trailer") || t.includes("teaser")],
  ["Making of", (t) => t.includes("making")],
  ["Festas", (t) => t.includes("festa") || t.includes("recep")],
];
const norm = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
function categoryOf(title) {
  const t = norm(title);
  for (const [name, test] of CATEGORIES) if (test(t)) return name;
  return "Outros filmes";
}

async function renderAll({ asAdmin = false, tvMode = false } = {}) {
  tema(false);
  mount(h("div", { class: "boot" }, h("div", { class: "spinner" })));
  let galleries = [];
  try {
    const snap = await fb.getDocs(fb.collection(fb.db, "galleries"));
    galleries = snap.docs.map((d) => ({ uid: d.id, ...d.data() }))
      .sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (e) {
    if (tvMode) return renderTVPairing("A conexão desta TV expirou.");
    return mount(h("div", { class: "center-msg" }, h("div", {}, h("h2", {}, "Não foi possível abrir"), h("p", {}, authError(e)))));
  }
  document.title = `Galeria completa · ${BRAND}`;

  // todos os vídeos com o casal
  const all = [];
  for (const g of galleries) {
    for (const v of g.videos || []) {
      if (!parseVideo(v.url)) continue;
      all.push({ ...v, couple: g.coupleName || "Casal", gid: g.uid, gdate: g.date || "", category: categoryOf(v.title) });
    }
  }
  const featuredG = galleries.find((g) => (g.videos || []).some((v) => parseVideo(v.url)));
  const featuredVids = featuredG ? (featuredG.videos || []).filter((v) => parseVideo(v.url)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) : [];
  const heroItem = featuredG ? (featuredVids.find((v) => v.id === featuredG.heroId) || featuredVids[0]) : null;

  // hero
  const media = h("div", { class: "hero-media" });
  const poster = h("div", { class: "hero-poster" });
  applyCover(poster, heroItem, featuredG?.heroCover, "radial-gradient(ellipse at 50% 40%, #3a2f24, #000 70%)");
  media.append(poster);
  const soundBtn = h("button", { class: "round-btn hidden", title: "Som do filme de fundo", "aria-label": "Ativar som" }, icon("muted"));
  const hero = h("section", { class: "ed-hero" }, media,
    h("div", { class: "ed-studio" }, "SB Filmes"),
    h("div", { class: "ed-center" },
      h("h1", { class: "ed-title" }, "Nossos filmes"),
      h("div", { class: "ed-date" }, `${galleries.length} ${galleries.length === 1 ? "casal" : "casais"}  ·  ${all.length} ${all.length === 1 ? "filme" : "filmes"}`),
      heroItem ? h("button", { class: "ver-btn", onclick: () => openPlayer({ ...heroItem, title: `${featuredG.coupleName} · ${heroItem.title}` }, { tvMode }) }, icon("play"), "Ver") : null),
    h("div", { class: "hero-bar" },
      tvMode ? h("button", { class: "pill-btn", onclick: disconnectTV }, icon("tv"), "Desconectar")
        : h("button", { class: "pill-btn", onclick: () => tvButton("ALL", all.map((v) => ({ ...v, title: `${v.couple} · ${v.title}` }))) }, icon("tv"), "TV"),
      h("div", { class: "hero-bar-right" }, soundBtn,
        asAdmin ? h("a", { class: "pill-btn", href: "#/", style: { height: "48px" } }, "Painel") : null)));
  const bg = featuredG ? parseBackground(featuredG.heroBackground) : null;
  if (bg) startHeroBackground(bg, media, poster, soundBtn, featuredG.heroStart || 0);

  // controles: por categoria / por casal + busca
  let mode = "cat";
  const sections = h("div", {});
  const search = h("input", { type: "search", class: "all-search", placeholder: "Buscar casal…", "aria-label": "Buscar casal" });
  const tabCat = h("button", { class: "all-tab on", onclick: () => { mode = "cat"; draw(); } }, "Por categoria");
  const tabCouple = h("button", { class: "all-tab", onclick: () => { mode = "couple"; draw(); } }, "Por casal");
  const controls = h("div", { class: "all-controls" }, h("div", { class: "all-tabs" }, tabCat, tabCouple), search);

  const asCard = (v) => ({ ...v, title: v.couple, duration: [v.title, v.duration].filter(Boolean).join(" · ") });
  function draw() {
    tabCat.classList.toggle("on", mode === "cat");
    tabCouple.classList.toggle("on", mode === "couple");
    const q = norm(search.value);
    const items = all.filter((v) => !q || norm(v.couple).includes(q));
    const groups = new Map();
    if (mode === "cat") {
      const order = [...CATEGORIES.map((c) => c[0]), "Outros filmes"];
      for (const name of order) groups.set(name, { label: name, list: [] });
      for (const v of items) groups.get(v.category).list.push(asCard(v));
    } else {
      for (const g of galleries) {
        const list = items.filter((v) => v.gid === g.uid);
        if (list.length) groups.set(g.uid, { label: (g.coupleName || "Casal") + (g.date ? "  ·  " + formatDate(g.date) : ""), list });
      }
    }
    const out = [];
    for (const { label, list } of groups.values()) {
      if (!list.length) continue;
      out.push(h("section", { class: "ed-films all-section" },
        h("div", { class: "ed-films-head" }, h("span", {}, label), h("span", { class: "ed-count" }, String(list.length).padStart(2, "0"))),
        buildRow("", list, null, { forceRow: true, tvMode })));
    }
    sections.replaceChildren(...(out.length ? out : [h("div", { class: "empty-row", style: { marginTop: "30px" } }, q ? "Nenhum casal encontrado." : "Nenhum filme publicado ainda.")]));
  }
  search.addEventListener("input", draw);
  draw();

  const footer = h("footer", { class: "ed-footer" },
    h("div", { class: "ed-brand" }, "SB FILMES"),
    h("div", {}, "Galeria completa"),
    asAdmin ? h("a", { class: "ed-link", href: "#/" }, "Voltar ao painel") : null);
  mount(hero, h("div", { class: "all-wrap" }, controls, sections), footer);
  if (tvMode) setTimeout(() => document.querySelector(".ver-btn")?.focus(), 400);
}

/* ===================== modo TV (site rodando na TV) ===================== */
let tvUnsub = null;
let currentPairCode = "";
try { currentPairCode = sessionStorage.getItem("sb-tv-pair") || ""; } catch {}
async function cleanupPairCode(next = "") {
  const prev = currentPairCode;
  currentPairCode = next;
  try { next ? sessionStorage.setItem("sb-tv-pair", next) : sessionStorage.removeItem("sb-tv-pair"); } catch {}
  if (prev && prev !== next) {
    try { await fb.deleteDoc(fb.doc(fb.db, "tvPairs", prev)); } catch {}
  }
}
function stopTV() { if (tvUnsub) { tvUnsub(); tvUnsub = null; } }
const TV_URL = () => location.origin + location.pathname + "#tv";
const PAIR_URL = (code) => location.origin + location.pathname + "#/parear/" + code;

async function startTV() {
  tema(false);
  document.title = `${BRAND} · TV`;
  mount(h("div", { class: "boot" }, h("div", { class: "boot-logo" }, logoTxt()), h("div", { class: "spinner" })));
  try { await fb.signInAnonymously(fb.auth); }
  catch (e) {
    mount(h("div", { class: "center-msg" }, h("div", {},
      h("h2", {}, "Modo TV indisponível"),
      h("p", {}, "Não foi possível iniciar o modo TV. Tente novamente em instantes."),
      h("a", { class: "btn btn-line", href: "#/", style: { textDecoration: "none" } }, "Voltar para o login"))));
  }
}

function renderTV() {
  tema(false);
  stopTV();
  document.title = `${BRAND} · TV`;
  mount(h("div", { class: "boot" }, h("div", { class: "boot-logo" }, logoTxt()), h("div", { class: "spinner" })));
  let shown = "";
  tvUnsub = fb.onSnapshot(fb.doc(fb.db, "tvLinks", currentUser.uid), (snap) => {
    const d = snap.exists() ? snap.data() : null;
    const valid = d && d.expires?.toMillis && d.expires.toMillis() > Date.now();
    const key = valid ? d.gallery + (d.chave || "") : "pair";
    if (key === shown) return;
    shown = key;
    stopHero();
    if (!valid) return renderTVPairing();
    cleanupPairCode();
    document.body.classList.add("tv-nav");
    if (d.gallery === "ALL") renderAll({ tvMode: true });
    else if (d.shareToken) fb.getDoc(fb.doc(fb.db, "shares", d.shareToken)).then((s) => { if (!s.exists()) return renderTVPairing("Esta galeria não está mais disponível."); if (s.data().empresa) BRAND = s.data().marca || BRAND; renderGallery(d.gallery, false, true, d.shareToken, { ...s.data(), chave: d.chave || "" }); }, () => renderTVPairing());
    else renderGallery(d.gallery, false, true);
  }, () => renderTVPairing());
}

async function loadQR() {
  if (window.qrcode) return window.qrcode;
  await new Promise((res, rej) => document.head.append(h("script", { src: "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js", integrity: "sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k", crossorigin: "anonymous", onload: res, onerror: rej })));
  return window.qrcode;
}

async function renderTVPairing(note) {
  tema(false);
  document.title = `${BRAND} · TV`;
  let code = "";
  const expires = fb.Timestamp.fromMillis(Date.now() + 15 * 60 * 1000);
  for (let i = 0; i < 6 && !code; i++) {
    const c = String(Math.floor(100000 + Math.random() * 900000));
    try {
      await fb.setDoc(fb.doc(fb.db, "tvPairs", c), { tvUid: currentUser.uid, expires, createdAt: fb.serverTimestamp() });
      code = c;
    } catch {}
  }
  await cleanupPairCode(code);
  if (code) announceCode(code);
  const qrBox = h("div", { class: "tv-qr" });
  const exitBtn = h("button", { class: "link-btn", type: "button", onclick: async () => {
    exitBtn.disabled = true;
    await cleanupPairCode();
    history.replaceState(null, "", location.pathname + location.search + "#/");
    try { await fb.signOut(fb.auth); } catch {}
  } }, "Sair do modo TV");
  mount(h("div", { class: "tv-pair" },
    h("div", { class: "tv-pair-card" },
      h("div", { class: "boot-logo" }, logoTxt()),
      note ? h("p", { class: "tv-note" }, note) : null,
      h("h2", {}, "Conecte esta TV à sua galeria"),
      code ? h("div", { class: "tv-pair-grid" },
        qrBox,
        h("div", { class: "tv-steps" },
          h("p", {}, "1. Aponte a câmera do celular para o QR code"),
          h("p", {}, "2. Entre com seu e-mail e senha no celular"),
          h("p", {}, "Ou, no site, toque em TV e digite o código:"),
          h("div", { class: "tv-code" }, code.replace(/(\d{3})(\d{3})/, "$1 $2"))))
        : h("div", { style: { display: "grid", gap: "14px", justifyItems: "center" } },
            h("p", { class: "tv-note" }, "Não foi possível gerar o código de conexão. Verifique a internet e tente novamente."),
            h("button", { class: "btn btn-gold", type: "button", onclick: () => renderTVPairing(note) }, "Tentar novamente")),
      exitBtn)));
  if (code) {
    try {
      const qrcode = await loadQR();
      const qr = qrcode(0, "M"); qr.addData(PAIR_URL(code)); qr.make();
      qrBox.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    } catch { qrBox.textContent = ""; }
  }
}

/* ----- um toque: transmitir o site para a TV (Chromecast / Google TV / TVs com Chromecast) ----- */
const IS_RECEIVER = !!(navigator.presentation && navigator.presentation.receiver);
const receiverConns = [];
let pendingCode = null;
function announceCode(code) {
  pendingCode = code;
  receiverConns.forEach((c) => { try { c.send(JSON.stringify({ type: "code", code })); } catch {} });
}
function closeAnyOverlay() { document.querySelector(".overlay [aria-label='Fechar']")?.click(); }
if (IS_RECEIVER) {
  navigator.presentation.receiver.connectionList.then((list) => {
    const add = (c) => {
      receiverConns.push(c);
      c.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.type === "play" && m.item) { closeAnyOverlay(); setTimeout(() => openPlayer(m.item), 300); }
        if (m.type === "close") closeAnyOverlay();
        if (m.type === "scroll") window.scrollBy({ top: m.dy || 0, behavior: "smooth" });
      };
      if (pendingCode) { try { c.send(JSON.stringify({ type: "code", code: pendingCode })); } catch {} }
    };
    list.connections.forEach(add);
    list.onconnectionavailable = (e) => add(e.connection);
  }).catch(() => {});
}

const UA = navigator.userAgent;
const IS_IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const IS_ANDROID = /Android/.test(UA);
const CAN_AIRPLAY = !!window.WebKitPlaybackTargetAvailabilityEvent;

function tvButton(gallery, items, shareToken = "") {
  if (CAN_AIRPLAY && (IS_IOS || !("PresentationRequest" in window))) return airplay(gallery, items, shareToken);
  if (!("PresentationRequest" in window)) return openTVModal(gallery, false, items, shareToken);
  let req;
  try { req = new PresentationRequest([TV_URL()]); } catch { return openTVModal(gallery, false, items, shareToken); }
  req.start().then((conn) => {
    toast("Conectando à TV…");
    let linked = false;
    conn.onmessage = async (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === "code" && !linked) {
        linked = true;
        try { await linkTV(m.code, gallery, shareToken); toast("Pronto! Já está passando na TV."); showRemote(conn, items); }
        catch { linked = false; toast("Não foi possível conectar a TV. Tente de novo.", true); }
      }
    };
  }).catch(() => openTVModal(gallery, false, items, shareToken));
}

/* ----- YouTube: transmitir pelo app do YouTube (AirPlay ou Chromecast) ----- */
const ytId = (it) => { const d = parseVideo((it?.url || "").trim()); return d?.provider === "youtube" ? d.id : ""; };
const ytLink = (it) => "https://www.youtube.com/watch?v=" + ytId(it);
function youtubeCastDialog(items) {
  const yts = (items || []).filter(ytId);
  let ov;
  const d = h("div", { class: "dialog tv-dialog remote" },
    h("button", { class: "icon-btn close", "aria-label": "Fechar", onclick: () => closeOverlay(ov) }, icon("close")),
    h("div", { class: "remote-head" }, icon("tv"), h("span", {}, "Assistir na TV pelo YouTube")),
    h("p", { class: "note", style: { margin: 0 } }, "Escolha o filme. Ele abre no app do YouTube: toque no ícone de TV no canto do vídeo e escolha a sua TV (AirPlay ou Chromecast)."),
    h("div", { class: "remote-list" }, yts.map((it) =>
      h("a", { class: "remote-item", href: ytLink(it), target: "_blank", rel: "noopener", style: { textDecoration: "none", color: "inherit" } },
        h("div", { class: "remote-thumb", style: { backgroundImage: bgUrl(coverOf(it)) } }),
        h("div", { class: "remote-txt" }, h("b", {}, it.title || "Filme"), h("span", {}, "Abrir no YouTube")),
        h("span", { class: "remote-play" }, icon("play"))))));
  ov = overlay(d);
}

/* ----- iPhone / iPad / Mac: AirPlay com um toque ----- */
let apVideo = null;
let apAll = [];
function openAirPlayModal() {
  let ov;
  const hint = IS_IOS
    ? "No iPhone ou iPad, abra este link no Safari e toque em AirPlay para enviar direto à Apple TV ou Smart TV — ou use Espelhar Tela na Central de Controle."
    : (/Macintosh/.test(UA)
        ? "No Mac, abra este link no Safari e clique em AirPlay para enviar direto à TV — ou use Espelhamento de Tela na Central de Controle (canto superior direito)."
        : "O AirPlay está disponível em iPhone, iPad e Mac pelo navegador Safari.");
  const d = h("div", { class: "fp-caixa" },
    h("button", { class: "close", "aria-label": "Fechar", onclick: () => closeOverlay(ov) }, icon("close")),
    h("h3", {}, "AirPlay"),
    h("div", { class: "fp-card" },
      h("b", {}, "Enviar para a TV via AirPlay"),
      h("p", {}, hint)),
    h("button", { class: "fp-close-txt", type: "button", onclick: () => closeOverlay(ov) }, "Fechar"));
  ov = overlay(d);
}

function airplayButton(items) {
  const list = (items || []).filter((it) => streamUrl(it));
  if (!CAN_AIRPLAY || !list.length) return openAirPlayModal();
  apAll = items || [];
  if (!apVideo) {
    apVideo = document.createElement("video");
    apVideo.setAttribute("x-webkit-airplay", "allow");
    apVideo.setAttribute("airplay", "allow");
    apVideo.setAttribute("playsinline", "");
    apVideo.preload = "metadata";
    apVideo.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;bottom:0;left:0";
    document.body.appendChild(apVideo);
    apVideo.addEventListener("webkitcurrentplaybacktargetiswirelesschanged", () => {
      if (apVideo.webkitCurrentPlaybackTargetIsWireless) {
        stopHero();
        apVideo.play().catch(() => {});
        showAirRemote(apVideo._list || list);
      }
    });
  }
  apVideo._list = list;
  const targetSrc = streamUrl(list[0]);
  if (apVideo.src !== targetSrc) apVideo.src = targetSrc;
  if (apVideo.webkitCurrentPlaybackTargetIsWireless) return showAirRemote(list);
  try { apVideo.webkitShowPlaybackTargetPicker(); }
  catch { openAirPlayModal(); }
}

function airplay(gallery, items, shareToken = "") {
  return airplayButton(items);
}

function showAirRemote(list) {
  if (document.querySelector(".remote")) return;
  let ov;
  const v = apVideo;
  const playBtn = h("button", { class: "pill-btn", onclick: () => { v.paused ? v.play() : v.pause(); } }, "Pausar / Continuar");
  const d = h("div", { class: "dialog tv-dialog remote" },
    h("button", { class: "icon-btn close", "aria-label": "Fechar", onclick: () => closeOverlay(ov) }, icon("close")),
    h("div", { class: "remote-head" }, icon("tv"), h("span", {}, "Passando na TV")),
    h("h3", {}, "O que assistir?"),
    h("div", { class: "remote-list" }, apAll.filter((it) => !streamUrl(it) && ytId(it)).map((it) =>
      h("a", { class: "remote-item", href: ytLink(it), target: "_blank", rel: "noopener", style: { textDecoration: "none", color: "inherit" } },
        h("div", { class: "remote-thumb", style: { backgroundImage: bgUrl(coverOf(it)) } }),
        h("div", { class: "remote-txt" }, h("b", {}, it.title || "Filme"), h("span", {}, "Pelo YouTube")),
        h("span", { class: "remote-play" }, icon("play")))).concat(list.map((it) =>
      h("button", { class: "remote-item", onclick: () => {
          const u = streamUrl(it);
          if (v.src !== u) { v.src = u; }
          v.play().catch(() => {});
        } },
        h("div", { class: "remote-thumb", style: { backgroundImage: bgUrl(coverOf(it)) } }),
        h("div", { class: "remote-txt" }, h("b", {}, it.title || "Filme"), it.duration ? h("span", {}, it.duration) : null),
        h("span", { class: "remote-play" }, icon("play")))))),
    h("div", { class: "remote-actions" },
      h("button", { class: "pill-btn", onclick: () => { v.currentTime = Math.max(0, v.currentTime - 15); } }, "−15s"),
      playBtn,
      h("button", { class: "pill-btn", onclick: () => { v.currentTime += 15; } }, "+15s"),
      h("button", { class: "pill-btn", onclick: () => { try { v.webkitShowPlaybackTargetPicker(); } catch {} } }, "Trocar / desligar TV")));
  ov = overlay(d);
}

function showRemote(conn, items) {
  let ov;
  const send = (m) => { try { conn.send(JSON.stringify(m)); } catch {} };
  const d = h("div", { class: "dialog tv-dialog remote" },
    h("button", { class: "icon-btn close", "aria-label": "Fechar", onclick: () => closeOverlay(ov) }, icon("close")),
    h("div", { class: "remote-head" }, icon("tv"), h("span", {}, "Conectado à TV")),
    h("h3", {}, "O que assistir?"),
    h("div", { class: "remote-list" }, (items || []).map((it) =>
      h("button", { class: "remote-item", onclick: () => send({ type: "play", item: it }) },
        h("div", { class: "remote-thumb", style: { backgroundImage: bgUrl(coverOf(it)) } }),
        h("div", { class: "remote-txt" }, h("b", {}, it.title || "Filme"), it.duration ? h("span", {}, it.duration) : null),
        h("span", { class: "remote-play" }, icon("play"))))),
    h("div", { class: "remote-actions" },
      h("button", { class: "pill-btn", onclick: () => send({ type: "close" }) }, "Parar filme"),
      h("button", { class: "pill-btn", onclick: () => { try { conn.terminate(); } catch {} closeOverlay(ov); toast("TV desconectada."); } }, "Desconectar")));
  ov = overlay(d);
}

async function disconnectTV() {
  if (!confirm("Desconectar esta TV da galeria?")) return;
  try { await fb.deleteDoc(fb.doc(fb.db, "tvLinks", currentUser.uid)); } catch {}
}

async function linkTV(code, gallery, shareToken = "") {
  const clean = String(code || "").replace(/\D/g, "");
  if (clean.length !== 6) throw new Error("Código inválido. Ele tem 6 números.");
  if (!currentUser) {
    pairingBusy = true;
    try { const cred = await fb.signInAnonymously(fb.auth); currentUser = cred.user; }
    finally { pairingBusy = false; }
  }
  const pair = await fb.getDoc(fb.doc(fb.db, "tvPairs", clean));
  if (!pair.exists()) throw new Error("Código não encontrado. Confira o número que aparece na TV.");
  const pData = pair.data();
  if (pData.expires?.toMillis && pData.expires.toMillis() < Date.now()) {
    throw new Error("Código expirado. Recarregue a tela da TV para gerar um novo.");
  }
  const expires = fb.Timestamp.fromDate(new Date(Date.now() + 30 * 24 * 3600 * 1000));
  const payload = { gallery, expires, linkedAt: fb.serverTimestamp() };
  if (shareToken) payload.shareToken = shareToken;
  if (NEUTRA) payload.neutra = true;
  try { const c = sessionStorage.getItem("sb-chave-" + gallery); if (c) payload.chave = c; } catch {} // a TV só abre uma galeria com senha se quem conectou sabe a senha
  await fb.setDoc(fb.doc(fb.db, "tvLinks", pData.tvUid), payload);
}

function mirrorHint() {
  if (IS_IOS) return "No iPhone ou iPad: abra a Central de Controle, toque em “Espelhar Tela” e escolha sua TV. Depois toque em VER e coloque em tela cheia.";
  if (IS_ANDROID) return "No Android: abra as configurações rápidas, toque em “Transmitir” / “Smart View” e escolha sua TV. Depois toque em VER em tela cheia.";
  if (/Macintosh/.test(UA)) return "No Mac: clique na Central de Controle (canto superior direito), depois em “Espelhamento de Tela” e escolha sua Apple TV ou TV com AirPlay. Depois coloque o filme em tela cheia.";
  return "No Windows: pressione Win + K para conectar à sua TV sem fio, ou use o menu Transmitir do Google Chrome.";
}

function openTVModal(gallery, noStream = false, items = [], shareToken = "") {
  let ov;
  const err = h("div", { class: "error-msg" });
  const input = h("input", { inputmode: "numeric", maxlength: "7", placeholder: "000 000", class: "tv-input", "aria-label": "Código da TV" });
  const btn = h("button", { class: "cx-play", style: { marginTop: "6px" }, onclick: async () => {
    err.textContent = ""; btn.disabled = true;
    try { await linkTV(input.value, gallery, shareToken); closeOverlay(ov); toast("TV conectada! A galeria já está abrindo nela."); }
    catch (e) { err.textContent = e.message?.startsWith("Código") ? e.message : authError(e); }
    btn.disabled = false;
  } }, icon("tv"), "Conectar");
  const smart = h("details", { class: "fp-more" },
    h("summary", {}, "Smart TV sem AirPlay/Chromecast? Conectar por código"),
    h("p", { class: "note" }, "Na TV, abra o navegador e acesse:"),
    h("div", { class: "tv-url" }, TV_URL().replace(/^https:\/\//, "")),
    h("p", { class: "note" }, "Aponte a câmera para o QR code ou digite o código:"),
    input, err, btn);
  const d = h("div", { class: "fp-caixa" },
    h("button", { class: "close", "aria-label": "Fechar", onclick: () => closeOverlay(ov) }, icon("close")),
    h("h3", {}, "Assistir na TV"),
    h("div", { class: "fp-card" },
      h("b", {}, noStream ? "Espelhar tela na TV" : "Espelhar a tela"),
      h("p", {}, mirrorHint())),
    CAN_AIRPLAY && (items || []).some((it) => streamUrl(it))
      ? h("button", { class: "cx-play", style: { marginTop: "4px", width: "100%", justifyContent: "center" }, onclick: () => closeOverlay(ov, () => airplay(gallery, items, shareToken)) }, icon("airplay"), "Enviar via AirPlay")
      : null,
    (items || []).some(ytId)
      ? h("button", { class: "cx-play", style: { marginTop: "4px", width: "100%", justifyContent: "center" }, onclick: () => closeOverlay(ov, () => youtubeCastDialog(items)) }, icon("tv"), "Transmitir pelo YouTube")
      : null,
    smart,
    h("button", { class: "fp-close-txt", type: "button", onclick: () => closeOverlay(ov) }, "Fechar"));
  ov = overlay(d);
}

async function pairFromLink(code) {
  mount(h("div", { class: "cx-loading" }, h("span", {}, "Conectando TV…")));
  try {
    let targetGallery = isAdmin ? "ALL" : (currentUser && !currentUser.isAnonymous ? currentUser.uid : "");
    let token = "";
    if (!targetGallery) {
      let last = null;
      try { last = JSON.parse(localStorage.getItem(LAST_GALLERY_KEY) || "null"); } catch {}
      if (last?.token && last?.galleryId) { targetGallery = last.galleryId; token = last.token; }
      else {
        return mount(h("div", { class: "center-msg" }, h("div", {},
          h("h2", {}, "Abra sua galeria primeiro"),
          h("p", {}, "Para conectar esta TV, abra o link exclusivo da sua galeria no celular e toque no botão TV."))));
      }
    }
    await linkTV(code, targetGallery, token);
    mount(h("div", { class: "center-msg" }, h("div", {},
      h("h2", {}, "TV conectada ✓"),
      h("p", {}, isAdmin ? "A galeria completa já está abrindo na TV." : "Sua galeria já está abrindo na TV. Use as setas e o OK do controle para navegar."),
      h("a", { class: "cx-play", href: token ? "#" + token : "#/", style: { textDecoration: "none" } }, "Voltar"))));
  } catch (e) {
    mount(h("div", { class: "center-msg" }, h("div", {},
      h("h2", {}, "Não foi possível conectar"),
      h("p", {}, e.message?.startsWith("Código") ? e.message : authError(e)),
      h("a", { class: "btn btn-line", href: "#/", style: { textDecoration: "none" } }, "Voltar"))));
  }
}

/* ===================== Google Drive (upload direto & pastas) ===================== */
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const DRIVE_CHUNK = 16 * 1024 * 1024; // 16 MB
const VIDEO_TYPE_PRESETS = [
  "Filme Completo",
  "Teaser",
  "Cerimônia na Íntegra",
  "Pré-Wedding",
  "Same Day",
  "Making Of",
  "Festa",
  "Recepção",
  "Votos",
  "Trailer",
];

let gisPromise = null;
const DRIVE_SESSION_KEY = "sb-drive-session";
const driveSession = { token: "", expiresAt: 0, email: "", rootFolder: null, quota: null };
const driveListeners = new Set();
let driveConnectPromise = null;
let driveBridgeError = "";
try {
  const saved = JSON.parse(localStorage.getItem(DRIVE_SESSION_KEY) || "null");
  if (saved?.token && Date.now() < (saved.expiresAt || 0) - 60000) Object.assign(driveSession, saved);
} catch {}
function saveDriveSession() {
  try {
    if (driveSession.token) localStorage.setItem(DRIVE_SESSION_KEY, JSON.stringify(driveSession));
    else localStorage.removeItem(DRIVE_SESSION_KEY);
  } catch {}
}
const folderPromiseCache = new Map();
let activeUploads = 0;

window.addEventListener("beforeunload", (e) => {
  if (activeUploads > 0) {
    e.preventDefault();
    e.returnValue = "Há um envio de filme em andamento. Deseja realmente sair?";
  }
});

function loadGisScript() {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google);
  if (!gisPromise) gisPromise = new Promise((res, rej) => {
    const s = h("script", { src: "https://accounts.google.com/gsi/client", async: true, defer: true });
    s.onload = () => res(window.google);
    s.onerror = () => { gisPromise = null; s.remove(); rej(new Error("Não foi possível carregar o login do Google.")); };
    document.head.append(s);
  });
  return gisPromise;
}

function isDriveConnected() {
  return !!driveSession.token && Date.now() < driveSession.expiresAt - 60000;
}

function notifyDrive() {
  for (const fn of [...driveListeners]) {
    try {
      if (fn() === false) driveListeners.delete(fn);
    } catch { driveListeners.delete(fn); }
  }
}

function fmtBytes(bytes) {
  const n = Number(bytes || 0);
  if (n >= 1024 ** 4) return (n / 1024 ** 4).toFixed(2).replace(".", ",") + " TB";
  if (n >= 1024 ** 3) return (n / 1024 ** 3).toFixed(2).replace(".", ",") + " GB";
  if (n >= 1024 ** 2) return (n / 1024 ** 2).toFixed(1).replace(".", ",") + " MB";
  return Math.max(1, Math.round(n / 1024)) + " KB";
}

function fmtEta(sec) {
  if (!isFinite(sec) || sec <= 0) return "";
  if (sec < 60) return `${Math.ceil(sec)}s restantes`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  if (m < 60) return `${m}min${s > 0 ? " " + s + "s" : ""} restantes`;
  const hr = Math.floor(m / 60);
  return `${hr}h ${m % 60}min restantes`;
}

function sanitizeDriveName(name, fallback = "Sem título") {
  const cleaned = String(name || "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || fallback;
}

function escapeDriveQuery(val) {
  return String(val || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

/* ===================== apagar no Google Drive (vai para a Lixeira do Drive, recuperável por 30 dias) ===================== */
function driveFileIdOf(u) {
  const raw = (u || "").trim();
  if (!raw) return "";
  const v = parseVideo(raw);
  if (v?.provider === "drive") return v.id;
  const m = raw.match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]{20,})/) || raw.match(/drive\.google\.com\/(?:thumbnail|uc)\?(?:.*&)?id=([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : "";
}
async function driveTrash(id) {
  if (!id) return false;
  try {
    await driveApiFetch(`https://www.googleapis.com/drive/v3/files/${id}?supportsAllDrives=true`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trashed: true }),
    });
    return true;
  } catch (e) {
    if (/not found|404/i.test(e?.message || "")) return true; // já não existe
    console.warn("Drive: não foi possível apagar", id, e);
    return false;
  }
}
async function driveParentOf(id) {
  if (!id) return "";
  try {
    const res = await driveApiFetch(`https://www.googleapis.com/drive/v3/files/${id}?fields=parents&supportsAllDrives=true`);
    const d = await res.json();
    return d?.parents?.[0] || "";
  } catch { return ""; }
}
async function driveFolderIsEmpty(folderId) {
  try {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
    const res = await driveApiFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&pageSize=1&supportsAllDrives=true&includeItemsFromAllDrives=true`);
    const d = await res.json();
    return !(d?.files?.length);
  } catch { return false; }
}
/* Apaga os arquivos (filme, capa) e a pasta do tipo se ela ficar vazia */
async function driveDeleteFiles(urls) {
  const ids = [...new Set(urls.map(driveFileIdOf).filter(Boolean))];
  if (!ids.length) return { ok: true, count: 0 };
  const folders = new Set();
  for (const id of ids) { const p = await driveParentOf(id); if (p) folders.add(p); }
  let okAll = true;
  for (const id of ids) okAll = (await driveTrash(id)) && okAll;
  for (const f of folders) {
    if (f === driveSession.rootFolder?.id) continue;
    if (await driveFolderIsEmpty(f)) await driveTrash(f);
  }
  return { ok: okAll, count: ids.length };
}
/* Apaga a pasta inteira do casal (com todos os filmes, capas e fundo) */
async function driveDeleteGallery(data) {
  const urls = [];
  (data.videos || []).forEach((v) => urls.push(v.url, v.download, v.cover));
  urls.push(data.heroBackground, data.heroCover);
  const ids = [...new Set(urls.map(driveFileIdOf).filter(Boolean))];
  if (!ids.length) return { ok: true, count: 0 };
  // pasta do casal = avó do arquivo (Galeria SB Filmes / Casal / Tipo / arquivo)
  const coupleFolders = new Set();
  for (const id of ids) {
    const typeFolder = await driveParentOf(id);
    const couple = typeFolder ? await driveParentOf(typeFolder) : "";
    if (couple && couple !== driveSession.rootFolder?.id && couple !== "root") coupleFolders.add(couple);
  }
  let okAll = true;
  if (coupleFolders.size) {
    for (const f of coupleFolders) okAll = (await driveTrash(f)) && okAll;
  } else {
    for (const id of ids) okAll = (await driveTrash(id)) && okAll;
  }
  return { ok: okAll, count: ids.length };
}

async function driveApiFetch(url, init = {}) {
  const token = await ensureDriveToken();
  const headers = new Headers(init.headers || {});
  headers.set("Authorization", "Bearer " + token);
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    let msg = `Erro do Google Drive (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error?.message) msg = data.error.message;
    } catch {}
    if (res.status === 401) {
      driveSession.token = "";
      driveSession.expiresAt = 0;
      saveDriveSession();
      notifyDrive();
    }
    throw new Error(msg);
  }
  return res;
}

async function fetchDriveAbout() {
  try {
    const res = await driveApiFetch("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress),storageQuota(limit,usage)");
    const data = await res.json();
    driveSession.email = data?.user?.emailAddress || driveSession.email;
    driveSession.quota = data?.storageQuota || null;
    saveDriveSession();
  } catch {}
}

/* Conexão permanente: ponte no Google Apps Script da conta do Drive (só responde ao Admin logado) */
function autoConnectDrive() {
  if (isDriveConnected()) return Promise.resolve(driveSession.token);
  if (!googleDriveConfig?.tokenBridgeUrl || !currentUser || currentUser.isAnonymous || !isAdmin) return Promise.resolve("");
  if (driveConnectPromise) return driveConnectPromise;
  driveConnectPromise = (async () => {
    try {
      const idToken = await currentUser.getIdToken();
      const res = await fetch(googleDriveConfig.tokenBridgeUrl, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ idToken }),
      });
      const data = JSON.parse(await res.text());
      if (!data?.ok || !data.token) throw new Error(data?.error === "unauthorized" ? "Acesso negado pela ponte do Drive." : (data?.error || "Falha na ponte do Drive."));
      driveSession.token = data.token;
      driveSession.expiresAt = Date.now() + ((Number(data.expiresIn) || 3000) * 1000);
      driveSession.email = data.email || googleDriveConfig.defaultAccountHint || "";
      driveSession.rootFolder = data.rootFolder || driveSession.rootFolder;
      driveBridgeError = "";
      folderPromiseCache.clear();
      saveDriveSession();
      notifyDrive();
      fetchDriveAbout().then(notifyDrive).catch(() => {});
      return driveSession.token;
    } catch (e) {
      driveBridgeError = e?.message || "Falha na ponte do Drive.";
      notifyDrive();
      return "";
    } finally {
      driveConnectPromise = null;
    }
  })();
  return driveConnectPromise;
}

async function connectGoogleDrive({ selectAccount = false } = {}) {
  if (!googleDriveConfig?.clientId) throw new Error("Google Drive ainda não configurado.");
  const google = await loadGisScript();
  const tokenResp = await new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: googleDriveConfig.clientId,
      scope: DRIVE_SCOPE,
      hint: selectAccount ? "" : (googleDriveConfig.defaultAccountHint || ""),
      callback: (resp) => {
        if (resp?.error) return reject(new Error(resp.error_description || resp.error));
        if (!resp?.access_token) return reject(new Error("Autorização cancelada."));
        resolve(resp);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || "Janela de autorização fechada."));
      },
    });
    client.requestAccessToken({ prompt: selectAccount ? "select_account consent" : "" });
  });

  driveSession.token = tokenResp.access_token;
  driveSession.expiresAt = Date.now() + ((Number(tokenResp.expires_in) || 3500) * 1000);
  folderPromiseCache.clear();
  await fetchDriveAbout();
  driveSession.rootFolder = await ensureDriveFolder(googleDriveConfig.rootFolderName || "Galeria SB Filmes", "root");
  saveDriveSession();
  notifyDrive();
  toast(`Google Drive conectado! Pasta “${driveSession.rootFolder.name}” pronta.`);
  return driveSession.token;
}

async function ensureDriveToken() {
  if (isDriveConnected()) return driveSession.token;
  if (googleDriveConfig?.tokenBridgeUrl) {
    const t = await autoConnectDrive();
    if (t) return t;
  }
  return connectGoogleDrive({ selectAccount: false });
}

function ensureDriveFolder(rawName, parentId = "root") {
  const name = sanitizeDriveName(rawName, "Pasta");
  const key = `${parentId}::${name.toLowerCase()}`;
  if (folderPromiseCache.has(key)) return folderPromiseCache.get(key);
  const p = (async () => {
    const q = `name = '${escapeDriveQuery(name)}' and mimeType = 'application/vnd.google-apps.folder' and '${escapeDriveQuery(parentId)}' in parents and trashed = false`;
    const listUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,webViewLink)&pageSize=5`;
    const res = await driveApiFetch(listUrl);
    const data = await res.json();
    if (data?.files?.length) return data.files[0];

    const createRes = await driveApiFetch("https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        mimeType: "application/vnd.google-apps.folder",
        parents: [parentId],
      }),
    });
    return createRes.json();
  })().catch((e) => {
    folderPromiseCache.delete(key);
    throw e;
  });
  folderPromiseCache.set(key, p);
  return p;
}

async function ensureClientFolder(coupleName) {
  await ensureDriveToken();
  const root = driveSession.rootFolder || await ensureDriveFolder(googleDriveConfig.rootFolderName || "Galeria SB Filmes", "root");
  driveSession.rootFolder = root;
  const coupleFolder = await ensureDriveFolder(sanitizeDriveName(coupleName, "Cliente sem nome"), root.id);
  return { root, coupleFolder };
}

async function ensureClientVideoFolder(coupleName, videoCategory) {
  const { root, coupleFolder } = await ensureClientFolder(coupleName);
  const catName = sanitizeDriveName(videoCategory, "Filme");
  const videoFolder = await ensureDriveFolder(catName, coupleFolder.id);
  return {
    root,
    coupleFolder,
    videoFolder,
    pathLabel: `${root.name} / ${coupleFolder.name} / ${videoFolder.name}`,
  };
}

function formatDurationText(sec) {
  const d = Math.round(sec || 0);
  if (!d || !isFinite(d)) return "";
  const h = Math.floor(d / 3600);
  const m = Math.floor((d % 3600) / 60);
  const s = d % 60;
  if (h > 0) return `${h}h ${m}min`;
  if (m >= 5) return `${m} min`;
  if (m > 0) return `${m} min ${String(s).padStart(2, "0")}s`;
  return `${s}s`;
}

function readLocalVideoMeta(file) {
  return new Promise((resolve) => {
    let settled = false;
    let url = "";
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "metadata";

    const finish = (meta) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { v.pause(); v.removeAttribute("src"); v.load(); } catch {}
      if (url) { try { URL.revokeObjectURL(url); } catch {} }
      resolve(meta);
    };

    const timer = setTimeout(() => finish({ duration: "", posterBlob: null, posterPreviewUrl: "" }), 6000);
    let durationTxt = "";

    const captureFrame = () => {
      try {
        const vw = v.videoWidth || 0;
        const vh = v.videoHeight || 0;
        if (!vw || !vh) return finish({ duration: durationTxt, posterBlob: null, posterPreviewUrl: "" });
        const tw = vw >= 2560 ? 2560 : 1920;
        const th = vw >= 2560 ? 1440 : 1080;
        const canvas = document.createElement("canvas");
        canvas.width = tw;
        canvas.height = th;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        const scale = Math.max(tw / vw, th / vh);
        const sw = vw * scale;
        const sh = vh * scale;
        ctx.drawImage(v, (tw - sw) / 2, (th - sh) / 2, sw, sh);
        canvas.toBlob((blob) => {
          const preview = blob ? URL.createObjectURL(blob) : "";
          finish({ duration: durationTxt, posterBlob: blob || null, posterPreviewUrl: preview });
        }, "image/jpeg", 0.92);
      } catch {
        finish({ duration: durationTxt, posterBlob: null, posterPreviewUrl: "" });
      }
    };

    v.onloadedmetadata = () => {
      durationTxt = formatDurationText(v.duration);
      try {
        const d = v.duration || 0;
        if (d > 0 && isFinite(d)) {
          v.currentTime = Math.min(8, Math.max(1.5, d * 0.15));
        } else {
          captureFrame();
        }
      } catch {
        captureFrame();
      }
    };
    v.onseeked = captureFrame;
    v.onerror = () => finish({ duration: durationTxt, posterBlob: null, posterPreviewUrl: "" });

    try {
      url = URL.createObjectURL(file);
      v.src = url;
    } catch {
      finish({ duration: "", posterBlob: null, posterPreviewUrl: "" });
    }
  });
}

async function uploadSmallImageToDrive({ blob, fileName = "capa.jpg", folderId }) {
  if (!blob || !folderId) return null;
  const token = await ensureDriveToken();
  const safeName = sanitizeDriveName(fileName, "capa.jpg");
  const mimeType = blob.type || "image/jpeg";
  const metadata = { name: safeName, parents: [folderId] };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json; charset=UTF-8" }));
  form.append("file", blob, safeName);

  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink", {
    method: "POST",
    headers: { Authorization: "Bearer " + token },
    body: form,
  });
  if (!res.ok) {
    let msg = `Falha ao enviar capa (${res.status}).`;
    try { const j = await res.json(); if (j?.error?.message) msg = j.error.message; } catch {}
    throw new Error(msg);
  }
  const data = await res.json();
  if (!data?.id) return null;
  try {
    await driveApiFetch(`https://www.googleapis.com/drive/v3/files/${data.id}/permissions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "reader", type: "anyone" }),
    });
  } catch {}
  return {
    fileId: data.id,
    imageUrl: `https://lh3.googleusercontent.com/d/${data.id}=w2560`,
    folderLink: `https://drive.google.com/drive/folders/${folderId}`,
  };
}

function sendChunkXhr(url, chunk, start, end, total, mimeType, token, signal, onChunkProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    xhr.setRequestHeader("Authorization", "Bearer " + token);
    xhr.setRequestHeader("Content-Type", mimeType || "application/octet-stream");
    xhr.setRequestHeader("Content-Range", `bytes ${start}-${end}/${total}`);

    const onAbort = () => {
      try { xhr.abort(); } catch {}
      reject(new DOMException("Envio cancelado.", "AbortError"));
    };
    if (signal) {
      if (signal.aborted) return onAbort();
      signal.addEventListener("abort", onAbort, { once: true });
    }
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) onChunkProgress(start + ev.loaded);
    };
    xhr.onload = () => {
      if (signal) signal.removeEventListener("abort", onAbort);
      resolve({ status: xhr.status, range: xhr.getResponseHeader("Range"), responseText: xhr.responseText });
    };
    xhr.onerror = () => {
      if (signal) signal.removeEventListener("abort", onAbort);
      resolve({ status: 0, range: null, responseText: "" });
    };
    xhr.send(chunk);
  });
}

async function queryUploadedOffset(sessionUri, total, token) {
  try {
    const res = await fetch(sessionUri, {
      method: "PUT",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Range": `bytes */${total}`,
      },
    });
    if (res.status === 308) {
      const range = res.headers.get("Range") || "";
      const m = range.match(/bytes=0-(\d+)/i);
      return { offset: m ? Number(m[1]) + 1 : 0, data: null };
    }
    if (res.status === 200 || res.status === 201) {
      let data = null;
      try { data = await res.json(); } catch {}
      return { offset: total, data };
    }
  } catch {}
  return null;
}

async function uploadFileToDrive({ file, coupleName, videoCategory, nameSuffix = "", posterBlob = null, onProgress, signal }) {
  activeUploads += 1;
  let sessionUri = "";
  try {
    const token = await ensureDriveToken();
    const { videoFolder, pathLabel } = await ensureClientVideoFolder(coupleName, videoCategory);
    const extMatch = (file.name || "").match(/(\.[A-Za-z0-9]{2,5})$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : ".mp4";
    const fileName = `${sanitizeDriveName(coupleName, "Casal")} - ${sanitizeDriveName(videoCategory, "Filme")}${nameSuffix}${ext}`;
    const mimeType = file.type || "video/mp4";

    onProgress?.({ pct: 0, loaded: 0, total: file.size, speedBps: 0, etaSec: 0, pathLabel, stage: "Iniciando envio…" });

    const initRes = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": mimeType,
        "X-Upload-Content-Length": String(file.size),
      },
      body: JSON.stringify({
        name: fileName,
        parents: [videoFolder.id],
      }),
    });
    if (!initRes.ok) {
      let msg = `Não foi possível iniciar o envio (${initRes.status}).`;
      try { const j = await initRes.json(); if (j?.error?.message) msg = j.error.message; } catch {}
      throw new Error(msg);
    }
    sessionUri = initRes.headers.get("Location") || "";
    if (!sessionUri) throw new Error("O Google Drive não retornou a sessão de envio.");

    const total = file.size;
    let offset = 0;
    let retries = 0;
    let resultData = null;
    const startedAt = Date.now();

    while (offset < total) {
      if (signal?.aborted) throw new DOMException("Envio cancelado.", "AbortError");
      const end = Math.min(offset + DRIVE_CHUNK, total) - 1;
      const chunk = file.slice(offset, end + 1);
      const curToken = await ensureDriveToken();
      const resp = await sendChunkXhr(sessionUri, chunk, offset, end, total, mimeType, curToken, signal, (loaded) => {
        const elapsed = Math.max(0.25, (Date.now() - startedAt) / 1000);
        const speedBps = loaded / elapsed;
        const etaSec = speedBps > 0 ? (total - loaded) / speedBps : 0;
        onProgress?.({
          pct: Math.min(99, Math.round((loaded / total) * 100)),
          loaded,
          total,
          speedBps,
          etaSec,
          pathLabel,
          stage: "Enviando para o Drive…",
        });
      });

      if (resp.status === 200 || resp.status === 201) {
        resultData = JSON.parse(resp.responseText || "{}");
        offset = total;
        break;
      }
      if (resp.status === 308) {
        retries = 0;
        const m = (resp.range || "").match(/bytes=0-(\d+)/i);
        offset = m ? Number(m[1]) + 1 : end + 1;
        continue;
      }
      if (resp.status === 0 || resp.status === 429 || resp.status >= 500) {
        retries += 1;
        if (retries > 4) throw new Error("A conexão caiu várias vezes durante o envio. Tente novamente.");
        onProgress?.({ pct: Math.min(99, Math.round((offset / total) * 100)), loaded: offset, total, speedBps: 0, etaSec: 0, pathLabel, stage: `Reconectando (tentativa ${retries}/4)…` });
        await new Promise((r) => setTimeout(r, 1200 * Math.pow(2, retries - 1)));
        const resumed = await queryUploadedOffset(sessionUri, total, await ensureDriveToken());
        if (resumed) {
          offset = resumed.offset;
          if (resumed.data) resultData = resumed.data;
        }
        continue;
      }
      let msg = `Falha no envio (${resp.status}).`;
      try { const j = JSON.parse(resp.responseText || "{}"); if (j?.error?.message) msg = j.error.message; } catch {}
      throw new Error(msg);
    }

    if (!resultData?.id) throw new Error("Envio concluído sem ID de arquivo.");
    onProgress?.({ pct: 99, loaded: total, total, speedBps: 0, etaSec: 0, pathLabel, stage: "Liberando link para o cliente…" });

    try {
      await driveApiFetch(`https://www.googleapis.com/drive/v3/files/${resultData.id}/permissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "reader", type: "anyone" }),
      });
    } catch {}

    let coverUrl = "";
    if (posterBlob) {
      try {
        onProgress?.({ pct: 99, loaded: total, total, speedBps: 0, etaSec: 0, pathLabel, stage: "Salvando capa automática…" });
        const imgRes = await uploadSmallImageToDrive({ blob: posterBlob, fileName: "capa.jpg", folderId: videoFolder.id });
        coverUrl = imgRes?.imageUrl || "";
      } catch {}
    }

    fetchDriveAbout().then(notifyDrive).catch(() => {});
    onProgress?.({ pct: 100, loaded: total, total, speedBps: 0, etaSec: 0, pathLabel, stage: "Concluído ✓" });

    return {
      fileId: resultData.id,
      fileName: resultData.name || fileName,
      viewUrl: `https://drive.google.com/file/d/${resultData.id}/view?usp=sharing`,
      coverUrl,
      folderId: videoFolder.id,
      folderLink: videoFolder.webViewLink || `https://drive.google.com/drive/folders/${videoFolder.id}`,
      pathLabel,
    };
  } catch (e) {
    if (e?.name === "AbortError" && sessionUri && driveSession.token) {
      fetch(sessionUri, { method: "DELETE", headers: { Authorization: "Bearer " + driveSession.token } }).catch(() => {});
    }
    throw e;
  } finally {
    activeUploads = Math.max(0, activeUploads - 1);
  }
}

function createDriveStatusBar({ coupleName = "", compact = false, onOrganizeAll = null } = {}) {
  const bar = h("div", { class: "drv-bar" + (compact ? " compact" : "") });
  const render = () => {
    if (!bar.isConnected) return false;
    const connected = isDriveConnected();
    const connecting = !connected && !!driveConnectPromise;
    const usage = Number(driveSession.quota?.usage || 0);
    const limit = Number(driveSession.quota?.limit || 0);
    const pct = limit > 0 ? Math.min(100, (usage / limit) * 100) : 0;
    const barW = usage > 0 ? Math.max(2, pct) : 0;
    const freeTxt = limit > 0 ? `${fmtBytes(Math.max(0, limit - usage))} livres` : "";
    const fillCls = "drv-quota-fill" + (pct >= 92 ? " high" : (pct >= 80 ? " warn" : ""));

    let statusEl;
    if (connected) {
      statusEl = h("div", { class: "drv-status drv-quota" },
        h("div", { class: "drv-quota-head" },
          h("span", { class: "drv-quota-title" },
            h("span", { class: "drv-dot on" }),
            h("b", {}, "Armazenamento")),
          h("span", { class: "drv-quota-val", title: freeTxt },
            limit > 0 ? `${fmtBytes(usage)} de ${fmtBytes(limit)}` : "Conectado")),
        h("div", { class: "drv-quota-track" },
          h("div", { class: fillCls, style: { width: `${barW}%` } })),
        h("small", {}, limit > 0 ? `${freeTxt} (${pct.toFixed(1).replace(".", ",")}% em uso)` : "Carregando espaço…"));
    } else if (connecting) {
      statusEl = h("div", { class: "drv-status drv-quota" },
        h("div", { class: "drv-quota-head" },
          h("span", { class: "drv-quota-title" },
            h("span", { class: "drv-dot" }),
            h("b", {}, "Armazenamento")),
          h("span", { class: "drv-quota-val" }, "Conectando…")),
        h("div", { class: "drv-quota-track" },
          h("div", { class: "drv-quota-fill", style: { width: "0%" } })),
        h("small", {}, "Sincronizando espaço disponível…"));
    } else {
      statusEl = h("div", { class: "drv-status" },
        h("span", { class: "drv-dot" }),
        h("div", {},
          h("b", {}, "Armazenamento"),
          h("small", {}, driveBridgeError ? "Não foi possível carregar automaticamente." : "Aguardando conexão com o Google Drive.")));
    }

    const actions = h("div", { class: "drv-actions" });
    if (connecting) {
      // aguardando conexão automática
    } else if (!connected) {
      const btn = h("button", {
        class: "btn btn-gold btn-sm",
        type: "button",
        onclick: async () => {
          btn.disabled = true;
          btn.textContent = "Conectando…";
          try { await ensureDriveToken(); }
          catch (e) { toast(e.message || "Não foi possível conectar o Google Drive.", true); }
          render();
        },
      }, icon("cloud"), driveBridgeError ? "Reconectar Google Drive" : "Conectar Google Drive");
      actions.append(btn);
    } else {
      if (driveSession.rootFolder?.id) {
        actions.append(h("a", {
          class: "btn btn-line btn-sm",
          target: "_blank",
          rel: "noopener",
          href: driveSession.rootFolder.webViewLink || `https://drive.google.com/drive/folders/${driveSession.rootFolder.id}`,
          style: { textDecoration: "none" },
        }, icon("folder"), "Abrir Galeria SB Filmes"));
      }
      if (coupleName) {
        const cfBtn = h("button", {
          class: "btn btn-line btn-sm",
          type: "button",
          onclick: async () => {
            cfBtn.disabled = true;
            try {
              const { coupleFolder } = await ensureClientFolder(coupleName);
              window.open(coupleFolder.webViewLink || `https://drive.google.com/drive/folders/${coupleFolder.id}`, "_blank", "noopener");
            } catch (e) { toast(e.message || "Erro ao abrir pasta do casal.", true); }
            cfBtn.disabled = false;
          },
        }, icon("folder"), "Pasta do casal");
        actions.append(cfBtn);
      }
      if (onOrganizeAll) {
        const orgBtn = h("button", {
          class: "btn btn-line btn-sm",
          type: "button",
          onclick: () => onOrganizeAll(orgBtn),
        }, icon("folder"), "Organizar pastas dos clientes");
        actions.append(orgBtn);
      }
    }
    bar.replaceChildren(statusEl, actions);
    return true;
  };
  driveListeners.add(render);
  // Renderiza no próximo frame (bar já no DOM) e conecta automaticamente
  requestAnimationFrame(() => {
    if (!isDriveConnected() && googleDriveConfig?.tokenBridgeUrl) {
      const p = autoConnectDrive();
      render();
      p.finally(() => render());
    } else render();
  });
  return bar;
}

/* ===================== admin: lista ===================== */
async function renderAdmin() {
  tema(false);
  document.title = `${BRAND} · Administração`;
  const statsBox = h("div", { class: "adm-stats" });
  const filtersBox = h("div", { class: "adm-filters" });
  const grid = h("div", { class: "client-grid" }, h("div", { class: "spinner" }));
  const search = h("input", { type: "search", placeholder: "Buscar casal, e-mail ou local…", "aria-label": "Buscar" });
  let list = [];
  let organizeRan = false;

  // Organiza automaticamente (em segundo plano) as pastas com o nome de cada casal
  const autoOrganize = async () => {
    if (organizeRan || !list.length) return;
    const t = await autoConnectDrive();
    if (!t) return;
    organizeRan = true;
    try {
      for (const c of list) {
        await ensureClientFolder(c.coupleName || "Cliente sem nome");
        for (const v of (c.videos || []).filter((x) => (x.title || "").trim())) {
          await ensureClientVideoFolder(c.coupleName || "Cliente sem nome", v.title);
        }
      }
    } catch {}
  };

  const organizeAllFolders = async (btn) => {
    if (!list.length) return toast("Nenhum cliente cadastrado ainda.");
    btn.disabled = true;
    const oldTxt = btn.textContent;
    let clientsOk = 0;
    let subOk = 0;
    try {
      await ensureDriveToken();
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        btn.textContent = `Organizando ${i + 1}/${list.length}…`;
        await ensureClientFolder(c.coupleName || "Cliente sem nome");
        clientsOk += 1;
        const vids = (c.videos || []).filter((v) => (v.title || "").trim());
        for (const v of vids) {
          await ensureClientVideoFolder(c.coupleName || "Cliente sem nome", v.title);
          subOk += 1;
        }
      }
      toast(`Pastas organizadas: ${clientsOk} casais e ${subOk} subpastas de vídeo!`);
    } catch (e) {
      toast(e.message || "Erro ao organizar pastas.", true);
    } finally {
      btn.disabled = false;
      btn.replaceChildren(icon("folder"), oldTxt || "Organizar pastas dos clientes");
    }
  };
  const drvBar = createDriveStatusBar({ onOrganizeAll: organizeAllFolders });

  mount(topbar(currentUser.email),
    h("main", { class: "admin" },
      h("div", { class: "admin-head" },
        h("div", {}, h("h1", {}, "Seus clientes"), h("p", {}, "Gerencie galerias, links diretos secretos e filmes em um só lugar.")),
        h("div", { style: { display: "flex", gap: "10px", flexWrap: "wrap" } },
          h("button", { class: "btn btn-line", onclick: () => go("todos") }, icon("play"), "Galeria completa"),
          h("button", { class: "btn btn-gold", onclick: () => go("novo") }, "+ Novo cliente"))),
      statsBox,
      drvBar,
      h("div", { class: "adm-toolbar" },
        filtersBox,
        h("div", { class: "field search" }, search)),
      grid));

  let activeFilter = "all";
  try {
    const snap = await fb.getDocs(fb.collection(fb.db, "galleries"));
    list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (e) { grid.replaceChildren(h("p", { class: "note" }, authError(e))); return; }

  const drawStats = () => {
    const totalVideos = list.reduce((acc, c) => acc + (c.videos || []).length, 0);
    const withShare = list.filter((c) => !!c.shareToken).length;
    const withPass = list.filter((c) => !!c.galleryPassword).length;
    statsBox.replaceChildren(
      h("div", { class: "adm-stat" }, h("b", {}, String(list.length)), h("span", {}, list.length === 1 ? "Cliente" : "Clientes")),
      h("div", { class: "adm-stat" }, h("b", {}, String(totalVideos)), h("span", {}, totalVideos === 1 ? "Filme" : "Filmes")),
      h("div", { class: "adm-stat" }, h("b", {}, String(withShare)), h("span", {}, withShare === 1 ? "Link direto" : "Links diretos")),
      h("div", { class: "adm-stat" }, h("b", {}, String(withPass)), h("span", {}, "Com senha")));
  };

  const FILTERS = [
    ["all", "Todos"],
    ["link", "Com link direto"],
    ["nolink", "Sem link"],
    ["empty", "Sem vídeos"],
  ];
  const drawFilters = () => {
    filtersBox.replaceChildren(...FILTERS.map(([id, label]) =>
      h("button", {
        class: "adm-chip" + (activeFilter === id ? " on" : ""),
        type: "button",
        onclick: () => { activeFilter = id; drawFilters(); draw(); }
      }, label)));
  };

  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const items = list.filter((c) => {
      if (q && !(c.coupleName || "").toLowerCase().includes(q) && !(c.email || "").toLowerCase().includes(q) && !(c.venue || "").toLowerCase().includes(q)) return false;
      if (activeFilter === "link" && !c.shareToken) return false;
      if (activeFilter === "nolink" && c.shareToken) return false;
      if (activeFilter === "empty" && (c.videos || []).length > 0) return false;
      return true;
    });
    if (!items.length) {
      grid.replaceChildren(h("div", { class: "empty-row", style: { gridColumn: "1/-1", margin: 0 } }, list.length ? "Nenhum cliente encontrado para este filtro." : "Nenhum cliente ainda. Clique em “Novo cliente” para começar."));
      return;
    }
    grid.replaceChildren(...items.map((c) => {
      const vids = (c.videos || []);
      const validCount = vids.filter((v) => parseVideo(v.url)).length;
      const heroItem = vids.find((v) => v.id === c.heroId) || vids[0];
      const imgEl = h("div", { class: "card-img" });
      applyCover(imgEl, heroItem, c.heroCover);
      const linkUrl = c.shareToken ? SHARE_URL(c.shareToken) : "";
      const waText = linkUrl ? shareMessage(linkUrl, c.coupleName) : "";
      const actions = c.shareToken
        ? [
            h("button", { class: "cc-act gold", type: "button", onclick: async () => { try { await navigator.clipboard.writeText(linkUrl); toast("Link copiado"); } catch { toast("Não foi possível copiar.", true); } } }, "Copiar link"),
            h("a", { class: "cc-act", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + encodeURIComponent(waText) }, "WhatsApp"),
            h("a", { class: "cc-act", target: "_blank", rel: "noopener", href: "#" + c.shareToken }, "Abrir"),
          ]
        : [
            h("button", { class: "cc-act gold", type: "button", onclick: async (ev) => {
              ev.currentTarget.disabled = true;
              try {
                c.shareToken = await createShareToken(c.uid, c, "");
                toast("Link direto gerado!");
                drawStats();
                draw();
              } catch (e) { toast(authError(e), true); ev.currentTarget.disabled = false; }
            } }, "Gerar link"),
            h("a", { class: "cc-act", href: "#/galeria/" + c.uid }, "Prévia"),
          ];
      return h("article", { class: "client-card" },
        h("button", { class: "cc-main", type: "button", onclick: () => go("cliente/" + c.uid) },
          h("div", { class: "cc-cover-wrap" },
            imgEl,
            h("span", { class: "cc-count" }, `${validCount}/${vids.length} ${vids.length === 1 ? "filme" : "filmes"}`)),
          h("div", { class: "cc-body" },
            h("div", { class: "cc-name" }, c.coupleName || "(sem nome)"),
            h("div", { class: "cc-sub" }, [formatDate(c.date), c.venue].filter(Boolean).join(" · ") || "Sem data definida"),
            c.email ? h("div", { class: "cc-sub" }, c.email) : null,
            h("div", { style: { display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "4px" } },
              c.shareToken ? h("span", { class: "cx-badge" }, "Link direto") : h("span", { class: "cx-badge lock" }, "Sem link"),
              c.galleryPassword ? h("span", { class: "cx-badge lock" }, "Com senha") : null))),
        h("div", { class: "cc-actions" }, ...actions));
    }));
  };
  search.addEventListener("input", draw);
  drawStats();
  drawFilters();
  draw();
  autoOrganize();
}

/* ===================== admin: editor ===================== */
const uidGen = () => Math.random().toString(36).slice(2, 10);

async function renderEditor(uid) {
  tema(false);
  const isNew = !uid;
  let data = { coupleName: "", date: "", venue: "", message: "", email: "", videos: [], heroId: "", heroBackground: "", heroCover: "", galleryPassword: "", shareToken: "" };
  if (!isNew) {
    mount(topbar(currentUser.email), h("div", { class: "boot" }, h("div", { class: "spinner" })));
    try {
      const snap = await fb.getDoc(fb.doc(fb.db, "galleries", uid));
      if (snap.exists()) data = { ...data, ...snap.data() };
    } catch (e) { toast(authError(e), true); }
  }
  document.title = `${data.coupleName || "Novo cliente"} · ${BRAND}`;
  const videos = (data.videos || []).map((v) => ({ ...v })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  let heroId = data.heroId || videos[0]?.id || "";
  let heroBackground = data.heroBackground || "";
  let heroCover = data.heroCover || "";

  const f = {};
  const inp = (key, attrs = {}) => (f[key] = h(attrs.tag || "input", { ...attrs, tag: null, value: attrs.tag ? null : (data[key] || "") }), attrs.tag && (f[key].value = data[key] || ""), f[key]);
  const field = (label, el, hint) => h("div", { class: "field" }, h("label", {}, label), el, hint ? h("div", { class: "hint" }, hint) : null);

  let isDirty = false;
  const saveBarRef = { el: null };
  const summaryBox = h("div", { class: "ed-summary" });
  const markDirty = () => {
    if (isNew) return;
    isDirty = true;
    saveBarRef.el?.classList.add("dirty");
  };
  const clearDirty = () => {
    isDirty = false;
    saveBarRef.el?.classList.remove("dirty");
  };
  const updateSummary = () => {
    if (isNew) return;
    const validV = videos.filter((v) => parseVideo(v.url)).length;
    const hasLink = !!data.shareToken;
    const hasPw = !!(f.galleryPassword?.value.trim());
    summaryBox.replaceChildren(
      h("span", { class: "ed-sum-pill " + (hasLink ? "ok" : "warn") }, hasLink ? "Link direto ativo" : "Sem link direto ainda"),
      h("span", { class: "ed-sum-pill " + (validV > 0 ? "gold" : "warn") }, `${validV}/${videos.length} ${videos.length === 1 ? "vídeo pronto" : "vídeos prontos"}`),
      h("span", { class: "ed-sum-pill " + (hasPw ? "gold" : "") }, hasPw ? "Protegida por senha" : "Abertura direta sem senha"));
  };

  const pwInput = inp("galleryPassword", { type: "password", placeholder: "Em branco = abre direto sem senha", autocomplete: "off" });
  const pwEye = h("button", { class: "pw-eye", type: "button", title: "Mostrar senha", "aria-label": "Mostrar senha", onclick: () => {
    const show = pwInput.type === "password";
    pwInput.type = show ? "text" : "password";
    pwEye.replaceChildren(icon(show ? "eyeOff" : "eye"));
    pwEye.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
    pwEye.title = pwEye.getAttribute("aria-label");
  } }, icon("eye"));

  const infoPanel = h("section", { class: "panel" },
    h("h2", {}, isNew ? "Novo cliente" : "Dados do casal"),
    h("div", { class: "grid-2" },
      field("Nome do casal", inp("coupleName", { placeholder: "Ana & Pedro" })),
      field("Data do casamento", inp("date", { type: "date" })),
      field("Local", inp("venue", { placeholder: "Fazenda Santa Clara, Campo Grande" })),
      field("E-mail do casal (opcional)", inp("email", { type: "email", placeholder: "cliente@email.com" }), "Apenas para contato e envio do link por e-mail."),
      field("Senha da galeria (opcional)", h("div", { class: "pw-wrap" }, pwInput, pwEye), "Se preenchida, o casal digita esta senha simples ao abrir o link.")),
    isNew ? h("p", { class: "note" }, "Ao criar, você recebe um link direto secreto para enviar ao casal — eles abrem na hora, sem precisar criar conta ou login.") : null,
    field("Mensagem para o casal (opcional)", inp("message", { tag: "textarea", placeholder: "Uma dedicatória que aparece na página da galeria, abaixo dos filmes." })));

  Object.values(f).forEach((el) => el.addEventListener("input", () => { markDirty(); updateSummary(); }));

  // ----- vídeos
  const typeDatalist = h("datalist", { id: "sb-video-types" },
    ...VIDEO_TYPE_PRESETS.map((t) => h("option", { value: t })));

  const persistAfterUpload = async () => {
    if (isNew) return;
    const payload = {
      coupleName: f.coupleName.value.trim(),
      date: f.date.value,
      venue: f.venue.value.trim(),
      email: f.email.value.trim().toLowerCase(),
      galleryPassword: f.galleryPassword.value.trim(),
      message: f.message.value.trim(),
      heroBackground: heroBackground.trim(),
      heroCover: heroCover.trim(),
      heroId,
      videos: videos.map((v, i) => ({
        id: v.id,
        title: (v.title || "").trim(),
        url: (v.url || "").trim(),
        cover: (v.cover || "").trim(),
        duration: (v.duration || "").trim(),
        download: (v.download || "").trim(),
        order: i,
      })),
      updatedAt: fb.serverTimestamp(),
    };
    await fb.updateDoc(fb.doc(fb.db, "galleries", uid), payload);
    if (data.shareToken) {
      await fb.setDoc(fb.doc(fb.db, "shares", data.shareToken), await publicShareData(uid, { ...data, ...payload }), { merge: true });
    }
    data = { ...data, ...payload };
    clearDirty();
    updateSummary();
  };

  const renderUploadProgress = (box, prog, onCancel) => {
    box.className = "drv-prog";
    const fill = h("div", { class: "drv-prog-fill", style: { width: `${prog.pct || 0}%` } });
    const cancelBtn = onCancel
      ? h("button", { class: "btn btn-danger btn-sm", type: "button", style: { height: "26px", padding: "0 10px", fontSize: "11px" }, onclick: onCancel }, "Cancelar")
      : null;
    box.replaceChildren(
      h("div", { class: "drv-prog-head" },
        h("span", { title: prog.pathLabel || "" }, prog.pathLabel || "Galeria SB Filmes"),
        h("b", {}, `${prog.pct || 0}%`)),
      h("div", { class: "drv-prog-track" }, fill),
      h("div", { class: "drv-prog-meta" },
        h("span", {}, [
          prog.stage,
          prog.total ? `${fmtBytes(prog.loaded)} / ${fmtBytes(prog.total)}` : "",
          prog.speedBps > 0 ? `${fmtBytes(prog.speedBps)}/s` : "",
          fmtEta(prog.etaSec),
        ].filter(Boolean).join(" · ")),
        cancelBtn));
  };

  const list = h("div", { style: { display: "grid", gap: "14px" } });
  const drawVideos = () => {
    updateSummary();
    if (!videos.length) {
      list.replaceChildren(h("div", { class: "empty-row", style: { margin: 0 } }, "Nenhum vídeo ainda. Adicione quando os filmes estiverem prontos."));
      return;
    }
    list.replaceChildren(...videos.map((v, i) => {
      const thumb = h("div", { class: "video-thumb" });
      const tag = h("span", { class: "src-tag" });
      const testBtn = h("button", { class: "thumb-play hidden", type: "button", onclick: () => openPlayer(v, { tvMode: false }) }, icon("play"), "Testar");
      thumb.append(tag, testBtn);
      let localPreviewUrl = "";
      const updThumb = () => {
        const p = parseVideo(v.url);
        thumb.style.backgroundImage = bgUrl(safeUrl(v.cover) || autoCover(p)) || (localPreviewUrl ? `url("${localPreviewUrl}")` : "");
        const cls = p ? { youtube: "yt", drive: "drive", vimeo: "vimeo", file: "file" }[p.provider] : "";
        tag.className = "src-tag" + (cls ? " " + cls : "");
        tag.textContent = p ? { youtube: "YouTube", drive: "Drive", vimeo: "Vimeo", file: "Arquivo" }[p.provider] : "Aguardando";
        testBtn.classList.toggle("hidden", !p);
      };
      updThumb();
      const inputs = {};
      const bind = (key, attrs) => {
        const el = h("input", { ...attrs, value: v[key] || "" });
        inputs[key] = el;
        el.addEventListener("input", () => { v[key] = el.value; markDirty(); });
        return el;
      };

      const fileInput = h("input", { type: "file", accept: "video/*", class: "hidden" });
      const progBox = h("div", { class: "hidden" });
      const statusHint = h("span", { class: "drv-upload-hint" });
      const upBtn = h("button", { class: "btn btn-gold btn-sm", type: "button", onclick: () => fileInput.click() }, icon("upload"), "Subir filme");

      // Versão leve: é a que toca no site; o original fica só para baixar. Poupa a cota do Drive.
      const lightInput = h("input", { type: "file", accept: "video/mp4,.mp4", class: "hidden" });
      const lightBtn = h("button", { class: "btn btn-line btn-sm hidden", type: "button", title: "MP4 H.264, até 16 Mbps. Toca no site; o original continua no botão Baixar.", onclick: () => lightInput.click() }, icon("upload"), "Subir versão leve");
      const hasLight = () => {
        const u = driveFileIdOf(v.url), d = driveFileIdOf(v.download);
        return !!(u && d && u !== d);
      };

      const updStatus = () => {
        const p = parseVideo(v.url);
        lightBtn.classList.toggle("hidden", p?.provider !== "drive");
        lightBtn.replaceChildren(icon("upload"), hasLight() ? "Trocar versão leve" : "Subir versão leve");
        const durTxt = v.duration ? ` · ${v.duration}` : "";
        if (p) {
          upBtn.replaceChildren(icon("upload"), "Substituir filme");
          statusHint.className = "drv-ready";
          statusHint.textContent = p.provider === "drive"
            ? `✓ Vídeo pronto no Drive${durTxt} · ${hasLight() ? "Assiste na versão leve, baixa o original" : "Assistir e baixar ativos"}`
            : `✓ Vídeo vinculado (${{ youtube: "YouTube", vimeo: "Vimeo", file: "Arquivo" }[p.provider] || "Pronto"})${durTxt}`;
        } else {
          upBtn.replaceChildren(icon("upload"), "Subir filme");
          statusHint.className = "drv-upload-hint";
          statusHint.textContent = "Envie o arquivo ou arraste aqui — o site salva na pasta, calcula a duração e gera a capa automaticamente.";
        }
      };
      updStatus();

      const startUpload = async (file) => {
        if (!file) return;
        const couple = f.coupleName.value.trim();
        if (!couple) return toast("Preencha o nome do casal antes de enviar o filme.", true);
        const category = (v.title || "").trim() || "Filme";
        if (!v.title) {
          v.title = category;
          if (inputs.title) inputs.title.value = category;
        }
        const ctrl = new AbortController();
        upBtn.disabled = true;
        renderUploadProgress(progBox, { pct: 0, loaded: 0, total: file.size, speedBps: 0, etaSec: 0, pathLabel: `Galeria SB Filmes / ${couple} / ${category}`, stage: "Preparando pasta e capa…" }, () => ctrl.abort());

        const meta = await readLocalVideoMeta(file);
        if (meta.posterPreviewUrl) {
          if (localPreviewUrl) { try { URL.revokeObjectURL(localPreviewUrl); } catch {} }
          localPreviewUrl = meta.posterPreviewUrl;
          thumb.style.backgroundImage = `url("${localPreviewUrl}")`;
        }
        try {
          const res = await uploadFileToDrive({
            file,
            coupleName: couple,
            videoCategory: category,
            posterBlob: meta.posterBlob,
            signal: ctrl.signal,
            onProgress: (p) => renderUploadProgress(progBox, p, p.pct < 100 ? () => ctrl.abort() : null),
          });
          const oldFiles = [v.url, v.download, v.cover].filter((u) => driveFileIdOf(u) && driveFileIdOf(u) !== res.fileId);
          v.url = res.viewUrl;
          v.download = res.viewUrl;
          if (res.coverUrl) v.cover = res.coverUrl;
          if (oldFiles.length) driveDeleteFiles(oldFiles).catch(() => {});
          if (meta.duration) v.duration = meta.duration;
          updThumb();
          updStatus();
          markDirty();
          updateSummary();
          if (!isNew) {
            await persistAfterUpload();
            toast(`Enviado para ${res.pathLabel} e salvo na galeria!`);
          } else {
            toast(`Enviado para ${res.pathLabel}! Clique em “Criar cliente” para publicar.`);
          }
          progBox.replaceChildren(
            h("div", { class: "drv-prog-head" },
              h("span", {}, `Salvo em: ${res.pathLabel}`),
              h("a", { class: "link-btn", href: res.folderLink, target: "_blank", rel: "noopener" }, "Abrir pasta")));
        } catch (e) {
          if (e?.name === "AbortError") {
            progBox.className = "hidden";
            toast("Envio cancelado.");
          } else {
            progBox.className = "drv-prog";
            progBox.replaceChildren(h("div", { class: "drv-prog-err" }, e.message || "Falha ao enviar para o Google Drive."));
            toast(e.message || "Falha ao enviar para o Google Drive.", true);
          }
        } finally {
          upBtn.disabled = false;
          fileInput.value = "";
        }
      };
      fileInput.addEventListener("change", () => startUpload(fileInput.files?.[0]));

      const startLightUpload = async (file) => {
        if (!file) return;
        const couple = f.coupleName.value.trim();
        if (!couple) { lightInput.value = ""; return toast("Preencha o nome do casal antes de enviar.", true); }
        const ctrl = new AbortController();
        upBtn.disabled = lightBtn.disabled = true;
        try {
          const res = await uploadFileToDrive({
            file,
            coupleName: couple,
            videoCategory: (v.title || "").trim() || "Filme",
            nameSuffix: " (versão leve)",
            signal: ctrl.signal,
            onProgress: (p) => renderUploadProgress(progBox, p, p.pct < 100 ? () => ctrl.abort() : null),
          });
          const oldLight = hasLight() ? v.url : "";
          if (!driveFileIdOf(v.download)) v.download = v.url; // mantém o original no botão Baixar
          v.url = res.viewUrl;
          updThumb();
          updStatus();
          markDirty();
          if (!isNew) await persistAfterUpload();
          if (oldLight) driveDeleteFiles([oldLight]).catch(() => {});
          progBox.className = "hidden";
          toast(isNew ? "Versão leve enviada! Clique em “Criar cliente” para publicar." : "Versão leve enviada e salva na galeria!");
        } catch (e) {
          if (e?.name === "AbortError") { progBox.className = "hidden"; toast("Envio cancelado."); }
          else {
            progBox.className = "drv-prog";
            progBox.replaceChildren(h("div", { class: "drv-prog-err" }, e.message || "Falha ao enviar a versão leve."));
            toast(e.message || "Falha ao enviar a versão leve.", true);
          }
        } finally {
          upBtn.disabled = lightBtn.disabled = false;
          lightInput.value = "";
        }
      };
      lightInput.addEventListener("change", () => startLightUpload(lightInput.files?.[0]));

      const radio = h("input", { type: "radio", name: "hero", checked: v.id === heroId });
      radio.addEventListener("change", () => { heroId = v.id; markDirty(); drawVideos(); });

      const card = h("div", { class: "video-item" + (v.id === heroId ? " is-hero" : "") },
        thumb,
        h("div", { class: "video-fields" },
          field("Tipo / Título do vídeo (nome da pasta)", bind("title", { list: "sb-video-types", placeholder: "Filme Completo · Teaser · Cerimônia" })),
          h("div", { class: "drv-upload-row" },
            upBtn,
            fileInput,
            lightBtn,
            lightInput,
            statusHint),
          progBox,
          h("div", { class: "video-actions" },
            h("label", { class: "hero-toggle" }, radio, v.id === heroId ? "Destaque da tela inicial" : "Usar como destaque"),
            h("button", { class: "icon-btn", title: "Subir", disabled: i === 0, onclick: () => { [videos[i - 1], videos[i]] = [videos[i], videos[i - 1]]; markDirty(); drawVideos(); } }, icon("up")),
            h("button", { class: "icon-btn", title: "Descer", disabled: i === videos.length - 1, onclick: () => { [videos[i + 1], videos[i]] = [videos[i], videos[i + 1]]; markDirty(); drawVideos(); } }, icon("chevronDown")),
            h("button", { class: "btn btn-danger btn-sm", onclick: async (ev) => {
              const hasDrive = [v.url, v.download, v.cover].some(driveFileIdOf);
              if (!confirm(`Remover “${v.title || "este vídeo"}”?` + (hasDrive ? "\n\nO arquivo também será apagado do Google Drive (fica 30 dias na Lixeira do Drive)." : ""))) return;
              const btn = ev.currentTarget; btn.disabled = true; btn.textContent = "Apagando…";
              const removed = { url: v.url, download: v.download, cover: v.cover };
              videos.splice(i, 1);
              if (heroId === v.id) heroId = videos[0]?.id || "";
              markDirty(); drawVideos();
              if (!isNew) { try { await persistAfterUpload(); } catch (e) { toast(authError(e), true); } }
              if (hasDrive) {
                try {
                  const r = await driveDeleteFiles([removed.url, removed.download, removed.cover]);
                  toast(r.ok ? "Vídeo removido da galeria e do Google Drive." : "Vídeo removido da galeria, mas não consegui apagar no Drive. Apague manualmente na pasta.", !r.ok);
                  fetchDriveAbout().then(notifyDrive).catch(() => {});
                } catch (e) { toast("Vídeo removido da galeria. Conecte o Google Drive para apagar o arquivo lá.", true); }
              } else toast("Vídeo removido.");
            } }, "Remover"))));

      card.addEventListener("dragover", (e) => {
        if (e.dataTransfer?.types?.includes("Files")) { e.preventDefault(); card.classList.add("dragover"); }
      });
      card.addEventListener("dragleave", (e) => {
        if (!card.contains(e.relatedTarget)) card.classList.remove("dragover");
      });
      card.addEventListener("drop", (e) => {
        card.classList.remove("dragover");
        const dropped = e.dataTransfer?.files?.[0];
        if (!dropped) return;
        e.preventDefault();
        startUpload(dropped);
      });
      return card;
    }));
  };
  drawVideos();

  const addVideo = (title = "") => { const nv = { id: uidGen(), title, url: "", cover: "", duration: "", download: "" }; videos.push(nv); if (!heroId) heroId = nv.id; markDirty(); drawVideos(); };

  const editorDriveBar = createDriveStatusBar({ coupleName: data.coupleName || "", compact: true });
  f.coupleName.addEventListener("input", () => { /* mantém atualizado para próximos uploads */ });

  const videoPanel = h("section", { class: "panel" },
    h("h2", {}, "Filmes",
      h("span", { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
        ["Filme Completo", "Cerimônia na Íntegra", "Pré-Wedding", "Same Day", "Teaser"].map((t) => h("button", { class: "btn btn-line btn-sm", onclick: () => addVideo(t) }, "+ " + t)),
        h("button", { class: "btn btn-gold btn-sm", onclick: () => addVideo("") }, "+ Outro"))),
    editorDriveBar,
    typeDatalist,
    h("p", { class: "note" }, "Escolha o tipo do vídeo e clique em Subir filme (ou arraste o arquivo). O painel organiza tudo em Galeria SB Filmes / Casal / Tipo, gera a capa e libera assistir + download automático."),
    list);

  // ----- tela inicial (sem campos de link manual)
  const bgStatus = h("span", { class: "drv-upload-hint" });
  const bgRemoveBtn = h("button", {
    class: "btn btn-danger btn-sm",
    type: "button",
    onclick: async () => {
      const oldBg = heroBackground;
      if (driveFileIdOf(oldBg) && !confirm("Remover o vídeo de fundo? O arquivo também será apagado do Google Drive.")) return;
      if (driveFileIdOf(oldBg)) driveDeleteFiles([oldBg]).catch(() => {});
      heroBackground = "";
      markDirty();
      updBgCard();
      if (!isNew) { try { await persistAfterUpload(); toast("Vídeo de fundo removido."); } catch (e) { toast(authError(e), true); } }
    },
  }, "Remover");
  const updBgCard = () => {
    const has = !!parseBackground(heroBackground);
    bgStatus.className = has ? "drv-ready" : "drv-upload-hint";
    bgStatus.textContent = has ? "✓ Fundo pelo YouTube" : heroBackground ? "Fundo antigo do Drive (não aparece mais)" : "Usando a foto de capa";
    bgRemoveBtn.classList.toggle("hidden", !heroBackground);
  };
  updBgCard();

  // fundo por link do YouTube (não listado), sem gastar a cota do Drive
  const bgLinkInput = h("input", { type: "url", placeholder: "https://youtu.be/…", "aria-label": "Link do YouTube para o fundo" });
  const bgLinkBtn = h("button", { class: "btn btn-line btn-sm", type: "button", onclick: async () => {
    const link = bgLinkInput.value.trim();
    if (!parseBackground(link)) return toast("Cole um link do YouTube.", true);
    const before = heroBackground;
    heroBackground = link;
    bgLinkBtn.disabled = true;
    markDirty();
    try {
      if (!isNew) await persistAfterUpload();
      bgLinkInput.value = "";
      toast(isNew ? "Link pronto. Ele será salvo ao criar o cliente." : "Vídeo de fundo salvo!");
    } catch (e) {
      heroBackground = before;
      toast(authError(e), true);
    } finally {
      bgLinkBtn.disabled = false;
      updBgCard();
    }
  } }, "Usar link");

  const covFileInput = h("input", { type: "file", accept: "image/*", class: "hidden" });
  const covThumb = h("div", { class: "drv-hero-thumb hidden" });
  const covStatus = h("span", { class: "drv-upload-hint" });
  const covUploadBtn = h("button", { class: "btn btn-line btn-sm", type: "button", onclick: () => covFileInput.click() }, icon("upload"), "Subir foto de capa");
  const covRemoveBtn = h("button", {
    class: "btn btn-danger btn-sm",
    type: "button",
    onclick: async () => {
      if (driveFileIdOf(heroCover)) driveDeleteFiles([heroCover]).catch(() => {});
      heroCover = "";
      markDirty();
      updCovCard();
      if (!isNew) { try { await persistAfterUpload(); toast("Foto de capa removida."); } catch (e) { toast(authError(e), true); } }
    },
  }, "Remover");
  const updCovCard = (previewUrl = "") => {
    const has = !!safeUrl(heroCover) || !!previewUrl;
    covStatus.className = has ? "drv-ready" : "drv-upload-hint";
    covStatus.textContent = has ? "✓ Foto de capa enviada" : "Capa automática do filme";
    covUploadBtn.replaceChildren(icon("upload"), has ? "Trocar foto" : "Subir foto de capa");
    covRemoveBtn.classList.toggle("hidden", !has);
    covThumb.classList.toggle("hidden", !has);
    if (has) covThumb.style.backgroundImage = previewUrl ? `url("${previewUrl}")` : bgUrl(heroCover);
  };
  updCovCard();

  covFileInput.addEventListener("change", async () => {
    const file = covFileInput.files?.[0];
    if (!file) return;
    const couple = f.coupleName.value.trim();
    if (!couple) { covFileInput.value = ""; return toast("Preencha o nome do casal antes de enviar.", true); }
    covUploadBtn.disabled = true;
    const prevTxt = covUploadBtn.textContent;
    covUploadBtn.textContent = "Enviando…";
    const preview = URL.createObjectURL(file);
    updCovCard(preview);
    try {
      const { videoFolder, pathLabel } = await ensureClientVideoFolder(couple, "Capa");
      const extMatch = (file.name || "").match(/(\.[A-Za-z0-9]{2,5})$/);
      const ext = extMatch ? extMatch[1].toLowerCase() : ".jpg";
      const res = await uploadSmallImageToDrive({ blob: file, fileName: `capa${ext}`, folderId: videoFolder.id });
      if (!res?.imageUrl) throw new Error("Não foi possível salvar a foto de capa.");
      if (driveFileIdOf(heroCover)) driveDeleteFiles([heroCover]).catch(() => {});
      heroCover = res.imageUrl;
      updCovCard();
      markDirty();
      if (!isNew) {
        await persistAfterUpload();
        toast(`Foto de capa salva em ${pathLabel}!`);
      } else {
        toast(`Foto de capa enviada para ${pathLabel}!`);
      }
    } catch (e) {
      updCovCard();
      toast(e.message || "Falha ao enviar foto de capa.", true);
    } finally {
      try { URL.revokeObjectURL(preview); } catch {}
      covUploadBtn.disabled = false;
      covUploadBtn.replaceChildren(icon("upload"), safeUrl(heroCover) ? "Trocar foto" : (prevTxt || "Subir foto de capa"));
      covFileInput.value = "";
    }
  });

  const heroPanel = h("section", { class: "panel" },
    h("h2", {}, "Tela inicial (opcional)"),
    h("div", { class: "grid-2" },
      h("div", { class: "drv-hero-card" },
        h("div", { class: "drv-hero-head" },
          h("b", {}, "Vídeo de fundo diferente"),
          bgStatus),
        h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginTop: "10px" } }, h("div", { class: "field", style: { flex: "1 1 180px", minWidth: "0", margin: "0" } }, bgLinkInput), bgLinkBtn, bgRemoveBtn),
        h("p", { class: "note", style: { margin: "8px 0 0" } }, "Link do YouTube, vídeo “Não listado”. Envie em 4K, sem áudio. Não gasta o limite do Drive.")),
      h("div", { class: "drv-hero-card" },
        h("div", { class: "drv-hero-head" },
          h("b", {}, "Foto de capa da tela inicial"),
          covStatus),
        covThumb,
        h("div", { class: "drv-actions" }, covUploadBtn, covRemoveBtn, covFileInput))));

  // ----- salvar
  const saveBtn = h("button", { class: "btn btn-gold" }, isNew ? "Criar cliente" : "Salvar alterações");
  const credBox = h("div", { class: "hidden" });

  saveBtn.onclick = async () => {
    const payload = {
      coupleName: f.coupleName.value.trim(),
      date: f.date.value,
      venue: f.venue.value.trim(),
      email: f.email.value.trim().toLowerCase(),
      galleryPassword: f.galleryPassword.value.trim(),
      message: f.message.value.trim(),
      heroBackground: heroBackground.trim(),
      heroCover: heroCover.trim(),
      heroId,
      videos: videos.map((v, i) => ({ id: v.id, title: (v.title || "").trim(), url: (v.url || "").trim(), cover: (v.cover || "").trim(), duration: (v.duration || "").trim(), download: (v.download || "").trim(), order: i })),
      updatedAt: fb.serverTimestamp(),
    };
    if (!payload.coupleName) return toast("Preencha o nome do casal.", true);
    if (payload.heroCover && !safeUrl(payload.heroCover)) return toast("O link da imagem de capa do fundo precisa começar com https://", true);
    const badCover = payload.videos.find((v) => v.cover && !safeUrl(v.cover));
    if (badCover) return toast(`A capa de “${badCover.title || "um vídeo"}” precisa começar com https://`, true);
    const badDl = payload.videos.find((v) => v.download && !safeUrl(v.download));
    if (badDl) return toast(`O link para baixar de “${badDl.title || "um vídeo"}” precisa começar com https://`, true);
    const bad = payload.videos.find((v) => v.url && !parseVideo(v.url));
    if (bad) return toast(`O link de “${bad.title || "um vídeo"}” não foi reconhecido.`, true);
    const noTitle = payload.videos.find((v) => !v.title);
    if (noTitle) return toast("Dê um título para cada vídeo.", true);

    saveBtn.disabled = true; saveBtn.textContent = "Salvando…";
    try {
      if (isNew) {
        const newId = randomCode(24);
        const token = randomCode(32);
        await fb.setDoc(fb.doc(fb.db, "galleries", newId), { ...payload, shareToken: token, createdAt: fb.serverTimestamp() });
        await fb.setDoc(fb.doc(fb.db, "shares", token), { ...await publicShareData(newId, payload), createdAt: fb.serverTimestamp() });
        credBox.className = "panel";
        credBox.replaceChildren(
          h("h2", {}, "Galeria criada ✓"),
          ...directLinkBox(token, payload.email, payload.coupleName, null),
          h("div", { class: "video-actions", style: { marginTop: "10px" } },
            h("button", { class: "btn btn-line btn-sm", type: "button", onclick: () => go("cliente/" + newId) }, "Continuar editando")));
        infoPanel.remove(); videoPanel.remove(); heroPanel.remove(); saveBar.remove();
        window.scrollTo(0, 0);
      } else {
        await fb.updateDoc(fb.doc(fb.db, "galleries", uid), payload);
        if (data.shareToken) {
          await fb.setDoc(fb.doc(fb.db, "shares", data.shareToken), await publicShareData(uid, { ...data, ...payload }), { merge: true });
        }
        data = { ...data, ...payload };
        clearDirty();
        updateSummary();
        toast("Alterações salvas!");
        saveBtn.disabled = false; saveBtn.textContent = "Salvar alterações";
      }
    } catch (e) {
      toast(authError(e), true);
      saveBtn.disabled = false; saveBtn.textContent = isNew ? "Criar cliente" : "Salvar alterações";
    }
  };

  const currentSnapshot = () => ({
    coupleName: f.coupleName.value.trim(),
    date: f.date.value,
    venue: f.venue.value.trim(),
    message: f.message.value.trim(),
    galleryPassword: f.galleryPassword.value.trim(),
    heroBackground: heroBackground.trim(),
    heroCover: heroCover.trim(),
    heroId,
    videos,
  });
  const renderLinkPanel = () => {
    credBox.className = "panel";
    if (data.shareToken) {
      credBox.replaceChildren(
        h("h2", {}, "Link direto da galeria"),
        ...directLinkBox(data.shareToken, data.email, data.coupleName, async () => {
          if (!confirm("Trocar o link? O link antigo deixará de funcionar imediatamente.")) return;
          try {
            data.shareToken = await createShareToken(uid, currentSnapshot(), data.shareToken);
            toast("Novo link gerado!");
            renderLinkPanel();
          } catch (e) { toast(authError(e), true); }
        }));
    } else {
      credBox.replaceChildren(
        h("h2", {}, "Link direto da galeria"),
        h("p", { class: "note" }, "Gere um link secreto para o casal abrir os filmes direto, sem precisar criar conta nem senha."),
        h("div", { class: "video-actions" },
          h("button", { class: "btn btn-gold btn-sm", type: "button", onclick: async () => {
            try {
              data.shareToken = await createShareToken(uid, currentSnapshot(), "");
              toast("Link direto gerado!");
              renderLinkPanel();
            } catch (e) { toast(authError(e), true); }
          } }, "Gerar link direto")));
    }
  };
  if (!isNew) renderLinkPanel();

  const leftActions = isNew ? [] : [
    h("a", { class: "btn btn-line", href: "#/galeria/" + uid, style: { textDecoration: "none" } }, "Ver como cliente"),
    h("button", { class: "btn btn-danger", onclick: async () => {
        if (!confirm(`Apagar a galeria de “${data.coupleName}”?\n\nO casal perde o acesso e a pasta do casal no Google Drive (filmes, capas e fundo) também é apagada — fica 30 dias na Lixeira do Drive.`)) return;
        try {
          let driveMsg = "";
          try {
            const r = await driveDeleteGallery(data);
            if (r.count) driveMsg = r.ok ? " e do Google Drive" : " (não consegui apagar tudo no Drive — confira a pasta)";
          } catch { driveMsg = " (conecte o Google Drive para apagar os arquivos lá)"; }
          if (data.shareToken) {
            try { await fb.deleteDoc(fb.doc(fb.db, "shares", data.shareToken)); } catch {}
            try { await fb.deleteDoc(fb.doc(fb.db, "galleryFavorites", data.shareToken)); } catch {}
          }
          if (data.inviteCode) {
            try { await fb.deleteDoc(fb.doc(fb.db, "invites", data.inviteCode)); } catch {}
          }
          await fb.deleteDoc(fb.doc(fb.db, "galleries", uid));
          toast("Galeria apagada" + driveMsg + ".");
          go("");
        } catch (e) { toast(authError(e), true); }
      } }, "Apagar galeria"),
  ];
  const saveBar = h("div", { class: "save-bar" },
    h("div", { class: "left" }, ...leftActions),
    h("span", { class: "unsaved-badge" }, h("i", {}), "Alterações não salvas"),
    h("a", { class: "btn btn-line", href: "#/", style: { textDecoration: "none" } }, "Voltar"),
    saveBtn);
  saveBarRef.el = saveBar;
  updateSummary();

  mount(topbar(currentUser.email),
    h("main", { class: "admin" },
      h("div", { class: "admin-head" }, h("div", {},
        h("a", { href: "#/", class: "link-btn", style: { display: "inline-block", marginBottom: "10px" } }, "← Todos os clientes"),
        h("h1", {}, data.coupleName || "Novo cliente"))),
      isNew ? null : summaryBox,
      h("div", { class: "editor" }, credBox, infoPanel, videoPanel, heroPanel, saveBar)));
}

/* ===================== início ===================== */
async function boot() {
  if (!firebaseConfig) {
    mount(h("div", { class: "center-msg" }, h("div", {},
      h("div", { class: "boot-logo" }, logoTxt()),
      h("h2", {}, "Galeria em configuração"),
      h("p", {}, "Volte em alguns instantes."))));
    return;
  }
  try { await initFirebase(); }
  catch (e) {
    console.error(e);
    mount(h("div", { class: "center-msg" }, h("div", {}, h("h2", {}, "Não foi possível carregar"), h("p", {}, "Verifique sua conexão e recarregue a página."))));
    return;
  }
  fb.onAuthStateChanged(fb.auth, async (user) => {
    currentUser = user;
    if (inviteBusy || pairingBusy) return;
    isAdmin = false;
    if (user) {
      try { isAdmin = (await fb.getDoc(fb.doc(fb.db, "admins", user.uid))).exists(); } catch { isAdmin = false; }
    }
    route();
  });
}
boot();
