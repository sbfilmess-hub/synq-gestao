// Notificações no celular e no computador, e o SYNQ na tela principal como aplicativo.
// O texto de cada aviso é montado no servidor (nuvem/_worker.js). Aqui a pessoa só liga ou desliga este aparelho.
import { h, sess, DEMO, meuToken, aoSair, avisarEvento, hoje, somaDias, gere } from "./nucleo.js?v=39";
import { ic, bt, bi, toast, janela } from "./ui.js?v=39";

const U = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(U) || (/Mac/.test(U) && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(U), DENTRO = /Instagram|FBAN|FBAV|WhatsApp|Line\//.test(U);
export const celular = IOS || ANDROID;
const app = () => navigator.standalone === true || matchMedia("(display-mode:standalone)").matches;
const pode = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const K = "gestao-avisos", ler = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } }, por = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
const quer = () => ler(K) === sess.uid, ligado = () => DEMO ? demoOn : pode() && Notification.permission === "granted" && quer();
let demoOn = false, instalar = null, reg = null, chave = "", pintar = new Set(), avisou = () => {}; const muda = () => { pintar.forEach((f) => f()); avisou(); };
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); instalar = e; muda(); }); addEventListener("appinstalled", () => { instalar = null; muda(); });

const pede = async (rota, corpo, comConta = true) => { const r = await fetch("/avisos/" + rota, { method: "POST", headers: { "Content-Type": "application/json", ...(comConta ? { Authorization: "Bearer " + await meuToken() } : {}) }, body: JSON.stringify(corpo) }); if (!r.ok) throw Object.assign(new Error("avisos " + r.status), { code: r.status }); return r.json(); };
const preparar = async () => { reg ??= await navigator.serviceWorker.register("avisos-sw.js", { updateViaCache: "none" }); if (!chave) { const r = await fetch("/avisos/chave"); if (!r.ok) throw new Error("chave " + r.status); chave = (await r.json()).chave; } };
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), igual = (a, b) => a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i]);
async function inscrever(teste) {
  await preparar(); const r = await navigator.serviceWorker.ready, k = bytes(chave); let s = await r.pushManager.getSubscription();
  if (s && !igual(s.options.applicationServerKey, k)) { await s.unsubscribe(); s = null; } s ??= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  const x = await pede("inscrever", { sub: s.toJSON(), teste }); por(K, sess.uid); por(K + "-em", String(Date.now())); return x;
}
async function ligar() {
  if (DEMO) { demoOn = true; muda(); return toast("Na demonstração, nada é enviado."); }
  // O iPhone só mostra a pergunta se ela vier direto do toque: por isso é a primeira coisa.
  const p = await Notification.requestPermission(); if (p !== "granted") { muda(); return toast("As notificações não foram permitidas."); }
  try { const x = await inscrever(true); toast(x.enviados ? "Notificações ligadas. Uma de teste está chegando." : "Notificações ligadas, mas a de teste não saiu. Toque em “Enviar teste”.", x.enviados ? "ok" : "erro"); } catch (x) { console.error(x); toast("Não consegui ligar agora. Confira a internet e tente de novo.", "erro"); } muda();
}
async function largar() { try { const s = await (await navigator.serviceWorker?.getRegistration("./"))?.pushManager?.getSubscription(); if (s) await pede("sair", { endpoint: s.endpoint }, false); return s; } catch (x) { console.error(x); } }
async function desligar() { if (DEMO) demoOn = false; else { por(K, ""); const s = await largar(); await s?.unsubscribe().catch(() => {}); } muda(); toast("Notificações desligadas neste aparelho."); }
const testar = async () => { if (DEMO) return toast("Na demonstração, nada é enviado."); try { const x = await inscrever(true); toast(x.enviados ? "Teste enviado. Ele chega em alguns segundos." : "O teste não saiu. Tente de novo em instantes.", x.enviados ? "ok" : "erro"); } catch (x) { console.error(x); toast("Não consegui enviar o teste. Confira a internet.", "erro"); } };
// Ao sair da conta, este aparelho para de receber. Ao entrar de novo com a mesma conta, volta sozinho.
aoSair(() => { if (!DEMO && ler(K)) { por(K + "-em", ""); largar(); } });

/* ---------- ao entrar no sistema ---------- */
let ir = () => {}; const abrirAviso = (x) => { navigator.clearAppBadge?.().catch(() => {}); if (/^[\w:-]{1,300}$/.test(x || "")) ir(x); };
navigator.serviceWorker?.addEventListener("message", (e) => e.data?.ir && sess.uid && abrirAviso(e.data.ir));
document.addEventListener("visibilitychange", () => document.hidden || navigator.clearAppBadge?.().catch(() => {}));
export function ligarAvisos(vai, aoMudar) {
  ir = vai; avisou = aoMudar; if (DEMO) return; navigator.clearAppBadge?.().catch(() => {});
  const q = new URLSearchParams(location.search); if (q.has("ir")) { history.replaceState(null, "", location.pathname + location.hash); abrirAviso(q.get("ir")); }
  if (pode()) { if (ligado()) { if (Date.now() - ler(K + "-em") > 12 * 36e5) inscrever().catch((x) => console.error(x)); } else if (celular && app()) preparar().catch((x) => console.error(x)); }
  // Empresa que acabou de se cadastrar: conta para quem administra o SYNQ. O servidor confere e avisa uma vez só.
  const e = sess.empresa, F = K + "-nova"; if (e?.id === sess.uid && e.origem === "site" && e.criado >= somaDias(hoje(), -3) && ler(F) !== e.id) avisarEvento({ tipo: "empresa" }, true).then((x) => x?.enviados && por(F, e.id));
}

