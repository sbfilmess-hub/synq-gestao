// Verificação em duas etapas: senha e um código de 6 números que muda a cada 30 segundos, em um aplicativo autenticador.
// Quem confere o código é o Firebase, no servidor. O segredo aparece uma vez, só nesta tela, e o QR code é desenhado aqui mesmo.
import { h, conta as K, sess, qr, dia } from "./nucleo.js?v=36";
import { bt, toast, fechar, janela, perguntar, selo, copiar } from "./ui.js?v=36";

const ERROS = { "auth/invalid-verification-code": "Código incorreto. Confira o aplicativo e use o código que está na tela agora.", "auth/code-expired": "O código venceu. Use o próximo.", "auth/totp-challenge-timeout": "Demorou demais. Comece de novo.", "auth/invalid-credential": "A senha não confere.", "auth/wrong-password": "A senha não confere.", "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos.", "auth/network-request-failed": "Sem conexão. Confira a internet.", "auth/operation-not-allowed": "A verificação em duas etapas ainda não foi liberada no servidor. Avise o suporte.", "auth/maximum-second-factor-count-exceeded": "Você já tem o máximo de aparelhos.", "auth/weak-password": "Essa senha é fraca. Use 8 caracteres ou mais, com letras e números.", "auth/requires-recent-login": "Saia, entre de novo e troque a senha em seguida.", "auth/unverified-email": "Confirme seu e-mail primeiro.", cancelou: "Nada foi alterado." };
export const erro2 = (x) => ERROS[x?.code] || "Não consegui concluir. Tente de novo.";
export const campoCodigo = () => h("input", { class: "codigo", type: "text", inputmode: "numeric", autocomplete: "one-time-code", pattern: "[0-9 ]{6,7}", maxlength: 7, required: true, placeholder: "000000", "aria-label": "Código de 6 números" });
export const limpo = (e) => e.value.replace(/\D/g, "");
const pe = (d, t) => { const b = h("button", { class: "bt p" }, t); return [b, h("div", { class: "pe" }, bt("Cancelar", () => fechar(d()), "vai"), b)]; };
// Uma janela com um campo só. Devolve o que foi digitado, ou nada se a pessoa desistiu.
const pedir = (tit, txt, campo, sim) => new Promise((ok) => { let r = null, d; const [, p] = pe(() => d, sim); d = janela(tit, h("p", { class: "txt" }, txt), h("form", { onsubmit: (e) => { e.preventDefault(); r = campo.type === "password" ? campo.value : limpo(campo); fechar(d); } }, campo, p)); d.addEventListener("close", () => ok(r)); campo.focus(); });
export const codigo = async () => { const c = await pedir("Código do aplicativo", "Digite o código de 6 números que aparece agora no seu aplicativo autenticador.", campoCodigo(), "Continuar"); if (!c) throw { code: "cancelou" }; return c; };
const senha = async (txt) => { const s = await pedir("Confirme sua senha", txt, h("input", { type: "password", autocomplete: "current-password", required: true, "aria-label": "Senha" }), "Continuar"); if (!s) throw { code: "cancelou" }; return s; };

export async function abrirSeguranca() {
  const cx = h("div", { class: "alto2" }), d = janela("Segurança da conta", cx), falha = (x) => { if (x?.code !== "cancelou") console.error(x); toast(erro2(x)); };
  const pinta = () => {
    const L = K.duas.lista(), on = L.length > 0;
    cx.replaceChildren(...[
      h("div", { class: "linha" }, h("span", {}, h("b", {}, "Verificação em duas etapas"), h("small", {}, on ? "Para entrar, além da senha, é preciso o código do aplicativo." : "Mesmo que descubram sua senha, ninguém entra sem o seu celular.")), selo(on ? "Ligada" : "Desligada", on ? "v" : "a")),
      ...L.map((x) => h("div", { class: "linha" }, h("span", {}, x.nome || "Aparelho", h("small", {}, x.desde && "ligado em " + dia(x.desde))), bt("Remover", async () => { if (!await perguntar(`Remover ${x.nome || "o aparelho"}?`, L.length > 1 ? "O outro aparelho continua valendo." : "Sua conta volta a depender só da senha. O sistema pode pedir para você entrar de novo.", "Remover", "x")) return; try { await K.duas.desligar(x.uid, await senha("Para sua segurança, digite a senha antes de remover."), codigo); toast("Aparelho removido."); pinta(); } catch (y) { falha(y); } }, "x"))),
      !K.duas.verificado() && h("div", { class: "alerta calmo" }, h("span", {}, `Primeiro, confirme que o e-mail ${sess.email} é seu.`), h("span", { class: "dir" }, bt("Enviar confirmação", async () => { try { await K.duas.confirmarEmail(); toast("Enviado. Abra o e-mail, toque no link e volte aqui. Confira também o spam."); } catch (y) { falha(y); } }, "p"), bt("Já confirmei", async () => { try { await K.duas.recarregar(); if (!K.duas.verificado()) toast("Ainda não consta. Toque no link do e-mail e tente de novo."); pinta(); } catch (y) { falha(y); } }))),
      on && L.length < 2 && h("p", { class: "fraco" }, "Recomendado: ligue um segundo aparelho. Se perder o celular, você entra pelo outro. Sem nenhum dos dois, só o suporte consegue liberar a conta."),
      h("div", { class: "pe" }, bt("Fechar", () => fechar(d), "vai"), L.length < 5 && K.duas.verificado() && bt(on ? "Adicionar outro aparelho" : "Ligar a verificação", async () => { try { const t = await K.duas.iniciar(await senha("Para sua segurança, digite a senha antes de continuar."), codigo); if (await ligar2(t, L.length)) pinta(); } catch (y) { falha(y); } }, "p")),
    ].filter(Boolean));
  };
  pinta();
}
async function ligar2(t, n) {
  let img = ""; try { img = await qr(t.url); } catch {}   // sem o desenho, a chave escrita resolve
  return new Promise((ok) => {
    let feito = false, d; const c = campoCodigo(), nome = h("input", { type: "text", maxlength: 40, value: n ? `Aparelho ${n + 1}` : "Meu celular" }), e = h("p", { class: "erro", role: "alert" }), [b, p] = pe(() => d, "Ligar");
    d = janela("Ligar no aplicativo", h("ol", { class: "pontos" }, h("li", {}, "No celular, abra um aplicativo autenticador: Google Authenticator, Microsoft Authenticator ou Senhas, do iPhone."), h("li", {}, "Toque em adicionar conta e aponte para este código."), h("li", {}, "Digite abaixo os 6 números que aparecerem.")),
      h("div", { class: "qr2" }, img && h("img", { src: img, alt: "QR code para o aplicativo autenticador", width: 190, height: 190 }), h("small", {}, "Está no próprio celular? Copie a chave e cole no aplicativo:"), h("code", {}, t.chave.replace(/(.{4})/g, "$1 ").trim()), bt("Copiar chave", () => copiar(t.chave, "Chave copiada. Não mande para ninguém."), "", "copiar")),
      h("form", { onsubmit: async (ev) => { ev.preventDefault(); e.textContent = ""; b.disabled = true; try { await t.confirmar(limpo(c), nome.value.trim() || "Aparelho"); feito = true; fechar(d); toast("Verificação em duas etapas ligada."); } catch (x) { console.error(x.code); e.textContent = erro2(x); b.disabled = false; c.select(); } } }, h("label", { class: "cp" }, h("span", {}, "Código do aplicativo"), c), h("label", { class: "cp" }, h("span", {}, "Nome deste aparelho"), nome), e, p));
    d.addEventListener("close", () => ok(feito));
  });
}
