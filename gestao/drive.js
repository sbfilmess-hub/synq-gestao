// Cada empresa envia para o PRÓPRIO Google Drive. A conexão automática (ponte) existe só para a SB Filmes e nunca é usada por outra empresa.
// Envio para o Google Drive. Mesmo código do editor da galeria (app.js): pasta do casal, envio em partes, retomada e capa automática.
import { googleDriveConfig } from "../firebase-config.js";
import { h, meuToken, sess, cfg, daCasa, salvarCfg, aoSair } from "./nucleo.js?v=42";

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const DRIVE_CHUNK = 16 * 1024 * 1024; // 16 MB
let gisPromise = null;
const VAZIA = { token: "", expiresAt: 0, email: "", rootFolder: null, quota: null };
const driveSession = { ...VAZIA };
let driveConnectPromise = null, chave = "";
const folderPromiseCache = new Map();
// A sessão pertence a uma empresa e a uma pessoa. Ao trocar de conta no sistema, a anterior sai da memória.
// A permissão das empresas vale só nesta aba e some ao fechar ou sair. A da SB Filmes é dividida com o painel da galeria.
const cofreD = () => (daCasa() ? localStorage : sessionStorage);
try { for (const k of Object.keys(localStorage)) if (k.startsWith("gestao-drive-")) localStorage.removeItem(k); } catch {}
aoSair(() => { try { for (const k of Object.keys(sessionStorage)) if (k.startsWith("gestao-drive-")) sessionStorage.removeItem(k); localStorage.removeItem("sb-drive-session"); } catch {} Object.assign(driveSession, VAZIA); folderPromiseCache.clear(); chave = ""; });
const chaveAtual = () => (daCasa() ? "sb-drive-session" : `gestao-drive-${sess.empresa?.id}-${sess.uid}`);
function sessao() {
  const k = chaveAtual(); if (k === chave) return driveSession;
  chave = k; Object.assign(driveSession, VAZIA); folderPromiseCache.clear(); driveConnectPromise = null;
  try { const x = JSON.parse(cofreD().getItem(k) || "null"); if (x?.token && Date.now() < (x.expiresAt || 0) - 60000) Object.assign(driveSession, x); } catch {}
  return driveSession;
}
function saveDriveSession() {
  try { if (driveSession.token) cofreD().setItem(chave, JSON.stringify(driveSession)); else cofreD().removeItem(chave); } catch {}
}
let pedir = () => Promise.reject(new Error("Conecte o Google Drive para enviar."));
export const quandoPedir = (f) => (pedir = f);   // a tela mostra o botão: o Google só abre a janela depois de um clique
export const estadoDrive = () => ({ ligado: isDriveConnected(), email: cfg.driveEmail || (daCasa() ? sessao().email : ""), quota: isDriveConnected() ? driveSession.quota : null, pasta: isDriveConnected() ? driveSession.rootFolder : null });
export async function desligarDrive() { sessao(); Object.assign(driveSession, VAZIA); saveDriveSession(); folderPromiseCache.clear(); await salvarCfg({ driveEmail: "", drivePasta: "" }); }
const nomePasta = () => (daCasa() ? googleDriveConfig.rootFolderName : cfg.drivePasta || `Galeria ${cfg.empresa}`);
let activeUploads = 0;

window.addEventListener("beforeunload", (e) => {
  if (activeUploads > 0) {
    e.preventDefault();
    e.returnValue = "Há um envio de filme em andamento. Deseja realmente sair?";
  }
});

export function loadGisScript() {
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
  sessao(); return !!driveSession.token && Date.now() < driveSession.expiresAt - 60000 && (daCasa() || !cfg.driveEmail || driveSession.email === cfg.driveEmail);
}

export function fmtBytes(bytes) {
  const n = Number(bytes || 0);
  if (n >= 1024 ** 4) return (n / 1024 ** 4).toFixed(2).replace(".", ",") + " TB";
  if (n >= 1024 ** 3) return (n / 1024 ** 3).toFixed(2).replace(".", ",") + " GB";
  if (n >= 1024 ** 2) return (n / 1024 ** 2).toFixed(1).replace(".", ",") + " MB";
  return Math.max(1, Math.round(n / 1024)) + " KB";
}

