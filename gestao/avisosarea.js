// Avisos na área do cliente: ele liga as notificações neste aparelho e escolhe se quer receber e-mails da empresa.
import { h, DEMO } from "./nucleo.js?v=39";
import { ic, bt, toast } from "./ui.js?v=39";
const U = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(U) || (/Mac/.test(U) && navigator.maxTouchPoints > 1), DENTRO = /Instagram|FBAN|FBAV|WhatsApp|Line\//.test(U);
const app = () => navigator.standalone === true || matchMedia("(display-mode:standalone)").matches, pode = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const K = (t) => "area-avisos-" + t.slice(0, 10), ler = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } }, por = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
const pede = async (rota, corpo) => { const r = await fetch("/avisos/" + rota, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }); if (!r.ok) throw new Error(rota + " " + r.status); return r.json(); };
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), igual = (a, b) => a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i]);
let chave = "", demoOn = false, demoSem = false;
const preparar = async () => { await navigator.serviceWorker.register("avisos-sw.js", { updateViaCache: "none" }); if (!chave) { const r = await fetch("/avisos/chave"); if (!r.ok) throw new Error("chave " + r.status); chave = (await r.json()).chave; } };
async function inscrever(t, teste) {
  await preparar(); const r = await navigator.serviceWorker.ready, k = bytes(chave); let s = await r.pushManager.getSubscription(); if (s && !igual(s.options.applicationServerKey, k)) { await s.unsubscribe(); s = null; }
  s ??= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }); const x = await pede("areaLigar", { t, sub: s.toJSON(), teste }); por(K(t), String(Date.now())); return x;
}
export function avisosArea(token, empresa) {
  const t = String(token || ""), corpo = h("div", { class: "avc" }), sub = h("small", {}); let sem = null;
  // Na tela de início do iPhone, a página precisa abrir como aplicativo para receber avisos. O endereço guardado é o desta própria área.
  if (!DEMO && !document.querySelector('link[rel="manifest"]')) document.head.append(h("link", { rel: "manifest", href: "cliente.webmanifest" }), h("meta", { name: "apple-mobile-web-app-capable", content: "yes" }), h("meta", { name: "apple-mobile-web-app-title", content: String(empresa || "Minha área").slice(0, 30) }));
  const on = () => (DEMO ? demoOn : pode() && Notification.permission === "granted" && !!ler(K(t)));
  const ligar = async () => {
    if (DEMO) { demoOn = true; pinta(); return toast("Na demonstração, nada é enviado."); } const p = await Notification.requestPermission(); if (p !== "granted") { pinta(); return toast("As notificações não foram permitidas."); }
    try { const x = await inscrever(t, true); toast(x.enviados ? "Avisos ligados. Um de teste está chegando." : "Avisos ligados."); } catch (x) { console.error(x); toast("Não consegui ligar agora. Confira a internet e tente de novo.", "erro"); } pinta();
  };
  const desligar = async () => { if (DEMO) demoOn = false; else { por(K(t), ""); try { const s = await (await navigator.serviceWorker.getRegistration("./"))?.pushManager.getSubscription(); if (s) await pede("areaSair", { t, endpoint: s.endpoint }); } catch (x) { console.error(x); } } pinta(); toast("Avisos desligados neste aparelho."); };
  const email = async (quer) => { try { sem = DEMO ? (demoSem = !quer) : (await pede("areaEmail", { t, sem: !quer })).sem; toast(sem ? "Você não vai mais receber e-mails por aqui." : "E-mails ligados."); } catch (x) { console.error(x); toast("Não consegui salvar agora. Tente de novo.", "erro"); } pinta(); };
  const pinta = () => {
    const l = on(), nega = !DEMO && pode() && Notification.permission === "denied"; sub.textContent = l ? "Ligados neste aparelho" : "Saiba na hora quando houver novidade";
    const falta = !DEMO && IOS && !app();
    corpo.replaceChildren(...[DENTRO && !DEMO ? h("p", {}, `Para receber avisos, abra este link no ${IOS ? "Safari" : "Chrome"}.`)
      : falta ? [h("p", {}, "No iPhone, primeiro coloque esta página na tela de início:"), h("ol", { class: "pontos" }, h("li", {}, "Toque em ", h("b", {}, "Compartilhar"), "."), h("li", {}, "Toque em ", h("b", {}, "Adicionar à Tela de Início"), "."), h("li", {}, "Abra pelo ícone novo e ative os avisos aqui."))]
      : !DEMO && !pode() ? h("p", {}, "Este navegador não recebe avisos. Use o Chrome, o Edge ou o Safari atualizado.")
      : nega ? h("p", {}, "Os avisos estão bloqueados. Permita as notificações deste site nas configurações do navegador e recarregue a página.")
      : [h("p", {}, l ? "Você recebe mesmo com esta página fechada." : "Pagamento, contrato, galeria e recados da empresa, direto no seu aparelho."), l ? bt("Desligar", desligar) : bt("Ativar notificações", ligar, "p", "sino")],
      sem !== null && h("label", { class: "marca1" }, h("input", { type: "checkbox", checked: !sem, onchange: (e) => email(e.currentTarget.checked) }), "Receber também por e-mail")].flat().filter(Boolean));
  };
  pinta(); if (DEMO) { sem = demoSem; pinta(); } else {
    navigator.clearAppBadge?.().catch(() => {}); pede("areaEmail", { t }).then((x) => { sem = x.sem; pinta(); }).catch((x) => console.error("avisos", x.message));
    if (pode() && !(IOS && !app())) (on() && Date.now() - ler(K(t)) > 12 * 36e5 ? inscrever(t) : preparar()).catch((x) => console.error("avisos", x.message));
  }
  return h("details", { class: "op1" }, h("summary", { class: "op" }, ic("sino"), h("span", {}, h("b", {}, "Avisos"), sub), ic("baixo")), corpo);
}
