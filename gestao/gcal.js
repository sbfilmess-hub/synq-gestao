// Google Agenda. O sistema cria uma agenda separada na conta da pessoa e só enxerga essa agenda: a permissão pedida não dá acesso aos compromissos pessoais.
// Sistema e Google conversam assim: o que nasce aqui vai para lá; o que a pessoa cria ou muda lá, nessa agenda, volta para cá.
import { googleDriveConfig } from "../firebase-config.js";
import { DEMO, sess, cfg, db, hoje, somaDias, somaMeses, salvarCfg, gravar, novo as op, vendidos, aoSair, gere, vencida } from "./nucleo.js?v=38";
import { loadGisScript } from "./drive.js?v=38";

const ESCOPO = "https://www.googleapis.com/auth/calendar.app.created", API = "https://www.googleapis.com/calendar/v3/calendars";
const fusoDaqui = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo";
let ses = null, dona = "", rodando = null, avisar = () => {}, perguntarApagar = async () => false, perguntarNova = async () => false, espera, sujo = false, demo = false;
export const estadoG = { em: "", erro: "", rodando: false, feito: "" };
export const aoSincronizar = (f) => (avisar = f);
export const confirmarG = (apagar, nova) => { perguntarApagar = apagar; perguntarNova = nova; };
const chave = () => `gestao-gcal-${sess.empresa?.id}-${sess.uid}`;
// A permissão vale só nesta aba e some ao sair. Fechou o navegador, o Google confirma de novo com um toque.
function sessao() { const k = chave(); if (k !== dona) { dona = k; try { ses = JSON.parse(sessionStorage.getItem(k) || "null"); } catch { ses = null; } } return ses && ses.token && Date.now() < ses.ate - 60000 ? ses : null; }
const guardar = (x) => { ses = x; try { x ? sessionStorage.setItem(chave(), JSON.stringify(x)) : sessionStorage.removeItem(chave()); } catch {} };
aoSair(() => { clearTimeout(espera); try { for (const k of Object.keys(sessionStorage)) if (k.startsWith("gestao-gcal-")) sessionStorage.removeItem(k); } catch {} ses = null; dona = ""; Object.assign(estadoG, { em: "", erro: "", rodando: false, feito: "" }); });

export const podeG = () => gere();
export const minhaG = () => (DEMO ? (demo ? { id: "demo" } : null) : cfg.gcal?.[sess.uid] || null);
export const ligadoG = () => !!minhaG() && (DEMO || !!sessao());

async function chamar(token, url, init = {}, n = 0) {
  const r = await fetch(url, { ...init, headers: { Authorization: "Bearer " + token, ...(init.body ? { "Content-Type": "application/json" } : {}) } });
  if (r.ok) return r.status === 204 ? null : r.json();
  const e = (await r.json().catch(() => null))?.error, m = e?.errors?.[0]?.reason || e?.status || "";
  if ((r.status === 429 || r.status >= 500 || /rateLimit/i.test(m)) && n < 4) { await new Promise((o) => setTimeout(o, 700 * 2 ** n + Math.random() * 300)); return chamar(token, url, init, n + 1); }
  if (r.status === 401) guardar(null);
  throw Object.assign(new Error(r.status === 401 ? "A permissão do Google venceu. Toque em Sincronizar para confirmar de novo." : /accessNotConfigured|SERVICE_DISABLED/i.test(m + JSON.stringify(e?.details || "")) ? "O Google Agenda ainda não foi liberado para este sistema. Avise o suporte." : r.status === 429 || /rateLimit/i.test(m) ? "O Google pediu uma pausa. Tente de novo em alguns minutos." : "O Google Agenda não respondeu como esperado. Tente de novo."), { http: r.status, minha: r.status === 403 && !/accessNotConfigured|SERVICE_DISABLED|rateLimit/i.test(m + JSON.stringify(e?.details || "")) });
}