export function fmtEta(sec) {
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
  if (!daCasa() || !googleDriveConfig?.tokenBridgeUrl) return Promise.resolve("");
  if (driveConnectPromise) return driveConnectPromise;
  driveConnectPromise = (async () => {
    try {
      const idToken = await meuToken();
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
      folderPromiseCache.clear();
      saveDriveSession();
      fetchDriveAbout().catch(() => {});
      return driveSession.token;
    } catch (e) {
      return "";
    } finally {
      driveConnectPromise = null;
    }
  })();
  return driveConnectPromise;
}

export async function connectGoogleDrive({ trocar = false } = {}) {
  if (!googleDriveConfig?.clientId) throw new Error("Google Drive ainda não configurado.");
  sessao(); const minha = chave, google = await loadGisScript(), casa = daCasa(), certa = casa || trocar ? "" : cfg.driveEmail || "";
  const resp = await new Promise((resolve, reject) => {
    google.accounts.oauth2.initTokenClient({
      client_id: googleDriveConfig.clientId, scope: DRIVE_SCOPE, hint: casa ? googleDriveConfig.defaultAccountHint || "" : certa,
      callback: (x) => (x?.access_token ? resolve(x) : reject(new Error("Autorização cancelada."))),
      error_callback: (e) => reject(new Error(e?.type === "popup_failed_to_open" ? "O navegador bloqueou a janela do Google. Libere os pop-ups deste site." : "A janela do Google foi fechada antes de terminar.")),
    }).requestAccessToken({ prompt: certa || casa ? "" : "select_account" });
  });
  if (!google.accounts.oauth2.hasGrantedAllScopes(resp, DRIVE_SCOPE)) throw new Error("Marque a permissão do Google Drive na janela do Google para poder enviar os arquivos.");
  const r = await fetch("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress),storageQuota(limit,usage)", { headers: { Authorization: "Bearer " + resp.access_token } }), eu = r.ok ? await r.json() : null, email = eu?.user?.emailAddress || "";
  if (!email) throw new Error("O Google não confirmou a conta. Tente de novo.");
  if (certa && email !== certa) throw new Error(`Esta empresa guarda os arquivos no Drive ${certa}. Escolha essa conta, ou troque em Configurações, Google Drive.`);
  if (chaveAtual() !== minha) throw new Error("A conta do sistema mudou. Conecte de novo.");
  Object.assign(driveSession, { ...VAZIA, token: resp.access_token, expiresAt: Date.now() + (Number(resp.expires_in) || 3500) * 1000, email, quota: eu.storageQuota || null });
  folderPromiseCache.clear();
  if (!casa && cfg.driveEmail !== email) await salvarCfg({ driveEmail: email, drivePasta: `Galeria ${cfg.empresa}` });
  driveSession.rootFolder = await ensureDriveFolder(nomePasta(), "root");
  saveDriveSession();
  return driveSession.token;
}

export async function ensureDriveToken() {
  if (isDriveConnected()) return driveSession.token;
  const t = await autoConnectDrive();   // só a SB Filmes
  if (t) return t;
  await pedir();
  if (!isDriveConnected()) throw new Error("Conecte o Google Drive para enviar.");
  return driveSession.token;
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
  const root = driveSession.rootFolder || await ensureDriveFolder(nomePasta(), "root");
  driveSession.rootFolder = root;
  const coupleFolder = await ensureDriveFolder(sanitizeDriveName(coupleName, "Cliente sem nome"), root.id);
  return { root, coupleFolder };
}

