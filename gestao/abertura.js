// Abertura do sistema: a marca se desenha, espera um instante e dá lugar à tela, que entra por partes.
// A versão inteira aparece uma vez por visita. Ao recarregar a página, só um respiro rápido. Um toque pula.
import { h } from "./nucleo.js?v=38";
import { parado } from "./ui.js?v=38";
const VISTA = "gestao-abertura", CURVA = "cubic-bezier(.2,.8,.2,1)";
export function abertura(marca, { sempre = false } = {}) {
  document.querySelector(".abre0")?.remove(); if (parado() || document.hidden) return;
  let ja = false; try { ja = sessionStorage.getItem(VISTA) === "1"; sessionStorage.setItem(VISTA, "1"); } catch {}
  const curta = ja && !sempre, m = marca(), pano = h("div", { class: "abre0" + (curta ? " curta" : ""), "aria-hidden": "true" }, m); document.body.append(pano);
  let foi = false; const sai = () => {
    if (foi) return; foi = true; clearTimeout(t); entrar();
    m.animate([{ transform: "none", opacity: 1 }, { transform: "scale(1.06)", opacity: 0 }], { duration: 320, easing: CURVA, fill: "forwards" });
    const a = pano.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 80, easing: "ease-out", fill: "forwards" }); a.finished.catch(() => {}).finally(() => pano.remove()); setTimeout(() => pano.remove(), 900);
  };
  pano.addEventListener("pointerdown", sai); const t = setTimeout(sai, curta ? 260 : 1500);
}
// O menu vem da esquerda, a barra desce e os blocos da tela sobem, um depois do outro.
function entrar() {
  const vai = (e, de, atraso, dur = 520) => e?.animate([{ opacity: 0, transform: de }, { opacity: 1, transform: "none" }], { duration: dur, delay: atraso, easing: CURVA, fill: "backwards" });
  if (innerWidth > 760) vai(document.querySelector(".lado"), "translateX(-28px)", 60); vai(document.querySelector(".alto0"), "translateY(-22px)", 140); vai(document.querySelector(".criar0>summary"), "scale(.9)", 260, 360);
  [...document.querySelectorAll("#tela>*")].slice(0, 8).forEach((e, i) => vai(e, "translateY(20px)", 200 + i * 65));
}