/* ---------- tela ---------- */
const passo = (...k) => h("li", {}, ...k), forte = (t) => h("b", {}, t);
const comoColocar = () => DENTRO ? h("p", { class: "fraco" }, `Você abriu o link dentro de outro aplicativo. Abra synqgestao.com.br no ${IOS ? "Safari" : "Chrome"} para continuar.`)
  : IOS ? h("ol", { class: "pontos" }, passo("Toque em ", forte("Compartilhar"), " ", h("span", { class: "comp1" }, ic("compartilhar")), ". No Safari ele fica embaixo ou dentro dos três pontos."), passo("Role e toque em ", forte("Adicionar à Tela de Início"), "."), passo("Se aparecer ", forte("Abrir como App"), ", deixe ligado. Toque em ", forte("Adicionar"), "."), passo("Abra o SYNQ pelo ícone novo, entre na sua conta e ative as notificações."))
  : instalar ? h("div", { class: "pe" }, bt("Instalar o SYNQ", async () => { const i = instalar; instalar = null; await i.prompt(); await i.userChoice; muda(); }, "p", "baixar"))
  : ANDROID ? h("ol", { class: "pontos" }, passo("No Chrome, toque nos ", forte("três pontos"), "."), passo("Toque em ", forte("Adicionar à tela inicial"), " e depois em ", forte("Instalar"), "."))
  : h("p", { class: "fraco" }, "No Chrome ou no Edge, use o ícone de instalar, no fim da barra de endereço. No Safari do Mac, use Arquivo e depois Adicionar ao Dock.");
export function painelAvisos() {
  const cx = h("div", { class: "alto2 avs1" }), pinta = () => {
    if (cx.dataset.on && !cx.isConnected) return pintar.delete(pinta); const on = ligado(), falta = IOS && !app(), nega = !DEMO && pode() && Notification.permission === "denied";
    cx.replaceChildren(...[
      h("section", {}, h("h3", {}, "SYNQ na tela principal"), app() ? h("p", { class: "fraco" }, "Pronto: você está usando o SYNQ como aplicativo.") : [h("p", { class: "fraco" }, "Fica com ícone próprio e abre em tela cheia, como um aplicativo. Não ocupa quase nada e não precisa de loja."), comoColocar()]),
      h("section", {}, h("h3", {}, "Notificações neste aparelho"),
        falta ? h("p", { class: "fraco" }, "No iPhone e no iPad, as notificações funcionam depois que o SYNQ está na tela principal. É preciso o iOS 16.4 ou mais novo.")
        : !pode() && !DEMO ? h("p", { class: "fraco" }, "Este navegador não recebe notificações. Use o Chrome, o Edge ou o Safari atualizado.")
        : nega ? h("p", { class: "alerta" }, IOS ? "As notificações estão bloqueadas. Abra Ajustes do iPhone, Notificações, SYNQ, e permita." : "As notificações estão bloqueadas. Permita nas configurações do site, no cadeado ao lado do endereço, e recarregue a página.")
        : [h("p", { class: "fraco" }, on ? "Ligadas. Você recebe mesmo com o sistema fechado." : "Você recebe na hora, mesmo com o sistema fechado."), h("div", { class: "pe" }, on ? [bt("Enviar teste", testar, "", "sino"), bt("Desligar", desligar, "v")] : bt("Ativar notificações", ligar, "p", "sino"))],
        h("ul", { class: "pontos" }, [sess.admin && "Empresa nova que se cadastrou no SYNQ", sess.admin && "Mensagem de uma empresa no suporte", ...(gere() ? ["Cliente assinou o contrato ou enviou os dados", "Cliente aprovou a entrega ou pediu alterações", "Avaliação recebida"] : []), !sess.admin && "Resposta do suporte"].filter(Boolean).map((t) => h("li", {}, t))))]);
    cx.dataset.on = "1";
  };
  pinta(); pintar.add(pinta); if (!DEMO && pode() && !(IOS && !app())) preparar().catch((x) => console.error(x)); return cx;
}
export const abrirAvisosApp = () => janela("App e notificações", painelAvisos());
// Convite no Início do celular. Some ao ativar ou ao dispensar.
export function convite() {
  if (!celular || ligado() || ler(K + "-nao") === sess.uid || (!DEMO && app() && pode() && Notification.permission === "denied")) return null;
  return h("div", { class: "alerta calmo cvt1" }, h("span", {}, app() ? "Ative as notificações e saiba na hora quando um cliente responder." : "Coloque o SYNQ na tela principal do celular e receba notificações."), h("span", { class: "dir" }, bt(app() ? "Ativar" : "Ver como", app() ? ligar : abrirAvisosApp, "p"), bi("x", "Dispensar", () => { por(K + "-nao", sess.uid); avisou(); })));
}