export async function ensureClientVideoFolder(coupleName, videoCategory) {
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

export function formatDurationText(sec) {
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

export function readLocalVideoMeta(file) {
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

export async function uploadSmallImageToDrive({ blob, fileName = "capa.jpg", folderId }) {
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

// Uma foto por vez, no tamanho original. O Google limita rajadas: espera e tenta de novo.
export async function enviarFotoDrive({ arq, pasta, nome, signal }) {
  const vez = async (f) => {
    for (let t = 0; ; t++) {
      signal?.throwIfAborted(); let r = null; try { r = await f(await ensureDriveToken()); } catch (e) { if (e?.name === "AbortError" || navigator.onLine && t > 3) throw e; }
      if (r?.ok) return r;
      const j = r ? await r.json().catch(() => null) : null, m = j?.error?.errors?.[0]?.reason || "";
      if (m === "storageQuotaExceeded") throw Object.assign(new Error(`O Drive ${driveSession.email} ficou cheio. Libere espaço ou troque a conta em Configurações, Google Drive.`), { parar: true });
      if (r?.status === 401) { driveSession.token = ""; driveSession.expiresAt = 0; saveDriveSession(); }
      else if (r && !(r.status === 429 || r.status >= 500 || /rateLimit/i.test(m))) throw new Error(j?.error?.message || `O Drive respondeu com o erro ${r.status}.`);
      if (t > 5) throw new Error("O Google Drive não respondeu. Tente de novo.");
      await new Promise((ok) => setTimeout(ok, 800 * 2 ** t + Math.random() * 600));
    }
  };
  const f = new FormData(); f.append("metadata", new Blob([JSON.stringify({ name: sanitizeDriveName(nome, "foto.jpg"), parents: [pasta] })], { type: "application/json; charset=UTF-8" })); f.append("file", arq, "foto");
  const { id } = await (await vez((t) => fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", { method: "POST", headers: { Authorization: "Bearer " + t }, body: f, signal }))).json();
  await vez((t) => fetch(`https://www.googleapis.com/drive/v3/files/${id}/permissions?fields=id`, { method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify({ role: "reader", type: "anyone" }), signal }));
  return id;
}
export const livreNoDrive = async () => { await ensureDriveToken(); await lerEspaco(); return Number(driveSession.quota?.limit) ? driveSession.quota.limit - driveSession.quota.usage : Infinity; };

function sendChunkXhr(url, chunk, start, end, total, mimeType, token, signal, onChunkProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    if (token) xhr.setRequestHeader("Authorization", "Bearer " + token);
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
        ...(token ? { Authorization: "Bearer " + token } : {}),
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

export async function lerEspaco(token = driveSession.token) {
  const r = await fetch("https://www.googleapis.com/drive/v3/about?fields=storageQuota(limit,usage)", { headers: { Authorization: "Bearer " + token } }).catch(() => null);
  if (r?.ok) { driveSession.quota = (await r.json()).storageQuota || null; saveDriveSession(); }
}

export async function uploadFileToDrive({ file, coupleName, videoCategory, nameSuffix = "", posterBlob = null, onProgress, signal }) {
  activeUploads += 1;
  let sessionUri = "";
  try {
    const token = await ensureDriveToken(), minha = chave, atual = async () => { if (chaveAtual() !== minha) throw new DOMException("Envio cancelado.", "AbortError"); return daCasa() ? ensureDriveToken() : isDriveConnected() ? driveSession.token : ""; };
    const sobra = () => Number(driveSession.quota?.limit) - Number(driveSession.quota?.usage); let livre = sobra();
    if (livre < file.size) { await lerEspaco(token); livre = sobra(); }   // a pessoa pode ter liberado espaço depois de conectar
    if (livre < file.size) throw new Error(livre <= 0 ? `O Drive ${driveSession.email} está cheio. Apague o que não usa e esvazie a lixeira do Drive, ou troque a conta em Configurações, Google Drive.` : `O Drive ${driveSession.email} tem só ${fmtBytes(livre)} livres e este filme tem ${fmtBytes(file.size)}.`);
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
      const curToken = await atual();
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
      if (resp.status === 401 && retries < 4) { retries += 1; driveSession.token = ""; await ensureDriveToken(); continue; }
      if (resp.status === 0 || resp.status === 429 || resp.status >= 500) {
        retries += 1;
        if (retries > 4) throw new Error("A conexão caiu várias vezes durante o envio. Tente novamente.");
        onProgress?.({ pct: Math.min(99, Math.round((offset / total) * 100)), loaded: offset, total, speedBps: 0, etaSec: 0, pathLabel, stage: `Reconectando (tentativa ${retries}/4)…` });
        await new Promise((r) => setTimeout(r, 1200 * Math.pow(2, retries - 1)));
        const resumed = await queryUploadedOffset(sessionUri, total, await atual());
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

    let fechado = false;
    try {
      await driveApiFetch(`https://www.googleapis.com/drive/v3/files/${resultData.id}/permissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "reader", type: "anyone" }),
      });
    } catch { fechado = true; }

    let coverUrl = "";
    if (posterBlob) {
      try {
        onProgress?.({ pct: 99, loaded: total, total, speedBps: 0, etaSec: 0, pathLabel, stage: "Salvando capa automática…" });
        const imgRes = await uploadSmallImageToDrive({ blob: posterBlob, fileName: "capa.jpg", folderId: videoFolder.id });
        coverUrl = imgRes?.imageUrl || "";
      } catch {}
    }

    fetchDriveAbout().catch(() => {});
    onProgress?.({ pct: 100, loaded: total, total, speedBps: 0, etaSec: 0, pathLabel, stage: "Concluído ✓" });

    return {
      fileId: resultData.id,
      fechado,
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


// Tamanho e duração de um arquivo público do Drive, sem precisar conectar a conta.
export async function fichaDoArquivo(id) {
  const r = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?fields=size,videoMediaMetadata&key=${googleDriveConfig.apiKey}`); if (!r.ok) throw new Error("Drive " + r.status);
  const j = await r.json(), m = j.videoMediaMetadata || {}; return { bytes: +j.size || 0, seg: (+m.durationMillis || 0) / 1000, altura: Math.min(+m.width || 0, +m.height || 0) };
}
// Lê um arquivo da própria empresa aos pedaços, com a conta dela.
export async function origemDoDrive(id) {
  const url = `https://www.googleapis.com/drive/v3/files/${id}`, buscar = async (u, o = {}) => { const h = new Headers(o.headers); h.set("Authorization", "Bearer " + await ensureDriveToken()); return fetch(u, { ...o, headers: h }); };
  const r = await buscar(url + "?fields=size"); if (!r.ok) throw new Error(r.status === 404 ? "A conta do Drive conectada não é a dona deste arquivo. Envie o filme de novo por aqui para criar a versão leve." : `O Drive não deixou ler o arquivo (${r.status}). Tente de novo mais tarde.`);
  return { url: url + "?alt=media", bytes: +(await r.json()).size || 0, buscar };
}

/* ---------- cópias de segurança ---------- */
// Pasta própria, fora da pasta das galerias e sem link público. Cada cópia leva a marca da empresa: o sistema só mexe no que tem essa marca.
const DRV = "https://www.googleapis.com/drive/v3/files", marcaCopia = () => `appProperties has { key='synqCopia' and value='${escapeDriveQuery(sess.empresa?.id || "")}' } and trashed = false`;
export const driveQuieto = async () => isDriveConnected() || !!(await autoConnectDrive());   // nunca abre janela
const listar = async (q, campos, n = 100) => (await (await driveApiFetch(`${DRV}?q=${encodeURIComponent(q)}&fields=files(${campos})&orderBy=createdTime%20desc&pageSize=${n}`)).json()).files || [];
async function pastaCopias() {
  const p = (await listar(`${marcaCopia()} and mimeType = 'application/vnd.google-apps.folder'`, "id,shared", 1))[0]; if (p?.shared) throw new Error("A pasta de cópias está compartilhada no Google Drive. Deixe-a privada antes de guardar os dados dos clientes nela.");
  return p?.id || (await (await driveApiFetch(`${DRV}?fields=id`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: sanitizeDriveName(`Cópias de segurança ${cfg.empresa}`), mimeType: "application/vnd.google-apps.folder", parents: ["root"], appProperties: { synqCopia: sess.empresa.id } }) })).json()).id;
}
export const listarCopias = async () => { await ensureDriveToken(); return (await listar(`${marcaCopia()} and mimeType = 'application/json'`, "id,name,size,createdTime")).map((x) => ({ id: x.id, em: x.createdTime, tam: +x.size || 0 })); };
export const lerCopia = async (id) => (await driveApiFetch(`${DRV}/${encodeURIComponent(id)}?alt=media`)).text();
export async function guardarCopia(nome, texto, manter = 30) {
  const minha = chaveAtual(), pasta = await pastaCopias(), f = new FormData();
  f.append("metadata", new Blob([JSON.stringify({ name: nome, mimeType: "application/json", parents: [pasta], appProperties: { synqCopia: sess.empresa.id } })], { type: "application/json; charset=UTF-8" })); f.append("file", new Blob([texto], { type: "application/json" }), nome);
  if (chaveAtual() !== minha) throw new Error("A conta do sistema mudou.");
  const r = await (await driveApiFetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,size", { method: "POST", body: f })).json();
  if (!r?.id || +r.size !== new Blob([texto]).size) throw new Error("O Google não confirmou a cópia inteira.");
  // Só depois de confirmar a nova: as mais antigas vão para a lixeira do Drive, de onde ainda dá para recuperar por 30 dias.
  for (const x of (await listarCopias()).slice(manter)) await driveApiFetch(`${DRV}/${x.id}?fields=id`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ trashed: true }) }).catch((e) => console.error("cópia antiga", e.message));
}