// Precisa partir de um toque: é o Google que abre a janela.
export async function conectarG() {
  if (DEMO) { demo = true; return sincronizarG(); }
  const g = await loadGisScript(), k = chave();
  const x = await new Promise((ok, no) => g.accounts.oauth2.initTokenClient({ client_id: googleDriveConfig.clientId, scope: ESCOPO, include_granted_scopes: false, callback: (r) => (r?.access_token ? ok(r) : no(new Error("Autorização cancelada."))), error_callback: (e) => no(new Error(e?.type === "popup_failed_to_open" ? "O navegador bloqueou a janela do Google. Libere os pop-ups deste site." : "A janela do Google foi fechada antes de terminar.")) }).requestAccessToken({ prompt: minhaG() ? "" : "select_account" }));
  if (!g.accounts.oauth2.hasGrantedAllScopes(x, ESCOPO)) throw new Error("Marque a permissão da agenda na janela do Google para poder sincronizar.");
  if (chave() !== k) throw new Error("A conta do sistema mudou. Conecte de novo.");
  guardar({ token: x.access_token, ate: Date.now() + Number(x.expires_in || 3500) * 1000 });
  return sincronizarG();
}
const guardarMinha = (x) => { const m = { ...(cfg.gcal || {}) }; if (x) m[sess.uid] = x; else delete m[sess.uid]; return salvarCfg({ gcal: m }); };
export async function desligarG() { clearTimeout(espera); if (DEMO) demo = false; else { await guardarMinha(null); guardar(null); } Object.assign(estadoG, { em: "", erro: "", feito: "" }); avisar(); }

/* ---------- o que deve estar no Google ---------- */
const hex = (s) => Array.from(new TextEncoder().encode(s), (b) => b.toString(16).padStart(2, "0")).join("");
const limpo = (s) => String(s || "").replace(/\s+/g, " ").trim();
const hora = (v) => (/^\d\d:\d\d/.test(v || "") ? v.slice(0, 5) : "");
const mais1h = (d, h) => { const m = +h.slice(0, 2) * 60 + +h.slice(3) + 60; return [m >= 1440 ? somaDias(d, 1) : d, `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`]; };
// Término antes do início quer dizer que a festa passou da meia-noite.
const fimDe = (x) => (!x.h ? [somaDias(x.d, 1), ""] : !x.f || x.f === x.h ? mais1h(x.d, x.h) : [x.f > x.h ? x.d : somaDias(x.d, 1), x.f]);
const marca = (x) => JSON.stringify([x.t, x.d, x.h, x.h ? fimDe(x).join(" ") : "", x.l]);
export function desejados(ini = somaDias(hoje(), -30), fim = somaMeses(hoje(), 24)) {
  const L = [], por = (r, k, tipo, t, d, h, f, l, obs) => { if (d >= ini) L.push({ r: k, tipo, t: limpo(t) || "Sem título", d, h: hora(h), f: hora(h) ? hora(f) : "", l: limpo(l), obs, reg: r }); };
  for (const x of db.agenda) { if (!x.data) continue; const n = { Mensal: 1, Anual: 12 }[x.repete]; if (!n) { por(x, "a:" + x.id, "agenda", x.titulo, x.data, x.hora, x.fim, x.local, [x.tipo, x.cliente].filter(Boolean).join(" · ")); continue; } for (let i = 0, d = x.data; d <= fim && i < 600; d = somaMeses(x.data, ++i * n)) por(x, `a:${x.id}:${d}`, "repete", x.titulo, d, x.hora, x.fim, x.local, [x.tipo, x.cliente].filter(Boolean).join(" · ")); }
  // Valores nunca vão para o Google.
  for (const x of vendidos()) if (x.data) por(x, "c:" + x.id, "contrato", x.titulo || x.cliente, x.data, x.hora, x.fim, x.local, [x.tipo, x.numero].filter(Boolean).join(" · "));
  return L;
}
const corpo = (x, tz) => { const [d2, h2] = fimDe(x); return { summary: x.t, location: x.l, description: x.obs || "", status: "confirmed", start: x.h ? { dateTime: `${x.d}T${x.h}:00`, timeZone: tz, date: null } : { date: x.d, dateTime: null, timeZone: null }, end: x.h ? { dateTime: `${d2}T${h2}:00`, timeZone: tz, date: null } : { date: d2, dateTime: null, timeZone: null }, extendedProperties: { private: { synq: x.r, ver: marca(x).length > 900 ? hex(x.t).slice(0, 40) + x.d + x.h : marca(x) } } }; };
const doGoogle = (e) => { const c = !!e.start?.dateTime, a = e.start?.dateTime || e.start?.date || "", b = e.end?.dateTime || ""; return { t: limpo(e.summary) || "Sem título", d: a.slice(0, 10), h: c ? a.slice(11, 16) : "", f: c ? b.slice(11, 16) : "", l: limpo(e.location) }; };

