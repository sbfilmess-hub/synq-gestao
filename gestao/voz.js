// Ditado: usa o reconhecimento de voz do próprio navegador. O botão só aparece onde ele existe e só escuta depois do toque.
import { h } from "./nucleo.js?v=36";
import { ic, toast } from "./ui.js?v=36";
const R = window.SpeechRecognition || window.webkitSpeechRecognition; let vivo = null;
export function botaoVoz(alvo) {
  if (!R) return null;
  const b = h("button", { type: "button", class: "bi voz0", title: "Falar em vez de escrever", "aria-label": "Falar em vez de escrever", "aria-pressed": "false" }, ic("microfone"));
  b.onclick = (e) => {
    e.stopPropagation(); if (vivo) { const x = vivo; vivo = null; x.stop(); if (x.dono === b) return; }
    const r = new R(), antes = alvo.value.trim(), max = alvo.maxLength > 0 ? alvo.maxLength : 4000; r.dono = b; r.lang = "pt-BR"; r.interimResults = true; r.continuous = false;
    const fim = () => { if (vivo === r) vivo = null; b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); };
    r.onresult = (ev) => { const t = [...ev.results].map((x) => x[0].transcript).join(" ").trim(); alvo.value = [antes, t].filter(Boolean).join(" ").slice(0, max); alvo.dispatchEvent(new Event("input", { bubbles: true })); };
    r.onerror = (ev) => { fim(); if (!["aborted", "no-speech"].includes(ev.error)) toast(ev.error === "not-allowed" || ev.error === "service-not-allowed" ? "O microfone está bloqueado. Libere nas permissões deste site." : "Não consegui ouvir. Tente de novo ou escreva.", "erro"); };
    r.onend = () => { fim(); if (alvo.isConnected) alvo.focus({ preventScroll: true }); };
    try { r.start(); vivo = r; b.classList.add("on"); b.setAttribute("aria-pressed", "true"); } catch { fim(); }
  };
  return b;
}
