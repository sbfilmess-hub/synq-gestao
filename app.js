import { firebaseConfig } from "./firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
const BRAND = "SB Filmes";

const app = document.getElementById("app");
let fb = null;          // { auth, db, fns... }
let currentUser = null;
let isAdmin = false;

/* ===================== utilidades ===================== */
const ICONS = {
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

const safeUrl = (u) => (typeof u === "string" && /^https:\/\//i.test(u.trim()) ? u.trim() : "");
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
  // YouTube
  m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (m) return { provider: "youtube", id: m[1] };
  // Google Drive
  m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([A-Za-z0-9_-]{20,})/);
  if (m) return { provider: "drive", id: m[1] };
  // Vimeo
  m = url.match(/vimeo\.com\/(?:video\/)?(\d{6,})(?:\/([a-f0-9]{6,})|[^#]*[?&]h=([a-f0-9]{6,}))?/i);
  if (m) return { provider: "vimeo", id: m[1], hash: m[2] || m[3] || "" };
  // Arquivo direto (mp4, webm, m3u8...)
  if (/^https:\/\/.+\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url)) return { provider: "file", id: url };
  return null;
}

function autoCover(v) {
  if (!v) return "";
  if (v.provider === "youtube") return `https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`;
  if (v.provider === "drive") return `https://drive.google.com/thumbnail?id=${v.id}&sz=w1920`;
  if (v.provider === "vimeo") return `https://vumbnail.com/${v.id}.jpg`;
  return "";
}
function downloadUrl(item) {
  const raw = (item.download || "").trim();
  const d = parseVideo(raw) || (raw ? null : parseVideo(item.url));
  if (d?.provider === "drive") return `https://drive.google.com/uc?export=download&id=${d.id}`;
  if (d?.provider === "file") return d.id;
  if (raw && safeUrl(raw) && !d) return safeUrl(raw);
  if (raw && d && d.provider !== "youtube" && d.provider !== "vimeo") return safeUrl(raw);
  return "";
}
/* Endereço de vídeo direto (para AirPlay): arquivo .mp4 ou Google Drive via API */
const DRIVE_KEY = "";
function streamUrl(item) {
  for (const raw of [item.url, item.download]) {
    const d = parseVideo((raw || "").trim());
    if (d?.provider === "file") return d.id;
    if (d?.provider === "drive" && DRIVE_KEY) return `https://www.googleapis.com/drive/v3/files/${d.id}?alt=media&key=${DRIVE_KEY}`;
  }
  return "";
}
const coverOf = (item) => safeUrl(item?.cover) || autoCover(parseVideo(item?.url));
function applyCover(el, item, customCover = "", fallbackBg = "") {
  const explicit = safeUrl(customCover || item?.cover);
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
  const auth = authMod.getAuth(fapp);
  await authMod.setPersistence(auth, authMod.browserLocalPersistence);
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
  if (c.includes("weak-password")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (c.includes("invalid-email")) return "E-mail inválido.";
  if (c.includes("network")) return "Sem conexão. Verifique sua internet.";
  if (c.includes("permission-denied")) return "Sem permissão para essa ação.";
  return "Algo deu errado. Tente novamente.";
}

/* ===================== roteamento ===================== */
let topbarScrollCleanup = null;
function closeAllOverlays() {
  document.querySelectorAll(".overlay").forEach((ov) => closeOverlay(ov, ov._onClose, true));
}
function route() {
  stopHero();
  stopTV();
  closeAllOverlays();
  const hash = location.hash.replace(/^#\/?/, "");
  const [page, id] = hash.split("/");
  if (page === "convite" && id) return renderInvite(id);
  if (!currentUser) {
    if (page === "tv" || IS_RECEIVER) return startTV();
    return renderLogin();
  }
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
  if (topbarScrollCleanup) { topbarScrollCleanup(); topbarScrollCleanup = null; }
  app.replaceChildren(...nodes.flat().filter((n) => n != null && n !== false));
  window.scrollTo(0, 0);
}

/* ===================== login ===================== */
/* ===================== app na tela inicial (iPhone e Android) ===================== */
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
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
  if (isStandalone() || (!IS_IOS && !IS_ANDROID)) return;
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
  document.title = `${BRAND} · Criar senha`;
  stopHero();
  const box = h("div", { class: "login-card" }, h("div", { class: "logo" }, "SB ", h("span", {}, "FILMES")), h("div", { class: "spinner" }));
  mount(h("div", { class: "login" }, h("div", { class: "login-bg" }), box));
  let inv = null;
  let loadErr = null;
  try { const snap = await fb.getDoc(fb.doc(fb.db, "invites", code)); inv = snap.exists() ? snap.data() : null; }
  catch (e) { loadErr = e; }
  if (loadErr) {
    box.replaceChildren(h("div", { class: "logo" }, "SB ", h("span", {}, "FILMES")),
      h("div", { class: "tagline" }, "Não foi possível abrir este convite."),
      h("p", { class: "note", style: { textAlign: "center" } }, authError(loadErr)),
      h("button", { class: "btn btn-gold", type: "button", onclick: () => renderInvite(code) }, "Tentar novamente"),
      h("a", { class: "link-btn", href: "#/" }, "Ir para o login"));
    return;
  }
  const valid = inv && (!inv.expires || inv.expires.toMillis() > Date.now());
  if (!valid) {
    box.replaceChildren(h("div", { class: "logo" }, "SB ", h("span", {}, "FILMES")),
      h("div", { class: "tagline" }, "Este convite já foi usado ou expirou."),
      h("p", { class: "note", style: { textAlign: "center" } }, "Se você já criou sua senha, é só entrar. Esqueceu? Use “Esqueci minha senha”."),
      h("a", { class: "btn btn-gold", href: "#/", style: { textDecoration: "none", textAlign: "center" } }, "Entrar"));
    return;
  }
  const err = h("div", { class: "error-msg" });
  const p1 = h("input", { type: "password", autocomplete: "new-password", required: true, minlength: "6", placeholder: "Mínimo 6 caracteres" });
  const p2 = h("input", { type: "password", autocomplete: "new-password", required: true, minlength: "6", placeholder: "Repita a senha" });
  const user = h("input", { type: "email", autocomplete: "username", value: inv.email, readonly: true });
  const btn = h("button", { class: "btn btn-gold", type: "submit" }, "Criar senha e assistir");
  const form = h("form", { class: "login-card", onsubmit: async (e) => {
      e.preventDefault(); err.textContent = "";
      if (p1.value.length < 6) return (err.textContent = "A senha precisa ter pelo menos 6 caracteres.");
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
    h("div", { class: "logo" }, "SB ", h("span", {}, "FILMES")),
    h("div", { class: "tagline" }, inv.couple ? `Olá, ${inv.couple}!` : "Bem-vindos!"),
    h("p", { class: "note", style: { textAlign: "center", margin: "0 0 6px" } }, "Crie sua senha para assistir aos seus filmes."),
    h("div", { class: "field" }, h("label", {}, "Seu e-mail de acesso"), user),
    h("div", { class: "field" }, h("label", {}, "Nova senha"), p1),
    h("div", { class: "field" }, h("label", {}, "Confirmar senha"), p2),
    err, btn);
  mount(h("div", { class: "login" }, h("div", { class: "login-bg" }), form));
}

function renderLogin() {
  document.title = `${BRAND} · Entrar`;
  const err = h("div", { class: "error-msg" });
  const email = h("input", { type: "email", id: "email", autocomplete: "username", required: true, placeholder: "seuemail@exemplo.com" });
  const pass = h("input", { type: "password", id: "pass", autocomplete: "current-password", required: true, placeholder: "••••••••" });
  const btn = h("button", { class: "btn btn-gold", type: "submit" }, "Entrar");
  const form = h("form", { class: "login-card", onsubmit: async (e) => {
      e.preventDefault(); err.textContent = ""; btn.disabled = true; btn.textContent = "Entrando…";
      try { await fb.signInWithEmailAndPassword(fb.auth, email.value.trim(), pass.value); }
      catch (ex) { err.textContent = authError(ex); btn.disabled = false; btn.textContent = "Entrar"; }
    } },
    h("div", { class: "logo" }, "SB ", h("span", {}, "FILMES")),
    h("div", { class: "tagline" }, "Sua história, para assistir sempre"),
    h("div", { class: "field" }, h("label", { for: "email" }, "E-mail"), email),
    h("div", { class: "field" }, h("label", { for: "pass" }, "Senha"), pass),
    err, btn,
    h("button", { type: "button", class: "link-btn", onclick: async () => {
        const v = email.value.trim();
        if (!v) { err.textContent = "Digite seu e-mail acima para receber o link de nova senha."; return; }
        try { await fb.sendPasswordResetEmail(fb.auth, v, { url: location.origin + location.pathname }); toast("Se o e-mail estiver cadastrado, você receberá um link."); }
        catch (ex) { err.textContent = authError(ex); }
      } }, "Esqueci minha senha"),
    h("a", { class: "link-btn", href: "#tv", style: { marginTop: "-6px" } }, "Abrir na TV")
  );
  mount(h("div", { class: "login" }, h("div", { class: "login-bg" }), form));
}

/* ===================== topo ===================== */
function topbar(label, extra = []) {
  const bar = h("header", { class: "topbar" },
    h("a", { class: "logo", href: "#/", style: { textDecoration: "none" } }, "SB ", h("span", {}, "FILMES")),
    h("div", { class: "topbar-right" },
      ...extra,
      label ? h("span", { class: "who" }, label) : null,
      h("button", { class: "btn btn-line btn-sm", onclick: () => fb.signOut(fb.auth) }, "Sair")
    )
  );
  const onScroll = () => bar.classList.toggle("solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  topbarScrollCleanup = () => window.removeEventListener("scroll", onScroll);
  return bar;
}

/* ===================== galeria do cliente ===================== */
let heroCleanup = null;
let heroPause = null;
let heroResume = null;
function stopHero() { if (heroCleanup) { heroCleanup(); heroCleanup = null; } heroPause = null; heroResume = null; }

async function renderGallery(uid, asAdmin, tvMode = false) {
  mount(h("div", { class: "boot" }, h("div", { class: "spinner" })));
  let data;
  try {
    const snap = await fb.getDoc(fb.doc(fb.db, "galleries", uid));
    if (!snap.exists()) {
      if (tvMode) return renderTVPairing("Esta galeria não está mais disponível.");
      return mount(topbar(currentUser.email), h("div", { class: "center-msg" }, h("div", {},
        h("h2", {}, "Sua galeria está sendo preparada"),
        h("p", {}, "Assim que seus filmes estiverem prontos, eles aparecerão aqui. Qualquer dúvida, fale com a SB Filmes."))));
    }
    data = snap.data();
  } catch (e) {
    return mount(topbar(currentUser.email), h("div", { class: "center-msg" }, h("div", {},
      h("h2", {}, "Não foi possível abrir a galeria"), h("p", {}, authError(e)))));
  }

  const couple = data.coupleName || "Nosso filme";
  document.title = `${couple} · ${BRAND}`;
  const videos = (data.videos || []).filter((v) => parseVideo(v.url)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const heroItem = videos.find((v) => v.id === data.heroId) || videos[0];

  // ----- topo minimalista
  const bar = asAdmin ? h("div", { class: "ed-admin" },
      h("span", {}, "Visão do cliente"), h("a", { href: "#/cliente/" + uid }, "Editar"), h("a", { href: "#/" }, "Clientes")) : null;

  // ----- tela cheia com o filme de fundo
  const media = h("div", { class: "hero-media" });
  const poster = h("div", { class: "hero-poster" });
  applyCover(poster, heroItem, data.heroCover, "radial-gradient(ellipse at 50% 40%, #3a2f24, #0a0908 70%)");
  media.append(poster);

  const soundBtn = h("button", { class: "round-btn hidden", title: "Som do filme de fundo", "aria-label": "Ativar som" }, icon("muted"));
  const heroDl = heroItem ? downloadUrl(heroItem) : "";
  const heroBar = h("div", { class: "hero-bar" },
    tvMode ? h("button", { class: "pill-btn", onclick: disconnectTV }, icon("tv"), "Desconectar")
      : h("button", { class: "pill-btn", title: "Assistir na TV", "aria-label": "Assistir na TV", onclick: () => tvButton(asAdmin ? uid : currentUser.uid, [heroItem, ...videos.filter((x) => x !== heroItem)].filter(Boolean)) }, icon("tv"), "TV"),
    h("div", { class: "hero-bar-right" },
      soundBtn,
      heroDl && !tvMode ? h("a", { class: "round-btn", href: heroDl, target: "_blank", rel: "noopener", download: "", title: "Baixar em alta qualidade", "aria-label": "Baixar em alta qualidade" }, icon("down")) : null,
      !tvMode ? h("button", { class: "round-btn", title: "Compartilhar", "aria-label": "Compartilhar", onclick: () => shareGallery(heroItem) }, icon("share")) : null));
  const filmsAnchor = h("div", { id: "filmes" });

  const hero = h("section", { class: "ed-hero" }, media,
    h("div", { class: "ed-studio" }, "SB Filmes"),
    h("div", { class: "ed-center" },
      h("h1", { class: "ed-title" }, couple),
      data.date || data.venue ? h("div", { class: "ed-date" }, [formatDate(data.date), data.venue].filter(Boolean).join("  ·  ")) : null,
      heroItem ? h("button", { class: "ver-btn", onclick: () => openPlayer(heroItem, { tvMode }) }, icon("play"), "Ver") : null),
    heroBar);

  const bgSource = parseVideo(data.heroBackground || "") || (heroItem ? parseVideo(heroItem.url) : null);
  if (bgSource) startHeroBackground(bgSource, media, poster, soundBtn, data.heroStart || 0);

  // ----- filmes
  const films = h("section", { class: "ed-films" }, filmsAnchor,
    h("div", { class: "ed-films-head" }, h("span", {}, "Filmes"), h("span", { class: "ed-count" }, videos.length ? String(videos.length).padStart(2, "0") : "")),
    videos.length ? buildRow("", videos, heroItem, { tvMode })
      : h("div", { class: "empty-row" }, "Seus filmes estão sendo finalizados com carinho. Volte em breve."));

  const msg = data.message ? h("section", { class: "ed-message" },
    h("div", { class: "ed-films-head" }, h("span", {}, "Para vocês")),
    h("p", {}, data.message)) : null;

  const footer = h("footer", { class: "ed-footer" },
    h("div", { class: "ed-brand" }, "SB FILMES"),
    h("div", {}, couple + (data.date ? " · " + formatDate(data.date) : "")),
    tvMode || isStandalone() ? null : h("button", { class: "ed-link", onclick: installApp }, "Adicionar à tela inicial"),
    tvMode ? null : h("button", { class: "ed-link", onclick: () => fb.signOut(fb.auth) }, "Sair"));

  mount(bar, hero, films, msg, footer);
  if (!tvMode && !asAdmin) maybeInstallBanner();
  if (tvMode) setTimeout(() => document.querySelector(".ver-btn")?.focus(), 400);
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
      dl && !opts.tvMode ? h("a", { class: "round-btn card-dl", href: dl, target: "_blank", rel: "noopener", download: "", title: "Baixar " + (it.title || ""), "aria-label": "Baixar " + (it.title || "") }, icon("down")) : null);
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

function startHeroBackground(src, media, poster, soundBtn, start) {
  let alive = true;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  if (src.provider === "file") {
    const vid = h("video", { class: "hero-frame", muted: true, autoplay: true, loop: true, playsinline: true, preload: "auto", src: src.id });
    vid.muted = true;
    vid.addEventListener("playing", () => { vid.classList.add("on"); poster.style.opacity = "0"; soundBtn.classList.remove("hidden"); });
    if (start) vid.currentTime = start;
    media.append(vid);
    soundBtn.onclick = () => { vid.muted = !vid.muted; soundBtn.replaceChildren(icon(vid.muted ? "muted" : "sound")); };
    heroPause = () => { try { vid.pause(); } catch {} };
    heroResume = () => { if (alive) vid.play().catch(() => {}); };
    heroCleanup = () => { alive = false; vid.pause(); vid.removeAttribute("src"); vid.load(); };
    return;
  }

  if (src.provider === "youtube") {
    const holder = h("div", { class: "hero-frame" }, h("div", { id: "hero-yt" }));
    media.append(holder);
    let player;
    let inView = true;
    loadYouTubeApi().then((YT) => {
      if (!alive) return;
      player = new YT.Player("hero-yt", {
        videoId: src.id,
        playerVars: { autoplay: 1, mute: 1, controls: 0, loop: 1, playlist: src.id, playsinline: 1, origin: location.origin, modestbranding: 1, rel: 0, iv_load_policy: 3, disablekb: 1, fs: 0, start: start || 0 },
        events: {
          onReady: (e) => { e.target.mute(); try { e.target.setPlaybackQuality("highres"); } catch {} e.target.playVideo(); },
          onStateChange: (e) => {
            if (e.data === YT.PlayerState.PLAYING) {
              // espera 1,2s para esconder o título que o YouTube mostra no início
              setTimeout(() => { if (!alive) return; holder.classList.add("on"); poster.style.opacity = "0"; soundBtn.classList.remove("hidden"); }, 1200);
            }
          },
        },
      });
      soundBtn.onclick = () => {
        if (!player) return;
        if (player.isMuted()) { player.unMute(); player.setVolume(70); soundBtn.replaceChildren(icon("sound")); }
        else { player.mute(); soundBtn.replaceChildren(icon("muted")); }
      };
    }).catch(() => {});
    // pausa ao sair da tela
    const io = new IntersectionObserver(([en]) => { inView = en.isIntersecting; try { inView && !document.querySelector(".overlay") ? player?.playVideo() : player?.pauseVideo(); } catch {} });
    io.observe(media);
    heroPause = () => { try { player?.pauseVideo(); } catch {} };
    heroResume = () => { if (alive && inView) try { player?.playVideo(); } catch {} };
    heroCleanup = () => { alive = false; io.disconnect(); try { player?.destroy(); } catch {} };
    return;
  }

  if (src.provider === "vimeo") {
    const fr = h("div", { class: "hero-frame" }, h("iframe", {
      src: `https://player.vimeo.com/video/${src.id}?background=1&autoplay=1&loop=1&muted=1&quality=1080p${src.hash ? "&h=" + src.hash : ""}`,
      allow: "autoplay; fullscreen", title: "Vídeo de fundo", tabindex: "-1" }));
    media.append(fr);
    setTimeout(() => { if (alive) { fr.classList.add("on"); poster.style.opacity = "0"; } }, 2500);
    heroCleanup = () => { alive = false; };
    return;
  }
  // Google Drive não permite fundo automático: mantém a capa com movimento suave.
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

function openPlayer(item, { tvMode = false } = {}) {
  const v = parseVideo(item.url);
  if (!v) return toast("Link de vídeo inválido.", true);
  // pausa o fundo enquanto assiste
  heroPause?.();
  let ytPlayer = null;
  let media;
  if (v.provider === "file") {
    media = h("video", { src: v.id, controls: true, autoplay: true, playsinline: true, controlsList: "nodownload" });
  } else if (v.provider === "youtube") {
    const slot = h("div", { id: "yt-player-" + Date.now() });
    media = h("div", { style: { width: "100%", height: "100%" } }, slot);
    loadYouTubeApi().then((YT) => {
      if (!slot.isConnected) return;
      ytPlayer = new YT.Player(slot.id, {
        videoId: v.id,
        width: "100%", height: "100%",
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1, iv_load_policy: 3, origin: location.origin },
        events: { onReady: (e) => { try { e.target.setPlaybackQuality("highres"); e.target.playVideo(); } catch {} } },
      });
    }).catch(() => {
      if (slot.isConnected) {
        media.replaceChildren(h("iframe", { src: playerEmbed(v), allow: "autoplay; fullscreen; picture-in-picture; encrypted-media", allowfullscreen: true, title: item.title || "Filme" }));
      }
    });
  } else {
    media = h("iframe", { src: playerEmbed(v), allow: "autoplay; fullscreen; picture-in-picture; encrypted-media", allowfullscreen: true, title: item.title || "Filme" });
  }
  const dl = downloadUrl(item);
  let ov;
  const after = () => { try { ytPlayer?.destroy(); } catch {} heroResume?.(); };
  const closeBtn = h("button", { class: "icon-btn", "aria-label": "Fechar", onclick: () => closeOverlay(ov, after) }, icon("close"));
  const actions = tvMode
    ? h("div", { class: "pl-actions" }, closeBtn)
    : h("div", { class: "pl-actions" },
        castButton(v, () => media),
        dl ? h("a", { class: "round-btn", href: dl, target: "_blank", rel: "noopener", download: "", title: "Baixar em alta qualidade", "aria-label": "Baixar em alta qualidade" }, icon("down")) : null,
        h("button", { class: "round-btn", title: "Compartilhar", "aria-label": "Compartilhar", onclick: () => shareGallery(item) }, icon("share")),
        h("span", { class: "pl-spacer" }),
        closeBtn);
  const content = h("div", { class: "player" },
    h("div", { class: "player-bar" },
      h("h3", {}, item.title || "Filme"),
      actions),
    h("div", { class: "player-stage" }, h("div", { class: "player-box" }, media)));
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

async function shareGallery(item) {
  const url = location.origin + location.pathname;
  const data = { title: "SB Filmes", text: `Assista ${item?.title ? "ao " + item.title : "ao nosso filme"} na galeria SB Filmes`, url };
  try {
    if (navigator.share) { await navigator.share(data); return; }
  } catch (e) { if (e?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("Link da galeria copiado!"); }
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
  const map = { ArrowRight: "right", ArrowLeft: "left", ArrowDown: "down", ArrowUp: "up" };
  if (map[e.key] && !typing) { e.preventDefault(); document.body.classList.add("tv-nav"); moveFocus(map[e.key]); return; }
  if (e.key === "Escape" || ((BACK_KEYS.has(e.key) || BACK_CODES.has(e.keyCode)) && !typing)) {
    const ovs = document.querySelectorAll(".overlay");
    const ov = ovs[ovs.length - 1];
    if (ov) { e.preventDefault(); closeOverlay(ov, ov._onClose); }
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
  const bg = featuredG ? (parseVideo(featuredG.heroBackground || "") || (heroItem ? parseVideo(heroItem.url) : null)) : null;
  if (bg) startHeroBackground(bg, media, poster, soundBtn, featuredG?.heroStart || 0);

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
  document.title = `${BRAND} · TV`;
  mount(h("div", { class: "boot" }, h("div", { class: "boot-logo" }, "SB ", h("span", {}, "FILMES")), h("div", { class: "spinner" })));
  try { await fb.signInAnonymously(fb.auth); }
  catch (e) {
    mount(h("div", { class: "center-msg" }, h("div", {},
      h("h2", {}, "Modo TV indisponível"),
      h("p", {}, "Não foi possível iniciar o modo TV. Tente novamente em instantes."),
      h("a", { class: "btn btn-line", href: "#/", style: { textDecoration: "none" } }, "Voltar para o login"))));
  }
}

function renderTV() {
  stopTV();
  document.title = `${BRAND} · TV`;
  mount(h("div", { class: "boot" }, h("div", { class: "boot-logo" }, "SB ", h("span", {}, "FILMES")), h("div", { class: "spinner" })));
  let shown = "";
  tvUnsub = fb.onSnapshot(fb.doc(fb.db, "tvLinks", currentUser.uid), (snap) => {
    const d = snap.exists() ? snap.data() : null;
    const valid = d && d.expires?.toMillis && d.expires.toMillis() > Date.now();
    const key = valid ? d.gallery : "pair";
    if (key === shown) return;
    shown = key;
    stopHero();
    if (!valid) return renderTVPairing();
    cleanupPairCode();
    document.body.classList.add("tv-nav");
    if (d.gallery === "ALL") renderAll({ tvMode: true });
    else renderGallery(d.gallery, false, true);
  }, () => renderTVPairing());
}

async function loadQR() {
  if (window.qrcode) return window.qrcode;
  await new Promise((res, rej) => document.head.append(h("script", { src: "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js", onload: res, onerror: rej })));
  return window.qrcode;
}

async function renderTVPairing(note) {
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
  } }, "Voltar para o login");
  mount(h("div", { class: "tv-pair" },
    h("div", { class: "tv-pair-card" },
      h("div", { class: "boot-logo" }, "SB ", h("span", {}, "FILMES")),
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

function tvButton(gallery, items) {
  if (CAN_AIRPLAY && (IS_IOS || !("PresentationRequest" in window))) return airplay(gallery, items);
  if (!("PresentationRequest" in window)) return openTVModal(gallery, false, items);
  let req;
  try { req = new PresentationRequest([TV_URL()]); } catch { return openTVModal(gallery, false, items); }
  req.start().then((conn) => {
    toast("Conectando à TV…");
    let linked = false;
    conn.onmessage = async (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === "code" && !linked) {
        linked = true;
        try { await linkTV(m.code, gallery); toast("Pronto! Já está passando na TV."); showRemote(conn, items); }
        catch { linked = false; toast("Não foi possível conectar a TV. Tente de novo.", true); }
      }
    };
  }).catch(() => openTVModal(gallery, false, items));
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
function airplay(gallery, items) {
  const list = (items || []).filter((it) => streamUrl(it));
  if (!list.length) {
    if ((items || []).some(ytId)) return youtubeCastDialog(items);
    return openTVModal(gallery, true);
  }
  apAll = items || [];
  if (!apVideo) {
    apVideo = document.createElement("video");
    apVideo.setAttribute("x-webkit-airplay", "allow");
    apVideo.setAttribute("playsinline", "");
    apVideo.preload = "metadata";
    apVideo.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;bottom:0;left:0";
    document.body.appendChild(apVideo);
    apVideo.addEventListener("webkitcurrentplaybacktargetiswirelesschanged", () => {
      if (apVideo.webkitCurrentPlaybackTargetIsWireless) {
        stopHero();
        apVideo.play().catch(() => {});
        showAirRemote(list);
      }
    });
  }
  apVideo._list = list;
  if (!apVideo.src) apVideo.src = streamUrl(list[0]);
  if (apVideo.webkitCurrentPlaybackTargetIsWireless) return showAirRemote(list);
  try { apVideo.webkitShowPlaybackTargetPicker(); }
  catch { openTVModal(gallery); }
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

async function linkTV(code, gallery) {
  const clean = String(code || "").replace(/\D/g, "");
  if (clean.length !== 6) throw new Error("Código inválido. Ele tem 6 números.");
  const pair = await fb.getDoc(fb.doc(fb.db, "tvPairs", clean));
  if (!pair.exists()) throw new Error("Código não encontrado. Confira o número que aparece na TV.");
  const pData = pair.data();
  if (pData.expires?.toMillis && pData.expires.toMillis() < Date.now()) {
    throw new Error("Código expirado. Recarregue a tela da TV para gerar um novo.");
  }
  const expires = fb.Timestamp.fromDate(new Date(Date.now() + 30 * 24 * 3600 * 1000));
  await fb.setDoc(fb.doc(fb.db, "tvLinks", pData.tvUid), { gallery, expires, linkedAt: fb.serverTimestamp() });
}

function openTVModal(gallery, noStream = false, items = []) {
  let ov;
  const ua = navigator.userAgent;
  const isApple = /iPhone|iPad|Macintosh/.test(ua);
  const err = h("div", { class: "error-msg" });
  const input = h("input", { inputmode: "numeric", maxlength: "7", placeholder: "000 000", class: "tv-input", "aria-label": "Código da TV" });
  const btn = h("button", { class: "ver-btn", style: { marginTop: "4px" }, onclick: async () => {
    err.textContent = ""; btn.disabled = true;
    try { await linkTV(input.value, gallery); closeOverlay(ov); toast("TV conectada! A galeria já está abrindo nela."); }
    catch (e) { err.textContent = e.message?.startsWith("Código") ? e.message : authError(e); }
    btn.disabled = false;
  } }, icon("tv"), "Conectar");
  const smart = h("details", { class: "tv-more" },
    h("summary", {}, "Smart TV sem Chromecast? Conectar pelo navegador da TV"),
    h("p", {}, "Na TV, abra o navegador e acesse o endereço abaixo (só na primeira vez; depois fica salvo):"),
    h("div", { class: "tv-url" }, TV_URL().replace(/^https:\/\//, "")),
    h("p", {}, "Aponte a câmera do celular para o QR code que aparecer, ou digite o código aqui:"),
    input, err, btn);
  const d = h("div", { class: "dialog tv-dialog" },
    h("button", { class: "icon-btn close", "aria-label": "Fechar", onclick: () => closeOverlay(ov) }, icon("close")),
    h("h3", {}, "Assistir na TV"),
    isApple
      ? h("div", { class: "tv-option" }, h("b", {}, noStream ? "Este filme ainda não está pronto para AirPlay" : "Apple TV ou TV com AirPlay"),
          h("p", {}, "Por enquanto, abra a Central de Controle do iPhone, toque em “Espelhar Tela” e escolha a sua TV. Depois toque em VER."))
      : h("div", { class: "tv-option" }, h("b", {}, "Nenhuma TV encontrada"),
          h("p", {}, "Use o Google Chrome com o celular na mesma rede Wi‑Fi da TV (Chromecast, Google TV ou TV com Chromecast) e toque em TV de novo.")),
    (items || []).some(ytId) ? h("button", { class: "ver-btn", style: { margin: "4px auto 0" }, onclick: () => closeOverlay(ov, () => youtubeCastDialog(items)) }, icon("tv"), "Transmitir pelo YouTube") : null,
    smart);
  ov = overlay(d);
}

async function pairFromLink(code) {
  mount(h("div", { class: "center-msg" }, h("div", {}, h("div", { class: "spinner" }))));
  try {
    await linkTV(code, isAdmin ? "ALL" : currentUser.uid);
    mount(h("div", { class: "center-msg" }, h("div", {},
      h("h2", {}, "TV conectada ✓"),
      h("p", {}, isAdmin ? "A galeria completa já está abrindo na TV." : "Sua galeria já está abrindo na TV. Use as setas e o OK do controle para navegar."),
      h("a", { class: "ver-btn", href: "#/", style: { textDecoration: "none" } }, "Voltar"))));
  } catch (e) {
    mount(h("div", { class: "center-msg" }, h("div", {},
      h("h2", {}, "Não foi possível conectar"),
      h("p", {}, e.message?.startsWith("Código") ? e.message : authError(e)),
      h("a", { class: "ver-btn", href: "#/", style: { textDecoration: "none" } }, "Voltar"))));
  }
}

/* ===================== admin: lista ===================== */
async function renderAdmin() {
  document.title = `${BRAND} · Administração`;
  const grid = h("div", { class: "client-grid" }, h("div", { class: "spinner" }));
  const search = h("input", { type: "search", placeholder: "Buscar casal ou e-mail…", "aria-label": "Buscar" });
  mount(topbar(currentUser.email),
    h("main", { class: "admin" },
      h("div", { class: "admin-head" },
        h("div", {}, h("h1", {}, "Seus clientes"), h("p", {}, "Crie o acesso de cada casal e adicione os filmes quando estiverem prontos.")),
        h("div", { style: { display: "flex", gap: "10px", flexWrap: "wrap" } },
          h("div", { class: "field search" }, search),
          h("button", { class: "btn btn-line", onclick: () => go("todos") }, icon("play"), "Galeria completa"),
          h("button", { class: "btn btn-gold", onclick: () => go("novo") }, "+ Novo cliente"))),
      grid));

  let list = [];
  try {
    const snap = await fb.getDocs(fb.collection(fb.db, "galleries"));
    list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (e) { grid.replaceChildren(h("p", { class: "note" }, authError(e))); return; }

  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const items = list.filter((c) => !q || (c.coupleName || "").toLowerCase().includes(q) || (c.email || "").toLowerCase().includes(q));
    if (!items.length) {
      grid.replaceChildren(h("div", { class: "empty-row", style: { gridColumn: "1/-1", margin: 0 } }, list.length ? "Nenhum cliente encontrado." : "Nenhum cliente ainda. Clique em “Novo cliente” para começar."));
      return;
    }
    grid.replaceChildren(...items.map((c) => {
      const vids = (c.videos || []);
      const heroItem = vids.find((v) => v.id === c.heroId) || vids[0];
      const imgEl = h("div", { class: "card-img" });
      applyCover(imgEl, heroItem, c.heroCover);
      return h("button", { class: "client-card", onclick: () => go("cliente/" + c.uid) },
        imgEl,
        h("div", { class: "cc-body" },
          h("div", { class: "cc-name" }, c.coupleName || "(sem nome)"),
          h("div", { class: "cc-sub" }, [formatDate(c.date), vids.length + (vids.length === 1 ? " vídeo" : " vídeos")].filter(Boolean).join(" · ")),
          h("div", { class: "cc-sub" }, c.email || "")));
    }));
  };
  search.addEventListener("input", draw);
  draw();
}

/* ===================== admin: editor ===================== */
const uidGen = () => Math.random().toString(36).slice(2, 10);

async function renderEditor(uid) {
  const isNew = !uid;
  let data = { coupleName: "", date: "", venue: "", message: "", email: "", videos: [], heroId: "", heroBackground: "", heroCover: "" };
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

  const f = {};
  const inp = (key, attrs = {}) => (f[key] = h(attrs.tag || "input", { ...attrs, tag: null, value: attrs.tag ? null : (data[key] || "") }), attrs.tag && (f[key].value = data[key] || ""), f[key]);
  const field = (label, el, hint) => h("div", { class: "field" }, h("label", {}, label), el, hint ? h("div", { class: "hint" }, hint) : null);

  const passInput = { value: randomCode(20) };

  const infoPanel = h("section", { class: "panel" },
    h("h2", {}, isNew ? "Novo cliente" : "Dados do casal"),
    h("div", { class: "grid-2" },
      field("Nome do casal", inp("coupleName", { placeholder: "Ana & Pedro" })),
      field("Data do casamento", inp("date", { type: "date" })),
      field("Local", inp("venue", { placeholder: "Fazenda Santa Clara, Campo Grande" })),
      isNew ? field("E-mail de acesso do cliente", inp("email", { type: "email", placeholder: "cliente@email.com" }))
            : field("E-mail de acesso", h("input", { value: data.email || "", disabled: true }), "Para trocar a senha, use o botão “Enviar nova senha”.")),
    isNew ? h("p", { class: "note" }, "Ao criar, você recebe um link de convite para enviar ao casal. Eles mesmos criam a senha.") : null,
    field("Mensagem para o casal (opcional)", inp("message", { tag: "textarea", placeholder: "Uma dedicatória que aparece na página da galeria, abaixo dos filmes." })));

  // ----- vídeos
  const list = h("div", { style: { display: "grid", gap: "14px" } });
  const drawVideos = () => {
    if (!videos.length) {
      list.replaceChildren(h("div", { class: "empty-row", style: { margin: 0 } }, "Nenhum vídeo ainda. Adicione quando os filmes estiverem prontos."));
      return;
    }
    list.replaceChildren(...videos.map((v, i) => {
      const thumb = h("div", { class: "video-thumb" });
      const tag = h("span", { class: "src-tag" });
      thumb.append(tag);
      const updThumb = () => {
        const p = parseVideo(v.url);
        thumb.style.backgroundImage = bgUrl(safeUrl(v.cover) || autoCover(p));
        tag.textContent = p ? { youtube: "YouTube", drive: "Drive", vimeo: "Vimeo", file: "Arquivo" }[p.provider] : (v.url ? "Link inválido" : "Sem link");
        tag.style.color = p || !v.url ? "" : "var(--danger)";
      };
      updThumb();
      const bind = (key, attrs) => { const el = h("input", { ...attrs, value: v[key] || "" }); el.addEventListener("input", () => { v[key] = el.value; if (key === "url" || key === "cover") updThumb(); }); return el; };
      const radio = h("input", { type: "radio", name: "hero", checked: v.id === heroId });
      radio.addEventListener("change", () => { heroId = v.id; drawVideos(); });
      return h("div", { class: "video-item" + (v.id === heroId ? " is-hero" : "") },
        thumb,
        h("div", { class: "video-fields" },
          h("div", { class: "grid-2" },
            field("Título", bind("title", { placeholder: "Filme Completo · Cerimônia na Íntegra · Pré-Wedding" })),
            field("Duração (opcional)", bind("duration", { placeholder: "45 min" }))),
          field("Link do vídeo", bind("url", { placeholder: "https://youtu.be/…  ou  https://drive.google.com/file/d/…" })),
          field("Link para baixar (Google Drive)", bind("download", { placeholder: "https://drive.google.com/file/d/…  (arquivo original em alta)" }), "Compartilhe o arquivo como “Qualquer pessoa com o link” (MP4). Para assistir na TV pelo YouTube, o botão TV abre no app do YouTube (AirPlay/Chromecast); AirPlay direto fora do YouTube exige link direto .mp4."),
          field("Capa (opcional)", bind("cover", { placeholder: "Link de imagem. Em branco = capa automática do vídeo" })),
          h("div", { class: "video-actions" },
            h("label", { class: "hero-toggle" }, radio, v.id === heroId ? "Destaque da tela inicial" : "Usar como destaque"),
            h("button", { class: "icon-btn", title: "Subir", disabled: i === 0, onclick: () => { [videos[i - 1], videos[i]] = [videos[i], videos[i - 1]]; drawVideos(); } }, icon("up")),
            h("button", { class: "icon-btn", title: "Descer", disabled: i === videos.length - 1, onclick: () => { [videos[i + 1], videos[i]] = [videos[i], videos[i + 1]]; drawVideos(); } }, icon("chevronDown")),
            h("button", { class: "btn btn-danger btn-sm", onclick: () => { if (!confirm(`Remover “${v.title || "este vídeo"}”?`)) return; videos.splice(i, 1); if (heroId === v.id) heroId = videos[0]?.id || ""; drawVideos(); } }, "Remover"))));
    }));
  };
  drawVideos();

  const addVideo = (title = "") => { const nv = { id: uidGen(), title, url: "", cover: "", duration: "", download: "" }; videos.push(nv); if (!heroId) heroId = nv.id; drawVideos(); };

  const videoPanel = h("section", { class: "panel" },
    h("h2", {}, "Filmes",
      h("span", { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
        ["Filme Completo", "Cerimônia na Íntegra", "Pré-Wedding"].map((t) => h("button", { class: "btn btn-line btn-sm", onclick: () => addVideo(t) }, "+ " + t)),
        h("button", { class: "btn btn-gold btn-sm", onclick: () => addVideo("") }, "+ Outro"))),
    h("p", { class: "note" }, "Para assistir: link do YouTube (“Não listado”, envie em 4K para a melhor qualidade). Para baixar: link do arquivo original no Google Drive, compartilhado como “Qualquer pessoa com o link”. O vídeo marcado como destaque toca no fundo da tela inicial."),
    list);

  const bgInput = h("input", { value: data.heroBackground || "", placeholder: "Em branco = usa o vídeo de destaque" });
  const coverInput = h("input", { value: data.heroCover || "", placeholder: "Em branco = capa do vídeo de destaque" });
  const heroPanel = h("section", { class: "panel" },
    h("h2", {}, "Tela inicial (opcional)"),
    h("div", { class: "grid-2" },
      field("Vídeo de fundo diferente", bgInput, "Ex.: um trailer curto no YouTube ou um link .mp4 direto para qualidade máxima."),
      field("Imagem de capa do fundo", coverInput, "Aparece enquanto o vídeo carrega e no celular com economia de dados.")));

  // ----- salvar
  const saveBtn = h("button", { class: "btn btn-gold" }, isNew ? "Criar cliente" : "Salvar alterações");
  const credBox = h("div", { class: "hidden" });

  saveBtn.onclick = async () => {
    const payload = {
      coupleName: f.coupleName.value.trim(),
      date: f.date.value,
      venue: f.venue.value.trim(),
      message: f.message.value.trim(),
      heroBackground: bgInput.value.trim(),
      heroCover: coverInput.value.trim(),
      heroId,
      videos: videos.map((v, i) => ({ id: v.id, title: (v.title || "").trim(), url: (v.url || "").trim(), cover: (v.cover || "").trim(), duration: (v.duration || "").trim(), download: (v.download || "").trim(), order: i })),
      updatedAt: fb.serverTimestamp(),
    };
    if (!payload.coupleName) return toast("Preencha o nome do casal.", true);
    if (payload.heroBackground && !parseVideo(payload.heroBackground)) return toast("O link do vídeo de fundo da tela inicial não foi reconhecido.", true);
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
        const email = f.email.value.trim().toLowerCase();
        const pw = passInput.value;
        if (!email) throw { code: "invalid-email" };
        const { uid: newUid, code } = await createClientWithRollback(email, pw, async (createdUid) => {
          await fb.setDoc(fb.doc(fb.db, "galleries", createdUid), { ...payload, email, createdAt: fb.serverTimestamp() });
          const inviteCode = await createInvite(createdUid, email, pw, payload.coupleName);
          return { uid: createdUid, code: inviteCode };
        });
        credBox.className = "panel";
        credBox.replaceChildren(
          h("h2", {}, "Cliente criado ✓"),
          ...inviteBox(INVITE_URL(code), email, payload.coupleName),
          h("div", { class: "video-actions", style: { marginTop: "10px" } },
            h("button", { class: "btn btn-line btn-sm", onclick: () => go("cliente/" + newUid) }, "Continuar editando")));
        infoPanel.remove(); videoPanel.remove(); heroPanel.remove(); saveBar.remove();
        window.scrollTo(0, 0);
      } else {
        await fb.updateDoc(fb.doc(fb.db, "galleries", uid), payload);
        toast("Alterações salvas!");
        saveBtn.disabled = false; saveBtn.textContent = "Salvar alterações";
      }
    } catch (e) {
      toast(authError(e), true);
      saveBtn.disabled = false; saveBtn.textContent = isNew ? "Criar cliente" : "Salvar alterações";
    }
  };

  if (!isNew && data.inviteCode) {
    fb.getDoc(fb.doc(fb.db, "invites", data.inviteCode)).then((snap) => {
      if (!snap.exists()) return;
      credBox.className = "panel";
      credBox.replaceChildren(h("h2", {}, "Convite pendente"), h("p", { class: "note" }, "O casal ainda não criou a senha. Reenvie o link:"),
        ...inviteBox(INVITE_URL(data.inviteCode), data.email, data.coupleName));
    }).catch(() => {});
  }
  const leftActions = isNew ? [] : [
    h("a", { class: "btn btn-line", href: "#/galeria/" + uid, style: { textDecoration: "none" } }, "Ver como cliente"),
    h("button", { class: "btn btn-line", onclick: async () => {
        if (!data.email) return;
        try { await fb.sendPasswordResetEmail(fb.auth, data.email, { url: location.origin + location.pathname }); toast("E-mail para trocar a senha enviado para " + data.email); } catch (e) { toast(authError(e), true); }
      } }, "Enviar nova senha"),
    h("button", { class: "btn btn-danger", onclick: async () => {
        if (!confirm(`Apagar a galeria de “${data.coupleName}”? O casal perde o acesso aos filmes. Isso não pode ser desfeito.`)) return;
        try {
          if (data.inviteCode) {
            try { await fb.deleteDoc(fb.doc(fb.db, "invites", data.inviteCode)); } catch {}
          }
          await fb.deleteDoc(fb.doc(fb.db, "galleries", uid));
          toast("Galeria apagada.");
          go("");
        } catch (e) { toast(authError(e), true); }
      } }, "Apagar galeria"),
  ];
  const saveBar = h("div", { class: "save-bar" }, h("div", { class: "left" }, ...leftActions), h("a", { class: "btn btn-line", href: "#/", style: { textDecoration: "none" } }, "Voltar"), saveBtn);

  mount(topbar(currentUser.email),
    h("main", { class: "admin" },
      h("div", { class: "admin-head" }, h("div", {},
        h("a", { href: "#/", class: "link-btn", style: { display: "inline-block", marginBottom: "10px" } }, "← Todos os clientes"),
        h("h1", {}, data.coupleName || "Novo cliente"))),
      h("div", { class: "editor" }, credBox, infoPanel, videoPanel, heroPanel, saveBar)));
}

/* ===================== início ===================== */
async function boot() {
  if (!firebaseConfig) {
    mount(h("div", { class: "center-msg" }, h("div", {},
      h("div", { class: "boot-logo" }, "SB ", h("span", {}, "FILMES")),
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
    if (inviteBusy) return;
    isAdmin = false;
    if (user) {
      try { isAdmin = (await fb.getDoc(fb.doc(fb.db, "admins", user.uid))).exists(); } catch { isAdmin = false; }
    }
    route();
  });
}
boot();