/* ---------- comparação: pura, para poder ser testada ---------- */
export function comparar(quero, tem, ini) {
  const plano = { criar: [], mudar: [], apagar: [], trazer: [], atualizar: [] }, por = new Map(), nossos = new Set(quero.map((q) => q.r));
  for (const e of tem) {
    if (e.status === "cancelled" || e.recurrence || e.recurringEventId || !(e.start?.dateTime || e.start?.date)) continue;
    const k = e.extendedProperties?.private?.synq || (nossos.has("a:g" + e.id) ? "a:g" + e.id : ""); if (!k) { if (doGoogle(e).d >= ini) plano.trazer.push(e); continue; }
    if (por.has(k)) plano.apagar.push(e); else por.set(k, e);   // cópia feita no Google de um evento nosso
  }
  for (const q of quero) {
    const e = por.get(q.r); por.delete(q.r); if (!e) { plano.criar.push(q); continue; }
    const v = e.extendedProperties?.private?.ver, la = doGoogle(e), aqui = corpo(q, "").extendedProperties.private.ver, mudouAqui = aqui !== v, mudouLa = marca(la) !== marca(q);
    if (mudouAqui) plano.mudar.push([e, q]); else if (mudouLa) (q.tipo === "agenda" ? plano.atualizar : plano.mudar).push(q.tipo === "agenda" ? [e, q, la] : [e, q]);
  }
  for (const e of por.values()) if (doGoogle(e).d >= ini) plano.apagar.push(e);
  return plano;
}

async function emLotes(L, f) { for (let i = 0; i < L.length; i += 4) await Promise.all(L.slice(i, i + 4).map(f)); }
export function sincronizarG({ quieto = false } = {}) { clearTimeout(espera); if (rodando) { sujo = true; return rodando; } rodando = fazer(quieto).finally(() => { rodando = null; estadoG.rodando = false; avisar(); if (sujo) { sujo = false; agendarG(); } }); return rodando; }
async function fazer(quieto) {
  estadoG.rodando = true; estadoG.erro = ""; avisar();
  try {
    if (DEMO) { await new Promise((o) => setTimeout(o, 700)); const n = desejados().length; Object.assign(estadoG, { em: new Date().toISOString(), feito: `${n} compromissos na sua agenda do Google (simulação).` }); return true; }
    if (!sessao()) throw new Error("Confirme sua conta do Google para sincronizar."); if (vencida()) throw new Error("O plano está vencido: a sincronização volta quando ele for renovado.");
    const dono = chave(), token = ses.token, segue = () => { if (chave() !== dono) throw new Error("A conta do sistema mudou."); };
    let m = minhaG(), cal = null;
    if (m) cal = await chamar(token, `${API}/${encodeURIComponent(m.id)}`).catch((e) => { if (e.http === 404 || e.http === 410) return null; if (e.minha) throw new Error("Esta não é a conta do Google usada antes. Escolha a mesma conta, ou desconecte e conecte de novo."); throw e; });
    // Conta errada ou agenda apagada no Google: nunca cria outra sem a pessoa saber.
    if (m && !cal) { const t = "A agenda usada antes não foi encontrada nesta conta do Google."; if (quieto) throw new Error(t + " Toque em Sincronizar para resolver."); if (!await perguntarNova()) { guardar(null); throw new Error(t + " Confirme com a conta certa."); } }
    if (!cal) { cal = await chamar(token, API, { method: "POST", body: JSON.stringify({ summary: `SYNQ · ${cfg.empresa}`, description: "Trabalhos e compromissos do SYNQ Gestão.", timeZone: fusoDaqui() }) }); segue(); m = { id: cal.id, desde: hoje() }; await guardarMinha(m); }
    const tz = cal.timeZone || fusoDaqui(), U = `${API}/${encodeURIComponent(m.id)}/events`, ini = somaDias(hoje(), -30), tem = []; let pag = "";
    do { const r = await chamar(token, `${U}?${new URLSearchParams({ maxResults: "2500", timeMin: somaDias(ini, -1) + "T00:00:00Z", timeZone: tz, ...(pag ? { pageToken: pag } : {}) })}`); tem.push(...(r.items || [])); pag = r.nextPageToken || ""; } while (pag);
    segue(); const P = comparar(desejados(ini), tem, ini);
    // Proteção: nunca esvazia a agenda sozinho.
    if (P.apagar.length >= 5 && P.apagar.length > tem.length / 2) { if (quieto) throw new Error(`${P.apagar.length} eventos saíram do sistema. Toque em Sincronizar para confirmar a retirada do Google.`); if (!await perguntarApagar(P.apagar.length)) P.apagar = []; }
    // Do Google para cá, de uma vez só.
    const novos = P.trazer.map((e) => { const x = doGoogle(e); return [e, op("agenda", { id: "g" + e.id, titulo: x.t, cliente: "", tipo: "Reunião", data: x.d, hora: x.h, fim: x.f, local: x.l, repete: "Não se repete", obs: "Criado no Google Agenda" })]; }), velhos = P.atualizar.map(([e, q, x]) => [e, op("agenda", { ...q.reg, titulo: x.t, data: x.d, hora: x.h, fim: x.f, local: x.l })]);
    segue(); if (novos.length + velhos.length) await gravar([...novos, ...velhos].map((x) => x[1]));
    const liga = async ([e, o]) => { const r = o.reg, x = { t: limpo(r.titulo) || "Sem título", d: r.data, h: r.hora, f: r.fim, l: limpo(r.local) }; await chamar(token, `${U}/${e.id}`, { method: "PATCH", body: JSON.stringify({ extendedProperties: { private: { synq: "a:" + r.id, ver: corpo(x, tz).extendedProperties.private.ver } } }) }); };
    await emLotes([...novos, ...velhos], liga);
    await emLotes(P.criar, async (q) => { segue(); const id = "s" + hex(q.r), b = corpo(q, tz); try { await chamar(token, U, { method: "POST", body: JSON.stringify({ ...b, id }, (k, v) => (v === null ? undefined : v)) }); } catch (e) { if (e.http !== 409) throw e; await chamar(token, `${U}/${id}`, { method: "PATCH", body: JSON.stringify(b) }); } });
    await emLotes(P.mudar, ([e, q]) => { segue(); return chamar(token, `${U}/${e.id}`, { method: "PATCH", body: JSON.stringify(corpo(q, tz)) }); });
    // Reuniões que pedem link do Meet: o Google cria a chamada e o endereço volta para o compromisso. Se falhar, o resto da sincronização continua.
    const pedeM = desejados(ini).filter((q) => q.tipo === "agenda" && q.reg.meet === "Sim" && !q.reg.link && q.d >= hoje()).slice(0, 20), chamadas = [];
    await emLotes(pedeM, async (q) => { segue(); const ev = tem.find((e) => e.extendedProperties?.private?.synq === q.r || q.r === "a:g" + e.id)?.id || "s" + hex(q.r); try { let r = await chamar(token, `${U}/${ev}?conferenceDataVersion=1`, { method: "PATCH", body: JSON.stringify({ conferenceData: { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } } } }) }); for (let i = 0; !r?.hangoutLink && i < 3; i++) { await new Promise((o) => setTimeout(o, 1200)); r = await chamar(token, `${U}/${ev}`); } if (/^https:\/\/meet\.google\.com\//.test(r?.hangoutLink || "")) { const at = db.agenda.find((x) => x.id === q.reg.id); if (at && !at.link) chamadas.push(op("agenda", { ...at, link: r.hangoutLink })); } } catch (e) { console.error("meet", e.http); } });
    segue(); if (chamadas.length) await gravar(chamadas);
    await emLotes(P.apagar, (e) => { segue(); return chamar(token, `${U}/${e.id}`, { method: "DELETE" }).catch((x) => { if (x.http !== 404 && x.http !== 410) throw x; }); });
    const n = (q, a, b) => q && `${q} ${q === 1 ? a : b}`, R = [n(P.criar.length, "enviado", "enviados"), n(P.mudar.length + P.atualizar.length, "atualizado", "atualizados"), n(P.trazer.length, "trazido do Google", "trazidos do Google"), n(P.apagar.length, "retirado", "retirados")].filter(Boolean);
    Object.assign(estadoG, { em: new Date().toISOString(), feito: R.length ? R.join(", ") + "." : "Tudo já estava igual." }); return true;
  } catch (e) { estadoG.erro = /Failed to fetch|NetworkError|Load failed/i.test(e.message) ? "Sem conexão com o Google. Confira a internet." : e.message; if (!quieto) throw new Error(estadoG.erro); return false; }
}
// Mudou algo no sistema: espera a pessoa terminar e envia sozinho, enquanto a permissão estiver valendo.
let ultima = "";
export function agendarG() { if (!podeG() || !minhaG() || !ligadoG() || vencida()) return; const v = desejados().map((x) => x.r + marca(x)).join("|"); if (v === ultima && estadoG.em) return; ultima = v; clearTimeout(espera); espera = setTimeout(() => sincronizarG({ quieto: true }), 4000); }
// E busca o que mudou no Google a cada 5 minutos e ao voltar para a aba.
const buscar = () => { if (document.visibilityState === "visible" && !DEMO && podeG() && minhaG() && sessao() && !vencida() && Date.now() - Date.parse(estadoG.em || 0) > 240000) sincronizarG({ quieto: true }); };
setInterval(buscar, 300000); document.addEventListener("visibilitychange", buscar);
